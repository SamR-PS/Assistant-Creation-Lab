const root = document.documentElement;
const theme = document.querySelector('#theme');
const menu = document.querySelector('#menu');
const nav = document.querySelector('nav');
const canvas = document.querySelector('canvas');
// One viewport-sized surface, independent of the height of each section.
const ctx = canvas.getContext('2d');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const target = {x:.5, y:.5, glow:0, scroll:0};
const motion = {...target};
let frame = 0;

function drawGlass() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  const density = Math.min(devicePixelRatio, 1.5);
  if (canvas.width !== Math.round(w*density) || canvas.height !== Math.round(h*density)) {
    canvas.width = Math.round(w*density);
    canvas.height = Math.round(h*density);
  }
  ctx.setTransform(density,0,0,density,0,0);
  ctx.clearRect(0,0,w,h);
  const dark = root.classList.contains('dark');
  const {x,y,glow,scroll} = motion;
  const phase = scroll*4.3 + (x-.5)*glow*.95;
  const base = Math.min(h*.68, 540);
  const steps = Math.max(64, Math.ceil(w/12));

  // Each sheet twists along the same spine with a different depth and tint.
  for (const [layer,colors] of [
    ['#639cff','#b696ff','#ffb9f5','#8675ff'],
    ['#926eff','#62caff','#847aff','#498bff'],
    ['#55bbff','#738aff','#f1bcff','#89dfff']
  ].entries()) {
    const tint = ctx.createLinearGradient(0,0,w,0);
    colors.forEach((color,i)=>tint.addColorStop(i/3,color));
    const spine = [], width = [];
    for (let i=0;i<=steps;i++) {
      const u = i/steps;
      const wave = u*6.28 + phase*(1+layer*.14);
      const bend = Math.exp(-((u-x)**2)*17)*glow;
      const center = base + h*(.04 + layer*.075 - scroll*.33
        - .21*Math.cos(wave) + .06*Math.sin(wave*2+layer*1.5)
        + bend*(y-.6)*(.23+layer*.05));
      spine.push(center);
      width.push(h*(.14*Math.sin(wave+layer*1.2)+.06*Math.cos(phase+layer)));
    }
    // Fill adjacent bands so the highlights remain continuous on high-DPI displays.
    const bands = 38;
    for(let j=0;j<bands;j++) {
      const t = j/bands;
      ctx.beginPath();
      for(let i=0;i<=steps;i++) ctx.lineTo(i*w/steps,spine[i]+width[i]*t);
      for(let i=steps;i>=0;i--) ctx.lineTo(i*w/steps,spine[i]+width[i]*(t+1/bands));
      ctx.closePath();
      ctx.globalAlpha = (dark ? .55 : .85)*(.075+.54*(1-t)**5+.27*t**6);
      ctx.fillStyle = tint;
      ctx.fill();
    }
    ctx.beginPath();
    for(let i=0;i<=steps;i++) ctx.lineTo(i*w/steps,spine[i]);
    ctx.globalAlpha = dark ? .42 : .86;
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.globalAlpha = glow;
  const light = ctx.createRadialGradient(x*w,y*h,0,x*w,y*h,Math.min(w*.44,295));
  light.addColorStop(0,dark?'#799aff55':'#fff9');
  light.addColorStop(.42,'#79c7ff36');
  light.addColorStop(1,'#ab9bff00');
  ctx.fillStyle = light;
  ctx.fillRect(0,0,w,h);
  ctx.globalAlpha = 1;
}

// Ease only while the artwork is moving, then stop requesting frames.
function animate() {
  frame = 0;
  let moving = false;
  for(const key in target) {
    const delta = target[key]-motion[key];
    if (Math.abs(delta)<.001 || reduced.matches) motion[key] = target[key];
    else {
      motion[key] += delta*.14;
      moving = true;
    }
  }
  drawGlass();
  if (moving) frame = requestAnimationFrame(animate);
}
function update() {
  const range = Math.max(1, root.scrollHeight-innerHeight);
  target.scroll = reduced.matches ? 0 : Math.max(0,Math.min(1,scrollY/range));
  if (reduced.matches) target.glow = 0;
  if (!frame) frame = requestAnimationFrame(animate);
}
window.addEventListener('pointermove', event=>{
  if (reduced.matches) return;
  target.x = event.clientX/innerWidth;
  target.y = event.clientY/innerHeight;
  target.glow = 1;
  update();
}, {passive:true});
function release() {
  target.glow = 0;
  update();
}
root.addEventListener('pointerleave',release);
window.addEventListener('pointercancel',release);
window.addEventListener('scroll',()=>{ if (!reduced.matches) update(); },{passive:true});
reduced.addEventListener('change',update);
new ResizeObserver(update).observe(canvas);

function setTheme(dark) {
  root.classList.toggle('dark', dark);
  theme.setAttribute('aria-pressed', dark);
  theme.querySelector('path').setAttribute('d', dark
    ? 'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2'
    : 'M21 14A9 9 0 0 1 10 3a9.2 9.2 0 1 0 11 11Z');
  drawGlass();
}
let preference;
try { preference = localStorage.getItem('forma-theme'); } catch {}
setTheme(preference ? preference === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches);
theme.onclick = () => {
  const dark = !root.classList.contains('dark');
  setTheme(dark);
  try { localStorage.setItem('forma-theme', dark ? 'dark' : 'light'); } catch {}
};
function toggleMenu(open) {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', open);
}
menu.onclick = () => toggleMenu(!nav.classList.contains('open'));
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) toggleMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    toggleMenu(false);
    menu.focus();
  }
});
function highlight() {
  for (const link of nav.querySelectorAll('a')) {
    if (link.hash === (location.hash || '#home')) link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  }
}
highlight();
window.addEventListener('hashchange', highlight);
document.querySelector('#learn')?.addEventListener('click', () => document.querySelector('dialog').showModal());
