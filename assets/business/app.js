(() => {
  const $ = selector => document.querySelector(selector);
  const taskRows=$('#taskRows'), resourceList=$('#resourceList');
  const appStatus=$('#appStatus');
  let identity=null,tasks=[],resources=[];
  const today=()=>{const date=new Date();date.setMinutes(date.getMinutes()-date.getTimezoneOffset());return date.toISOString().slice(0,10);};

  function showStatus(message,error=false){appStatus.textContent=message;appStatus.hidden=!message;appStatus.classList.toggle('error',error);}
  async function request(path,options={}){
    const response=await fetch(path,{...options,headers:{...options.headers,'X-Workspace':String(identity)}});
    if(response.status===401){location.replace('/login');throw new Error('Your sign-in expired.');}
    if(response.status===403){location.replace('/account');throw new Error('Please finish account setup first.');}
    if(response.status===409)throw new Error('Your account changed in another tab. Reload this page.');
    if(!response.ok){let message='The request did not finish.';try{message=(await response.json()).error||message;}catch{}throw new Error(message);}
    return response.json();
  }
  function localDate(value){
    if(!value)return '—';
    const date=new Date(`${value}T12:00:00`);
    return Number.isNaN(date.valueOf())?value:new Intl.DateTimeFormat(undefined,{month:'short',day:'numeric',year:'numeric'}).format(date);
  }
  function make(tag,className,text){const element=document.createElement(tag);if(className)element.className=className;if(text!==undefined)element.textContent=text;return element;}
  function renderTasks(){
    const query=$('#taskSearch').value.trim().toLocaleLowerCase();
    const shown=tasks.filter(task=>[task.name,task.project,task.status].join(' ').toLocaleLowerCase().includes(query))
      .sort((a,b)=>String(a.due).localeCompare(String(b.due))||a.name.localeCompare(b.name));
    taskRows.replaceChildren();
    if(!shown.length){const row=make('tr');const cell=make('td','empty-state',tasks.length?'No tasks match that search.':'No Daymark tasks yet. Add one here or open Daymark.');cell.colSpan=7;row.append(cell);taskRows.append(row);}
    for(const task of shown){
      const row=document.createElement('tr');
      row.append(make('td','task-cell',task.name),make('td','',task.project||'—'),make('td','',localDate(task.planned)),make('td','',localDate(task.target)),make('td','',localDate(task.due)),make('td','',`${task.minutes} min`));
      const statusCell=make('td');const select=document.createElement('select');select.className='status-select';select.setAttribute('aria-label',`Status for ${task.name}`);
      for(const value of ['Not started','In progress','Completed'])select.add(new Option(value,value,value===task.status,value===task.status));
      select.addEventListener('change',async()=>{
        const old=task.status;select.disabled=true;task.status=select.value;
        try{await request(`/tasks/${task.id}`,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(task)});showStatus(`${task.name}: status saved to Daymark.`);}
        catch(error){task.status=old;select.value=old;showStatus(error.message,true);}
        finally{select.disabled=false;renderCounts();}
      });
      statusCell.append(select);row.append(statusCell);taskRows.append(row);
    }
    $('#taskCount').textContent=`${tasks.length} ${tasks.length===1?'task':'tasks'}`;
  }
  function renderCounts(){
    const open=tasks.filter(task=>task.status!=='Completed').length;
    const late=tasks.filter(task=>task.status!=='Completed'&&task.due<today()).length;
    $('#openCount').textContent=String(open);$('#lateCount').textContent=String(late);$('#resourceMetric').textContent=String(resources.length);
  }
  function filteredResources(){
    const query=$('#resourceSearch').value.trim().toLocaleLowerCase(),kind=$('#resourceKindFilter').value;
    return resources.filter(item=>(!kind||item.kind===kind)&&[item.title,item.project,item.details,item.url,...(item.tags||[])].join(' ').toLocaleLowerCase().includes(query));
  }
  function renderResources(){
    const shown=filteredResources();resourceList.replaceChildren();
    $('#resourceCount').textContent=`${resources.length} ${resources.length===1?'item':'items'}`;
    if(!shown.length){resourceList.append(make('p','empty-state',resources.length?'No saved items match.':'Save a rubric, note, guide, or link to start your library.'));renderCounts();return;}
    for(const item of shown){
      const card=make('article','resource-card');const top=make('div','resource-top');
      const kind=make('span','resource-kind',item.kind);top.append(kind,make('span','resource-project',item.project||'General'));
      card.append(top,make('h3','',item.title));
      if(item.details)card.append(make('p','resource-details',item.details));
      if(item.tags?.length){const tags=make('div','tags');for(const tag of item.tags)tags.append(make('span','tag',tag));card.append(tags);}
      const actions=make('div','resource-actions');
      if(item.url){const link=document.createElement('a');link.href=item.url;link.target='_blank';link.rel='noopener noreferrer';link.textContent='Open link ↗';actions.append(link);}
      const edit=make('button','','Edit');edit.type='button';edit.addEventListener('click',()=>editResource(item));
      const remove=make('button','danger','Delete');remove.type='button';remove.addEventListener('click',()=>deleteResource(item));
      actions.append(edit,remove);card.append(actions);resourceList.append(card);
    }
    renderCounts();
  }
  async function saveResource(value,id=''){
    const path=id?`/business/resources/${id}`:'/business/resources';
    const saved=await request(path,{method:id?'PUT':'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(value)});
    resources=[saved,...resources.filter(item=>item.id!==saved.id)];renderResources();return saved;
  }
  function resourceValue(form){
    const data=new FormData(form);return {title:String(data.get('title')||'').trim(),kind:String(data.get('kind')||'Note'),project:String(data.get('project')||'').trim(),details:String(data.get('details')||'').trim(),url:String(data.get('url')||'').trim(),tags:String(data.get('tags')||'').split(',').map(tag=>tag.trim()).filter(Boolean)};
  }
  function resetResourceForm(){const form=$('#resourceForm');form.reset();form.elements.id.value='';$('#resourceSummary').textContent='+ Save something';$('#saveResource').textContent='Save to library';$('#cancelResource').hidden=true;$('#resourceFormStatus').textContent='';}
  function editResource(item){
    const form=$('#resourceForm');$('#resourceDetails').open=true;form.elements.id.value=item.id;form.elements.title.value=item.title;form.elements.kind.value=item.kind;form.elements.project.value=item.project;form.elements.url.value=item.url;form.elements.details.value=item.details;form.elements.tags.value=(item.tags||[]).join(', ');
    $('#resourceSummary').textContent='Editing saved item';$('#saveResource').textContent='Save changes';$('#cancelResource').hidden=false;form.elements.title.focus();
  }
  async function deleteResource(item){
    if(!confirm(`Delete “${item.title}” from your saved library?`))return;
    try{await request(`/business/resources/${item.id}`,{method:'DELETE',headers:{'Content-Type':'application/json'},body:'{}'});resources=resources.filter(entry=>entry.id!==item.id);renderResources();showStatus('Saved item deleted.');}
    catch(error){showStatus(error.message,true);}
  }
  function csvCell(value){return `"${String(value??'').replaceAll('"','""')}"`;}
  function exportTasks(){
    const lines=[['Task','Project','Planned day','Target finish','Official due','Minutes','Status'],...tasks.map(task=>[task.name,task.project,task.planned,task.target,task.due,task.minutes,task.status])];
    const csv=lines.map(line=>line.map(csvCell).join(',')).join('\r\n');const blob=new Blob([csv],{type:'text/csv;charset=utf-8'});const link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download=`aster-business-work-${today()}.csv`;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);
  }
  async function load(){
    const meResponse=await fetch('/me');if(meResponse.status===401){location.replace('/login');return;}
    if(!meResponse.ok)throw new Error('Aster Business could not verify your account.');
    const me=await meResponse.json();if(!me.id)throw new Error('Aster Business could not verify your account.');identity=me.id;
    $('#welcome').textContent=`Welcome, ${me.username}.`;$('#todayLabel').textContent=new Intl.DateTimeFormat(undefined,{weekday:'long',month:'long',day:'numeric'}).format(new Date());
    const [taskData,resourceData]=await Promise.all([request('/tasks'),request('/business/resources')]);tasks=taskData;resources=resourceData;renderTasks();renderResources();renderCounts();
  }
  $('#resourceForm').addEventListener('submit',async event=>{
    event.preventDefault();const form=event.currentTarget,id=form.elements.id.value;$('#saveResource').disabled=true;$('#resourceFormStatus').textContent='Saving…';
    try{await saveResource(resourceValue(form),id);resetResourceForm();$('#resourceDetails').open=false;showStatus(id?'Saved changes.':'Added to your library.');}
    catch(error){$('#resourceFormStatus').textContent=error.message;}
    finally{$('#saveResource').disabled=false;}
  });
  $('#cancelResource').addEventListener('click',resetResourceForm);
  $('#resourceSearch').addEventListener('input',renderResources);$('#resourceKindFilter').addEventListener('change',renderResources);
  $('#captureForm').addEventListener('submit',async event=>{
    event.preventDefault();const form=event.currentTarget,text=String(new FormData(form).get('capture')||'').trim();if(!text)return;
    const title=(text.split(/\r?\n/).find(line=>line.trim())||'Quick note').trim().slice(0,120);
    const value={title,kind:form.elements.kind.value,project:form.elements.project.value.trim(),details:text,url:'',tags:['quick capture']};
    $('#captureStatus').textContent='Saving…';
    try{await saveResource(value);form.reset();$('#captureStatus').textContent='Saved to your library.';$('#resourceSearch').value='';$('#resourceKindFilter').value='';renderResources();}
    catch(error){$('#captureStatus').textContent=error.message;}
  });
  $('#taskForm').addEventListener('submit',async event=>{
    event.preventDefault();const form=event.currentTarget,data=new FormData(form),planned=String(data.get('planned')),target=String(data.get('target')),due=String(data.get('due')),assigned=planned<today()?planned:today();
    if(!planned||!target||!due||assigned>planned||planned>target||target>due){$('#taskFormStatus').textContent='Set dates in this order: planned day, target finish, official due.';return;}
    const task={name:String(data.get('name')).trim(),project:String(data.get('project')||'').trim(),minutes:Number(data.get('minutes')),assigned,planned,target,due,status:'Not started',start_time:'',dependencies:[],repeat:null,repeat_done:[]};
    $('#taskFormStatus').textContent='Saving to Daymark…';
    try{const saved=await request('/tasks',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(task)});tasks.push(saved);form.reset();form.elements.minutes.value='40';for(const field of ['planned','target','due'])form.elements[field].value=today();renderTasks();renderCounts();$('#taskFormStatus').textContent='Task added to Daymark.';}
    catch(error){$('#taskFormStatus').textContent=error.message;}
  });
  $('#taskSearch').addEventListener('input',renderTasks);$('#exportTasks').addEventListener('click',exportTasks);
  $('#copyOutline').addEventListener('click',async()=>{
    const outline=$('#wordOutline');
    try{await navigator.clipboard.writeText(outline.value);$('#outlineStatus').textContent='Outline copied. Paste it into Word.';}
    catch{outline.focus();outline.select();$('#outlineStatus').textContent='Select and copy the outline, then paste it into Word.';}
  });
  const theme=$('#themeToggle');
  function applyTheme(dark){
    document.documentElement.classList.toggle('dark',dark);
    $('#themeColorMeta').content=dark?'#0d0d19':'#f7f5fc';
    theme.setAttribute('aria-pressed',String(dark));
    theme.setAttribute('aria-label',dark?'Switch to light mode':'Switch to dark mode');
    theme.title=dark?'Switch to light mode':'Switch to dark mode';
    theme.textContent=dark?'☼':'◐';
  }
  let themePreference=null;
  try{themePreference=localStorage.getItem('forma-theme');}catch{}
  if(!themePreference){try{themePreference=localStorage.getItem('aster-business-theme');if(themePreference)localStorage.setItem('forma-theme',themePreference);}catch{}}
  applyTheme(themePreference?themePreference==='dark':matchMedia('(prefers-color-scheme: dark)').matches);
  theme.addEventListener('click',()=>{
    const dark=!document.documentElement.classList.contains('dark');applyTheme(dark);
    try{localStorage.setItem('forma-theme',dark?'dark':'light');}catch{}
  });
  window.addEventListener('storage',event=>{if(event.key==='forma-theme'&&event.newValue)applyTheme(event.newValue==='dark');});

  const tourDialog=$('#tourDialog');
  const tourSteps=[
    {title:'Everything in one place',description:'Aster Business brings your project tools, saved information, and work overview together. Daymark and Strata can still be opened and used on their own.'},
    {title:'Open the tool you need',description:'Use the three workspace cards to launch Daymark, Strata, or the Word guide. The top navigation jumps to sections on this page.'},
    {title:'Keep useful information',description:'Save notes, rubrics, guides, and links in Saved library. Search or filter them later. This version stores text and links; it does not upload files.'},
    {title:'Plan and review work',description:'Work table shows your Daymark tasks. Add a task here, update its status, or export a CSV. For meetings, records, and full task edits, open Daymark.'},
    {title:'Use the guides and connections',description:'Word help gives you a simple document workflow and outline. Microsoft can be an optional connection for personal or work accounts, but it is not connected yet and needs Aster’s Microsoft app setup first.'}
  ];
  let tourIndex=0;
  function renderTour(){
    const step=tourSteps[tourIndex];$('#tourStepLabel').textContent=`STEP ${tourIndex+1} OF ${tourSteps.length}`;
    $('#tourTitle').textContent=step.title;$('#tourDescription').textContent=step.description;
    $('#tourProgress').style.width=`${((tourIndex+1)/tourSteps.length)*100}%`;
    $('#tourBack').disabled=tourIndex===0;$('#tourSkip').hidden=tourIndex===tourSteps.length-1;
    $('#tourNext').textContent=tourIndex===tourSteps.length-1?'Finish':'Next';
  }
  function startTour(){tourIndex=0;renderTour();if(!tourDialog.open)tourDialog.showModal();}
  function finishTour(){tourDialog.close();try{localStorage.setItem('aster-business-tour-seen','1');}catch{}}
  $('#tourButton').addEventListener('click',startTour);$('#heroTourButton').addEventListener('click',startTour);
  $('#tourClose').addEventListener('click',finishTour);$('#tourSkip').addEventListener('click',finishTour);
  $('#tourBack').addEventListener('click',()=>{if(tourIndex>0){tourIndex--;renderTour();}});
  $('#tourNext').addEventListener('click',()=>{if(tourIndex<tourSteps.length-1){tourIndex++;renderTour();}else finishTour();});
  tourDialog.addEventListener('click',event=>{if(event.target===tourDialog)finishTour();});
  let tourSeen=false;try{tourSeen=localStorage.getItem('aster-business-tour-seen')==='1';}catch{}
  $('#todayLabel').textContent=new Intl.DateTimeFormat(undefined,{weekday:'long',month:'long',day:'numeric'}).format(new Date());
  for(const field of ['planned','target','due'])$('#taskForm').elements[field].value=today();
  $('#taskForm').elements.planned.addEventListener('change',event=>{const planned=event.target.value;const target=$('#taskForm').elements.target;if(!target.value||target.value<planned)target.value=planned;const due=$('#taskForm').elements.due;if(!due.value||due.value<target.value)due.value=target.value;});
  load().then(()=>{if(!tourSeen)startTour();}).catch(error=>showStatus(`${error.message} Check your connection and reload.`,true));
})();
