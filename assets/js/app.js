/* ── APP SHELL ───────────────────────────────────────────────
   Shared audio controls and soft navigation between the hub and
   the worlds, so one document (and its music) stays alive. */

(function () {
  const $ = id => document.getElementById(id);

  function sfx(kind, detail) {
    if (window.GameAudio) GameAudio.playSfx(kind, detail);
  }

  // ── SHARED AUDIO CONTROLS ─────────────────────────────────

  function syncAudioButtons() {
    const musicOn = !window.GameAudio || GameAudio.isMusicEnabled();
    if ($('musicBtn')) {
      $('musicBtn').textContent = musicOn ? '🎵 آهنگ روشن' : '🎵 آهنگ خاموش';
    }
    if ($('gameMusicBtn')) {
      $('gameMusicBtn').textContent = '🎵';
      $('gameMusicBtn').classList.toggle('is-off', !musicOn);
    }
  }

  function toggleMusic() {
    if (!window.GameAudio) return;
    GameAudio.setMusicEnabled(!GameAudio.isMusicEnabled());
    syncAudioButtons();
    sfx('click');
  }

  window.syncAudioButtons = syncAudioButtons;
  window.toggleMusic = toggleMusic;

  // ── SOFT NAVIGATION ───────────────────────────────────────

  function pageFor(url) {
    const path = url.pathname;
    if (/\/world\.html$/.test(path)) return 'world';
    if (/\/$/.test(path) || /\/index\.html$/.test(path)) return 'hub';
    return null;
  }

  function initCurrentPage(url) {
    const parsed = new URL(url, location.href);
    const page = pageFor(parsed);
    document.body.classList.remove('in-game', 'modal-open', 'theme-flash');
    if (page === 'world') {
      const world = parsed.searchParams.get('world') || 'multiplication';
      if (window.WorldPage) window.WorldPage.init(world);
    } else if (page === 'hub') {
      if (window.HubPage) window.HubPage.init();
    }
  }

  let navToken = 0;

  async function softNavigate(url, push = true) {
    const target = new URL(url, location.href);
    const page = pageFor(target);
    if (!page) {
      location.href = target.href;
      return;
    }

    const token = ++navToken;
    try {
      const res = await fetch(target.href, { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const html = await res.text();
      if (token !== navToken) return;

      const doc = new DOMParser().parseFromString(html, 'text/html');
      const nextApp = doc.querySelector('.app');
      const curApp = document.querySelector('.app');
      if (!nextApp || !curApp) throw new Error('Missing .app root');

      if (window.WorldPage && window.WorldPage.leave) window.WorldPage.leave();

      curApp.innerHTML = nextApp.innerHTML;
      document.title = doc.title;
      document.body.classList.remove('in-game', 'modal-open', 'theme-flash');
      if (push) history.pushState({ soft: true }, '', target.href);
      window.scrollTo({ top: 0, behavior: 'auto' });
      initCurrentPage(target.href);
    } catch (err) {
      // Missing fetch (e.g. file://) or bad response: fall back to a normal load.
      if (token === navToken) location.href = target.href;
    }
  }

  document.addEventListener('click', e => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
    const url = new URL(a.getAttribute('href'), location.href);
    if (url.origin !== location.origin || !pageFor(url)) return;
    e.preventDefault();
    softNavigate(url.href);
  });

  window.addEventListener('popstate', () => {
    softNavigate(location.href, false);
  });

  window.AppNav = { go: url => softNavigate(url) };

  window.addEventListener('DOMContentLoaded', () => syncAudioButtons());
  syncAudioButtons();

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => initCurrentPage(location.href));
  } else {
    initCurrentPage(location.href);
  }
})();
