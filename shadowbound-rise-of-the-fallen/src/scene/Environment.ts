import THREE from '../vendor/three';
import { CollisionWorld } from '../utils/collision';

export class Environment {
  private scene: any;
  private collision: CollisionWorld;
  public shrineCrystal: any = null;
  public forgeFlame: any = null;
  public watchfireFlame: any = null;
  public bossBarrierMesh: any = null;
  public exitGatePortal: any = null;
  private elapsed = 0;

  constructor(scene: any, collision: CollisionWorld) {
    this.scene = scene;
    this.collision = collision;
  }

  public buildChapter1World(): void {
    this.collision.clear();
    this.collision.setWorldBounds(-55, 55, -92, 55);

    this.buildTerrainAndPaths();
    this.buildRuinedVillage();
    this.buildWatchfireAndAldricCamp();
    this.buildBlacksmithForge();
    this.buildWesternGuardianShrine();
    this.buildEasternForestOutskirts();
    this.buildNorthernBossSanctum();
    this.buildPerimeterWallsAndRocks();
  }

  private buildTerrainAndPaths(): void {
    // Main ground plane
    const groundGeom = new THREE.PlaneGeometry(130, 170, 12, 12);
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0x1a2029,
      roughness: 0.92,
      metalness: 0.05
    });
    const ground = new THREE.Mesh(groundGeom, groundMat);
    ground.rotation.x = -Math.PI * 0.5;
    ground.position.set(0, 0, -15);
    ground.receiveShadow = true;
    this.scene.add(ground);

    // Cobblestone main road from South Gate (z=48) to Northern Sanctum (z=-80)
    const roadMat = new THREE.MeshStandardMaterial({ color: 0x2b323d, roughness: 0.85 });
    for (let z = 46; z >= -42; z -= 6) {
      const stone = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.12, 5.2), roadMat);
      stone.position.set(0, 0.04, z);
      this.scene.add(stone);
    }

    // West branch path to Guardian Shrine
    for (let x = -4; x >= -22; x -= 4.5) {
      const stone = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.12, 3.6), roadMat);
      stone.position.set(x, 0.04, 10);
      this.scene.add(stone);
    }

    // East branch path to Blacksmith & Woods
    for (let x = 4; x <= 24; x += 4.5) {
      const stone = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.12, 3.6), roadMat);
      stone.position.set(x, 0.04, 14);
      this.scene.add(stone);
    }
  }

  private buildRuinedHouse(id: string, x: number, z: number, width: number, depth: number, rotY = 0): void {
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    group.rotation.y = rotY;

    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x353b47, roughness: 0.88 });
    const timberMat = new THREE.MeshStandardMaterial({ color: 0x3d281a, roughness: 0.9 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x231b24, roughness: 0.85 });

    // Base stone walls
    const wallMesh = new THREE.Mesh(new THREE.BoxGeometry(width, 3.6, depth), stoneMat);
    wallMesh.position.y = 1.8;
    group.add(wallMesh);

    // Timber corner beams
    const beamGeom = new THREE.BoxGeometry(0.45, 4.0, 0.45);
    const offsets = [
      [-width * 0.48, -depth * 0.48],
      [width * 0.48, -depth * 0.48],
      [-width * 0.48, depth * 0.48],
      [width * 0.48, depth * 0.48]
    ];
    for (const [ox, oz] of offsets) {
      const beam = new THREE.Mesh(beamGeom, timberMat);
      beam.position.set(ox, 2.0, oz);
      group.add(beam);
    }

    // Gabled broken roof
    const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(width, depth) * 0.68, 2.6, 4), roofMat);
    roof.position.y = 4.8;
    roof.rotation.y = Math.PI * 0.25;
    group.add(roof);

    this.scene.add(group);
    this.collision.addBox(id, x, z, width + 0.4, depth + 0.4, 4.8, 'building');
  }

  private buildRuinedVillage(): void {
    // Ruined cottages flanking the village entrance and square
    this.buildRuinedHouse('house_sw', -12, 30, 6.5, 5.5, 0.08);
    this.buildRuinedHouse('house_se', 12, 29, 6.5, 5.5, -0.1);
    this.buildRuinedHouse('house_nw', -13, -4, 7.0, 6.0, 0.04);
    this.buildRuinedHouse('house_ne', 15, -6, 7.2, 5.8, -0.06);

    // Broken stone pillars in the village square
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x454d5c, roughness: 0.8 });
    const pillarCoords = [
      [-7, 17], [7, 17], [-7, 4], [7, 4], [-8, -18], [8, -18]
    ];
    pillarCoords.forEach(([px, pz], idx) => {
      const h = 2.6 + (idx % 2) * 1.1;
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.78, h, 8), pillarMat);
      p.position.set(px, h * 0.5, pz);
      this.scene.add(p);
      this.collision.addBox(`pillar_${idx}`, px, pz, 1.5, 1.5, h, 'pillar');
    });
  }

  private buildWatchfireAndAldricCamp(): void {
    // Watchfire ring at (0, 0, 22)
    const fireGroup = new THREE.Group();
    fireGroup.position.set(0, 0, 22);

    const ringStoneMat = new THREE.MeshStandardMaterial({ color: 0x4b5563 });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const rock = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.4, 0.55), ringStoneMat);
      rock.position.set(Math.cos(a) * 1.1, 0.2, Math.sin(a) * 1.1);
      fireGroup.add(rock);
    }

    const flameMat = new THREE.MeshStandardMaterial({
      color: 0xff6b1a,
      emissive: 0xff5500,
      emissiveIntensity: 1.2
    });
    this.watchfireFlame = new THREE.Mesh(new THREE.ConeGeometry(0.65, 1.5, 6), flameMat);
    this.watchfireFlame.position.y = 0.85;
    fireGroup.add(this.watchfireFlame);
    this.scene.add(fireGroup);
    this.collision.addBox('watchfire_camp', 0, 22, 2.2, 2.2, 1.5, 'prop');

    // Survivor Aldric NPC mesh at (-2.8, 0, 20.5)
    const aldric = new THREE.Group();
    aldric.position.set(-2.8, 0, 20.5);
    aldric.rotation.y = 0.65;

    const cloakMat = new THREE.MeshStandardMaterial({ color: 0x253447 });
    const armorMat = new THREE.MeshStandardMaterial({ color: 0x4b5563 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xd6b49c });
    const markerMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 1.35, 8), cloakMat);
    body.position.y = 0.95;
    aldric.add(body);

    const shoulders = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.35, 0.55), armorMat);
    shoulders.position.y = 1.45;
    aldric.add(shoulders);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), skinMat);
    head.position.y = 1.88;
    aldric.add(head);

    // Golden Quest Exclamation Diamond above Aldric
    const questIcon = new THREE.Mesh(new THREE.OctahedronGeometry(0.26), markerMat);
    questIcon.position.y = 2.65;
    aldric.add(questIcon);

    this.scene.add(aldric);
    this.collision.addBox('npc_aldric_col', -2.8, 20.5, 1.2, 1.2, 2.2, 'npc');
  }

  private buildBlacksmithForge(): void {
    // Blacksmith Station at (14, 0, 14)
    const forgeGroup = new THREE.Group();
    forgeGroup.position.set(14, 0, 14);

    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x2e3440 });
    const anvilMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.7, roughness: 0.3 });
    const coalMat = new THREE.MeshStandardMaterial({
      color: 0xff4500,
      emissive: 0xff3300,
      emissiveIntensity: 1.1
    });

    // Stone hearth
    const hearth = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.6, 2.6), stoneMat);
    hearth.position.set(1.2, 0.8, 0);
    forgeGroup.add(hearth);

    // Glowing coal bed
    this.forgeFlame = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.4, 1.8), coalMat);
    this.forgeFlame.position.set(1.2, 1.68, 0);
    forgeGroup.add(this.forgeFlame);

    // Blacksmith Anvil
    const anvilBase = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.9, 0.7), stoneMat);
    anvilBase.position.set(-1.3, 0.45, 0);
    forgeGroup.add(anvilBase);

    const anvilTop = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.45, 0.65), anvilMat);
    anvilTop.position.set(-1.3, 1.05, 0);
    forgeGroup.add(anvilTop);

    this.scene.add(forgeGroup);
    this.collision.addBox('forge_station', 14, 14, 4.5, 3.0, 2.8, 'prop');
  }

  private buildWesternGuardianShrine(): void {
    // Ancient Guardian Shrine at (-22, 0, 10)
    const shrineGroup = new THREE.Group();
    shrineGroup.position.set(-22, 0, 10);

    const daisMat = new THREE.MeshStandardMaterial({ color: 0x2d3748 });
    const crystalMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 1.35
    });

    const dais = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.2, 0.7, 8), daisMat);
    dais.position.y = 0.35;
    shrineGroup.add(dais);

    // Runic arches around the crystal
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.55, 3.8, 0.55), daisMat);
      col.position.set(Math.cos(a) * 2.1, 2.1, Math.sin(a) * 2.1);
      shrineGroup.add(col);
    }

    this.shrineCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.85), crystalMat);
    this.shrineCrystal.position.y = 2.4;
    shrineGroup.add(this.shrineCrystal);

    this.scene.add(shrineGroup);
    this.collision.addBox('shrine_pedestal', -22, 10, 2.6, 2.6, 3.8, 'prop');
  }

  private buildEasternForestOutskirts(): void {
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x2d1e17, roughness: 0.95 });
    const canopyMat = new THREE.MeshStandardMaterial({ color: 0x152620, roughness: 0.9 });

    const treePositions = [
      [25, 26], [32, 18], [28, 4], [35, -6], [24, -16], [34, -22],
      [-26, 26], [-32, 18], [-29, -4], [-34, -16], [-24, -26],
      [20, -32], [-20, -32], [30, 32], [-30, 32]
    ];

    treePositions.forEach(([tx, tz], idx) => {
      const tree = new THREE.Group();
      tree.position.set(tx, 0, tz);

      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.7, 3.6, 6), trunkMat);
      trunk.position.y = 1.8;
      tree.add(trunk);

      const leaves = new THREE.Mesh(new THREE.ConeGeometry(2.6, 5.2, 6), canopyMat);
      leaves.position.y = 5.2;
      tree.add(leaves);

      this.scene.add(tree);
      this.collision.addBox(`tree_${idx}`, tx, tz, 1.4, 1.4, 6.0, 'tree');
    });
  }

  private buildNorthernBossSanctum(): void {
    // Northern Sanctum Arena centered at (0, 0, -58), radius ~22
    const sanctumMat = new THREE.MeshStandardMaterial({ color: 0x222634, roughness: 0.85 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x4c1d24, roughness: 0.7 });

    // Circular arena floor dais
    const arenaFloor = new THREE.Mesh(new THREE.CylinderGeometry(22, 23, 0.25, 16), sanctumMat);
    arenaFloor.position.set(0, 0.08, -58);
    this.scene.add(arenaFloor);

    // Arena perimeter columns and enclosing walls (leaving south entrance at z=-36 and north exit at z=-80)
    const wallSegments = [
      { id: 'sanctum_w1', x: -15, z: -38, w: 18, d: 2.5 },
      { id: 'sanctum_e1', x: 15, z: -38, w: 18, d: 2.5 },
      { id: 'sanctum_west', x: -23, z: -58, w: 2.8, d: 42 },
      { id: 'sanctum_east', x: 23, z: -58, w: 2.8, d: 42 },
      { id: 'sanctum_nw', x: -14, z: -79, w: 18, d: 2.8 },
      { id: 'sanctum_ne', x: 14, z: -79, w: 18, d: 2.8 }
    ];

    for (const seg of wallSegments) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(seg.w, 5.5, seg.d), sanctumMat);
      mesh.position.set(seg.x, 2.75, seg.z);
      this.scene.add(mesh);
      this.collision.addBox(seg.id, seg.x, seg.z, seg.w, seg.d, 5.5, 'wall');
    }

    // Dynamic Boss Barrier Gate across south entrance (0, 0, -38) - hidden until boss fight starts
    const barrierMat = new THREE.MeshBasicMaterial({
      color: 0xff2244,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide
    });
    this.bossBarrierMesh = new THREE.Mesh(new THREE.BoxGeometry(11.5, 4.8, 0.4), barrierMat);
    this.bossBarrierMesh.position.set(0, 2.4, -38);
    this.bossBarrierMesh.visible = false;
    this.scene.add(this.bossBarrierMesh);

    // Northern Exit Gate to Chapter 2: The Whispering Forest at (0, 0, -80)
    const gateGroup = new THREE.Group();
    gateGroup.position.set(0, 0, -80);

    const leftPost = new THREE.Mesh(new THREE.BoxGeometry(1.8, 6.5, 1.8), trimMat);
    leftPost.position.set(-4.2, 3.25, 0);
    gateGroup.add(leftPost);

    const rightPost = new THREE.Mesh(new THREE.BoxGeometry(1.8, 6.5, 1.8), trimMat);
    rightPost.position.set(4.2, 3.25, 0);
    gateGroup.add(rightPost);

    const lintel = new THREE.Mesh(new THREE.BoxGeometry(10.8, 1.4, 2.2), trimMat);
    lintel.position.set(0, 6.6, 0);
    gateGroup.add(lintel);

    const portalMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide
    });
    this.exitGatePortal = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 5.6), portalMat);
    this.exitGatePortal.position.set(0, 2.8, 0);
    gateGroup.add(this.exitGatePortal);

    this.scene.add(gateGroup);
    this.collision.addBox('exit_gate_left', -4.2, -80, 1.8, 1.8, 6.5, 'wall');
    this.collision.addBox('exit_gate_right', 4.2, -80, 1.8, 1.8, 6.5, 'wall');
  }

  private buildPerimeterWallsAndRocks(): void {
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x272d38, roughness: 0.92 });
    const rocks = [
      [-18, 40, 4.5], [18, 40, 4.5], [-36, 4, 5.2], [38, 6, 5.0],
      [-19, -18, 4.0], [19, -18, 4.0]
    ];
    rocks.forEach(([rx, rz, rsize], i) => {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(rsize * 0.55), rockMat);
      rock.position.set(rx, rsize * 0.35, rz);
      this.scene.add(rock);
      this.collision.addBox(`boulder_${i}`, rx, rz, rsize * 0.85, rsize * 0.85, rsize, 'rock');
    });
  }

  public setBossArenaLocked(locked: boolean): void {
    if (this.bossBarrierMesh) {
      this.bossBarrierMesh.visible = locked;
    }
    this.collision.removeColliderById('boss_arena_barrier');
    if (locked) {
      this.collision.addBox('boss_arena_barrier', 0, -38, 11.5, 1.0, 5.0, 'barrier');
    }
  }

  public update(dt: number): void {
    this.elapsed += dt;
    if (this.shrineCrystal) {
      this.shrineCrystal.rotation.y += dt * 1.2;
      this.shrineCrystal.position.y = 2.4 + Math.sin(this.elapsed * 2.5) * 0.22;
    }
    if (this.watchfireFlame) {
      const s = 0.92 + Math.sin(this.elapsed * 10) * 0.12;
      this.watchfireFlame.scale.set(s, 0.9 + Math.cos(this.elapsed * 12) * 0.15, s);
    }
  }
}
