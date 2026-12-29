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
  requestAnimationFrame(() => layer.classList.add('playing'));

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
  }, 2900);
  setTimeout(() => layer.remove(), 4200);
})();
