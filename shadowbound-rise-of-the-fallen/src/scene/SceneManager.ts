import THREE from '../vendor/three';

interface BurstParticle {
  mesh: any;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

interface ExpandingRing {
  mesh: any;
  life: number;
  maxLife: number;
  maxRadius: number;
}

export class SceneManager {
  public scene: any;
  public camera: any;
  public renderer: any;
  private bursts: BurstParticle[] = [];
  private rings: ExpandingRing[] = [];
  private emberPoints: any = null;

  constructor(canvas: HTMLCanvasElement) {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x090d16);
    this.scene.fog = new THREE.FogExp2(0x0b101b, 0.016);

    const w = window.innerWidth || 1280;
    const h = window.innerHeight || 720;
    this.camera = new THREE.PerspectiveCamera(60, w / h, 0.1, 220);
    this.camera.position.set(0, 4, 49);

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    if (this.renderer.shadowMap) {
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }

    this.createAmbientEmbers();

    window.addEventListener('resize', () => this.onResize());
  }

  private createAmbientEmbers(): void {
    const count = 90;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 90;
      positions[i * 3 + 1] = Math.random() * 14 + 0.5;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 120 - 10;
    }
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xff7b29,
      size: 0.18,
      transparent: true,
      opacity: 0.7
    });
    this.emberPoints = new THREE.Points(geom, mat);
    this.scene.add(this.emberPoints);
  }

  public spawnImpactParticles(x: number, y: number, z: number, colorHex: number, count = 10): void {
    const geom = new THREE.BoxGeometry(0.14, 0.14, 0.14);
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.95
      });
      const mesh = new THREE.Mesh(geom, mat);
      mesh.position.set(x, y, z);
      const angle = Math.random() * Math.PI * 2;
      const speed = 2.0 + Math.random() * 4.5;
      this.scene.add(mesh);
      this.bursts.push({
        mesh,
        vx: Math.cos(angle) * speed,
        vy: 1.8 + Math.random() * 3.8,
        vz: Math.sin(angle) * speed,
        life: 0,
        maxLife: 0.35 + Math.random() * 0.25
      });
    }
  }

  public spawnShockwaveRing(x: number, y: number, z: number, colorHex: number, maxRadius = 6.0): void {
    const geom = new THREE.RingGeometry(0.4, 0.75, 16);
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85
    });
    const mesh = new THREE.Mesh(geom, mat);
    mesh.rotation.x = -Math.PI * 0.5;
    mesh.position.set(x, y + 0.12, z);
    this.scene.add(mesh);
    this.rings.push({
      mesh,
      life: 0,
      maxLife: 0.48,
      maxRadius
    });
  }

  public updateEffects(dt: number): void {
    if (this.emberPoints) {
      this.emberPoints.rotation.y += dt * 0.03;
    }

    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const b = this.bursts[i];
      b.life += dt;
      if (b.life >= b.maxLife) {
        this.scene.remove(b.mesh);
        this.bursts.splice(i, 1);
        continue;
      }
      b.vy -= 9.8 * dt;
      b.mesh.position.x += b.vx * dt;
      b.mesh.position.y = Math.max(0.05, b.mesh.position.y + b.vy * dt);
      b.mesh.position.z += b.vz * dt;
      b.mesh.rotation.x += dt * 6;
      b.mesh.rotation.y += dt * 6;
      b.mesh.material.opacity = 1 - b.life / b.maxLife;
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life += dt;
      if (r.life >= r.maxLife) {
        this.scene.remove(r.mesh);
        this.rings.splice(i, 1);
        continue;
      }
      const progress = r.life / r.maxLife;
      const scale = 1 + progress * r.maxRadius;
      r.mesh.scale.set(scale, scale, 1);
      r.mesh.material.opacity = (1 - progress) * 0.85;
    }
  }

  public onResize(): void {
    const w = window.innerWidth || 1280;
    const h = window.innerHeight || 720;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  public render(): void {
    this.renderer.render(this.scene, this.camera);
  }
}
