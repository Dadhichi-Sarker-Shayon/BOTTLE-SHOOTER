/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Procedural Audio Synthesizer using Web Audio API

class AudioSynth {
  private ctx: AudioContext | null = null;
  private isMuted: boolean = false;

  constructor() {
    // Read mute preference from localStorage
    try {
      const savedMute = localStorage.getItem('bottle_shooter_muted');
      this.isMuted = savedMute === 'true';
    } catch (_) {
      this.isMuted = false;
    }
  }

  // Get or initialize AudioContext on-demand (to comply with browser auto-play policies)
  private getContext(): AudioContext | null {
    if (this.isMuted) return null;
    
    if (!this.ctx) {
      try {
        const AudioCtxClass = window.AudioContext || (window as any).webkitAudioContext;
        this.ctx = new AudioCtxClass();
      } catch (e) {
        console.warn('Web Audio API not supported on this browser', e);
        return null;
      }
    }
    
    // Resume context if suspended (common browser interaction constraint)
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    
    return this.ctx;
  }

  getMuted(): boolean {
    return this.isMuted;
  }

  setMuted(muted: boolean): void {
    this.isMuted = muted;
    try {
      localStorage.setItem('bottle_shooter_muted', muted ? 'true' : 'false');
    } catch (_) {}
    
    if (muted && this.ctx) {
      this.ctx.suspend().catch(() => {});
    } else if (!muted && this.ctx) {
      this.ctx.resume().catch(() => {});
    }
  }

  // Create a helper for noise buffer (needed for gunshots, explosions, reload clicks)
  private getNoiseBuffer(): AudioBuffer | null {
    const ctx = this.getContext();
    if (!ctx) return null;
    
    const bufferSize = ctx.sampleRate * 1.5; // 1.5 seconds of noise
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    
    return buffer;
  }

