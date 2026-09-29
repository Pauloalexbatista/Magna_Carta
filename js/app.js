// Magna Carta Tattoo — Main Application
document.addEventListener('DOMContentLoaded', async () => {
  let artistsData = [];
  let highlightsData = [];

  // Mobile menu toggle
  const mobileToggle = document.getElementById('mobile-menu-toggle');
  const mobileDrawer = document.getElementById('mobile-drawer');
  if (mobileToggle && mobileDrawer) {
    mobileToggle.addEventListener('click', () => {
      mobileDrawer.classList.toggle('open');
      const icon = mobileToggle.querySelector('.material-symbols-outlined');
      if (icon) {
        icon.textContent = mobileDrawer.classList.contains('open') ? 'close' : 'menu';
      }
    });

    mobileDrawer.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        mobileDrawer.classList.remove('open');
        const icon = mobileToggle.querySelector('.material-symbols-outlined');
        if (icon) icon.textContent = 'menu';
      });
    });
  }

  // Fetch data with fallback for file:// protocol
  try {
    const [resArtists, resHighlights] = await Promise.all([
      fetch('data/artists.json'),
      fetch('data/highlights.json')
    ]);
    if (resArtists.ok) artistsData = await resArtists.json();
    if (resHighlights.ok) highlightsData = await resHighlights.json();
  } catch (err) {
    console.warn('Fetch failed (likely file:// protocol). Using bundled fallback data:', err);
    artistsData = window.MAGNA_FALLBACK_ARTISTS || [];
    highlightsData = window.MAGNA_FALLBACK_HIGHLIGHTS || [];
  }

  if (!artistsData || !artistsData.length) {
    artistsData = window.MAGNA_FALLBACK_ARTISTS || [];
  }
  if (!highlightsData || !highlightsData.length) {
    highlightsData = window.MAGNA_FALLBACK_HIGHLIGHTS || [];
  }

  // Render Highlights
  renderHighlights(highlightsData);

  // Render Resident Artists
  renderArtists(artistsData);

  // Populate artist selector in quote form
  populateArtistSelect(artistsData);

  // Quote form handling
  setupQuoteForm();
  setupModalClose();
});

function renderHighlights(highlights) {
  const container = document.getElementById('highlights-container');
  if (!container || !highlights.length) return;

  const html = highlights.map(item => `
    <article class="highlight-card">
      <div class="highlight-image-box">
        <img src="${item.image}" alt="${item.title}" loading="lazy">
      </div>
      <div class="highlight-content">
        <div>
          <span class="highlight-badge">${item.badge}</span>
          <div class="highlight-dates">${item.dates}</div>
          <h3 class="highlight-title">${item.title}</h3>
          <p class="highlight-desc">${item.description}</p>
        </div>
        <div class="highlight-footer">
          <span class="label-caps" style="color: var(--accent-gold);">${item.slots_left}</span>
          <a href="${item.cta_link}" class="btn-primary">${item.cta_text}</a>
        </div>
      </div>
    </article>
  `).join('');
  container.innerHTML = html;
}

function renderArtists(artists) {
  const container = document.getElementById('artists-grid-container');
  if (!container || !artists.length) return;

  const html = artists.map(artist => `
    <div class="artist-card" data-id="${artist.id}">
      <div class="artist-portrait-wrap">
        <img src="${artist.photo}" alt="${artist.name} - Magna Carta Tattoo" loading="lazy">
      </div>
      <div class="artist-card-info">
        <div class="artist-name-title">
          <h3>${artist.name}</h3>
          <span class="artist-badge-status">${artist.status_label || 'Agenda Aberta'}</span>
        </div>
        <div class="artist-role-tag">${artist.title}</div>
        <div class="artist-tags-list">
          ${artist.specialties.slice(0, 3).map(s => `<span class="tag-spec">${s}</span>`).join('')}
        </div>
        <div class="artist-card-cta">
          <span>${artist.experience}</span>
          <a href="#" onclick="openArtistDossiêer('${artist.id}'); return false;" style="display: inline-flex; align-items: center; gap: 4px;">
            Dossiêê <span class="material-symbols-outlined" style="font-size: 14px;">arrow_forward</span>
          </a>
        </div>
      </div>
    </div>
  `).join('');
  container.innerHTML = html;
}

function populateArtistSelect(artists) {
  const select = document.getElementById('quote-artist-select');
  if (!select) return;

  artists.forEach(a => {
    const opt = document.createElement('option');
    opt.value = a.id;
    opt.textContent = `${a.name} — ${a.specialties[0]}`;
    select.appendChild(opt);
  });
}

