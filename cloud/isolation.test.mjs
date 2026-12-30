import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {planner} from './planner.js';
import {controls} from './controls.js';
import {authenticator} from './operations.js';
import {Secret,TOTP} from 'otpauth';

const sqlite=new DatabaseSync(':memory:',{enableDoubleQuotedStringLiterals:true});
sqlite.exec(readFileSync(new URL('./migrations/0001.sql',import.meta.url),'utf8'));
const query=(sql,...args)=>{
  const stmt=sqlite.prepare(sql);
  return {first:()=>stmt.get(...args),all:()=>({results:stmt.all(...args)}),run:()=>({meta:stmt.run(...args)})};
};
const db={prepare:query,batch:async statements=>{
  sqlite.exec('BEGIN');
  try{
    const results=statements.map(s=>s.run());
    sqlite.exec('COMMIT');
    return results;
  }catch(e){sqlite.exec('ROLLBACK');throw e;}
}};
await controls(db);
sqlite.exec(`INSERT INTO users(username,salt,digest) VALUES('demo1','',''),('demo2','','');
INSERT INTO tasks(owner,body) VALUES(1,'{"name":"Demo"}');
INSERT INTO records(task_id,body) VALUES(1,'{"title":"Demo","owner":1}');`);
const fail=status=>{throw Error(String(status));};
const call=(id,path,method='GET')=>planner({url:new URL(path,'https://example.org'),id,query,db,method,fail,json:x=>x,data:{id:1}});
for(const path of ['/tasks','/records']){
  assert.deepEqual(await call(2,path),[]);
  await assert.rejects(call(2,path+'/1','DELETE'),/404/);
}
await assert.rejects(call(2,'/tasks?profile=1'),/403/);
await call(1,'/tasks/1','DELETE');
assert.deepEqual(await call(2,'/trash'),[]);
await assert.rejects(call(2,'/trash','POST'),/404/);
assert.equal((await call(1,'/trash')).length,1);
const {backup}=await import('node:sqlite');
const {mkdtempSync,unlinkSync,rmdirSync}=await import('node:fs');
const folder=mkdtempSync('./.restore-'),file=folder+'/copy.sqlite';
await backup(sqlite,file);
const copy=new DatabaseSync(file);
assert.equal(copy.prepare('PRAGMA integrity_check').get().integrity_check,'ok');
assert.equal(copy.prepare('SELECT count(*) AS n FROM task_bin').get().n,1);
copy.close();
unlinkSync(file);
rmdirSync(folder);
await call(1,'/trash','POST');
assert.equal((await call(1,'/records'))[0].title,'Demo');
assert.equal((await call(1,'/tasks'))[0].name,'Demo');
const secret=new Secret({size:20});
const token=new TOTP({secret}).generate();
const verify=()=>authenticator({OWNER_TOTP_SECRET:secret.base32},{admin:1},{otp:token},query,x=>x,fail);
await verify();
await assert.rejects(verify(),/401/);
console.log('Isolation, task recovery, SQLite backup and authenticator replay checks passed.');
