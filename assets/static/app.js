const $ = selector => document.querySelector(selector);
const paths = {
  grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  list:'M3 6l2 2 3-4M11 6h10M3 16l2 2 3-4M11 16h10',
  calendar:'M3 5h18v16H3zM7 3v4m10-4v4M3 10h18M8 15h2m4 0h2',
  clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
  flag:'M5 22V4q4-3 8 0t8 0v11q-4 3-8 0t-8 0',
  plus:'M12 4v16M4 12h16',
  edit:'M4 16 17 3l4 4L8 20l-5 1zM14 6l4 4',
  paper:'M5 2h9l5 5v15H5zM14 2v6h5M9 12h6m-6 4h5',
  calc:'M5 2h14v20H5zM9 7h6m-6 5h1m4 0h1m-6 5h1m4 0h1',
  book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  spark:'m12 2 1.9 6.1L20 10l-6.1 1.9L12 18l-1.9-6.1L4 10l6.1-1.9Z M19 15l1 3 3 1-3 1-1 3-1-3-3-1 3-1Z'
};
const icon = key => `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[key]}"/></svg>`;
document.querySelectorAll('[data-icon]').forEach(el => el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon)));

const sectionDescriptions={
  calendar:['Calendar','Use the view buttons to move between day, week, month, quarter and year. Select a date to focus the dashboard. The color key explains each type of item. In day and week views, drag a one-time task to reschedule it; repeating items keep their series.'],
  daily:['Daily schedule','Choose a date in the strip or move with the arrows. Schedule lists the selected day’s work. Daily priorities brings forward open tasks, dated records and follow-ups. Use the time chart to see timed tasks and events.'],
  workload:['Daily workload','Shows estimated work minutes planned for the selected day and the completed share. This is an estimate, not a time clock. Edit task estimates when the workload changes.'],
  deadlines:['Upcoming deadlines','Shows open tasks by target and official due dates. Target is your planned goal; official due is the required deadline. Complete or reschedule tasks from their row.'],
  tracker:['Task tracker','Each row is a saved task. Select the name to edit dates, estimate, project, repeat pattern or dependencies. Check off work when complete, filter by status, or delete from the edit window. Repeating tasks let you complete a single occurrence.'],
  quicktask:['Quick task','Fast entry for a task. Add its name, optional project, estimated minutes, planned work day, target completion and official due date. Assigned date is today. Save it to see it in the task tracker, calendar and schedule.'],
  records:['Records','Use Add record for meetings, events, milestones, action items, submissions, outcome reviews, work logs and follow-ups. A meeting or event can stand alone. Link other records to a task when useful. Select a record to edit, reschedule or delete it.'],
  worklog:['Work log','Write a dated update about completed work, decisions, results, current progress, blockers, deliverables or next steps. Confirm the update to include it in the weekly briefing. Edit or remove it from Records.'],
  briefing:['Weekly supervisor briefing','Choose the week and generate an editable summary from confirmed work logs. Review completed work, progress, blockers and priorities, make corrections, then save the briefing. Daymark does not send it.'],
  assistant:['Astra Beta','Use Make a draft for one task, record or event. Review and correct its fields before saving. Use Plan several tasks for a multi-deadline workload: set your availability, build a preview, select what to save, then confirm. Open “Step-by-step Beta guide and examples” for sample wording and limits. Beta uses rules, not AI; AI mode is under construction.'],
  content:['Content calendar','Create private Instagram or LinkedIn drafts and preview captions, images, crops, carousels and revisions. Save or approve a version for your own review. Daymark does not post or connect to those accounts.'],
  timeline:['Time chart','Shows the selected day in hourly rows. Timed tasks and meetings appear as blocks; untimed work appears separately. Expand the chart to inspect the full day.']
};
const helpBox=$('#sectionHelp');
function showSectionHelp(key){const item=sectionDescriptions[key];if(!item||!helpBox)return;
  $('#sectionHelpTitle').textContent=item[0];$('#sectionHelpText').textContent=item[1];helpBox.hidden=false;}
