import { GameState } from '../game/GameState';
import { SaveManager } from '../save/SaveManager';
import { DialogueManager } from '../quests/DialogueManager';
import { InventoryUI } from './InventoryUI';
import { UpgradeUI } from './UpgradeUI';
import { QuestUI } from './QuestUI';
import { AudioManager } from '../audio/AudioManager';

export class MenuManager {
  private state: GameState;
  private saveManager: SaveManager;
  private dialogueManager: DialogueManager;
  private inventoryUI: InventoryUI;
  private upgradeUI: UpgradeUI;
  private questUI: QuestUI;
  private audio: AudioManager;

  private getPlayerPosition: () => { x: number; y: number; z: number };
  private onStartNewGame: () => void;
  private onContinueGame: () => void;
  private onRespawnCheckpoint: () => void;

  constructor(deps: {
    state: GameState;
    saveManager: SaveManager;
    dialogueManager: DialogueManager;
    inventoryUI: InventoryUI;
    upgradeUI: UpgradeUI;
    questUI: QuestUI;
    audio: AudioManager;
    getPlayerPosition: () => { x: number; y: number; z: number };
    onStartNewGame: () => void;
    onContinueGame: () => void;
    onRespawnCheckpoint: () => void;
  }) {
    this.state = deps.state;
    this.saveManager = deps.saveManager;
    this.dialogueManager = deps.dialogueManager;
    this.inventoryUI = deps.inventoryUI;
    this.upgradeUI = deps.upgradeUI;
    this.questUI = deps.questUI;
    this.audio = deps.audio;
    this.getPlayerPosition = deps.getPlayerPosition;
    this.onStartNewGame = deps.onStartNewGame;
    this.onContinueGame = deps.onContinueGame;
    this.onRespawnCheckpoint = deps.onRespawnCheckpoint;

    this.bindMenuButtons();
  }

  private bindMenuButtons(): void {
    const bind = (id: string, fn: () => void) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('click', fn);
    };

    bind('btn-new-game', () => {
      this.audio.initOnUserGesture();
      this.audio.playUIClick();
      this.onStartNewGame();
    });

    bind('btn-continue-game', () => {
      this.audio.initOnUserGesture();
      this.audio.playUIClick();
      this.onContinueGame();
    });

    bind('btn-reset-save', () => {
      this.audio.playUIClick();
      this.saveManager.deleteSave();
      this.refreshMainMenuState();
    });

    bind('btn-modal-close', () => {
      this.audio.playUIClick();
      this.closeActiveMenu();
    });

    // Tab navigation inside unified modal
    document.querySelectorAll('[data-menu-tab]').forEach((tabBtn) => {
      tabBtn.addEventListener('click', () => {
        const tab = (tabBtn as HTMLElement).getAttribute('data-menu-tab')!;
        this.audio.playUIClick();
        this.openMenu(tab);
      });
    });

    bind('btn-dialogue-next', () => {
      this.dialogueManager.advanceLine();
    });

    bind('btn-respawn', () => {
      this.audio.playUIClick();
      this.onRespawnCheckpoint();
    });

