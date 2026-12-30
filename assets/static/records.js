(() => {
  const editor = $('#entry'), form = $('#entryForm'), fields = form.elements;
  const taskFilter = $('#taskFilter'), kindFilter = $('#kindFilter');
  const report = $('#report'), week = $('#weekDate'), notice = $('#notice');
  let records = [], active, dirty = false, loadedDay = '', loading = false;

  async function request(url, method='GET', data) {
    const response = await workspaceRequest(url, {method, headers:{'Content-Type':'application/json'},
      body:JSON.stringify(data)});
    if (!response.ok) {
      const error = await response.json().catch(()=>({}));
      throw Error(error.error || 'Could not access local records. Reload and retry.');
    }
    return response.json();
  }

  function options(select, all) {
    const previous = select.value;
    select.replaceChildren();
    if (all) select.add(new Option('All tasks',''));
    else select.add(new Option('No linked task',''));
    for (const task of tasks) select.add(new Option(task.name,task.id));
    if (previous) select.value = previous;
  }

  function showFields() {
    const log = fields.kind.value === 'Work log';
    const meeting = ['Meeting','Event'].includes(fields.kind.value);
    $('#logFields').hidden = !log;
    $('#logHelp').hidden = !log;
    $('#doneLabel').hidden = log;
    $('#meetingFields').hidden = !meeting;
    const submission=fields.kind.value==='Submission', review=fields.kind.value==='Outcome review';
    $('#outcomeFields').hidden = !submission&&!review;
    $('#submissionStatusLabel').hidden = !submission;
    $('#gradeLabel').textContent=submission?'Grade or score':'Outcome / score';
    $('#feedbackLabel').textContent=submission?'Feedback':'Feedback and lessons';
    fields.time.required = fields.kind.value === 'Meeting';
    fields.task_id.required = !meeting;
  }

  function edit(record) {
    active = record;
    form.reset();
    options(fields.task_id,false);
    $('#entryTitle').textContent = record ? 'Edit record' : 'Add record';
    $('#deleteRecord').hidden = !record;
    fields.kind.disabled = !!record;
    fields.day.value = selected;
    if (kindFilter.value) fields.kind.value = kindFilter.value;
    if (taskFilter.value) fields.task_id.value = taskFilter.value;
    for (const input of fields) {
      if (!record || !input.name) continue;
      if (input.type === 'checkbox') input.checked = !!record[input.name];
      else input.value = record[input.name] ?? '';
    }
    showFields();
    form.querySelector('[role=alert]').textContent = '';
    editor.showModal();
  }
  window.daymarkEditRecord=edit;

  async function persist(data) {
    const saved = await request(data.id ? '/records/'+data.id : '/records',
      data.id ? 'PUT' : 'POST', data);
    records = [saved,...records.filter(r=>r.id!==saved.id)]
      .sort((a,b)=>b.day.localeCompare(a.day)||b.id-a.id);
    window.daymarkRecords=records;
    draw();
    window.dispatchEvent(new Event('recordsChanged'));
  }

  fields.kind.onchange = showFields;
  $('#dismiss').onclick = $('#cancelEntry').onclick = ()=>editor.close();
  $('#newRecord').onclick = ()=>edit();
  $('#deleteRecord').onclick = async ()=>{
    if(!active)return;
    if(!confirm(`Delete “${active.title}”? This cannot be undone.`))return;
    const button=$('#deleteRecord');button.disabled=true;
    try{
      await request('/records/'+active.id,'DELETE',{});
      records=records.filter(record=>record.id!==active.id);window.daymarkRecords=records;
      editor.close();active=undefined;draw();window.dispatchEvent(new Event('recordsChanged'));
      notice.textContent='Record deleted.';
    }catch(error){form.querySelector('[role=alert]').textContent=error.message;}
    finally{button.disabled=false;}
  };
  $('#linked').onclick = ()=>{
    dialog.close();
    taskFilter.value = editing;
    kindFilter.value = '';
    draw();
    location.hash = 'records';
    $('#records').scrollIntoView();
  };
  form.onsubmit = async event => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    const button = form.querySelector('.primary');
    button.disabled = true;
    try {
      await persist({...data,id:active?.id,task_id:fields.task_id.value?Number(data.task_id):null,reminder_minutes:data.reminder_minutes===''?null:Number(data.reminder_minutes),kind:fields.kind.value,
        confirmed:fields.confirmed.checked,done:fields.done.checked});
      if (taskFilter.value) taskFilter.value = data.task_id;
      if (kindFilter.value) kindFilter.value = fields.kind.value;
      draw();
      editor.close();
      if (fields.kind.value === 'Work log') {
        notice.textContent = 'Work log changed. Generate again to update the briefing.';
      }
    } catch (error) {
      form.querySelector('[role=alert]').textContent = error.message;
    } finally { button.disabled = false; }
  };

  function item(parent,title,detail,open,record) {
    const row = document.createElement('div');
    row.className = 'record';
    if (record && record.kind !== 'Work log') {
      const box = document.createElement('input');
      box.type = 'checkbox';
      box.checked = !!record.done;
      box.setAttribute('aria-label','Complete '+record.title);
      box.onchange = async ()=>{
        box.disabled = true;
        try { await persist({...record,done:box.checked}); }
        catch(error) { draw(); alert(error.message); }
      };
      row.append(box);
    }
    const button = document.createElement('button');
    button.textContent = title;
    const small = document.createElement('small');
    small.textContent = detail;
    button.append(small);
    button.onclick = open;
    row.append(button);
    parent.append(row);
  }

  function draw() {
    options(taskFilter,true);
    const entries = $('#entries'), priorities = $('#priorities');
    entries.replaceChildren();
    priorities.replaceChildren();
    const byId = new Map(tasks.map(t=>[t.id,t]));
    for (const t of tasks) {
      if (!complete(t) && (t.planned===selected || t.due<=selected || t.target===selected)) {
        const reason = t.due<selected?'Overdue':t.due===selected?'Due today':
          t.target===selected?'Target date':'Planned';
        item(priorities,t.name,reason+' · Due '+format(t.due),()=>openTask(t));
      }
    }
    for (const r of records) {
      const task = byId.get(r.task_id);
      if (!task && !['Meeting','Event'].includes(r.kind)) continue;
      const taskName=task?.name||'No linked task';
      const log = r.kind==='Work log';
      const follow = r.follow_up===selected;
      const meta = [r.kind,taskName,r.day];
      if (r.time) meta.push(r.time);
      if (r.follow_up) meta.push('Follow up '+r.follow_up);
      if (log) meta.push(r.confirmed?'Confirmed':'Draft');
      if (!r.done && (follow || (!log && r.day===selected))) {
        item(priorities,r.title,(follow?'Follow up · ':'')+r.kind+' · '+taskName,()=>edit(r),r);
      }
      if (taskFilter.value && +taskFilter.value!==r.task_id) continue;
      if (kindFilter.value && kindFilter.value!==r.kind) continue;
      const summary = log ? '\n'+(r.completed||r.progress||r.results||r.decisions||r.next_steps||r.deliverables||r.blockers||r.priorities)
        : '\n'+(r.notes||r.feedback||r.grade||'');
      item(entries,r.title,meta.join(' · ')+summary,()=>edit(r),r);
    }
    if (!entries.children.length) entries.textContent='No matching records. Use Add record to get started.';
    if (!priorities.children.length) priorities.textContent='No priorities for '+format(selected)+'.';
  }
  taskFilter.onchange = kindFilter.onchange = draw;
  window.addEventListener('tasksChanged',draw);
  for (const id of ['scheduleTab','priorityTab']) {
    $('#'+id).onclick = ()=>{
      const priority = id==='priorityTab';
      $('#priorities').hidden = !priority;
      $('#daily').hidden = priority;
      $('#scheduleTab').setAttribute('aria-pressed',!priority);
      $('#priorityTab').setAttribute('aria-pressed',priority);
    };
  }

  function busy(state) {
    loading = state;
    for (const el of [week,report,$('#storeBrief'),$('#generate')]) el.disabled = state;
  }
  async function load(generate=false) {
    if (loading) return;
    if (!week.value || (dirty && !confirm('Discard unsaved briefing edits?'))) {
      week.value = loadedDay;
      return;
    }
    busy(true);
    try {
      const result = await request('/briefings/'+week.value);
      loadedDay = week.value;
      $('#source').textContent = result.monday+' – '+result.sunday+' · Confirmed logs: '+result.count;
      const saved = !generate && result.saved!==null;
      report.value = saved ? result.saved : result.generated;
      dirty = generate;
      notice.textContent = saved ? 'Saved briefing loaded.' : 'Generated preview. Save to keep this version.';
    } catch(error) {
      week.value = loadedDay || today;
      notice.textContent = error.message;
    } finally { busy(false); }
  }
  report.oninput = ()=>{dirty=true; notice.textContent='Unsaved changes';};
  week.onchange = ()=>load();
  $('#generate').onclick = ()=>load(true);
  $('#storeBrief').onclick = async ()=>{
    if (!loadedDay || loadedDay!==week.value) return;
    busy(true);
    try {
      await request('/briefings/'+loadedDay,'PUT',{body:report.value});
      dirty = false;
      notice.textContent = 'Briefing saved locally.';
    } catch(error) { notice.textContent = error.message; }
    finally { busy(false); }
  };
  week.value = today;
  load();
  draw();
  function reloadRecords(){
    request('/records').then(data=>{records=data;window.daymarkRecords=records;draw();window.dispatchEvent(new Event('timelineRecordsLoaded'));})
      .catch(error=>{$('#entries').textContent=error.message;});
  }
  window.addEventListener('recordsChanged',reloadRecords);
  reloadRecords();
})();
