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

const DEFAULT_LOGO_FALLBACK = 'assets/images/logo_horizontal_light.png';

function applyAboutText() {
  const el = document.getElementById('about-us-text');
  if (el && siteState.settings && siteState.settings.about_text) {
    el.textContent = siteState.settings.about_text;
  }
  const photoEl = document.getElementById('about-us-photo');
  const frameEl = photoEl ? photoEl.closest('.about-photo-frame') : null;
  const gridEl = frameEl ? frameEl.closest('.about-grid') : null;
  const photoUrl = siteState.settings && siteState.settings.about_photo ? siteState.settings.about_photo.trim() : '';
  if (frameEl) frameEl.style.display = '';
  if (gridEl) gridEl.style.gridTemplateColumns = '';
  if (photoEl) {
    if (photoUrl) {
      photoEl.src = photoUrl;
      photoEl.classList.remove('logo-fallback-img');
    } else {
      photoEl.src = DEFAULT_LOGO_FALLBACK;
      photoEl.classList.add('logo-fallback-img');
    }
  }
}

// ==========================================
// 1. FULLSCREEN HERO CAROUSEL
// ==========================================
let activeHeroVideoEndedHandler = null;
let activeHeroVideoEl = null;
const heroDesktopMediaQuery = window.matchMedia('(min-width: 769px) and (min-aspect-ratio: 1/1)');
let heroMediaQueryBound = false;

function syncBackdropForSlide(slide, resetTime = false) {
  if (!slide) return;
  const backdrop = slide.querySelector('video.hero-slide-backdrop');
  if (!backdrop) return;
  const activeVideo = slide.querySelector('video.hero-slide-media');
  const isActive = slide.classList.contains('active');
  const isVisible = getComputedStyle(backdrop).display !== 'none';

  if (isActive && isVisible) {
    try {
      backdrop.currentTime = resetTime ? 0 : (activeVideo ? activeVideo.currentTime : 0);
    } catch {
      // Ignore if metadata is not yet ready
    }
    const playPromise = backdrop.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {});
    }
  } else {
    backdrop.pause();
  }
}

function setupHeroVideoAspectHandling() {
  const slides = document.querySelectorAll('.hero-slide');

  slides.forEach((slide) => {
    const video = slide.querySelector('video.hero-slide-media');
    if (!video) return;

    const applyAspect = () => {
      const vw = video.videoWidth;
      const vh = video.videoHeight;
      if (!vw || !vh) return;
      if (vw / vh < 1.25) {
        slide.classList.add('hero-slide--portrait-video');
        let backdrop = slide.querySelector('video.hero-slide-backdrop');
        if (!backdrop) {
          backdrop = document.createElement('video');
          backdrop.className = 'hero-slide-backdrop';
          backdrop.setAttribute('aria-hidden', 'true');
          backdrop.src = video.currentSrc || video.getAttribute('src') || '';
          const poster = video.getAttribute('poster');
          if (poster) backdrop.poster = poster;
          backdrop.muted = true;
          backdrop.playsInline = true;
          backdrop.loop = video.loop;
          backdrop.preload = 'auto';
          backdrop.tabIndex = -1;
          slide.insertBefore(backdrop, video);
        }
        syncBackdropForSlide(slide, false);
      }
    };

    if (video.readyState >= 1) {
      applyAspect();
    } else {
      video.addEventListener('loadedmetadata', applyAspect, { once: true });
    }
  });

  if (!heroMediaQueryBound) {
    heroMediaQueryBound = true;
    const onViewportChange = () => {
      const activeSlide = document.querySelector('.hero-slide.active');
      syncBackdropForSlide(activeSlide, false);
    };
    if (typeof heroDesktopMediaQuery.addEventListener === 'function') {
      heroDesktopMediaQuery.addEventListener('change', onViewportChange);
    } else if (typeof heroDesktopMediaQuery.addListener === 'function') {
      heroDesktopMediaQuery.addListener(onViewportChange);
    }
  }
}

