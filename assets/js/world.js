const $ = id => document.getElementById(id);
const fa = n => String(n).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[+d]);

let soundOn = window.GameAudio ? GameAudio.isSoundEnabled() : true;
let classMode = localStorage.getItem('zd_class_mode') === '1';
let totalStars = +(localStorage.getItem('zd_stars') || 0);
let bestSpeed = +(localStorage.getItem('zd_speed') || 0);

const params = new URLSearchParams(window.location.search);
const worldKey = params.get('world') || 'multiplication';

let currentModeKey = '';
let questions = [];
let qi = 0;
let score = 0;
let answered = false;

let divStep = 0;
let paintSelected = new Set();
let visualCounted = 0;
let lastVisualThemeIdx = -1;

let timerId = null;
let speedNextTimer = null;
let seconds = 60;
let speedCount = 0;
let speedStreak = 0;
let bestSpeedStreak = 0;

const VISUAL_THEMES = [
  { icon: '🍎', name: 'سیب' },
  { icon: '⭐', name: 'ستاره' },
  { icon: '🧁', name: 'کاپ‌کیک' },
  { icon: '🍓', name: 'توت‌فرنگی' },
  { icon: '🎈', name: 'بادکنک' },
  { icon: '🐠', name: 'ماهی' },
  { icon: '🌸', name: 'گل' },
  { icon: '🍬', name: 'آبنبات' }
];

const PRAISES = [
  'آفرین! عالی بود! 🌸✨',
  'صد آفرین، دانشمند کوچک! 🧠🌟',
  'آفرین! درست گفتی! ⭐',
  'هزار آفرین به این هوش! 🌈',
  'عالی بود! خیلی باهوشی! 🦊💜',
  'درستِ درست! فوق‌العاده بود! ⭐'
];

const WORLDS = {
  multiplication: {
    icon: '✖️',
    title: 'سرزمین ضرب',
    subtitle: 'تمرین شاد جدول ضرب و چالش‌های سرعتی ✨',
    desc: 'یکی از ۴ بازی سرزمین ضرب را انتخاب کن و ستاره بگیر!',
    modes: [
      { key: 'mul_challenge', icon: '🏆', title: 'مأموریت قهرمانی', desc: '۱۰ سوال هیجان‌انگیز ضرب؛ ستاره‌ها منتظر تو هستند!', color: 'm1' },
      { key: 'mul_tables', icon: '📚', title: 'شهر جدول ضرب', desc: 'جدول دلخواهت را انتخاب کن و قدم‌به‌قدم تمرین کن.', color: 'm2' },
      { key: 'mul_visual', icon: '🍭', title: 'ضرب تصویری', desc: 'دسته‌های رنگی را بشمار و راز ضرب را کشف کن.', color: 'm3' },
      { key: 'mul_fill', icon: '✏️', title: 'جای خالی اسرارآمیز', desc: 'عدد گمشده را از بین گزینه‌ها پیدا کن و گنج را باز کن.', color: 'm6' }
    ]
  },
  division: {
    icon: '➗',
    title: 'سرزمین تقسیم',
    subtitle: 'تقسیم عادلانه و رابطه با ضرب ✨',
    desc: 'خوراکی‌ها را عادلانه تقسیم کن و رابطه‌اش با ضرب را یاد بگیر!',
    modes: [
      { key: 'div_visual', icon: '🍎', title: 'تقسیم تصویری', desc: 'خوراکی‌ها را بین سبدها پخش کن و سهم هر سبد را ببین.', color: 'm2' },
      { key: 'div_family', icon: '🔗', title: 'رابطه ضرب و تقسیم', desc: 'از روی ضربِ آشنا، جواب تقسیم را سریع پیدا کن.', color: 'm1' },
      { key: 'div_quiz', icon: '🏆', title: 'چالش تقسیم', desc: '۱۰ سوال تقسیم هیجان‌انگیز با جایزه ستاره!', color: 'm4' }
    ]
  },
  fractions: {
    icon: '🍕',
    title: 'سرزمین کسرها',
    subtitle: 'بازی با پیتزا، شکل‌ها و مقایسه کسرها ✨',
    desc: 'کسرها را با رنگ کردن و دیدن شکل‌ها به سادگی یاد بگیر!',
    modes: [
      { key: 'frac_read', icon: '🍕', title: 'کسر روی شکل', desc: 'ببین چند قسمت از کل رنگ شده و کسر درست را انتخاب کن.', color: 'm3' },
      { key: 'frac_paint', icon: '🎨', title: 'خودت رنگ کن!', desc: 'به اندازه کسر داده‌شده، تکه‌های شکل را رنگ‌آمیزی کن.', color: 'm1' },
      { key: 'frac_compare', icon: '⚖️', title: 'مقایسه کسرها', desc: 'دو شکل کسری را مقایسه کن و علامت درست را بزن.', color: 'm2' }
    ]
  },
  clock: {
    icon: '⏰',
    title: 'سرزمین ساعت و زمان',
    subtitle: 'خواندن ساعت عقربه‌ای و ۲۴ ساعته ✨',
    desc: 'از ساعت‌های عقربه‌ای و بعدازظهر و شب رمزگشایی کن!',
    modes: [
      { key: 'clock_read', icon: '🕰️', title: 'ساعت چنده؟', desc: 'به عقربه‌ها نگاه کن و ساعت درست را انتخاب کن.', color: 'm4' },
      { key: 'clock_24', icon: '☀️', title: 'صبح یا بعدازظهر؟', desc: 'ساعت عقربه‌ای را به زمان ۲۴ ساعته تبدیل کن.', color: 'm3' },
      { key: 'clock_elapsed', icon: '⏱️', title: 'زمان گذشته', desc: 'ببین بین دو ساعت چند دقیقه گذشته است.', color: 'm6' }
    ]
  },
  numbers: {
    icon: '🔢',
    title: 'الگوها و عددهای چهاررقمی',
    subtitle: 'ارزش مکانی، الگوها و مقایسه عددها ✨',
    desc: 'با عددهای بزرگ تا هزارگان و الگوهای جالب بازی کن!',
    modes: [
      { key: 'num_pattern', icon: '🧩', title: 'الگوهای عددی', desc: 'رابطه بین عددها را کشف کن و عدد بعدی را پیدا کن.', color: 'm5' },
      { key: 'num_compare', icon: '⚖️', title: 'مقایسه عددها', desc: 'کدام عدد چهاررقمی بزرگ‌تر است؟ علامت درست را بگذار.', color: 'm2' },
      { key: 'num_place', icon: '🏛️', title: 'ارزش مکانی', desc: 'هزارتایی، صدتایی، ده‌تایی و یکی را تشخیص بده.', color: 'm6' }
    ]
  },
  mixed: {
    icon: '🎯',
    title: 'آزمونک مرور کل کتاب',
    subtitle: 'ترکیبی از تمام فصل‌های ریاضی سوم ✨',
    desc: '۱۰ سوال ترکیبی از ضرب، تقسیم، کسر، ساعت و الگوها!',
    modes: []
  }
};

