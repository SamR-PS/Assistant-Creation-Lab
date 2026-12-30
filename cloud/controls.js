import {random,hash,hex} from './security.mjs';
import {deliver,ready} from './recovery.js';

let initialized;
export function controls(db){
  return initialized??=db.batch([db.prepare(`CREATE TABLE IF NOT EXISTS security_controls(
    name TEXT PRIMARY KEY, value TEXT, updated INTEGER NOT NULL)`),db.prepare(`CREATE TABLE IF NOT EXISTS task_bin(
    id INTEGER PRIMARY KEY,owner INTEGER REFERENCES users(id) ON DELETE CASCADE,
    body TEXT,children TEXT,removed INTEGER)`)])
    .catch(error=>{initialized=null;throw error;});
}

export async function ownerCheck(env,query,user,data,fail,json){
  if(!user.admin||!env.OWNER_LOGIN_EMAIL)return;
  if(!ready(env))fail(503,'Owner verification needs working email settings.');
  const now=Date.now();
  const key='login-'+user.id;
  const digest=async code=>hex(await hash(user.digest+'|'+code));
  if(data.loginCode){
    const used=await query(`DELETE FROM security_controls WHERE name=? AND updated>? AND value=?`,
      key,now-600000,await digest(String(data.loginCode).trim())).run();
    if(!used.meta.changes)fail(401,'Incorrect or expired code. Clear the field to request another.');
    return;
  }
  const code=random().slice(0,12);
  const result=await query(`INSERT INTO security_controls VALUES(?,?,?)
    ON CONFLICT(name) DO UPDATE SET value=excluded.value,updated=excluded.updated
    WHERE updated<?`,key,await digest(code),now,now-60000).run();
  if(result.meta.changes){
    try{await deliver(env,env.OWNER_LOGIN_EMAIL,'Aster owner sign-in code '+code+'. Valid once for ten minutes. Do not share it.');}
    catch{fail(502,'Unable to send your code. Check email settings and retry after one minute.');}
  }
  return json({challenge:true},{status:202});
}

export async function notifyOwner(env,kind){
  if(!env.AEGIS_ALERT_EMAIL||!ready(env))return;
  const now=Date.now();
  await controls(env.DB);
  const claim=await env.DB.prepare(`INSERT INTO security_controls VALUES(?,NULL,?)
    ON CONFLICT(name) DO UPDATE SET updated=excluded.updated WHERE updated<?`)
    .bind('alert-'+kind,now,now-3600000).run();
  if(!claim.meta.changes)return;
  const reason={limited:'Aster blocked a sign-in after repeated attempts.',serverError:'An Aster request returned a server error.',
    scheduledError:'The reminder job failed.',lock:'Member access was paused.',unlock:'Member access resumed.'};
  await deliver(env,env.AEGIS_ALERT_EMAIL,reason[kind]+' Open Aster Account and review Aegis.');
}
