import THREE from '../vendor/three';
import { GameState } from '../game/GameState';
import { SaveManager } from '../save/SaveManager';
import { AudioManager } from '../audio/AudioManager';

export class Checkpoint {
  public id: string;
  public name: string;
  public x: number;
  public z: number;
  private beaconMesh: any;
  private state: GameState;
  private saveManager: SaveManager;
  private audio: AudioManager;
  private onToast: (title: string, subtitle: string) => void;

  constructor(
    id: string,
    name: string,
    x: number,
    z: number,
    scene: any,
    state: GameState,
    saveManager: SaveManager,
    audio: AudioManager,
    onToast: (title: string, subtitle: string) => void
  ) {
    this.id = id;
    this.name = name;
    this.x = x;
    this.z = z;
    this.state = state;
    this.saveManager = saveManager;
    this.audio = audio;
    this.onToast = onToast;

    const group = new THREE.Group();
    group.position.set(x, 0, z);

    const baseMat = new THREE.MeshStandardMaterial({ color: 0x374151 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.85, 1.2, 8), baseMat);
    base.position.y = 0.6;
    group.add(base);

    const flameMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    this.beaconMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.35), flameMat);
    this.beaconMesh.position.y = 1.65;
    group.add(this.beaconMesh);

    scene.add(group);
  }

  public activate(playerPos: { x: number; y: number; z: number }): void {
    this.state.currentCheckpointId = this.id;
    this.state.activatedCheckpoints.add(this.id);
    this.state.playerSpawnPosition = { x: this.x, y: 0, z: this.z + 2.0 };
    this.state.stats.health = this.state.stats.maxHealth;
    this.state.stats.stamina = this.state.stats.maxStamina;
    this.saveManager.saveGame(playerPos);
    this.audio.playPotionHeal();
    this.onToast(`CHECKPOINT ATTUNED: ${this.name}`, 'Health & Stamina restored. Game progress saved.');
  }

  public update(dt: number): void {
    if (this.beaconMesh) {
      this.beaconMesh.rotation.y += dt * 1.8;
    }
  }
}
