import THREE from '../vendor/three';
import { EnemyAIState, EnemyArchetypeId } from '../types';
import { ENEMY_ARCHETYPES, EnemyArchetypeConfig } from '../data/enemies';

export class Enemy {
  public id: string;
  public archetype: EnemyArchetypeConfig;
  public group: any;
  public spawnPos: { x: number; z: number };
  public health: number;
  public maxHealth: number;
  public aiState: EnemyAIState = 'idle';
  public stateTimer = 0;
  public cooldownTimer = 0;
  public rewardGranted = false;
  public isPhaseTwo = false;
  public hasTriggeredAttackHit = false;
  public slowTimer = 0;
  public burnTimer = 0;

  private bodyMesh: any;
  private leftArm: any;
  private rightArm: any;
  private telegraphRing: any;
  private bossAuraRing: any;
  private animTime = Math.random() * 10;

  constructor(
    id: string,
    archetypeId: EnemyArchetypeId,
    x: number,
    z: number,
    scene: any
  ) {
    this.id = id;
    this.archetype = ENEMY_ARCHETYPES[archetypeId];
    this.spawnPos = { x, z };
    this.maxHealth = this.archetype.maxHealth;
    this.health = this.maxHealth;

    this.group = new THREE.Group();
    this.group.position.set(x, 0, z);
    this.buildMesh();
    scene.add(this.group);
  }

  private buildMesh(): void {
    const s = this.archetype.scale;
    const primaryMat = new THREE.MeshStandardMaterial({
      color: this.archetype.primaryColor,
      roughness: 0.65,
      metalness: 0.35
    });
    const secondaryMat = new THREE.MeshStandardMaterial({
      color: this.archetype.secondaryColor,
      roughness: 0.55
    });
    const eyeMat = new THREE.MeshBasicMaterial({
      color: this.archetype.eyeColor
    });

    if (this.archetype.id === 'shadow_wolf') {
      // Quadruped Shadow Wolf silhouette
      this.bodyMesh = new THREE.Mesh(new THREE.BoxGeometry(0.65 * s, 0.55 * s, 1.35 * s), primaryMat);
      this.bodyMesh.position.set(0, 0.62 * s, 0);
      this.group.add(this.bodyMesh);

      const head = new THREE.Mesh(new THREE.BoxGeometry(0.48 * s, 0.45 * s, 0.58 * s), secondaryMat);
      head.position.set(0, 0.88 * s, -0.72 * s);
      this.group.add(head);

      const eyes = new THREE.Mesh(new THREE.BoxGeometry(0.36 * s, 0.1 * s, 0.1 * s), eyeMat);
      eyes.position.set(0, 0.94 * s, -1.02 * s);
      this.group.add(eyes);

      this.leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.18 * s, 0.55 * s, 0.18 * s), primaryMat);
      this.leftArm.position.set(-0.22 * s, 0.28 * s, -0.42 * s);
      this.group.add(this.leftArm);

