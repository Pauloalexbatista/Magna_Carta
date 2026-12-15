let adminData = {
  artists: [],
  media: [],
  highlights: [],
  testimonials: [],
  quotes: [],
  settings: {}
};
let activeQuoteFilter = 'all';

const TAB_TITLES = {
  quotes: 'Pedidos de Orçamento',
  media: 'Biblioteca de Imagens & Vídeos',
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
  renderQuotes();
  renderMedia();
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

  // Media file upload helper
  document.getElementById('media-file-input').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const res = await uploadFile(file);
      document.getElementById('media-url').value = res.url;
      document.getElementById('media-url').dataset.mediaType = res.media_type;
      showToast('Ficheiro carregado');
    } catch (err) {
      alert(err.message);
    }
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

    const payload = {
      url,
      media_type: isVideo ? 'video' : 'image',
      artist_id: document.getElementById('media-artist').value,
      style: document.getElementById('media-style').value.trim(),
      title_phrase: document.getElementById('media-phrase').value.trim(),
      show_carousel: document.getElementById('media-show-carousel').checked,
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
    const specs = document
      .getElementById('artist-specialties')
      .value.split(',')
      .map((s) => s.trim())
      .filter(Boolean);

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
          <span class="admin-pill-tag">${q.created_at}</span>
        </div>
        <h4 style="margin-bottom: 0.25rem;">${q.name} — ${q.phone}</h4>
        <p style="font-size: 0.82rem; color: var(--text-muted); margin-bottom: 0.5rem;">${q.email} • ${q.body_location || 'Zona não indicada'}</p>
        <p style="font-size: 0.9rem;">${q.description}</p>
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
          ${m.show_carousel ? '<span class="admin-pill-tag on">Carrossel</span>' : ''}
          ${m.show_gallery ? '<span class="admin-pill-tag">Galeria</span>' : ''}
          ${m.show_artist_profile ? '<span class="admin-pill-tag">Ficha</span>' : ''}
        </div>
        <strong style="font-size: 0.9rem;">${m.title_phrase || 'Sem frase/título'}</strong>
        <span style="font-size: 0.78rem; color: var(--text-muted);">${artistMap.get(m.artist_id) || 'Estúdio'} • ${m.style || 'Geral'}</span>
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
  document.getElementById('media-id').value = m.id;
  document.getElementById('media-url').value = m.url;
  document.getElementById('media-url').dataset.mediaType = m.media_type;
  document.getElementById('media-artist').value = m.artist_id || '';
  document.getElementById('media-style').value = m.style || '';
  document.getElementById('media-phrase').value = m.title_phrase || '';
  document.getElementById('media-show-carousel').checked = !!m.show_carousel;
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
  document.getElementById('artist-specialties').value = (a.specialties || []).join(', ');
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
  document.getElementById('artist-reset-btn').style.display = 'none';
}

function renderGuests() {
  document.getElementById('toggle-guest-section').checked = !!adminData.settings.guest_section_active;
  const el = document.getElementById('highlights-admin-list');
  el.innerHTML = adminData.highlights
    .map(
      (h) => `
    <div class="admin-item-card">
      <div>
        <span class="admin-pill-tag ${h.active ? 'on' : ''}">${h.active ? 'Activo' : 'Inactivo'}</span>
        <h4 style="margin-top: 0.4rem;">${h.title}</h4>
        <p style="font-size: 0.82rem; color: var(--text-muted);">${h.dates} • ${h.slots_left}</p>
      </div>
      <div class="admin-actions-row">
        <button class="admin-btn-sm" onclick="toggleHighlight('${h.id}', ${h.active ? 0 : 1})">${h.active ? 'Desactivar' : 'Activar'}</button>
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
}
