(() => {
  const groups={
    Documents:'pdf doc docx txt rtf odt pages epub md',
    Spreadsheets:'xls xlsx csv numbers ods',
    Presentations:'ppt pptx keynote key odp',
    Pictures:'jpg jpeg png webp heic gif bmp tiff svg',
    Videos:'mov mp4 avi mkv m4v webm',
    Music:'wav mp3 flac m4a aac',
    Archives:'zip rar 7z tar gz'
  };
  const categories=Object.entries(groups).flatMap(([group,extensions])=>extensions.split(' ').map(ext=>[ext,group]));
  const byExtension=new Map(categories);
  const extras=['School','Work','Personal'];
  const $=id=>document.getElementById(id);
  const choose=$('chooseFolder'),scanButton=$('scanAgain'),organize=$('organize'),undoButton=$('undo');
  const targetSelect=$('targetFolder'),newFolderName=$('newFolderName'),createFolderButton=$('createFolder');
  const rowsEl=$('rows'),status=$('summary'),folderLabel=$('folderLabel'),all=$('selectAll');
  const skippedSection=$('skippedSection'),skippedSummary=$('skippedSummary'),skippedList=$('skippedList');
  const tutorial=$('tutorial'),tutorialTitle=$('tutorialTitle'),tutorialText=$('tutorialText'),tutorialProgress=$('tutorialProgress');
  const tutorialSteps=[
    {title:'Choose a folder',text:'Pick a folder such as Downloads. By default, Strata scans files directly inside it; you can include subfolders in More sorting options. Your files stay on your computer.'},
    {title:'Choose where files go',text:'Keep the default to sort into category folders in the source, or choose/create a folder to keep the sorted files together. You can add your own categories in More sorting options.'},
    {title:'Review the preview',text:'Check each proposed destination. Uncheck anything you want to leave where it is, or change a file’s destination from its dropdown. The skipped list explains files Strata did not include.'},
    {title:'Move when ready',text:'Select Move when the preview looks right. Existing files and duplicate destination names are skipped instead of overwritten. You can undo the latest move while Strata stays open.'}
  ];
  let tutorialStep=0;
  let root=null,targetRoot='',items=[],skippedEntries=[],undoBatch=[];
  let customCategories=[];
  try{const saved=JSON.parse(localStorage.getItem('aster.strata.categories.v1')||'[]');if(Array.isArray(saved))customCategories=saved.filter(name=>typeof name==='string'&&name.length<=48&&!/[\\/\u0000-\u001f]/.test(name));}catch{}
  const supported=typeof window.showDirectoryPicker==='function';

  if(!supported){
    choose.disabled=true;
    $('support').textContent='Folder access is not available in this browser. Open Aster in Chrome or Edge on a desktop computer.';
    tutorialSteps[0]={title:'Open Strata on a computer',text:'Folder organizing needs desktop Chrome or Edge. On a supported computer, choose a folder such as Downloads; Strata scans files directly inside it by default, with subfolders as an option.'};
  }else $('support').textContent='Works in Chrome or Edge on a desktop computer.';

  function extension(name){return name.includes('.')?name.split('.').pop().toLowerCase():'';}
  function datePrefix(ms){const d=new Date(ms);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;}
  function dateName(ms,name){const d=new Date(ms);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')} ${name.replaceAll('_',' ').replace(/\s+/g,' ').trim()}`;}
  function defaultDestination(item){
    const key=$('keyword').value.trim().toLocaleLowerCase();
    let group=key&&item.name.toLocaleLowerCase().includes(key)?$('keywordGroup').value:item.group;
    if($('dates').checked&&['Pictures','Videos'].includes(group))group+=`/${datePrefix(item.modified)}`;
    return {folder:targetRoot?`${targetRoot}/${group}`:group,name:$('rename').checked?dateName(item.modified,item.name):item.name};
  }
  function destinationOptions(item){
    const prefix=$('dates').checked&&['Pictures','Videos'].includes(item.group)?`/${datePrefix(item.modified)}`:'';
    const parent=targetRoot?`${targetRoot}/`:'';
    return [...Object.keys(groups).map(name=>parent+name+prefix),...extras.map(name=>parent+name),...customCategories.map(name=>parent+name)];
  }
  function escaped(value){return String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));}
  function finishTutorial(){try{localStorage.setItem('aster.strata.tutorial.v1','done');}catch{}if(tutorial.open)tutorial.close();}
  function showTutorial(){tutorialStep=0;renderTutorial();tutorial.showModal();}
  function renderTutorial(){const step=tutorialSteps[tutorialStep];tutorialTitle.textContent=step.title;tutorialText.textContent=step.text;tutorialProgress.textContent=`Step ${tutorialStep+1} of ${tutorialSteps.length}`;$('nextTutorial').textContent=tutorialStep===tutorialSteps.length-1?'Got it':'Next';}
  function totals(){
    const chosen=items.filter(item=>item.selected&&!item.error);
    const attentionCount=skippedEntries.length+items.filter(item=>item.error).length;
    status.textContent=items.length?`${items.length} files found · ${chosen.length} selected${attentionCount?` · ${attentionCount} skipped or needs attention`:''}`:attentionCount?`No supported files found · ${attentionCount} skipped or needs attention`:'No supported files found in this folder.';
    organize.disabled=!chosen.length;all.disabled=!items.some(item=>!item.error);
    organize.textContent=chosen.length?`Move ${chosen.length} file${chosen.length===1?'':'s'}`:'Move selected files';
    scanButton.disabled=!root;
    const eligible=items.filter(item=>!item.error);
    all.checked=eligible.length>0&&eligible.every(item=>item.selected);
    all.indeterminate=eligible.some(item=>item.selected)&&!all.checked;
  }
  function renderSkipped(){
    const entries=[...skippedEntries,...items.filter(item=>item.error).map(item=>({name:item.relativePath||item.name,reason:item.error}))];
    skippedList.replaceChildren();skippedSection.hidden=!entries.length;
    skippedSummary.textContent=`Skipped or needs attention (${entries.length})`;
    for(const entry of entries){const li=document.createElement('li');const name=document.createElement('strong');name.textContent=entry.name;const reason=document.createElement('span');reason.textContent=entry.reason;li.append(name,reason);skippedList.append(li);}
  }
  function render(){
    rowsEl.replaceChildren();
    if(!items.length){const tr=document.createElement('tr');tr.innerHTML='<td colspan="5" class="empty">No supported files were found in this folder.</td>';rowsEl.append(tr);totals();renderSkipped();return;}
    for(const item of items){
      const tr=document.createElement('tr');
      const check=document.createElement('input');check.type='checkbox';check.checked=item.selected;check.disabled=Boolean(item.error);check.setAttribute('aria-label',`Select ${item.name}`);check.onchange=()=>{item.selected=check.checked;totals();};
      const checkCell=document.createElement('td');checkCell.className='check-col';checkCell.append(check);
      const name=document.createElement('td');name.innerHTML=`<div class="file-name">${escaped(item.name)}</div><div class="file-sub">${escaped(item.group)}</div>`;
      const size=document.createElement('td');size.textContent=item.size<1024?`${item.size} B`:`${(item.size/1048576).toFixed(2)} MB`;
      const destination=document.createElement('td');const select=document.createElement('select');select.className='destination';select.setAttribute('aria-label',`Destination folder for ${item.name}`);
      const current=document.createElement('option');current.value=item.folder;current.textContent=item.folder;select.append(current);
      for(const folder of destinationOptions(item))if(folder!==item.folder){const option=document.createElement('option');option.value=folder;option.textContent=folder;select.append(option);}
      select.onchange=async()=>{item.folder=select.value;await validateDestinations();render();};destination.append(select);
      const review=document.createElement('td');review.className=`review${item.error?' error':''}`;review.textContent=item.error||'Ready';
      tr.append(checkCell,name,size,destination,review);rowsEl.append(tr);
    }
    totals();renderSkipped();
  }
  async function checkDestination(item){
    item.error='';
    try{
      const parts=item.folder.split('/').filter(Boolean);let dir=root;
      for(const part of parts)dir=await dir.getDirectoryHandle(part);
      await dir.getFileHandle(item.name);
      item.error='Destination already exists';
    }catch(error){if(error.name!=='NotFoundError')item.error='Cannot use destination';}
  }
  async function validateDestinations(){
    const seen=new Map();
    for(const item of items){
      await checkDestination(item);
      if(item.error){item.selected=false;continue;}
      const key=`${item.folder.toLocaleLowerCase()}\u0000${item.name.toLocaleLowerCase()}`;
      const prior=seen.get(key);
      if(prior)item.error=`Same destination name as ${prior.relativePath||prior.name}`;
      else seen.set(key,item);
      if(item.error)item.selected=false;
    }
  }
  async function scan(notice=''){
    if(!root)return;
    scanButton.disabled=true;organize.disabled=true;status.textContent='Checking your folder…';items=[];skippedEntries=[];render();
    try{
      async function visit(directory,path=''){
        try{
          for await(const [name,handle] of directory.entries()){
            const relativePath=path?`${path}/${name}`:name;
            if(name.startsWith('.')||name.startsWith('~')){skippedEntries.push({name:relativePath,reason:'Hidden or temporary item'});continue;}
            if(handle.kind==='directory'){
              if(!path&&name===targetRoot)continue;
              if(!path&&[...Object.keys(groups),...extras,...customCategories].some(category=>category.toLocaleLowerCase()===name.toLocaleLowerCase())){skippedEntries.push({name:relativePath,reason:'Category folder is treated as an output folder'});continue;}
              if($('includeSubfolders').checked)await visit(handle,relativePath);
              else skippedEntries.push({name:relativePath,reason:'Subfolder scanning is off'});
              continue;
            }
            const group=byExtension.get(extension(name));
            if(!group){skippedEntries.push({name:relativePath,reason:'File type is not supported yet'});continue;}
            try{
              const file=await handle.getFile();
              const item={handle,parent:directory,sourcePath:path,sourceName:name,relativePath,name,group,size:file.size,modified:file.lastModified,selected:true,folder:group,error:''};
              const dest=defaultDestination(item);item.folder=dest.folder;item.name=dest.name;items.push(item);
            }catch{skippedEntries.push({name:relativePath,reason:'Could not read file details'});}
          }
        }catch{skippedEntries.push({name:path||root.name,reason:'Folder access was unavailable'});}
      }
      await visit(root);
      await validateDestinations();
      items.sort((a,b)=>b.size-a.size||a.name.localeCompare(b.name));
      status.textContent=`${items.length} supported files found. Review their destinations before moving.`;
    }catch(error){status.textContent=`Could not scan this folder: ${error.message||'access was interrupted'}`;}
    render();scanButton.disabled=false;if(notice)status.textContent=notice;
  }
  async function pick(){
    try{root=await window.showDirectoryPicker({mode:'readwrite'});targetRoot='';folderLabel.textContent=`Source: ${root.name}`;undoBatch=[];undoButton.disabled=true;undoButton.hidden=true;scanButton.hidden=false;await loadTargets();await scan();}
    catch(error){if(error.name!=='AbortError')status.textContent=`Folder access failed: ${error.message||'permission was not granted'}`;}
  }
  async function loadTargets(){
    targetSelect.replaceChildren(new Option('Category folders in the selected folder',''));
    try{for await(const [name,handle] of root.entries())if(handle.kind==='directory')targetSelect.add(new Option(name,name));}
    catch{status.textContent='Could not list folders inside the selected source folder.';}
    targetSelect.disabled=false;newFolderName.disabled=false;createFolderButton.disabled=false;targetSelect.value=targetRoot;
  }
  async function useOrCreateFolder(){
    const name=newFolderName.value.trim();
    if(!name||name.startsWith('.')||name==='.'||name==='..'||/[\\/\u0000-\u001f]/.test(name)){
      status.textContent='Enter a folder name without slashes or hidden-folder prefixes.';newFolderName.focus();return;
    }
    try{
      try{await root.getDirectoryHandle(name);}
      catch(error){if(error.name!=='NotFoundError')throw error;await root.getDirectoryHandle(name,{create:true});}
      targetRoot=name;await loadTargets();targetSelect.value=name;newFolderName.value='';await scan();
    }catch(error){status.textContent=`Could not use that folder: ${error.message||'check the name and try again'}`;}
  }
  async function folderHandle(path,create){
    let dir=root;for(const part of path.split('/').filter(Boolean))dir=await dir.getDirectoryHandle(part,{create});return dir;
  }
  async function copyInto(sourceFile,targetDir,targetName){
    const dest=await targetDir.getFileHandle(targetName,{create:true});
    const writer=await dest.createWritable();
    try{await writer.write(sourceFile);await writer.close();}
    catch(error){try{await writer.abort();}catch{}try{await targetDir.removeEntry(targetName);}catch{}throw error;}
    return dest;
  }
  async function moveSelected(){
    const selected=items.filter(item=>item.selected&&!item.error);if(!selected.length)return;
    const destination=targetRoot?`${root.name}/${targetRoot}`:root.name;
    if(!window.confirm(`Move ${selected.length} selected file${selected.length===1?'':'s'} into category folders inside ${destination}? Existing files will be skipped.`))return;
    let moved=0,skipped=0;undoBatch=[];
    for(const item of selected){
      try{
        const folder=await folderHandle(item.folder,true);
        try{await folder.getFileHandle(item.name);skipped++;continue;}catch(error){if(error.name!=='NotFoundError')throw error;}
        const source=await item.handle.getFile();
        if(source.size!==item.size||source.lastModified!==item.modified){skipped++;continue;}
        await copyInto(source,folder,item.name);
        try{await item.parent.removeEntry(item.sourceName);}catch(error){try{await folder.removeEntry(item.name);}catch{}throw error;}
        undoBatch.push({folder:item.folder,name:item.name,original:item.sourceName,sourcePath:item.sourcePath});moved++;
      }catch{skipped++;}
    }
    undoButton.disabled=!undoBatch.length;undoButton.hidden=!undoBatch.length;
    await scan(`Moved ${moved} file${moved===1?'':'s'} · skipped ${skipped}.`);
  }
  async function undo(){
    if(!root||!undoBatch.length)return;
    let restored=0,skipped=0;
    for(const move of [...undoBatch].reverse()){
      try{
        const originalDir=await folderHandle(move.sourcePath,false);
        try{await originalDir.getFileHandle(move.original);skipped++;continue;}catch(error){if(error.name!=='NotFoundError')throw error;}
        const dir=await folderHandle(move.folder,false);const sourceHandle=await dir.getFileHandle(move.name);const source=await sourceHandle.getFile();
        await copyInto(source,originalDir,move.original);await dir.removeEntry(move.name);restored++;
      }catch{skipped++;}
    }
    undoBatch=[];undoButton.disabled=true;undoButton.hidden=true;await scan(`Restored ${restored} file${restored===1?'':'s'} · skipped ${skipped}.`);
  }
  choose.addEventListener('click',pick);scanButton.addEventListener('click',scan);organize.addEventListener('click',moveSelected);undoButton.addEventListener('click',undo);
  targetSelect.addEventListener('change',()=>{targetRoot=targetSelect.value;if(root)scan();});
  createFolderButton.addEventListener('click',useOrCreateFolder);
  $('addCustomCategory').addEventListener('click',()=>{
    const input=$('customCategoryName'),name=input.value.trim(),normalized=name.toLocaleLowerCase();
    if(!name||name.startsWith('.')||/[\\/\u0000-\u001f]/.test(name)){ $('customCategoryStatus').textContent='Use a name without slashes or hidden-folder prefixes.';input.focus();return; }
    if([...Object.keys(groups),...extras,...customCategories].some(category=>category.toLocaleLowerCase()===normalized)){ $('customCategoryStatus').textContent='That category already exists.';input.focus();return; }
    customCategories.push(name);try{localStorage.setItem('aster.strata.categories.v1',JSON.stringify(customCategories));}catch{}
    input.value='';$('customCategoryStatus').textContent=`${name} added. Choose it in a file’s destination menu.`;render();
  });
  all.addEventListener('change',()=>{items.forEach(item=>{item.selected=all.checked&&!item.error;});render();});
  for(const id of ['dates','rename','keyword','keywordGroup'])$(id).addEventListener(id==='keyword'?'input':'change',()=>{if(root)scan();});
  $('includeSubfolders').addEventListener('change',()=>{if(root)scan();});
  $('openTutorial').addEventListener('click',showTutorial);
  $('closeTutorial').addEventListener('click',finishTutorial);
  $('skipTutorial').addEventListener('click',finishTutorial);
  $('nextTutorial').addEventListener('click',()=>{if(tutorialStep===tutorialSteps.length-1){finishTutorial();return;}tutorialStep++;renderTutorial();});
  tutorial.addEventListener('close',()=>{try{localStorage.setItem('aster.strata.tutorial.v1','done');}catch{}});
  let tutorialSeen=false;try{tutorialSeen=localStorage.getItem('aster.strata.tutorial.v1')==='done';}catch{}
  if(!tutorialSeen)setTimeout(()=>{if(!tutorial.open)showTutorial();},350);
})();
