let adminData = {
  artists: [],
  media: [],
  carousel: [],
  styles: [],
  highlights: [],
  testimonials: [],
  quotes: [],
  settings: {}
};
let activeQuoteFilter = 'all';

const TAB_TITLES = {
  quotes: 'Pedidos de Orçamento',
  carousel: 'Carrossel Inicial',
  media: 'Biblioteca de Imagens & Vídeos',
  styles: 'Estilos de Tatuagem',
  artists: 'Artistas & Fichas',
  guests: 'Guest Artists & Visibilidade',
  testimonials: 'Testemunhos de Clientes',
  settings: 'Definições Gerais'
};

document.addEventListener('DOMContentLoaded', async () => {
  setupNavigation();
  setupForms();
  await checkAuth();
});

async function api(url, opts = {}) {
  const res = await fetch(url, {
    headers: opts.body instanceof FormData ? {} : { 'Content-Type': 'application/json' },
    ...opts
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Erro no servidor');
  return data;
}

function showToast(msg = 'Guardado com sucesso') {
  const el = document.getElementById('admin-toast');
  if (!el) return;
  el.textContent = msg;
  el.style.display = 'block';
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => {
    el.style.display = 'none';
  }, 2600);
}

async function uploadFile(file) {
  const fd = new FormData();
  fd.append('file', file);
  return api('/api/admin/upload', { method: 'POST', body: fd });
}

async function checkAuth() {
  try {
    await api('/api/admin/me');
    document.getElementById('admin-login-screen').style.display = 'none';
    document.getElementById('admin-app').style.display = 'grid';
    await loadOverview();
  } catch {
    document.getElementById('admin-login-screen').style.display = 'flex';
    document.getElementById('admin-app').style.display = 'none';
  }
}

async function loadOverview() {
  adminData = await api('/api/admin/overview');
  populateArtistSelects();
  populateStyleSelects();
  renderQuotes();
  renderCarousel();
  renderMedia();
  renderStyles();
  renderArtists();
  renderGuests();
  renderTestimonials();
  renderSettings();
}

function setupNavigation() {
  const sidebar = document.getElementById('admin-sidebar');
  const mobileBtn = document.getElementById('admin-mobile-nav-btn');
  if (mobileBtn && sidebar) {
    mobileBtn.addEventListener('click', () => sidebar.classList.toggle('open'));
  }

  document.querySelectorAll('.admin-nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.tab;
      document.querySelectorAll('.admin-nav-btn').forEach((b) => b.classList.remove('active'));
      document.querySelectorAll('.admin-tab').forEach((t) => t.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(`tab-${tab}`).classList.add('active');
      document.getElementById('admin-page-title').textContent = TAB_TITLES[tab] || tab;
      if (sidebar) sidebar.classList.remove('open');
    });
  });

  document.querySelectorAll('.filter-pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      document.querySelectorAll('.filter-pill').forEach((p) => p.classList.remove('active'));
      pill.classList.add('active');
      activeQuoteFilter = pill.dataset.qstatus;
      renderQuotes();
    });
  });

  document.getElementById('admin-logout-btn').addEventListener('click', async () => {
    await api('/api/admin/logout', { method: 'POST' });
    location.reload();
  });
}

