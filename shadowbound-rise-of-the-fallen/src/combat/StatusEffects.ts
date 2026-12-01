import { Enemy } from '../enemies/Enemy';

export class StatusEffects {
  public static applyWeaponStatusEffects(enemy: Enemy, weaponId: string): void {
    if (weaponId === 'embersteel_sword') {
      enemy.burnTimer = 3.0;
    } else if (weaponId === 'frostfang_blade' && Math.random() < 0.35) {
      enemy.slowTimer = 3.0;
    }
  }
}