document.querySelectorAll('nav a[href^="#"]').forEach(link=>{
  const key={'#tracker':'tracker','#records':'records','#briefing':'briefing','#assistant':'assistant','#content-calendar':'content','#':'daily'}[link.getAttribute('href')];
  if(key)link.addEventListener('click',()=>showSectionHelp(key));
});
document.querySelectorAll('[data-help-key]').forEach(button=>button.addEventListener('click',()=>showSectionHelp(button.dataset.helpKey)));
$('#closeSectionHelp')?.addEventListener('click',()=>{helpBox.hidden=true;});
const iso = d => [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const date = key => new Date(key+'T12:00:00');
const shift = (key,n) => {
  const d = date(key);
  d.setDate(d.getDate()+n);
  return iso(d);
};
const format = (key,options={month:'short',day:'numeric'}) => date(key).toLocaleDateString('en-US',options);
const duration = m => [m>=60 ? Math.floor(m/60)+'h':'',m%60 || !m ? m%60+'m':''].filter(Boolean).join(' ');
const today = iso(new Date());
let selected = today;
const complete = t => t.status==='Completed'||!!t.occurrenceDone;
const dialog = $('dialog[aria-labelledby="title"]'), form = dialog.querySelector('form');
window.daymarkChoose = choose;
let editing, editingOccurrence='';
function repeatEnd(select,wrap){if(select&&wrap)wrap.hidden=!select.value;}
let repeatField=form.elements.namedItem('repeat_frequency'),repeatUntil=form.elements.namedItem('repeat_until');
repeatField?.addEventListener('change',()=>repeatEnd(repeatField,form.querySelector('.repeat-until-field')));
function openTask(t,occurrenceDate='') {
  if(occurrenceDate&&t)t=tasks.find(item=>item.id===t.id)||t;
  editing = t?.id;
  editingOccurrence=occurrenceDate||'';
  $("#linked").hidden = !t;
  $('#deleteTask').hidden = !t;
  $('#title').textContent = t ? 'Edit task' : 'Add task';
  const values = t || {name:'',minutes:60,status:'Not started',assigned:selected<today?selected:today,
    project:'',start_time:'',dependencies:[],planned:selected,target:selected,due:selected,repeat:null,repeat_done:[]};
  for (const field of form.elements) if (field.name) {
    if(field.name==='repeat_frequency')field.value=t?.repeat?.frequency||'';
    else if(field.name==='repeat_until')field.value=t?.repeat?.until||'';
    else field.value=values[field.name]??'';
  }
  repeatEnd(repeatField,form.querySelector('.repeat-until-field'));
  $('#repeatTaskOccurrence').hidden=!(t?.repeat?.frequency&&editingOccurrence);
  $('#repeatTaskOccurrenceText').textContent=editingOccurrence?'Occurrence on '+format(editingOccurrence,{dateStyle:'full'}):'';
  const occurrenceDone=!!editingOccurrence&&(t?.repeat_done||[]).includes(editingOccurrence);
  $('#completeTaskOccurrence').textContent=occurrenceDone?'Undo this occurrence':'Complete this occurrence';
  const dependencySelect=$('#taskDependencies');
  dependencySelect.replaceChildren();
  for(const item of tasks.filter(item=>item.id!==t?.id)) {
    const option=new Option(item.name,String(item.id));
    option.selected=(t?.dependencies||[]).includes(item.id);
    dependencySelect.add(option);
  }
  dialog.querySelector('[role=alert]').textContent='';
  dialog.showModal();
}
window.daymarkEditTask=openTask;
async function save(t,id,keepSelection=false) {
  const response = await workspaceRequest(id ? '/tasks/'+id : '/tasks',{
    method:id?'PUT':'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(t)
  });
  const result = await response.json();
  if (!response.ok) throw Error(result.error);
  const previous = tasks.findIndex(item => item.id===id);
  if(previous<0) tasks.push(result);
  else tasks[previous]=result;
  tasks.sort((a,b)=>a.due.localeCompare(b.due)||a.id-b.id);
  selected=keepSelection?selected:result.planned;
  $('#filter').value='';
  render();
  window.dispatchEvent(new Event('tasksChanged'));
}
const quickForm=$('#quickTaskForm');
const quickRepeat=quickForm?.elements.namedItem('repeat_frequency');
const quickRepeatUntil=quickForm?.elements.namedItem('repeat_until');
quickRepeat?.addEventListener('change',()=>repeatEnd(quickRepeat,quickForm.querySelector('.repeat-until-field')));
function setQuickDates(){for(const name of ['planned','target','due']){const field=quickForm?.elements.namedItem(name);if(field&&!field.value)field.value=today;}}
setQuickDates();
quickForm?.elements.namedItem('minutes')?.addEventListener('change',event=>{$('#quickCustomWrap').hidden=event.target.value!=='180';});
quickForm?.addEventListener('submit',async event=>{
  event.preventDefault();
  const data=Object.fromEntries(new FormData(quickForm));
  const minutes=Number(data.minutes==='180'?data.customMinutes:data.minutes);
  let repeat;
  try{repeat=window.daymarkRecurrence.makeRule(data.repeat_frequency,data.repeat_until,data.planned);}catch(error){$('#quickTaskMessage').textContent=error.message;return;}
  const task={name:data.name.trim(),project:data.project.trim(),minutes,assigned:today,
    planned:data.planned,target:data.target,due:data.due,status:'Not started',start_time:'',dependencies:[],repeat,repeat_done:[]};
  const status=$('#quickTaskMessage');
  if(!task.name||!Number.isInteger(task.minutes)||task.minutes<1||task.minutes>1440||(data.minutes==='180'&&task.minutes<=120)||task.planned<task.assigned||task.target<task.planned||task.due<task.target){
    status.textContent='Check the task name, estimate, and date order: planned work day, target completion, then official due date.';return;
  }
  const button=quickForm.querySelector('[type=submit]');button.disabled=true;status.textContent='Saving task…';
  try{await save(task);quickForm.reset();quickForm.elements.minutes.value='40';$('#quickCustomWrap').hidden=true;repeatEnd(quickRepeat,quickForm.querySelector('.repeat-until-field'));setQuickDates();status.textContent='Task saved. It is now in your schedule and task tracker.';}
  catch(error){status.textContent=error.message||'Could not save the task.';}
  finally{button.disabled=false;}
});
form.onsubmit = async event => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(form));
  data.minutes=Number(data.minutes);
  data.dependencies=[...$('#taskDependencies').selectedOptions].map(option=>Number(option.value));
  try{data.repeat=window.daymarkRecurrence.makeRule(data.repeat_frequency,data.repeat_until,data.planned);}
  catch(error){dialog.querySelector('[role=alert]').textContent=error.message;return;}
  delete data.repeat_frequency;delete data.repeat_until;
  data.repeat_done=tasks.find(item=>item.id===editing)?.repeat_done||[];
  form.querySelector('.primary').disabled=true;
  try { await save({...data,id:editing},editing); dialog.close(); }
  catch(e) { dialog.querySelector('[role=alert]').textContent=e.message; }
  finally { form.querySelector('.primary').disabled=false; }
};
$('#completeTaskOccurrence').onclick=async()=>{
  const task=tasks.find(item=>item.id===editing);if(!task||!editingOccurrence)return;
  const done=new Set(task.repeat_done||[]);
  if(done.has(editingOccurrence))done.delete(editingOccurrence);else done.add(editingOccurrence);
  const button=$('#completeTaskOccurrence');button.disabled=true;
  try{await save({...task,repeat_done:[...done]},task.id,true);dialog.close();}
  catch(error){dialog.querySelector('[role=alert]').textContent=error.message;}
  finally{button.disabled=false;}
};
$('#cancel').onclick=$('#close').onclick=()=>dialog.close();
$('#add').onclick=()=>openTask();
$('#deleteTask').onclick=async()=>{
  const task=tasks.find(item=>item.id===editing);
  if(!task)return;
  const linked=(window.daymarkRecords||[]).filter(record=>record.task_id===editing).length;
  const dependent=tasks.filter(item=>(item.dependencies||[]).includes(editing)).length;
  const detail=[linked?`${linked} linked record${linked===1?'':'s'} will also be deleted`:null,
    dependent?`${dependent} dependent task${dependent===1?'':'s'} will remain and lose this dependency`:null].filter(Boolean).join('. ');
  if(!confirm(`Delete “${task.name}”?${detail?' '+detail+'.':''} Restore from Account within seven days.`))return;
  const button=$('#deleteTask');button.disabled=true;
  try{
    const response=await workspaceRequest('/tasks/'+editing,{method:'DELETE',headers:{'Content-Type':'application/json'},body:'{}'});
    const result=await response.json();if(!response.ok)throw Error(result.error||'Could not delete this task.');
    const deleted=editing;
    for(let i=tasks.length-1;i>=0;i--){
      if(tasks[i].id===deleted)tasks.splice(i,1);
      else tasks[i].dependencies=(tasks[i].dependencies||[]).filter(id=>id!==deleted);
    }
    if(window.daymarkRecords)window.daymarkRecords=window.daymarkRecords.filter(record=>record.task_id!==deleted);
    dialog.close();render();window.dispatchEvent(new Event('tasksChanged'));window.dispatchEvent(new Event('recordsChanged'));
  }catch(error){dialog.querySelector('[role=alert]').textContent=error.message;}
  finally{button.disabled=false;}
};
$('#today').textContent=format(today,{dateStyle:'full'});
$('#prev').onclick=()=>choose(shift(selected,-7));
$('#next').onclick=()=>choose(shift(selected,7));
$('#reset').onclick=()=>choose(today);
$('#filter').onchange=render;
function choose(key){ selected=key; render(); }
function row(parent,tag,markup,t) {
  const el=document.createElement(tag);
  el.innerHTML=markup;
  el.querySelector('.name').textContent=t.name;
  el.onclick=()=>openTask(t,t.occurrenceDate);
  $(parent).append(el);
  return el;
}
function clockLabel(minutes){
  const hour=Math.floor(minutes/60),minute=minutes%60,ampm=hour>=12?'PM':'AM',display=hour%12||12;
  return display+(minute?':'+String(minute).padStart(2,'0'):'')+' '+ampm;
}
function renderTimeline(){
  const card=$('#timelineCard');if(!card)return;
  const expanded=card.classList.contains('timeline-expanded'),start=expanded?0:6,end=expanded?24:22,hourPx=expanded?48:30;
  const axis=$('#timelineAxis'),track=$('#timelineTrack'),untimed=$('#timelineUnscheduled');
  $('#timelineDate').textContent=format(selected,{weekday:'long',month:'long',day:'numeric'});
  axis.replaceChildren();track.replaceChildren();untimed.replaceChildren();
  for(let hour=start;hour<end;hour++){
    const tick=document.createElement('div');tick.className='timeline-hour';tick.style.height=hourPx+'px';tick.textContent=clockLabel(hour*60);axis.append(tick);
  }
  track.style.height=(end-start)*hourPx+'px';track.style.setProperty('--hour-px',hourPx+'px');
  const timed=[],withoutTime=[];
  for(const task of tasks.map(item=>window.daymarkRecurrence.taskAt(item,selected)).filter(item=>item&&item.planned===selected)){
    const entry={label:task.name,time:task.start_time||'',minutes:Number(task.minutes)||30,kind:'task',item:task};
    (entry.time?timed:withoutTime).push(entry);
  }
  for(const record of window.daymarkRecords||[]){
    const occurrence=window.daymarkRecurrence.recordAt(record,selected);
    if(!occurrence||occurrence.occurrenceSkipped||!['Meeting','Event'].includes(record.kind))continue;
    const entry={label:record.title,time:record.time||'',minutes:60,kind:record.kind.toLowerCase(),item:occurrence};
    const endMatch=String(record.notes||'').match(/End time:\s*(\d{1,2}):(\d{2})/i);
    if(endMatch&&entry.time){const stop=Number(endMatch[1])*60+Number(endMatch[2]),begin=Number(entry.time.slice(0,2))*60+Number(entry.time.slice(3));if(stop>begin)entry.minutes=stop-begin;}
    (entry.time?timed:withoutTime).push(entry);
  }
  const first=start*60,last=end*60;
  const visible=[],outside=[];
  for(const item of timed){const begin=Number(item.time.slice(0,2))*60+Number(item.time.slice(3)),finish=begin+item.minutes;
    if(finish<=first||begin>=last){outside.push(item);continue;}
    visible.push({...item,begin:Math.max(first,begin),finish:Math.min(last,finish)});}
  visible.sort((a,b)=>a.begin-b.begin||a.finish-b.finish);
  const lanes=[];
  for(const item of visible){let lane=lanes.findIndex(endAt=>endAt<=item.begin);if(lane<0){lane=lanes.length;lanes.push(item.finish);}else lanes[lane]=item.finish;item.lane=lane;}
  const laneCount=Math.max(1,lanes.length);
  for(const item of visible){
    const block=document.createElement('button');block.type='button';block.className='timeline-event '+item.kind+(item.kind==='task'&&complete(item.item)?' completed':'');
    const top=(item.begin-first)/60*hourPx,height=Math.max(25,(item.finish-item.begin)/60*hourPx);
    block.style.top=top+'px';block.style.height=height+'px';block.style.left=`calc(${item.lane} * (100% / ${laneCount}))`;block.style.width=`calc(100% / ${laneCount} - 3px)`;
    block.innerHTML='<b></b><small></small>';block.querySelector('b').textContent=item.label;block.querySelector('small').textContent=clockLabel(Number(item.time.slice(0,2))*60+Number(item.time.slice(3)));
    block.title=item.label+' · '+clockLabel(Number(item.time.slice(0,2))*60+Number(item.time.slice(3)))+' · '+item.minutes+' minutes';
    block.onclick=()=>item.kind==='task'?openTask(item.item,item.item.occurrenceDate):window.daymarkEditRecord?.(item.item,item.item.occurrenceDate);track.append(block);
  }
  const list=[...withoutTime,...outside];
  if(list.length){const heading=document.createElement('strong');heading.textContent=outside.length?'Untimed or outside visible hours':'Untimed';untimed.append(heading);
    for(const item of list){const button=document.createElement('button');button.type='button';button.className='timeline-untimed';button.textContent=item.label+(item.time?' · '+item.time:'');button.onclick=()=>item.kind==='task'?openTask(item.item,item.item.occurrenceDate):window.daymarkEditRecord?.(item.item,item.item.occurrenceDate);untimed.append(button);}}
  else untimed.textContent='No untimed tasks or events.';
}
const expandTimeline=$('#timelineExpand');
expandTimeline?.addEventListener('click',()=>{
  const expanded=$('#timelineCard').classList.toggle('timeline-expanded');
  expandTimeline.textContent=expanded?'Close expanded chart':'Expand';expandTimeline.setAttribute('aria-expanded',String(expanded));renderTimeline();
  if(expanded)expandTimeline.focus();
});
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&$('#timelineCard')?.classList.contains('timeline-expanded')){
  $('#timelineCard').classList.remove('timeline-expanded');expandTimeline.textContent='Expand';expandTimeline.setAttribute('aria-expanded','false');renderTimeline();expandTimeline.focus();}});