function setupForms() {
  // Login
  document.getElementById('admin-login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = document.getElementById('login-error');
    errEl.style.display = 'none';
    try {
      await api('/api/admin/login', {
        method: 'POST',
        body: JSON.stringify({
          username: document.getElementById('login-username').value,
          password: document.getElementById('login-password').value
        })
      });
      await checkAuth();
    } catch (err) {
      errEl.textContent = err.message;
      errEl.style.display = 'block';
    }
  });

  // Carousel file upload & form
  document.getElementById('carousel-file-input').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const res = await uploadFile(file);
      document.getElementById('carousel-url').value = res.url;
      document.getElementById('carousel-url').dataset.mediaType = res.media_type;
      showToast('Ficheiro carregado');
    } catch (err) {
      alert(err.message);
    }
  });

  document.getElementById('carousel-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('carousel-id').value;
    const urlInput = document.getElementById('carousel-url');
    const url = urlInput.value.trim();
    const isVideo = urlInput.dataset.mediaType === 'video' || /\.(mp4|webm)(\?|$)/i.test(url);
    const payload = {
      url,
      media_type: isVideo ? 'video' : 'image',
      phrase: document.getElementById('carousel-phrase').value.trim(),
      active: document.getElementById('carousel-active').checked
    };
    if (id) {
      await api(`/api/admin/carousel/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
    } else {
      await api('/api/admin/carousel', { method: 'POST', body: JSON.stringify(payload) });
    }
    resetCarouselForm();
    showToast('Slide do carrossel guardado');
    await loadOverview();
  });

  document.getElementById('carousel-reset-btn').addEventListener('click', resetCarouselForm);

  // Styles form
  document.getElementById('style-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('style-id').value;
    const payload = {
      name: document.getElementById('style-name').value.trim(),
      active: document.getElementById('style-active').checked
    };
    try {
      if (id) {
        await api(`/api/admin/styles/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
      } else {
        await api('/api/admin/styles', { method: 'POST', body: JSON.stringify(payload) });
      }
      resetStyleForm();
      showToast('Estilo guardado');
      await loadOverview();
    } catch (err) {
      alert(err.message);
    }
  });

  document.getElementById('style-reset-btn').addEventListener('click', resetStyleForm);

  // Highlight / Guest image upload & form
  document.getElementById('hl-image-upload').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const res = await uploadFile(file);
    document.getElementById('hl-image').value = res.url;
    showToast('Foto carregada');
  });

  document.getElementById('highlight-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('hl-id').value;
    const payload = {
      title: document.getElementById('hl-title').value.trim(),
      badge: document.getElementById('hl-badge').value.trim() || 'Guest Artist Convidado',
      dates: document.getElementById('hl-dates').value.trim(),
      slots_left: document.getElementById('hl-slots').value.trim(),
      image: document.getElementById('hl-image').value.trim(),
      description: document.getElementById('hl-description').value.trim(),
      active: document.getElementById('hl-active').checked
    };
    if (id) {
      await api(`/api/admin/highlights/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
    } else {
      await api('/api/admin/highlights', { method: 'POST', body: JSON.stringify(payload) });
    }
    resetHighlightForm();
    showToast('Guest Artist guardado');
    await loadOverview();
  });

  document.getElementById('hl-reset-btn').addEventListener('click', resetHighlightForm);

  // Media file upload helper
  document.getElementById('media-file-input').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const res = await uploadFile(file);
      document.getElementById('media-url').value = res.url;
      document.getElementById('media-url').dataset.mediaType = res.media_type;
      updateMediaPreview(res.url, res.media_type);
      showToast('Ficheiro carregado');
    } catch (err) {
      alert(err.message);
    }
  });

  document.getElementById('media-url').addEventListener('input', (e) => {
    const url = e.target.value.trim();
    const isVideo = /\.(mp4|webm)(\?|$)/i.test(url);
    updateMediaPreview(url, isVideo ? 'video' : 'image');
  });

  document.getElementById('artist-hero-upload').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const res = await uploadFile(file);
    document.getElementById('artist-hero-photo').value = res.url;
    showToast('Foto de topo carregada');
  });

  document.getElementById('artist-portrait-upload').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const res = await uploadFile(file);
    document.getElementById('artist-portrait-photo').value = res.url;
    showToast('Foto de retrato carregada');
  });

  document.getElementById('test-photo-upload').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const res = await uploadFile(file);
    document.getElementById('test-photo').value = res.url;
    showToast('Foto do testemunho carregada');
  });

  document.getElementById('set-about-photo-upload').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const res = await uploadFile(file);
    document.getElementById('set-about-photo').value = res.url;
    showToast('Foto da equipa carregada');
  });

  // Media form submit
  document.getElementById('media-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('media-id').value;
    const urlInput = document.getElementById('media-url');
    const url = urlInput.value.trim();
    const isVideo = urlInput.dataset.mediaType === 'video' || /\.(mp4|webm)(\?|$)/i.test(url);

    const selectedStyles = Array.from(
      document.querySelectorAll('#media-styles-boxes input[type="checkbox"]:checked')
    ).map((cb) => cb.value);

    const payload = {
      url,
      media_type: isVideo ? 'video' : 'image',
      artist_id: document.getElementById('media-artist').value,
      styles: selectedStyles,
      style: selectedStyles.join(', '),
      title_phrase: document.getElementById('media-phrase').value.trim(),
      show_carousel: false,
      show_gallery: document.getElementById('media-show-gallery').checked,
      show_artist_profile: document.getElementById('media-show-artist').checked,
      active: document.getElementById('media-active').checked
    };

    if (id) {
      await api(`/api/admin/media/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
    } else {
      await api('/api/admin/media', { method: 'POST', body: JSON.stringify(payload) });
    }
    resetMediaForm();
    showToast('Imagem guardada na biblioteca');
    await loadOverview();
  });

  document.getElementById('media-reset-btn').addEventListener('click', resetMediaForm);

  // Artist form submit
  document.getElementById('artist-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('artist-id').value;
    const specs = Array.from(document.querySelectorAll('#artist-specialties-boxes input[type="checkbox"]:checked')).map(
      (cb) => cb.value
    );

    const payload = {
      name: document.getElementById('artist-name').value.trim(),
      started_year: document.getElementById('artist-year').value.trim(),
      role_type: document.getElementById('artist-role-type').value,
      availability: document.getElementById('artist-availability').value,
      hero_photo: document.getElementById('artist-hero-photo').value.trim(),
      portrait_photo: document.getElementById('artist-portrait-photo').value.trim(),
      instagram_url: document.getElementById('artist-instagram-url').value.trim(),
      tiktok_url: document.getElementById('artist-tiktok-url').value.trim(),
      specialties: specs,
      bio: document.getElementById('artist-bio').value.trim()
    };

    if (id) {
      await api(`/api/admin/artists/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
    } else {
      await api('/api/admin/artists', { method: 'POST', body: JSON.stringify(payload) });
    }
    resetArtistForm();
    showToast('Ficha de artista guardada');
    await loadOverview();
  });

  document.getElementById('artist-reset-btn').addEventListener('click', resetArtistForm);

  // Guest global switch
  document.getElementById('toggle-guest-section').addEventListener('change', async (e) => {
    await api('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify({ guest_section_active: e.target.checked })
    });
    showToast(e.target.checked ? 'Guest Artists activado' : 'Guest Artists ocultado');
  });

  // Google Maps Reviews Sync
  document.getElementById('sync-google-reviews-btn').addEventListener('click', async () => {
    const btn = document.getElementById('sync-google-reviews-btn');
    const statusEl = document.getElementById('google-sync-status');
    const origHtml = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = '<span>A sincronizar...</span>';
    try {
      const res = await api('/api/admin/google-reviews/sync', { method: 'POST' });
      const msg = `Sincronizado! ${res.imported} nova(s) avaliação(ões) importada(s) de ${res.totalFound} encontradas no Google${res.rating ? ` (Média: ${res.rating} ★ / ${res.userRatingCount} avaliações)` : ''}.`;
      if (statusEl) statusEl.textContent = msg;
      showToast('Reviews do Google atualizadas');
      await loadOverview();
    } catch (err) {
      if (statusEl) statusEl.textContent = err.message;
      alert(err.message);
    } finally {
      btn.disabled = false;
      btn.innerHTML = origHtml;
    }
  });

  // Testimonial form
  document.getElementById('testimonial-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('test-id').value;
    const payload = {
      title: document.getElementById('test-title').value.trim(),
      author: document.getElementById('test-author').value.trim(),
      style: document.getElementById('test-style').value.trim(),
      artist_id: document.getElementById('test-artist').value,
      photo_url: document.getElementById('test-photo').value.trim(),
      text: document.getElementById('test-text').value.trim()
    };

    if (id) {
      await api(`/api/admin/testimonials/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
    } else {
      await api('/api/admin/testimonials', { method: 'POST', body: JSON.stringify(payload) });
    }
    resetTestimonialForm();
    showToast('Testemunho guardado');
    await loadOverview();
  });

  document.getElementById('test-reset-btn').addEventListener('click', resetTestimonialForm);

  // Settings form
  document.getElementById('settings-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      whatsapp_number: document.getElementById('set-whatsapp').value.trim(),
      preview_password: document.getElementById('set-preview-pass').value.trim(),
      preview_gate_active: document.getElementById('set-preview-active').checked,
      about_text: document.getElementById('set-about-text').value.trim(),
      about_photo: document.getElementById('set-about-photo').value.trim(),
      google_places_api_key: document.getElementById('set-google-api-key').value.trim(),
      google_place_id: document.getElementById('set-google-place-id').value.trim(),
      new_admin_password: document.getElementById('set-admin-pass').value.trim()
    };
    await api('/api/admin/settings', { method: 'PUT', body: JSON.stringify(payload) });
    document.getElementById('set-admin-pass').value = '';
    showToast('Definições guardadas');
  });
}

