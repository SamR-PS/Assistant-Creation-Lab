const el = selector=>document.querySelector(selector);
let user;
const resetToken = location.hash.slice(1);
if (el('#reset')) history.replaceState(null,'','/reset');
async function api(path, data) {
  const headers = {'Content-Type':'application/json'};
  if (user) headers['X-Workspace']=String(user.id);
  const response = await fetch('/'+path,{method:data?'POST':'GET',headers,body:JSON.stringify(data)});
  const result = await response.json();
  if (result.next) {
    const resume=path==='login'&&result.next==='/'&&new URLSearchParams(location.search).get('view')==='aegis';
    location.replace(resume?'/aegis':result.next);
  }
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
  el('output').textContent=result.password ? 'Share this once privately. They must change it at first login. Temporary password for '+data.username+' — '+result.password : '';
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
    if(form.id==='aegis/access'){
      const button=el('#toggleAccess'),out=el('#accessResult');
      if(!confirm(button.textContent+' and sign out all other sessions?'))return;
      button.disabled=true;
      form.reset();
      try{
        const result=await api(form.id,{current:data.current,action:button.dataset.action});
        out.textContent=result.paused?'Member access paused.':'Member access restored.';
        await refreshSecurity();
      }catch(error){out.textContent=error.message;}
      finally{button.disabled=false;}
      return;
    }
    if (form.id==='reset') data.token=resetToken;
    if (form.id==='verify') data.email=el('#email [name=email]').value;
    if (form.id==='create') {
      await change({...data,action:'create'});
    } else {
      const result=await api(form.id,{...data,remember:!!data.remember});
      if(result.authenticator){
        el('#otpPrompt').hidden=false;
        form.elements.otp.focus();
        return;
      }
      if(result.challenge){
        if(data.otp){form.elements.otp.value='';el('#otpPrompt').firstChild.textContent='Enter a fresh authenticator code along with your email code';}
        el('#codePrompt').hidden=false;
        form.elements.loginCode.focus();
        return;
      }
      if(form.id==='email') {
        form.elements.current.value='';
        el('#verify').hidden=false;
        el('#mailStatus').textContent=result.message;
        return;
      }
      if(form.id==='forgot') el('[role=status]').textContent=result.message;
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
  el('#recovery').hidden=false;
  el('#email [name=email]').value=user.email||'';
  el('#mailStatus').textContent=!user.mailReady
    ? (user.admin?'To enable email, configure BREVO_API_KEY and MAIL_FROM in Cloudflare.':'Email is not enabled yet. Contact the owner for help.')
    : user.verified?'Verified. Sending a code will replace your recovery address and require verification again.'
    :'Verify your address to receive password reset links.';
  el('#email').hidden=!user.mailReady;
  el('#verify').hidden=!user.mailReady||!user.email||!!user.verified;
  if (user.admin) {
    const dedicated=location.pathname==='/aegis'||new URLSearchParams(location.search).get('view')==='aegis';
    el('#operations').hidden=dedicated;
    if(dedicated){
      document.title='Aegis · Security operations';
      el('main').classList.add('operations');
      el('#links').append(Object.assign(document.createElement('a'),{href:'/account',textContent:' · My account'}));
    }
    el('#aegis').hidden=false;
    el('#refreshSecurity').onclick=refreshSecurity;
    refreshSecurity();
    setInterval(()=>{
      if(!document.hidden&&!el('#emergency').open&&!el('#refreshSecurity').disabled)refreshSecurity();
    },120000);
    el('#admin').hidden=false;
    await list();
  }
  el('#trash').hidden=false;
  el('#trash').ontoggle=()=>{if(el('#trash').open)run(async()=>{
    const list=el('#deleted');
    list.replaceChildren();
    const items=await api('trash');
    if(!items.length)list.textContent='No recently deleted tasks.';
    for(const item of items){
      const line=row(list,item.name+' · '+new Date(item.removed).toLocaleDateString());
      button(line,'Restore',async()=>{await api('trash',{id:item.id});line.textContent='Restored';});
    }
  });};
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

// Keep the same input so password managers and the caret survive toggling.
for (const input of document.querySelectorAll('input[type=password]')) {
  const wrapper = document.createElement('div');
  wrapper.className = 'password-field';
  const label = input.closest('label');
  input.id = 'field-'+input.form.id.replace('/','-')+'-'+input.name;
  label.htmlFor = input.id;
  label.after(wrapper);
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.setAttribute('aria-controls',input.id);
  function reveal(visible) {
    input.type = visible ? 'text' : 'password';
    toggle.textContent = visible ? 'Hide' : 'Show';
    toggle.setAttribute('aria-label',toggle.textContent+' '+label.textContent.split(' ·')[0].toLowerCase());
  }
  wrapper.append(input,toggle);
  reveal(false);
  toggle.addEventListener('click',()=>{
    const start=input.selectionStart, end=input.selectionEnd;
    reveal(input.type==='password');
    input.focus({preventScroll:true});
    input.setSelectionRange(start,end);
  });
  input.form.addEventListener('submit',()=>reveal(false));
  document.addEventListener('visibilitychange',()=>{if(document.hidden) reveal(false);});
}

async function refreshSecurity(){
  const refresh=el('#refreshSecurity'),status=el('#securityStatus'),panel=el('#securityReport');
  refresh.disabled=true;
  status.textContent='Checking Aster…';
  const node=(tag,text)=>{
    const element=document.createElement(tag);
    element.textContent=text;
    return element;
  };
  try{
    const data=await api('aegis/summary');
    const {current,recent,week,alerts,lastRun,mail,push}=data;

    el('#securityNow').replaceChildren(...[
      ['Enabled accounts',current.enabled],['Valid sessions',current.sessions],['Limited networks',current.throttled]
    ].map(([label,value])=>{
      const card=document.createElement('div');
      card.append(node('dt',label),node('dd',value));
      return card;
    }));
    const labels={newBrowser:'New browsers',signedIn:'Sign-ins',failed:'Failed sign-ins',limited:'Blocked sign-ins',serverError:'Server errors',scheduledError:'Scheduler errors'};
    el('#securityEvents').replaceChildren(...Object.entries(labels).map(([key,label])=>{
      const row=document.createElement('tr');
      row.append(node('th',label),node('td',recent[key]),node('td',week[key]));
      return row;
    }));
    el('#securityServices').textContent=
      'Recovery email '+(mail?'configured':'not configured')+' · Push '+(push?'configured':'not configured')+
      '. Last completed reminder check '+(lastRun?new Date(lastRun).toLocaleString():'unavailable')+'. Delivery is unverified.';
    const peak=Math.max(1,...data.timeline.map(r=>r.total));
    el('#historyRows').replaceChildren(...data.timeline.map(r=>{
      const entry=node('div',new Date(r.latest).toLocaleString()+' · '+labels[r.kind]+' · '+r.total);
      entry.append(Object.assign(document.createElement('progress'),{max:peak,value:r.total}));
      return entry;
    }));
    if(!data.timeline.length)el('#historyRows').textContent='No activity recorded yet.';
    const button=el('#toggleAccess');
    button.dataset.action=data.paused?'unlock':'lock';
    button.textContent=data.paused?'Resume member access':'Pause member access';
    if(data.paused)alerts.unshift('Member access and scheduled push reminders are paused.');
    el('#protection').textContent='Authenticator '+(data.otp?'enabled':'off')+' · Weekly email '+(data.weekly?'configured':'off')+' · Owner email verification '+(data.emailStep?'enabled':'off')+' · Email alerts '+(data.alertsEnabled?'configured':'off');
    el('#securityAlerts').replaceChildren(...alerts.map(text=>node('li',text)));
    status.textContent='Worker and database responded · '+new Date(data.now).toLocaleString()+
      (alerts.length?'':' · No alert thresholds reached');
    panel.hidden=false;
  }catch{
    panel.hidden=true;
    status.textContent='Security report unavailable. Refresh or sign in again.';
  }finally{refresh.disabled=false;}
}
