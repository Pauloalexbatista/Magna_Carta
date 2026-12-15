// Magna Carta Tattoo — Main Application
let siteState = {
  settings: { whatsapp_number: '351915401955', guest_section_active: true },
  carousel: [],
  gallery: [],
  artists: [],
  highlights: [],
  testimonials: []
};

let carouselIndex = 0;
let carouselTimer = null;

document.addEventListener('DOMContentLoaded', async () => {
  setupMobileMenu();
  await loadSiteData();

  applyWhatsAppLinks();
  applyAboutText();
  renderHeroCarousel();
  setupGalleryFilters();
  renderGallery();
  renderHighlights();
  renderTestimonials();
  renderArtists();
  populateArtistSelect();
  setupQuoteForm();
  setupModalClose();
});

function setupMobileMenu() {
  const mobileToggle = document.getElementById('mobile-menu-toggle');
  const mobileDrawer = document.getElementById('mobile-drawer');
  if (!mobileToggle || !mobileDrawer) return;

  mobileToggle.addEventListener('click', () => {
    mobileDrawer.classList.toggle('open');
    const icon = mobileToggle.querySelector('.material-symbols-outlined');
    if (icon) icon.textContent = mobileDrawer.classList.contains('open') ? 'close' : 'menu';
  });

  mobileDrawer.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      mobileDrawer.classList.remove('open');
      const icon = mobileToggle.querySelector('.material-symbols-outlined');
      if (icon) icon.textContent = 'menu';
    });
  });
}

async function loadSiteData() {
  try {
    const res = await fetch('/api/site-data');
    if (res.ok) {
      siteState = await res.json();
      return;
    }
  } catch {
    // Static / offline fallback below
  }

  try {
    const [resArtists, resHighlights] = await Promise.all([
      fetch('data/artists.json'),
      fetch('data/highlights.json')
    ]);
    if (resArtists.ok) siteState.artists = await resArtists.json();
    if (resHighlights.ok) siteState.highlights = await resHighlights.json();
  } catch {
    siteState.artists = window.MAGNA_FALLBACK_ARTISTS || [];
    siteState.highlights = window.MAGNA_FALLBACK_HIGHLIGHTS || [];
  }
}

function applyWhatsAppLinks() {
  const num = (siteState.settings && siteState.settings.whatsapp_number) || '351915401955';
  const url = `https://wa.me/${num}?text=${encodeURIComponent('Olá Magna Carta Tattoo! Gostaria de obter informações sobre uma tatuagem.')}`;
  document.querySelectorAll('[data-whatsapp-btn]').forEach((el) => {
    el.setAttribute('href', url);
  });
}

function applyAboutText() {
  const el = document.getElementById('about-us-text');
  if (el && siteState.settings && siteState.settings.about_text) {
    el.textContent = siteState.settings.about_text;
  }
  const photoEl = document.getElementById('about-us-photo');
  if (photoEl && siteState.settings && siteState.settings.about_photo) {
    photoEl.src = siteState.settings.about_photo;
  }
}