function populateArtistSelects() {
  const opts = ['<option value="">— Geral / Estúdio —</option>']
    .concat(adminData.artists.map((a) => `<option value="${a.id}">${a.name}</option>`))
    .join('');
  document.getElementById('media-artist').innerHTML = opts;
  document.getElementById('test-artist').innerHTML = opts;
}

function populateStyleSelects() {
  const activeStyles = (adminData.styles || []).filter((s) => s.active);
  const allStyles = activeStyles.length ? activeStyles : adminData.styles || [];

  const mediaBoxesWrap = document.getElementById('media-styles-boxes');
  if (mediaBoxesWrap) {
    const checked = new Set(
      Array.from(mediaBoxesWrap.querySelectorAll('input[type="checkbox"]:checked')).map((cb) => cb.value)
    );
    mediaBoxesWrap.innerHTML = allStyles
      .map(
        (s) =>
          `<label class="admin-check"><input type="checkbox" value="${s.name}" ${checked.has(s.name) ? 'checked' : ''}> ${s.name}</label>`
      )
      .join('');
  }

  const testSel = document.getElementById('test-style');
  if (testSel) {
    const prev = testSel.value;
    testSel.innerHTML = ['<option value="">— Selecionar Estilo —</option>']
      .concat(allStyles.map((s) => `<option value="${s.name}">${s.name}</option>`))
      .join('');
    if (prev) testSel.value = prev;
  }

  const boxesWrap = document.getElementById('artist-specialties-boxes');
  if (boxesWrap) {
    const checked = new Set(
      Array.from(boxesWrap.querySelectorAll('input[type="checkbox"]:checked')).map((cb) => cb.value)
    );
    boxesWrap.innerHTML = allStyles
      .map(
        (s) =>
          `<label class="admin-check"><input type="checkbox" value="${s.name}" ${checked.has(s.name) ? 'checked' : ''}> ${s.name}</label>`
      )
      .join('');
  }
}