function rand(a, b) {
  return Math.floor(Math.random() * (b - a + 1)) + a;
}

function sfx(kind, detail) {
  if (window.GameAudio) GameAudio.playSfx(kind, detail);
}

function pickPraise() {
  return PRAISES[rand(0, PRAISES.length - 1)];
}

function pickVisualTheme() {
  let idx = rand(0, VISUAL_THEMES.length - 1);
  if (idx === lastVisualThemeIdx) idx = (idx + 1) % VISUAL_THEMES.length;
  lastVisualThemeIdx = idx;
  return VISUAL_THEMES[idx];
}

function syncAudioButtons() {
  const musicOn = soundOn && (!window.GameAudio || GameAudio.isMusicEnabled());
  $('soundBtn').textContent = soundOn ? '🔊 صدا روشن' : '🔇 صدا خاموش';
  $('musicBtn').textContent = musicOn ? '🎵 آهنگ روشن' : '🎵 آهنگ خاموش';
  if ($('gameSoundBtn')) {
    $('gameSoundBtn').textContent = soundOn ? '🔊' : '🔇';
    $('gameSoundBtn').classList.toggle('is-off', !soundOn);
  }
  if ($('gameMusicBtn')) {
    $('gameMusicBtn').textContent = '🎵';
    $('gameMusicBtn').classList.toggle('is-off', !musicOn);
  }
}

function syncClassButton() {
  document.body.classList.toggle('class-mode', classMode);
  $('classBtn').innerHTML = classMode
    ? '🏫 <span class="hide-sm">حالت </span>کلاس روشن'
    : '🏫 <span class="hide-sm">حالت </span>کلاس خاموش';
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

function clearTimers() {
  clearInterval(timerId);
  clearTimeout(speedNextTimer);
}

function showScreen(id, silent) {
  clearTimers();
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  $(id).classList.add('active');
  document.body.classList.toggle('in-game', id === 'worldGameScreen');
  if (id === 'worldMenuScreen') $('menuStars').textContent = fa(totalStars);
  if (!silent) sfx('nav');
  window.scrollTo({ top: 0, behavior: 'auto' });
}

function fracHtml(n, d) {
  return `<span class="frac-stack" dir="ltr"><span class="frac-num">${fa(n)}</span><span class="frac-den">${fa(d)}</span></span>`;
}

function pad2(n) {
  return (n < 10 ? '0' : '') + n;
}

function timeFa(h, m) {
  return `${fa(h)}:${fa(pad2(m))}`;
}

function polar(cx, cy, r, deg) {
  const rad = (deg * Math.PI) / 180;
  return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)];
}

function pieSvg(den, num, interactive, color = '#ff79b7') {
  const cx = 100, cy = 100, r = 84;
  let slices = '';
  for (let i = 0; i < den; i++) {
    const a1 = -90 + (i * 360) / den;
    const a2 = -90 + ((i + 1) * 360) / den;
    const [x1, y1] = polar(cx, cy, r, a1);
    const [x2, y2] = polar(cx, cy, r, a2);
    const filled = !interactive && i < num;
    const d = `M ${cx} ${cy} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`;
    const cls = interactive ? 'class="slice-btn"' : '';
    const onclick = interactive ? `onclick="toggleSlice(${i}, this)"` : '';
    slices += `<path ${cls} data-slice="${i}" d="${d}" fill="${filled ? color : '#fff8ee'}" stroke="#593d88" stroke-width="3" ${onclick}/>`;
  }
  return `<svg class="pie-svg" viewBox="0 0 200 200" aria-label="شکل کسر">${slices}<circle cx="100" cy="100" r="84" fill="none" stroke="#593d88" stroke-width="4"/></svg>`;
}

function clockSvg(hour, min) {
  const cx = 100, cy = 100;
  let nums = '';
  for (let i = 1; i <= 12; i++) {
    const ang = -90 + i * 30;
    const [nx, ny] = polar(cx, cy, 67, ang);
    nums += `<text x="${nx.toFixed(1)}" y="${(ny + 5).toFixed(1)}" text-anchor="middle" font-size="14" font-weight="900" fill="#48327d">${fa(i)}</text>`;
  }
  const minAng = -90 + min * 6;
  const hourAng = -90 + ((hour % 12) + min / 60) * 30;
  const [mx, my] = polar(cx, cy, 58, minAng);
  const [hx, hy] = polar(cx, cy, 38, hourAng);
  return `<svg class="clock-svg" viewBox="0 0 200 200" aria-label="ساعت">
    <circle cx="100" cy="100" r="90" fill="#ffffff" stroke="#8f6cf6" stroke-width="7"/>
    <circle cx="100" cy="100" r="83" fill="#faf7ff" stroke="#efe6ff" stroke-width="2"/>
    ${nums}
    <line x1="100" y1="100" x2="${hx.toFixed(1)}" y2="${hy.toFixed(1)}" stroke="#48327d" stroke-width="7" stroke-linecap="round"/>
    <line x1="100" y1="100" x2="${mx.toFixed(1)}" y2="${my.toFixed(1)}" stroke="#ff6fae" stroke-width="5" stroke-linecap="round"/>
    <circle cx="100" cy="100" r="6" fill="#7651e8"/>
  </svg>`;
}

