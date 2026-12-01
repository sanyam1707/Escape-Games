import { Enemy } from './Enemy';
import { CollisionWorld } from '../utils/collision';
import { dampAngle, distance2D } from '../utils/math';

export interface EnemyProjectile {
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  damage: number;
  life: number;
  mesh: any;
}

export class EnemyAI {
  private collision: CollisionWorld;

  constructor(collision: CollisionWorld) {
    this.collision = collision;
  }

  public updateEnemy(
    enemy: Enemy,
    dt: number,
    playerPos: { x: number; y: number; z: number },
    playerAlive: boolean,
    onMeleeStrike: (enemy: Enemy, isBossAoE: boolean) => void,
    onSpawnProjectile: (enemy: Enemy, dirX: number, dirZ: number) => void
  ): void {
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
    const dist = distance2D(ex, ez, playerPos.x, playerPos.z);
    const dx = playerPos.x - ex;
    const dz = playerPos.z - ez;
    const targetYaw = Math.atan2(-dx, -dz);

    // Boss phase transition at 50% HP
    if (enemy.archetype.isBoss && !enemy.isPhaseTwo && enemy.health <= enemy.maxHealth * 0.5) {
      enemy.isPhaseTwo = true;
    }

    enemy.stateTimer += dt;

    switch (enemy.aiState) {
      case 'idle': {
        if (dist <= enemy.archetype.detectRange) {
          enemy.aiState = 'detect';
          enemy.stateTimer = 0;
        }
        break;
      }

      case 'detect': {
        enemy.group.rotation.y = dampAngle(enemy.group.rotation.y, targetYaw, 10, dt);
        if (enemy.stateTimer >= 0.2) {
          enemy.aiState = 'approach';
          enemy.stateTimer = 0;
        }
        break;
      }

      case 'approach': {
        if (dist > enemy.archetype.detectRange * 1.6 && !enemy.archetype.isBoss) {
          enemy.aiState = 'idle';
          break;
        }

        enemy.group.rotation.y = dampAngle(enemy.group.rotation.y, targetYaw, 10, dt);

        // Ranged projectile option for Elite Hunter & Boss when at medium distance
        if (
          enemy.archetype.rangedProjectile &&
          enemy.cooldownTimer <= 0 &&
          dist > enemy.archetype.attackRange * 1.4 &&
          dist < 13.5 &&
          Math.random() < dt * 1.1
        ) {
          enemy.aiState = 'telegraph';
          enemy.stateTimer = 0;
          enemy.hasTriggeredAttackHit = false;
          (enemy as any)._queuedRanged = true;
          break;
        }

        if (dist <= enemy.archetype.attackRange && enemy.cooldownTimer <= 0) {
          enemy.aiState = 'telegraph';
          enemy.stateTimer = 0;
          enemy.hasTriggeredAttackHit = false;
          (enemy as any)._queuedRanged = false;
          break;
        }

        // Move toward player with obstacle avoidance
        const slowMult = enemy.slowTimer > 0 ? 0.55 : 1.0;
        const phaseMult = enemy.isPhaseTwo ? 1.22 : 1.0;
        const speed = enemy.archetype.moveSpeed * slowMult * phaseMult;

        if (dist > enemy.archetype.attackRange * 0.8) {
          const nx = ex + (dx / Math.max(0.01, dist)) * speed * dt;
          const nz = ez + (dz / Math.max(0.01, dist)) * speed * dt;
          const res = this.collision.resolveCircleMovement(nx, nz, 0.65, 'npc');
          enemy.group.position.x = res.x;
          enemy.group.position.z = res.z;
        }
        break;
      }

      case 'telegraph': {
        enemy.group.rotation.y = dampAngle(enemy.group.rotation.y, targetYaw, 8, dt);
        const teleDur = enemy.isPhaseTwo
          ? enemy.archetype.telegraphDuration * 0.78
          : enemy.archetype.telegraphDuration;
        if (enemy.stateTimer >= teleDur) {
          enemy.aiState = 'attack';
          enemy.stateTimer = 0;
        }
        break;
      }

      case 'attack': {
        if (!enemy.hasTriggeredAttackHit && enemy.stateTimer >= 0.08) {
          enemy.hasTriggeredAttackHit = true;
          const isRanged = !!(enemy as any)._queuedRanged;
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
          enemy.cooldownTimer = enemy.isPhaseTwo
            ? enemy.archetype.attackCooldown * 0.75
            : enemy.archetype.attackCooldown;
        }
        break;
      }

      case 'recover': {
        if (enemy.stateTimer >= 0.4) {
          enemy.aiState = 'approach';
          enemy.stateTimer = 0;
        }
        break;
      }

      case 'stagger': {
        if (enemy.stateTimer >= 0.32) {
          enemy.aiState = 'approach';
          enemy.stateTimer = 0;
        }
        break;
      }
    }
  }
}
