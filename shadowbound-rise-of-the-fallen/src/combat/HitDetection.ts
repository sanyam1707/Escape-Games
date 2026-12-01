import { Enemy } from '../enemies/Enemy';
import { distance2D, normalizeAngle } from '../utils/math';

export class HitDetection {
  /**
   * Checks if an enemy is within the player's melee attack cone and range.
   */
  public static isEnemyInMeleeArc(
    playerX: number,
    playerZ: number,
    playerYaw: number,
    enemy: Enemy,
    attackRange: number,
    maxHalfAngleRad = 1.25
  ): boolean {
    if (enemy.aiState === 'dead') return false;
    const ex = enemy.group.position.x;
    const ez = enemy.group.position.z;
    const dist = distance2D(playerX, playerZ, ex, ez);
    const enemyRadius = 0.65 * enemy.archetype.scale;

    if (dist > attackRange + enemyRadius) return false;

    // Facing check
    const dx = ex - playerX;
    const dz = ez - playerZ;
    const angleToEnemy = Math.atan2(-dx, -dz);
    const angleDiff = Math.abs(normalizeAngle(angleToEnemy - playerYaw));
    return angleDiff <= maxHalfAngleRad || dist < 1.35;
  }
}
