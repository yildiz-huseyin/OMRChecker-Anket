// Advanced OMR Scanner & Mobile Camera Module
window.OMRScanner = (function () {
  let stream = null;
  let torchOn = false;
  let currentImage = null;
  let corners = [
    { x: 0.05, y: 0.05 },
    { x: 0.95, y: 0.05 },
    { x: 0.95, y: 0.95 },
    { x: 0.05, y: 0.95 }
  ];
  let batchImages = [];
  let pendingResult = null;

  function init() {
    document.getElementById('btnOpenCamera').addEventListener('click', openCamera);
    document.getElementById('btnCloseCamera').addEventListener('click', closeCamera);
    document.getElementById('btnToggleTorch').addEventListener('click', toggleTorch);
    document.getElementById('btnCapturePhoto').addEventListener('click', capturePhoto);
    document.getElementById('inputGalleryFiles').addEventListener('change', handleGalleryFiles);
    document.getElementById('btnBatchProcess').addEventListener('click', processBatchAll);
    document.getElementById('btnAutoDetectCorners').addEventListener('click', () => {
      if (!currentImage) return;
      autoDetectCorners(currentImage);
      renderCornerHandles();
    });
    document.getElementById('btnRunOmr').addEventListener('click', () => {
      if (!currentImage) return;
      pendingResult = runOmrPipeline(currentImage, corners);
      renderReview(pendingResult);
    });
    document.getElementById('btnSaveResult').addEventListener('click', savePendingResult);
  }

  async function openCamera() {
    const modal = document.getElementById('cameraModal');
    const video = document.getElementById('cameraVideo');
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } },
        audio: false
      });
      video.srcObject = stream;
      torchOn = false;
      modal.classList.remove('hidden');
    } catch (err) {
      alert('Kamera açılamadı: ' + err.message);
    }
  }

  function closeCamera() {
    if (stream) {
      stream.getTracks().forEach(t => t.stop());
      stream = null;
    }
    document.getElementById('cameraModal').classList.add('hidden');
  }

  async function toggleTorch() {
    if (!stream) return;
    const track = stream.getVideoTracks()[0];
    if (!track) return;
    try {
      torchOn = !torchOn;
      await track.applyConstraints({ advanced: [{ torch: torchOn }] });
    } catch {
      alert('Bu cihazda flaş (torch) kontrolü desteklenmiyor.');
    }
  }

  function capturePhoto() {
    const video = document.getElementById('cameraVideo');
    if (navigator.vibrate) navigator.vibrate(80);
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
    const img = new Image();
    img.onload = () => {
      closeCamera();
      loadImageToWorkspace(img);
    };
    img.src = canvas.toDataURL('image/jpeg', 0.92);
  }

  function handleGalleryFiles(e) {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    batchImages = [];
    const thumbs = document.getElementById('batchThumbs');
    thumbs.innerHTML = '';
    document.getElementById('batchQueueBox').classList.remove('hidden');
    document.getElementById('batchCountLabel').textContent = `${files.length} fotoğraf seçildi`;

    files.forEach((file, idx) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          batchImages.push(img);
          const thumb = document.createElement('img');
          thumb.src = reader.result;
          thumb.onclick = () => {
            thumbs.querySelectorAll('img').forEach(i => i.classList.remove('active'));
            thumb.classList.add('active');
            loadImageToWorkspace(img);
          };
          thumbs.appendChild(thumb);
          if (idx === 0) {
            thumb.classList.add('active');
            loadImageToWorkspace(img);
          }
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function loadImageToWorkspace(img) {
    currentImage = img;
    document.getElementById('omrWorkspace').classList.remove('hidden');
    const canvas = document.getElementById('omrPreviewCanvas');
    // Auto-scale small/low-res photos to working size
    const targetW = Math.max(800, Math.min(1200, img.width));
    const scale = targetW / img.width;
    canvas.width = targetW;
    canvas.height = Math.round(img.height * scale);
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    autoDetectCorners(img);
    renderCornerHandles();
    pendingResult = runOmrPipeline(img, corners);
    renderReview(pendingResult);
  }

  function autoDetectCorners(img) {
    // Analyze downsampled grayscale to locate dark fiducial markers in 4 quadrants
    const w = 200, h = Math.round((img.height / img.width) * 200);
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0, w, h);
    const data = ctx.getImageData(0, 0, w, h).data;

    const findDarkest = (x0, y0, x1, y1) => {
      let bestX = (x0 + x1) / 2, bestY = (y0 + y1) / 2, minLum = 255;
      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          const idx = (y * w + x) * 4;
          const lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
          if (lum < minLum) {
            minLum = lum;
            bestX = x;
            bestY = y;
          }
        }
      }
      return { x: bestX / w, y: bestY / h };
    };

    const qw = Math.floor(w * 0.25), qh = Math.floor(h * 0.25);
    corners = [
      findDarkest(2, 2, qw, qh),
      findDarkest(w - qw, 2, w - 2, qh),
      findDarkest(w - qw, h - qh, w - 2, h - 2),
      findDarkest(2, h - qh, qw, h - 2)
    ];
  }

  function renderCornerHandles() {
    const layer = document.getElementById('cornerHandlesLayer');
    layer.innerHTML = '';
    corners.forEach((pt, idx) => {
      const handle = document.createElement('div');
      handle.className = 'corner-handle';
      handle.style.left = (pt.x * 100) + '%';
      handle.style.top = (pt.y * 100) + '%';

      let dragging = false;
      handle.addEventListener('pointerdown', (e) => {
        dragging = true;
        handle.setPointerCapture(e.pointerId);
      });
      handle.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        const rect = layer.getBoundingClientRect();
        pt.x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        pt.y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
        handle.style.left = (pt.x * 100) + '%';
        handle.style.top = (pt.y * 100) + '%';
      });
      handle.addEventListener('pointerup', () => { dragging = false; });
      layer.appendChild(handle);
    });
  }

  function runOmrPipeline(img, normCorners) {
    const outW = 800, outH = 1120;
    const srcC = document.createElement('canvas');
    srcC.width = Math.max(800, img.width);
    srcC.height = Math.round(img.height * (srcC.width / img.width));
    const sCtx = srcC.getContext('2d');
    sCtx.drawImage(img, 0, 0, srcC.width, srcC.height);
    const sData = sCtx.getImageData(0, 0, srcC.width, srcC.height).data;

    // Bilinear interpolation perspective warp
    const warped = new Float32Array(outW * outH);
    const p0 = { x: normCorners[0].x * srcC.width, y: normCorners[0].y * srcC.height };
    const p1 = { x: normCorners[1].x * srcC.width, y: normCorners[1].y * srcC.height };
    const p2 = { x: normCorners[2].x * srcC.width, y: normCorners[2].y * srcC.height };
    const p3 = { x: normCorners[3].x * srcC.width, y: normCorners[3].y * srcC.height };

    let minL = 255, maxL = 0;
    for (let y = 0; y < outH; y++) {
      const v = y / (outH - 1);
      for (let x = 0; x < outW; x++) {
        const u = x / (outW - 1);
        const sx = (1 - u) * (1 - v) * p0.x + u * (1 - v) * p1.x + u * v * p2.x + (1 - u) * v * p3.x;
        const sy = (1 - u) * (1 - v) * p0.y + u * (1 - v) * p1.y + u * v * p2.y + (1 - u) * v * p3.y;
        const ix = Math.max(0, Math.min(srcC.width - 1, Math.round(sx)));
        const iy = Math.max(0, Math.min(srcC.height - 1, Math.round(sy)));
        const idx = (iy * srcC.width + ix) * 4;
        const lum = 0.299 * sData[idx] + 0.587 * sData[idx + 1] + 0.114 * sData[idx + 2];
        warped[y * outW + x] = lum;
        if (lum < minL) minL = lum;
        if (lum > maxL) maxL = lum;
      }
    }

    // Auto contrast stretch
    const range = Math.max(1, maxL - minL);
    for (let i = 0; i < warped.length; i++) {
      warped[i] = ((warped[i] - minL) / range) * 255;
    }

    // Read questions with row-wise adaptive contrast & center-weighted measurement
    const t = window.AppState.template;
    const choices = window.getChoiceLabels(t);
    const cols = t.columns;
    const perCol = Math.ceil(t.questionCount / cols);
    const answers = {};
    let netCount = 0, emptyCount = 0, multiCount = 0;

    const qTop = Math.round(outH * 0.30);
    const qHeight = Math.round(outH * 0.62);
    const rowH = qHeight / Math.max(1, perCol);
    const colW = (outW * 0.86) / cols;

    for (let q = 1; q <= t.questionCount; q++) {
      const colIdx = Math.floor((q - 1) / perCol);
      const rowIdx = (q - 1) % perCol;
      const baseX = Math.round(outW * 0.07 + colIdx * colW + 40);
      const cy = Math.round(qTop + rowIdx * rowH + rowH * 0.5);
      const stepX = (colW - 60) / Math.max(1, choices.length);

      const scores = choices.map((_, cIdx) => {
        const cx = Math.round(baseX + cIdx * stepX);
        let sum = 0, wSum = 0;
        const r = 7;
        for (let dy = -r; dy <= r; dy++) {
          for (let dx = -r; dx <= r; dx++) {
            const px = Math.max(0, Math.min(outW - 1, cx + dx));
            const py = Math.max(0, Math.min(outH - 1, cy + dy));
            const weight = 1 / (1 + Math.hypot(dx, dy));
            sum += (255 - warped[py * outW + px]) * weight;
            wSum += weight;
          }
        }
        return sum / wSum;
      });

      const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
      const marked = [];
      scores.forEach((sc, i) => {
        if (sc > avg + 22 && sc > 75) marked.push(choices[i]);
      });

      if (marked.length === 1) {
        answers[q] = marked[0];
        netCount++;
      } else if (marked.length === 0) {
        answers[q] = '';
        emptyCount++;
      } else {
        answers[q] = marked[0];
        multiCount++;
      }
    }

    // Default demographics
    const demographics = {};
    t.infoFields.forEach(f => {
      demographics[f.label] = f.options[0] || '';
    });

    return {
      id: 'res_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
      timestamp: new Date().toISOString(),
      demographics,
      answers,
      stats: { net: netCount, empty: emptyCount, multi: multiCount }
    };
  }

  function renderReview(res) {
    const t = window.AppState.template;
    const choices = window.getChoiceLabels(t);
    const summary = document.getElementById('omrQualitySummary');
    summary.innerHTML = `
      <strong>Kalite Özeti:</strong>
      ✅ Net: <b>${res.stats.net}</b> |
      ⬜ Boş: <b>${res.stats.empty}</b> |
      ⚠️ Çoklu: <b>${res.stats.multi}</b>
    `;

    const grid = document.getElementById('omrReviewGrid');
    grid.innerHTML = '';

    // Demographic quick selectors
    t.infoFields.forEach(f => {
      const div = document.createElement('div');
      div.className = 'review-item';
      const sel = document.createElement('select');
      sel.innerHTML = f.options.map(o => `<option value="${o}">${o}</option>`).join('');
      sel.value = res.demographics[f.label] || f.options[0] || '';
      sel.onchange = () => { res.demographics[f.label] = sel.value; };
      div.innerHTML = `<span>${f.label}</span>`;
      div.appendChild(sel);
      grid.appendChild(div);
    });

    // Question answers
    for (let q = 1; q <= t.questionCount; q++) {
      const val = res.answers[q] || '';
      const div = document.createElement('div');
      div.className = `review-item ${val ? '' : 'status-empty'}`;
      const sel = document.createElement('select');
      sel.innerHTML = `<option value="">Boş</option>` + choices.map(c => `<option value="${c}">${c}</option>`).join('');
      sel.value = val;
      sel.onchange = () => { res.answers[q] = sel.value; };
      div.innerHTML = `<span>Soru ${q}</span>`;
      div.appendChild(sel);
      grid.appendChild(div);
    }

    document.getElementById('btnSaveResult').disabled = false;
  }

  function savePendingResult() {
    if (!pendingResult) return;
    window.AppState.results.push(pendingResult);
    window.saveAppState();
    pendingResult = null;
    document.getElementById('btnSaveResult').disabled = true;
    alert('Sonuç kaydedildi!');
    if (window.Analytics) window.Analytics.refresh();
  }

  function processBatchAll() {
    if (batchImages.length === 0) return;
    batchImages.forEach(img => {
      autoDetectCorners(img);
      const res = runOmrPipeline(img, corners);
      window.AppState.results.push(res);
    });
    window.saveAppState();
    alert(`${batchImages.length} form başarıyla okundu ve kaydedildi!`);
    if (window.Analytics) window.Analytics.refresh();
  }

  return { init };
})();
