// Lightweight procedural Web Audio sound manager (zero external asset dependencies)

export class SoundManager {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.lastTickTime = 0;
  }

  unlock() {
    if (!this.enabled) return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  playTone({ freq = 440, endFreq = null, duration = 0.12, type = 'sine', volume = 0.08 }) {
    if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  playDisguiseSwitch() {
    this.unlock();
    this.playTone({ freq: 340, endFreq: 680, duration: 0.09, type: 'triangle', volume: 0.09 });
  }

  playSuspicionTick(level) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = performance.now();
    // Faster ticks as suspicion gets closer to 100%
    const interval = Math.max(140, 460 - level * 320);
    if (now - this.lastTickTime < interval) return;
    this.lastTickTime = now;

    this.playTone({
      freq: 360 + level * 420,
      duration: 0.06,
      type: 'sine',
      volume: 0.05 + level * 0.04,
    });
  }

  playAlert() {
    this.unlock();
    this.playTone({ freq: 720, endFreq: 380, duration: 0.25, type: 'sawtooth', volume: 0.1 });
    setTimeout(() => {
      this.playTone({ freq: 680, endFreq: 340, duration: 0.28, type: 'sawtooth', volume: 0.1 });
    }, 180);
  }

  playVictory() {
    this.unlock();
    this.playTone({ freq: 523.25, duration: 0.14, type: 'triangle', volume: 0.09 });
    setTimeout(() => this.playTone({ freq: 659.25, duration: 0.14, type: 'triangle', volume: 0.09 }), 110);
    setTimeout(() => this.playTone({ freq: 783.99, duration: 0.28, type: 'triangle', volume: 0.1 }), 220);
  }
}
