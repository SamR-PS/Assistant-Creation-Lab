(() => {
  const supported = new Set(['daily','weekdays','weekly','biweekly','monthly','yearly']);
  const parts = key => {
    if (typeof key !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(key)) return null;
    const [year,month,day] = key.split('-').map(Number);
    const date = new Date(Date.UTC(year,month-1,day));
    return date.getUTCFullYear()===year&&date.getUTCMonth()===month-1&&date.getUTCDate()===day?date:null;
  };
  const dayNumber = key => {const date=parts(key);return date?Math.floor(date.getTime()/86400000):NaN;};
  const shift = (key,amount) => {
    const value=dayNumber(key);
    return Number.isFinite(value)?new Date((value+amount)*86400000).toISOString().slice(0,10):'';
  };
  const diff = (from,to) => dayNumber(to)-dayNumber(from);
  function occurs(base,rule,key){
    const start=parts(base),date=parts(key);
    if(!start||!date||key<base||(rule?.until&&key>rule.until))return false;
    const frequency=rule?.frequency;
    if(!frequency)return key===base;
    const days=diff(base,key),weekDay=date.getUTCDay();
    if(frequency==='daily')return true;
    if(frequency==='weekdays')return key===base||(weekDay>0&&weekDay<6);
    if(frequency==='weekly')return days%7===0;
    if(frequency==='biweekly')return days%14===0;
    const startMonth=start.getUTCFullYear()*12+start.getUTCMonth();
    const month=date.getUTCFullYear()*12+date.getUTCMonth();
    if(frequency==='monthly'){
      if(month<startMonth)return false;
      const baseLast=new Date(Date.UTC(start.getUTCFullYear(),start.getUTCMonth()+1,0)).getUTCDate();
      const monthLast=new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth()+1,0)).getUTCDate();
      return start.getUTCDate()===baseLast?date.getUTCDate()===monthLast:date.getUTCDate()===Math.min(start.getUTCDate(),monthLast);
    }
    if(frequency==='yearly'){
      if(date.getUTCMonth()!==start.getUTCMonth())return false;
      const last=new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth()+1,0)).getUTCDate();
      return date.getUTCDate()===Math.min(start.getUTCDate(),last);
    }
    return false;
  }
  const list=value=>Array.isArray(value)?value:[];
  function taskAt(task,key){
    let occurrenceDay='';
    if(occurs(task.planned,task.repeat,key))occurrenceDay=key;
    else if(task.repeat?.frequency){
      for(const field of ['target','due'])if(task[field]){
        const candidate=shift(key,diff(task[field],task.planned));
        if(occurs(task.planned,task.repeat,candidate)){occurrenceDay=candidate;break;}
      }
    }else if([task.planned,task.target,task.due].includes(key))occurrenceDay=task.planned;
    if(!occurrenceDay||(task.status==='Completed'&&occurrenceDay!==task.planned))return null;
    const shiftBy=diff(task.planned,occurrenceDay),result={...task,occurrenceDate:occurrenceDay};
    for(const field of ['assigned','planned','target','due'])if(task[field])result[field]=shift(task[field],shiftBy);
    result.occurrenceDone=list(task.repeat_done).includes(occurrenceDay);
    return result;
  }
  function recordAt(record,key){
    let occurrenceDay=occurs(record.day,record.repeat,key)?key:'';
    if(!occurrenceDay&&record.repeat?.frequency&&record.follow_up){
      const candidate=shift(key,diff(record.follow_up,record.day));
      if(occurs(record.day,record.repeat,candidate))occurrenceDay=candidate;
    }
    if(!occurrenceDay&& !record.repeat?.frequency&&[record.day,record.follow_up].includes(key))occurrenceDay=record.day;
    if(!occurrenceDay)return null;
    const shiftBy=diff(record.day,occurrenceDay),result={...record,day:occurrenceDay,occurrenceDate:occurrenceDay};
    if(record.follow_up)result.follow_up=shift(record.follow_up,shiftBy);
    result.occurrenceSkipped=list(record.repeat_skipped).includes(key);
    return result;
  }
  function makeRule(frequency,until,base){
    if(!frequency)return null;
    if(!supported.has(frequency))throw Error('Choose a supported repeat pattern.');
    if(until&&(!parts(until)||until<base))throw Error('Repeat until must be on or after the first date.');
    return {frequency,until:until||''};
  }
  const labels={daily:'Every day',weekdays:'Weekdays',weekly:'Every week',biweekly:'Every 2 weeks',monthly:'Every month',yearly:'Every year'};
  const label=rule=>rule?.frequency?(labels[rule.frequency]||'Repeats')+(rule.until?' until '+new Date(rule.until+'T12:00:00').toLocaleDateString():''):'';
  function timezone(){try{return Intl.DateTimeFormat().resolvedOptions().timeZone||'local time';}catch{return 'local time';}}
  window.daymarkRecurrence=Object.freeze({occurs,taskAt,recordAt,makeRule,label,shift,diff,timezone});
  document.querySelectorAll('[data-time-zone]').forEach(element=>element.textContent=timezone());
})();
