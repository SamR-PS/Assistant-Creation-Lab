(() => {
  const root=document.querySelector('[data-widget-root]');
  if(!root)return;
  const scope=root.dataset.scope||'aster';
  const user=scope==='daymark'?String(window.daymarkUserId||'local'):'owner-device';
  const key=`aster-widgets:${scope}:${user}`;
  const grid=root.querySelector('[data-widgets]');
  const picker=root.querySelector('[data-widget-type]');
  let widgets=[];
  try{widgets=JSON.parse(localStorage.getItem(key)||'[]');if(!Array.isArray(widgets))widgets=[];}catch{widgets=[];}
  const save=()=>{try{localStorage.setItem(key,JSON.stringify(widgets));}catch{}};
  const today=()=>new Date().toISOString().slice(0,10);
  const valueText=(widget)=>widget.text||({stocks:'Add the tickers or market note you want to track. A live market feed is not connected.',
    news:'Paste the headline or update you want to keep visible. A live news feed is not connected.',
    note:'Add a note for this workspace.',info:'Add information you want to keep visible.'}[widget.type]||'');
  function render(){
    grid.replaceChildren();
    for(const widget of widgets){
      const card=document.createElement('article');card.className='user-widget';card.draggable=true;
      const head=document.createElement('div');head.className='user-widget-head';
      const title=document.createElement('strong');title.textContent=widget.title||({clock:'Local time',workload:'Today’s workload',deadlines:'Upcoming deadlines',stocks:'Market watch',news:'Latest news',note:'Personal note',info:'Custom information'}[widget.type]||'Widget');
      const actions=document.createElement('div');actions.className='user-widget-actions';
      if(widget.type!=='clock'&&widget.type!=='workload'&&widget.type!=='deadlines'){
        const edit=document.createElement('button');edit.type='button';edit.textContent='Edit';edit.onclick=()=>{const text=prompt('Widget title',widget.title||'');if(text===null)return;const body=prompt('Widget information',widget.text||'');if(body===null)return;widget.title=text.trim()||widget.title;widget.text=body.trim();save();render();};actions.append(edit);
      }
      const remove=document.createElement('button');remove.type='button';remove.textContent='Remove';remove.onclick=()=>{widgets=widgets.filter(item=>item.id!==widget.id);save();render();};actions.append(remove);
      head.append(title,actions);card.append(head);
      const body=document.createElement('div');body.className='user-widget-body';
      if(widget.type==='clock'){
        body.dataset.clock='';body.className+=' clock-widget';
      }else if(widget.type==='workload'){
        const tasks=window.daymarkTasks||[];const total=tasks.filter(task=>task.planned===today()&&task.status!=='Completed').reduce((sum,task)=>sum+Number(task.minutes||0),0);
        body.textContent=total?`${Math.floor(total/60)}h ${total%60}m planned today`:'No unfinished tasks planned today';
      }else if(widget.type==='deadlines'){
        const tasks=(window.daymarkTasks||[]).filter(task=>task.status!=='Completed').sort((a,b)=>a.due.localeCompare(b.due)).slice(0,3);
        body.textContent=tasks.map(task=>`${task.due} · ${task.name}`).join('\n')||'No upcoming deadlines';
      }else body.textContent=valueText(widget);
      card.append(body);
      card.addEventListener('dragstart',event=>{event.dataTransfer.setData('text/aster-widget',widget.id);event.dataTransfer.effectAllowed='move';});
      card.addEventListener('dragover',event=>{if(event.dataTransfer.types.includes('text/aster-widget'))event.preventDefault();});
      card.addEventListener('drop',event=>{event.preventDefault();const moving=event.dataTransfer.getData('text/aster-widget');if(moving===widget.id)return;
        const from=widgets.findIndex(item=>item.id===moving),to=widgets.findIndex(item=>item.id===widget.id);if(from<0||to<0)return;
        const [item]=widgets.splice(from,1);widgets.splice(to,0,item);save();render();});
      grid.append(card);
    }
    updateClock();
  }
  function updateClock(){
    const now=new Date();
    for(const node of grid.querySelectorAll('[data-clock]'))node.textContent=`${now.toLocaleTimeString([], {hour:'numeric',minute:'2-digit'})}\n${now.toLocaleDateString([], {weekday:'long',month:'long',day:'numeric'})}`;
  }
  root.querySelector('[data-add-widget]').onclick=()=>{
    const type=picker.value;
    const defaults={clock:'Local time',workload:'Today’s workload',deadlines:'Upcoming deadlines',stocks:'Market watch',news:'Latest news',note:'Personal note',info:'Custom information'};
    const widget={id:crypto.randomUUID(),type,title:defaults[type],text:''};
    if(!['clock','workload','deadlines'].includes(type)){
      const title=prompt('Widget title',widget.title);if(title===null)return;widget.title=title.trim()||widget.title;
      const text=prompt(type==='stocks'||type==='news'?'Enter the information to show (live data is not connected).':'Enter your information');if(text===null)return;widget.text=text.trim();
    }
    widgets.push(widget);save();render();
  };
  render();setInterval(updateClock,30000);
  window.addEventListener('tasksChanged',render);
})();
