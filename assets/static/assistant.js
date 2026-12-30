(() => {
  const $=selector=>document.querySelector(selector);
  const root=$('#assistant');
  if(!root)return;
  const launcher=$('#assistantLauncher'), input=$('#assistantRequest');
  const beta=$('#betaMode'), ai=$('#aiMode'), state=$('#assistantState');
  const message=$('#assistantMessage'), draft=$('#betaDraft');
  const today=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');};
  const iso=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  const addDays=(key,n)=>{const d=new Date(key+'T12:00:00');d.setDate(d.getDate()+n);return iso(d);};
  launcher.onclick=()=>{root.hidden=!root.hidden;launcher.setAttribute('aria-expanded',String(!root.hidden));launcher.setAttribute('aria-label',root.hidden?'Open Astra assistant':'Close Astra assistant');if(!root.hidden)input.focus();};
  document.querySelector('nav a[href="#assistant"]')?.addEventListener('click',e=>{e.preventDefault();root.hidden=false;launcher.setAttribute('aria-expanded','true');input.focus();});
  root.querySelector('.line').insertAdjacentHTML('beforeend','<button id="closeAstra" type="button" aria-label="Close Astra">×</button>');
  $('#closeAstra').onclick=()=>{root.hidden=true;launcher.setAttribute('aria-expanded','false');launcher.setAttribute('aria-label','Open Astra assistant');launcher.focus();};
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!root.hidden){root.hidden=true;launcher.setAttribute('aria-expanded','false');launcher.focus();}});
  const context=()=>({today:today(),selected:window.daymarkDate||today()});
  function show(text){const answer=$('#scheduleAnswer');answer.hidden=false;answer.textContent=text;}
  function summarize(mode){
    const {today:now,selected}=context(), start=mode==='day'?selected:now, end=mode==='week'?addDays(start,6):start, entries=[];
    for(const task of window.daymarkTasks||[]){if(task.status==='Completed')continue;
      if(mode==='due'||(task.due>=start&&task.due<=end))entries.push(task.due+' · '+(task.due<now?'Overdue':'Due')+' · '+task.name);
      if(mode!=='due'&&task.planned>=start&&task.planned<=end)entries.push(task.planned+' '+(task.start_time||'')+' · '+task.name+' · '+task.minutes+' min');}
    if(mode!=='due')for(const r of window.daymarkRecords||[]){if(r.done||r.kind==='Work log')continue;
      if(r.day>=start&&r.day<=end)entries.push(r.day+' '+(r.time||'')+' · '+r.kind+' · '+r.title);
      if(r.follow_up>=start&&r.follow_up<=end)entries.push(r.follow_up+' · Follow up · '+r.title);}
    show((mode==='due'?'Open deadlines':mode==='week'?start+' – '+end:start)+'\n'+(entries.sort().join('\n')||'No open items found.'));
  }
  $('#reviewDay').onclick=()=>summarize('day');$('#reviewWeek').onclick=()=>summarize('week');$('#reviewDeadlines').onclick=()=>summarize('due');
  function chooseMode(which){const useBeta=which==='beta';beta.setAttribute('aria-pressed',String(useBeta));ai.setAttribute('aria-pressed',String(!useBeta));
    $('#betaComposer').hidden=!useBeta;$('#aiModePanel').hidden=useBeta;state.textContent=useBeta?'Beta ready':'AI under construction';
    state.classList.toggle('under-construction',!useBeta);if(!useBeta)draft.hidden=true;}
  beta.onclick=()=>chooseMode('beta');ai.onclick=()=>chooseMode('ai');
  const monthNames=['january','february','march','april','may','june','july','august','september','october','november','december'];
  const weekdays=['sunday','monday','tuesday','wednesday','thursday','friday','saturday'];
  function parseDate(text){
    const t=text.toLowerCase(), now=new Date();let m,day,month,year;
    if(/\btoday\b/.test(t))return {value:iso(now),label:'today'};
    if(/\btomorrow\b/.test(t)){const d=new Date(now);d.setDate(d.getDate()+1);return {value:iso(d),label:'tomorrow'};}
    m=t.match(/\b(20\d{2})-(\d{1,2})-(\d{1,2})\b/);
    if(m){year=+m[1];month=+m[2]-1;day=+m[3];}
    if(!m){
      const names=monthNames.join('|');
      m=t.match(new RegExp('\\b('+names+')\\s+(\\d{1,2})(?:st|nd|rd|th)?(?:,?\\s+(20\\d{2}))?\\b'));
      if(m){month=monthNames.indexOf(m[1]);day=+m[2];year=m[3]?+m[3]:now.getFullYear();}
    }
    if(!m){const names=monthNames.join('|');m=t.match(new RegExp('\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+of\\s+('+names+')(?:,?\\s+(20\\d{2}))?\\b'));
      if(m){day=+m[1];month=monthNames.indexOf(m[2]);year=m[3]?+m[3]:now.getFullYear();}}
    if(m){let d=new Date(year,month,day,12);if(d.getFullYear()!==year||d.getMonth()!==month||d.getDate()!==day)throw Error('That date doesn’t look valid. Check the day and month.');
      if(!m[3]&&d<new Date(now.getFullYear(),now.getMonth(),now.getDate(),12))d.setFullYear(year+1);
      return {value:iso(d),label:'the date in your message'};}
    m=t.match(/\b(next\s+)?(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/);
    if(m){const wanted=weekdays.indexOf(m[2]),d=new Date(now);let offset=(wanted-d.getDay()+7)%7;if(m[1]||offset===0)offset+=7;d.setDate(d.getDate()+offset);return {value:iso(d),label:m[0]};}
    return null;
  }
  function parseTimes(text){
    const pattern=/\b(?:at\s+|around\s+|about\s+)?(noon|midnight|(?:1[0-2]|0?[1-9])(?::[0-5]\d)?\s*(?:a\.?m\.?|p\.?m\.?)|(?:[01]?\d|2[0-3]):[0-5]\d|(?:1[0-2]|0?[1-9])\s+in the (?:morning|afternoon|evening))\b|\b(?:at|around|about)\s+((?:1[0-2]|0?[1-9]))\b/gi;
    const matches=[...text.matchAll(pattern)];if(!matches.length)return [];
    if(matches.length>2)throw Error('I found more than two times. Please describe one event with a start time and, if needed, an end time.');
    return matches.map(match=>{const raw=(match[1]||match[2]).toLowerCase().replace(/\./g,'').trim();let h,min=0,ampm='';
      if(raw==='noon')return {value:'12:00',display:'12:00 PM',raw:match[0]};if(raw==='midnight')return {value:'00:00',display:'12:00 AM',raw:match[0]};
      const part=raw.match(/^(\d{1,2})(?::(\d{2}))?(?:\s*(am|pm))?(?:\s+in the (morning|afternoon|evening))?$/);if(!part)return null;
      h=+part[1];min=+(part[2]||0);ampm=part[3]||(part[4]==='morning'?'am':part[4]==='afternoon'||part[4]==='evening'?'pm':'');
      if(!ampm&&h<=12)throw Error('Is '+raw+' in the morning or evening? Add AM or PM so I can set the time correctly.');
      if(ampm){if(h<1||h>12)throw Error('That time doesn’t look valid.');if(ampm==='pm'&&h!==12)h+=12;if(ampm==='am'&&h===12)h=0;}
      return {value:String(h).padStart(2,'0')+':'+String(min).padStart(2,'0'),display:String(h).padStart(2,'0')+':'+String(min).padStart(2,'0'),raw:match[0]};});
  }
  function parseEvent(text){
    const date=parseDate(text);if(!date)throw Error('Add a date such as “January 12, 2027,” “tomorrow,” or “next Tuesday.”');
    const times=parseTimes(text);if(!times.length)throw Error('Add a start time, including AM or PM (for example, “8 in the morning”).');
    const start=times[0];
    const clause=text.match(/\b(?:i(?:'ll| will) be doing|i(?:'m| am) going to|i(?:'ll| will) be|i(?:'m| am)|i(?:'ll| will))\s+(.+)/i);
    let title=(clause?clause[1]:text).replace(/\b(?:and\s+)?(?:it(?:'s| is)\s+)?(?:at\s+)?this time\b/gi,' ');
    for(const tm of times)title=title.replace(tm.raw,' ');
    title=title.replace(/\b(?:on\s+)?(?:today|tomorrow|next\s+)?(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/gi,' ')
      .replace(/\b(?:on\s+)?(?:january|february|march|april|may|june|july|august|september|october|november|december)\s+\d{1,2}(?:st|nd|rd|th)?(?:,?\s+20\d{2})?\b/gi,' ')
      .replace(/\b(?:on\s+)?\d{1,2}(?:st|nd|rd|th)?\s+of\s+(?:january|february|march|april|may|june|july|august|september|october|november|december)(?:,?\s+20\d{2})?\b/gi,' ')
      .replace(/\b20\d{2}-\d{1,2}-\d{1,2}\b/g,' ').replace(/\b(?:around|about|and|then|on|at|today|tomorrow)\b/gi,' ')
      .replace(/\b(?:and\s+)?(?:i(?:'ll| will) be back|i(?:'ll| will) return|back around|until|through)\b.*$/i,' ')
      .replace(/[,.!?;:]+/g,' ').replace(/\s+/g,' ').trim();
    if(!title)throw Error('Tell me what you’ll be doing so I can name the event.');
    const kind=/\b(meet|meeting|call|appointment|conference)\b/i.test(title)?'Meeting':'Event';
    const notes=['From your message: '+text.trim(),times[1]?'End time: '+times[1].display:''].filter(Boolean).join('\n');
    return {kind,title:title[0].toUpperCase()+title.slice(1),day:date.value,time:start.value,notes,explanation:'Check the date and time, choose a task to link, then save.'};
  }
  $('#parseEvent').onclick=()=>{message.textContent='';try{const item=parseEvent(input.value);const select=$('#eventTask');select.replaceChildren();
      const tasks=window.daymarkTasks||[];select.add(new Option('Choose a task to link…',''));for(const task of tasks)select.add(new Option(task.name,String(task.id)));
      if(!tasks.length)throw Error('Add a task in Daymark first so this event can be linked to your schedule.');
      $('#eventKind').value=item.kind;$('#eventTitle').value=item.title;$('#eventDay').value=item.day;$('#eventTime').value=item.time;$('#eventNotes').value=item.notes;
      $('#parseExplanation').textContent=item.explanation;draft.hidden=false;draft.scrollIntoView({block:'nearest',behavior:'smooth'});
    }catch(error){draft.hidden=true;message.textContent=error.message;}};
  $('#discardEvent').onclick=()=>{draft.hidden=true;message.textContent='Event draft discarded.';};
  $('#saveEvent').onclick=async()=>{const button=$('#saveEvent');button.disabled=true;message.textContent='Saving event…';
    try{const data={task_id:Number($('#eventTask').value),kind:$('#eventKind').value,title:$('#eventTitle').value.trim(),day:$('#eventDay').value,time:$('#eventTime').value,notes:$('#eventNotes').value.trim(),follow_up:'',done:false};
      if(!data.task_id||!data.title||!data.day)throw Error('Choose a linked task and check the event title and date.');
      const response=await (window.daymarkRequest?window.daymarkRequest('/records',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}):fetch('/records',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}));
      const saved=await response.json();if(!response.ok)throw Error(saved.error||'Could not save the event.');
      window.daymarkRecords??=[];window.daymarkRecords.unshift(saved);window.dispatchEvent(new Event('recordsChanged'));window.daymarkRender?.();
      draft.hidden=true;message.textContent='Event added to Daymark.';
    }catch(error){message.textContent=error.message;}finally{button.disabled=false;}};
  function check(){chooseMode('beta');}
  check();
})();

(() => {
 const tour=document.querySelector('#daymarkTour');
 if(!tour)return;
 const steps=[
  ['Welcome to Daymark','Daymark keeps your tasks, calendar, meetings and work notes together. Use the top bar to move between Dashboard, Task tracker, Records, Briefing, Astra and Content.'],
  ['Five calendar views','Choose Day, Week, Month, Quarter or Year. They all show the same schedule. Click a date to focus on it. In day and week views, drag a task to move its planned work day.'],
  ['Add and manage tasks','Choose Add task and enter the task name, project, estimated minutes, assigned date, work day, target completion and official due date. You can add a start time and prerequisites too. Click a task to edit it. Delete task appears while editing and asks before removing linked records.'],
  ['Schedule and priorities','The daily schedule shows work planned for the selected day. Use the date strip and arrows to move around. Daily workload totals estimated time. Upcoming deadlines shows due work. Daily priorities gathers open tasks, dated records and follow-ups.'],
  ['Meetings and records','In Records, link a record to a task. Add meetings or events with a time and notes, milestones, action-item checklists, submissions, outcome reviews and follow-up dates. Mark action items complete when they are done.'],
  ['Work logs and briefings','Add a dated Work log with completed work, decisions, results, progress, blockers, deliverables or next steps. Confirm the log to include it in a weekly briefing. In Briefing, generate a draft for a week, edit it and save it. Nothing is sent.'],
  ['Widgets','Add and arrange dashboard widgets such as a clock, workload, deadlines or notes. Widget choices stay in this browser. Market and news widgets are manual notes, not live feeds.'],
  ['Astra assistant','Click the floating Astra star and choose Beta to describe an event in plain language. Review its date, time and title, link it to a task, then add it to Daymark. Choose AI to see its under construction status. Selected day, deadline and week summaries also work here.'],
  ['Content calendar','In Content, make Instagram or LinkedIn drafts and preview captions, images, crops and carousels. Save revisions or approve a version for review. Daymark does not publish posts. Record publishing and metrics manually.'],
  ['Reminders and appearance','Choose Reminders near the Dashboard heading to set task, deadline, meeting, follow-up and daily check-in reminders. Browser notifications need permission and Daymark open. Use the sun/moon button for light or dark mode. Your theme stays saved on this device.'],
  ['Profiles and help','The gear opens account settings. Each profile has its own schedule. The Tour button in the top bar reopens this guide whenever you need it.']
 ];
 let index=0;
 const title=tour.querySelector('#tourTitle'),body=tour.querySelector('#tourBody'),step=tour.querySelector('#tourStep'),dots=tour.querySelector('#tourDots'),back=tour.querySelector('#tourBack'),next=tour.querySelector('#tourNext');
 function render(){
  title.textContent=steps[index][0];body.textContent=steps[index][1];step.textContent=`${index+1} of ${steps.length}`;
  back.disabled=index===0;next.textContent=index===steps.length-1?'Finish':'Next';dots.replaceChildren();
  steps.forEach((_,i)=>{const dot=document.createElement('span');dot.className=i===index?'current':'';dots.append(dot);});
 }
 function close(){localStorage.setItem('daymark-tour-complete','yes');tour.close();}
 back.onclick=()=>{index=Math.max(0,index-1);render();};
 next.onclick=()=>{if(index===steps.length-1)return close();index++;render();};
 document.querySelector('#tourSkip').onclick=close;
 document.querySelector('#tourReplay')?.addEventListener('click',()=>{index=0;render();tour.showModal();});
 if(!localStorage.getItem('daymark-tour-complete')){render();tour.showModal();}
})();