function renderQuotes() {
  const newCount = adminData.quotes.filter((q) => q.status === 'new').length;
  document.getElementById('badge-quotes').textContent = newCount;

  const list = adminData.quotes.filter((q) => activeQuoteFilter === 'all' || q.status === activeQuoteFilter);
  const el = document.getElementById('quotes-list');
  if (!list.length) {
    el.innerHTML = '<div class="admin-panel"><p>Sem pedidos de orçamento nesta categoria.</p></div>';
    return;
  }

  el.innerHTML = list
    .map(
      (q) => `
    <div class="admin-item-card">
      <div style="flex: 1; min-width: 240px;">
        <div class="admin-tag-row" style="margin-bottom: 0.5rem;">
          <span class="admin-pill-tag on">${q.status.toUpperCase()}</span>
          <span class="admin-pill-tag">${q.artist_name || 'Sem preferência'}</span>
          <span class="admin-pill-tag on">Contacto: ${(q.contact_preference || 'whatsapp').toUpperCase()}</span>
          <span class="admin-pill-tag">${q.created_at}</span>
        </div>
        <h4 style="margin-bottom: 0.25rem;">${q.name} — ${q.phone}</h4>
        <p style="font-size: 0.82rem; color: var(--text-muted); margin-bottom: 0.5rem;">${q.email} • ${q.body_location || 'Zona não indicada'}</p>
        <p style="font-size: 0.9rem;">${q.description}</p>
        ${
          q.reference_images && q.reference_images.length
            ? `<div style="display: flex; flex-wrap: wrap; gap: 0.5rem; margin-top: 0.75rem;">
                ${q.reference_images
                  .map(
                    (imgUrl) =>
                      `<a href="${imgUrl}" target="_blank" rel="noopener" title="Ver imagem de referência">
                        <img src="${imgUrl}" alt="Referência" style="width: 58px; height: 58px; object-fit: cover; border: 1px solid var(--border-subtle);">
                       </a>`
                  )
                  .join('')}
               </div>`
            : ''
        }
      </div>
      <div class="admin-actions-row">
        <select class="form-control" style="width: auto; padding: 0.4rem 0.6rem; font-size: 0.78rem;" onchange="updateQuoteStatus(${q.id}, this.value)">
          <option value="new" ${q.status === 'new' ? 'selected' : ''}>Novo</option>
          <option value="reviewing" ${q.status === 'reviewing' ? 'selected' : ''}>Em Análise</option>
          <option value="scheduled" ${q.status === 'scheduled' ? 'selected' : ''}>Agendado</option>
          <option value="completed" ${q.status === 'completed' ? 'selected' : ''}>Concluído</option>
        </select>
        <button class="admin-btn-sm danger" onclick="deleteQuote(${q.id})">Apagar</button>
      </div>
    </div>`
    )
    .join('');
}

window.updateQuoteStatus = async (id, status) => {
  await api(`/api/admin/quotes/${id}`, { method: 'PUT', body: JSON.stringify({ status }) });
  showToast('Estado atualizado');
  await loadOverview();
};

window.deleteQuote = async (id) => {
  if (!confirm('Apagar este pedido de orçamento?')) return;
  await api(`/api/admin/quotes/${id}`, { method: 'DELETE' });
  await loadOverview();
};

