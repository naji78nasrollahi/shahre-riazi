// Web Audio API synthesizer for playful UI sound effects and background music
(function () {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  let ctx = null;
  let masterGain = null;
  let sfxGain = null;
  let bgmGain = null;
  let leadGain = null;
  let accGain = null;
  let noiseBuffer = null;

  let musicEnabled = localStorage.getItem('zd_music') !== '0';

  let bgmTimer = null;
  let bgmStep = 0;
  let nextNoteTime = 0;
  let isDucking = false;
  let duckTimer = null;
  let sfxStamp = 0;

  // 118 BPM -> eighth note duration ~ 0.2542s, with a light shuffle on off-beats
  const STEP_SEC = 60 / 118 / 2;
  const SWING_SEC = 0.026;

  const NOTE = {
    D2: 73.42, E2: 82.41, F2: 87.31, G2: 98.00, A2: 110.00, B2: 123.47,
    C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.00, A3: 220.00, B3: 246.94,
    C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.00, A4: 440.00, B4: 493.88,
    C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.00, B5: 987.77,
    C6: 1046.50, D6: 1174.66, E6: 1318.51, G6: 1567.98, A6: 1760.00
  };

  // 16-bar (128-step) loop in C major: an A section with the main hook,
  // then a B section that adds a warm pad and a floating counter-line.
  const MELODY = [
    // A — bars 1-8
    NOTE.E5, 0, NOTE.G5, NOTE.E5, NOTE.C5, 0, NOTE.D5, NOTE.E5,
    NOTE.D5, 0, NOTE.G5, NOTE.B5, NOTE.G5, 0, NOTE.D5, 0,
    NOTE.C5, 0, NOTE.E5, NOTE.A5, NOTE.E5, 0, NOTE.C5, NOTE.B4,
    NOTE.A4, 0, NOTE.C5, NOTE.F5, NOTE.A5, NOTE.G5, NOTE.F5, NOTE.E5,
    NOTE.E5, 0, NOTE.G5, NOTE.E5, NOTE.C6, 0, NOTE.B5, NOTE.G5,
    NOTE.F5, 0, NOTE.A5, NOTE.F5, NOTE.D5, 0, NOTE.E5, NOTE.F5,
    NOTE.E5, NOTE.D5, NOTE.C5, NOTE.D5, NOTE.E5, NOTE.G5, NOTE.A5, NOTE.B5,
    NOTE.C6, 0, NOTE.G5, NOTE.E5, NOTE.C5, 0, 0, 0,
    // B — bars 9-16
    NOTE.A5, 0, NOTE.E5, NOTE.A5, NOTE.C6, 0, NOTE.B5, NOTE.A5,
    NOTE.F5, 0, NOTE.C5, NOTE.F5, NOTE.A5, 0, NOTE.G5, NOTE.F5,
    NOTE.G5, 0, NOTE.E5, NOTE.G5, NOTE.C6, 0, NOTE.B5, NOTE.G5,
    NOTE.B5, NOTE.A5, NOTE.G5, NOTE.D5, NOTE.G5, 0, NOTE.B5, NOTE.D6,
    NOTE.C6, 0, NOTE.A5, NOTE.E5, NOTE.A5, 0, NOTE.C6, NOTE.B5,
    NOTE.A5, 0, NOTE.F5, NOTE.D5, NOTE.F5, NOTE.A5, NOTE.G5, NOTE.F5,
    NOTE.G5, NOTE.A5, NOTE.B5, NOTE.C6, NOTE.D6, 0, NOTE.B5, NOTE.G5,
    NOTE.C6, 0, NOTE.G5, NOTE.E5, NOTE.C5, 0, NOTE.E5, NOTE.G5
  ];

  // Walking bass (8 steps per bar, 16 bars)
  const BASS = [
    NOTE.C3, 0, NOTE.G3, 0, NOTE.C3, 0, NOTE.E3, 0,
    NOTE.B2, 0, NOTE.G3, 0, NOTE.B2, 0, NOTE.D3, 0,
    NOTE.A2, 0, NOTE.E3, 0, NOTE.A2, 0, NOTE.C3, 0,
    NOTE.F2, 0, NOTE.C3, 0, NOTE.F2, 0, NOTE.A2, 0,
    NOTE.E2, 0, NOTE.G2, 0, NOTE.E2, 0, NOTE.C3, 0,
    NOTE.D2, 0, NOTE.A2, 0, NOTE.D2, 0, NOTE.F2, 0,
    NOTE.G2, 0, NOTE.D3, 0, NOTE.G2, 0, NOTE.F3, 0,
    NOTE.C3, 0, NOTE.G2, 0, NOTE.C3, 0, NOTE.B2, 0,
    NOTE.A2, 0, NOTE.E3, 0, NOTE.A2, 0, NOTE.G3, 0,
    NOTE.F2, 0, NOTE.C3, 0, NOTE.F2, 0, NOTE.A2, 0,
    NOTE.C3, 0, NOTE.G2, 0, NOTE.C3, 0, NOTE.E3, 0,
    NOTE.G2, 0, NOTE.D3, 0, NOTE.G2, 0, NOTE.B2, 0,
    NOTE.A2, 0, NOTE.E3, 0, NOTE.A2, 0, NOTE.C3, 0,
    NOTE.D2, 0, NOTE.A2, 0, NOTE.D2, 0, NOTE.F3, 0,
    NOTE.F2, 0, NOTE.C3, 0, NOTE.G2, 0, NOTE.D3, 0,
    NOTE.C3, 0, NOTE.G2, 0, NOTE.C3, 0, NOTE.G2, 0
  ];

  // Chords per bar (16 bars), with sevenths for a softer, jazzier colour.
  const CHORDS = [
    [NOTE.C4, NOTE.E4, NOTE.G4],
    [NOTE.B3, NOTE.D4, NOTE.G4],
    [NOTE.A3, NOTE.C4, NOTE.E4, NOTE.G4],
    [NOTE.C4, NOTE.F4, NOTE.A4],
    [NOTE.E3, NOTE.G3, NOTE.C4],
    [NOTE.D4, NOTE.F4, NOTE.A4],
    [NOTE.B3, NOTE.D4, NOTE.F4],
    [NOTE.C4, NOTE.E4, NOTE.G4],
    [NOTE.A3, NOTE.C4, NOTE.E4, NOTE.G4],
    [NOTE.C4, NOTE.F4, NOTE.A4],
    [NOTE.C4, NOTE.E4, NOTE.G4],
    [NOTE.B3, NOTE.D4, NOTE.G4],
    [NOTE.A3, NOTE.C4, NOTE.E4, NOTE.G4],
    [NOTE.D4, NOTE.F4, NOTE.A4],
    [NOTE.B3, NOTE.D4, NOTE.F4],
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
      masterGain.gain.value = 1;

      sfxGain = ctx.createGain();
      sfxGain.gain.value = 0.65;

      bgmGain = ctx.createGain();
      bgmGain.gain.value = musicEnabled ? 0.3 : 0;

      // Separate bus for the lead "voice" so it sits clearly above the band.
      leadGain = ctx.createGain();
      leadGain.gain.value = 1;

      // Accompaniment bus: bass, chords and percussion, slightly to the side.
      accGain = ctx.createGain();
      accGain.gain.value = 0.6;

      const leadFocus = ctx.createBiquadFilter();
      leadFocus.type = 'peaking';
      leadFocus.frequency.value = 1150;
      leadFocus.Q.value = 1.1;
      leadFocus.gain.value = 5;

      // A short slap-back echo gives the lead its own little space.
      const echo = ctx.createDelay(0.5);
      echo.delayTime.value = 0.19;
      const echoTone = ctx.createBiquadFilter();
      echoTone.type = 'lowpass';
      echoTone.frequency.value = 2200;
      const echoFeedback = ctx.createGain();
      echoFeedback.gain.value = 0.2;

      leadGain.connect(leadFocus);
      leadFocus.connect(bgmGain);
      leadGain.connect(echo);
      echo.connect(echoTone);
      echoTone.connect(echoFeedback);
      echoFeedback.connect(echo);

      if (ctx.createStereoPanner) {
        const accPan = ctx.createStereoPanner();
        accPan.pan.value = -0.14;
        accGain.connect(accPan);
        accPan.connect(bgmGain);
      } else {
        accGain.connect(bgmGain);
      }
      echoTone.connect(bgmGain);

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
    masterGain.gain.setTargetAtTime(1, now, 0.03);
    const targetBgm = musicEnabled ? (isDucking ? 0.09 : 0.3) : 0;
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

  function getNoiseBuffer() {
    if (noiseBuffer) return noiseBuffer;
    const length = Math.floor(ctx.sampleRate * 0.2);
    noiseBuffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    return noiseBuffer;
  }

  // Singing lead: a detuned pair with a vowel-ish peak, vibrato and echo.
  function leadVoice(freq, time, duration) {
    if (!ctx) return;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);

    const shimmer = ctx.createOscillator();
    shimmer.type = 'sawtooth';
    shimmer.frequency.setValueAtTime(freq, time);
    shimmer.detune.setValueAtTime(7, time);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(3400, time);
    filter.frequency.exponentialRampToValueAtTime(1500, time + duration);
    filter.Q.value = 0.9;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(0.34, time + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    // Gentle vibrato that blooms after the attack, like a sung note.
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 5.2;
    const lfoDepth = ctx.createGain();
    lfoDepth.gain.setValueAtTime(0, time);
    lfoDepth.gain.linearRampToValueAtTime(7, time + Math.min(0.22, duration));
    lfo.connect(lfoDepth);
    lfoDepth.connect(osc.detune);
    lfoDepth.connect(shimmer.detune);

    osc.connect(filter);
    shimmer.connect(filter);
    filter.connect(env);
    env.connect(leadGain);

    [osc, shimmer, lfo].forEach(o => {
      o.start(time);
      o.stop(time + duration + 0.03);
    });

    // A quiet octave halo keeps the tune readable on tiny speakers.
    tone(freq * 2, time, Math.min(0.13, duration), {
      type: 'sine', gain: 0.055, attack: 0.004, dest: leadGain
    });
  }

  function pad(freqs, time, duration) {
    freqs.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      osc.detune.value = i % 2 ? -6 : 6;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1250;

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, time);
      env.gain.linearRampToValueAtTime(0.04, time + 0.3);
      env.gain.linearRampToValueAtTime(0.028, time + duration * 0.7);
      env.gain.exponentialRampToValueAtTime(0.0001, time + duration);

      osc.connect(filter);
      filter.connect(env);
      env.connect(accGain);
      osc.start(time);
      osc.stop(time + duration + 0.05);
    });
  }

  function kick(time) {
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, time);
    osc.frequency.exponentialRampToValueAtTime(52, time + 0.11);
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(0.26, time + 0.005);
    env.gain.exponentialRampToValueAtTime(0.0001, time + 0.16);
    osc.connect(env);
    env.connect(accGain);
    osc.start(time);
    osc.stop(time + 0.18);
  }

  function snare(time, gain = 0.12) {
    if (!ctx) return;
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer();
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1900;
    bp.Q.value = 0.9;
    const env = ctx.createGain();
    env.gain.setValueAtTime(gain, time);
    env.gain.exponentialRampToValueAtTime(0.0001, time + 0.13);
    src.connect(bp);
    bp.connect(env);
    env.connect(accGain);
    src.start(time);
    src.stop(time + 0.15);

    const body = ctx.createOscillator();
    const bodyEnv = ctx.createGain();
    body.type = 'triangle';
    body.frequency.setValueAtTime(190, time);
    body.frequency.exponentialRampToValueAtTime(120, time + 0.08);
    bodyEnv.gain.setValueAtTime(0.0001, time);
    bodyEnv.gain.linearRampToValueAtTime(gain * 0.7, time + 0.004);
    bodyEnv.gain.exponentialRampToValueAtTime(0.0001, time + 0.1);
    body.connect(bodyEnv);
    bodyEnv.connect(accGain);
    body.start(time);
    body.stop(time + 0.12);
  }

  function bassNote(freq, time, duration, gain) {
    if (!ctx) return;
    // Round sub layer.
    tone(freq, time, duration, { type: 'sine', gain: gain, attack: 0.006, dest: accGain });
    // Warm pluck on top so the bassline reads on small speakers too.
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(900, time);
    filter.frequency.exponentialRampToValueAtTime(260, time + duration);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(gain * 0.8, time + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    osc.connect(filter);
    filter.connect(env);
    env.connect(accGain);
    osc.start(time);
    osc.stop(time + duration + 0.02);
  }

  function shaker(time, gain) {
    if (!ctx) return;
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer();
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 7200;
    const env = ctx.createGain();
    env.gain.setValueAtTime(gain, time);
    env.gain.exponentialRampToValueAtTime(0.0001, time + 0.05);
    src.connect(hp);
    hp.connect(env);
    env.connect(accGain);
    src.start(time);
    src.stop(time + 0.06);
  }

  function sparkle(time) {
    [NOTE.G5, NOTE.C6, NOTE.E6, NOTE.G6].forEach((freq, i) => {
      tone(freq, time + i * 0.055, 0.18, {
        type: 'sine', gain: 0.065, attack: 0.004, dest: leadGain
      });
    });
  }

  function scheduleBgmStep(step, time) {
    const bar = Math.floor(step / 8) % CHORDS.length;
    const inBar = step % 8;
    const isB = bar >= 8;

    // Lead voice — the melody you hear on top of the music.
    const mel = MELODY[step];
    if (mel) leadVoice(mel, time, 0.26);

    const bass = BASS[step];
    if (bass) {
      bassNote(bass, time, 0.3, 0.46);
    }
    // Syncopated octave pop gives the bassline a playful bounce.
    if (inBar === 7) {
      const root = BASS[Math.floor(step / 8) * 8];
      if (root) bassNote(root * 2, time, 0.14, 0.2);
    }

    // Off-beat glockenspiel arpeggio walking through the chord.
    if (inBar % 2 === 1) {
      const chord = CHORDS[bar];
      const note = chord[(inBar >> 1) % chord.length];
      tone(note * 2, time, 0.11, {
        type: 'sine', gain: isB ? 0.075 : 0.055, attack: 0.004, dest: accGain
      });
    }

    // The B section blooms with a soft sustained pad.
    if (isB && inBar === 0) pad(CHORDS[bar], time, STEP_SEC * 8);

    // Light, friendly drum groove: kick on 1 & 3, snare on 2 & 4,
    // hats on every eighth with a brighter off-beat accent.
    if (inBar === 0 || inBar === 4) kick(time);
    if (inBar === 2 || inBar === 6) snare(time, 0.12);
    if (inBar % 2 === 1) shaker(time, isB ? 0.1 : 0.075);
    else shaker(time, 0.03);

    // Quick snare pickup into the second half of the loop.
    if (inBar === 7 && (bar === 7 || bar === 15)) {
      snare(time + STEP_SEC * 0.5, 0.07);
    }

    // A little bell flourish at the end of every fourth bar.
    if ((bar === 3 || bar === 7 || bar === 11 || bar === 15) && inBar === 7) {
      sparkle(time);
    }
  }

  function runBgmScheduler() {
    if (!ctx || !musicEnabled || document.hidden) return;
    while (nextNoteTime < ctx.currentTime + 0.16) {
      // Swing the off-beat eighths for a bouncier, hand-played feel.
      const swing = bgmStep % 2 === 1 ? SWING_SEC : 0;
      scheduleBgmStep(bgmStep, nextNoteTime + swing);
      nextNoteTime += STEP_SEC;
      bgmStep = (bgmStep + 1) % MELODY.length;
    }
  }

  function startMusic() {
    if (!musicEnabled) return;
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

  function setMusicEnabled(val) {
    musicEnabled = !!val;
    localStorage.setItem('zd_music', musicEnabled ? '1' : '0');
    if (musicEnabled) {
      startMusic();
    } else {
      stopMusic();
    }
    return musicEnabled;
  }

  function unlockAudio() {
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
    } else if (musicEnabled && ctx) {
      startMusic();
    }
  });

  // Fallback click sound for any clickable button/section that didn't already trigger a specific SFX
  document.addEventListener('click', (e) => {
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
    setMusicEnabled,
    isMusicEnabled: () => musicEnabled
  };
})();
