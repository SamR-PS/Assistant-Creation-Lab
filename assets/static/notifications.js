(() => {
  const $ = selector => document.querySelector(selector);
  const dialog = $('#reminderDialog'), form = $('#reminderForm');
  const userId = window.daymarkUserId;
  const storageKey = `daymark-reminders:${userId}`;
  const firedKey = `${storageKey}:sent`;
  const defaults = {workday:true,due:true,followups:true,meetings:true,meetingLead:15,daily:true,checkinTime:'09:00'};
  const read = (key,fallback) => {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
    catch { return fallback; }
  };
  let preferences = {...defaults,...read(storageKey,{})};
  let records = [];
  let toastTimer;
  let sent = read(firedKey,[]);
  let notificationRegistration=null;
  let pushSubscription=null;
  const request=(url,options={})=>window.daymarkRequest?window.daymarkRequest(url,options):fetch(url,options);
  const jsonRequest=(url,method='GET',body)=>request(url,{method,headers:body?{'Content-Type':'application/json'}:{},...(body?{body:JSON.stringify(body)}:{})});
  const timezone=()=>{try{return Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC';}catch{return 'UTC';}};
  const base64Bytes=value=>{
    const normalized=value.replace(/-/g,'+').replace(/_/g,'/');
    const raw=atob(normalized+'='.repeat((4-normalized.length%4)%4));
    return Uint8Array.from(raw,char=>char.charCodeAt(0));
  };

  async function registerNotifications(){
    if(!('serviceWorker' in navigator))return null;
    try{
      notificationRegistration=await navigator.serviceWorker.register('/service-worker.js',{scope:'/'});
      await navigator.serviceWorker.ready;
      return notificationRegistration;
    }catch{return null;}
  }

  async function syncPushSubscription(subscription=pushSubscription){
    if(!subscription)return;
    const response=await jsonRequest('/push/subscribe','POST',{subscription:subscription.toJSON(),preferences,timezone:timezone()});
    if(!response.ok){const result=await response.json().catch(()=>({}));throw Error(result.error||'Could not save this device subscription.');}
    pushSubscription=subscription;
  }

  function updatePushControls(message){
    const supported='serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
    const status=$('#phonePushStatus');
    if(message)status.textContent=message;
    else if(pushSubscription)status.textContent='Phone push is enabled for this device.';
    else if(!supported)status.textContent='Phone push is unavailable in this browser. On iPhone or iPad, install Daymark from Safari using Share → Add to Home Screen, then open it there.';
    else status.textContent='Phone push is off for this device.';
    $('#enablePhonePush').hidden=!!pushSubscription;
    $('#enablePhonePush').disabled=!supported;
    $('#testPhonePush').disabled=!pushSubscription;
    $('#disablePhonePush').hidden=!pushSubscription;
  }

  async function loadPushSubscription(){
    if(!('PushManager' in window)||!('serviceWorker' in navigator)){updatePushControls();return;}
    const registration=await registerNotifications();
    if(!registration){updatePushControls('Could not start the notification service worker.');return;}
    pushSubscription=await registration.pushManager.getSubscription();
    if(pushSubscription){
      try{await syncPushSubscription(pushSubscription);}
      catch(error){updatePushControls(error.message);return;}
    }
    updatePushControls();
  }

  async function enablePhonePush(){
    if(!('PushManager' in window)||!('serviceWorker' in navigator)||!('Notification' in window))return updatePushControls();
    if(!window.isSecureContext){updatePushControls('Phone push requires a secure HTTPS connection.');return;}
    try{
      const registration=await registerNotifications();
      if(!registration)throw Error('Could not start the notification service worker.');
      if(Notification.permission!=='granted'){
        const permission=await Notification.requestPermission();
        if(permission!=='granted')throw Error('Allow notifications in your device or browser settings, then try again.');
      }
      const keyResponse=await jsonRequest('/push/key');
      const keyData=await keyResponse.json().catch(()=>({}));
      if(!keyResponse.ok)throw Error(keyData.error||'Phone push is not configured on the server yet.');
      const subscription=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:base64Bytes(keyData.publicKey)});
      await syncPushSubscription(subscription);
      updatePushControls('Phone push is enabled. Scheduled reminders can arrive when Daymark is closed.');
    }catch(error){updatePushControls(error.message||'Phone push could not be enabled.');}
  }

  function saveSent(key) {
    if (sent.includes(key)) return false;
    sent.push(key);
    sent = sent.slice(-200);
    try { localStorage.setItem(firedKey,JSON.stringify(sent)); } catch {}
    return true;
  }
  function dateKey(date) {
    return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
  }
  async function say(title,message,tag) {
    const toast = $('#reminderToast');
    toast.querySelector('strong').textContent = title;
    toast.querySelector('span').textContent = message;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(()=>toast.hidden=true,18000);
    if ('Notification' in window && Notification.permission==='granted') {
      try {
        const options={body:message,tag,icon:'/static/aster-icon.png',badge:'/static/aster-icon.png'};
        if(notificationRegistration?.showNotification){
          await notificationRegistration.showNotification(title,options);
        }else{
          const notification=new Notification(title,options);
          notification.onclick=()=>{window.focus();notification.close();};
        }
      } catch {}
    }
  }
  async function reloadRecords() {
    try {
      const response = await fetch('/records');
      if (response.ok) records = await response.json();
    } catch {}
    check();
  }
  function check() {
    const now = new Date(), today = dateKey(now);
    const hm = `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;
    const tasks = window.daymarkTasks || [];
    if (preferences.workday || preferences.due) {
      for (const task of tasks) {
        const occurrence=task.repeat?.frequency?window.daymarkRecurrence.taskAt(task,today):task;
        if (!occurrence||task.status==='Completed'||occurrence.occurrenceDone) continue;
        const work = preferences.workday && occurrence.planned===today;
        const target = preferences.due && occurrence.target===today;
        const due = preferences.due && occurrence.due===today;
        if ((work||due||target) && saveSent(`task:${today}:${task.id}`)) {
          const why = work && due ? 'Planned work and official due date are today.' : due ? 'This task is officially due today.' : target ? 'This is the target completion date.' : 'This task is planned for today.';
          say(due?'Task due today':target?'Target completion today':'Task planned today',`${task.name} · ${why}`,`task-${task.id}-${today}`);
        }
      }
    }
    if (preferences.daily && hm>=preferences.checkinTime && saveSent(`checkin:${today}`)) {
      say('Daily check-in','Review today’s priorities and update your progress.','daily-checkin-'+today);
    }
    if (preferences.meetings) {
      const lead = Number(preferences.meetingLead)||0;
      for (const item of records) {
        const occurrence=item.repeat?.frequency?window.daymarkRecurrence.recordAt(item,today):item;
        if (!occurrence||occurrence.occurrenceSkipped||!['Meeting','Event'].includes(item.kind) || item.done || !item.time) continue;
        const itemLead=Number.isInteger(item.reminder_minutes)?item.reminder_minutes:lead;
        const start = new Date(`${occurrence.day}T${item.time}:00`);
        const reminder = new Date(start.getTime()-itemLead*60000);
        const active = itemLead===0 ? now>=start && now<new Date(start.getTime()+60000) : now>=reminder && now<start;
        if (active && saveSent(`event:${item.id}:${occurrence.day}`)) {
          const remaining=Math.max(0,Math.ceil((start-now)/60000));
          say(remaining?`${item.kind} in ${remaining} minutes`:`${item.kind} starting now`,`${item.title} · Starts at ${item.time}`,`event-${item.id}-${occurrence.day}`);
        }
      }
    }
    if(preferences.followups){
      for(const item of records){
        const occurrence=item.repeat?.frequency?window.daymarkRecurrence.recordAt(item,today):item;
        if(!occurrence||occurrence.occurrenceSkipped||item.done||occurrence.follow_up!==today)continue;
        if(saveSent(`followup:${item.id}:${today}`))say('Follow-up due today',item.title,`followup-${item.id}-${today}`);
      }
    }
  }
  function fill() {
    for (const key of ['workday','due','followups','meetings','daily']) form.elements[key].checked=!!preferences[key];
    form.elements.meetingLead.value=preferences.meetingLead;
    form.elements.checkinTime.value=preferences.checkinTime;
    const line = $('#notificationPermission');
    if (!('Notification' in window)) line.textContent='Browser notifications are not supported here. On iPhone or iPad, add Daymark to your Home Screen and open it there.';
    else if (Notification.permission==='granted') line.textContent='Browser notifications are allowed on this device.';
    else if (Notification.permission==='denied') line.textContent='Notifications are blocked in browser settings. Allow them there to receive browser alerts.';
    else line.textContent='Allow notifications in the prompt to receive browser alerts.';
    $('#enableBrowserNotifications').disabled=!('Notification' in window)||Notification.permission==='granted';
    $('#testBrowserNotifications').disabled=!('Notification' in window)||Notification.permission!=='granted';
    updatePushControls();
  }
  $('#reminderSettings').onclick=()=>{ fill(); dialog.showModal(); };
  $('#closeReminders').onclick=()=>dialog.close();
  $('#enableBrowserNotifications').onclick=async()=>{
    if (!('Notification' in window)) return fill();
    try { await Notification.requestPermission(); } catch {}
    if(Notification.permission==='granted')await registerNotifications();
    fill();
    if (Notification.permission==='granted') say('Notifications enabled','Daymark can show browser alerts on this device.','notifications-enabled');
  };
  $('#testBrowserNotifications').onclick=async()=>{
    if(!('Notification' in window)||Notification.permission!=='granted')return fill();
    if(!notificationRegistration)await registerNotifications();
    say('Daymark test notification','Browser notifications are working on this device.','daymark-test-'+Date.now());
  };
  $('#enablePhonePush').onclick=enablePhonePush;
  $('#testPhonePush').onclick=async()=>{
    const response=await jsonRequest('/push/test','POST',{}),result=await response.json().catch(()=>({}));
    updatePushControls(response.ok?'A test notification was sent to this device.':result.error||'Could not send the test notification.');
  };
  $('#disablePhonePush').onclick=async()=>{
    if(!pushSubscription)return;
    try{
      const endpoint=pushSubscription.endpoint;
      await pushSubscription.unsubscribe();
      await jsonRequest('/push/unsubscribe','POST',{endpoint});
      pushSubscription=null;updatePushControls('Phone push is off for this device.');
    }catch{updatePushControls('Could not turn off phone push.');}
  };
  form.onsubmit=event=>{
    event.preventDefault();
    const values=new FormData(form);
    preferences={workday:values.has('workday'),due:values.has('due'),followups:values.has('followups'),meetings:values.has('meetings'),daily:values.has('daily'),
      meetingLead:Number(values.get('meetingLead')),checkinTime:String(values.get('checkinTime'))};
    try { localStorage.setItem(storageKey,JSON.stringify(preferences)); } catch {}
    if(pushSubscription)syncPushSubscription().catch(error=>updatePushControls(error.message));
    dialog.close();
    check();
  };
  $('#reminderToast button').onclick=()=>{clearTimeout(toastTimer);$('#reminderToast').hidden=true;};
  window.addEventListener('recordsChanged',reloadRecords);
  window.addEventListener('tasksChanged',check);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden) check();});
  fill();
  registerNotifications();
  loadPushSubscription();
  reloadRecords();
  setInterval(check,30000);
})();