function uniqueNumOptions(ans, min, max, step = 1) {
  const s = new Set([ans]);
  let guard = 0;
  while (s.size < 4 && guard < 80) {
    guard++;
    const delta = rand(-4, 4) * step;
    const val = ans + delta;
    if (val >= min && val <= max && val !== ans) s.add(val);
  }
  for (let v = min; s.size < 4 && v <= max; v += step) s.add(v);
  return [...s].sort(() => Math.random() - 0.5);
}

function makeWorldQuestion(m) {
  if (m === 'mul_visual') {
    const a = rand(2, 5);
    const b = rand(2, 6);
    const prod = a * b;
    const theme = pickVisualTheme();
    return {
      mode: m,
      a, b, theme,
      ans: prod,
      questionHtml: `<span dir="ltr">${fa(a)} <span class="op">×</span> ${fa(b)} <span class="op">=</span> ؟</span>`,
      subtext: `هر دسته ${fa(b)} ${theme.name} دارد؛ روی دسته‌ها بزن تا بشماری!`,
      options: uniqueNumOptions(prod, Math.max(2, prod - 10), prod + 10).map(v => ({ val: v, label: fa(v) }))
    };
  }

  if (m === 'mul_fill') {
    const a = rand(2, 10);
    const b = rand(2, 10);
    const prod = a * b;
    const hideSecond = Math.random() < 0.5;
    const ans = hideSecond ? b : a;
    return {
      mode: m,
      ans,
      questionHtml: hideSecond
        ? `<span dir="ltr">${fa(a)} <span class="op">×</span> <span class="mystery-slot" id="cmpSlot">؟</span> <span class="op">=</span> ${fa(prod)}</span>`
        : `<span dir="ltr"><span class="mystery-slot" id="cmpSlot">؟</span> <span class="op">×</span> ${fa(b)} <span class="op">=</span> ${fa(prod)}</span>`,
      subtext: 'عدد پنهان‌شده را از بین گزینه‌ها انتخاب کن!',
      options: uniqueNumOptions(ans, 1, 12).map(v => ({ val: v, label: fa(v) }))
    };
  }

  if (m === 'mul_challenge' || m === 'mul_speed' || m === 'mul') {
    const a = rand(2, 10);
    const b = rand(2, 10);
    const prod = a * b;
    return {
      mode: m,
      ans: prod,
      questionHtml: `<span dir="ltr">${fa(a)} <span class="op">×</span> ${fa(b)} <span class="op">=</span> ؟</span>`,
      subtext: m === 'mul_speed' ? 'سریع‌ترین جوابت را بزن!' : 'جواب درست ضرب را انتخاب کن.',
      options: uniqueNumOptions(prod, Math.max(4, prod - 12), prod + 12).map(v => ({ val: v, label: fa(v) }))
    };
  }

  if (m === 'div_visual') {
    const divisor = rand(2, 5);
    const quotient = rand(2, 5);
    const dividend = divisor * quotient;
    const icons = ['🍎', '🍓', '🧁', '🍬', '🌟'];
    const icon = icons[rand(0, icons.length - 1)];
    return {
      mode: m,
      dividend, divisor, quotient, icon,
      ans: quotient,
      questionHtml: `<span dir="ltr">${fa(dividend)} <span class="op">÷</span> ${fa(divisor)} <span class="op">=</span> ؟</span>`,
      subtext: `${fa(dividend)} ${icon} را بین ${fa(divisor)} سبد مساوی تقسیم کن؛ روی سبدها بزن تا پخش شود!`,
      options: uniqueNumOptions(quotient, 1, 9).map(v => ({ val: v, label: fa(v) }))
    };
  }

  if (m === 'div_family') {
    const a = rand(2, 9);
    const b = rand(2, 9);
    const prod = a * b;
    const askB = Math.random() < 0.5;
    const shown = askB ? a : b;
    const ans = askB ? b : a;
    return {
      mode: m,
      ans,
      questionHtml: `<div style="font-size:clamp(22px,4vw,30px);color:#805ce3;width:100%" dir="ltr">${fa(a)} × ${fa(b)} = ${fa(prod)}</div><div dir="ltr">${fa(prod)} <span class="op">÷</span> ${fa(shown)} <span class="op">=</span> ؟</div>`,
      subtext: 'از روی ضرب بالا، جواب تقسیم را پیدا کن!',
      options: uniqueNumOptions(ans, 2, 10).map(v => ({ val: v, label: fa(v) }))
    };
  }

  if (m === 'div_quiz') {
    const a = rand(2, 10);
    const b = rand(2, 10);
    const prod = a * b;
    return {
      mode: m,
      ans: b,
      questionHtml: `<span dir="ltr">${fa(prod)} <span class="op">÷</span> ${fa(a)} <span class="op">=</span> ؟</span>`,
      subtext: 'جواب درست تقسیم را انتخاب کن.',
      options: uniqueNumOptions(b, 2, 12).map(v => ({ val: v, label: fa(v) }))
    };
  }

  if (m === 'frac_read') {
    const den = rand(2, 8);
    const num = rand(1, den - 1);
    const colors = ['#ff79b7', '#73e6c2', '#ffd65a', '#68c8ff'];
    const color = colors[rand(0, colors.length - 1)];
    const ansKey = `${num}/${den}`;
    const opts = [{ val: ansKey, n: num, d: den }];
    let guard = 0;
    while (opts.length < 4 && guard < 80) {
      guard++;
      const d2 = rand(2, 8);
      const n2 = rand(1, d2 - 1);
      const k = `${n2}/${d2}`;
      if (!opts.some(o => o.val === k)) opts.push({ val: k, n: n2, d: d2 });
    }
    return {
      mode: m,
      num, den, color,
      ans: ansKey,
      questionHtml: 'چه کسری از شکل رنگ شده است؟',
      subtext: 'تعداد قسمت‌های رنگی در صورت و کل قسمت‌ها در مخرج است.',
      options: opts.sort(() => Math.random() - 0.5).map(o => ({ val: o.val, label: fracHtml(o.n, o.d) }))
    };
  }

  if (m === 'frac_paint') {
    const den = rand(3, 8);
    const num = rand(1, den - 1);
    return {
      mode: m,
      num, den,
      ans: num,
      questionHtml: `<span>کسر ${fracHtml(num, den)} را رنگ کن</span>`,
      subtext: `از ${fa(den)} تکه، دقیقاً ${fa(num)} تکه را با لمس کردن رنگ کن!`,
      options: []
    };
  }

  if (m === 'frac_compare') {
    const sameDen = Math.random() < 0.65;
    let n1, d1, n2, d2;
    if (sameDen) {
      d1 = d2 = rand(3, 8);
      n1 = rand(1, d1 - 1);
      n2 = rand(1, d2 - 1);
      while (n2 === n1 && Math.random() < 0.7) n2 = rand(1, d2 - 1);
    } else {
      n1 = n2 = 1;
      d1 = rand(2, 6);
      d2 = rand(2, 6);
    }
    const v1 = n1 / d1;
    const v2 = n2 / d2;
    const ans = Math.abs(v1 - v2) < 1e-6 ? '=' : (v1 > v2 ? '>' : '<');
    return {
      mode: m,
      n1, d1, n2, d2,
      ans,
      questionHtml: `<span dir="ltr">${fracHtml(n1, d1)} <span class="mystery-slot" id="cmpSlot">؟</span> ${fracHtml(n2, d2)}</span>`,
      subtext: 'شکل هر دو کسر را ببین و علامت درست را انتخاب کن.',
      options: [
        { val: '>', label: '<span dir="ltr">&gt;</span><span class="cmp-sub">چپ بزرگ‌تر</span>' },
        { val: '=', label: '<span dir="ltr">=</span><span class="cmp-sub">مساوی</span>' },
        { val: '<', label: '<span dir="ltr">&lt;</span><span class="cmp-sub">راست بزرگ‌تر</span>' }
      ]
    };
  }

  if (m === 'clock_read') {
    const h = rand(1, 12);
    const mins = [0, 15, 30, 45, 5, 10, 20, 25, 35, 40, 50, 55];
    const min = mins[rand(0, mins.length - 1)];
    const ans = timeFa(h, min);
    const set = new Set([ans]);
    let guard = 0;
    while (set.size < 4 && guard < 60) {
      guard++;
      const h2 = ((h - 1 + rand(-2, 2) + 12) % 12) + 1;
      const m2 = mins[rand(0, 3)];
      set.add(timeFa(h2, m2));
    }
    return {
      mode: m,
      h, min,
      ans,
      questionHtml: 'ساعت چند است؟',
      subtext: 'عقربه کوچک ساعت‌شمار و عقربه صورتی دقیقه‌شمار است.',
      options: [...set].sort(() => Math.random() - 0.5).map(v => ({ val: v, label: `<span dir="ltr">${v}</span>` }))
    };
  }

  if (m === 'clock_24') {
    const h12 = rand(1, 11);
    const isAfternoon = Math.random() < 0.75;
    const min = [0, 30][rand(0, 1)];
    const h24 = isAfternoon ? h12 + 12 : h12;
    const ans = timeFa(h24, min);
    const periodText = isAfternoon ? (h12 >= 7 ? 'شب 🌙' : 'بعدازظهر ☀️') : 'صبح 🌅';
    const set = new Set([ans, timeFa(h12, min), timeFa(((h12 + 11) % 12) + 13, min)]);
    while (set.size < 4) set.add(timeFa(rand(13, 23), min));
    return {
      mode: m,
      h: h12, min, isAfternoon, periodText,
      ans,
      questionHtml: `ساعت ۲۴ ساعته: ${fa(h12)}${min ? ' و نیم' : ''} ${periodText}`,
      subtext: 'در زمان بعدازظهر و شب، ۱۲ ساعت به ساعت اضافه می‌شود!',
      options: [...set].sort(() => Math.random() - 0.5).map(v => ({ val: v, label: `<span dir="ltr">${v}</span>` }))
    };
  }

  if (m === 'clock_elapsed') {
    const h1 = rand(1, 10);
    const m1 = [0, 15, 30][rand(0, 2)];
    const diff = [15, 30, 45, 60][rand(0, 3)];
    const totalM = h1 * 60 + m1 + diff;
    const h2 = Math.floor(totalM / 60);
    const m2 = totalM % 60;
    return {
      mode: m,
      h1, m1, h2, m2,
      ans: diff,
      questionHtml: 'چند دقیقه زمان گذشته است؟',
      subtext: `از ساعت ${timeFa(h1, m1)} تا ${timeFa(h2, m2)} را مقایسه کن.`,
      options: [15, 30, 45, 60].map(v => ({ val: v, label: `${fa(v)} دقیقه` }))
    };
  }

  if (m === 'num_pattern') {
    const steps = [3, 4, 5, 10, 25, 50, 100, 1000];
    const step = steps[rand(0, steps.length - 1)];
    const start = step >= 100 ? rand(1, 4) * step : rand(10, 60);
    const seq = [start, start + step, start + step * 2, start + step * 3];
    const ans = seq[3];
    return {
      mode: m,
      ans,
      questionHtml: `<span dir="ltr">${fa(seq[0])} ، ${fa(seq[1])} ، ${fa(seq[2])} ، <span class="mystery-slot">؟</span></span>`,
      subtext: 'ببین عددها چندتا چندتا زیاد می‌شوند!',
      options: uniqueNumOptions(ans, Math.max(1, ans - step * 3), ans + step * 3, Math.max(1, Math.min(step, 50)))
        .map(v => ({ val: v, label: fa(v) }))
    };
  }

  if (m === 'num_compare') {
    const a = rand(1200, 9800);
    let b = a + rand(-350, 350);
    if (Math.random() < 0.15) b = a;
    if (b < 1000) b = a + 200;
    const ans = a === b ? '=' : (a > b ? '>' : '<');
    return {
      mode: m,
      ans,
      questionHtml: `<span dir="ltr">${fa(a)} <span class="mystery-slot" id="cmpSlot">؟</span> ${fa(b)}</span>`,
      subtext: 'اول رقم هزارگان و بعد صدگان را مقایسه کن!',
      options: [
        { val: '>', label: '<span dir="ltr">&gt;</span><span class="cmp-sub">چپ بزرگ‌تر</span>' },
        { val: '=', label: '<span dir="ltr">=</span><span class="cmp-sub">مساوی</span>' },
        { val: '<', label: '<span dir="ltr">&lt;</span><span class="cmp-sub">راست بزرگ‌تر</span>' }
      ]
    };
  }

  const th = rand(1, 8);
  const hu = rand(1, 9);
  const te = rand(1, 9);
  const on = rand(1, 9);
  const full = th * 1000 + hu * 100 + te * 10 + on;
  if (Math.random() < 0.55) {
    const wrongs = new Set([full]);
    wrongs.add(hu * 1000 + th * 100 + te * 10 + on);
    wrongs.add(th * 1000 + hu * 100 + on * 10 + te);
    wrongs.add(th * 1000 + te * 100 + hu * 10 + on);
    while (wrongs.size < 4) wrongs.add(full + rand(-2, 2) * 100);
    return {
      mode: 'num_place',
      placeParts: [`${fa(th)} هزارتایی`, `${fa(hu)} صدتایی`, `${fa(te)} ده‌تایی`, `${fa(on)} یکی`],
      ans: full,
      questionHtml: 'این عدد کدام است؟',
      subtext: 'مرتبه‌های عدد را کنار هم بگذار.',
      options: [...wrongs].sort(() => Math.random() - 0.5).map(v => ({ val: v, label: fa(v) }))
    };
  }
  const places = [
    { name: 'هزارگان', val: th },
    { name: 'صدگان', val: hu },
    { name: 'دهگان', val: te },
    { name: 'یکان', val: on }
  ];
  const target = places[rand(0, 3)];
  const distinctDigits = new Set([th, hu, te, on]).size === 4;
  return {
    mode: 'num_place',
    ans: target.val,
    questionHtml: `در عدد <span dir="ltr">${fa(full)}</span> رقم <b>${target.name}</b> چند است؟`,
    subtext: 'از راست به چپ: یکان، دهگان، صدگان، هزارگان.',
    options: distinctDigits
      ? [th, hu, te, on].sort(() => Math.random() - 0.5).map(v => ({ val: v, label: fa(v) }))
      : uniqueNumOptions(target.val, 1, 9).map(v => ({ val: v, label: fa(v) }))
  };
}

