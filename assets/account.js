const el = selector=>document.querySelector(selector);
let user;
async function api(path, data) {
  const headers = {'Content-Type':'application/json'};
  if (user) headers['X-Workspace']=String(user.id);
  const response = await fetch('/'+path,{method:data?'POST':'GET',headers,body:JSON.stringify(data)});
  const result = await response.json();
  if (result.next) location.replace(result.next);
  if (!response.ok) {
    if (response.status===401 && path!=='login') location.replace('/login');
    throw Error(result.error);
  }
  return result;
}
async function run(action) {
  const alert = el('[role=alert]');
  alert.textContent='';
  try { await action(); }
  catch(error) {alert.textContent=error.message; alert.scrollIntoView();}
}
function button(parent,label,action) {
  const b=document.createElement('button');
  b.textContent=label;
  b.onclick=()=>run(action);
  parent.append(b);
}
function row(parent,text) {
  const line=document.createElement('div');
  line.className='row';
  line.textContent=text;
  parent.append(line);
  return line;
}
async function change(data) {
  const result = await api('profiles',data);
  el('output').textContent=result.password ? 'Temporary password for '+data.username+' — '+result.password : '';
  await list();
}
async function list() {
  const people=await api('profiles');
  el('#people').replaceChildren();
  for (const p of people.filter(p=>!p.admin)) {
    const line=row(el('#people'),p.username);
    if (!p.disabled) {
      const link=document.createElement('a');
      link.href='/dashboard?profile='+p.id;
      link.textContent='Schedule ↗';
      line.append(link);
    }
    for (const action of ['reset',p.disabled?'enable':'disable','remove']) {
      const label=action==='reset'?'Reset password':action[0].toUpperCase()+action.slice(1);
      button(line,label,async()=>{
        if(confirm(label+' for '+p.username+'?'+(action==='remove'?' This permanently deletes all their data.':'')))
          await change({action,id:p.id,username:p.username});
      });
    }
  }
}
for (const form of document.forms) form.onsubmit=event=>{
  event.preventDefault();
  const data=Object.fromEntries(new FormData(form));
  run(async()=>{
    if (form.id==='create') {
      await change({...data,action:'create'});
    } else {
      await api(form.id,{...data,remember:!!data.remember});
    }
    form.reset();
  });
};
if (el('#logout')) run(async()=>{
  user=await api('me');
  el('#name').textContent=user.username;
  el('#logout').onclick=()=>run(()=>api('logout',{}));
  if (user.temporary) {
    el('#message').textContent='Change your temporary password to continue. Then sign in again.';
    return;
  }
  el('#links').hidden=false;
  if (user.admin) {
    el('#admin').hidden=false;
    await list();
  }
  el('#devices').hidden=false;
  for(const device of await api('devices')) {
    const line=row(el('#devices'),new Date(device.created).toLocaleString()+
      (device.remembered?' · Remembered':'')+(device.current?' · This session':''));
    if (!device.current) button(line,'Revoke',async()=>{
      await api('devices',{device:device.device});
      line.remove();
    });
  }
});
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
