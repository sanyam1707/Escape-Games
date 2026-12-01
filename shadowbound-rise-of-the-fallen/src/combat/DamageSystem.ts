import THREE from '../vendor/three';

export class DamageSystem {
  private container: HTMLElement;
  private camera: any;

  constructor(container: HTMLElement, camera: any) {
    this.container = container;
    this.camera = camera;
  }

  public spawnFloatingNumber(
    worldX: number,
    worldY: number,
    worldZ: number,
    text: string,
    kind: 'normal' | 'crit' | 'player_hit' | 'heal' | 'xp' = 'normal'
  ): void {
    if (typeof document === 'undefined') return;

    const screen = this.projectToScreen(worldX, worldY, worldZ);
    if (!screen.visible) return;

    const el = document.createElement('div');
    el.className = `floating-dmg floating-${kind}`;
    el.textContent = text;
    el.style.left = `${Math.round(screen.x + (Math.random() - 0.5) * 28)}px`;
    el.style.top = `${Math.round(screen.y)}px`;
    this.container.appendChild(el);

    setTimeout(() => {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 950);
  }

  private projectToScreen(wx: number, wy: number, wz: number): { x: number; y: number; visible: boolean } {
    const W = window.innerWidth || 1280;
    const H = window.innerHeight || 720;
    const camPos = this.camera.position;
    const lookTarget =
      (this.camera as any)._lookTarget ||
      new THREE.Vector3(
        camPos.x - Math.sin(this.camera.rotation.y) * Math.cos(this.camera.rotation.x),
        camPos.y + Math.sin(this.camera.rotation.x),
        camPos.z - Math.cos(this.camera.rotation.y) * Math.cos(this.camera.rotation.x)
      );

    const forward = new THREE.Vector3().subVectors(lookTarget, camPos).normalize();
    const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();
    const up = new THREE.Vector3().crossVectors(right, forward).normalize();

    const dx = wx - camPos.x;
    const dy = wy - camPos.y;
    const dz = wz - camPos.z;
    const vz = dx * forward.x + dy * forward.y + dz * forward.z;
    if (vz <= 0.2) return { x: 0, y: 0, visible: false };

    const vx = dx * right.x + dy * right.y + dz * right.z;
    const vy = dx * up.x + dy * up.y + dz * up.z;
    const fovRad = ((this.camera.fov || 60) * Math.PI) / 180;
    const focal = (H * 0.5) / Math.tan(fovRad * 0.5);

    return {
      x: W * 0.5 + (vx / vz) * focal,
      y: H * 0.5 - (vy / vz) * focal,
      visible: true
    };
  }
}
