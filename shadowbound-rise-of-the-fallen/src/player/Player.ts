import THREE from '../vendor/three';
import { CombatState, WeaponData } from '../types';

export class Player {
  public group: any;
  private torso: any;
  private head: any;
  private cloak: any;
  private leftArm: any;
  private rightArm: any;
  private markGlow: any;
  private leftLeg: any;
  private rightLeg: any;
  private swordBlade: any;
  private swordGuard: any;
  private animTime = 0;

  constructor(scene: any, startPos: { x: number; y: number; z: number }) {
    this.group = new THREE.Group();
    this.group.position.set(startPos.x, startPos.y, startPos.z);

    this.buildCharacterMesh();
    scene.add(this.group);
  }

  private buildCharacterMesh(): void {
    const armorMat = new THREE.MeshStandardMaterial({ color: 0x252b38, metalness: 0.55, roughness: 0.45 });
    const leatherMat = new THREE.MeshStandardMaterial({ color: 0x3b281e, roughness: 0.8 });
    const cloakMat = new THREE.MeshStandardMaterial({ color: 0x141824, roughness: 0.9, side: THREE.DoubleSide });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xd9b396, roughness: 0.7 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.85 });
    const markMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

    // Legs
    const legGeom = new THREE.BoxGeometry(0.24, 0.75, 0.26);
    this.leftLeg = new THREE.Mesh(legGeom, leatherMat);
    this.leftLeg.position.set(-0.18, 0.38, 0);
    this.group.add(this.leftLeg);

    this.rightLeg = new THREE.Mesh(legGeom, leatherMat);
    this.rightLeg.position.set(0.18, 0.38, 0);
    this.group.add(this.rightLeg);

    // Armored Torso
    this.torso = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.85, 0.42), armorMat);
    this.torso.position.set(0, 1.15, 0);
    this.group.add(this.torso);

    // Shoulder Pauldrons
    const pauldronGeom = new THREE.BoxGeometry(0.32, 0.24, 0.46);
    const leftPauldron = new THREE.Mesh(pauldronGeom, armorMat);
    leftPauldron.position.set(-0.46, 1.48, 0);
    this.group.add(leftPauldron);

    const rightPauldron = new THREE.Mesh(pauldronGeom, armorMat);
    rightPauldron.position.set(0.46, 1.48, 0);
    this.group.add(rightPauldron);

    // Dark Flowing Cloak
    this.cloak = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.28, 0.08), cloakMat);
    this.cloak.position.set(0, 0.96, 0.24);
    this.cloak.rotation.x = 0.14;
    this.group.add(this.cloak);

    // Head & Hair
    this.head = new THREE.Group();
    this.head.position.set(0, 1.82, 0);
    const skull = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.42, 0.4), skinMat);
    this.head.add(skull);
    const hair = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.22, 0.44), hairMat);
    hair.position.set(0, 0.16, 0.02);
    this.head.add(hair);
    this.group.add(this.head);

    // Left Arm with Glowing Blue Conduit Mark
    this.leftArm = new THREE.Group();
    this.leftArm.position.set(-0.48, 1.38, 0);
    const lArmMesh = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.68, 0.22), leatherMat);
    lArmMesh.position.y = -0.28;
    this.leftArm.add(lArmMesh);

    this.markGlow = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.28, 0.25), markMat);
    this.markGlow.position.set(0, -0.36, 0);
    this.leftArm.add(this.markGlow);
    this.group.add(this.leftArm);

    // Right Arm + Equipped Sword
    this.rightArm = new THREE.Group();
    this.rightArm.position.set(0.48, 1.38, 0);
    const rArmMesh = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.68, 0.22), armorMat);
    rArmMesh.position.y = -0.28;
    this.rightArm.add(rArmMesh);

    // Sword Hilt & Blade attached to hand
    this.swordGuard = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.08, 0.14),
      new THREE.MeshStandardMaterial({ color: 0xd97706 })
    );
    this.swordGuard.position.set(0, -0.62, -0.25);
    this.rightArm.add(this.swordGuard);

    this.swordBlade = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.14, 1.45),
      new THREE.MeshStandardMaterial({
        color: 0x94a3b8,
        emissive: 0x1e293b,
        emissiveIntensity: 0.5
      })
    );
    this.swordBlade.position.set(0, -0.62, -0.95);
    this.rightArm.add(this.swordBlade);

    this.group.add(this.rightArm);
  }

  public updateWeaponAppearance(weapon: WeaponData): void {
    if (!this.swordBlade || !this.swordBlade.material) return;
    this.swordBlade.material.color.setHex(weapon.bladeColor);
    this.swordBlade.material.emissive.setHex(weapon.emissiveColor);
    this.swordBlade.material.emissiveIntensity = 0.45 + (weapon.upgradeLevel - 1) * 0.22;
    const scaleBoost = 1 + (weapon.upgradeLevel - 1) * 0.06;
    this.swordBlade.scale.set(scaleBoost, scaleBoost, 1 + (weapon.upgradeLevel - 1) * 0.05);
  }

  public updateAnimation(dt: number, state: CombatState, isSprinting: boolean, stateTimer: number): void {
    this.animTime += dt;

    // Reset baseline transforms
    this.group.rotation.x = 0;
    this.group.rotation.z = 0;
    this.torso.position.y = 1.15;

    switch (state) {
      case 'idle': {
        const breath = Math.sin(this.animTime * 2.6) * 0.03;
        this.torso.position.y = 1.15 + breath;
        this.leftArm.rotation.set(0.12, 0, 0.06);
        this.rightArm.rotation.set(0.18, 0, -0.08);
        this.leftLeg.rotation.x = 0;
        this.rightLeg.rotation.x = 0;
        this.cloak.rotation.x = 0.14 + Math.sin(this.animTime * 2.0) * 0.04;
        break;
      }
      case 'moving': {
        const freq = isSprinting ? 13.5 : 8.5;
        const amp = isSprinting ? 0.68 : 0.45;
        const wave = Math.sin(this.animTime * freq);
        this.leftLeg.rotation.x = wave * amp;
        this.rightLeg.rotation.x = -wave * amp;
        this.leftArm.rotation.x = -wave * amp * 0.7;
        this.rightArm.rotation.x = wave * amp * 0.5 + 0.25;
        this.torso.position.y = 1.15 + Math.abs(wave) * 0.06;
        this.cloak.rotation.x = (isSprinting ? 0.42 : 0.26) + Math.abs(wave) * 0.12;
        break;
      }
      case 'attacking_light': {
        const swing = Math.sin(Math.min(1, stateTimer / 0.38) * Math.PI);
        this.rightArm.rotation.set(-1.35 * swing, -0.6 * swing, -0.35);
        this.leftArm.rotation.set(0.4 * swing, 0, 0.2);
        this.torso.rotation.y = swing * 0.35;
        break;
      }
      case 'attacking_heavy': {
        const cleave = Math.sin(Math.min(1, stateTimer / 0.62) * Math.PI);
        this.rightArm.rotation.set(-1.85 * cleave, 0, -0.15);
        this.leftArm.rotation.set(-0.9 * cleave, 0, 0.25);
        this.torso.position.y = 1.15 + cleave * 0.18;
        break;
      }
      case 'dodging': {
        this.group.rotation.x = -0.55;
        this.cloak.rotation.x = 0.7;
        break;
      }
      case 'blocking': {
        this.rightArm.rotation.set(-0.95, 0.65, -0.5);
        this.leftArm.rotation.set(-0.75, -0.3, 0.2);
        break;
      }
      case 'ability': {
        this.leftArm.rotation.set(-1.45, 0, 0.4);
        this.rightArm.rotation.set(0.5, 0, -0.4);
        break;
      }
      case 'staggered': {
        this.group.rotation.x = 0.28;
        break;
      }
      case 'dead': {
        this.group.rotation.x = -Math.PI * 0.46;
        this.group.position.y = 0.25;
        break;
      }
    }
  }
}
