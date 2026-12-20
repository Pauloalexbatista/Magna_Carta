// ==========================================
// MAGNA CARTA TATTOO — FERRAMENTAS DO ESTÚDIO
// 1. Gerador de Vídeos "Papel -> Pele"
// 2. Simulador / Try-On de Tatuagem na Pele
// ==========================================

(function () {
  function loadImageFromFile(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => resolve({ img, url });
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('Não foi possível ler a imagem.'));
      };
      img.src = url;
    });
  }

  function createPaperTextureCanvas() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#f5efe4';
    ctx.fillRect(0, 0, 256, 256);
    const imgData = ctx.getImageData(0, 0, 256, 256);
    const d = imgData.data;
    for (let i = 0; i < d.length; i += 4) {
      const n = (Math.random() - 0.5) * 18;
      d[i] = Math.max(0, Math.min(255, d[i] + n));
      d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n - 1));
      d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n - 3));
    }
    ctx.putImageData(imgData, 0, 0);
    return c;
  }

  const paperTexCanvas = createPaperTextureCanvas();

  // ==========================================
  // SUB-NAVIGATION
  // ==========================================
  function setupToolsSubnav() {
    document.querySelectorAll('.tools-sub-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tool = btn.dataset.tool;
        document.querySelectorAll('.tools-sub-btn').forEach((b) => b.classList.toggle('active', b === btn));
        document.getElementById('tool-panel-morph').style.display = tool === 'morph' ? 'block' : 'none';
        document.getElementById('tool-panel-tryon').style.display = tool === 'tryon' ? 'block' : 'none';
        if (tool === 'morph') renderMorphCanvas();
        else renderTryonCanvas();
      });
    });
  }

  // ==========================================
  // TOOL 1: GERADOR DE VÍDEOS "PAPEL -> PELE"
  // ==========================================
  const morphState = {
    format: '4:5', // '4:5' | '16:9'
    activeLayer: 'paper', // 'paper' | 'skin'
    progress: 0.5,
    paperTex: true,
    playing: false,
    playDir: 1,
    rafId: 0,
    lastTime: 0,
    exporting: false,
    paper: { img: null, x: 0, y: 0, zoom: 1, rot: 0 },
    skin: { img: null, x: 0, y: 0, zoom: 1, rot: 0 },
    drag: null
  };

  function drawLayerCover(ctx, w, h, layer, applyPaperTex) {
    if (!layer.img) return;
    const iw = layer.img.naturalWidth || layer.img.width;
    const ih = layer.img.naturalHeight || layer.img.height;
    const baseScale = Math.max(w / iw, h / ih);
    const scale = baseScale * layer.zoom;

    ctx.save();
    ctx.translate(w * (0.5 + layer.x), h * (0.5 + layer.y));
    ctx.rotate((layer.rot * Math.PI) / 180);
    ctx.scale(scale, scale);
    ctx.drawImage(layer.img, -iw * 0.5, -ih * 0.5, iw, ih);
    ctx.restore();

    if (applyPaperTex) {
      ctx.save();
      ctx.globalCompositeOperation = 'multiply';
      ctx.globalAlpha = 0.55;
      const pat = ctx.createPattern(paperTexCanvas, 'repeat');
      if (pat) {
        ctx.fillStyle = pat;
        ctx.fillRect(0, 0, w, h);
      }
      ctx.restore();
    }
  }

  function renderMorphFrame(ctx, w, h, progress, format) {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#050506';
    ctx.fillRect(0, 0, w, h);

    if (!morphState.paper.img && !morphState.skin.img) {
      ctx.fillStyle = 'rgba(244, 241, 234, 0.55)';
      ctx.font = '500 18px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Carregue o Desenho (Papel) e a Tatuagem (Pele) à direita', w * 0.5, h * 0.5);
      return;
    }

    const p = Math.max(0, Math.min(1, progress));
    const drawAreaX = format === '16:9' ? Math.round(w * 0.42) : 0;
    const drawAreaW = format === '16:9' ? w - drawAreaX : w;

    ctx.save();
    ctx.beginPath();
    ctx.rect(drawAreaX, 0, drawAreaW, h);
    ctx.clip();
    ctx.translate(drawAreaX, 0);

    if (morphState.paper.img) {
      ctx.save();
      ctx.globalAlpha = 1 - p * 0.92;
      drawLayerCover(ctx, drawAreaW, h, morphState.paper, morphState.paperTex);
      ctx.restore();
    }
    if (morphState.skin.img) {
      ctx.save();
      ctx.globalAlpha = p;
      drawLayerCover(ctx, drawAreaW, h, morphState.skin, false);
      ctx.restore();
    }
    ctx.restore();

    if (format === '16:9') {
      const grad = ctx.createLinearGradient(drawAreaX - 60, 0, drawAreaX + 180, 0);
      grad.addColorStop(0, 'rgba(5, 5, 6, 1)');
      grad.addColorStop(0.45, 'rgba(5, 5, 6, 0.78)');
      grad.addColorStop(1, 'rgba(5, 5, 6, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }
  }

  function renderMorphCanvas() {
    const canvas = document.getElementById('morph-canvas');
    if (!canvas) return;
    const is169 = morphState.format === '16:9';
    const w = is169 ? 960 : 540;
    const h = is169 ? 540 : 675;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    renderMorphFrame(canvas.getContext('2d'), w, h, morphState.progress, morphState.format);
  }

  function syncMorphLayerControls() {
    const layer = morphState[morphState.activeLayer];
    document.getElementById('morph-zoom-range').value = layer.zoom;
    document.getElementById('morph-zoom-val').textContent = `${Math.round(layer.zoom * 100)}%`;
    document.getElementById('morph-rot-range').value = layer.rot;
    document.getElementById('morph-rot-val').textContent = `${layer.rot}°`;
    document.querySelectorAll('#morph-layer-switch [data-layer]').forEach((b) => {
      b.classList.toggle('active', b.dataset.layer === morphState.activeLayer);
    });
  }

  function stopMorphPlayback() {
    morphState.playing = false;
    if (morphState.rafId) cancelAnimationFrame(morphState.rafId);
    morphState.rafId = 0;
    const btn = document.getElementById('morph-play-btn');
    if (btn) btn.textContent = '▶ Pré-visualizar';
  }

  function toggleMorphPlayback() {
    if (morphState.playing) {
      stopMorphPlayback();
      return;
    }
    morphState.playing = true;
    morphState.lastTime = performance.now();
    document.getElementById('morph-play-btn').textContent = '⏹ Parar';

    const tick = (now) => {
      if (!morphState.playing) return;
      const dt = Math.min(0.05, (now - morphState.lastTime) / 1000);
      morphState.lastTime = now;
      morphState.progress += morphState.playDir * dt * 0.28;
      if (morphState.progress >= 1) {
        morphState.progress = 1;
        morphState.playDir = -1;
      } else if (morphState.progress <= 0) {
        morphState.progress = 0;
        morphState.playDir = 1;
      }
      const pct = Math.round(morphState.progress * 100);
      document.getElementById('morph-progress-range').value = pct;
      document.getElementById('morph-progress-val').textContent = `${pct}%`;
      renderMorphCanvas();
      morphState.rafId = requestAnimationFrame(tick);
    };
    morphState.rafId = requestAnimationFrame(tick);
  }

  async function recordMorphWebm(format) {
    if (!morphState.paper.img || !morphState.skin.img) {
      throw new Error('Carregue as duas imagens (Desenho + Tatuagem) primeiro.');
    }
    if (!window.MediaRecorder) {
      throw new Error('O seu browser não suporta gravação de vídeo WebM.');
    }
    stopMorphPlayback();
    morphState.exporting = true;
    const statusEl = document.getElementById('morph-export-status');

    const w = format === '16:9' ? 1920 : 1080;
    const h = format === '16:9' ? 1080 : 1350;
    const off = document.createElement('canvas');
    off.width = w;
    off.height = h;
    const ctx = off.getContext('2d');

    const mimeCandidates = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
    const mimeType = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || 'video/webm';
    const stream = off.captureStream(30);
    const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 6000000 });
    const chunks = [];
    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };

    const durationSec = 7.5;
    const startMs = performance.now();

    return new Promise((resolve, reject) => {
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        morphState.exporting = false;
        statusEl.textContent = '';
        resolve(new Blob(chunks, { type: mimeType }));
      };
      recorder.onerror = (err) => {
        morphState.exporting = false;
        statusEl.textContent = '';
        reject(err);
      };
      recorder.start(200);

      const step = (now) => {
        const elapsed = (now - startMs) / 1000;
        const t = Math.min(1, elapsed / durationSec);
        // Smooth ease: hold paper 0.8s, morph 4.2s, hold skin 2.5s
        let p = 0;
        if (elapsed < 0.8) p = 0;
        else if (elapsed < 5.0) {
          const u = (elapsed - 0.8) / 4.2;
          p = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
        } else {
          p = 1;
        }
        renderMorphFrame(ctx, w, h, p, format);
        statusEl.textContent = `A gravar vídeo ${format} · ${Math.round(t * 100)}%`;

        if (elapsed < durationSec) {
          requestAnimationFrame(step);
        } else {
          recorder.stop();
        }
      };
      requestAnimationFrame(step);
    });
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  function setupMorphTool() {
    document.querySelectorAll('#morph-format-tabs .ms-tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        morphState.format = btn.dataset.format;
        document.querySelectorAll('#morph-format-tabs .ms-tab-btn').forEach((b) => b.classList.toggle('active', b === btn));
        renderMorphCanvas();
      });
    });

    document.getElementById('morph-paper-file').addEventListener('change', async (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      try {
        const { img } = await loadImageFromFile(f);
        morphState.paper = { img, x: 0, y: 0, zoom: 1, rot: 0 };
        morphState.activeLayer = 'paper';
        syncMorphLayerControls();
        renderMorphCanvas();
      } catch (err) {
        alert(err.message);
      }
    });

    document.getElementById('morph-skin-file').addEventListener('change', async (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      try {
        const { img } = await loadImageFromFile(f);
        morphState.skin = { img, x: 0, y: 0, zoom: 1, rot: 0 };
        morphState.activeLayer = 'skin';
        syncMorphLayerControls();
        renderMorphCanvas();
      } catch (err) {
        alert(err.message);
      }
    });

    document.querySelectorAll('#morph-layer-switch [data-layer]').forEach((btn) => {
      btn.addEventListener('click', () => {
        morphState.activeLayer = btn.dataset.layer;
        syncMorphLayerControls();
      });
    });

    document.getElementById('morph-progress-range').addEventListener('input', (e) => {
      stopMorphPlayback();
      const val = Number(e.target.value) || 0;
      morphState.progress = val / 100;
      document.getElementById('morph-progress-val').textContent = `${val}%`;
      renderMorphCanvas();
    });

    document.getElementById('morph-half-btn').addEventListener('click', () => {
      stopMorphPlayback();
      morphState.progress = 0.5;
      document.getElementById('morph-progress-range').value = 50;
      document.getElementById('morph-progress-val').textContent = '50%';
      renderMorphCanvas();
    });

    document.getElementById('morph-play-btn').addEventListener('click', toggleMorphPlayback);

    document.getElementById('morph-zoom-range').addEventListener('input', (e) => {
      const layer = morphState[morphState.activeLayer];
      layer.zoom = Number(e.target.value) || 1;
      document.getElementById('morph-zoom-val').textContent = `${Math.round(layer.zoom * 100)}%`;
      renderMorphCanvas();
    });

    document.getElementById('morph-rot-range').addEventListener('input', (e) => {
      const layer = morphState[morphState.activeLayer];
      layer.rot = Number(e.target.value) || 0;
      document.getElementById('morph-rot-val').textContent = `${layer.rot}°`;
      renderMorphCanvas();
    });

    document.getElementById('morph-paper-tex').addEventListener('change', (e) => {
      morphState.paperTex = !!e.target.checked;
      renderMorphCanvas();
    });

    // Canvas drag for alignment
    const canvas = document.getElementById('morph-canvas');
    canvas.addEventListener('pointerdown', (e) => {
      const layer = morphState[morphState.activeLayer];
      if (!layer.img) return;
      morphState.drag = { sx: e.clientX, sy: e.clientY, ox: layer.x, oy: layer.y };
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!morphState.drag) return;
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const layer = morphState[morphState.activeLayer];
      layer.x = morphState.drag.ox + (e.clientX - morphState.drag.sx) / rect.width;
      layer.y = morphState.drag.oy + (e.clientY - morphState.drag.sy) / rect.height;
      renderMorphCanvas();
    });
    const endDrag = () => { morphState.drag = null; };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);

    document.getElementById('morph-export-45').addEventListener('click', async () => {
      try {
        const blob = await recordMorphWebm('4:5');
        downloadBlob(blob, `magna-carta-papel-pele-4x5-${Date.now()}.webm`);
      } catch (err) {
        alert(err.message);
      }
    });

    document.getElementById('morph-export-169').addEventListener('click', async () => {
      try {
        const blob = await recordMorphWebm('16:9');
        downloadBlob(blob, `magna-carta-hero-16x9-${Date.now()}.webm`);
      } catch (err) {
        alert(err.message);
      }
    });

    document.getElementById('morph-publish-hero').addEventListener('click', async () => {
      try {
        const statusEl = document.getElementById('morph-export-status');
        const blob = await recordMorphWebm('16:9');
        statusEl.textContent = 'A enviar vídeo para o Carrossel Hero...';
        const file = new File([blob], `papel-pele-hero-${Date.now()}.webm`, { type: 'video/webm' });
        const fd = new FormData();
        fd.append('file', file);
        const upRes = await fetch('/api/admin/upload', { method: 'POST', body: fd });
        const upData = await upRes.json();
        if (!upRes.ok) throw new Error(upData.error || 'Falha no upload do vídeo');

        const saveRes = await fetch('/api/admin/carousel', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            url: upData.url,
            media_type: 'video',
            phrase: '',
            phrase_position: 'left',
            active: true
          })
        });
        if (!saveRes.ok) throw new Error('Falha ao publicar no carrossel');
        statusEl.textContent = 'Publicado no Carrossel Hero!';
        if (typeof window.showToast === 'function') window.showToast('Vídeo publicado no Carrossel Hero!');
        if (typeof window.loadOverview === 'function') await window.loadOverview();
      } catch (err) {
        alert(err.message);
      }
    });

    renderMorphCanvas();
  }

  // ==========================================
  // TOOL 2: SIMULADOR / TRY-ON NA PELE
  // ==========================================
  const tryonState = {
    model: 'forearm',
    bodyImg: null,
    designImg: null,
    x: 0.5,
    y: 0.5,
    scale: 0.45,
    rot: 0,
    opacity: 0.88,
    curve: 0,
    finish: 'fresh', // 'fresh' | 'healed'
    showBefore: false,
    drag: null
  };

  function drawProceduralBody(ctx, w, h, model) {
    // Rich dark studio backdrop
    const bg = ctx.createRadialGradient(w * 0.5, h * 0.45, w * 0.1, w * 0.5, h * 0.5, w * 0.85);
    bg.addColorStop(0, '#2a2623');
    bg.addColorStop(1, '#111112');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Realistic warm skin gradient
    const skinGrad = ctx.createLinearGradient(w * 0.25, 0, w * 0.78, 0);
    skinGrad.addColorStop(0, '#9e755c');
    skinGrad.addColorStop(0.28, '#cfa184');
    skinGrad.addColorStop(0.55, '#dfb599');
    skinGrad.addColorStop(0.85, '#b6876c');
    skinGrad.addColorStop(1, '#7c5743');

    ctx.save();
    ctx.fillStyle = skinGrad;
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = 35;

    ctx.beginPath();
    if (model === 'forearm') {
      ctx.moveTo(w * 0.34, h * 0.05);
      ctx.bezierCurveTo(w * 0.30, h * 0.38, w * 0.36, h * 0.72, w * 0.39, h * 0.96);
      ctx.lineTo(w * 0.61, h * 0.96);
      ctx.bezierCurveTo(w * 0.64, h * 0.72, w * 0.70, h * 0.38, w * 0.66, h * 0.05);
    } else if (model === 'arm') {
      ctx.moveTo(w * 0.28, h * 0.04);
      ctx.bezierCurveTo(w * 0.22, h * 0.35, w * 0.28, h * 0.75, w * 0.34, h * 0.96);
      ctx.lineTo(w * 0.68, h * 0.96);
      ctx.bezierCurveTo(w * 0.74, h * 0.75, w * 0.76, h * 0.35, w * 0.72, h * 0.04);
    } else if (model === 'back') {
      ctx.moveTo(w * 0.14, h * 0.08);
      ctx.bezierCurveTo(w * 0.16, h * 0.45, w * 0.22, h * 0.78, w * 0.24, h * 0.96);
      ctx.lineTo(w * 0.76, h * 0.96);
      ctx.bezierCurveTo(w * 0.78, h * 0.78, w * 0.84, h * 0.45, w * 0.86, h * 0.08);
    } else {
      // leg / thigh
      ctx.moveTo(w * 0.26, h * 0.04);
      ctx.bezierCurveTo(w * 0.24, h * 0.45, w * 0.31, h * 0.78, w * 0.34, h * 0.96);
      ctx.lineTo(w * 0.66, h * 0.96);
      ctx.bezierCurveTo(w * 0.69, h * 0.78, w * 0.76, h * 0.45, w * 0.74, h * 0.04);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function renderTryonFrame(ctx, w, h) {
    ctx.clearRect(0, 0, w, h);
    if (tryonState.bodyImg) {
      const iw = tryonState.bodyImg.naturalWidth || tryonState.bodyImg.width;
      const ih = tryonState.bodyImg.naturalHeight || tryonState.bodyImg.height;
      const scale = Math.max(w / iw, h / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      ctx.drawImage(tryonState.bodyImg, (w - dw) * 0.5, (h - dh) * 0.5, dw, dh);
    } else {
      drawProceduralBody(ctx, w, h, tryonState.model);
    }

    if (tryonState.showBefore || !tryonState.designImg) {
      if (!tryonState.designImg && !tryonState.showBefore) {
        ctx.fillStyle = 'rgba(17, 17, 18, 0.65)';
        ctx.fillRect(w * 0.14, h * 0.44, w * 0.72, 54);
        ctx.fillStyle = '#f4f1ea';
        ctx.font = '500 16px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('Carregue um desenho de tatuagem à direita', w * 0.5, h * 0.44 + 27);
      }
      return;
    }

    const dImg = tryonState.designImg;
    const dw0 = dImg.naturalWidth || dImg.width;
    const dh0 = dImg.naturalHeight || dImg.height;
    const targetW = w * tryonState.scale;
    const targetH = targetW * (dh0 / dw0);

    ctx.save();
    ctx.translate(w * tryonState.x, h * tryonState.y);
    ctx.rotate((tryonState.rot * Math.PI) / 180);
    ctx.globalCompositeOperation = 'multiply';
    ctx.globalAlpha = tryonState.finish === 'healed' ? tryonState.opacity * 0.72 : tryonState.opacity;
    if (tryonState.finish === 'healed') {
      ctx.filter = 'contrast(0.85) saturate(0.78) blur(0.4px)';
    }

    const curveRad = (tryonState.curve * Math.PI) / 180;
    if (Math.abs(tryonState.curve) < 1) {
      ctx.drawImage(dImg, -targetW * 0.5, -targetH * 0.5, targetW, targetH);
    } else {
      // Slice-based cylindrical curvature simulation
      const slices = 24;
      const sw = dw0 / slices;
      const dw = targetW / slices;
      for (let i = 0; i < slices; i++) {
        const norm = (i / (slices - 1)) * 2 - 1; // -1..1
        const dy = Math.cos(norm * Math.PI * 0.5) * Math.sin(curveRad) * targetH * 0.18;
        const sliceScaleY = 1 - Math.abs(norm) * Math.abs(Math.sin(curveRad)) * 0.12;
        ctx.drawImage(
          dImg,
          i * sw, 0, sw + 0.5, dh0,
          -targetW * 0.5 + i * dw, -targetH * 0.5 * sliceScaleY + dy, dw + 0.5, targetH * sliceScaleY
        );
      }
    }
    ctx.restore();
  }

  function renderTryonCanvas() {
    const canvas = document.getElementById('tryon-canvas');
    if (!canvas) return;
    const w = 720;
    const h = 900;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    renderTryonFrame(canvas.getContext('2d'), w, h);
  }

  function setupTryonTool() {
    document.querySelectorAll('#tryon-preset-models [data-model]').forEach((btn) => {
      btn.addEventListener('click', () => {
        tryonState.bodyImg = null;
        tryonState.model = btn.dataset.model;
        document.querySelectorAll('#tryon-preset-models [data-model]').forEach((b) => b.classList.toggle('active', b === btn));
        renderTryonCanvas();
      });
    });

    document.getElementById('tryon-body-file').addEventListener('change', async (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      try {
        const { img } = await loadImageFromFile(f);
        tryonState.bodyImg = img;
        document.querySelectorAll('#tryon-preset-models [data-model]').forEach((b) => b.classList.remove('active'));
        renderTryonCanvas();
      } catch (err) {
        alert(err.message);
      }
    });

    document.getElementById('tryon-design-file').addEventListener('change', async (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      try {
        const { img } = await loadImageFromFile(f);
        tryonState.designImg = img;
        renderTryonCanvas();
      } catch (err) {
        alert(err.message);
      }
    });

    document.getElementById('tryon-scale-range').addEventListener('input', (e) => {
      const val = Number(e.target.value) || 45;
      tryonState.scale = val / 100;
      document.getElementById('tryon-scale-val').textContent = `${val}%`;
      renderTryonCanvas();
    });

    document.getElementById('tryon-rot-range').addEventListener('input', (e) => {
      tryonState.rot = Number(e.target.value) || 0;
      document.getElementById('tryon-rot-val').textContent = `${tryonState.rot}°`;
      renderTryonCanvas();
    });

    document.getElementById('tryon-opacity-range').addEventListener('input', (e) => {
      const val = Number(e.target.value) || 88;
      tryonState.opacity = val / 100;
      document.getElementById('tryon-opacity-val').textContent = `${val}%`;
      renderTryonCanvas();
    });

    document.getElementById('tryon-curve-range').addEventListener('input', (e) => {
      tryonState.curve = Number(e.target.value) || 0;
      document.getElementById('tryon-curve-val').textContent = `${tryonState.curve}°`;
      renderTryonCanvas();
    });

    document.querySelectorAll('#tryon-finish-row [data-finish]').forEach((btn) => {
      btn.addEventListener('click', () => {
        tryonState.finish = btn.dataset.finish;
        document.querySelectorAll('#tryon-finish-row [data-finish]').forEach((b) => b.classList.toggle('active', b === btn));
        renderTryonCanvas();
      });
    });

    const beforeBtn = document.getElementById('tryon-before-btn');
    beforeBtn.addEventListener('click', () => {
      tryonState.showBefore = !tryonState.showBefore;
      beforeBtn.classList.toggle('active', tryonState.showBefore);
      beforeBtn.textContent = tryonState.showBefore ? 'Ver Com Tattoo (Depois)' : 'Ver Antes (Sem Tattoo)';
      renderTryonCanvas();
    });

    // Drag & wheel zoom on canvas
    const canvas = document.getElementById('tryon-canvas');
    canvas.addEventListener('pointerdown', (e) => {
      if (!tryonState.designImg) return;
      tryonState.drag = { sx: e.clientX, sy: e.clientY, ox: tryonState.x, oy: tryonState.y };
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!tryonState.drag) return;
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      tryonState.x = Math.max(0.05, Math.min(0.95, tryonState.drag.ox + (e.clientX - tryonState.drag.sx) / rect.width));
      tryonState.y = Math.max(0.05, Math.min(0.95, tryonState.drag.oy + (e.clientY - tryonState.drag.sy) / rect.height));
      renderTryonCanvas();
    });
    const endDrag = () => { tryonState.drag = null; };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);

    canvas.addEventListener('wheel', (e) => {
      if (!tryonState.designImg) return;
      e.preventDefault();
      const next = Math.max(10, Math.min(120, Math.round(tryonState.scale * 100 + (e.deltaY < 0 ? 3 : -3))));
      tryonState.scale = next / 100;
      document.getElementById('tryon-scale-range').value = next;
      document.getElementById('tryon-scale-val').textContent = `${next}%`;
      renderTryonCanvas();
    }, { passive: false });

    document.getElementById('tryon-download-btn').addEventListener('click', () => {
      const wasBefore = tryonState.showBefore;
      tryonState.showBefore = false;
      renderTryonCanvas();
      document.getElementById('tryon-canvas').toBlob((blob) => {
        if (blob) downloadBlob(blob, `magna-carta-tryon-${Date.now()}.png`);
        tryonState.showBefore = wasBefore;
        renderTryonCanvas();
      }, 'image/png');
    });

    document.getElementById('tryon-save-lib-btn').addEventListener('click', async () => {
      try {
        const canvasEl = document.getElementById('tryon-canvas');
        const blob = await new Promise((res) => canvasEl.toBlob(res, 'image/png'));
        if (!blob) throw new Error('Falha ao gerar imagem.');
        const file = new File([blob], `tryon-${Date.now()}.png`, { type: 'image/png' });
        const fd = new FormData();
        fd.append('file', file);
        const upRes = await fetch('/api/admin/upload', { method: 'POST', body: fd });
        const upData = await upRes.json();
        if (!upRes.ok) throw new Error(upData.error || 'Falha no upload');

        await fetch('/api/admin/media', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            url: upData.url,
            media_type: 'image',
            title_phrase: 'Simulação Try-On',
            show_carousel: false,
            show_gallery: false,
            show_artist_profile: false,
            active: true
          })
        });
        if (typeof window.showToast === 'function') window.showToast('Simulação guardada na Biblioteca!');
        if (typeof window.loadOverview === 'function') await window.loadOverview();
      } catch (err) {
        alert(err.message);
      }
    });

    renderTryonCanvas();
  }

  document.addEventListener('DOMContentLoaded', () => {
    setupToolsSubnav();
    setupMorphTool();
    setupTryonTool();
  });
})();
