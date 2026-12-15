/* ── COMPANIONS / SHARED THEME ─────────────────────────────
   Roster, saved selection and page-wide theme for both pages. */

(function () {
  const STORAGE_KEY = 'zd_companion';
  const DEFAULT_ID = 'fox';

  const LIST = [
    {
      id: 'fox', icon: '🦊', name: 'میلو روباه', req: 0, themeName: 'بنفش جادویی', themeColor: '#7c4dff',
      floats: ['⭐', '🍕', '⏰'],
      confetti: ['⭐', '✨', '🌈', '💜', '🎉', '🟡'],
      swatches: ['#7c53e8', '#ff83bd', '#ffd65a']
    },
    {
      id: 'owl', icon: '🦉', name: 'جغد دانا', req: 15, themeName: 'شب پرستاره', themeColor: '#463cae',
      floats: ['🌙', '✨', '🪶'],
      confetti: ['🌙', '⭐', '✨', '🪶', '💛', '🌠'],
      swatches: ['#3a2f9e', '#e9b44c', '#9b8bff']
    },
    {
      id: 'rabbit', icon: '🐰', name: 'خرگوش تیزهوش', req: 35, themeName: 'نعنایی شاد', themeColor: '#149f7c',
      floats: ['🥕', '🌷', '☁️'],
      confetti: ['🥕', '🌸', '💚', '🌷', '✨', '🩷'],
      swatches: ['#0f8a6b', '#3fc7a1', '#ff9ecb']
    },
    {
      id: 'panda', icon: '🐼', name: 'پاندای باهوش', req: 60, themeName: 'جنگل بامبو', themeColor: '#3f7a63',
      floats: ['🎋', '🐾', '🍃'],
      confetti: ['🎋', '🍃', '🐾', '🤍', '✨', '💚'],
      swatches: ['#2f3a4d', '#63b394', '#9ccf7f']
    },
    {
      id: 'lion', icon: '🦁', name: 'شیر قهرمان', req: 100, themeName: 'طلایی قهرمانی', themeColor: '#e27600',
      floats: ['☀️', '👑', '🔥'],
      confetti: ['☀️', '👑', '🔥', '⭐', '🧡', '✨'],
      swatches: ['#d97000', '#f59b1c', '#f8634f']
    }
  ];

  const byId = id => LIST.find(c => c.id === id);

  function readStars() {
    try {
      return +(localStorage.getItem('zd_stars') || 0);
    } catch (e) {
      return 0;
    }
  }

  function selectedId() {
    let saved = null;
    try {
      saved = localStorage.getItem(STORAGE_KEY);
    } catch (e) { }
    const c = byId(saved);
    return c && readStars() >= c.req ? saved : DEFAULT_ID;
  }

  function isUnlocked(id, stars = readStars()) {
    const c = byId(id);
    return !!c && stars >= c.req;
  }

  function apply(id) {
    const c = byId(id) || byId(DEFAULT_ID);
    document.documentElement.dataset.companion = c.id;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', c.themeColor);
    return c;
  }

  function select(id) {
    if (!isUnlocked(id)) return false;
    try {
      localStorage.setItem(STORAGE_KEY, id);
    } catch (e) { }
    apply(id);
    return true;
  }

  window.Companions = {
    list: LIST,
    getStars: readStars,
    selectedId,
    selected: () => byId(selectedId()),
    isUnlocked,
    select,
    apply: id => apply(id || selectedId())
  };

  apply(selectedId());
})();
