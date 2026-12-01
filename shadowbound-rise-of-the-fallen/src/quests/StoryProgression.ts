import { GameState } from '../game/GameState';
import { QuestManager } from './QuestManager';
import { InventorySystem } from '../progression/InventorySystem';
import { WeaponSystem } from '../progression/WeaponSystem';

export class StoryProgression {
  private state: GameState;
  private questManager: QuestManager;
  private inventory: InventorySystem;
  private weapons: WeaponSystem;
  private onToast?: (title: string, subtitle: string) => void;
  private onBossStart?: () => void;
  private onChapterComplete?: () => void;

  constructor(
    state: GameState,
    questManager: QuestManager,
    inventory: InventorySystem,
    weapons: WeaponSystem
  ) {
    this.state = state;
    this.questManager = questManager;
    this.inventory = inventory;
    this.weapons = weapons;
  }

  public setCallbacks(callbacks: {
    onToast: (title: string, subtitle: string) => void;
    onBossStart: () => void;
    onChapterComplete: () => void;
  }): void {
    this.onToast = callbacks.onToast;
    this.onBossStart = callbacks.onBossStart;
    this.onChapterComplete = callbacks.onChapterComplete;
  }

  public handleDialogueAction(actionId: string): void {
    switch (actionId) {
      case 'grant_survivor_blessing':
        this.inventory.addPotions(1);
        this.inventory.addCorruptedShards(1);
        if (this.onToast) {
          this.onToast('SURVIVOR’S GIFT', 'Received +1 Crimson Elixir and +1 Corrupted Shard');
        }
        break;

      case 'complete_aldric_intro':
        this.state.storyFlags.met_aldric = true;
        this.questManager.recordObjectiveProgress('interact', 'npc_aldric', 1);
        break;

      case 'unlock_shadow_pulse':
        this.state.storyFlags.shrine_attuned = true;
        if (!this.state.stats.unlockedAbilities.includes('shadow_pulse')) {
          this.state.stats.unlockedAbilities.push('shadow_pulse');
        }
        this.questManager.recordObjectiveProgress('interact', 'shrine_chapter1', 1);
        if (this.onToast) {
          this.onToast('ARCANE ABILITY AWAKENED', 'Shadow Pulse [Q] empowered (+20% Conduit damage)');
        }
        break;

      case 'start_boss_fight':
        this.state.bossEncounterActive = true;
        if (this.onBossStart) this.onBossStart();
        break;

      case 'complete_boss_victory':
        if (!this.state.defeatedBosses.has('corrupted_captain')) {
          this.state.defeatedBosses.add('corrupted_captain');
        }
        this.state.bossDefeated = true;
        this.state.bossEncounterActive = false;
        this.weapons.unlockWeapon('embersteel_sword');
        this.weapons.equipWeapon('embersteel_sword');
        this.inventory.addItem('ancient_sword_fragment', 1);
        this.inventory.addItem('captain_orders', 1);
        this.questManager.recordObjectiveProgress('boss', 'corrupted_captain', 1);
        if (this.onToast) {
          this.onToast(
            'REWARD UNLOCKED: EMBERSTEEL SWORD',
            'Equipped Embersteel Sword & recovered First Ancient Sword Fragment!'
          );
        }
        break;
    }
  }
}
