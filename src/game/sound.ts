export type SoundEvent =
  | 'step'
  | 'attack'
  | 'hit'
  | 'gold'
  | 'potion'
  | 'secret'
  | 'trap'
  | 'disarm'
  | 'stairs'
  | 'victory'
  | 'death'
  | 'ui';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;

  setEnabled(value: boolean) {
    this.enabled = value;
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  private getContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(freq: number, duration: number, type: OscillatorType, volume: number, slideTo?: number, delay = 0) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  play(event: SoundEvent) {
    if (!this.enabled) return;
    switch (event) {
      case 'step':
        this.tone(115, 0.06, 'triangle', 0.05, 70);
        break;
      case 'attack':
        this.tone(240, 0.09, 'sawtooth', 0.08, 105);
        break;
      case 'hit':
        this.tone(145, 0.14, 'square', 0.09, 55);
        break;
      case 'gold':
        this.tone(740, 0.07, 'sine', 0.07);
        this.tone(988, 0.11, 'sine', 0.07, undefined, 0.05);
        break;
      case 'potion':
        this.tone(360, 0.09, 'sine', 0.07, 520);
        this.tone(540, 0.14, 'triangle', 0.06, 720, 0.06);
        break;
      case 'secret':
        this.tone(330, 0.12, 'triangle', 0.07);
        this.tone(440, 0.12, 'triangle', 0.07, undefined, 0.08);
        this.tone(660, 0.22, 'sine', 0.08, undefined, 0.16);
        break;
      case 'trap':
        this.tone(180, 0.08, 'sawtooth', 0.11, 70);
        this.tone(95, 0.18, 'square', 0.09, 45, 0.05);
        break;
      case 'disarm':
        this.tone(480, 0.07, 'triangle', 0.06, 620);
        break;
      case 'stairs':
        this.tone(392, 0.12, 'triangle', 0.08);
        this.tone(330, 0.12, 'triangle', 0.08, undefined, 0.09);
        this.tone(262, 0.2, 'sine', 0.08, undefined, 0.18);
        break;
      case 'victory':
        this.tone(392, 0.14, 'triangle', 0.08);
        this.tone(494, 0.14, 'triangle', 0.08, undefined, 0.1);
        this.tone(587, 0.14, 'triangle', 0.08, undefined, 0.2);
        this.tone(784, 0.35, 'sine', 0.1, undefined, 0.3);
        break;
      case 'death':
        this.tone(220, 0.18, 'sawtooth', 0.1, 140);
        this.tone(140, 0.35, 'sawtooth', 0.09, 55, 0.15);
        break;
      case 'ui':
        this.tone(520, 0.04, 'sine', 0.04, 580);
        break;
    }
  }
}

export const soundFX = new SoundEngine();
