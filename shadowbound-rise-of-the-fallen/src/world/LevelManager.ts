import { InteractableEntity } from './Interactable';
import { LootChest, ChestRewardConfig } from './LootChest';
import { Checkpoint } from './Checkpoint';
import { GameState } from '../game/GameState';
import { InventorySystem } from '../progression/InventorySystem';
import { WeaponSystem } from '../progression/WeaponSystem';
import { QuestManager } from '../quests/QuestManager';
import { DialogueManager } from '../quests/DialogueManager';
import { SaveManager } from '../save/SaveManager';
import { AudioManager } from '../audio/AudioManager';
import { distance2D } from '../utils/math';

export class LevelManager {
  private interactables: InteractableEntity[] = [];
  private chests: LootChest[] = [];
  private checkpoints: Checkpoint[] = [];
  private state: GameState;
  private dialogue: DialogueManager;
  private questManager: QuestManager;
  private onOpenForge: () => void;
  private onOpenChapterComplete: () => void;
  private onToast: (title: string, subtitle: string) => void;

  constructor(
    scene: any,
    state: GameState,
    inventory: InventorySystem,
    weapons: WeaponSystem,
    questManager: QuestManager,
    dialogue: DialogueManager,
    saveManager: SaveManager,
    audio: AudioManager,
    callbacks: {
      onOpenForge: () => void;
      onOpenChapterComplete: () => void;
      onToast: (title: string, subtitle: string) => void;
    }
  ) {
    this.state = state;
    this.dialogue = dialogue;
    this.questManager = questManager;
    this.onOpenForge = callbacks.onOpenForge;
    this.onOpenChapterComplete = callbacks.onOpenChapterComplete;
    this.onToast = callbacks.onToast;

    this.setupChapter1Interactables(scene, inventory, weapons, saveManager, audio);
  }

  private setupChapter1Interactables(
    scene: any,
    inventory: InventorySystem,
    weapons: WeaponSystem,
    saveManager: SaveManager,
    audio: AudioManager
  ): void {
    // 1. Survivor Aldric NPC
    this.interactables.push({
      id: 'npc_aldric',
      type: 'npc',
      x: -2.8,
      z: 20.5,
      radius: 3.4,
      getPrompt: () => 'Press [E] to speak with Survivor Aldric',
      onInteract: () => {
        if (this.state.bossDefeated) {
          this.dialogue.startDialogue('aldric_post_boss');
        } else if (!this.state.storyFlags.met_aldric) {
          this.dialogue.startDialogue('aldric_intro');
        } else {
          this.dialogue.startDialogue('aldric_followup');
        }
      }
    });

    // 2. Blacksmith Upgrade Forge
    this.interactables.push({
      id: 'upgrade_forge',
      type: 'forge',
      x: 14,
      z: 14,
      radius: 3.8,
      getPrompt: () => 'Press [E] to temper weapons at the Blacksmith Forge',
      onInteract: () => {
        this.questManager.recordObjectiveProgress('interact', 'upgrade_forge', 1);
        this.onOpenForge();
      }
    });

    // 3. Western Ancient Guardian Shrine
    this.interactables.push({
      id: 'shrine_chapter1',
      type: 'shrine',
      x: -22,
      z: 10,
      radius: 3.8,
      getPrompt: () =>
        this.state.storyFlags.shrine_attuned
          ? 'Press [E] to meditate at the Guardian Shrine (Restores Health)'
          : 'Press [E] to commune with the Ancient Guardian Shrine',
      onInteract: () => {
        this.state.stats.health = this.state.stats.maxHealth;
        this.state.stats.stamina = this.state.stats.maxStamina;
        this.dialogue.startDialogue('shrine_dialogue');
      }
    });

    // 4. Loot Chests
    const chestConfigs: ChestRewardConfig[] = [
      {
        id: 'chest_village_armory',
        name: 'Royal Guard Armory Chest',
        x: -16,
        z: 26,
        gold: 65,
        shards: 2,
        potions: 1,
        armorId: 'ashwarden_plate'
      },
      {
        id: 'chest_eastern_woods',
        name: 'Smuggler’s Iron Strongbox',
        x: 24,
        z: -4,
        gold: 85,
        shards: 2,
        potions: 1
      },
      {
        id: 'chest_sanctum_approach',
        name: 'Sanctum Vanguard Cache',
        x: -14,
        z: -28,
        gold: 95,
        shards: 3,
        potions: 2
      }
    ];

    for (const cfg of chestConfigs) {
      const chest = new LootChest(
        cfg,
        scene,
        this.state,
        inventory,
        weapons,
        this.questManager,
        audio,
        this.onToast
      );
      this.chests.push(chest);
      this.interactables.push({
        id: cfg.id,
        type: 'chest',
        x: cfg.x,
        z: cfg.z,
        radius: 2.8,
        getPrompt: () => (chest.isOpened() ? null : `Press [E] to open ${cfg.name}`),
        onInteract: () => chest.open()
      });
    }

    // 5. Checkpoints
    const cpConfigs = [
      { id: 'cp_village_square', name: 'Oakhaven Watchfire Waystone', x: 3.5, z: 22 },
      { id: 'cp_sanctum_bridge', name: 'Northern Sanctum Waystone', x: 5.0, z: -31 }
    ];

    for (const c of cpConfigs) {
      const cp = new Checkpoint(
        c.id,
        c.name,
        c.x,
        c.z,
        scene,
        this.state,
        saveManager,
        audio,
        this.onToast
      );
      this.checkpoints.push(cp);
      this.interactables.push({
        id: c.id,
        type: 'checkpoint',
        x: c.x,
        z: c.z,
        radius: 2.8,
        getPrompt: () => `Press [E] to attune & save at ${c.name}`,
        onInteract: () => cp.activate({ x: c.x, y: 0, z: c.z + 1.5 })
      });
    }

    // 6. Chapter 1 Northern Exit Gate
    this.interactables.push({
      id: 'chapter1_exit_gate',
      type: 'gate',
      x: 0,
      z: -78,
      radius: 4.5,
      getPrompt: () =>
        this.state.bossDefeated
          ? 'Press [E] to enter the Whispering Forest Gate (Complete Chapter 1)'
          : 'Sealed by Captain Varek’s Corruption — Defeat the Corrupted Captain first',
      onInteract: () => {
        if (!this.state.bossDefeated) {
          this.onToast('GATE SEALED', 'Defeat Varek, The Corrupted Captain to break the seal!');
          return;
        }
        this.questManager.recordObjectiveProgress('interact', 'chapter1_exit_gate', 1);
        this.state.chapterCompleted = true;
        this.onOpenChapterComplete();
      }
    });
  }

  public syncAfterLoad(): void {
    for (const c of this.chests) {
      c.syncVisualState();
    }
  }

  public findNearestInteractable(px: number, pz: number): InteractableEntity | null {
    let best: InteractableEntity | null = null;
    let bestDist = Infinity;
    for (const item of this.interactables) {
      const prompt = item.getPrompt();
      if (!prompt) continue;
      const d = distance2D(px, pz, item.x, item.z);
      if (d <= item.radius && d < bestDist) {
        best = item;
        bestDist = d;
      }
    }
    return best;
  }

  public update(dt: number): void {
    for (const c of this.chests) c.update(dt);
    for (const cp of this.checkpoints) cp.update(dt);
  }
}
