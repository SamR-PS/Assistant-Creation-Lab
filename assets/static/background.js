(() => {
  const canvas=document.querySelector('#daymarkBackdrop');
  if(!canvas)return;
  const ctx=canvas.getContext('2d',{alpha:true});
  if(!ctx)return;

  let width=0,height=0,ratio=1,drawPending=false,lastDraw=0;
  const pointer={x:.5,y:.5},target={x:.5,y:.5};
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');

  function resize(){
    width=Math.max(1,innerWidth);height=Math.max(1,innerHeight);
    ratio=Math.min(devicePixelRatio||1,1.25);
    canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);
    canvas.style.width=width+'px';canvas.style.height=height+'px';
    ctx.setTransform(ratio,0,0,ratio,0,0);paint();
  }

  function wave(base,amp,phase,slope,color,weight){
    ctx.beginPath();
    const step=width<600?24:32;
    for(let x=-step;x<=width+step;x+=step){
      const n=x/width;
      const y=base+Math.sin(n*5.4+phase)*amp+Math.sin(n*2.7-phase*.7)*amp*.32+(n-.5)*slope;
      if(x===-step)ctx.moveTo(x,y);else ctx.lineTo(x,y);
    }
    ctx.strokeStyle=color;ctx.lineWidth=weight;ctx.lineCap='round';ctx.stroke();
  }

  function paint(){
    ctx.clearRect(0,0,width,height);
    const dark=document.documentElement.dataset.theme==='dark';
    const x=width*(.5+(pointer.x-.5)*.045),y=height*(.53+(pointer.y-.5)*.045);
    const glow=ctx.createRadialGradient(x,y,0,x,y,Math.max(width,height)*.62);
    if(dark){glow.addColorStop(0,'rgba(132,101,231,.15)');glow.addColorStop(.45,'rgba(71,64,138,.08)');glow.addColorStop(1,'rgba(3,10,17,0)');}
    else{glow.addColorStop(0,'rgba(149,117,233,.12)');glow.addColorStop(.48,'rgba(114,173,224,.07)');glow.addColorStop(1,'rgba(255,255,255,0)');}
    ctx.fillStyle=glow;ctx.fillRect(0,0,width,height);
    const colors=dark?['rgba(177,145,255,.23)','rgba(92,170,226,.16)']:['rgba(130,90,221,.15)','rgba(76,155,217,.12)'];
    const phase=(pointer.x-.5)*1.2+(pointer.y-.5)*.35;
    wave(height*.43,height*.055,phase, (pointer.x-.5)*height*.12,colors[0],1.1);
    wave(height*.68,height*.065,phase+1.8, (pointer.x-.5)*height*.12,colors[1],1.25);
    const halo=ctx.createRadialGradient(x,y,0,x,y,62);
    halo.addColorStop(0,dark?'rgba(203,178,255,.12)':'rgba(153,115,238,.09)');
    halo.addColorStop(1,'rgba(144,128,232,0)');
    ctx.fillStyle=halo;ctx.beginPath();ctx.arc(x,y,62,0,Math.PI*2);ctx.fill();
  }

  function scheduleDraw(){
    if(drawPending||reduce.matches||document.hidden)return;
    drawPending=true;
    const delay=Math.max(0,40-(performance.now()-lastDraw));
    setTimeout(()=>requestAnimationFrame(timestamp=>{
      drawPending=false;lastDraw=timestamp;
      pointer.x+=(target.x-pointer.x)*.22;pointer.y+=(target.y-pointer.y)*.22;
      paint();
      if(Math.abs(target.x-pointer.x)+Math.abs(target.y-pointer.y)>.004)scheduleDraw();
    }),delay);
  }

  addEventListener('resize',resize,{passive:true});
  addEventListener('pointermove',event=>{
    if(reduce.matches)return;
    target.x=Math.max(0,Math.min(1,event.clientX/width));
    target.y=Math.max(0,Math.min(1,event.clientY/height));
    scheduleDraw();
  },{passive:true});
  addEventListener('pointerleave',()=>{target.x=.5;target.y=.5;scheduleDraw();},{passive:true});
  document.querySelector('#themeToggle')?.addEventListener('click',paint);
  reduce.addEventListener?.('change',()=>{if(reduce.matches){pointer.x=target.x=.5;pointer.y=target.y=.5;}paint();});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!reduce.matches)scheduleDraw();});
  resize();
})();
