// Internationalization (PT, ES, FR, UK)
const I18nManager = (function() {
  const LANG_KEY = 'magna_carta_lang';
  let currentLang = 'pt';

  const LANG_DISPLAY = {
    'pt': 'PT',
    'es': 'ES',
    'fr': 'FR',
    'en': 'UK'
  };

  function getNestedValue(obj, keyPath) {
    if (!obj) return null;
    return keyPath.split('.').reduce((prev, curr) => (prev ? prev[curr] : null), obj);
  }

  function getTranslationDict(lang) {
    if (window.MAGNA_I18N_BUNDLE && window.MAGNA_I18N_BUNDLE[lang]) {
      return window.MAGNA_I18N_BUNDLE[lang];
    }
    return null;
  }

  function updateDomTexts(lang) {
    const dict = getTranslationDict(lang) || getTranslationDict('pt');
    if (!dict) return;

    document.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      const val = getNestedValue(dict, key);
      if (val) {
        if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
          el.placeholder = val;
        } else {
          el.textContent = val;
        }
      }
    });

    // Update active trigger label to PT, ES, FR, UK
    const activeLabelEl = document.getElementById('current-lang-code');
    if (activeLabelEl) {
      activeLabelEl.textContent = LANG_DISPLAY[lang] || lang.toUpperCase();
    }

    // Update active state in dropdown
    document.querySelectorAll('.lang-option-btn').forEach(btn => {
      if (btn.getAttribute('data-lang') === lang) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });
  }

  function setLanguage(lang) {
    if (!LANG_DISPLAY[lang]) lang = 'pt';
    currentLang = lang;
    localStorage.setItem(LANG_KEY, lang);
    updateDomTexts(lang);
    window.dispatchEvent(new CustomEvent('langChanged', { detail: { lang } }));
  }

  function init() {
    const saved = localStorage.getItem(LANG_KEY) || 'pt';
    setLanguage(saved);

    // Setup Dropdown toggle
    const trigger = document.getElementById('lang-trigger-btn');
    const menu = document.getElementById('lang-menu-dropdown');

    if (trigger && menu) {
      trigger.addEventListener('click', (e) => {
        e.stopPropagation();
        menu.classList.toggle('show');
      });

      document.addEventListener('click', () => {
        menu.classList.remove('show');
      });

      menu.querySelectorAll('.lang-option-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const targetLang = btn.getAttribute('data-lang');
          setLanguage(targetLang);
          menu.classList.remove('show');
        });
      });
    }
  }

  document.addEventListener('DOMContentLoaded', init);

  return {
    setLanguage,
    getCurrentLang: () => currentLang,
    t: (keyPath) => {
      const dict = getTranslationDict(currentLang);
      return getNestedValue(dict, keyPath) || keyPath;
    }
  };
})();
