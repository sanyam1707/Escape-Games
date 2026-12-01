import { GameState } from '../game/GameState';
import { AudioManager } from '../audio/AudioManager';

export class ExperienceSystem {
  private state: GameState;
  private audio: AudioManager;
  private onLevelUpCallback?: (newLevel: number) => void;

  constructor(state: GameState, audio: AudioManager) {
    this.state = state;
    this.audio = audio;
  }

  public setOnLevelUp(cb: (newLevel: number) => void): void {
    this.onLevelUpCallback = cb;
  }

  public addXP(amount: number): boolean {
    if (amount <= 0) return false;
    this.state.stats.xp += amount;
    let leveledUp = false;

    while (this.state.stats.xp >= this.state.stats.xpToNext) {
      this.state.stats.xp -= this.state.stats.xpToNext;
      this.state.stats.level += 1;
      this.state.stats.xpToNext = Math.round(100 * Math.pow(1.38, this.state.stats.level - 1));

      // Stat increases on level up
      this.state.stats.maxHealth += 20;
      this.state.stats.health = this.state.stats.maxHealth;
      this.state.stats.maxStamina += 8;
      this.state.stats.stamina = this.state.stats.maxStamina;
      this.state.stats.baseAttack += 3;
      this.state.stats.defense += 2;
      this.state.stats.skillPoints += 1;
      leveledUp = true;
    }

    if (leveledUp) {
      this.audio.playLevelUp();
      if (this.onLevelUpCallback) {
        this.onLevelUpCallback(this.state.stats.level);
      }
    }
    return leveledUp;
  }
}
