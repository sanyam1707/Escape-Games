import { EnemyArchetypeId } from '../types';

export interface EnemyArchetypeConfig {
  id: EnemyArchetypeId;
  name: string;
  maxHealth: number;
  damage: number;
  moveSpeed: number;
  detectRange: number;
  attackRange: number;
  telegraphDuration: number;
  attackCooldown: number;
  xpReward: number;
  goldReward: [number, number];
  shardDropChance: number;
  scale: number;
  primaryColor: number;
  secondaryColor: number;
  eyeColor: number;
  isBoss?: boolean;
  rangedProjectile?: boolean;
}

export const ENEMY_ARCHETYPES: Record<EnemyArchetypeId, EnemyArchetypeConfig> = {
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
