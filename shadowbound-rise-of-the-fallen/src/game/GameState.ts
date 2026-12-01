import { PlayerStatsData, SaveDataSchema, SkillNode, WeaponId, ArmorId } from '../types';
import { GAME_CONFIG } from './GameConfig';
import { INITIAL_QUESTS } from '../data/quests';

export class GameState {
  public currentChapter = 1;
  public currentCheckpointId = 'cp_village_entrance';
  public playerSpawnPosition = { x: 0, y: 0, z: 42 };
  public isPaused = true;
  public isGameStarted = false;
  public activeMenu: string | null = 'main_menu';
  public inDialogue = false;
  public bossEncounterActive = false;
  public bossDefeated = false;
  public chapterCompleted = false;

  public stats: PlayerStatsData = this.createInitialStats();
  public inventoryItems: Record<string, number> = {
    crimson_elixir: 3,
    corrupted_shard: 2,
    eldorian_iron: 1
  };
  public openedChests: Set<string> = new Set();
  public activatedCheckpoints: Set<string> = new Set(['cp_village_entrance']);
  public defeatedEnemies: Set<string> = new Set();
  public defeatedBosses: Set<string> = new Set();
  public storyFlags: Record<string, boolean | string> = {};

  public settings = {
    masterVolume: 0.8,
    sfxVolume: 0.85,
    musicVolume: 0.5,
    muted: false,
    mouseSensitivity: 1.0,
    rightClickMode: 'heavy' as 'heavy' | 'block'
  };

  public createInitialStats(): PlayerStatsData {
    return {
      level: 1,
      xp: 0,
      xpToNext: 100,
      health: GAME_CONFIG.PLAYER.BASE_MAX_HEALTH,
      maxHealth: GAME_CONFIG.PLAYER.BASE_MAX_HEALTH,
      stamina: GAME_CONFIG.PLAYER.BASE_MAX_STAMINA,
      maxStamina: GAME_CONFIG.PLAYER.BASE_MAX_STAMINA,
      baseAttack: GAME_CONFIG.PLAYER.BASE_ATTACK,
      defense: GAME_CONFIG.PLAYER.BASE_DEFENSE,
      critChance: GAME_CONFIG.PLAYER.BASE_CRIT_CHANCE,
      moveSpeed: GAME_CONFIG.PLAYER.WALK_SPEED,
      skillPoints: 1,
      gold: 50,
      corruptedShards: 2,
      ironOre: 1,
      potions: 3,
      maxPotions: 5,
      equippedWeapon: 'rusted_sword',
      equippedArmor: 'worn_guard_armor',
      equippedAbility: 'shadow_pulse',
      unlockedWeapons: ['rusted_sword'],
      unlockedArmors: ['worn_guard_armor'],
      unlockedAbilities: ['shadow_pulse'],
      weaponUpgrades: {
        rusted_sword: 1,
        embersteel_sword: 1,
        frostfang_blade: 1,
        shadowblade: 1,
        eclipse_edge: 1
      },
      skills: {
        combat_light_mastery: 0,
        combat_heavy_cleave: 0,
        combat_lethal_precision: 0,
        survival_titan_blood: 0,
        survival_alchemical_vigor: 0,
        survival_wind_runner: 0,
        magic_conduit_surge: 0,
        magic_rift_resonance: 0,
        magic_arcane_nova: 0
      }
    };
  }

  public resetForNewGame(): void {
    this.currentChapter = 1;
    this.currentCheckpointId = 'cp_village_entrance';
    this.playerSpawnPosition = { x: 0, y: 0, z: 42 };
    this.stats = this.createInitialStats();
    this.inventoryItems = {
      crimson_elixir: 3,
      corrupted_shard: 2,
      eldorian_iron: 1
    };
    this.openedChests.clear();
    this.activatedCheckpoints = new Set(['cp_village_entrance']);
    this.defeatedEnemies.clear();
    this.defeatedBosses.clear();
    this.storyFlags = {};
    this.bossEncounterActive = false;
    this.bossDefeated = false;
    this.chapterCompleted = false;
  }
}