// ==========================================
// 1. FULLSCREEN HERO CAROUSEL
// ==========================================
function renderHeroCarousel() {
  const track = document.getElementById('hero-carousel-track');
  const dotsWrap = document.getElementById('hero-carousel-dots');
  if (!track) return;

  const slides =
    siteState.carousel && siteState.carousel.length
      ? siteState.carousel
      : [
          {
            url: 'https://images.unsplash.com/photo-1598371839696-5c5bb00bdc28?auto=format&fit=crop&w=1600&q=85',
            media_type: 'image',
            phrase: 'Precisão Anatómica. Arte na Pele.',
            style: 'Black & Grey',
            artist_id: 'suarez',
            artist_name: 'Suarez'
          }
        ];

  track.innerHTML = slides
    .map(
      (s, idx) => `
    <div class="hero-slide ${idx === 0 ? 'active' : ''}" data-slide="${idx}">
      ${
        s.media_type === 'video'
          ? `<video class="hero-slide-media" src="${s.url}" poster="${s.poster_url || ''}" autoplay muted loop playsinline></video>`
          : `<img class="hero-slide-media" src="${s.url}" alt="${s.phrase || 'Magna Carta Tattoo'}" loading="${idx === 0 ? 'eager' : 'lazy'}">`
      }
      <div class="hero-slide-overlay"></div>
      <div class="container hero-slide-content">
        <div class="hero-meta-badge">
          <span class="badge-dot"></span>
          <span class="label-caps">MAGNA CARTA TATTOO • LISBOA</span>
          ${s.style ? `<span style="color: var(--border-strong);">|</span><span class="label-caps" style="color: var(--accent-gold);">${s.style}</span>` : ''}
        </div>
        <h1 class="hero-carousel-phrase">${s.phrase || 'Precisão Anatómica. Arte na Pele.'}</h1>
        ${
          s.artist_name && s.artist_id
            ? `<p class="hero-slide-credit">Obra por <button type="button" class="artist-inline-link" onclick="openArtistDossiêer('${s.artist_id}')">${s.artist_name}</button></p>`
            : ''
        }
        <div class="hero-ctas">
          <a href="#orcamento" class="btn-primary" data-i18n="hero.cta_quote">Pedir Orçamento</a>
          <a href="https://wa.me/351915401955" target="_blank" rel="noopener" class="btn-whatsapp" aria-label="WhatsApp" data-whatsapp-btn>
            <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M12.03 2C6.51 2 2.04 6.47 2.04 12c0 1.77.46 3.49 1.34 5.01L2 22l5.12-1.34A9.93 9.93 0 0 0 12.03 22c5.52 0 9.99-4.47 9.99-10S17.55 2 12.03 2zm5.82 14.12c-.25.7-1.44 1.34-1.99 1.42-.51.08-1.15.11-1.85-.11-.43-.14-.98-.32-1.69-.63-2.97-1.28-4.91-4.27-5.06-4.47-.15-.2-1.21-1.61-1.21-3.07 0-1.46.76-2.18 1.03-2.48.27-.3.59-.38.79-.38h.57c.18 0 .43-.07.67.51.25.6.85 2.07.92 2.22.07.15.12.33.02.53-.1.2-.15.33-.3.5-.15.18-.31.4-.44.54-.15.15-.3.31-.13.61.18.3.78 1.29 1.68 2.09 1.15 1.03 2.13 1.35 2.43 1.5.3.15.48.13.66-.08.18-.2.76-.88.96-1.18.2-.3.4-.25.67-.15.27.1 1.74.82 2.04.97.3.15.5.22.57.35.08.13.08.74-.17 1.44z"/></svg>
          </a>
          <a href="#galeria" class="btn-outline">Ver Trabalhos</a>
        </div>
      </div>
    </div>`
    )
    .join('');

  if (dotsWrap) {
    dotsWrap.innerHTML = slides
      .map(
        (_, idx) =>
          `<button type="button" class="carousel-dot ${idx === 0 ? 'active' : ''}" aria-label="Slide ${idx + 1}" onclick="goToHeroSlide(${idx})"></button>`
      )
      .join('');
  }

  applyWhatsAppLinks();
  carouselIndex = 0;

  const prevBtn = document.getElementById('carousel-prev');
  const nextBtn = document.getElementById('carousel-next');
  if (prevBtn) prevBtn.onclick = () => goToHeroSlide(carouselIndex - 1);
  if (nextBtn) nextBtn.onclick = () => goToHeroSlide(carouselIndex + 1);

  clearInterval(carouselTimer);
  if (slides.length > 1) {
    carouselTimer = setInterval(() => goToHeroSlide(carouselIndex + 1), 6000);
  }
}

window.goToHeroSlide = function (idx) {
  const slides = document.querySelectorAll('.hero-slide');
  const dots = document.querySelectorAll('.carousel-dot');
  if (!slides.length) return;
  carouselIndex = (idx + slides.length) % slides.length;
  slides.forEach((s, i) => s.classList.toggle('active', i === carouselIndex));
  dots.forEach((d, i) => d.classList.toggle('active', i === carouselIndex));
};