// Global modal opener for artist dossier
window.openArtistDossiêer = async function(artistId) {
  let artists = [];
  try {
    const res = await fetch('data/artists.json');
    if (res.ok) artists = await res.json();
  } catch (e) {}

  if (!artists || !artists.length) {
    artists = window.MAGNA_FALLBACK_ARTISTS || [];
  }

  const artist = artists.find(a => a.id === artistId);
  if (!artist) return;

  const modal = document.getElementById('artist-modal');
  const modalBody = document.getElementById('artist-modal-body');
  if (!modal || !modalBody) return;

  modalBody.innerHTML = `
    <div class="monograph-dossier">
      <div>
        <div style="width: 100%; aspect-ratio: 1/1; overflow: hidden; margin-bottom: 1.5rem; background: var(--bg-container); border: 1px solid var(--border-subtle);">
          <img src="${artist.photo}" alt="${artist.name}" style="width: 100%; height: 100%; object-fit: cover;">
        </div>
        <span class="label-caps" style="color: var(--accent-gold);">${artist.experience}</span>
        <h2 style="font-size: 2.2rem; margin: 0.4rem 0 0.2rem;">${artist.name}</h2>
        <div style="font-size: 0.85rem; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.12em; margin-bottom: 1rem;">${artist.title}</div>
        
        <table class="tech-sheet-table">
          <tr>
            <td>Agulhas:</td>
            <td>${artist.technical_sheet.needles}</td>
          </tr>
          <tr>
            <td>Pigmentos:</td>
            <td>${artist.technical_sheet.pigments}</td>
          </tr>
          <tr>
            <td>Especialidade:</td>
            <td>${artist.technical_sheet.style_core}</td>
          </tr>
          <tr>
            <td>Sessões:</td>
            <td>${artist.technical_sheet.avg_session}</td>
          </tr>
        </table>

        <div style="margin-top: 1.5rem;">
          <a href="${artist.instagram_url}" target="_blank" class="btn-outline" style="width: 100%; margin-bottom: 0.8rem; display: flex; justify-content: center; align-items: center; gap: 6px;">
            <span class="material-symbols-outlined" style="font-size: 16px;">photo_camera</span> ${artist.instagram}
          </a>
          <button onclick="selectArtistInForm('${artist.id}')" class="btn-primary" style="width: 100%;">
            Solicitar com ${artist.name}
          </button>
        </div>
      </div>

      <div>
        <span class="label-caps" style="color: var(--text-muted);">MANIFESTO ESTÉTICO</span>
        <blockquote style="font-family: var(--font-editorial); font-size: 1.25rem; font-style: italic; color: var(--text-primary); margin: 0.8rem 0 1.5rem; line-height: 1.5;">
          "${artist.quote}"
        </blockquote>
        <p style="font-size: 0.95rem; line-height: 1.7; margin-bottom: 2rem;">${artist.short_bio}</p>

        <span class="label-caps" style="color: var(--accent-gold); display: block; border-top: 1px solid var(--border-subtle); padding-top: 1.5rem; margin-bottom: 1rem;">PORTFÓLIO DE ALTA RESOLUÇÃO</span>
        <div class="gallery-grid-portfolio">
          ${artist.portfolio.map(p => `
            <div class="portfolio-thumb">
              <img src="${p.image}" alt="${p.title}" loading="lazy">
            </div>
          `).join('')}
        </div>
      </div>
    </div>
  `;

  modal.style.display = 'flex';
};

window.closeArtistModal = function() {
  const modal = document.getElementById('artist-modal');
  if (modal) modal.style.display = 'none';
};

window.selectArtistInForm = function(artistId) {
  closeArtistModal();
  const select = document.getElementById('quote-artist-select');
  if (select) {
    select.value = artistId;
  }
  const formSection = document.getElementById('orcamento');
  if (formSection) {
    formSection.scrollIntoView({ behavior: 'smooth' });
  }
};

function setupModalClose() {
  const modal = document.getElementById('artist-modal');
  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeArtistModal();
    });
  }
}

function setupQuoteForm() {
  const form = document.getElementById('quote-form');
  const alertEl = document.getElementById('form-success-alert');

  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const submitBtn = form.querySelector('button[type="submit"]');
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = 'A processar pedido...';
      }

      setTimeout(() => {
        if (alertEl) alertEl.style.display = 'block';
        form.reset();
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = 'Pedido Enviado com Sucesso ✓';
        }
      }, 900);
    });
  }
}
