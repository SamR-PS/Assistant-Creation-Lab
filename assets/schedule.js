const tasks = [];
const scopeNote = document.querySelector('#scope');
const accountLabel = document.querySelector('#accountScope');
const appStatus=document.querySelector('#appStatus');
const appStatusMessage=document.querySelector('#appStatusMessage');
const retryApp=document.querySelector('#retryApp');
let identity;
const mobileNavToggle=document.querySelector('#mobileNavToggle');
const mobileNavLinks=document.querySelector('#daymarkNavLinks');
function setMobileMenu(open){
  if(!mobileNavToggle||!mobileNavLinks)return;
  mobileNavToggle.setAttribute('aria-expanded',String(open));
  mobileNavToggle.setAttribute('aria-label',open?'Close navigation menu':'Open navigation menu');
  mobileNavLinks.classList.toggle('is-open',open);
}
mobileNavToggle?.addEventListener('click',()=>setMobileMenu(mobileNavToggle.getAttribute('aria-expanded')!=='true'));
mobileNavLinks?.querySelectorAll('a,button').forEach(link=>link.addEventListener('click',()=>setMobileMenu(false)));
document.addEventListener('click',event=>{if(!event.target.closest('nav'))setMobileMenu(false);});
document.addEventListener('keydown',event=>{if(event.key==='Escape')setMobileMenu(false);});
function updateStatus(message,state='loading'){
  if(!appStatus)return;
  appStatus.dataset.state=state;
  appStatus.setAttribute('role',state==='error'?'alert':'status');
  appStatusMessage.textContent=message;
  retryApp.hidden=state!=='error';
  appStatus.hidden=false;
}
function clearStatus(){if(appStatus)appStatus.hidden=true;}
updateStatus('Loading Daymark…');
retryApp?.addEventListener('click',event=>{event.preventDefault();location.reload();});
document.querySelector('#reloadApp')?.addEventListener('click',()=>location.reload());
function timedFetch(url,options={}){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),20000);
  return fetch(url,{...options,signal:options.signal||controller.signal}).finally(()=>clearTimeout(timer));
}
async function workspaceRequest(url, options={}) {
  const response = await timedFetch(url,{...options,headers:{...options.headers,'X-Workspace':String(identity)}});
  if(response.status===401)location.replace('/login');
  else if(response.status===403)location.replace('/account');
  else if(response.status===409)updateStatus('Your account changed. Reload Daymark to reconnect.', 'error');
  return response;
}
window.daymarkRequest = workspaceRequest;
async function loadScript(src) {
  const script = document.createElement('script');
  script.src = src;
  await new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(Error('A Daymark feature took too long to load.')),20000);
    script.onload = ()=>{clearTimeout(timer);resolve();};
    script.onerror = ()=>{clearTimeout(timer);reject(Error('A Daymark feature could not load.'));};
    document.body.append(script);
  });
}
async function start() {
  const meResponse=await timedFetch('/me');
  if(meResponse.status===401){location.replace('/login');throw Error('Your sign-in expired. Please sign in again.');}
  if(!meResponse.ok)throw Error('Daymark could not verify your account.');
  const me=await meResponse.json();
  if(!me.id)throw Error('Daymark could not verify your account.');
  identity = me.id;
  if (new URLSearchParams(location.search).has('profile')) history.replaceState(null,'','/dashboard');
  accountLabel.textContent='Signed in as '+me.username;
  scopeNote.textContent='This Daymark schedule belongs to your signed-in account. Each account has its own schedule.';
  const result = await workspaceRequest('/tasks');
  if (!result.ok) throw Error('Daymark could not load your tasks.');
  tasks.push(...await result.json());
  window.daymarkUserId = identity;
  await loadScript('/static/theme.js');
  await loadScript('/static/background.js');
  await loadScript('/static/recurrence.js');
  await loadScript('/static/app.js');
  await loadScript('/static/calendar.js');
  await loadScript('/static/records.js');
  await loadScript('/static/notifications.js');
  await loadScript('/static/assistant.js');
  await loadScript('/static/social.js');
  await loadScript('/js/widgets.js');
  window.daymarkStartupComplete=true;
  clearStatus();
}
start().catch(error=>{
  scopeNote.textContent='Your schedule did not load.';
  updateStatus(`${error?.name==='AbortError'?'Connection timed out. ':'Daymark failed to load. '}Check your connection and tap Retry.`, 'error');
});
window.addEventListener('pageshow',e=>{if(e.persisted) location.reload();});
