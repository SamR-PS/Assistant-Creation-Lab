import {TOTP} from 'otpauth';
import {deliver,ready} from './recovery.js';
import {count,report} from './aegis.js';
import {random} from './security.mjs';

export async function authenticator(env,user,data,query,json,fail){
  if(!user.admin||!env.OWNER_TOTP_SECRET)return;
  if(!data.otp)return json({authenticator:true},{status:202});
  const secret=env.OWNER_TOTP_SECRET.trim().toUpperCase();
  if(!/^[A-Z2-7]{32}$/.test(secret))fail(503,'Check authenticator configuration.');
  const otp=new TOTP({secret});
  const now=Date.now();
  const delta=otp.validate({token:String(data.otp),timestamp:now,window:1});
  if(delta!==null){
    const step=Math.floor(now/30000)+delta;
    const used=await query(`INSERT INTO security_controls VALUES('otp',NULL,?)
      ON CONFLICT(name) DO UPDATE SET updated=excluded.updated WHERE updated<excluded.updated`,step).run();
    if(used.meta.changes)return;
  }
  fail(401,'Enter a fresh authenticator code.');
}

export async function browserNotice(env,req,response,user,query,ctx,digest){
  const name='__Host-asterBrowser'+user.id;
  const old=req.headers.get('Cookie')?.split(/; */).find(v=>v.startsWith(name+'='))?.split('=')[1];
  if(old&&await query('SELECT 1 FROM security_controls WHERE name=? AND updated>?',
    'browser-'+await digest(user.id+'-'+old),Date.now()-2592000000).first())return;
  const value=random();
  await query('INSERT INTO security_controls VALUES(?,NULL,?)','browser-'+await digest(user.id+'-'+value),Date.now()).run();
  response.headers.append('Set-Cookie',name+'='+value+'; Secure; HttpOnly; SameSite=Lax; Path=/; Max-Age=2592000');
  ctx.waitUntil(count(env.DB,'newBrowser'));
  if(ready(env))ctx.waitUntil((async()=>{
    const contact=await query('SELECT email FROM recovery WHERE uid=? AND verified=1',user.id).first();
    if(contact)await deliver(env,contact.email,'Aster signed in on an unrecognized browser. If this was not you, change your password and review signed-in sessions.');
  })().catch(()=>console.warn('Browser notice unavailable')));
}

export async function weekly(env,event){
  const date=new Date(event.scheduledTime);
  if(!ready(env)||!env.AEGIS_REPORT_EMAIL||date.getUTCDay()!==1||date.getUTCHours()!==9||date.getUTCMinutes())return;
  const {week}=await report(env.DB,true,false);
  const claim=await env.DB.prepare(`INSERT INTO security_controls VALUES('weekly',NULL,?)
    ON CONFLICT(name) DO UPDATE SET updated=excluded.updated WHERE updated<excluded.updated-518400000`).bind(event.scheduledTime).run();
  if(claim.meta.changes)await deliver(env,env.AEGIS_REPORT_EMAIL,
    'Aegis weekly totals for the past 168 hourly buckets\n'+Object.entries(week).map(([k,n])=>k+' — '+n).join('\n'));
}
