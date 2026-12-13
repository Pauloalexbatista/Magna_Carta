// Confidential Preview Access Gate (controlled by Backoffice settings)
(function () {
  const AUTH_KEY = 'magna_carta_preview_unlocked';
  const FALLBACK_PASSWORD = 'magnacarta2026';

  async function initGate() {
    const gateElement = document.getElementById('preview-gate-modal');
    if (!gateElement) return;

    // Check backend setting if available
    try {
      const res = await fetch('/api/site-data');
      if (res.ok) {
        const data = await res.json();
        if (data.settings && data.settings.preview_gate_active === false) {
          gateElement.style.display = 'none';
          return;
        }
      }
    } catch {
      // Offline / static fallback continues to session check
    }

    if (sessionStorage.getItem(AUTH_KEY) === 'true') {
      gateElement.style.display = 'none';
      return;
    }

    gateElement.style.display = 'flex';

    const form = document.getElementById('preview-gate-form');
    const input = document.getElementById('preview-gate-password');
    const errorEl = document.getElementById('preview-gate-error');

    if (form && input) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const entered = input.value.trim();
        let unlocked = false;

        try {
          const res = await fetch('/api/preview-verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ password: entered })
          });
          unlocked = res.ok;
        } catch {
          unlocked = entered === FALLBACK_PASSWORD || entered.toLowerCase() === 'magna';
        }

        if (unlocked) {
          sessionStorage.setItem(AUTH_KEY, 'true');
          gateElement.style.opacity = '0';
          gateElement.style.transition = 'opacity 0.4s ease';
          setTimeout(() => {
            gateElement.style.display = 'none';
          }, 400);
        } else {
          if (errorEl) errorEl.style.display = 'block';
          input.value = '';
          input.focus();
        }
      });
    }
  }

  document.addEventListener('DOMContentLoaded', initGate);
})();
