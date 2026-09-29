// Theme Manager (Dark / Light Mode)
(function() {
  const THEME_KEY = 'magna_carta_theme';
  
  function applyTheme(theme) {
    const icon = document.getElementById('theme-toggle-icon');
    if (theme === 'light') {
      document.body.classList.add('light-theme');
      if (icon) icon.textContent = 'dark_mode'; // clicking switches to dark
    } else {
      document.body.classList.remove('light-theme');
      if (icon) icon.textContent = 'light_mode'; // clicking switches to light
    }
    localStorage.setItem(THEME_KEY, theme);
  }

  function initTheme() {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved) {
      applyTheme(saved);
    } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) {
      applyTheme('dark'); // default luxury atelier is dark
    } else {
      applyTheme('dark');
    }

    const toggleBtn = document.getElementById('theme-toggle-btn');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        const isLight = document.body.classList.contains('light-theme');
        applyTheme(isLight ? 'dark' : 'light');
      });
    }
  }

  document.addEventListener('DOMContentLoaded', initTheme);
})();