window.addEventListener('recordsChanged',renderTimeline);
window.addEventListener('timelineRecordsLoaded',renderTimeline);

function render(){
  window.daymarkDate=selected;
  window.dispatchEvent(new Event("tasksChanged"));
  for(const id of ['#week','#daily','#deadlines','tbody']) $(id).replaceChildren();
  const monday=shift(selected,-((date(selected).getDay()+6)%7));
  for(let i=0;i<7;i++){
    const key=shift(monday,i);
    const button=document.createElement('button');
    button.title=format(key,{dateStyle:'full'});
    button.setAttribute('aria-pressed',key===selected);
    button.innerHTML=format(key,{weekday:'short'})+'<b>'+date(key).getDate()+'</b>';
    if(tasks.some(t=>window.daymarkRecurrence.taskAt(t,key))) button.className='marked';
    button.onclick=()=>choose(key);
    $('#week').append(button);
  }
  const daily=tasks.map(t=>window.daymarkRecurrence.taskAt(t,selected)).filter(t=>t&&t.planned===selected).sort((a,b)=>complete(a)-complete(b));
  const sum=items=>items.reduce((total,t)=>total+t.minutes,0);
  const total=sum(daily), done=sum(daily.filter(complete));
  $('#hours').textContent=duration(total);
  $('#count').textContent=daily.length+(daily.length===1?' task':' tasks')+' planned';
  $('#progress').style.width=(total?100*done/total:0)+'%';
  $('#done').textContent=duration(done)+' completed';
  $('#left').textContent=duration(total-done)+' remaining';
  for(const t of daily){
    const kind=(t.id-1)%4;
    const el=row('#daily','div',`<i class="c${kind}">${icon(['paper','calc','edit','book'][kind])}</i>
      <button class="details"><b class="name"></b><small class="task-context"></small></button>
      <span class="time">${icon('clock')}${duration(t.minutes)}</span><input type="checkbox">`,t);
    const blocked=(t.dependencies||[]).map(id=>tasks.find(item=>item.id===id)).filter(item=>item&&item.status!=='Completed');
    el.querySelector('.task-context').textContent=blocked.length?'Blocked by '+blocked.map(item=>item.name).join(', '):'Due '+format(t.due);
    const box=el.querySelector('input');
    box.checked=complete(t);
    box.setAttribute('aria-label','Complete '+t.name);
    box.onclick=async e=>{
      e.stopPropagation();
      box.disabled=true;
      try {
        if(t.repeat?.frequency){
          const master=tasks.find(item=>item.id===t.id),done=new Set(master?.repeat_done||[]);
          if(box.checked)done.add(t.occurrenceDate);else done.delete(t.occurrenceDate);
          await save({...master,repeat_done:[...done]},t.id,true);
        }else await save({...t,status:box.checked?'Completed':'Not started'},t.id);
      }
      catch(error){ render(); alert(error.message); }
    };
  }
  if(!daily.length) $('#daily').textContent='No tasks planned for '+format(selected)+'.';
  for(const t of tasks.filter(t=>!complete(t)).slice(0,3)){
    const urgent=t.due<=shift(today,1);
    row('#deadlines','button',`<span class="date ${urgent?'urgent':''}">${format(t.due,{month:'short'})}<b>${date(t.due).getDate()}</b></span>
      <b class="name"></b><span class="${urgent?'urgent':''}">${t.due<today?'Overdue':t.due===today?'Today':urgent?'Tomorrow':format(t.due,{weekday:'short'})}</span>`,t);
  }
  if(!$('#deadlines').children.length) $('#deadlines').textContent='All caught up!';
  for(const t of tasks.filter(t=>!$('#filter').value||$('#filter').value===t.status)){
    const tr=row('tbody','tr',`<td><button class="name"></button></td><td class="project"></td>
      <td>${format(t.assigned)}</td><td>${duration(t.minutes)}</td><td>${format(t.planned)}</td>
      <td>${format(t.target)}</td><td>${format(t.due)}</td>
      <td><span class="badge ${complete(t)?'green':t.status==='In progress'?'blue':''}">${t.status}</span></td><td>${icon('edit')}</td>`,t);
    tr.querySelector('.project').textContent=t.project||'—';
    if(t.repeat?.frequency){const badge=document.createElement('small');badge.className='repeat-badge';badge.textContent='↻ '+window.daymarkRecurrence.label(t.repeat);tr.querySelector('td').append(badge);}
  }
  if(!$('tbody').children.length) $('tbody').innerHTML='<tr><td colspan="9">No matching tasks</td></tr>';
  renderTimeline();
}
render();
window.daymarkTasks=tasks;
window.daymarkRender=render;
