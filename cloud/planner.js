const day = value => typeof value==='string' && /^\d{4}-\d\d-\d\d$/.test(value)
  && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().startsWith(value);
const logFields = ['completed','decisions','results','progress','blockers','next_steps','priorities'];
const text = (s,n) => typeof s==='string' && s.trim() && s.length<=n;
const unpack = row => ({...JSON.parse(row.body),id:row.id});

export async function planner({url,method,data:d,id,admin,query,fail,json}) {
  const path = url.pathname;
  const owner = Number(url.searchParams.get('profile') || id);
  if (owner!==id && (!admin || !Number.isSafeInteger(owner) ||
      !await query('SELECT id FROM users WHERE id=? AND disabled=0',owner).first())) fail(403,'Profile unavailable.');
  const match = path.match(/^\/(tasks|records)(?:\/(\d+))?$/);
  const invalid = () => fail(400,'Check the required fields and date order.');
  if (match) {
    const task = match[1]==='tasks', key = Number(match[2]);
    if (!task && owner!==id) fail(403,'Work records are private.');
    if (method==='GET' && !key) {
      const sql = task ? 'SELECT id,body FROM tasks WHERE owner=? ORDER BY json_extract(body,"$.due"),id'
        : 'SELECT r.id,r.body FROM records r JOIN tasks t ON t.id=r.task_id WHERE t.owner=? ORDER BY json_extract(r.body,"$.day") DESC,r.id DESC';
      return json((await query(sql,owner).all()).results.map(unpack));
    }
    if (method!==(key?'PUT':'POST')) fail(405,'Unsupported method');
    let value, result;
    if (task) {
      const {name,minutes,assigned,planned,target,due,status} = d;
      if (!text(name,120) || !Number.isInteger(minutes) || minutes<1 || minutes>1440 ||
        ![assigned,planned,target,due].every(day) || assigned>planned || planned>target || target>due ||
        !['Not started','In progress','Completed'].includes(status)) invalid();
      value = {name,minutes,assigned,planned,target,due,status};
      const body = JSON.stringify(value);
      result = await (key ? query('UPDATE tasks SET body=? WHERE id=? AND owner=? RETURNING id',body,key,owner)
        : query('INSERT INTO tasks(owner,body) VALUES(?,?) RETURNING id',owner,body)).first();
    } else {
      const {task_id,title,kind,day:date,follow_up,time} = d;
      if (!Number.isInteger(task_id) || !text(title,160) || !day(date) ||
          (follow_up && (!day(follow_up) || follow_up<date)) ||
          !['Meeting','Event','Action item','Milestone','Work log'].includes(kind)) invalid();
      if (kind==='Meeting' && (typeof time!=='string' || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time))) invalid();
      const log = kind==='Work log';
      value = {task_id,title,kind,day:date,follow_up:follow_up||'',time:kind==='Meeting'?time:'',done:!log && d.done===true,confirmed:log && d.confirmed===true};
      if (log) {
        for (const field of logFields) {
          const item = d[field] ?? '';
          if (typeof item!=='string'||item.length>3000) invalid();
          value[field] = item.trim();
        }
        if (!logFields.some(k=>value[k])) invalid();
      }
      if (!await query('SELECT id FROM tasks WHERE owner=? AND id=?',id,task_id).first()) fail(404,'Unknown task.');
      const body = JSON.stringify(value);
      result = await (key ? query('UPDATE records SET body=?,task_id=? WHERE id=? AND task_id IN (SELECT id FROM tasks WHERE owner=?) RETURNING id',body,task_id,key,id)
        : query('INSERT INTO records(task_id,body) VALUES(?,?) RETURNING id',task_id,body)).first();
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
  for (const [title,keys] of [['Completed work',['completed','results']],['Current progress',['progress','decisions','next_steps']],['Blockers',['blockers']],["Next week's priorities",['priorities']]]) {
    const lines = [];
    for (const row of logs) {
      const log = JSON.parse(row.body);
      for (const k of keys) if (log[k]) lines.push('• '+log.day+' · '+row.name+' — '+k.replace('_',' ')+': '+log[k]);
    }
    parts.push(title+'\n'+(lines.join('\n')||'No confirmed updates.'));
  }
  return json({saved:saved?.body??null,generated:parts.join('\n\n'),count:logs.length,monday,sunday});
}
