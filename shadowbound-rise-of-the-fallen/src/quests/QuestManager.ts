import { QuestData, QuestObjective } from '../types';
import { INITIAL_QUESTS } from '../data/quests';
import { GameState } from '../game/GameState';
import { ExperienceSystem } from '../progression/ExperienceSystem';
import { InventorySystem } from '../progression/InventorySystem';
import { WeaponSystem } from '../progression/WeaponSystem';
import { AudioManager } from '../audio/AudioManager';

export class QuestManager {
  private quests: QuestData[] = [];
  private state: GameState;
  private xpSystem: ExperienceSystem;
  private inventory: InventorySystem;
  private weapons: WeaponSystem;
  private audio: AudioManager;
  private onNotification?: (title: string, subtitle: string) => void;

  constructor(
    state: GameState,
    xpSystem: ExperienceSystem,
    inventory: InventorySystem,
    weapons: WeaponSystem,
    audio: AudioManager
  ) {
    this.state = state;
    this.xpSystem = xpSystem;
    this.inventory = inventory;
    this.weapons = weapons;
    this.audio = audio;
    this.resetQuests();
  }

  public setNotificationHandler(cb: (title: string, subtitle: string) => void): void {
    this.onNotification = cb;
  }

  public resetQuests(): void {
    this.quests = JSON.parse(JSON.stringify(INITIAL_QUESTS));
  }

  public getAllQuests(): QuestData[] {
    return this.quests;
  }

  public getActiveQuests(): QuestData[] {
    return this.quests.filter((q) => q.status === 'active');
  }

  public getTrackedMainQuest(): QuestData | undefined {
    return (
      this.quests.find((q) => q.isMainQuest && q.status === 'active') ||
      this.quests.find((q) => q.status === 'active')
    );
  }

  public recordObjectiveProgress(
    type: QuestObjective['type'],
    targetId: string,
    amount = 1
  ): void {
    let anyUpdated = false;

    for (const quest of this.quests) {
      if (quest.status !== 'active') continue;

      for (const obj of quest.objectives) {
        if (obj.completed) continue;
        if (obj.type === type && obj.targetId === targetId) {
          obj.currentCount = Math.min(obj.requiredCount, obj.currentCount + amount);
          // Update dynamic counter in description if formatted with (x/y)
          obj.description = obj.description.replace(
            /\(\d+\/\d+\)/,
            `(${obj.currentCount}/${obj.requiredCount})`
          );
          if (obj.currentCount >= obj.requiredCount) {
            obj.completed = true;
          }
          anyUpdated = true;
        }
      }

      if (quest.objectives.every((o) => o.completed)) {
        this.completeQuest(quest);
      }
    }

    if (anyUpdated) {
      this.checkUnlockedFollowupQuests();
    }
  }

  private completeQuest(quest: QuestData): void {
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
      this.onNotification(
        `QUEST COMPLETED: ${quest.title}`,
        `+${quest.rewards.xp} XP, +${quest.rewards.gold} Gold` +
          (quest.rewards.weaponId ? ', Unlocked Embersteel Sword!' : '')
      );
    }
  }

  private checkUnlockedFollowupQuests(): void {
    for (const quest of this.quests) {
      if (quest.status === 'locked' && quest.prerequisiteQuestId) {
        const prereq = this.quests.find((q) => q.id === quest.prerequisiteQuestId);
        if (prereq && prereq.status === 'completed') {
          quest.status = 'active';
          if (this.onNotification) {
            this.onNotification(`NEW QUEST: ${quest.title}`, quest.description);
          }
        }
      }
    }
  }

  public serializeState() {
    const out: Record<
      string,
      { status: 'locked' | 'active' | 'completed'; objectives: Record<string, { currentCount: number; completed: boolean }> }
    > = {};
    for (const q of this.quests) {
      const objs: Record<string, { currentCount: number; completed: boolean }> = {};
      for (const o of q.objectives) {
        objs[o.id] = { currentCount: o.currentCount, completed: o.completed };
      }
      out[q.id] = { status: q.status, objectives: objs };
    }
    return out;
  }

  public deserializeState(
    saved: Record<
      string,
      { status: 'locked' | 'active' | 'completed'; objectives: Record<string, { currentCount: number; completed: boolean }> }
    >
  ): void {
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
          o.description = o.description.replace(
            /\(\d+\/\d+\)/,
            `(${o.currentCount}/${o.requiredCount})`
          );
        }
      }
    }
  }
}
