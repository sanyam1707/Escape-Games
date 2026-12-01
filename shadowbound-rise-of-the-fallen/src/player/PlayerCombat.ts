import { CombatState } from '../types';
import { GAME_CONFIG } from '../game/GameConfig';
import { PlayerStats } from './PlayerStats';
import { GameState } from '../game/GameState';
import { AudioManager } from '../audio/AudioManager';

export class PlayerCombat {
  public state: CombatState = 'idle';
  public stateTimer = 0;
  public comboStep = 0;
  public comboResetTimer = 0;
  public dodgeCooldownTimer = 0;
  public dodgeDirection = { x: 0, z: -1 };
  public hitEnemiesInCurrentSwing: Set<string> = new Set();

  private playerStats: PlayerStats;
  private gameState: GameState;
  private audio: AudioManager;

  constructor(playerStats: PlayerStats, gameState: GameState, audio: AudioManager) {
    this.playerStats = playerStats;
    this.gameState = gameState;
    this.audio = audio;
  }

  public canMoveFreely(): boolean {
    return this.state === 'idle' || this.state === 'moving' || this.state === 'blocking';
  }

  public isAttackHitWindowActive(): boolean {
    if (this.state === 'attacking_light') {
      return (
        this.stateTimer >= GAME_CONFIG.COMBAT.LIGHT_HIT_START &&
        this.stateTimer <= GAME_CONFIG.COMBAT.LIGHT_HIT_END
      );
    }
    if (this.state === 'attacking_heavy') {
      return (
        this.stateTimer >= GAME_CONFIG.COMBAT.HEAVY_HIT_START &&
        this.stateTimer <= GAME_CONFIG.COMBAT.HEAVY_HIT_END
      );
    }
    return false;
  }

  public tryLightAttack(): boolean {
    if (
      this.state !== 'idle' &&
      this.state !== 'moving' &&
      !(this.state === 'attacking_light' && this.stateTimer > GAME_CONFIG.COMBAT.LIGHT_DURATION * 0.72)
    ) {
      return false;
    }
    if (!this.playerStats.consumeStamina(GAME_CONFIG.PLAYER.LIGHT_ATTACK_STAMINA)) {
      return false;
    }

    this.state = 'attacking_light';
    this.stateTimer = 0;
    this.comboStep = (this.comboStep % 3) + 1;
    this.comboResetTimer = GAME_CONFIG.COMBAT.COMBO_WINDOW;
    this.hitEnemiesInCurrentSwing.clear();
    this.audio.playSwordSwing(false);
    return true;
  }

  public tryHeavyAttack(): boolean {
    if (this.state !== 'idle' && this.state !== 'moving') return false;
    if (!this.playerStats.consumeStamina(GAME_CONFIG.PLAYER.HEAVY_ATTACK_STAMINA)) {
      return false;
    }

    this.state = 'attacking_heavy';
    this.stateTimer = 0;
    this.comboStep = 0;
    this.hitEnemiesInCurrentSwing.clear();
    this.audio.playSwordSwing(true);
    return true;
  }

  public tryDodge(moveDirX: number, moveDirZ: number, facingYaw: number): boolean {
    if (this.dodgeCooldownTimer > 0) return false;
    if (this.state === 'dead' || this.state === 'dodging') return false;
    if (!this.playerStats.consumeStamina(GAME_CONFIG.PLAYER.DODGE_STAMINA_COST)) {
      return false;
    }

    this.state = 'dodging';
    this.stateTimer = 0;
    this.dodgeCooldownTimer = GAME_CONFIG.PLAYER.DODGE_COOLDOWN;
    this.playerStats.invulnerableTimer = GAME_CONFIG.PLAYER.DODGE_INVULN_DURATION;

    if (Math.abs(moveDirX) > 0.01 || Math.abs(moveDirZ) > 0.01) {
      this.dodgeDirection = { x: moveDirX, z: moveDirZ };
    } else {
      this.dodgeDirection = {
        x: -Math.sin(facingYaw),
        z: -Math.cos(facingYaw)
      };
    }

    this.audio.playDodge();
    return true;
  }

  public trySpecialAbility(): boolean {
    if (this.playerStats.abilityCooldownTimer > 0) return false;
    if (this.state === 'dead' || this.state === 'dodging') return false;

    const cdRank = this.gameState.stats.skills.magic_rift_resonance || 0;
    const effectiveCd = Math.max(2.5, GAME_CONFIG.PLAYER.ABILITY_COOLDOWN - cdRank * 1.2);
    this.playerStats.abilityCooldownTimer = effectiveCd;
    this.state = 'ability';
    this.stateTimer = 0;
    this.audio.playShadowPulse();
    return true;
  }

  public setBlocking(active: boolean): void {
    if (active && (this.state === 'idle' || this.state === 'moving')) {
      this.state = 'blocking';
    } else if (!active && this.state === 'blocking') {
      this.state = 'idle';
    }
  }

  public update(dt: number, isMoving: boolean): void {
    if (this.dodgeCooldownTimer > 0) {
      this.dodgeCooldownTimer = Math.max(0, this.dodgeCooldownTimer - dt);
    }
    if (this.comboResetTimer > 0) {
      this.comboResetTimer = Math.max(0, this.comboResetTimer - dt);
      if (this.comboResetTimer === 0) this.comboStep = 0;
    }

    if (this.state === 'dead') return;

    this.stateTimer += dt;

    if (this.state === 'attacking_light' && this.stateTimer >= GAME_CONFIG.COMBAT.LIGHT_DURATION) {
      this.state = isMoving ? 'moving' : 'idle';
      this.stateTimer = 0;
    } else if (this.state === 'attacking_heavy' && this.stateTimer >= GAME_CONFIG.COMBAT.HEAVY_DURATION) {
      this.state = isMoving ? 'moving' : 'idle';
      this.stateTimer = 0;
    } else if (this.state === 'dodging' && this.stateTimer >= GAME_CONFIG.PLAYER.DODGE_DURATION) {
      this.state = isMoving ? 'moving' : 'idle';
      this.stateTimer = 0;
    } else if (this.state === 'ability' && this.stateTimer >= 0.38) {
      this.state = isMoving ? 'moving' : 'idle';
      this.stateTimer = 0;
    } else if (this.state === 'staggered' && this.stateTimer >= 0.26) {
      this.state = isMoving ? 'moving' : 'idle';
      this.stateTimer = 0;
    } else if (this.state === 'idle' && isMoving) {
      this.state = 'moving';
    } else if (this.state === 'moving' && !isMoving) {
      this.state = 'idle';
    }
  }
}
