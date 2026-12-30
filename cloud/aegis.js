// Only fixed event categories and hourly totals. Never store request details.
const hour=3600000;
let initialized;
function ensure(db){
  return initialized??=db.prepare(`CREATE TABLE IF NOT EXISTS aegis (
    bucket INTEGER, kind TEXT, total INTEGER, latest INTEGER, PRIMARY KEY(bucket,kind))`)
    .run().catch(error=>{initialized=null;throw error;});
}
export async function count(db,kind){
  try{
    await ensure(db);
    const now=Date.now(), bucket=Math.floor(now/hour);
    await db.prepare(`INSERT INTO aegis VALUES(?,?,1,?)
      ON CONFLICT(bucket,kind) DO UPDATE SET total=total+1, latest=max(latest,excluded.latest)`)
      .bind(bucket,kind,now).run();
  }catch{console.warn('Aegis counter unavailable');}
}
export function observe(req,status){
  if(status>=500)return 'serverError';
  if(req.method==='POST'&&new URL(req.url).pathname==='/login'){
    if(status===401)return 'failed';
    if(status===429)return 'limited';
    if(status===200)return 'signedIn';
  }
}
export async function report(db,mail,push){
  await ensure(db);
  const now=Date.now(), bucket=Math.floor(now/hour);
  const [accounts,events]=await db.batch([
    db.prepare(`SELECT (SELECT count(*) FROM users WHERE disabled=0) AS enabled,
      (SELECT count(*) FROM sessions JOIN users ON users.id=user_id WHERE expires>? AND disabled=0) AS sessions,
      (SELECT count(*) FROM attempts WHERE until_ms>? AND tries>=10) AS throttled`).bind(now,now),
    db.prepare('SELECT * FROM aegis WHERE bucket>=?').bind(bucket-167)
  ]);
  const current=accounts.results[0];
  const totals=hours=>Object.fromEntries(['newBrowser','failed','limited','signedIn','serverError','scheduledError'].map(kind=>
    [kind,events.results.reduce((sum,r)=>sum+(r.kind===kind&&r.bucket>bucket-hours?r.total:0),0)]));
  const recent=totals(24);
  const lastRun=Math.max(0,...events.results.filter(r=>r.kind==='scheduler').map(r=>r.latest));
  const alerts=[];
  if(current.throttled)alerts.push('Login limits are active. Shared networks can also trigger these limits.');
  if(totals(1).failed>=5)alerts.push('Five or more failed sign-ins this hour. Review account activity.');
  if(recent.serverError||recent.scheduledError)alerts.push('Check Cloudflare Worker logs for recent request or scheduler errors.');
  if(push&&(!lastRun||now-lastRun>300000))alerts.push('No recent reminder check recorded. Check again in five minutes or review the cron trigger.');
  // Shared read-only contract for the UI and any future opt-in analysis.
  const timeline=events.results.filter(r=>r.kind!=='scheduler').sort((a,b)=>b.latest-a.latest).slice(0,12);
  return {timeline,version:1,now,current,recent,week:totals(168),lastRun,mail,push,alerts};
}
export async function prune(db){
  await ensure(db);
  await db.prepare('DELETE FROM aegis WHERE bucket<?').bind(Math.floor(Date.now()/hour)-167).run();
}
