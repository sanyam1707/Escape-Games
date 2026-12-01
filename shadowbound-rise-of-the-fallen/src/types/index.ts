export type WeaponId =
  | 'rusted_sword'
  | 'embersteel_sword'
  | 'frostfang_blade'
  | 'shadowblade'
  | 'eclipse_edge';

export type ArmorId =
  | 'worn_guard_armor'
  | 'ashwarden_plate'
  | 'shadowstalker_mail';

export type AbilityId =
  | 'shadow_pulse'
  | 'void_tempest'
  | 'eclipse_nova';

export type EnemyArchetypeId =
  | 'corrupted_soldier'
  | 'shadow_wolf'
  | 'elite_hunter'
  | 'corrupted_captain';

export type CombatState =
  | 'idle'
  | 'moving'
  | 'attacking_light'
  | 'attacking_heavy'
  | 'dodging'
  | 'blocking'
  | 'ability'
  | 'staggered'
  | 'dead';

export type EnemyAIState =
  | 'idle'
  | 'detect'
  | 'approach'
  | 'telegraph'
  | 'attack'
  | 'recover'
  | 'stagger'
  | 'dead';

export interface WeaponData {
  id: WeaponId;
  name: string;
  description: string;
  baseDamage: number;
  attackSpeedModifier: number;
  critChanceModifier: number;
  specialEffect: string;
  particleColor: number;
  bladeColor: number;
  emissiveColor: number;
  upgradeLevel: number;
  maxUpgradeLevel: number;
  baseUpgradeGold: number;
  baseUpgradeShards: number;
  unlockCondition: string;
  chapterUnlocked: number;
}

export interface ArmorData {
  id: ArmorId;
  name: string;
  description: string;
  defenseBonus: number;
  maxHealthBonus: number;
  staminaRegenBonus: number;
}

export interface ItemData {
  id: string;
  name: string;
  description: string;
  category: 'consumable' | 'material' | 'key_item' | 'relic';
  icon: string;
  healAmount?: number;
}

export interface SkillNode {
  id: string;
  branch: 'combat' | 'survival' | 'magic';
  name: string;
  description: string;
  cost: number;
  maxRanks: number;
  currentRank: number;
  effectDescription: string;
}

export interface PlayerStatsData {
  level: number;
  xp: number;
  xpToNext: number;
  health: number;
  maxHealth: number;
  stamina: number;
  maxStamina: number;
  baseAttack: number;
  defense: number;
  critChance: number;
  moveSpeed: number;
  skillPoints: number;
  gold: number;
  corruptedShards: number;
  ironOre: number;
  potions: number;
  maxPotions: number;
  equippedWeapon: WeaponId;
  equippedArmor: ArmorId;
  equippedAbility: AbilityId;
  unlockedWeapons: WeaponId[];
  unlockedArmors: ArmorId[];
  unlockedAbilities: AbilityId[];
  weaponUpgrades: Record<WeaponId, number>;
  skills: Record<string, number>;
}

export interface QuestObjective {
  id: string;
  description: string;
  type: 'defeat' | 'collect' | 'interact' | 'discover' | 'boss' | 'return';
  targetId: string;
  currentCount: number;
  requiredCount: number;
  completed: boolean;
}

export interface QuestData {
  id: string;
  title: string;
  description: string;
  chapter: number;
  isMainQuest: boolean;
  giver: string;
  prerequisiteQuestId?: string;
  objectives: QuestObjective[];
  rewards: {
    xp: number;
    gold: number;
    shards?: number;
    potions?: number;
    weaponId?: WeaponId;
    armorId?: ArmorId;
    itemId?: string;
  };
  status: 'locked' | 'active' | 'completed';
}

export interface DialogueChoice {
  text: string;
  nextNodeId: string;
  actionId?: string;
  choiceFlag?: string;
}

export interface DialogueNode {
  id: string;
  speaker: string;
  title?: string;
  lines: string[];
  choices?: DialogueChoice[];
  onCompleteAction?: string;
}

export interface ColliderBox {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  height?: number;
  tag?: string;
}

export interface SaveDataSchema {
  version: number;
  timestamp: number;
  chapter: number;
  checkpointId: string;
  playerPosition: { x: number; y: number; z: number };
  stats: PlayerStatsData;
  inventoryItems: Record<string, number>;
  questStates: Record<string, {
    status: 'locked' | 'active' | 'completed';
    objectives: Record<string, { currentCount: number; completed: boolean }>;
  }>;
  openedChests: string[];
  activatedCheckpoints: string[];
  defeatedEnemies: string[];
  defeatedBosses: string[];
  storyFlags: Record<string, boolean | string>;
  settings: {
    masterVolume: number;
    sfxVolume: number;
    musicVolume: number;
    muted: boolean;
    mouseSensitivity: number;
    rightClickMode: 'heavy' | 'block';
  };
}
