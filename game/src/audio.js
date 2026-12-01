// Sound, synthesized live with WebAudio: no audio files, no network.
// A tiny blip helper plus one named sound per game event. Muted until the
// player first interacts (browsers block audio before a gesture), and the
// M key toggles it.

export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }

  function blip(freq, dur, type, gain, slideTo) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const t = ac.currentTime;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(ac.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
    rotate() {
      blip(520, 0.07, 'triangle', 0.10, 780);
    },
    light() {
      blip(660, 0.16, 'sine', 0.14, 990);
      setTimeout(() => blip(1320, 0.2, 'sine', 0.08), 60);
    },
    burn() {
      blip(220, 0.14, 'sawtooth', 0.09, 90);
    },
    hit() {
      blip(160, 0.3, 'sawtooth', 0.14, 55);
    },
    clear() {
      [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => blip(f, 0.18, 'sine', 0.12), i * 90));
    },
    start() {
      [392, 523, 659].forEach((f, i) => setTimeout(() => blip(f, 0.12, 'triangle', 0.10), i * 70));
    },
  };
}
