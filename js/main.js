const root = document.documentElement;
const theme = document.querySelector('#theme');
const menu = document.querySelector('#menu');
const nav = document.querySelector('nav');
const canvas = document.querySelector('canvas');

// Layer translucent curves with bright rims to suggest folded glass.
function drawGlass() {
  const ctx = canvas.getContext('2d');
  const scale = Math.min(devicePixelRatio, 2);
  canvas.width = canvas.clientWidth * scale;
  canvas.height = canvas.clientHeight * scale;
  ctx.scale(canvas.width / 1440, canvas.height / 680);
  const mobile = canvas.clientWidth < 660;
  ctx.globalAlpha = root.classList.contains('dark') ? .48 : 1;

  function ribbon(top, bottom, colors) {
    for (let i = 0; i <= 240; i++) {
      const t = i / 240;
      const points = top.map((v,j) => v + (bottom[j]-v)*t);
      const gradient = ctx.createLinearGradient(0,0,690,0);
      const opacity = .06 + .25*Math.pow(Math.cos(t*5),6) + .36*t*t;
      colors.forEach((color,j) => gradient.addColorStop(j/3,
        'rgba('+color+','+(opacity * [1,.92,.55,0][j])+')'));
      ctx.beginPath();
      ctx.moveTo(-10, points[0]);
      ctx.bezierCurveTo(...points.slice(1));
      ctx.strokeStyle = i === 0 || i === 240 ? '#ffffffcf' : gradient;
      ctx.lineWidth = i === 0 || i === 240 ? 2 : 1.8;
      ctx.stroke();
    }
  }
  const sky = ['96,166,255','126,154,255','186,187,255','255,255,255'];
  const violet = ['151,122,255','174,173,255','253,187,244','255,255,255'];
  const ice = ['255,255,255','154,222,255','109,142,255','255,255,255'];
  ctx.save();
  if (mobile) ctx.translate(0,130);
  ribbon([135,260,157,218,611,790,614],[442,185,518,435,410,790,662],sky);
  ribbon([537,270,157,302,686,800,621],[655,309,269,401,717,800,690],violet);
  ribbon([330,236,358,210,618,820,650],[590,210,370,366,656,820,705],ice);
  ctx.restore();
  ctx.translate(1440,mobile ? 210 : 0);
  ctx.scale(-1,1);
  ribbon([64,342,187,99,558,790,680],[437,293,350,264,654,790,682],violet);
  ribbon([301,235,74,341,521,760,620],[537,203,122,307,608,760,705],sky);
  ribbon([575,220,118,378,619,780,677],[742,126,222,469,643,780,703],ice);
}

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
new ResizeObserver(drawGlass).observe(canvas);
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
document.querySelector('#learn').onclick = () => document.querySelector('dialog').showModal();
