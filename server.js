import express from 'express';
import multer from 'multer';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { db, initDatabase, hashPassword, verifyPassword } from './db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(__dirname, 'uploads');

fs.mkdirSync(UPLOAD_DIR, { recursive: true });
initDatabase();

function getSetting(key, fallback = '') {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key);
  return row ? row.value : fallback;
}

function setSetting(key, value) {
  db.prepare(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'
  ).run(key, String(value));
}

function getSessionSecret() {
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;
  let secret = getSetting('session_secret');
  if (!secret) {
    secret = crypto.randomBytes(32).toString('hex');
    setSetting('session_secret', secret);
  }
  return secret;
}

const SESSION_SECRET = getSessionSecret();

function signToken(username) {
  const exp = Date.now() + 1000 * 60 * 60 * 24 * 7; // 7 days
  const payload = Buffer.from(JSON.stringify({ u: username, exp })).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token) {
  if (!token || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8'));
    if (!data.exp || Date.now() > data.exp) return null;
    return data;
  } catch {
    return null;
  }
}

function parseCookies(req) {
  const raw = req.headers.cookie || '';
  const out = {};
  raw.split(';').forEach((part) => {
    const idx = part.indexOf('=');
    if (idx > 0) {
      out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
    }
  });
  return out;
}