function renderCarousel() {
  const el = document.getElementById('carousel-list');
  if (!el) return;
  if (!adminData.carousel || !adminData.carousel.length) {
    el.innerHTML = '<div class="admin-panel"><p>Sem slides no carrossel inicial.</p></div>';
    return;
  }
  el.innerHTML = adminData.carousel
    .map(
      (s) => `
    <div class="admin-media-card">
      <div class="admin-media-thumb">
        ${
          s.media_type === 'video'
            ? `<video src="${s.url}" muted playsinline loop autoplay></video>`
            : `<img src="${s.url}" alt="${s.phrase || 'Slide Carrossel'}" loading="lazy">`
        }
      </div>
      <div class="admin-media-body">
        <div class="admin-tag-row">
          <span class="admin-pill-tag ${s.active ? 'on' : ''}">${s.active ? 'Activo' : 'Inactivo'}</span>
        </div>
        <strong style="font-size: 0.9rem;">${s.phrase || 'Sem frase'}</strong>
        <div class="admin-actions-row">
          <button class="admin-btn-sm" onclick="toggleCarouselActive(${s.id}, ${s.active ? 0 : 1})">${s.active ? 'Desactivar' : 'Activar'}</button>
          <button class="admin-btn-sm" onclick="editCarousel(${s.id})">Editar</button>
          <button class="admin-btn-sm danger" onclick="deleteCarousel(${s.id})">Apagar</button>
        </div>
      </div>
    </div>`
    )
    .join('');
}

window.toggleCarouselActive = async (id, nextActive) => {
  await api(`/api/admin/carousel/${id}`, { method: 'PUT', body: JSON.stringify({ active: !!nextActive }) });
  showToast('Slide atualizado');
  await loadOverview();
};

window.editCarousel = (id) => {
  const s = adminData.carousel.find((x) => x.id === id);
  if (!s) return;
  document.getElementById('carousel-id').value = s.id;
  document.getElementById('carousel-url').value = s.url;
  document.getElementById('carousel-url').dataset.mediaType = s.media_type;
  document.getElementById('carousel-phrase').value = s.phrase || '';
  document.getElementById('carousel-active').checked = !!s.active;
  document.getElementById('carousel-reset-btn').style.display = 'inline-flex';
  window.scrollTo({ top: 0, behavior: 'smooth' });
};

window.deleteCarousel = async (id) => {
  if (!confirm('Apagar este slide do carrossel?')) return;
  await api(`/api/admin/carousel/${id}`, { method: 'DELETE' });
  await loadOverview();
};

function resetCarouselForm() {
  document.getElementById('carousel-form').reset();
  document.getElementById('carousel-id').value = '';
  document.getElementById('carousel-url').dataset.mediaType = '';
  document.getElementById('carousel-active').checked = true;
  document.getElementById('carousel-reset-btn').style.display = 'none';
}

function renderStyles() {
  const el = document.getElementById('styles-admin-list');
  if (!el) return;
  if (!adminData.styles || !adminData.styles.length) {
    el.innerHTML = '<div class="admin-panel"><p>Sem estilos registados.</p></div>';
    return;
  }
  el.innerHTML = adminData.styles
    .map(
      (st) => `
    <div class="admin-item-card">
      <div>
        <span class="admin-pill-tag ${st.active ? 'on' : ''}">${st.active ? 'Activo' : 'Inactivo'}</span>
        <strong style="margin-left: 0.6rem;">${st.name}</strong>
      </div>
      <div class="admin-actions-row">
        <button class="admin-btn-sm" onclick="toggleStyleActive(${st.id}, ${st.active ? 0 : 1})">${st.active ? 'Desactivar' : 'Activar'}</button>
        <button class="admin-btn-sm" onclick="editStyle(${st.id})">Editar</button>
        <button class="admin-btn-sm danger" onclick="deleteStyle(${st.id})">Apagar</button>
      </div>
    </div>`
    )
    .join('');
}

window.toggleStyleActive = async (id, nextActive) => {
  await api(`/api/admin/styles/${id}`, { method: 'PUT', body: JSON.stringify({ active: !!nextActive }) });
  showToast('Estilo atualizado');
  await loadOverview();
};

window.editStyle = (id) => {
  const st = adminData.styles.find((x) => x.id === id);
  if (!st) return;
  document.getElementById('style-id').value = st.id;
  document.getElementById('style-name').value = st.name;
  document.getElementById('style-active').checked = !!st.active;
  document.getElementById('style-reset-btn').style.display = 'inline-flex';
  window.scrollTo({ top: 0, behavior: 'smooth' });
};

window.deleteStyle = async (id) => {
  if (!confirm('Apagar este estilo?')) return;
  await api(`/api/admin/styles/${id}`, { method: 'DELETE' });
  await loadOverview();
};

function resetStyleForm() {
  document.getElementById('style-form').reset();
  document.getElementById('style-id').value = '';
  document.getElementById('style-active').checked = true;
  document.getElementById('style-reset-btn').style.display = 'none';
}

