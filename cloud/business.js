const resourceKinds = new Set(['Note','Rubric','Guide','Document reference','Link']);

function cleanResource(data, fail) {
  const title = typeof data.title === 'string' ? data.title.trim() : '';
  const kind = data.kind;
  const project = typeof data.project === 'string' ? data.project.trim() : '';
  const details = typeof data.details === 'string' ? data.details.trim() : '';
  const url = typeof data.url === 'string' ? data.url.trim() : '';
  const rawTags = Array.isArray(data.tags) ? data.tags : [];
  const tags = [...new Set(rawTags.filter(tag => typeof tag === 'string').map(tag => tag.trim()).filter(Boolean))].slice(0,12);
  if (!title || title.length > 120 || !resourceKinds.has(kind) || project.length > 100 || details.length > 12000 ||
      rawTags.length > 20 || tags.some(tag => tag.length > 32)) fail(400,'Check the saved item title, type, project, or notes.');
  if (url) {
    try { const parsed = new URL(url); if (!['http:','https:'].includes(parsed.protocol) || parsed.username || parsed.password) throw new Error(); }
    catch { fail(400,'Use a complete http or https link.'); }
  }
  return {title,kind,project,details,url,tags};
}

export async function businessApi({url,method,data,id,query,fail,json}) {
  const path = url.pathname;
  if (path === '/business/resources') {
    if (method === 'GET') {
      const rows = (await query('SELECT id,body,created,updated FROM business_resources WHERE owner=? ORDER BY updated DESC,id DESC',id).all()).results;
      return json(rows.map(row => ({...JSON.parse(row.body),id:row.id,created:row.created,updated:row.updated})));
    }
    if (method === 'POST') {
      const value = cleanResource(data,fail), now=Date.now();
      const result = await query('INSERT INTO business_resources(owner,body,created,updated) VALUES(?,?,?,?) RETURNING id,created,updated',id,JSON.stringify(value),now,now).first();
      return json({...value,id:result.id,created:result.created,updated:result.updated});
    }
    fail(405,'Unsupported method.');
  }
  const match = path.match(/^\/business\/resources\/(\d+)$/);
  if (!match) fail(404,'Unavailable.');
  const resourceId = Number(match[1]);
  if (!Number.isSafeInteger(resourceId) || resourceId < 1) fail(404,'Saved item unavailable.');
  if (method === 'DELETE') {
    const result = await query('DELETE FROM business_resources WHERE id=? AND owner=?',resourceId,id).run();
    if (!result.meta.changes) fail(404,'Saved item unavailable.');
    return json({deleted:true});
  }
  if (method !== 'PUT') fail(405,'Unsupported method.');
  const value = cleanResource(data,fail);
  const result = await query('UPDATE business_resources SET body=?,updated=? WHERE id=? AND owner=? RETURNING id,created,updated',JSON.stringify(value),Date.now(),resourceId,id).first();
  if (!result) fail(404,'Saved item unavailable.');
  return json({...value,id:result.id,created:result.created,updated:result.updated});
}