      this.rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.18 * s, 0.55 * s, 0.18 * s), primaryMat);
      this.rightArm.position.set(0.22 * s, 0.28 * s, -0.42 * s);
      this.group.add(this.rightArm);
    } else {
      // Humanoid Soldier / Elite Hunter / Boss Captain
      this.bodyMesh = new THREE.Mesh(new THREE.BoxGeometry(0.74 * s, 1.05 * s, 0.46 * s), primaryMat);
      this.bodyMesh.position.set(0, 1.12 * s, 0);
      this.group.add(this.bodyMesh);

      const pauldrons = new THREE.Mesh(new THREE.BoxGeometry(1.15 * s, 0.28 * s, 0.54 * s), secondaryMat);
      pauldrons.position.set(0, 1.56 * s, 0);
      this.group.add(pauldrons);

      const helm = new THREE.Mesh(new THREE.BoxGeometry(0.44 * s, 0.46 * s, 0.44 * s), secondaryMat);
      helm.position.set(0, 1.92 * s, 0);
      this.group.add(helm);

      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.34 * s, 0.1 * s, 0.12 * s), eyeMat);
      visor.position.set(0, 1.92 * s, -0.22 * s);
      this.group.add(visor);

      if (this.archetype.isBoss) {
        // Boss horns & glowing ember crest
        const leftHorn = new THREE.Mesh(new THREE.ConeGeometry(0.12 * s, 0.55 * s, 5), eyeMat);
        leftHorn.position.set(-0.26 * s, 2.28 * s, 0);
        this.group.add(leftHorn);
        const rightHorn = new THREE.Mesh(new THREE.ConeGeometry(0.12 * s, 0.55 * s, 5), eyeMat);
        rightHorn.position.set(0.26 * s, 2.28 * s, 0);
        this.group.add(rightHorn);
      }

      this.leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.24 * s, 0.72 * s, 0.24 * s), primaryMat);
      this.leftArm.position.set(-0.52 * s, 1.18 * s, 0);
      this.group.add(this.leftArm);

      this.rightArm = new THREE.Group();
      this.rightArm.position.set(0.52 * s, 1.38 * s, 0);
      const rArmMesh = new THREE.Mesh(new THREE.BoxGeometry(0.24 * s, 0.72 * s, 0.24 * s), primaryMat);
      rArmMesh.position.y = -0.28 * s;
      this.rightArm.add(rArmMesh);

      const weaponMat = new THREE.MeshStandardMaterial({
        color: this.archetype.isBoss ? 0xff5500 : 0x64748b,
        emissive: this.archetype.isBoss ? 0xdc2626 : 0x111827,
        emissiveIntensity: 0.7
      });
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.12 * s, 0.16 * s, 1.45 * s), weaponMat);
      blade.position.set(0, -0.58 * s, -0.82 * s);
      this.rightArm.add(blade);
      this.group.add(this.rightArm);
    }

    // Telegraph Ground Warning Ring (shown before dangerous attacks)
    const teleGeom = new THREE.RingGeometry(0.35, this.archetype.attackRange * 0.88, 14);
    const teleMat = new THREE.MeshBasicMaterial({
      color: 0xff2a2a,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.65
    });
    this.telegraphRing = new THREE.Mesh(teleGeom, teleMat);
    this.telegraphRing.rotation.x = -Math.PI * 0.5;
    this.telegraphRing.position.y = 0.08;
    this.telegraphRing.visible = false;
    this.group.add(this.telegraphRing);

    if (this.archetype.isBoss) {
      const auraGeom = new THREE.RingGeometry(1.4, 1.85, 16);
      const auraMat = new THREE.MeshBasicMaterial({
        color: 0xff5500,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.55
      });
      this.bossAuraRing = new THREE.Mesh(auraGeom, auraMat);
      this.bossAuraRing.rotation.x = -Math.PI * 0.5;
      this.bossAuraRing.position.y = 0.06;
      this.group.add(this.bossAuraRing);
    }
  }

  public setTelegraphVisible(visible: boolean, scale = 1.0): void {
    if (this.telegraphRing) {
      this.telegraphRing.visible = visible;
      this.telegraphRing.scale.set(scale, scale, 1);
    }
  }

  public updateVisuals(dt: number): void {
    this.animTime += dt;
    if (this.slowTimer > 0) this.slowTimer = Math.max(0, this.slowTimer - dt);
    if (this.burnTimer > 0) this.burnTimer = Math.max(0, this.burnTimer - dt);

    if (this.aiState === 'dead') {
      this.group.rotation.x = -Math.PI * 0.48;
      this.group.position.y = 0.2;
      this.setTelegraphVisible(false);
      return;
    }

    this.group.rotation.x = 0;
    this.group.position.y = 0;

    if (this.aiState === 'approach') {
      const w = Math.sin(this.animTime * 9.0) * 0.45;
      if (this.leftArm) this.leftArm.rotation.x = w;
      if (this.rightArm) this.rightArm.rotation.x = -w * 0.6;
    } else if (this.aiState === 'telegraph') {
      if (this.rightArm) {
        this.rightArm.rotation.x = -1.35;
      }
      const pulse = 0.85 + Math.sin(this.animTime * 18) * 0.15;
      this.setTelegraphVisible(true, pulse);
    } else if (this.aiState === 'attack') {
      if (this.rightArm) {
        this.rightArm.rotation.x = 0.85;
      }
      this.setTelegraphVisible(false);
    } else {
      if (this.rightArm) this.rightArm.rotation.x = 0.15;
      this.setTelegraphVisible(false);
    }

    if (this.bossAuraRing) {
      this.bossAuraRing.rotation.z += dt * (this.isPhaseTwo ? 3.2 : 1.2);
    }
  }
}
