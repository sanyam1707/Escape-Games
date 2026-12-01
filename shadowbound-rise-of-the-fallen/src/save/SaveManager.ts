import { SaveDataSchema } from '../types';
import { GAME_CONFIG } from '../game/GameConfig';
import { GameState } from '../game/GameState';
import { QuestManager } from '../quests/QuestManager';

export class SaveManager {
  private state: GameState;
  private questManager: QuestManager;

  constructor(state: GameState, questManager: QuestManager) {
    this.state = state;
    this.questManager = questManager;
  }

  private memoryFallback: Record<string, string> = {};

  private getRawSave(): string | null {
    try {
      return localStorage.getItem(GAME_CONFIG.SAVE_KEY) || this.memoryFallback[GAME_CONFIG.SAVE_KEY] || null;
    } catch {
      return this.memoryFallback[GAME_CONFIG.SAVE_KEY] || null;
    }
  }

  private setRawSave(val: string): void {
    this.memoryFallback[GAME_CONFIG.SAVE_KEY] = val;
    try {
      localStorage.setItem(GAME_CONFIG.SAVE_KEY, val);
    } catch {}
  }

  public hasSave(): boolean {
    try {
      const raw = this.getRawSave();
      if (!raw) return false;
      const parsed = JSON.parse(raw) as SaveDataSchema;
      return parsed && parsed.version === GAME_CONFIG.SAVE_VERSION && !!parsed.stats;
    } catch {
      return false;
    }
  }

  public saveGame(playerPos: { x: number; y: number; z: number }): boolean {
    try {
      const data: SaveDataSchema = {
        version: GAME_CONFIG.SAVE_VERSION,
        timestamp: Date.now(),
        chapter: this.state.currentChapter,
        checkpointId: this.state.currentCheckpointId,
        playerPosition: {
          x: Math.round(playerPos.x * 100) / 100,
          y: Math.round(playerPos.y * 100) / 100,
          z: Math.round(playerPos.z * 100) / 100
        },
        stats: JSON.parse(JSON.stringify(this.state.stats)),
        inventoryItems: { ...this.state.inventoryItems },
        questStates: this.questManager.serializeState(),
        openedChests: Array.from(this.state.openedChests),
        activatedCheckpoints: Array.from(this.state.activatedCheckpoints),
        defeatedEnemies: Array.from(this.state.defeatedEnemies),
        defeatedBosses: Array.from(this.state.defeatedBosses),
        storyFlags: { ...this.state.storyFlags },
        settings: { ...this.state.settings }
      };
      this.setRawSave(JSON.stringify(data));
      return true;
    } catch (e) {
      console.warn('SaveManager: Failed to write save data:', e);
      return false;
    }
  }

  public loadGame(): SaveDataSchema | null {
    try {
      const raw = this.getRawSave();
      if (!raw) return null;
      const data = JSON.parse(raw) as SaveDataSchema;
      if (!data || data.version !== GAME_CONFIG.SAVE_VERSION || !data.stats) {
        return null;
      }

      this.state.currentChapter = data.chapter || 1;
      this.state.currentCheckpointId = data.checkpointId || 'cp_village_entrance';
      this.state.playerSpawnPosition = data.playerPosition || { x: 0, y: 0, z: 42 };
      this.state.stats = { ...this.state.createInitialStats(), ...data.stats };
      this.state.inventoryItems = data.inventoryItems || {};
      this.state.openedChests = new Set(data.openedChests || []);
      this.state.activatedCheckpoints = new Set(data.activatedCheckpoints || ['cp_village_entrance']);
      this.state.defeatedEnemies = new Set(data.defeatedEnemies || []);
      this.state.defeatedBosses = new Set(data.defeatedBosses || []);
      this.state.storyFlags = data.storyFlags || {};
      this.state.bossDefeated = this.state.defeatedBosses.has('corrupted_captain');
      if (data.settings) {
        this.state.settings = { ...this.state.settings, ...data.settings };
      }

      this.questManager.deserializeState(data.questStates || {});
      return data;
    } catch (e) {
      console.warn('SaveManager: Corrupted or invalid save data, ignoring:', e);
      return null;
    }
  }

  public deleteSave(): void {
    try {
      delete this.memoryFallback[GAME_CONFIG.SAVE_KEY];
      localStorage.removeItem(GAME_CONFIG.SAVE_KEY);
    } catch {}
  }
}
