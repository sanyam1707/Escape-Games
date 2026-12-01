import THREE from '../vendor/three';

export class Lighting {
  private scene: any;
  public moonLight: any;
  public watchfireLight: any;
  public forgeLight: any;
  public shrineLight: any;
  public bossArenaLight: any;
  private elapsed = 0;

  constructor(scene: any) {
    this.scene = scene;
    this.setupLights();
  }

  private setupLights(): void {
    const hemi = new THREE.HemisphereLight(0x3b4d7a, 0x16141c, 0.75);
    this.scene.add(hemi);

    const ambient = new THREE.AmbientLight(0x242c40, 0.6);
    this.scene.add(ambient);

    this.moonLight = new THREE.DirectionalLight(0x8ab4f8, 1.15);
    this.moonLight.position.set(28, 48, 22);
    this.moonLight.castShadow = true;
    this.scene.add(this.moonLight);

    // Village Watchfire warm orange light
    this.watchfireLight = new THREE.PointLight(0xff7722, 2.4, 24);
    this.watchfireLight.position.set(0, 2.2, 22);
    this.scene.add(this.watchfireLight);

    // Blacksmith Forge intense ember light
    this.forgeLight = new THREE.PointLight(0xff4500, 2.6, 22);
    this.forgeLight.position.set(14, 2.4, 14);
    this.scene.add(this.forgeLight);

    // Western Guardian Shrine azure light
    this.shrineLight = new THREE.PointLight(0x38bdf8, 2.5, 24);
    this.shrineLight.position.set(-22, 3.0, 10);
    this.scene.add(this.shrineLight);

    // Northern Boss Sanctum ominous crimson light
    this.bossArenaLight = new THREE.PointLight(0xdc2626, 2.2, 34);
    this.bossArenaLight.position.set(0, 5.0, -58);
    this.scene.add(this.bossArenaLight);
  }

  public setBossPhaseTwoAtmosphere(active: boolean): void {
    if (active) {
      this.bossArenaLight.color.setHex(0xff1144);
      this.bossArenaLight.intensity = 3.6;
      if (this.scene.fog) {
        this.scene.fog.color.setHex(0x1f0913);
      }
    } else {
      this.bossArenaLight.color.setHex(0xdc2626);
      this.bossArenaLight.intensity = 2.2;
      if (this.scene.fog) {
        this.scene.fog.color.setHex(0x0b101b);
      }
    }
  }

  public setVictoryAtmosphere(): void {
    this.bossArenaLight.color.setHex(0x38bdf8);
    this.bossArenaLight.intensity = 2.8;
    if (this.scene.fog) {
      this.scene.fog.color.setHex(0x101c2e);
    }
  }

  public update(dt: number): void {
    this.elapsed += dt;
    // Subtle firelight flicker
    this.watchfireLight.intensity = 2.2 + Math.sin(this.elapsed * 7.5) * 0.25 + Math.cos(this.elapsed * 13) * 0.12;
    this.forgeLight.intensity = 2.4 + Math.sin(this.elapsed * 9.0) * 0.3;
    this.shrineLight.intensity = 2.3 + Math.sin(this.elapsed * 3.2) * 0.35;
  }
}
