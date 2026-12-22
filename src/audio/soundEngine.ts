class NeonSoundEngine {
  private ctx: AudioContext | null = null;
  public enabled = true;
  public volume = 0.65;
  public haptics = true;

  private ensureContext(): AudioContext | null {
    if (!this.enabled) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock() {
    this.ensureContext();
  }

  public vibrate(ms: number | number[] = 12) {
    if (!this.haptics) return;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(ms);
      } catch {
        // Ignore on unsupported iOS browsers
      }
    }
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    gainScale = 0.14
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, freqStart), now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    const vol = Math.max(0.001, gainScale * this.volume);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public shoot(category: string) {
    if (category === 'SHOTGUN' || category === 'SNIPER') {
      this.playTone(220, 58, 0.13, 'sawtooth', 0.16);
    } else if (category === 'SPECIAL_TECH' || category === 'SUPER_SPECIAL') {
      this.playTone(680, 180, 0.14, 'triangle', 0.13);
    } else if (category === 'SMG' || category === 'MG') {
      this.playTone(460, 160, 0.055, 'square', 0.075);
    } else {
      this.playTone(520, 150, 0.08, 'triangle', 0.11);
    }
  }

  public hit(crit = false) {
    this.playTone(crit ? 980 : 520, crit ? 1320 : 280, crit ? 0.07 : 0.045, crit ? 'triangle' : 'sine', crit ? 0.11 : 0.07);
  }

  public enemyKill() {
    this.playTone(260, 72, 0.16, 'sawtooth', 0.11);
    this.vibrate(14);
  }

  public explosion() {
    this.playTone(140, 38, 0.28, 'sawtooth', 0.2);
    this.vibrate([22, 18, 12]);
  }

  public pickup(isGem = false) {
    if (isGem) {
      this.playTone(880, 1480, 0.12, 'sine', 0.13);
    } else {
      this.playTone(740, 1040, 0.07, 'sine', 0.09);
    }
  }

  public reload() {
    this.playTone(300, 520, 0.08, 'triangle', 0.08);
    setTimeout(() => this.playTone(460, 680, 0.07, 'triangle', 0.08), 110);
  }

  public dash() {
    this.playTone(320, 860, 0.14, 'sine', 0.12);
    this.vibrate(18);
  }

  public overdrive() {
    this.playTone(240, 960, 0.3, 'sawtooth', 0.13);
    this.vibrate([25, 20, 30]);
  }

  public playerHit() {
    this.playTone(180, 65, 0.18, 'sawtooth', 0.18);
    this.vibrate(32);
  }

  public uiClick() {
    this.playTone(620, 780, 0.04, 'sine', 0.06);
  }

  public victory() {
    [523, 659, 784, 1047].forEach((f, i) => {
      setTimeout(() => this.playTone(f, f * 1.02, 0.22, 'triangle', 0.14), i * 110);
    });
  }

  public defeat() {
    [392, 330, 262, 196].forEach((f, i) => {
      setTimeout(() => this.playTone(f, f * 0.94, 0.26, 'sawtooth', 0.11), i * 130);
    });
  }

  public wheelTick() {
    this.playTone(900, 640, 0.025, 'triangle', 0.06);
  }
}

export const soundEngine = new NeonSoundEngine();
