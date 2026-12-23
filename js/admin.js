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
  tools: 'Ferramentas do Estúdio',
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

  document.getElementById('open-import-modal-btn')?.addEventListener('click', () => {
    const activeTab = document.querySelector('.admin-nav-btn.active')?.dataset.tab;
    openMediaStudio({ destination: activeTab === 'media' ? 'library' : 'carousel' });
  });

  setupMediaStudio();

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
  document.getElementById('ms-artist').innerHTML = opts;
  document.getElementById('test-artist').innerHTML = opts;
}

function populateStyleSelects() {
  const activeStyles = (adminData.styles || []).filter((s) => s.active);
  const allStyles = activeStyles.length ? activeStyles : adminData.styles || [];

  const mediaBoxesWrap = document.getElementById('ms-styles-boxes');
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
  const posLabels = {
    left: 'Frase: Esquerda',
    right: 'Frase: Direita',
    bottom: 'Frase: Em Baixo',
    top: 'Frase: Em Cima',
    custom: 'Frase: Caixa Livre'
  };
  el.innerHTML = adminData.carousel
    .map(
      (s) => `
    <div class="admin-media-card">
      <div class="admin-media-thumb">
        ${
          s.media_type === 'video'
            ? `<video src="${s.url}" muted playsinline loop preload="metadata" onmouseenter="this.play().catch(()=>{})" onmouseleave="this.pause();this.currentTime=0;"></video>`
            : `<img src="${s.url}" alt="${s.phrase || 'Slide Carrossel'}" loading="lazy">`
        }
      </div>
      <div class="admin-media-body">
        <div class="admin-tag-row">
          <span class="admin-pill-tag ${s.active ? 'on' : ''}">${s.active ? 'Carrossel: Activo' : 'Carrossel: Inactivo'}</span>
          <span class="admin-pill-tag">${posLabels[s.phrase_position] || 'Frase: Em Baixo'}</span>
          ${s.mobile_url ? '<span class="admin-pill-tag on">Telemóvel ✓</span>' : ''}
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
  openMediaStudio({ destination: 'carousel', item: s });
};

window.deleteCarousel = async (id) => {
  if (!confirm('Apagar este slide do carrossel?')) return;
  await api(`/api/admin/carousel/${id}`, { method: 'DELETE' });
  await loadOverview();
};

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
            ? `<video src="${m.url}" muted playsinline loop preload="metadata" onmouseenter="this.play().catch(()=>{})" onmouseleave="this.pause();this.currentTime=0;"></video>`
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

window.editMedia = (id) => {
  const m = adminData.media.find((x) => x.id === id);
  if (!m) return;
  openMediaStudio({ destination: 'library', item: m });
};

window.deleteMedia = async (id) => {
  if (!confirm('Remover esta imagem da biblioteca?')) return;
  await api(`/api/admin/media/${id}`, { method: 'DELETE' });
  await loadOverview();
};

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

// ==========================================
// UNIFIED MEDIA STUDIO (Import & Framing)
// ==========================================
const DEFAULT_FRAME = () => ({ offsetX: 0, offsetY: 0, zoom: 1, rotate: 0, fillMode: 'dark' });
const DEFAULT_TEXT_BOX = () => ({
  desktop: { x: 5, y: 66, w: 90, h: 24, fontSize: 100, hAlign: 'left', vAlign: 'bottom' },
  mobile: { x: 6, y: 62, w: 88, h: 26, fontSize: 100, hAlign: 'left', vAlign: 'bottom' },
  mobileCustomized: false,
  fontFamily: 'editorial',
  textColor: '#f4f3f0',
  bold: false
});

const msState = {
  open: false,
  editId: null,
  destination: 'carousel', // 'carousel' | 'library'
  device: 'desktop', // 'desktop' | 'mobile'
  mediaType: 'image', // 'image' | 'video'
  pendingFile: null,
  previewObjectUrl: '',
  sourceUrl: '',
  originalUrl: '',
  phrasePosition: 'bottom',
  mobileCustomized: false,
  desktop: DEFAULT_FRAME(),
  mobile: DEFAULT_FRAME(),
  textBox: DEFAULT_TEXT_BOX(),
  img: null,
  imgCorsOk: true,
  dragging: false,
  dragStartX: 0,
  dragStartY: 0,
  dragOriginOffX: 0,
  dragOriginOffY: 0,
  tbDrag: null
};

function getActiveTextBox(device = msState.device) {
  return device === 'mobile' ? msState.textBox.mobile : msState.textBox.desktop;
}

function syncMobileTextBoxFromDesktop() {
  if (msState.textBox.mobileCustomized) return;
  const d = msState.textBox.desktop;
  msState.textBox.mobile = {
    x: Math.max(2, Math.min(96 - Math.min(88, Math.max(40, d.w)), d.x)),
    y: d.y,
    w: Math.min(92, Math.max(48, d.w)),
    h: Math.min(60, Math.max(18, d.h)),
    fontSize: d.fontSize ?? 100,
    hAlign: d.hAlign || 'left',
    vAlign: d.vAlign || 'bottom'
  };
}

function applyTextBoxPreset(pos) {
  msState.phrasePosition = pos;
  const presets = {
    left:   { desktop: { x: 5, y: 20, w: 46, h: 58 }, mobile: { x: 6, y: 28, w: 88, h: 44 }, hAlign: 'left',  vAlign: 'center' },
    right:  { desktop: { x: 49, y: 20, w: 46, h: 58 }, mobile: { x: 6, y: 28, w: 88, h: 44 }, hAlign: 'right', vAlign: 'center' },
    top:    { desktop: { x: 5, y: 7,  w: 90, h: 24 }, mobile: { x: 6, y: 8,  w: 88, h: 24 }, hAlign: 'left',  vAlign: 'top' },
    bottom: { desktop: { x: 5, y: 66, w: 90, h: 24 }, mobile: { x: 6, y: 62, w: 88, h: 26 }, hAlign: 'left',  vAlign: 'bottom' }
  };
  const p = presets[pos] || presets.bottom;
  if (msState.device === 'mobile') {
    msState.textBox.mobile = {
      ...msState.textBox.mobile,
      ...p.mobile,
      hAlign: p.hAlign,
      vAlign: p.vAlign
    };
    msState.textBox.mobileCustomized = true;
  } else {
    msState.textBox.desktop = {
      ...msState.textBox.desktop,
      ...p.desktop,
      hAlign: p.hAlign,
      vAlign: p.vAlign
    };
    if (!msState.textBox.mobileCustomized) {
      msState.textBox.mobile = {
        ...msState.textBox.mobile,
        ...p.mobile,
        hAlign: p.hAlign,
        vAlign: p.vAlign
      };
    }
  }
}

function getMsProfile(device = msState.device) {
  return device === 'mobile' ? msState.mobile : msState.desktop;
}

function syncMobileFromDesktop() {
  if (msState.mobileCustomized) return;
  msState.mobile = {
    offsetX: msState.desktop.offsetX * 0.6,
    offsetY: msState.desktop.offsetY,
    zoom: 1,
    rotate: msState.desktop.rotate,
    fillMode: msState.desktop.fillMode
  };
}

function setupMediaStudio() {
  const modal = document.getElementById('media-studio-modal');
  if (!modal) return;

  document.getElementById('ms-close-btn').addEventListener('click', closeMediaStudio);
  document.getElementById('ms-cancel-btn').addEventListener('click', closeMediaStudio);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeMediaStudio();
  });

  // Destination switch (Carousel vs Library)
  document.querySelectorAll('#ms-dest-switch .ms-seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      msState.destination = btn.dataset.dest;
      updateMsDestinationUI();
    });
  });

  // Device tabs (Desktop 16:9 vs Mobile 4:5)
  document.querySelectorAll('.ms-device-tabs .ms-tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      msState.device = btn.dataset.device;
      updateMsControlsUI();
      renderMsCanvas();
    });
  });

  document.getElementById('ms-reset-mobile-btn').addEventListener('click', () => {
    msState.mobileCustomized = false;
    syncMobileFromDesktop();
    updateMsControlsUI();
    renderMsCanvas();
  });

  // File input
  document.getElementById('ms-file-input').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (msState.previewObjectUrl) {
      URL.revokeObjectURL(msState.previewObjectUrl);
    }
    msState.pendingFile = file;
    msState.previewObjectUrl = URL.createObjectURL(file);
    msState.originalUrl = '';
    const isVideo = /^video\//.test(file.type || '') || /\.(mp4|webm)$/i.test(file.name);
    msState.mediaType = isVideo ? 'video' : 'image';
    document.getElementById('ms-url-input').value = file.name;
    loadMsMediaSource(msState.previewObjectUrl, msState.mediaType);
  });

  // URL input
  document.getElementById('ms-url-input').addEventListener('input', (e) => {
    const val = e.target.value.trim();
    if (msState.pendingFile && val === msState.pendingFile.name) return;
    msState.pendingFile = null;
    if (msState.previewObjectUrl) {
      URL.revokeObjectURL(msState.previewObjectUrl);
      msState.previewObjectUrl = '';
    }
    msState.sourceUrl = val;
    msState.originalUrl = val;
    const isVideo = /\.(mp4|webm)(\?|$)/i.test(val);
    msState.mediaType = isVideo ? 'video' : 'image';
    loadMsMediaSource(val, msState.mediaType);
  });

  // Zoom & Rotate sliders
  document.getElementById('ms-zoom-range').addEventListener('input', (e) => {
    const p = getMsProfile();
    p.zoom = Number(e.target.value);
    if (msState.device === 'mobile') msState.mobileCustomized = true;
    else syncMobileFromDesktop();
    updateMsControlsUI();
    renderMsCanvas();
  });

  document.getElementById('ms-rotate-range').addEventListener('input', (e) => {
    const p = getMsProfile();
    p.rotate = Number(e.target.value);
    if (msState.device === 'mobile') msState.mobileCustomized = true;
    else syncMobileFromDesktop();
    updateMsControlsUI();
    renderMsCanvas();
  });

  document.querySelectorAll('[data-rot]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const p = getMsProfile();
      p.rotate = Number(btn.dataset.rot);
      if (msState.device === 'mobile') msState.mobileCustomized = true;
      else syncMobileFromDesktop();
      updateMsControlsUI();
      renderMsCanvas();
    });
  });

  // Quick fit buttons
  document.getElementById('ms-fit-contain').addEventListener('click', () => applyQuickFit('contain'));
  document.getElementById('ms-fit-cover').addEventListener('click', () => applyQuickFit('cover'));

  // Fill mode buttons
  document.querySelectorAll('#ms-fill-mode-row [data-fill]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const p = getMsProfile();
      p.fillMode = btn.dataset.fill;
      if (msState.device === 'mobile') msState.mobileCustomized = true;
      else syncMobileFromDesktop();
      updateMsControlsUI();
      renderMsCanvas();
    });
  });

  // Phrase position presets
  document.querySelectorAll('#ms-phrase-pos-grid [data-pos]').forEach((btn) => {
    btn.addEventListener('click', () => {
      applyTextBoxPreset(btn.dataset.pos);
      updateMsControlsUI();
      renderMsTextOverlay();
    });
  });

  // Horizontal alignment
  document.querySelectorAll('#ms-halign-row [data-halign]').forEach((btn) => {
    btn.addEventListener('click', () => {
      getActiveTextBox().hAlign = btn.dataset.halign;
      if (msState.device === 'mobile') msState.textBox.mobileCustomized = true;
      else syncMobileTextBoxFromDesktop();
      updateMsControlsUI();
      renderMsTextOverlay();
    });
  });

  // Vertical alignment
  document.querySelectorAll('#ms-valign-row [data-valign]').forEach((btn) => {
    btn.addEventListener('click', () => {
      getActiveTextBox().vAlign = btn.dataset.valign;
      if (msState.device === 'mobile') msState.textBox.mobileCustomized = true;
      else syncMobileTextBoxFromDesktop();
      updateMsControlsUI();
      renderMsTextOverlay();
    });
  });

  // Font family & size
  document.getElementById('ms-font-family').addEventListener('change', (e) => {
    msState.textBox.fontFamily = e.target.value;
    renderMsTextOverlay();
  });

  document.getElementById('ms-font-size-range').addEventListener('input', (e) => {
    const val = Number(e.target.value) || 100;
    getActiveTextBox().fontSize = val;
    if (msState.device === 'mobile') msState.textBox.mobileCustomized = true;
    else syncMobileTextBoxFromDesktop();
    document.getElementById('ms-font-size-val').textContent = `${val}%`;
    renderMsTextOverlay();
  });

  document.getElementById('ms-font-bold-btn').addEventListener('click', () => {
    msState.textBox.bold = !msState.textBox.bold;
    updateMsControlsUI();
    renderMsTextOverlay();
  });

  // Text color swatches + native picker
  document.querySelectorAll('#ms-color-swatches .ms-color-swatch').forEach((btn) => {
    btn.addEventListener('click', () => {
      msState.textBox.textColor = btn.dataset.color;
      updateMsControlsUI();
      renderMsTextOverlay();
    });
  });

  document.getElementById('ms-text-color').addEventListener('input', (e) => {
    msState.textBox.textColor = e.target.value;
    updateMsControlsUI();
    renderMsTextOverlay();
  });

  document.getElementById('ms-carousel-phrase').addEventListener('input', () => renderMsTextOverlay());

  // WYSIWYG Text Box Drag & Resize
  const textBoxEl = document.getElementById('ms-text-box');
  if (textBoxEl) {
    textBoxEl.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      const frameEl = textBoxEl.closest('.ms-wysiwyg-frame');
      if (!frameEl) return;
      const rect = frameEl.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const handleEl = e.target.closest('.ms-tb-handle');
      const tb = getActiveTextBox();
      msState.tbDrag = {
        mode: handleEl ? handleEl.dataset.handle : 'move',
        startX: e.clientX,
        startY: e.clientY,
        rectW: rect.width,
        rectH: rect.height,
        orig: { ...tb }
      };
      textBoxEl.setPointerCapture(e.pointerId);
    });

    textBoxEl.addEventListener('pointermove', (e) => {
      if (!msState.tbDrag) return;
      e.stopPropagation();
      const d = msState.tbDrag;
      const dxPct = ((e.clientX - d.startX) / d.rectW) * 100;
      const dyPct = ((e.clientY - d.startY) / d.rectH) * 100;
      const tb = getActiveTextBox();
      const minW = 18;
      const minH = 10;
      const safeX = 3;
      const safeY = 4;
      const maxRight = 100 - safeX;
      const maxBottom = 100 - safeY;

      if (d.mode === 'move') {
        tb.x = Math.max(safeX, Math.min(maxRight - tb.w, Number((d.orig.x + dxPct).toFixed(1))));
        tb.y = Math.max(safeY, Math.min(maxBottom - tb.h, Number((d.orig.y + dyPct).toFixed(1))));
      } else {
        let { x, y, w, h } = d.orig;
        if (d.mode.includes('e')) {
          w = Math.max(minW, Math.min(maxRight - x, w + dxPct));
        }
        if (d.mode.includes('s')) {
          h = Math.max(minH, Math.min(maxBottom - y, h + dyPct));
        }
        if (d.mode.includes('w')) {
          const maxLeft = x + w - minW;
          const nextX = Math.max(safeX, Math.min(maxLeft, x + dxPct));
          w = w + (x - nextX);
          x = nextX;
        }
        if (d.mode.includes('n')) {
          const maxTop = y + h - minH;
          const nextY = Math.max(safeY, Math.min(maxTop, y + dyPct));
          h = h + (y - nextY);
          y = nextY;
        }
        tb.x = Number(x.toFixed(1));
        tb.y = Number(y.toFixed(1));
        tb.w = Number(w.toFixed(1));
        tb.h = Number(h.toFixed(1));
      }

      msState.phrasePosition = 'custom';
      if (msState.device === 'mobile') msState.textBox.mobileCustomized = true;
      else syncMobileTextBoxFromDesktop();
      updateMsControlsUI();
      renderMsTextOverlay();
    });

    const endTbDrag = () => { msState.tbDrag = null; };
    textBoxEl.addEventListener('pointerup', endTbDrag);
    textBoxEl.addEventListener('pointercancel', endTbDrag);
  }

  // Canvas pan + wheel zoom
  const stage = document.getElementById('ms-canvas-stage');
  stage.addEventListener('pointerdown', (e) => {
    if (!msState.img) return;
    msState.dragging = true;
    msState.dragStartX = e.clientX;
    msState.dragStartY = e.clientY;
    const p = getMsProfile();
    msState.dragOriginOffX = p.offsetX;
    msState.dragOriginOffY = p.offsetY;
    stage.setPointerCapture(e.pointerId);
  });

  stage.addEventListener('pointermove', (e) => {
    if (!msState.dragging) return;
    const canvas = document.getElementById('ms-canvas');
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const p = getMsProfile();
    p.offsetX = msState.dragOriginOffX + (e.clientX - msState.dragStartX) / rect.width;
    p.offsetY = msState.dragOriginOffY + (e.clientY - msState.dragStartY) / rect.height;
    if (msState.device === 'mobile') msState.mobileCustomized = true;
    else syncMobileFromDesktop();
    renderMsCanvas();
  });

  const endDrag = () => { msState.dragging = false; };
  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);

  stage.addEventListener('wheel', (e) => {
    if (!msState.img) return;
    e.preventDefault();
    const p = getMsProfile();
    p.zoom = Math.max(0.3, Math.min(3.0, p.zoom - e.deltaY * 0.001));
    if (msState.device === 'mobile') msState.mobileCustomized = true;
    else syncMobileFromDesktop();
    updateMsControlsUI();
    renderMsCanvas();
  }, { passive: false });

  // Video metadata dimension checker
  const vidEl = document.getElementById('ms-video-preview');
  vidEl.addEventListener('loadedmetadata', () => {
    const w = vidEl.videoWidth;
    const h = vidEl.videoHeight;
    const statusEl = document.getElementById('ms-video-status');
    if (!w || !h) return;
    const ratio = w / h;
    const is169 = Math.abs(ratio - 16 / 9) <= 0.15;
    vidEl.classList.toggle('is-portrait-video', ratio < 1.25);
    statusEl.className = `ms-video-status ${is169 ? 'ok' : 'warn'}`;
    statusEl.textContent = is169
      ? `✓ Formato 16:9 (${w}×${h}) — Ideal para o Carrossel`
      : `⚠ Formato ${w}×${h} — em computador terá fundo desfocado para evitar cortes; recomenda-se 16:9 para ecrã inteiro.`;
  });

  document.getElementById('ms-save-btn').addEventListener('click', saveMediaStudio);
}

window.openMediaStudio = function ({ destination = 'carousel', item = null } = {}) {
  const modal = document.getElementById('media-studio-modal');
  if (!modal) return;

  if (msState.previewObjectUrl) {
    URL.revokeObjectURL(msState.previewObjectUrl);
    msState.previewObjectUrl = '';
  }

  msState.open = true;
  msState.editId = item ? item.id : null;
  msState.destination = destination;
  msState.device = 'desktop';
  msState.pendingFile = null;
  msState.img = null;
  msState.imgCorsOk = true;
  document.getElementById('ms-file-input').value = '';
  document.getElementById('ms-save-status').textContent = '';

  const destSwitch = document.getElementById('ms-dest-switch');
  destSwitch.style.display = item ? 'none' : 'grid';

  document.getElementById('ms-modal-title').textContent = item
    ? destination === 'carousel'
      ? 'Editar Slide do Carrossel'
      : 'Editar Item da Biblioteca'
    : 'Importar Imagem / Vídeo';

  if (item && destination === 'carousel') {
    const crop = item.crop_data && typeof item.crop_data === 'object' ? item.crop_data : {};
    msState.originalUrl = item.original_url || item.url || '';
    msState.sourceUrl = item.url || '';
    msState.mediaType = item.media_type === 'video' ? 'video' : 'image';
    msState.phrasePosition = item.phrase_position || 'bottom';
    msState.desktop = { ...DEFAULT_FRAME(), ...(crop.desktop || {}) };
    msState.mobileCustomized = Boolean(crop.mobileCustomized);
    msState.mobile = crop.mobile ? { ...DEFAULT_FRAME(), ...crop.mobile } : DEFAULT_FRAME();
    if (!msState.mobileCustomized) syncMobileFromDesktop();
    if (crop.textBox) {
      const defTb = DEFAULT_TEXT_BOX();
      const legH = crop.textBox.hAlign || 'left';
      const legV = crop.textBox.vAlign || 'bottom';
      const legSize = crop.textBox.fontSize ?? 100;
      msState.textBox = {
        ...defTb,
        ...crop.textBox,
        desktop: { ...defTb.desktop, hAlign: legH, vAlign: legV, fontSize: legSize, ...(crop.textBox.desktop || {}) },
        mobile: { ...defTb.mobile, hAlign: legH, vAlign: legV, fontSize: legSize, ...(crop.textBox.mobile || {}) }
      };
    } else {
      msState.textBox = DEFAULT_TEXT_BOX();
      applyTextBoxPreset(msState.phrasePosition);
    }

    document.getElementById('ms-url-input').value = msState.originalUrl;
    document.getElementById('ms-carousel-phrase').value = item.phrase || '';
    document.getElementById('ms-carousel-active').checked = !!item.active;
    loadMsMediaSource(msState.originalUrl, msState.mediaType);
  } else if (item && destination === 'library') {
    msState.originalUrl = item.url || '';
    msState.sourceUrl = item.url || '';
    msState.mediaType = item.media_type === 'video' ? 'video' : 'image';
    document.getElementById('ms-url-input').value = item.url || '';
    document.getElementById('ms-artist').value = item.artist_id || '';
    const selectedStyles = new Set(
      Array.isArray(item.styles) && item.styles.length
        ? item.styles
        : String(item.style || '').split(',').map((s) => s.trim()).filter(Boolean)
    );
    document.querySelectorAll('#ms-styles-boxes input[type="checkbox"]').forEach((cb) => {
      cb.checked = selectedStyles.has(cb.value);
    });
    document.getElementById('ms-lib-phrase').value = item.title_phrase || '';
    document.getElementById('ms-show-gallery').checked = !!item.show_gallery;
    document.getElementById('ms-show-artist').checked = !!item.show_artist_profile;
    document.getElementById('ms-lib-active').checked = !!item.active;
    loadMsMediaSource(item.url || '', msState.mediaType);
  } else {
    msState.originalUrl = '';
    msState.sourceUrl = '';
    msState.mediaType = 'image';
    msState.phrasePosition = 'bottom';
    msState.mobileCustomized = false;
    msState.desktop = DEFAULT_FRAME();
    msState.mobile = DEFAULT_FRAME();
    msState.textBox = DEFAULT_TEXT_BOX();

    document.getElementById('ms-url-input').value = '';
    document.getElementById('ms-carousel-phrase').value = '';
    document.getElementById('ms-carousel-active').checked = false; // Unchecked by default
    document.getElementById('ms-artist').value = '';
    document.querySelectorAll('#ms-styles-boxes input[type="checkbox"]').forEach((cb) => {
      cb.checked = false;
    });
    document.getElementById('ms-lib-phrase').value = '';
    document.getElementById('ms-show-gallery').checked = true;
    document.getElementById('ms-show-artist').checked = true;
    document.getElementById('ms-lib-active').checked = true;
    loadMsMediaSource('', 'image');
  }

  updateMsDestinationUI();
  updateMsControlsUI();
  modal.style.display = 'flex';
};

function closeMediaStudio() {
  const modal = document.getElementById('media-studio-modal');
  if (modal) modal.style.display = 'none';
  const vid = document.getElementById('ms-video-preview');
  if (vid) vid.pause();
  msState.open = false;
}

function updateMsDestinationUI() {
  const isCarousel = msState.destination === 'carousel';
  document.querySelectorAll('#ms-dest-switch .ms-seg-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.dest === msState.destination);
  });
  document.getElementById('ms-carousel-section').style.display = isCarousel ? 'block' : 'none';
  document.getElementById('ms-library-section').style.display = isCarousel ? 'none' : 'block';

  const isVideo = msState.mediaType === 'video';
  document.getElementById('ms-image-editor').style.display = isCarousel && !isVideo ? 'grid' : 'none';
  document.getElementById('ms-video-editor').style.display = isCarousel && isVideo ? 'grid' : 'none';
}

function updateMsControlsUI() {
  const p = getMsProfile();
  document.querySelectorAll('.ms-device-tabs .ms-tab-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.device === msState.device);
  });
  document.getElementById('ms-reset-mobile-btn').style.display =
    msState.device === 'mobile' && msState.mobileCustomized ? 'inline-flex' : 'none';

  document.getElementById('ms-zoom-range').value = p.zoom;
  document.getElementById('ms-zoom-val').textContent = `${Math.round(p.zoom * 100)}%`;
  document.getElementById('ms-rotate-range').value = p.rotate;
  document.getElementById('ms-rotate-val').textContent = `${p.rotate}°`;

  document.querySelectorAll('#ms-fill-mode-row [data-fill]').forEach((b) => {
    b.classList.toggle('active', b.dataset.fill === p.fillMode);
  });
  document.querySelectorAll('#ms-phrase-pos-grid [data-pos]').forEach((b) => {
    b.classList.toggle('active', b.dataset.pos === msState.phrasePosition);
  });
  const activeTb = getActiveTextBox();
  document.querySelectorAll('#ms-halign-row [data-halign]').forEach((b) => {
    b.classList.toggle('active', b.dataset.halign === (activeTb.hAlign || 'left'));
  });
  document.querySelectorAll('#ms-valign-row [data-valign]').forEach((b) => {
    b.classList.toggle('active', b.dataset.valign === (activeTb.vAlign || 'bottom'));
  });
  const fontSel = document.getElementById('ms-font-family');
  if (fontSel) fontSel.value = msState.textBox.fontFamily || 'editorial';
  const activeSize = activeTb.fontSize ?? 100;
  const fontRange = document.getElementById('ms-font-size-range');
  if (fontRange) fontRange.value = activeSize;
  const fontVal = document.getElementById('ms-font-size-val');
  if (fontVal) fontVal.textContent = `${activeSize}%`;

  const boldBtn = document.getElementById('ms-font-bold-btn');
  if (boldBtn) boldBtn.classList.toggle('active', !!msState.textBox.bold);

  const color = (msState.textBox.textColor || '#f4f3f0').toLowerCase();
  const colorPicker = document.getElementById('ms-text-color');
  if (colorPicker && /^#[0-9a-f]{6}$/i.test(color)) colorPicker.value = color;
  document.querySelectorAll('#ms-color-swatches .ms-color-swatch').forEach((b) => {
    b.classList.toggle('active', b.dataset.color.toLowerCase() === color);
  });

  renderMsTextOverlay();
}

function loadMsMediaSource(url, mediaType) {
  updateMsDestinationUI();
  const libPrev = document.getElementById('ms-lib-preview');
  const emptyStage = document.getElementById('ms-empty-stage');
  const vidEl = document.getElementById('ms-video-preview');

  if (!url) {
    msState.img = null;
    if (libPrev) libPrev.innerHTML = 'Sem imagem';
    if (emptyStage) emptyStage.style.display = 'flex';
    if (vidEl) vidEl.removeAttribute('src');
    renderMsCanvas();
    return;
  }

  if (mediaType === 'video') {
    msState.img = null;
    if (libPrev) {
      libPrev.innerHTML = `<video src="${url}" muted playsinline loop autoplay style="width:100%;height:100%;object-fit:cover;"></video>`;
    }
    if (vidEl) {
      document.getElementById('ms-video-status').className = 'ms-video-status';
      document.getElementById('ms-video-status').textContent = 'A ler dimensões do vídeo...';
      vidEl.classList.remove('is-portrait-video');
      vidEl.src = url;
    }
    return;
  }

  if (libPrev) {
    libPrev.innerHTML = `<img src="${url}" alt="Pré-visualização" style="width:100%;height:100%;object-fit:cover;">`;
  }

  const isLocalOrBlob = url.startsWith('/') || url.startsWith('blob:') || url.startsWith('data:') || url.startsWith(location.origin);
  const img = new Image();
  if (!isLocalOrBlob) {
    img.crossOrigin = 'anonymous';
  }
  img.onload = () => {
    msState.img = img;
    msState.imgCorsOk = true;
    if (emptyStage) emptyStage.style.display = 'none';
    renderMsCanvas();
  };
  img.onerror = () => {
    if (!isLocalOrBlob && img.crossOrigin) {
      // Retry without CORS for preview-only external images
      const imgNoCors = new Image();
      imgNoCors.onload = () => {
        msState.img = imgNoCors;
        msState.imgCorsOk = false;
        if (emptyStage) emptyStage.style.display = 'none';
        renderMsCanvas();
      };
      imgNoCors.src = url;
      return;
    }
    msState.img = null;
    if (emptyStage) emptyStage.style.display = 'flex';
    renderMsCanvas();
  };
  img.src = url;
}

function getTargetDimensions(device) {
  return device === 'mobile'
    ? { prevW: 360, prevH: 450, expW: 1080, expH: 1350 }
    : { prevW: 720, prevH: 405, expW: 1920, expH: 1080 };
}

function drawFramedImageToCanvas(ctx, w, h, img, profile, showOverlay = false) {
  ctx.save();
  ctx.fillStyle = '#050506';
  ctx.fillRect(0, 0, w, h);

  if (img) {
    const iw = img.naturalWidth || img.width;
    const ih = img.naturalHeight || img.height;

    if (profile.fillMode === 'blur') {
      const bgScale = Math.max((w + 80) / iw, (h + 80) / ih);
      const bw = iw * bgScale;
      const bh = ih * bgScale;
      ctx.save();
      ctx.filter = `blur(${Math.round(w * 0.032)}px) brightness(0.32) saturate(1.18)`;
      ctx.drawImage(img, (w - bw) * 0.5, (h - bh) * 0.5, bw, bh);
      ctx.restore();
    }

    const baseCover = Math.max(w / iw, h / ih);
    const scale = baseCover * profile.zoom;

    ctx.save();
    ctx.translate(w * (0.5 + profile.offsetX), h * (0.5 + profile.offsetY));
    ctx.rotate((profile.rotate * Math.PI) / 180);
    ctx.scale(scale, scale);
    ctx.drawImage(img, -iw * 0.5, -ih * 0.5, iw, ih);
    ctx.restore();
  }

  if (showOverlay) {
    const pos = msState.phrasePosition;
    const phrase = document.getElementById('ms-carousel-phrase').value.trim() || 'A sua frase aqui';

    // Adaptive scrim matching site CSS
    let grad;
    let box;
    if (pos === 'left') {
      grad = ctx.createLinearGradient(0, 0, w, 0);
      grad.addColorStop(0, 'rgba(5,5,6,0.88)');
      grad.addColorStop(0.55, 'rgba(5,5,6,0.28)');
      grad.addColorStop(1, 'rgba(5,5,6,0)');
      box = { x: w * 0.05, y: h * 0.25, bw: w * 0.44, bh: h * 0.50, align: 'left' };
    } else if (pos === 'right') {
      grad = ctx.createLinearGradient(w, 0, 0, 0);
      grad.addColorStop(0, 'rgba(5,5,6,0.88)');
      grad.addColorStop(0.55, 'rgba(5,5,6,0.28)');
      grad.addColorStop(1, 'rgba(5,5,6,0)');
      box = { x: w * 0.51, y: h * 0.25, bw: w * 0.44, bh: h * 0.50, align: 'right' };
    } else if (pos === 'top') {
      grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, 'rgba(5,5,6,0.86)');
      grad.addColorStop(0.42, 'rgba(5,5,6,0.22)');
      grad.addColorStop(1, 'rgba(5,5,6,0)');
      box = { x: w * 0.05, y: h * 0.07, bw: w * 0.90, bh: h * 0.24, align: 'left' };
    } else {
      grad = ctx.createLinearGradient(0, h, 0, 0);
      grad.addColorStop(0, 'rgba(5,5,6,0.90)');
      grad.addColorStop(0.45, 'rgba(5,5,6,0.25)');
      grad.addColorStop(1, 'rgba(5,5,6,0)');
      box = { x: w * 0.05, y: h * 0.68, bw: w * 0.90, bh: h * 0.24, align: 'left' };
    }

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Safe phrase box guide
    ctx.save();
    ctx.strokeStyle = 'rgba(200, 164, 100, 0.55)';
    ctx.setLineDash([6, 5]);
    ctx.lineWidth = 1.5;
    ctx.strokeRect(box.x, box.y, box.bw, box.bh);

    ctx.fillStyle = 'rgba(244, 243, 240, 0.92)';
    ctx.font = `400 ${Math.round(h * 0.062)}px Georgia, serif`;
    ctx.textBaseline = 'middle';
    ctx.textAlign = box.align;
    const tx = box.align === 'right' ? box.x + box.bw - 14 : box.x + 14;
    ctx.fillText(phrase, tx, box.y + box.bh * 0.5, box.bw - 28);
    ctx.restore();
  }

  ctx.restore();
}

function renderMsTextOverlay() {
  const overlay = document.getElementById('ms-text-overlay');
  const boxEl = document.getElementById('ms-text-box');
  const prevEl = document.getElementById('ms-text-preview');
  const imgFrame = document.getElementById('ms-image-wysiwyg-frame');
  const vidFrame = document.getElementById('ms-video-wysiwyg-frame');
  if (!overlay || !boxEl || !prevEl) return;

  const isMobile = msState.device === 'mobile';
  [imgFrame, vidFrame].forEach((f) => {
    if (!f) return;
    f.classList.toggle('ratio-desktop', !isMobile);
    f.classList.toggle('ratio-mobile', isMobile);
  });

  const targetFrame = msState.mediaType === 'video' ? vidFrame : imgFrame;
  if (targetFrame && overlay.parentElement !== targetFrame) {
    targetFrame.appendChild(overlay);
  }

  const tb = getActiveTextBox();
  boxEl.style.left = `${tb.x}%`;
  boxEl.style.top = `${tb.y}%`;
  boxEl.style.width = `${tb.w}%`;
  boxEl.style.height = `${tb.h}%`;
  boxEl.style.textAlign = tb.hAlign || 'left';
  boxEl.classList.remove('v-top', 'v-center', 'v-bottom');
  boxEl.classList.add(`v-${tb.vAlign || 'center'}`);

  const scale = (Number(tb.fontSize) || 100) / 100;
  prevEl.style.setProperty('--phrase-scale', String(scale));
  prevEl.style.setProperty('--tb-color', msState.textBox.textColor || '#f4f3f0');
  prevEl.className = `hero-custom-phrase font-${msState.textBox.fontFamily || 'editorial'}${msState.textBox.bold ? ' is-bold' : ''}`;
  const phraseInput = document.getElementById('ms-carousel-phrase');
  const txt = phraseInput ? phraseInput.value.trim() : '';
  prevEl.textContent = txt || 'A sua frase aqui';
  prevEl.style.opacity = txt ? '1' : '0.55';
}

function renderMsCanvas() {
  const canvas = document.getElementById('ms-canvas');
  if (!canvas) return;
  const dims = getTargetDimensions(msState.device);
  if (canvas.width !== dims.prevW || canvas.height !== dims.prevH) {
    canvas.width = dims.prevW;
    canvas.height = dims.prevH;
  }
  const ctx = canvas.getContext('2d');
  drawFramedImageToCanvas(ctx, dims.prevW, dims.prevH, msState.img, getMsProfile(), false);
  renderMsTextOverlay();
}

function applyQuickFit(mode) {
  if (!msState.img) return;
  const dims = getTargetDimensions(msState.device);
  const iw = msState.img.naturalWidth || msState.img.width;
  const ih = msState.img.naturalHeight || msState.img.height;
  const p = getMsProfile();
  p.offsetX = 0;
  p.offsetY = 0;

  if (mode === 'cover') {
    p.zoom = 1;
  } else {
    const rad = Math.abs((p.rotate * Math.PI) / 180);
    const rotW = iw * Math.abs(Math.cos(rad)) + ih * Math.abs(Math.sin(rad));
    const rotH = iw * Math.abs(Math.sin(rad)) + ih * Math.abs(Math.cos(rad));
    const baseCover = Math.max(dims.prevW / iw, dims.prevH / ih);
    const containScale = Math.min(dims.prevW / rotW, dims.prevH / rotH);
    p.zoom = Math.max(0.3, Math.min(3.0, Number((containScale / baseCover).toFixed(2))));
  }

  if (msState.device === 'mobile') msState.mobileCustomized = true;
  else syncMobileFromDesktop();
  updateMsControlsUI();
  renderMsCanvas();
}

async function renderExportBlob(device) {
  const dims = getTargetDimensions(device);
  const off = document.createElement('canvas');
  off.width = dims.expW;
  off.height = dims.expH;
  const ctx = off.getContext('2d');
  drawFramedImageToCanvas(ctx, dims.expW, dims.expH, msState.img, getMsProfile(device), false);
  return new Promise((resolve, reject) => {
    off.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Falha ao gerar imagem cortada.'))),
      'image/jpeg',
      0.92
    );
  });
}

async function saveMediaStudio() {
  const saveBtn = document.getElementById('ms-save-btn');
  const statusEl = document.getElementById('ms-save-status');
  saveBtn.disabled = true;
  statusEl.textContent = 'A processar...';

  try {
    let baseUrl = document.getElementById('ms-url-input').value.trim();
    if (!msState.pendingFile && !baseUrl) {
      throw new Error('Escolha um ficheiro ou cole um URL primeiro.');
    }

    // 1. Upload original file if selected
    if (msState.pendingFile) {
      statusEl.textContent = 'A carregar ficheiro original...';
      const upOrig = await uploadFile(msState.pendingFile);
      baseUrl = upOrig.url;
      msState.mediaType = upOrig.media_type;
      msState.originalUrl = upOrig.url;
    } else if (!msState.originalUrl) {
      msState.originalUrl = baseUrl;
    }

    if (msState.destination === 'library') {
      const selectedStyles = Array.from(
        document.querySelectorAll('#ms-styles-boxes input[type="checkbox"]:checked')
      ).map((cb) => cb.value);

      const payload = {
        url: baseUrl,
        media_type: msState.mediaType,
        artist_id: document.getElementById('ms-artist').value,
        styles: selectedStyles,
        style: selectedStyles.join(', '),
        title_phrase: document.getElementById('ms-lib-phrase').value.trim(),
        show_carousel: false,
        show_gallery: document.getElementById('ms-show-gallery').checked,
        show_artist_profile: document.getElementById('ms-show-artist').checked,
        active: document.getElementById('ms-lib-active').checked
      };

      if (msState.editId) {
        await api(`/api/admin/media/${msState.editId}`, { method: 'PUT', body: JSON.stringify(payload) });
      } else {
        await api('/api/admin/media', { method: 'POST', body: JSON.stringify(payload) });
      }
      closeMediaStudio();
      showToast('Item guardado na biblioteca');
      await loadOverview();
      return;
    }

    // Carousel destination
    let desktopUrl = baseUrl;
    let mobileUrl = '';

    if (msState.mediaType === 'image' && msState.img && msState.imgCorsOk) {
      statusEl.textContent = 'A gerar versão Computador (16:9)...';
      const desktopBlob = await renderExportBlob('desktop');
      const desktopFile = new File([desktopBlob], 'carousel-desktop.jpg', { type: 'image/jpeg' });
      const upDesk = await uploadFile(desktopFile);
      desktopUrl = upDesk.url;

      statusEl.textContent = 'A gerar versão Telemóvel (4:5)...';
      const mobileBlob = await renderExportBlob('mobile');
      const mobileFile = new File([mobileBlob], 'carousel-mobile.jpg', { type: 'image/jpeg' });
      const upMob = await uploadFile(mobileFile);
      mobileUrl = upMob.url;
    }

    const payload = {
      url: desktopUrl,
      media_type: msState.mediaType,
      phrase: document.getElementById('ms-carousel-phrase').value.trim(),
      original_url: msState.originalUrl || baseUrl,
      mobile_url: mobileUrl,
      phrase_position: msState.phrasePosition,
      crop_data: {
        desktop: msState.desktop,
        mobile: msState.mobile,
        mobileCustomized: msState.mobileCustomized,
        textBox: msState.textBox
      },
      active: document.getElementById('ms-carousel-active').checked
    };

    if (msState.editId) {
      await api(`/api/admin/carousel/${msState.editId}`, { method: 'PUT', body: JSON.stringify(payload) });
    } else {
      await api('/api/admin/carousel', { method: 'POST', body: JSON.stringify(payload) });
    }

    closeMediaStudio();
    showToast('Slide do carrossel guardado');
    await loadOverview();
  } catch (err) {
    alert(err.message || 'Erro ao guardar.');
    statusEl.textContent = '';
  } finally {
    saveBtn.disabled = false;
  }
}
