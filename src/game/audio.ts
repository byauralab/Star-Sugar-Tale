/**
 * Procedural Web Audio synthesizer for Star Sugar Tale (zero external audio files).
 * Synthesizes soft music-box celesta chimes, adaptive lullaby BGM (0-3 gears + Boss remix),
 * squishy candy combat hits, dash whooshes, whirlwind slashes, and level-up fanfares.
 */
export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private muted = false;
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private bgmMode: 'quiet' | 'lullaby' | 'boss' | 'celebration' = 'lullaby';
  private gearsInstalled = 0;

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(m: boolean) {
    this.muted = m;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(m ? 0 : 0.34, this.ctx.currentTime, 0.04);
    }
  }

  public unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.34;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.startBgmLoop();
  }

  public setMusicState(mode: 'quiet' | 'lullaby' | 'boss' | 'celebration', gearsInstalled: number) {
    this.bgmMode = mode;
    this.gearsInstalled = gearsInstalled;
  }

  private startBgmLoop() {
    if (this.bgmTimer !== null) return;
    // Celesta music-box lullaby notes in C major / pastel Lydian
    const lullabyNotes = [523.25, 659.25, 783.99, 1046.5, 987.77, 783.99, 659.25, 587.33, 523.25, 659.25, 880.0, 783.99, 659.25, 587.33, 523.25, 0];
    const bossNotes = [523.25, 659.25, 783.99, 659.25, 880.0, 783.99, 659.25, 587.33, 698.46, 880.0, 1046.5, 880.0, 783.99, 659.25, 587.33, 659.25];
    const bassNotes = [261.63, 0, 196.0, 0, 220.0, 0, 174.61, 0];

    const stepTick = () => {
      if (!this.ctx || !this.masterGain || this.muted || this.ctx.state !== 'running') {
        this.bgmTimer = window.setTimeout(stepTick, 450);
        return;
      }

      const idx = this.bgmStep++;
      const interval = this.bgmMode === 'boss' ? 230 : this.bgmMode === 'celebration' ? 280 : 390;

      if (this.bgmMode === 'boss') {
        const freq = bossNotes[idx % bossNotes.length];
        if (freq > 0) this.playCelesta(freq, 0.08, 0.22);
        const bass = bassNotes[idx % bassNotes.length];
        if (bass > 0) this.playSoftBass(bass, 0.07, 0.25);
      } else if (this.bgmMode === 'lullaby' || this.bgmMode === 'celebration') {
        // Music box plays fuller melody as more gear shards are installed
        const maxActive = this.bgmMode === 'celebration' ? 16 : this.gearsInstalled === 0 ? 4 : this.gearsInstalled === 1 ? 8 : this.gearsInstalled === 2 ? 12 : 16;
        const pos = idx % 16;
        if (pos < maxActive) {
          const freq = lullabyNotes[pos];
          if (freq > 0) {
            this.playCelesta(freq, this.bgmMode === 'celebration' ? 0.095 : 0.065, 0.55);
          }
        }
        if (this.gearsInstalled >= 2 || this.bgmMode === 'celebration') {
          const bass = bassNotes[idx % bassNotes.length];
          if (bass > 0) this.playSoftBass(bass, 0.04, 0.5);
        }
      }

      this.bgmTimer = window.setTimeout(stepTick, interval);
    };
    this.bgmTimer = window.setTimeout(stepTick, 350);
  }

  private playCelesta(freq: number, volume: number, duration: number) {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, now);

    const g2 = this.ctx.createGain();
    g2.gain.value = 0.16;

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    osc2.connect(g2);
    g2.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc2.start(now);
    osc.stop(now + duration + 0.02);
    osc2.stop(now + duration + 0.02);
  }

  private playSoftBass(freq: number, volume: number, duration: number) {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playSwing(comboStep: number) {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = comboStep === 3 ? 'triangle' : 'sine';
    const base = comboStep === 1 ? 360 : comboStep === 2 ? 440 : 540;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 0.45, now + (comboStep === 3 ? 0.16 : 0.11));
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(comboStep === 3 ? 0.22 : 0.14, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (comboStep === 3 ? 0.18 : 0.12));
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  public playHit(heavy = false) {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    // Cute bouncy candy pop + wooden thwack
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = heavy ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(heavy ? 240 : 340, now);
    osc.frequency.exponentialRampToValueAtTime(heavy ? 75 : 130, now + (heavy ? 0.14 : 0.09));
    gain.gain.setValueAtTime(heavy ? 0.34 : 0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.16 : 0.1));
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.18);

    // Sparkle overtone
    this.playCelesta(heavy ? 1174.66 : 880, heavy ? 0.14 : 0.08, 0.16);
  }

  public playBubblePop() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.085);
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  public playDash() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.14);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  public playWhirlwind() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((f, i) => {
      window.setTimeout(() => this.playCelesta(f, 0.15, 0.24), i * 45);
    });
  }

  public playStarfall() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const notes = [1046.5, 987.77, 880, 783.99, 1318.5, 1567.98];
    notes.forEach((f, i) => {
      window.setTimeout(() => this.playCelesta(f, 0.16, 0.35), i * 55);
    });
  }

  public playPickup() {
    this.playCelesta(1046.5 + Math.random() * 180, 0.12, 0.16);
  }

  public playBounce() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(740, now + 0.22);
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  public playPlayerHurt() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(260, now);
    osc.frequency.linearRampToValueAtTime(140, now + 0.16);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  public playLevelUp() {
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    chord.forEach((f, i) => {
      window.setTimeout(() => this.playCelesta(f, 0.18, 0.55), i * 80);
    });
  }

  public playGearChime() {
    // 3 crisp prelude music-box notes from Q1_07 spec!
    const notes = [659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((f, i) => {
      window.setTimeout(() => this.playCelesta(f, 0.22, 0.8), i * 190);
    });
  }

  public playDialogueBlip(pitch = 680) {
    this.playCelesta(pitch + (Math.random() - 0.5) * 80, 0.08, 0.08);
  }

  public playHeal() {
    [587.33, 783.99, 1174.66].forEach((f, i) => {
      window.setTimeout(() => this.playCelesta(f, 0.16, 0.4), i * 85);
    });
  }

  public dispose() {
    if (this.bgmTimer !== null) {
      clearTimeout(this.bgmTimer);
      this.bgmTimer = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
