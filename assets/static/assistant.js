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
  function dateMentions(text){
    const names=monthNames.join('|'), days='sunday|monday|tuesday|wednesday|thursday|friday|saturday';
    const patterns=[/\b20\d{2}-\d{1,2}-\d{1,2}\b/gi,
      new RegExp('\\b(?:'+names+')\\s+\\d{1,2}(?:st|nd|rd|th)?(?:,?\\s+20\\d{2})?\\b','gi'),
      new RegExp('\\b\\d{1,2}(?:st|nd|rd|th)?\\s+of\\s+(?:'+names+')(?:,?\\s+20\\d{2})?\\b','gi'),
      new RegExp('\\b(?:today|tomorrow|next\\s+)?(?:'+days+')\\b','gi'),/\b(?:today|tomorrow)\b/gi];
    const found=[];for(const pattern of patterns)for(const m of text.matchAll(pattern)){
      if(!found.some(item=>item.start===m.index)){const date=parseDate(m[0]);if(date)found.push({start:m.index,end:m.index+m[0].length,text:m[0],day:date.value});}}
    return found.sort((a,b)=>a.start-b.start);
  }
  function cleanTitle(text,dates,times,duration){
    let value=text;
    const clause=value.match(/\b(?:remind me to|i need to|i have to|i should|i want to|i(?:'ll| will) be doing|i(?:'m| am) going to|i(?:'ll| will) be|i(?:'m| am)|i(?:'ll| will)|task:\s*)\s*(.+)/i);
    if(clause)value=clause[1];
    for(const date of dates)value=value.replace(date.text,' ');
    for(const time of times)value=value.replace(time.raw,' ');
    if(duration)value=value.replace(duration[0],' ');
    value=value.replace(/\b(?:and\s+)?(?:i(?:'ll| will) be back|i(?:'ll| will) return|back around|until|through)\b.*$/i,' ')
      .replace(/\btarget(?:\s+completion)?(?:\s+date)?\b.*$/i,' ')
      .replace(/\b(?:due(?:\s+date)?|deadline|by)\b.*$/i,' ')
      .replace(/\b(?:on|at|around|about|and then|then|for)\b/gi,' ')
      .replace(/[,.!?;:]+/g,' ').replace(/\s+/g,' ').trim();
    return value;
  }
  function effortEstimate(text){
    if(/\b(essay|research paper|big project|major project|presentation|build|create|exam prep|study for)\b/i.test(text))return 180;
    if(/\b(research|worksheet|chapter|practice|review|study|assignment|homework)\b/i.test(text))return 60;
    if(/\b(email|reply|quick|simple|check|submit|short)\b/i.test(text))return 10;
    if(/\b(plan|organize|write|draft|project|finish|complete)\b/i.test(text))return 40;
    return 20;
  }
  function parseBeta(text){
    const dates=dateMentions(text);if(!dates.length)throw Error('Add a date such as “January 12, 2027,” “tomorrow,” or “next Tuesday.”');
    const times=parseTimes(text), duration=text.match(/\b(?:for\s+)?(\d+)\s*(minutes?|mins?|hours?|hrs?)\b/i);
    let minutes=duration?(+duration[1]*(/hour|hr/i.test(duration[2])?60:1)):effortEstimate(text);
    if(minutes<1||minutes>1440)throw Error('Estimated task time must be between 1 and 1,440 minutes.');
    const dueHint=text.search(/\b(?:due|deadline|by)\b/i),targetHint=text.search(/\btarget(?:\s+completion)?(?:\s+date)?\b/i);
    let dueDate=dueHint>=0?dates.find(item=>item.start>=dueHint):null;
    if(!dueDate&&dates.length>1)dueDate=dates[dates.length-1];
    dueDate??=dates[0];
    const targetDate=targetHint>=0?dates.find(item=>item.start>=targetHint&&item!==dueDate):null;
    let plannedDate=dates.find(item=>item!==dueDate&&item!==targetDate)||dueDate;
    const title=cleanTitle(text,dates,times,duration);
    if(!title)throw Error('Tell me what you want to do so I can name the draft.');
    const eventWords=/\b(meeting|meet|call|appointment|conference|road trip|trip|party|concert|event|flight|visit|doctor|game|practice)\b/i.test(text);
    const explicitTask=/\b(task|assignment|homework|remind me to|need to|have to|should|submit|finish|complete|study|work on)\b/i.test(text);
    const suggested=eventWords&&!explicitTask?'event':'task';
    return {title:title[0].toUpperCase()+title.slice(1),suggested,dates,times,minutes,
      assigned:today(),planned:plannedDate.day,target:targetDate?.day||dueDate.day,due:dueDate.day,
      start:times[0]?.value||'',eventDay:plannedDate.day,
      notes:['From your message: '+text.trim(),times[1]?'End time: '+times[1].display:''].filter(Boolean).join('\n')};
  }
  let currentDraft=null;
  function effortChoice(minutes){
    const select=$('#taskMinutes'),custom=$('#taskCustomMinutes');
    if([10,20,40,60,120].includes(minutes)){select.value=String(minutes);custom.hidden=true;}
    else if(minutes>120){select.value='120+';custom.value=String(Math.min(minutes,1440));custom.hidden=false;}
    else{select.value='custom';custom.value=String(minutes);custom.hidden=false;}
    $('#effortHint').textContent='Beta’s rough estimate is '+(minutes>120?'120+ minutes':minutes+' minutes')+'. This is a simple keyword-based guess, not an AI judgment; change it to fit your work.';
  }
  $('#taskMinutes').onchange=()=>{$('#taskCustomMinutes').hidden=!['120+','custom'].includes($('#taskMinutes').value);};
  // Multi-item Beta planning stays deterministic and review-first. Preferences
  // and every saved task are scoped to the signed-in Daymark account.
  const planPanel=$('#betaPlanPanel'), planReview=$('#planReview');
  const defaultPlannerPreferences={workDays:[1,2,3,4,5],start:'16:00',end:'20:00',maxMinutes:240,breakMinutes:10};
  let plannerPreferences={...defaultPlannerPreferences}, proposedPlan=[], undoPlanItems=[], plannerPreferencesReady=Promise.resolve();
  const api=async(path,options={})=>{
    const response=await (window.daymarkRequest?window.daymarkRequest(path,options):fetch(path,options));
    const body=await response.json().catch(()=>({}));
    if(!response.ok)throw Error(body.error||'Daymark could not complete that request.');
    return body;
  };
  const minuteOf=time=>{const [hour,minute]=String(time||'').split(':').map(Number);return hour*60+minute;};
  const clockOf=minute=>String(Math.floor(minute/60)).padStart(2,'0')+':'+String(minute%60).padStart(2,'0');
  const dayLabel=key=>new Date(key+'T12:00:00').toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'});
  async function loadPlannerPreferences(){
    const status=$('#plannerPreferencesStatus');
    try{plannerPreferences={...defaultPlannerPreferences,...await api('/assistant/preferences')};}
    catch(error){status.textContent='Could not load saved preferences: '+error.message;return;}
    const form=$('#plannerPreferences');
    for(const box of form.querySelectorAll('[name="workDays"]'))box.checked=plannerPreferences.workDays.includes(Number(box.value));
    for(const key of ['start','end','maxMinutes','breakMinutes'])form.elements[key].value=String(plannerPreferences[key]);
    status.textContent='Preferences are saved for this account.';
  }
  $('#plannerPreferences').addEventListener('submit',async event=>{
    event.preventDefault();const form=event.currentTarget,button=form.querySelector('button[type="submit"]'),status=$('#plannerPreferencesStatus');
    const preferences={workDays:[...form.querySelectorAll('[name="workDays"]:checked')].map(box=>Number(box.value)),start:form.elements.start.value,end:form.elements.end.value,maxMinutes:Number(form.elements.maxMinutes.value),breakMinutes:Number(form.elements.breakMinutes.value)};
    button.disabled=true;status.textContent='Saving preferences…';
    try{plannerPreferences=await api('/assistant/preferences',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({preferences})});status.textContent='Preferences saved for this account.';}
    catch(error){status.textContent=error.message;}
    finally{button.disabled=false;}
  });
  $('#openPlanBuilder').onclick=()=>{planPanel.hidden=!planPanel.hidden;if(!planPanel.hidden){plannerPreferencesReady=loadPlannerPreferences();$('#betaPlanRequest').focus();}};
  $('#closePlanBuilder').onclick=()=>{planPanel.hidden=true;};
  function schedulePlan(drafts){
    const now=today(), days=plannerPreferences.workDays;
    const rows=[],work= new Map(),busy=new Map();
    const ensure=(map,key)=>{if(!map.has(key))map.set(key,[]);return map.get(key);};
    // Reserve existing open task time first, including recurring occurrences.
    for(const master of window.daymarkTasks||[]){if(master.status==='Completed')continue;
      for(let offset=0;offset<370;offset++){
        const key=addDays(now,offset),occ=window.daymarkRecurrence?.taskAt(master,key);
        if(!occ||occ.planned!==key||occ.occurrenceDone)continue;
        ensure(work,key).push({start:occ.start_time?minuteOf(occ.start_time):minuteOf(plannerPreferences.start),end:(occ.start_time?minuteOf(occ.start_time):minuteOf(plannerPreferences.start))+Math.max(1,Number(occ.minutes)||0),title:occ.name});
      }
    }
    // Reserve timed meetings and events. Explicit end times in notes are used
    // when present; otherwise a conservative one-hour block is assumed.
    for(const record of window.daymarkRecords||[]){if(record.done||record.repeat_skipped?.includes(record.day)||!record.time)continue;
      const endMatch=String(record.notes||'').match(/End time:\s*((?:[01]\d|2[0-3]):[0-5]\d)/i),length=endMatch?Math.max(15,minuteOf(endMatch[1])-minuteOf(record.time)):60;
      for(let offset=0;offset<370;offset++){
        const key=addDays(now,offset),occ=window.daymarkRecurrence?.recordAt(record,key);
        if(!occ||occ.day!==key||occ.occurrenceSkipped)continue;
        ensure(busy,key).push({start:minuteOf(occ.time),end:minuteOf(occ.time)+length,title:occ.title});
      }
    }
    const ordered=[...drafts].sort((a,b)=>a.due.localeCompare(b.due)||b.minutes-a.minutes);
    for(const draft of ordered){
      const earliest=draft.planned<now?now:draft.planned,deadline=draft.due;
      let placed=null;
      for(let key=earliest;key<=deadline;key=addDays(key,1)){
        const date=new Date(key+'T12:00:00');if(!days.includes(date.getDay()))continue;
        const occupied=[...ensure(work,key),...ensure(busy,key)].sort((a,b)=>a.start-b.start);
        let cursor=minuteOf(plannerPreferences.start),daily=ensure(work,key).reduce((total,block)=>total+Math.max(0,block.end-block.start),0);
        const limit=Math.min(minuteOf(plannerPreferences.end),minuteOf(plannerPreferences.start)+plannerPreferences.maxMinutes);
        if(daily+draft.minutes>plannerPreferences.maxMinutes)continue;
        for(const block of occupied){
          if(block.start-cursor>=draft.minutes){placed={day:key,start:cursor};break;}
          cursor=Math.max(cursor,block.end+plannerPreferences.breakMinutes);
          if(cursor+draft.minutes>limit)break;
        }
        if(!placed&&cursor+draft.minutes<=limit)placed={day:key,start:cursor};
        if(placed){ensure(work,key).push({start:placed.start,end:placed.start+draft.minutes,title:draft.title});break;}
      }
      if(placed)rows.push({...draft,placed,start_time:clockOf(placed.start)});
      else rows.push({...draft,placed:null,start_time:''});
    }
    return {rows};
  }
  function renderPlan(){
    const list=$('#planRows');list.replaceChildren();let count=0;
    for(const [index,item] of proposedPlan.entries()){
      const row=document.createElement('label');row.className='plan-row'+(item.placed?'':' unscheduled');
      if(item.placed){const check=document.createElement('input');check.type='checkbox';check.checked=true;check.dataset.planIndex=String(index);row.append(check);count++;}
      else{const marker=document.createElement('span');marker.className='plan-unavailable';marker.textContent='!';row.append(marker);}
      const text=document.createElement('span');text.className='plan-row-copy';
      const name=document.createElement('strong');name.textContent=item.title;
      const detail=document.createElement('small');detail.textContent=item.placed?`${dayLabel(item.placed.day)} · ${item.start_time} · ${item.minutes} min · target ${dayLabel(item.target)} · due ${dayLabel(item.due)}`:`Could not fit before ${dayLabel(item.due)} · ${item.minutes} min`;
      text.append(name,detail);row.append(text);list.append(row);
    }
    $('#planSummary').textContent=`${count} of ${proposedPlan.length} tasks fit your current preferences. Unchecked tasks will not be saved.`;
    $('#planWarnings').textContent=proposedPlan.some(item=>!item.placed)?'Some tasks do not fit. Change work hours, capacity, estimates, or due dates, then build the preview again.': 'Review each date and time. Select the tasks you want Daymark to save.';
    $('#applyPlan').disabled=count===0;$('#undoPlan').hidden=true;planReview.hidden=false;
  }
  $('#buildPlan').onclick=async()=>{
    await plannerPreferencesReady;
    const lines=$('#betaPlanRequest').value.split(/[\n;]+/).map(line=>line.trim()).filter(Boolean),errors=[];
    if(!lines.length){$('#planWarnings').textContent='Enter one task per line to build a preview.';planReview.hidden=false;return;}
    if(lines.length>20){$('#planWarnings').textContent='Plan up to 20 tasks at a time.';planReview.hidden=false;return;}
    const drafts=[];
    lines.forEach((line,index)=>{try{
      const parsed=parseBeta(line);if(parsed.suggested==='event')throw Error('This looks like a meeting or event. Use the regular Beta draft for calendar events.');
      const dueHint=line.search(/\b(?:due|deadline|by)\b/i);if(dueHint<0)throw Error('Add “due” and a date so Beta knows the deadline.');
      if(parsed.target<parsed.planned||parsed.target>parsed.due)throw Error('Use dates in this order: work day, target completion, official due date.');
      const startDay=dueHint>=0&&parsed.dates.length===1?today():parsed.planned;
      drafts.push({...parsed,planned:startDay<today()?today():startDay});
    }catch(error){errors.push(`Line ${index+1}: ${error.message}`);}});
    if(errors.length){$('#planRows').replaceChildren();$('#planSummary').textContent=`${errors.length} line${errors.length===1?' needs':'s need'} a change before Beta can build a schedule.`;$('#planWarnings').textContent=errors.join('\n');$('#planWarnings').style.whiteSpace='pre-line';$('#planReview').hidden=false;return;}
    const result=schedulePlan(drafts);proposedPlan=result.rows;$('#planWarnings').style.whiteSpace='';renderPlan();
  };
  $('#applyPlan').onclick=async buttonEvent=>{
    const button=buttonEvent.currentTarget,selected=[...$('#planRows').querySelectorAll('input[type="checkbox"]:checked')].map(box=>proposedPlan[Number(box.dataset.planIndex)]).filter(item=>item?.placed);
    if(!selected.length)return;
    button.disabled=true;$('#planWarnings').textContent='Saving your selected tasks…';
    try{
      const result=await api('/assistant/commit-plan',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({items:selected.map(item=>({name:item.title,project:'',minutes:item.minutes,assigned:today(),planned:item.placed.day,target:item.target,due:item.due,start_time:item.start_time}))})});
      window.daymarkTasks??=[];window.daymarkTasks.push(...result.items);window.dispatchEvent(new Event('tasksChanged'));window.daymarkRender?.();undoPlanItems=result.items;
      $('#planWarnings').textContent=`Saved ${result.items.length} task${result.items.length===1?'':'s'} to your schedule.`;$('#undoPlan').hidden=false;$('#undoPlan').disabled=false;
    }catch(error){$('#planWarnings').textContent=error.message;}
    finally{button.disabled=false;}
  };
  $('#undoPlan').onclick=async buttonEvent=>{
    const button=buttonEvent.currentTarget;if(!undoPlanItems.length)return;button.disabled=true;
    try{const result=await api('/assistant/undo-plan',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({ids:undoPlanItems.map(item=>item.id),expected:undoPlanItems})});
      const deleted=new Set(result.deleted);window.daymarkTasks=(window.daymarkTasks||[]).filter(item=>!deleted.has(item.id));window.dispatchEvent(new Event('tasksChanged'));window.daymarkRender?.();undoPlanItems=[];button.hidden=true;$('#planWarnings').textContent='The plan was removed.';
    }catch(error){$('#planWarnings').textContent=error.message+' Your data was kept.';}
    finally{button.disabled=false;}
  };
  function updateDraftType(){
    if(!currentDraft)return;
    let type=$('#betaCreateType').value;if(type==='auto')type=currentDraft.suggested;
    const hasTask=type==='task'||type==='both', hasEvent=type==='event'||type==='both', hasRecord=type==='record', deleting=type==='delete';
    $('#betaTaskFields').hidden=!hasTask;$('#betaEventFields').hidden=!hasEvent;$('#betaRecordFields').hidden=!hasRecord;$('#betaDeleteFields').hidden=!deleting;
    $('#eventTaskLabel').hidden=!hasEvent||type==='both';
    $('#saveEvent').textContent=deleting?'Delete selected task':hasRecord?'Add record':'Add to Daymark';
    $('#saveEvent').classList.toggle('danger',deleting);$('#saveEvent').classList.toggle('primary',!deleting);
    $('#recordRepeatLabel').hidden=!hasRecord||!['Meeting','Event'].includes($('#recordKind').value);
    $('#recordRepeatUntilWrap').hidden=!hasRecord||!$('#recordRepeat').value||!['Meeting','Event'].includes($('#recordKind').value);
  }
  for(const [select,wrap] of [['#taskRepeat','#taskRepeatUntilWrap'],['#eventRepeat','#eventRepeatUntilWrap'],['#recordRepeat','#recordRepeatUntilWrap']])$(select).addEventListener('change',()=>{$(wrap).hidden=!$(select).value||(select==='#recordRepeat'&&!['Meeting','Event'].includes($('#recordKind').value));});
  $('#betaCreateType').onchange=updateDraftType;
  $('#manualTask').onclick=()=>{
    message.textContent='';const day=today();
    currentDraft={suggested:'task',title:''};$('#betaCreateType').value='task';
    $('#taskName').value='';$('#taskProject').value='';effortChoice(40);
    $('#taskAssigned').value=day;$('#taskPlanned').value=day;$('#taskTarget').value=day;$('#taskDue').value=day;$('#taskTime').value='';
    $('#taskRepeat').value='';$('#taskRepeatUntil').value='';$('#taskRepeatUntilWrap').hidden=true;
    $('#parseExplanation').textContent='Manual task entry. Fill in the estimate, planned work day, target completion, and official due date, then add the task.';
    updateDraftType();draft.hidden=false;draft.scrollIntoView({block:'nearest',behavior:'smooth'});$('#taskName').focus();
  };
  $('#recordKind').onchange=()=>{$('#recordTimeLabel').hidden=!['Meeting','Event'].includes($('#recordKind').value);updateDraftType();};
  $('#parseEvent').onclick=()=>{message.textContent='';try{
      const prompt=input.value.trim();
      if(/^\s*(?:(?:please|can you|could you)\s+)?(?:delete|remove|cancel)\s+(?:the\s+)?task\b/i.test(prompt)){
        const tasks=window.daymarkTasks||[];if(!tasks.length)throw Error('There are no tasks to delete.');
        const select=$('#deleteTaskChoice');select.replaceChildren(new Option('Choose a task',''));
        for(const task of tasks)select.add(new Option(task.name,String(task.id)));
        const requestName=prompt.replace(/^\s*(?:(?:please|can you|could you)\s+)?(?:delete|remove|cancel)\s+(?:the\s+)?task\s*/i,'').replace(/^(?:called|named)\s+/i,'').replace(/["“”]/g,'').trim().toLowerCase();
        const match=tasks.find(task=>task.name.toLowerCase()===requestName)||tasks.find(task=>requestName&&task.name.toLowerCase().includes(requestName));
        if(match)select.value=String(match.id);
        currentDraft={suggested:'delete'};$('#betaCreateType').value='delete';$('#parseExplanation').textContent='Choose the task to remove. Daymark will ask you to confirm before deleting it and its linked records.';
        updateDraftType();draft.hidden=false;return;
      }
      currentDraft=parseBeta(prompt);
      const select=$('#eventTask');select.replaceChildren(new Option('No linked task',''));
      for(const task of window.daymarkTasks||[])select.add(new Option(task.name,String(task.id)));
      const recordTask=$('#recordTask');recordTask.replaceChildren(new Option('No linked task',''));
      for(const task of window.daymarkTasks||[])recordTask.add(new Option(task.name,String(task.id)));
      $('#taskName').value=currentDraft.title;$('#taskProject').value='';effortChoice(currentDraft.minutes);
      $('#taskAssigned').value=currentDraft.assigned;$('#taskPlanned').value=currentDraft.planned;
      $('#taskTarget').value=currentDraft.target;$('#taskDue').value=currentDraft.due;$('#taskTime').value=currentDraft.start;
      for(const id of ['taskRepeat','eventRepeat','recordRepeat'])$('#'+id).value='';
      for(const id of ['taskRepeatUntil','eventRepeatUntil','recordRepeatUntil'])$('#'+id).value='';
      for(const id of ['taskRepeatUntilWrap','eventRepeatUntilWrap','recordRepeatUntilWrap'])$('#'+id).hidden=true;
      $('#eventKind').value=/\b(meet|meeting|call|appointment|conference)\b/i.test(currentDraft.title)?'Meeting':'Event';
      $('#eventTitle').value=currentDraft.title;$('#eventDay').value=currentDraft.eventDay;$('#eventTime').value=currentDraft.start;$('#eventNotes').value=currentDraft.notes;
      $('#eventReminder').value='15';$('#recordKind').value=/\b(meet|meeting|call|appointment|conference)\b/i.test(currentDraft.title)?'Meeting':currentDraft.suggested==='event'?'Event':'Action item';
      $('#recordTitle').value=currentDraft.title;$('#recordDay').value=currentDraft.eventDay;$('#recordTime').value=currentDraft.start;$('#recordFollowUp').value='';$('#recordNotes').value=currentDraft.notes;$('#recordTask').value='';$('#recordKind').dispatchEvent(new Event('change'));
      $('#betaCreateType').value='auto';$('#parseExplanation').textContent='Suggested '+(currentDraft.suggested==='task'?'task':'event')+'. Choose Task to add planned work, or Record to add a dated item linked to a task. You can also add a meeting or event without linking a task.';
      updateDraftType();draft.hidden=false;draft.scrollIntoView({block:'nearest',behavior:'smooth'});
    }catch(error){draft.hidden=true;message.textContent=error.message;}};
    $('#discardEvent').onclick=()=>{draft.hidden=true;currentDraft=null;message.textContent='Draft discarded.';};
  $('#saveEvent').onclick=async()=>{const button=$('#saveEvent');button.disabled=true;message.textContent='Saving draft…';let taskSaved=false,eventSaved=false;
    try{let type=$('#betaCreateType').value;if(type==='auto')type=currentDraft.suggested;
      if(type==='delete'){
        const id=Number($('#deleteTaskChoice').value),task=(window.daymarkTasks||[]).find(item=>item.id===id);
        if(!task)throw Error('Choose the task you want to delete.');
        if(!confirm(`Delete “${task.name}” and its linked records? Restore from Account within seven days.`))return;
        const response=await (window.daymarkRequest?window.daymarkRequest('/tasks/'+id,{method:'DELETE',headers:{'Content-Type':'application/json'},body:'{}'}):fetch('/tasks/'+id,{method:'DELETE',headers:{'Content-Type':'application/json'},body:'{}'}));
        const result=await response.json().catch(()=>({}));if(!response.ok)throw Error(result.error||'Could not delete the task.');
        window.daymarkTasks=(window.daymarkTasks||[]).filter(item=>item.id!==id);window.dispatchEvent(new Event('tasksChanged'));window.dispatchEvent(new Event('recordsChanged'));
        draft.hidden=true;currentDraft=null;message.textContent='Task and linked records deleted.';return;
      }
      if(type==='record'){
        const kind=$('#recordKind').value, taskValue=$('#recordTask').value;
        const record={task_id:taskValue?Number(taskValue):null,kind,title:$('#recordTitle').value.trim(),day:$('#recordDay').value,
          follow_up:$('#recordFollowUp').value,time:$('#recordTime').value,reminder_minutes:15,notes:$('#recordNotes').value.trim(),
          submission_status:'Planned',grade:'',feedback:'',done:false,confirmed:false,
          repeat:window.daymarkRecurrence.makeRule($('#recordRepeat').value,$('#recordRepeatUntil').value,$('#recordDay').value),repeat_skipped:[]};
        if(!record.title||!record.day)throw Error('Add a title and date for the record.');
        if(!record.task_id&&!['Meeting','Event'].includes(kind))throw Error('Choose a task to link this record to. Meetings and events can stand alone.');
        if(kind==='Work log')record.completed=record.notes||currentDraft.title;
        const response=await (window.daymarkRequest?window.daymarkRequest('/records',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(record)}):fetch('/records',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(record)}));
        const saved=await response.json();if(!response.ok)throw Error(saved.error||'Could not save the record.');
        window.daymarkRecords??=[];window.daymarkRecords.unshift(saved);window.dispatchEvent(new Event('recordsChanged'));
        draft.hidden=true;currentDraft=null;message.textContent='Record added to Daymark.';return;
      }
      const wantsTask=type==='task'||type==='both',wantsEvent=type==='event'||type==='both';let newTaskId=null;
      if(wantsTask){const choice=$('#taskMinutes').value,minutes=choice==='120+'||choice==='custom'?Number($('#taskCustomMinutes').value):Number(choice);
        if(choice==='120+'&&minutes<=120)throw Error('For 120+ minutes, enter an estimate greater than 120.');
        const task={name:$('#taskName').value.trim(),project:$('#taskProject').value.trim(),minutes,
          assigned:$('#taskAssigned').value,planned:$('#taskPlanned').value,target:$('#taskTarget').value,due:$('#taskDue').value,
          status:'Not started',start_time:$('#taskTime').value,dependencies:[],
          repeat:window.daymarkRecurrence.makeRule($('#taskRepeat').value,$('#taskRepeatUntil').value,$('#taskPlanned').value),repeat_done:[]};
        if(!task.name||!Number.isInteger(task.minutes)||task.minutes<1||task.minutes>1440||task.assigned>task.planned||task.planned>task.target||task.target>task.due)
          throw Error('Check the task name, estimated effort, and date order (assigned, work day, target, due).');
        const response=await (window.daymarkRequest?window.daymarkRequest('/tasks',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(task)}):fetch('/tasks',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(task)}));
        const saved=await response.json();if(!response.ok)throw Error(saved.error||'Could not save the task.');newTaskId=saved.id;
        window.daymarkTasks??=[];window.daymarkTasks.push({...task,id:newTaskId});window.dispatchEvent(new Event('tasksChanged'));taskSaved=true;}
      if(wantsEvent){const event={task_id:newTaskId||($('#eventTask').value?Number($('#eventTask').value):null),kind:$('#eventKind').value,
          title:$('#eventTitle').value.trim(),day:$('#eventDay').value,time:$('#eventTime').value,reminder_minutes:Number($('#eventReminder').value),notes:$('#eventNotes').value.trim(),follow_up:'',done:false,
          repeat:window.daymarkRecurrence.makeRule($('#eventRepeat').value,$('#eventRepeatUntil').value,$('#eventDay').value),repeat_skipped:[]};
        if(!event.title||!event.day)throw Error('Check the event title and date.');
        const response=await (window.daymarkRequest?window.daymarkRequest('/records',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(event)}):fetch('/records',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(event)}));
        const saved=await response.json();if(!response.ok)throw Error(saved.error||'Could not save the event.');
        window.daymarkRecords??=[];window.daymarkRecords.unshift(saved);window.dispatchEvent(new Event('recordsChanged'));eventSaved=true;}
      window.daymarkRender?.();draft.hidden=true;currentDraft=null;message.textContent=taskSaved&&eventSaved?'Task and event added to Daymark.':taskSaved?'Task added to Daymark.':'Event added to Daymark.';
    }catch(error){message.textContent=taskSaved&&!eventSaved?'Task was saved, but event failed: '+error.message:error.message;}
    finally{button.disabled=false;}};
        function check(){chooseMode('beta');}
  check();
})();

