// Public sandbox. Keep changes in memory and never contact the private API.
const demoRequest = (() => {
  let nextId = 1 + Math.max(...tasks.map(t => t.id));
  const entries = new Map(), drafts = new Map();
  const base = tasks.find(t => t.name === 'Research paper outline').planned;
  const local = new Date();
  const offset = Math.round((new Date(local.getFullYear(), local.getMonth(), local.getDate()) -
    new Date(base+'T00:00:00')) / 86400000);
  for (const task of tasks) {
    for (const key of ['assigned','planned','target','due']) {
      const d = new Date(task[key]);
      d.setUTCDate(d.getUTCDate()+offset);
      task[key] = d.toISOString().slice(0,10);
    }
  }

  function briefing(monday, sunday) {
    const logs = [...entries.values()].filter(r => r.kind==='Work log' && r.confirmed &&
      r.day >= monday && r.day <= sunday).sort((a,b)=>a.day.localeCompare(b.day));
    const sections = [
      ['Completed work',['completed','results']],
      ['Current progress',['progress','decisions','next_steps']],
      ['Blockers',['blockers']],
      ["Next week's priorities",['priorities']]
    ];
    const parts = ['Supervisor briefing | '+monday+' – '+sunday];
    for (const [title, keys] of sections) {
      const lines = [];
      for (const log of logs) {
        const task = tasks.find(t=>t.id===log.task_id);
        for (const key of keys) if (log[key]?.trim()) {
          lines.push('• '+log.day+' · '+task.name+' — '+key.replace('_',' ')+': '+log[key]);
        }
      }
      parts.push(title+'\n'+(lines.join('\n') || 'No confirmed updates.'));
    }
    return {monday,sunday,count:logs.length,generated:parts.join('\n\n'),saved:drafts.get(monday) ?? null};
  }

  return async (url, options={}) => {
    const [,resource,key] = url.split('/');
    const data = JSON.parse(options.body || '{}');
    const reject = error => Response.json({error},{status:400});
    if (resource==='tasks') {
      if (!data.name.trim() || data.assigned>data.planned || data.planned>data.target || data.target>data.due)
        return reject('Check the task name and date order.');
      return Response.json({id:Number(key)||nextId++});
    }
    if (resource==='records') {
      if (!options.method || options.method==='GET') return Response.json([...entries.values()]);
      if (!data.title.trim() || (data.follow_up && data.follow_up<data.day))
        return reject('Check the title and follow-up date.');
      if (data.kind==='Work log' && !['completed','decisions','results','progress','blockers','next_steps','priorities']
          .some(k=>data[k]?.trim())) return reject('Enter a work log detail.');
      data.id = Number(key)||nextId++;
      entries.set(data.id,data);
      return Response.json(data);
    }
    if (resource==='briefings') {
      const monday = shift(key,-((date(key).getDay()+6)%7));
      if (options.method==='PUT') {
        if (!data.body.trim()) return reject('Enter briefing text.');
        drafts.set(monday,data.body);
      }
      return Response.json(briefing(monday,shift(monday,6)));
    }
    throw Error('Unknown demo request');
  };
})();
