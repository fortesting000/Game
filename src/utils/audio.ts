/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

class SoundManager {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;

  constructor() {
    // AudioContext will be initialized on first user interaction
    if (typeof window !== 'undefined') {
      const storedMute = localStorage.getItem('color_dodge_muted');
      this.muted = storedMute === 'true';
    }
  }

  private initContext() {
    if (!this.ctx && typeof window !== 'undefined') {
      // Use standard or webkit AudioContext
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    // Resume context if suspended (common in browsers)
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    localStorage.setItem('color_dodge_muted', String(muted));
  }

  isMuted(): boolean {
    return this.muted;
  }

  // Helper to create oscillators with standard synth ADSR envelope
  private playTone(freqs: number[], duration: number, type: OscillatorType = 'sine', gainSequence: number[] = [0.1, 0]) {
    if (this.muted) return;
    this.initContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    
    // Master Gain Node
    const masterGain = this.ctx.createGain();
    masterGain.gain.setValueAtTime(0, now);
    masterGain.gain.linearRampToValueAtTime(gainSequence[0], now + 0.02);
    masterGain.gain.exponentialRampToValueAtTime(Math.max(gainSequence[1], 0.0001), now + duration);
    masterGain.connect(this.ctx.destination);

    freqs.forEach((freq, index) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      osc.type = type;
      
      // Slight pitch variation for depth if multiple oscillators
      const pitchOffset = index * 2;
      osc.frequency.setValueAtTime(freq + pitchOffset, now);
      osc.connect(masterGain);
      osc.start(now);
      osc.stop(now + duration);
    });
  }

  playScore() {
    // Pleasant high-pitched double-beep
    this.initContext();
    if (this.muted || !this.ctx) return;
    
    const now = this.ctx.currentTime;
    const gain = this.ctx.createGain();
    gain.connect(this.ctx.destination);

    // Chime synth note 1
    const osc1 = this.ctx.createOscillator();
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(523.25, now); // C5
    osc1.frequency.exponentialRampToValueAtTime(1046.50, now + 0.15); // C6
    
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.12, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    osc1.connect(gain);
    osc1.start(now);
    osc1.stop(now + 0.18);
  }

  playSpeedBoost() {
    // Ascending futuristic zap
    this.initContext();
    if (this.muted || !this.ctx) return;

    const now = this.ctx.currentTime;
    const gain = this.ctx.createGain();
    gain.connect(this.ctx.destination);

    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(300, now);
    osc.frequency.exponentialRampToValueAtTime(1200, now + 0.35);

    // Filter to sweeten sawtooth sound
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1000, now);
    filter.frequency.exponentialRampToValueAtTime(3000, now + 0.3);

    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.08, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

    osc.connect(filter);
    filter.connect(gain);
    
    osc.start(now);
    osc.stop(now + 0.35);
  }

  playDamage() {
    // Low explosion thud
    this.initContext();
    if (this.muted || !this.ctx) return;

    const now = this.ctx.currentTime;
    const gain = this.ctx.createGain();
    gain.connect(this.ctx.destination);

    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.linearRampToValueAtTime(40, now + 0.4);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(300, now);
    filter.frequency.linearRampToValueAtTime(80, now + 0.4);

    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.25, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

    osc.connect(filter);
    filter.connect(gain);

    osc.start(now);
    osc.stop(now + 0.45);
  }

  playLevelUp() {
    // Triumphant cyber-chime fanfare
    this.initContext();
    if (this.muted || !this.ctx) return;

    const now = this.ctx.currentTime;
    const gain = this.ctx.createGain();
    gain.connect(this.ctx.destination);

    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.12, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);

    // Play chord C4 (261.63), E4 (329.63), G4 (392.00), C5 (523.25) sequentially
    const notes = [261.63, 329.63, 392.00, 523.25];
    notes.forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.08);
      osc.connect(gain);
      osc.start(now + idx * 0.08);
      osc.stop(now + 0.6);
    });
  }

  playGameOver() {
    // Sad descending digital chime
    this.initContext();
    if (this.muted || !this.ctx) return;

    const now = this.ctx.currentTime;
    const gain = this.ctx.createGain();
    gain.connect(this.ctx.destination);

    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.15, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.0);

    const notes = [440.00, 392.00, 349.23, 293.66, 220.00]; // A4, G4, F4, D4, A3
    notes.forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.12);
      osc.connect(gain);
      osc.start(now + idx * 0.12);
      osc.stop(now + 1.0);
    });
  }

  playClick() {
    // Clean snappy UI touch
    this.playTone([600], 0.08, 'sine', [0.1, 0]);
  }
}

export const audio = new SoundManager();
