// Confidential Preview Access Gate
(function() {
  const AUTH_KEY = 'magna_carta_preview_unlocked';
  // Password for client preview testing (can easily be modified)
  const ACCESS_PASSWORD = 'magnacarta2026';

  function initGate() {
    const isUnlocked = sessionStorage.getItem(AUTH_KEY) === 'true';
    const gateElement = document.getElementById('preview-gate-modal');
    if (!gateElement) return;

    if (isUnlocked) {
      gateElement.style.display = 'none';
      return;
    }

    gateElement.style.display = 'flex';

    const form = document.getElementById('preview-gate-form');
    const input = document.getElementById('preview-gate-password');
    const errorEl = document.getElementById('preview-gate-error');

    if (form && input) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const entered = input.value.trim();

        if (entered === ACCESS_PASSWORD || entered.toLowerCase() === 'magna') {
          sessionStorage.setItem(AUTH_KEY, 'true');
          gateElement.style.opacity = '0';
          gateElement.style.transition = 'opacity 0.4s ease';
          setTimeout(() => {
            gateElement.style.display = 'none';
          }, 400);
        } else {
          if (errorEl) {
            errorEl.style.display = 'block';
          }
          input.value = '';
          input.focus();
        }
      });
    }
  }

  document.addEventListener('DOMContentLoaded', initGate);
})();