function activateHeroSlidePlayback() {
  clearTimeout(carouselTimer);
  carouselTimer = null;

  if (activeHeroVideoEl && activeHeroVideoEndedHandler) {
    activeHeroVideoEl.removeEventListener('ended', activeHeroVideoEndedHandler);
    activeHeroVideoEl = null;
    activeHeroVideoEndedHandler = null;
  }

  const slides = document.querySelectorAll('.hero-slide');
  if (!slides.length) return;

  slides.forEach((slide, i) => {
    if (i !== carouselIndex) {
      slide.querySelectorAll('video').forEach((vid) => vid.pause());
    }
  });

  const activeSlide = slides[carouselIndex];
  if (!activeSlide) return;
  const activeVideo = activeSlide.querySelector('video.hero-slide-media');
  syncBackdropForSlide(activeSlide, true);

  if (activeVideo) {
    try {
      activeVideo.currentTime = 0;
    } catch {
      // Ignore if metadata is not yet ready
    }
    const playPromise = activeVideo.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {});
    }

    if (slides.length > 1) {
      activeHeroVideoEl = activeVideo;
      activeHeroVideoEndedHandler = () => {
        if (carouselIndex < slides.length && slides[carouselIndex] === activeSlide) {
          goToHeroSlide(carouselIndex + 1);
        }
      };
      activeVideo.addEventListener('ended', activeHeroVideoEndedHandler, { once: true });
      // Fallback timeout in case autoplay is blocked or video stalls
      carouselTimer = setTimeout(() => goToHeroSlide(carouselIndex + 1), 11000);
    }
  } else if (slides.length > 1) {
    carouselTimer = setTimeout(() => goToHeroSlide(carouselIndex + 1), 6000);
  }
}

function renderHeroCarousel() {
  const track = document.getElementById('hero-carousel-track');
  const dotsWrap = document.getElementById('hero-carousel-dots');
  if (!track) return;

  const slides =
    siteState.carousel && siteState.carousel.length
      ? siteState.carousel
      : [
          {
            url: DEFAULT_LOGO_FALLBACK,
            media_type: 'logo_fallback',
            phrase: ''
          }
        ];

  track.innerHTML = slides
    .map((s, idx) => {
      const pos = ['left', 'right', 'top', 'bottom', 'custom'].includes(s.phrase_position) ? s.phrase_position : 'bottom';
      const tb = s.crop_data && s.crop_data.textBox ? s.crop_data.textBox : null;
      const mediaHtml =
        s.media_type === 'logo_fallback' || !s.url
          ? `<img class="hero-slide-media logo-fallback-img" src="${DEFAULT_LOGO_FALLBACK}" alt="Magna Carta Tattoo">`
          : s.media_type === 'video'
            ? `<video class="hero-slide-media" src="${s.url}" poster="${s.poster_url || ''}" autoplay muted playsinline ${slides.length === 1 ? 'loop' : ''} preload="auto"></video>`
            : s.mobile_url
              ? `<picture><source media="(max-aspect-ratio: 1/1)" srcset="${s.mobile_url}"><img class="hero-slide-media" src="${s.url}" alt="${s.phrase || 'Magna Carta Tattoo'}" loading="${idx === 0 ? 'eager' : 'lazy'}"></picture>`
              : `<img class="hero-slide-media" src="${s.url}" alt="${s.phrase || 'Magna Carta Tattoo'}" loading="${idx === 0 ? 'eager' : 'lazy'}">`;

      let phraseHtml = '';
      if (s.phrase && tb && tb.desktop) {
        const d = tb.desktop;
        const m = tb.mobile || d;
        const validV = ['top', 'center', 'bottom'];
        const validH = ['left', 'center', 'right', 'justify'];
        const dVAlign = validV.includes(d.vAlign) ? d.vAlign : (validV.includes(tb.vAlign) ? tb.vAlign : 'center');
        const mVAlign = validV.includes(m.vAlign) ? m.vAlign : dVAlign;
        const dHAlign = validH.includes(d.hAlign) ? d.hAlign : (validH.includes(tb.hAlign) ? tb.hAlign : 'left');
        const mHAlign = validH.includes(m.hAlign) ? m.hAlign : dHAlign;
        const allowedFonts = [
          'editorial', 'cormorant', 'playfair', 'lora', 'libre',
          'cinzel', 'cinzel-dec', 'unifraktur', 'bebas',
          'great-vibes', 'pinyon', 'alex-brush',
          'inter', 'montserrat'
        ];
        const font = allowedFonts.includes(tb.fontFamily) ? tb.fontFamily : 'editorial';
        const color = /^#[0-9a-f]{3,8}$/i.test(tb.textColor || '') ? tb.textColor : '#f4f3f0';
        const dScale = Math.max(0.5, Math.min(2, (Number(d.fontSize ?? tb.fontSize) || 100) / 100));
        const mScale = Math.max(0.5, Math.min(2, (Number(m.fontSize ?? tb.fontSize) || 100) / 100));
        const styleVars = `--tb-x:${d.x}%;--tb-y:${d.y}%;--tb-w:${d.w}%;--tb-h:${d.h}%;--tb-mx:${m.x}%;--tb-my:${m.y}%;--tb-mw:${m.w}%;--tb-mh:${m.h}%;--tb-halign:${dHAlign};--tb-mhalign:${mHAlign};--phrase-scale:${dScale};--phrase-mscale:${mScale};--tb-color:${color};`;
        phraseHtml = `
          <div class="hero-custom-textbox v-${dVAlign} mv-${mVAlign}" style="${styleVars}">
            <h1 class="hero-custom-phrase font-${font}${tb.bold ? ' is-bold' : ''}">${s.phrase}</h1>
          </div>`;
      } else if (s.phrase) {
        phraseHtml = `
          <div class="container hero-slide-content">
            <h1 class="hero-carousel-phrase">${s.phrase}</h1>
          </div>`;
      }

      return `
    <div class="hero-slide hero-phrase-pos--${pos} ${s.media_type === 'video' ? 'hero-slide--video' : ''} ${idx === 0 ? 'active' : ''}" data-slide="${idx}">
      ${mediaHtml}
      ${phraseHtml}
    </div>`;
    })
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

  setupHeroVideoAspectHandling();
  activateHeroSlidePlayback();
}

