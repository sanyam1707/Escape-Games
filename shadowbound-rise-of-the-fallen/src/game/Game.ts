import { GameState } from './GameState';
import { GameLoop } from './GameLoop';
import { SceneManager } from '../scene/SceneManager';
import { Lighting } from '../scene/Lighting';
import { Environment } from '../scene/Environment';
import { CollisionWorld } from '../utils/collision';
import { Player } from '../player/Player';
import { PlayerStats } from '../player/PlayerStats';
import { PlayerCombat } from '../player/PlayerCombat';
import { PlayerController } from '../player/PlayerController';
import { CameraController } from '../player/CameraController';
import { EnemySpawner } from '../enemies/EnemySpawner';
import { EnemyAI } from '../enemies/EnemyAI';
import { BossController } from '../enemies/BossController';
import { CombatSystem } from '../combat/CombatSystem';
import { DamageSystem } from '../combat/DamageSystem';
import { ExperienceSystem } from '../progression/ExperienceSystem';
import { SkillTreeSystem } from '../progression/SkillTree';
import { WeaponSystem } from '../progression/WeaponSystem';
import { UpgradeSystem } from '../progression/UpgradeSystem';
import { InventorySystem } from '../progression/InventorySystem';
import { QuestManager } from '../quests/QuestManager';
import { DialogueManager } from '../quests/DialogueManager';
import { StoryProgression } from '../quests/StoryProgression';
import { LevelManager } from '../world/LevelManager';
import { SaveManager } from '../save/SaveManager';
import { AudioManager } from '../audio/AudioManager';
import { HUD } from '../ui/HUD';
import { InventoryUI } from '../ui/InventoryUI';
import { UpgradeUI } from '../ui/UpgradeUI';
import { QuestUI } from '../ui/QuestUI';
import { MenuManager } from '../ui/MenuManager';

export class Game {
  public state: GameState;
  public sceneManager: SceneManager;
  public lighting: Lighting;
  public environment: Environment;
  public collision: CollisionWorld;
  public player: Player;
  public playerStats: PlayerStats;
  public playerCombat: PlayerCombat;
  public playerController: PlayerController;
  public cameraController: CameraController;
  public enemySpawner: EnemySpawner;
  public enemyAI: EnemyAI;
  public bossController: BossController;
  public combatSystem: CombatSystem;
  public damageSystem: DamageSystem;
  public xpSystem: ExperienceSystem;
  public skillTree: SkillTreeSystem;
  public weaponSystem: WeaponSystem;
  public upgradeSystem: UpgradeSystem;
  public inventorySystem: InventorySystem;
  public questManager: QuestManager;
  public dialogueManager: DialogueManager;
  public storyProgression: StoryProgression;
  public levelManager: LevelManager;
  public saveManager: SaveManager;
  public audioManager: AudioManager;
  public hud: HUD;
  public menuManager: MenuManager;
  private loop: GameLoop;

