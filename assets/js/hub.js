(function () {
const $ = id => document.getElementById(id);
const fa = n => String(n).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[+d]);

// Class mode is always on; it is no longer a user-facing toggle.
const classMode = true;
let totalStars = Companions.getStars();

const COMPANIONS = Companions.list;

let pickerReturnFocus = null;

function sfx(kind, detail) {
  if (window.GameAudio) GameAudio.playSfx(kind, detail);
}

// Shared audio controls (defined by app.js) handle sync/toggles.

// ── COMPANION SELECTION ──────────────────────────────────────

function applyCompanion() {
  const c = Companions.selected();
  const mascot = $('hubMascot');
  if (mascot) {
    mascot.textContent = c.icon;
    mascot.title = `روی ${c.name} بزن تا دوستت را عوض کنی!`;
    mascot.setAttribute('aria-label', `انتخاب دوست؛ همراه فعلی ${c.name}`);
  }

  const mark = $('hubBrandMark');
  if (mark) {
    mark.textContent = c.icon;
    mark.title = `همراه فعلی: ${c.name} — برای تغییر بزن`;
    mark.setAttribute('aria-label', `تغییر دوست؛ همراه فعلی ${c.name}`);
  }

  const kicker = $('heroKicker');
  if (kicker) {
    kicker.textContent = `🌈 ویژه پایه سوم ابتدایی • با ${c.name} و دوستانش`;
    document.title = `شهر ریاضی سوم | ماجراجویی با ${c.name}`;
  }

  const heroIcon = $('heroCompanionIcon');
  if (heroIcon) heroIcon.textContent = c.icon;
  const heroName = $('heroCompanionName');
  if (heroName) heroName.textContent = c.name;

  [1, 2, 3].forEach((n, i) => {
    const el = $('hubFloat' + n);
    if (el) el.textContent = c.floats[i] || '';
  });

  const worldIcon = $('worldCompanionIcon');
  if (worldIcon) worldIcon.textContent = c.icon;
  const worldName = $('worldCompanionName');
  if (worldName) worldName.textContent = c.name;
  const worldBtn = $('worldCompanionBtn');
  if (worldBtn) worldBtn.title = `همراه فعال: ${c.name} — برای تغییر بزن`;
}

function renderHub() {
  if (!$('hubStars')) return;
  $('hubStars').textContent = fa(totalStars);
  $('hubProgress').style.width = Math.min(100, totalStars) + '%';

  const nextFriend = COMPANIONS.find(c => totalStars < c.req);
  if (nextFriend) {
    const rem = nextFriend.req - totalStars;
    $('hubProgressText').textContent = totalStars
      ? `تا اینجا ${fa(totalStars)} ستاره داری! فقط ${fa(rem)} ستاره تا باز شدن ${nextFriend.name}`
      : `اولین بازیت را شروع کن؛ با ${fa(nextFriend.req)} ستاره ${nextFriend.name} آزاد می‌شود!`;
  } else {
    $('hubProgressText').textContent = `فوق‌العاده! با ${fa(totalStars)} ستاره همه دوستان میلو را آزاد کردی! 🏆`;
  }

  const activeId = Companions.selectedId();
  $('companionsRow').innerHTML = COMPANIONS.map(c => {
    const unlocked = totalStars >= c.req;
    const selected = unlocked && c.id === activeId;
    const status = selected
      ? 'همراه فعال ✓'
      : (c.req === 0 ? 'همیشه همراهت' : (unlocked ? 'آزاد شد!' : `${fa(c.req)} ⭐`));
    const attrs = unlocked
      ? `onclick="selectCompanion('${c.id}')" aria-pressed="${selected}"`
      : 'disabled aria-disabled="true"';
    return `<button type="button" class="companion-chip ${unlocked ? '' : 'locked'} ${selected ? 'selected' : ''}" ${attrs}>
      <span class="comp-ico">${c.icon}</span>
      <span><b>${c.name}</b><small>${status}</small></span>
    </button>`;
  }).join('');

  const active = Companions.selected();
  $('companionHint').textContent = `${active.icon} ${active.name} همراه فعلی توست — برای عوض کردن دوست، روی خودش بزن!`;
}

function renderPicker() {
  const stars = Companions.getStars();
  const activeId = Companions.selectedId();
  $('companionOptions').innerHTML = COMPANIONS.map(c => {
    const unlocked = stars >= c.req;
    const selected = c.id === activeId;
    const status = selected
      ? `همراه فعال تو — تم ${c.themeName}`
      : unlocked
        ? `تم ${c.themeName} — آزاد شد!`
        : `${fa(c.req - stars)} ستاره دیگر تا آزاد شدن`;
    const check = selected ? '✓ فعال' : (unlocked ? 'انتخاب' : '🔒');
    const attrs = unlocked
      ? `onclick="selectCompanion('${c.id}')" aria-pressed="${selected}"`
      : 'disabled aria-disabled="true"';
    return `<button type="button" class="companion-option ${unlocked ? '' : 'locked'} ${selected ? 'selected' : ''}" ${attrs}>
      <span class="comp-ico">${c.icon}</span>
      <span class="companion-meta"><b>${c.name}</b><small>${status}</small></span>
      <span class="comp-swatches" aria-hidden="true">${c.swatches.map(color => `<i style="background:${color}"></i>`).join('')}</span>
      <span class="comp-check">${check}</span>
    </button>`;
  }).join('');

  const next = COMPANIONS.find(c => stars < c.req);
  $('companionFoot').textContent = next
    ? `دوست بعدی: ${next.icon} ${next.name} با ${fa(next.req)} ستاره آزاد می‌شود.`
    : 'همه دوستان آزاد شده‌اند! هر کدام را بخواهی انتخاب کن. 🎉';
}

function ensurePickerBinding() {
  const modal = $('companionModal');
  if (!modal || modal.dataset.bound === '1') return;
  modal.dataset.bound = '1';
  modal.addEventListener('click', e => {
    if (e.target === e.currentTarget) closeCompanionPicker();
  });
}

function openCompanionPicker() {
  const modal = $('companionModal');
  if (!modal) return;
  ensurePickerBinding();
  renderPicker();
  pickerReturnFocus = document.activeElement;
  modal.hidden = false;
  document.body.classList.add('modal-open');
  sfx('click');
  const first = $('companionOptions').querySelector('.companion-option.selected:not(:disabled)')
    || $('companionOptions').querySelector('.companion-option:not(:disabled)');
  if (first) first.focus({ preventScroll: true });
}

function closeCompanionPicker(silent) {
  const modal = $('companionModal');
  if (!modal || modal.hidden) return;
  modal.hidden = true;
  document.body.classList.remove('modal-open');
  if (pickerReturnFocus) pickerReturnFocus.focus({ preventScroll: true });
  pickerReturnFocus = null;
  if (!silent) sfx('click');
}

function flashTheme() {
  document.body.classList.remove('theme-flash');
  void document.body.offsetWidth;
  document.body.classList.add('theme-flash');
  setTimeout(() => document.body.classList.remove('theme-flash'), 750);
}

function selectCompanion(id) {
  const before = Companions.selectedId();
  if (!Companions.select(id)) {
    sfx('wrong');
    return;
  }
  closeCompanionPicker(true);
  totalStars = Companions.getStars();
  renderHub();
  applyCompanion();
  if (before !== id) {
    flashTheme();
    sfx('correct');
  } else {
    sfx('click');
  }
}

function initHub() {
  totalStars = Companions.getStars();
  syncAudioButtons();
  document.body.classList.toggle('class-mode', classMode);
  renderHub();
  applyCompanion();
}

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeCompanionPicker();
});

window.HubPage = { init: initHub };
window.openCompanionPicker = openCompanionPicker;
window.closeCompanionPicker = closeCompanionPicker;
window.selectCompanion = selectCompanion;
window.applyCompanion = applyCompanion;
})();
