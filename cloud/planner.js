const day = value => typeof value==='string' && /^\d{4}-\d\d-\d\d$/.test(value)
  && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().startsWith(value);
const repeatFrequencies = new Set(['daily','weekdays','weekly','biweekly','monthly','yearly']);
const logFields = ['completed','decisions','results','progress','blockers','next_steps','deliverables','priorities'];
const text = (s,n) => typeof s==='string' && s.trim() && s.length<=n;
const unpack = row => ({...JSON.parse(row.body),id:row.id});

export async function planner({db,url,method,data:d,id,admin,query,fail,json}) {
  const path = url.pathname;
  const requestedOwner=url.searchParams.get('profile');
  if(requestedOwner&&Number(requestedOwner)!==id)fail(403,'Sign in to that account to view its Daymark schedule.');
  const owner=id;
  const match = path.match(/^\/(tasks|records)(?:\/(\d+))?$/);
  const invalid = () => fail(400,'Check the required fields and date order.');
  const repeatRule=(raw,base)=>{
    if(raw==null||raw==='')return null;
    if(typeof raw!=='object'||Array.isArray(raw)||!repeatFrequencies.has(raw.frequency)||
      (raw.until!==undefined&&raw.until!==''&&(!day(raw.until)||raw.until<base)))invalid();
    return {frequency:raw.frequency,until:raw.until||''};
  };
  const repeatDates=(raw)=>{
    if(raw===undefined)return [];
    if(!Array.isArray(raw)||raw.length>1000||raw.some(value=>!day(value))||new Set(raw).size!==raw.length)invalid();
    return raw;
  };
  if(path==='/trash'){
    const cutoff=Date.now()-604800000;
    if(method==='GET')return json((await query("SELECT id,json_extract(body,'$.name') AS name,removed FROM task_bin WHERE owner=? AND removed>? ORDER BY removed DESC",id,cutoff).all()).results);
    if(method!=='POST'||!Number.isSafeInteger(d.id))fail(400,'Choose a task.');
    const row=await query('SELECT * FROM task_bin WHERE id=? AND owner=? AND removed>?',d.id,id,cutoff).first();
    if(!row)fail(404,'Task unavailable.');
    const restored=await db.batch([
      query('INSERT INTO tasks(id,owner,body) SELECT id,owner,body FROM task_bin WHERE id=? AND owner=? AND removed=?',d.id,id,row.removed),
      query(`INSERT INTO records(id,task_id,body) SELECT json_extract(j.value,'$.id'),b.id,json_extract(j.value,'$.body')
        FROM task_bin b,json_each(b.children) j WHERE b.id=? AND b.owner=? AND b.removed=?`,d.id,id,row.removed),
      query('DELETE FROM task_bin WHERE id=? AND owner=? AND removed=?',d.id,id,row.removed)
    ]);
    if(!restored[0].meta.changes)fail(404,'Task unavailable.');
    return json({restored:true});
  }
  if (match) {
    const task = match[1]==='tasks', key = Number(match[2]);
    if (!task && owner!==id) fail(403,'Work records are private.');
    if(task && method==='DELETE' && key){
      const row=await query('SELECT id,body FROM tasks WHERE id=? AND owner=?',key,owner).first();
      if(!row)fail(404,'Unknown task.');
      const children=(await query('SELECT id,body FROM tasks WHERE owner=?',owner).all()).results;
      const updates=[query(`INSERT INTO task_bin SELECT id,owner,body,
        (SELECT json_group_array(json_object('id',id,'body',body)) FROM records WHERE task_id=?),?
        FROM tasks WHERE id=? AND owner=?`,key,Date.now(),key,owner)];
      for(const child of children){
        if(child.id===key)continue;
        const body=JSON.parse(child.body);
        if(Array.isArray(body.dependencies)&&body.dependencies.includes(key)){
          body.dependencies=body.dependencies.filter(dependency=>dependency!==key);
          updates.push(query('UPDATE tasks SET body=? WHERE id=? AND owner=?',JSON.stringify(body),child.id,owner));
        }
      }
      updates.push(query('DELETE FROM records WHERE task_id=?',key),query('DELETE FROM tasks WHERE id=? AND owner=?',key,owner));
      await db.batch(updates);
      return json({deleted:true});
    }
    if(!task && method==='DELETE' && key){
      const record=await query('SELECT r.id FROM records r LEFT JOIN tasks t ON t.id=r.task_id WHERE r.id=? AND (t.owner=? OR json_extract(r.body,"$.owner")=?)',key,owner,owner).first();
      if(!record)fail(404,'Unknown record.');
      await query('DELETE FROM records WHERE id=?',key).run();
      return json({deleted:true});
    }
    if (method==='GET' && !key) {
      const sql = task ? 'SELECT id,body FROM tasks WHERE owner=? ORDER BY json_extract(body,"$.due"),id'
        : 'SELECT r.id,r.body FROM records r LEFT JOIN tasks t ON t.id=r.task_id WHERE t.owner=? OR json_extract(r.body,"$.owner")=? ORDER BY json_extract(r.body,"$.day") DESC,r.id DESC';
      return json((await query(...(task?[sql,owner]:[sql,owner,owner])).all()).results.map(unpack));
    }
    if (method!==(key?'PUT':'POST')) fail(405,'Unsupported method');
    let value, result;
    if (task) {
      const {name,project='',minutes,assigned,planned,target,due,status,start_time='',dependencies=[]} = d;
      if (!text(name,120) || !Number.isInteger(minutes) || minutes<1 || minutes>1440 ||
        ![assigned,planned,target,due].every(day) || assigned>planned || planned>target || target>due ||
        !['Not started','In progress','Completed'].includes(status) || typeof project!=='string' || project.length>120 ||
        (start_time && !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(start_time)) ||
        !Array.isArray(dependencies) || dependencies.length>30 ||
        dependencies.some(dep=>!Number.isSafeInteger(dep)||dep<=0||dep===key) ||
        new Set(dependencies).size!==dependencies.length) invalid();
      if (dependencies.length) {
        const rows=(await query('SELECT id,body FROM tasks WHERE owner=?',owner).all()).results;
        const graph=new Map(rows.map(row=>[row.id,JSON.parse(row.body).dependencies||[]]));
        if (dependencies.some(dep=>!graph.has(dep))) invalid();
        graph.set(key||-1,dependencies);
        const reaches=(from,target,seen=new Set())=>from===target?true:seen.has(from)?false:
          (seen.add(from), (graph.get(from)||[]).some(parent=>reaches(parent,target,seen)));
        if (dependencies.some(dep=>reaches(dep,key||-1))) invalid();
      }
      const repeat=repeatRule(d.repeat,planned);
      value = {name,project,minutes,assigned,planned,target,due,status,start_time,dependencies,
        repeat,repeat_done:repeatDates(d.repeat_done)};
      const body = JSON.stringify(value);
      result = await (key ? query('UPDATE tasks SET body=? WHERE id=? AND owner=? RETURNING id',body,key,owner)
        : query('INSERT INTO tasks(owner,body) VALUES(?,?) RETURNING id',owner,body)).first();
    } else {
      const {task_id,title,kind,day:date,follow_up,time='',reminder_minutes=null,notes='',submission_status='',grade='',feedback=''} = d;
      const standalone=['Meeting','Event'].includes(kind)&&task_id==null;
      if ((!standalone&&(!Number.isSafeInteger(task_id)||task_id<=0)) || !text(title,160) || !day(date) ||
          (follow_up && (!day(follow_up) || follow_up<date)) ||
          !['Meeting','Event','Action item','Milestone','Submission','Outcome review','Work log'].includes(kind) ||
          typeof notes!=='string'||notes.length>3000||typeof grade!=='string'||grade.length>120||
          typeof feedback!=='string'||feedback.length>3000||typeof submission_status!=='string'||submission_status.length>40) invalid();
      if (['Meeting','Event'].includes(kind) && time && (typeof time!=='string' || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time))) invalid();
      if (reminder_minutes!==null && (!Number.isInteger(reminder_minutes)||reminder_minutes<0||reminder_minutes>1440)) invalid();
      if (kind==='Submission' && !['Planned','Submitted','Returned','Needs revision'].includes(submission_status)) invalid();
      const repeat=repeatRule(d.repeat,date);
      if(repeat&&!['Meeting','Event'].includes(kind))invalid();
      const log = kind==='Work log';
      value = {task_id:standalone?null:task_id,owner:id,title,kind,day:date,follow_up:follow_up||'',time:['Meeting','Event'].includes(kind)?time:'',reminder_minutes:['Meeting','Event'].includes(kind)?reminder_minutes:null,
        notes:notes.trim(),submission_status:kind==='Submission'?submission_status:'',grade:grade.trim(),feedback:feedback.trim(),
        done:!log && d.done===true,confirmed:log && d.confirmed===true,
        repeat,repeat_skipped:repeatDates(d.repeat_skipped)};
      if (log) {
        for (const field of logFields) {
          const item = d[field] ?? '';
          if (typeof item!=='string'||item.length>3000) invalid();
          value[field] = item.trim();
        }
        if (!logFields.some(k=>value[k])) invalid();
      }
      if (!standalone && !await query('SELECT id FROM tasks WHERE owner=? AND id=?',id,task_id).first()) fail(404,'Unknown task.');
      const body = JSON.stringify(value);
      result = await (key ? query('UPDATE records SET body=?,task_id=? WHERE id=? AND (task_id IN (SELECT id FROM tasks WHERE owner=?) OR json_extract(body,"$.owner")=?) RETURNING id',body,value.task_id,key,id,id)
        : query('INSERT INTO records(task_id,body) VALUES(?,?) RETURNING id',value.task_id,body)).first();
    }
    if (!result) fail(404,'Unknown item.');
    return json({...value,id:result.id});
  }
  if (!path.startsWith('/briefings/') || owner!==id) fail(404,'Unavailable.');
  const date = path.slice('/briefings/'.length);
  if (!day(date)) invalid();
  const start = new Date(date);
  start.setUTCDate(start.getUTCDate()-(start.getUTCDay()+6)%7);
  const monday = start.toISOString().slice(0,10);
  const sunday = new Date(+start+6*86400000).toISOString().slice(0,10);
  if (method==='PUT') {
    if (!text(d.body,100000)) invalid();
    await query('INSERT OR REPLACE INTO briefs VALUES(?,?,?)',id,monday,d.body).run();
    return json({saved:true});
  }
  const saved = await query('SELECT body FROM briefs WHERE owner=? AND monday=?',id,monday).first();
  const logs = (await query(`SELECT r.body,json_extract(t.body,'$.name') AS name
    FROM records r JOIN tasks t ON r.task_id=t.id WHERE t.owner=?
    AND json_extract(r.body,'$.confirmed')=1 AND json_extract(r.body,'$.day') BETWEEN ? AND ?
    ORDER BY json_extract(r.body,'$.day'),r.id`,id,monday,sunday).all()).results;
  const parts = ['Supervisor briefing | '+monday+' – '+sunday];
  for (const [title,keys] of [['Completed work',['completed','results']],['Current progress',['progress','decisions','next_steps']],['Blockers',['blockers']],['Upcoming deliverables',['deliverables']],["Next week's priorities",['priorities']]]) {
    const lines = [];
    for (const row of logs) {
      const log = JSON.parse(row.body);
      for (const k of keys) if (log[k]) lines.push('• '+log.day+' · '+row.name+' — '+k.replace('_',' ')+': '+log[k]);
    }
    parts.push(title+'\n'+(lines.join('\n')||'No confirmed updates.'));
  }
  return json({saved:saved?.body??null,generated:parts.join('\n\n'),count:logs.length,monday,sunday});
}
