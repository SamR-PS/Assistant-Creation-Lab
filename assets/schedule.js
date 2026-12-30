const tasks = [];
const scopeNote = document.querySelector('#scope');
const accountLabel = document.querySelector('#accountScope');
let identity;
async function workspaceRequest(url, options={}) {
  const response = await fetch(url,{...options,headers:{...options.headers,'X-Workspace':String(identity)}});
  if ([401,403,409].includes(response.status)) location.replace('/dashboard');
  return response;
}
window.daymarkRequest = workspaceRequest;
async function loadScript(src) {
  const script = document.createElement('script');
  script.src = src;
  await new Promise((resolve,reject)=>{
    script.onload = resolve;
    script.onerror = reject;
    document.body.append(script);
  });
}
async function start() {
  const me = await (await fetch('/me')).json();
  identity = me.id;
  if (new URLSearchParams(location.search).has('profile')) history.replaceState(null,'','/dashboard');
  accountLabel.textContent='Signed in as '+me.username;
  scopeNote.textContent='This Daymark schedule belongs to your signed-in account. Each account has its own schedule.';
  const result = await workspaceRequest('/tasks');
  if (!result.ok) throw Error();
  tasks.push(...await result.json());
  window.daymarkUserId = identity;
  await loadScript('/static/theme.js');
  await loadScript('/static/background.js');
  await loadScript('/static/app.js');
  await loadScript('/static/calendar.js');
  await loadScript('/static/records.js');
  loadScript('/static/notifications.js').catch(()=>document.querySelector('#reminderSettings').disabled=true);
  await loadScript('/static/assistant.js');
  await loadScript('/static/social.js');
  await loadScript('/js/widgets.js');
}
start().catch(()=>scopeNote.textContent='Could not load the schedule. Please reload.');
window.addEventListener('pageshow',e=>{if(e.persisted) location.reload();});
