import THREE from '../vendor/three';
import { GameState } from '../game/GameState';
import { InventorySystem } from '../progression/InventorySystem';
import { WeaponSystem } from '../progression/WeaponSystem';
import { QuestManager } from '../quests/QuestManager';
import { AudioManager } from '../audio/AudioManager';
import { ArmorId } from '../types';

export interface ChestRewardConfig {
  id: string;
  name: string;
  x: number;
  z: number;
  gold: number;
  shards: number;
  potions?: number;
  armorId?: ArmorId;
}

export class LootChest {
  public config: ChestRewardConfig;
  public group: any;
  private lidMesh: any;
  private glowMesh: any;
  private state: GameState;
  private inventory: InventorySystem;
  private weapons: WeaponSystem;
  private questManager: QuestManager;
  private audio: AudioManager;
  private onToast: (title: string, subtitle: string) => void;

  constructor(
    config: ChestRewardConfig,
    scene: any,
    state: GameState,
    inventory: InventorySystem,
    weapons: WeaponSystem,
    questManager: QuestManager,
    audio: AudioManager,
    onToast: (title: string, subtitle: string) => void
  ) {
    this.config = config;
    this.state = state;
    this.inventory = inventory;
    this.weapons = weapons;
    this.questManager = questManager;
    this.audio = audio;
    this.onToast = onToast;

    this.group = new THREE.Group();
    this.group.position.set(config.x, 0, config.z);

    const woodMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.8 });
    const goldTrimMat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      metalness: 0.7,
      roughness: 0.3
    });
    const glowMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.75
    });

    const base = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.75, 0.9), woodMat);
    base.position.y = 0.38;
    this.group.add(base);

    this.lidMesh = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.35, 0.96), goldTrimMat);
    this.lidMesh.position.y = 0.85;
    this.group.add(this.lidMesh);

    this.glowMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.22), glowMat);
    this.glowMesh.position.y = 1.45;
    this.group.add(this.glowMesh);

    scene.add(this.group);
    this.syncVisualState();
  }

  public isOpened(): boolean {
    return this.state.openedChests.has(this.config.id);
  }

  public syncVisualState(): void {
    const opened = this.isOpened();
    if (opened) {
      this.lidMesh.rotation.x = -0.85;
      this.lidMesh.position.z = -0.25;
      this.glowMesh.visible = false;
    } else {
      this.lidMesh.rotation.x = 0;
      this.lidMesh.position.z = 0;
      this.glowMesh.visible = true;
    }
  }

  public open(): void {
    if (this.isOpened()) return;
    this.state.openedChests.add(this.config.id);
    this.syncVisualState();
    this.audio.playLootPickup();

    this.inventory.addGold(this.config.gold);
    this.inventory.addCorruptedShards(this.config.shards);
    if (this.config.potions) {
      this.inventory.addPotions(this.config.potions);
    }
    let extraText = '';
    if (this.config.armorId) {
      this.weapons.unlockArmor(this.config.armorId);
      this.weapons.equipArmor(this.config.armorId);
      extraText = ' + Ashwarden Vanguard Plate!';
    }

    this.questManager.recordObjectiveProgress('collect', 'loot_chest', 1);
    this.onToast(
      `CHEST OPENED: ${this.config.name}`,
      `+${this.config.gold} Gold, +${this.config.shards} Corrupted Shards` +
        (this.config.potions ? `, +${this.config.potions} Elixir` : '') +
        extraText
    );
  }

  public update(dt: number): void {
    if (this.glowMesh && this.glowMesh.visible) {
      this.glowMesh.rotation.y += dt * 2.2;
    }
  }
}
