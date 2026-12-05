class SoundEngine {
  private ctx: AudioContext | null = null;
  private enabled: boolean = true;

  public setEnabled(val: boolean) {
    this.enabled = val;
  }

  private getContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume: number = 0.12,
    delay: number = 0,
    slideToFreq?: number
  ) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideToFreq) {
      osc.frequency.exponentialRampToValueAtTime(slideToFreq, now + duration);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playEat(combo: number = 1) {
    const base = 460 + Math.min(combo, 8) * 40;
    this.playTone(base, 0.11, 'triangle', 0.13, 0, base * 1.25);
  }

  public playGolden() {
    this.playTone(660, 0.1, 'sine', 0.14, 0);
    this.playTone(880, 0.12, 'sine', 0.14, 0.07);
    this.playTone(1175, 0.18, 'triangle', 0.12, 0.14);
  }

  public playFrost() {
    this.playTone(920, 0.14, 'sine', 0.11, 0, 520);
    this.playTone(1240, 0.16, 'sine', 0.09, 0.05, 760);
  }

  public playPortal() {
    this.playTone(320, 0.18, 'sine', 0.12, 0, 740);
  }

  public playCrash() {
    this.playTone(190, 0.28, 'sawtooth', 0.14, 0, 65);
    this.playTone(120, 0.32, 'triangle', 0.15, 0.04, 48);
  }

  public playStageClear() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.22, 'triangle', 0.13, idx * 0.09);
    });
  }

  public playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.28, 'triangle', 0.14, idx * 0.1);
    });
  }
}

export const soundEngine = new SoundEngine();
