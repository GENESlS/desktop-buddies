// Zero-asset Web Audio API cartoon sound effects synthesizer for Desktop Buddies

(function (global) {
  'use strict';

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.volume = 0.45;
      this.voiceProfile = 'sprout'; // 'sprout' | 'wisp'
      this.unlocked = false;
    }

    unlock() {
      this.unlocked = true;
      return this.ensureContext();
    }

    ensureContext() {
      if (this.muted || !this.unlocked) return null;
      try {
        if (!this.ctx) {
          const AudioCtx = window.AudioContext || window.webkitAudioContext;
          if (!AudioCtx) return null;
          this.ctx = new AudioCtx();
        }
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        return this.ctx;
      } catch (_) {
        return null;
      }
    }

    setVoice(profile) {
      this.voiceProfile = profile;
    }

    setMuted(flag) {
      this.muted = !!flag;
    }

    tone({ freq = 440, endFreq = null, type = 'sine', duration = 0.14, gain = 0.25, delay = 0 }) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(40, freq), now);
      if (endFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
      }
      const peak = gain * this.volume;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(peak, now + Math.min(0.015, duration * 0.25));
      g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    play(name) {
      if (this.muted) return;
      const wisp = this.voiceProfile === 'wisp';
      const pitchShift = wisp ? 1.25 : 1.0;

      switch (name) {
        case 'pop':
          this.tone({ freq: 280 * pitchShift, endFreq: 680 * pitchShift, type: 'sine', duration: 0.09, gain: 0.35 });
          break;

        case 'boop':
          this.tone({ freq: 420 * pitchShift, endFreq: 760 * pitchShift, type: 'triangle', duration: 0.08, gain: 0.32 });
          this.tone({ freq: 620 * pitchShift, endFreq: 340 * pitchShift, type: 'sine', duration: 0.1, gain: 0.22, delay: 0.05 });
          break;

        case 'giggle':
          for (let i = 0; i < 3; i++) {
            this.tone({
              freq: (520 + i * 95) * pitchShift,
              endFreq: (700 + i * 110) * pitchShift,
              type: wisp ? 'sine' : 'triangle',
              duration: 0.075,
              gain: 0.22,
              delay: i * 0.075,
            });
          }
          break;

        case 'pickup':
          this.tone({ freq: 240 * pitchShift, endFreq: 540 * pitchShift, type: 'sine', duration: 0.12, gain: 0.28 });
          break;

        case 'drop':
          this.tone({ freq: 380 * pitchShift, endFreq: 140 * pitchShift, type: 'triangle', duration: 0.14, gain: 0.32 });
          break;

        case 'bounce':
          this.tone({ freq: 180 * pitchShift, endFreq: 360 * pitchShift, type: 'sine', duration: 0.11, gain: 0.26 });
          break;

        case 'wave':
          this.tone({ freq: 440 * pitchShift, endFreq: 560 * pitchShift, type: 'sine', duration: 0.1, gain: 0.22 });
          this.tone({ freq: 560 * pitchShift, endFreq: 690 * pitchShift, type: 'sine', duration: 0.12, gain: 0.22, delay: 0.09 });
          break;

        case 'cheer':
          [523, 659, 784, 1046].forEach((f, idx) => {
            this.tone({
              freq: f * (wisp ? 1.12 : 1),
              endFreq: f * (wisp ? 1.15 : 1.03),
              type: 'triangle',
              duration: 0.14,
              gain: 0.22,
              delay: idx * 0.07,
            });
          });
          break;

        case 'talkBlip': {
          const base = (wisp ? 580 : 370) + (Math.random() - 0.5) * 140;
          this.tone({
            freq: base,
            endFreq: base * (0.9 + Math.random() * 0.25),
            type: wisp ? 'sine' : 'triangle',
            duration: 0.048,
            gain: 0.12,
          });
          break;
        }

        case 'windowNotice':
          this.tone({ freq: 523 * pitchShift, endFreq: 659 * pitchShift, type: 'sine', duration: 0.1, gain: 0.2 });
          this.tone({ freq: 784 * pitchShift, endFreq: 880 * pitchShift, type: 'sine', duration: 0.12, gain: 0.18, delay: 0.08 });
          break;

        case 'sparkle':
          [880, 1175, 1397, 1760].forEach((f, i) => {
            this.tone({ freq: f, endFreq: f * 1.06, type: 'sine', duration: 0.11, gain: 0.14, delay: i * 0.045 });
          });
          break;

        case 'switchAvatar':
          this.tone({ freq: 330, endFreq: 660, type: 'triangle', duration: 0.12, gain: 0.26 });
          this.tone({ freq: 660, endFreq: 990, type: 'sine', duration: 0.18, gain: 0.24, delay: 0.08 });
          break;

        case 'win':
          [523, 659, 784, 1046, 1318].forEach((f, i) => {
            this.tone({ freq: f, type: 'triangle', duration: 0.18, gain: 0.24, delay: i * 0.075 });
          });
          break;

        case 'lose':
          [392, 349, 294, 247].forEach((f, i) => {
            this.tone({ freq: f, endFreq: f * 0.94, type: 'sawtooth', duration: 0.18, gain: 0.1, delay: i * 0.1 });
          });
          break;

        case 'tie':
          this.tone({ freq: 440, type: 'triangle', duration: 0.12, gain: 0.2 });
          this.tone({ freq: 440, type: 'triangle', duration: 0.14, gain: 0.2, delay: 0.14 });
          break;

        case 'gameStart':
          this.tone({ freq: 440, endFreq: 880, type: 'triangle', duration: 0.14, gain: 0.24 });
          this.tone({ freq: 660, endFreq: 1320, type: 'sine', duration: 0.16, gain: 0.2, delay: 0.1 });
          break;

        case 'click':
          this.tone({ freq: 620, endFreq: 480, type: 'sine', duration: 0.05, gain: 0.2 });
          break;

        case 'sleepy':
          this.tone({ freq: 340 * pitchShift, endFreq: 210 * pitchShift, type: 'sine', duration: 0.28, gain: 0.14 });
          break;

        default:
          this.tone({ freq: 480, endFreq: 600, type: 'sine', duration: 0.08, gain: 0.2 });
      }
    }
  }

  global.SoundEngine = SoundEngine;
})(window);