function buildWorldQuestions(m) {
  if (m === 'mixed') {
    const mixPool = [
      'mul_challenge', 'mul_fill',
      'div_quiz', 'div_family',
      'frac_read', 'frac_compare',
      'clock_read', 'clock_24',
      'num_pattern', 'num_place'
    ];
    return mixPool.map(kind => makeWorldQuestion(kind));
  }
  const count = m === 'mul_speed' ? 120 : 10;
  return Array.from({ length: count }, () => makeWorldQuestion(m));
}

function updateSpeedHud(popText) {
  const pill = $('wStreakPill');
  const card = $('wGameCard');
  if (speedStreak >= 3) {
    pill.textContent = `🔥 زنجیره رعدوبرق: ${fa(speedStreak)}`;
    pill.classList.add('hot');
    card.classList.add('lightning-hot');
  } else {
    pill.textContent = `⚡ زنجیره: ${fa(speedStreak)}`;
    pill.classList.remove('hot');
    card.classList.remove('lightning-hot');
  }

  const popEl = $('wSpeedPop');
  if (popText !== undefined) {
    popEl.textContent = popText;
    popEl.classList.remove('pop');
    void popEl.offsetWidth;
    if (popText) popEl.classList.add('pop');
  }
}

function updateSpeedTimerUI() {
  $('wTimer').textContent = '⏱ ' + fa(seconds);
  const fill = $('wSpeedBarFill');
  fill.style.width = Math.max(0, (seconds / 60) * 100) + '%';
  const urgent = seconds <= 10;
  fill.classList.toggle('urgent', urgent);
  $('wTimer').classList.toggle('timer-urgent', urgent);
}