// ==========================================
// 2. GALERIA DE TRABALHOS (2 FILTROS COMBINADOS)
// ==========================================
function setupGalleryFilters() {
  const artistSel = document.getElementById('filter-gallery-artist');
  const styleSel = document.getElementById('filter-gallery-style');
  if (!artistSel || !styleSel) return;

  const artistOpts = ['<option value="">Todos os Artistas</option>']
    .concat(siteState.artists.map((a) => `<option value="${a.id}">${a.name}</option>`))
    .join('');
  artistSel.innerHTML = artistOpts;

  const styles = [...new Set((siteState.gallery || []).map((g) => g.style).filter(Boolean))].sort();
  const styleOpts = ['<option value="">Todos os Estilos</option>']
    .concat(styles.map((st) => `<option value="${st}">${st}</option>`))
    .join('');
  styleSel.innerHTML = styleOpts;

  artistSel.addEventListener('change', renderGallery);
  styleSel.addEventListener('change', renderGallery);
}

function renderGallery() {
  const container = document.getElementById('gallery-grid');
  if (!container) return;

  const artistFilter = document.getElementById('filter-gallery-artist')?.value || '';
  const styleFilter = document.getElementById('filter-gallery-style')?.value || '';

  const items = (siteState.gallery || []).filter((item) => {
    const matchArtist = !artistFilter || item.artist_id === artistFilter;
    const matchStyle = !styleFilter || (item.style || '').toLowerCase() === styleFilter.toLowerCase();
    return matchArtist && matchStyle;
  });

  if (!items.length) {
    container.innerHTML =
      '<div style="grid-column: 1 / -1; padding: 3rem; text-align: center; border: 1px solid var(--border-subtle); color: var(--text-muted);">Sem trabalhos para a combinação selecionada.</div>';
    return;
  }

  container.innerHTML = items
    .map(
      (item) => `
    <article class="work-card">
      <div class="work-media-wrap">
        ${
          item.media_type === 'video'
            ? `<video src="${item.url}" poster="${item.poster_url || ''}" muted loop playsinline autoplay></video>`
            : `<img src="${item.url}" alt="${item.title || item.style || 'Trabalho Magna Carta'}" loading="lazy">`
        }
      </div>
      <div class="work-meta">
        <span class="work-style-tag">${item.style || 'Tatuagem'}</span>
        ${
          item.artist_id && item.artist_name
            ? `<button type="button" class="artist-inline-link" onclick="openArtistDossiêer('${item.artist_id}')">${item.artist_name}</button>`
            : `<span style="font-size: 0.8rem; color: var(--text-muted);">Magna Carta</span>`
        }
      </div>
    </article>`
    )
    .join('');
}

// ==========================================
// 3. GUEST ARTISTS / HIGHLIGHTS (ON / OFF)
// ==========================================
function renderHighlights() {
  const section = document.getElementById('destaques');
  const container = document.getElementById('highlights-container');
  const navLinks = document.querySelectorAll('a[href="#destaques"], a[href="index.html#destaques"]');
  const activeFlag = siteState.settings ? siteState.settings.guest_section_active !== false : true;
  const highlights = siteState.highlights || [];

  if (!activeFlag || !highlights.length) {
    if (section) section.style.display = 'none';
    navLinks.forEach((l) => {
      if (l.parentElement && l.parentElement.tagName === 'LI') l.parentElement.style.display = 'none';
      else l.style.display = 'none';
    });
    return;
  }

  if (section) section.style.display = '';
  if (!container) return;

  container.innerHTML = highlights
    .map(
      (item) => `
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
          <a href="${item.cta_link || '#orcamento'}" class="btn-primary">${item.cta_text || 'Candidatura a Vaga Privada'}</a>
        </div>
      </div>
    </article>`
    )
    .join('');
}

