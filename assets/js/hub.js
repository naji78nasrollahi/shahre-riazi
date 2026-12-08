const $ = id => document.getElementById(id);
const fa = n => String(n).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[+d]);

let soundOn = window.GameAudio ? GameAudio.isSoundEnabled() : true;
let classMode = localStorage.getItem('zd_class_mode') === '1';
const totalStars = +(localStorage.getItem('zd_stars') || 0);

const COMPANIONS = [
  { icon: '🦊', name: 'میلو روباه', req: 0 },
  { icon: '🦉', name: 'جغد دانا', req: 15 },
  { icon: '🐰', name: 'خرگوش تیزهوش', req: 35 },
  { icon: '🐼', name: 'پاندای باهوش', req: 60 },
  { icon: '🦁', name: 'شیر قهرمان', req: 100 }
];

function sfx(kind, detail) {
  if (window.GameAudio) GameAudio.playSfx(kind, detail);
}

function syncAudioButtons() {
  if ($('soundBtn')) {
    $('soundBtn').textContent = soundOn ? '🔊 صدا روشن' : '🔇 صدا خاموش';
  }
  if ($('musicBtn')) {
    const musicOn = soundOn && (!window.GameAudio || GameAudio.isMusicEnabled());
    $('musicBtn').textContent = musicOn ? '🎵 آهنگ روشن' : '🎵 آهنگ خاموش';
  }
}

function syncClassButton() {
  document.body.classList.toggle('class-mode', classMode);
  if ($('classBtn')) {
    $('classBtn').innerHTML = classMode
      ? '🏫 <span class="hide-sm">حالت </span>کلاس روشن'
      : '🏫 <span class="hide-sm">حالت </span>کلاس خاموش';
  }
}

function toggleClassMode() {
  classMode = !classMode;
  localStorage.setItem('zd_class_mode', classMode ? '1' : '0');
  syncClassButton();
  sfx('click');
}

function toggleSound() {
  soundOn = window.GameAudio ? GameAudio.setSoundEnabled(!soundOn) : !soundOn;
  syncAudioButtons();
  if (soundOn) sfx('correct');
}

function toggleMusic() {
  if (!window.GameAudio) return;
  if (!soundOn) {
    soundOn = GameAudio.setSoundEnabled(true);
    GameAudio.setMusicEnabled(true);
  } else {
    GameAudio.setMusicEnabled(!GameAudio.isMusicEnabled());
  }
  syncAudioButtons();
  if (soundOn) sfx('click');
}

function renderHub() {
  $('hubStars').textContent = fa(totalStars);
  $('hubProgress').style.width = Math.min(100, totalStars) + '%';

  const nextFriend = COMPANIONS.find(c => totalStars < c.req);
  if (nextFriend) {
    const rem = nextFriend.req - totalStars;
    $('hubProgressText').textContent = totalStars
      ? `تا اینجا ${fa(totalStars)} ستاره داری! فقط ${fa(rem)} ستاره تا باز شدن ${nextFriend.name}`
      : `اولین بازیت را شروع کن؛ با ${fa(nextFriend.req)} ستاره ${nextFriend.name} آزاد می‌شود!`;
    $('companionHint').textContent = `دوست بعدی در ${fa(nextFriend.req)} ستاره: ${nextFriend.icon} ${nextFriend.name}`;
  } else {
    $('hubProgressText').textContent = `فوق‌العاده! با ${fa(totalStars)} ستاره همه دوستان میلو را آزاد کردی! 🏆`;
    $('companionHint').textContent = 'همه دوستان میلو همراه تو هستند! 🌟';
  }

  $('companionsRow').innerHTML = COMPANIONS.map(c => {
    const unlocked = totalStars >= c.req;
    const reqText = c.req === 0 ? 'همیشه همراهت' : (unlocked ? 'آزاد شد!' : `${fa(c.req)} ⭐`);
    return `<div class="companion-chip ${unlocked ? '' : 'locked'}">
      <span class="comp-ico">${c.icon}</span>
      <div><b>${c.name}</b><small>${reqText}</small></div>
    </div>`;
  }).join('');
}

syncAudioButtons();
syncClassButton();
renderHub();
