(function() {
  const __modules = {};
  const __cache = {};
  __modules["audio/AudioManager"] = function(module, exports, require) {
"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.AudioManager = void 0;
class AudioManager {
  ctx = null;
  ambientGain = null;
  ambientRunning = false;
  constructor(state) {
    this.state = state;
  }
  initOnUserGesture() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.startAmbientDrone();
      }
    } catch {
      // Graceful fallback if audio is blocked or unsupported
    }
  }
  getEffectiveVolume(type) {
    if (this.state.settings.muted) return 0;
    const channel = type === 'sfx' ? this.state.settings.sfxVolume : this.state.settings.musicVolume;
    return Math.max(0, Math.min(1, this.state.settings.masterVolume * channel));
  }
  updateSettings() {
    if (this.ambientGain && this.ctx) {
      const vol = this.getEffectiveVolume('music') * 0.06;
      this.ambientGain.gain.setTargetAtTime(vol, this.ctx.currentTime, 0.1);
    }
  }
  startAmbientDrone() {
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
  playTone(freqStart, freqEnd, duration, type = 'triangle', gainLevel = 0.2) {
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
  playSwordSwing(heavy = false) {
    this.playTone(heavy ? 240 : 360, heavy ? 75 : 110, heavy ? 0.22 : 0.14, 'sawtooth', 0.16);
  }
  playHitImpact(crit = false) {
    this.playTone(crit ? 520 : 190, 48, crit ? 0.24 : 0.15, 'square', crit ? 0.28 : 0.2);
  }
  playDodge() {
    this.playTone(280, 120, 0.16, 'sine', 0.14);
  }
  playShadowPulse() {
    this.playTone(440, 88, 0.45, 'sawtooth', 0.26);
    setTimeout(() => this.playTone(660, 220, 0.35, 'triangle', 0.2), 60);
  }
  playEnemyAttack() {
    this.playTone(160, 65, 0.2, 'sawtooth', 0.18);
  }
  playEnemyDeath() {
    this.playTone(145, 38, 0.38, 'sawtooth', 0.22);
  }
  playLootPickup() {
    this.playTone(523.25, 783.99, 0.18, 'sine', 0.18);
  }
  playPotionHeal() {
    this.playTone(392, 587.33, 0.28, 'sine', 0.2);
  }
  playWeaponUpgrade() {
    this.playTone(440, 880, 0.25, 'triangle', 0.25);
    setTimeout(() => this.playTone(587.33, 1174.66, 0.3, 'sine', 0.22), 110);
  }
  playLevelUp() {
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((n, i) => {
      setTimeout(() => this.playTone(n, n * 1.02, 0.25, 'triangle', 0.22), i * 90);
    });
  }
  playQuestComplete() {
    const notes = [392, 493.88, 587.33, 783.99];
    notes.forEach((n, i) => {
      setTimeout(() => this.playTone(n, n, 0.28, 'sine', 0.2), i * 100);
    });
  }
  playBossIntro() {
    this.playTone(92, 45, 0.9, 'sawtooth', 0.32);
  }
  playUIClick() {
    this.playTone(620, 480, 0.06, 'sine', 0.1);
  }
}
exports.AudioManager = AudioManager;
  };
  __modules["combat/CombatSystem"] = function(module, exports, require) {
"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.CombatSystem = void 0;
var _three = _interopRequireDefault(require("../vendor/three"));
var _HitDetection = require("./HitDetection");
var _StatusEffects = require("./StatusEffects");
var _GameConfig = require("../game/GameConfig");
var _math = require("../utils/math");
function _interopRequireDefault(obj) { return obj && obj.__esModule ? obj : { default: obj }; }
class CombatSystem {
  hitStopTimer = 0;
  projectiles = [];
  constructor(deps) {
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
  executeShadowPulseAbility(enemies) {
    const px = this.player.group.position.x;
    const pz = this.player.group.position.z;
    const surgeRank = this.state.stats.skills.magic_conduit_surge || 0;
    const novaRank = this.state.stats.skills.magic_arcane_nova || 0;
    const shrineBonus = this.state.storyFlags.shrine_attuned ? 1.2 : 1.0;
    const radius = _GameConfig.GAME_CONFIG.PLAYER.ABILITY_RADIUS + novaRank * 1.2;
    const baseDmg = Math.round((_GameConfig.GAME_CONFIG.PLAYER.ABILITY_BASE_DAMAGE + this.weapons.getEquippedWeapon().baseDamage * 0.85) * (1 + surgeRank * 0.25) * shrineBonus);
    this.sceneManager.spawnShockwaveRing(px, 0, pz, 0x38bdf8, radius);
    this.sceneManager.spawnImpactParticles(px, 1.2, pz, 0x38bdf8, 18);
    this.cameraCtrl.triggerShake(0.28, 0.22);
    for (const enemy of enemies) {
      if (enemy.aiState === 'dead') continue;
      const d = (0, _math.distance2D)(px, pz, enemy.group.position.x, enemy.group.position.z);
      if (d <= radius) {
        this.applyDamageToEnemy(enemy, baseDmg, true, 0x38bdf8);
      }
    }
  }
  update(dt, enemies) {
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
      const range = isHeavy ? _GameConfig.GAME_CONFIG.COMBAT.HEAVY_RANGE : _GameConfig.GAME_CONFIG.COMBAT.LIGHT_RANGE;
      const eqWeapon = this.weapons.getEquippedWeapon();
      for (const enemy of enemies) {
        if (enemy.aiState === 'dead') continue;
        if (this.playerCombat.hitEnemiesInCurrentSwing.has(enemy.id)) continue;
        if (_HitDetection.HitDetection.isEnemyInMeleeArc(px, pz, pyaw, enemy, range)) {
          this.playerCombat.hitEnemiesInCurrentSwing.add(enemy.id);
          const isEliteOrBoss = enemy.archetype.id === 'elite_hunter' || !!enemy.archetype.isBoss;
          const {
            damage,
            isCrit
          } = this.weapons.computeTotalAttackDamage(isHeavy, isEliteOrBoss);
          _StatusEffects.StatusEffects.applyWeaponStatusEffects(enemy, eqWeapon.id);
          this.applyDamageToEnemy(enemy, damage, isCrit, eqWeapon.particleColor);
        }
      }
    }

    // 2. Update enemies & their attacks
    for (const enemy of enemies) {
      this.enemyAI.updateEnemy(enemy, dt, {
        x: px,
        y: 0,
        z: pz
      }, playerAlive, (attacker, isBossAoE) => this.handleEnemyMeleeStrike(attacker, isBossAoE), (attacker, dirX, dirZ) => this.spawnEnemyProjectile(attacker, dirX, dirZ));
    }

    // 3. Update enemy projectiles
    this.updateProjectiles(dt, px, pz, playerAlive);
  }
  applyDamageToEnemy(enemy, damage, isCrit, particleColor) {
    if (enemy.aiState === 'dead') return;
    enemy.health = Math.max(0, enemy.health - damage);
    const ex = enemy.group.position.x;
    const ez = enemy.group.position.z;
    this.audio.playHitImpact(isCrit);
    this.sceneManager.spawnImpactParticles(ex, 1.2, ez, particleColor, isCrit ? 14 : 8);
    this.damageSys.spawnFloatingNumber(ex, 2.1 * enemy.archetype.scale, ez, isCrit ? `${damage}!` : `${damage}`, isCrit ? 'crit' : 'normal');
    if (isCrit) {
      this.hitStopTimer = _GameConfig.GAME_CONFIG.COMBAT.HIT_STOP_DURATION;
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
  handleEnemyDefeated(enemy) {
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
    const gold = Math.round((0, _math.randomRange)(enemy.archetype.goldReward[0], enemy.archetype.goldReward[1]));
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
  handleEnemyMeleeStrike(enemy, isBossAoE) {
    const px = this.player.group.position.x;
    const pz = this.player.group.position.z;
    const ex = enemy.group.position.x;
    const ez = enemy.group.position.z;
    const dist = (0, _math.distance2D)(px, pz, ex, ez);
    this.audio.playEnemyAttack();
    const effectiveRange = isBossAoE ? enemy.archetype.attackRange * 1.55 : enemy.archetype.attackRange + 0.55;
    if (isBossAoE) {
      this.sceneManager.spawnShockwaveRing(ex, 0, ez, 0xff3300, effectiveRange);
      this.cameraCtrl.triggerShake(0.32, 0.25);
    }
    if (dist <= effectiveRange) {
      const rawDmg = isBossAoE ? Math.round(enemy.archetype.damage * 1.35) : enemy.archetype.damage;
      this.inflictDamageOnPlayer(rawDmg);
    }
  }
  spawnEnemyProjectile(enemy, dirX, dirZ) {
    const ex = enemy.group.position.x;
    const ez = enemy.group.position.z;
    const geom = new _three.default.SphereGeometry(0.26, 6, 6);
    const mat = new _three.default.MeshBasicMaterial({
      color: enemy.archetype.isBoss ? 0xff4500 : 0xc084fc
    });
    const mesh = new _three.default.Mesh(geom, mat);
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
  updateProjectiles(dt, px, pz, playerAlive) {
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
      if (playerAlive && (0, _math.distance2D)(p.x, p.z, px, pz) <= 0.78) {
        this.inflictDamageOnPlayer(p.damage);
        this.sceneManager.scene.remove(p.mesh);
        this.projectiles.splice(i, 1);
      }
    }
  }
  inflictDamageOnPlayer(rawDamage) {
    const isBlocking = this.playerCombat.state === 'blocking';
    const res = this.playerStats.takeDamage(rawDamage, isBlocking);
    if (res.actualDamage <= 0) return;
    const px = this.player.group.position.x;
    const pz = this.player.group.position.z;
    this.sceneManager.spawnImpactParticles(px, 1.2, pz, res.blocked ? 0x38bdf8 : 0xef4444, res.blocked ? 6 : 10);
    this.damageSys.spawnFloatingNumber(px, 2.1, pz, res.blocked ? `-${res.actualDamage} (Blocked)` : `-${res.actualDamage}`, 'player_hit');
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
exports.CombatSystem = CombatSystem;
  };
  __modules["combat/DamageSystem"] = function(module, exports, require) {
"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.DamageSystem = void 0;
var _three = _interopRequireDefault(require("../vendor/three"));
function _interopRequireDefault(obj) { return obj && obj.__esModule ? obj : { default: obj }; }
class DamageSystem {
  constructor(container, camera) {
    this.container = container;
    this.camera = camera;
  }
  spawnFloatingNumber(worldX, worldY, worldZ, text, kind = 'normal') {
    if (typeof document === 'undefined') return;
    const screen = this.projectToScreen(worldX, worldY, worldZ);
    if (!screen.visible) return;
    const el = document.createElement('div');
    el.className = `floating-dmg floating-${kind}`;
    el.textContent = text;
    el.style.left = `${Math.round(screen.x + (Math.random() - 0.5) * 28)}px`;
    el.style.top = `${Math.round(screen.y)}px`;
    this.container.appendChild(el);
    setTimeout(() => {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 950);
  }
  projectToScreen(wx, wy, wz) {
    const W = window.innerWidth || 1280;
    const H = window.innerHeight || 720;
    const camPos = this.camera.position;
    const lookTarget = this.camera._lookTarget || new _three.default.Vector3(camPos.x - Math.sin(this.camera.rotation.y) * Math.cos(this.camera.rotation.x), camPos.y + Math.sin(this.camera.rotation.x), camPos.z - Math.cos(this.camera.rotation.y) * Math.cos(this.camera.rotation.x));
    const forward = new _three.default.Vector3().subVectors(lookTarget, camPos).normalize();
    const right = new _three.default.Vector3().crossVectors(forward, new _three.default.Vector3(0, 1, 0)).normalize();
    const up = new _three.default.Vector3().crossVectors(right, forward).normalize();
    const dx = wx - camPos.x;
    const dy = wy - camPos.y;
    const dz = wz - camPos.z;
    const vz = dx * forward.x + dy * forward.y + dz * forward.z;
    if (vz <= 0.2) return {
      x: 0,
      y: 0,
      visible: false
    };
    const vx = dx * right.x + dy * right.y + dz * right.z;
    const vy = dx * up.x + dy * up.y + dz * up.z;
    const fovRad = (this.camera.fov || 60) * Math.PI / 180;
    const focal = H * 0.5 / Math.tan(fovRad * 0.5);
    return {
      x: W * 0.5 + vx / vz * focal,
      y: H * 0.5 - vy / vz * focal,
      visible: true
    };
  }
}
exports.DamageSystem = DamageSystem;
  };
  __modules["combat/HitDetection"] = function(module, exports, require) {
"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.HitDetection = void 0;
var _math = require("../utils/math");
class HitDetection {
  /**
   * Checks if an enemy is within the player's melee attack cone and range.
   */
  static isEnemyInMeleeArc(playerX, playerZ, playerYaw, enemy, attackRange, maxHalfAngleRad = 1.25) {
    if (enemy.aiState === 'dead') return false;
    const ex = enemy.group.position.x;
    const ez = enemy.group.position.z;
    const dist = (0, _math.distance2D)(playerX, playerZ, ex, ez);
    const enemyRadius = 0.65 * enemy.archetype.scale;
    if (dist > attackRange + enemyRadius) return false;

    // Facing check
    const dx = ex - playerX;
    const dz = ez - playerZ;
    const angleToEnemy = Math.atan2(-dx, -dz);
    const angleDiff = Math.abs((0, _math.normalizeAngle)(angleToEnemy - playerYaw));
    return angleDiff <= maxHalfAngleRad || dist < 1.35;
  }
}
exports.HitDetection = HitDetection;
  };
  __modules["combat/StatusEffects"] = function(module, exports, require) {
"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.StatusEffects = void 0;
class StatusEffects {
  static applyWeaponStatusEffects(enemy, weaponId) {
    if (weaponId === 'embersteel_sword') {
      enemy.burnTimer = 3.0;
    } else if (weaponId === 'frostfang_blade' && Math.random() < 0.35) {
      enemy.slowTimer = 3.0;
    }
  }
}
exports.StatusEffects = StatusEffects;
  };
  __modules["data/chapters"] = function(module, exports, require) {
"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.CHAPTERS_DATA = void 0;
const CHAPTERS_DATA = [{
  id: 1,
  title: 'Chapter 1: Ashes of Eldoria',
  subtitle: 'Oakhaven Ruins & The Northern Sanctum',
  settingDescription: 'A smoldering border village at the edge of the dark forest where corrupted soldiers hunt for ancient Guardian relics.',
  bossName: 'Varek, The Corrupted Captain',
  unlockedInBuild: true
}, {
  id: 2,
  title: 'Chapter 2: The Whispering Forest',
  subtitle: 'Mire of the Forgotten Shrines',
  settingDescription: 'A dense, fog-choked woodland prowled by corrupted wolves, elite hunters, and the monstrous Forest Warden.',
  bossName: 'The Forest Warden',
  unlockedInBuild: false
}, {
  id: 3,
  title: 'Chapter 3: The Fallen Fortress',
  subtitle: 'Bastion of Iron & Shadow',
  settingDescription: 'A ruined medieval stronghold of locked courtyards, catacombs, and the Eclipse King’s Dread Knight commander.',
  bossName: 'The Dread Knight',
  unlockedInBuild: false
}, {
  id: 4,
  title: 'Chapter 4: The Eclipse Citadel',
  subtitle: 'Throne of the Forbidden Sun',
  settingDescription: 'The corrupted royal castle where Kael confronts the Eclipse King in a multi-phase battle for Eldoria’s fate.',
  bossName: 'The Eclipse King',
  unlockedInBuild: false
}];
exports.CHAPTERS_DATA = CHAPTERS_DATA;
  };
  __modules["data/enemies"] = function(module, exports, require) {
"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.ENEMY_ARCHETYPES = void 0;
const ENEMY_ARCHETYPES = {
  corrupted_soldier: {
    id: 'corrupted_soldier',
    name: 'Corrupted Soldier',
    maxHealth: 75,
    damage: 14,
    moveSpeed: 3.4,
    detectRange: 15,
    attackRange: 2.3,
    telegraphDuration: 0.55,
    attackCooldown: 1.45,
    xpReward: 40,
    goldReward: [18, 28],
    shardDropChance: 0.55,
    scale: 1.0,
    primaryColor: 0x2b303c,
    secondaryColor: 0x4a1d24,
    eyeColor: 0xff3b30
  },
  shadow_wolf: {
    id: 'shadow_wolf',
    name: 'Shadow Wolf',
    maxHealth: 52,
    damage: 12,
    moveSpeed: 5.4,
    detectRange: 17,
    attackRange: 2.5,
    telegraphDuration: 0.4,
    attackCooldown: 1.15,
    xpReward: 35,
    goldReward: [14, 22],
    shardDropChance: 0.45,
    scale: 0.85,
    primaryColor: 0x171923,
    secondaryColor: 0x312e81,
    eyeColor: 0x38bdf8
  },
  elite_hunter: {
    id: 'elite_hunter',
    name: 'Eclipse Elite Hunter',
    maxHealth: 135,
    damage: 22,
    moveSpeed: 3.8,
    detectRange: 19,
    attackRange: 2.7,
    telegraphDuration: 0.65,
    attackCooldown: 1.6,
    xpReward: 80,
    goldReward: [38, 55],
    shardDropChance: 0.9,
    scale: 1.18,
    primaryColor: 0x1f2430,
    secondaryColor: 0x581c87,
    eyeColor: 0xc084fc,
    rangedProjectile: true
  },
  corrupted_captain: {
    id: 'corrupted_captain',
    name: 'Varek, The Corrupted Captain',
    maxHealth: 420,
    damage: 28,
    moveSpeed: 4.1,
    detectRange: 24,
    attackRange: 3.3,
    telegraphDuration: 0.78,
    attackCooldown: 1.7,
    xpReward: 250,
    goldReward: [150, 180],
    shardDropChance: 1.0,
    scale: 1.52,
    primaryColor: 0x27171c,
    secondaryColor: 0x7f1d1d,
    eyeColor: 0xff5500,
    isBoss: true,
    rangedProjectile: true
  }
};
exports.ENEMY_ARCHETYPES = ENEMY_ARCHETYPES;
  };
  __modules["data/items"] = function(module, exports, require) {
"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.ITEMS_DATA = void 0;
const ITEMS_DATA = {
  crimson_elixir: {
    id: 'crimson_elixir',
    name: 'Crimson Elixir',
    description: 'Alchemical draught brewed by Eldorian apothecaries. Restores 55 Health immediately.',
    category: 'consumable',
    icon: '🧪',
    healAmount: 55
  },
  corrupted_shard: {
    id: 'corrupted_shard',
    name: 'Corrupted Ember Shard',
    description: 'Crystallized fragment of the Eclipse corruption. Used at Blacksmith Forges to temper and upgrade weapons.',
    category: 'material',
    icon: '💎'
  },
  eldorian_iron: {
    id: 'eldorian_iron',
    name: 'Eldorian Iron Ingot',
    description: 'Dense, carbon-rich steel salvaged from the ruined village smithy.',
    category: 'material',
    icon: '⚒️'
  },
  ancient_sword_fragment: {
    id: 'ancient_sword_fragment',
    name: 'First Relic Fragment of Dawn',
    description: 'A resonant shard of an ancient Guardian blade recovered from Captain Varek. Pulses in harmony with Kael’s arm mark.',
    category: 'relic',
    icon: '✨'
  },
  captain_orders: {
    id: 'captain_orders',
    name: 'Sealed Orders of the Eclipse King',
    description: 'Royal parchment stamped in black wax: "Scour Oakhaven and the Whispering Shrine. Bring every Guardian relic fragment to the Citadel."',
    category: 'key_item',
    icon: '📜'
  }
};
exports.ITEMS_DATA = ITEMS_DATA;
  };
  __modules["data/quests"] = function(module, exports, require) {
"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.INITIAL_QUESTS = exports.DIALOGUE_NODES = void 0;
const INITIAL_QUESTS = [{
  id: 'q1_ashes_of_eldoria',
  title: 'Ashes of Eldoria',
  description: 'Oakhaven Village lies in smoldering ruins. Speak with Survivor Aldric near the watchfire and repel the Corrupted Soldiers.',
  chapter: 1,
  isMainQuest: true,
  giver: 'Aldric, Village Survivor',
  status: 'active',
  objectives: [{
    id: 'obj_speak_aldric',
    description: 'Speak with Survivor Aldric by the village watchfire',
    type: 'interact',
    targetId: 'npc_aldric',
    currentCount: 0,
    requiredCount: 1,
    completed: false
  }, {
    id: 'obj_defeat_patrol',
    description: 'Defeat the Corrupted Soldiers prowling the village ruins (0/3)',
    type: 'defeat',
    targetId: 'corrupted_soldier',
    currentCount: 0,
    requiredCount: 3,
    completed: false
  }],
  rewards: {
    xp: 90,
    gold: 60,
    shards: 2,
    potions: 1
  }
}, {
  id: 'q2_forged_in_embers',
  title: 'Forged in Embers',
  description: 'Aldric revealed that Captain Varek holds the northern courtyard. Temper your blade at the Ancient Forge and attune your mark at the Guardian Shrine.',
  chapter: 1,
  isMainQuest: true,
  giver: 'Aldric, Village Survivor',
  prerequisiteQuestId: 'q1_ashes_of_eldoria',
  status: 'locked',
  objectives: [{
    id: 'obj_attune_shrine',
    description: 'Commune with the Ancient Guardian Shrine to awaken your Shadow Pulse ability',
    type: 'interact',
    targetId: 'shrine_chapter1',
    currentCount: 0,
    requiredCount: 1,
    completed: false
  }, {
    id: 'obj_upgrade_weapon',
    description: 'Upgrade your weapon at the Village Blacksmith Forge',
    type: 'interact',
    targetId: 'upgrade_forge',
    currentCount: 0,
    requiredCount: 1,
    completed: false
  }],
  rewards: {
    xp: 110,
    gold: 75,
    shards: 2
  }
}, {
  id: 'q3_the_corrupted_captain',
  title: 'The Corrupted Captain',
  description: 'Confront Captain Varek inside the ruined Chapel Sanctum, claim the Embersteel Sword, and recover the First Ancient Sword Fragment.',
  chapter: 1,
  isMainQuest: true,
  giver: 'Aldric, Village Survivor',
  prerequisiteQuestId: 'q2_forged_in_embers',
  status: 'locked',
  objectives: [{
    id: 'obj_defeat_captain',
    description: 'Defeat Varek, The Corrupted Captain in the Northern Sanctum Arena',
    type: 'boss',
    targetId: 'corrupted_captain',
    currentCount: 0,
    requiredCount: 1,
    completed: false
  }, {
    id: 'obj_claim_relic',
    description: 'Examine the Whispering Forest Gate to advance your journey',
    type: 'interact',
    targetId: 'chapter1_exit_gate',
    currentCount: 0,
    requiredCount: 1,
    completed: false
  }],
  rewards: {
    xp: 300,
    gold: 200,
    shards: 3,
    weaponId: 'embersteel_sword',
    itemId: 'ancient_sword_fragment'
  }
}, {
  id: 'sq1_hidden_armory',
  title: 'Relics of the Fallen Guard (Optional)',
  description: 'Search the ruined village outskirts and forest border to recover supply chests left behind by the Royal Guard.',
  chapter: 1,
  isMainQuest: false,
  giver: 'Village Notice Board',
  status: 'active',
  objectives: [{
    id: 'obj_open_chests',
    description: 'Open Royal Guard Loot Chests in Oakhaven (0/2)',
    type: 'collect',
    targetId: 'loot_chest',
    currentCount: 0,
    requiredCount: 2,
    completed: false
  }],
  rewards: {
    xp: 85,
    gold: 80,
    shards: 2,
    armorId: 'ashwarden_plate'
  }
}, {
  id: 'sq2_packs_in_the_mist',
  title: 'Predators in the Ash (Optional)',
  description: 'Shadow Wolves drawn by the Eclipse miasma are stalking the eastern woods. Cull the pack to secure the road.',
  chapter: 1,
  isMainQuest: false,
  giver: 'Aldric, Village Survivor',
  status: 'active',
  objectives: [{
    id: 'obj_hunt_wolves',
    description: 'Slay Shadow Wolves in the Eastern Ruins (0/2)',
    type: 'defeat',
    targetId: 'shadow_wolf',
    currentCount: 0,
    requiredCount: 2,
    completed: false
  }],
  rewards: {
    xp: 95,
    gold: 70,
    potions: 2
  }
}];
exports.INITIAL_QUESTS = INITIAL_QUESTS;
const DIALOGUE_NODES = {
  aldric_intro: {
    id: 'aldric_intro',
    speaker: 'Aldric, Village Survivor',
    title: 'Former Watchman of Oakhaven',
    lines: ['Stay back—! Wait... that cloak. You’re Kael of the Royal Guard! By the Guardians, someone survived the Citadel’s fall.', 'Look at your arm—that glowing blue brand. When the Eclipse King cracked open the vault beneath the throne, a wave of black fire swept through Oakhaven. Our own garrison turned into hollow, ravenous fiends.', 'Captain Varek led the raid here himself. They weren’t just pillaging, Kael. They tore the village chapel apart searching for an Ancient Guardian Sword Fragment.'],
    choices: [{
      text: '1. "I’ll cut down Varek and reclaim the relic. Where is he entrenched?"',
      nextNodeId: 'aldric_tactical',
      choiceFlag: 'choice_vanguard'
    }, {
      text: '2. "Are you wounded? Take what rations you need—I’ll secure the perimeter first."',
      nextNodeId: 'aldric_compassion',
      actionId: 'grant_survivor_blessing',
      choiceFlag: 'choice_merciful'
    }, {
      text: '3. "Tell me more about this mark on my arm and the Eclipse King’s power."',
      nextNodeId: 'aldric_lore',
      choiceFlag: 'choice_scholar'
    }]
  },
  aldric_tactical: {
    id: 'aldric_tactical',
    speaker: 'Aldric, Village Survivor',
    title: 'Former Watchman of Oakhaven',
    lines: ['Varek holds the Northern Sanctum beyond the stone bridge. His armor is fused with corrupted ember-iron—a rusted blade won’t pierce it easily.', 'Clear the corrupted soldiers patrolling the square, attune your mark at the Guardian Shrine to the west, and use the Blacksmith Forge to temper your steel with Corrupted Shards.'],
    onCompleteAction: 'complete_aldric_intro'
  },
  aldric_compassion: {
    id: 'aldric_compassion',
    speaker: 'Aldric, Village Survivor',
    title: 'Former Watchman of Oakhaven',
    lines: ['Eldoria’s honor still lives in you, Kael. Here—take this extra Crimson Elixir and these Corrupted Shards I pried from a fallen scout.', 'Before you face Captain Varek in the Northern Sanctum, visit the Western Guardian Shrine and temper your sword at the Blacksmith Forge.'],
    onCompleteAction: 'complete_aldric_intro'
  },
  aldric_lore: {
    id: 'aldric_lore',
    speaker: 'Aldric, Village Survivor',
    title: 'Former Watchman of Oakhaven',
    lines: ['The old texts call it the Mark of the Conduit. Instead of succumbing to the Eclipse corruption, your blood absorbs its fragments and turns them into pure arcane force.', 'Touch the Guardian Shrine to the west to focus that energy into a Shadow Pulse, and use the Blacksmith Forge to bind Corrupted Shards into your blade before challenging Captain Varek.'],
    onCompleteAction: 'complete_aldric_intro'
  },
  aldric_followup: {
    id: 'aldric_followup',
    speaker: 'Aldric, Village Survivor',
    title: 'Former Watchman of Oakhaven',
    lines: ['The Blacksmith Forge is just across the square, and the Guardian Shrine glows blue on the western ridge.', 'When your blade is tempered, cross the northern archway to face Captain Varek.']
  },
  aldric_post_boss: {
    id: 'aldric_post_boss',
    speaker: 'Aldric, Village Survivor',
    title: 'Former Watchman of Oakhaven',
    lines: ['You actually felled Captain Varek! The red miasma over Oakhaven is already lifting.', 'And that relic fragment in your hand... it points toward the Whispering Forest to the north. Go, Kael—before the Eclipse King’s hunters claim the remaining shards!']
  },
  shrine_dialogue: {
    id: 'shrine_dialogue',
    speaker: 'Ancient Guardian Shrine',
    title: 'Sanctum of the First Watch',
    lines: ['As Kael places his marked hand upon the weathered runestone, a surge of azure light courses through the inscriptions.', 'The voice of an ancient Guardian echoes in his mind: "Bearer of the Conduit Mark... channel the fallen embers. Press [Q] in battle to unleash Shadow Pulse and shatter the corrupted host."'],
    onCompleteAction: 'unlock_shadow_pulse'
  },
  boss_intro_varek: {
    id: 'boss_intro_varek',
    speaker: 'Varek, The Corrupted Captain',
    title: 'Commander of the Ash Vanguard',
    lines: ['"Kael?! You should have burned with the rest of the Royal Guard in the Citadel!"', '"The Eclipse King showed me the truth beneath the world. Hand over that Conduit Mark on your arm, or I will carve it from your ashes with Embersteel!"'],
    onCompleteAction: 'start_boss_fight'
  },
  boss_defeat_varek: {
    id: 'boss_defeat_varek',
    speaker: 'Relic Discovery',
    title: 'Victory in the Northern Sanctum',
    lines: ['As Captain Varek collapses into embers, his greatsword—the Embersteel Sword—clatters onto the flagstones, cleansed of its dark tether.', 'Within his shattered breastplate lies the First Relic Fragment of the Ancient Sword, alongside sealed orders from the Eclipse King: his forces are marching into the Whispering Forest to unearth the remaining fragments.'],
    onCompleteAction: 'complete_boss_victory'
  }
};
exports.DIALOGUE_NODES = DIALOGUE_NODES;
  };
  __modules["data/weapons"] = function(module, exports, require) {
"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.WEAPONS_DATA = exports.ARMORS_DATA = void 0;
exports.calculateUpgradeCost = calculateUpgradeCost;
exports.calculateWeaponDamage = calculateWeaponDamage;
const WEAPONS_DATA = {
  rusted_sword: {
    id: 'rusted_sword',
    name: 'Rusted Royal Blade',
    description: 'A notched standard-issue broadsword carried by Kael during the fall of the Royal Guard. Reliable, though dulled by ash and blood.',
    baseDamage: 18,
    attackSpeedModifier: 1.0,
    critChanceModifier: 0.05,
    specialEffect: 'Standard physical strikes',
    particleColor: 0x9fb4c7,
    bladeColor: 0x7c858e,
    emissiveColor: 0x111822,
    upgradeLevel: 1,
    maxUpgradeLevel: 5,
    baseUpgradeGold: 45,
    baseUpgradeShards: 1,
    unlockCondition: 'Starting Weapon',
    chapterUnlocked: 1
  },
  embersteel_sword: {
    id: 'embersteel_sword',
    name: 'Embersteel Sword',
    description: 'Forged in the undying heart-coals of Eldoria. Sears corrupted flesh with lingering orange ember bursts on every strike.',
    baseDamage: 32,
    attackSpeedModifier: 1.12,
    critChanceModifier: 0.12,
    specialEffect: 'Ignites enemies with searing orange embers (+20% bonus burn damage)',
    particleColor: 0xff6b1a,
    bladeColor: 0xd96b27,
    emissiveColor: 0xff4500,
    upgradeLevel: 1,
    maxUpgradeLevel: 5,
    baseUpgradeGold: 75,
    baseUpgradeShards: 2,
    unlockCondition: 'Defeat the Corrupted Captain in Chapter 1',
    chapterUnlocked: 1
  },
  frostfang_blade: {
    id: 'frostfang_blade',
    name: 'Frostfang Blade',
    description: 'Crystalline greatsword tempered in the Whispering Forest shrines. Chills targets and slows their movement.',
    baseDamage: 46,
    attackSpeedModifier: 1.08,
    critChanceModifier: 0.15,
    specialEffect: '35% chance to Inflict Frostbite Slow for 3s',
    particleColor: 0x38bdf8,
    bladeColor: 0x7dd3fc,
    emissiveColor: 0x0284c7,
    upgradeLevel: 1,
    maxUpgradeLevel: 5,
    baseUpgradeGold: 120,
    baseUpgradeShards: 3,
    unlockCondition: 'Unlocked in Chapter 2: The Whispering Forest',
    chapterUnlocked: 2
  },
  shadowblade: {
    id: 'shadowblade',
    name: 'Shadowblade',
    description: 'Wrought from abyssal ore inside the Fallen Fortress. Leaves a dark rift trail and deals +25% bonus damage to Elite & Boss foes.',
    baseDamage: 64,
    attackSpeedModifier: 1.18,
    critChanceModifier: 0.20,
    specialEffect: '+25% Bonus Damage against Elite & Boss enemies',
    particleColor: 0xa855f7,
    bladeColor: 0x4c1d95,
    emissiveColor: 0x7e22ce,
    upgradeLevel: 1,
    maxUpgradeLevel: 5,
    baseUpgradeGold: 180,
    baseUpgradeShards: 4,
    unlockCondition: 'Defeat the Dread Knight in Chapter 3',
    chapterUnlocked: 3
  },
  eclipse_edge: {
    id: 'eclipse_edge',
    name: 'Eclipse Edge',
    description: 'The reforged relic of the Ancient Guardians. Channels both solar fire and abyssal rift energy into devastating shockwaves.',
    baseDamage: 90,
    attackSpeedModifier: 1.25,
    critChanceModifier: 0.28,
    specialEffect: 'Unleashes Eclipse Rift waves on combo finishers',
    particleColor: 0x3b82f6,
    bladeColor: 0xe2e8f0,
    emissiveColor: 0x2563eb,
    upgradeLevel: 1,
    maxUpgradeLevel: 5,
    baseUpgradeGold: 260,
    baseUpgradeShards: 6,
    unlockCondition: 'Reforge all Relic Fragments in Chapter 4',
    chapterUnlocked: 4
  }
};
exports.WEAPONS_DATA = WEAPONS_DATA;
const ARMORS_DATA = {
  worn_guard_armor: {
    id: 'worn_guard_armor',
    name: 'Worn Royal Guard Cuirass',
    description: 'Weathered steel breastplate and dark leather pauldrons bearing the scorched crest of Eldoria.',
    defenseBonus: 6,
    maxHealthBonus: 0,
    staminaRegenBonus: 0
  },
  ashwarden_plate: {
    id: 'ashwarden_plate',
    name: 'Ashwarden Vanguard Plate',
    description: 'Reinforced brigandine lined with rune-treated leather discovered in the village armory cache.',
    defenseBonus: 14,
    maxHealthBonus: 35,
    staminaRegenBonus: 3
  },
  shadowstalker_mail: {
    id: 'shadowstalker_mail',
    name: 'Shadowstalker Runemail',
    description: 'Lightweight dark alloy mail woven with shadow-warding sigils.',
    defenseBonus: 22,
    maxHealthBonus: 65,
    staminaRegenBonus: 7
  }
};
exports.ARMORS_DATA = ARMORS_DATA;
function calculateWeaponDamage(weaponId, upgradeLevel) {
  const base = WEAPONS_DATA[weaponId].baseDamage;
  // Each upgrade level increases weapon damage by +22%
  return Math.round(base * (1 + (upgradeLevel - 1) * 0.22));
}
function calculateUpgradeCost(weaponId, currentLevel) {
  const w = WEAPONS_DATA[weaponId];
  return {
    gold: Math.round(w.baseUpgradeGold * Math.pow(1.55, currentLevel - 1)),
    shards: w.baseUpgradeShards + (currentLevel - 1)
  };
}
  };
  __modules["enemies/BossController"] = function(module, exports, require) {
"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.BossController = void 0;
var _math = require("../utils/math");
class BossController {
  boss = null;
  introTriggered = false;
  phaseTwoAnnounced = false;
  constructor(state, dialogue, environment, lighting, audio, onToast) {
    this.state = state;
    this.dialogue = dialogue;
    this.environment = environment;
    this.lighting = lighting;
    this.audio = audio;
    this.onToast = onToast;
  }
  setBossEntity(boss) {
    this.boss = boss;
    this.introTriggered = this.state.bossDefeated;
    this.phaseTwoAnnounced = false;
  }
  update(playerPos) {
    if (!this.boss || this.state.bossDefeated || this.boss.aiState === 'dead') {
      return;
    }
    const distToBoss = (0, _math.distance2D)(playerPos.x, playerPos.z, this.boss.group.position.x, this.boss.group.position.z);

    // Trigger Boss Introduction when player steps into the Northern Sanctum Arena (z < -39)
    if (!this.introTriggered && playerPos.z < -39 && distToBoss < 24) {
      this.introTriggered = true;
      this.audio.playBossIntro();
      this.environment.setBossArenaLocked(true);
      this.dialogue.startDialogue('boss_intro_varek');
    }

    // Phase 2 transition feedback at 50% HP
    if (this.boss.isPhaseTwo && !this.phaseTwoAnnounced) {
      this.phaseTwoAnnounced = true;
      this.lighting.setBossPhaseTwoAtmosphere(true);
      this.audio.playBossIntro();
      this.onToast('PHASE II: EMBERLORD AWAKENING', 'Captain Varek channels the Forbidden Sun — Watch out for Ember Nova shockwaves!');
    }
  }
  handleBossDefeat() {
    if (this.state.bossDefeated) return;
    this.state.bossDefeated = true;
    this.state.bossEncounterActive = false;
    this.environment.setBossArenaLocked(false);
    this.lighting.setVictoryAtmosphere();
    this.dialogue.startDialogue('boss_defeat_varek');
  }
}
exports.BossController = BossController;
  };
  __modules["enemies/Enemy"] = function(module, exports, require) {
"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.Enemy = void 0;
var _three = _interopRequireDefault(require("../vendor/three"));
var _enemies = require("../data/enemies");
function _interopRequireDefault(obj) { return obj && obj.__esModule ? obj : { default: obj }; }
class Enemy {
  aiState = 'idle';
  stateTimer = 0;
  cooldownTimer = 0;
  rewardGranted = false;
  isPhaseTwo = false;
  hasTriggeredAttackHit = false;
  slowTimer = 0;
  burnTimer = 0;
  animTime = Math.random() * 10;
  constructor(id, archetypeId, x, z, scene) {
    this.id = id;
    this.archetype = _enemies.ENEMY_ARCHETYPES[archetypeId];
    this.spawnPos = {
      x,
      z
    };
    this.maxHealth = this.archetype.maxHealth;
    this.health = this.maxHealth;
    this.group = new _three.default.Group();
    this.group.position.set(x, 0, z);
    this.buildMesh();
    scene.add(this.group);
  }
  buildMesh() {
    const s = this.archetype.scale;
    const primaryMat = new _three.default.MeshStandardMaterial({
      color: this.archetype.primaryColor,
      roughness: 0.65,
      metalness: 0.35
    });
    const secondaryMat = new _three.default.MeshStandardMaterial({
      color: this.archetype.secondaryColor,
      roughness: 0.55
    });
    const eyeMat = new _three.default.MeshBasicMaterial({
      color: this.archetype.eyeColor
    });
    if (this.archetype.id === 'shadow_wolf') {
      // Quadruped Shadow Wolf silhouette
      this.bodyMesh = new _three.default.Mesh(new _three.default.BoxGeometry(0.65 * s, 0.55 * s, 1.35 * s), primaryMat);
      this.bodyMesh.position.set(0, 0.62 * s, 0);
      this.group.add(this.bodyMesh);
      const head = new _three.default.Mesh(new _three.default.BoxGeometry(0.48 * s, 0.45 * s, 0.58 * s), secondaryMat);
      head.position.set(0, 0.88 * s, -0.72 * s);
      this.group.add(head);
      const eyes = new _three.default.Mesh(new _three.default.BoxGeometry(0.36 * s, 0.1 * s, 0.1 * s), eyeMat);
      eyes.position.set(0, 0.94 * s, -1.02 * s);
      this.group.add(eyes);
      this.leftArm = new _three.default.Mesh(new _three.default.BoxGeometry(0.18 * s, 0.55 * s, 0.18 * s), primaryMat);
      this.leftArm.position.set(-0.22 * s, 0.28 * s, -0.42 * s);
      this.group.add(this.leftArm);
      this.rightArm = new _three.default.Mesh(new _three.default.BoxGeometry(0.18 * s, 0.55 * s, 0.18 * s), primaryMat);
      this.rightArm.position.set(0.22 * s, 0.28 * s, -0.42 * s);
      this.group.add(this.rightArm);
    } else {
      // Humanoid Soldier / Elite Hunter / Boss Captain
      this.bodyMesh = new _three.default.Mesh(new _three.default.BoxGeometry(0.74 * s, 1.05 * s, 0.46 * s), primaryMat);
      this.bodyMesh.position.set(0, 1.12 * s, 0);
      this.group.add(this.bodyMesh);
      const pauldrons = new _three.default.Mesh(new _three.default.BoxGeometry(1.15 * s, 0.28 * s, 0.54 * s), secondaryMat);
      pauldrons.position.set(0, 1.56 * s, 0);
      this.group.add(pauldrons);
      const helm = new _three.default.Mesh(new _three.default.BoxGeometry(0.44 * s, 0.46 * s, 0.44 * s), secondaryMat);
      helm.position.set(0, 1.92 * s, 0);
      this.group.add(helm);
      const visor = new _three.default.Mesh(new _three.default.BoxGeometry(0.34 * s, 0.1 * s, 0.12 * s), eyeMat);
      visor.position.set(0, 1.92 * s, -0.22 * s);
      this.group.add(visor);
      if (this.archetype.isBoss) {
        // Boss horns & glowing ember crest
        const leftHorn = new _three.default.Mesh(new _three.default.ConeGeometry(0.12 * s, 0.55 * s, 5), eyeMat);
        leftHorn.position.set(-0.26 * s, 2.28 * s, 0);
        this.group.add(leftHorn);
        const rightHorn = new _three.default.Mesh(new _three.default.ConeGeometry(0.12 * s, 0.55 * s, 5), eyeMat);
        rightHorn.position.set(0.26 * s, 2.28 * s, 0);
        this.group.add(rightHorn);
      }
      this.leftArm = new _three.default.Mesh(new _three.default.BoxGeometry(0.24 * s, 0.72 * s, 0.24 * s), primaryMat);
      this.leftArm.position.set(-0.52 * s, 1.18 * s, 0);
      this.group.add(this.leftArm);
      this.rightArm = new _three.default.Group();
      this.rightArm.position.set(0.52 * s, 1.38 * s, 0);
      const rArmMesh = new _three.default.Mesh(new _three.default.BoxGeometry(0.24 * s, 0.72 * s, 0.24 * s), primaryMat);
      rArmMesh.position.y = -0.28 * s;
      this.rightArm.add(rArmMesh);
      const weaponMat = new _three.default.MeshStandardMaterial({
        color: this.archetype.isBoss ? 0xff5500 : 0x64748b,
        emissive: this.archetype.isBoss ? 0xdc2626 : 0x111827,
        emissiveIntensity: 0.7
      });
      const blade = new _three.default.Mesh(new _three.default.BoxGeometry(0.12 * s, 0.16 * s, 1.45 * s), weaponMat);
      blade.position.set(0, -0.58 * s, -0.82 * s);
      this.rightArm.add(blade);
      this.group.add(this.rightArm);
    }

    // Telegraph Ground Warning Ring (shown before dangerous attacks)
    const teleGeom = new _three.default.RingGeometry(0.35, this.archetype.attackRange * 0.88, 14);
    const teleMat = new _three.default.MeshBasicMaterial({
      color: 0xff2a2a,
      side: _three.default.DoubleSide,
      transparent: true,
      opacity: 0.65
    });
    this.telegraphRing = new _three.default.Mesh(teleGeom, teleMat);
    this.telegraphRing.rotation.x = -Math.PI * 0.5;
    this.telegraphRing.position.y = 0.08;
    this.telegraphRing.visible = false;
    this.group.add(this.telegraphRing);
    if (this.archetype.isBoss) {
      const auraGeom = new _three.default.RingGeometry(1.4, 1.85, 16);
      const auraMat = new _three.default.MeshBasicMaterial({
        color: 0xff5500,
        side: _three.default.DoubleSide,
        transparent: true,
        opacity: 0.55
      });
      this.bossAuraRing = new _three.default.Mesh(auraGeom, auraMat);
      this.bossAuraRing.rotation.x = -Math.PI * 0.5;
      this.bossAuraRing.position.y = 0.06;
      this.group.add(this.bossAuraRing);
    }
  }
  setTelegraphVisible(visible, scale = 1.0) {
    if (this.telegraphRing) {
      this.telegraphRing.visible = visible;
      this.telegraphRing.scale.set(scale, scale, 1);
    }
  }
  updateVisuals(dt) {
    this.animTime += dt;
    if (this.slowTimer > 0) this.slowTimer = Math.max(0, this.slowTimer - dt);
    if (this.burnTimer > 0) this.burnTimer = Math.max(0, this.burnTimer - dt);
    if (this.aiState === 'dead') {
      this.group.rotation.x = -Math.PI * 0.48;
      this.group.position.y = 0.2;
      this.setTelegraphVisible(false);
      return;
    }
    this.group.rotation.x = 0;
    this.group.position.y = 0;
    if (this.aiState === 'approach') {
      const w = Math.sin(this.animTime * 9.0) * 0.45;
      if (this.leftArm) this.leftArm.rotation.x = w;
      if (this.rightArm) this.rightArm.rotation.x = -w * 0.6;
    } else if (this.aiState === 'telegraph') {
      if (this.rightArm) {
        this.rightArm.rotation.x = -1.35;
      }
      const pulse = 0.85 + Math.sin(this.animTime * 18) * 0.15;
      this.setTelegraphVisible(true, pulse);
    } else if (this.aiState === 'attack') {
      if (this.rightArm) {
        this.rightArm.rotation.x = 0.85;
      }
      this.setTelegraphVisible(false);
    } else {
      if (this.rightArm) this.rightArm.rotation.x = 0.15;
      this.setTelegraphVisible(false);
    }
    if (this.bossAuraRing) {
      this.bossAuraRing.rotation.z += dt * (this.isPhaseTwo ? 3.2 : 1.2);
    }
  }
}
exports.Enemy = Enemy;
  };
  __modules["enemies/EnemyAI"] = function(module, exports, require) {
"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.EnemyAI = void 0;
var _math = require("../utils/math");
class EnemyAI {
  constructor(collision) {
    this.collision = collision;
  }
  updateEnemy(enemy, dt, playerPos, playerAlive, onMeleeStrike, onSpawnProjectile) {
    enemy.updateVisuals(dt);
    if (enemy.aiState === 'dead') return;
    if (enemy.cooldownTimer > 0) {
      enemy.cooldownTimer = Math.max(0, enemy.cooldownTimer - dt);
    }
    if (!playerAlive) {
      enemy.aiState = 'idle';
      return;
    }
    const ex = enemy.group.position.x;
    const ez = enemy.group.position.z;
    const dist = (0, _math.distance2D)(ex, ez, playerPos.x, playerPos.z);
    const dx = playerPos.x - ex;
    const dz = playerPos.z - ez;
    const targetYaw = Math.atan2(-dx, -dz);

    // Boss phase transition at 50% HP
    if (enemy.archetype.isBoss && !enemy.isPhaseTwo && enemy.health <= enemy.maxHealth * 0.5) {
      enemy.isPhaseTwo = true;
    }
    enemy.stateTimer += dt;
    switch (enemy.aiState) {
      case 'idle':
        {
          if (dist <= enemy.archetype.detectRange) {
            enemy.aiState = 'detect';
            enemy.stateTimer = 0;
          }
          break;
        }
      case 'detect':
        {
          enemy.group.rotation.y = (0, _math.dampAngle)(enemy.group.rotation.y, targetYaw, 10, dt);
          if (enemy.stateTimer >= 0.2) {
            enemy.aiState = 'approach';
            enemy.stateTimer = 0;
          }
          break;
        }
      case 'approach':
        {
          if (dist > enemy.archetype.detectRange * 1.6 && !enemy.archetype.isBoss) {
            enemy.aiState = 'idle';
            break;
          }
          enemy.group.rotation.y = (0, _math.dampAngle)(enemy.group.rotation.y, targetYaw, 10, dt);

          // Ranged projectile option for Elite Hunter & Boss when at medium distance
          if (enemy.archetype.rangedProjectile && enemy.cooldownTimer <= 0 && dist > enemy.archetype.attackRange * 1.4 && dist < 13.5 && Math.random() < dt * 1.1) {
            enemy.aiState = 'telegraph';
            enemy.stateTimer = 0;
            enemy.hasTriggeredAttackHit = false;
            enemy._queuedRanged = true;
            break;
          }
          if (dist <= enemy.archetype.attackRange && enemy.cooldownTimer <= 0) {
            enemy.aiState = 'telegraph';
            enemy.stateTimer = 0;
            enemy.hasTriggeredAttackHit = false;
            enemy._queuedRanged = false;
            break;
          }

          // Move toward player with obstacle avoidance
          const slowMult = enemy.slowTimer > 0 ? 0.55 : 1.0;
          const phaseMult = enemy.isPhaseTwo ? 1.22 : 1.0;
          const speed = enemy.archetype.moveSpeed * slowMult * phaseMult;
          if (dist > enemy.archetype.attackRange * 0.8) {
            const nx = ex + dx / Math.max(0.01, dist) * speed * dt;
            const nz = ez + dz / Math.max(0.01, dist) * speed * dt;
            const res = this.collision.resolveCircleMovement(nx, nz, 0.65, 'npc');
            enemy.group.position.x = res.x;
            enemy.group.position.z = res.z;
          }
          break;
        }
      case 'telegraph':
        {
          enemy.group.rotation.y = (0, _math.dampAngle)(enemy.group.rotation.y, targetYaw, 8, dt);
          const teleDur = enemy.isPhaseTwo ? enemy.archetype.telegraphDuration * 0.78 : enemy.archetype.telegraphDuration;
          if (enemy.stateTimer >= teleDur) {
            enemy.aiState = 'attack';
            enemy.stateTimer = 0;
          }
          break;
        }
      case 'attack':
        {
          if (!enemy.hasTriggeredAttackHit && enemy.stateTimer >= 0.08) {
            enemy.hasTriggeredAttackHit = true;
            const isRanged = !!enemy._queuedRanged;
            if (isRanged && dist > 1.0) {
              onSpawnProjectile(enemy, dx / dist, dz / dist);
            } else {
              const isBossAoE = !!(enemy.archetype.isBoss && enemy.isPhaseTwo && Math.random() < 0.45);
              onMeleeStrike(enemy, isBossAoE);
            }
          }
          if (enemy.stateTimer >= 0.32) {
            enemy.aiState = 'recover';
            enemy.stateTimer = 0;
            enemy.cooldownTimer = enemy.isPhaseTwo ? enemy.archetype.attackCooldown * 0.75 : enemy.archetype.attackCooldown;
          }
          break;
        }
      case 'recover':
        {
          if (enemy.stateTimer >= 0.4) {
            enemy.aiState = 'approach';
            enemy.stateTimer = 0;
          }
          break;
        }
      case 'stagger':
        {
          if (enemy.stateTimer >= 0.32) {
            enemy.aiState = 'approach';
            enemy.stateTimer = 0;
          }
          break;
        }
    }
  }
}
exports.EnemyAI = EnemyAI;
  };
  __modules["enemies/EnemySpawner"] = function(module, exports, require) {
"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.EnemySpawner = void 0;
var _Enemy = require("./Enemy");
const CHAPTER1_SPAWNS = [
// Village Square Patrols (3 Corrupted Soldiers for Main Quest 1)
{
  id: 'enemy_soldier_1',
  archetype: 'corrupted_soldier',
  x: -5,
  z: 8
}, {
  id: 'enemy_soldier_2',
  archetype: 'corrupted_soldier',
  x: 6,
  z: 5
}, {
  id: 'enemy_soldier_3',
  archetype: 'corrupted_soldier',
  x: 0,
  z: -4
},
// Eastern Woods Pack (2 Shadow Wolves for Side Quest 2)
{
  id: 'enemy_wolf_1',
  archetype: 'shadow_wolf',
  x: 20,
  z: 4
}, {
  id: 'enemy_wolf_2',
  archetype: 'shadow_wolf',
  x: 23,
  z: -8
},
// Western Shrine Guard (1 Shadow Wolf)
{
  id: 'enemy_wolf_3',
  archetype: 'shadow_wolf',
  x: -16,
  z: 4
},
// Northern Bridge Vanguard (1 Corrupted Soldier + 1 Elite Hunter)
{
  id: 'enemy_soldier_4',
  archetype: 'corrupted_soldier',
  x: -4,
  z: -18
}, {
  id: 'enemy_hunter_1',
  archetype: 'elite_hunter',
  x: 3,
  z: -23
},
// Northern Sanctum Boss: Varek, The Corrupted Captain
{
  id: 'boss_varek',
  archetype: 'corrupted_captain',
  x: 0,
  z: -58
}];
class EnemySpawner {
  enemies = [];
  constructor(scene, state) {
    this.scene = scene;
    this.state = state;
  }
  spawnChapter1Enemies() {
    this.clearEnemies();
    let bossEntity = null;
    for (const sp of CHAPTER1_SPAWNS) {
      if (sp.archetype === 'corrupted_captain' && this.state.defeatedBosses.has('corrupted_captain')) {
        continue;
      }
      if (this.state.defeatedEnemies.has(sp.id)) {
        continue;
      }
      const enemy = new _Enemy.Enemy(sp.id, sp.archetype, sp.x, sp.z, this.scene);
      this.enemies.push(enemy);
      if (sp.archetype === 'corrupted_captain') {
        bossEntity = enemy;
      }
    }
    return bossEntity;
  }
  clearEnemies() {
    for (const e of this.enemies) {
      this.scene.remove(e.group);
    }
    this.enemies = [];
  }
  getLivingEnemies() {
    return this.enemies.filter(e => e.aiState !== 'dead');
  }
}
exports.EnemySpawner = EnemySpawner;
  };
  __modules["game/Game"] = function(module, exports, require) {
"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.Game = void 0;
var _GameState = require("./GameState");
var _GameLoop = require("./GameLoop");
var _SceneManager = require("../scene/SceneManager");
var _Lighting = require("../scene/Lighting");
var _Environment = require("../scene/Environment");
var _collision = require("../utils/collision");
var _Player = require("../player/Player");
var _PlayerStats = require("../player/PlayerStats");
var _PlayerCombat = require("../player/PlayerCombat");
var _PlayerController = require("../player/PlayerController");
var _CameraController = require("../player/CameraController");
var _EnemySpawner = require("../enemies/EnemySpawner");
var _EnemyAI = require("../enemies/EnemyAI");
var _BossController = require("../enemies/BossController");
var _CombatSystem = require("../combat/CombatSystem");
var _DamageSystem = require("../combat/DamageSystem");
var _ExperienceSystem = require("../progression/ExperienceSystem");
var _SkillTree = require("../progression/SkillTree");
var _WeaponSystem = require("../progression/WeaponSystem");
var _UpgradeSystem = require("../progression/UpgradeSystem");
var _InventorySystem = require("../progression/InventorySystem");
var _QuestManager = require("../quests/QuestManager");
var _DialogueManager = require("../quests/DialogueManager");
var _StoryProgression = require("../quests/StoryProgression");
var _LevelManager = require("../world/LevelManager");
var _SaveManager = require("../save/SaveManager");
var _AudioManager = require("../audio/AudioManager");
var _HUD = require("../ui/HUD");
var _InventoryUI = require("../ui/InventoryUI");
var _UpgradeUI = require("../ui/UpgradeUI");
var _QuestUI = require("../ui/QuestUI");
var _MenuManager = require("../ui/MenuManager");
class Game {
  constructor(canvas) {
    this.state = new _GameState.GameState();
    this.audioManager = new _AudioManager.AudioManager(this.state);
    this.collision = new _collision.CollisionWorld();
    this.sceneManager = new _SceneManager.SceneManager(canvas);
    this.lighting = new _Lighting.Lighting(this.sceneManager.scene);
    this.environment = new _Environment.Environment(this.sceneManager.scene, this.collision);
    this.environment.buildChapter1World();
    this.xpSystem = new _ExperienceSystem.ExperienceSystem(this.state, this.audioManager);
    this.skillTree = new _SkillTree.SkillTreeSystem(this.state, this.audioManager);
    this.weaponSystem = new _WeaponSystem.WeaponSystem(this.state);
    this.inventorySystem = new _InventorySystem.InventorySystem(this.state, this.audioManager);
    this.questManager = new _QuestManager.QuestManager(this.state, this.xpSystem, this.inventorySystem, this.weaponSystem, this.audioManager);
    this.upgradeSystem = new _UpgradeSystem.UpgradeSystem(this.state, this.audioManager, this.questManager);
    this.dialogueManager = new _DialogueManager.DialogueManager(this.state, this.audioManager);
    this.storyProgression = new _StoryProgression.StoryProgression(this.state, this.questManager, this.inventorySystem, this.weaponSystem);
    this.saveManager = new _SaveManager.SaveManager(this.state, this.questManager);
    this.player = new _Player.Player(this.sceneManager.scene, this.state.playerSpawnPosition);
    this.playerStats = new _PlayerStats.PlayerStats(this.state, this.weaponSystem);
    this.playerCombat = new _PlayerCombat.PlayerCombat(this.playerStats, this.state, this.audioManager);
    this.cameraController = new _CameraController.CameraController(this.sceneManager.camera, this.collision);
    this.playerController = new _PlayerController.PlayerController(this.player, this.playerCombat, this.playerStats, this.cameraController, this.collision, this.state);
    this.hud = new _HUD.HUD(this.state, this.weaponSystem, this.inventorySystem, this.playerStats, this.questManager);
    this.xpSystem.setOnLevelUp(lvl => {
      this.hud.showToast(`LEVEL UP! LEVEL ${lvl}`, '+20 Max HP, +3 Attack, +1 Skill Point [K]');
    });
    this.questManager.setNotificationHandler((title, sub) => {
      this.hud.showToast(title, sub);
    });
    this.levelManager = new _LevelManager.LevelManager(this.sceneManager.scene, this.state, this.inventorySystem, this.weaponSystem, this.questManager, this.dialogueManager, this.saveManager, this.audioManager, {
      onOpenForge: () => this.menuManager.openMenu('upgrades'),
      onOpenChapterComplete: () => {
        this.saveManager.saveGame(this.getPlayerPos());
        this.menuManager.openMenu('chapter_complete');
      },
      onToast: (t, s) => this.hud.showToast(t, s)
    });
    this.enemySpawner = new _EnemySpawner.EnemySpawner(this.sceneManager.scene, this.state);
    this.enemyAI = new _EnemyAI.EnemyAI(this.collision);
    this.bossController = new _BossController.BossController(this.state, this.dialogueManager, this.environment, this.lighting, this.audioManager, (t, s) => this.hud.showToast(t, s));
    const dmgOverlay = document.getElementById('damage-numbers-layer') || document.body;
    this.damageSystem = new _DamageSystem.DamageSystem(dmgOverlay, this.sceneManager.camera);
    this.combatSystem = new _CombatSystem.CombatSystem({
      player: this.player,
      playerCombat: this.playerCombat,
      playerStats: this.playerStats,
      cameraCtrl: this.cameraController,
      enemyAI: this.enemyAI,
      bossCtrl: this.bossController,
      damageSys: this.damageSystem,
      weapons: this.weaponSystem,
      xpSystem: this.xpSystem,
      inventory: this.inventorySystem,
      questManager: this.questManager,
      sceneManager: this.sceneManager,
      audio: this.audioManager,
      state: this.state,
      onPlayerDeath: () => {
        setTimeout(() => {
          this.menuManager.openMenu('game_over');
        }, 900);
      }
    });
    const invUI = new _InventoryUI.InventoryUI(this.state, this.weaponSystem, this.inventorySystem, msg => this.hud.showToast('EQUIPMENT UPDATED', msg));
    const upgUI = new _UpgradeUI.UpgradeUI(this.state, this.upgradeSystem);
    const qstUI = new _QuestUI.QuestUI(this.state, this.questManager, this.skillTree);
    this.menuManager = new _MenuManager.MenuManager({
      state: this.state,
      saveManager: this.saveManager,
      dialogueManager: this.dialogueManager,
      inventoryUI: invUI,
      upgradeUI: upgUI,
      questUI: qstUI,
      audio: this.audioManager,
      getPlayerPosition: () => this.getPlayerPos(),
      onStartNewGame: () => this.startNewGame(),
      onContinueGame: () => this.continueSavedGame(),
      onRespawnCheckpoint: () => this.respawnAtCheckpoint()
    });
    this.dialogueManager.setUpdateHandler(() => {
      this.menuManager.renderDialogueOverlay();
    });
    this.dialogueManager.setActionHandler(actionId => {
      this.storyProgression.handleDialogueAction(actionId);
      this.player.updateWeaponAppearance(this.weaponSystem.getEquippedWeapon());
      this.saveManager.saveGame(this.getPlayerPos());
    });
    this.storyProgression.setCallbacks({
      onToast: (t, s) => this.hud.showToast(t, s),
      onBossStart: () => {
        this.hud.showToast('BOSS ENCOUNTER', 'Varek, The Corrupted Captain attacks!');
      },
      onChapterComplete: () => {
        this.menuManager.openMenu('chapter_complete');
      }
    });
    this.playerController.setActionHandlers({
      onInteract: () => this.handleInteract(),
      onUsePotion: () => {
        const res = this.inventorySystem.useHealingPotion();
        this.hud.showToast(res.used ? 'CRIMSON ELIXIR' : 'ELIXIR', res.message);
      },
      onSpecialAbility: () => {
        this.combatSystem.executeShadowPulseAbility(this.enemySpawner.enemies);
      },
      onToggleMenu: menuName => this.menuManager.toggleMenu(menuName)
    });

    // Pointer lock on canvas click when playing
    canvas.addEventListener('click', () => {
      this.audioManager.initOnUserGesture();
      if (this.state.isGameStarted && !this.state.isPaused && !this.state.activeMenu && !this.state.inDialogue && canvas.requestPointerLock) {
        try {
          canvas.requestPointerLock();
        } catch {}
      }
    });
    this.menuManager.refreshMainMenuState();
    this.menuManager.openMenu('main_menu');
    this.loop = new _GameLoop.GameLoop(dt => this.tick(dt));
    this.loop.start();
  }
  getPlayerPos() {
    return {
      x: this.player.group.position.x,
      y: this.player.group.position.y,
      z: this.player.group.position.z
    };
  }
  startNewGame() {
    this.state.resetForNewGame();
    this.questManager.resetQuests();
    this.levelManager.syncAfterLoad();
    this.lighting.setBossPhaseTwoAtmosphere(false);
    this.environment.setBossArenaLocked(false);
    this.player.group.position.set(this.state.playerSpawnPosition.x, 0, this.state.playerSpawnPosition.z);
    this.player.group.rotation.set(0, 0, 0);
    this.playerCombat.state = 'idle';
    this.player.updateWeaponAppearance(this.weaponSystem.getEquippedWeapon());
    const boss = this.enemySpawner.spawnChapter1Enemies();
    this.bossController.setBossEntity(boss);
    this.state.isGameStarted = true;
    this.menuManager.closeActiveMenu();
    this.saveManager.saveGame(this.getPlayerPos());
    this.hud.showToast('CHAPTER 1: ASHES OF ELDORIA', 'Speak with Survivor Aldric by the village watchfire ahead.');
  }
  continueSavedGame() {
    const loaded = this.saveManager.loadGame();
    if (!loaded) {
      this.startNewGame();
      return;
    }
    this.levelManager.syncAfterLoad();
    this.environment.setBossArenaLocked(false);
    this.player.group.position.set(loaded.playerPosition.x, 0, loaded.playerPosition.z);
    this.playerCombat.state = 'idle';
    this.player.updateWeaponAppearance(this.weaponSystem.getEquippedWeapon());
    const boss = this.enemySpawner.spawnChapter1Enemies();
    this.bossController.setBossEntity(boss);
    this.state.isGameStarted = true;
    this.menuManager.closeActiveMenu();
    this.hud.showToast('PROGRESS LOADED', 'Resumed from your last saved checkpoint in Oakhaven.');
  }
  respawnAtCheckpoint() {
    this.state.stats.health = this.state.stats.maxHealth;
    this.state.stats.stamina = this.state.stats.maxStamina;
    this.state.bossEncounterActive = false;
    this.environment.setBossArenaLocked(false);
    this.lighting.setBossPhaseTwoAtmosphere(false);
    this.player.group.position.set(this.state.playerSpawnPosition.x, 0, this.state.playerSpawnPosition.z);
    this.playerCombat.state = 'idle';
    const boss = this.enemySpawner.spawnChapter1Enemies();
    this.bossController.setBossEntity(boss);
    this.menuManager.closeActiveMenu();
    this.hud.showToast('RESPAWNED AT WAYSTONE', 'Health and Stamina restored.');
  }
  handleInteract() {
    if (this.state.inDialogue) {
      this.dialogueManager.advanceLine();
      return;
    }
    const pos = this.getPlayerPos();
    const nearest = this.levelManager.findNearestInteractable(pos.x, pos.z);
    if (nearest) {
      nearest.onInteract();
    }
  }
  tick(dt) {
    this.lighting.update(dt);
    this.environment.update(dt);
    this.levelManager.update(dt);
    this.sceneManager.updateEffects(dt);
    const pos = this.getPlayerPos();
    let interactionPrompt = null;
    if (this.state.isGameStarted && !this.state.isPaused && !this.state.activeMenu) {
      this.inventorySystem.update(dt);
      this.player.updateWeaponAppearance(this.weaponSystem.getEquippedWeapon());
      if (!this.state.inDialogue) {
        this.playerController.update(dt);
        this.combatSystem.update(dt, this.enemySpawner.enemies);
        this.bossController.update(this.getPlayerPos());
      }
      const nearest = this.levelManager.findNearestInteractable(this.player.group.position.x, this.player.group.position.z);
      if (nearest) {
        interactionPrompt = nearest.getPrompt();
      }
    }
    this.cameraController.update(dt, this.getPlayerPos(), this.state.bossEncounterActive);
    this.hud.update(interactionPrompt, this.bossController.boss, this.playerController.isPointerLocked);
    this.sceneManager.render();
  }
}
exports.Game = Game;
  };
  __modules["game/GameConfig"] = function(module, exports, require) {
"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.GAME_CONFIG = void 0;
const GAME_CONFIG = {
  SAVE_KEY: 'SHADOWBOUND_SAVE_V1',
  SAVE_VERSION: 1,
  PLAYER: {
    BASE_MAX_HEALTH: 120,
    BASE_MAX_STAMINA: 100,
    BASE_ATTACK: 10,
    BASE_DEFENSE: 6,
    BASE_CRIT_CHANCE: 0.08,
    WALK_SPEED: 6.4,
    SPRINT_SPEED: 10.2,
    DODGE_SPEED: 16.5,
    DODGE_DURATION: 0.34,
    DODGE_INVULN_DURATION: 0.28,
    DODGE_COOLDOWN: 0.65,
    DODGE_STAMINA_COST: 22,
    SPRINT_STAMINA_PER_SEC: 16,
    STAMINA_REGEN_PER_SEC: 24,
    STAMINA_REGEN_DELAY: 0.55,
    LIGHT_ATTACK_STAMINA: 12,
    HEAVY_ATTACK_STAMINA: 26,
    BLOCK_STAMINA_PER_HIT: 14,
    BLOCK_DAMAGE_REDUCTION: 0.72,
    POTION_COOLDOWN: 2.5,
    POTION_BASE_HEAL: 55,
    ABILITY_COOLDOWN: 7.0,
    ABILITY_RADIUS: 5.8,
    ABILITY_BASE_DAMAGE: 52,
    COLLISION_RADIUS: 0.58
  },
  CAMERA: {
    DEFAULT_DISTANCE: 7.2,
    MIN_DISTANCE: 3.5,
    MAX_DISTANCE: 12.5,
    BOSS_DISTANCE: 9.2,
    HEIGHT_OFFSET: 2.15,
    LOOK_AT_HEIGHT: 1.35,
    MIN_PITCH: -0.45,
    MAX_PITCH: 0.85,
    FOLLOW_SMOOTHNESS: 12.0
  },
  COMBAT: {
    LIGHT_DURATION: 0.42,
    LIGHT_HIT_START: 0.12,
    LIGHT_HIT_END: 0.30,
    LIGHT_RANGE: 2.75,
    HEAVY_DURATION: 0.68,
    HEAVY_HIT_START: 0.24,
    HEAVY_HIT_END: 0.48,
    HEAVY_RANGE: 3.15,
    HEAVY_DAMAGE_MULTIPLIER: 1.65,
    COMBO_WINDOW: 0.85,
    HIT_STOP_DURATION: 0.045
  }
};
exports.GAME_CONFIG = GAME_CONFIG;
  };
  __modules["game/GameLoop"] = function(module, exports, require) {
"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.GameLoop = void 0;
var _three = _interopRequireDefault(require("../vendor/three"));
function _interopRequireDefault(obj) { return obj && obj.__esModule ? obj : { default: obj }; }
class GameLoop {
  clock = new _three.default.Clock();
  running = false;
  constructor(onTick) {
    this.onTick = onTick;
  }
  start() {
    if (this.running) return;
    this.running = true;
    this.clock.getDelta();
    const step = () => {
      if (!this.running) return;
      const dt = Math.min(0.08, this.clock.getDelta());
      this.onTick(dt);
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  stop() {
    this.running = false;
  }
}
exports.GameLoop = GameLoop;
  };
  __modules["game/GameState"] = function(module, exports, require) {
"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.GameState = void 0;
var _GameConfig = require("./GameConfig");
class GameState {
  currentChapter = 1;
  currentCheckpointId = 'cp_village_entrance';
  playerSpawnPosition = {
    x: 0,
    y: 0,
    z: 42
  };
  isPaused = true;
  isGameStarted = false;
  activeMenu = 'main_menu';
  inDialogue = false;
  bossEncounterActive = false;
  bossDefeated = false;
  chapterCompleted = false;
  stats = this.createInitialStats();
  inventoryItems = {
    crimson_elixir: 3,
    corrupted_shard: 2,
    eldorian_iron: 1
  };
  openedChests = new Set();
  activatedCheckpoints = new Set(['cp_village_entrance']);
  defeatedEnemies = new Set();
  defeatedBosses = new Set();
  storyFlags = {};
  settings = {
    masterVolume: 0.8,
    sfxVolume: 0.85,
    musicVolume: 0.5,
    muted: false,
    mouseSensitivity: 1.0,
    rightClickMode: 'heavy'
  };
  createInitialStats() {
    return {
      level: 1,
      xp: 0,
      xpToNext: 100,
      health: _GameConfig.GAME_CONFIG.PLAYER.BASE_MAX_HEALTH,
      maxHealth: _GameConfig.GAME_CONFIG.PLAYER.BASE_MAX_HEALTH,
      stamina: _GameConfig.GAME_CONFIG.PLAYER.BASE_MAX_STAMINA,
      maxStamina: _GameConfig.GAME_CONFIG.PLAYER.BASE_MAX_STAMINA,
      baseAttack: _GameConfig.GAME_CONFIG.PLAYER.BASE_ATTACK,
      defense: _GameConfig.GAME_CONFIG.PLAYER.BASE_DEFENSE,
      critChance: _GameConfig.GAME_CONFIG.PLAYER.BASE_CRIT_CHANCE,
      moveSpeed: _GameConfig.GAME_CONFIG.PLAYER.WALK_SPEED,
      skillPoints: 1,
      gold: 50,
      corruptedShards: 2,
      ironOre: 1,
      potions: 3,
      maxPotions: 5,
      equippedWeapon: 'rusted_sword',
      equippedArmor: 'worn_guard_armor',
      equippedAbility: 'shadow_pulse',
      unlockedWeapons: ['rusted_sword'],
      unlockedArmors: ['worn_guard_armor'],
      unlockedAbilities: ['shadow_pulse'],
      weaponUpgrades: {
        rusted_sword: 1,
        embersteel_sword: 1,
        frostfang_blade: 1,
        shadowblade: 1,
        eclipse_edge: 1
      },
      skills: {
        combat_light_mastery: 0,
        combat_heavy_cleave: 0,
        combat_lethal_precision: 0,
        survival_titan_blood: 0,
        survival_alchemical_vigor: 0,
        survival_wind_runner: 0,
        magic_conduit_surge: 0,
        magic_rift_resonance: 0,
        magic_arcane_nova: 0
      }
    };
  }
  resetForNewGame() {
    this.currentChapter = 1;
    this.currentCheckpointId = 'cp_village_entrance';
    this.playerSpawnPosition = {
      x: 0,
      y: 0,
      z: 42
    };
    this.stats = this.createInitialStats();
    this.inventoryItems = {
      crimson_elixir: 3,
      corrupted_shard: 2,
      eldorian_iron: 1
    };
    this.openedChests.clear();
    this.activatedCheckpoints = new Set(['cp_village_entrance']);
    this.defeatedEnemies.clear();
    this.defeatedBosses.clear();
    this.storyFlags = {};
    this.bossEncounterActive = false;
    this.bossDefeated = false;
    this.chapterCompleted = false;
  }
}
exports.GameState = GameState;
  };
  __modules["main"] = function(module, exports, require) {
"use strict";

var _Game = require("./game/Game");
function bootstrap() {
  const canvas = document.getElementById('game-canvas');
  if (!canvas) {
    console.error('SHADOWBOUND: Missing #game-canvas element.');
    return;
  }
  const game = new _Game.Game(canvas);
  window.__SHADOWBOUND__ = game;
}
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}
  };
  __modules["player/CameraController"] = function(module, exports, require) {
"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.CameraController = void 0;
var _three = _interopRequireDefault(require("../vendor/three"));
var _GameConfig = require("../game/GameConfig");
var _math = require("../utils/math");
function _interopRequireDefault(obj) { return obj && obj.__esModule ? obj : { default: obj }; }
class CameraController {
  yaw = 0;
  pitch = 0.28;
  targetDistance = _GameConfig.GAME_CONFIG.CAMERA.DEFAULT_DISTANCE;
  currentPos = new _three.default.Vector3(0, 4, 49);
  shakeTimer = 0;
  shakeIntensity = 0;
  constructor(camera, collision) {
    this.camera = camera;
    this.collision = collision;
  }
  onMouseMove(movementX, movementY, sensitivity = 1.0) {
    const scale = 0.0024 * sensitivity;
    this.yaw -= movementX * scale;
    this.pitch = (0, _math.clamp)(this.pitch + movementY * scale, _GameConfig.GAME_CONFIG.CAMERA.MIN_PITCH, _GameConfig.GAME_CONFIG.CAMERA.MAX_PITCH);
  }
  onWheel(deltaY) {
    this.targetDistance = (0, _math.clamp)(this.targetDistance + (deltaY > 0 ? 0.65 : -0.65), _GameConfig.GAME_CONFIG.CAMERA.MIN_DISTANCE, _GameConfig.GAME_CONFIG.CAMERA.MAX_DISTANCE);
  }
  triggerShake(intensity = 0.22, duration = 0.16) {
    this.shakeIntensity = intensity;
    this.shakeTimer = duration;
  }
  update(dt, playerPos, inBossFight) {
    const baseDist = inBossFight ? Math.max(this.targetDistance, _GameConfig.GAME_CONFIG.CAMERA.BOSS_DISTANCE) : this.targetDistance;
    const focusX = playerPos.x;
    const focusY = playerPos.y + _GameConfig.GAME_CONFIG.CAMERA.LOOK_AT_HEIGHT;
    const focusZ = playerPos.z;
    const horizDist = baseDist * Math.cos(this.pitch);
    const vertDist = baseDist * Math.sin(this.pitch) + _GameConfig.GAME_CONFIG.CAMERA.HEIGHT_OFFSET * 0.45;
    const idealX = focusX + Math.sin(this.yaw) * horizDist;
    const idealY = Math.max(0.8, focusY + vertDist);
    const idealZ = focusZ + Math.cos(this.yaw) * horizDist;

    // Prevent camera from clipping through tall walls
    const hitFraction = this.collision.raycastCameraSegment(focusX, focusY, focusZ, idealX, idealY, idealZ);
    const desiredX = (0, _math.lerp)(focusX, idealX, hitFraction);
    const desiredY = (0, _math.lerp)(focusY, idealY, hitFraction);
    const desiredZ = (0, _math.lerp)(focusZ, idealZ, hitFraction);
    const smooth = 1 - Math.exp(-_GameConfig.GAME_CONFIG.CAMERA.FOLLOW_SMOOTHNESS * dt);
    this.currentPos.x = (0, _math.lerp)(this.currentPos.x, desiredX, smooth);
    this.currentPos.y = (0, _math.lerp)(this.currentPos.y, desiredY, smooth);
    this.currentPos.z = (0, _math.lerp)(this.currentPos.z, desiredZ, smooth);
    let shakeX = 0;
    let shakeY = 0;
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      shakeX = (Math.random() - 0.5) * this.shakeIntensity;
      shakeY = (Math.random() - 0.5) * this.shakeIntensity;
    }
    this.camera.position.set(this.currentPos.x + shakeX, this.currentPos.y + shakeY, this.currentPos.z);
    this.camera.lookAt(focusX, focusY, focusZ);
  }
}
exports.CameraController = CameraController;
  };
  __modules["player/Player"] = function(module, exports, require) {
"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.Player = void 0;
var _three = _interopRequireDefault(require("../vendor/three"));
function _interopRequireDefault(obj) { return obj && obj.__esModule ? obj : { default: obj }; }
class Player {
  animTime = 0;
  constructor(scene, startPos) {
    this.group = new _three.default.Group();
    this.group.position.set(startPos.x, startPos.y, startPos.z);
    this.buildCharacterMesh();
    scene.add(this.group);
  }
  buildCharacterMesh() {
    const armorMat = new _three.default.MeshStandardMaterial({
      color: 0x252b38,
      metalness: 0.55,
      roughness: 0.45
    });
    const leatherMat = new _three.default.MeshStandardMaterial({
      color: 0x3b281e,
      roughness: 0.8
    });
    const cloakMat = new _three.default.MeshStandardMaterial({
      color: 0x141824,
      roughness: 0.9,
      side: _three.default.DoubleSide
    });
    const skinMat = new _three.default.MeshStandardMaterial({
      color: 0xd9b396,
      roughness: 0.7
    });
    const hairMat = new _three.default.MeshStandardMaterial({
      color: 0x18181b,
      roughness: 0.85
    });
    const markMat = new _three.default.MeshBasicMaterial({
      color: 0x38bdf8
    });

    // Legs
    const legGeom = new _three.default.BoxGeometry(0.24, 0.75, 0.26);
    this.leftLeg = new _three.default.Mesh(legGeom, leatherMat);
    this.leftLeg.position.set(-0.18, 0.38, 0);
    this.group.add(this.leftLeg);
    this.rightLeg = new _three.default.Mesh(legGeom, leatherMat);
    this.rightLeg.position.set(0.18, 0.38, 0);
    this.group.add(this.rightLeg);

    // Armored Torso
    this.torso = new _three.default.Mesh(new _three.default.BoxGeometry(0.68, 0.85, 0.42), armorMat);
    this.torso.position.set(0, 1.15, 0);
    this.group.add(this.torso);

    // Shoulder Pauldrons
    const pauldronGeom = new _three.default.BoxGeometry(0.32, 0.24, 0.46);
    const leftPauldron = new _three.default.Mesh(pauldronGeom, armorMat);
    leftPauldron.position.set(-0.46, 1.48, 0);
    this.group.add(leftPauldron);
    const rightPauldron = new _three.default.Mesh(pauldronGeom, armorMat);
    rightPauldron.position.set(0.46, 1.48, 0);
    this.group.add(rightPauldron);

    // Dark Flowing Cloak
    this.cloak = new _three.default.Mesh(new _three.default.BoxGeometry(0.76, 1.28, 0.08), cloakMat);
    this.cloak.position.set(0, 0.96, 0.24);
    this.cloak.rotation.x = 0.14;
    this.group.add(this.cloak);

    // Head & Hair
    this.head = new _three.default.Group();
    this.head.position.set(0, 1.82, 0);
    const skull = new _three.default.Mesh(new _three.default.BoxGeometry(0.4, 0.42, 0.4), skinMat);
    this.head.add(skull);
    const hair = new _three.default.Mesh(new _three.default.BoxGeometry(0.44, 0.22, 0.44), hairMat);
    hair.position.set(0, 0.16, 0.02);
    this.head.add(hair);
    this.group.add(this.head);

    // Left Arm with Glowing Blue Conduit Mark
    this.leftArm = new _three.default.Group();
    this.leftArm.position.set(-0.48, 1.38, 0);
    const lArmMesh = new _three.default.Mesh(new _three.default.BoxGeometry(0.22, 0.68, 0.22), leatherMat);
    lArmMesh.position.y = -0.28;
    this.leftArm.add(lArmMesh);
    this.markGlow = new _three.default.Mesh(new _three.default.BoxGeometry(0.25, 0.28, 0.25), markMat);
    this.markGlow.position.set(0, -0.36, 0);
    this.leftArm.add(this.markGlow);
    this.group.add(this.leftArm);

    // Right Arm + Equipped Sword
    this.rightArm = new _three.default.Group();
    this.rightArm.position.set(0.48, 1.38, 0);
    const rArmMesh = new _three.default.Mesh(new _three.default.BoxGeometry(0.22, 0.68, 0.22), armorMat);
    rArmMesh.position.y = -0.28;
    this.rightArm.add(rArmMesh);

    // Sword Hilt & Blade attached to hand
    this.swordGuard = new _three.default.Mesh(new _three.default.BoxGeometry(0.42, 0.08, 0.14), new _three.default.MeshStandardMaterial({
      color: 0xd97706
    }));
    this.swordGuard.position.set(0, -0.62, -0.25);
    this.rightArm.add(this.swordGuard);
    this.swordBlade = new _three.default.Mesh(new _three.default.BoxGeometry(0.1, 0.14, 1.45), new _three.default.MeshStandardMaterial({
      color: 0x94a3b8,
      emissive: 0x1e293b,
      emissiveIntensity: 0.5
    }));
    this.swordBlade.position.set(0, -0.62, -0.95);
    this.rightArm.add(this.swordBlade);
    this.group.add(this.rightArm);
  }
  updateWeaponAppearance(weapon) {
    if (!this.swordBlade || !this.swordBlade.material) return;
    this.swordBlade.material.color.setHex(weapon.bladeColor);
    this.swordBlade.material.emissive.setHex(weapon.emissiveColor);
    this.swordBlade.material.emissiveIntensity = 0.45 + (weapon.upgradeLevel - 1) * 0.22;
    const scaleBoost = 1 + (weapon.upgradeLevel - 1) * 0.06;
    this.swordBlade.scale.set(scaleBoost, scaleBoost, 1 + (weapon.upgradeLevel - 1) * 0.05);
  }
  updateAnimation(dt, state, isSprinting, stateTimer) {
    this.animTime += dt;

    // Reset baseline transforms
    this.group.rotation.x = 0;
    this.group.rotation.z = 0;
    this.torso.position.y = 1.15;
    switch (state) {
      case 'idle':
        {
          const breath = Math.sin(this.animTime * 2.6) * 0.03;
          this.torso.position.y = 1.15 + breath;
          this.leftArm.rotation.set(0.12, 0, 0.06);
          this.rightArm.rotation.set(0.18, 0, -0.08);
          this.leftLeg.rotation.x = 0;
          this.rightLeg.rotation.x = 0;
          this.cloak.rotation.x = 0.14 + Math.sin(this.animTime * 2.0) * 0.04;
          break;
        }
      case 'moving':
        {
          const freq = isSprinting ? 13.5 : 8.5;
          const amp = isSprinting ? 0.68 : 0.45;
          const wave = Math.sin(this.animTime * freq);
          this.leftLeg.rotation.x = wave * amp;
          this.rightLeg.rotation.x = -wave * amp;
          this.leftArm.rotation.x = -wave * amp * 0.7;
          this.rightArm.rotation.x = wave * amp * 0.5 + 0.25;
          this.torso.position.y = 1.15 + Math.abs(wave) * 0.06;
          this.cloak.rotation.x = (isSprinting ? 0.42 : 0.26) + Math.abs(wave) * 0.12;
          break;
        }
      case 'attacking_light':
        {
          const swing = Math.sin(Math.min(1, stateTimer / 0.38) * Math.PI);
          this.rightArm.rotation.set(-1.35 * swing, -0.6 * swing, -0.35);
          this.leftArm.rotation.set(0.4 * swing, 0, 0.2);
          this.torso.rotation.y = swing * 0.35;
          break;
        }
      case 'attacking_heavy':
        {
          const cleave = Math.sin(Math.min(1, stateTimer / 0.62) * Math.PI);
          this.rightArm.rotation.set(-1.85 * cleave, 0, -0.15);
          this.leftArm.rotation.set(-0.9 * cleave, 0, 0.25);
          this.torso.position.y = 1.15 + cleave * 0.18;
          break;
        }
      case 'dodging':
        {
          this.group.rotation.x = -0.55;
          this.cloak.rotation.x = 0.7;
          break;
        }
      case 'blocking':
        {
          this.rightArm.rotation.set(-0.95, 0.65, -0.5);
          this.leftArm.rotation.set(-0.75, -0.3, 0.2);
          break;
        }
      case 'ability':
        {
          this.leftArm.rotation.set(-1.45, 0, 0.4);
          this.rightArm.rotation.set(0.5, 0, -0.4);
          break;
        }
      case 'staggered':
        {
          this.group.rotation.x = 0.28;
          break;
        }
      case 'dead':
        {
          this.group.rotation.x = -Math.PI * 0.46;
          this.group.position.y = 0.25;
          break;
        }
    }
  }
}
exports.Player = Player;
  };
  __modules["player/PlayerCombat"] = function(module, exports, require) {
"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.PlayerCombat = void 0;
var _GameConfig = require("../game/GameConfig");
class PlayerCombat {
  state = 'idle';
  stateTimer = 0;
  comboStep = 0;
  comboResetTimer = 0;
  dodgeCooldownTimer = 0;
  dodgeDirection = {
    x: 0,
    z: -1
  };
  hitEnemiesInCurrentSwing = new Set();
  constructor(playerStats, gameState, audio) {
    this.playerStats = playerStats;
    this.gameState = gameState;
    this.audio = audio;
  }
  canMoveFreely() {
    return this.state === 'idle' || this.state === 'moving' || this.state === 'blocking';
  }
  isAttackHitWindowActive() {
    if (this.state === 'attacking_light') {
      return this.stateTimer >= _GameConfig.GAME_CONFIG.COMBAT.LIGHT_HIT_START && this.stateTimer <= _GameConfig.GAME_CONFIG.COMBAT.LIGHT_HIT_END;
    }
    if (this.state === 'attacking_heavy') {
      return this.stateTimer >= _GameConfig.GAME_CONFIG.COMBAT.HEAVY_HIT_START && this.stateTimer <= _GameConfig.GAME_CONFIG.COMBAT.HEAVY_HIT_END;
    }
    return false;
  }
  tryLightAttack() {
    if (this.state !== 'idle' && this.state !== 'moving' && !(this.state === 'attacking_light' && this.stateTimer > _GameConfig.GAME_CONFIG.COMBAT.LIGHT_DURATION * 0.72)) {
      return false;
    }
    if (!this.playerStats.consumeStamina(_GameConfig.GAME_CONFIG.PLAYER.LIGHT_ATTACK_STAMINA)) {
      return false;
    }
    this.state = 'attacking_light';
    this.stateTimer = 0;
    this.comboStep = this.comboStep % 3 + 1;
    this.comboResetTimer = _GameConfig.GAME_CONFIG.COMBAT.COMBO_WINDOW;
    this.hitEnemiesInCurrentSwing.clear();
    this.audio.playSwordSwing(false);
    return true;
  }
  tryHeavyAttack() {
    if (this.state !== 'idle' && this.state !== 'moving') return false;
    if (!this.playerStats.consumeStamina(_GameConfig.GAME_CONFIG.PLAYER.HEAVY_ATTACK_STAMINA)) {
      return false;
    }
    this.state = 'attacking_heavy';
    this.stateTimer = 0;
    this.comboStep = 0;
    this.hitEnemiesInCurrentSwing.clear();
    this.audio.playSwordSwing(true);
    return true;
  }
  tryDodge(moveDirX, moveDirZ, facingYaw) {
    if (this.dodgeCooldownTimer > 0) return false;
    if (this.state === 'dead' || this.state === 'dodging') return false;
    if (!this.playerStats.consumeStamina(_GameConfig.GAME_CONFIG.PLAYER.DODGE_STAMINA_COST)) {
      return false;
    }
    this.state = 'dodging';
    this.stateTimer = 0;
    this.dodgeCooldownTimer = _GameConfig.GAME_CONFIG.PLAYER.DODGE_COOLDOWN;
    this.playerStats.invulnerableTimer = _GameConfig.GAME_CONFIG.PLAYER.DODGE_INVULN_DURATION;
    if (Math.abs(moveDirX) > 0.01 || Math.abs(moveDirZ) > 0.01) {
      this.dodgeDirection = {
        x: moveDirX,
        z: moveDirZ
      };
    } else {
      this.dodgeDirection = {
        x: -Math.sin(facingYaw),
        z: -Math.cos(facingYaw)
      };
    }
    this.audio.playDodge();
    return true;
  }
  trySpecialAbility() {
    if (this.playerStats.abilityCooldownTimer > 0) return false;
    if (this.state === 'dead' || this.state === 'dodging') return false;
    const cdRank = this.gameState.stats.skills.magic_rift_resonance || 0;
    const effectiveCd = Math.max(2.5, _GameConfig.GAME_CONFIG.PLAYER.ABILITY_COOLDOWN - cdRank * 1.2);
    this.playerStats.abilityCooldownTimer = effectiveCd;
    this.state = 'ability';
    this.stateTimer = 0;
    this.audio.playShadowPulse();
    return true;
  }
  setBlocking(active) {
    if (active && (this.state === 'idle' || this.state === 'moving')) {
      this.state = 'blocking';
    } else if (!active && this.state === 'blocking') {
      this.state = 'idle';
    }
  }
  update(dt, isMoving) {
    if (this.dodgeCooldownTimer > 0) {
      this.dodgeCooldownTimer = Math.max(0, this.dodgeCooldownTimer - dt);
    }
    if (this.comboResetTimer > 0) {
      this.comboResetTimer = Math.max(0, this.comboResetTimer - dt);
      if (this.comboResetTimer === 0) this.comboStep = 0;
    }
    if (this.state === 'dead') return;
    this.stateTimer += dt;
    if (this.state === 'attacking_light' && this.stateTimer >= _GameConfig.GAME_CONFIG.COMBAT.LIGHT_DURATION) {
      this.state = isMoving ? 'moving' : 'idle';
      this.stateTimer = 0;
    } else if (this.state === 'attacking_heavy' && this.stateTimer >= _GameConfig.GAME_CONFIG.COMBAT.HEAVY_DURATION) {
      this.state = isMoving ? 'moving' : 'idle';
      this.stateTimer = 0;
    } else if (this.state === 'dodging' && this.stateTimer >= _GameConfig.GAME_CONFIG.PLAYER.DODGE_DURATION) {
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
exports.PlayerCombat = PlayerCombat;
  };
  __modules["player/PlayerController"] = function(module, exports, require) {
"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.PlayerController = void 0;
var _GameConfig = require("../game/GameConfig");
var _math = require("../utils/math");
class PlayerController {
  keys = {};
  isRightMouseDown = false;
  isPointerLocked = false;
  constructor(player, combat, stats, cameraCtrl, collision, gameState) {
    this.player = player;
    this.combat = combat;
    this.stats = stats;
    this.cameraCtrl = cameraCtrl;
    this.collision = collision;
    this.gameState = gameState;
    this.bindInputEvents();
  }
  setActionHandlers(handlers) {
    this.onInteractPressed = handlers.onInteract;
    this.onUsePotionPressed = handlers.onUsePotion;
    this.onSpecialAbilityTriggered = handlers.onSpecialAbility;
    this.onToggleMenu = handlers.onToggleMenu;
  }
  isTypingInField(e) {
    const target = e.target;
    if (!target) return false;
    const tag = target.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
  }
  bindInputEvents() {
    window.addEventListener('keydown', e => {
      if (this.isTypingInField(e)) return;
      const code = e.code;
      this.keys[code] = true;
      if (!this.gameState.isGameStarted) return;
      if (code === 'Escape') {
        if (this.onToggleMenu) this.onToggleMenu('escape');
        return;
      }

      // Menu hotkeys
      if (!this.gameState.inDialogue) {
        if (code === 'KeyI') {
          if (this.onToggleMenu) this.onToggleMenu('inventory');
          return;
        }
        if (code === 'KeyJ') {
          if (this.onToggleMenu) this.onToggleMenu('quests');
          return;
        }
        if (code === 'KeyM') {
          if (this.onToggleMenu) this.onToggleMenu('map');
          return;
        }
        if (code === 'KeyK') {
          if (this.onToggleMenu) this.onToggleMenu('skills');
          return;
        }
      }

      // Prevent gameplay actions while paused or in menus
      if (this.gameState.isPaused || this.gameState.activeMenu || this.gameState.inDialogue) {
        if (this.gameState.inDialogue && (code === 'KeyE' || code === 'Space')) {
          if (this.onInteractPressed) this.onInteractPressed();
        }
        return;
      }
      if (code === 'Space') {
        e.preventDefault();
        const dir = this.getCameraRelativeInputVector();
        this.combat.tryDodge(dir.x, dir.z, this.player.group.rotation.y);
      } else if (code === 'KeyE') {
        if (this.onInteractPressed) this.onInteractPressed();
      } else if (code === 'KeyF') {
        if (this.onUsePotionPressed) this.onUsePotionPressed();
      } else if (code === 'KeyQ') {
        if (this.combat.trySpecialAbility() && this.onSpecialAbilityTriggered) {
          this.onSpecialAbilityTriggered();
        }
      }
    });
    window.addEventListener('keyup', e => {
      this.keys[e.code] = false;
    });
    window.addEventListener('blur', () => {
      this.keys = {};
      this.isRightMouseDown = false;
    });
    window.addEventListener('mousedown', e => {
      if (!this.gameState.isGameStarted || this.gameState.isPaused || this.gameState.activeMenu || this.gameState.inDialogue) {
        return;
      }
      const target = e.target;
      if (target && target.closest('.ui-interactive')) return;
      if (e.button === 0) {
        this.combat.tryLightAttack();
      } else if (e.button === 2) {
        this.isRightMouseDown = true;
        if (this.gameState.settings.rightClickMode === 'heavy') {
          this.combat.tryHeavyAttack();
        } else {
          this.combat.setBlocking(true);
        }
      }
    });
    window.addEventListener('mouseup', e => {
      if (e.button === 2) {
        this.isRightMouseDown = false;
        this.combat.setBlocking(false);
      }
    });
    window.addEventListener('contextmenu', e => e.preventDefault());
    window.addEventListener('mousemove', e => {
      if (this.gameState.isPaused || this.gameState.activeMenu || this.gameState.inDialogue) return;
      if (document.pointerLockElement || e.buttons === 1 || e.buttons === 2) {
        this.cameraCtrl.onMouseMove(e.movementX, e.movementY, this.gameState.settings.mouseSensitivity);
      }
    });
    window.addEventListener('wheel', e => {
      if (this.gameState.isPaused || this.gameState.activeMenu || this.gameState.inDialogue) return;
      this.cameraCtrl.onWheel(e.deltaY);
    });
    document.addEventListener('pointerlockchange', () => {
      this.isPointerLocked = !!document.pointerLockElement;
    });
  }
  getCameraRelativeInputVector() {
    let forwardInput = 0;
    let rightInput = 0;
    if (this.keys['KeyW'] || this.keys['ArrowUp']) forwardInput += 1;
    if (this.keys['KeyS'] || this.keys['ArrowDown']) forwardInput -= 1;
    if (this.keys['KeyD'] || this.keys['ArrowRight']) rightInput += 1;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) rightInput -= 1;
    const len = Math.sqrt(forwardInput * forwardInput + rightInput * rightInput);
    if (len < 0.001) return {
      x: 0,
      z: 0,
      length: 0
    };
    const nf = forwardInput / len;
    const nr = rightInput / len;
    const yaw = this.cameraCtrl.yaw;
    const forwardX = -Math.sin(yaw);
    const forwardZ = -Math.cos(yaw);
    const rightX = Math.cos(yaw);
    const rightZ = -Math.sin(yaw);
    const worldX = forwardX * nf + rightX * nr;
    const worldZ = forwardZ * nf + rightZ * nr;
    return {
      x: worldX,
      z: worldZ,
      length: 1
    };
  }
  update(dt) {
    if (this.combat.state === 'dead') {
      this.player.updateAnimation(dt, 'dead', false, this.combat.stateTimer);
      return;
    }
    const inputDir = this.getCameraRelativeInputVector();
    const wantsSprint = (this.keys['ShiftLeft'] || this.keys['ShiftRight']) && inputDir.length > 0 && this.gameState.stats.stamina > 5 && this.combat.state === 'moving';
    const isBlocking = this.isRightMouseDown && this.gameState.settings.rightClickMode === 'block' && this.combat.state === 'blocking';
    this.stats.update(dt, wantsSprint, isBlocking);
    this.combat.update(dt, inputDir.length > 0);
    let vx = 0;
    let vz = 0;
    if (this.combat.state === 'dodging') {
      vx = this.combat.dodgeDirection.x * _GameConfig.GAME_CONFIG.PLAYER.DODGE_SPEED;
      vz = this.combat.dodgeDirection.z * _GameConfig.GAME_CONFIG.PLAYER.DODGE_SPEED;
    } else if (this.combat.state === 'attacking_light' || this.combat.state === 'attacking_heavy') {
      // Slight forward lunge during attack start
      if (this.combat.stateTimer < 0.18) {
        vx = -Math.sin(this.player.group.rotation.y) * 2.2;
        vz = -Math.cos(this.player.group.rotation.y) * 2.2;
      }
    } else if (this.combat.canMoveFreely() && inputDir.length > 0) {
      let speed = wantsSprint ? _GameConfig.GAME_CONFIG.PLAYER.SPRINT_SPEED : this.gameState.stats.moveSpeed;
      if (isBlocking) speed *= 0.55;
      vx = inputDir.x * speed;
      vz = inputDir.z * speed;
      const targetYaw = Math.atan2(-inputDir.x, -inputDir.z);
      this.player.group.rotation.y = (0, _math.dampAngle)(this.player.group.rotation.y, targetYaw, 14, dt);
    }
    const nextX = this.player.group.position.x + vx * dt;
    const nextZ = this.player.group.position.z + vz * dt;
    const resolved = this.collision.resolveCircleMovement(nextX, nextZ, _GameConfig.GAME_CONFIG.PLAYER.COLLISION_RADIUS);
    this.player.group.position.x = resolved.x;
    this.player.group.position.z = resolved.z;
    this.player.updateAnimation(dt, this.combat.state, wantsSprint, this.combat.stateTimer);
  }
}
exports.PlayerController = PlayerController;
  };
  __modules["player/PlayerStats"] = function(module, exports, require) {
"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.PlayerStats = void 0;
var _GameConfig = require("../game/GameConfig");
class PlayerStats {
  staminaRegenDelayTimer = 0;
  invulnerableTimer = 0;
  abilityCooldownTimer = 0;
  constructor(state, weapons) {
    this.state = state;
    this.weapons = weapons;
  }
  update(dt, isSprinting, isBlocking) {
    if (this.invulnerableTimer > 0) {
      this.invulnerableTimer = Math.max(0, this.invulnerableTimer - dt);
    }
    if (this.abilityCooldownTimer > 0) {
      this.abilityCooldownTimer = Math.max(0, this.abilityCooldownTimer - dt);
    }
    if (isSprinting) {
      this.consumeStamina(_GameConfig.GAME_CONFIG.PLAYER.SPRINT_STAMINA_PER_SEC * dt);
    } else if (this.staminaRegenDelayTimer > 0) {
      this.staminaRegenDelayTimer = Math.max(0, this.staminaRegenDelayTimer - dt);
    } else {
      const armor = this.weapons.getEquippedArmor();
      const windRank = this.state.stats.skills.survival_wind_runner || 0;
      const regenRate = (_GameConfig.GAME_CONFIG.PLAYER.STAMINA_REGEN_PER_SEC + armor.staminaRegenBonus) * (1 + windRank * 0.2) * (isBlocking ? 0.35 : 1.0);
      this.state.stats.stamina = Math.min(this.state.stats.maxStamina, this.state.stats.stamina + regenRate * dt);
    }
  }
  consumeStamina(amount) {
    if (this.state.stats.stamina < amount) return false;
    this.state.stats.stamina = Math.max(0, this.state.stats.stamina - amount);
    this.staminaRegenDelayTimer = _GameConfig.GAME_CONFIG.PLAYER.STAMINA_REGEN_DELAY;
    return true;
  }
  takeDamage(rawDamage, isBlocking) {
    if (this.invulnerableTimer > 0 || this.state.stats.health <= 0) {
      return {
        actualDamage: 0,
        blocked: false,
        died: false
      };
    }
    const totalDef = this.weapons.computeTotalDefense();
    let mitigated = Math.max(2, rawDamage - totalDef * 0.45);
    let blocked = false;
    if (isBlocking && this.state.stats.stamina >= _GameConfig.GAME_CONFIG.PLAYER.BLOCK_STAMINA_PER_HIT) {
      this.consumeStamina(_GameConfig.GAME_CONFIG.PLAYER.BLOCK_STAMINA_PER_HIT);
      mitigated *= 1 - _GameConfig.GAME_CONFIG.PLAYER.BLOCK_DAMAGE_REDUCTION;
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
exports.PlayerStats = PlayerStats;
  };
  __modules["progression/ExperienceSystem"] = function(module, exports, require) {
"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.ExperienceSystem = void 0;
class ExperienceSystem {
  constructor(state, audio) {
    this.state = state;
    this.audio = audio;
  }
  setOnLevelUp(cb) {
    this.onLevelUpCallback = cb;
  }
  addXP(amount) {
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
exports.ExperienceSystem = ExperienceSystem;
  };
  __modules["progression/InventorySystem"] = function(module, exports, require) {
"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.InventorySystem = void 0;
var _GameConfig = require("../game/GameConfig");
class InventorySystem {
  potionCooldownTimer = 0;
  constructor(state, audio) {
    this.state = state;
    this.audio = audio;
  }
  update(dt) {
    if (this.potionCooldownTimer > 0) {
      this.potionCooldownTimer = Math.max(0, this.potionCooldownTimer - dt);
    }
  }
  getPotionCooldown() {
    return this.potionCooldownTimer;
  }
  useHealingPotion() {
    if (this.state.stats.potions <= 0) {
      return {
        used: false,
        message: 'No Crimson Elixirs remaining!',
        healAmount: 0
      };
    }
    if (this.potionCooldownTimer > 0) {
      return {
        used: false,
        message: `Elixir on cooldown (${this.potionCooldownTimer.toFixed(1)}s)`,
        healAmount: 0
      };
    }
    if (this.state.stats.health >= this.state.stats.maxHealth) {
      return {
        used: false,
        message: 'Health is already full!',
        healAmount: 0
      };
    }
    const alchRank = this.state.stats.skills.survival_alchemical_vigor || 0;
    const healAmount = _GameConfig.GAME_CONFIG.PLAYER.POTION_BASE_HEAL + alchRank * 20;
    this.state.stats.potions -= 1;
    this.state.inventoryItems.crimson_elixir = this.state.stats.potions;
    this.state.stats.health = Math.min(this.state.stats.maxHealth, this.state.stats.health + healAmount);
    this.potionCooldownTimer = _GameConfig.GAME_CONFIG.PLAYER.POTION_COOLDOWN;
    this.audio.playPotionHeal();
    return {
      used: true,
      message: `Used Crimson Elixir (+${healAmount} HP)`,
      healAmount
    };
  }
  addGold(amount) {
    this.state.stats.gold += amount;
  }
  addCorruptedShards(count) {
    this.state.stats.corruptedShards += count;
    this.state.inventoryItems.corrupted_shard = this.state.stats.corruptedShards;
  }
  addPotions(count) {
    this.state.stats.potions = Math.min(this.state.stats.maxPotions, this.state.stats.potions + count);
    this.state.inventoryItems.crimson_elixir = this.state.stats.potions;
  }
  addItem(itemId, count = 1) {
    this.state.inventoryItems[itemId] = (this.state.inventoryItems[itemId] || 0) + count;
    if (itemId === 'corrupted_shard') {
      this.state.stats.corruptedShards = this.state.inventoryItems[itemId];
    } else if (itemId === 'crimson_elixir') {
      this.state.stats.potions = this.state.inventoryItems[itemId];
    }
  }
}
exports.InventorySystem = InventorySystem;
  };
  __modules["progression/SkillTree"] = function(module, exports, require) {
"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.SkillTreeSystem = exports.SKILL_TREE_NODES = void 0;
const SKILL_TREE_NODES = [
// Combat Branch
{
  id: 'combat_light_mastery',
  branch: 'combat',
  name: 'Relentless Blade',
  description: 'Increases Light Attack damage by +15% per rank.',
  cost: 1,
  maxRanks: 3,
  currentRank: 0,
  effectDescription: '+15% Light Attack Damage / rank'
}, {
  id: 'combat_heavy_cleave',
  branch: 'combat',
  name: 'Sundering Cleave',
  description: 'Increases Heavy Attack damage by +20% per rank.',
  cost: 1,
  maxRanks: 3,
  currentRank: 0,
  effectDescription: '+20% Heavy Attack Damage / rank'
}, {
  id: 'combat_lethal_precision',
  branch: 'combat',
  name: 'Executioner’s Focus',
  description: 'Increases Critical Hit Chance by +6% per rank.',
  cost: 1,
  maxRanks: 3,
  currentRank: 0,
  effectDescription: '+6% Critical Hit Chance / rank'
},
// Survival Branch
{
  id: 'survival_titan_blood',
  branch: 'survival',
  name: 'Royal Guard Fortitude',
  description: 'Increases Maximum Health by +25 HP per rank and heals +25 HP immediately.',
  cost: 1,
  maxRanks: 3,
  currentRank: 0,
  effectDescription: '+25 Max Health / rank'
}, {
  id: 'survival_alchemical_vigor',
  branch: 'survival',
  name: 'Alchemical Mastery',
  description: 'Crimson Elixirs restore +20 additional Health per rank.',
  cost: 1,
  maxRanks: 3,
  currentRank: 0,
  effectDescription: '+20 Potion Healing / rank'
}, {
  id: 'survival_wind_runner',
  branch: 'survival',
  name: 'Windborne Reflexes',
  description: 'Increases Stamina regeneration speed by +20% per rank.',
  cost: 1,
  maxRanks: 3,
  currentRank: 0,
  effectDescription: '+20% Stamina Regen / rank'
},
// Magic Branch
{
  id: 'magic_conduit_surge',
  branch: 'magic',
  name: 'Conduit Overcharge',
  description: 'Increases Shadow Pulse ability damage by +25% per rank.',
  cost: 1,
  maxRanks: 3,
  currentRank: 0,
  effectDescription: '+25% Special Ability Damage / rank'
}, {
  id: 'magic_rift_resonance',
  branch: 'magic',
  name: 'Rift Resonance',
  description: 'Reduces Shadow Pulse ability cooldown by 1.2 seconds per rank.',
  cost: 1,
  maxRanks: 3,
  currentRank: 0,
  effectDescription: '-1.2s Ability Cooldown / rank'
}, {
  id: 'magic_arcane_nova',
  branch: 'magic',
  name: 'Expanding Horizon',
  description: 'Increases Shadow Pulse area-of-effect radius by +1.2m per rank.',
  cost: 1,
  maxRanks: 2,
  currentRank: 0,
  effectDescription: '+1.2m Ability Radius / rank'
}];
exports.SKILL_TREE_NODES = SKILL_TREE_NODES;
class SkillTreeSystem {
  constructor(state, audio) {
    this.state = state;
    this.audio = audio;
  }
  getNodes() {
    return SKILL_TREE_NODES.map(node => ({
      ...node,
      currentRank: this.state.stats.skills[node.id] || 0
    }));
  }
  getSkillRank(skillId) {
    return this.state.stats.skills[skillId] || 0;
  }
  unlockSkill(skillId) {
    const node = SKILL_TREE_NODES.find(n => n.id === skillId);
    if (!node) return {
      success: false,
      message: 'Unknown skill.'
    };
    const currentRank = this.state.stats.skills[skillId] || 0;
    if (currentRank >= node.maxRanks) {
      return {
        success: false,
        message: 'Skill already at maximum rank.'
      };
    }
    if (this.state.stats.skillPoints < node.cost) {
      return {
        success: false,
        message: 'Not enough Skill Points.'
      };
    }
    this.state.stats.skillPoints -= node.cost;
    this.state.stats.skills[skillId] = currentRank + 1;
    if (skillId === 'survival_titan_blood') {
      this.state.stats.maxHealth += 25;
      this.state.stats.health = Math.min(this.state.stats.maxHealth, this.state.stats.health + 25);
    }
    this.audio.playWeaponUpgrade();
    return {
      success: true,
      message: `Learned ${node.name} (Rank ${currentRank + 1}/${node.maxRanks})!`
    };
  }
}
exports.SkillTreeSystem = SkillTreeSystem;
  };
  __modules["progression/UpgradeSystem"] = function(module, exports, require) {
"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.UpgradeSystem = void 0;
var _weapons = require("../data/weapons");
class UpgradeSystem {
  constructor(state, audio, questManager) {
    this.state = state;
    this.audio = audio;
    this.questManager = questManager;
  }
  getUpgradePreview(weaponId) {
    const w = _weapons.WEAPONS_DATA[weaponId];
    const currentLevel = this.state.stats.weaponUpgrades[weaponId] || 1;
    const isMax = currentLevel >= w.maxUpgradeLevel;
    const currentDamage = (0, _weapons.calculateWeaponDamage)(weaponId, currentLevel);
    const nextDamage = isMax ? currentDamage : (0, _weapons.calculateWeaponDamage)(weaponId, currentLevel + 1);
    const cost = (0, _weapons.calculateUpgradeCost)(weaponId, currentLevel);
    return {
      weaponId,
      name: w.name,
      currentLevel,
      maxLevel: w.maxUpgradeLevel,
      isMax,
      currentDamage,
      nextDamage,
      goldCost: cost.gold,
      shardCost: cost.shards,
      canAfford: !isMax && this.state.stats.gold >= cost.gold && this.state.stats.corruptedShards >= cost.shards
    };
  }
  upgradeWeapon(weaponId) {
    const preview = this.getUpgradePreview(weaponId);
    if (preview.isMax) {
      return {
        success: false,
        message: `${preview.name} has already reached Maximum Level (${preview.maxLevel}).`
      };
    }
    if (this.state.stats.gold < preview.goldCost) {
      return {
        success: false,
        message: `Insufficient Gold! Need ${preview.goldCost} Gold (Have ${this.state.stats.gold}).`
      };
    }
    if (this.state.stats.corruptedShards < preview.shardCost) {
      return {
        success: false,
        message: `Insufficient Corrupted Shards! Need ${preview.shardCost} Shards (Have ${this.state.stats.corruptedShards}).`
      };
    }

    // Deduct resources & apply upgrade
    this.state.stats.gold -= preview.goldCost;
    this.state.stats.corruptedShards -= preview.shardCost;
    this.state.inventoryItems.corrupted_shard = this.state.stats.corruptedShards;
    this.state.stats.weaponUpgrades[weaponId] = preview.currentLevel + 1;
    this.audio.playWeaponUpgrade();
    this.questManager.recordObjectiveProgress('interact', 'upgrade_forge', 1);
    return {
      success: true,
      message: `${preview.name} tempered to Level ${preview.currentLevel + 1}! Damage increased from ${preview.currentDamage} to ${preview.nextDamage}.`
    };
  }
}
exports.UpgradeSystem = UpgradeSystem;
  };
  __modules["progression/WeaponSystem"] = function(module, exports, require) {
"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.WeaponSystem = void 0;
var _weapons = require("../data/weapons");
class WeaponSystem {
  constructor(state) {
    this.state = state;
  }
  getEquippedWeapon() {
    const id = this.state.stats.equippedWeapon;
    const base = _weapons.WEAPONS_DATA[id] || _weapons.WEAPONS_DATA.rusted_sword;
    const lvl = this.state.stats.weaponUpgrades[id] || 1;
    return {
      ...base,
      upgradeLevel: lvl,
      baseDamage: (0, _weapons.calculateWeaponDamage)(id, lvl)
    };
  }
  getWeaponWithStats(id) {
    const base = _weapons.WEAPONS_DATA[id];
    const lvl = this.state.stats.weaponUpgrades[id] || 1;
    return {
      ...base,
      upgradeLevel: lvl,
      baseDamage: (0, _weapons.calculateWeaponDamage)(id, lvl)
    };
  }
  getEquippedArmor() {
    return _weapons.ARMORS_DATA[this.state.stats.equippedArmor] || _weapons.ARMORS_DATA.worn_guard_armor;
  }
  equipWeapon(id) {
    if (!this.state.stats.unlockedWeapons.includes(id)) return false;
    this.state.stats.equippedWeapon = id;
    return true;
  }
  unlockWeapon(id) {
    if (!this.state.stats.unlockedWeapons.includes(id)) {
      this.state.stats.unlockedWeapons.push(id);
      return true;
    }
    return false;
  }
  equipArmor(id) {
    if (!this.state.stats.unlockedArmors.includes(id)) return false;
    this.state.stats.equippedArmor = id;
    return true;
  }
  unlockArmor(id) {
    if (!this.state.stats.unlockedArmors.includes(id)) {
      this.state.stats.unlockedArmors.push(id);
      return true;
    }
    return false;
  }
  computeTotalAttackDamage(isHeavy = false, isEliteOrBoss = false) {
    const weapon = this.getEquippedWeapon();
    const lightSkill = this.state.stats.skills.combat_light_mastery || 0;
    const heavySkill = this.state.stats.skills.combat_heavy_cleave || 0;
    const critSkill = this.state.stats.skills.combat_lethal_precision || 0;
    let dmg = this.state.stats.baseAttack + weapon.baseDamage;
    if (isHeavy) {
      dmg *= 1.65 * (1 + heavySkill * 0.20);
    } else {
      dmg *= 1 + lightSkill * 0.15;
    }
    if (weapon.id === 'embersteel_sword') {
      dmg *= 1.2; // Ember burn bonus
    } else if (weapon.id === 'shadowblade' && isEliteOrBoss) {
      dmg *= 1.25;
    }
    const totalCritChance = this.state.stats.critChance + weapon.critChanceModifier + critSkill * 0.06;
    const isCrit = Math.random() < totalCritChance;
    if (isCrit) {
      dmg *= 1.6;
    }
    return {
      damage: Math.round(dmg),
      isCrit
    };
  }
  computeTotalDefense() {
    const armor = this.getEquippedArmor();
    return this.state.stats.defense + armor.defenseBonus;
  }
}
exports.WeaponSystem = WeaponSystem;
  };
  __modules["quests/DialogueManager"] = function(module, exports, require) {
"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.DialogueManager = void 0;
var _quests = require("../data/quests");
class DialogueManager {
  currentNode = null;
  currentLineIndex = 0;
  constructor(state, audio) {
    this.state = state;
    this.audio = audio;
  }
  setActionHandler(cb) {
    this.onActionCallback = cb;
  }
  setUpdateHandler(cb) {
    this.onDialogueUpdate = cb;
  }
  startDialogue(nodeId) {
    const node = _quests.DIALOGUE_NODES[nodeId];
    if (!node) return;
    this.currentNode = node;
    this.currentLineIndex = 0;
    this.state.inDialogue = true;
    this.audio.playUIClick();
    if (this.onDialogueUpdate) this.onDialogueUpdate();
  }
  getCurrentNode() {
    return this.currentNode;
  }
  getCurrentLine() {
    if (!this.currentNode) return '';
    return this.currentNode.lines[this.currentLineIndex] || '';
  }
  isOnLastLine() {
    if (!this.currentNode) return true;
    return this.currentLineIndex >= this.currentNode.lines.length - 1;
  }
  advanceLine() {
    if (!this.currentNode) return;
    this.audio.playUIClick();
    if (!this.isOnLastLine()) {
      this.currentLineIndex += 1;
      if (this.onDialogueUpdate) this.onDialogueUpdate();
      return;
    }

    // If node has choices, player must pick a choice
    if (this.currentNode.choices && this.currentNode.choices.length > 0) {
      return;
    }
    const action = this.currentNode.onCompleteAction;
    this.closeDialogue();
    if (action && this.onActionCallback) {
      this.onActionCallback(action);
    }
  }
  selectChoice(choiceIndex) {
    if (!this.currentNode || !this.currentNode.choices) return;
    const choice = this.currentNode.choices[choiceIndex];
    if (!choice) return;
    this.audio.playUIClick();
    if (choice.choiceFlag) {
      this.state.storyFlags[choice.choiceFlag] = true;
    }
    if (choice.actionId && this.onActionCallback) {
      this.onActionCallback(choice.actionId);
    }
    this.startDialogue(choice.nextNodeId);
  }
  closeDialogue() {
    this.currentNode = null;
    this.currentLineIndex = 0;
    this.state.inDialogue = false;
    if (this.onDialogueUpdate) this.onDialogueUpdate();
  }
}
exports.DialogueManager = DialogueManager;
  };
  __modules["quests/QuestManager"] = function(module, exports, require) {
"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.QuestManager = void 0;
var _quests = require("../data/quests");
class QuestManager {
  quests = [];
  constructor(state, xpSystem, inventory, weapons, audio) {
    this.state = state;
    this.xpSystem = xpSystem;
    this.inventory = inventory;
    this.weapons = weapons;
    this.audio = audio;
    this.resetQuests();
  }
  setNotificationHandler(cb) {
    this.onNotification = cb;
  }
  resetQuests() {
    this.quests = JSON.parse(JSON.stringify(_quests.INITIAL_QUESTS));
  }
  getAllQuests() {
    return this.quests;
  }
  getActiveQuests() {
    return this.quests.filter(q => q.status === 'active');
  }
  getTrackedMainQuest() {
    return this.quests.find(q => q.isMainQuest && q.status === 'active') || this.quests.find(q => q.status === 'active');
  }
  recordObjectiveProgress(type, targetId, amount = 1) {
    let anyUpdated = false;
    for (const quest of this.quests) {
      if (quest.status !== 'active') continue;
      for (const obj of quest.objectives) {
        if (obj.completed) continue;
        if (obj.type === type && obj.targetId === targetId) {
          obj.currentCount = Math.min(obj.requiredCount, obj.currentCount + amount);
          // Update dynamic counter in description if formatted with (x/y)
          obj.description = obj.description.replace(/\(\d+\/\d+\)/, `(${obj.currentCount}/${obj.requiredCount})`);
          if (obj.currentCount >= obj.requiredCount) {
            obj.completed = true;
          }
          anyUpdated = true;
        }
      }
      if (quest.objectives.every(o => o.completed)) {
        this.completeQuest(quest);
      }
    }
    if (anyUpdated) {
      this.checkUnlockedFollowupQuests();
    }
  }
  completeQuest(quest) {
    if (quest.status === 'completed') return;
    quest.status = 'completed';
    this.audio.playQuestComplete();

    // Grant rewards
    if (quest.rewards.xp) this.xpSystem.addXP(quest.rewards.xp);
    if (quest.rewards.gold) this.inventory.addGold(quest.rewards.gold);
    if (quest.rewards.shards) this.inventory.addCorruptedShards(quest.rewards.shards);
    if (quest.rewards.potions) this.inventory.addPotions(quest.rewards.potions);
    if (quest.rewards.weaponId) {
      this.weapons.unlockWeapon(quest.rewards.weaponId);
      this.weapons.equipWeapon(quest.rewards.weaponId);
    }
    if (quest.rewards.armorId) {
      this.weapons.unlockArmor(quest.rewards.armorId);
      this.weapons.equipArmor(quest.rewards.armorId);
    }
    if (quest.rewards.itemId) {
      this.inventory.addItem(quest.rewards.itemId, 1);
    }
    if (this.onNotification) {
      this.onNotification(`QUEST COMPLETED: ${quest.title}`, `+${quest.rewards.xp} XP, +${quest.rewards.gold} Gold` + (quest.rewards.weaponId ? ', Unlocked Embersteel Sword!' : ''));
    }
  }
  checkUnlockedFollowupQuests() {
    for (const quest of this.quests) {
      if (quest.status === 'locked' && quest.prerequisiteQuestId) {
        const prereq = this.quests.find(q => q.id === quest.prerequisiteQuestId);
        if (prereq && prereq.status === 'completed') {
          quest.status = 'active';
          if (this.onNotification) {
            this.onNotification(`NEW QUEST: ${quest.title}`, quest.description);
          }
        }
      }
    }
  }
  serializeState() {
    const out = {};
    for (const q of this.quests) {
      const objs = {};
      for (const o of q.objectives) {
        objs[o.id] = {
          currentCount: o.currentCount,
          completed: o.completed
        };
      }
      out[q.id] = {
        status: q.status,
        objectives: objs
      };
    }
    return out;
  }
  deserializeState(saved) {
    this.resetQuests();
    for (const q of this.quests) {
      const sq = saved[q.id];
      if (!sq) continue;
      q.status = sq.status;
      for (const o of q.objectives) {
        const so = sq.objectives[o.id];
        if (so) {
          o.currentCount = so.currentCount;
          o.completed = so.completed;
          o.description = o.description.replace(/\(\d+\/\d+\)/, `(${o.currentCount}/${o.requiredCount})`);
        }
      }
    }
  }
}
exports.QuestManager = QuestManager;
  };
  __modules["quests/StoryProgression"] = function(module, exports, require) {
"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.StoryProgression = void 0;
class StoryProgression {
  constructor(state, questManager, inventory, weapons) {
    this.state = state;
    this.questManager = questManager;
    this.inventory = inventory;
    this.weapons = weapons;
  }
  setCallbacks(callbacks) {
    this.onToast = callbacks.onToast;
    this.onBossStart = callbacks.onBossStart;
    this.onChapterComplete = callbacks.onChapterComplete;
  }
  handleDialogueAction(actionId) {
    switch (actionId) {
      case 'grant_survivor_blessing':
        this.inventory.addPotions(1);
        this.inventory.addCorruptedShards(1);
        if (this.onToast) {
          this.onToast('SURVIVOR’S GIFT', 'Received +1 Crimson Elixir and +1 Corrupted Shard');
        }
        break;
      case 'complete_aldric_intro':
        this.state.storyFlags.met_aldric = true;
        this.questManager.recordObjectiveProgress('interact', 'npc_aldric', 1);
        break;
      case 'unlock_shadow_pulse':
        this.state.storyFlags.shrine_attuned = true;
        if (!this.state.stats.unlockedAbilities.includes('shadow_pulse')) {
          this.state.stats.unlockedAbilities.push('shadow_pulse');
        }
        this.questManager.recordObjectiveProgress('interact', 'shrine_chapter1', 1);
        if (this.onToast) {
          this.onToast('ARCANE ABILITY AWAKENED', 'Shadow Pulse [Q] empowered (+20% Conduit damage)');
        }
        break;
      case 'start_boss_fight':
        this.state.bossEncounterActive = true;
        if (this.onBossStart) this.onBossStart();
        break;
      case 'complete_boss_victory':
        if (!this.state.defeatedBosses.has('corrupted_captain')) {
          this.state.defeatedBosses.add('corrupted_captain');
        }
        this.state.bossDefeated = true;
        this.state.bossEncounterActive = false;
        this.weapons.unlockWeapon('embersteel_sword');
        this.weapons.equipWeapon('embersteel_sword');
        this.inventory.addItem('ancient_sword_fragment', 1);
        this.inventory.addItem('captain_orders', 1);
        this.questManager.recordObjectiveProgress('boss', 'corrupted_captain', 1);
        if (this.onToast) {
          this.onToast('REWARD UNLOCKED: EMBERSTEEL SWORD', 'Equipped Embersteel Sword & recovered First Ancient Sword Fragment!');
        }
        break;
    }
  }
}
exports.StoryProgression = StoryProgression;
  };
  __modules["save/SaveManager"] = function(module, exports, require) {
"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.SaveManager = void 0;
var _GameConfig = require("../game/GameConfig");
class SaveManager {
  constructor(state, questManager) {
    this.state = state;
    this.questManager = questManager;
  }
  memoryFallback = {};
  getRawSave() {
    try {
      return localStorage.getItem(_GameConfig.GAME_CONFIG.SAVE_KEY) || this.memoryFallback[_GameConfig.GAME_CONFIG.SAVE_KEY] || null;
    } catch {
      return this.memoryFallback[_GameConfig.GAME_CONFIG.SAVE_KEY] || null;
    }
  }
  setRawSave(val) {
    this.memoryFallback[_GameConfig.GAME_CONFIG.SAVE_KEY] = val;
    try {
      localStorage.setItem(_GameConfig.GAME_CONFIG.SAVE_KEY, val);
    } catch {}
  }
  hasSave() {
    try {
      const raw = this.getRawSave();
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      return parsed && parsed.version === _GameConfig.GAME_CONFIG.SAVE_VERSION && !!parsed.stats;
    } catch {
      return false;
    }
  }
  saveGame(playerPos) {
    try {
      const data = {
        version: _GameConfig.GAME_CONFIG.SAVE_VERSION,
        timestamp: Date.now(),
        chapter: this.state.currentChapter,
        checkpointId: this.state.currentCheckpointId,
        playerPosition: {
          x: Math.round(playerPos.x * 100) / 100,
          y: Math.round(playerPos.y * 100) / 100,
          z: Math.round(playerPos.z * 100) / 100
        },
        stats: JSON.parse(JSON.stringify(this.state.stats)),
        inventoryItems: {
          ...this.state.inventoryItems
        },
        questStates: this.questManager.serializeState(),
        openedChests: Array.from(this.state.openedChests),
        activatedCheckpoints: Array.from(this.state.activatedCheckpoints),
        defeatedEnemies: Array.from(this.state.defeatedEnemies),
        defeatedBosses: Array.from(this.state.defeatedBosses),
        storyFlags: {
          ...this.state.storyFlags
        },
        settings: {
          ...this.state.settings
        }
      };
      this.setRawSave(JSON.stringify(data));
      return true;
    } catch (e) {
      console.warn('SaveManager: Failed to write save data:', e);
      return false;
    }
  }
  loadGame() {
    try {
      const raw = this.getRawSave();
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (!data || data.version !== _GameConfig.GAME_CONFIG.SAVE_VERSION || !data.stats) {
        return null;
      }
      this.state.currentChapter = data.chapter || 1;
      this.state.currentCheckpointId = data.checkpointId || 'cp_village_entrance';
      this.state.playerSpawnPosition = data.playerPosition || {
        x: 0,
        y: 0,
        z: 42
      };
      this.state.stats = {
        ...this.state.createInitialStats(),
        ...data.stats
      };
      this.state.inventoryItems = data.inventoryItems || {};
      this.state.openedChests = new Set(data.openedChests || []);
      this.state.activatedCheckpoints = new Set(data.activatedCheckpoints || ['cp_village_entrance']);
      this.state.defeatedEnemies = new Set(data.defeatedEnemies || []);
      this.state.defeatedBosses = new Set(data.defeatedBosses || []);
      this.state.storyFlags = data.storyFlags || {};
      this.state.bossDefeated = this.state.defeatedBosses.has('corrupted_captain');
      if (data.settings) {
        this.state.settings = {
          ...this.state.settings,
          ...data.settings
        };
      }
      this.questManager.deserializeState(data.questStates || {});
      return data;
    } catch (e) {
      console.warn('SaveManager: Corrupted or invalid save data, ignoring:', e);
      return null;
    }
  }
  deleteSave() {
    try {
      delete this.memoryFallback[_GameConfig.GAME_CONFIG.SAVE_KEY];
      localStorage.removeItem(_GameConfig.GAME_CONFIG.SAVE_KEY);
    } catch {}
  }
}
exports.SaveManager = SaveManager;
  };
  __modules["scene/Environment"] = function(module, exports, require) {
"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.Environment = void 0;
var _three = _interopRequireDefault(require("../vendor/three"));
function _interopRequireDefault(obj) { return obj && obj.__esModule ? obj : { default: obj }; }
class Environment {
  shrineCrystal = null;
  forgeFlame = null;
  watchfireFlame = null;
  bossBarrierMesh = null;
  exitGatePortal = null;
  elapsed = 0;
  constructor(scene, collision) {
    this.scene = scene;
    this.collision = collision;
  }
  buildChapter1World() {
    this.collision.clear();
    this.collision.setWorldBounds(-55, 55, -92, 55);
    this.buildTerrainAndPaths();
    this.buildRuinedVillage();
    this.buildWatchfireAndAldricCamp();
    this.buildBlacksmithForge();
    this.buildWesternGuardianShrine();
    this.buildEasternForestOutskirts();
    this.buildNorthernBossSanctum();
    this.buildPerimeterWallsAndRocks();
  }
  buildTerrainAndPaths() {
    // Main ground plane
    const groundGeom = new _three.default.PlaneGeometry(130, 170, 12, 12);
    const groundMat = new _three.default.MeshStandardMaterial({
      color: 0x1a2029,
      roughness: 0.92,
      metalness: 0.05
    });
    const ground = new _three.default.Mesh(groundGeom, groundMat);
    ground.rotation.x = -Math.PI * 0.5;
    ground.position.set(0, 0, -15);
    ground.receiveShadow = true;
    this.scene.add(ground);

    // Cobblestone main road from South Gate (z=48) to Northern Sanctum (z=-80)
    const roadMat = new _three.default.MeshStandardMaterial({
      color: 0x2b323d,
      roughness: 0.85
    });
    for (let z = 46; z >= -42; z -= 6) {
      const stone = new _three.default.Mesh(new _three.default.BoxGeometry(5.2, 0.12, 5.2), roadMat);
      stone.position.set(0, 0.04, z);
      this.scene.add(stone);
    }

    // West branch path to Guardian Shrine
    for (let x = -4; x >= -22; x -= 4.5) {
      const stone = new _three.default.Mesh(new _three.default.BoxGeometry(4.0, 0.12, 3.6), roadMat);
      stone.position.set(x, 0.04, 10);
      this.scene.add(stone);
    }

    // East branch path to Blacksmith & Woods
    for (let x = 4; x <= 24; x += 4.5) {
      const stone = new _three.default.Mesh(new _three.default.BoxGeometry(4.0, 0.12, 3.6), roadMat);
      stone.position.set(x, 0.04, 14);
      this.scene.add(stone);
    }
  }
  buildRuinedHouse(id, x, z, width, depth, rotY = 0) {
    const group = new _three.default.Group();
    group.position.set(x, 0, z);
    group.rotation.y = rotY;
    const stoneMat = new _three.default.MeshStandardMaterial({
      color: 0x353b47,
      roughness: 0.88
    });
    const timberMat = new _three.default.MeshStandardMaterial({
      color: 0x3d281a,
      roughness: 0.9
    });
    const roofMat = new _three.default.MeshStandardMaterial({
      color: 0x231b24,
      roughness: 0.85
    });

    // Base stone walls
    const wallMesh = new _three.default.Mesh(new _three.default.BoxGeometry(width, 3.6, depth), stoneMat);
    wallMesh.position.y = 1.8;
    group.add(wallMesh);

    // Timber corner beams
    const beamGeom = new _three.default.BoxGeometry(0.45, 4.0, 0.45);
    const offsets = [[-width * 0.48, -depth * 0.48], [width * 0.48, -depth * 0.48], [-width * 0.48, depth * 0.48], [width * 0.48, depth * 0.48]];
    for (const [ox, oz] of offsets) {
      const beam = new _three.default.Mesh(beamGeom, timberMat);
      beam.position.set(ox, 2.0, oz);
      group.add(beam);
    }

    // Gabled broken roof
    const roof = new _three.default.Mesh(new _three.default.ConeGeometry(Math.max(width, depth) * 0.68, 2.6, 4), roofMat);
    roof.position.y = 4.8;
    roof.rotation.y = Math.PI * 0.25;
    group.add(roof);
    this.scene.add(group);
    this.collision.addBox(id, x, z, width + 0.4, depth + 0.4, 4.8, 'building');
  }
  buildRuinedVillage() {
    // Ruined cottages flanking the village entrance and square
    this.buildRuinedHouse('house_sw', -12, 30, 6.5, 5.5, 0.08);
    this.buildRuinedHouse('house_se', 12, 29, 6.5, 5.5, -0.1);
    this.buildRuinedHouse('house_nw', -13, -4, 7.0, 6.0, 0.04);
    this.buildRuinedHouse('house_ne', 15, -6, 7.2, 5.8, -0.06);

    // Broken stone pillars in the village square
    const pillarMat = new _three.default.MeshStandardMaterial({
      color: 0x454d5c,
      roughness: 0.8
    });
    const pillarCoords = [[-7, 17], [7, 17], [-7, 4], [7, 4], [-8, -18], [8, -18]];
    pillarCoords.forEach(([px, pz], idx) => {
      const h = 2.6 + idx % 2 * 1.1;
      const p = new _three.default.Mesh(new _three.default.CylinderGeometry(0.65, 0.78, h, 8), pillarMat);
      p.position.set(px, h * 0.5, pz);
      this.scene.add(p);
      this.collision.addBox(`pillar_${idx}`, px, pz, 1.5, 1.5, h, 'pillar');
    });
  }
  buildWatchfireAndAldricCamp() {
    // Watchfire ring at (0, 0, 22)
    const fireGroup = new _three.default.Group();
    fireGroup.position.set(0, 0, 22);
    const ringStoneMat = new _three.default.MeshStandardMaterial({
      color: 0x4b5563
    });
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2;
      const rock = new _three.default.Mesh(new _three.default.BoxGeometry(0.55, 0.4, 0.55), ringStoneMat);
      rock.position.set(Math.cos(a) * 1.1, 0.2, Math.sin(a) * 1.1);
      fireGroup.add(rock);
    }
    const flameMat = new _three.default.MeshStandardMaterial({
      color: 0xff6b1a,
      emissive: 0xff5500,
      emissiveIntensity: 1.2
    });
    this.watchfireFlame = new _three.default.Mesh(new _three.default.ConeGeometry(0.65, 1.5, 6), flameMat);
    this.watchfireFlame.position.y = 0.85;
    fireGroup.add(this.watchfireFlame);
    this.scene.add(fireGroup);
    this.collision.addBox('watchfire_camp', 0, 22, 2.2, 2.2, 1.5, 'prop');

    // Survivor Aldric NPC mesh at (-2.8, 0, 20.5)
    const aldric = new _three.default.Group();
    aldric.position.set(-2.8, 0, 20.5);
    aldric.rotation.y = 0.65;
    const cloakMat = new _three.default.MeshStandardMaterial({
      color: 0x253447
    });
    const armorMat = new _three.default.MeshStandardMaterial({
      color: 0x4b5563
    });
    const skinMat = new _three.default.MeshStandardMaterial({
      color: 0xd6b49c
    });
    const markerMat = new _three.default.MeshBasicMaterial({
      color: 0xfacc15
    });
    const body = new _three.default.Mesh(new _three.default.CylinderGeometry(0.42, 0.52, 1.35, 8), cloakMat);
    body.position.y = 0.95;
    aldric.add(body);
    const shoulders = new _three.default.Mesh(new _three.default.BoxGeometry(0.95, 0.35, 0.55), armorMat);
    shoulders.position.y = 1.45;
    aldric.add(shoulders);
    const head = new _three.default.Mesh(new _three.default.SphereGeometry(0.28, 8, 6), skinMat);
    head.position.y = 1.88;
    aldric.add(head);

    // Golden Quest Exclamation Diamond above Aldric
    const questIcon = new _three.default.Mesh(new _three.default.OctahedronGeometry(0.26), markerMat);
    questIcon.position.y = 2.65;
    aldric.add(questIcon);
    this.scene.add(aldric);
    this.collision.addBox('npc_aldric_col', -2.8, 20.5, 1.2, 1.2, 2.2, 'npc');
  }
  buildBlacksmithForge() {
    // Blacksmith Station at (14, 0, 14)
    const forgeGroup = new _three.default.Group();
    forgeGroup.position.set(14, 0, 14);
    const stoneMat = new _three.default.MeshStandardMaterial({
      color: 0x2e3440
    });
    const anvilMat = new _three.default.MeshStandardMaterial({
      color: 0x64748b,
      metalness: 0.7,
      roughness: 0.3
    });
    const coalMat = new _three.default.MeshStandardMaterial({
      color: 0xff4500,
      emissive: 0xff3300,
      emissiveIntensity: 1.1
    });

    // Stone hearth
    const hearth = new _three.default.Mesh(new _three.default.BoxGeometry(3.2, 1.6, 2.6), stoneMat);
    hearth.position.set(1.2, 0.8, 0);
    forgeGroup.add(hearth);

    // Glowing coal bed
    this.forgeFlame = new _three.default.Mesh(new _three.default.BoxGeometry(2.2, 0.4, 1.8), coalMat);
    this.forgeFlame.position.set(1.2, 1.68, 0);
    forgeGroup.add(this.forgeFlame);

    // Blacksmith Anvil
    const anvilBase = new _three.default.Mesh(new _three.default.BoxGeometry(1.1, 0.9, 0.7), stoneMat);
    anvilBase.position.set(-1.3, 0.45, 0);
    forgeGroup.add(anvilBase);
    const anvilTop = new _three.default.Mesh(new _three.default.BoxGeometry(1.5, 0.45, 0.65), anvilMat);
    anvilTop.position.set(-1.3, 1.05, 0);
    forgeGroup.add(anvilTop);
    this.scene.add(forgeGroup);
    this.collision.addBox('forge_station', 14, 14, 4.5, 3.0, 2.8, 'prop');
  }
  buildWesternGuardianShrine() {
    // Ancient Guardian Shrine at (-22, 0, 10)
    const shrineGroup = new _three.default.Group();
    shrineGroup.position.set(-22, 0, 10);
    const daisMat = new _three.default.MeshStandardMaterial({
      color: 0x2d3748
    });
    const crystalMat = new _three.default.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 1.35
    });
    const dais = new _three.default.Mesh(new _three.default.CylinderGeometry(2.6, 3.2, 0.7, 8), daisMat);
    dais.position.y = 0.35;
    shrineGroup.add(dais);

    // Runic arches around the crystal
    for (let i = 0; i < 4; i++) {
      const a = i / 4 * Math.PI * 2 + Math.PI * 0.25;
      const col = new _three.default.Mesh(new _three.default.BoxGeometry(0.55, 3.8, 0.55), daisMat);
      col.position.set(Math.cos(a) * 2.1, 2.1, Math.sin(a) * 2.1);
      shrineGroup.add(col);
    }
    this.shrineCrystal = new _three.default.Mesh(new _three.default.OctahedronGeometry(0.85), crystalMat);
    this.shrineCrystal.position.y = 2.4;
    shrineGroup.add(this.shrineCrystal);
    this.scene.add(shrineGroup);
    this.collision.addBox('shrine_pedestal', -22, 10, 2.6, 2.6, 3.8, 'prop');
  }
  buildEasternForestOutskirts() {
    const trunkMat = new _three.default.MeshStandardMaterial({
      color: 0x2d1e17,
      roughness: 0.95
    });
    const canopyMat = new _three.default.MeshStandardMaterial({
      color: 0x152620,
      roughness: 0.9
    });
    const treePositions = [[25, 26], [32, 18], [28, 4], [35, -6], [24, -16], [34, -22], [-26, 26], [-32, 18], [-29, -4], [-34, -16], [-24, -26], [20, -32], [-20, -32], [30, 32], [-30, 32]];
    treePositions.forEach(([tx, tz], idx) => {
      const tree = new _three.default.Group();
      tree.position.set(tx, 0, tz);
      const trunk = new _three.default.Mesh(new _three.default.CylinderGeometry(0.45, 0.7, 3.6, 6), trunkMat);
      trunk.position.y = 1.8;
      tree.add(trunk);
      const leaves = new _three.default.Mesh(new _three.default.ConeGeometry(2.6, 5.2, 6), canopyMat);
      leaves.position.y = 5.2;
      tree.add(leaves);
      this.scene.add(tree);
      this.collision.addBox(`tree_${idx}`, tx, tz, 1.4, 1.4, 6.0, 'tree');
    });
  }
  buildNorthernBossSanctum() {
    // Northern Sanctum Arena centered at (0, 0, -58), radius ~22
    const sanctumMat = new _three.default.MeshStandardMaterial({
      color: 0x222634,
      roughness: 0.85
    });
    const trimMat = new _three.default.MeshStandardMaterial({
      color: 0x4c1d24,
      roughness: 0.7
    });

    // Circular arena floor dais
    const arenaFloor = new _three.default.Mesh(new _three.default.CylinderGeometry(22, 23, 0.25, 16), sanctumMat);
    arenaFloor.position.set(0, 0.08, -58);
    this.scene.add(arenaFloor);

    // Arena perimeter columns and enclosing walls (leaving south entrance at z=-36 and north exit at z=-80)
    const wallSegments = [{
      id: 'sanctum_w1',
      x: -15,
      z: -38,
      w: 18,
      d: 2.5
    }, {
      id: 'sanctum_e1',
      x: 15,
      z: -38,
      w: 18,
      d: 2.5
    }, {
      id: 'sanctum_west',
      x: -23,
      z: -58,
      w: 2.8,
      d: 42
    }, {
      id: 'sanctum_east',
      x: 23,
      z: -58,
      w: 2.8,
      d: 42
    }, {
      id: 'sanctum_nw',
      x: -14,
      z: -79,
      w: 18,
      d: 2.8
    }, {
      id: 'sanctum_ne',
      x: 14,
      z: -79,
      w: 18,
      d: 2.8
    }];
    for (const seg of wallSegments) {
      const mesh = new _three.default.Mesh(new _three.default.BoxGeometry(seg.w, 5.5, seg.d), sanctumMat);
      mesh.position.set(seg.x, 2.75, seg.z);
      this.scene.add(mesh);
      this.collision.addBox(seg.id, seg.x, seg.z, seg.w, seg.d, 5.5, 'wall');
    }

    // Dynamic Boss Barrier Gate across south entrance (0, 0, -38) - hidden until boss fight starts
    const barrierMat = new _three.default.MeshBasicMaterial({
      color: 0xff2244,
      transparent: true,
      opacity: 0.55,
      side: _three.default.DoubleSide
    });
    this.bossBarrierMesh = new _three.default.Mesh(new _three.default.BoxGeometry(11.5, 4.8, 0.4), barrierMat);
    this.bossBarrierMesh.position.set(0, 2.4, -38);
    this.bossBarrierMesh.visible = false;
    this.scene.add(this.bossBarrierMesh);

    // Northern Exit Gate to Chapter 2: The Whispering Forest at (0, 0, -80)
    const gateGroup = new _three.default.Group();
    gateGroup.position.set(0, 0, -80);
    const leftPost = new _three.default.Mesh(new _three.default.BoxGeometry(1.8, 6.5, 1.8), trimMat);
    leftPost.position.set(-4.2, 3.25, 0);
    gateGroup.add(leftPost);
    const rightPost = new _three.default.Mesh(new _three.default.BoxGeometry(1.8, 6.5, 1.8), trimMat);
    rightPost.position.set(4.2, 3.25, 0);
    gateGroup.add(rightPost);
    const lintel = new _three.default.Mesh(new _three.default.BoxGeometry(10.8, 1.4, 2.2), trimMat);
    lintel.position.set(0, 6.6, 0);
    gateGroup.add(lintel);
    const portalMat = new _three.default.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.65,
      side: _three.default.DoubleSide
    });
    this.exitGatePortal = new _three.default.Mesh(new _three.default.PlaneGeometry(6.4, 5.6), portalMat);
    this.exitGatePortal.position.set(0, 2.8, 0);
    gateGroup.add(this.exitGatePortal);
    this.scene.add(gateGroup);
    this.collision.addBox('exit_gate_left', -4.2, -80, 1.8, 1.8, 6.5, 'wall');
    this.collision.addBox('exit_gate_right', 4.2, -80, 1.8, 1.8, 6.5, 'wall');
  }
  buildPerimeterWallsAndRocks() {
    const rockMat = new _three.default.MeshStandardMaterial({
      color: 0x272d38,
      roughness: 0.92
    });
    const rocks = [[-18, 40, 4.5], [18, 40, 4.5], [-36, 4, 5.2], [38, 6, 5.0], [-19, -18, 4.0], [19, -18, 4.0]];
    rocks.forEach(([rx, rz, rsize], i) => {
      const rock = new _three.default.Mesh(new _three.default.DodecahedronGeometry(rsize * 0.55), rockMat);
      rock.position.set(rx, rsize * 0.35, rz);
      this.scene.add(rock);
      this.collision.addBox(`boulder_${i}`, rx, rz, rsize * 0.85, rsize * 0.85, rsize, 'rock');
    });
  }
  setBossArenaLocked(locked) {
    if (this.bossBarrierMesh) {
      this.bossBarrierMesh.visible = locked;
    }
    this.collision.removeColliderById('boss_arena_barrier');
    if (locked) {
      this.collision.addBox('boss_arena_barrier', 0, -38, 11.5, 1.0, 5.0, 'barrier');
    }
  }
  update(dt) {
    this.elapsed += dt;
    if (this.shrineCrystal) {
      this.shrineCrystal.rotation.y += dt * 1.2;
      this.shrineCrystal.position.y = 2.4 + Math.sin(this.elapsed * 2.5) * 0.22;
    }
    if (this.watchfireFlame) {
      const s = 0.92 + Math.sin(this.elapsed * 10) * 0.12;
      this.watchfireFlame.scale.set(s, 0.9 + Math.cos(this.elapsed * 12) * 0.15, s);
    }
  }
}
exports.Environment = Environment;
  };
  __modules["scene/Lighting"] = function(module, exports, require) {
"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.Lighting = void 0;
var _three = _interopRequireDefault(require("../vendor/three"));
function _interopRequireDefault(obj) { return obj && obj.__esModule ? obj : { default: obj }; }
class Lighting {
  elapsed = 0;
  constructor(scene) {
    this.scene = scene;
    this.setupLights();
  }
  setupLights() {
    const hemi = new _three.default.HemisphereLight(0x3b4d7a, 0x16141c, 0.75);
    this.scene.add(hemi);
    const ambient = new _three.default.AmbientLight(0x242c40, 0.6);
    this.scene.add(ambient);
    this.moonLight = new _three.default.DirectionalLight(0x8ab4f8, 1.15);
    this.moonLight.position.set(28, 48, 22);
    this.moonLight.castShadow = true;
    this.scene.add(this.moonLight);

    // Village Watchfire warm orange light
    this.watchfireLight = new _three.default.PointLight(0xff7722, 2.4, 24);
    this.watchfireLight.position.set(0, 2.2, 22);
    this.scene.add(this.watchfireLight);

    // Blacksmith Forge intense ember light
    this.forgeLight = new _three.default.PointLight(0xff4500, 2.6, 22);
    this.forgeLight.position.set(14, 2.4, 14);
    this.scene.add(this.forgeLight);

    // Western Guardian Shrine azure light
    this.shrineLight = new _three.default.PointLight(0x38bdf8, 2.5, 24);
    this.shrineLight.position.set(-22, 3.0, 10);
    this.scene.add(this.shrineLight);

    // Northern Boss Sanctum ominous crimson light
    this.bossArenaLight = new _three.default.PointLight(0xdc2626, 2.2, 34);
    this.bossArenaLight.position.set(0, 5.0, -58);
    this.scene.add(this.bossArenaLight);
  }
  setBossPhaseTwoAtmosphere(active) {
    if (active) {
      this.bossArenaLight.color.setHex(0xff1144);
      this.bossArenaLight.intensity = 3.6;
      if (this.scene.fog) {
        this.scene.fog.color.setHex(0x1f0913);
      }
    } else {
      this.bossArenaLight.color.setHex(0xdc2626);
      this.bossArenaLight.intensity = 2.2;
      if (this.scene.fog) {
        this.scene.fog.color.setHex(0x0b101b);
      }
    }
  }
  setVictoryAtmosphere() {
    this.bossArenaLight.color.setHex(0x38bdf8);
    this.bossArenaLight.intensity = 2.8;
    if (this.scene.fog) {
      this.scene.fog.color.setHex(0x101c2e);
    }
  }
  update(dt) {
    this.elapsed += dt;
    // Subtle firelight flicker
    this.watchfireLight.intensity = 2.2 + Math.sin(this.elapsed * 7.5) * 0.25 + Math.cos(this.elapsed * 13) * 0.12;
    this.forgeLight.intensity = 2.4 + Math.sin(this.elapsed * 9.0) * 0.3;
    this.shrineLight.intensity = 2.3 + Math.sin(this.elapsed * 3.2) * 0.35;
  }
}
exports.Lighting = Lighting;
  };
  __modules["scene/SceneManager"] = function(module, exports, require) {
"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.SceneManager = void 0;
var _three = _interopRequireDefault(require("../vendor/three"));
function _interopRequireDefault(obj) { return obj && obj.__esModule ? obj : { default: obj }; }
class SceneManager {
  bursts = [];
  rings = [];
  emberPoints = null;
  constructor(canvas) {
    this.scene = new _three.default.Scene();
    this.scene.background = new _three.default.Color(0x090d16);
    this.scene.fog = new _three.default.FogExp2(0x0b101b, 0.016);
    const w = window.innerWidth || 1280;
    const h = window.innerHeight || 720;
    this.camera = new _three.default.PerspectiveCamera(60, w / h, 0.1, 220);
    this.camera.position.set(0, 4, 49);
    this.renderer = new _three.default.WebGLRenderer({
      canvas,
      antialias: true
    });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    if (this.renderer.shadowMap) {
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = _three.default.PCFSoftShadowMap;
    }
    this.createAmbientEmbers();
    window.addEventListener('resize', () => this.onResize());
  }
  createAmbientEmbers() {
    const count = 90;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 90;
      positions[i * 3 + 1] = Math.random() * 14 + 0.5;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 120 - 10;
    }
    const geom = new _three.default.BufferGeometry();
    geom.setAttribute('position', new _three.default.Float32BufferAttribute(positions, 3));
    const mat = new _three.default.PointsMaterial({
      color: 0xff7b29,
      size: 0.18,
      transparent: true,
      opacity: 0.7
    });
    this.emberPoints = new _three.default.Points(geom, mat);
    this.scene.add(this.emberPoints);
  }
  spawnImpactParticles(x, y, z, colorHex, count = 10) {
    const geom = new _three.default.BoxGeometry(0.14, 0.14, 0.14);
    for (let i = 0; i < count; i++) {
      const mat = new _three.default.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.95
      });
      const mesh = new _three.default.Mesh(geom, mat);
      mesh.position.set(x, y, z);
      const angle = Math.random() * Math.PI * 2;
      const speed = 2.0 + Math.random() * 4.5;
      this.scene.add(mesh);
      this.bursts.push({
        mesh,
        vx: Math.cos(angle) * speed,
        vy: 1.8 + Math.random() * 3.8,
        vz: Math.sin(angle) * speed,
        life: 0,
        maxLife: 0.35 + Math.random() * 0.25
      });
    }
  }
  spawnShockwaveRing(x, y, z, colorHex, maxRadius = 6.0) {
    const geom = new _three.default.RingGeometry(0.4, 0.75, 16);
    const mat = new _three.default.MeshBasicMaterial({
      color: colorHex,
      side: _three.default.DoubleSide,
      transparent: true,
      opacity: 0.85
    });
    const mesh = new _three.default.Mesh(geom, mat);
    mesh.rotation.x = -Math.PI * 0.5;
    mesh.position.set(x, y + 0.12, z);
    this.scene.add(mesh);
    this.rings.push({
      mesh,
      life: 0,
      maxLife: 0.48,
      maxRadius
    });
  }
  updateEffects(dt) {
    if (this.emberPoints) {
      this.emberPoints.rotation.y += dt * 0.03;
    }
    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const b = this.bursts[i];
      b.life += dt;
      if (b.life >= b.maxLife) {
        this.scene.remove(b.mesh);
        this.bursts.splice(i, 1);
        continue;
      }
      b.vy -= 9.8 * dt;
      b.mesh.position.x += b.vx * dt;
      b.mesh.position.y = Math.max(0.05, b.mesh.position.y + b.vy * dt);
      b.mesh.position.z += b.vz * dt;
      b.mesh.rotation.x += dt * 6;
      b.mesh.rotation.y += dt * 6;
      b.mesh.material.opacity = 1 - b.life / b.maxLife;
    }
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life += dt;
      if (r.life >= r.maxLife) {
        this.scene.remove(r.mesh);
        this.rings.splice(i, 1);
        continue;
      }
      const progress = r.life / r.maxLife;
      const scale = 1 + progress * r.maxRadius;
      r.mesh.scale.set(scale, scale, 1);
      r.mesh.material.opacity = (1 - progress) * 0.85;
    }
  }
  onResize() {
    const w = window.innerWidth || 1280;
    const h = window.innerHeight || 720;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }
  render() {
    this.renderer.render(this.scene, this.camera);
  }
}
exports.SceneManager = SceneManager;
  };
  __modules["types/index"] = function(module, exports, require) {
"use strict";
  };
  __modules["ui/HUD"] = function(module, exports, require) {
"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.HUD = void 0;
class HUD {
  toastTimeout = null;
  constructor(state, weapons, inventory, playerStats, questManager) {
    this.state = state;
    this.weapons = weapons;
    this.inventory = inventory;
    this.playerStats = playerStats;
    this.questManager = questManager;
  }
  showToast(title, subtitle) {
    const box = document.getElementById('hud-toast');
    const titleEl = document.getElementById('hud-toast-title');
    const subEl = document.getElementById('hud-toast-sub');
    if (!box || !titleEl || !subEl) return;
    titleEl.textContent = title;
    subEl.textContent = subtitle;
    box.classList.add('visible');
    if (this.toastTimeout) clearTimeout(this.toastTimeout);
    this.toastTimeout = setTimeout(() => {
      box.classList.remove('visible');
    }, 3600);
  }
  update(interactionPrompt, boss, isPointerLocked) {
    const hudRoot = document.getElementById('hud-layer');
    if (!hudRoot) return;
    if (!this.state.isGameStarted || this.state.activeMenu === 'main_menu') {
      hudRoot.style.display = 'none';
      return;
    }
    hudRoot.style.display = 'block';
    const s = this.state.stats;
    const eqWeapon = this.weapons.getEquippedWeapon();

    // Bars
    const hpPct = Math.max(0, Math.min(100, s.health / s.maxHealth * 100));
    const stPct = Math.max(0, Math.min(100, s.stamina / s.maxStamina * 100));
    const xpPct = Math.max(0, Math.min(100, s.xp / s.xpToNext * 100));
    this.setStyleWidth('hud-hp-fill', `${hpPct}%`);
    this.setText('hud-hp-text', `${Math.ceil(s.health)} / ${s.maxHealth}`);
    this.setStyleWidth('hud-st-fill', `${stPct}%`);
    this.setText('hud-st-text', `${Math.floor(s.stamina)} / ${s.maxStamina}`);
    this.setStyleWidth('hud-xp-fill', `${xpPct}%`);
    this.setText('hud-xp-text', `LVL ${s.level} (${s.xp}/${s.xpToNext} XP)`);
    this.setText('hud-level-badge', `${s.level}`);

    // Resources & Equipment
    this.setText('hud-weapon-name', `${eqWeapon.name} +${eqWeapon.upgradeLevel}`);
    this.setText('hud-weapon-dmg', `${eqWeapon.baseDamage} DMG`);
    this.setText('hud-gold-val', `${s.gold}`);
    this.setText('hud-shard-val', `${s.corruptedShards}`);
    this.setText('hud-skill-pts', s.skillPoints > 0 ? `${s.skillPoints} Skill Pt Available [K]` : 'Skills [K]');

    // Potion & Ability Cooldowns
    const potCd = this.inventory.getPotionCooldown();
    this.setText('hud-potion-val', potCd > 0 ? `${s.potions} (${potCd.toFixed(1)}s)` : `${s.potions} / ${s.maxPotions} [F]`);
    const abCd = this.playerStats.abilityCooldownTimer;
    this.setText('hud-ability-val', abCd > 0 ? `Cooldown ${abCd.toFixed(1)}s` : 'Ready [Q]');
    this.setText('hud-rmb-mode', this.state.settings.rightClickMode === 'heavy' ? 'RMB: Heavy Cleave' : 'RMB: Guard Block');

    // Tracked Quest
    const tracked = this.questManager.getTrackedMainQuest();
    if (tracked) {
      this.setText('hud-quest-title', tracked.title);
      const objContainer = document.getElementById('hud-quest-objectives');
      if (objContainer) {
        objContainer.innerHTML = tracked.objectives.map(o => `<div class="hud-obj-item ${o.completed ? 'done' : ''}">
                <span>${o.completed ? '✓' : '◆'}</span> ${o.description}
              </div>`).join('');
      }
    } else {
      this.setText('hud-quest-title', 'Chapter 1 Objectives Complete');
    }

    // Interaction prompt
    const promptEl = document.getElementById('hud-interact-prompt');
    if (promptEl) {
      if (interactionPrompt && !this.state.inDialogue && !this.state.activeMenu) {
        promptEl.textContent = interactionPrompt;
        promptEl.style.display = 'block';
      } else {
        promptEl.style.display = 'none';
      }
    }

    // Boss Health Bar
    const bossBar = document.getElementById('hud-boss-bar');
    if (bossBar) {
      if (boss && boss.aiState !== 'dead' && !this.state.bossDefeated && (this.state.bossEncounterActive || boss.health < boss.maxHealth)) {
        bossBar.style.display = 'block';
        const bossPct = Math.max(0, Math.min(100, boss.health / boss.maxHealth * 100));
        this.setStyleWidth('hud-boss-fill', `${bossPct}%`);
        this.setText('hud-boss-name', boss.isPhaseTwo ? `${boss.archetype.name} — PHASE II: EMBERLORD` : boss.archetype.name);
        this.setText('hud-boss-hp', `${Math.ceil(boss.health)} / ${boss.maxHealth}`);
      } else {
        bossBar.style.display = 'none';
      }
    }

    // Pointer-lock hint banner
    const lockHint = document.getElementById('hud-pointer-hint');
    if (lockHint) {
      if (!this.state.activeMenu && !this.state.inDialogue && !isPointerLocked) {
        lockHint.style.display = 'block';
      } else {
        lockHint.style.display = 'none';
      }
    }
  }
  setText(id, text) {
    const el = document.getElementById(id);
    if (el && el.textContent !== text) el.textContent = text;
  }
  setStyleWidth(id, width) {
    const el = document.getElementById(id);
    if (el && el.style.width !== width) el.style.width = width;
  }
}
exports.HUD = HUD;
  };
  __modules["ui/InventoryUI"] = function(module, exports, require) {
"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.InventoryUI = void 0;
var _weapons = require("../data/weapons");
var _items = require("../data/items");
class InventoryUI {
  constructor(state, weapons, inventory, onStatusMessage) {
    this.state = state;
    this.weapons = weapons;
    this.inventory = inventory;
    this.onStatusMessage = onStatusMessage;
  }
  render() {
    const container = document.getElementById('modal-body-content');
    if (!container) return;
    const s = this.state.stats;
    const eqW = this.weapons.getEquippedWeapon();
    const eqA = this.weapons.getEquippedArmor();
    const lightCalculation = this.weapons.computeTotalAttackDamage(false, false);
    const weaponsHtml = Object.keys(_weapons.WEAPONS_DATA).map(wId => {
      const w = this.weapons.getWeaponWithStats(wId);
      const unlocked = s.unlockedWeapons.includes(wId);
      const isEquipped = s.equippedWeapon === wId;
      return `
          <div class="inv-card ${isEquipped ? 'equipped' : ''} ${!unlocked ? 'locked' : ''}">
            <div class="inv-card-header">
              <strong>${w.name} ${unlocked ? `+${w.upgradeLevel}` : '🔒'}</strong>
              <span class="badge">${w.baseDamage} Base DMG</span>
            </div>
            <p class="inv-desc">${w.description}</p>
            <div class="inv-meta">Effect: ${w.specialEffect} | Crit: +${Math.round(w.critChanceModifier * 100)}%</div>
            ${unlocked ? isEquipped ? `<button class="btn-gold btn-sm" disabled>Equipped</button>` : `<button class="btn-gold btn-sm" data-equip-weapon="${w.id}">Equip Weapon</button>` : `<div class="unlock-hint">Unlock: ${w.unlockCondition}</div>`}
          </div>
        `;
    }).join('');
    const armorsHtml = Object.keys(_weapons.ARMORS_DATA).map(aId => {
      const a = _weapons.ARMORS_DATA[aId];
      const unlocked = s.unlockedArmors.includes(aId);
      const isEquipped = s.equippedArmor === aId;
      return `
          <div class="inv-card ${isEquipped ? 'equipped' : ''} ${!unlocked ? 'locked' : ''}">
            <div class="inv-card-header">
              <strong>${a.name} ${!unlocked ? '🔒' : ''}</strong>
              <span class="badge">+${a.defenseBonus} DEF</span>
            </div>
            <p class="inv-desc">${a.description}</p>
            ${unlocked ? isEquipped ? `<button class="btn-gold btn-sm" disabled>Equipped</button>` : `<button class="btn-gold btn-sm" data-equip-armor="${a.id}">Equip Armor</button>` : `<div class="unlock-hint">Found in Chapter 1 Royal Guard Chest</div>`}
          </div>
        `;
    }).join('');
    const itemsHtml = Object.keys(_items.ITEMS_DATA).map(itemId => {
      const item = _items.ITEMS_DATA[itemId];
      const qty = this.state.inventoryItems[itemId] || 0;
      if (qty <= 0 && item.category !== 'consumable') return '';
      return `
          <div class="inv-item-row">
            <div>
              <span class="item-icon">${item.icon}</span>
              <strong>${item.name}</strong> (x${qty})
              <div class="inv-desc">${item.description}</div>
            </div>
            ${itemId === 'crimson_elixir' ? `<button class="btn-gold btn-sm" id="btn-inv-drink-potion">Drink [F]</button>` : ''}
          </div>
        `;
    }).join('');
    container.innerHTML = `
      <div class="panel-grid-2">
        <div class="panel-col">
          <h3>Kael — Character Statistics</h3>
          <div class="stat-grid">
            <div><span>Level:</span> <strong>${s.level} (${s.xp}/${s.xpToNext} XP)</strong></div>
            <div><span>Health:</span> <strong>${Math.ceil(s.health)} / ${s.maxHealth}</strong></div>
            <div><span>Stamina:</span> <strong>${Math.floor(s.stamina)} / ${s.maxStamina}</strong></div>
            <div><span>Attack Power:</span> <strong>${lightCalculation.damage}</strong></div>
            <div><span>Total Defense:</span> <strong>${this.weapons.computeTotalDefense()}</strong></div>
            <div><span>Crit Chance:</span> <strong>${Math.round((s.critChance + eqW.critChanceModifier + (s.skills.combat_lethal_precision || 0) * 0.06) * 100)}%</strong></div>
            <div><span>Equipped Blade:</span> <strong>${eqW.name} +${eqW.upgradeLevel}</strong></div>
            <div><span>Equipped Armor:</span> <strong>${eqA.name}</strong></div>
            <div><span>Gold Coins:</span> <strong class="gold-text">${s.gold}</strong></div>
            <div><span>Corrupted Shards:</span> <strong class="shard-text">${s.corruptedShards}</strong></div>
          </div>

          <h3 style="margin-top:16px;">Supplies, Relics & Key Items</h3>
          <div class="inv-items-list">${itemsHtml}</div>
        </div>

        <div class="panel-col">
          <h3>Weapons Arsenal</h3>
          <div class="inv-cards-scroll">${weaponsHtml}</div>
          <h3 style="margin-top:14px;">Armor & Pauldrons</h3>
          <div class="inv-cards-scroll">${armorsHtml}</div>
        </div>
      </div>
    `;
    container.querySelectorAll('[data-equip-weapon]').forEach(btn => {
      btn.addEventListener('click', () => {
        const wId = btn.getAttribute('data-equip-weapon');
        if (this.weapons.equipWeapon(wId)) {
          this.onStatusMessage(`Equipped ${_weapons.WEAPONS_DATA[wId].name}!`);
          this.render();
        }
      });
    });
    container.querySelectorAll('[data-equip-armor]').forEach(btn => {
      btn.addEventListener('click', () => {
        const aId = btn.getAttribute('data-equip-armor');
        if (this.weapons.equipArmor(aId)) {
          this.onStatusMessage(`Equipped ${_weapons.ARMORS_DATA[aId].name}!`);
          this.render();
        }
      });
    });
    const drinkBtn = document.getElementById('btn-inv-drink-potion');
    if (drinkBtn) {
      drinkBtn.addEventListener('click', () => {
        const res = this.inventory.useHealingPotion();
        this.onStatusMessage(res.message);
        this.render();
      });
    }
  }
}
exports.InventoryUI = InventoryUI;
  };
  __modules["ui/MenuManager"] = function(module, exports, require) {
"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.MenuManager = void 0;
class MenuManager {
  constructor(deps) {
    this.state = deps.state;
    this.saveManager = deps.saveManager;
    this.dialogueManager = deps.dialogueManager;
    this.inventoryUI = deps.inventoryUI;
    this.upgradeUI = deps.upgradeUI;
    this.questUI = deps.questUI;
    this.audio = deps.audio;
    this.getPlayerPosition = deps.getPlayerPosition;
    this.onStartNewGame = deps.onStartNewGame;
    this.onContinueGame = deps.onContinueGame;
    this.onRespawnCheckpoint = deps.onRespawnCheckpoint;
    this.bindMenuButtons();
  }
  bindMenuButtons() {
    const bind = (id, fn) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('click', fn);
    };
    bind('btn-new-game', () => {
      this.audio.initOnUserGesture();
      this.audio.playUIClick();
      this.onStartNewGame();
    });
    bind('btn-continue-game', () => {
      this.audio.initOnUserGesture();
      this.audio.playUIClick();
      this.onContinueGame();
    });
    bind('btn-reset-save', () => {
      this.audio.playUIClick();
      this.saveManager.deleteSave();
      this.refreshMainMenuState();
    });
    bind('btn-modal-close', () => {
      this.audio.playUIClick();
      this.closeActiveMenu();
    });

    // Tab navigation inside unified modal
    document.querySelectorAll('[data-menu-tab]').forEach(tabBtn => {
      tabBtn.addEventListener('click', () => {
        const tab = tabBtn.getAttribute('data-menu-tab');
        this.audio.playUIClick();
        this.openMenu(tab);
      });
    });
    bind('btn-dialogue-next', () => {
      this.dialogueManager.advanceLine();
    });
    bind('btn-respawn', () => {
      this.audio.playUIClick();
      this.onRespawnCheckpoint();
    });
    bind('btn-chapter-continue-explore', () => {
      this.audio.playUIClick();
      this.closeActiveMenu();
    });
  }
  refreshMainMenuState() {
    const contBtn = document.getElementById('btn-continue-game');
    if (contBtn) {
      contBtn.disabled = !this.saveManager.hasSave();
    }
  }
  toggleMenu(menuName) {
    if (menuName === 'escape') {
      if (this.state.inDialogue) {
        this.dialogueManager.closeDialogue();
        return;
      }
      if (this.state.activeMenu && this.state.activeMenu !== 'main_menu') {
        this.closeActiveMenu();
      } else {
        this.openMenu('pause');
      }
      return;
    }
    if (this.state.activeMenu === menuName) {
      this.closeActiveMenu();
    } else {
      this.openMenu(menuName);
    }
  }
  openMenu(menuName) {
    if (document.pointerLockElement && document.exitPointerLock) {
      try {
        document.exitPointerLock();
      } catch {}
    }
    this.state.activeMenu = menuName;
    this.state.isPaused = true;
    const mainMenu = document.getElementById('main-menu-overlay');
    const modalOverlay = document.getElementById('game-modal-overlay');
    const gameOverOverlay = document.getElementById('game-over-overlay');
    const chapterCompleteOverlay = document.getElementById('chapter-complete-overlay');
    if (mainMenu) mainMenu.style.display = menuName === 'main_menu' ? 'flex' : 'none';
    if (gameOverOverlay) gameOverOverlay.style.display = menuName === 'game_over' ? 'flex' : 'none';
    if (chapterCompleteOverlay) {
      chapterCompleteOverlay.style.display = menuName === 'chapter_complete' ? 'flex' : 'none';
    }
    const isModalTab = ['inventory', 'upgrades', 'quests', 'skills', 'map', 'pause'].includes(menuName);
    if (modalOverlay) {
      modalOverlay.style.display = isModalTab ? 'flex' : 'none';
    }
    if (isModalTab) {
      document.querySelectorAll('[data-menu-tab]').forEach(el => {
        const t = el.getAttribute('data-menu-tab');
        el.classList.toggle('active', t === menuName);
      });
      const titleEl = document.getElementById('modal-header-title');
      if (menuName === 'inventory') {
        if (titleEl) titleEl.textContent = 'INVENTORY & CHARACTER EQUIPMENT [I]';
        this.inventoryUI.render();
      } else if (menuName === 'upgrades') {
        if (titleEl) titleEl.textContent = 'OAKHAVEN BLACKSMITH FORGE';
        this.upgradeUI.render();
      } else if (menuName === 'quests') {
        if (titleEl) titleEl.textContent = 'QUEST JOURNAL & OBJECTIVES [J]';
        this.questUI.renderQuests();
      } else if (menuName === 'skills') {
        if (titleEl) titleEl.textContent = 'CONDUIT SKILL TREE [K]';
        this.questUI.renderSkillTree();
      } else if (menuName === 'map') {
        if (titleEl) titleEl.textContent = 'WORLD MAP & CAMPAIGN ATLAS [M]';
        const pos = this.getPlayerPosition();
        this.questUI.renderWorldMap({
          x: pos.x,
          z: pos.z
        });
      } else if (menuName === 'pause') {
        if (titleEl) titleEl.textContent = 'GAME PAUSED & SETTINGS [ESC]';
        this.renderPauseSettings();
      }
    }
  }
  renderPauseSettings() {
    const container = document.getElementById('modal-body-content');
    if (!container) return;
    const set = this.state.settings;
    container.innerHTML = `
      <div class="panel-grid-2">
        <div class="panel-col">
          <h3>Game Controls & Settings</h3>
          <div class="settings-row">
            <label>Master Volume (${Math.round(set.masterVolume * 100)}%)</label>
            <input type="range" id="rng-master-vol" min="0" max="1" step="0.05" value="${set.masterVolume}" />
          </div>
          <div class="settings-row">
            <label>Mute All Audio</label>
            <input type="checkbox" id="chk-mute" ${set.muted ? 'checked' : ''} />
          </div>
          <div class="settings-row">
            <label>Right Mouse Button Mode</label>
            <select id="sel-rmb-mode">
              <option value="heavy" ${set.rightClickMode === 'heavy' ? 'selected' : ''}>Heavy Cleave Attack</option>
              <option value="block" ${set.rightClickMode === 'block' ? 'selected' : ''}>Defensive Guard Block</option>
            </select>
          </div>
          <div class="settings-row">
            <label>Mouse Sensitivity (${set.mouseSensitivity.toFixed(1)}x)</label>
            <input type="range" id="rng-sens" min="0.4" max="2.2" step="0.1" value="${set.mouseSensitivity}" />
          </div>
          <div style="margin-top:18px; display:flex; gap:10px; flex-wrap:wrap;">
            <button class="btn-gold" id="btn-save-now">Save Progress Now</button>
            <button class="btn-gold" id="btn-resume-now">Resume Game</button>
            <button class="btn-danger" id="btn-return-title">Return to Title Screen</button>
          </div>
          <div id="pause-save-feedback" class="inv-meta" style="margin-top:10px;"></div>
        </div>
        <div class="panel-col">
          <h3>Keyboard & Mouse Reference</h3>
          <div class="stat-grid">
            <div><span>W / A / S / D</span> <strong>Move Character</strong></div>
            <div><span>Mouse Move</span> <strong>Rotate Camera</strong></div>
            <div><span>Left Click (LMB)</span> <strong>Light Attack Combo</strong></div>
            <div><span>Right Click (RMB)</span> <strong>Heavy Attack / Block</strong></div>
            <div><span>Spacebar</span> <strong>Dodge Roll (i-frames)</strong></div>
            <div><span>Left Shift</span> <strong>Sprint</strong></div>
            <div><span>Q Key</span> <strong>Shadow Pulse Ability</strong></div>
            <div><span>F Key</span> <strong>Drink Crimson Elixir</strong></div>
            <div><span>E Key</span> <strong>Interact / Talk / Loot</strong></div>
            <div><span>I / J / K / M</span> <strong>Inventory / Quests / Skills / Map</strong></div>
          </div>
        </div>
      </div>
    `;
    const volEl = document.getElementById('rng-master-vol');
    if (volEl) {
      volEl.addEventListener('input', () => {
        this.state.settings.masterVolume = parseFloat(volEl.value);
        this.audio.updateSettings();
        this.renderPauseSettings();
      });
    }
    const muteEl = document.getElementById('chk-mute');
    if (muteEl) {
      muteEl.addEventListener('change', () => {
        this.state.settings.muted = muteEl.checked;
        this.audio.updateSettings();
      });
    }
    const rmbEl = document.getElementById('sel-rmb-mode');
    if (rmbEl) {
      rmbEl.addEventListener('change', () => {
        this.state.settings.rightClickMode = rmbEl.value;
      });
    }
    const sensEl = document.getElementById('rng-sens');
    if (sensEl) {
      sensEl.addEventListener('input', () => {
        this.state.settings.mouseSensitivity = parseFloat(sensEl.value);
        this.renderPauseSettings();
      });
    }
    const saveBtn = document.getElementById('btn-save-now');
    if (saveBtn) {
      saveBtn.addEventListener('click', () => {
        this.saveManager.saveGame(this.getPlayerPosition());
        const fb = document.getElementById('pause-save-feedback');
        if (fb) fb.textContent = '✓ Progress saved to browser storage!';
      });
    }
    const resumeBtn = document.getElementById('btn-resume-now');
    if (resumeBtn) {
      resumeBtn.addEventListener('click', () => this.closeActiveMenu());
    }
    const titleBtn = document.getElementById('btn-return-title');
    if (titleBtn) {
      titleBtn.addEventListener('click', () => {
        this.saveManager.saveGame(this.getPlayerPosition());
        this.refreshMainMenuState();
        this.openMenu('main_menu');
      });
    }
  }
  closeActiveMenu() {
    this.state.activeMenu = null;
    this.state.isPaused = false;
    const mainMenu = document.getElementById('main-menu-overlay');
    const modalOverlay = document.getElementById('game-modal-overlay');
    const gameOverOverlay = document.getElementById('game-over-overlay');
    const chapterCompleteOverlay = document.getElementById('chapter-complete-overlay');
    if (mainMenu) mainMenu.style.display = 'none';
    if (modalOverlay) modalOverlay.style.display = 'none';
    if (gameOverOverlay) gameOverOverlay.style.display = 'none';
    if (chapterCompleteOverlay) chapterCompleteOverlay.style.display = 'none';
  }
  renderDialogueOverlay() {
    const overlay = document.getElementById('dialogue-overlay');
    if (!overlay) return;
    const node = this.dialogueManager.getCurrentNode();
    if (!this.state.inDialogue || !node) {
      overlay.style.display = 'none';
      return;
    }
    overlay.style.display = 'flex';
    const speakerEl = document.getElementById('dialogue-speaker');
    const textEl = document.getElementById('dialogue-text');
    const choicesEl = document.getElementById('dialogue-choices');
    const nextBtn = document.getElementById('btn-dialogue-next');
    if (speakerEl) {
      speakerEl.textContent = node.title ? `${node.speaker} — ${node.title}` : node.speaker;
    }
    if (textEl) {
      textEl.textContent = this.dialogueManager.getCurrentLine();
    }
    const onLast = this.dialogueManager.isOnLastLine();
    const hasChoices = onLast && node.choices && node.choices.length > 0;
    if (choicesEl) {
      if (hasChoices && node.choices) {
        choicesEl.innerHTML = node.choices.map((c, idx) => `<button class="btn-choice" data-choice-idx="${idx}">${c.text}</button>`).join('');
        choicesEl.querySelectorAll('[data-choice-idx]').forEach(btn => {
          btn.addEventListener('click', () => {
            const idx = parseInt(btn.getAttribute('data-choice-idx'), 10);
            this.dialogueManager.selectChoice(idx);
          });
        });
      } else {
        choicesEl.innerHTML = '';
      }
    }
    if (nextBtn) {
      nextBtn.style.display = hasChoices ? 'none' : 'inline-block';
      nextBtn.textContent = onLast ? 'Continue [E]' : 'Next [E]';
    }
  }
}
exports.MenuManager = MenuManager;
  };
  __modules["ui/QuestUI"] = function(module, exports, require) {
"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.QuestUI = void 0;
var _chapters = require("../data/chapters");
class QuestUI {
  skillFeedback = 'Spend Skill Points earned from leveling up to permanently enhance Kael’s Combat, Survival, and Conduit Magic.';
  constructor(state, questManager, skillTree) {
    this.state = state;
    this.questManager = questManager;
    this.skillTree = skillTree;
  }
  renderQuests() {
    const container = document.getElementById('modal-body-content');
    if (!container) return;
    const quests = this.questManager.getAllQuests();
    const html = quests.map(q => {
      if (q.status === 'locked') {
        return `
            <div class="inv-card locked">
              <div class="inv-card-header">
                <strong>🔒 ${q.title}</strong>
                <span class="badge">${q.isMainQuest ? 'Main Story' : 'Side Quest'}</span>
              </div>
              <p class="inv-desc">Complete prerequisite story objectives in Oakhaven to unlock.</p>
            </div>
          `;
      }
      return `
          <div class="inv-card ${q.status === 'completed' ? 'equipped' : ''}">
            <div class="inv-card-header">
              <strong>${q.status === 'completed' ? '✓ ' : '◆ '}${q.title}</strong>
              <span class="badge">${q.status === 'completed' ? 'Completed' : q.isMainQuest ? 'Main Quest' : 'Optional Quest'}</span>
            </div>
            <p class="inv-desc">${q.description}</p>
            <div class="quest-obj-list">
              ${q.objectives.map(o => `<div class="hud-obj-item ${o.completed ? 'done' : ''}">
                      ${o.completed ? '✓' : '○'} ${o.description}
                    </div>`).join('')}
            </div>
            <div class="inv-meta">
              Rewards: +${q.rewards.xp} XP, +${q.rewards.gold} Gold
              ${q.rewards.weaponId ? ', Embersteel Sword' : ''}
              ${q.rewards.armorId ? ', Ashwarden Plate' : ''}
            </div>
          </div>
        `;
    }).join('');
    container.innerHTML = `<div class="inv-cards-scroll">${html}</div>`;
  }
  renderSkillTree() {
    const container = document.getElementById('modal-body-content');
    if (!container) return;
    const nodes = this.skillTree.getNodes();
    const sp = this.state.stats.skillPoints;
    const renderBranch = (branch, title) => {
      const branchNodes = nodes.filter(n => n.branch === branch);
      return `
        <div class="skill-branch-col">
          <h4>${title}</h4>
          ${branchNodes.map(n => `
              <div class="inv-card ${n.currentRank > 0 ? 'equipped' : ''}">
                <div class="inv-card-header">
                  <strong>${n.name}</strong>
                  <span class="badge">Rank ${n.currentRank}/${n.maxRanks}</span>
                </div>
                <p class="inv-desc">${n.description}</p>
                ${n.currentRank >= n.maxRanks ? `<button class="btn-gold btn-sm" disabled>Mastered</button>` : `<button class="btn-gold btn-sm" data-learn-skill="${n.id}" ${sp < n.cost ? 'disabled' : ''}>
                        Unlock Rank (${n.cost} SP)
                      </button>`}
              </div>
            `).join('')}
        </div>
      `;
    };
    container.innerHTML = `
      <div class="forge-header-bar">
        <div>Available Skill Points: <strong class="gold-text">${sp} SP</strong></div>
        <div>Character Level: <strong>Level ${this.state.stats.level}</strong></div>
      </div>
      <div class="forge-feedback-banner">${this.skillFeedback}</div>
      <div class="skill-tree-grid">
        ${renderBranch('combat', '⚔️ Combat Mastery')}
        ${renderBranch('survival', '🛡️ Royal Guard Survival')}
        ${renderBranch('magic', '✨ Conduit Arcane Magic')}
      </div>
    `;
    container.querySelectorAll('[data-learn-skill]').forEach(btn => {
      btn.addEventListener('click', () => {
        const sId = btn.getAttribute('data-learn-skill');
        const res = this.skillTree.unlockSkill(sId);
        this.skillFeedback = res.message;
        this.renderSkillTree();
      });
    });
  }
  renderWorldMap(playerPos) {
    const container = document.getElementById('modal-body-content');
    if (!container) return;

    // Normalize player coordinates to tactical map percentages
    const mapX = Math.max(8, Math.min(92, (playerPos.x + 55) / 110 * 100));
    const mapY = Math.max(8, Math.min(92, (playerPos.z + 90) / 145 * 100));
    const chaptersHtml = _chapters.CHAPTERS_DATA.map(c => `
      <div class="inv-card ${c.id === 1 ? 'equipped' : 'locked'}">
        <div class="inv-card-header">
          <strong>${c.title}</strong>
          <span class="badge">${c.unlockedInBuild ? 'Active Chapter' : 'Campaign Stage ' + c.id}</span>
        </div>
        <div class="inv-meta">${c.subtitle} — Boss: ${c.bossName}</div>
        <p class="inv-desc">${c.settingDescription}</p>
      </div>
    `).join('');
    container.innerHTML = `
      <div class="panel-grid-2">
        <div class="panel-col">
          <h3>Tactical Map — Chapter 1: Oakhaven Ruins</h3>
          <div class="tactical-map-box">
            <div class="map-poi" style="left:50%; top:10%;">⛩️ Whispering Forest Gate (North)</div>
            <div class="map-poi" style="left:50%; top:24%; color:#f87171;">💀 Northern Sanctum (Captain Varek)</div>
            <div class="map-poi" style="left:28%; top:68%; color:#38bdf8;">✨ Ancient Guardian Shrine (West)</div>
            <div class="map-poi" style="left:65%; top:71%; color:#fb923c;">⚒️ Blacksmith Forge (East)</div>
            <div class="map-poi" style="left:48%; top:77%; color:#facc15;">🔥 Watchfire & Survivor Aldric</div>
            <div class="map-poi" style="left:75%; top:60%;">🐺 Eastern Woods Pack</div>
            <div class="map-player-dot" style="left:${mapX}%; top:${mapY}%;" title="Kael's Current Location">
              ▲ KAEL
            </div>
          </div>
        </div>
        <div class="panel-col">
          <h3>Eldoria Campaign Atlas (4 Stages)</h3>
          <div class="inv-cards-scroll">${chaptersHtml}</div>
        </div>
      </div>
    `;
  }
}
exports.QuestUI = QuestUI;
  };
  __modules["ui/UpgradeUI"] = function(module, exports, require) {
"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.UpgradeUI = void 0;
class UpgradeUI {
  feedbackMsg = 'Select an unlocked weapon to temper its blade with Gold and Corrupted Shards.';
  constructor(state, upgrades) {
    this.state = state;
    this.upgrades = upgrades;
  }
  render() {
    const container = document.getElementById('modal-body-content');
    if (!container) return;
    const s = this.state.stats;
    const rows = s.unlockedWeapons.map(wId => {
      const p = this.upgrades.getUpgradePreview(wId);
      const isEquipped = s.equippedWeapon === wId;
      return `
          <div class="inv-card ${isEquipped ? 'equipped' : ''}">
            <div class="inv-card-header">
              <strong>${p.name} (Level ${p.currentLevel} / ${p.maxLevel})</strong>
              <span class="badge">${isEquipped ? 'Equipped' : 'Unlocked'}</span>
            </div>
            <div class="upgrade-stats-row">
              <div>Current Damage: <strong>${p.currentDamage}</strong></div>
              <div>${p.isMax ? 'MAX LEVEL REACHED' : `Next Level Damage: <strong class="success-text">${p.nextDamage} (+${p.nextDamage - p.currentDamage})</strong>`}</div>
            </div>
            ${p.isMax ? `<button class="btn-gold btn-sm" disabled>Max Upgrade Level (Lv.5)</button>` : `
                <div class="upgrade-cost-row">
                  <span>Cost: <strong class="gold-text">${p.goldCost} Gold</strong> + <strong class="shard-text">${p.shardCost} Corrupted Shards</strong></span>
                  <button class="btn-gold btn-sm" data-upgrade-weapon="${wId}">
                    Temper Blade to Lv.${p.currentLevel + 1}
                  </button>
                </div>
              `}
          </div>
        `;
    }).join('');
    container.innerHTML = `
      <div class="forge-header-bar">
        <div>Available Gold: <strong class="gold-text">${s.gold}</strong></div>
        <div>Corrupted Shards: <strong class="shard-text">${s.corruptedShards}</strong></div>
      </div>
      <div class="forge-feedback-banner">${this.feedbackMsg}</div>
      <div class="inv-cards-scroll">${rows}</div>
    `;
    container.querySelectorAll('[data-upgrade-weapon]').forEach(btn => {
      btn.addEventListener('click', () => {
        const wId = btn.getAttribute('data-upgrade-weapon');
        const res = this.upgrades.upgradeWeapon(wId);
        this.feedbackMsg = res.message;
        this.render();
      });
    });
  }
}
exports.UpgradeUI = UpgradeUI;
  };
  __modules["utils/collision"] = function(module, exports, require) {
"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.CollisionWorld = void 0;
var _math = require("./math");
class CollisionWorld {
  colliders = [];
  worldBounds = {
    minX: -85,
    maxX: 85,
    minZ: -115,
    maxZ: 70
  };
  clear() {
    this.colliders = [];
  }
  setWorldBounds(minX, maxX, minZ, maxZ) {
    this.worldBounds = {
      minX,
      maxX,
      minZ,
      maxZ
    };
  }
  addBox(id, centerX, centerZ, width, depth, height = 4, tag = 'solid') {
    const hw = width * 0.5;
    const hd = depth * 0.5;
    this.colliders.push({
      id,
      minX: centerX - hw,
      maxX: centerX + hw,
      minZ: centerZ - hd,
      maxZ: centerZ + hd,
      height,
      tag
    });
  }
  removeColliderById(id) {
    this.colliders = this.colliders.filter(c => c.id !== id);
  }
  getColliders() {
    return this.colliders;
  }
  resolveCircleMovement(x, z, radius, ignoreTag) {
    let outX = (0, _math.clamp)(x, this.worldBounds.minX + radius, this.worldBounds.maxX - radius);
    let outZ = (0, _math.clamp)(z, this.worldBounds.minZ + radius, this.worldBounds.maxZ - radius);
    let collided = outX !== x || outZ !== z;
    for (let i = 0; i < this.colliders.length; i++) {
      const box = this.colliders[i];
      if (ignoreTag && box.tag === ignoreTag) continue;
      const closestX = (0, _math.clamp)(outX, box.minX, box.maxX);
      const closestZ = (0, _math.clamp)(outZ, box.minZ, box.maxZ);
      const dx = outX - closestX;
      const dz = outZ - closestZ;
      const distSq = dx * dx + dz * dz;
      if (distSq < radius * radius) {
        collided = true;
        const dist = Math.sqrt(distSq);
        if (dist > 0.0001) {
          const overlap = radius - dist;
          outX += dx / dist * overlap;
          outZ += dz / dist * overlap;
        } else {
          const leftPen = Math.abs(outX - box.minX);
          const rightPen = Math.abs(box.maxX - outX);
          const topPen = Math.abs(outZ - box.minZ);
          const bottomPen = Math.abs(box.maxZ - outZ);
          const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);
          if (minPen === leftPen) outX = box.minX - radius;else if (minPen === rightPen) outX = box.maxX + radius;else if (minPen === topPen) outZ = box.minZ - radius;else outZ = box.maxZ + radius;
        }
      }
    }
    return {
      x: outX,
      z: outZ,
      collided
    };
  }
  raycastCameraSegment(originX, originY, originZ, targetX, targetY, targetZ) {
    let minT = 1.0;
    const dx = targetX - originX;
    const dy = targetY - originY;
    const dz = targetZ - originZ;
    for (let i = 0; i < this.colliders.length; i++) {
      const box = this.colliders[i];
      const boxH = box.height ?? 4;
      if (boxH < 2.2) continue;
      let tmin = 0;
      let tmax = 1;
      if (Math.abs(dx) < 1e-6) {
        if (originX < box.minX || originX > box.maxX) continue;
      } else {
        let tx1 = (box.minX - originX) / dx;
        let tx2 = (box.maxX - originX) / dx;
        if (tx1 > tx2) {
          const tmp = tx1;
          tx1 = tx2;
          tx2 = tmp;
        }
        tmin = Math.max(tmin, tx1);
        tmax = Math.min(tmax, tx2);
        if (tmin > tmax) continue;
      }
      if (Math.abs(dz) < 1e-6) {
        if (originZ < box.minZ || originZ > box.maxZ) continue;
      } else {
        let tz1 = (box.minZ - originZ) / dz;
        let tz2 = (box.maxZ - originZ) / dz;
        if (tz1 > tz2) {
          const tmp = tz1;
          tz1 = tz2;
          tz2 = tmp;
        }
        tmin = Math.max(tmin, tz1);
        tmax = Math.min(tmax, tz2);
        if (tmin > tmax) continue;
      }
      const hitY = originY + dy * tmin;
      if (hitY <= boxH && tmin > 0.08 && tmin < minT) {
        minT = Math.max(0.25, tmin - 0.08);
      }
    }
    return minT;
  }
}
exports.CollisionWorld = CollisionWorld;
  };
  __modules["utils/math"] = function(module, exports, require) {
"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.clamp = clamp;
exports.dampAngle = dampAngle;
exports.distance2D = distance2D;
exports.lerp = lerp;
exports.normalizeAngle = normalizeAngle;
exports.randomRange = randomRange;
function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}
function lerp(a, b, t) {
  return a + (b - a) * clamp(t, 0, 1);
}
function dampAngle(current, target, lambda, dt) {
  let diff = (target - current + Math.PI) % (Math.PI * 2) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * (1 - Math.exp(-lambda * dt));
}
function distance2D(x1, z1, x2, z2) {
  const dx = x2 - x1;
  const dz = z2 - z1;
  return Math.sqrt(dx * dx + dz * dz);
}
function randomRange(min, max) {
  return min + Math.random() * (max - min);
}
function normalizeAngle(angle) {
  while (angle > Math.PI) angle -= Math.PI * 2;
  while (angle < -Math.PI) angle += Math.PI * 2;
  return angle;
}
  };
  __modules["vendor/three"] = function(module, exports, require) {
"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.default = exports.WebGLRenderer = exports.Vector3 = exports.Vector2 = exports.TorusGeometry = exports.SphereGeometry = exports.Scene = exports.RingGeometry = exports.PointsMaterial = exports.Points = exports.PointLight = exports.PlaneGeometry = exports.PerspectiveCamera = exports.PCFSoftShadowMap = exports.OctahedronGeometry = exports.Object3D = exports.MeshStandardMaterial = exports.MeshPhongMaterial = exports.MeshLambertMaterial = exports.MeshBasicMaterial = exports.Mesh = exports.MathUtils = exports.Material = exports.Light = exports.HemisphereLight = exports.Group = exports.FogExp2 = exports.Fog = exports.Float32BufferAttribute = exports.Euler = exports.DoubleSide = exports.DodecahedronGeometry = exports.DirectionalLight = exports.CylinderGeometry = exports.ConeGeometry = exports.Color = exports.Clock = exports.BufferGeometry = exports.BoxGeometry = exports.AmbientLight = exports.AdditiveBlending = exports.ACESFilmicToneMapping = void 0;
/**
 * Three.js Engine Adapter + Offline 3D WebGL/Canvas3D Fallback Engine
 * - Uses native global THREE if available in the browser (e.g., via CDN or local npm bundle).
 * - Automatically falls back to the built-in 3D Perspective Mesh/Light/Fog Engine when offline
 *   or in restricted sandbox environments so the 3D game always renders and plays at 60 FPS.
 */

const win = typeof window !== 'undefined' ? window : globalThis;
class Vector2 {
  constructor(x = 0, y = 0) {
    this.x = x;
    this.y = y;
  }
  set(x, y) {
    this.x = x;
    this.y = y;
    return this;
  }
  clone() {
    return new Vector2(this.x, this.y);
  }
}
exports.Vector2 = Vector2;
class Vector3 {
  constructor(x = 0, y = 0, z = 0) {
    this.x = x;
    this.y = y;
    this.z = z;
  }
  set(x, y, z) {
    this.x = x;
    this.y = y;
    this.z = z;
    return this;
  }
  copy(v) {
    this.x = v.x;
    this.y = v.y;
    this.z = v.z;
    return this;
  }
  clone() {
    return new Vector3(this.x, this.y, this.z);
  }
  add(v) {
    this.x += v.x;
    this.y += v.y;
    this.z += v.z;
    return this;
  }
  addScaledVector(v, s) {
    this.x += v.x * s;
    this.y += v.y * s;
    this.z += v.z * s;
    return this;
  }
  sub(v) {
    this.x -= v.x;
    this.y -= v.y;
    this.z -= v.z;
    return this;
  }
  subVectors(a, b) {
    this.x = a.x - b.x;
    this.y = a.y - b.y;
    this.z = a.z - b.z;
    return this;
  }
  multiplyScalar(s) {
    this.x *= s;
    this.y *= s;
    this.z *= s;
    return this;
  }
  length() {
    return Math.sqrt(this.x * this.x + this.y * this.y + this.z * this.z);
  }
  lengthSq() {
    return this.x * this.x + this.y * this.y + this.z * this.z;
  }
  normalize() {
    const len = this.length();
    if (len > 1e-6) {
      this.x /= len;
      this.y /= len;
      this.z /= len;
    }
    return this;
  }
  distanceTo(v) {
    const dx = this.x - v.x;
    const dy = this.y - v.y;
    const dz = this.z - v.z;
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
  }
  lerp(v, alpha) {
    this.x += (v.x - this.x) * alpha;
    this.y += (v.y - this.y) * alpha;
    this.z += (v.z - this.z) * alpha;
    return this;
  }
  dot(v) {
    return this.x * v.x + this.y * v.y + this.z * v.z;
  }
  crossVectors(a, b) {
    const ax = a.x,
      ay = a.y,
      az = a.z;
    const bx = b.x,
      by = b.y,
      bz = b.z;
    this.x = ay * bz - az * by;
    this.y = az * bx - ax * bz;
    this.z = ax * by - ay * bx;
    return this;
  }
}
exports.Vector3 = Vector3;
class Euler {
  constructor(x = 0, y = 0, z = 0, order = 'XYZ') {
    this.x = x;
    this.y = y;
    this.z = z;
    this.order = order;
  }
  set(x, y, z) {
    this.x = x;
    this.y = y;
    this.z = z;
    return this;
  }
  copy(e) {
    this.x = e.x;
    this.y = e.y;
    this.z = e.z;
    return this;
  }
}
exports.Euler = Euler;
class Color {
  r = 1;
  g = 1;
  b = 1;
  constructor(color) {
    if (color !== undefined) this.set(color);
  }
  set(color) {
    if (typeof color === 'number') {
      this.setHex(color);
    } else if (typeof color === 'string') {
      const m = /^#?([0-9a-f]{6})$/i.exec(color);
      if (m) this.setHex(parseInt(m[1], 16));
    } else if (color instanceof Color) {
      this.r = color.r;
      this.g = color.g;
      this.b = color.b;
    }
    return this;
  }
  setHex(hex) {
    const h = Math.floor(hex);
    this.r = (h >> 16 & 255) / 255;
    this.g = (h >> 8 & 255) / 255;
    this.b = (h & 255) / 255;
    return this;
  }
  getHex() {
    return Math.round(this.r * 255) << 16 | Math.round(this.g * 255) << 8 | Math.round(this.b * 255);
  }
  getStyle() {
    return `rgb(${Math.round(this.r * 255)},${Math.round(this.g * 255)},${Math.round(this.b * 255)})`;
  }
  clone() {
    const c = new Color();
    c.r = this.r;
    c.g = this.g;
    c.b = this.b;
    return c;
  }
}
exports.Color = Color;
class FogExp2 {
  constructor(color, density = 0.015) {
    this.color = new Color(color);
    this.density = density;
  }
}
exports.FogExp2 = FogExp2;
class Fog {
  constructor(color, near = 10, far = 100) {
    this.color = new Color(color);
    this.near = near;
    this.far = far;
  }
}
exports.Fog = Fog;
class BufferGeometry {
  vertices = [];
  faces = [];
  boundingSphereRadius = 1.5;
  attributes = {};
  parameters = {};
  setAttribute(name, attr) {
    this.attributes[name] = attr;
    if (name === 'position' && attr.array) {
      this.vertices = [];
      for (let i = 0; i < attr.array.length; i += 3) {
        this.vertices.push(new Vector3(attr.array[i], attr.array[i + 1], attr.array[i + 2]));
      }
    }
    return this;
  }
  computeVertexNormals() {}
  dispose() {}
}
exports.BufferGeometry = BufferGeometry;
class Float32BufferAttribute {
  needsUpdate = false;
  constructor(array, itemSize) {
    this.array = array instanceof Float32Array ? array : new Float32Array(array);
    this.itemSize = itemSize;
  }
}
exports.Float32BufferAttribute = Float32BufferAttribute;
class BoxGeometry extends BufferGeometry {
  constructor(width = 1, height = 1, depth = 1) {
    super();
    this.parameters = {
      width,
      height,
      depth
    };
    const hw = width * 0.5;
    const hh = height * 0.5;
    const hd = depth * 0.5;
    this.boundingSphereRadius = Math.sqrt(hw * hw + hh * hh + hd * hd);
    this.vertices = [new Vector3(-hw, -hh, hd), new Vector3(hw, -hh, hd), new Vector3(hw, hh, hd), new Vector3(-hw, hh, hd), new Vector3(-hw, -hh, -hd), new Vector3(hw, -hh, -hd), new Vector3(hw, hh, -hd), new Vector3(-hw, hh, -hd)];
    this.faces = [{
      a: 0,
      b: 1,
      c: 2
    }, {
      a: 0,
      b: 2,
      c: 3
    },
    // front
    {
      a: 1,
      b: 5,
      c: 6
    }, {
      a: 1,
      b: 6,
      c: 2
    },
    // right
    {
      a: 5,
      b: 4,
      c: 7
    }, {
      a: 5,
      b: 7,
      c: 6
    },
    // back
    {
      a: 4,
      b: 0,
      c: 3
    }, {
      a: 4,
      b: 3,
      c: 7
    },
    // left
    {
      a: 3,
      b: 2,
      c: 6
    }, {
      a: 3,
      b: 6,
      c: 7
    },
    // top
    {
      a: 4,
      b: 5,
      c: 1
    }, {
      a: 4,
      b: 1,
      c: 0
    } // bottom
    ];
  }
}
exports.BoxGeometry = BoxGeometry;
class PlaneGeometry extends BufferGeometry {
  constructor(width = 1, height = 1, widthSegments = 1, heightSegments = 1) {
    super();
    this.parameters = {
      width,
      height
    };
    const segX = Math.min(Math.max(1, widthSegments), 14);
    const segY = Math.min(Math.max(1, heightSegments), 14);
    const hw = width * 0.5;
    const hh = height * 0.5;
    this.boundingSphereRadius = Math.sqrt(hw * hw + hh * hh);
    for (let iy = 0; iy <= segY; iy++) {
      const y = (iy / segY - 0.5) * height;
      for (let ix = 0; ix <= segX; ix++) {
        const x = (ix / segX - 0.5) * width;
        this.vertices.push(new Vector3(x, -y, 0));
      }
    }
    for (let iy = 0; iy < segY; iy++) {
      for (let ix = 0; ix < segX; ix++) {
        const a = ix + (segX + 1) * iy;
        const b = ix + (segX + 1) * (iy + 1);
        const c = ix + 1 + (segX + 1) * (iy + 1);
        const d = ix + 1 + (segX + 1) * iy;
        this.faces.push({
          a,
          b,
          d: c
        });
        this.faces[this.faces.length - 1] = {
          a,
          b,
          c: d
        };
        this.faces.push({
          a: b,
          b: c,
          c: d
        });
      }
    }
  }
}
exports.PlaneGeometry = PlaneGeometry;
class CylinderGeometry extends BufferGeometry {
  constructor(radiusTop = 1, radiusBottom = 1, height = 1, radialSegments = 8) {
    super();
    this.parameters = {
      radiusTop,
      radiusBottom,
      height
    };
    const segs = Math.min(Math.max(5, radialSegments), 12);
    const hh = height * 0.5;
    this.boundingSphereRadius = Math.max(radiusTop, radiusBottom, hh) * 1.4;
    for (let i = 0; i < segs; i++) {
      const theta = i / segs * Math.PI * 2;
      const c = Math.cos(theta);
      const s = Math.sin(theta);
      this.vertices.push(new Vector3(c * radiusTop, hh, s * radiusTop));
      this.vertices.push(new Vector3(c * radiusBottom, -hh, s * radiusBottom));
    }
    const topCenter = this.vertices.length;
    this.vertices.push(new Vector3(0, hh, 0));
    const botCenter = this.vertices.length;
    this.vertices.push(new Vector3(0, -hh, 0));
    for (let i = 0; i < segs; i++) {
      const next = (i + 1) % segs;
      const t0 = i * 2;
      const b0 = i * 2 + 1;
      const t1 = next * 2;
      const b1 = next * 2 + 1;
      this.faces.push({
        a: t0,
        b: b0,
        c: t1
      });
      this.faces.push({
        a: b0,
        b: b1,
        c: t1
      });
      if (radiusTop > 0.01) this.faces.push({
        a: topCenter,
        b: t0,
        c: t1
      });
      if (radiusBottom > 0.01) this.faces.push({
        a: botCenter,
        b: b1,
        c: b0
      });
    }
  }
}
exports.CylinderGeometry = CylinderGeometry;
class ConeGeometry extends CylinderGeometry {
  constructor(radius = 1, height = 1, radialSegments = 8) {
    super(0.0, radius, height, radialSegments);
  }
}
exports.ConeGeometry = ConeGeometry;
class SphereGeometry extends BufferGeometry {
  constructor(radius = 1, widthSegments = 8, heightSegments = 6) {
    super();
    this.parameters = {
      radius
    };
    this.boundingSphereRadius = radius;
    const wSeg = Math.min(Math.max(5, widthSegments), 10);
    const hSeg = Math.min(Math.max(4, heightSegments), 8);
    for (let y = 0; y <= hSeg; y++) {
      const v = y / hSeg;
      const phi = v * Math.PI;
      for (let x = 0; x <= wSeg; x++) {
        const u = x / wSeg;
        const theta = u * Math.PI * 2;
        const vx = -radius * Math.cos(theta) * Math.sin(phi);
        const vy = radius * Math.cos(phi);
        const vz = radius * Math.sin(theta) * Math.sin(phi);
        this.vertices.push(new Vector3(vx, vy, vz));
      }
    }
    for (let y = 0; y < hSeg; y++) {
      for (let x = 0; x < wSeg; x++) {
        const a = y * (wSeg + 1) + x;
        const b = a + wSeg + 1;
        const c = a + 1;
        const d = b + 1;
        if (y !== 0) this.faces.push({
          a,
          b,
          c
        });
        if (y !== hSeg - 1) this.faces.push({
          a: c,
          b,
          c: d
        });
      }
    }
  }
}
exports.SphereGeometry = SphereGeometry;
class OctahedronGeometry extends SphereGeometry {
  constructor(radius = 1) {
    super(radius, 4, 2);
  }
}
exports.OctahedronGeometry = OctahedronGeometry;
class DodecahedronGeometry extends SphereGeometry {
  constructor(radius = 1) {
    super(radius, 6, 4);
  }
}
exports.DodecahedronGeometry = DodecahedronGeometry;
class RingGeometry extends BufferGeometry {
  constructor(innerRadius = 0.5, outerRadius = 1, thetaSegments = 12) {
    super();
    this.parameters = {
      innerRadius,
      outerRadius
    };
    this.boundingSphereRadius = outerRadius;
    const segs = Math.min(Math.max(6, thetaSegments), 16);
    for (let i = 0; i < segs; i++) {
      const a = i / segs * Math.PI * 2;
      const c = Math.cos(a);
      const s = Math.sin(a);
      this.vertices.push(new Vector3(c * innerRadius, s * innerRadius, 0));
      this.vertices.push(new Vector3(c * outerRadius, s * outerRadius, 0));
    }
    for (let i = 0; i < segs; i++) {
      const next = (i + 1) % segs;
      const i0 = i * 2;
      const o0 = i * 2 + 1;
      const i1 = next * 2;
      const o1 = next * 2 + 1;
      this.faces.push({
        a: i0,
        b: o0,
        c: o1
      });
      this.faces.push({
        a: i0,
        b: o1,
        c: i1
      });
    }
  }
}
exports.RingGeometry = RingGeometry;
class TorusGeometry extends RingGeometry {
  constructor(radius = 1, tube = 0.25, radialSegments = 8, tubularSegments = 12) {
    super(Math.max(0.05, radius - tube), radius + tube, tubularSegments);
  }
}
exports.TorusGeometry = TorusGeometry;
class Material {
  color = new Color(0xffffff);
  emissive = new Color(0x000000);
  emissiveIntensity = 0;
  roughness = 0.7;
  metalness = 0.2;
  opacity = 1;
  transparent = false;
  wireframe = false;
  side = 0;
  size = 0.15;
  blending = 1;
  depthWrite = true;
  constructor(params = {}) {
    if (params.color !== undefined) this.color.set(params.color);
    if (params.emissive !== undefined) this.emissive.set(params.emissive);
    if (params.emissiveIntensity !== undefined) this.emissiveIntensity = params.emissiveIntensity;
    if (params.roughness !== undefined) this.roughness = params.roughness;
    if (params.metalness !== undefined) this.metalness = params.metalness;
    if (params.opacity !== undefined) this.opacity = params.opacity;
    if (params.transparent !== undefined) this.transparent = params.transparent;
    if (params.wireframe !== undefined) this.wireframe = params.wireframe;
    if (params.side !== undefined) this.side = params.side;
    if (params.size !== undefined) this.size = params.size;
    if (params.blending !== undefined) this.blending = params.blending;
  }
  dispose() {}
}
exports.Material = Material;
class MeshStandardMaterial extends Material {}
exports.MeshStandardMaterial = MeshStandardMaterial;
class MeshBasicMaterial extends Material {}
exports.MeshBasicMaterial = MeshBasicMaterial;
class MeshLambertMaterial extends Material {}
exports.MeshLambertMaterial = MeshLambertMaterial;
class MeshPhongMaterial extends Material {}
exports.MeshPhongMaterial = MeshPhongMaterial;
class PointsMaterial extends Material {}
exports.PointsMaterial = PointsMaterial;
class Object3D {
  position = new Vector3(0, 0, 0);
  rotation = new Euler(0, 0, 0);
  scale = new Vector3(1, 1, 1);
  children = [];
  parent = null;
  visible = true;
  castShadow = false;
  receiveShadow = false;
  userData = {};
  name = '';
  add(...objs) {
    for (const o of objs) {
      if (!o) continue;
      if (o.parent) o.parent.remove(o);
      o.parent = this;
      this.children.push(o);
    }
    return this;
  }
  remove(...objs) {
    for (const o of objs) {
      const idx = this.children.indexOf(o);
      if (idx !== -1) {
        this.children.splice(idx, 1);
        o.parent = null;
      }
    }
    return this;
  }
  lookAt(x, y, z) {
    const tx = typeof x === 'number' ? x : x.x;
    const ty = typeof x === 'number' ? y ?? 0 : x.y;
    const tz = typeof x === 'number' ? z ?? 0 : x.z;
    const dx = tx - this.position.x;
    const dy = ty - this.position.y;
    const dz = tz - this.position.z;
    this.rotation.y = Math.atan2(dx, dz);
    const horiz = Math.sqrt(dx * dx + dz * dz);
    this.rotation.x = -Math.atan2(dy, Math.max(0.0001, horiz));
    this._lookTarget = new Vector3(tx, ty, tz);
  }
  traverse(cb) {
    cb(this);
    for (const c of this.children) c.traverse(cb);
  }
}
exports.Object3D = Object3D;
class Group extends Object3D {}
exports.Group = Group;
class Mesh extends Object3D {
  constructor(geometry, material) {
    super();
    this.geometry = geometry ?? new BoxGeometry(1, 1, 1);
    this.material = material ?? new MeshStandardMaterial();
  }
}
exports.Mesh = Mesh;
class Points extends Object3D {
  constructor(geometry, material) {
    super();
    this.geometry = geometry ?? new BufferGeometry();
    this.material = material ?? new PointsMaterial();
  }
}
exports.Points = Points;
class Scene extends Object3D {
  background = new Color(0x090c14);
  fog = null;
}
exports.Scene = Scene;
class PerspectiveCamera extends Object3D {
  constructor(fov = 60, aspect = 1.77, near = 0.1, far = 250) {
    super();
    this.fov = fov;
    this.aspect = aspect;
    this.near = near;
    this.far = far;
  }
  updateProjectionMatrix() {}
}
exports.PerspectiveCamera = PerspectiveCamera;
class Light extends Object3D {
  distance = 0;
  shadow = {
    mapSize: {
      width: 1024,
      height: 1024
    },
    camera: {
      near: 0.5,
      far: 120,
      left: -50,
      right: 50,
      top: 50,
      bottom: -50
    }
  };
  constructor(color = 0xffffff, intensity = 1, distance = 0) {
    super();
    this.color = new Color(color);
    this.intensity = intensity;
    this.distance = distance;
  }
}
exports.Light = Light;
class AmbientLight extends Light {}
exports.AmbientLight = AmbientLight;
class DirectionalLight extends Light {
  target = new Object3D();
}
exports.DirectionalLight = DirectionalLight;
class PointLight extends Light {}
exports.PointLight = PointLight;
class HemisphereLight extends Light {
  constructor(skyColor = 0xffffff, groundColor = 0x222222, intensity = 1) {
    super(skyColor, intensity);
    this.groundColor = new Color(groundColor);
  }
}
exports.HemisphereLight = HemisphereLight;
class Clock {
  lastTime = typeof performance !== 'undefined' ? performance.now() : Date.now();
  elapsedTime = 0;
  getDelta() {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const dt = Math.min(0.1, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.elapsedTime += dt;
    return dt;
  }
  getElapsedTime() {
    return this.elapsedTime;
  }
}
exports.Clock = Clock;
class WebGLRenderer {
  shadowMap = {
    enabled: true,
    type: 2
  };
  toneMapping = 0;
  toneMappingExposure = 1.0;
  ctx = null;
  width = 1280;
  height = 720;
  constructor(params = {}) {
    if (params.canvas) {
      this.domElement = params.canvas;
    } else if (typeof document !== 'undefined') {
      this.domElement = document.createElement('canvas');
    } else {
      this.domElement = {
        width: 1280,
        height: 720,
        style: {}
      };
    }
    if (this.domElement && typeof this.domElement.getContext === 'function') {
      this.ctx = this.domElement.getContext('2d');
    }
  }
  setSize(width, height) {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    if (this.domElement) {
      this.domElement.width = this.width;
      this.domElement.height = this.height;
    }
  }
  setPixelRatio(_ratio) {}
  render(scene, camera) {
    const ctx = this.ctx;
    if (!ctx) return;
    const W = this.width;
    const H = this.height;

    // Sky & Atmospheric Fog backdrop
    const bg = scene.background || new Color(0x090d16);
    const fogColor = scene.fog ? scene.fog.color : bg;
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, bg.getStyle());
    grad.addColorStop(0.55, fogColor.getStyle());
    grad.addColorStop(1, '#11161f');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Camera basis vectors
    const camPos = camera.position;
    const lookTarget = camera._lookTarget || new Vector3(camPos.x - Math.sin(camera.rotation.y) * Math.cos(camera.rotation.x), camPos.y + Math.sin(camera.rotation.x), camPos.z - Math.cos(camera.rotation.y) * Math.cos(camera.rotation.x));
    const forward = new Vector3().subVectors(lookTarget, camPos).normalize();
    const worldUp = new Vector3(0, 1, 0);
    const right = new Vector3().crossVectors(forward, worldUp).normalize();
    if (right.lengthSq() < 0.001) right.set(1, 0, 0);
    const up = new Vector3().crossVectors(right, forward).normalize();
    const fovRad = camera.fov * Math.PI / 180;
    const focal = H * 0.5 / Math.tan(fovRad * 0.5);

    // Collect lights
    const pointLights = [];
    let dirLight = null;
    scene.traverse(obj => {
      if (!obj.visible) return;
      if (obj instanceof PointLight) pointLights.push(obj);else if (obj instanceof DirectionalLight) dirLight = obj;
    });
    const lightDir = dirLight ? new Vector3(dirLight.position.x, dirLight.position.y, dirLight.position.z).normalize() : new Vector3(0.4, 0.85, 0.35).normalize();
    const tris = [];
    const particles = [];
    const transformHierarchy = (obj, px, py, pz, ry, rx, rz, sx, sy, sz) => {
      if (!obj.visible) return;
      const cosP = Math.cos(ry);
      const sinP = Math.sin(ry);
      const wx = px + (obj.position.x * cosP + obj.position.z * sinP) * sx;
      const wy = py + obj.position.y * sy;
      const wz = pz + (-obj.position.x * sinP + obj.position.z * cosP) * sz;
      const wry = ry + obj.rotation.y;
      const wrx = rx + obj.rotation.x;
      const wrz = rz + obj.rotation.z;
      const wsx = sx * obj.scale.x;
      const wsy = sy * obj.scale.y;
      const wsz = sz * obj.scale.z;
      if (obj instanceof Mesh && obj.geometry && obj.geometry.vertices.length > 0) {
        const geom = obj.geometry;
        const mat = obj.material || new MeshStandardMaterial();

        // Frustum sphere check
        const dxC = wx - camPos.x;
        const dyC = wy - camPos.y;
        const dzC = wz - camPos.z;
        const camZCenter = dxC * forward.x + dyC * forward.y + dzC * forward.z;
        const maxScale = Math.max(wsx, wsy, wsz);
        const radius = geom.boundingSphereRadius * maxScale;
        if (camZCenter + radius > 0.2 && camZCenter - radius < 115) {
          const cy = Math.cos(wry),
            syRot = Math.sin(wry);
          const cx = Math.cos(wrx),
            sxRot = Math.sin(wrx);
          const cz = Math.cos(wrz),
            szRot = Math.sin(wrz);
          const vLen = geom.vertices.length;
          const worldV = new Array(vLen);
          const camV = new Array(vLen);
          const screenX = new Array(vLen);
          const screenY = new Array(vLen);
          for (let i = 0; i < vLen; i++) {
            const lv = geom.vertices[i];
            let x = lv.x * wsx;
            let y = lv.y * wsy;
            let z = lv.z * wsz;

            // Rotate Z -> X -> Y
            if (wrz !== 0) {
              const nx = x * cz - y * szRot;
              const ny = x * szRot + y * cz;
              x = nx;
              y = ny;
            }
            if (wrx !== 0) {
              const ny = y * cx - z * sxRot;
              const nz = y * sxRot + z * cx;
              y = ny;
              z = nz;
            }
            if (wry !== 0) {
              const nx = x * cy + z * syRot;
              const nz = -x * syRot + z * cy;
              x = nx;
              z = nz;
            }
            const vwx = wx + x;
            const vwy = wy + y;
            const vwz = wz + z;
            worldV[i] = new Vector3(vwx, vwy, vwz);
            const rdx = vwx - camPos.x;
            const rdy = vwy - camPos.y;
            const rdz = vwz - camPos.z;
            const vxCam = rdx * right.x + rdy * right.y + rdz * right.z;
            const vyCam = rdx * up.x + rdy * up.y + rdz * up.z;
            const vzCam = rdx * forward.x + rdy * forward.y + rdz * forward.z;
            camV[i] = new Vector3(vxCam, vyCam, vzCam);
            const safeZ = Math.max(0.25, vzCam);
            screenX[i] = W * 0.5 + vxCam / safeZ * focal;
            screenY[i] = H * 0.5 - vyCam / safeZ * focal;
          }

          // Point light influence on object center
          let plR = 0,
            plG = 0,
            plB = 0;
          for (let p = 0; p < pointLights.length; p++) {
            const pl = pointLights[p];
            if (pl.intensity <= 0) continue;
            const pdx = wx - pl.position.x;
            const pdy = wy - pl.position.y;
            const pdz = wz - pl.position.z;
            const distSq = pdx * pdx + pdy * pdy + pdz * pdz;
            const maxD = pl.distance > 0 ? pl.distance : 18;
            if (distSq < maxD * maxD) {
              const falloff = 1 - Math.sqrt(distSq) / maxD;
              const atten = falloff * falloff * Math.min(0.38, pl.intensity * 0.14);
              plR += pl.color.r * atten;
              plG += pl.color.g * atten;
              plB += pl.color.b * atten;
            }
          }
          const fogFactor = Math.min(0.82, Math.max(0, (camZCenter - 18) / 85));
          for (let f = 0; f < geom.faces.length; f++) {
            const face = geom.faces[f];
            const c0 = camV[face.a];
            const c1 = camV[face.b];
            const c2 = camV[face.c];
            if (!c0 || !c1 || !c2) continue;
            if (c0.z < 0.25 && c1.z < 0.25 && c2.z < 0.25) continue;
            const sx0 = screenX[face.a],
              sy0 = screenY[face.a];
            const sx1 = screenX[face.b],
              sy1 = screenY[face.b];
            const sx2 = screenX[face.c],
              sy2 = screenY[face.c];

            // Backface culling (unless DoubleSide)
            const cross2D = (sx1 - sx0) * (sy2 - sy0) - (sy1 - sy0) * (sx2 - sx0);
            if (mat.side !== 2 && cross2D < -200000) continue;
            const w0 = worldV[face.a],
              w1 = worldV[face.b],
              w2 = worldV[face.c];
            const ux = w1.x - w0.x,
              uy = w1.y - w0.y,
              uz = w1.z - w0.z;
            const vx = w2.x - w0.x,
              vy = w2.y - w0.y,
              vz = w2.z - w0.z;
            let nx = uy * vz - uz * vy;
            let ny = uz * vx - ux * vz;
            let nz = ux * vy - uy * vx;
            const nLen = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
            nx /= nLen;
            ny /= nLen;
            nz /= nLen;
            const ndotl = Math.max(0, nx * lightDir.x + ny * lightDir.y + nz * lightDir.z);
            const shade = 0.38 + ndotl * 0.62;
            let r = mat.color.r * shade + mat.emissive.r * (mat.emissiveIntensity || 0.7) + plR;
            let g = mat.color.g * shade + mat.emissive.g * (mat.emissiveIntensity || 0.7) + plG;
            let b = mat.color.b * shade + mat.emissive.b * (mat.emissiveIntensity || 0.7) + plB;

            // Blend with atmospheric fog
            r = r * (1 - fogFactor) + fogColor.r * fogFactor;
            g = g * (1 - fogFactor) + fogColor.g * fogFactor;
            b = b * (1 - fogFactor) + fogColor.b * fogFactor;
            const ri = Math.min(255, Math.max(0, Math.round(r * 255)));
            const gi = Math.min(255, Math.max(0, Math.round(g * 255)));
            const bi = Math.min(255, Math.max(0, Math.round(b * 255)));
            tris.push({
              x0: sx0,
              y0: sy0,
              x1: sx1,
              y1: sy1,
              x2: sx2,
              y2: sy2,
              depth: (c0.z + c1.z + c2.z) * 0.3333,
              fill: `rgb(${ri},${gi},${bi})`,
              alpha: mat.transparent ? mat.opacity : 1
            });
          }
        }
      } else if (obj instanceof Points && obj.geometry) {
        const verts = obj.geometry.vertices;
        const mat = obj.material || new PointsMaterial();
        const col = mat.color.getStyle();
        for (let i = 0; i < verts.length; i++) {
          const v = verts[i];
          const rdx = wx + v.x - camPos.x;
          const rdy = wy + v.y - camPos.y;
          const rdz = wz + v.z - camPos.z;
          const vzCam = rdx * forward.x + rdy * forward.y + rdz * forward.z;
          if (vzCam <= 0.4 || vzCam > 90) continue;
          const vxCam = rdx * right.x + rdy * right.y + rdz * right.z;
          const vyCam = rdx * up.x + rdy * up.y + rdz * up.z;
          const sxP = W * 0.5 + vxCam / vzCam * focal;
          const syP = H * 0.5 - vyCam / vzCam * focal;
          const rad = Math.max(1.5, (mat.size || 0.18) * focal / vzCam);
          particles.push({
            x: sxP,
            y: syP,
            r: Math.min(18, rad),
            color: col,
            alpha: mat.transparent ? mat.opacity : 0.85,
            depth: vzCam
          });
        }
      }
      for (let i = 0; i < obj.children.length; i++) {
        transformHierarchy(obj.children[i], wx, wy, wz, wry, wrx, wrz, wsx, wsy, wsz);
      }
    };
    transformHierarchy(scene, 0, 0, 0, 0, 0, 0, 1, 1, 1);

    // Sort back-to-front (Painter's Algorithm)
    tris.sort((a, b) => b.depth - a.depth);
    for (let i = 0; i < tris.length; i++) {
      const t = tris[i];
      if (t.alpha < 0.99) ctx.globalAlpha = t.alpha;
      ctx.fillStyle = t.fill;
      ctx.strokeStyle = "rgba(8, 12, 20, 0.28)";
      ctx.lineWidth = 0.65;
      ctx.beginPath();
      ctx.moveTo(t.x0, t.y0);
      ctx.lineTo(t.x1, t.y1);
      ctx.lineTo(t.x2, t.y2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (t.alpha < 0.99) ctx.globalAlpha = 1.0;
    }

    // Draw particles
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1.0;
  }
}
exports.WebGLRenderer = WebGLRenderer;
const MathUtils = {
  clamp: (v, min, max) => Math.max(min, Math.min(max, v)),
  lerp: (a, b, t) => a + (b - a) * t,
  degToRad: d => d * Math.PI / 180,
  radToDeg: r => r * 180 / Math.PI
};
exports.MathUtils = MathUtils;
const PCFSoftShadowMap = 2;
exports.PCFSoftShadowMap = PCFSoftShadowMap;
const DoubleSide = 2;
exports.DoubleSide = DoubleSide;
const AdditiveBlending = 2;
exports.AdditiveBlending = AdditiveBlending;
const ACESFilmicToneMapping = 4;

// Export native window.THREE classes if loaded in an online browser, otherwise our built-in 3D engine
exports.ACESFilmicToneMapping = ACESFilmicToneMapping;
const T = win.THREE || {
  Vector2,
  Vector3,
  Euler,
  Color,
  Fog,
  FogExp2,
  BufferGeometry,
  Float32BufferAttribute,
  BoxGeometry,
  PlaneGeometry,
  CylinderGeometry,
  ConeGeometry,
  SphereGeometry,
  OctahedronGeometry,
  DodecahedronGeometry,
  RingGeometry,
  TorusGeometry,
  Material,
  MeshStandardMaterial,
  MeshBasicMaterial,
  MeshLambertMaterial,
  MeshPhongMaterial,
  PointsMaterial,
  Object3D,
  Group,
  Mesh,
  Points,
  Scene,
  PerspectiveCamera,
  AmbientLight,
  DirectionalLight,
  PointLight,
  HemisphereLight,
  Clock,
  WebGLRenderer,
  MathUtils,
  PCFSoftShadowMap,
  DoubleSide,
  AdditiveBlending,
  ACESFilmicToneMapping
};
var _default = T;
exports.default = _default;
  };
  __modules["world/Checkpoint"] = function(module, exports, require) {
"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.Checkpoint = void 0;
var _three = _interopRequireDefault(require("../vendor/three"));
function _interopRequireDefault(obj) { return obj && obj.__esModule ? obj : { default: obj }; }
class Checkpoint {
  constructor(id, name, x, z, scene, state, saveManager, audio, onToast) {
    this.id = id;
    this.name = name;
    this.x = x;
    this.z = z;
    this.state = state;
    this.saveManager = saveManager;
    this.audio = audio;
    this.onToast = onToast;
    const group = new _three.default.Group();
    group.position.set(x, 0, z);
    const baseMat = new _three.default.MeshStandardMaterial({
      color: 0x374151
    });
    const base = new _three.default.Mesh(new _three.default.CylinderGeometry(0.65, 0.85, 1.2, 8), baseMat);
    base.position.y = 0.6;
    group.add(base);
    const flameMat = new _three.default.MeshBasicMaterial({
      color: 0x38bdf8
    });
    this.beaconMesh = new _three.default.Mesh(new _three.default.OctahedronGeometry(0.35), flameMat);
    this.beaconMesh.position.y = 1.65;
    group.add(this.beaconMesh);
    scene.add(group);
  }
  activate(playerPos) {
    this.state.currentCheckpointId = this.id;
    this.state.activatedCheckpoints.add(this.id);
    this.state.playerSpawnPosition = {
      x: this.x,
      y: 0,
      z: this.z + 2.0
    };
    this.state.stats.health = this.state.stats.maxHealth;
    this.state.stats.stamina = this.state.stats.maxStamina;
    this.saveManager.saveGame(playerPos);
    this.audio.playPotionHeal();
    this.onToast(`CHECKPOINT ATTUNED: ${this.name}`, 'Health & Stamina restored. Game progress saved.');
  }
  update(dt) {
    if (this.beaconMesh) {
      this.beaconMesh.rotation.y += dt * 1.8;
    }
  }
}
exports.Checkpoint = Checkpoint;
  };
  __modules["world/Interactable"] = function(module, exports, require) {
"use strict";
  };
  __modules["world/LevelManager"] = function(module, exports, require) {
"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.LevelManager = void 0;
var _LootChest = require("./LootChest");
var _Checkpoint = require("./Checkpoint");
var _math = require("../utils/math");
class LevelManager {
  interactables = [];
  chests = [];
  checkpoints = [];
  constructor(scene, state, inventory, weapons, questManager, dialogue, saveManager, audio, callbacks) {
    this.state = state;
    this.dialogue = dialogue;
    this.questManager = questManager;
    this.onOpenForge = callbacks.onOpenForge;
    this.onOpenChapterComplete = callbacks.onOpenChapterComplete;
    this.onToast = callbacks.onToast;
    this.setupChapter1Interactables(scene, inventory, weapons, saveManager, audio);
  }
  setupChapter1Interactables(scene, inventory, weapons, saveManager, audio) {
    // 1. Survivor Aldric NPC
    this.interactables.push({
      id: 'npc_aldric',
      type: 'npc',
      x: -2.8,
      z: 20.5,
      radius: 3.4,
      getPrompt: () => 'Press [E] to speak with Survivor Aldric',
      onInteract: () => {
        if (this.state.bossDefeated) {
          this.dialogue.startDialogue('aldric_post_boss');
        } else if (!this.state.storyFlags.met_aldric) {
          this.dialogue.startDialogue('aldric_intro');
        } else {
          this.dialogue.startDialogue('aldric_followup');
        }
      }
    });

    // 2. Blacksmith Upgrade Forge
    this.interactables.push({
      id: 'upgrade_forge',
      type: 'forge',
      x: 14,
      z: 14,
      radius: 3.8,
      getPrompt: () => 'Press [E] to temper weapons at the Blacksmith Forge',
      onInteract: () => {
        this.questManager.recordObjectiveProgress('interact', 'upgrade_forge', 1);
        this.onOpenForge();
      }
    });

    // 3. Western Ancient Guardian Shrine
    this.interactables.push({
      id: 'shrine_chapter1',
      type: 'shrine',
      x: -22,
      z: 10,
      radius: 3.8,
      getPrompt: () => this.state.storyFlags.shrine_attuned ? 'Press [E] to meditate at the Guardian Shrine (Restores Health)' : 'Press [E] to commune with the Ancient Guardian Shrine',
      onInteract: () => {
        this.state.stats.health = this.state.stats.maxHealth;
        this.state.stats.stamina = this.state.stats.maxStamina;
        this.dialogue.startDialogue('shrine_dialogue');
      }
    });

    // 4. Loot Chests
    const chestConfigs = [{
      id: 'chest_village_armory',
      name: 'Royal Guard Armory Chest',
      x: -16,
      z: 26,
      gold: 65,
      shards: 2,
      potions: 1,
      armorId: 'ashwarden_plate'
    }, {
      id: 'chest_eastern_woods',
      name: 'Smuggler’s Iron Strongbox',
      x: 24,
      z: -4,
      gold: 85,
      shards: 2,
      potions: 1
    }, {
      id: 'chest_sanctum_approach',
      name: 'Sanctum Vanguard Cache',
      x: -14,
      z: -28,
      gold: 95,
      shards: 3,
      potions: 2
    }];
    for (const cfg of chestConfigs) {
      const chest = new _LootChest.LootChest(cfg, scene, this.state, inventory, weapons, this.questManager, audio, this.onToast);
      this.chests.push(chest);
      this.interactables.push({
        id: cfg.id,
        type: 'chest',
        x: cfg.x,
        z: cfg.z,
        radius: 2.8,
        getPrompt: () => chest.isOpened() ? null : `Press [E] to open ${cfg.name}`,
        onInteract: () => chest.open()
      });
    }

    // 5. Checkpoints
    const cpConfigs = [{
      id: 'cp_village_square',
      name: 'Oakhaven Watchfire Waystone',
      x: 3.5,
      z: 22
    }, {
      id: 'cp_sanctum_bridge',
      name: 'Northern Sanctum Waystone',
      x: 5.0,
      z: -31
    }];
    for (const c of cpConfigs) {
      const cp = new _Checkpoint.Checkpoint(c.id, c.name, c.x, c.z, scene, this.state, saveManager, audio, this.onToast);
      this.checkpoints.push(cp);
      this.interactables.push({
        id: c.id,
        type: 'checkpoint',
        x: c.x,
        z: c.z,
        radius: 2.8,
        getPrompt: () => `Press [E] to attune & save at ${c.name}`,
        onInteract: () => cp.activate({
          x: c.x,
          y: 0,
          z: c.z + 1.5
        })
      });
    }

    // 6. Chapter 1 Northern Exit Gate
    this.interactables.push({
      id: 'chapter1_exit_gate',
      type: 'gate',
      x: 0,
      z: -78,
      radius: 4.5,
      getPrompt: () => this.state.bossDefeated ? 'Press [E] to enter the Whispering Forest Gate (Complete Chapter 1)' : 'Sealed by Captain Varek’s Corruption — Defeat the Corrupted Captain first',
      onInteract: () => {
        if (!this.state.bossDefeated) {
          this.onToast('GATE SEALED', 'Defeat Varek, The Corrupted Captain to break the seal!');
          return;
        }
        this.questManager.recordObjectiveProgress('interact', 'chapter1_exit_gate', 1);
        this.state.chapterCompleted = true;
        this.onOpenChapterComplete();
      }
    });
  }
  syncAfterLoad() {
    for (const c of this.chests) {
      c.syncVisualState();
    }
  }
  findNearestInteractable(px, pz) {
    let best = null;
    let bestDist = Infinity;
    for (const item of this.interactables) {
      const prompt = item.getPrompt();
      if (!prompt) continue;
      const d = (0, _math.distance2D)(px, pz, item.x, item.z);
      if (d <= item.radius && d < bestDist) {
        best = item;
        bestDist = d;
      }
    }
    return best;
  }
  update(dt) {
    for (const c of this.chests) c.update(dt);
    for (const cp of this.checkpoints) cp.update(dt);
  }
}
exports.LevelManager = LevelManager;
  };
  __modules["world/LootChest"] = function(module, exports, require) {
"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.LootChest = void 0;
var _three = _interopRequireDefault(require("../vendor/three"));
function _interopRequireDefault(obj) { return obj && obj.__esModule ? obj : { default: obj }; }
class LootChest {
  constructor(config, scene, state, inventory, weapons, questManager, audio, onToast) {
    this.config = config;
    this.state = state;
    this.inventory = inventory;
    this.weapons = weapons;
    this.questManager = questManager;
    this.audio = audio;
    this.onToast = onToast;
    this.group = new _three.default.Group();
    this.group.position.set(config.x, 0, config.z);
    const woodMat = new _three.default.MeshStandardMaterial({
      color: 0x5c3a21,
      roughness: 0.8
    });
    const goldTrimMat = new _three.default.MeshStandardMaterial({
      color: 0xd97706,
      metalness: 0.7,
      roughness: 0.3
    });
    const glowMat = new _three.default.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.75
    });
    const base = new _three.default.Mesh(new _three.default.BoxGeometry(1.3, 0.75, 0.9), woodMat);
    base.position.y = 0.38;
    this.group.add(base);
    this.lidMesh = new _three.default.Mesh(new _three.default.BoxGeometry(1.36, 0.35, 0.96), goldTrimMat);
    this.lidMesh.position.y = 0.85;
    this.group.add(this.lidMesh);
    this.glowMesh = new _three.default.Mesh(new _three.default.OctahedronGeometry(0.22), glowMat);
    this.glowMesh.position.y = 1.45;
    this.group.add(this.glowMesh);
    scene.add(this.group);
    this.syncVisualState();
  }
  isOpened() {
    return this.state.openedChests.has(this.config.id);
  }
  syncVisualState() {
    const opened = this.isOpened();
    if (opened) {
      this.lidMesh.rotation.x = -0.85;
      this.lidMesh.position.z = -0.25;
      this.glowMesh.visible = false;
    } else {
      this.lidMesh.rotation.x = 0;
      this.lidMesh.position.z = 0;
      this.glowMesh.visible = true;
    }
  }
  open() {
    if (this.isOpened()) return;
    this.state.openedChests.add(this.config.id);
    this.syncVisualState();
    this.audio.playLootPickup();
    this.inventory.addGold(this.config.gold);
    this.inventory.addCorruptedShards(this.config.shards);
    if (this.config.potions) {
      this.inventory.addPotions(this.config.potions);
    }
    let extraText = '';
    if (this.config.armorId) {
      this.weapons.unlockArmor(this.config.armorId);
      this.weapons.equipArmor(this.config.armorId);
      extraText = ' + Ashwarden Vanguard Plate!';
    }
    this.questManager.recordObjectiveProgress('collect', 'loot_chest', 1);
    this.onToast(`CHEST OPENED: ${this.config.name}`, `+${this.config.gold} Gold, +${this.config.shards} Corrupted Shards` + (this.config.potions ? `, +${this.config.potions} Elixir` : '') + extraText);
  }
  update(dt) {
    if (this.glowMesh && this.glowMesh.visible) {
      this.glowMesh.rotation.y += dt * 2.2;
    }
  }
}
exports.LootChest = LootChest;
  };

  function __resolve(fromId, reqPath) {
    if (!reqPath.startsWith('.')) return reqPath;
    const fromParts = fromId.split('/');
    fromParts.pop();
    const reqParts = reqPath.replace(/\.ts$/, '').split('/');
    for (const p of reqParts) {
      if (p === '.' || p === '') continue;
      if (p === '..') fromParts.pop();
      else fromParts.push(p);
    }
    const candidate = fromParts.join('/');
    if (__modules[candidate]) return candidate;
    if (__modules[candidate + '/index']) return candidate + '/index';
    throw new Error('Module not found: ' + reqPath + ' (from ' + fromId + ') -> ' + candidate);
  }

  function __require(modId) {
    if (__cache[modId]) return __cache[modId].exports;
    const fn = __modules[modId];
    if (!fn) throw new Error('Unknown module ID: ' + modId);
    const module = { exports: {} };
    __cache[modId] = module;
    fn(module, module.exports, function(req) {
      return __require(__resolve(modId, req));
    });
    return module.exports;
  }

  __require('main');
})();
