import {hash,hex,random,passwordDigest} from './security.mjs';

export const ready = env => Boolean(env.BREVO_API_KEY && env.MAIL_FROM);
export function address(value,fail) {
  const email = String(value||'').toLowerCase().trim();
  if (email.length>254 || !/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(email))
    fail(400,'Enter a valid email address.');
  return email;
}

export async function ensureRecovery(query) {
  await query(`CREATE TABLE IF NOT EXISTS recovery (
    uid INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    email TEXT, verified INTEGER DEFAULT 0, code TEXT, expires INTEGER, sent INTEGER DEFAULT 0
  )`).run();
}

export async function deliver(env,email,content) {
  const response = await fetch('https://api.brevo.com/v3/smtp/email',{
    method:'POST',
    headers:{'api-key':env.BREVO_API_KEY,'Content-Type':'application/json'},
    body:JSON.stringify({sender:{name:'Aster',email:env.MAIL_FROM},to:[{email}],
      subject:'Aster account security',textContent:content})
  });
  if (!response.ok) throw Error('Email delivery failed');
}

export async function recovery({path,env,ctx,session,query,data,fail,json,req}) {
  const now = Date.now();
  const id = session?.id;
  if (path==='/reset') {
    if (!/^[a-f0-9]{64}$/.test(data.token||'') || typeof data.password!=='string' ||
        data.password.length<8 || data.password.length>256) fail(400,'Check your link and enter 8–256 characters.');
    const code = hex(await hash(data.token));
    const valid = 'SELECT uid FROM recovery WHERE code=? AND expires>? AND verified=1';
    const user = await query('SELECT id,digest FROM users WHERE disabled=0 AND id IN ('+valid+')',code,now).first();
    if (!user) fail(400,'This link is invalid or expired. Request another.');
    const salt=random(), key=await passwordDigest(data.password,salt);
    const result=await env.DB.batch([
      query(`UPDATE users SET digest=?,salt=?,temporary=0 WHERE id=? AND disabled=0 AND digest=?
        AND id IN (${valid})`,key,salt,user.id,user.digest,code,Date.now()),
      query('DELETE FROM sessions WHERE user_id=? AND EXISTS(SELECT 1 FROM users WHERE id=? AND digest=?)',user.id,user.id,key),
      query('UPDATE recovery SET code=NULL WHERE uid=? AND code=?',user.id,code)
    ]);
    if (!result[0].meta.changes) fail(400,'Link already used or expired.');
    return json({next:'/login'});
  }
  if (!ready(env)) fail(503,'Email is not configured. Ask the owner to reset your password.');
  const email=address(data.email,fail);
  if (path==='/forgot') {
    const username=String(data.username||'').trim().toLowerCase();
    const ip='mail-'+hex(await hash(req.headers.get('CF-Connecting-IP')||'local'));
    const rate=await query(`INSERT INTO attempts VALUES(?,?,1) ON CONFLICT(address) DO UPDATE SET
      tries=CASE WHEN until_ms<=? THEN 1 ELSE tries+1 END,
      until_ms=CASE WHEN until_ms<=? THEN excluded.until_ms ELSE until_ms END RETURNING tries`,
      ip,now+600000,now,now).first();
    if (rate.tries<=5) ctx.waitUntil((async()=>{
      const raw=random()+random(), code=hex(await hash(raw));
      const user=await query(`UPDATE recovery SET code=?,expires=?,sent=? WHERE email=? AND verified=1
        AND sent<? AND uid IN (SELECT id FROM users WHERE username=? AND disabled=0 AND temporary=0)
        RETURNING uid`,code,now+900000,now,email,now-60000,username).first();
      if (user) {
        const link='https://assistant-creation-lab.sammyraykovich.workers.dev/reset#'+raw;
        await deliver(env,email,'Choose a new Aster password within 15 minutes. This link works once.\n\n'+link+
          '\n\nIf you did not request this, ignore the message.');
      }
    })().catch(()=>console.error('Password reset email could not be sent.')));
    return json({message:'If the username and verified email match, check your inbox for a 15-minute reset link.'});
  }
  if (!id || session.temporary) fail(403,'Sign in first.');
  if (path==='/verify') {
    const code=hex(await hash(String(data.code||'').trim()));
    const result=await query(`UPDATE recovery SET verified=1,code=NULL,sent=0 WHERE uid=? AND email=?
      AND verified=0 AND expires>? AND code=?`,id,email,now,code).run();
    if (!result.meta.changes) fail(400,'Invalid or expired verification code.');
    return json({next:'/account'});
  }
  if (typeof data.current!=='string'||!crypto.subtle.timingSafeEqual(
     await hash(await passwordDigest(data.current,session.salt)),await hash(session.digest)))
    fail(403,'Check your current password.');
  const raw=random().slice(0,16), code=hex(await hash(raw));
  const changed=await query(`INSERT INTO recovery(uid,email,code,expires,sent) VALUES(?,?,?,?,?)
    ON CONFLICT(uid) DO UPDATE SET email=excluded.email,verified=0,code=excluded.code,
    expires=excluded.expires,sent=excluded.sent WHERE sent<?`,id,email,code,now+900000,now,now-60000).run();
  if (!changed.meta.changes) fail(429,'Wait one minute before requesting another code.');
  try { await deliver(env,email,'Enter this code in Aster to verify your email within 15 minutes: '+raw+
    '\nDo not share this code. Ignore this email if you did not request it.'); }
  catch { fail(502,'Email could not be sent. Ask the owner to check the sender settings.'); }
  return json({message:'Check your inbox and enter the verification code below.'});
}