function startTablesMode() {
  currentModeKey = 'mul_tables';
  $('wModeLabel').textContent = '📚 شهر جدول ضرب';
  $('wScoreWrap').style.display = 'none';
  $('wCounter').style.display = 'none';
  $('wTimer').style.display = 'none';
  $('wBestStat').style.display = 'none';
  $('wSpeedHud').style.display = 'none';
  $('wQuestionLabel').textContent = 'آموزش جدول ضرب';
  $('wQuestion').classList.remove('question-double');
  $('wQuestion').classList.add('question-text');
  $('wQuestion').textContent = 'کدوم جدول رو تمرین کنیم؟';
  $('wSubtext').textContent = 'روی هر جدول بزن تا ردیف‌هایش را تمرین کنی.';
  $('wAnswers').innerHTML = '';
  $('wFeedback').textContent = '';
  $('wNextBtn').style.display = 'none';
  if ($('wActionArea')) $('wActionArea').classList.remove('is-answered');
  showScreen('worldGameScreen', true);
  sfx('mode');
  renderTablesChoices();
}

function renderTablesChoices() {
  $('wStage').innerHTML = `<div class="tables">${Array.from({ length: 9 }, (_, i) => i + 2)
    .map(n => `<button class="table-btn" onclick="openTable(${n})">جدول ${fa(n)} ✨</button>`)
    .join('')}</div>`;
}

