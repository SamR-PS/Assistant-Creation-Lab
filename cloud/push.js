const encoder=new TextEncoder();
const json=Response.json.bind(Response);
let schemaReady=false;
const bytes=value=>new Uint8Array(value);
const concat=(...parts)=>{
  const size=parts.reduce((sum,part)=>sum+part.length,0),result=new Uint8Array(size);
  let offset=0;for(const part of parts){result.set(part,offset);offset+=part.length;}return result;
};
const base64url=value=>btoa(String.fromCharCode(...bytes(value))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
function decode(value){
  if(typeof value!=='string'||!value||!/^[A-Za-z0-9_-]+$/.test(value))throw Error('Invalid push key.');
  const encoded=value.replace(/-/g,'+').replace(/_/g,'/'),padded=encoded+'='.repeat((4-encoded.length%4)%4);
  return Uint8Array.from(atob(padded),character=>character.charCodeAt(0));
}
export function keyPair(env){
  try{
    const value=JSON.parse(env.PUSH_VAPID_KEYPAIR||'');
    if(typeof value.privateKey==='string'&&typeof value.publicKey==='string')return value;
  }catch{}
  return null;
}
async function ensureSchema(env){
  if(schemaReady)return;
  await env.DB.batch([
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS push_subscriptions (
      endpoint TEXT PRIMARY KEY,owner INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      p256dh TEXT NOT NULL,auth TEXT NOT NULL,preferences TEXT NOT NULL,timezone TEXT NOT NULL,updated INTEGER NOT NULL)`),
    env.DB.prepare('CREATE INDEX IF NOT EXISTS push_subscriptions_owner ON push_subscriptions(owner)'),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS push_deliveries (
      endpoint TEXT NOT NULL REFERENCES push_subscriptions(endpoint) ON DELETE CASCADE,
      notification_key TEXT NOT NULL,delivered_at INTEGER NOT NULL,PRIMARY KEY(endpoint,notification_key))`)
  ]);
  schemaReady=true;
}
function bad(status,error){throw json({error},{status});}
function allowedEndpoint(value){
  let url;try{url=new URL(value);}catch{return false;}
  const host=url.hostname.toLowerCase();
  return url.protocol==='https:'&&!url.username&&!url.password&&(
    host==='fcm.googleapis.com'||host==='web.push.apple.com'||host.endsWith('.push.apple.com')||
    host==='push.services.mozilla.com'||host.endsWith('.push.services.mozilla.com')||host.endsWith('.notify.windows.com'));
}
function preferences(value={}){
  const time=typeof value.checkinTime==='string'&&/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value.checkinTime)?value.checkinTime:'09:00';
  const lead=Number(value.meetingLead);
  return {workday:value.workday===true,due:value.due===true,followups:value.followups===true,meetings:value.meetings===true,
    daily:value.daily===true,meetingLead:Number.isInteger(lead)?Math.max(0,Math.min(1440,lead)):15,checkinTime:time};
}
function validateTimezone(value){
  if(typeof value!=='string'||value.length>64)return 'UTC';
  try{new Intl.DateTimeFormat('en-US',{timeZone:value}).format(new Date());return value;}
  catch{return 'UTC';}
}
export async function pushApi({path,method,data,id,query,env,requestUrl}){
  if(!path.startsWith('/push/'))return null;
  await ensureSchema(env);
  if(path==='/push/key'&&method==='GET'){
    const pair=keyPair(env);if(!pair)bad(503,'Phone push is not configured on the server yet.');
    return json({publicKey:pair.publicKey});
  }
  if(path==='/push/subscribe'&&method==='POST'){
    if(!keyPair(env))bad(503,'Phone push is not configured on the server yet.');
    const subscription=data.subscription,endpoint=subscription?.endpoint;
    if(typeof endpoint!=='string'||endpoint.length>2048||!allowedEndpoint(endpoint)||
       typeof subscription?.keys?.p256dh!=='string'||typeof subscription?.keys?.auth!=='string')bad(400,'Invalid push subscription.');
    const p256dh=decode(subscription.keys.p256dh),auth=decode(subscription.keys.auth);
    if(p256dh.length!==65||auth.length!==16)bad(400,'Invalid push subscription keys.');
    const prefs=JSON.stringify(preferences(data.preferences));
    const timezone=validateTimezone(data.timezone),now=Date.now();
    await query('DELETE FROM push_deliveries WHERE endpoint=?',endpoint).run();
    await query(`INSERT INTO push_subscriptions(endpoint,owner,p256dh,auth,preferences,timezone,updated)
      VALUES(?,?,?,?,?,?,?) ON CONFLICT(endpoint) DO UPDATE SET owner=excluded.owner,p256dh=excluded.p256dh,
      auth=excluded.auth,preferences=excluded.preferences,timezone=excluded.timezone,updated=excluded.updated`,
      endpoint,id,subscription.keys.p256dh,subscription.keys.auth,prefs,timezone,now).run();
    return json({enabled:true});
  }
  if(path==='/push/unsubscribe'&&method==='POST'){
    const endpoint=String(data.endpoint||'');
    if(!endpoint||endpoint.length>2048)bad(400,'Invalid push subscription.');
    await query('DELETE FROM push_subscriptions WHERE owner=? AND endpoint=?',id,endpoint).run();
    return json({enabled:false});
  }
  if(path==='/push/test'&&method==='POST'){
    const subscription=await query('SELECT * FROM push_subscriptions WHERE owner=? ORDER BY updated DESC LIMIT 1',id).first();
    if(!subscription)bad(404,'Enable phone push on this device first.');
    const result=await sendPush(subscription,{title:'Daymark test notification',body:'Push notifications are working on this device.',tag:'daymark-push-test'},env,requestUrl);
    if(result.status===404||result.status===410){await query('DELETE FROM push_subscriptions WHERE endpoint=?',subscription.endpoint).run();bad(410,'This device subscription expired. Set up phone push again.');}
    if(!result.ok)bad(502,'The push service could not accept the test notification. Try again.');
    return json({sent:true});
  }
  bad(404,'Unavailable.');
}
async function hkdf(input,salt,info,length){
  const key=await crypto.subtle.importKey('raw',input,'HKDF',false,['deriveBits']);
  return bytes(await crypto.subtle.deriveBits({name:'HKDF',hash:'SHA-256',salt,info},key,length*8));
}
async function signVapid(endpoint,env,pair){
  const url=new URL(endpoint),header=base64url(encoder.encode(JSON.stringify({typ:'JWT',alg:'ES256'})));
  const payload=base64url(encoder.encode(JSON.stringify({aud:url.origin,exp:Math.floor(Date.now()/1000)+43200,
    sub:env.PUSH_SUBJECT||`https://${url.host}`})));
  const input=header+'.'+payload;
  const privateKey=await crypto.subtle.importKey('pkcs8',decode(pair.privateKey),{name:'ECDSA',namedCurve:'P-256'},false,['sign']);
  const signature=await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},privateKey,encoder.encode(input));
  return input+'.'+base64url(signature);
}
async function encryptPayload(subscription,payload){
  const receiver=decode(subscription.p256dh),auth=decode(subscription.auth);
  const receiverKey=await crypto.subtle.importKey('raw',receiver,{name:'ECDH',namedCurve:'P-256'},false,[]);
  const sender=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveBits']);
  const senderPublic=bytes(await crypto.subtle.exportKey('raw',sender.publicKey));
  const secret=bytes(await crypto.subtle.deriveBits({name:'ECDH',public:receiverKey},sender.privateKey,256));
  const info=concat(encoder.encode('WebPush: info\0'),receiver,senderPublic);
  const input=await hkdf(secret,auth,info,32),salt=crypto.getRandomValues(new Uint8Array(16));
  const cek=await hkdf(input,salt,encoder.encode('Content-Encoding: aes128gcm\0'),16);
  const nonce=await hkdf(input,salt,encoder.encode('Content-Encoding: nonce\0'),12);
  const aes=await crypto.subtle.importKey('raw',cek,{name:'AES-GCM'},false,['encrypt']);
  const plaintext=concat(encoder.encode(JSON.stringify(payload)),new Uint8Array([2]));
  const ciphertext=bytes(await crypto.subtle.encrypt({name:'AES-GCM',iv:nonce,tagLength:128},aes,plaintext));
  const recordSize=new Uint8Array([0,0,16,0]),keyLength=new Uint8Array([senderPublic.length]);
  return concat(salt,recordSize,keyLength,senderPublic,ciphertext);
}
async function sendPush(subscription,payload,env,requestUrl){
  const pair=keyPair(env);if(!pair)throw Error('Push key is not configured.');
  const body=await encryptPayload(subscription,payload),token=await signVapid(subscription.endpoint,env,pair);
  return fetch(subscription.endpoint,{method:'POST',headers:{
    Authorization:`vapid t=${token}, k=${pair.publicKey}`,
    'Crypto-Key':`p256ecdsa=${pair.publicKey}`,
    'Content-Encoding':'aes128gcm','Content-Type':'application/octet-stream',TTL:'86400'
  },body,redirect:'error'});
}
function localParts(date,timezone){
  const parts=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:timezone,year:'numeric',month:'2-digit',day:'2-digit',
    hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(date).map(part=>[part.type,part.value]));
  return {day:`${parts.year}-${parts.month}-${parts.day}`,time:`${parts.hour}:${parts.minute}`};
}
function localTimeMs(day,time,timezone){
  const target=Date.parse(`${day}T${time}:00Z`);let guess=target;
  for(let i=0;i<3;i++){
    const current=localParts(new Date(guess),timezone),observed=Date.parse(`${current.day}T${current.time}:00Z`);
    guess+=target-observed;
  }
  return guess;
}
const dayNumber=day=>Math.floor(Date.parse(`${day}T00:00:00Z`)/86400000);
function shiftDay(day,amount){return new Date((dayNumber(day)+amount)*86400000).toISOString().slice(0,10);}
function occursOn(base,rule,key){
  if(!/^\d{4}-\d\d-\d\d$/.test(base)||!/^\d{4}-\d\d-\d\d$/.test(key)||key<base||rule?.until&&key>rule.until)return false;
  if(!rule?.frequency)return key===base;
  const start=new Date(`${base}T00:00:00Z`),date=new Date(`${key}T00:00:00Z`),days=dayNumber(key)-dayNumber(base);
  if(rule.frequency==='daily')return true;
  if(rule.frequency==='weekdays')return key===base||date.getUTCDay()>0&&date.getUTCDay()<6;
  if(rule.frequency==='weekly')return days%7===0;
  if(rule.frequency==='biweekly')return days%14===0;
  if(rule.frequency==='monthly'){
    const startMonth=start.getUTCFullYear()*12+start.getUTCMonth(),month=date.getUTCFullYear()*12+date.getUTCMonth();
    if(month<startMonth)return false;
    const startLast=new Date(Date.UTC(start.getUTCFullYear(),start.getUTCMonth()+1,0)).getUTCDate();
    const monthLast=new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth()+1,0)).getUTCDate();
    return start.getUTCDate()===startLast?date.getUTCDate()===monthLast:date.getUTCDate()===Math.min(start.getUTCDate(),monthLast);
  }
  if(rule.frequency==='yearly'){
    if(start.getUTCMonth()!==date.getUTCMonth())return false;
    const last=new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth()+1,0)).getUTCDate();
    return date.getUTCDate()===Math.min(start.getUTCDate(),last);
  }
  return false;
}
function taskOccurrence(task,key){
  let occurrenceDay=occursOn(task.planned,task.repeat,key)?key:'';
  if(!occurrenceDay&&task.repeat?.frequency)for(const field of ['target','due'])if(task[field]){
    const candidate=shiftDay(key,dayNumber(task.planned)-dayNumber(task[field]));
    if(occursOn(task.planned,task.repeat,candidate)){occurrenceDay=candidate;break;}
  }
  if(!occurrenceDay&&!task.repeat?.frequency&&[task.planned,task.target,task.due].includes(key))occurrenceDay=task.planned;
  if(!occurrenceDay||(task.status==='Completed'&&occurrenceDay!==task.planned)||(task.repeat_done||[]).includes(occurrenceDay))return null;
  const offset=dayNumber(occurrenceDay)-dayNumber(task.planned),result={...task};
  for(const field of ['assigned','planned','target','due'])if(task[field])result[field]=shiftDay(task[field],offset);
  return result;
}
async function notifyOnce(subscription,key,payload,env,query,now){
  const row=await query('INSERT OR IGNORE INTO push_deliveries(endpoint,notification_key,delivered_at) VALUES(?,?,?) RETURNING endpoint',
    subscription.endpoint,key,now).first();
  if(!row)return;
  try{
    const response=await sendPush(subscription,payload,env);
    if(response.status===404||response.status===410){await query('DELETE FROM push_subscriptions WHERE endpoint=?',subscription.endpoint).run();return;}
    if(!response.ok)await query('DELETE FROM push_deliveries WHERE endpoint=? AND notification_key=?',subscription.endpoint,key).run();
  }catch{
    await query('DELETE FROM push_deliveries WHERE endpoint=? AND notification_key=?',subscription.endpoint,key).run();
  }
}
export async function deliverScheduled(event,env){
  if(!keyPair(env)||!env.DB)return;
  await ensureSchema(env);
  const query=(sql,...args)=>env.DB.prepare(sql).bind(...args);
  const now=Number(event?.scheduledTime)||Date.now();
  const subscriptions=(await query('SELECT * FROM push_subscriptions').all()).results;
  for(const sub of subscriptions){
    let prefs;try{prefs=preferences(JSON.parse(sub.preferences));}catch{continue;}
    const timezone=validateTimezone(sub.timezone),local=localParts(new Date(now),timezone),atCheckin=local.time===prefs.checkinTime;
    const tasks=(await query('SELECT id,body FROM tasks WHERE owner=?',sub.owner).all()).results.map(row=>({...JSON.parse(row.body),id:row.id}));
    const records=(await query(`SELECT r.id,r.body FROM records r LEFT JOIN tasks t ON t.id=r.task_id
      WHERE t.owner=? OR json_extract(r.body,'$.owner')=?`,sub.owner,sub.owner).all()).results.map(row=>({...JSON.parse(row.body),id:row.id}));
    for(const task of tasks){
      if(task.status==='Completed'||!atCheckin)continue;
      const occurrence=task.repeat?.frequency?taskOccurrence(task,local.day):task;
      if(!occurrence)continue;
      const planned=prefs.workday&&occurrence.planned===local.day;
      const target=prefs.due&&occurrence.target===local.day;
      const due=prefs.due&&occurrence.due===local.day;
      if(!planned&&!target&&!due)continue;
      const label=due?'Officially due today':target?'Target completion today':'Planned work today';
      await notifyOnce(sub,`${sub.owner}:task:${local.day}:${task.id}`,{
        title:due?'Task due today':target?'Task target today':'Task planned today',
        body:`${task.name} · ${label}`,tag:`task-${task.id}-${local.day}`,url:'/dashboard'
      },env,query,now);
    }
    for(const item of records){
      if(item.done)continue;
      const eventOccurrence=item.repeat?.frequency&&occursOn(item.day,item.repeat,local.day)?{...item,day:local.day}:item.repeat?.frequency?null:item;
      if(eventOccurrence?.repeat_skipped?.includes(local.day))continue;
      let followDue=!item.repeat?.frequency&&item.follow_up===local.day;
      if(item.repeat?.frequency&&item.follow_up){
        const followOffset=dayNumber(item.follow_up)-dayNumber(item.day),occurrenceDay=shiftDay(local.day,-followOffset);
        followDue=occursOn(item.day,item.repeat,occurrenceDay)&&!(item.repeat_skipped||[]).includes(occurrenceDay);
      }
      if(prefs.followups&&atCheckin&&followDue){
        await notifyOnce(sub,`${sub.owner}:followup:${local.day}:${item.id}`,{
          title:'Follow-up due today',body:item.title,tag:`followup-${item.id}-${local.day}`,url:'/dashboard#records'
        },env,query,now);
      }
      if(!prefs.meetings||!['Meeting','Event'].includes(item.kind)||!item.time||!/^\d{4}-\d\d-\d\d$/.test(item.day))continue;
      if(!eventOccurrence||eventOccurrence.day!==local.day)continue;
      const lead=Number.isInteger(item.reminder_minutes)?item.reminder_minutes:prefs.meetingLead;
      const alertAt=localTimeMs(eventOccurrence.day,item.time,timezone)-lead*60000;
      if(now<alertAt||now>=alertAt+5*60000)continue;
      await notifyOnce(sub,`${sub.owner}:event:${eventOccurrence.day}:${item.id}`,{
        title:lead?`${item.kind} in ${lead} minutes`:`${item.kind} starting now`,
        body:`${item.title} · Starts at ${item.time}`,tag:`event-${item.id}-${eventOccurrence.day}`,url:'/dashboard#records'
      },env,query,now);
    }
    if(prefs.daily&&atCheckin){
      await notifyOnce(sub,`${sub.owner}:checkin:${local.day}`,{
        title:'Daily check-in',body:'Review today’s priorities and update your progress.',tag:`daily-checkin-${local.day}`,url:'/dashboard'
      },env,query,now);
    }
  }
}