  // Gunshot: Snappy sharp transient, sliding down frequency pitch
  playShot(): void {
    const ctx = this.getContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      
      // 1. Noise transient for the powder explosion
      const whiteNoise = ctx.createBufferSource();
      const noiseBuffer = this.getNoiseBuffer();
      if (!noiseBuffer) return;
      whiteNoise.buffer = noiseBuffer;

      const noiseFilter = ctx.createBiquadFilter();
      noiseFilter.type = 'lowpass';
      noiseFilter.frequency.setValueAtTime(6000, now);
      noiseFilter.frequency.exponentialRampToValueAtTime(100, now + 0.12);

      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.6, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

      whiteNoise.connect(noiseFilter);
      noiseFilter.connect(noiseGain);
      noiseGain.connect(ctx.destination);

      // 2. Heavy low-end thump for gunshot body
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.exponentialRampToValueAtTime(10, now + 0.1);

      oscGain.gain.setValueAtTime(0.7, now);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

      osc.connect(oscGain);
      oscGain.connect(ctx.destination);

      // Play
      whiteNoise.start(now);
      whiteNoise.stop(now + 0.15);
      
      osc.start(now);
      osc.stop(now + 0.12);
    } catch (e) {
      console.error('Failed to play shot sound:', e);
    }
  }

  // Glass Shatter: Multiple high pitch resonant frequencies decaying fast
  playShatter(pitchScale: number = 1.0): void {
    const ctx = this.getContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const shardCount = 6;
      
      // Let's overlay multiple fast decaying, metallic sine-wave rings
      for (let i = 0; i < shardCount; i++) {
        const osc = ctx.createOscillator();
        const gainNode = ctx.createGain();
        
        // Dynamic glassy frequencies between 1800Hz and 6000Hz
        const baseFreq = (1800 + Math.random() * 4200) * pitchScale;
        
        osc.type = 'sine';
        osc.frequency.setValueAtTime(baseFreq, now);
        // Slightly wobble frequency to simulate spinning glass moving around
        osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.4, now + 0.15 + Math.random() * 0.15);
        
        // Quick swell, then swift fade out
        gainNode.gain.setValueAtTime(0, now);
        gainNode.gain.linearRampToValueAtTime(0.12, now + 0.005 + (Math.random() * 0.005));
        gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.1 + (Math.random() * 0.2));
        
        osc.connect(gainNode);
        gainNode.connect(ctx.destination);
        
        osc.start(now);
        osc.stop(now + 0.35);
      }
      
      // Combine with high pass filtered friction click
      const whiteNoise = ctx.createBufferSource();
      const noiseBuffer = this.getNoiseBuffer();
      if (noiseBuffer) {
        whiteNoise.buffer = noiseBuffer;
        
        const filter = ctx.createBiquadFilter();
        filter.type = 'highpass';
        filter.frequency.setValueAtTime(4000, now);
        
        const noiseGain = ctx.createGain();
        noiseGain.gain.setValueAtTime(0.2, now);
        noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
        
        whiteNoise.connect(filter);
        filter.connect(noiseGain);
        noiseGain.connect(ctx.destination);
        
        whiteNoise.start(now);
        whiteNoise.stop(now + 0.1);
      }
    } catch (e) {
      console.error('Failed to play glass shatter sound:', e);
    }
  }

  // Dry trigger snap: Tiny crisp mechanical click
  playEmptyClick(): void {
    const ctx = this.getContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();

      osc.type = 'square';
      osc.frequency.setValueAtTime(1200, now);
      osc.frequency.setValueAtTime(400, now + 0.005);

      gainNode.gain.setValueAtTime(0.08, now);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.015);

      osc.connect(gainNode);
      gainNode.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.02);
    } catch (_) {}
  }

  // Reload: Click (chamber opens) -> Clink (bullet loads)
  playReload(): void {
    const ctx = this.getContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;

      // Click 1: Open Cylinder (at T = now)
      const playClick = (time: number, freq: number, decay: number, volume: number) => {
        const osc = ctx.createOscillator();
        const gainNode = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(freq, time);
        gainNode.gain.setValueAtTime(volume, time);
        gainNode.gain.exponentialRampToValueAtTime(0.001, time + decay);
        
        osc.connect(gainNode);
        gainNode.connect(ctx.destination);
        osc.start(time);
        osc.stop(time + decay + 0.05);
      };

      // Play click 1 (unlatch cylinder)
      playClick(now, 800, 0.04, 0.1);
      
      // Play metal slide (metallic swipe using high frequency bandpass)
      const metallicSource = ctx.createBiquadFilter();
      metallicSource.type = 'bandpass';
      metallicSource.frequency.setValueAtTime(2500, now);
      
      // Play click 2 (slide brass casings slide in, T + 0.18s)
      playClick(now + 0.18, 1200, 0.03, 0.12);
      
      // Play click 3 (snap lock closed, T + 0.35s)
      playClick(now + 0.35, 600, 0.05, 0.15);
    } catch (_) {}
  }

  // Bomb detonation: Extreme sub rumble with a wide filter sweep
  playExplosion(): void {
    const ctx = this.getContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      
      // 1. Deep rumble oscillator
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(180, now);
      osc.frequency.exponentialRampToValueAtTime(20, now + 0.5);

      oscGain.gain.setValueAtTime(0.8, now);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.61);

      osc.connect(oscGain);
      oscGain.connect(ctx.destination);

      // 2. Dirty blast noise
      const whiteNoise = ctx.createBufferSource();
      const noiseBuffer = this.getNoiseBuffer();
      if (noiseBuffer) {
        whiteNoise.buffer = noiseBuffer;
        
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1000, now);
        filter.frequency.exponentialRampToValueAtTime(30, now + 0.45);
        
        const noiseGain = ctx.createGain();
        noiseGain.gain.setValueAtTime(0.9, now);
        noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
        
        whiteNoise.connect(filter);
        filter.connect(noiseGain);
        noiseGain.connect(ctx.destination);
        
        whiteNoise.start(now);
        whiteNoise.stop(now + 0.6);
      }

      osc.start(now);
      osc.stop(now + 0.6);
    } catch (e) {
      console.error('Explosion playback failed:', e);
    }
  }

  // Level Win Orchestration: Dynamic arpeggio
  playLevelComplete(): void {
    const ctx = this.getContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      
      // Dynamic happy notes (Major Arpeggio): C5 -> E5 -> G5 -> C6
      const notes = [523.25, 659.25, 783.99, 1046.50];
      
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gainNode = ctx.createGain();
        
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.1);
        
        const noteStartTime = now + idx * 0.1;
        gainNode.gain.setValueAtTime(0, noteStartTime);
        gainNode.gain.linearRampToValueAtTime(0.18, noteStartTime + 0.01);
        gainNode.gain.exponentialRampToValueAtTime(0.001, noteStartTime + 0.25);
        
        osc.connect(gainNode);
        gainNode.connect(ctx.destination);
        
        osc.start(noteStartTime);
        osc.stop(noteStartTime + 0.3);
      });
    } catch (_) {}
  }

  // Game Over Sad Arpeggio: Descending minor
  playGameOver(): void {
    const ctx = this.getContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const notes = [392.00, 311.13, 261.63, 220.00]; // G4 -> Eb4 -> C4 -> A3
      
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gainNode = ctx.createGain();
        
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now + idx * 0.15);
        osc.frequency.linearRampToValueAtTime(freq - 30, now + idx * 0.15 + 0.3); // sad bend down
        
        const noteStartTime = now + idx * 0.15;
        gainNode.gain.setValueAtTime(0, noteStartTime);
        gainNode.gain.linearRampToValueAtTime(0.15, noteStartTime + 0.02);
        gainNode.gain.exponentialRampToValueAtTime(0.001, noteStartTime + 0.45);
        
        osc.connect(gainNode);
        gainNode.connect(ctx.destination);
        
        osc.start(noteStartTime);
        osc.stop(noteStartTime + 0.5);
      });
    } catch (_) {}
  }

  // Combo Streak chime: Descending/ascending high bell
  playComboChime(streakCount: number): void {
    const ctx = this.getContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      // Pitch goes up with high combos
      const freq = Math.min(1000 + streakCount * 120, 2200);
      
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      
      // Nice bell chime ringing output
      gainNode.gain.setValueAtTime(0, now);
      gainNode.gain.linearRampToValueAtTime(0.15, now + 0.005);
      gainNode.gain.setValueAtTime(0.15, now + 0.02);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
      
      osc.connect(gainNode);
      gainNode.connect(ctx.destination);
      
      osc.start(now);
      osc.stop(now + 0.45);
    } catch (_) {}
  }
}

export const gameAudio = new AudioSynth();
