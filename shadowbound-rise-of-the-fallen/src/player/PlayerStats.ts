import { GameState } from '../game/GameState';
import { GAME_CONFIG } from '../game/GameConfig';
import { WeaponSystem } from '../progression/WeaponSystem';

export class PlayerStats {
  private state: GameState;
  private weapons: WeaponSystem;
  public staminaRegenDelayTimer = 0;
  public invulnerableTimer = 0;
  public abilityCooldownTimer = 0;

  constructor(state: GameState, weapons: WeaponSystem) {
    this.state = state;
    this.weapons = weapons;
  }

  public update(dt: number, isSprinting: boolean, isBlocking: boolean): void {
    if (this.invulnerableTimer > 0) {
      this.invulnerableTimer = Math.max(0, this.invulnerableTimer - dt);
    }
    if (this.abilityCooldownTimer > 0) {
      this.abilityCooldownTimer = Math.max(0, this.abilityCooldownTimer - dt);
    }

    if (isSprinting) {
      this.consumeStamina(GAME_CONFIG.PLAYER.SPRINT_STAMINA_PER_SEC * dt);
    } else if (this.staminaRegenDelayTimer > 0) {
      this.staminaRegenDelayTimer = Math.max(0, this.staminaRegenDelayTimer - dt);
    } else {
      const armor = this.weapons.getEquippedArmor();
      const windRank = this.state.stats.skills.survival_wind_runner || 0;
      const regenRate =
        (GAME_CONFIG.PLAYER.STAMINA_REGEN_PER_SEC + armor.staminaRegenBonus) *
        (1 + windRank * 0.2) *
        (isBlocking ? 0.35 : 1.0);
      this.state.stats.stamina = Math.min(
        this.state.stats.maxStamina,
        this.state.stats.stamina + regenRate * dt
      );
    }
  }

  public consumeStamina(amount: number): boolean {
    if (this.state.stats.stamina < amount) return false;
    this.state.stats.stamina = Math.max(0, this.state.stats.stamina - amount);
    this.staminaRegenDelayTimer = GAME_CONFIG.PLAYER.STAMINA_REGEN_DELAY;
    return true;
  }

  public takeDamage(rawDamage: number, isBlocking: boolean): { actualDamage: number; blocked: boolean; died: boolean } {
    if (this.invulnerableTimer > 0 || this.state.stats.health <= 0) {
      return { actualDamage: 0, blocked: false, died: false };
    }

    const totalDef = this.weapons.computeTotalDefense();
    let mitigated = Math.max(2, rawDamage - totalDef * 0.45);
    let blocked = false;

    if (isBlocking && this.state.stats.stamina >= GAME_CONFIG.PLAYER.BLOCK_STAMINA_PER_HIT) {
      this.consumeStamina(GAME_CONFIG.PLAYER.BLOCK_STAMINA_PER_HIT);
      mitigated *= 1 - GAME_CONFIG.PLAYER.BLOCK_DAMAGE_REDUCTION;
      blocked = true;
    }

    const actualDamage = Math.max(1, Math.round(mitigated));
    this.state.stats.health = Math.max(0, this.state.stats.health - actualDamage);
    this.invulnerableTimer = 0.35;

    return {
      actualDamage,
      blocked,
      died: this.state.stats.health <= 0
    };
  }
}
