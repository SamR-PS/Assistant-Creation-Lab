(() => {
  const $=selector=>document.querySelector(selector);
  const root=$('#assistant');
  if(!root) return;
  const launcher=$('#assistantLauncher');
  const request=(url,options={})=>window.daymarkRequest?window.daymarkRequest(url,options):fetch(url,options);
  const state=$('#assistantState'), message=$('#assistantMessage'), draft=$('#planDraft');
  const input=$('#assistantRequest'), itemsRoot=$('#planItems');
  let plan=[], baseline=[];
  const iso=date=>[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
  const today=iso(new Date());
  const addDays=(key,days)=>{const d=new Date(key+'T12:00:00');d.setDate(d.getDate()+days);return iso(d);};
  const track=async(choice,details)=>{
    try{await request('/assistant/feedback',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({choice,details})});}catch{}
  };
  const answer=$('#scheduleAnswer'), ask=$('#askAI'), make=$('#makePlan');
  launcher.onclick=()=>{
    root.hidden=!root.hidden;
    launcher.setAttribute('aria-expanded',String(!root.hidden));
    launcher.setAttribute('aria-label',root.hidden?'Open Astra assistant':'Close Astra assistant');
    if(!root.hidden) input.focus();
  };
  document.querySelector('nav a[href="#assistant"]')?.addEventListener('click',event=>{
    event.preventDefault();
    root.hidden=false;
    launcher.setAttribute('aria-expanded','true');
    input.focus();
  });
  root.querySelector('.line').insertAdjacentHTML('beforeend','<button id="closeAstra" type="button" aria-label="Close Astra">×</button>');
  $('#closeAstra').onclick=()=>{root.hidden=true;launcher.setAttribute('aria-expanded','false');launcher.setAttribute('aria-label','Open Astra assistant');launcher.focus();};
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!root.hidden){root.hidden=true;launcher.setAttribute('aria-expanded','false');launcher.focus();}});
  const context=()=>({today:iso(new Date()),selected:window.daymarkDate||today});
  function show(text){
    answer.hidden=false;
    answer.textContent=text;
  }
  function summarize(mode){
    const {today,selected}=context();
    const start=mode==='day'?selected:today;
    const end=mode==='week'?addDays(start,6):start;
    const entries=[];
    for(const task of window.daymarkTasks||[]){
      if(task.status==='Completed') continue;
      if(mode==='due'||(task.due>=start&&task.due<=end))
        entries.push(task.due+' · '+(task.due<today?'Overdue':'Due')+' · '+task.name);
      if(mode!=='due'&&task.planned>=start&&task.planned<=end)
        entries.push(task.planned+' '+(task.start_time||'')+' · '+task.name+' · '+task.minutes+' min');
    }
    if(mode!=='due') for(const record of window.daymarkRecords||[]){
      if(record.done||record.kind==='Work log') continue;
      if(record.day>=start&&record.day<=end)
        entries.push(record.day+' '+(record.time||'')+' · '+record.kind+' · '+record.title);
      if(record.follow_up>=start&&record.follow_up<=end)
        entries.push(record.follow_up+' · Follow up · '+record.title);
    }
    const heading=mode==='due'?'Open deadlines':mode==='week'?start+' – '+end:start;
    show(heading+'\n'+(entries.sort().join('\n')||'No open items found.'));
  }
  $('#reviewDay').onclick=()=>summarize('day');
  $('#reviewWeek').onclick=()=>summarize('week');
  $('#reviewDeadlines').onclick=()=>summarize('due');
  async function check(){
    let enabled=false;
    try{
      const response=await request('/assistant/status');
      enabled=response.ok&&(await response.json()).enabled;
    }catch{}
    state.textContent=enabled?'AI available · 20 requests daily':'Local summaries · AI unavailable';
    state.classList.toggle('ready',enabled);
    ask.disabled=make.disabled=!enabled;
    if(!enabled) $('#aiNotice').textContent='Use the schedule buttons above. Questions and plan drafts require Cloudflare Workers AI and the Daymark database setup.';
  }
  async function generate(prompt,mode){
    const response=await request('/assistant/plan',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({prompt,mode,...context()})});
    const result=await response.json();
    if(!response.ok) throw Error(result.error||'AI request failed.');
    return result;
  }
  ask.onclick=async()=>{
    if(!input.value.trim()) return show('Enter a question about your schedule.');
    ask.disabled=make.disabled=true;
    show('Checking your schedule…');
    try{show((await generate(input.value.trim(),'question')).answer);}
    catch(error){show(error.message);}
    finally{ask.disabled=make.disabled=false;}
  };
  function renderPlan(){
    itemsRoot.replaceChildren();
    plan.forEach((item,index)=>{
      const row=document.createElement('article');row.className='plan-item';
      const choice=document.createElement('input');choice.type='checkbox';choice.checked=true;choice.setAttribute('aria-label','Add '+item.name);
      const fields=document.createElement('div');fields.className='plan-item-fields';
      const addField=(name,type,value,wide=false)=>{
        const label=document.createElement('label');label.textContent=name;
        const control=document.createElement('input');control.type=type;control.value=value||'';
        if(type==='number'){control.min='1';control.max='1440';control.step='5';}
        control.oninput=()=>{item[({Task:'name','Work day':'planned','Official due':'due','Start time':'start_time'})[name]||name.toLowerCase()]=type==='number'?Number(control.value):control.value;};
        label.append(control);if(wide)label.classList.add('wide');return label;
      };
      fields.append(addField('Task','text',item.name,true),addField('Project','text',item.project),addField('Minutes','number',item.minutes),
        addField('Assigned','date',item.assigned),addField('Work day','date',item.planned),addField('Target','date',item.target),
        addField('Official due','date',item.due),addField('Start time','time',item.start_time));
      const checklist=document.createElement('label');checklist.textContent='Checklist / action items';checklist.className='wide';
      const textarea=document.createElement('textarea');textarea.rows=2;textarea.value=(item.checklist||[]).join('\n');
      textarea.oninput=()=>{item.checklist=textarea.value.split(/\r?\n/).map(line=>line.trim()).filter(Boolean).slice(0,10);};
      checklist.append(textarea);fields.append(checklist);
      row.append(choice,fields);row.dataset.index=index;itemsRoot.append(row);
    });
  }
  $('#makePlan').onclick=async()=>{
    const prompt=input.value.trim();if(!prompt){message.textContent='Describe the work you want to plan first.';return;}
    ask.disabled=make.disabled=true;message.textContent='Preparing a draft with your Daymark schedule…';draft.hidden=true;
    try{
      const result=await generate(prompt,'plan');
      plan=result.items.map(item=>({...item,assigned:item.assigned||today,planned:item.planned||today,
        target:item.target||item.planned||today,due:item.due||item.target||item.planned||today}));
      baseline=JSON.parse(JSON.stringify(plan));
      $('#planSummary').textContent=result.summary||'Review the suggested tasks below.';
      renderPlan();draft.hidden=false;
      message.textContent=plan.length?'Review and edit the draft, then approve selected items.':'The assistant needs more details before it can draft tasks.';
    }catch(error){message.textContent=error.message;}
    finally{ask.disabled=make.disabled=false;}
  };
  $('#approvePlan').onclick=async()=>{
    const selected=[...itemsRoot.querySelectorAll('.plan-item')].filter(row=>row.querySelector('input[type=checkbox]').checked)
      .map(row=>plan[Number(row.dataset.index)]);
    if(!selected.length){message.textContent='Select at least one task to add.';return;}
    if(selected.some(item=>!item.name||item.assigned>item.planned||item.planned>item.target||item.target>item.due)){
      message.textContent='Fix each task name and date order before adding the draft.';return;
    }
    if(!confirm(`Add ${selected.length} reviewed task${selected.length===1?'':'s'} to your Daymark calendar?`)) return;
    $('#approvePlan').disabled=true;
    try{
      for(const item of selected){
        const response=await request('/tasks',{method:'POST',headers:{'Content-Type':'application/json'},
          body:JSON.stringify({...item,dependencies:[],status:item.status||'Not started'})});
        const saved=await response.json();if(!response.ok)throw Error(saved.error||'Could not save a task.');
        window.daymarkTasks?.push({...item,id:saved.id});
        for(const title of item.checklist||[]){
          const action=await request('/records',{method:'POST',headers:{'Content-Type':'application/json'},
            body:JSON.stringify({task_id:saved.id,kind:'Action item',title,day:item.planned,follow_up:'',done:false})});
          if(!action.ok)throw Error('Task saved, but one checklist item could not be added.');
          window.daymarkRecords?.unshift(await action.json());
        }
      }
      window.dispatchEvent(new Event('recordsChanged'));
      window.daymarkRender?.();
      window.dispatchEvent(new Event('tasksChanged'));
      const changed=selected.some(item=>JSON.stringify(item)!==JSON.stringify(baseline.find(old=>old.name===item.name&&old.planned===item.planned)));
      await track(changed?'edited':'accepted',JSON.stringify({prompt:input.value,items:selected}));
      message.textContent=`Added ${selected.length} reviewed task${selected.length===1?'':'s'}.`;
      draft.hidden=true;plan=[];
    }catch(error){message.textContent=error.message;}
    finally{$('#approvePlan').disabled=false;}
  };
  $('#rejectPlan').onclick=async()=>{
    await track('rejected',JSON.stringify({prompt:input.value,items:plan}));
    draft.hidden=true;plan=[];baseline=[];message.textContent='Draft discarded.';
  };
  check();
})();

(() => {
 const tour=document.querySelector('#daymarkTour');
 if(!tour)return;
 const steps=[
  ['Welcome to Daymark','Your personal workspace for tasks, plans, meetings and projects. This quick tour takes about a minute.'],
  ['Your calendar','Switch between day, week, month, quarter and year. Select a date to focus it. Drag a task to reschedule it.'],
  ['Tasks and priorities','Use Add task to save due dates, planned work, time estimates and project links. Daily priorities gather the items that need attention.'],
  ['Meetings and records','Open Records to add meetings, events, checklists, follow-ups and work logs. Confirmed work logs can feed your weekly briefing.'],
  ['Astra is here when you need it','Use the floating star button to open Astra. Ask about your schedule or request a plan. Review suggestions before adding them.'],
  ['Make Daymark yours','Use the theme button in the top bar to switch between light and dark mode. Your choice stays saved on this device.']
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
