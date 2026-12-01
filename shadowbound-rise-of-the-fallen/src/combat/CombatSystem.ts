import THREE from '../vendor/three';
import { Player } from '../player/Player';
import { PlayerCombat } from '../player/PlayerCombat';
import { PlayerStats } from '../player/PlayerStats';
import { CameraController } from '../player/CameraController';
import { Enemy } from '../enemies/Enemy';
import { EnemyAI, EnemyProjectile } from '../enemies/EnemyAI';
import { BossController } from '../enemies/BossController';
import { HitDetection } from './HitDetection';
import { DamageSystem } from './DamageSystem';
import { StatusEffects } from './StatusEffects';
import { WeaponSystem } from '../progression/WeaponSystem';
import { ExperienceSystem } from '../progression/ExperienceSystem';
import { InventorySystem } from '../progression/InventorySystem';
import { QuestManager } from '../quests/QuestManager';
import { SceneManager } from '../scene/SceneManager';
import { AudioManager } from '../audio/AudioManager';
import { GameState } from '../game/GameState';
import { GAME_CONFIG } from '../game/GameConfig';
import { distance2D, randomRange } from '../utils/math';

export class CombatSystem {
  public hitStopTimer = 0;
  private projectiles: EnemyProjectile[] = [];

  private player: Player;
  private playerCombat: PlayerCombat;
  private playerStats: PlayerStats;
  private cameraCtrl: CameraController;
  private enemyAI: EnemyAI;
  private bossCtrl: BossController;
  private damageSys: DamageSystem;
  private weapons: WeaponSystem;
  private xpSystem: ExperienceSystem;
  private inventory: InventorySystem;
  private questManager: QuestManager;
  private sceneManager: SceneManager;
  private audio: AudioManager;
  private state: GameState;
  private onPlayerDeath: () => void;

  constructor(deps: {
    player: Player;
    playerCombat: PlayerCombat;
    playerStats: PlayerStats;
    cameraCtrl: CameraController;
    enemyAI: EnemyAI;
    bossCtrl: BossController;
    damageSys: DamageSystem;
    weapons: WeaponSystem;
    xpSystem: ExperienceSystem;
    inventory: InventorySystem;
    questManager: QuestManager;
    sceneManager: SceneManager;
    audio: AudioManager;
    state: GameState;
    onPlayerDeath: () => void;
  }) {
    this.player = deps.player;
    this.playerCombat = deps.playerCombat;
    this.playerStats = deps.playerStats;
    this.cameraCtrl = deps.cameraCtrl;
    this.enemyAI = deps.enemyAI;
    this.bossCtrl = deps.bossCtrl;
    this.damageSys = deps.damageSys;
    this.weapons = deps.weapons;
    this.xpSystem = deps.xpSystem;
    this.inventory = deps.inventory;
    this.questManager = deps.questManager;
    this.sceneManager = deps.sceneManager;
    this.audio = deps.audio;
    this.state = deps.state;
    this.onPlayerDeath = deps.onPlayerDeath;
  }

  public executeShadowPulseAbility(enemies: Enemy[]): void {
    const px = this.player.group.position.x;
    const pz = this.player.group.position.z;
    const surgeRank = this.state.stats.skills.magic_conduit_surge || 0;
    const novaRank = this.state.stats.skills.magic_arcane_nova || 0;
    const shrineBonus = this.state.storyFlags.shrine_attuned ? 1.2 : 1.0;

    const radius = GAME_CONFIG.PLAYER.ABILITY_RADIUS + novaRank * 1.2;
    const baseDmg = Math.round(
      (GAME_CONFIG.PLAYER.ABILITY_BASE_DAMAGE + this.weapons.getEquippedWeapon().baseDamage * 0.85) *
        (1 + surgeRank * 0.25) *
        shrineBonus
    );

    this.sceneManager.spawnShockwaveRing(px, 0, pz, 0x38bdf8, radius);
    this.sceneManager.spawnImpactParticles(px, 1.2, pz, 0x38bdf8, 18);
    this.cameraCtrl.triggerShake(0.28, 0.22);

    for (const enemy of enemies) {
      if (enemy.aiState === 'dead') continue;
      const d = distance2D(px, pz, enemy.group.position.x, enemy.group.position.z);
      if (d <= radius) {
        this.applyDamageToEnemy(enemy, baseDmg, true, 0x38bdf8);
      }
    }
  }

