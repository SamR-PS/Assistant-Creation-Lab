(() => {
  const canvas=document.querySelector('#daymarkBackdrop');
  if(!canvas)return;
  const ctx=canvas.getContext('2d',{alpha:true});
  if(!ctx)return;
  let width=0,height=0,ratio=1,frame=0,mouse={x:.5,y:.5},target={x:.5,y:.5};
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  function resize(){
    ratio=Math.min(devicePixelRatio||1,2);width=innerWidth;height=innerHeight;
    canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);
    canvas.style.width=width+'px';canvas.style.height=height+'px';ctx.setTransform(ratio,0,0,ratio,0,0);
    draw();
  }
  function wave(base,amp,phase,slope,color,weight,glow){
    ctx.beginPath();
    for(let x=-30;x<=width+30;x+=8){
      const n=x/width;
      const y=base+Math.sin(n*5.4+phase)*amp+Math.sin(n*2.7-phase*.7)*amp*.4+(n-.5)*slope;
      if(x===-30)ctx.moveTo(x,y);else ctx.lineTo(x,y);
    }
    ctx.strokeStyle=color;ctx.lineWidth=weight;ctx.shadowColor=glow;ctx.shadowBlur=20;ctx.stroke();ctx.shadowBlur=0;
  }
  function draw(){
    ctx.clearRect(0,0,width,height);
    const dark=document.documentElement.dataset.theme==='dark';
    const x=width*(.5+(target.x-.5)*.045),y=height*(.53+(target.y-.5)*.045);
    const glow=ctx.createRadialGradient(x,y,0,x,y,Math.max(width,height)*.7);
    if(dark){glow.addColorStop(0,'rgba(32,128,119,.2)');glow.addColorStop(.42,'rgba(12,68,72,.1)');glow.addColorStop(1,'rgba(3,10,17,0)');}
    else{glow.addColorStop(0,'rgba(75,186,165,.15)');glow.addColorStop(.48,'rgba(115,202,197,.09)');glow.addColorStop(1,'rgba(255,255,255,0)');}
    ctx.fillStyle=glow;ctx.fillRect(0,0,width,height);
    const colors=dark?['rgba(39,212,185,.28)','rgba(50,136,175,.19)','rgba(120,111,213,.14)']:['rgba(14,146,126,.18)','rgba(66,162,187,.14)','rgba(143,129,213,.1)'];
    for(let i=0;i<3;i++)wave(height*(.42+i*.17),height*(.055+i*.01),frame*.006+i*1.7, (target.x-.5)*height*.22,colors[i],1.2+i*.25,dark?'#26cfb444':'#5baca144');
    const cx=x,cy=y+Math.sin(frame*.008)*8;
    const halo=ctx.createRadialGradient(cx,cy,0,cx,cy,85);
    halo.addColorStop(0,dark?'rgba(105,255,224,.18)':'rgba(49,165,147,.13)');halo.addColorStop(1,'rgba(75,185,170,0)');
    ctx.fillStyle=halo;ctx.beginPath();ctx.arc(cx,cy,85,0,Math.PI*2);ctx.fill();
    if(!reduce.matches){frame++;requestAnimationFrame(draw);}
  }
  addEventListener('resize',resize,{passive:true});
  addEventListener('pointermove',event=>{target.x=event.clientX/width;target.y=event.clientY/height;},{passive:true});
  document.querySelector('#themeToggle')?.addEventListener('click',()=>requestAnimationFrame(draw));
  reduce.addEventListener?.('change',()=>{if(!reduce.matches)draw();});
  resize();if(!reduce.matches)draw();
})();
