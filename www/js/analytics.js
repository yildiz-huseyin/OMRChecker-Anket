// Analytics, Chart.js, Demographic Filtering & Excel/CSV Export
window.Analytics = (function () {
  let chartInstance = null;
  let activeFilters = {};

  function init() {
    document.getElementById('btnExportXlsx').addEventListener('click', exportXlsx);
    document.getElementById('btnExportCsv').addEventListener('click', exportCsv);
    document.getElementById('btnClearResults').addEventListener('click', () => {
      if (!confirm('Tüm kayıtlı sonuçları silmek istediğinize emin misiniz?')) return;
      window.AppState.results = [];
      window.saveAppState();
      refresh();
    });
    refresh();
  }

  function getFilteredResults() {
    return window.AppState.results.filter(r => {
      return Object.entries(activeFilters).every(([k, v]) => !v || (r.demographics && r.demographics[k] === v));
    });
  }

  function refresh() {
    renderFilters();
    const filtered = getFilteredResults();
    renderStatsCards(filtered);
    renderChart(filtered);
    renderTable(filtered);
  }

  function renderFilters() {
    const bar = document.getElementById('demographicFilters');
    const fields = window.AppState.template.infoFields;
    bar.innerHTML = '';
    if (fields.length === 0) {
      bar.innerHTML = '<span style="font-size:12px;color:var(--text-muted)">Filtrelenecek demografik alan yok.</span>';
      return;
    }
    fields.forEach(f => {
      const wrap = document.createElement('div');
      wrap.className = 'filter-item';
      const sel = document.createElement('select');
      sel.innerHTML = `<option value="">Tümü</option>` + f.options.map(o => `<option value="${o}">${o}</option>`).join('');
      sel.value = activeFilters[f.label] || '';
      sel.onchange = () => {
        activeFilters[f.label] = sel.value;
        const filtered = getFilteredResults();
        renderStatsCards(filtered);
        renderChart(filtered);
        renderTable(filtered);
      };
      wrap.innerHTML = `<label>${f.label}:</label>`;
      wrap.appendChild(sel);
      bar.appendChild(wrap);
    });
  }

  function computeTestScore(res) {
    const t = window.AppState.template;
    let correct = 0, wrong = 0, empty = 0;
    for (let q = 1; q <= t.questionCount; q++) {
      const ans = res.answers[q] || '';
      const key = t.answerKey[q] || '';
      if (!ans) empty++;
      else if (key && ans === key) correct++;
      else if (key) wrong++;
    }
    const net = +(correct - wrong * 0.25).toFixed(2);
    return { correct, wrong, empty, net };
  }

  function renderStatsCards(filtered) {
    const cards = document.getElementById('statsCards');
    const t = window.AppState.template;
    let avgResp = 0;
    if (filtered.length > 0) {
      let totalAns = 0;
      filtered.forEach(r => {
        for (let q = 1; q <= t.questionCount; q++) {
          if (r.answers[q]) totalAns++;
        }
      });
      avgResp = Math.round((totalAns / (filtered.length * t.questionCount)) * 100);
    }
    cards.innerHTML = `
      <div class="stat-card"><small>Toplam Form</small><strong>${window.AppState.results.length}</strong></div>
      <div class="stat-card"><small>Filtrelenen</small><strong>${filtered.length}</strong></div>
      <div class="stat-card"><small>Yanıtlanma Oranı</small><strong>%${avgResp}</strong></div>
    `;
  }

  function renderChart(filtered) {
    const ctx = document.getElementById('responsesChart');
    if (!ctx || typeof Chart === 'undefined') return;
    const t = window.AppState.template;
    const labels = [];
    const data = [];
    for (let q = 1; q <= t.questionCount; q++) {
      labels.push('S' + q);
      if (filtered.length === 0) {
        data.push(0);
      } else {
        const count = filtered.filter(r => r.answers[q]).length;
        data.push(Math.round((count / filtered.length) * 100));
      }
    }
    if (chartInstance) chartInstance.destroy();
    chartInstance = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: 'Yanıtlanma Oranı (%)',
          data,
          backgroundColor: t.themeColor || '#2563eb',
          borderRadius: 4
        }]
      },
      options: {
        responsive: true,
        scales: { y: { beginAtZero: true, max: 100 } }
      }
    });
  }

  function renderTable(filtered) {
    document.getElementById('filteredCount').textContent = filtered.length;
    const table = document.getElementById('resultsTable');
    const thead = table.querySelector('thead');
    const tbody = table.querySelector('tbody');
    const t = window.AppState.template;

    const demoCols = t.infoFields.map(f => f.label);
    const isTest = t.mode === 'test';
    thead.innerHTML = `<tr>
      <th>#</th>
      <th>Tarih</th>
      ${demoCols.map(c => `<th>${c}</th>`).join('')}
      ${isTest ? '<th>Doğru</th><th>Yanlış</th><th>Net</th>' : '<th>Net İşaret</th>'}
    </tr>`;

    tbody.innerHTML = filtered.map((r, i) => {
      const score = isTest ? computeTestScore(r) : null;
      return `<tr>
        <td>${i + 1}</td>
        <td>${new Date(r.timestamp).toLocaleString('tr-TR')}</td>
        ${demoCols.map(c => `<td>${(r.demographics && r.demographics[c]) || '-'}</td>`).join('')}
        ${isTest
          ? `<td>${score.correct}</td><td>${score.wrong}</td><td><b>${score.net}</b></td>`
          : `<td>${r.stats ? r.stats.net : '-'}</td>`}
      </tr>`;
    }).join('');
  }

  function exportXlsx() {
    if (typeof XLSX === 'undefined') return alert('XLSX kütüphanesi yüklenemedi.');
    const filtered = getFilteredResults();
    const t = window.AppState.template;
    const demoCols = t.infoFields.map(f => f.label);

    // 1. Ham Veriler
    const rawRows = filtered.map((r, idx) => {
      const row = { '#': idx + 1, 'Tarih': new Date(r.timestamp).toLocaleString('tr-TR') };
      demoCols.forEach(c => { row[c] = (r.demographics && r.demographics[c]) || ''; });
      for (let q = 1; q <= t.questionCount; q++) {
        row['Soru_' + q] = r.answers[q] || '';
      }
      if (t.mode === 'test') {
        const s = computeTestScore(r);
        row['Doğru'] = s.correct;
        row['Yanlış'] = s.wrong;
        row['Boş'] = s.empty;
        row['Net'] = s.net;
      }
      return row;
    });

    // 2. Özet İstatistik (Adet + Yüzde)
    const choices = window.getChoiceLabels(t);
    const summaryRows = [];
    for (let q = 1; q <= t.questionCount; q++) {
      const row = { 'Soru': 'Soru ' + q, 'Toplam': filtered.length };
      choices.forEach(ch => {
        const cnt = filtered.filter(r => r.answers[q] === ch).length;
        const pct = filtered.length ? ((cnt / filtered.length) * 100).toFixed(1) + '%' : '0%';
        row[ch + ' (Adet)'] = cnt;
        row[ch + ' (%)'] = pct;
      });
      summaryRows.push(row);
    }

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rawRows), 'Ham Veriler');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(summaryRows), 'Özet İstatistik');
    XLSX.writeFile(wb, 'anket-test-sonuclari.xlsx');
  }

  function exportCsv() {
    const filtered = getFilteredResults();
    const t = window.AppState.template;
    const demoCols = t.infoFields.map(f => f.label);
    const headers = ['#', 'Tarih', ...demoCols];
    for (let q = 1; q <= t.questionCount; q++) headers.push('S' + q);

    const lines = [headers.join(',')];
    filtered.forEach((r, idx) => {
      const vals = [idx + 1, `"${new Date(r.timestamp).toLocaleString('tr-TR')}"`];
      demoCols.forEach(c => vals.push(`"${(r.demographics && r.demographics[c]) || ''}"`));
      for (let q = 1; q <= t.questionCount; q++) vals.push(`"${r.answers[q] || ''}"`);
      lines.push(vals.join(','));
    });

    const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'anket-test-sonuclari.csv';
    a.click();
  }

  return { init, refresh };
})();