function openTable(n) {
  $('wQuestion').textContent = `جدول ضرب ${fa(n)} 🌟`;
  $('wSubtext').textContent = 'روی هر ردیف بزن تا مرور کنی!';
  const rows = Array.from({ length: 10 }, (_, i) =>
    `<div class="table-row" onclick="clickTableRow(this)"><span>${fa(n)} × ${fa(i + 1)}</span><strong>${fa(n * (i + 1))}</strong><span>⭐</span></div>`
  ).join('');
  $('wStage').innerHTML = `<div style="margin-top:14px">${rows}</div>
    <button class="bigbtn" onclick="backToTables()">انتخاب جدول دیگر</button>`;
  sfx('table');
}

function clickTableRow(el) {
  sfx('row');
  el.classList.add('pop');
  setTimeout(() => el.classList.remove('pop'), 180);
}

function backToTables() {
  sfx('nav');
  $('wQuestion').textContent = 'کدوم جدول رو تمرین کنیم؟';
  $('wSubtext').textContent = 'روی هر جدول بزن تا ردیف‌هایش را تمرین کنی.';
  renderTablesChoices();
}

function startWorldMode(m) {
  if (m === 'mul_tables') {
    startTablesMode();
    return;
  }

  clearTimers();
  currentModeKey = m;
  questions = buildWorldQuestions(m);
  qi = 0;
  score = 0;
  answered = false;
  seconds = 60;
  speedCount = 0;
  speedStreak = 0;
  bestSpeedStreak = 0;

  const isSpeed = m === 'mul_speed';
  $('wScoreWrap').style.display = 'block';
  $('wCounter').style.display = 'block';
  $('wTimer').style.display = isSpeed ? 'block' : 'none';
  $('wBestStat').style.display = isSpeed ? 'block' : 'none';
  $('wSpeedHud').style.display = isSpeed ? 'block' : 'none';
  $('wGameCard').classList.remove('lightning-hot');
  $('wTimer').classList.remove('timer-urgent');

  const w = WORLDS[worldKey] || WORLDS.multiplication;
  const modeInfo = w.modes.find(x => x.key === m);
  $('wModeLabel').textContent = modeInfo ? `${modeInfo.icon} ${modeInfo.title}` : `${w.icon} ${w.title}`;
  $('wScore').textContent = fa(0);

  if (isSpeed) {
    $('wBestSpeed').textContent = fa(bestSpeed);
    updateSpeedTimerUI();
    updateSpeedHud('');
  }

  showScreen('worldGameScreen', true);
  sfx('mode');
  renderWorldQuestion();

  if (isSpeed) {
    timerId = setInterval(() => {
      seconds--;
      updateSpeedTimerUI();
      if (seconds > 0 && seconds <= 10) sfx('tick');
      if (seconds <= 0) {
        clearTimers();
        finishWorldGame();
      }
    }, 1000);
  }
}

function renderMulVisualStage(q) {
  visualCounted = 0;
  const theme = q.theme || VISUAL_THEMES[0];
  let groupsHtml = '';
  let sumChipsHtml = '';
  for (let i = 0; i < q.a; i++) {
    const icons = Array.from({ length: q.b }, () => `<span>${theme.icon}</span>`).join('');
    groupsHtml += `
      <div class="group" onclick="clickVisualGroup(this, ${q.b})">
        <div class="group-items">${icons}</div>
        <div class="group-foot">
          <span>دسته ${fa(i + 1)}</span>
          <span class="group-count">${fa(q.b)} تا</span>
        </div>
      </div>`;
    if (i > 0) sumChipsHtml += '<span class="sum-op">+</span>';
    sumChipsHtml += `<span class="sum-chip" id="sumChip${i}">${fa(q.b)}</span>`;
  }
  return `
    <div class="visuals">${groupsHtml}</div>
    <div class="visual-sum">${sumChipsHtml}<span class="sum-op">=</span><span class="sum-chip" id="visualSumTotal">؟</span></div>`;
}

function clickVisualGroup(el, perGroup) {
  el.classList.add('tapped');
  setTimeout(() => el.classList.remove('tapped'), 160);
  if (!el.classList.contains('counted')) {
    el.classList.add('counted');
    visualCounted++;
    const badge = el.querySelector('.group-count');
    if (badge) badge.textContent = fa(visualCounted * perGroup);
    const chip = $('sumChip' + (visualCounted - 1));
    if (chip) chip.classList.add('lit');
    sfx('type', visualCounted);
  } else {
    sfx('click');
  }
}