  public update(dt: number, enemies: Enemy[]): void {
    if (this.hitStopTimer > 0) {
      this.hitStopTimer = Math.max(0, this.hitStopTimer - dt);
      return;
    }

    const px = this.player.group.position.x;
    const pz = this.player.group.position.z;
    const pyaw = this.player.group.rotation.y;
    const playerAlive = this.state.stats.health > 0;

    // 1. Check active player melee hit window against enemies
    if (playerAlive && this.playerCombat.isAttackHitWindowActive()) {
      const isHeavy = this.playerCombat.state === 'attacking_heavy';
      const range = isHeavy ? GAME_CONFIG.COMBAT.HEAVY_RANGE : GAME_CONFIG.COMBAT.LIGHT_RANGE;
      const eqWeapon = this.weapons.getEquippedWeapon();

      for (const enemy of enemies) {
        if (enemy.aiState === 'dead') continue;
        if (this.playerCombat.hitEnemiesInCurrentSwing.has(enemy.id)) continue;

        if (HitDetection.isEnemyInMeleeArc(px, pz, pyaw, enemy, range)) {
          this.playerCombat.hitEnemiesInCurrentSwing.add(enemy.id);
          const isEliteOrBoss =
            enemy.archetype.id === 'elite_hunter' || !!enemy.archetype.isBoss;
          const { damage, isCrit } = this.weapons.computeTotalAttackDamage(isHeavy, isEliteOrBoss);
          StatusEffects.applyWeaponStatusEffects(enemy, eqWeapon.id);
          this.applyDamageToEnemy(enemy, damage, isCrit, eqWeapon.particleColor);
        }
      }
    }

    // 2. Update enemies & their attacks
    for (const enemy of enemies) {
      this.enemyAI.updateEnemy(
        enemy,
        dt,
        { x: px, y: 0, z: pz },
        playerAlive,
        (attacker, isBossAoE) => this.handleEnemyMeleeStrike(attacker, isBossAoE),
        (attacker, dirX, dirZ) => this.spawnEnemyProjectile(attacker, dirX, dirZ)
      );
    }

    // 3. Update enemy projectiles
    this.updateProjectiles(dt, px, pz, playerAlive);
  }

  private applyDamageToEnemy(enemy: Enemy, damage: number, isCrit: boolean, particleColor: number): void {
    if (enemy.aiState === 'dead') return;
    enemy.health = Math.max(0, enemy.health - damage);
    const ex = enemy.group.position.x;
    const ez = enemy.group.position.z;

    this.audio.playHitImpact(isCrit);
    this.sceneManager.spawnImpactParticles(ex, 1.2, ez, particleColor, isCrit ? 14 : 8);
    this.damageSys.spawnFloatingNumber(
      ex,
      2.1 * enemy.archetype.scale,
      ez,
      isCrit ? `${damage}!` : `${damage}`,
      isCrit ? 'crit' : 'normal'
    );

    if (isCrit) {
      this.hitStopTimer = GAME_CONFIG.COMBAT.HIT_STOP_DURATION;
      this.cameraCtrl.triggerShake(0.2, 0.14);
    }

    if (enemy.archetype.isBoss && !enemy.isPhaseTwo && enemy.health > 0 && enemy.health <= enemy.maxHealth * 0.5) {
      enemy.isPhaseTwo = true;
    }
    if (enemy.health <= 0) {
      this.handleEnemyDefeated(enemy);
    } else if (!enemy.archetype.isBoss || Math.random() < 0.25) {
      enemy.aiState = 'stagger';
      enemy.stateTimer = 0;
    }
  }

  private handleEnemyDefeated(enemy: Enemy): void {
    if (enemy.rewardGranted) return;
    enemy.rewardGranted = true;
    enemy.aiState = 'dead';
    enemy.stateTimer = 0;

    this.audio.playEnemyDeath();
    const ex = enemy.group.position.x;
    const ez = enemy.group.position.z;
    this.sceneManager.spawnImpactParticles(ex, 1.1, ez, 0xff5500, 18);

    // Grant XP, Gold, and Shards exactly once
    const xp = enemy.archetype.xpReward;
    const gold = Math.round(
      randomRange(enemy.archetype.goldReward[0], enemy.archetype.goldReward[1])
    );
    this.xpSystem.addXP(xp);
    this.inventory.addGold(gold);

    let shardText = '';
    if (Math.random() <= enemy.archetype.shardDropChance) {
      const shards = enemy.archetype.isBoss ? 3 : 1;
      this.inventory.addCorruptedShards(shards);
      shardText = ` +${shards}💎`;
    }

    this.damageSys.spawnFloatingNumber(ex, 2.4, ez, `+${xp} XP  +${gold}g${shardText}`, 'xp');

    // Track defeated enemy & update quest progress
    if (!enemy.archetype.isBoss) {
      this.state.defeatedEnemies.add(enemy.id);
      this.questManager.recordObjectiveProgress('defeat', enemy.archetype.id, 1);
    } else {
      this.bossCtrl.handleBossDefeat();
    }
  }

