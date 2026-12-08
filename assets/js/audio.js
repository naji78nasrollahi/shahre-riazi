// Web Audio API synthesizer for playful UI sound effects and background music
(function () {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  let ctx = null;
  let masterGain = null;
  let sfxGain = null;
  let bgmGain = null;

  let soundEnabled = localStorage.getItem('zd_sound') !== '0';
  let musicEnabled = localStorage.getItem('zd_music') !== '0';

  let bgmTimer = null;
  let bgmStep = 0;
  let nextNoteTime = 0;
  let isDucking = false;
  let duckTimer = null;
  let sfxStamp = 0;

  // 116 BPM -> eighth note duration ~ 0.2586s
  const STEP_SEC = 60 / 116 / 2;

  const NOTE = {
    G2: 98.00, A2: 110.00, B2: 123.47,
    C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.00, A3: 220.00, B3: 246.94,
    C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.00, A4: 440.00, B4: 493.88,
    C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.00, B5: 987.77,
    C6: 1046.50, D6: 1174.66, E6: 1318.51, G6: 1567.98, A6: 1760.00
  };

  // Cheerful 8-bar (64-step) kids puzzle-game loop in C major
  const MELODY = [
    // Bar 1 (C)
    NOTE.E5, 0, NOTE.G5, NOTE.E5, NOTE.C5, 0, NOTE.D5, NOTE.E5,
    // Bar 2 (G)
    NOTE.D5, 0, NOTE.G5, NOTE.F5, NOTE.D5, 0, NOTE.B4, 0,
    // Bar 3 (Am)
    NOTE.C5, 0, NOTE.E5, NOTE.C5, NOTE.A4, 0, NOTE.B4, NOTE.C5,
    // Bar 4 (F -> G)
    NOTE.D5, NOTE.E5, NOTE.F5, NOTE.D5, NOTE.G5, 0, 0, 0,
    // Bar 5 (C)
    NOTE.E5, 0, NOTE.G5, NOTE.A5, NOTE.G5, 0, NOTE.E5, NOTE.C5,
    // Bar 6 (F)
    NOTE.F5, 0, NOTE.A5, NOTE.G5, NOTE.F5, 0, NOTE.D5, 0,
    // Bar 7 (Dm -> G)
    NOTE.E5, NOTE.D5, NOTE.C5, NOTE.D5, NOTE.E5, 0, NOTE.G5, 0,
    // Bar 8 (C)
    NOTE.C6, 0, NOTE.G5, NOTE.E5, NOTE.C5, 0, 0, 0
  ];

  // Bouncy bass pattern (8 steps per bar)
  const BASS = [
    NOTE.C3, 0, 0, 0, NOTE.G2, 0, 0, 0,
    NOTE.G2, 0, 0, 0, NOTE.D3, 0, 0, 0,
    NOTE.A2, 0, 0, 0, NOTE.E3, 0, 0, 0,
    NOTE.F2, 0, 0, 0, NOTE.G2, 0, 0, 0,
    NOTE.C3, 0, 0, 0, NOTE.G2, 0, 0, 0,
    NOTE.F2, 0, 0, 0, NOTE.C3, 0, 0, 0,
    NOTE.D3, 0, 0, 0, NOTE.G2, 0, 0, 0,
    NOTE.C3, 0, NOTE.G2, 0, NOTE.C3, 0, 0, 0
  ];

  // Soft off-beat chord plucks per bar (8 bars)
  const CHORDS = [
    [NOTE.C4, NOTE.E4, NOTE.G4],
    [NOTE.B3, NOTE.D4, NOTE.G4],
    [NOTE.C4, NOTE.E4, NOTE.A4],
    [NOTE.C4, NOTE.F4, NOTE.A4],
    [NOTE.C4, NOTE.E4, NOTE.G4],
    [NOTE.C4, NOTE.F4, NOTE.A4],
    [NOTE.D4, NOTE.F4, NOTE.A4],
    [NOTE.C4, NOTE.E4, NOTE.G4]
  ];

  const DIGIT_SCALE = [
    NOTE.C5, NOTE.D5, NOTE.E5, NOTE.G5, NOTE.A5,
    NOTE.C6, NOTE.D6, NOTE.E6, NOTE.G6, NOTE.A6
  ];

  function ensureContext() {
    if (!AudioCtx) return null;
    if (!ctx) {
      ctx = new AudioCtx();
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.knee.value = 18;
      comp.ratio.value = 4;

      masterGain = ctx.createGain();
      masterGain.gain.value = soundEnabled ? 1 : 0;

      sfxGain = ctx.createGain();
      sfxGain.gain.value = 0.65;

      bgmGain = ctx.createGain();
      bgmGain.gain.value = musicEnabled && soundEnabled ? 0.24 : 0;

      sfxGain.connect(masterGain);
      bgmGain.connect(masterGain);
      masterGain.connect(comp);
      comp.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function updateGains() {
    if (!ctx) return;
    const now = ctx.currentTime;
    masterGain.gain.setTargetAtTime(soundEnabled ? 1 : 0, now, 0.03);
    const targetBgm = soundEnabled && musicEnabled ? (isDucking ? 0.07 : 0.24) : 0;
    bgmGain.gain.setTargetAtTime(targetBgm, now, 0.06);
  }

  function tone(freq, startTime, duration, options) {
    if (!ctx) return;
    const {
      type = 'triangle',
      gain = 0.25,
      endFreq = null,
      attack = 0.008,
      dest = sfxGain
    } = options || {};

    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    if (endFreq && endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), startTime + duration);
    }

    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(gain, startTime + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(env);
    env.connect(dest);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  function scheduleBgmStep(step, time) {
    const mel = MELODY[step];
    if (mel) {
      // Toy marimba lead (triangle fundamental + soft sine harmonic)
      tone(mel, time, 0.23, { type: 'triangle', gain: 0.26, attack: 0.007, dest: bgmGain });
      tone(mel * 2, time, 0.12, { type: 'sine', gain: 0.05, attack: 0.005, dest: bgmGain });
    }

    const bass = BASS[step];
    if (bass) {
      tone(bass, time, 0.28, { type: 'sine', gain: 0.34, attack: 0.012, dest: bgmGain });
    }

    // Soft off-beat chord bounce on steps 2 and 6 of each bar
    if (step % 4 === 2) {
      const bar = Math.floor(step / 8);
      const chord = CHORDS[bar] || CHORDS[0];
      chord.forEach(freq => {
        tone(freq, time, 0.14, { type: 'sine', gain: 0.055, attack: 0.006, dest: bgmGain });
      });
    }
  }

  function runBgmScheduler() {
    if (!ctx || !soundEnabled || !musicEnabled || document.hidden) return;
    while (nextNoteTime < ctx.currentTime + 0.16) {
      scheduleBgmStep(bgmStep, nextNoteTime);
      nextNoteTime += STEP_SEC;
      bgmStep = (bgmStep + 1) % MELODY.length;
    }
  }

  function startMusic() {
    if (!soundEnabled || !musicEnabled) return;
    const c = ensureContext();
    if (!c) return;
    updateGains();
    if (bgmTimer) return;
    nextNoteTime = c.currentTime + 0.05;
    bgmTimer = setInterval(runBgmScheduler, 50);
  }

  function stopMusic() {
    if (bgmTimer) {
      clearInterval(bgmTimer);
      bgmTimer = null;
    }
    updateGains();
  }

  function markSfxPlayed() {
    sfxStamp = performance.now();
  }

  function playSfx(kind, detail) {
    if (!soundEnabled) return;
    const c = ensureContext();
    if (!c) return;
    markSfxPlayed();
    const t = c.currentTime;

    switch (kind) {
      case 'click': {
        tone(540, t, 0.065, { type: 'sine', gain: 0.24, endFreq: 780, attack: 0.004 });
        break;
      }
      case 'nav': {
        tone(523.25, t, 0.09, { type: 'triangle', gain: 0.22 });
        tone(659.25, t + 0.05, 0.11, { type: 'triangle', gain: 0.22 });
        break;
      }
      case 'mode': {
        [NOTE.C5, NOTE.E5, NOTE.G5, NOTE.C6].forEach((f, i) => {
          tone(f, t + i * 0.055, 0.16, { type: 'triangle', gain: 0.24 });
        });
        break;
      }
      case 'type': {
        const idx = typeof detail === 'number' && !Number.isNaN(detail)
          ? Math.abs(detail) % DIGIT_SCALE.length
          : 2;
        const freq = DIGIT_SCALE[idx];
        tone(freq, t, 0.075, { type: 'sine', gain: 0.26, endFreq: freq * 1.06, attack: 0.003 });
        tone(freq * 2, t, 0.04, { type: 'triangle', gain: 0.07, attack: 0.003 });
        break;
      }
      case 'backspace': {
        tone(420, t, 0.06, { type: 'sine', gain: 0.18, endFreq: 260, attack: 0.004 });
        break;
      }
      case 'select': {
        tone(587.33, t, 0.08, { type: 'triangle', gain: 0.24, endFreq: 680 });
        break;
      }
      case 'deselect': {
        tone(493.88, t, 0.07, { type: 'triangle', gain: 0.18, endFreq: 392 });
        break;
      }
      case 'correct': {
        [NOTE.C5, NOTE.E5, NOTE.G5, NOTE.C6].forEach((f, i) => {
          tone(f, t + i * 0.06, 0.22, { type: 'triangle', gain: 0.26 });
          tone(f * 2, t + i * 0.06, 0.12, { type: 'sine', gain: 0.07 });
        });
        break;
      }
      case 'match': {
        [NOTE.G5, NOTE.B5, NOTE.D6].forEach((f, i) => {
          tone(f, t + i * 0.05, 0.19, { type: 'triangle', gain: 0.24 });
        });
        break;
      }
      case 'wrong': {
        tone(349.23, t, 0.13, { type: 'triangle', gain: 0.22, endFreq: 310 });
        tone(261.63, t + 0.11, 0.19, { type: 'triangle', gain: 0.22, endFreq: 220 });
        break;
      }
      case 'table': {
        [NOTE.C5, NOTE.D5, NOTE.E5, NOTE.G5, NOTE.A5].forEach((f, i) => {
          tone(f, t + i * 0.04, 0.16, { type: 'sine', gain: 0.2 });
        });
        break;
      }
      case 'row': {
        tone(659.25, t, 0.09, { type: 'triangle', gain: 0.2 });
        tone(880, t + 0.045, 0.12, { type: 'sine', gain: 0.16 });
        break;
      }
      case 'mascot': {
        tone(660, t, 0.08, { type: 'sine', gain: 0.25, endFreq: 990 });
        tone(880, t + 0.08, 0.11, { type: 'sine', gain: 0.22, endFreq: 1180 });
        break;
      }
      case 'tick': {
        tone(880, t, 0.035, { type: 'sine', gain: 0.14, endFreq: 660, attack: 0.002 });
        break;
      }
      case 'win': {
        const notes = [NOTE.C5, NOTE.E5, NOTE.G5, NOTE.C6, NOTE.G5, NOTE.C6];
        const times = [0, 0.08, 0.16, 0.25, 0.37, 0.48];
        notes.forEach((f, i) => {
          tone(f, t + times[i], i === notes.length - 1 ? 0.42 : 0.18, { type: 'triangle', gain: 0.28 });
          tone(f * 2, t + times[i], 0.16, { type: 'sine', gain: 0.08 });
        });
        break;
      }
      default:
        tone(540, t, 0.06, { type: 'sine', gain: 0.2, endFreq: 720 });
    }
  }

  function duckMusic(ms = 2400) {
    isDucking = true;
    updateGains();
    clearTimeout(duckTimer);
    duckTimer = setTimeout(() => {
      isDucking = false;
      updateGains();
    }, ms);
  }

  function unduckMusic() {
    clearTimeout(duckTimer);
    isDucking = false;
    updateGains();
  }

  function setSoundEnabled(val) {
    soundEnabled = !!val;
    localStorage.setItem('zd_sound', soundEnabled ? '1' : '0');
    if (soundEnabled) {
      ensureContext();
      if (musicEnabled) startMusic();
      else updateGains();
    } else {
      stopMusic();
    }
    return soundEnabled;
  }

  function setMusicEnabled(val) {
    musicEnabled = !!val;
    localStorage.setItem('zd_music', musicEnabled ? '1' : '0');
    if (musicEnabled && soundEnabled) {
      startMusic();
    } else {
      stopMusic();
    }
    return musicEnabled;
  }

  function unlockAudio() {
    if (!soundEnabled) return;
    ensureContext();
    if (musicEnabled) startMusic();
  }

  // Unlock Web Audio on first user interaction
  ['pointerdown', 'keydown'].forEach(evt => {
    window.addEventListener(evt, unlockAudio, { once: true, passive: true });
  });

  // Pause scheduler smoothly when tab is hidden
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stopMusic();
    } else if (soundEnabled && musicEnabled && ctx) {
      startMusic();
    }
  });

  // Fallback click sound for any clickable button/section that didn't already trigger a specific SFX
  document.addEventListener('click', (e) => {
    if (!soundEnabled) return;
    const btn = e.target.closest('button, .mascot, .brandmark, .badge, .group');
    if (!btn) return;
    if (performance.now() - sfxStamp < 60) return;
    if (btn.classList.contains('mascot')) {
      playSfx('mascot');
    } else if (btn.classList.contains('badge') && !btn.classList.contains('locked')) {
      playSfx('match');
    } else {
      playSfx('click');
    }
  });

  window.GameAudio = {
    playSfx,
    duckMusic,
    unduckMusic,
    startMusic,
    stopMusic,
    setSoundEnabled,
    setMusicEnabled,
    isSoundEnabled: () => soundEnabled,
    isMusicEnabled: () => musicEnabled
  };
})();
