import { WeaponData, WeaponId, ArmorData, ArmorId } from '../types';

export const WEAPONS_DATA: Record<WeaponId, WeaponData> = {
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

export const ARMORS_DATA: Record<ArmorId, ArmorData> = {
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

export function calculateWeaponDamage(weaponId: WeaponId, upgradeLevel: number): number {
  const base = WEAPONS_DATA[weaponId].baseDamage;
  // Each upgrade level increases weapon damage by +22%
  return Math.round(base * (1 + (upgradeLevel - 1) * 0.22));
}

export function calculateUpgradeCost(weaponId: WeaponId, currentLevel: number): { gold: number; shards: number } {
  const w = WEAPONS_DATA[weaponId];
  return {
    gold: Math.round(w.baseUpgradeGold * Math.pow(1.55, currentLevel - 1)),
    shards: w.baseUpgradeShards + (currentLevel - 1)
  };
}
