(() => {
  const $=selector=>document.querySelector(selector), root=$('#content-calendar');
  if(!root) return;
  const editor=$('#postEditor'), form=$('#postForm'), list=$('#contentPosts'), previewEl=$('#postPreview');
  const request=(url,options={})=>window.daymarkRequest?window.daymarkRequest(url,options):fetch(url,options);
  const user=String(window.daymarkUserId||'local'), today=new Date().toISOString().slice(0,10);
  let posts=[], active=null, pendingFiles=[], localImages=[], imageIndex=0;
  const dbPromise=new Promise((resolve,reject)=>{
    if(!('indexedDB' in window)){resolve(null);return;}
    const open=indexedDB.open('daymark-local-media',1);
    open.onupgradeneeded=()=>open.result.createObjectStore('media');
    open.onsuccess=()=>resolve(open.result);open.onerror=()=>reject(open.error);
  });
  async function mediaStore(mode,key,value){
    const db=await dbPromise;if(!db)return null;
    return new Promise((resolve,reject)=>{const tx=db.transaction('media',mode),store=tx.objectStore('media');
      const request=mode==='put'?store.put(value,key):mode==='delete'?store.delete(key):store.get(key);
      request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);});
  }
  const mediaKey=(post,index)=>`${user}:${post}:${index}`;
  async function imageSources(post){
    const output=[];
    for(let i=0;i<(post?.media||[]).length;i++){
      const item=post.media[i];
      if(item.startsWith('local:')){
        const blob=await mediaStore('get',mediaKey(post.id,item.slice(6)));
        if(blob) output.push(URL.createObjectURL(blob));
      } else if(/^https:\/\//i.test(item)) output.push(item);
    }
    return output;
  }
  function selectedDraft(){
    const values=new FormData(form),remote=String(values.get('media')||'').split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
    return {platform:String(values.get('platform')),scheduled:String(values.get('scheduled')),caption:String(values.get('caption')).trim(),
      media:remote, crop:Number(values.get('crop')),layout:String(values.get('layout'))};
  }
  function renderPreview(post,images){
    const value=post||{platform:form.elements.platform.value,caption:form.elements.caption.value,media:[]};
    $('#previewPlatform').textContent=value.platform||'Instagram';$('#previewCaption').textContent=value.caption||'Your caption preview will appear here.';
    $('#previewHandle').textContent=value.platform==='LinkedIn'?'Your LinkedIn profile':'Your account';
    previewEl.classList.toggle('linkedin',value.platform==='LinkedIn');
    const srcs=images||[];const image=$('#previewImage');
    image.style.objectPosition=`center ${Number(value.crop??form.elements.crop.value)}%`;
    if(srcs.length){image.src=srcs[Math.min(imageIndex,srcs.length-1)];image.hidden=false;}
    else {image.removeAttribute('src');image.hidden=true;}
    $('#carouselCount').textContent=srcs.length>1?`${Math.min(imageIndex+1,srcs.length)} / ${srcs.length}`:'';
    $('#previousImage').hidden=srcs.length<2;$('#nextImage').hidden=srcs.length<2;
    const thumbs=$('#carouselThumbs');thumbs.replaceChildren();
    if(srcs.length>1)srcs.forEach((src,index)=>{const button=document.createElement('button');button.type='button';button.setAttribute('aria-label',`Show image ${index+1}`);
      const thumb=document.createElement('img');thumb.src=src;thumb.alt='';button.append(thumb);button.setAttribute('aria-current',String(index===imageIndex));
      button.onclick=()=>{imageIndex=index;renderPreview(value,srcs);};thumbs.append(button);});
  }
  function listPosts(){
    list.replaceChildren();
    const sorted=[...posts].sort((a,b)=>a.scheduled.localeCompare(b.scheduled));
    for(const post of sorted){
      const card=document.createElement('article');card.className='content-post';
      const top=document.createElement('div');top.className='line';
      const title=document.createElement('button');title.className='content-post-title';title.textContent=post.caption.slice(0,90)||'Untitled draft';title.onclick=()=>edit(post);
      const badge=document.createElement('span');badge.className='badge '+(post.status==='Approved'?'green':post.status.startsWith('Published')?'blue':'');badge.textContent=post.status;
      top.append(title,badge);card.append(top);
      const detail=document.createElement('p');detail.textContent=`${post.platform} · ${post.scheduled} · ${post.layout==='carousel'?'Carousel':'Single image'}${post.metrics?.verified?' · verified metrics recorded':''}`;card.append(detail);
      if(post.approved_version){const rev=document.createElement('small');rev.textContent=`Approved version saved ${new Date(post.approved_version.approved_at).toLocaleString()}`;card.append(rev);}
      card.onclick=event=>{if(event.target!==title) loadPreview(post);};
      list.append(card);
    }
    if(!posts.length) list.textContent='No content drafts yet. Create one to start a private preview.';
  }
  async function loadPreview(post){imageIndex=0;renderPreview(post,await imageSources(post));}
  function clearForm(){form.reset();form.elements.scheduled.value=today;form.elements.crop.value=50;form.elements.status && (form.elements.status.value='Draft');pendingFiles=[];localImages=[];imageIndex=0;
    $('#deletePost').hidden=true;$('#deletePostConfirm').hidden=true;$('#recordPublished').hidden=false;$('#approvePost').hidden=false;$('#postMetrics').hidden=true;
    $('#postStatus').textContent='Draft only. No account is connected and no publishing action exists.';$('#postError').textContent='';}
  async function edit(post){
    active=post||null;clearForm();
    $('#postTitle').textContent=post?'Edit content draft':'New content draft';
    if(post){form.elements.platform.value=post.platform;form.elements.scheduled.value=post.scheduled;form.elements.caption.value=post.caption;
      form.elements.layout.value=post.layout;form.elements.crop.value=post.crop;form.elements.media.value=(post.media||[]).filter(item=>!item.startsWith('local:')).join('\n');
      $('#deletePost').hidden=false;$('#recordPublished').hidden=post.status.startsWith('Published');$('#approvePost').hidden=post.status==='Approved';
      $('#postStatus').textContent=`Status: ${post.status}. Revisions saved: ${(post.revisions||[]).length}.`;
      if(post.status.startsWith('Published')){const metrics=post.metrics||{};for(const key of ['impressions','reach','likes','comments','clicks'])form.elements[key].value=metrics[key]||0;form.elements.verified.checked=!!metrics.verified;$('#postMetrics').hidden=false;}
      localImages=await imageSources(post);
    }
    renderPreview(post||selectedDraft(),localImages);editor.showModal();
  }
  window.daymarkEditPost=edit;
  async function save(status){
    const draft=selectedDraft(),remote=draft.media;
    const old=active;
    const localTokens=pendingFiles.map((_,index)=>`local:${index}`);
    const oldLocal=(old?.media||[]).filter(item=>item.startsWith('local:'));
    draft.media=[...remote,...oldLocal,...localTokens.map((_,index)=>`local:${oldLocal.length+index}`)];draft.status=status||old?.status||'Draft';
    const metrics={};for(const key of ['impressions','reach','likes','comments','clicks'])metrics[key]=Number(form.elements[key]?.value||0);
    metrics.verified=!!form.elements.verified?.checked;metrics.verified_at=metrics.verified?new Date().toISOString():'';
    draft.metrics=metrics;
    draft.revisions=[...(old?.revisions||[])];
    if(old&&(old.caption!==draft.caption||old.scheduled!==draft.scheduled||old.crop!==draft.crop||old.layout!==draft.layout||JSON.stringify(old.media)!==JSON.stringify(draft.media)))
      draft.revisions.push({at:new Date().toISOString(),caption:old.caption,scheduled:old.scheduled,media:old.media,crop:old.crop,layout:old.layout,status:old.status});
    if(old?.approved_version)draft.approved_version=old.approved_version;
    if(draft.status==='Approved')draft.approved_version={caption:draft.caption,scheduled:draft.scheduled,media:draft.media,crop:draft.crop,layout:draft.layout,approved_at:new Date().toISOString()};
    const response=await request(old?`/content/${old.id}`:'/content',{method:old?'PUT':'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(draft)});
    const result=await response.json();if(!response.ok)throw Error(result.error||'Could not save this draft.');
    active=result;
    for(let i=0;i<pendingFiles.length;i++)await mediaStore('put',mediaKey(result.id,oldLocal.length+i),pendingFiles[i]);
    posts=[result,...posts.filter(item=>item.id!==result.id)];listPosts();await loadPreview(result);
    window.dispatchEvent(new Event('contentChanged'));return result;
  }
  $('#newPost').onclick=()=>edit(null);
  $('#closePost').onclick=()=>editor.close();
  form.onsubmit=async event=>{event.preventDefault();const button=form.querySelector('.primary');button.disabled=true;
    try{const post=await save('Draft');$('#postStatus').textContent=`Draft saved · ${post.revisions.length} revision${post.revisions.length===1?'':'s'}.`;}
    catch(error){$('#postError').textContent=error.message;}finally{button.disabled=false;}};
  $('#approvePost').onclick=async()=>{
    if(!confirm('Approve this exact version for review? Daymark will not publish it.'))return;
    try{const post=await save('Approved');$('#postStatus').textContent='Approved version recorded. It has not been published.';}
    catch(error){$('#postError').textContent=error.message;}
  };
  $('#recordPublished').onclick=async()=>{
    if(!confirm('Record that you published this post yourself? Daymark will not publish it.'))return;
    $('#postMetrics').hidden=false;
    try{const post=await save('Published (manual record)');$('#postStatus').textContent=post.metrics.verified?'Manually recorded as published with verified metrics.':'Manually recorded as published; metrics are not marked verified.';}
    catch(error){$('#postError').textContent=error.message;}
  };
  $('#deletePost').onclick=()=>{
    if(!active)return;
    $('#postError').textContent='';
    $('#deletePostConfirm').hidden=false;
    $('#confirmDeletePost').focus();
  };
  $('#cancelDeletePost').onclick=()=>{
    $('#deletePostConfirm').hidden=true;
    $('#deletePost').focus();
  };
  $('#confirmDeletePost').onclick=async()=>{
    if(!active)return;
    const post=active,button=$('#confirmDeletePost');
    button.disabled=true;button.textContent='Deleting…';$('#cancelDeletePost').disabled=true;
    $('#postStatus').textContent='Deleting draft…';$('#postError').textContent='';
    try{
      const response=await request(`/content/${post.id}`,{method:'DELETE',headers:{'Content-Type':'application/json'},body:'{}'});
      const result=await response.json().catch(()=>({}));
      if(!response.ok)throw Error(result.error||`Could not delete this draft (request failed: ${response.status}).`);
      if(result.deleted!==true)throw Error('Daymark did not confirm the deletion. Reload and try again.');
      posts=posts.filter(item=>item.id!==post.id);
      for(const item of post.media||[])if(item.startsWith('local:'))try{await mediaStore('delete',mediaKey(post.id,item.slice(6)));}catch{}
      listPosts();window.dispatchEvent(new Event('contentChanged'));editor.close();
    }catch(error){
      $('#postError').textContent=error.message||'Could not delete this draft. Check your connection and try again.';
      $('#postStatus').textContent='The draft was not deleted.';
      $('#deletePostConfirm').hidden=false;
    }finally{button.disabled=false;button.textContent='Delete draft';$('#cancelDeletePost').disabled=false;}
  };
  for(const field of form.elements)if(field.name)field.addEventListener('input',()=>renderPreview(selectedDraft(),pendingFiles.length?pendingFiles.map(file=>URL.createObjectURL(file)):localImages));
  $('#localImages').onchange=()=>{pendingFiles=[...$('#localImages').files].slice(0,10);localImages=pendingFiles.map(file=>URL.createObjectURL(file));imageIndex=0;renderPreview(selectedDraft(),localImages);};
  $('#previousImage').onclick=()=>{imageIndex=(imageIndex-1+localImages.length)%localImages.length;renderPreview(active||selectedDraft(),localImages);};
  $('#nextImage').onclick=()=>{imageIndex=(imageIndex+1)%localImages.length;renderPreview(active||selectedDraft(),localImages);};
  document.querySelectorAll('[data-preview-mode]').forEach(button=>button.onclick=()=>{
    document.querySelectorAll('[data-preview-mode]').forEach(item=>item.setAttribute('aria-pressed',String(item===button)));
    previewEl.className='post-preview '+button.dataset.previewMode;
  });
  request('/content').then(async response=>{if(!response.ok)throw Error();posts=await response.json();listPosts();if(posts[0])await loadPreview(posts[0]);})
    .catch(()=>{list.textContent='Content drafts are unavailable until the Daymark database migration is applied.';});
})();
