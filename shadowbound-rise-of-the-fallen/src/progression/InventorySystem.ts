import { GameState } from '../game/GameState';
import { AudioManager } from '../audio/AudioManager';
import { GAME_CONFIG } from '../game/GameConfig';

export class InventorySystem {
  private state: GameState;
  private audio: AudioManager;
  private potionCooldownTimer = 0;

  constructor(state: GameState, audio: AudioManager) {
    this.state = state;
    this.audio = audio;
  }

  public update(dt: number): void {
    if (this.potionCooldownTimer > 0) {
      this.potionCooldownTimer = Math.max(0, this.potionCooldownTimer - dt);
    }
  }

  public getPotionCooldown(): number {
    return this.potionCooldownTimer;
  }

  public useHealingPotion(): { used: boolean; message: string; healAmount: number } {
    if (this.state.stats.potions <= 0) {
      return { used: false, message: 'No Crimson Elixirs remaining!', healAmount: 0 };
    }
    if (this.potionCooldownTimer > 0) {
      return {
        used: false,
        message: `Elixir on cooldown (${this.potionCooldownTimer.toFixed(1)}s)`,
        healAmount: 0
      };
    }
    if (this.state.stats.health >= this.state.stats.maxHealth) {
      return { used: false, message: 'Health is already full!', healAmount: 0 };
    }

    const alchRank = this.state.stats.skills.survival_alchemical_vigor || 0;
    const healAmount = GAME_CONFIG.PLAYER.POTION_BASE_HEAL + alchRank * 20;
    this.state.stats.potions -= 1;
    this.state.inventoryItems.crimson_elixir = this.state.stats.potions;
    this.state.stats.health = Math.min(this.state.stats.maxHealth, this.state.stats.health + healAmount);
    this.potionCooldownTimer = GAME_CONFIG.PLAYER.POTION_COOLDOWN;

    this.audio.playPotionHeal();
    return {
      used: true,
      message: `Used Crimson Elixir (+${healAmount} HP)`,
      healAmount
    };
  }

  public addGold(amount: number): void {
    this.state.stats.gold += amount;
  }

  public addCorruptedShards(count: number): void {
    this.state.stats.corruptedShards += count;
    this.state.inventoryItems.corrupted_shard = this.state.stats.corruptedShards;
  }

  public addPotions(count: number): void {
    this.state.stats.potions = Math.min(this.state.stats.maxPotions, this.state.stats.potions + count);
    this.state.inventoryItems.crimson_elixir = this.state.stats.potions;
  }

  public addItem(itemId: string, count = 1): void {
    this.state.inventoryItems[itemId] = (this.state.inventoryItems[itemId] || 0) + count;
    if (itemId === 'corrupted_shard') {
      this.state.stats.corruptedShards = this.state.inventoryItems[itemId];
    } else if (itemId === 'crimson_elixir') {
      this.state.stats.potions = this.state.inventoryItems[itemId];
    }
  }
}