window.goToHeroSlide = function (idx) {
  const slides = document.querySelectorAll('.hero-slide');
  const dots = document.querySelectorAll('.carousel-dot');
  if (!slides.length) return;
  carouselIndex = (idx + slides.length) % slides.length;
  slides.forEach((s, i) => s.classList.toggle('active', i === carouselIndex));
  dots.forEach((d, i) => d.classList.toggle('active', i === carouselIndex));
  activateHeroSlidePlayback();
};

// ==========================================
// 2. GALERIA DE TRABALHOS (2 FILTROS COMBINADOS)
// ==========================================
function getItemStyles(item) {
  if (Array.isArray(item.styles) && item.styles.length) {
    return item.styles.map((s) => String(s).trim()).filter(Boolean);
  }
  return String(item.style || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

function setupGalleryFilters() {
  const artistSel = document.getElementById('filter-gallery-artist');
  const styleSel = document.getElementById('filter-gallery-style');
  if (!artistSel || !styleSel) return;

  function updateFilterOptions() {
    const currentArtist = artistSel.value || '';
    const currentStyle = styleSel.value || '';
    const gallery = siteState.gallery || [];

    // Artists that have works in the currently selected style (or all artists if no style selected)
    const validArtistIds = new Set(
      gallery
        .filter((item) => !currentStyle || getItemStyles(item).some((st) => st.toLowerCase() === currentStyle.toLowerCase()))
        .map((item) => item.artist_id)
        .filter(Boolean)
    );
    const filteredArtists = currentStyle
      ? (siteState.artists || []).filter((a) => validArtistIds.has(a.id))
      : siteState.artists || [];

    artistSel.innerHTML = ['<option value="">Todos os Artistas</option>']
      .concat(filteredArtists.map((a) => `<option value="${a.id}">${a.name}</option>`))
      .join('');
    artistSel.value = filteredArtists.some((a) => a.id === currentArtist) ? currentArtist : '';

    // Styles that exist in works of the currently selected artist (or all styles if no artist selected)
    const activeArtist = artistSel.value || '';
    let styleList = [];
    if (activeArtist) {
      const styleSet = new Set();
      gallery
        .filter((item) => item.artist_id === activeArtist)
        .forEach((item) => getItemStyles(item).forEach((st) => styleSet.add(st)));
      styleList = [...styleSet].sort();
    } else {
      const stylesFromDb = (siteState.styles || []).map((s) => s.name).filter(Boolean);
      const stylesFromGallery = gallery.flatMap((g) => getItemStyles(g));
      styleList = stylesFromDb.length ? stylesFromDb : [...new Set(stylesFromGallery)].sort();
    }

    styleSel.innerHTML = ['<option value="">Todos os Estilos</option>']
      .concat(styleList.map((st) => `<option value="${st}">${st}</option>`))
      .join('');
    styleSel.value = styleList.some((st) => st.toLowerCase() === currentStyle.toLowerCase())
      ? styleList.find((st) => st.toLowerCase() === currentStyle.toLowerCase())
      : '';
  }

  updateFilterOptions();

  artistSel.addEventListener('change', () => {
    updateFilterOptions();
    renderGallery();
  });
  styleSel.addEventListener('change', () => {
    updateFilterOptions();
    renderGallery();
  });
}

function renderGallery() {
  const container = document.getElementById('gallery-grid');
  if (!container) return;

  const artistFilter = document.getElementById('filter-gallery-artist')?.value || '';
  const styleFilter = document.getElementById('filter-gallery-style')?.value || '';

  const items = (siteState.gallery || []).filter((item) => {
    const matchArtist = !artistFilter || item.artist_id === artistFilter;
    const itemStyles = Array.isArray(item.styles) && item.styles.length
      ? item.styles
      : String(item.style || '').split(',').map((s) => s.trim()).filter(Boolean);
    const matchStyle =
      !styleFilter || itemStyles.some((st) => st.toLowerCase() === styleFilter.toLowerCase());
    return matchArtist && matchStyle;
  });

  if (!items.length) {
    container.innerHTML =
      '<div style="grid-column: 1 / -1; padding: 3rem; text-align: center; border: 1px solid var(--border-subtle); color: var(--text-muted);">Sem trabalhos para a combinação selecionada.</div>';
    return;
  }

  container.innerHTML = items
    .map((item) => {
      const itemStyles = Array.isArray(item.styles) && item.styles.length
        ? item.styles
        : String(item.style || '').split(',').map((s) => s.trim()).filter(Boolean);
      const styleLabel = itemStyles.length ? itemStyles.join(' · ') : 'Tatuagem';
      return `
    <article class="work-card">
      <div class="work-media-wrap" onclick="openGalleryLightbox('${item.url}', '${item.media_type || 'image'}')">
        ${
          item.media_type === 'video'
            ? `<video src="${item.url}" poster="${item.poster_url || ''}" muted loop playsinline autoplay></video>`
            : `<img src="${item.url}" alt="${item.title || styleLabel}" loading="lazy">`
        }
      </div>
      <div class="work-meta">
        <span class="work-style-tag">${styleLabel}</span>
        ${
          item.artist_id && item.artist_name
            ? `<button type="button" class="artist-inline-link" onclick="openArtistDossiêer('${item.artist_id}')">${item.artist_name}</button>`
            : `<span style="font-size: 0.8rem; color: var(--text-muted);">Magna Carta</span>`
        }
      </div>
    </article>`;
    })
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
        <img class="${item.image ? '' : 'logo-fallback-img'}" src="${item.image || DEFAULT_LOGO_FALLBACK}" alt="${item.title}" loading="lazy">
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
      <div class="testimonial-photo-wrap">
        <img class="${t.photo_url ? '' : 'logo-fallback-img'}" src="${t.photo_url || DEFAULT_LOGO_FALLBACK}" alt="${t.title}" loading="lazy">
      </div>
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
              artist.instagram_url && artist.instagram_url.trim()
                ? `<a href="${artist.instagram_url.trim()}" target="_blank" rel="noopener" class="btn-outline">
                    <span class="material-symbols-outlined" style="font-size: 16px;">photo_camera</span> Instagram
                   </a>`
                : ''
            }
            ${
              artist.tiktok_url && artist.tiktok_url.trim()
                ? `<a href="${artist.tiktok_url.trim()}" target="_blank" rel="noopener" class="btn-outline">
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
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeGalleryLightbox();
      closeArtistModal();
    }
  });
}

window.openGalleryLightbox = function (url, mediaType) {
  const lb = document.getElementById('gallery-lightbox');
  const body = document.getElementById('gallery-lightbox-body');
  if (!lb || !body || !url) return;
  body.innerHTML =
    mediaType === 'video'
      ? `<video src="${url}" controls autoplay loop playsinline></video>`
      : `<img src="${url}" alt="Trabalho Magna Carta Tattoo">`;
  lb.classList.add('open');
  document.body.style.overflow = 'hidden';
};

window.closeGalleryLightbox = function () {
  const lb = document.getElementById('gallery-lightbox');
  const body = document.getElementById('gallery-lightbox-body');
  if (lb) lb.classList.remove('open');
  if (body) body.innerHTML = '';
  document.body.style.overflow = '';
};

function setupQuoteForm() {
  const form = document.getElementById('quote-form');
  const alertEl = document.getElementById('form-success-alert');
  const fileInput = document.getElementById('quote-images-input');
  const previewWrap = document.getElementById('quote-images-preview');
  if (!form) return;

  let selectedFiles = [];

  function renderQuoteImagePreviews() {
    if (!previewWrap) return;
    previewWrap.innerHTML = '';
    selectedFiles.forEach((file, idx) => {
      const url = URL.createObjectURL(file);
      const thumb = document.createElement('div');
      thumb.className = 'quote-img-thumb';
      thumb.innerHTML = `<img src="${url}" alt="Referência ${idx + 1}"><button type="button" class="quote-img-remove" aria-label="Remover">×</button>`;
      thumb.querySelector('.quote-img-remove').addEventListener('click', () => {
        URL.revokeObjectURL(url);
        selectedFiles.splice(idx, 1);
        renderQuoteImagePreviews();
      });
      previewWrap.appendChild(thumb);
    });
  }

  if (fileInput) {
    fileInput.addEventListener('change', (e) => {
      const incoming = Array.from(e.target.files || []).filter((f) => /^image\//.test(f.type));
      if (selectedFiles.length + incoming.length > 5) {
        alert('Podes anexar no máximo 5 imagens de referência.');
      }
      selectedFiles = selectedFiles.concat(incoming).slice(0, 5);
      fileInput.value = '';
      renderQuoteImagePreviews();
    });
  }

  const consentEl = document.getElementById('quote-consent');
  const submitBtnInit = document.getElementById('quote-submit-btn') || form.querySelector('button[type="submit"]');
  if (submitBtnInit && consentEl) {
    submitBtnInit.disabled = !consentEl.checked;
    consentEl.addEventListener('change', () => {
      submitBtnInit.disabled = !consentEl.checked;
    });
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (consentEl && !consentEl.checked) {
      alert('Por favor confirma que pretendes ser contactado(a) para avaliação e agendamento.');
      return;
    }

    const submitBtn = submitBtnInit;
    const origText = submitBtn ? submitBtn.innerHTML : '';
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerHTML = 'A enviar pedido...';
    }

    const select = document.getElementById('quote-artist-select');
    const artistId = select ? select.value : '';
    const artistObj = siteState.artists.find((a) => a.id === artistId);

    const fd = new FormData();
    fd.append('name', form.querySelector('input[type="text"]')?.value || '');
    fd.append('email', form.querySelector('input[type="email"]')?.value || '');
    fd.append('phone', form.querySelector('input[type="tel"]')?.value || '');
    fd.append('artist_id', artistId);
    fd.append('artist_name', artistObj ? artistObj.name : 'Sem preferência');
    fd.append('contact_preference', document.getElementById('quote-contact-pref')?.value || 'whatsapp');
    fd.append('body_location', document.getElementById('quote-body-location')?.value || form.querySelectorAll('input[type="text"]')[1]?.value || '');
    fd.append('description', document.getElementById('quote-description')?.value || form.querySelector('textarea')?.value || '');
    fd.append('consent_accepted', '1');
    selectedFiles.slice(0, 5).forEach((file) => fd.append('images', file));

    try {
      const res = await fetch('/api/quotes', {
        method: 'POST',
        body: fd
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Erro ao enviar pedido.');
      }
      if (alertEl) alertEl.style.display = 'block';
      form.reset();
      selectedFiles = [];
      renderQuoteImagePreviews();
    } catch (err) {
      if (err && err.message && err.message !== 'Failed to fetch') {
        alert(err.message);
      } else {
        if (alertEl) alertEl.style.display = 'block';
        form.reset();
        selectedFiles = [];
        renderQuoteImagePreviews();
      }
    } finally {
      if (submitBtn) {
        submitBtn.innerHTML = origText || 'Enviar Pedido de Orçamento';
        submitBtn.disabled = consentEl ? !consentEl.checked : false;
      }
    }
  });
}
