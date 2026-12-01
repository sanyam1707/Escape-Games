import { WeaponId, WeaponData, ArmorId, ArmorData } from '../types';
import { WEAPONS_DATA, ARMORS_DATA, calculateWeaponDamage } from '../data/weapons';
import { GameState } from '../game/GameState';

export class WeaponSystem {
  private state: GameState;

  constructor(state: GameState) {
    this.state = state;
  }

  public getEquippedWeapon(): WeaponData {
    const id = this.state.stats.equippedWeapon;
    const base = WEAPONS_DATA[id] || WEAPONS_DATA.rusted_sword;
    const lvl = this.state.stats.weaponUpgrades[id] || 1;
    return {
      ...base,
      upgradeLevel: lvl,
      baseDamage: calculateWeaponDamage(id, lvl)
    };
  }

  public getWeaponWithStats(id: WeaponId): WeaponData {
    const base = WEAPONS_DATA[id];
    const lvl = this.state.stats.weaponUpgrades[id] || 1;
    return {
      ...base,
      upgradeLevel: lvl,
      baseDamage: calculateWeaponDamage(id, lvl)
    };
  }

  public getEquippedArmor(): ArmorData {
    return ARMORS_DATA[this.state.stats.equippedArmor] || ARMORS_DATA.worn_guard_armor;
  }

  public equipWeapon(id: WeaponId): boolean {
    if (!this.state.stats.unlockedWeapons.includes(id)) return false;
    this.state.stats.equippedWeapon = id;
    return true;
  }

  public unlockWeapon(id: WeaponId): boolean {
    if (!this.state.stats.unlockedWeapons.includes(id)) {
      this.state.stats.unlockedWeapons.push(id);
      return true;
    }
    return false;
  }

  public equipArmor(id: ArmorId): boolean {
    if (!this.state.stats.unlockedArmors.includes(id)) return false;
    this.state.stats.equippedArmor = id;
    return true;
  }

  public unlockArmor(id: ArmorId): boolean {
    if (!this.state.stats.unlockedArmors.includes(id)) {
      this.state.stats.unlockedArmors.push(id);
      return true;
    }
    return false;
  }

  public computeTotalAttackDamage(isHeavy = false, isEliteOrBoss = false): { damage: number; isCrit: boolean } {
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

    return { damage: Math.round(dmg), isCrit };
  }

  public computeTotalDefense(): number {
    const armor = this.getEquippedArmor();
    return this.state.stats.defense + armor.defenseBonus;
  }
}