// ==========================================
// 4. TESTEMUNHOS
// ==========================================
function renderTestimonials() {
  const container = document.getElementById('testimonials-container');
  if (!container || !siteState.testimonials || !siteState.testimonials.length) return;

  container.innerHTML = siteState.testimonials
    .map(
      (t) => `
    <article class="testimonial-card">
      ${
        t.photo_url
          ? `<div class="testimonial-photo-wrap"><img src="${t.photo_url}" alt="${t.title}" loading="lazy"></div>`
          : ''
      }
      <div class="testimonial-body">
        <div>
          <h3 class="testimonial-title">${t.title}</h3>
          <p class="testimonial-text">${t.text}</p>
        </div>
        <div class="testimonial-meta">
          <span class="testimonial-author">${t.author}</span>
          ${
            t.artist_id && t.artist_name
              ? `<button type="button" class="artist-inline-link" onclick="openArtistDossiêer('${t.artist_id}')">${t.artist_name} · ${t.style || ''}</button>`
              : `<span class="testimonial-style">${t.style || ''}</span>`
          }
        </div>
      </div>
    </article>`
    )
    .join('');
}

// ==========================================
// 5. ARTISTAS RESIDENTES & FICHA DE ARTISTA
// ==========================================
function renderArtists() {
  const container = document.getElementById('artists-grid-container');
  if (!container || !siteState.artists.length) return;

  container.innerHTML = siteState.artists
    .map(
      (artist) => `
    <div class="artist-card" data-id="${artist.id}" onclick="openArtistDossiêer('${artist.id}')">
      <div class="artist-portrait-wrap">
        <img src="${artist.photo || artist.portrait_photo || artist.hero_photo}" alt="${artist.name} - Magna Carta Tattoo" loading="lazy">
      </div>
      <div class="artist-card-info">
        <div class="artist-name-title">
          <h3><button type="button" class="artist-inline-link" style="font-size: inherit; font-family: inherit;" onclick="event.stopPropagation(); openArtistDossiêer('${artist.id}')">${artist.name}</button></h3>
          <span class="artist-badge-status ${artist.availability === 'unavailable' ? 'unavailable' : ''}">${artist.status_label || 'Disponível'}</span>
        </div>
        <div class="artist-role-tag">${artist.role || artist.title}</div>
        <div class="artist-tags-list">
          ${(artist.specialties || []).slice(0, 3).map((s) => `<span class="tag-spec">${s}</span>`).join('')}
        </div>
        <div class="artist-card-cta">
          <span>${artist.started_year ? `Desde ${artist.started_year}` : artist.experience}</span>
          <span style="display: inline-flex; align-items: center; gap: 4px; color: var(--accent-gold);">
            Ver Ficha <span class="material-symbols-outlined" style="font-size: 14px;">arrow_forward</span>
          </span>
        </div>
      </div>
    </div>`
    )
    .join('');
}

function populateArtistSelect() {
  const select = document.getElementById('quote-artist-select');
  if (!select) return;

  select.innerHTML = '<option value="">Sem preferência / Recomendação do estúdio</option>';
  siteState.artists.forEach((a) => {
    const opt = document.createElement('option');
    opt.value = a.id;
    opt.textContent = `${a.name}${a.specialties && a.specialties[0] ? ` — ${a.specialties[0]}` : ''}`;
    select.appendChild(opt);
  });
}

