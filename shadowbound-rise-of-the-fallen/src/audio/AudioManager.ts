import { GameState } from '../game/GameState';

export class AudioManager {
  private ctx: AudioContext | null = null;
  private state: GameState;
  private ambientGain: GainNode | null = null;
  private ambientRunning = false;

  constructor(state: GameState) {
    this.state = state;
  }

  public initOnUserGesture(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.startAmbientDrone();
      }
    } catch {
      // Graceful fallback if audio is blocked or unsupported
    }
  }

  private getEffectiveVolume(type: 'sfx' | 'music'): number {
    if (this.state.settings.muted) return 0;
    const channel = type === 'sfx' ? this.state.settings.sfxVolume : this.state.settings.musicVolume;
    return Math.max(0, Math.min(1, this.state.settings.masterVolume * channel));
  }

  public updateSettings(): void {
    if (this.ambientGain && this.ctx) {
      const vol = this.getEffectiveVolume('music') * 0.06;
      this.ambientGain.gain.setTargetAtTime(vol, this.ctx.currentTime, 0.1);
    }
  }

  private startAmbientDrone(): void {
    if (!this.ctx || this.ambientRunning) return;
    try {
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc1.type = 'sawtooth';
      osc1.frequency.value = 55; // A1 dark drone
      osc2.type = 'triangle';
      osc2.frequency.value = 82.41; // E2 fifth

      filter.type = 'lowpass';
      filter.frequency.value = 180;

      gain.gain.value = this.getEffectiveVolume('music') * 0.05;

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);

      osc1.start();
      osc2.start();
      this.ambientGain = gain;
      this.ambientRunning = true;
    } catch {}
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainLevel = 0.2
  ): void {
    const vol = this.getEffectiveVolume('sfx') * gainLevel;
    if (!this.ctx || vol <= 0.001) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);

      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration);
    } catch {}
  }

  public playSwordSwing(heavy = false): void {
    this.playTone(heavy ? 240 : 360, heavy ? 75 : 110, heavy ? 0.22 : 0.14, 'sawtooth', 0.16);
  }

  public playHitImpact(crit = false): void {
    this.playTone(crit ? 520 : 190, 48, crit ? 0.24 : 0.15, 'square', crit ? 0.28 : 0.2);
  }

  public playDodge(): void {
    this.playTone(280, 120, 0.16, 'sine', 0.14);
  }

  public playShadowPulse(): void {
    this.playTone(440, 88, 0.45, 'sawtooth', 0.26);
    setTimeout(() => this.playTone(660, 220, 0.35, 'triangle', 0.2), 60);
  }

  public playEnemyAttack(): void {
    this.playTone(160, 65, 0.2, 'sawtooth', 0.18);
  }

  public playEnemyDeath(): void {
    this.playTone(145, 38, 0.38, 'sawtooth', 0.22);
  }

  public playLootPickup(): void {
    this.playTone(523.25, 783.99, 0.18, 'sine', 0.18);
  }

  public playPotionHeal(): void {
    this.playTone(392, 587.33, 0.28, 'sine', 0.2);
  }

  public playWeaponUpgrade(): void {
    this.playTone(440, 880, 0.25, 'triangle', 0.25);
    setTimeout(() => this.playTone(587.33, 1174.66, 0.3, 'sine', 0.22), 110);
  }

  public playLevelUp(): void {
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((n, i) => {
      setTimeout(() => this.playTone(n, n * 1.02, 0.25, 'triangle', 0.22), i * 90);
    });
  }

  public playQuestComplete(): void {
    const notes = [392, 493.88, 587.33, 783.99];
    notes.forEach((n, i) => {
      setTimeout(() => this.playTone(n, n, 0.28, 'sine', 0.2), i * 100);
    });
  }

  public playBossIntro(): void {
    this.playTone(92, 45, 0.9, 'sawtooth', 0.32);
  }

  public playUIClick(): void {
    this.playTone(620, 480, 0.06, 'sine', 0.1);
  }
}
