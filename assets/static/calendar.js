(() => {
  const $ = selector => document.querySelector(selector);
  const grid = $('#calendarGrid'), heading = $('#calendarHeading'), hints = $('#calendarHints');
  if (!grid || !heading || !hints) return;
  const today = new Date();
  today.setHours(12,0,0,0);
  const keyOf = date => [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
  const fromKey = key => new Date(key+'T12:00:00');
  const move = (date,days) => { const next=new Date(date); next.setDate(next.getDate()+days); return next; };
  const startWeek = date => move(date,-((date.getDay()+6)%7));
  const monthStart = date => new Date(date.getFullYear(),date.getMonth(),1,12);
  const fmt = (date,options) => date.toLocaleDateString(undefined,options);
  const mins = time => { const [h,m]=time.split(':').map(Number); return h*60+m; };
  const duration = minutes => minutes>=60 ? `${Math.floor(minutes/60)}h${minutes%60?` ${minutes%60}m`:''}` : `${minutes}m`;
  const isoToday=keyOf(today);
  let focus=new Date(today), view='week', records=[], posts=[];
  const request=(url,options={})=>window.daymarkRequest?window.daymarkRequest(url,options):fetch(url,options);

  function dateKeys(){
    if(view==='day') return [keyOf(focus)];
    if(view==='week') return Array.from({length:7},(_,i)=>keyOf(move(startWeek(focus),i)));
    const first=startWeek(monthStart(focus));
    return Array.from({length:42},(_,i)=>keyOf(move(first,i)));
  }
  function title(){
    if(view==='day') return fmt(focus,{weekday:'long',month:'long',day:'numeric',year:'numeric'});
    if(view==='month') return fmt(focus,{month:'long',year:'numeric'});
    const start=startWeek(focus),end=move(start,6);
    return `${fmt(start,{month:'short',day:'numeric'})} – ${fmt(end,{month:'short',day:'numeric',year:'numeric'})}`;
  }
  function dayEvents(key){
    const tasks=window.daymarkTasks||[];
    const events=[];
    for(const master of tasks){
      const task=window.daymarkRecurrence.taskAt(master,key);if(!task)continue;
      if(task.planned===key) events.push({type:'task',task,label:task.name,kind:'planned',time:task.start_time||'',minutes:Number(task.minutes)||0});
      if(task.target===key) events.push({type:'task',task,label:'Target · '+task.name,kind:'deadline'});
      if(task.due===key) events.push({type:'task',task,label:'Due · '+task.name,kind:'deadline'});
    }
    for(const master of records){
      const record=window.daymarkRecurrence.recordAt(master,key);if(!record)continue;
      if(record.day===key) events.push({type:'record',record,label:(record.occurrenceSkipped?'Skipped · ':'')+record.title,kind:record.occurrenceSkipped?'skipped':record.kind,time:record.time||'',minutes:record.kind==='Meeting'?60:0});
      if(!record.occurrenceSkipped&&record.follow_up===key && record.day!==key) events.push({type:'record',record,label:'Follow-up · '+record.title,kind:'follow-up'});
    }
    for(const post of posts) if(post.scheduled===key)
      events.push({type:'content',post,label:`${post.platform} · ${post.caption.slice(0,64)}`,kind:'content'});
    return events.sort((a,b)=>(a.time||'').localeCompare(b.time||'')||a.label.localeCompare(b.label));
  }
  function addHint(message,alert=false){
    const el=document.createElement('span');el.className='calendar-hint'+(alert?' alert':'');el.textContent=message;hints.append(el);
  }
  function updateHints(keys){
    hints.replaceChildren();
    let issue=false;
    for(const key of keys){
      const events=dayEvents(key);
      const workload=(window.daymarkTasks||[]).map(t=>window.daymarkRecurrence.taskAt(t,key)).filter(Boolean)
        .filter(t=>t.planned===key&&t.status!=='Completed'&&!t.occurrenceDone).reduce((sum,t)=>sum+(Number(t.minutes)||0),0)
        +records.map(r=>window.daymarkRecurrence.recordAt(r,key)).filter(r=>r&&!r.occurrenceSkipped&&r.kind==='Meeting'&&!r.done).length*60;
      if(workload>360){
        const candidates=Array.from({length:7},(_,i)=>keyOf(move(fromKey(key),i+1))).map(day=>({day,load:(window.daymarkTasks||[])
          .map(t=>window.daymarkRecurrence.taskAt(t,day)).filter(t=>t&&t.planned===day&&t.status!=='Completed'&&!t.occurrenceDone).reduce((sum,t)=>sum+(Number(t.minutes)||0),0)+
          records.map(r=>window.daymarkRecurrence.recordAt(r,day)).filter(r=>r&&!r.occurrenceSkipped&&r.kind==='Meeting'&&!r.done).length*60})).filter(item=>item.load<360).sort((a,b)=>a.load-b.load);
        const suggestion=candidates[0];
        addHint(`${fmt(fromKey(key),{weekday:'short'})}: ${duration(workload)} planned — ${suggestion?`consider moving flexible work to ${fmt(fromKey(suggestion.day),{weekday:'short',month:'short',day:'numeric'})} (${duration(suggestion.load)} scheduled).`:'no lighter day found this week; review your time blocks.'}`,true);issue=true;
      }
      const timed=events.filter(e=>e.time&&e.minutes).map(e=>({name:e.label,start:mins(e.time),end:mins(e.time)+e.minutes})).sort((a,b)=>a.start-b.start);
      for(let i=1;i<timed.length;i++) if(timed[i].start<timed[i-1].end){
        addHint(`${fmt(fromKey(key),{weekday:'short'})}: ${timed[i-1].name} overlaps ${timed[i].name}.`,true);issue=true;
      }
    }
    if(!issue) addHint('Tip: drag a task onto another day to reschedule it. Completed status and linked records stay attached.');
    if(view==='month') addHint('Month view shows dates; choose Week or Day to see more detail.');
  }
  async function reschedule(task,key){
    if(key>task.target){ addHint(`Couldn’t move “${task.name}”: choose a day on or before its target date, or edit the target first.`,true);return; }
    for(const depId of task.dependencies||[]){
      const dependency=(window.daymarkTasks||[]).find(item=>item.id===depId);
      if(dependency&&dependency.planned>key){addHint(`Move “${dependency.name}” first; it is a prerequisite.`,true);return;}
    }
    const dependents=(window.daymarkTasks||[]).filter(item=>(item.dependencies||[]).includes(task.id));
    if(dependents.some(item=>item.planned<key)){addHint('A dependent task is scheduled before this one. Move it first or edit the dependency.',true);return;}
    const response=await request('/tasks/'+task.id,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({...task,planned:key})});
    if(!response.ok){const body=await response.json().catch(()=>({}));addHint(body.error||'Could not reschedule this task.',true);return;}
    task.planned=key;
    window.daymarkChoose(key);
  }
  function eventButton(event,key){
    const button=document.createElement('button');
    const recordType=event.type==='record'?(event.record?.kind||'record').toLowerCase().replace(/\s+/g,'-'):'';
    button.className='calendar-item'+(event.type==='task'&&event.kind==='planned'?' work':'')+
      (event.type==='record'?' record '+recordType:'')+(event.type==='content'?' content':'')+
      (event.kind==='deadline'?' deadline':'')+(event.kind==='Meeting'?' meeting':'')+(event.kind==='skipped'?' skipped':'')+
      ((event.type==='task'?event.task: event.record)?.repeat?.frequency?' repeating':'')+
      (event.type==='task'&&event.task.occurrenceDone?' completed':'');
    if(event.type==='record'&&['Meeting','Event'].includes(event.record?.kind))button.classList.add('meeting');
    if(event.kind==='follow-up')button.classList.add('follow-up');
    button.type='button';
    button.title=(event.time?event.time+' · ':'')+event.label+(event.type==='task'&&event.task.repeat?.frequency?' · '+window.daymarkRecurrence.label(event.task.repeat):event.type==='record'&&event.record.repeat?.frequency?' · '+window.daymarkRecurrence.label(event.record.repeat):'');
    if(event.type==='task'&&(event.task.dependencies||[]).some(id=>(window.daymarkTasks||[]).some(item=>item.id===id&&item.status!=='Completed'))){
      button.classList.add('blocked');button.title='Prerequisite not complete · '+button.title;
    }
    if(event.time){const time=document.createElement('span');time.className='event-time';time.textContent=event.time;button.append(time);}
    button.append(document.createTextNode(event.label));
    if(event.type==='task'&&event.kind==='planned'){
      button.draggable=!event.task.repeat?.frequency;
      button.addEventListener('dragstart',e=>{e.dataTransfer.setData('text/daymark-task',String(event.task.id));e.dataTransfer.effectAllowed='move';});
    }
    button.onclick=()=>event.type==='task'?window.daymarkEditTask?.(event.task,event.task.occurrenceDate):event.type==='record'?window.daymarkEditRecord?.(event.record,event.record.occurrenceDate):window.daymarkEditPost?.(event.post);
    return button;
  }
  const tabs=document.querySelectorAll('[data-calendar-view]');
  function selectDate(date,nextView=view){
    view=nextView;
    window.daymarkChoose(keyOf(date));
  }
  function inMonth(year,month){
    const last=new Date(year,month+1,0,12).getDate();
    return new Date(year,month,Math.min(last,focus.getDate()),12);
  }
  function overview(){
    const year=focus.getFullYear(), quarter=Math.floor(focus.getMonth()/3);
    const annual=view==='year', first=annual?0:quarter*3;
    heading.textContent=annual?String(year):'Q'+(quarter+1)+' · '+year;
    hints.replaceChildren();
    addHint('Blue dots show planned work; orange dots show targets or deadlines. In day, week, and month views, colors match the key above the calendar. Select a month or day to open it.');
    for(let month=first;month<first+(annual?12:3);month++){
      const start=new Date(year,month,1,12);
      const card=document.createElement('div');
      card.className='mini-month';
      const title=document.createElement('button');
      title.textContent=fmt(start,{month:'long'});
      title.className='mini-title';
      title.onclick=()=>selectDate(inMonth(year,month),'month');
      card.append(title);
      for(const name of ['M','T','W','T','F','S','S']){
        const label=document.createElement('span');
        label.textContent=name;
        card.append(label);
      }
      for(let i=0;i<(start.getDay()+6)%7;i++) card.append(document.createElement('span'));
      for(let date=start;date.getMonth()===month;date=move(date,1)){
        const day=new Date(date), key=keyOf(day), events=dayEvents(key);
        const button=document.createElement('button');
        button.className='mini-date';
        button.textContent=day.getDate();
        button.title=[fmt(day,{dateStyle:'full'}),...events.map(e=>e.label)].join(' · ');
        button.setAttribute('aria-label',button.title);
        if(key===isoToday) button.setAttribute('aria-current','date');
        if(key===keyOf(focus)) button.classList.add('chosen');
        if(events.some(e=>e.kind==='deadline')) button.classList.add('due-dot');
        if(events.some(e=>e.kind!=='deadline')) button.classList.add('work-dot');
        button.onclick=()=>selectDate(day,'day');
        card.append(button);
      }
      grid.append(card);
    }
  }
  function render(){
    focus=fromKey(window.daymarkDate||isoToday);
    tabs.forEach(tab=>tab.setAttribute('aria-pressed',String(tab.dataset.calendarView===view)));

    heading.textContent=title();
    grid.dataset.view=view;
    grid.replaceChildren();
    if(view==='quarter'||view==='year') return overview();
    const keys=dateKeys();
    if(view!=='day') for(const name of ['Mon','Tue','Wed','Thu','Fri','Sat','Sun']){
      const label=document.createElement('div');label.className='calendar-day weekday';label.textContent=name;grid.append(label);
    }
    const currentMonth=focus.getMonth();
    for(const key of keys){
      const date=fromKey(key), cell=document.createElement('div');
      cell.className='calendar-day'+(key===isoToday?' is-today':'')+(view==='month'&&date.getMonth()!==currentMonth?' outside':'');
      const top=document.createElement('div');top.className='calendar-day-head';
      const dayButton=document.createElement('button');dayButton.type='button';dayButton.textContent=String(date.getDate());dayButton.title=fmt(date,{dateStyle:'full'});
      dayButton.onclick=()=>selectDate(date,'day');
      if(key===keyOf(focus)) cell.classList.add('chosen');
      top.append(dayButton);
      if(view==='week'||view==='day'){const wd=document.createElement('span');wd.className='weekday-label';wd.textContent=fmt(date,{weekday:'short'});top.prepend(wd);}
      cell.append(top);
      const list=document.createElement('div');list.className='calendar-items';
      for(const item of dayEvents(key)) list.append(eventButton(item,key));
      cell.append(list);
      cell.addEventListener('dragover',e=>{if(e.dataTransfer.types.includes('text/daymark-task')){e.preventDefault();cell.classList.add('drop-target');}});
      cell.addEventListener('dragleave',()=>cell.classList.remove('drop-target'));
      cell.addEventListener('drop',async e=>{
        const id=Number(e.dataTransfer.getData('text/daymark-task'));
        const task=(window.daymarkTasks||[]).find(item=>item.id===id);
        cell.classList.remove('drop-target');
        if(task&&task.planned!==key){e.preventDefault();try{await reschedule(task,key);}catch{addHint('Could not reschedule this task.',true);}}
      });
      grid.append(cell);
    }
    updateHints(keys);
  }
  tabs.forEach(tab=>tab.onclick=()=>selectDate(focus,tab.dataset.calendarView));
  function step(direction){
    const months={month:1,quarter:3,year:12}[view];
    selectDate(months?inMonth(focus.getFullYear(),focus.getMonth()+months*direction)
      :move(focus,direction*(view==='week'?7:1)));
  }
  $('#calendarPrev').onclick=()=>step(-1);
  $('#calendarNext').onclick=()=>step(1);
  $('#calendarToday').onclick=()=>selectDate(new Date());
  async function loadRecords(){try{const response=await request('/records');if(response.ok)records=await response.json();}catch{}render();}
  async function loadContent(){try{const response=await request('/content');if(response.ok)posts=await response.json();}catch{}render();}
  window.addEventListener('tasksChanged',render);
  window.addEventListener('recordsChanged',loadRecords);
  window.addEventListener('contentChanged',loadContent);
  render();
  if($('#records')) loadRecords();
  if($('#content-calendar')) loadContent();
})();