  constructor(canvas: HTMLCanvasElement) {
    this.state = new GameState();
    this.audioManager = new AudioManager(this.state);
    this.collision = new CollisionWorld();
    this.sceneManager = new SceneManager(canvas);
    this.lighting = new Lighting(this.sceneManager.scene);
    this.environment = new Environment(this.sceneManager.scene, this.collision);
    this.environment.buildChapter1World();

    this.xpSystem = new ExperienceSystem(this.state, this.audioManager);
    this.skillTree = new SkillTreeSystem(this.state, this.audioManager);
    this.weaponSystem = new WeaponSystem(this.state);
    this.inventorySystem = new InventorySystem(this.state, this.audioManager);
    this.questManager = new QuestManager(
      this.state,
      this.xpSystem,
      this.inventorySystem,
      this.weaponSystem,
      this.audioManager
    );
    this.upgradeSystem = new UpgradeSystem(this.state, this.audioManager, this.questManager);
    this.dialogueManager = new DialogueManager(this.state, this.audioManager);
    this.storyProgression = new StoryProgression(
      this.state,
      this.questManager,
      this.inventorySystem,
      this.weaponSystem
    );
    this.saveManager = new SaveManager(this.state, this.questManager);

    this.player = new Player(this.sceneManager.scene, this.state.playerSpawnPosition);
    this.playerStats = new PlayerStats(this.state, this.weaponSystem);
    this.playerCombat = new PlayerCombat(this.playerStats, this.state, this.audioManager);
    this.cameraController = new CameraController(this.sceneManager.camera, this.collision);
    this.playerController = new PlayerController(
      this.player,
      this.playerCombat,
      this.playerStats,
      this.cameraController,
      this.collision,
      this.state
    );

    this.hud = new HUD(
      this.state,
      this.weaponSystem,
      this.inventorySystem,
      this.playerStats,
      this.questManager
    );

    this.xpSystem.setOnLevelUp((lvl) => {
      this.hud.showToast(`LEVEL UP! LEVEL ${lvl}`, '+20 Max HP, +3 Attack, +1 Skill Point [K]');
    });

    this.questManager.setNotificationHandler((title, sub) => {
      this.hud.showToast(title, sub);
    });

    this.levelManager = new LevelManager(
      this.sceneManager.scene,
      this.state,
      this.inventorySystem,
      this.weaponSystem,
      this.questManager,
      this.dialogueManager,
      this.saveManager,
      this.audioManager,
      {
        onOpenForge: () => this.menuManager.openMenu('upgrades'),
        onOpenChapterComplete: () => {
          this.saveManager.saveGame(this.getPlayerPos());
          this.menuManager.openMenu('chapter_complete');
        },
        onToast: (t, s) => this.hud.showToast(t, s)
      }
    );

    this.enemySpawner = new EnemySpawner(this.sceneManager.scene, this.state);
    this.enemyAI = new EnemyAI(this.collision);
    this.bossController = new BossController(
      this.state,
      this.dialogueManager,
      this.environment,
      this.lighting,
      this.audioManager,
      (t, s) => this.hud.showToast(t, s)
    );

    const dmgOverlay = document.getElementById('damage-numbers-layer') || document.body;
    this.damageSystem = new DamageSystem(dmgOverlay, this.sceneManager.camera);

    this.combatSystem = new CombatSystem({
      player: this.player,
      playerCombat: this.playerCombat,
      playerStats: this.playerStats,
      cameraCtrl: this.cameraController,
      enemyAI: this.enemyAI,
      bossCtrl: this.bossController,
      damageSys: this.damageSystem,
      weapons: this.weaponSystem,
      xpSystem: this.xpSystem,
      inventory: this.inventorySystem,
      questManager: this.questManager,
      sceneManager: this.sceneManager,
      audio: this.audioManager,
      state: this.state,
      onPlayerDeath: () => {
        setTimeout(() => {
          this.menuManager.openMenu('game_over');
        }, 900);
      }
    });

    const invUI = new InventoryUI(this.state, this.weaponSystem, this.inventorySystem, (msg) =>
      this.hud.showToast('EQUIPMENT UPDATED', msg)
    );
    const upgUI = new UpgradeUI(this.state, this.upgradeSystem);
    const qstUI = new QuestUI(this.state, this.questManager, this.skillTree);

    this.menuManager = new MenuManager({
      state: this.state,
      saveManager: this.saveManager,
      dialogueManager: this.dialogueManager,
      inventoryUI: invUI,
      upgradeUI: upgUI,
      questUI: qstUI,
      audio: this.audioManager,
      getPlayerPosition: () => this.getPlayerPos(),
      onStartNewGame: () => this.startNewGame(),
      onContinueGame: () => this.continueSavedGame(),
      onRespawnCheckpoint: () => this.respawnAtCheckpoint()
    });

    this.dialogueManager.setUpdateHandler(() => {
      this.menuManager.renderDialogueOverlay();
    });

    this.dialogueManager.setActionHandler((actionId) => {
      this.storyProgression.handleDialogueAction(actionId);
      this.player.updateWeaponAppearance(this.weaponSystem.getEquippedWeapon());
      this.saveManager.saveGame(this.getPlayerPos());
    });

    this.storyProgression.setCallbacks({
      onToast: (t, s) => this.hud.showToast(t, s),
      onBossStart: () => {
        this.hud.showToast('BOSS ENCOUNTER', 'Varek, The Corrupted Captain attacks!');
      },
      onChapterComplete: () => {
        this.menuManager.openMenu('chapter_complete');
      }
    });

    this.playerController.setActionHandlers({
      onInteract: () => this.handleInteract(),
      onUsePotion: () => {
        const res = this.inventorySystem.useHealingPotion();
        this.hud.showToast(res.used ? 'CRIMSON ELIXIR' : 'ELIXIR', res.message);
      },
      onSpecialAbility: () => {
        this.combatSystem.executeShadowPulseAbility(this.enemySpawner.enemies);
      },
      onToggleMenu: (menuName) => this.menuManager.toggleMenu(menuName)
    });

    // Pointer lock on canvas click when playing
    canvas.addEventListener('click', () => {
      this.audioManager.initOnUserGesture();
      if (
        this.state.isGameStarted &&
        !this.state.isPaused &&
        !this.state.activeMenu &&
        !this.state.inDialogue &&
        canvas.requestPointerLock
      ) {
        try {
          canvas.requestPointerLock();
        } catch {}
      }
    });

    this.menuManager.refreshMainMenuState();
    this.menuManager.openMenu('main_menu');

    this.loop = new GameLoop((dt) => this.tick(dt));
    this.loop.start();
  }

