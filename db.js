import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = process.env.DB_PATH || path.join(__dirname, 'data', 'magnacarta.db');

fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

export const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password, stored) {
  if (!stored || !stored.includes(':')) return false;
  const [salt, key] = stored.split(':');
  const hashBuf = crypto.scryptSync(String(password), salt, 64);
  const keyBuf = Buffer.from(key, 'hex');
  if (hashBuf.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(hashBuf, keyBuf);
}

export function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS artists (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      title TEXT DEFAULT '',
      role_type TEXT NOT NULL DEFAULT 'resident',
      availability TEXT NOT NULL DEFAULT 'available',
      started_year TEXT DEFAULT '',
      experience TEXT DEFAULT '',
      bio TEXT DEFAULT '',
      quote TEXT DEFAULT '',
      hero_photo TEXT DEFAULT '',
      portrait_photo TEXT DEFAULT '',
      instagram TEXT DEFAULT '',
      instagram_url TEXT DEFAULT '',
      tiktok TEXT DEFAULT '',
      tiktok_url TEXT DEFAULT '',
      specialties_json TEXT DEFAULT '[]',
      technical_sheet_json TEXT DEFAULT '{}',
      active INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS media (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      url TEXT NOT NULL,
      media_type TEXT NOT NULL DEFAULT 'image',
      poster_url TEXT DEFAULT '',
      title_phrase TEXT DEFAULT '',
      style TEXT DEFAULT '',
      styles_json TEXT DEFAULT '[]',
      artist_id TEXT DEFAULT '',
      show_carousel INTEGER NOT NULL DEFAULT 0,
      show_gallery INTEGER NOT NULL DEFAULT 1,
      show_artist_profile INTEGER NOT NULL DEFAULT 1,
      active INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS testimonials (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      photo_url TEXT DEFAULT '',
      title TEXT NOT NULL,
      text TEXT NOT NULL,
      author TEXT NOT NULL,
      style TEXT DEFAULT '',
      artist_id TEXT DEFAULT '',
      source TEXT DEFAULT 'manual',
      rating INTEGER DEFAULT 5,
      google_review_id TEXT DEFAULT '',
      active INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS highlights (
      id TEXT PRIMARY KEY,
      badge TEXT DEFAULT '',
      title TEXT NOT NULL,
      dates TEXT DEFAULT '',
      category TEXT DEFAULT '',
      description TEXT DEFAULT '',
      image TEXT DEFAULT '',
      slots_left TEXT DEFAULT '',
      cta_text TEXT DEFAULT 'Candidatura a Vaga Privada',
      cta_link TEXT DEFAULT '#orcamento',
      active INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS quotes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      artist_id TEXT DEFAULT '',
      artist_name TEXT DEFAULT '',
      body_location TEXT DEFAULT '',
      description TEXT NOT NULL,
      contact_preference TEXT DEFAULT 'whatsapp',
      consent_accepted INTEGER NOT NULL DEFAULT 1,
      reference_images_json TEXT DEFAULT '[]',
      status TEXT NOT NULL DEFAULT 'new',
      notes TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS styles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      active INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS carousel_slides (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      url TEXT NOT NULL,
      media_type TEXT NOT NULL DEFAULT 'image',
      phrase TEXT DEFAULT '',
      original_url TEXT DEFAULT '',
      mobile_url TEXT DEFAULT '',
      phrase_position TEXT DEFAULT 'bottom',
      crop_data_json TEXT DEFAULT '{}',
      active INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now'))
    );
  `);

  // Safe migrations for existing databases
  const quoteCols = db.prepare('PRAGMA table_info(quotes)').all().map((c) => c.name);
  if (!quoteCols.includes('contact_preference')) {
    db.exec("ALTER TABLE quotes ADD COLUMN contact_preference TEXT DEFAULT 'whatsapp'");
  }
  if (!quoteCols.includes('consent_accepted')) {
    db.exec('ALTER TABLE quotes ADD COLUMN consent_accepted INTEGER NOT NULL DEFAULT 1');
  }
  if (!quoteCols.includes('reference_images_json')) {
    db.exec("ALTER TABLE quotes ADD COLUMN reference_images_json TEXT DEFAULT '[]'");
  }

  const mediaCols = db.prepare('PRAGMA table_info(media)').all().map((c) => c.name);
  if (!mediaCols.includes('styles_json')) {
    db.exec("ALTER TABLE media ADD COLUMN styles_json TEXT DEFAULT '[]'");
  }

  const testCols = db.prepare('PRAGMA table_info(testimonials)').all().map((c) => c.name);
  if (!testCols.includes('source')) {
    db.exec("ALTER TABLE testimonials ADD COLUMN source TEXT DEFAULT 'manual'");
  }
  if (!testCols.includes('rating')) {
    db.exec('ALTER TABLE testimonials ADD COLUMN rating INTEGER DEFAULT 5');
  }
  if (!testCols.includes('google_review_id')) {
    db.exec("ALTER TABLE testimonials ADD COLUMN google_review_id TEXT DEFAULT ''");
  }

  const carouselCols = db.prepare('PRAGMA table_info(carousel_slides)').all().map((c) => c.name);
  if (!carouselCols.includes('original_url')) {
    db.exec("ALTER TABLE carousel_slides ADD COLUMN original_url TEXT DEFAULT ''");
  }
  if (!carouselCols.includes('mobile_url')) {
    db.exec("ALTER TABLE carousel_slides ADD COLUMN mobile_url TEXT DEFAULT ''");
  }
  if (!carouselCols.includes('phrase_position')) {
    db.exec("ALTER TABLE carousel_slides ADD COLUMN phrase_position TEXT DEFAULT 'bottom'");
  }
  if (!carouselCols.includes('crop_data_json')) {
    db.exec("ALTER TABLE carousel_slides ADD COLUMN crop_data_json TEXT DEFAULT '{}'");
  }

  seedIfEmpty();
}

function setSettingIfMissing(key, value) {
  const existing = db.prepare('SELECT key FROM settings WHERE key = ?').get(key);
  if (!existing) {
    db.prepare('INSERT INTO settings (key, value) VALUES (?, ?)').run(key, String(value));
  }
}

function seedIfEmpty() {
  setSettingIfMissing('whatsapp_number', '351915401955');
  setSettingIfMissing('guest_section_active', '1');
  setSettingIfMissing('preview_gate_active', '1');
  setSettingIfMissing('preview_password', 'magnacarta2026');
  setSettingIfMissing(
    'about_text',
    'A Magna Carta é um estúdio profissional de tatuagens fundado em 2023.\n\nMergulhamos na individualidade artística e na procura pela excelência.\nAcreditamos que uma tatuagem não é apenas um desenho na pele, mas uma expressão que fala sobre nós.\nO nosso compromisso é dar vida à tua ideia e entregar-te a melhor tattoo possível.\n\nVamos falar sobre a tua próxima tattoo!'
  );
  setSettingIfMissing(
    'about_photo',
    'https://images.unsplash.com/photo-1598371839696-5c5bb00bdc28?auto=format&fit=crop&w=1200&q=80'
  );
  setSettingIfMissing('admin_username', 'admin');
  setSettingIfMissing('admin_password_hash', hashPassword(process.env.ADMIN_PASSWORD || 'magnacarta2026'));

  const artistCount = db.prepare('SELECT COUNT(*) AS c FROM artists').get().c;
  if (artistCount === 0) {
    const artistsJsonPath = path.join(__dirname, 'data', 'artists.json');
    if (fs.existsSync(artistsJsonPath)) {
      const artists = JSON.parse(fs.readFileSync(artistsJsonPath, 'utf-8'));
      const startedYears = {
        suarez: '2013',
        cat: '2017',
        patricia: '2018',
        marta: '2019',
        ferraz: '2016'
      };
      const insertArtist = db.prepare(`
        INSERT INTO artists (
          id, name, title, role_type, availability, started_year, experience,
          bio, quote, hero_photo, portrait_photo, instagram, instagram_url,
          tiktok, tiktok_url, specialties_json, technical_sheet_json, active, sort_order
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      artists.forEach((a, idx) => {
        insertArtist.run(
          a.id,
          a.name,
          a.title || 'Artista Residente',
          'resident',
          'available',
          startedYears[a.id] || '2018',
          a.experience || '',
          a.short_bio || '',
          a.quote || '',
          a.photo || '',
          a.photo || '',
          a.instagram || '@magnacartatattoo',
          a.instagram_url || 'https://www.instagram.com/magnacartatattoo/',
          '@magnacartatattoo',
          'https://www.tiktok.com/@magnacartatattoo',
          JSON.stringify(a.specialties || []),
          JSON.stringify(a.technical_sheet || {}),
          1,
          idx + 1
        );
      });
    }
  }

  const mediaCount = db.prepare('SELECT COUNT(*) AS c FROM media').get().c;
  if (mediaCount === 0) {
    const insertMedia = db.prepare(`
      INSERT INTO media (
        url, media_type, poster_url, title_phrase, style, artist_id,
        show_carousel, show_gallery, show_artist_profile, active, sort_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const initialMedia = [
      {
        url: 'https://images.unsplash.com/photo-1598371839696-5c5bb00bdc28?auto=format&fit=crop&w=1600&q=85',
        title_phrase: 'Precisão Anatómica. Arte na Pele.',
        style: 'Black & Grey',
        artist_id: 'suarez',
        show_carousel: 1,
        show_gallery: 1,
        show_artist_profile: 1,
        sort_order: 1
      },
      {
        url: 'https://images.unsplash.com/photo-1568515045052-f9a854d70bfd?auto=format&fit=crop&w=1600&q=85',
        title_phrase: 'Traço Cirúrgico & Fine Line de Galeria.',
        style: 'Fine Line',
        artist_id: 'cat',
        show_carousel: 1,
        show_gallery: 1,
        show_artist_profile: 1,
        sort_order: 2
      },
      {
        url: 'https://images.unsplash.com/photo-1611501275019-9b5cda994e8d?auto=format&fit=crop&w=1600&q=85',
        title_phrase: 'Cada Obra é Pensada para a Eternidade.',
        style: 'Micro-Realismo',
        artist_id: 'suarez',
        show_carousel: 1,
        show_gallery: 1,
        show_artist_profile: 1,
        sort_order: 3
      },
      {
        url: 'https://images.unsplash.com/photo-1562962230-16e4623d36e6?auto=format&fit=crop&w=1200&q=80',
        title_phrase: 'Retrato Realista Sombreado',
        style: 'Micro-Realismo',
        artist_id: 'ferraz',
        show_carousel: 0,
        show_gallery: 1,
        show_artist_profile: 1,
        sort_order: 4
      },
      {
        url: 'https://images.unsplash.com/photo-1542856391-010fb87dcfed?auto=format&fit=crop&w=1200&q=80',
        title_phrase: 'Composição Botânica & Orgânica',
        style: 'Botânica & Floral',
        artist_id: 'patricia',
        show_carousel: 0,
        show_gallery: 1,
        show_artist_profile: 1,
        sort_order: 5
      },
      {
        url: 'https://images.unsplash.com/photo-1598371839696-5c5bb00bdc28?auto=format&fit=crop&w=1000&q=80',
        title_phrase: 'Blackwork Neoclássico',
        style: 'Blackwork',
        artist_id: 'marta',
        show_carousel: 0,
        show_gallery: 1,
        show_artist_profile: 1,
        sort_order: 6
      }
    ];

    initialMedia.forEach((m) => {
      insertMedia.run(
        m.url,
        'image',
        '',
        m.title_phrase,
        m.style,
        m.artist_id,
        m.show_carousel,
        m.show_gallery,
        m.show_artist_profile,
        1,
        m.sort_order
      );
    });
  }

  const testimonialCount = db.prepare('SELECT COUNT(*) AS c FROM testimonials').get().c;
  if (testimonialCount === 0) {
    const insertTestimonial = db.prepare(`
      INSERT INTO testimonials (photo_url, title, text, author, style, artist_id, active, sort_order)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertTestimonial.run(
      'https://images.unsplash.com/photo-1598371839696-5c5bb00bdc28?auto=format&fit=crop&w=800&q=80',
      'Precisão além do imaginado',
      '"Desde a primeira consulta senti um cuidado absoluto com a anatomia do braço. O detalhe do micro-realismo superou todas as expectativas."',
      'Diogo M.',
      'Micro-Realismo',
      'suarez',
      1,
      1
    );
    insertTestimonial.run(
      'https://images.unsplash.com/photo-1568515045052-f9a854d70bfd?auto=format&fit=crop&w=800&q=80',
      'Traço fino e ambiente sereno',
      '"Um espaço que parece uma galeria de arte privada. A equipa transmitiu-me tranquilidade do início ao fim e a cicatrização foi impecável."',
      'Inês S.',
      'Fine Line',
      'cat',
      1,
      2
    );
    insertTestimonial.run(
      'https://images.unsplash.com/photo-1611501275019-9b5cda994e8d?auto=format&fit=crop&w=800&q=80',
      'Blackwork com alma neoclássica',
      '"Viajei de propósito até ao Parque das Nações para este projeto e voltaria sem hesitar. Profissionalismo raro em cada detalhe."',
      'Rafael C.',
      'Blackwork',
      'marta',
      1,
      3
    );
  }

  const highlightCount = db.prepare('SELECT COUNT(*) AS c FROM highlights').get().c;
  if (highlightCount === 0) {
    const highlightsPath = path.join(__dirname, 'data', 'highlights.json');
    if (fs.existsSync(highlightsPath)) {
      const highlights = JSON.parse(fs.readFileSync(highlightsPath, 'utf-8'));
      const insertHighlight = db.prepare(`
        INSERT INTO highlights (
          id, badge, title, dates, category, description, image,
          slots_left, cta_text, cta_link, active, sort_order
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      highlights.forEach((h, idx) => {
        insertHighlight.run(
          h.id,
          h.badge || '',
          h.title,
          h.dates || '',
          h.category || '',
          h.description || '',
          h.image || '',
          h.slots_left || '',
          h.cta_text || 'Candidatura a Vaga Privada',
          h.cta_link || '#orcamento',
          h.active === false ? 0 : 1,
          idx + 1
        );
      });
    }
  }

  const styleCount = db.prepare('SELECT COUNT(*) AS c FROM styles').get().c;
  if (styleCount === 0) {
    const defaultStyles = [
      'Black & Grey',
      'Micro-Realismo',
      'Fine Line',
      'Blackwork',
      'Botânica & Floral',
      'Realismo Clássico',
      'Anime & Manga',
      'Micro-Detail',
      'Ornamental & Geometria',
      'Pontilhismo / Dotwork',
      'Mandala Sagrada',
      'Neoclássico'
    ];
    const insertStyle = db.prepare('INSERT OR IGNORE INTO styles (name, active, sort_order) VALUES (?, 1, ?)');
    defaultStyles.forEach((name, idx) => insertStyle.run(name, idx + 1));
  }

  const carouselCount = db.prepare('SELECT COUNT(*) AS c FROM carousel_slides').get().c;
  if (carouselCount === 0) {
    const existingCarouselMedia = db
      .prepare('SELECT url, media_type, title_phrase, active, sort_order FROM media WHERE show_carousel = 1 ORDER BY sort_order ASC, id ASC')
      .all();
    const insertSlide = db.prepare(
      'INSERT INTO carousel_slides (url, media_type, phrase, active, sort_order) VALUES (?, ?, ?, ?, ?)'
    );
    if (existingCarouselMedia.length > 0) {
      existingCarouselMedia.forEach((m, idx) => {
        insertSlide.run(m.url, m.media_type || 'image', m.title_phrase || '', m.active ?? 1, m.sort_order ?? idx + 1);
      });
    } else {
      insertSlide.run(
        'https://images.unsplash.com/photo-1598371839696-5c5bb00bdc28?auto=format&fit=crop&w=1600&q=85',
        'image',
        'Precisão Anatómica. Arte na Pele.',
        1,
        1
      );
      insertSlide.run(
        'https://images.unsplash.com/photo-1568515045052-f9a854d70bfd?auto=format&fit=crop&w=1600&q=85',
        'image',
        'Traço Cirúrgico & Fine Line de Galeria.',
        1,
        2
      );
      insertSlide.run(
        'https://images.unsplash.com/photo-1611501275019-9b5cda994e8d?auto=format&fit=crop&w=1600&q=85',
        'image',
        'Cada Obra é Pensada para a Eternidade.',
        1,
        3
      );
    }
  }
}
