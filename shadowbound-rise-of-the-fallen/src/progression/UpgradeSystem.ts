import { WeaponId } from '../types';
import { WEAPONS_DATA, calculateWeaponDamage, calculateUpgradeCost } from '../data/weapons';
import { GameState } from '../game/GameState';
import { AudioManager } from '../audio/AudioManager';
import { QuestManager } from '../quests/QuestManager';

export class UpgradeSystem {
  private state: GameState;
  private audio: AudioManager;
  private questManager: QuestManager;

  constructor(state: GameState, audio: AudioManager, questManager: QuestManager) {
    this.state = state;
    this.audio = audio;
    this.questManager = questManager;
  }

  public getUpgradePreview(weaponId: WeaponId) {
    const w = WEAPONS_DATA[weaponId];
    const currentLevel = this.state.stats.weaponUpgrades[weaponId] || 1;
    const isMax = currentLevel >= w.maxUpgradeLevel;
    const currentDamage = calculateWeaponDamage(weaponId, currentLevel);
    const nextDamage = isMax ? currentDamage : calculateWeaponDamage(weaponId, currentLevel + 1);
    const cost = calculateUpgradeCost(weaponId, currentLevel);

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
      canAfford:
        !isMax &&
        this.state.stats.gold >= cost.gold &&
        this.state.stats.corruptedShards >= cost.shards
    };
  }

  public upgradeWeapon(weaponId: WeaponId): { success: boolean; message: string } {
    const preview = this.getUpgradePreview(weaponId);
    if (preview.isMax) {
      return { success: false, message: `${preview.name} has already reached Maximum Level (${preview.maxLevel}).` };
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