function renderWorldQuestion() {
  if (qi >= questions.length) {
    finishWorldGame();
    return;
  }
  answered = false;
  divStep = 0;
  paintSelected = new Set();

  const q = questions[qi];
  const isSpeed = currentModeKey === 'mul_speed';
  const w = WORLDS[worldKey] || WORLDS.multiplication;
  const modeInfo = w.modes.find(x => x.key === currentModeKey);
  const modeTitle = modeInfo ? modeInfo.title : w.title;
  $('wQuestionLabel').textContent = isSpeed
    ? 'با سرعت رعدوبرق جواب بده!'
    : `${modeTitle} • سوال ${fa(qi + 1)} از ${fa(questions.length)}`;
  $('wCounter').textContent = isSpeed ? `⚡ ${fa(speedCount)} پاسخ` : `🎯 ${fa(qi + 1)} از ${fa(questions.length)}`;
  const isTextQ = ['frac_read', 'frac_paint', 'clock_read', 'clock_24', 'clock_elapsed', 'num_place'].includes(q.mode);
  $('wQuestion').classList.toggle('question-text', isTextQ);
  $('wQuestion').classList.toggle('question-double', q.mode === 'div_family');
  $('wQuestion').innerHTML = q.questionHtml;
  $('wSubtext').textContent = q.subtext;
  $('wFeedback').textContent = '';
  $('wNextBtn').style.display = 'none';
  if ($('wActionArea')) $('wActionArea').classList.remove('is-answered');

  const stage = $('wStage');
  stage.innerHTML = '';

  if (q.mode === 'mul_visual') {
    stage.innerHTML = renderMulVisualStage(q);
  } else if (q.mode === 'div_visual') {
    let baskets = '';
    for (let i = 0; i < q.divisor; i++) {
      baskets += `<div class="group" onclick="stepDivision(${q.quotient})">
        <div class="group-items" id="divBasket${i}"></div>
        <div class="group-foot"><span>سبد ${fa(i + 1)}</span><span class="group-count" id="divCount${i}">۰ تا</span></div>
      </div>`;
    }
    stage.innerHTML = `<div class="visuals">${baskets}</div>`;
  } else if (q.mode === 'frac_read') {
    stage.innerHTML = `<div class="visual-board">${pieSvg(q.den, q.num, false, q.color)}</div>`;
  } else if (q.mode === 'frac_paint') {
    stage.innerHTML = `<div class="visual-board">${pieSvg(q.den, 0, true, '#ff79b7')}</div>
      <button class="bigbtn paint-submit-btn" id="wPaintSubmitBtn" onclick="submitPaint(${q.num})">بررسی رنگ‌آمیزی ✓</button>`;
  } else if (q.mode === 'frac_compare') {
    stage.innerHTML = `<div class="visual-board" dir="ltr">
      <div>${pieSvg(q.d1, q.n1, false, '#ff79b7')}<div style="font-weight:900;margin-top:4px">${fracHtml(q.n1, q.d1)}</div></div>
      <div>${pieSvg(q.d2, q.n2, false, '#68c8ff')}<div style="font-weight:900;margin-top:4px">${fracHtml(q.n2, q.d2)}</div></div>
    </div>`;
  } else if (q.mode === 'clock_read') {
    stage.innerHTML = `<div class="visual-board">${clockSvg(q.h, q.min)}</div>`;
  } else if (q.mode === 'clock_24') {
    stage.innerHTML = `<div class="day-badge ${q.isAfternoon ? 'night' : ''}">${q.periodText}</div>
      <div class="visual-board">${clockSvg(q.h, q.min)}</div>`;
  } else if (q.mode === 'clock_elapsed') {
    stage.innerHTML = `<div class="clock-mini-row" dir="ltr">
      <div>${clockSvg(q.h1, q.m1)}<div style="font-weight:900">${timeFa(q.h1, q.m1)}</div></div>
      <div style="font-size:26px;font-weight:900;color:#805ce3">تا</div>
      <div>${clockSvg(q.h2, q.m2)}<div style="font-weight:900">${timeFa(q.h2, q.m2)}</div></div>
    </div>`;
  } else if (q.mode === 'num_place' && q.placeParts) {
    stage.innerHTML = `<div class="place-cards">${q.placeParts.map(p => `<span class="place-card">${p}</span>`).join('')}</div>`;
  }

  const ansBox = $('wAnswers');
  if (q.mode === 'frac_paint') {
    ansBox.innerHTML = '';
  } else {
    ansBox.style.gridTemplateColumns = q.options.length === 3 ? 'repeat(3, 1fr)' : 'repeat(2, 1fr)';
    ansBox.innerHTML = q.options
      .map((o, idx) => `<button class="answer" data-val="${String(o.val)}" onclick="checkWorldOption(${idx}, this)">${o.label}</button>`)
      .join('');
  }
}

function stepDivision(maxStep) {
  if (divStep >= maxStep) {
    sfx('click');
    return;
  }
  divStep++;
  const q = questions[qi];
  sfx('type', divStep);
  for (let i = 0; i < q.divisor; i++) {
    const box = $('divBasket' + i);
    const cnt = $('divCount' + i);
    if (box) box.innerHTML = Array.from({ length: divStep }, () => `<span>${q.icon}</span>`).join('');
    if (cnt) cnt.textContent = `${fa(divStep)} تا`;
    const grp = box ? box.closest('.group') : null;
    if (grp) {
      grp.classList.add('counted', 'tapped');
      setTimeout(() => grp.classList.remove('tapped'), 160);
    }
  }
}

function toggleSlice(idx, el) {
  if (answered) return;
  if (paintSelected.has(idx)) {
    paintSelected.delete(idx);
    el.setAttribute('fill', '#fff8ee');
    sfx('deselect');
  } else {
    paintSelected.add(idx);
    el.setAttribute('fill', '#ff79b7');
    sfx('type', paintSelected.size);
  }
}

function submitPaint(targetNum) {
  if (answered) return;
  if (paintSelected.size === 0) {
    sfx('wrong');
    $('wFeedback').textContent = 'اول چند تکه را با لمس کردن رنگ کن!';
    $('wFeedback').style.color = '#d95c91';
    return;
  }
  handleWorldResult(paintSelected.size === targetNum, `${fa(targetNum)} تکه`, null);
}

function checkWorldOption(idx, btn) {
  if (answered) return;
  const q = questions[qi];
  const chosen = q.options[idx];
  handleWorldResult(chosen.val === q.ans, q.ans, btn);
}

