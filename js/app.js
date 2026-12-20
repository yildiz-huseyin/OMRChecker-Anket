// App Initialization, Tabs, Dark Mode & Full JSON Backup/Restore
document.addEventListener('DOMContentLoaded', () => {
  window.loadAppState();

  // Dark Mode
  if (window.AppState.darkMode) document.body.classList.add('dark');
  document.getElementById('btnDarkMode').addEventListener('click', () => {
    window.AppState.darkMode = !window.AppState.darkMode;
    document.body.classList.toggle('dark', window.AppState.darkMode);
    window.saveAppState();
  });

  // Tabs
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById('tab-' + btn.dataset.tab).classList.add('active');
      if (btn.dataset.tab === 'analytics') window.Analytics.refresh();
    });
  });

  // Full JSON Backup & Restore
  document.getElementById('btnBackupJson').addEventListener('click', () => {
    const data = JSON.stringify({
      template: window.AppState.template,
      results: window.AppState.results,
      exportedAt: new Date().toISOString()
    }, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'omr-anket-yedek.json';
    a.click();
  });

  document.getElementById('inputRestoreJson').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        if (parsed.template) Object.assign(window.AppState.template, parsed.template);
        if (Array.isArray(parsed.results)) window.AppState.results = parsed.results;
        window.saveAppState();
        location.reload();
      } catch {
        alert('Geçersiz yedek JSON dosyası.');
      }
    };
    reader.readAsText(file);
  });

  // Init modules
  window.Designer.init();
  window.OMRScanner.init();
  window.Analytics.init();
});
