import THREE from '../vendor/three';
import { GAME_CONFIG } from '../game/GameConfig';
import { clamp, lerp } from '../utils/math';
import { CollisionWorld } from '../utils/collision';

export class CameraController {
  private camera: any;
  private collision: CollisionWorld;
  public yaw = 0;
  public pitch = 0.28;
  public targetDistance = GAME_CONFIG.CAMERA.DEFAULT_DISTANCE;
  private currentPos = new THREE.Vector3(0, 4, 49);
  private shakeTimer = 0;
  private shakeIntensity = 0;

  constructor(camera: any, collision: CollisionWorld) {
    this.camera = camera;
    this.collision = collision;
  }

  public onMouseMove(movementX: number, movementY: number, sensitivity = 1.0): void {
    const scale = 0.0024 * sensitivity;
    this.yaw -= movementX * scale;
    this.pitch = clamp(
      this.pitch + movementY * scale,
      GAME_CONFIG.CAMERA.MIN_PITCH,
      GAME_CONFIG.CAMERA.MAX_PITCH
    );
  }

  public onWheel(deltaY: number): void {
    this.targetDistance = clamp(
      this.targetDistance + (deltaY > 0 ? 0.65 : -0.65),
      GAME_CONFIG.CAMERA.MIN_DISTANCE,
      GAME_CONFIG.CAMERA.MAX_DISTANCE
    );
  }

  public triggerShake(intensity = 0.22, duration = 0.16): void {
    this.shakeIntensity = intensity;
    this.shakeTimer = duration;
  }

  public update(dt: number, playerPos: { x: number; y: number; z: number }, inBossFight: boolean): void {
    const baseDist = inBossFight
      ? Math.max(this.targetDistance, GAME_CONFIG.CAMERA.BOSS_DISTANCE)
      : this.targetDistance;

    const focusX = playerPos.x;
    const focusY = playerPos.y + GAME_CONFIG.CAMERA.LOOK_AT_HEIGHT;
    const focusZ = playerPos.z;

    const horizDist = baseDist * Math.cos(this.pitch);
    const vertDist = baseDist * Math.sin(this.pitch) + GAME_CONFIG.CAMERA.HEIGHT_OFFSET * 0.45;

    const idealX = focusX + Math.sin(this.yaw) * horizDist;
    const idealY = Math.max(0.8, focusY + vertDist);
    const idealZ = focusZ + Math.cos(this.yaw) * horizDist;

    // Prevent camera from clipping through tall walls
    const hitFraction = this.collision.raycastCameraSegment(
      focusX,
      focusY,
      focusZ,
      idealX,
      idealY,
      idealZ
    );

    const desiredX = lerp(focusX, idealX, hitFraction);
    const desiredY = lerp(focusY, idealY, hitFraction);
    const desiredZ = lerp(focusZ, idealZ, hitFraction);

    const smooth = 1 - Math.exp(-GAME_CONFIG.CAMERA.FOLLOW_SMOOTHNESS * dt);
    this.currentPos.x = lerp(this.currentPos.x, desiredX, smooth);
    this.currentPos.y = lerp(this.currentPos.y, desiredY, smooth);
    this.currentPos.z = lerp(this.currentPos.z, desiredZ, smooth);

    let shakeX = 0;
    let shakeY = 0;
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      shakeX = (Math.random() - 0.5) * this.shakeIntensity;
      shakeY = (Math.random() - 0.5) * this.shakeIntensity;
    }

    this.camera.position.set(
      this.currentPos.x + shakeX,
      this.currentPos.y + shakeY,
      this.currentPos.z
    );
    this.camera.lookAt(focusX, focusY, focusZ);
  }
}