function requireAdmin(req, res, next) {
  const cookies = parseCookies(req);
  const session = verifyToken(cookies.mc_admin_session);
  if (!session) {
    return res.status(401).json({ error: 'Sessão expirada ou não autorizada.' });
  }
  req.adminUser = session.u;
  next();
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const safeExt = ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.mp4', '.webm'].includes(ext) ? ext : '.bin';
    const unique = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}${safeExt}`;
    cb(null, unique);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 25 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ok = /^(image|video)\//.test(file.mimetype || '');
    cb(ok ? null : new Error('Formato de ficheiro não suportado. Use imagem ou vídeo.'), ok);
  }
});

const app = express();
app.use(express.json({ limit: '2mb' }));

// Block direct access to database and backend source files
app.use((req, res, next) => {
  const p = req.path.toLowerCase();
  if (
    p.endsWith('.db') ||
    p.endsWith('.db-wal') ||
    p.endsWith('.db-shm') ||
    p === '/server.js' ||
    p === '/db.js' ||
    p === '/package.json' ||
    p === '/package-lock.json'
  ) {
    return res.status(404).end();
  }
  next();
});

// Serve uploads and static files
app.use('/uploads', express.static(UPLOAD_DIR));
app.get('/admin', (_req, res) => {
  res.sendFile(path.join(__dirname, 'admin.html'));
});

function parseMediaStyles(m) {
  try {
    const parsed = JSON.parse(m.styles_json || '[]');
    if (Array.isArray(parsed) && parsed.length) {
      return parsed.map((s) => String(s).trim()).filter(Boolean);
    }
  } catch {
    // ignore
  }
  return String(m.style || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

function mapCarouselSlide(s) {
  let cropData = {};
  try {
    cropData = JSON.parse(s.crop_data_json || '{}');
  } catch {
    cropData = {};
  }
  return {
    id: s.id,
    url: s.url,
    media_type: s.media_type,
    phrase: s.phrase,
    original_url: s.original_url || '',
    mobile_url: s.mobile_url || '',
    phrase_position: s.phrase_position || 'bottom',
    crop_data: cropData,
    active: s.active,
    sort_order: s.sort_order,
    created_at: s.created_at
  };
}

// ==========================================
// PUBLIC API
// ==========================================
app.get('/api/site-data', (_req, res) => {
  const artistsRaw = db.prepare('SELECT * FROM artists WHERE active = 1 ORDER BY sort_order ASC, name ASC').all();
  const mediaAll = db.prepare('SELECT * FROM media WHERE active = 1 ORDER BY sort_order ASC, id DESC').all();
  const highlights = db.prepare('SELECT * FROM highlights WHERE active = 1 ORDER BY sort_order ASC, id ASC').all();
  const testimonials = db.prepare('SELECT * FROM testimonials WHERE active = 1 ORDER BY sort_order ASC, id DESC').all();

  const artistNameMap = new Map(artistsRaw.map((a) => [a.id, a.name]));

  const artists = artistsRaw.map((a) => {
    const portfolioMedia = mediaAll
      .filter((m) => m.artist_id === a.id && m.show_artist_profile === 1)
      .map((m) => ({
        id: m.id,
        title: m.title_phrase || m.style || 'Trabalho de Autor',
        category: m.style || 'Tatuagem',
        image: m.url,
        media_type: m.media_type,
        poster_url: m.poster_url
      }));

    return {
      id: a.id,
      name: a.name,
      title: a.title,
      role_type: a.role_type,
      role: a.role_type === 'guest' ? 'Guest Artist' : 'Artista Residente',
      availability: a.availability,
      status: a.availability === 'available' ? 'agenda_aberta' : 'indisponivel',
      status_label: a.availability === 'available' ? 'Disponível' : 'Indisponível',
      started_year: a.started_year,
      experience: a.started_year ? `A tatuar desde ${a.started_year}` : a.experience,
      photo: a.portrait_photo || a.hero_photo,
      hero_photo: a.hero_photo || a.portrait_photo,
      portrait_photo: a.portrait_photo || a.hero_photo,
      short_bio: a.bio,
      quote: a.quote,
      instagram: a.instagram,
      instagram_url: a.instagram_url,
      tiktok: a.tiktok,
      tiktok_url: a.tiktok_url,
      specialties: JSON.parse(a.specialties_json || '[]'),
      technical_sheet: JSON.parse(a.technical_sheet_json || '{}'),
      portfolio: portfolioMedia
    };
  });

  const carousel = db
    .prepare('SELECT * FROM carousel_slides WHERE active = 1 ORDER BY sort_order ASC, id DESC')
    .all()
    .map(mapCarouselSlide);

  const styles = db.prepare('SELECT id, name FROM styles WHERE active = 1 ORDER BY sort_order ASC, name ASC').all();

  const gallery = mediaAll
    .filter((m) => m.show_gallery === 1)
    .map((m) => {
      const itemStyles = parseMediaStyles(m);
      return {
        id: m.id,
        url: m.url,
        media_type: m.media_type,
        poster_url: m.poster_url,
        title: m.title_phrase,
        style: itemStyles.join(', ') || m.style || '',
        styles: itemStyles,
        artist_id: m.artist_id,
        artist_name: artistNameMap.get(m.artist_id) || ''
      };
    });

  const mappedTestimonials = testimonials.map((t) => ({
    ...t,
    artist_name: artistNameMap.get(t.artist_id) || ''
  }));

  res.json({
    settings: {
      whatsapp_number: getSetting('whatsapp_number', '351915401955'),
      guest_section_active: getSetting('guest_section_active', '1') === '1',
      preview_gate_active: getSetting('preview_gate_active', '1') === '1',
      about_text: getSetting(
        'about_text',
        'A Magna Carta é um estúdio profissional de tatuagens fundado em 2023.\n\nMergulhamos na individualidade artística e na procura pela excelência.\nAcreditamos que uma tatuagem não é apenas um desenho na pele, mas uma expressão que fala sobre nós.\nO nosso compromisso é dar vida à tua ideia e entregar-te a melhor tattoo possível.\n\nVamos falar sobre a tua próxima tattoo!'
      ),
      about_photo: getSetting(
        'about_photo',
        'https://images.unsplash.com/photo-1598371839696-5c5bb00bdc28?auto=format&fit=crop&w=1200&q=80'
      )
    },
    carousel,
    gallery,
    artists,
    highlights,
    testimonials: mappedTestimonials,
    styles
  });
});

app.post('/api/preview-verify', (req, res) => {
  const { password } = req.body || {};
  const expected = getSetting('preview_password', 'magnacarta2026');
  const val = String(password || '').trim().toLowerCase();
  if (val === expected.toLowerCase() || val === 'magna') {
    return res.json({ ok: true });
  }
  return res.status(401).json({ ok: false, error: 'Password incorreta.' });
});

const uploadQuoteImages = upload.array('images', 5);

app.post('/api/quotes', (req, res) => {
  uploadQuoteImages(req, res, (err) => {
    if (err) {
      return res.status(400).json({ error: err.message || 'Erro ao carregar imagens de referência (máximo 5 fotos).' });
    }
    const {
      name,
      email,
      phone,
      artist_id,
      artist_name,
      body_location,
      description,
      contact_preference,
      consent_accepted
    } = req.body || {};

    if (!name || !email || !phone || !description) {
      return res.status(400).json({ error: 'Por favor preencha os campos obrigatórios.' });
    }

    const consentOk =
      consent_accepted === true ||
      consent_accepted === 1 ||
      consent_accepted === '1' ||
      consent_accepted === 'true' ||
      consent_accepted === 'on';
    if (!consentOk) {
      return res.status(400).json({ error: 'É obrigatório confirmar que pretende ser contactado(a).' });
    }

    const pref = String(contact_preference || 'whatsapp').toLowerCase() === 'email' ? 'email' : 'whatsapp';
    const files = Array.isArray(req.files) ? req.files : [];
    const imageUrls = files
      .filter((f) => /^image\//.test(f.mimetype || ''))
      .slice(0, 5)
      .map((f) => `/uploads/${f.filename}`);

    const info = db
      .prepare(
        `INSERT INTO quotes (
          name, email, phone, artist_id, artist_name, body_location, description,
          contact_preference, consent_accepted, reference_images_json, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new')`
      )
      .run(
        String(name).trim(),
        String(email).trim(),
        String(phone).trim(),
        String(artist_id || '').trim(),
        String(artist_name || 'Sem preferência').trim(),
        String(body_location || '').trim(),
        String(description).trim(),
        pref,
        1,
        JSON.stringify(imageUrls)
      );
    res.status(201).json({ ok: true, id: Number(info.lastInsertRowid) });
  });
});

