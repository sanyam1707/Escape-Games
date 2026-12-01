import { Player } from './Player';
import { PlayerCombat } from './PlayerCombat';
import { PlayerStats } from './PlayerStats';
import { CameraController } from './CameraController';
import { CollisionWorld } from '../utils/collision';
import { GameState } from '../game/GameState';
import { GAME_CONFIG } from '../game/GameConfig';
import { dampAngle } from '../utils/math';

export class PlayerController {
  public keys: Record<string, boolean> = {};
  public isRightMouseDown = false;
  public isPointerLocked = false;

  private player: Player;
  private combat: PlayerCombat;
  private stats: PlayerStats;
  private cameraCtrl: CameraController;
  private collision: CollisionWorld;
  private gameState: GameState;

  private onInteractPressed?: () => void;
  private onUsePotionPressed?: () => void;
  private onSpecialAbilityTriggered?: () => void;
  private onToggleMenu?: (menuName: string) => void;

  constructor(
    player: Player,
    combat: PlayerCombat,
    stats: PlayerStats,
    cameraCtrl: CameraController,
    collision: CollisionWorld,
    gameState: GameState
  ) {
    this.player = player;
    this.combat = combat;
    this.stats = stats;
    this.cameraCtrl = cameraCtrl;
    this.collision = collision;
    this.gameState = gameState;
    this.bindInputEvents();
  }

  public setActionHandlers(handlers: {
    onInteract: () => void;
    onUsePotion: () => void;
    onSpecialAbility: () => void;
    onToggleMenu: (menuName: string) => void;
  }): void {
    this.onInteractPressed = handlers.onInteract;
    this.onUsePotionPressed = handlers.onUsePotion;
    this.onSpecialAbilityTriggered = handlers.onSpecialAbility;
    this.onToggleMenu = handlers.onToggleMenu;
  }

  private isTypingInField(e: KeyboardEvent): boolean {
    const target = e.target as HTMLElement | null;
    if (!target) return false;
    const tag = target.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
  }

  private bindInputEvents(): void {
    window.addEventListener('keydown', (e) => {
      if (this.isTypingInField(e)) return;
      const code = e.code;
      this.keys[code] = true;

      if (!this.gameState.isGameStarted) return;

      if (code === 'Escape') {
        if (this.onToggleMenu) this.onToggleMenu('escape');
        return;
      }

      // Menu hotkeys
      if (!this.gameState.inDialogue) {
        if (code === 'KeyI') {
          if (this.onToggleMenu) this.onToggleMenu('inventory');
          return;
        }
        if (code === 'KeyJ') {
          if (this.onToggleMenu) this.onToggleMenu('quests');
          return;
        }
        if (code === 'KeyM') {
          if (this.onToggleMenu) this.onToggleMenu('map');
          return;
        }
        if (code === 'KeyK') {
          if (this.onToggleMenu) this.onToggleMenu('skills');
          return;
        }
      }

      // Prevent gameplay actions while paused or in menus
      if (this.gameState.isPaused || this.gameState.activeMenu || this.gameState.inDialogue) {
        if (this.gameState.inDialogue && (code === 'KeyE' || code === 'Space')) {
          if (this.onInteractPressed) this.onInteractPressed();
        }
        return;
      }

      if (code === 'Space') {
        e.preventDefault();
        const dir = this.getCameraRelativeInputVector();
        this.combat.tryDodge(dir.x, dir.z, this.player.group.rotation.y);
      } else if (code === 'KeyE') {
        if (this.onInteractPressed) this.onInteractPressed();
      } else if (code === 'KeyF') {
        if (this.onUsePotionPressed) this.onUsePotionPressed();
      } else if (code === 'KeyQ') {
        if (this.combat.trySpecialAbility() && this.onSpecialAbilityTriggered) {
          this.onSpecialAbilityTriggered();
        }
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });

    window.addEventListener('blur', () => {
      this.keys = {};
      this.isRightMouseDown = false;
    });

    window.addEventListener('mousedown', (e) => {
      if (!this.gameState.isGameStarted || this.gameState.isPaused || this.gameState.activeMenu || this.gameState.inDialogue) {
        return;
      }
      const target = e.target as HTMLElement | null;
      if (target && target.closest('.ui-interactive')) return;

      if (e.button === 0) {
        this.combat.tryLightAttack();
      } else if (e.button === 2) {
        this.isRightMouseDown = true;
        if (this.gameState.settings.rightClickMode === 'heavy') {
          this.combat.tryHeavyAttack();
        } else {
          this.combat.setBlocking(true);
        }
      }
    });

    window.addEventListener('mouseup', (e) => {
      if (e.button === 2) {
        this.isRightMouseDown = false;
        this.combat.setBlocking(false);
      }
    });

    window.addEventListener('contextmenu', (e) => e.preventDefault());

    window.addEventListener('mousemove', (e) => {
      if (this.gameState.isPaused || this.gameState.activeMenu || this.gameState.inDialogue) return;
      if (document.pointerLockElement || e.buttons === 1 || e.buttons === 2) {
        this.cameraCtrl.onMouseMove(e.movementX, e.movementY, this.gameState.settings.mouseSensitivity);
      }
    });

    window.addEventListener('wheel', (e) => {
      if (this.gameState.isPaused || this.gameState.activeMenu || this.gameState.inDialogue) return;
      this.cameraCtrl.onWheel(e.deltaY);
    });

    document.addEventListener('pointerlockchange', () => {
      this.isPointerLocked = !!document.pointerLockElement;
    });
  }

  public getCameraRelativeInputVector(): { x: number; z: number; length: number } {
    let forwardInput = 0;
    let rightInput = 0;
    if (this.keys['KeyW'] || this.keys['ArrowUp']) forwardInput += 1;
    if (this.keys['KeyS'] || this.keys['ArrowDown']) forwardInput -= 1;
    if (this.keys['KeyD'] || this.keys['ArrowRight']) rightInput += 1;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) rightInput -= 1;

    const len = Math.sqrt(forwardInput * forwardInput + rightInput * rightInput);
    if (len < 0.001) return { x: 0, z: 0, length: 0 };

    const nf = forwardInput / len;
    const nr = rightInput / len;

    const yaw = this.cameraCtrl.yaw;
    const forwardX = -Math.sin(yaw);
    const forwardZ = -Math.cos(yaw);
    const rightX = Math.cos(yaw);
    const rightZ = -Math.sin(yaw);

    const worldX = forwardX * nf + rightX * nr;
    const worldZ = forwardZ * nf + rightZ * nr;
    return { x: worldX, z: worldZ, length: 1 };
  }

