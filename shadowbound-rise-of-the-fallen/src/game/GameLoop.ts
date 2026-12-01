import THREE from '../vendor/three';

export class GameLoop {
  private clock = new THREE.Clock();
  private running = false;
  private onTick: (dt: number) => void;

  constructor(onTick: (dt: number) => void) {
    this.onTick = onTick;
  }

  public start(): void {
    if (this.running) return;
    this.running = true;
    this.clock.getDelta();
    const step = () => {
      if (!this.running) return;
      const dt = Math.min(0.08, this.clock.getDelta());
      this.onTick(dt);
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  public stop(): void {
    this.running = false;
  }
}