function renderMedia() {
  const artistMap = new Map(adminData.artists.map((a) => [a.id, a.name]));
  const el = document.getElementById('media-list');
  el.innerHTML = adminData.media
    .map(
      (m) => `
    <div class="admin-media-card">
      <div class="admin-media-thumb">
        ${
          m.media_type === 'video'
            ? `<video src="${m.url}" muted playsinline loop autoplay></video>`
            : `<img src="${m.url}" alt="${m.title_phrase || m.style}" loading="lazy">`
        }
      </div>
      <div class="admin-media-body">
        <div class="admin-tag-row">
          <span class="admin-pill-tag ${m.active ? 'on' : ''}">${m.active ? 'Activo' : 'Inactivo'}</span>
          ${m.show_gallery ? '<span class="admin-pill-tag">Galeria</span>' : ''}
          ${m.show_artist_profile ? '<span class="admin-pill-tag">Ficha</span>' : ''}
        </div>
        <strong style="font-size: 0.9rem;">${m.title_phrase || 'Sem frase/título'}</strong>
        <span style="font-size: 0.78rem; color: var(--text-muted);">${artistMap.get(m.artist_id) || 'Estúdio'} • ${(m.styles && m.styles.length ? m.styles.join(', ') : m.style) || 'Geral'}</span>
        <div class="admin-actions-row">
          <button class="admin-btn-sm" onclick="toggleMediaActive(${m.id}, ${m.active ? 0 : 1})">${m.active ? 'Desactivar' : 'Activar'}</button>
          <button class="admin-btn-sm" onclick="editMedia(${m.id})">Editar</button>
          <button class="admin-btn-sm danger" onclick="deleteMedia(${m.id})">Apagar</button>
        </div>
      </div>
    </div>`
    )
    .join('');
}

window.toggleMediaActive = async (id, nextActive) => {
  await api(`/api/admin/media/${id}`, { method: 'PUT', body: JSON.stringify({ active: !!nextActive }) });
  showToast('Estado da imagem atualizado');
  await loadOverview();
};

function updateMediaPreview(url, mediaType = 'image') {
  const box = document.getElementById('media-preview-box');
  if (!box) return;
  const cleanUrl = String(url || '').trim();
  if (!cleanUrl) {
    box.innerHTML = 'Sem imagem';
    return;
  }
  const isVideo = mediaType === 'video' || /\.(mp4|webm)(\?|$)/i.test(cleanUrl);
  box.innerHTML = isVideo
    ? `<video src="${cleanUrl}" muted playsinline loop autoplay style="width: 100%; height: 100%; object-fit: cover;"></video>`
    : `<img src="${cleanUrl}" alt="Pré-visualização" style="width: 100%; height: 100%; object-fit: cover;">`;
}

window.editMedia = (id) => {
  const m = adminData.media.find((x) => x.id === id);
  if (!m) return;
  document.getElementById('media-id').value = m.id;
  document.getElementById('media-url').value = m.url;
  document.getElementById('media-url').dataset.mediaType = m.media_type;
  updateMediaPreview(m.url, m.media_type);
  document.getElementById('media-artist').value = m.artist_id || '';
  const selectedStyles = new Set(
    Array.isArray(m.styles) && m.styles.length
      ? m.styles
      : String(m.style || '').split(',').map((s) => s.trim()).filter(Boolean)
  );
  document.querySelectorAll('#media-styles-boxes input[type="checkbox"]').forEach((cb) => {
    cb.checked = selectedStyles.has(cb.value);
  });
  document.getElementById('media-phrase').value = m.title_phrase || '';
  document.getElementById('media-show-gallery').checked = !!m.show_gallery;
  document.getElementById('media-show-artist').checked = !!m.show_artist_profile;
  document.getElementById('media-active').checked = !!m.active;
  document.getElementById('media-reset-btn').style.display = 'inline-flex';
  window.scrollTo({ top: 0, behavior: 'smooth' });
};

window.deleteMedia = async (id) => {
  if (!confirm('Remover esta imagem da biblioteca?')) return;
  await api(`/api/admin/media/${id}`, { method: 'DELETE' });
  await loadOverview();
};

function resetMediaForm() {
  document.getElementById('media-form').reset();
  document.getElementById('media-id').value = '';
  document.getElementById('media-url').dataset.mediaType = '';
  updateMediaPreview('');
  document.querySelectorAll('#media-styles-boxes input[type="checkbox"]').forEach((cb) => {
    cb.checked = false;
  });
  document.getElementById('media-show-gallery').checked = true;
  document.getElementById('media-show-artist').checked = true;
  document.getElementById('media-active').checked = true;
  document.getElementById('media-reset-btn').style.display = 'none';
}

