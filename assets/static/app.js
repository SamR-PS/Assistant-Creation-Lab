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
const complete = t => t.status==='Completed';
const dialog = $('dialog[aria-labelledby="title"]'), form = dialog.querySelector('form');
window.daymarkChoose = choose;
let editing;
function openTask(t) {
  editing = t?.id;
  $("#linked").hidden = !t;
  $('#deleteTask').hidden = !t;
  $('#title').textContent = t ? 'Edit task' : 'Add task';
  const values = t || {name:'',minutes:60,status:'Not started',assigned:selected<today?selected:today,
    project:'',start_time:'',dependencies:[],planned:selected,target:selected,due:selected};
  for (const field of form.elements) if (field.name) field.value = values[field.name];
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
async function save(t,id) {
  const response = await workspaceRequest(id ? '/tasks/'+id : '/tasks',{
    method:id?'PUT':'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(t)
  });
  const result = await response.json();
  if (!response.ok) throw Error(result.error);
  const previous = tasks.findIndex(item => item.id===id);
  if(previous<0) tasks.push({...t,id:result.id});
  else tasks[previous]=t;
  tasks.sort((a,b)=>a.due.localeCompare(b.due)||a.id-b.id);
  selected=t.planned;
  $('#filter').value='';
  render();
}
form.onsubmit = async event => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(form));
  data.minutes=Number(data.minutes);
  data.dependencies=[...$('#taskDependencies').selectedOptions].map(option=>Number(option.value));
  form.querySelector('.primary').disabled=true;
  try { await save({...data,id:editing},editing); dialog.close(); }
  catch(e) { dialog.querySelector('[role=alert]').textContent=e.message; }
  finally { form.querySelector('.primary').disabled=false; }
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
  if(!confirm(`Delete “${task.name}”?${detail?' '+detail+'.':''} This cannot be undone.`))return;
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
  el.onclick=()=>openTask(t);
  $(parent).append(el);
  return el;
}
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
    if(tasks.some(t=>t.planned===key)) button.className='marked';
    button.onclick=()=>choose(key);
    $('#week').append(button);
  }
  const daily=tasks.filter(t=>t.planned===selected).sort((a,b)=>complete(a)-complete(b));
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
      try { await save({...t,status:box.checked?'Completed':'Not started'},t.id); }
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
  }
  if(!$('tbody').children.length) $('tbody').innerHTML='<tr><td colspan="9">No matching tasks</td></tr>';
}
render();
window.daymarkTasks=tasks;
window.daymarkRender=render;
