import { ChapterId, EnemyType, JukeboxTrackId } from './types';

export type FootstepSurface = 'grass' | 'stone' | 'wood';

/**
 * Original 100% Royalty-Free Procedural Soundtrack & Foley Synthesizer for Star Sugar Tale.
 * Works fully offline & on GitHub Pages with zero external audio dependencies or copyright issues.
 * Features:
 * - Warm stereo delay/reverb send + soft compressor bus
 * - 4-voice storybook BGM arrangements (Celesta Music Box + Kalimba Harp + Wooden Flute + Upright Bass + Brush Shaker)
 * - Distinct original themes for Meadow, Mint Mist Forest, Frosting Clocktower, Boss Battles & Celebration
 * - Surface-aware footsteps (grass/stone/wood), weapon whooshes, squishy/armored monster hits, defeat pops & skill foley
 * - iOS Safari silent-buffer audio session unlock on first touch
 */
export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private reverbSend: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private muted = false;
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private bgmMode: 'quiet' | 'lullaby' | 'boss' | 'celebration' = 'lullaby';
  private chapter: ChapterId = 'meadow';
  private gearsInstalled = 0;
  private jukeboxTrack: JukeboxTrackId = 'sunny';

  public setJukeboxTrack(track: JukeboxTrackId) {
    this.jukeboxTrack = track;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(m: boolean) {
    this.muted = m;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(m ? 0 : 0.52, this.ctx.currentTime, 0.04);
    }
  }

  public unlock() {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      const ctx = new AudioCtx();
      this.ctx = ctx;

      // Soft dynamics compressor keeps overlapping BGM + combat SFX warm and never clipping
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -14;
      compressor.knee.value = 18;
      compressor.ratio.value = 4;
      compressor.attack.value = 0.008;
      compressor.release.value = 0.16;

      this.masterGain = ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.52;

      this.bgmGain = ctx.createGain();
      this.bgmGain.gain.value = 0.72;

      this.sfxGain = ctx.createGain();
      this.sfxGain.gain.value = 1.0;

      // Warm cozy music-box echo/reverb send (low-passed feedback delay)
      this.reverbSend = ctx.createGain();
      this.reverbSend.gain.value = 0.28;

      const delay = ctx.createDelay(0.6);
      delay.delayTime.value = 0.24;
      const delayFilter = ctx.createBiquadFilter();
      delayFilter.type = 'lowpass';
      delayFilter.frequency.value = 2300;
      const feedback = ctx.createGain();
      feedback.gain.value = 0.32;

      this.reverbSend.connect(delay);
      delay.connect(delayFilter);
      delayFilter.connect(feedback);
      feedback.connect(delay);
      delayFilter.connect(this.masterGain);

      this.bgmGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(compressor);
      compressor.connect(ctx.destination);

      // Cached 1-second white noise buffer for footsteps, swings, wind & brushed shaker
      const buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    // iOS Safari hardware audio session kick via 1-sample silent buffer
    try {
      const silent = this.ctx.createBuffer(1, 1, 22050);
      const src = this.ctx.createBufferSource();
      src.buffer = silent;
      src.connect(this.ctx.destination);
      src.start(0);
    } catch {
      // Ignore if context is closing
    }

    this.startBgmLoop();
  }

  public setChapter(chapter: ChapterId) {
    this.chapter = chapter;
  }

  public setMusicState(mode: 'quiet' | 'lullaby' | 'boss' | 'celebration', gearsInstalled: number) {
    this.bgmMode = mode;
    this.gearsInstalled = gearsInstalled;
  }

  // ==================== 4-VOICE ORIGINAL STORYBOOK BGM SEQUENCER ====================

  private startBgmLoop() {
    if (this.bgmTimer !== null) return;

    // Note frequency table (Hz)
    const N: Record<string, number> = {
      C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0, A3: 220.0, B3: 246.94,
      C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, Fs4: 369.99, G4: 392.0, A4: 440.0, Bb4: 466.16, B4: 493.88,
      C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, Fs5: 739.99, G5: 783.99, A5: 880.0, B5: 987.77,
      C6: 1046.5, D6: 1174.66, E6: 1318.51,
    };

    // Chapter 1: Sunlit Star-Sugar Meadow (Warm C Major / Lydian cozy stroll, 32 eighth-note steps)
    const meadowLead = [
      N.E5, 0, N.G5, N.A5, N.G5, 0, N.E5, 0,
      N.D5, N.E5, N.G5, 0, N.E5, 0, N.C5, 0,
      N.A4, 0, N.C5, N.E5, N.D5, 0, N.C5, N.D5,
      N.E5, 0, N.G5, 0, N.C6, 0, 0, 0,
    ];
    const meadowHarp = [
      N.C4, N.E4, N.G4, N.B4, N.C4, N.E4, N.G4, N.E4,
      N.A3, N.C4, N.E4, N.G4, N.A3, N.C4, N.E4, N.C4,
      N.F3, N.A3, N.C4, N.E4, N.F3, N.A3, N.C4, N.A3,
      N.G3, N.B3, N.D4, N.F4, N.G3, N.B3, N.D4, N.G4,
    ];
    const meadowFlute = [
      0, 0, 0, 0, N.C6, 0, N.B5, 0,
      N.A5, 0, 0, 0, N.G5, 0, 0, 0,
      0, 0, N.F5, 0, N.A5, 0, N.G5, 0,
      N.G5, 0, N.B5, 0, N.C6, 0, 0, 0,
    ];
    const meadowBass = [
      N.C3, 0, 0, 0, N.G3, 0, 0, 0,
      N.A3, 0, 0, 0, N.E3, 0, 0, 0,
      N.F3, 0, 0, 0, N.C3, 0, 0, 0,
      N.G3, 0, 0, 0, N.D3, 0, N.G3, 0,
    ];

    // Chapter 2: Mint Mist Forest (Dreamy D Dorian fairytale woodland)
    const forestLead = [
      N.D5, 0, N.F5, N.A5, N.G5, 0, N.E5, 0,
      N.F5, 0, N.D5, N.C5, N.A4, 0, 0, 0,
      N.C5, 0, N.E5, N.G5, N.A5, 0, N.G5, N.F5,
      N.E5, 0, N.D5, 0, N.A5, 0, 0, 0,
    ];
    const forestHarp = [
      N.D4, N.F4, N.A4, N.C5, N.D4, N.F4, N.A4, N.F4,
      N.G3, N.B3, N.D4, N.F4, N.G3, N.B3, N.D4, N.B3,
      N.C4, N.E4, N.G4, N.B4, N.C4, N.E4, N.G4, N.E4,
      N.A3, N.C4, N.E4, N.G4, N.A3, N.E4, N.G4, N.E4,
    ];
    const forestBass = [
      N.D3, 0, 0, 0, N.A3, 0, 0, 0,
      N.G3, 0, 0, 0, N.D3, 0, 0, 0,
      N.C3, 0, 0, 0, N.G3, 0, 0, 0,
      N.A3, 0, 0, 0, N.E3, 0, N.A3, 0,
    ];

    // Chapter 3: Frosting Clocktower (Starry Twilight 3/4 Music-Box Waltz, 24 steps)
    const clockLead = [
      N.G5, 0, N.B5, N.D6, 0, N.B5,
      N.A5, 0, N.Fs5, N.G5, 0, 0,
      N.E5, 0, N.G5, N.B5, 0, N.A5,
      N.G5, 0, N.Fs5, N.D5, 0, 0,
    ];
    const clockHarp = [
      N.G3, N.D4, N.B4, N.G3, N.D4, N.B4,
      N.D3, N.A3, N.Fs4, N.G3, N.D4, N.B4,
      N.E3, N.B3, N.G4, N.C4, N.G4, N.E5,
      N.D3, N.A3, N.Fs4, N.D4, N.A4, N.Fs5,
    ];

    // Boss Battle: Playful Bouncy Clockwork Adventure Groove (16 steps)
    const bossLead = [
      N.E5, N.G5, N.A5, N.G5, N.C6, 0, N.B5, N.A5,
      N.G5, N.A5, N.G5, N.E5, N.D5, N.E5, N.G5, 0,
    ];
    const bossHarp = [
      N.C4, N.G4, N.E4, N.G4, N.A3, N.E4, N.C4, N.E4,
      N.F3, N.C4, N.A3, N.C4, N.G3, N.D4, N.B3, N.D4,
    ];
    const bossBass = [
      N.C3, 0, N.G3, 0, N.A3, 0, N.E3, 0,
      N.F3, 0, N.C3, 0, N.G3, 0, N.G3, N.B3,
    ];

    const stepTick = () => {
      if (!this.ctx || !this.bgmGain || this.muted || this.ctx.state !== 'running') {
        this.bgmTimer = window.setTimeout(stepTick, 400);
        return;
      }

      const idx = this.bgmStep++;

      if (this.bgmMode === 'boss') {
        const p = idx % 16;
        if (bossLead[p]) this.playMarimba(bossLead[p], 0.12, 0.24);
        if (bossHarp[p]) this.playKalimba(bossHarp[p], 0.055, 0.2);
        if (bossBass[p]) this.playSoftBass(bossBass[p], 0.11, 0.28);
        if (p % 2 === 0) this.playBrushShaker(p % 4 === 0 ? 0.045 : 0.025);
        this.bgmTimer = window.setTimeout(stepTick, 195);
        return;
      }

      if (this.bgmMode === 'quiet') {
        this.bgmTimer = window.setTimeout(stepTick, 450);
        return;
      }

      if (this.chapter === 'workshop' && this.bgmMode !== 'celebration') {
        const p = idx % 16;
        const wsLead = [N.D5, N.F5, N.A5, 0, N.G5, N.E5, N.C5, N.D5, N.A5, 0, N.G5, N.F5, N.E5, N.G5, N.A5, 0];
        const wsBass = [N.D3, 0, N.A3, 0, N.G3, 0, N.D3, 0, N.F3, 0, N.C3, 0, N.A3, 0, N.E3, 0];
        if (wsLead[p]) this.playMarimba(wsLead[p], 0.1, 0.28);
        if (p % 2 === 0 && wsLead[p]) this.playCelesta(wsLead[p] * 2, 0.055, 0.32, true);
        if (wsBass[p]) this.playSoftBass(wsBass[p], 0.095, 0.42);
        if (p % 2 === 1) this.playBrushShaker(0.025);
        this.bgmTimer = window.setTimeout(stepTick, 235);
        return;
      }

      if (this.chapter === 'clocktower' && this.bgmMode !== 'celebration') {
        const p = idx % 24;
        if (clockLead[p]) this.playCelesta(clockLead[p], 0.105, 0.72, true);
        if (clockHarp[p]) this.playKalimba(clockHarp[p], p % 3 === 0 ? 0.075 : 0.048, 0.55);
        if (p % 6 === 0) this.playSoftBass(clockHarp[p] * 0.5, 0.085, 0.9);
        this.bgmTimer = window.setTimeout(stepTick, 285);
        return;
      }

      if (this.chapter === 'forest' && this.bgmMode !== 'celebration') {
        const p = idx % 32;
        if (forestLead[p]) this.playCelesta(forestLead[p], 0.095, 0.65, true);
        if (forestHarp[p]) this.playKalimba(forestHarp[p], 0.052, 0.45);
        if (forestBass[p]) this.playSoftBass(forestBass[p], 0.08, 0.85);
        if (p % 4 === 2) this.playBrushShaker(0.018);
        this.bgmTimer = window.setTimeout(stepTick, 295);
        return;
      }

      const isCeleb = this.bgmMode === 'celebration';

      // V1.3 Jukebox Track 2: Rainy Night Lo-fi Chill
      if (!isCeleb && this.jukeboxTrack === 'rainy') {
        const p = idx % 16;
        // Soft jazz 7th electric piano chords (Fmaj7 -> Em7 -> Dm7 -> Cmaj7)
        const chords: number[][] = [
          [N.F3, N.A3, N.C4, N.E4],
          [N.E3, N.G3, N.B3, N.D4],
          [N.D3, N.F3, N.A3, N.C4],
          [N.C3, N.E3, N.G3, N.B3],
        ];
        const lofiMelody = [
          N.A4, 0, N.G4, 0, N.E4, 0, 0, N.G4,
          N.F4, 0, N.E4, 0, N.D4, 0, N.E4, 0,
        ];
        if (p % 4 === 0) {
          const chord = chords[Math.floor(p / 4) % 4];
          chord.forEach((f, cIdx) => {
            window.setTimeout(() => this.playWarmFlute(f, 0.036, 1.35), cIdx * 24);
          });
          this.playSoftBass(chord[0] * 0.5, 0.085, 1.2);
        }
        if (lofiMelody[p]) this.playKalimba(lofiMelody[p] * 2, 0.062, 0.65);
        if (p % 2 === 0) this.playSoftRainBreath(0.022);
        if (p % 4 === 2) this.playBrushShaker(0.026);
        this.bgmTimer = window.setTimeout(stepTick, 340);
        return;
      }

      // V1.3 Jukebox Track 3: Aurora Dream Waltz (3/4 cosmic waltz)
      if (!isCeleb && this.jukeboxTrack === 'aurora') {
        const p = idx % 24;
        const auroraLead = [
          N.E5, 0, N.B5, N.A5, 0, N.G5,
          N.Fs5, 0, N.G5, N.B5, 0, 0,
          N.C6, 0, N.B5, N.A5, 0, N.G5,
          N.Fs5, 0, N.E5, N.D5, 0, 0,
        ];
        const auroraArp = [
          N.E4, N.G4, N.B4, N.E4, N.G4, N.B4,
          N.D4, N.Fs4, N.A4, N.D4, N.Fs4, N.A4,
          N.C4, N.E4, N.G4, N.C4, N.E4, N.G4,
          N.B3, N.D4, N.Fs4, N.B3, N.D4, N.Fs4,
        ];
        if (auroraLead[p]) this.playCelesta(auroraLead[p], 0.1, 0.85, true);
        if (auroraArp[p]) this.playKalimba(auroraArp[p], p % 3 === 0 ? 0.068 : 0.044, 0.58);
        if (p % 6 === 0) {
          this.playSoftBass(auroraArp[p] * 0.5, 0.075, 1.1);
          this.playWarmFlute(auroraArp[p] * 2, 0.042, 1.2);
        }
        this.bgmTimer = window.setTimeout(stepTick, 275);
        return;
      }

      // Track 1: Sunny Music Box / Celebration cozy arrangement
      const p = idx % 32;
      const leadVol = isCeleb ? 0.115 : 0.095;
      if (meadowLead[p]) this.playCelesta(meadowLead[p], leadVol, 0.62, true);
      if (meadowHarp[p]) this.playKalimba(meadowHarp[p], isCeleb ? 0.068 : 0.052, 0.44);
      if (meadowBass[p]) this.playSoftBass(meadowBass[p], isCeleb ? 0.095 : 0.072, 0.78);
      if ((this.gearsInstalled >= 1 || isCeleb) && meadowFlute[p]) {
        this.playWarmFlute(meadowFlute[p], isCeleb ? 0.068 : 0.048, 0.68);
      }
      if (p % 4 === 2) this.playBrushShaker(isCeleb ? 0.032 : 0.02);

      this.bgmTimer = window.setTimeout(stepTick, isCeleb ? 240 : 275);
    };

    this.bgmTimer = window.setTimeout(stepTick, 260);
  }

  // ==================== SYNTHESIZED ACOUSTIC INSTRUMENTS ====================

  private playCelesta(freq: number, volume: number, duration: number, sendReverb = false) {
    if (!this.ctx || !this.bgmGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const g2 = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, now);
    g2.gain.value = 0.14;

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    osc2.connect(g2);
    g2.connect(gain);
    gain.connect(this.bgmGain);
    if (sendReverb && this.reverbSend) gain.connect(this.reverbSend);

    osc.start(now);
    osc2.start(now);
    osc.stop(now + duration + 0.03);
    osc2.stop(now + duration + 0.03);
  }

  private playKalimba(freq: number, volume: number, duration: number) {
    if (!this.ctx || !this.bgmGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(freq * 3.2, now);
    filter.frequency.exponentialRampToValueAtTime(freq * 1.1, now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.bgmGain);
    if (this.reverbSend) gain.connect(this.reverbSend);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playMarimba(freq: number, volume: number, duration: number) {
    if (!this.ctx || !this.bgmGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const harmonic = this.ctx.createOscillator();
    const hGain = this.ctx.createGain();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    harmonic.type = 'sine';
    harmonic.frequency.setValueAtTime(freq * 4, now);
    hGain.gain.setValueAtTime(0.18, now);
    hGain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    harmonic.connect(hGain);
    hGain.connect(gain);
    gain.connect(this.bgmGain);
    if (this.reverbSend) gain.connect(this.reverbSend);

    osc.start(now);
    harmonic.start(now);
    osc.stop(now + duration + 0.02);
    harmonic.stop(now + 0.06);
  }

  private playWarmFlute(freq: number, volume: number, duration: number) {
    if (!this.ctx || !this.bgmGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 0.995, now);
    osc.frequency.linearRampToValueAtTime(freq, now + 0.08);
    filter.type = 'lowpass';
    filter.frequency.value = 1800;

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.09);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.bgmGain);
    if (this.reverbSend) gain.connect(this.reverbSend);

    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  private playSoftBass(freq: number, volume: number, duration: number) {
    if (!this.ctx || !this.bgmGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    filter.type = 'lowpass';
    filter.frequency.value = 340;

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.022);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.bgmGain);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playBrushShaker(volume: number) {
    if (!this.ctx || !this.bgmGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 5400;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.bgmGain);

    src.start(now, Math.random() * 0.6, 0.06);
  }

  private playSoftRainBreath(volume: number) {
    if (!this.ctx || !this.bgmGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 2600;
    filter.Q.value = 0.7;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.62);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.bgmGain);
    src.start(now, Math.random() * 0.25, 0.65);
  }

  // ==================== FOOTSTEPS & TACTILE ACTION / COMBAT SFX ====================

  public playFootstep(surface: FootstepSurface = 'grass') {
    if (!this.ctx || !this.sfxGain || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const pitchJitter = 0.9 + Math.random() * 0.22;

    if (surface === 'grass') {
      // Soft rustling grass brush + tiny cushioned step
      if (this.noiseBuffer) {
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 1450 * pitchJitter;
        bp.Q.value = 1.6;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.065, now + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.068);
        src.connect(bp);
        bp.connect(g);
        g.connect(this.sfxGain);
        src.start(now, Math.random() * 0.7, 0.08);
      }
      const thud = this.ctx.createOscillator();
      const tg = this.ctx.createGain();
      thud.type = 'sine';
      thud.frequency.setValueAtTime(125 * pitchJitter, now);
      thud.frequency.exponentialRampToValueAtTime(65, now + 0.045);
      tg.gain.setValueAtTime(0.045, now);
      tg.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
      thud.connect(tg);
      tg.connect(this.sfxGain);
      thud.start(now);
      thud.stop(now + 0.055);
      return;
    }

    if (surface === 'wood') {
      // Cozy hollow bridge wooden plank tap
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(280 * pitchJitter, now);
      osc.frequency.exponentialRampToValueAtTime(145, now + 0.055);
      g.gain.setValueAtTime(0.095, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.07);
      return;
    }

    // Cobblestone plaza / clocktower crisp light ceramic tap
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520 * pitchJitter, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.038);
    g.gain.setValueAtTime(0.065, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  public playSwing(comboStep: number) {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const dur = comboStep === 3 ? 0.19 : 0.13;

    // 1. Airy filtered noise whoosh
    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      const startF = comboStep === 1 ? 950 : comboStep === 2 ? 1200 : 1550;
      bp.frequency.setValueAtTime(startF, now);
      bp.frequency.exponentialRampToValueAtTime(startF * 0.35, now + dur);
      bp.Q.value = 1.9;

      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.0001, now);
      ng.gain.linearRampToValueAtTime(comboStep === 3 ? 0.24 : 0.15, now + 0.02);
      ng.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      src.connect(bp);
      bp.connect(ng);
      ng.connect(this.sfxGain);
      src.start(now, Math.random() * 0.5, dur + 0.02);
    }

    // 2. Warm woody spoon pitch sweep
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = comboStep === 3 ? 'triangle' : 'sine';
    const base = comboStep === 1 ? 370 : comboStep === 2 ? 450 : 580;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 0.42, now + dur);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(comboStep === 3 ? 0.22 : 0.14, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  public playHit(heavy = false, enemyType?: EnemyType) {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;

    const isArmored = enemyType === 'shellbug' || enemyType === 'boss_bear';
    const isSquishy = enemyType === 'slime' || enemyType === 'boss_jelly' || enemyType === 'mushroom';

    // 1. Punchy core impact thwack
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = heavy ? 'triangle' : isArmored ? 'square' : 'sine';
    const startFreq = isArmored ? 210 : heavy ? 260 : 350;
    const endFreq = isArmored ? 95 : heavy ? 72 : 125;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + (heavy ? 0.15 : 0.095));

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = isArmored ? 900 : 1800;

    gain.gain.setValueAtTime(heavy ? 0.38 : 0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.17 : 0.11));

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.19);

    // 2. Squishy jelly boing overtone for soft dream monsters
    if (isSquishy) {
      const boing = this.ctx.createOscillator();
      const bg = this.ctx.createGain();
      boing.type = 'sine';
      boing.frequency.setValueAtTime(320, now + 0.01);
      boing.frequency.exponentialRampToValueAtTime(heavy ? 760 : 620, now + 0.11);
      bg.gain.setValueAtTime(0.14, now + 0.01);
      bg.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      boing.connect(bg);
      bg.connect(this.sfxGain);
      boing.start(now + 0.01);
      boing.stop(now + 0.13);
    }

    // 3. Crisp star-sugar chime accent
    this.playCelesta(heavy ? 1174.66 : 880, heavy ? 0.16 : 0.09, 0.18, true);
  }

  public playEnemyDefeat(isBoss = false) {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    if (isBoss) {
      const fanfare = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
      fanfare.forEach((f, i) => {
        window.setTimeout(() => this.playCelesta(f, 0.18, 0.65, true), i * 85);
      });
      return;
    }
    this.playBubblePop();
    const notes = [659.25, 987.77, 1318.51];
    notes.forEach((f, i) => {
      window.setTimeout(() => this.playCelesta(f, 0.11, 0.24, true), i * 45);
    });
  }

  public playBubblePop() {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(1040, now + 0.085);
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  public playDash() {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(750, now);
      bp.frequency.exponentialRampToValueAtTime(2400, now + 0.14);
      bp.Q.value = 1.4;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.001, now);
      ng.gain.linearRampToValueAtTime(0.18, now + 0.02);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      src.connect(bp);
      bp.connect(ng);
      ng.connect(this.sfxGain);
      src.start(now, Math.random() * 0.5, 0.18);
    }
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(300, now);
    osc.frequency.exponentialRampToValueAtTime(820, now + 0.14);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  public playWhirlwind() {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(600, now);
      bp.frequency.linearRampToValueAtTime(1850, now + 0.25);
      bp.frequency.linearRampToValueAtTime(700, now + 0.52);
      bp.Q.value = 2.4;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.001, now);
      ng.gain.linearRampToValueAtTime(0.22, now + 0.06);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.54);
      src.connect(bp);
      bp.connect(ng);
      ng.connect(this.sfxGain);
      src.start(now, 0, 0.56);
    }
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((f, i) => {
      window.setTimeout(() => this.playCelesta(f, 0.15, 0.26, true), i * 50);
    });
  }

  public playStarfall() {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const notes = [1046.5, 987.77, 880, 783.99, 1318.5, 1567.98];
    notes.forEach((f, i) => {
      window.setTimeout(() => this.playCelesta(f, 0.17, 0.42, true), i * 55);
    });
  }

  public playPickup() {
    this.playCelesta(1046.5 + Math.random() * 180, 0.14, 0.18, true);
  }

  public playBounce() {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(780, now + 0.22);
    gain.gain.setValueAtTime(0.26, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  public playPlayerHurt() {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(260, now);
    osc.frequency.linearRampToValueAtTime(125, now + 0.17);
    gain.gain.setValueAtTime(0.26, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.21);
  }

  public playLevelUp() {
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    chord.forEach((f, i) => {
      window.setTimeout(() => this.playCelesta(f, 0.19, 0.62, true), i * 80);
    });
  }

  public playGearChime() {
    const notes = [659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((f, i) => {
      window.setTimeout(() => this.playCelesta(f, 0.22, 0.85, true), i * 190);
    });
  }

  public playDialogueBlip(pitch = 680) {
    this.playCelesta(pitch + (Math.random() - 0.5) * 80, 0.09, 0.09, false);
  }

  public playHeal() {
    [587.33, 783.99, 1174.66].forEach((f, i) => {
      window.setTimeout(() => this.playCelesta(f, 0.17, 0.45, true), i * 85);
    });
  }

  public playGachaSpin() {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const clicks = [440, 520, 600, 680, 760];
    clicks.forEach((f, i) => {
      window.setTimeout(() => {
        if (!this.ctx || !this.sfxGain) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, now);
        osc.frequency.exponentialRampToValueAtTime(f * 0.65, now + 0.05);
        g.gain.setValueAtTime(0.16, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
        osc.connect(g);
        g.connect(this.sfxGain);
        osc.start(now);
        osc.stop(now + 0.065);
      }, i * 85);
    });
  }

  public playGachaReveal() {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    this.playBubblePop();
    const notes = [659.25, 783.99, 1046.5, 1318.51, 1567.98];
    notes.forEach((f, i) => {
      window.setTimeout(() => this.playCelesta(f, 0.18, 0.55, true), 90 + i * 65);
    });
  }

  public playBlessingPick() {
    [523.25, 659.25, 987.77, 1318.51].forEach((f, i) => {
      window.setTimeout(() => this.playCelesta(f, 0.17, 0.48, true), i * 60);
    });
  }

  public playShockwave() {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.24);
    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.28);
    this.playCelesta(1046.5, 0.12, 0.22, true);
  }

  public playStarMineBoom() {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    this.playHit(true, 'slime');
    this.playCelesta(1318.51, 0.15, 0.28, true);
  }

  public playFirework() {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1400, now);
      bp.frequency.exponentialRampToValueAtTime(420, now + 0.35);
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.001, now);
      ng.gain.linearRampToValueAtTime(0.2, now + 0.02);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      src.connect(bp);
      bp.connect(ng);
      ng.connect(this.sfxGain);
      src.start(now, Math.random() * 0.4, 0.4);
    }
    const sparkle = [1046.5, 1318.51, 1567.98, 2093];
    sparkle.forEach((f, i) => {
      window.setTimeout(() => this.playCelesta(f, 0.12, 0.38, true), i * 45);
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