function renderArtists() {
  const el = document.getElementById('artists-admin-list');
  el.innerHTML = adminData.artists
    .map(
      (a) => `
    <div class="admin-item-card">
      <div style="display: flex; gap: 1rem; align-items: center;">
        <img src="${a.portrait_photo || a.hero_photo}" alt="${a.name}" style="width: 64px; height: 64px; object-fit: cover; border: 1px solid var(--border-subtle);">
        <div>
          <h4>${a.name} <span class="admin-pill-tag on">${a.role_type === 'guest' ? 'Convidado' : 'Residente'}</span> <span class="admin-pill-tag">${a.availability === 'available' ? 'Disponível' : 'Indisponível'}</span></h4>
          <p style="font-size: 0.82rem; color: var(--text-muted);">A tatuar desde ${a.started_year || '—'} • ${a.specialties.join(', ')}</p>
        </div>
      </div>
      <div class="admin-actions-row">
        <button class="admin-btn-sm" onclick="toggleArtistAvail('${a.id}', '${a.availability === 'available' ? 'unavailable' : 'available'}')">${a.availability === 'available' ? 'Marcar Indisponível' : 'Marcar Disponível'}</button>
        <button class="admin-btn-sm" onclick="editArtist('${a.id}')">Editar</button>
        <button class="admin-btn-sm danger" onclick="deleteArtist('${a.id}')">Apagar</button>
      </div>
    </div>`
    )
    .join('');
}

window.toggleArtistAvail = async (id, availability) => {
  await api(`/api/admin/artists/${id}`, { method: 'PUT', body: JSON.stringify({ availability }) });
  showToast('Disponibilidade atualizada');
  await loadOverview();
};

window.editArtist = (id) => {
  const a = adminData.artists.find((x) => x.id === id);
  if (!a) return;
  document.getElementById('artist-id').value = a.id;
  document.getElementById('artist-name').value = a.name;
  document.getElementById('artist-year').value = a.started_year || '';
  document.getElementById('artist-role-type').value = a.role_type || 'resident';
  document.getElementById('artist-availability').value = a.availability || 'available';
  document.getElementById('artist-hero-photo').value = a.hero_photo || '';
  document.getElementById('artist-portrait-photo').value = a.portrait_photo || '';
  document.getElementById('artist-instagram-url').value = a.instagram_url || '';
  document.getElementById('artist-tiktok-url').value = a.tiktok_url || '';
  const selectedSpecs = new Set(a.specialties || []);
  document.querySelectorAll('#artist-specialties-boxes input[type="checkbox"]').forEach((cb) => {
    cb.checked = selectedSpecs.has(cb.value);
  });
  document.getElementById('artist-bio').value = a.bio || '';
  document.getElementById('artist-reset-btn').style.display = 'inline-flex';
  window.scrollTo({ top: 0, behavior: 'smooth' });
};

window.deleteArtist = async (id) => {
  if (!confirm('Remover este artista?')) return;
  await api(`/api/admin/artists/${id}`, { method: 'DELETE' });
  await loadOverview();
};

function resetArtistForm() {
  document.getElementById('artist-form').reset();
  document.getElementById('artist-id').value = '';
  document.querySelectorAll('#artist-specialties-boxes input[type="checkbox"]').forEach((cb) => {
    cb.checked = false;
  });
  document.getElementById('artist-reset-btn').style.display = 'none';
}

function renderGuests() {
  document.getElementById('toggle-guest-section').checked = !!adminData.settings.guest_section_active;
  const el = document.getElementById('highlights-admin-list');
  if (!adminData.highlights.length) {
    el.innerHTML = '<div class="admin-panel"><p>Sem Guest Artists ou destaques criados.</p></div>';
    return;
  }
  el.innerHTML = adminData.highlights
    .map(
      (h) => `
    <div class="admin-item-card">
      <div style="display: flex; gap: 1rem; align-items: center;">
        ${h.image ? `<img src="${h.image}" alt="${h.title}" style="width: 64px; height: 64px; object-fit: cover; border: 1px solid var(--border-subtle);">` : ''}
        <div>
          <span class="admin-pill-tag ${h.active ? 'on' : ''}">${h.active ? 'Activo' : 'Inactivo'}</span>
          <h4 style="margin-top: 0.4rem;">${h.title}</h4>
          <p style="font-size: 0.82rem; color: var(--text-muted);">${h.dates || 'Sem datas'} • ${h.slots_left || '—'}</p>
        </div>
      </div>
      <div class="admin-actions-row">
        <button class="admin-btn-sm" onclick="toggleHighlight('${h.id}', ${h.active ? 0 : 1})">${h.active ? 'Desactivar' : 'Activar'}</button>
        <button class="admin-btn-sm" onclick="editHighlight('${h.id}')">Editar</button>
        <button class="admin-btn-sm danger" onclick="deleteHighlight('${h.id}')">Apagar</button>
      </div>
    </div>`
    )
    .join('');
}

window.toggleHighlight = async (id, active) => {
  await api(`/api/admin/highlights/${id}`, { method: 'PUT', body: JSON.stringify({ active: !!active }) });
  showToast('Estado atualizado');
  await loadOverview();
};

