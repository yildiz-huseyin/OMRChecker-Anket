// Global State, Persistence, Dark Mode & Crash Protection
window.AppState = {
  STORAGE_KEY: 'omr_anket_state_v1',
  template: {
    mode: 'survey', // 'survey' | 'test'
    title: 'GENEL MEMNUNİYET ANKETİ',
    subtitle: 'Lütfen cevaplarınızı kurşun kalemle taşmadan doldurunuz.',
    questionCount: 20,
    choiceType: 'ABC', // 'ABC' | '123' | 'likert' | 'yesno'
    choiceCount: 5,
    columns: 2,
    answerKey: {}, // { 1: 'A', 2: 'B', ... }
    infoFields: [
      { id: 'cinsiyet', label: 'Cinsiyet', options: ['Kadın', 'Erkek', 'Belirtmek İstemiyorum'] },
      { id: 'yas', label: 'Yaş Grubu', options: ['18-25', '26-35', '36-45', '46+'] },
      { id: 'egitim', label: 'Eğitim', options: ['Lise', 'Lisans', 'Yüksek Lisans'] }
    ],
    paperSize: 'a4-p', // 'a4-p' | 'a4-l' | 'a5-p' | 'letter'
    themeColor: '#2563eb',
    fontFamily: "'Segoe UI', sans-serif",
    bubbleShape: 'circle', // 'circle' | 'square' | 'oval'
    titleAlign: 'center',
    outerBorder: true,
    rowShading: true,
    colDivider: true,
    warningStrip: true,
    footerText: 'Bu form anonimdir. Optik okuyucu için köşe işaretlerini kapatmayınız.',
    logoDataUrl: null,
    blockOffsets: {
      header: { x: 0, y: 0 },
      info: { x: 0, y: 0 },
      questions: { x: 0, y: 0 }
    }
  },
  results: [], // [{ id, timestamp, demographics: {}, answers: {1:'A'}, stats: {net, empty, multi, correct, wrong, score} }]
  darkMode: false
};

window.saveAppState = function () {
  try {
    localStorage.setItem(window.AppState.STORAGE_KEY, JSON.stringify({
      template: window.AppState.template,
      results: window.AppState.results,
      darkMode: window.AppState.darkMode
    }));
  } catch (e) {
    console.warn('Kayıt hatası (depolama dolu olabilir):', e);
  }
};

window.loadAppState = function () {
  try {
    const raw = localStorage.getItem(window.AppState.STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (parsed.template) Object.assign(window.AppState.template, parsed.template);
    if (Array.isArray(parsed.results)) window.AppState.results = parsed.results;
    if (typeof parsed.darkMode === 'boolean') window.AppState.darkMode = parsed.darkMode;
  } catch (e) {
    console.warn('Durum yüklenemedi, varsayılan kullanılıyor:', e);
  }
};

window.getChoiceLabels = function (tpl = window.AppState.template) {
  if (tpl.choiceType === 'yesno') return ['Evet', 'Hayır'];
  if (tpl.choiceType === 'likert') return ['1', '2', '3', '4', '5'];
  const count = Math.max(2, Math.min(6, Number(tpl.choiceCount) || 5));
  if (tpl.choiceType === '123') {
    return Array.from({ length: count }, (_, i) => String(i + 1));
  }
  const letters = ['A', 'B', 'C', 'D', 'E', 'F'];
  return letters.slice(0, count);
};

// Global crash protection
window.addEventListener('error', (ev) => {
  console.error('Yakalanan hata:', ev.error || ev.message);
});
window.addEventListener('unhandledrejection', (ev) => {
  console.error('Yakalanan Promise hatası:', ev.reason);
});