    bind('btn-chapter-continue-explore', () => {
      this.audio.playUIClick();
      this.closeActiveMenu();
    });
  }

  public refreshMainMenuState(): void {
    const contBtn = document.getElementById('btn-continue-game') as HTMLButtonElement | null;
    if (contBtn) {
      contBtn.disabled = !this.saveManager.hasSave();
    }
  }

  public toggleMenu(menuName: string): void {
    if (menuName === 'escape') {
      if (this.state.inDialogue) {
        this.dialogueManager.closeDialogue();
        return;
      }
      if (this.state.activeMenu && this.state.activeMenu !== 'main_menu') {
        this.closeActiveMenu();
      } else {
        this.openMenu('pause');
      }
      return;
    }

    if (this.state.activeMenu === menuName) {
      this.closeActiveMenu();
    } else {
      this.openMenu(menuName);
    }
  }

  public openMenu(menuName: string): void {
    if (document.pointerLockElement && document.exitPointerLock) {
      try {
        document.exitPointerLock();
      } catch {}
    }

    this.state.activeMenu = menuName;
    this.state.isPaused = true;

    const mainMenu = document.getElementById('main-menu-overlay');
    const modalOverlay = document.getElementById('game-modal-overlay');
    const gameOverOverlay = document.getElementById('game-over-overlay');
    const chapterCompleteOverlay = document.getElementById('chapter-complete-overlay');

    if (mainMenu) mainMenu.style.display = menuName === 'main_menu' ? 'flex' : 'none';
    if (gameOverOverlay) gameOverOverlay.style.display = menuName === 'game_over' ? 'flex' : 'none';
    if (chapterCompleteOverlay) {
      chapterCompleteOverlay.style.display = menuName === 'chapter_complete' ? 'flex' : 'none';
    }

    const isModalTab = ['inventory', 'upgrades', 'quests', 'skills', 'map', 'pause'].includes(menuName);
    if (modalOverlay) {
      modalOverlay.style.display = isModalTab ? 'flex' : 'none';
    }

    if (isModalTab) {
      document.querySelectorAll('[data-menu-tab]').forEach((el) => {
        const t = (el as HTMLElement).getAttribute('data-menu-tab');
        el.classList.toggle('active', t === menuName);
      });

      const titleEl = document.getElementById('modal-header-title');
      if (menuName === 'inventory') {
        if (titleEl) titleEl.textContent = 'INVENTORY & CHARACTER EQUIPMENT [I]';
        this.inventoryUI.render();
      } else if (menuName === 'upgrades') {
        if (titleEl) titleEl.textContent = 'OAKHAVEN BLACKSMITH FORGE';
        this.upgradeUI.render();
      } else if (menuName === 'quests') {
        if (titleEl) titleEl.textContent = 'QUEST JOURNAL & OBJECTIVES [J]';
        this.questUI.renderQuests();
      } else if (menuName === 'skills') {
        if (titleEl) titleEl.textContent = 'CONDUIT SKILL TREE [K]';
        this.questUI.renderSkillTree();
      } else if (menuName === 'map') {
        if (titleEl) titleEl.textContent = 'WORLD MAP & CAMPAIGN ATLAS [M]';
        const pos = this.getPlayerPosition();
        this.questUI.renderWorldMap({ x: pos.x, z: pos.z });
      } else if (menuName === 'pause') {
        if (titleEl) titleEl.textContent = 'GAME PAUSED & SETTINGS [ESC]';
        this.renderPauseSettings();
      }
    }
  }

  private renderPauseSettings(): void {
    const container = document.getElementById('modal-body-content');
    if (!container) return;

    const set = this.state.settings;
    container.innerHTML = `
      <div class="panel-grid-2">
        <div class="panel-col">
          <h3>Game Controls & Settings</h3>
          <div class="settings-row">
            <label>Master Volume (${Math.round(set.masterVolume * 100)}%)</label>
            <input type="range" id="rng-master-vol" min="0" max="1" step="0.05" value="${set.masterVolume}" />
          </div>
          <div class="settings-row">
            <label>Mute All Audio</label>
            <input type="checkbox" id="chk-mute" ${set.muted ? 'checked' : ''} />
          </div>
          <div class="settings-row">
            <label>Right Mouse Button Mode</label>
            <select id="sel-rmb-mode">
              <option value="heavy" ${set.rightClickMode === 'heavy' ? 'selected' : ''}>Heavy Cleave Attack</option>
              <option value="block" ${set.rightClickMode === 'block' ? 'selected' : ''}>Defensive Guard Block</option>
            </select>
          </div>
          <div class="settings-row">
            <label>Mouse Sensitivity (${set.mouseSensitivity.toFixed(1)}x)</label>
            <input type="range" id="rng-sens" min="0.4" max="2.2" step="0.1" value="${set.mouseSensitivity}" />
          </div>
          <div style="margin-top:18px; display:flex; gap:10px; flex-wrap:wrap;">
            <button class="btn-gold" id="btn-save-now">Save Progress Now</button>
            <button class="btn-gold" id="btn-resume-now">Resume Game</button>
            <button class="btn-danger" id="btn-return-title">Return to Title Screen</button>
          </div>
          <div id="pause-save-feedback" class="inv-meta" style="margin-top:10px;"></div>
        </div>
        <div class="panel-col">
          <h3>Keyboard & Mouse Reference</h3>
          <div class="stat-grid">
            <div><span>W / A / S / D</span> <strong>Move Character</strong></div>
            <div><span>Mouse Move</span> <strong>Rotate Camera</strong></div>
            <div><span>Left Click (LMB)</span> <strong>Light Attack Combo</strong></div>
            <div><span>Right Click (RMB)</span> <strong>Heavy Attack / Block</strong></div>
            <div><span>Spacebar</span> <strong>Dodge Roll (i-frames)</strong></div>
            <div><span>Left Shift</span> <strong>Sprint</strong></div>
            <div><span>Q Key</span> <strong>Shadow Pulse Ability</strong></div>
            <div><span>F Key</span> <strong>Drink Crimson Elixir</strong></div>
            <div><span>E Key</span> <strong>Interact / Talk / Loot</strong></div>
            <div><span>I / J / K / M</span> <strong>Inventory / Quests / Skills / Map</strong></div>
          </div>
        </div>
      </div>
    `;

    const volEl = document.getElementById('rng-master-vol') as HTMLInputElement | null;
    if (volEl) {
      volEl.addEventListener('input', () => {
        this.state.settings.masterVolume = parseFloat(volEl.value);
        this.audio.updateSettings();
        this.renderPauseSettings();
      });
    }

    const muteEl = document.getElementById('chk-mute') as HTMLInputElement | null;
    if (muteEl) {
      muteEl.addEventListener('change', () => {
        this.state.settings.muted = muteEl.checked;
        this.audio.updateSettings();
      });
    }

    const rmbEl = document.getElementById('sel-rmb-mode') as HTMLSelectElement | null;
    if (rmbEl) {
      rmbEl.addEventListener('change', () => {
        this.state.settings.rightClickMode = rmbEl.value as 'heavy' | 'block';
      });
    }

    const sensEl = document.getElementById('rng-sens') as HTMLInputElement | null;
    if (sensEl) {
      sensEl.addEventListener('input', () => {
        this.state.settings.mouseSensitivity = parseFloat(sensEl.value);
        this.renderPauseSettings();
      });
    }

    const saveBtn = document.getElementById('btn-save-now');
    if (saveBtn) {
      saveBtn.addEventListener('click', () => {
        this.saveManager.saveGame(this.getPlayerPosition());
        const fb = document.getElementById('pause-save-feedback');
        if (fb) fb.textContent = '✓ Progress saved to browser storage!';
      });
    }

    const resumeBtn = document.getElementById('btn-resume-now');
    if (resumeBtn) {
      resumeBtn.addEventListener('click', () => this.closeActiveMenu());
    }

    const titleBtn = document.getElementById('btn-return-title');
    if (titleBtn) {
      titleBtn.addEventListener('click', () => {
        this.saveManager.saveGame(this.getPlayerPosition());
        this.refreshMainMenuState();
        this.openMenu('main_menu');
      });
    }
  }

  public closeActiveMenu(): void {
    this.state.activeMenu = null;
    this.state.isPaused = false;

    const mainMenu = document.getElementById('main-menu-overlay');
    const modalOverlay = document.getElementById('game-modal-overlay');
    const gameOverOverlay = document.getElementById('game-over-overlay');
    const chapterCompleteOverlay = document.getElementById('chapter-complete-overlay');

    if (mainMenu) mainMenu.style.display = 'none';
    if (modalOverlay) modalOverlay.style.display = 'none';
    if (gameOverOverlay) gameOverOverlay.style.display = 'none';
    if (chapterCompleteOverlay) chapterCompleteOverlay.style.display = 'none';
  }

  public renderDialogueOverlay(): void {
    const overlay = document.getElementById('dialogue-overlay');
    if (!overlay) return;

    const node = this.dialogueManager.getCurrentNode();
    if (!this.state.inDialogue || !node) {
      overlay.style.display = 'none';
      return;
    }

    overlay.style.display = 'flex';
    const speakerEl = document.getElementById('dialogue-speaker');
    const textEl = document.getElementById('dialogue-text');
    const choicesEl = document.getElementById('dialogue-choices');
    const nextBtn = document.getElementById('btn-dialogue-next');

    if (speakerEl) {
      speakerEl.textContent = node.title ? `${node.speaker} — ${node.title}` : node.speaker;
    }
    if (textEl) {
      textEl.textContent = this.dialogueManager.getCurrentLine();
    }

    const onLast = this.dialogueManager.isOnLastLine();
    const hasChoices = onLast && node.choices && node.choices.length > 0;

    if (choicesEl) {
      if (hasChoices && node.choices) {
        choicesEl.innerHTML = node.choices
          .map(
            (c, idx) =>
              `<button class="btn-choice" data-choice-idx="${idx}">${c.text}</button>`
          )
          .join('');
        choicesEl.querySelectorAll('[data-choice-idx]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const idx = parseInt((btn as HTMLElement).getAttribute('data-choice-idx')!, 10);
            this.dialogueManager.selectChoice(idx);
          });
        });
      } else {
        choicesEl.innerHTML = '';
      }
    }

    if (nextBtn) {
      nextBtn.style.display = hasChoices ? 'none' : 'inline-block';
      nextBtn.textContent = onLast ? 'Continue [E]' : 'Next [E]';
    }
  }
}