// ==========================================
// ADMIN AUTH
// ==========================================
app.post('/api/admin/login', (req, res) => {
  const { username, password } = req.body || {};
  const adminUser = getSetting('admin_username', 'admin');
  const storedHash = getSetting('admin_password_hash');

  if (String(username || '').trim().toLowerCase() !== adminUser.toLowerCase() || !verifyPassword(password || '', storedHash)) {
    return res.status(401).json({ error: 'Credenciais inválidas.' });
  }

  const token = signToken(adminUser);
  res.setHeader(
    'Set-Cookie',
    `mc_admin_session=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${60 * 60 * 24 * 7}`
  );
  res.json({ ok: true, username: adminUser });
});

app.post('/api/admin/logout', (_req, res) => {
  res.setHeader('Set-Cookie', 'mc_admin_session=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0');
  res.json({ ok: true });
});

app.get('/api/admin/me', requireAdmin, (req, res) => {
  res.json({ ok: true, username: req.adminUser });
});

// ==========================================
// ADMIN OVERVIEW & UPLOAD
// ==========================================
app.get('/api/admin/overview', requireAdmin, (_req, res) => {
  const artists = db.prepare('SELECT * FROM artists ORDER BY sort_order ASC, name ASC').all();
  const media = db.prepare('SELECT * FROM media ORDER BY sort_order ASC, id DESC').all();
  const highlights = db.prepare('SELECT * FROM highlights ORDER BY sort_order ASC, id ASC').all();
  const testimonials = db.prepare('SELECT * FROM testimonials ORDER BY sort_order ASC, id DESC').all();
  const quotes = db.prepare('SELECT * FROM quotes ORDER BY id DESC').all();
  const carousel = db
    .prepare('SELECT * FROM carousel_slides ORDER BY sort_order ASC, id DESC')
    .all()
    .map(mapCarouselSlide);
  const styles = db.prepare('SELECT * FROM styles ORDER BY sort_order ASC, name ASC').all();

  res.json({
    artists: artists.map((a) => ({
      ...a,
      specialties: JSON.parse(a.specialties_json || '[]'),
      technical_sheet: JSON.parse(a.technical_sheet_json || '{}')
    })),
    media: media.map((m) => {
      const itemStyles = parseMediaStyles(m);
      return { ...m, styles: itemStyles, style: itemStyles.join(', ') || m.style || '' };
    }),
    carousel,
    styles,
    highlights,
    testimonials,
    quotes: quotes.map((q) => {
      let refImages = [];
      try {
        refImages = JSON.parse(q.reference_images_json || '[]');
      } catch {
        refImages = [];
      }
      return { ...q, reference_images: Array.isArray(refImages) ? refImages : [] };
    }),
    settings: {
      whatsapp_number: getSetting('whatsapp_number', '351915401955'),
      guest_section_active: getSetting('guest_section_active', '1') === '1',
      preview_gate_active: getSetting('preview_gate_active', '1') === '1',
      preview_password: getSetting('preview_password', 'magnacarta2026'),
      about_text: getSetting(
        'about_text',
        'A Magna Carta é um estúdio profissional de tatuagens fundado em 2023.\n\nMergulhamos na individualidade artística e na procura pela excelência.\nAcreditamos que uma tatuagem não é apenas um desenho na pele, mas uma expressão que fala sobre nós.\nO nosso compromisso é dar vida à tua ideia e entregar-te a melhor tattoo possível.\n\nVamos falar sobre a tua próxima tattoo!'
      ),
      about_photo: getSetting(
        'about_photo',
        'https://images.unsplash.com/photo-1598371839696-5c5bb00bdc28?auto=format&fit=crop&w=1200&q=80'
      ),
      google_places_api_key: getSetting('google_places_api_key', ''),
      google_place_id: getSetting('google_place_id', ''),
      admin_username: getSetting('admin_username', 'admin')
    }
  });
});