(() => {
 const tour=document.querySelector('#daymarkTour');
 if(!tour)return;
 const steps=[
  ['Welcome to Daymark','Daymark brings your calendar, planned work, meetings, records and notes together. Use the top bar to open Dashboard, Task tracker, Records, Briefing, Astra and Content. The Tour button can reopen this guide.'],
  ['Dashboard and widgets','The Dashboard shows the selected date, quick task form, workload, deadlines and daily schedule. Add a widget from My widgets, then arrange it for your workspace. Widget choices and their contents are saved in this browser; market and news cards are manual information, not live feeds.'],
  ['Calendar views','Choose Day, Week, Month, Quarter or Year. These views show the same saved schedule at different scales. Select a date to focus the dashboard. The color key identifies work, deadlines, meetings/events, records and content. In day or week view, drag a one-time task to reschedule it.'],
  ['Task tracker','Use Add task or Quick task to save work. Fill in its name, project, estimate and dates. Assigned is when you received the work; planned is when you intend to work; target is your goal; official due is the required deadline. Click a row to edit it. Check a task to complete it, use filters to narrow the list, and delete from the edit window.'],
  ['Daily schedule and priorities','The date strip and arrows move between days. Daily schedule lists work planned for the selected day; its time chart shows timed blocks. Daily priorities gathers important open tasks, records and follow-ups. Workload is based on estimates, so update estimates when plans change.'],
  ['Records and meetings','Records can hold meetings, events, milestones, action items, submissions, outcome reviews and follow-ups. Meetings and events can stand alone; other records can link to tasks. Add an event time and reminder lead time. Click a record to edit, reschedule or delete it. Repeating items can be skipped for one date without deleting the whole series.'],
  ['Work logs and briefings','Create a dated Work log with what you did, decisions, results, progress, blockers and next steps. Confirm the log when it is ready to be used. In Briefing, choose a week, generate the editable draft from confirmed logs, then edit and save it. Daymark does not send the briefing.'],
  ['Beta: make one item','Open Astra and choose Beta. Describe one task, record or event and include its date. Add an estimate such as “for 45 minutes”; a task can also use a start date and due date. Choose Make a draft, check the suggested fields, choose the correct save type, correct anything needed, then Add to Daymark. The text is not saved until you confirm the draft.'],
  ['Beta: plan a group','Choose Plan several tasks and enter one task per line, with a due date on every line. Example: “Finish biology report, 90 minutes, due Friday.” Open My work hours and workload to set your days, hours, daily limit and breaks. Build schedule preview, review the proposed dates and times, uncheck anything to leave out, and choose Add selected tasks. Beta considers open tasks and timed meetings; it does not change existing tasks.'],
  ['Beta: dates and limits','If a line has only a due date, Beta searches from today for a free work block. Add a work date and optional target date to guide it, for example: “Study algebra on Tuesday, target Thursday, due Monday, 40 minutes.” If a task cannot fit, change the estimate, work hours, capacity or due date and build again. Beta is rule-based, not AI; AI mode is under construction.'],
  ['Reminders on this device','Choose Reminders to set task, deadline, meeting, event, follow-up and daily check-in alerts. Browser alerts need permission and Daymark open. Phone push needs permission and an installed Home Screen app on iPhone or iPad. Use the test buttons there to check your setup; notification delivery can depend on device and browser settings.'],
  ['Content and account','Content stores private Instagram and LinkedIn drafts for preview and revisions; it does not publish posts. The gear opens account settings. Your schedule belongs to your signed-in account. Use the sun/moon button to switch themes and Reload Daymark to fetch the latest page.']
 ];
 let index=0;
 const title=tour.querySelector('#tourTitle'),body=tour.querySelector('#tourBody'),step=tour.querySelector('#tourStep'),dots=tour.querySelector('#tourDots'),back=tour.querySelector('#tourBack'),next=tour.querySelector('#tourNext');
 function render(){
  title.textContent=steps[index][0];body.textContent=steps[index][1];body.style.whiteSpace='pre-line';step.textContent=`${index+1} of ${steps.length}`;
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
