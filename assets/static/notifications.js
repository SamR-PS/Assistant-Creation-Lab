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

  async function registerNotifications(){
    if(!('serviceWorker' in navigator))return null;
    try{
      notificationRegistration=await navigator.serviceWorker.register('/service-worker.js',{scope:'/'});
      await navigator.serviceWorker.ready;
      return notificationRegistration;
    }catch{return null;}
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
        if (task.status==='Completed') continue;
        const work = preferences.workday && task.planned===today;
        const target = preferences.due && task.target===today;
        const due = preferences.due && task.due===today;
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
        if (!['Meeting','Event'].includes(item.kind) || item.done || !item.time) continue;
        const itemLead=Number.isInteger(item.reminder_minutes)?item.reminder_minutes:lead;
        const start = new Date(`${item.day}T${item.time}:00`);
        const reminder = new Date(start.getTime()-itemLead*60000);
        const active = itemLead===0 ? now>=start && now<new Date(start.getTime()+60000) : now>=reminder && now<start;
        if (active && saveSent(`event:${item.id}:${today}`)) {
          const remaining=Math.max(0,Math.ceil((start-now)/60000));
          say(remaining?`${item.kind} in ${remaining} minutes`:`${item.kind} starting now`,`${item.title} · Starts at ${item.time}`,`event-${item.id}-${today}`);
        }
      }
    }
    if(preferences.followups){
      for(const item of records){
        if(item.done||item.follow_up!==today)continue;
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
  form.onsubmit=event=>{
    event.preventDefault();
    const values=new FormData(form);
    preferences={workday:values.has('workday'),due:values.has('due'),followups:values.has('followups'),meetings:values.has('meetings'),daily:values.has('daily'),
      meetingLead:Number(values.get('meetingLead')),checkinTime:String(values.get('checkinTime'))};
    try { localStorage.setItem(storageKey,JSON.stringify(preferences)); } catch {}
    dialog.close();
    check();
  };
  $('#reminderToast button').onclick=()=>{clearTimeout(toastTimer);$('#reminderToast').hidden=true;};
  window.addEventListener('recordsChanged',reloadRecords);
  window.addEventListener('tasksChanged',check);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden) check();});
  fill();
  registerNotifications();
  reloadRecords();
  setInterval(check,30000);
})();
