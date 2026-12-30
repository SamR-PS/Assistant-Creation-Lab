(() => {
  const root=document.documentElement,button=document.querySelector('#themeToggle');
  if(!button)return;
  let theme=localStorage.getItem('daymark-theme');
  if(theme!=='light'&&theme!=='dark') theme=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';
  function apply(){
    root.dataset.theme=theme;
    button.setAttribute('aria-label',`Switch to ${theme==='dark'?'light':'dark'} mode`);
    button.setAttribute('aria-pressed',String(theme==='dark'));
    button.title=`Switch to ${theme==='dark'?'light':'dark'} mode`;
    button.querySelector('span').textContent=theme==='dark'?'☼':'◐';
    localStorage.setItem('daymark-theme',theme);
  }
  button.onclick=()=>{theme=theme==='dark'?'light':'dark';apply();};
  apply();
})();
