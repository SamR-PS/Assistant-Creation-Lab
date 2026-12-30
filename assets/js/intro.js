(() => {
  const root=document.documentElement;
  const layer = document.querySelector('#asterIntro');
  const revealSite=()=>{root.classList.add('aster-site-revealed');root.classList.remove('aster-intro-pending');};
  if (!layer) { revealSite(); return; }
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { layer.remove(); revealSite(); return; }
  const canvas = layer.querySelector('.intro-canvas');
  const ctx = canvas?.getContext('2d');
  if(!ctx){layer.remove();revealSite();return;}
  const dpr = Math.min(devicePixelRatio || 1,1.5);
  const dark = document.documentElement.classList.contains('dark');
  const headerMark = document.querySelector('header .logo svg');
  const logoPath = new Path2D('M20 2.5 23.7 16.3 37.5 20 23.7 23.7 20 37.5 16.3 23.7 2.5 20 16.3 16.3Z');
  const target = {x:.5,y:.5}, pointer = {...target};
  const ink = headerMark ? getComputedStyle(headerMark).color : (dark ? '#f6f8ff' : '#171821');
  const random = (() => {
    let seed = 842071;
    return () => { seed = (seed*1664525+1013904223)>>>0; return seed/4294967296; };
  })();
  const stars = Array.from({length:154},()=>({
    x:random(),y:random(),r:.35+random()*1.5,phase:random()*6.28,speed:.7+random()*1.8,
    tint:random()<.5?'blue':'violet'
  }));
  const sparks = Array.from({length:84},()=>({
    angle:random()*Math.PI*2,delay:random()*.8,speed:.28+random()*.58,
    size:.5+random()*1.7,life:.85+random()*.75,side:random()<.5?-1:1
  }));

  function resize() {
    const w=innerWidth,h=innerHeight;
    canvas.width=Math.round(w*dpr); canvas.height=Math.round(h*dpr);
    canvas.style.width=w+'px'; canvas.style.height=h+'px';
    ctx.setTransform(dpr,0,0,dpr,0,0);
  }
  const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
  const smooth=v=>{v=clamp(v);return v*v*(3-2*v)};
  const mix=(a,b,t)=>a+(b-a)*t;

  layer.dataset.theme=dark?'dark':'light';
  resize();
  window.addEventListener('resize',resize,{passive:true});
  layer.addEventListener('pointermove',event=>{
    target.x=event.clientX/Math.max(1,innerWidth);
    target.y=event.clientY/Math.max(1,innerHeight);
  },{passive:true});
  requestAnimationFrame(()=>layer.classList.add('playing'));

  const began=performance.now();
  function draw(now) {
    const t=(now-began)/1000;
    if(t>=3.05&&!layer.classList.contains('departing')) layer.classList.add('departing');
    if(t>=4.26&&!layer.classList.contains('revealing')){layer.classList.add('revealing');revealSite();}
    const w=innerWidth,h=innerHeight;
    pointer.x+=(target.x-pointer.x)*.08;
    pointer.y+=(target.y-pointer.y)*.08;
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.clearRect(0,0,w,h);
    const centerX=w*(.5+(pointer.x-.5)*.025);
    const centerY=h*(.565+(pointer.y-.5)*.018);
    const scene=smooth((t-.08)/.6)*(1-smooth((t-4.12)/.88));

    // Fine stars keep the reveal connected to the live Aster background.
    ctx.save();
    ctx.globalCompositeOperation=dark?'screen':'source-over';
    for(const star of stars){
      const drift=Math.sin(t*.18+star.phase)*7+(pointer.x-.5)*9;
      const twinkle=.35+.65*(.5+.5*Math.sin(t*star.speed+star.phase));
      const color=star.tint==='blue'?'116,185,255':'190,153,255';
      ctx.fillStyle=`rgba(${color},${(dark ? .5 : .2)*twinkle*scene})`;
      ctx.beginPath();ctx.arc(star.x*w+drift,star.y*h,star.r,0,Math.PI*2);ctx.fill();
    }

    // A few larger points breathe with the pointer and cast delicate crosses.
    for(let i=0;i<13;i++){
      const x=((i*173+91)%997)/997*w+(pointer.x-.5)*i*1.2;
      const y=((i*317+47)%991)/991*h+(pointer.y-.5)*i;
      const pulse=.45+.55*(.5+.5*Math.sin(t*1.7+i*2.1));
      const radius=(1.2+(i%3)*.55)*pulse;
      ctx.globalAlpha=scene*pulse*.7;
      ctx.fillStyle=i%2?'#b9c9ff':'#d5f3ff';
      ctx.shadowColor=ctx.fillStyle;ctx.shadowBlur=10+radius*3;
      ctx.beginPath();ctx.arc(x,y,radius,0,Math.PI*2);ctx.fill();
      ctx.globalAlpha=scene*pulse*.26;ctx.shadowBlur=0;ctx.lineWidth=.7;ctx.strokeStyle=ctx.fillStyle;
      ctx.beginPath();ctx.moveTo(x-radius*4,y);ctx.lineTo(x+radius*4,y);ctx.moveTo(x,y-radius*4);ctx.lineTo(x,y+radius*4);ctx.stroke();
    }
    ctx.restore();

    // Layered, translucent curves echo the ribbon background beneath the overlay.
    ctx.save();
    ctx.globalCompositeOperation=dark?'screen':'source-over';
    const palette=dark?['#3b9dff','#9270ff','#58d2ff','#bb8aff']:['#3e83df','#8e75d6','#62b9de','#9b80dd'];
    for(let band=0;band<5;band++){
      const phase=t*.58+band*1.13;
      const offset=(band-2)*h*.105;
      const sway=Math.sin(phase)*h*.065;
      const y=centerY+offset;
      const grad=ctx.createLinearGradient(0,y-h*.25,w,y+h*.23);
      grad.addColorStop(0,palette[band%palette.length]);
      grad.addColorStop(.48,palette[(band+1)%palette.length]);
      grad.addColorStop(1,palette[(band+2)%palette.length]);
      ctx.beginPath();
      ctx.moveTo(-w*.08,y+offset*.42);
      ctx.bezierCurveTo(w*.19,y+offset*.52+sway,w*.31,y-offset*.5,w*.5,y+sway*.38);
      ctx.bezierCurveTo(w*.69,y+offset*.52-sway,w*.82,y-offset*.48,w*1.08,y-offset*.24);
      ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle=grad;
      ctx.globalAlpha=scene*(.10+band*.012);ctx.lineWidth=h*(.023+band*.004);
      ctx.shadowColor=palette[band%palette.length];ctx.shadowBlur=27;
      ctx.stroke();
      ctx.globalAlpha=scene*.42;ctx.lineWidth=1.1+band*.18;ctx.shadowBlur=9;ctx.stroke();
      ctx.globalAlpha=scene*.17;ctx.lineWidth=.6;ctx.shadowBlur=0;ctx.strokeStyle='#ffffff';ctx.stroke();
    }
    ctx.restore();

    // The first flash expands from the same point where the Aster mark forms.
    const flash=Math.exp(-Math.pow((t-.34)/.22,2));
    if(flash>.008){
      ctx.save();ctx.globalCompositeOperation='screen';
      const radius=Math.max(3,Math.min(w,h)*(.025+flash*.36));
      const glow=ctx.createRadialGradient(centerX,centerY,0,centerX,centerY,radius);
      glow.addColorStop(0,`rgba(255,255,255,${.98*flash})`);
      glow.addColorStop(.12,`rgba(207,229,255,${.68*flash})`);
      glow.addColorStop(.48,`rgba(116,164,255,${.17*flash})`);
      glow.addColorStop(1,'rgba(100,120,255,0)');
      ctx.fillStyle=glow;ctx.fillRect(centerX-radius,centerY-radius,radius*2,radius*2);
      const ray=flash*Math.min(w,h)*.25;
      const horizontal=ctx.createLinearGradient(centerX-ray,0,centerX+ray,0);
      horizontal.addColorStop(0,'rgba(255,255,255,0)');horizontal.addColorStop(.5,`rgba(238,248,255,${flash*.9})`);horizontal.addColorStop(1,'rgba(255,255,255,0)');
      ctx.globalAlpha=flash*.65;ctx.fillStyle=horizontal;ctx.fillRect(centerX-ray,centerY-1.1,ray*2,2.2);
      ctx.restore();
    }

    // Sparks stream outward from the star and leave short colored tails.
    const emit=smooth((t-.43)/.28)*(1-smooth((t-2.94)/.7));
    ctx.save();ctx.globalCompositeOperation='screen';
    for(const spark of sparks){
      const age=t-.43-spark.delay;
      if(age<0||age>spark.life)continue;
      const progress=age/spark.life;
      const distance=progress*Math.min(w,h)*spark.speed;
      const x=centerX+Math.cos(spark.angle)*distance;
      const y=centerY+Math.sin(spark.angle)*distance;
      const tail=Math.min(30,7+progress*21);
      const fade=emit*(1-progress)*.75;
      const color=spark.side<0?'#70baff':'#c4a0ff';
      ctx.globalAlpha=fade;ctx.strokeStyle=color;ctx.lineWidth=spark.size;
      ctx.shadowColor=color;ctx.shadowBlur=8;
      ctx.beginPath();ctx.moveTo(x-Math.cos(spark.angle)*tail,y-Math.sin(spark.angle)*tail);ctx.lineTo(x,y);ctx.stroke();
      ctx.fillStyle='#e8f5ff';ctx.beginPath();ctx.arc(x,y,spark.size*.75,0,Math.PI*2);ctx.fill();
    }
    ctx.restore();

    // Draw the exact same Aster path used by the header logo, then carry it home.
    const reveal=smooth((t-.38)/.92);
    const leaving=smooth((t-3.05)/1.18);
    let destX=centerX,destY=centerY,destSize=Math.min(w,h)*.135;
    if(headerMark){
      const rect=headerMark.getBoundingClientRect();
      destX=mix(centerX,rect.left+rect.width/2,leaving);
      destY=mix(centerY,rect.top+rect.height/2,leaving);
      destSize=mix(Math.min(w,h)*.135,rect.width,leaving);
    }
    if(reveal>.01){
      ctx.save();ctx.translate(destX,destY);ctx.rotate((1-leaving)*Math.sin(t*1.2)*.06);
      ctx.scale(destSize/40,destSize/40);ctx.translate(-20,-20);
      ctx.globalAlpha=reveal;ctx.strokeStyle=ink;ctx.lineWidth=.75;ctx.lineJoin='round';
      ctx.shadowColor=dark?'#9fc5ff':'#84adff';ctx.shadowBlur=(20+flash*40)*(1-leaving);
      ctx.setLineDash([120]);ctx.lineDashOffset=120*(1-reveal);ctx.stroke(logoPath);ctx.setLineDash([]);
      ctx.globalAlpha=smooth((reveal-.5)/.5);ctx.fillStyle=ink;ctx.fill(logoPath);
      ctx.restore();
    }

    if(t<5.22) requestAnimationFrame(draw);
    else {layer.remove();revealSite();}
  }
  requestAnimationFrame(draw);
})();
