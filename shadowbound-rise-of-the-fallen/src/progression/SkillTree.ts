import { SkillNode } from '../types';
import { GameState } from '../game/GameState';
import { AudioManager } from '../audio/AudioManager';

export const SKILL_TREE_NODES: SkillNode[] = [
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
  },
  {
    id: 'combat_heavy_cleave',
    branch: 'combat',
    name: 'Sundering Cleave',
    description: 'Increases Heavy Attack damage by +20% per rank.',
    cost: 1,
    maxRanks: 3,
    currentRank: 0,
    effectDescription: '+20% Heavy Attack Damage / rank'
  },
  {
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
  },
  {
    id: 'survival_alchemical_vigor',
    branch: 'survival',
    name: 'Alchemical Mastery',
    description: 'Crimson Elixirs restore +20 additional Health per rank.',
    cost: 1,
    maxRanks: 3,
    currentRank: 0,
    effectDescription: '+20 Potion Healing / rank'
  },
  {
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
  },
  {
    id: 'magic_rift_resonance',
    branch: 'magic',
    name: 'Rift Resonance',
    description: 'Reduces Shadow Pulse ability cooldown by 1.2 seconds per rank.',
    cost: 1,
    maxRanks: 3,
    currentRank: 0,
    effectDescription: '-1.2s Ability Cooldown / rank'
  },
  {
    id: 'magic_arcane_nova',
    branch: 'magic',
    name: 'Expanding Horizon',
    description: 'Increases Shadow Pulse area-of-effect radius by +1.2m per rank.',
    cost: 1,
    maxRanks: 2,
    currentRank: 0,
    effectDescription: '+1.2m Ability Radius / rank'
  }
];

export class SkillTreeSystem {
  private state: GameState;
  private audio: AudioManager;

  constructor(state: GameState, audio: AudioManager) {
    this.state = state;
    this.audio = audio;
  }

  public getNodes(): SkillNode[] {
    return SKILL_TREE_NODES.map((node) => ({
      ...node,
      currentRank: this.state.stats.skills[node.id] || 0
    }));
  }

  public getSkillRank(skillId: string): number {
    return this.state.stats.skills[skillId] || 0;
  }

  public unlockSkill(skillId: string): { success: boolean; message: string } {
    const node = SKILL_TREE_NODES.find((n) => n.id === skillId);
    if (!node) return { success: false, message: 'Unknown skill.' };

    const currentRank = this.state.stats.skills[skillId] || 0;
    if (currentRank >= node.maxRanks) {
      return { success: false, message: 'Skill already at maximum rank.' };
    }

    if (this.state.stats.skillPoints < node.cost) {
      return { success: false, message: 'Not enough Skill Points.' };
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
