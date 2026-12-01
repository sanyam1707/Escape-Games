import { Enemy } from './Enemy';
import { EnemyArchetypeId } from '../types';
import { GameState } from '../game/GameState';

interface SpawnPoint {
  id: string;
  archetype: EnemyArchetypeId;
  x: number;
  z: number;
}

const CHAPTER1_SPAWNS: SpawnPoint[] = [
  // Village Square Patrols (3 Corrupted Soldiers for Main Quest 1)
  { id: 'enemy_soldier_1', archetype: 'corrupted_soldier', x: -5, z: 8 },
  { id: 'enemy_soldier_2', archetype: 'corrupted_soldier', x: 6, z: 5 },
  { id: 'enemy_soldier_3', archetype: 'corrupted_soldier', x: 0, z: -4 },

  // Eastern Woods Pack (2 Shadow Wolves for Side Quest 2)
  { id: 'enemy_wolf_1', archetype: 'shadow_wolf', x: 20, z: 4 },
  { id: 'enemy_wolf_2', archetype: 'shadow_wolf', x: 23, z: -8 },

  // Western Shrine Guard (1 Shadow Wolf)
  { id: 'enemy_wolf_3', archetype: 'shadow_wolf', x: -16, z: 4 },

  // Northern Bridge Vanguard (1 Corrupted Soldier + 1 Elite Hunter)
  { id: 'enemy_soldier_4', archetype: 'corrupted_soldier', x: -4, z: -18 },
  { id: 'enemy_hunter_1', archetype: 'elite_hunter', x: 3, z: -23 },

  // Northern Sanctum Boss: Varek, The Corrupted Captain
  { id: 'boss_varek', archetype: 'corrupted_captain', x: 0, z: -58 }
];

export class EnemySpawner {
  public enemies: Enemy[] = [];
  private scene: any;
  private state: GameState;

  constructor(scene: any, state: GameState) {
    this.scene = scene;
    this.state = state;
  }

  public spawnChapter1Enemies(): Enemy | null {
    this.clearEnemies();
    let bossEntity: Enemy | null = null;

    for (const sp of CHAPTER1_SPAWNS) {
      if (sp.archetype === 'corrupted_captain' && this.state.defeatedBosses.has('corrupted_captain')) {
        continue;
      }
      if (this.state.defeatedEnemies.has(sp.id)) {
        continue;
      }

      const enemy = new Enemy(sp.id, sp.archetype, sp.x, sp.z, this.scene);
      this.enemies.push(enemy);
      if (sp.archetype === 'corrupted_captain') {
        bossEntity = enemy;
      }
    }

    return bossEntity;
  }

  public clearEnemies(): void {
    for (const e of this.enemies) {
      this.scene.remove(e.group);
    }
    this.enemies = [];
  }

  public getLivingEnemies(): Enemy[] {
    return this.enemies.filter((e) => e.aiState !== 'dead');
  }
}
