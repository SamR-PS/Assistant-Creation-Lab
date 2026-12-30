const tasks = [];
const profiles = document.querySelector('#profiles');
const scopeNote = document.querySelector('#scope');
const selectedProfile = new URLSearchParams(location.search).get('profile');
let identity;
async function workspaceRequest(url, options={}) {
  if (selectedProfile && url.startsWith('/tasks')) url += '?profile='+encodeURIComponent(selectedProfile);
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
  const people = me.admin ? await (await workspaceRequest('/profiles')).json() : [me];
  for (const person of people.filter(p=>!p.disabled)) {
    profiles.add(new Option(person.username,person.id));
  }
  profiles.value = selectedProfile || me.id;
  if (!profiles.value) return location.replace('/dashboard');
  profiles.disabled = !me.admin;
  profiles.onchange = () => location.assign('/dashboard?profile='+profiles.value);
  const own = Number(profiles.value)===me.id;
  scopeNote.textContent = own ? 'Your schedule is visible to the administrator. Your work logs and briefings are private.'
    : 'Managing '+profiles.selectedOptions[0].text+'’s schedule. Changes are visible to them.';
  if (!own) {
    for (const el of document.querySelectorAll('#records,#briefing,#assistant,#assistantLauncher,#content-calendar,#daymarkWidgets,#priorityTab,#reminderSettings,[href="#records"],[href="#briefing"],[href="#assistant"],[href="#content-calendar"]')) el.remove();
    document.querySelector('#linked').style.display='none';
  }
  const result = await workspaceRequest('/tasks');
  if (!result.ok) throw Error();
  tasks.push(...await result.json());
  window.daymarkUserId = identity;
  await loadScript('/static/theme.js');
  await loadScript('/static/background.js');
  await loadScript('/static/app.js');
  await loadScript('/static/calendar.js');
  if (own) {
    await loadScript('/static/records.js');
    loadScript('/static/notifications.js').catch(()=>document.querySelector('#reminderSettings').disabled=true);
    await loadScript('/static/assistant.js');
    await loadScript('/static/social.js');
  }

  if (own) await loadScript('/js/widgets.js');
}
start().catch(()=>scopeNote.textContent='Could not load the schedule. Please reload.');
window.addEventListener('pageshow',e=>{if(e.persisted) location.reload();});