// Ficha de Artista: Foto panorâmica a tatuar no topo, nome + ano de início, texto, trabalhos, Instagram + TikTok
window.openArtistDossiêer = async function (artistId) {
  if (!siteState.artists.length) {
    await loadSiteData();
  }
  const artist = siteState.artists.find((a) => a.id === artistId);
  if (!artist) return;

  const modal = document.getElementById('artist-modal');
  const modalBody = document.getElementById('artist-modal-body');
  if (!modal || !modalBody) return;

  const topPhoto = artist.hero_photo || artist.photo || artist.portrait_photo;
  const works = artist.portfolio && artist.portfolio.length ? artist.portfolio : [];

  modalBody.innerHTML = `
    <div class="artist-profile-modal">
      <div class="artist-profile-hero">
        <img src="${topPhoto}" alt="${artist.name} a tatuar">
        <div class="artist-profile-hero-overlay"></div>
      </div>

      <div class="artist-profile-body">
        <div class="artist-profile-header">
          <div>
            <div class="artist-profile-badges">
              <span class="highlight-badge">${artist.role || (artist.role_type === 'guest' ? 'Artista Convidado' : 'Artista Residente')}</span>
              <span class="artist-badge-status ${artist.availability === 'unavailable' ? 'unavailable' : ''}">${artist.status_label || 'Disponível'}</span>
            </div>
            <h2 class="artist-profile-name">${artist.name}</h2>
            <p class="artist-profile-since">${artist.started_year ? `A tatuar desde ${artist.started_year}` : artist.experience}</p>
          </div>

          <div class="artist-profile-socials">
            ${
              artist.instagram_url
                ? `<a href="${artist.instagram_url}" target="_blank" rel="noopener" class="btn-outline">
                    <span class="material-symbols-outlined" style="font-size: 16px;">photo_camera</span> Instagram
                   </a>`
                : ''
            }
            ${
              artist.tiktok_url
                ? `<a href="${artist.tiktok_url}" target="_blank" rel="noopener" class="btn-outline">
                    <span class="material-symbols-outlined" style="font-size: 16px;">music_note</span> TikTok
                   </a>`
                : ''
            }
            <button type="button" onclick="selectArtistInForm('${artist.id}')" class="btn-primary">
              Pedir Orçamento
            </button>
          </div>
        </div>

        <p class="artist-profile-bio">${artist.short_bio || ''}</p>

        ${
          works.length
            ? `
          <div class="artist-profile-works">
            <span class="label-caps" style="color: var(--accent-gold); display: block; margin-bottom: 1rem;">TRABALHOS DE ${artist.name.toUpperCase()}</span>
            <div class="gallery-grid-portfolio">
              ${works
                .map(
                  (p) => `
                <div class="portfolio-thumb">
                  <img src="${p.image}" alt="${p.title || artist.name}" loading="lazy">
                </div>`
                )
                .join('')}
            </div>
          </div>`
            : ''
        }
      </div>
    </div>
  `;

  modal.style.display = 'flex';
  document.body.style.overflow = 'hidden';
};

window.closeArtistModal = function () {
  const modal = document.getElementById('artist-modal');
  if (modal) modal.style.display = 'none';
  document.body.style.overflow = '';
};

window.selectArtistInForm = function (artistId) {
  closeArtistModal();
  const select = document.getElementById('quote-artist-select');
  if (select) select.value = artistId;
  const formSection = document.getElementById('orcamento');
  if (formSection) formSection.scrollIntoView({ behavior: 'smooth' });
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
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const submitBtn = form.querySelector('button[type="submit"]');
    const origText = submitBtn ? submitBtn.innerHTML : '';
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerHTML = 'A enviar pedido...';
    }

    const select = document.getElementById('quote-artist-select');
    const artistId = select ? select.value : '';
    const artistObj = siteState.artists.find((a) => a.id === artistId);

    const payload = {
      name: form.querySelector('input[type="text"]')?.value || '',
      email: form.querySelector('input[type="email"]')?.value || '',
      phone: form.querySelector('input[type="tel"]')?.value || '',
      artist_id: artistId,
      artist_name: artistObj ? artistObj.name : 'Sem preferência',
      body_location: form.querySelectorAll('input[type="text"]')[1]?.value || '',
      description: form.querySelector('textarea')?.value || ''
    };

    try {
      await fetch('/api/quotes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    } catch {
      // Static fallback still shows confirmation
    }

    if (alertEl) alertEl.style.display = 'block';
    form.reset();
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.innerHTML = origText || 'Enviar Pedido de Orçamento';
    }
  });
}
