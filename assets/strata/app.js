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
  const tutorial=$('tutorial'),tutorialTitle=$('tutorialTitle'),tutorialText=$('tutorialText'),tutorialProgress=$('tutorialProgress');
  const tutorialSteps=[
    {title:'Choose a folder',text:'Pick a folder such as Downloads. Strata only looks at supported files directly inside that folder, and your files stay on your computer.'},
    {title:'Choose where files go',text:'Keep the default to sort into category folders in the source, or choose/create a folder to keep the sorted files together.'},
    {title:'Review the preview',text:'Check each proposed destination. Uncheck anything you want to leave where it is, or change a file’s destination from its dropdown.'},
    {title:'Move when ready',text:'Select Move when the preview looks right. Existing files are skipped instead of overwritten. You can undo the latest move while Strata stays open.'}
  ];
  let tutorialStep=0;
  let root=null,targetRoot='',items=[],undoBatch=[];
  const supported=typeof window.showDirectoryPicker==='function';

  if(!supported){
    choose.disabled=true;
    $('support').textContent='Folder access is not available in this browser. Open Aster in Chrome or Edge on a desktop computer.';
    tutorialSteps[0]={title:'Open Strata on a computer',text:'Folder organizing needs desktop Chrome or Edge. On a supported computer, choose a folder such as Downloads; Strata only looks at supported files directly inside it.'};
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
    return [...Object.keys(groups).map(name=>parent+name+prefix),...extras.map(name=>parent+name)];
  }
  function escaped(value){return String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));}
  function finishTutorial(){try{localStorage.setItem('aster.strata.tutorial.v1','done');}catch{}if(tutorial.open)tutorial.close();}
  function showTutorial(){tutorialStep=0;renderTutorial();tutorial.showModal();}
  function renderTutorial(){const step=tutorialSteps[tutorialStep];tutorialTitle.textContent=step.title;tutorialText.textContent=step.text;tutorialProgress.textContent=`Step ${tutorialStep+1} of ${tutorialSteps.length}`;$('nextTutorial').textContent=tutorialStep===tutorialSteps.length-1?'Got it':'Next';}
  function totals(){
    const chosen=items.filter(item=>item.selected&&!item.error);
    status.textContent=items.length?`${items.length} files found · ${chosen.length} selected`:'No supported files found in this folder.';
    organize.disabled=!chosen.length;all.disabled=!items.length;
    organize.textContent=chosen.length?`Move ${chosen.length} file${chosen.length===1?'':'s'}`:'Move selected files';
    scanButton.disabled=!root;
    all.checked=items.length>0&&items.every(item=>item.selected);
    all.indeterminate=items.some(item=>item.selected)&&!all.checked;
  }
  function render(){
    rowsEl.replaceChildren();
    if(!items.length){const tr=document.createElement('tr');tr.innerHTML='<td colspan="5" class="empty">No supported loose files were found in this folder.</td>';rowsEl.append(tr);totals();return;}
    for(const item of items){
      const tr=document.createElement('tr');
      const check=document.createElement('input');check.type='checkbox';check.checked=item.selected;check.setAttribute('aria-label',`Select ${item.name}`);check.onchange=()=>{item.selected=check.checked;totals();};
      const checkCell=document.createElement('td');checkCell.className='check-col';checkCell.append(check);
      const name=document.createElement('td');name.innerHTML=`<div class="file-name">${escaped(item.name)}</div><div class="file-sub">${escaped(item.group)}</div>`;
      const size=document.createElement('td');size.textContent=item.size<1024?`${item.size} B`:`${(item.size/1048576).toFixed(2)} MB`;
      const destination=document.createElement('td');const select=document.createElement('select');select.className='destination';select.setAttribute('aria-label',`Destination folder for ${item.name}`);
      const current=document.createElement('option');current.value=item.folder;current.textContent=item.folder;select.append(current);
      for(const folder of destinationOptions(item))if(folder!==item.folder){const option=document.createElement('option');option.value=folder;option.textContent=folder;select.append(option);}
      select.onchange=async()=>{item.folder=select.value;await checkDestination(item);render();};destination.append(select);
      const review=document.createElement('td');review.className=`review${item.error?' error':''}`;review.textContent=item.error||'Ready';
      tr.append(checkCell,name,size,destination,review);rowsEl.append(tr);
    }
    totals();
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
  async function scan(notice=''){
    if(!root)return;
    scanButton.disabled=true;organize.disabled=true;status.textContent='Checking your folder…';items=[];render();
    try{
      for await(const [name,handle] of root.entries()){
        if(handle.kind!=='file'||name.startsWith('.')||name.startsWith('~'))continue;
        const group=byExtension.get(extension(name));if(!group)continue;
        const file=await handle.getFile();const item={handle,name,group,size:file.size,modified:file.lastModified,selected:true,folder:group,error:''};
        const dest=defaultDestination(item);item.folder=dest.folder;item.name=dest.name;
        await checkDestination(item);items.push(item);
      }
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
        try{await root.removeEntry(item.handle.name);}catch(error){try{await folder.removeEntry(item.name);}catch{}throw error;}
        undoBatch.push({folder:item.folder,name:item.name,original:item.handle.name});moved++;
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
        try{await root.getFileHandle(move.original);skipped++;continue;}catch(error){if(error.name!=='NotFoundError')throw error;}
        const dir=await folderHandle(move.folder,false);const sourceHandle=await dir.getFileHandle(move.name);const source=await sourceHandle.getFile();
        await copyInto(source,root,move.original);await dir.removeEntry(move.name);restored++;
      }catch{skipped++;}
    }
    undoBatch=[];undoButton.disabled=true;undoButton.hidden=true;await scan(`Restored ${restored} file${restored===1?'':'s'} · skipped ${skipped}.`);
  }
  choose.addEventListener('click',pick);scanButton.addEventListener('click',scan);organize.addEventListener('click',moveSelected);undoButton.addEventListener('click',undo);
  targetSelect.addEventListener('change',()=>{targetRoot=targetSelect.value;if(root)scan();});
  createFolderButton.addEventListener('click',useOrCreateFolder);
  all.addEventListener('change',()=>{items.forEach(item=>{item.selected=all.checked&&!item.error;});render();});
  for(const id of ['dates','rename','keyword','keywordGroup'])$(id).addEventListener(id==='keyword'?'input':'change',()=>{if(root)scan();});
  $('openTutorial').addEventListener('click',showTutorial);
  $('closeTutorial').addEventListener('click',finishTutorial);
  $('skipTutorial').addEventListener('click',finishTutorial);
  $('nextTutorial').addEventListener('click',()=>{if(tutorialStep===tutorialSteps.length-1){finishTutorial();return;}tutorialStep++;renderTutorial();});
  tutorial.addEventListener('close',()=>{try{localStorage.setItem('aster.strata.tutorial.v1','done');}catch{}});
  let tutorialSeen=false;try{tutorialSeen=localStorage.getItem('aster.strata.tutorial.v1')==='done';}catch{}
  if(!tutorialSeen)setTimeout(()=>{if(!tutorial.open)showTutorial();},350);
})();