  public update(dt: number): void {
    if (this.combat.state === 'dead') {
      this.player.updateAnimation(dt, 'dead', false, this.combat.stateTimer);
      return;
    }

    const inputDir = this.getCameraRelativeInputVector();
    const wantsSprint =
      (this.keys['ShiftLeft'] || this.keys['ShiftRight']) &&
      inputDir.length > 0 &&
      this.gameState.stats.stamina > 5 &&
      this.combat.state === 'moving';

    const isBlocking =
      this.isRightMouseDown &&
      this.gameState.settings.rightClickMode === 'block' &&
      this.combat.state === 'blocking';

    this.stats.update(dt, wantsSprint, isBlocking);
    this.combat.update(dt, inputDir.length > 0);

    let vx = 0;
    let vz = 0;

    if (this.combat.state === 'dodging') {
      vx = this.combat.dodgeDirection.x * GAME_CONFIG.PLAYER.DODGE_SPEED;
      vz = this.combat.dodgeDirection.z * GAME_CONFIG.PLAYER.DODGE_SPEED;
    } else if (this.combat.state === 'attacking_light' || this.combat.state === 'attacking_heavy') {
      // Slight forward lunge during attack start
      if (this.combat.stateTimer < 0.18) {
        vx = -Math.sin(this.player.group.rotation.y) * 2.2;
        vz = -Math.cos(this.player.group.rotation.y) * 2.2;
      }
    } else if (this.combat.canMoveFreely() && inputDir.length > 0) {
      let speed = wantsSprint ? GAME_CONFIG.PLAYER.SPRINT_SPEED : this.gameState.stats.moveSpeed;
      if (isBlocking) speed *= 0.55;
      vx = inputDir.x * speed;
      vz = inputDir.z * speed;

      const targetYaw = Math.atan2(-inputDir.x, -inputDir.z);
      this.player.group.rotation.y = dampAngle(this.player.group.rotation.y, targetYaw, 14, dt);
    }

    const nextX = this.player.group.position.x + vx * dt;
    const nextZ = this.player.group.position.z + vz * dt;
    const resolved = this.collision.resolveCircleMovement(
      nextX,
      nextZ,
      GAME_CONFIG.PLAYER.COLLISION_RADIUS
    );

    this.player.group.position.x = resolved.x;
    this.player.group.position.z = resolved.z;

    this.player.updateAnimation(dt, this.combat.state, wantsSprint, this.combat.stateTimer);
  }
}