window.editHighlight = (id) => {
  const h = adminData.highlights.find((x) => x.id === id);
  if (!h) return;
  document.getElementById('hl-id').value = h.id;
  document.getElementById('hl-title').value = h.title || '';
  document.getElementById('hl-badge').value = h.badge || 'Guest Artist Convidado';
  document.getElementById('hl-dates').value = h.dates || '';
  document.getElementById('hl-slots').value = h.slots_left || '';
  document.getElementById('hl-image').value = h.image || '';
  document.getElementById('hl-description').value = h.description || '';
  document.getElementById('hl-active').checked = !!h.active;
  document.getElementById('hl-reset-btn').style.display = 'inline-flex';
  window.scrollTo({ top: 0, behavior: 'smooth' });
};

window.deleteHighlight = async (id) => {
  if (!confirm('Apagar este Guest Artist / destaque?')) return;
  await api(`/api/admin/highlights/${id}`, { method: 'DELETE' });
  showToast('Guest Artist apagado');
  await loadOverview();
};

function resetHighlightForm() {
  document.getElementById('highlight-form').reset();
  document.getElementById('hl-id').value = '';
  document.getElementById('hl-badge').value = 'Guest Artist Convidado';
  document.getElementById('hl-active').checked = true;
  document.getElementById('hl-reset-btn').style.display = 'none';
}

function renderTestimonials() {
  const el = document.getElementById('testimonials-admin-list');
  el.innerHTML = adminData.testimonials
    .map(
      (t) => `
    <div class="admin-item-card">
      <div style="display: flex; gap: 1rem; align-items: center;">
        ${t.photo_url ? `<img src="${t.photo_url}" alt="${t.author}" style="width: 64px; height: 64px; object-fit: cover;">` : ''}
        <div>
          <span class="admin-pill-tag ${t.active ? 'on' : ''}">${t.active ? 'Activo' : 'Inactivo'}</span>
          ${t.source === 'google' ? `<span class="admin-pill-tag on">Google ${t.rating || 5}★</span>` : ''}
          <h4 style="margin-top: 0.35rem;">${t.title} — ${t.author}</h4>
          <p style="font-size: 0.82rem; color: var(--text-secondary);">${t.text}</p>
        </div>
      </div>
      <div class="admin-actions-row">
        <button class="admin-btn-sm" onclick="toggleTestimonial(${t.id}, ${t.active ? 0 : 1})">${t.active ? 'Desactivar' : 'Activar'}</button>
        <button class="admin-btn-sm" onclick="editTestimonial(${t.id})">Editar</button>
        <button class="admin-btn-sm danger" onclick="deleteTestimonial(${t.id})">Apagar</button>
      </div>
    </div>`
    )
    .join('');
}

window.toggleTestimonial = async (id, active) => {
  await api(`/api/admin/testimonials/${id}`, { method: 'PUT', body: JSON.stringify({ active: !!active }) });
  showToast('Testemunho atualizado');
  await loadOverview();
};

window.editTestimonial = (id) => {
  const t = adminData.testimonials.find((x) => x.id === id);
  if (!t) return;
  document.getElementById('test-id').value = t.id;
  document.getElementById('test-title').value = t.title;
  document.getElementById('test-author').value = t.author;
  document.getElementById('test-style').value = t.style || '';
  document.getElementById('test-artist').value = t.artist_id || '';
  document.getElementById('test-photo').value = t.photo_url || '';
  document.getElementById('test-text').value = t.text;
  document.getElementById('test-reset-btn').style.display = 'inline-flex';
  window.scrollTo({ top: 0, behavior: 'smooth' });
};

window.deleteTestimonial = async (id) => {
  if (!confirm('Apagar este testemunho?')) return;
  await api(`/api/admin/testimonials/${id}`, { method: 'DELETE' });
  await loadOverview();
};

function resetTestimonialForm() {
  document.getElementById('testimonial-form').reset();
  document.getElementById('test-id').value = '';
  document.getElementById('test-reset-btn').style.display = 'none';
}

function renderSettings() {
  document.getElementById('set-whatsapp').value = adminData.settings.whatsapp_number || '351915401955';
  document.getElementById('set-preview-pass').value = adminData.settings.preview_password || 'magnacarta2026';
  document.getElementById('set-preview-active').checked = !!adminData.settings.preview_gate_active;
  document.getElementById('set-about-text').value = adminData.settings.about_text || '';
  document.getElementById('set-about-photo').value = adminData.settings.about_photo || '';
  document.getElementById('set-google-api-key').value = adminData.settings.google_places_api_key || '';
  document.getElementById('set-google-place-id').value = adminData.settings.google_place_id || '';
}