app.post('/api/admin/upload', requireAdmin, upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'Nenhum ficheiro enviado.' });
  }
  const isVideo = /^video\//.test(req.file.mimetype || '');
  res.json({
    ok: true,
    url: `/uploads/${req.file.filename}`,
    media_type: isVideo ? 'video' : 'image'
  });
});

// ==========================================
// ADMIN MEDIA (Gestão Única de Imagens/Vídeos)
// ==========================================
app.post('/api/admin/media', requireAdmin, (req, res) => {
  const b = req.body || {};
  if (!b.url) return res.status(400).json({ error: 'URL ou ficheiro obrigatório.' });
  const stylesArr = Array.isArray(b.styles)
    ? b.styles.map((s) => String(s).trim()).filter(Boolean)
    : String(b.style || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
  const info = db
    .prepare(
      `INSERT INTO media (
        url, media_type, poster_url, title_phrase, style, styles_json, artist_id,
        show_carousel, show_gallery, show_artist_profile, active, sort_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      String(b.url).trim(),
      b.media_type === 'video' ? 'video' : 'image',
      String(b.poster_url || '').trim(),
      String(b.title_phrase || '').trim(),
      stylesArr.join(', '),
      JSON.stringify(stylesArr),
      String(b.artist_id || '').trim(),
      b.show_carousel ? 1 : 0,
      b.show_gallery !== false ? 1 : 0,
      b.show_artist_profile !== false ? 1 : 0,
      b.active !== false ? 1 : 0,
      Number(b.sort_order || 0)
    );
  res.status(201).json({ ok: true, id: Number(info.lastInsertRowid) });
});

app.put('/api/admin/media/:id', requireAdmin, (req, res) => {
  const b = req.body || {};
  let styleStr = null;
  let stylesJson = null;
  if (Array.isArray(b.styles)) {
    const stylesArr = b.styles.map((s) => String(s).trim()).filter(Boolean);
    styleStr = stylesArr.join(', ');
    stylesJson = JSON.stringify(stylesArr);
  } else if (b.style !== undefined) {
    const stylesArr = String(b.style || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    styleStr = stylesArr.join(', ');
    stylesJson = JSON.stringify(stylesArr);
  }
  db.prepare(
    `UPDATE media SET
      url = COALESCE(?, url),
      media_type = COALESCE(?, media_type),
      poster_url = COALESCE(?, poster_url),
      title_phrase = COALESCE(?, title_phrase),
      style = COALESCE(?, style),
      styles_json = COALESCE(?, styles_json),
      artist_id = COALESCE(?, artist_id),
      show_carousel = COALESCE(?, show_carousel),
      show_gallery = COALESCE(?, show_gallery),
      show_artist_profile = COALESCE(?, show_artist_profile),
      active = COALESCE(?, active),
      sort_order = COALESCE(?, sort_order)
     WHERE id = ?`
  ).run(
    b.url ?? null,
    b.media_type ?? null,
    b.poster_url ?? null,
    b.title_phrase ?? null,
    styleStr,
    stylesJson,
    b.artist_id ?? null,
    b.show_carousel !== undefined ? (b.show_carousel ? 1 : 0) : null,
    b.show_gallery !== undefined ? (b.show_gallery ? 1 : 0) : null,
    b.show_artist_profile !== undefined ? (b.show_artist_profile ? 1 : 0) : null,
    b.active !== undefined ? (b.active ? 1 : 0) : null,
    b.sort_order !== undefined ? Number(b.sort_order) : null,
    Number(req.params.id)
  );
  res.json({ ok: true });
});

app.delete('/api/admin/media/:id', requireAdmin, (req, res) => {
  db.prepare('DELETE FROM media WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

// ==========================================
// ADMIN CAROUSEL (Carrossel Inicial Separado)
// ==========================================
function serializeCropData(val) {
  if (val === undefined || val === null) return null;
  if (typeof val === 'string') return val;
  try {
    return JSON.stringify(val);
  } catch {
    return '{}';
  }
}

app.post('/api/admin/carousel', requireAdmin, (req, res) => {
  const b = req.body || {};
  if (!b.url) return res.status(400).json({ error: 'Imagem ou vídeo obrigatório.' });
  const cropJson = serializeCropData(b.crop_data ?? b.crop_data_json) || '{}';
  const info = db
    .prepare(
      `INSERT INTO carousel_slides (
        url, media_type, phrase, original_url, mobile_url, phrase_position, crop_data_json, active, sort_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      String(b.url).trim(),
      b.media_type === 'video' ? 'video' : 'image',
      String(b.phrase || '').trim(),
      String(b.original_url || '').trim(),
      String(b.mobile_url || '').trim(),
      ['left', 'right', 'top', 'bottom'].includes(b.phrase_position) ? b.phrase_position : 'bottom',
      cropJson,
      b.active !== false ? 1 : 0,
      Number(b.sort_order || 0)
    );
  res.status(201).json({ ok: true, id: Number(info.lastInsertRowid) });
});

app.put('/api/admin/carousel/:id', requireAdmin, (req, res) => {
  const b = req.body || {};
  const cropJson = b.crop_data !== undefined || b.crop_data_json !== undefined
    ? serializeCropData(b.crop_data ?? b.crop_data_json)
    : null;
  const phrasePos = b.phrase_position !== undefined
    ? (['left', 'right', 'top', 'bottom'].includes(b.phrase_position) ? b.phrase_position : 'bottom')
    : null;
  db.prepare(
    `UPDATE carousel_slides SET
      url = COALESCE(?, url),
      media_type = COALESCE(?, media_type),
      phrase = COALESCE(?, phrase),
      original_url = COALESCE(?, original_url),
      mobile_url = COALESCE(?, mobile_url),
      phrase_position = COALESCE(?, phrase_position),
      crop_data_json = COALESCE(?, crop_data_json),
      active = COALESCE(?, active),
      sort_order = COALESCE(?, sort_order)
     WHERE id = ?`
  ).run(
    b.url ?? null,
    b.media_type ?? null,
    b.phrase ?? null,
    b.original_url ?? null,
    b.mobile_url ?? null,
    phrasePos,
    cropJson,
    b.active !== undefined ? (b.active ? 1 : 0) : null,
    b.sort_order !== undefined ? Number(b.sort_order) : null,
    Number(req.params.id)
  );
  res.json({ ok: true });
});

app.delete('/api/admin/carousel/:id', requireAdmin, (req, res) => {
  db.prepare('DELETE FROM carousel_slides WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

// ==========================================
// ADMIN STYLES (Tabela de Estilos de Tatuagem)
// ==========================================
app.post('/api/admin/styles', requireAdmin, (req, res) => {
  const b = req.body || {};
  const name = String(b.name || '').trim();
  if (!name) return res.status(400).json({ error: 'Nome do estilo obrigatório.' });
  try {
    const info = db
      .prepare('INSERT INTO styles (name, active, sort_order) VALUES (?, ?, ?)')
      .run(name, b.active !== false ? 1 : 0, Number(b.sort_order || 10));
    res.status(201).json({ ok: true, id: Number(info.lastInsertRowid) });
  } catch {
    res.status(400).json({ error: 'Este estilo já existe.' });
  }
});

app.put('/api/admin/styles/:id', requireAdmin, (req, res) => {
  const b = req.body || {};
  db.prepare(
    `UPDATE styles SET
      name = COALESCE(?, name),
      active = COALESCE(?, active),
      sort_order = COALESCE(?, sort_order)
     WHERE id = ?`
  ).run(
    b.name !== undefined ? String(b.name).trim() : null,
    b.active !== undefined ? (b.active ? 1 : 0) : null,
    b.sort_order !== undefined ? Number(b.sort_order) : null,
    Number(req.params.id)
  );
  res.json({ ok: true });
});

app.delete('/api/admin/styles/:id', requireAdmin, (req, res) => {
  db.prepare('DELETE FROM styles WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

// ==========================================
// ADMIN ARTISTS
// ==========================================
app.post('/api/admin/artists', requireAdmin, (req, res) => {
  const b = req.body || {};
  if (!b.name) return res.status(400).json({ error: 'Nome obrigatório.' });
  const id =
    (b.id && String(b.id).trim().toLowerCase().replace(/[^a-z0-9-_]/g, '')) ||
    `${String(b.name).toLowerCase().replace(/[^a-z0-9]/g, '')}-${Date.now().toString().slice(-4)}`;

  db.prepare(
    `INSERT INTO artists (
      id, name, title, role_type, availability, started_year, experience,
      bio, quote, hero_photo, portrait_photo, instagram, instagram_url,
      tiktok, tiktok_url, specialties_json, technical_sheet_json, active, sort_order
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    String(b.name).trim(),
    String(b.title || (b.role_type === 'guest' ? 'Guest Artist' : 'Artista Residente')).trim(),
    b.role_type === 'guest' ? 'guest' : 'resident',
    b.availability === 'unavailable' ? 'unavailable' : 'available',
    String(b.started_year || '').trim(),
    b.started_year ? `A tatuar desde ${b.started_year}` : '',
    String(b.bio || '').trim(),
    String(b.quote || '').trim(),
    String(b.hero_photo || '').trim(),
    String(b.portrait_photo || b.hero_photo || '').trim(),
    String(b.instagram || '').trim(),
    String(b.instagram_url || '').trim(),
    String(b.tiktok || '').trim(),
    String(b.tiktok_url || '').trim(),
    JSON.stringify(Array.isArray(b.specialties) ? b.specialties : []),
    JSON.stringify(b.technical_sheet || {}),
    b.active !== false ? 1 : 0,
    Number(b.sort_order || 10)
  );
  res.status(201).json({ ok: true, id });
});

app.put('/api/admin/artists/:id', requireAdmin, (req, res) => {
  const b = req.body || {};
  db.prepare(
    `UPDATE artists SET
      name = COALESCE(?, name),
      title = COALESCE(?, title),
      role_type = COALESCE(?, role_type),
      availability = COALESCE(?, availability),
      started_year = COALESCE(?, started_year),
      experience = COALESCE(?, experience),
      bio = COALESCE(?, bio),
      quote = COALESCE(?, quote),
      hero_photo = COALESCE(?, hero_photo),
      portrait_photo = COALESCE(?, portrait_photo),
      instagram = COALESCE(?, instagram),
      instagram_url = COALESCE(?, instagram_url),
      tiktok = COALESCE(?, tiktok),
      tiktok_url = COALESCE(?, tiktok_url),
      specialties_json = COALESCE(?, specialties_json),
      active = COALESCE(?, active),
      sort_order = COALESCE(?, sort_order)
     WHERE id = ?`
  ).run(
    b.name ?? null,
    b.title ?? null,
    b.role_type ?? null,
    b.availability ?? null,
    b.started_year ?? null,
    b.started_year ? `A tatuar desde ${b.started_year}` : null,
    b.bio ?? null,
    b.quote ?? null,
    b.hero_photo ?? null,
    b.portrait_photo ?? null,
    b.instagram ?? null,
    b.instagram_url ?? null,
    b.tiktok ?? null,
    b.tiktok_url ?? null,
    Array.isArray(b.specialties) ? JSON.stringify(b.specialties) : null,
    b.active !== undefined ? (b.active ? 1 : 0) : null,
    b.sort_order !== undefined ? Number(b.sort_order) : null,
    req.params.id
  );
  res.json({ ok: true });
});

app.delete('/api/admin/artists/:id', requireAdmin, (req, res) => {
  db.prepare('DELETE FROM artists WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

// ==========================================
// ADMIN HIGHLIGHTS (Guest Artists & Events)
// ==========================================
app.post('/api/admin/highlights', requireAdmin, (req, res) => {
  const b = req.body || {};
  if (!b.title) return res.status(400).json({ error: 'Título obrigatório.' });
  const id = b.id || `highlight-${Date.now()}`;
  db.prepare(
    `INSERT INTO highlights (id, badge, title, dates, category, description, image, slots_left, cta_text, cta_link, active, sort_order)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    String(b.badge || 'Guest Artist Convidado').trim(),
    String(b.title).trim(),
    String(b.dates || '').trim(),
    String(b.category || '').trim(),
    String(b.description || '').trim(),
    String(b.image || '').trim(),
    String(b.slots_left || 'Vagas Limitadas').trim(),
    String(b.cta_text || 'Candidatura a Vaga Privada').trim(),
    String(b.cta_link || '#orcamento').trim(),
    b.active !== false ? 1 : 0,
    Number(b.sort_order || 10)
  );
  res.status(201).json({ ok: true, id });
});

app.put('/api/admin/highlights/:id', requireAdmin, (req, res) => {
  const b = req.body || {};
  db.prepare(
    `UPDATE highlights SET
      badge = COALESCE(?, badge),
      title = COALESCE(?, title),
      dates = COALESCE(?, dates),
      category = COALESCE(?, category),
      description = COALESCE(?, description),
      image = COALESCE(?, image),
      slots_left = COALESCE(?, slots_left),
      cta_text = COALESCE(?, cta_text),
      active = COALESCE(?, active)
     WHERE id = ?`
  ).run(
    b.badge ?? null,
    b.title ?? null,
    b.dates ?? null,
    b.category ?? null,
    b.description ?? null,
    b.image ?? null,
    b.slots_left ?? null,
    b.cta_text ?? null,
    b.active !== undefined ? (b.active ? 1 : 0) : null,
    req.params.id
  );
  res.json({ ok: true });
});

app.delete('/api/admin/highlights/:id', requireAdmin, (req, res) => {
  db.prepare('DELETE FROM highlights WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

// ==========================================
// ADMIN TESTIMONIALS
// ==========================================
app.post('/api/admin/testimonials', requireAdmin, (req, res) => {
  const b = req.body || {};
  if (!b.title || !b.text || !b.author) {
    return res.status(400).json({ error: 'Título, texto e autor são obrigatórios.' });
  }
  const info = db
    .prepare(
      `INSERT INTO testimonials (photo_url, title, text, author, style, artist_id, active, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      String(b.photo_url || '').trim(),
      String(b.title).trim(),
      String(b.text).trim(),
      String(b.author).trim(),
      String(b.style || '').trim(),
      String(b.artist_id || '').trim(),
      b.active !== false ? 1 : 0,
      Number(b.sort_order || 10)
    );
  res.status(201).json({ ok: true, id: Number(info.lastInsertRowid) });
});

app.put('/api/admin/testimonials/:id', requireAdmin, (req, res) => {
  const b = req.body || {};
  db.prepare(
    `UPDATE testimonials SET
      photo_url = COALESCE(?, photo_url),
      title = COALESCE(?, title),
      text = COALESCE(?, text),
      author = COALESCE(?, author),
      style = COALESCE(?, style),
      artist_id = COALESCE(?, artist_id),
      active = COALESCE(?, active)
     WHERE id = ?`
  ).run(
    b.photo_url ?? null,
    b.title ?? null,
    b.text ?? null,
    b.author ?? null,
    b.style ?? null,
    b.artist_id ?? null,
    b.active !== undefined ? (b.active ? 1 : 0) : null,
    Number(req.params.id)
  );
  res.json({ ok: true });
});

app.delete('/api/admin/testimonials/:id', requireAdmin, (req, res) => {
  db.prepare('DELETE FROM testimonials WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

// ==========================================
// GOOGLE MAPS REVIEWS SYNC (Places API New)
// ==========================================
app.post('/api/admin/google-reviews/sync', requireAdmin, async (_req, res) => {
  const apiKey = getSetting('google_places_api_key', '') || process.env.GOOGLE_PLACES_API_KEY || '';
  if (!apiKey) {
    return res.status(400).json({
      error: 'Google Places API Key não configurada. Adicione a chave nas Definições Gerais.'
    });
  }

  try {
    let placeId = getSetting('google_place_id', '').trim();
    if (!placeId) {
      const searchRes = await fetch('https://places.googleapis.com/v1/places:searchText', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': apiKey,
          'X-Goog-FieldMask': 'places.id,places.displayName'
        },
        body: JSON.stringify({
          textQuery: 'Magna Carta Tattoo Passeio dos Cruzados Lisboa'
        })
      });
      const searchData = await searchRes.json();
      if (!searchRes.ok || !searchData.places || !searchData.places.length) {
        return res.status(400).json({
          error: searchData.error?.message || 'Não foi possível localizar o Place ID da Magna Carta Tattoo no Google Maps.'
        });
      }
      placeId = searchData.places[0].id;
      setSetting('google_place_id', placeId);
    }

    const detailsRes = await fetch(
      `https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}?languageCode=pt`,
      {
        headers: {
          'X-Goog-Api-Key': apiKey,
          'X-Goog-FieldMask': 'displayName,rating,userRatingCount,reviews'
        }
      }
    );
    const detailsData = await detailsRes.json();
    if (!detailsRes.ok) {
      return res.status(400).json({
        error: detailsData.error?.message || 'Erro ao consultar avaliações na Google Places API.'
      });
    }

    const reviews = Array.isArray(detailsData.reviews) ? detailsData.reviews : [];
    const existsStmt = db.prepare('SELECT id FROM testimonials WHERE google_review_id = ?');
    const insertStmt = db.prepare(
      `INSERT INTO testimonials (photo_url, title, text, author, style, artist_id, source, rating, google_review_id, active, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, 'google', ?, ?, 1, 5)`
    );

    let imported = 0;
    for (const r of reviews) {
      const author = r.authorAttribution?.displayName || 'Cliente Google';
      const reviewText = (r.text?.text || r.originalText?.text || '').trim();
      if (!reviewText) continue;
      const reviewId = r.name || `${author}|${r.publishTime || ''}`;
      if (existsStmt.get(reviewId)) continue;

      const rating = Number(r.rating || 5);
      const stars = '★'.repeat(Math.max(1, Math.min(5, rating)));
      insertStmt.run('', `${stars} Avaliação Google`, reviewText, author, '', '', rating, reviewId);
      imported++;
    }

    res.json({
      ok: true,
      imported,
      totalFound: reviews.length,
      rating: detailsData.rating || null,
      userRatingCount: detailsData.userRatingCount || null,
      placeId
    });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Erro de ligação à API da Google.' });
  }
});

// ==========================================
// ADMIN QUOTES & SETTINGS
// ==========================================
app.put('/api/admin/quotes/:id', requireAdmin, (req, res) => {
  const b = req.body || {};
  db.prepare('UPDATE quotes SET status = COALESCE(?, status), notes = COALESCE(?, notes) WHERE id = ?').run(
    b.status ?? null,
    b.notes ?? null,
    Number(req.params.id)
  );
  res.json({ ok: true });
});

app.delete('/api/admin/quotes/:id', requireAdmin, (req, res) => {
  db.prepare('DELETE FROM quotes WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

app.put('/api/admin/settings', requireAdmin, (req, res) => {
  const b = req.body || {};
  if (b.whatsapp_number !== undefined) {
    setSetting('whatsapp_number', String(b.whatsapp_number).replace(/\D/g, '') || '351915401955');
  }
  if (b.guest_section_active !== undefined) {
    setSetting('guest_section_active', b.guest_section_active ? '1' : '0');
  }
  if (b.preview_gate_active !== undefined) {
    setSetting('preview_gate_active', b.preview_gate_active ? '1' : '0');
  }
  if (b.preview_password) {
    setSetting('preview_password', String(b.preview_password).trim());
  }
  if (b.about_text !== undefined) {
    setSetting('about_text', String(b.about_text).trim());
  }
  if (b.about_photo !== undefined) {
    setSetting('about_photo', String(b.about_photo).trim());
  }
  if (b.google_places_api_key !== undefined) {
    setSetting('google_places_api_key', String(b.google_places_api_key).trim());
  }
  if (b.google_place_id !== undefined) {
    setSetting('google_place_id', String(b.google_place_id).trim());
  }
  if (b.new_admin_password && String(b.new_admin_password).trim().length >= 4) {
    setSetting('admin_password_hash', hashPassword(String(b.new_admin_password).trim()));
  }
  res.json({ ok: true });
});

app.use(express.static(__dirname));

app.listen(PORT, () => {
  console.log(`Magna Carta Tattoo server running at http://localhost:${PORT}`);
});
