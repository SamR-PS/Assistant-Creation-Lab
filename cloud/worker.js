import {ready,address,ensureRecovery,recovery} from './recovery.js';
import schema from './migrations/0001.sql';
import {hash, hex, passwordDigest, random} from './security.mjs';
import {planner} from './planner.js';

const day = 86400000;
const json = Response.json.bind(Response);
function fail(status,error) { throw json({error},{status}); }
const redirect = path => new Response(null,{status:303,headers:{Location:path}});
const validName = name => /^[a-z0-9_-]{3,32}$/.test(name);
const digest = async text => hex(await hash(text));
const equal = (a,b) => crypto.subtle.timingSafeEqual(new TextEncoder().encode(a),new TextEncoder().encode(b));

async function handle(req,env,ctx) {
  const url = new URL(req.url), path = url.pathname;
  const query = (sql,...args) => env.DB.prepare(sql).bind(...args);
  const now = Date.now();
  const write = ['PUT','POST'].includes(req.method);
  if (!write && req.method!=='GET') fail(405,'Unsupported method');
  if (write && (req.headers.get('Origin')!==url.origin ||
      req.headers.get('Content-Type')?.split(';')[0]!=='application/json')) fail(403,'Invalid origin');
  if (Number(req.headers.get('Content-Length'))>200000) fail(413,'Request too large');
  const data = write ? await req.json().catch(()=>null) : {};
  if (!data || typeof data!=='object' || Array.isArray(data)) fail(400,'Invalid request');
  const asset = file => env.ASSETS.fetch(new URL(file,url));
  if (!write && ['/css/style.css','/js/main.js','/js/intro.js','/account.js','/account.css'].includes(path)) return asset(path);
  if (!write && ['/forgot','/reset'].includes(path)) return asset(path+'.html');
  const cookie = req.headers.get('Cookie')?.match(/(?:^|; *)__Host-forma=([a-f0-9]{64})(?:;|$)/)?.[1];
  const token = await digest(cookie||'');
  const login = path==='/login';
  const fresh = login && (!await query("SELECT name FROM sqlite_master WHERE type='table' AND name='users'").first()
    || !await query('SELECT id FROM users LIMIT 1').first());
  const setupIssue = !env.OWNER_SETUP_KEY
    ? 'Set OWNER_SETUP_KEY as a Production runtime secret in Cloudflare and deploy.'
    : env.OWNER_SETUP_KEY.length<24 || env.OWNER_SETUP_KEY.length>256
      ? 'Set OWNER_SETUP_KEY to 24–256 characters in Cloudflare and deploy.'
      : '';
  const session = !fresh && cookie && await query(`SELECT users.*,expires,remembered FROM sessions
    JOIN users ON users.id=user_id WHERE token=? AND expires>? AND disabled=0`,token,now).first();
  const setCookie = (response,value,age) => {
    response.headers.set('Set-Cookie','__Host-forma='+value+'; Secure; HttpOnly; SameSite=Lax; Path=/'+
      (age===undefined?'':'; Max-Age='+age));
    return response;
  };
  const username = String(data.username||'').trim().toLowerCase();
  if (login && !write) {
    if (session) return redirect(session.temporary?'/account':'/');
    const page = await asset('/login.html');
    if (!fresh) return page;
    const html = (await page.text())
      .replace('Welcome back','Set up Aster')
      .replace('Sign in to your private workspace.',setupIssue || 'Enter your Cloudflare OWNER_SETUP_KEY as the temporary password.')
      .replace('name="username"', 'name="username" value="owner" readonly')
      .replace('autocomplete="current-password"', 'autocomplete="off" maxlength="256"')
      .replace('>Sign in</button>', '>Create owner account</button>');
    return new Response(html,{headers:{'Content-Type':'text/html; charset=utf-8'}});
  }
  if (login && req.method==='POST') {
    if (fresh) {
      if (setupIssue) fail(503,setupIssue);
      if (username!=='owner' || typeof data.password!=='string' ||
          !equal(await digest(data.password),await digest(env.OWNER_SETUP_KEY)))
        fail(401,'Owner setup failed. Use the exact Production setup key, or replace it in Cloudflare and deploy again.');
      const statements = schema.split(';').map(sql=>sql.trim()).filter(Boolean);
      await env.DB.batch(statements.map(sql=>env.DB.prepare(sql.replace(
        /^CREATE (TABLE|INDEX) /,'CREATE $1 IF NOT EXISTS '))));
    }
    const ip = await digest(req.headers.get('CF-Connecting-IP')||'local');
    await query('DELETE FROM attempts WHERE until_ms<=?',now).run();
    const rate = await query(`INSERT INTO attempts VALUES(?,?,1)
      ON CONFLICT(address) DO UPDATE SET tries=tries+1 RETURNING tries`,ip,now+600000).first();
    if (rate.tries>10) fail(429,'Too many attempts. Try again in 10 minutes.');
    if (!validName(username) || typeof data.password!=='string' || data.password.length>256)
      fail(401,'Invalid username or password.');
    // An empty database stays locked until the operator adds a runtime secret.
    // The conditional INSERT prevents concurrent claims or an existing owner reset.
    if (fresh) {
      const salt = random();
      const key = await passwordDigest(data.password,salt);
      await query(`INSERT INTO users(username,salt,digest,admin)
        SELECT 'owner',?,?,1 WHERE NOT EXISTS(SELECT 1 FROM users)`,salt,key).run();
    }
    const user = await query('SELECT * FROM users WHERE username=?',username).first();
    const check = await passwordDigest(data.password,user?.salt||random());
    if (!user || user.disabled || !equal(check,user.digest)) fail(401,'Invalid username or password.');
    const raw = random()+random(), remember = data.remember===true;
    await env.DB.batch([
      query('DELETE FROM attempts WHERE address=?',ip),
      query('DELETE FROM sessions WHERE token=? OR expires<=?',token,now),
      query(`INSERT INTO sessions SELECT ?,id,?,?,? FROM users WHERE id=? AND digest=? AND disabled=0`,
        await digest(raw),now+(remember?30*day:day),Number(remember),now,user.id,user.digest)
    ]);
    return setCookie(json({next:user.temporary?'/account':'/'}),raw,remember?30*day/1000:undefined);
  }
  if (path==='/logout' && write) {
    await query('DELETE FROM sessions WHERE token=?',token).run();
    return setCookie(json({next:'/login'}),'',0);
  }
  if (write && ['/forgot','/reset'].includes(path)) {
    await ensureRecovery(query);
    return recovery({path,env,ctx,session,query,data,fail,json,req});
  }
  const page = ['/', '/dashboard','/daymark.html','/account'].includes(path) && !write;
  if (!session) {
    if (page) return redirect('/login');
    fail(401,'Please sign in.');
  }
  const {id,admin,temporary} = session;
  if (req.headers.has("X-Workspace") && req.headers.get("X-Workspace")!==String(id)) fail(409,"Account changed.");
  if (path==='/account' && !write) return asset('/account.html');
  if (['/me','/profiles','/email','/verify','/password'].includes(path)) await ensureRecovery(query);
  if (path==='/me' && !write) {
    const contact=await query('SELECT email,verified FROM recovery WHERE uid=?',id).first();
    return json({id,username:session.username,admin,temporary,mailReady:ready(env),...contact});
  }
  if (write && ['/email','/verify'].includes(path))
    return recovery({path,env,ctx,session,query,data,fail,json,req});
  if (path==='/password' && write) {
    if (typeof data.password!=='string' || data.password.length<8 || data.password.length>256 ||
        data.password===data.current) fail(400,'Choose a different password of 8–256 characters.');
    if (typeof data.current!=='string' || !equal(await passwordDigest(data.current,session.salt),session.digest))
      fail(403,'Current password is incorrect.');
    const salt = random();
    const result = await env.DB.batch([
      query('UPDATE users SET salt=?,digest=?,temporary=0 WHERE id=? AND digest=?',
        salt,await passwordDigest(data.password,salt),id,session.digest),
      query('DELETE FROM sessions WHERE user_id=?',id),query('UPDATE recovery SET code=NULL WHERE uid=?',id)
    ]);
    if (!result[0].meta.changes) fail(409,'Please sign in again.');
    return setCookie(json({next:'/login'}),'',0);
  }
  if (temporary) {
    if (page) return redirect('/account');
    fail(403,'Change your temporary password first.');
  }
  if (path==='/devices') {
    if (!write) return json((await query('SELECT rowid AS device,created,remembered,token=? AS current FROM sessions WHERE user_id=? AND expires>?',token,id,now).all()).results);
    await query('DELETE FROM sessions WHERE rowid=? AND user_id=? AND token<>?',data.device,id,token).run();
    return json({});
  }
  if (path==='/profiles') {
    if (!admin) fail(403,'Administrator access required.');
    if (!write) return json((await query('SELECT id,username,disabled,admin FROM users ORDER BY username').all()).results);
    const uid = Number(data.id);
    if (data.action==='create' || data.action==='reset') {
      const password = random(), salt = random();
      const key = await passwordDigest(password,salt);
      if (data.action==='create') {
        if (!validName(username)) fail(400,'Use 3–32 letters, digits, underscores or hyphens.');
        const email=data.email ? address(data.email,fail) : null;
        const added = await query('INSERT OR IGNORE INTO users(username,salt,digest) VALUES(?,?,?)',username,salt,key).run();
        if (!added.meta.changes) fail(409,'Username already exists.');
        if (email) await query('INSERT INTO recovery(uid,email) VALUES(?,?)',added.meta.last_row_id,email).run();
      } else {
        if (!await query('SELECT id FROM users WHERE id=? AND admin=0',uid).first()) fail(404,'Unknown profile.');
        await env.DB.batch([query('UPDATE users SET salt=?,digest=?,temporary=1 WHERE id=?',salt,key,uid),
          query('DELETE FROM sessions WHERE user_id=?',uid),query('UPDATE recovery SET code=NULL WHERE uid=?',uid)]);
      }
      return json({password});
    }
    if (!['disable','enable','remove'].includes(data.action) || uid===id || !Number.isSafeInteger(uid)) fail(400,'Invalid profile change.');
    const statements = [query('DELETE FROM sessions WHERE user_id=?',uid),query('UPDATE recovery SET code=NULL WHERE uid=?',uid)];
    if (data.action==='remove') {
      statements.push(query('DELETE FROM records WHERE task_id IN (SELECT id FROM tasks WHERE owner=?)',uid),
        query('DELETE FROM tasks WHERE owner=?',uid),query('DELETE FROM briefs WHERE owner=?',uid),
        query('DELETE FROM users WHERE id=? AND admin=0',uid));
    } else statements.push(query('UPDATE users SET disabled=? WHERE id=? AND admin=0',Number(data.action==='disable'),uid));
    await env.DB.batch(statements);
    return json({});
  }
  if (page) {
    if (path==='/daymark.html') return redirect('/dashboard');
    const response = new Response((await asset(path==='/'?'/index.html':'/dashboard.html')).body,
      {headers:{'Content-Type':'text/html; charset=utf-8'}});
    if (session.remembered && session.expires-now<29*day) {
      await query('UPDATE sessions SET expires=? WHERE token=?',now+30*day,token).run();
      setCookie(response,cookie,30*day/1000);
    }
    return response;
  }
  if (!write && ['/static/style.css','/static/planner.png','/static/app.js','/static/records.js','/static/notifications.js','/static/aster-icon.png','/static/aster-intro-dark.jpg','/static/aster-intro-light.jpg','/schedule.js'].includes(path)) return asset(path);
  return planner({url,method:req.method,data,id,admin,query,fail,json});
}

export default {
  async fetch(req,env,ctx) {
    let result;
    try { result = await handle(req,env,ctx); }
    catch (error) {
      result = error instanceof Response ? error : json({error:'Request failed.'},{status:500});
    }
    const response = new Response(result.body,result);
    response.headers.set('Referrer-Policy','no-referrer');
    response.headers.set('Cache-Control','private, no-store');
    response.headers.set('Content-Security-Policy',"default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'");
    response.headers.set('X-Content-Type-Options','nosniff');
    return response;
  }
};