  private handleEnemyMeleeStrike(enemy: Enemy, isBossAoE: boolean): void {
    const px = this.player.group.position.x;
    const pz = this.player.group.position.z;
    const ex = enemy.group.position.x;
    const ez = enemy.group.position.z;
    const dist = distance2D(px, pz, ex, ez);

    this.audio.playEnemyAttack();

    const effectiveRange = isBossAoE
      ? enemy.archetype.attackRange * 1.55
      : enemy.archetype.attackRange + 0.55;

    if (isBossAoE) {
      this.sceneManager.spawnShockwaveRing(ex, 0, ez, 0xff3300, effectiveRange);
      this.cameraCtrl.triggerShake(0.32, 0.25);
    }

    if (dist <= effectiveRange) {
      const rawDmg = isBossAoE ? Math.round(enemy.archetype.damage * 1.35) : enemy.archetype.damage;
      this.inflictDamageOnPlayer(rawDmg);
    }
  }

  private spawnEnemyProjectile(enemy: Enemy, dirX: number, dirZ: number): void {
    const ex = enemy.group.position.x;
    const ez = enemy.group.position.z;
    const geom = new THREE.SphereGeometry(0.26, 6, 6);
    const mat = new THREE.MeshBasicMaterial({
      color: enemy.archetype.isBoss ? 0xff4500 : 0xc084fc
    });
    const mesh = new THREE.Mesh(geom, mat);
    mesh.position.set(ex, 1.35, ez);
    this.sceneManager.scene.add(mesh);

    const speed = enemy.archetype.isBoss ? 11.5 : 9.5;
    this.projectiles.push({
      x: ex,
      y: 1.35,
      z: ez,
      vx: dirX * speed,
      vz: dirZ * speed,
      damage: Math.round(enemy.archetype.damage * 0.85),
      life: 0,
      mesh
    });
    this.audio.playEnemyAttack();
  }

  private updateProjectiles(dt: number, px: number, pz: number, playerAlive: boolean): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life += dt;
      p.x += p.vx * dt;
      p.z += p.vz * dt;
      p.mesh.position.set(p.x, p.y, p.z);

      if (p.life >= 3.2) {
        this.sceneManager.scene.remove(p.mesh);
        this.projectiles.splice(i, 1);
        continue;
      }

      if (playerAlive && distance2D(p.x, p.z, px, pz) <= 0.78) {
        this.inflictDamageOnPlayer(p.damage);
        this.sceneManager.scene.remove(p.mesh);
        this.projectiles.splice(i, 1);
      }
    }
  }

  private inflictDamageOnPlayer(rawDamage: number): void {
    const isBlocking = this.playerCombat.state === 'blocking';
    const res = this.playerStats.takeDamage(rawDamage, isBlocking);
    if (res.actualDamage <= 0) return;

    const px = this.player.group.position.x;
    const pz = this.player.group.position.z;
    this.sceneManager.spawnImpactParticles(
      px,
      1.2,
      pz,
      res.blocked ? 0x38bdf8 : 0xef4444,
      res.blocked ? 6 : 10
    );
    this.damageSys.spawnFloatingNumber(
      px,
      2.1,
      pz,
      res.blocked ? `-${res.actualDamage} (Blocked)` : `-${res.actualDamage}`,
      'player_hit'
    );
    this.cameraCtrl.triggerShake(0.22, 0.16);

    if (res.died) {
      this.playerCombat.state = 'dead';
      this.playerCombat.stateTimer = 0;
      this.onPlayerDeath();
    } else if (!res.blocked) {
      this.playerCombat.state = 'staggered';
      this.playerCombat.stateTimer = 0;
    }
  }
}
