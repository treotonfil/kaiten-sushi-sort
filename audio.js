// Synthesized Web Audio sound effects for Kaiten Sushi Sort
(function (global) {
  let ctx = null;
  let muted = false;
  let eatCombo = 0;
  let lastEatTime = 0;

  function ensureCtx() {
    if (muted) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playTone(freq, duration, type = 'sine', volume = 0.14, slideTo = null, delay = 0) {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  // Crisp wooden pop when dispensing an ingredient from a column
  function playDispense() {
    playTone(340, 0.07, 'triangle', 0.14, 580);
    playTone(680, 0.045, 'sine', 0.07, 900, 0.02);
  }

  // Soft plop when sushi lands on the conveyor belt
  function playPlace() {
    playTone(260, 0.06, 'sine', 0.08, 190);
  }

  // Ascending pentatonic chime when a customer eats sushi
  function playEat() {
    const now = performance.now();
    if (now - lastEatTime < 900) {
      eatCombo = Math.min(eatCombo + 1, 7);
    } else {
      eatCombo = 0;
    }
    lastEatTime = now;
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.5];
    const f = scale[eatCombo];
    playTone(f, 0.13, 'triangle', 0.15, f * 1.06);
    playTone(f * 1.5, 0.11, 'sine', 0.06, f * 1.52, 0.03);
  }

  // Cheerful bell + chord when a customer completes their order
  function playOrderComplete() {
    playTone(523.25, 0.18, 'triangle', 0.14, null, 0);
    playTone(659.25, 0.18, 'triangle', 0.14, null, 0.07);
    playTone(783.99, 0.24, 'triangle', 0.15, null, 0.14);
    playTone(1046.5, 0.34, 'sine', 0.14, null, 0.21);
  }

  // Belt full thud/error
  function playBlocked() {
    playTone(170, 0.12, 'sawtooth', 0.08, 125);
  }

  // Booster swoosh
  function playBooster() {
    playTone(320, 0.22, 'sine', 0.13, 880);
    playTone(480, 0.24, 'triangle', 0.11, 1180, 0.08);
  }

  // Mystery cloche reveal pop
  function playReveal() {
    playTone(620, 0.08, 'sine', 0.09, 980);
  }

  // Angry customer / heart lost alert
  function playAngry() {
    playTone(230, 0.16, 'sawtooth', 0.12, 160, 0);
    playTone(185, 0.22, 'sawtooth', 0.12, 125, 0.14);
  }

  // Victory jingle
  function playWin() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    const times = [0, 0.1, 0.2, 0.32, 0.46, 0.58];
    notes.forEach((n, i) => {
      playTone(n, i === notes.length - 1 ? 0.55 : 0.18, 'triangle', 0.16, null, times[i]);
    });
  }

  // Lose sound
  function playLose() {
    playTone(360, 0.2, 'sawtooth', 0.09, 280, 0);
    playTone(280, 0.22, 'sawtooth', 0.09, 210, 0.18);
    playTone(210, 0.36, 'sawtooth', 0.09, 140, 0.36);
  }

  function setMuted(val) {
    muted = !!val;
  }

  function isMuted() {
    return muted;
  }

  global.SushiAudio = {
    playDispense,
    playPlace,
    playEat,
    playOrderComplete,
    playBlocked,
    playBooster,
    playReveal,
    playAngry,
    playWin,
    playLose,
    setMuted,
    isMuted
  };
})(window);
