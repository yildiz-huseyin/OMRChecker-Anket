// Canva-Style Form Designer
window.Designer = (function () {
  function init() {
    bindInputs();
    renderInfoFieldsList();
    renderAnswerKeyGrid();
    renderPaper();
    initDragAndDrop();
  }

  function bindInputs() {
    const t = window.AppState.template;
    const map = [
      ['cfgMode', 'mode', 'value'],
      ['cfgTitle', 'title', 'value'],
      ['cfgSubtitle', 'subtitle', 'value'],
      ['cfgQuestionCount', 'questionCount', 'number'],
      ['cfgChoiceType', 'choiceType', 'value'],
      ['cfgChoiceCount', 'choiceCount', 'number'],
      ['cfgColumns', 'columns', 'number'],
      ['cfgPaperSize', 'paperSize', 'value'],
      ['cfgThemeColor', 'themeColor', 'value'],
      ['cfgFontFamily', 'fontFamily', 'value'],
      ['cfgBubbleShape', 'bubbleShape', 'value'],
      ['cfgTitleAlign', 'titleAlign', 'value'],
      ['cfgOuterBorder', 'outerBorder', 'checked'],
      ['cfgRowShading', 'rowShading', 'checked'],
      ['cfgColDivider', 'colDivider', 'checked'],
      ['cfgWarningStrip', 'warningStrip', 'checked'],
      ['cfgFooterText', 'footerText', 'value']
    ];

    map.forEach(([id, key, type]) => {
      const el = document.getElementById(id);
      if (!el) return;
      if (type === 'checked') el.checked = !!t[key];
      else el.value = t[key];

      el.addEventListener('input', () => {
        let val = type === 'checked' ? el.checked : el.value;
        if (type === 'number') {
          val = Number(val);
          if (key === 'questionCount') val = Math.max(1, Math.min(60, val || 1));
          if (key === 'choiceCount') val = Math.max(2, Math.min(6, val || 2));
        }
        t[key] = val;
        if (key === 'mode' || key === 'questionCount' || key === 'choiceType' || key === 'choiceCount') {
          renderAnswerKeyGrid();
        }
        renderPaper();
        window.saveAppState();
      });
    });

    // Add info field
    document.getElementById('btnAddInfoField').addEventListener('click', () => {
      const labelEl = document.getElementById('newInfoLabel');
      const optsEl = document.getElementById('newInfoOptions');
      const label = labelEl.value.trim();
      const opts = optsEl.value.split(',').map(s => s.trim()).filter(Boolean);
      if (!label || opts.length === 0) return alert('Lütfen alan adı ve en az bir seçenek girin.');
      t.infoFields.push({ id: 'info_' + Date.now(), label, options: opts });
      labelEl.value = '';
      optsEl.value = '';
      renderInfoFieldsList();
      renderPaper();
      window.saveAppState();
    });

    // Logo upload
    document.getElementById('cfgLogoUpload').addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        t.logoDataUrl = reader.result;
        renderPaper();
        window.saveAppState();
      };
      reader.readAsDataURL(file);
    });

    document.getElementById('btnClearLogo').addEventListener('click', () => {
      t.logoDataUrl = null;
      document.getElementById('cfgLogoUpload').value = '';
      renderPaper();
      window.saveAppState();
    });

    // Layout buttons
    document.getElementById('btnCenterBlocks').addEventListener('click', () => {
      ['header', 'info', 'questions'].forEach(k => {
        t.blockOffsets[k].x = 0;
      });
      renderPaper();
      window.saveAppState();
    });

    document.getElementById('btnResetLayout').addEventListener('click', () => {
      t.blockOffsets = { header: { x: 0, y: 0 }, info: { x: 0, y: 0 }, questions: { x: 0, y: 0 } };
      renderPaper();
      window.saveAppState();
    });

    // Print PDF
    document.getElementById('btnPrintPdf').addEventListener('click', () => window.print());

    // 2x HD PNG Download
    document.getElementById('btnDownloadPng').addEventListener('click', download2xPng);

    // Save / Load Template JSON
    document.getElementById('btnSaveTemplate').addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(t, null, 2)], { type: 'application/json' });
      downloadBlob(blob, 'form-sablonu.json');
    });

    document.getElementById('inputLoadTemplate').addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const loaded = JSON.parse(reader.result);
          Object.assign(window.AppState.template, loaded);
          window.saveAppState();
          location.reload();
        } catch {
          alert('Geçersiz şablon JSON dosyası.');
        }
      };
      reader.readAsText(file);
    });
  }

  function renderInfoFieldsList() {
    const list = document.getElementById('infoFieldsList');
    const fields = window.AppState.template.infoFields;
    list.innerHTML = '';
    fields.forEach((f, idx) => {
      const item = document.createElement('div');
      item.className = 'info-field-item';
      item.innerHTML = `
        <div>
          <strong>${escapeHtml(f.label)}</strong>
          <div style="color:var(--text-muted);font-size:11px;">${escapeHtml(f.options.join(', '))}</div>
        </div>
        <div class="info-field-actions">
          <button data-act="up" title="Yukarı">↑</button>
          <button data-act="down" title="Aşağı">↓</button>
          <button data-act="edit" title="Düzenle">✏️</button>
          <button data-act="del" title="Sil">🗑️</button>
        </div>
      `;
      item.querySelector('[data-act="up"]').onclick = () => {
        if (idx === 0) return;
        [fields[idx - 1], fields[idx]] = [fields[idx], fields[idx - 1]];
        renderInfoFieldsList(); renderPaper(); window.saveAppState();
      };
      item.querySelector('[data-act="down"]').onclick = () => {
        if (idx === fields.length - 1) return;
        [fields[idx + 1], fields[idx]] = [fields[idx], fields[idx + 1]];
        renderInfoFieldsList(); renderPaper(); window.saveAppState();
      };
      item.querySelector('[data-act="edit"]').onclick = () => {
        const newLabel = prompt('Alan Adı:', f.label);
        if (newLabel === null) return;
        const newOpts = prompt('Seçenekler (virgülle):', f.options.join(', '));
        if (newOpts === null) return;
        f.label = newLabel.trim() || f.label;
        f.options = newOpts.split(',').map(s => s.trim()).filter(Boolean);
        renderInfoFieldsList(); renderPaper(); window.saveAppState();
      };
      item.querySelector('[data-act="del"]').onclick = () => {
        fields.splice(idx, 1);
        renderInfoFieldsList(); renderPaper(); window.saveAppState();
      };
      list.appendChild(item);
    });
  }

  function renderAnswerKeyGrid() {
    const t = window.AppState.template;
    const box = document.getElementById('answerKeyBox');
    const grid = document.getElementById('answerKeyGrid');
    if (t.mode !== 'test') {
      box.classList.add('hidden');
      return;
    }
    box.classList.remove('hidden');
    const choices = window.getChoiceLabels(t);
    grid.innerHTML = '';
    for (let q = 1; q <= t.questionCount; q++) {
      const div = document.createElement('div');
      div.className = 'ak-item';
      const sel = document.createElement('select');
      sel.innerHTML = `<option value="">-</option>` + choices.map(c => `<option value="${c}">${c}</option>`).join('');
      sel.value = t.answerKey[q] || '';
      sel.onchange = () => {
        t.answerKey[q] = sel.value;
        window.saveAppState();
      };
      div.innerHTML = `<span>${q}.</span>`;
      div.appendChild(sel);
      grid.appendChild(div);
    }
  }

  function renderPaper() {
    const t = window.AppState.template;
    const paper = document.getElementById('formPaper');
    paper.className = `form-paper ${t.paperSize} ${t.outerBorder ? 'has-border' : ''}`;
    paper.style.setProperty('--paper-theme', t.themeColor);
    paper.style.fontFamily = t.fontFamily;

    // Header
    const blockHeader = document.getElementById('blockHeader');
    blockHeader.style.transform = `translate(${t.blockOffsets.header.x}px, ${t.blockOffsets.header.y}px)`;
    blockHeader.innerHTML = `
      <div class="paper-header" style="text-align:${t.titleAlign}">
        ${t.logoDataUrl ? `<img src="${t.logoDataUrl}" class="paper-logo" alt="Logo" />` : ''}
        <div class="paper-title-wrap">
          <h2 class="paper-title">${escapeHtml(t.title)}</h2>
          <p class="paper-subtitle">${escapeHtml(t.subtitle)}</p>
        </div>
      </div>
      ${t.warningStrip ? `<div class="warning-strip">⚠️ DİKKAT: İşaretlemeleri kurşun kalemle, baloncuğun dışına taşırmadan yapınız.</div>` : ''}
    `;

    // Info
    const blockInfo = document.getElementById('blockInfo');
    blockInfo.style.transform = `translate(${t.blockOffsets.info.x}px, ${t.blockOffsets.info.y}px)`;
    if (t.infoFields.length === 0) {
      blockInfo.innerHTML = '';
    } else {
      blockInfo.innerHTML = `<div class="info-grid">${t.infoFields.map(f => `
        <div class="info-box">
          <div class="info-box-title">${escapeHtml(f.label)}</div>
          ${f.options.map(opt => `
            <div class="info-opt-row">
              <span class="bubble ${t.bubbleShape}" style="width:14px;height:14px;font-size:8px;"></span>
              <span>${escapeHtml(opt)}</span>
            </div>
          `).join('')}
        </div>
      `).join('')}</div>`;
    }

    // Questions
    const blockQuestions = document.getElementById('blockQuestions');
    blockQuestions.style.transform = `translate(${t.blockOffsets.questions.x}px, ${t.blockOffsets.questions.y}px)`;
    const choices = window.getChoiceLabels(t);
    const cols = t.columns;
    const perCol = Math.ceil(t.questionCount / cols);
    let colsHtml = '';
    for (let c = 0; c < cols; c++) {
      const start = c * perCol + 1;
      const end = Math.min(t.questionCount, (c + 1) * perCol);
      let rowsHtml = '';
      for (let q = start; q <= end; q++) {
        rowsHtml += `
          <div class="q-row ${t.rowShading ? 'shaded' : ''}">
            <span class="q-num">${q}.</span>
            <div class="q-bubbles">
              ${choices.map(ch => `<span class="bubble ${t.bubbleShape}">${escapeHtml(ch)}</span>`).join('')}
            </div>
          </div>
        `;
      }
      colsHtml += `<div class="q-col">${rowsHtml}</div>`;
    }
    blockQuestions.innerHTML = `<div class="questions-grid cols-${cols} ${t.colDivider && cols > 1 ? 'col-divider' : ''}">${colsHtml}</div>`;

    // Footer
    document.getElementById('blockFooter').textContent = t.footerText;
  }

  function initDragAndDrop() {
    const snapLine = document.getElementById('centerSnapLine');
    document.querySelectorAll('.draggable-block').forEach(el => {
      let dragging = false, startX = 0, startY = 0, origX = 0, origY = 0;
      const key = el.dataset.block;

      el.addEventListener('pointerdown', (e) => {
        dragging = true;
        startX = e.clientX;
        startY = e.clientY;
        origX = window.AppState.template.blockOffsets[key].x;
        origY = window.AppState.template.blockOffsets[key].y;
        el.setPointerCapture(e.pointerId);
      });

      el.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        let nx = origX + (e.clientX - startX);
        let ny = origY + (e.clientY - startY);
        if (Math.abs(nx) < 12) {
          nx = 0;
          snapLine.classList.remove('hidden');
        } else {
          snapLine.classList.add('hidden');
        }
        window.AppState.template.blockOffsets[key] = { x: Math.round(nx), y: Math.round(ny) };
        el.style.transform = `translate(${nx}px, ${ny}px)`;
      });

      el.addEventListener('pointerup', () => {
        if (!dragging) return;
        dragging = false;
        snapLine.classList.add('hidden');
        window.saveAppState();
      });
    });
  }

  function download2xPng() {
    const paper = document.getElementById('formPaper');
    const rect = paper.getBoundingClientRect();
    const scale = 2;
    const w = paper.offsetWidth;
    const h = paper.offsetHeight;
    const clone = paper.cloneNode(true);
    clone.style.margin = '0';
    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" width="${w * scale}" height="${h * scale}">
        <foreignObject width="100%" height="100%" transform="scale(${scale})">
          <div xmlns="http://www.w3.org/1999/xhtml" style="font-family:${window.AppState.template.fontFamily};background:#fff;">
            ${clone.outerHTML}
          </div>
        </foreignObject>
      </svg>
    `;
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = w * scale;
      canvas.height = h * scale;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0);
      canvas.toBlob(blob => downloadBlob(blob, 'optik-form-2x.png'), 'image/png');
    };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  function downloadBlob(blob, filename) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, s => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[s]));
  }

  return { init, renderPaper };
})();
