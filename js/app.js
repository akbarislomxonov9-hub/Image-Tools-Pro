/* ============================================
   Image Tools Pro — Complete Application Logic
   ============================================ */

(function () {
  'use strict';

  // ---------- State ----------
  const state = {
    editor: { img: null, rotation: 0, flipH: 1, flipV: 1, brightness: 100, contrast: 100, saturate: 100, texts: [] },
    resize: { img: null, originalW: 0, originalH: 0, ratio: 1 },
    convert: { img: null, file: null, format: 'image/png' },
    sticker: { img: null, shapes: [], texts: [] },
    filter: { img: null, current: 'none' },
    qrInstance: null
  };

  // ---------- Utils ----------
  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$(sel, ctx) { return [...(ctx || document).querySelectorAll(sel)]; }

  function toast(msg, type = '') {
    const el = $('#toast');
    el.textContent = msg;
    el.className = 'toast show ' + type;
    setTimeout(() => el.classList.remove('show'), 2800);
  }

  function downloadCanvas(canvas, filename, mime = 'image/png', quality = 0.92) {
    const link = document.createElement('a');
    link.download = filename;
    link.href = canvas.toDataURL(mime, quality);
    link.click();
  }

  function loadImage(file) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type.startsWith('image/')) {
        reject(new Error('Faqat rasm fayllari'));
        return;
      }
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = e.target.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  function setupDropZone(zone, input, callback) {
    zone.addEventListener('click', () => input.click());
    input.addEventListener('change', async () => {
      if (input.files[0]) {
        try {
          showLoading(true);
          const img = await loadImage(input.files[0]);
          callback(img, input.files[0]);
        } catch (e) {
          toast(e.message || 'Xatolik', 'error');
        } finally {
          showLoading(false);
        }
      }
    });
    ['dragenter', 'dragover'].forEach(ev => {
      zone.addEventListener(ev, (e) => {
        e.preventDefault();
        zone.classList.add('dragover');
      });
    });
    ['dragleave', 'drop'].forEach(ev => {
      zone.addEventListener(ev, (e) => {
        e.preventDefault();
        zone.classList.remove('dragover');
      });
    });
    zone.addEventListener('drop', async (e) => {
      const file = e.dataTransfer.files[0];
      if (file) {
        try {
          showLoading(true);
          const img = await loadImage(file);
          callback(img, file);
        } catch (err) {
          toast(err.message || 'Xatolik', 'error');
        } finally {
          showLoading(false);
        }
      }
    });
  }

  function showLoading(show) {
    const overlay = $('#loading-overlay');
    if (show) {
      overlay.classList.remove('hidden');
      const bar = $('#progress-bar');
      bar.style.width = '0%';
      let p = 0;
      const iv = setInterval(() => {
        p += Math.random() * 30;
        if (p > 90) p = 90;
        bar.style.width = p + '%';
      }, 100);
      overlay._iv = iv;
    } else {
      clearInterval(overlay._iv);
      $('#progress-bar').style.width = '100%';
      setTimeout(() => overlay.classList.add('hidden'), 300);
    }
  }

  // ---------- Navigation ----------
  function navigate(section) {
    $$('.section').forEach(s => s.classList.remove('active'));
    $$('.nav-item').forEach(n => n.classList.remove('active'));
    const sec = $('#section-' + section);
    const nav = $(`.nav-item[data-section="${section}"]`);
    if (sec) sec.classList.add('active');
    if (nav) nav.classList.add('active');
    const titles = {
      home: 'Bosh sahifa',
      editor: 'Rasm Tahrirlash',
      resize: "O'lcham O'zgartirish",
      convert: "Format O'zgartirish",
      qr: 'QR Kod Generator',
      sticker: 'Stiker Yaratish',
      text: 'Matn Tekshirish',
      filters: 'Filtrlar',
      crop: 'Kesish (Crop)',
      compress: 'Siqish (Compress)',
      watermark: 'Suv belgisi',
      borders: 'Ramka / Chegara'
    };
    $('#page-title').textContent = titles[section] || section;
    // Close mobile sidebar
    $('#sidebar').classList.remove('open');
    const ov = $('.sidebar-overlay');
    if (ov) ov.classList.remove('show');
  }

  // ---------- Theme ----------
  function initTheme() {
    const saved = localStorage.getItem('itp-theme') || 'dark';
    document.documentElement.setAttribute('data-theme', saved);
    $('#theme-btn').addEventListener('click', () => {
      const cur = document.documentElement.getAttribute('data-theme');
      const next = cur === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem('itp-theme', next);
    });
  }

  // ---------- EDITOR ----------
  function initEditor() {
    const canvas = $('#editor-canvas');
    const ctx = canvas.getContext('2d');
    const placeholder = $('#editor-placeholder');

    setupDropZone($('#editor-upload-zone'), $('#editor-file'), (img) => {
      state.editor.img = img;
      state.editor.rotation = 0;
      state.editor.flipH = 1;
      state.editor.flipV = 1;
      state.editor.brightness = 100;
      state.editor.contrast = 100;
      state.editor.saturate = 100;
      state.editor.texts = [];
      $('#brightness').value = 100;
      $('#contrast').value = 100;
      $('#saturate').value = 100;
      $('#brightness-val').textContent = '100%';
      $('#contrast-val').textContent = '100%';
      $('#saturate-val').textContent = '100%';
      renderEditor();
      placeholder.classList.add('hidden');
      toast('Rasm yuklandi', 'success');
    });

    function renderEditor() {
      const s = state.editor;
      if (!s.img) return;
      const rad = (s.rotation * Math.PI) / 180;
      const cos = Math.abs(Math.cos(rad));
      const sin = Math.abs(Math.sin(rad));
      const w = s.img.width;
      const h = s.img.height;
      canvas.width = w * cos + h * sin;
      canvas.height = w * sin + h * cos;
      ctx.save();
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate(rad);
      ctx.scale(s.flipH, s.flipV);
      ctx.filter = `brightness(${s.brightness}%) contrast(${s.contrast}%) saturate(${s.saturate}%)`;
      ctx.drawImage(s.img, -w / 2, -h / 2);
      ctx.restore();
      // Texts
      s.texts.forEach(t => {
        ctx.font = `bold ${t.size}px Inter, sans-serif`;
        ctx.fillStyle = t.color;
        ctx.textAlign = 'center';
        ctx.shadowColor = 'rgba(0,0,0,0.5)';
        ctx.shadowBlur = 4;
        ctx.fillText(t.text, t.x, t.y);
        ctx.shadowBlur = 0;
      });
    }

    $('#rotate-left').addEventListener('click', () => {
      state.editor.rotation = (state.editor.rotation - 90) % 360;
      renderEditor();
    });
    $('#rotate-right').addEventListener('click', () => {
      state.editor.rotation = (state.editor.rotation + 90) % 360;
      renderEditor();
    });
    $('#flip-h').addEventListener('click', () => {
      state.editor.flipH *= -1;
      renderEditor();
    });
    $('#flip-v').addEventListener('click', () => {
      state.editor.flipV *= -1;
      renderEditor();
    });

    ['brightness', 'contrast', 'saturate'].forEach(id => {
      $(`#${id}`).addEventListener('input', (e) => {
        state.editor[id] = +e.target.value;
        $(`#${id}-val`).textContent = e.target.value + '%';
        renderEditor();
      });
    });

    $('#add-text-btn').addEventListener('click', () => {
      const text = $('#editor-text').value.trim();
      if (!text || !state.editor.img) return;
      state.editor.texts.push({
        text,
        color: $('#text-color').value,
        size: +$('#text-size').value,
        x: canvas.width / 2,
        y: canvas.height / 2
      });
      renderEditor();
      toast('Matn qo\'shildi', 'success');
    });

    $('#editor-download').addEventListener('click', () => {
      if (!state.editor.img) { toast('Avval rasm yuklang', 'error'); return; }
      downloadCanvas(canvas, 'tahrirlangan-rasm.png');
      toast('Yuklab olindi!', 'success');
    });

    $('#editor-reset').addEventListener('click', () => {
      if (!state.editor.img) return;
      state.editor.rotation = 0;
      state.editor.flipH = 1;
      state.editor.flipV = 1;
      state.editor.brightness = 100;
      state.editor.contrast = 100;
      state.editor.saturate = 100;
      state.editor.texts = [];
      $('#brightness').value = 100;
      $('#contrast').value = 100;
      $('#saturate').value = 100;
      $('#brightness-val').textContent = '100%';
      $('#contrast-val').textContent = '100%';
      $('#saturate-val').textContent = '100%';
      renderEditor();
      toast('Qayta tiklandi');
    });
  }

  // ---------- RESIZE ----------
  function initResize() {
    const canvas = $('#resize-canvas');
    const ctx = canvas.getContext('2d');
    const placeholder = $('#resize-placeholder');
    let resizeFormat = 'image/png';

    setupDropZone($('#resize-upload-zone'), $('#resize-file'), (img) => {
      state.resize.img = img;
      state.resize.originalW = img.width;
      state.resize.originalH = img.height;
      state.resize.ratio = img.width / img.height;
      $('#original-size').textContent = `${img.width} × ${img.height} px`;
      $('#resize-width').value = img.width;
      $('#resize-height').value = img.height;
      canvas.width = img.width;
      canvas.height = img.height;
      ctx.drawImage(img, 0, 0);
      placeholder.classList.add('hidden');
      toast('Rasm yuklandi', 'success');
    });

    const wInput = $('#resize-width');
    const hInput = $('#resize-height');
    const keep = $('#keep-ratio');

    // Faqat checkbox yoqilganida nisbat saqlanadi. Default o‘chiq — 100×100 mustaqil.
    wInput.addEventListener('input', () => {
      if (keep.checked && state.resize.ratio && +wInput.value > 0) {
        hInput.value = Math.round(+wInput.value / state.resize.ratio);
      }
    });
    hInput.addEventListener('input', () => {
      if (keep.checked && state.resize.ratio && +hInput.value > 0) {
        wInput.value = Math.round(+hInput.value * state.resize.ratio);
      }
    });

    $$('.preset-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        // Preset bosilganda ham mustaqil qiymatlar qo‘yiladi (nisbat majburiy emas)
        wInput.value = btn.dataset.w;
        hInput.value = btn.dataset.h;
        if (keep.checked) keep.checked = false; // aniq o‘lcham uchun nisbatni o‘chiramiz
      });
    });

    $$('.resize-fmt').forEach(btn => {
      btn.addEventListener('click', () => {
        $$('.resize-fmt').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        resizeFormat = btn.dataset.format;
      });
    });

    $('#resize-apply').addEventListener('click', () => {
      if (!state.resize.img) { toast('Avval rasm yuklang', 'error'); return; }
      const w = Math.max(1, parseInt(wInput.value, 10) || state.resize.originalW);
      const h = Math.max(1, parseInt(hInput.value, 10) || state.resize.originalH);
      // Aniq kiritilgan qiymatlarni saqlaymiz
      wInput.value = w;
      hInput.value = h;
      canvas.width = w;
      canvas.height = h;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(state.resize.img, 0, 0, w, h);
      toast(`${w} × ${h} px qo'llandi`, 'success');
    });

    $('#resize-download').addEventListener('click', () => {
      if (!state.resize.img) { toast('Avval rasm yuklang', 'error'); return; }
      const ext = resizeFormat === 'image/png' ? 'png' : resizeFormat === 'image/webp' ? 'webp' : 'jpg';
      const quality = resizeFormat === 'image/png' ? undefined : 0.92;
      downloadCanvas(canvas, `olcham-${canvas.width}x${canvas.height}.${ext}`, resizeFormat, quality);
      toast(`${ext.toUpperCase()} formatida yuklab olindi!`, 'success');
    });
  }

  // ---------- CONVERT ----------
  function initConvert() {
    setupDropZone($('#convert-upload-zone'), $('#convert-file'), (img, file) => {
      state.convert.img = img;
      state.convert.file = file;
      const preview = $('#convert-preview');
      const imgEl = $('#convert-img');
      imgEl.src = img.src;
      preview.style.display = 'block';
      const sizeKB = (file.size / 1024).toFixed(1);
      $('#convert-info').textContent = `${img.width}×${img.height} • ${file.type} • ${sizeKB} KB`;
      $('#convert-download').disabled = false;
      toast('Rasm yuklandi', 'success');
    });

    $$('.format-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        $$('.format-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        state.convert.format = btn.dataset.format;
        $('#quality-group').style.display = btn.dataset.format === 'pdf' ? 'none' : 'block';
      });
    });

    $('#quality').addEventListener('input', (e) => {
      $('#quality-val').textContent = e.target.value + '%';
    });

    $('#convert-download').addEventListener('click', () => {
      if (!state.convert.img) return;
      const format = state.convert.format;
      const quality = +$('#quality').value / 100;
      const img = state.convert.img;

      if (format === 'pdf') {
        showLoading(true);
        try {
          const { jsPDF } = window.jspdf;
          const pdf = new jsPDF({
            orientation: img.width > img.height ? 'l' : 'p',
            unit: 'px',
            format: [img.width, img.height]
          });
          const c = document.createElement('canvas');
          c.width = img.width;
          c.height = img.height;
          c.getContext('2d').drawImage(img, 0, 0);
          const data = c.toDataURL('image/jpeg', 0.92);
          pdf.addImage(data, 'JPEG', 0, 0, img.width, img.height);
          pdf.save('rasm.pdf');
          toast('PDF yuklab olindi!', 'success');
        } catch (e) {
          toast('PDF xatolik: ' + e.message, 'error');
        } finally {
          showLoading(false);
        }
        return;
      }

      const c = document.createElement('canvas');
      c.width = img.width;
      c.height = img.height;
      c.getContext('2d').drawImage(img, 0, 0);
      const ext = format === 'image/png' ? 'png' : format === 'image/webp' ? 'webp' : 'jpg';
      downloadCanvas(c, `konvertatsiya.${ext}`, format, quality);
      toast('Yuklab olindi!', 'success');
    });
  }

  // ---------- QR CODE ----------
  function initQR() {
    const typeSelect = $('#qr-type');
    const groups = {
      text: $('#qr-text-group'),
      wifi: $('#qr-wifi-group'),
      phone: $('#qr-phone-group'),
      email: $('#qr-email-group')
    };

    typeSelect.addEventListener('change', () => {
      Object.values(groups).forEach(g => g.classList.add('hidden'));
      groups[typeSelect.value]?.classList.remove('hidden');
    });

    $('#qr-size').addEventListener('input', (e) => {
      $('#qr-size-val').textContent = e.target.value + 'px';
    });

    $('#qr-generate').addEventListener('click', () => {
      let content = '';
      const type = typeSelect.value;

      if (type === 'text') {
        content = $('#qr-text').value.trim();
        if (!content) { toast('Matn kiriting', 'error'); return; }
      } else if (type === 'wifi') {
        const ssid = $('#wifi-ssid').value.trim();
        const pass = $('#wifi-pass').value;
        const enc = $('#wifi-enc').value;
        if (!ssid) { toast('SSID kiriting', 'error'); return; }
        content = `WIFI:T:${enc};S:${ssid};P:${pass};;`;
      } else if (type === 'phone') {
        const phone = $('#qr-phone').value.trim();
        if (!phone) { toast('Telefon kiriting', 'error'); return; }
        content = `tel:${phone}`;
      } else if (type === 'email') {
        const email = $('#qr-email').value.trim();
        const subj = $('#qr-email-subject').value.trim();
        if (!email) { toast('Email kiriting', 'error'); return; }
        content = `mailto:${email}${subj ? '?subject=' + encodeURIComponent(subj) : ''}`;
      }

      const size = +$('#qr-size').value;
      const color = $('#qr-color').value;
      const bg = $('#qr-bg').value;

      const preview = $('#qr-preview');
      preview.innerHTML = '<div id="qrcode"></div>';

      if (state.qrInstance) {
        try { state.qrInstance.clear(); } catch (_) {}
      }

      state.qrInstance = new QRCode($('#qrcode'), {
        text: content,
        width: size,
        height: size,
        colorDark: color,
        colorLight: bg,
        correctLevel: QRCode.CorrectLevel.H
      });

      $('#qr-download').disabled = false;
      toast('QR kod yaratildi!', 'success');
    });

    $('#qr-download').addEventListener('click', () => {
      const img = $('#qrcode img') || $('#qrcode canvas');
      if (!img) return;
      const link = document.createElement('a');
      link.download = 'qr-kod.png';
      link.href = img.src || img.toDataURL('image/png');
      link.click();
      toast('QR kod yuklab olindi!', 'success');
    });
  }

  // ---------- STICKER ----------
  function initSticker() {
    const canvas = $('#sticker-canvas');
    const ctx = canvas.getContext('2d');
    const placeholder = $('#sticker-placeholder');

    function ensureCanvas() {
      if (!canvas.width) {
        canvas.width = 600;
        canvas.height = 600;
        ctx.fillStyle = '#1a1a2e';
        ctx.fillRect(0, 0, 600, 600);
        placeholder.classList.add('hidden');
      }
    }

    function renderSticker() {
      ensureCanvas();
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      if (state.sticker.img) {
        // Fit image
        const img = state.sticker.img;
        const scale = Math.min(canvas.width / img.width, canvas.height / img.height);
        const w = img.width * scale;
        const h = img.height * scale;
        const x = (canvas.width - w) / 2;
        const y = (canvas.height - h) / 2;
        ctx.drawImage(img, x, y, w, h);
      } else {
        ctx.fillStyle = '#1a1a2e';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }

      // Shapes
      state.sticker.shapes.forEach(s => {
        ctx.save();
        if ($('#sticker-shadow').checked) {
          ctx.shadowColor = 'rgba(0,0,0,0.4)';
          ctx.shadowBlur = 8;
          ctx.shadowOffsetY = 4;
        }
        ctx.fillStyle = s.color;
        if (s.type === 'rect') {
          ctx.fillRect(s.x - s.size / 2, s.y - s.size / 2, s.size, s.size * 0.7);
        } else if (s.type === 'circle') {
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.size / 2, 0, Math.PI * 2);
          ctx.fill();
        } else if (s.type === 'triangle') {
          ctx.beginPath();
          ctx.moveTo(s.x, s.y - s.size / 2);
          ctx.lineTo(s.x + s.size / 2, s.y + s.size / 2);
          ctx.lineTo(s.x - s.size / 2, s.y + s.size / 2);
          ctx.closePath();
          ctx.fill();
        } else if (s.type === 'star') {
          drawStar(ctx, s.x, s.y, 5, s.size / 2, s.size / 4);
          ctx.fill();
        }
        if ($('#sticker-border').checked) {
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 4;
          ctx.stroke();
        }
        ctx.restore();
      });

      // Texts
      state.sticker.texts.forEach(t => {
        ctx.save();
        if ($('#sticker-shadow').checked) {
          ctx.shadowColor = 'rgba(0,0,0,0.5)';
          ctx.shadowBlur = 6;
        }
        ctx.font = `bold ${t.size}px Inter, sans-serif`;
        ctx.fillStyle = t.color;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        if ($('#sticker-border').checked) {
          ctx.strokeStyle = '#000';
          ctx.lineWidth = 4;
          ctx.strokeText(t.text, t.x, t.y);
        }
        ctx.fillText(t.text, t.x, t.y);
        ctx.restore();
      });
    }

    function drawStar(ctx, cx, cy, spikes, outer, inner) {
      let rot = Math.PI / 2 * 3;
      let x, y;
      ctx.beginPath();
      ctx.moveTo(cx, cy - outer);
      for (let i = 0; i < spikes; i++) {
        x = cx + Math.cos(rot) * outer;
        y = cy + Math.sin(rot) * outer;
        ctx.lineTo(x, y);
        rot += Math.PI / spikes;
        x = cx + Math.cos(rot) * inner;
        y = cy + Math.sin(rot) * inner;
        ctx.lineTo(x, y);
        rot += Math.PI / spikes;
      }
      ctx.lineTo(cx, cy - outer);
      ctx.closePath();
    }

    setupDropZone($('#sticker-upload-zone'), $('#sticker-file'), (img) => {
      state.sticker.img = img;
      canvas.width = Math.min(img.width, 800);
      canvas.height = Math.min(img.height, 800);
      if (img.width > 800 || img.height > 800) {
        const scale = Math.min(800 / img.width, 800 / img.height);
        canvas.width = img.width * scale;
        canvas.height = img.height * scale;
      }
      renderSticker();
      placeholder.classList.add('hidden');
      toast('Fon rasm yuklandi', 'success');
    });

    $$('.shape-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        ensureCanvas();
        placeholder.classList.add('hidden');
        state.sticker.shapes.push({
          type: btn.dataset.shape,
          color: $('#shape-color').value,
          size: +$('#shape-size').value,
          x: canvas.width / 2 + (Math.random() - 0.5) * 100,
          y: canvas.height / 2 + (Math.random() - 0.5) * 100
        });
        renderSticker();
      });
    });

    $('#add-sticker-text').addEventListener('click', () => {
      const text = $('#sticker-text').value.trim();
      if (!text) return;
      ensureCanvas();
      placeholder.classList.add('hidden');
      state.sticker.texts.push({
        text,
        color: $('#sticker-text-color').value,
        size: +$('#sticker-text-size').value,
        x: canvas.width / 2,
        y: canvas.height / 2
      });
      renderSticker();
      toast('Matn qo\'shildi', 'success');
    });

    $('#sticker-border, #sticker-shadow').forEach?.(el => {}); // silence
    $('#sticker-border')?.addEventListener('change', renderSticker);
    $('#sticker-shadow')?.addEventListener('change', renderSticker);

    $('#sticker-download').addEventListener('click', () => {
      if (!state.sticker.img && state.sticker.shapes.length === 0 && state.sticker.texts.length === 0) {
        toast('Avval kontent qo\'shing', 'error');
        return;
      }
      downloadCanvas(canvas, 'stiker.png');
      toast('Stiker yuklab olindi!', 'success');
    });

    $('#sticker-clear').addEventListener('click', () => {
      state.sticker.img = null;
      state.sticker.shapes = [];
      state.sticker.texts = [];
      canvas.width = 0;
      canvas.height = 0;
      placeholder.classList.remove('hidden');
      toast('Tozalandi');
    });
  }

  // ---------- TEXT CHECKER ----------
  function initText() {
    // Simple Uzbek + common misspellings dictionary for demo
    const corrections = {
      // Common typos / misspellings (Uzbek + mixed)
      'salom': 'salom',
      'assalomu': 'assalomu',
      'alaykum': 'alaykum',
      'rahmat': 'rahmat',
      'iltimos': 'iltimos',
      'kechirasiz': 'kechirasiz',
      'yaxshi': 'yaxshi',
      'yomon': 'yomon',
      'bugun': 'bugun',
      'ertaga': 'ertaga',
      'kecha': 'kecha',
      'hozir': 'hozir',
      'keyin': 'keyin',
      'oldin': 'oldin',
      'qayerda': 'qayerda',
      'qachon': 'qachon',
      'nima': 'nima',
      'kim': 'kim',
      'qanday': 'qanday',
      'nega': 'nega',
      'chunki': 'chunki',
      'lekin': 'lekin',
      'yoki': 'yoki',
      'ham': 'ham',
      'va': 'va',
      'bilan': 'bilan',
      'uchun': 'uchun',
      'haqida': 'haqida',
      'bo\'yicha': 'bo\'yicha',
      'rasm': 'rasm',
      'rasim': 'rasm',
      'surat': 'surat',
      'suraat': 'surat',
      'kod': 'kod',
      'code': 'kod',
      'matn': 'matn',
      'matin': 'matn',
      'xato': 'xato',
      'xota': 'xato',
      'to\'g\'ri': 'to\'g\'ri',
      'togri': 'to\'g\'ri',
      'tog\'ri': 'to\'g\'ri',
      'o\'zgartirish': 'o\'zgartirish',
      'uzgartirish': 'o\'zgartirish',
      'olcham': 'o\'lcham',
      'o\'lcham': 'o\'lcham',
      'format': 'format',
      'stiker': 'stiker',
      'sticker': 'stiker',
      'yuklash': 'yuklash',
      'yuklab': 'yuklab',
      'olish': 'olish',
      'yaratish': 'yaratish',
      'yarat': 'yaratish',
      'tekshirish': 'tekshirish',
      'tekshir': 'tekshirish',
      'tahrirlash': 'tahrirlash',
      'tahrir': 'tahrirlash',
      'filtr': 'filtr',
      'filter': 'filtr',
      'hello': 'salom',
      'thx': 'rahmat',
      'thanks': 'rahmat',
      'pls': 'iltimos',
      'please': 'iltimos',
      'ok': 'yaxshi',
      'okay': 'yaxshi',
      // Extra common mistakes
      'men': 'men',
      'sen': 'sen',
      'u': 'u',
      'biz': 'biz',
      'siz': 'siz',
      'ular': 'ular',
      'bu': 'bu',
      'shu': 'shu',
      'o\'sha': 'o\'sha',
      'osha': 'o\'sha',
      'kerak': 'kerak',
      'mumkin': 'mumkin',
      'boladi': 'bo\'ladi',
      'bo\'ladi': 'bo\'ladi',
      'emas': 'emas',
      'yo\'q': 'yo\'q',
      'yoq': 'yo\'q',
      'ha': 'ha',
      'bor': 'bor',
      'yo\'q': 'yo\'q'
    };

    // Additional simple rules
    function checkWord(word) {
      const lower = word.toLowerCase().replace(/[.,!?;:'"]/g, '');
      if (corrections[lower] && corrections[lower] !== lower) {
        return corrections[lower];
      }
      // Detect repeated letters (e.g. "saloom" -> "salom")
      if (/(.)\1{2,}/.test(lower)) {
        const fixed = lower.replace(/(.)\1{2,}/g, '$1$1');
        if (corrections[fixed]) return corrections[fixed];
        return fixed;
      }
      return null;
    }

    $('#check-text').addEventListener('click', () => {
      const text = $('#text-input').value;
      if (!text.trim()) {
        toast('Matn kiriting', 'error');
        return;
      }

      showLoading(true);
      setTimeout(() => {
        const words = text.split(/(\s+)/);
        const errors = [];
        let corrected = '';
        let wordCount = 0;
        let errorCount = 0;

        words.forEach(w => {
          if (/^\s+$/.test(w)) {
            corrected += w;
            return;
          }
          wordCount++;
          const suggestion = checkWord(w);
          if (suggestion) {
            errorCount++;
            errors.push({ original: w, suggestion, context: w });
            corrected += suggestion;
          } else {
            corrected += w;
          }
        });

        const results = $('#text-results');
        let html = `
          <div class="stats-bar">
            <div class="stat">So'zlar: <strong>${wordCount}</strong></div>
            <div class="stat">Xatolar: <strong>${errorCount}</strong></div>
            <div class="stat">Belgilar: <strong>${text.length}</strong></div>
          </div>
        `;

        if (errors.length === 0) {
          html += `<div class="results-placeholder" style="min-height:180px">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#22c55e" stroke-width="2"><path d="M20 6L9 17l-5-5"/></svg>
            <p style="color:var(--success)">Xato topilmadi! Matn yaxshi ko'rinadi.</p>
          </div>`;
        } else {
          html += `<h4 style="margin-bottom:12px;font-size:0.95rem">Topilgan xatolar:</h4>`;
          errors.forEach(e => {
            html += `<div class="error-item">
              <span class="word">${e.original}</span> → <span class="suggestion">${e.suggestion}</span>
            </div>`;
          });
          html += `<div style="margin-top:16px">
            <h4 style="margin-bottom:8px;font-size:0.95rem">To'g'rilangan matn:</h4>
            <textarea class="input textarea" rows="6" id="corrected-text">${corrected}</textarea>
            <button class="btn btn-sm btn-primary" style="margin-top:8px" id="apply-correction">Matnga qo'llash</button>
          </div>`;
        }

        results.innerHTML = html;

        const applyBtn = $('#apply-correction');
        if (applyBtn) {
          applyBtn.addEventListener('click', () => {
            $('#text-input').value = $('#corrected-text').value;
            toast('To\'g\'rilangan matn qo\'llandi', 'success');
          });
        }

        showLoading(false);
        toast(errorCount ? `${errorCount} ta xato topildi` : 'Xato yo\'q', errorCount ? 'error' : 'success');
      }, 400);
    });

    $('#clear-text').addEventListener('click', () => {
      $('#text-input').value = '';
      $('#text-results').innerHTML = `<div class="results-placeholder">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 7V4h16v3"/><path d="M9 20h6"/><path d="M12 4v16"/></svg>
        <p>Tekshirish natijalari bu yerda ko'rinadi</p>
      </div>`;
    });

    $('#copy-text').addEventListener('click', () => {
      const t = $('#text-input').value;
      if (!t) { toast('Matn yo\'q', 'error'); return; }
      navigator.clipboard.writeText(t).then(() => toast('Nusxa olindi!', 'success'));
    });
  }

  // ---------- FILTERS ----------
  function initFilters() {
    const canvas = $('#filter-canvas');
    const ctx = canvas.getContext('2d');
    const placeholder = $('#filter-placeholder');

    const filters = {
      none: 'none',
      grayscale: 'grayscale(100%)',
      sepia: 'sepia(80%)',
      invert: 'invert(100%)',
      blur: 'blur(3px)',
      brightness: 'brightness(130%)',
      contrast: 'contrast(140%)',
      saturate: 'saturate(180%)',
      hue: 'hue-rotate(90deg)',
      vintage: 'sepia(40%) contrast(110%) brightness(90%)',
      cool: 'saturate(80%) hue-rotate(180deg) brightness(105%)',
      warm: 'sepia(30%) saturate(140%) brightness(105%)'
    };

    setupDropZone($('#filter-upload-zone'), $('#filter-file'), (img) => {
      state.filter.img = img;
      state.filter.current = 'none';
      canvas.width = img.width;
      canvas.height = img.height;
      ctx.filter = 'none';
      ctx.drawImage(img, 0, 0);
      placeholder.classList.add('hidden');
      $$('.filter-btn').forEach(b => b.classList.remove('active'));
      $$('.filter-btn[data-filter="none"]')[0]?.classList.add('active');
      toast('Rasm yuklandi', 'success');
    });

    $$('.filter-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        if (!state.filter.img) { toast('Avval rasm yuklang', 'error'); return; }
        $$('.filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        state.filter.current = btn.dataset.filter;
        ctx.filter = filters[btn.dataset.filter] || 'none';
        ctx.drawImage(state.filter.img, 0, 0);
      });
    });

    $('#filter-download').addEventListener('click', () => {
      if (!state.filter.img) { toast('Avval rasm yuklang', 'error'); return; }
      // Re-render without CSS filter limitation for download
      const c = document.createElement('canvas');
      c.width = canvas.width;
      c.height = canvas.height;
      const cctx = c.getContext('2d');
      cctx.filter = filters[state.filter.current] || 'none';
      cctx.drawImage(state.filter.img, 0, 0);
      downloadCanvas(c, `filtr-${state.filter.current}.png`);
      toast('Yuklab olindi!', 'success');
    });
  }

  // ---------- CROP ----------
  function initCrop() {
    const canvas = $('#crop-canvas');
    const ctx = canvas.getContext('2d');
    const placeholder = $('#crop-placeholder');
    let cropImg = null;

    function getCropValues() {
      return {
        left: +$('#crop-left').value / 100,
        right: +$('#crop-right').value / 100,
        top: +$('#crop-top').value / 100,
        bottom: +$('#crop-bottom').value / 100
      };
    }

    function previewCrop() {
      if (!cropImg) return;
      const c = getCropValues();
      const sx = cropImg.width * c.left;
      const sy = cropImg.height * c.top;
      const sw = cropImg.width * (1 - c.left - c.right);
      const sh = cropImg.height * (1 - c.top - c.bottom);
      if (sw < 1 || sh < 1) return;
      canvas.width = sw;
      canvas.height = sh;
      ctx.drawImage(cropImg, sx, sy, sw, sh, 0, 0, sw, sh);
    }

    setupDropZone($('#crop-upload-zone'), $('#crop-file'), (img) => {
      cropImg = img;
      ['left','right','top','bottom'].forEach(k => {
        $(`#crop-${k}`).value = 0;
        $(`#crop-${k}-val`).textContent = '0%';
      });
      canvas.width = img.width;
      canvas.height = img.height;
      ctx.drawImage(img, 0, 0);
      placeholder.classList.add('hidden');
      toast('Rasm yuklandi', 'success');
    });

    ['left','right','top','bottom'].forEach(k => {
      $(`#crop-${k}`).addEventListener('input', (e) => {
        $(`#crop-${k}-val`).textContent = e.target.value + '%';
        previewCrop();
      });
    });

    $('#crop-center').addEventListener('click', () => {
      ['left','right','top','bottom'].forEach(k => {
        $(`#crop-${k}`).value = 10;
        $(`#crop-${k}-val`).textContent = '10%';
      });
      previewCrop();
    });

    $('#crop-square').addEventListener('click', () => {
      if (!cropImg) return;
      const side = Math.min(cropImg.width, cropImg.height);
      const lx = ((cropImg.width - side) / 2) / cropImg.width * 100;
      const ty = ((cropImg.height - side) / 2) / cropImg.height * 100;
      $('#crop-left').value = Math.round(lx);
      $('#crop-right').value = Math.round(lx);
      $('#crop-top').value = Math.round(ty);
      $('#crop-bottom').value = Math.round(ty);
      ['left','right','top','bottom'].forEach(k => {
        $(`#crop-${k}-val`).textContent = $(`#crop-${k}`).value + '%';
      });
      previewCrop();
    });

    $('#crop-reset').addEventListener('click', () => {
      ['left','right','top','bottom'].forEach(k => {
        $(`#crop-${k}`).value = 0;
        $(`#crop-${k}-val`).textContent = '0%';
      });
      if (cropImg) {
        canvas.width = cropImg.width;
        canvas.height = cropImg.height;
        ctx.drawImage(cropImg, 0, 0);
      }
    });

    $('#crop-apply').addEventListener('click', () => {
      previewCrop();
      toast('Kesildi', 'success');
    });

    $('#crop-download').addEventListener('click', () => {
      if (!cropImg) { toast('Avval rasm yuklang', 'error'); return; }
      downloadCanvas(canvas, 'kesilgan-rasm.png');
      toast('Yuklab olindi!', 'success');
    });
  }

  // ---------- COMPRESS ----------
  function initCompress() {
    let compressImg = null;
    let compressFile = null;
    let compressFormat = 'image/jpeg';

    setupDropZone($('#compress-upload-zone'), $('#compress-file'), (img, file) => {
      compressImg = img;
      compressFile = file;
      const preview = $('#compress-preview');
      $('#compress-img').src = img.src;
      preview.style.display = 'block';
      const sizeKB = (file.size / 1024).toFixed(1);
      $('#compress-info').textContent = `${img.width}×${img.height} • ${sizeKB} KB`;
      $('#compress-download').disabled = false;
      $('#compress-result').style.display = 'none';
      toast('Rasm yuklandi', 'success');
    });

    $('#compress-quality').addEventListener('input', (e) => {
      $('#compress-quality-val').textContent = e.target.value + '%';
    });
    $('#compress-maxw').addEventListener('input', (e) => {
      $('#compress-maxw-val').textContent = e.target.value;
    });

    $$('.compress-fmt').forEach(btn => {
      btn.addEventListener('click', () => {
        $$('.compress-fmt').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        compressFormat = btn.dataset.format;
      });
    });

    $('#compress-download').addEventListener('click', () => {
      if (!compressImg) return;
      const quality = +$('#compress-quality').value / 100;
      const maxW = +$('#compress-maxw').value;
      let w = compressImg.width;
      let h = compressImg.height;
      if (w > maxW) {
        h = Math.round(h * (maxW / w));
        w = maxW;
      }
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      c.getContext('2d').drawImage(compressImg, 0, 0, w, h);
      const mime = compressFormat;
      const dataUrl = c.toDataURL(mime, quality);
      // Approximate size
      const approxKB = Math.round((dataUrl.length * 0.75) / 1024);
      const origKB = compressFile ? (compressFile.size / 1024).toFixed(1) : '?';
      $('#compress-result').style.display = 'block';
      $('#compress-result').textContent = `Natija: ~${approxKB} KB (asl: ${origKB} KB) • ${w}×${h}`;
      const ext = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg';
      const link = document.createElement('a');
      link.download = `siqilgan.${ext}`;
      link.href = dataUrl;
      link.click();
      toast('Siqilgan rasm yuklab olindi!', 'success');
    });
  }

  // ---------- WATERMARK ----------
  function initWatermark() {
    const canvas = $('#wm-canvas');
    const ctx = canvas.getContext('2d');
    const placeholder = $('#wm-placeholder');
    let wmImg = null;
    let wmPos = 'br';

    function drawWm() {
      if (!wmImg) return;
      canvas.width = wmImg.width;
      canvas.height = wmImg.height;
      ctx.drawImage(wmImg, 0, 0);
      const text = $('#wm-text').value || '©';
      const size = +$('#wm-size').value;
      const color = $('#wm-color').value;
      const opacity = +$('#wm-opacity').value / 100;
      ctx.font = `bold ${size}px Inter, sans-serif`;
      ctx.fillStyle = color;
      ctx.globalAlpha = opacity;
      const pad = 20;
      const metrics = ctx.measureText(text);
      const tw = metrics.width;
      const th = size;

      if (wmPos === 'tile') {
        for (let y = pad; y < canvas.height; y += th * 3) {
          for (let x = pad; x < canvas.width; x += tw * 2.5) {
            ctx.fillText(text, x, y);
          }
        }
      } else {
        let x = pad, y = canvas.height - pad;
        if (wmPos === 'br') { x = canvas.width - tw - pad; y = canvas.height - pad; }
        if (wmPos === 'bl') { x = pad; y = canvas.height - pad; }
        if (wmPos === 'tr') { x = canvas.width - tw - pad; y = th + pad; }
        if (wmPos === 'tl') { x = pad; y = th + pad; }
        if (wmPos === 'center') { x = (canvas.width - tw) / 2; y = canvas.height / 2; }
        ctx.fillText(text, x, y);
      }
      ctx.globalAlpha = 1;
    }

    setupDropZone($('#wm-upload-zone'), $('#wm-file'), (img) => {
      wmImg = img;
      drawWm();
      placeholder.classList.add('hidden');
      toast('Rasm yuklandi', 'success');
    });

    $$('.wm-pos').forEach(btn => {
      btn.addEventListener('click', () => {
        $$('.wm-pos').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        wmPos = btn.dataset.pos;
        drawWm();
      });
    });

    $('#wm-opacity').addEventListener('input', (e) => {
      $('#wm-opacity-val').textContent = e.target.value + '%';
      drawWm();
    });
    ['wm-text', 'wm-color', 'wm-size'].forEach(id => {
      $(`#${id}`).addEventListener('input', drawWm);
    });

    $('#wm-apply').addEventListener('click', () => {
      drawWm();
      toast('Suv belgisi qo‘llandi', 'success');
    });
    $('#wm-download').addEventListener('click', () => {
      if (!wmImg) { toast('Avval rasm yuklang', 'error'); return; }
      downloadCanvas(canvas, 'suv-belgisi.png');
      toast('Yuklab olindi!', 'success');
    });
  }

  // ---------- BORDERS ----------
  function initBorders() {
    const canvas = $('#border-canvas');
    const ctx = canvas.getContext('2d');
    const placeholder = $('#border-placeholder');
    let borderImg = null;

    function drawBorder() {
      if (!borderImg) return;
      const bw = +$('#border-width').value;
      const color = $('#border-color').value;
      const radius = +$('#border-radius').value;
      const w = borderImg.width + bw * 2;
      const h = borderImg.height + bw * 2;
      canvas.width = w;
      canvas.height = h;
      ctx.fillStyle = color;
      if (radius > 0) {
        const r = Math.min(radius, w / 2, h / 2);
        ctx.beginPath();
        ctx.moveTo(r, 0);
        ctx.arcTo(w, 0, w, h, r);
        ctx.arcTo(w, h, 0, h, r);
        ctx.arcTo(0, h, 0, 0, r);
        ctx.arcTo(0, 0, w, 0, r);
        ctx.closePath();
        ctx.fill();
        ctx.save();
        ctx.beginPath();
        const ir = Math.max(0, r - bw);
        ctx.moveTo(bw + ir, bw);
        ctx.arcTo(w - bw, bw, w - bw, h - bw, ir);
        ctx.arcTo(w - bw, h - bw, bw, h - bw, ir);
        ctx.arcTo(bw, h - bw, bw, bw, ir);
        ctx.arcTo(bw, bw, w - bw, bw, ir);
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(borderImg, bw, bw);
        ctx.restore();
      } else {
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(borderImg, bw, bw);
      }
    }

    setupDropZone($('#border-upload-zone'), $('#border-file'), (img) => {
      borderImg = img;
      drawBorder();
      placeholder.classList.add('hidden');
      toast('Rasm yuklandi', 'success');
    });

    $('#border-width').addEventListener('input', (e) => {
      $('#border-width-val').textContent = e.target.value + 'px';
      drawBorder();
    });
    $('#border-radius').addEventListener('input', (e) => {
      $('#border-radius-val').textContent = e.target.value + 'px';
      drawBorder();
    });
    $('#border-color').addEventListener('input', drawBorder);

    $$('.border-style').forEach(btn => {
      btn.addEventListener('click', () => {
        $('#border-width').value = btn.dataset.w;
        $('#border-width-val').textContent = btn.dataset.w + 'px';
        $('#border-color').value = btn.dataset.c;
        $('#border-radius').value = btn.dataset.r;
        $('#border-radius-val').textContent = btn.dataset.r + 'px';
        drawBorder();
      });
    });

    $('#border-apply').addEventListener('click', () => {
      drawBorder();
      toast('Ramka qo‘llandi', 'success');
    });
    $('#border-download').addEventListener('click', () => {
      if (!borderImg) { toast('Avval rasm yuklang', 'error'); return; }
      downloadCanvas(canvas, 'ramka-rasm.png');
      toast('Yuklab olindi!', 'success');
    });
  }

  // ---------- INIT ----------
  function init() {
    // Loading simulation
    let progress = 0;
    const bar = $('#progress-bar');
    const interval = setInterval(() => {
      progress += Math.random() * 25 + 5;
      if (progress >= 100) {
        progress = 100;
        clearInterval(interval);
        setTimeout(() => {
          $('#loading-overlay').classList.add('hidden');
        }, 200);
      }
      bar.style.width = progress + '%';
    }, 80);

    // Navigation
    $$('.nav-item').forEach(btn => {
      btn.addEventListener('click', () => navigate(btn.dataset.section));
    });
    $$('[data-goto]').forEach(el => {
      el.addEventListener('click', () => navigate(el.dataset.goto));
    });

    // Mobile menu
    const overlay = document.createElement('div');
    overlay.className = 'sidebar-overlay';
    document.body.appendChild(overlay);

    $('#menu-btn').addEventListener('click', () => {
      $('#sidebar').classList.add('open');
      overlay.classList.add('show');
    });
    $('#sidebar-close').addEventListener('click', () => {
      $('#sidebar').classList.remove('open');
      overlay.classList.remove('show');
    });
    overlay.addEventListener('click', () => {
      $('#sidebar').classList.remove('open');
      overlay.classList.remove('show');
    });

    // Fullscreen
    $('#fullscreen-btn').addEventListener('click', () => {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen?.();
      } else {
        document.exitFullscreen?.();
      }
    });

    initTheme();
    initEditor();
    initResize();
    initConvert();
    initQR();
    initSticker();
    initText();
    initFilters();
    initCrop();
    initCompress();
    initWatermark();
    initBorders();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