  private getPlayerPos(): { x: number; y: number; z: number } {
    return {
      x: this.player.group.position.x,
      y: this.player.group.position.y,
      z: this.player.group.position.z
    };
  }

  public startNewGame(): void {
    this.state.resetForNewGame();
    this.questManager.resetQuests();
    this.levelManager.syncAfterLoad();
    this.lighting.setBossPhaseTwoAtmosphere(false);
    this.environment.setBossArenaLocked(false);

    this.player.group.position.set(
      this.state.playerSpawnPosition.x,
      0,
      this.state.playerSpawnPosition.z
    );
    this.player.group.rotation.set(0, 0, 0);
    this.playerCombat.state = 'idle';
    this.player.updateWeaponAppearance(this.weaponSystem.getEquippedWeapon());

    const boss = this.enemySpawner.spawnChapter1Enemies();
    this.bossController.setBossEntity(boss);

    this.state.isGameStarted = true;
    this.menuManager.closeActiveMenu();
    this.saveManager.saveGame(this.getPlayerPos());
    this.hud.showToast(
      'CHAPTER 1: ASHES OF ELDORIA',
      'Speak with Survivor Aldric by the village watchfire ahead.'
    );
  }

  public continueSavedGame(): void {
    const loaded = this.saveManager.loadGame();
    if (!loaded) {
      this.startNewGame();
      return;
    }

    this.levelManager.syncAfterLoad();
    this.environment.setBossArenaLocked(false);
    this.player.group.position.set(
      loaded.playerPosition.x,
      0,
      loaded.playerPosition.z
    );
    this.playerCombat.state = 'idle';
    this.player.updateWeaponAppearance(this.weaponSystem.getEquippedWeapon());

    const boss = this.enemySpawner.spawnChapter1Enemies();
    this.bossController.setBossEntity(boss);

    this.state.isGameStarted = true;
    this.menuManager.closeActiveMenu();
    this.hud.showToast('PROGRESS LOADED', 'Resumed from your last saved checkpoint in Oakhaven.');
  }

  public respawnAtCheckpoint(): void {
    this.state.stats.health = this.state.stats.maxHealth;
    this.state.stats.stamina = this.state.stats.maxStamina;
    this.state.bossEncounterActive = false;
    this.environment.setBossArenaLocked(false);
    this.lighting.setBossPhaseTwoAtmosphere(false);

    this.player.group.position.set(
      this.state.playerSpawnPosition.x,
      0,
      this.state.playerSpawnPosition.z
    );
    this.playerCombat.state = 'idle';

    const boss = this.enemySpawner.spawnChapter1Enemies();
    this.bossController.setBossEntity(boss);

    this.menuManager.closeActiveMenu();
    this.hud.showToast('RESPAWNED AT WAYSTONE', 'Health and Stamina restored.');
  }

  private handleInteract(): void {
    if (this.state.inDialogue) {
      this.dialogueManager.advanceLine();
      return;
    }
    const pos = this.getPlayerPos();
    const nearest = this.levelManager.findNearestInteractable(pos.x, pos.z);
    if (nearest) {
      nearest.onInteract();
    }
  }

  public tick(dt: number): void {
    this.lighting.update(dt);
    this.environment.update(dt);
    this.levelManager.update(dt);
    this.sceneManager.updateEffects(dt);

    const pos = this.getPlayerPos();
    let interactionPrompt: string | null = null;

    if (this.state.isGameStarted && !this.state.isPaused && !this.state.activeMenu) {
      this.inventorySystem.update(dt);
      this.player.updateWeaponAppearance(this.weaponSystem.getEquippedWeapon());

      if (!this.state.inDialogue) {
        this.playerController.update(dt);
        this.combatSystem.update(dt, this.enemySpawner.enemies);
        this.bossController.update(this.getPlayerPos());
      }

      const nearest = this.levelManager.findNearestInteractable(
        this.player.group.position.x,
        this.player.group.position.z
      );
      if (nearest) {
        interactionPrompt = nearest.getPrompt();
      }
    }

    this.cameraController.update(
      dt,
      this.getPlayerPos(),
      this.state.bossEncounterActive
    );

    this.hud.update(
      interactionPrompt,
      this.bossController.boss,
      this.playerController.isPointerLocked
    );

    this.sceneManager.render();
  }
}