function handleWorldResult(correct, correctVal, btn) {
  answered = true;
  if (btn) btn.classList.add(correct ? 'correct' : 'wrong');

  const q = questions[qi];
  const isSpeed = currentModeKey === 'mul_speed';

  const cmpSlot = $('cmpSlot');
  if (cmpSlot) {
    cmpSlot.textContent = typeof correctVal === 'number' ? fa(correctVal) : String(correctVal);
    cmpSlot.classList.add('solved');
  }

  if (q.mode === 'mul_visual') {
    document.querySelectorAll('.sum-chip').forEach(c => c.classList.add('lit'));
    const totalEl = $('visualSumTotal');
    if (totalEl) totalEl.textContent = fa(q.ans);
  }

  if (correct) {
    score++;
    totalStars++;
    localStorage.setItem('zd_stars', totalStars);
    $('wScore').textContent = fa(score);

    if (isSpeed) {
      speedCount++;
      speedStreak++;
      if (speedStreak > bestSpeedStreak) bestSpeedStreak = speedStreak;
      updateSpeedHud(speedStreak >= 3 ? `+۱ ⚡ رعدوبرق (×${fa(speedStreak)})` : '+۱ ⭐');
      $('wFeedback').textContent = speedStreak >= 3 ? `عالیه! زنجیره ${fa(speedStreak)}تایی! ⚡` : pickPraise();
      $('wFeedback').style.color = '#20a775';
      sfx(speedStreak >= 3 ? 'match' : 'correct');
      if (speedStreak % 3 === 0) confetti();
    } else {
      $('wFeedback').textContent = pickPraise();
      $('wFeedback').style.color = '#20a775';
      sfx('correct');
      if (score % 3 === 0) confetti();
    }
  } else {
    const shownAnswer = q.mode === 'frac_read'
      ? `${fa(q.num)} از ${fa(q.den)}`
      : (typeof correctVal === 'number' ? fa(correctVal) : String(correctVal));
    $('wFeedback').textContent = `نزدیک بود! جواب درست ${shownAnswer} است 💜`;
    $('wFeedback').style.color = '#d95c91';
    sfx('wrong');

    document.querySelectorAll('#wAnswers .answer').forEach(b => {
      if (b.dataset.val === String(q.ans)) b.classList.add('correct');
    });

    if (isSpeed) {
      speedStreak = 0;
      updateSpeedHud(`جواب درست: ${fa(q.ans)}`);
    }
  }

  $('wNextBtn').style.display = isSpeed ? 'none' : 'inline-block';
  if ($('wPaintSubmitBtn')) $('wPaintSubmitBtn').style.display = 'none';
  if ($('wActionArea') && !isSpeed) $('wActionArea').classList.add('is-answered');

  if (isSpeed) {
    speedNextTimer = setTimeout(() => {
      if (!$('worldGameScreen').classList.contains('active')) return;
      qi++;
      renderWorldQuestion();
    }, correct ? 360 : 700);
  }
}

function nextWorldQuestion() {
  sfx('click');
  qi++;
  renderWorldQuestion();
  if (window.scrollY > 10) window.scrollTo({ top: 0, behavior: 'smooth' });
}

function finishWorldGame() {
  clearTimers();
  $('wGameCard').classList.remove('lightning-hot');
  $('wTimer').classList.remove('timer-urgent');

  const got = score;
  const isSpeed = currentModeKey === 'mul_speed';
  const isNewRecord = isSpeed && got > bestSpeed;
  if (isNewRecord) {
    bestSpeed = got;
    localStorage.setItem('zd_speed', bestSpeed);
  }

  const title = isSpeed
    ? (isNewRecord ? 'رکورد جدید رعدوبرق! 🏆⚡' : 'رعدوبرق واقعی!')
    : got >= 8 ? 'قهرمانِ قهرمان‌ها!' : got >= 5 ? 'آفرین، رو به پیشرفتی!' : 'تلاش قشنگی بود!';

  $('wEndEmoji').textContent = isNewRecord ? '⚡' : got >= 8 ? '🏆' : got >= 4 ? '🌟' : '🦊';
  $('wEndTitle').textContent = title;
  $('wEndMessage').textContent = isSpeed
    ? `قهرمان، در ۶۰ ثانیه ${fa(speedCount)} جواب درست دادی! بیشترین زنجیره رعدوبرق تو: ${fa(bestSpeedStreak)} 🔥`
    : `قهرمان، از ${fa(questions.length)} سوال، ${fa(got)} تا را درست جواب دادی!`;
  $('wEndScore').textContent = fa(got);
  $('wBackMenuBtn').style.display = worldKey === 'mixed' ? 'none' : 'inline-block';

  showScreen('worldEndScreen', true);
  sfx(got >= 5 || (isSpeed && got >= 1) ? 'win' : 'nav');
  if (got >= 5 || isNewRecord) confetti();
}

function restartWorldMode() {
  startWorldMode(currentModeKey);
}

function backToWorldMenu() {
  if (worldKey === 'mixed') {
    window.location.href = 'index.html';
    return;
  }
  showScreen('worldMenuScreen');
}

function exitWorldGame() {
  if (worldKey === 'mixed') {
    window.location.href = 'index.html';
  } else {
    showScreen('worldMenuScreen');
  }
}

function confetti() {
  const symbols = ['⭐', '✨', '🌈', '💜', '🎉', '🟡'];
  for (let i = 0; i < 24; i++) {
    const e = document.createElement('div');
    e.className = 'confetti';
    e.textContent = symbols[rand(0, symbols.length - 1)];
    e.style.left = rand(0, 100) + 'vw';
    e.style.animationDelay = Math.random() * 0.5 + 's';
    document.body.appendChild(e);
    setTimeout(() => e.remove(), 2700);
  }
}

function initWorldPage() {
  syncAudioButtons();
  syncClassButton();
  const w = WORLDS[worldKey] || WORLDS.multiplication;
  $('worldBrandMark').textContent = w.icon;
  $('worldTitle').textContent = w.title;
  $('worldSubtitle').textContent = w.subtitle;
  $('menuStars').textContent = fa(totalStars);

  if (worldKey === 'mixed' || !w.modes.length) {
    startWorldMode('mixed');
    return;
  }

  $('worldMenuBadge').textContent = `${w.icon} ${w.title}`;
  $('worldMenuHeading').textContent = `در ${w.title} کدام بازی را شروع کنیم؟`;
  $('worldMenuDesc').textContent = w.desc;

  const grid = $('worldModesGrid');
  grid.classList.toggle('five', w.modes.length === 5);
  grid.innerHTML = w.modes.map(m => `
    <button class="mode ${m.color}" onclick="startWorldMode('${m.key}')">
      <div class="emoji">${m.icon}</div>
      <h3>${m.title}</h3>
      <p>${m.desc}</p>
    </button>
  `).join('');
}

initWorldPage();
