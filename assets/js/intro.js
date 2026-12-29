(() => {
  const layer = document.querySelector('#asterIntro');
  if (!layer) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let seen = false;
  try { seen = sessionStorage.getItem('aster-intro-seen') === 'yes'; } catch {}
  if (reduced || seen) {
    layer.remove();
    return;
  }
  try { sessionStorage.setItem('aster-intro-seen','yes'); } catch {}

  const dark = document.documentElement.classList.contains('dark');
  layer.dataset.theme = dark ? 'dark' : 'light';
  layer.querySelector('.intro-scene').src = dark
    ? 'static/aster-intro-dark.jpg' : 'static/aster-intro-light.jpg';
  const symbol = layer.querySelector('.intro-symbol');
  layer.addEventListener('pointermove', event => {
    const x = event.clientX / Math.max(1,innerWidth) - .5;
    const y = event.clientY / Math.max(1,innerHeight) - .5;
    layer.style.setProperty('--scene-x', `${-x*20}px`);
    layer.style.setProperty('--scene-y', `${-y*16}px`);
    layer.style.setProperty('--pointer-x', `${event.clientX}px`);
    layer.style.setProperty('--pointer-y', `${event.clientY}px`);
  }, {passive:true});
  requestAnimationFrame(() => layer.classList.add('playing'));

  setTimeout(() => layer.classList.add('symbol-formed'), 1600);

  setTimeout(() => {
    const destination = document.querySelector('header .logo svg');
    if (destination) {
      const start = symbol.getBoundingClientRect();
      const end = destination.getBoundingClientRect();
      layer.style.setProperty('--dx', `${end.left + end.width/2 - start.left - start.width/2}px`);
      layer.style.setProperty('--dy', `${end.top + end.height/2 - start.top - start.height/2}px`);
      layer.style.setProperty('--end-scale', `${end.width/start.width}`);
    }
    layer.classList.add('departing');
  }, 3050);
  setTimeout(() => layer.remove(), 4400);
})();
