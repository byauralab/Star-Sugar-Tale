import * as THREE from 'three';
import { MaterialLibrary } from './materials';
import {
  addContactShadow,
  createBlacksmithCampProp,
  createBotanicalBushProp,
  createBridgeBalloons,
  createBuntingFence,
  createCaramelReefProp,
  createFireBrazierProp,
  createFlockedBushProp,
  createFlockedFoliageGeometry,
  createFlowerPot,
  createForestLanternPost,
  createGachaMachineModel,
  createGearGeometry,
  createGlowingCandyJar,
  createHotAirBalloon,
  createLaserPillarProp,
  createMusicBoxModel,
  createNoteRingProp,
  createPlazaDecorProp,
  createPortalArch,
  createSeaShellProp,
  createSnowCabinProp,
  createSnowPineProp,
  createTreeProp,
  createWorkshopGearWall,
  MusicBoxRig,
} from './models';
import { PLAZA_SLOTS } from './storyData';
import { ChapterId, PlazaDecorStyle, PlazaSlotId, StageConfig } from './types';

export interface WalkZone {
  type: 'circle' | 'box';
  x: number;
  z: number;
  r?: number;
  w?: number;
  d?: number;
}

export interface SolidObstacle {
  x: number;
  z: number;
  r: number;
}

export interface MapPortal {
  id: string;
  x: number;
  z: number;
  targetChapter: ChapterId;
  label: string;
  color: number;
  mesh: THREE.Group;
  fogWall?: THREE.Mesh;
}

export interface CloudSeaPuff {
  mesh: THREE.Object3D;
  baseY: number;
  phase: number;
}

export interface AmbientParticleField {
  points: THREE.Points;
  mode: 'spores' | 'stardust' | 'rain' | 'bubbles' | 'snow';
  basePositions: Float32Array;
  phases: Float32Array;
}

export interface FloatingPetal {
  mesh: THREE.Object3D;
  baseX: number;
  baseZ: number;
  phase: number;
}

export interface StageCaramelReef {
  id: string;
  mesh: THREE.Group;
  pos: THREE.Vector3;
  radius: number;
  intact: boolean;
  respawnTimer: number;
}

export interface StageFireBrazier {
  id: string;
  mesh: THREE.Group;
  flame: THREE.Object3D | null;
  light: THREE.PointLight | null;
  pos: THREE.Vector3;
  lit: boolean;
  litTimer: number;
}

export interface StageFloorGear {
  mesh: THREE.Object3D;
  x: number;
  z: number;
  r: number;
  omega: number;
}

export interface StageLaserEmitter {
  origin: THREE.Vector3;
  angle: number;
  baseAngle: number;
  sweepSpeed: number;
  length: number;
  warnLine: THREE.Mesh;
  beamMesh: THREE.Mesh;
  timer: number;
  phase: 'idle' | 'warn' | 'fire';
}

export interface StageMapMechanics {
  tideWaterMesh?: THREE.Mesh;
  tideFoamMesh?: THREE.Mesh;
  highlandZones: Array<{ x: number; z: number; r: number }>;
  caramelReefs: StageCaramelReef[];
  iceZones: Array<{ x: number; z: number; r: number }>;
  braziers: StageFireBrazier[];
  floorGears: StageFloorGear[];
  laserEmitters: StageLaserEmitter[];
  noteRings: THREE.Object3D[];
  dynamicIceOverlay?: THREE.Mesh;
}

export interface BuiltChapterMap {
  id: ChapterId;
  root: THREE.Group;
  spawnPos: THREE.Vector3;
  walkZones: WalkZone[];
  obstacles: SolidObstacle[];
  groundHeightAt: (x: number, z: number) => number;
  musicBox: MusicBoxRig | null;
  gachaMachine: THREE.Group | null;
  plazaDecorGroup: THREE.Group | null;
  plazaLampLights: THREE.PointLight[];
  hotAirBalloon: THREE.Group | null;
  bridgeBalloons: THREE.Group | null;
  floatingPetals: FloatingPetal[];
  portals: MapPortal[];
  plazaFlowers: THREE.Group[];
  clouds: THREE.Group[];
  cloudSeaPuffs: CloudSeaPuff[];
  ambientParticles: AmbientParticleField | null;
  rainParticles: AmbientParticleField | null;
  auroraBubbles: AmbientParticleField | null;
  workshopGears: THREE.Object3D[];
  workshopJars: Array<{ mesh: THREE.Object3D; baseY: number; phase: number }>;
  wasdDecal: THREE.Mesh | null;
  stageMechanics?: StageMapMechanics;
}

export function rebuildPlazaDecorGroup(
  group: THREE.Group,
  decor: Record<PlazaSlotId, PlazaDecorStyle>,
  mats: MaterialLibrary
): THREE.PointLight[] {
  group.clear();
  const lights: THREE.PointLight[] = [];
  PLAZA_SLOTS.forEach((slot) => {
    const style = decor[slot.id] ?? 'none';
    const prop = createPlazaDecorProp(slot.id, style, mats);
    if (!prop) return;
    prop.position.set(slot.x, 0.12, slot.z);
    prop.rotation.y = slot.rotY;
    prop.traverse((child) => {
      if (child instanceof THREE.PointLight && child.name === 'plazaLampLight') {
        lights.push(child);
      }
    });
    group.add(prop);
  });
  return lights;
}

function createCloudCluster(mats: MaterialLibrary, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const cloudMat = mats.wool(0xfffaf2);
  const parts: Array<[number, number, number, number]> = [
    [0, 0, 0, 1.4],
    [-1.15, -0.18, 0.15, 0.95],
    [1.2, -0.15, -0.1, 1.05],
    [0.25, 0.42, -0.25, 0.85],
  ];
  parts.forEach(([x, y, z, r]) => {
    const s = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), cloudMat);
    s.position.set(x, y, z);
    g.add(s);
  });
  g.scale.setScalar(scale);
  return g;
}

function createFlowerCluster(mats: MaterialLibrary, color: number): THREE.Group {
  const g = new THREE.Group();
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.36, 6), mats.clay(0x5fa649));
  stem.position.y = 0.18;
  g.add(stem);

  const center = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), mats.clay(0xf7cc46, 0.7));
  center.position.y = 0.38;
  g.add(center);

  const petalMat = mats.clay(color, 0.74);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), petalMat);
    p.scale.set(1, 0.45, 1);
    p.position.set(Math.cos(a) * 0.15, 0.37, Math.sin(a) * 0.15);
    g.add(p);
  }
  return g;
}

/**
 * Builds ~410 individually sculpted 3D beveled rounded stone pavers arranged in crisp concentric rings
 * (alternating dusty rose-pink & warm ivory-cream) over a recessed packed-soil mortar bed,
 * with tiny moss & grass tufts growing up between the outer stone joints!
 */
function build3DCobblestonePlaza(root: THREE.Group, mats: MaterialLibrary) {
  // Warm packed-earth / sandy mortar bed recessed slightly below the top of the 3D stone pavers
  const mortarBed = new THREE.Mesh(
    new THREE.CylinderGeometry(11.3, 11.75, 0.12, 48),
    mats.groundMats.riverBank
  );
  mortarBed.position.set(0, 0.03, 0);
  mortarBed.receiveShadow = true;
  root.add(mortarBed);

  // Rounded-corner rectangular stone paver geometry with soft sculpted bevel (1 shared BufferGeometry -> 1 draw call!)
  const w = 0.84;
  const d = 0.86;
  const r = 0.16;
  const hw = w * 0.5;
  const hd = d * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hd);
  shape.lineTo(hw - r, -hd);
  shape.quadraticCurveTo(hw, -hd, hw, -hd + r);
  shape.lineTo(hw, hd - r);
  shape.quadraticCurveTo(hw, hd, hw - r, hd);
  shape.lineTo(-hw + r, hd);
  shape.quadraticCurveTo(-hw, hd, -hw, hd - r);
  shape.lineTo(-hw, -hd + r);
  shape.quadraticCurveTo(-hw, -hd, -hw + r, -hd);

  const paverGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.09,
    bevelEnabled: true,
    bevelThickness: 0.026,
    bevelSize: 0.026,
    bevelSegments: 2,
  });
  paverGeo.rotateX(Math.PI / 2);
  paverGeo.center();

  const rand = (seed: number) => {
    const x = Math.sin(seed * 91.7 + 157.3) * 43758.5453;
    return x - Math.floor(x);
  };

  interface PaverPlacement {
    x: number;
    y: number;
    z: number;
    rotY: number;
    tiltX: number;
    tiltZ: number;
    sx: number;
    sz: number;
    colorHex: number;
  }

  const placements: PaverPlacement[] = [];
  const creamPalette = [0xf7ecd8, 0xf2e4cc, 0xeee0c6, 0xfaf0df];
  const pinkPalette = [0xe8b7c0, 0xe2aeb8, 0xedb8c2, 0xdda7b2];

  // Center circular stone medallion + 10 crisp concentric stone rings radiating out to r = 10.65m
  const ringRadii = [1.05, 2.08, 3.12, 4.18, 5.24, 6.3, 7.36, 8.42, 9.48, 10.52];
  let seed = 1;
  ringRadii.forEach((rad, rIdx) => {
    const circumference = 2 * Math.PI * rad;
    const count = Math.max(6, Math.round(circumference / 1.06));
    const arcPitch = circumference / count;
    const widthScale = THREE.MathUtils.clamp((arcPitch - 0.16) / w, 0.72, 1.18);
    const angleOffset = (rIdx % 2) * (Math.PI / count);

    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + angleOffset;
      const px = Math.cos(a) * rad;
      const pz = Math.sin(a) * rad;
      // Leave tiny organic edge break on outermost ring so meadow grass weaves gently into the plaza edge
      if (rIdx === ringRadii.length - 1 && rand(seed * 13 + 5) < 0.08) {
        seed++;
        continue;
      }

      const isPink = (rIdx + i) % 2 === 1;
      const pal = isPink ? pinkPalette : creamPalette;
      const colorHex = pal[Math.floor(rand(seed * 7 + 3) * pal.length)];

      placements.push({
        x: px,
        y: 0.095 + (rand(seed * 5 + 1) - 0.5) * 0.022,
        z: pz,
        rotY: -a + Math.PI / 2 + (rand(seed * 3 + 2) - 0.5) * 0.04,
        tiltX: (rand(seed * 11 + 4) - 0.5) * 0.028,
        tiltZ: (rand(seed * 17 + 6) - 0.5) * 0.028,
        sx: widthScale * (0.94 + rand(seed * 19 + 8) * 0.1),
        sz: 0.92 + rand(seed * 23 + 9) * 0.12,
        colorHex,
      });
      seed++;
    }
  });

  // Central cream hearthstone disc
  const centerStone = new THREE.Mesh(
    new THREE.CylinderGeometry(0.56, 0.62, 0.13, 18),
    mats.clay(0xf7ecd8, 0.84)
  );
  centerStone.position.set(0, 0.085, 0);
  centerStone.receiveShadow = true;
  centerStone.castShadow = true;
  root.add(centerStone);

  const pavers = new THREE.InstancedMesh(paverGeo, mats.plazaPaver(), placements.length);
  pavers.receiveShadow = true;
  pavers.castShadow = true;
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  placements.forEach((p, idx) => {
    dummy.position.set(p.x, p.y, p.z);
    dummy.rotation.set(p.tiltX, p.rotY, p.tiltZ);
    dummy.scale.set(p.sx, 1, p.sz);
    dummy.updateMatrix();
    pavers.setMatrixAt(idx, dummy.matrix);
    col.setHex(p.colorHex);
    pavers.setColorAt(idx, col);
  });
  pavers.instanceMatrix.needsUpdate = true;
  if (pavers.instanceColor) pavers.instanceColor.needsUpdate = true;
  pavers.computeBoundingSphere();
  root.add(pavers);

  // Tiny moss & grass tufts poking up right between the outer stone joints (matching reference!)
  const creviceCount = 150;
  const creviceGeo = createGrassTuftGeometry(0x28581f, 0x529233, 0xa8d850);
  const creviceGrass = new THREE.InstancedMesh(creviceGeo, mats.grassTuft(), creviceCount);
  creviceGrass.receiveShadow = true;
  let cIdx = 0;
  for (let i = 0; i < 320 && cIdx < creviceCount; i++) {
    const ringIdx = 5 + Math.floor(rand(i * 13 + 7) * 5);
    const rad = ringRadii[Math.min(ringIdx, ringRadii.length - 1)] + 0.52;
    const a = rand(i * 17 + 11) * Math.PI * 2;
    const gx = Math.cos(a) * rad;
    const gz = Math.sin(a) * rad;
    // Keep clear of music box footprint
    if (Math.hypot(gx, gz + 4.2) < 3.4) continue;
    const sc = 0.42 + rand(i * 19 + 3) * 0.44;
    dummy.position.set(gx, 0.08, gz);
    dummy.rotation.set(0, rand(i * 7 + 1) * Math.PI * 2, 0);
    dummy.scale.set(sc, sc * 0.9, sc);
    dummy.updateMatrix();
    creviceGrass.setMatrixAt(cIdx, dummy.matrix);
    cIdx++;
  }
  creviceGrass.count = cIdx;
  creviceGrass.instanceMatrix.needsUpdate = true;
  creviceGrass.computeBoundingSphere();
  root.add(creviceGrass);
}

/**
 * Builds a single crossed 3-blade miniature grass tuft BufferGeometry with rich vertex colors:
 * deep dark forest-green roots (#244f1c) -> vibrant meadow mid (#4e8c30) -> sunlit yellow-green tips (#a8de54).
 */
function createGrassTuftGeometry(
  baseHex = 0x244f1c,
  midHex = 0x529233,
  tipHex = 0xaee055
): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  const cBase = new THREE.Color(baseHex);
  const cMid = new THREE.Color(midHex);
  const cTip = new THREE.Color(tipHex);

  const pushVert = (x: number, y: number, z: number, nx: number, ny: number, nz: number, c: THREE.Color) => {
    positions.push(x, y, z);
    normals.push(nx, ny, nz);
    colors.push(c.r, c.g, c.b);
  };

  // 3 crossed tapered grass blades rotated at 0, 60, 120 deg for lush 3D silhouette from isometric camera!
  const bladeAngles = [0, Math.PI / 3, (Math.PI * 2) / 3];
  const bladeHeights = [0.34, 0.28, 0.31];
  const bladeLeans = [0.06, -0.05, 0.055];
  let vertOffset = 0;

  for (let b = 0; b < 3; b++) {
    const a = bladeAngles[b];
    const h = bladeHeights[b];
    const lean = bladeLeans[b];
    const cosA = Math.cos(a);
    const sinA = Math.sin(a);
    const w0 = 0.075;
    const w1 = 0.048;
    const nx = -sinA;
    const nz = cosA;

    // Bottom left & right
    pushVert(-cosA * w0, 0, -sinA * w0, nx, 0.35, nz, cBase);
    pushVert(cosA * w0, 0, sinA * w0, nx, 0.35, nz, cBase);
    // Mid left & right (slight curve)
    pushVert(-cosA * w1 + nx * lean * 0.4, h * 0.55, -sinA * w1 + nz * lean * 0.4, nx, 0.55, nz, cMid);
    pushVert(cosA * w1 + nx * lean * 0.4, h * 0.55, sinA * w1 + nz * lean * 0.4, nx, 0.55, nz, cMid);
    // Tapered tip
    pushVert(nx * lean, h, nz * lean, nx, 0.85, nz, cTip);

    indices.push(
      vertOffset + 0, vertOffset + 1, vertOffset + 3,
      vertOffset + 0, vertOffset + 3, vertOffset + 2,
      vertOffset + 2, vertOffset + 3, vertOffset + 4
    );
    vertOffset += 5;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  return geo;
}

/**
 * Builds a cute 4-leaf clover miniature BufferGeometry (4 rounded petal-blades radiating around center).
 */
function createFourLeafCloverGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  let vOff = 0;

  for (let l = 0; l < 4; l++) {
    const a = (l / 4) * Math.PI * 2 + 0.35;
    const cx = Math.cos(a) * 0.12;
    const cz = Math.sin(a) * 0.12;
    const rx = 0.095;
    const segs = 6;

    // Center of leaf
    positions.push(cx, 0.075, cz);
    normals.push(0, 1, 0);
    const centerIdx = vOff++;

    for (let s = 0; s <= segs; s++) {
      const sa = (s / segs) * Math.PI * 2;
      positions.push(cx + Math.cos(sa) * rx, 0.068, cz + Math.sin(sa) * rx);
      normals.push(0, 1, 0);
      vOff++;
    }
    for (let s = 0; s < segs; s++) {
      indices.push(centerIdx, centerIdx + 1 + s, centerIdx + 2 + s);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setIndex(indices);
  return geo;
}

/**
 * InstancedMesh scatter of 3400+ 3D wind-sway grass tufts, 4-leaf clovers, white daisies,
 * yellow wildflowers, rounded stepping stones, and spotted red-cap toadstools across the sunlit meadow!
 */
function scatterMeadowFlora(root: THREE.Group, mats: MaterialLibrary, groundHeightAt: (x: number, z: number) => number) {
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();

  // Deterministic pseudo-random helper so flora layout is always lush and balanced
  const rand = (seed: number) => {
    const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  };

  // Stream local-across distance helper (matches exact stream alignment at (11.5, 2), rotation.y = -0.22)
  const cosS = Math.cos(0.22);
  const sinS = Math.sin(0.22);
  const streamAcrossDist = (x: number, z: number): number => {
    const dx = x - 11.5;
    const dz = z - 2;
    return Math.abs(dx * cosS + dz * sinS);
  };

  const validSpot = (x: number, z: number, allowCloseToRim = false): boolean => {
    // Keep center cobblestone plaza clear (allow sparse grass tufts right up to outer rim r=11.05)
    if (Math.hypot(x, z) < (allowCloseToRim ? 11.05 : 11.45)) return false;
    // Keep carved dirt riverbank & clear stream channel completely free of grass blades!
    if (streamAcrossDist(x, z) < 7.65) return false;
    // Keep wooden bridge deck approaches clear
    if (Math.hypot(x - 10.5, z - 11.2) < 4.6) return false;
    return true;
  };

  // 0. 3400+ Instanced 3D Crossed Wind-Animated Grass Tufts (eliminates flat green ground!)
  const grassCount = 3400;
  const grassGeo = createGrassTuftGeometry();
  const grassMesh = new THREE.InstancedMesh(grassGeo, mats.grassTuft(), grassCount);
  grassMesh.castShadow = false;
  grassMesh.receiveShadow = true;

  let gIdx = 0;
  // Dense organic halo of grass blades kissing the outer cobblestone plaza perimeter (220 tufts)
  for (let i = 0; i < 240 && gIdx < grassCount; i++) {
    const a = (i / 240) * Math.PI * 2 + (rand(i * 13 + 5) - 0.5) * 0.08;
    const r = 10.85 + rand(i * 13 + 7) * 2.1;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (streamAcrossDist(x, z) < 7.5 || Math.hypot(x - 6.8, z - 9.2) < 2.5) continue;
    const y = groundHeightAt(x, z);
    const sc = 0.72 + rand(i * 13 + 11) * 0.65;
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, rand(i * 17) * Math.PI * 2, 0);
    dummy.scale.set(sc * 1.08, sc * 0.92, sc * 1.08);
    dummy.updateMatrix();
    grassMesh.setMatrixAt(gIdx, dummy.matrix);
    const tintPick = i % 4;
    color.setHex(tintPick === 0 ? 0xf6ffea : tintPick === 1 ? 0xd9f5c4 : tintPick === 2 ? 0xeaf8d2 : 0xcbe8b4);
    grassMesh.setColorAt(gIdx, color);
    gIdx++;
  }
  // Lush grass clusters framing the outer edges of the warm brown dirt riverbanks (280 tufts)
  for (let i = 0; i < 320 && gIdx < grassCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const along = -34 + rand(i * 19 + 3) * 68;
    const across = side * (7.75 + rand(i * 19 + 7) * 2.4);
    const x = 11.5 + across * cosS - along * sinS;
    const z = 2 + across * sinS + along * cosS;
    if (Math.hypot(x, z) < 11.2 || Math.hypot(x - 10.5, z - 11.2) < 4.4) continue;
    const y = groundHeightAt(x, z);
    const sc = 0.8 + rand(i * 19 + 11) * 0.68;
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, rand(i * 23) * Math.PI * 2, 0);
    dummy.scale.set(sc, sc * (0.9 + rand(i * 29) * 0.35), sc);
    dummy.updateMatrix();
    grassMesh.setMatrixAt(gIdx, dummy.matrix);
    color.setHex(i % 3 === 0 ? 0xd6f0bc : i % 3 === 1 ? 0xeafad0 : 0xc8e4ae);
    grassMesh.setColorAt(gIdx, color);
    gIdx++;
  }
  // Dense meadow-wide 3D grass carpet across playable diorama & surrounding lawns (2900 tufts!)
  for (let i = 0; i < 5200 && gIdx < grassCount; i++) {
    const x = -28 + rand(i * 3 + 701) * 74;
    const z = -34 + rand(i * 3 + 702) * 68;
    if (!validSpot(x, z, true)) continue;
    const y = groundHeightAt(x, z);
    const sc = 0.75 + rand(i * 3 + 703) * 0.72;
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, rand(i * 5 + 17) * Math.PI * 2, 0);
    dummy.scale.set(sc * 1.06, sc * (0.85 + rand(i * 7 + 19) * 0.4), sc * 1.06);
    dummy.updateMatrix();
    grassMesh.setMatrixAt(gIdx, dummy.matrix);
    const t = i % 5;
    color.setHex(t === 0 ? 0xffffff : t === 1 ? 0xe2f5c6 : t === 2 ? 0xd2ebba : t === 3 ? 0xf2fce0 : 0xc7e2ae);
    grassMesh.setColorAt(gIdx, color);
    gIdx++;
  }
  grassMesh.count = gIdx;
  grassMesh.instanceMatrix.needsUpdate = true;
  if (grassMesh.instanceColor) grassMesh.instanceColor.needsUpdate = true;
  grassMesh.computeBoundingSphere();
  root.add(grassMesh);

  // 1. Instanced White Daisies & Yellow Wildflowers (220 blossoms!)
  const flowerCount = 220;
  const petalGeo = new THREE.CylinderGeometry(0.22, 0.16, 0.08, 7);
  const flowerMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78, metalness: 0.0 });
  const flowers = new THREE.InstancedMesh(petalGeo, flowerMat, flowerCount);
  flowers.castShadow = false;
  flowers.receiveShadow = true;

  const centerGeo = new THREE.SphereGeometry(0.09, 6, 6);
  const centerMat = mats.clay(0xf5c842, 0.75);
  const centers = new THREE.InstancedMesh(centerGeo, centerMat, flowerCount);

  let fIdx = 0;
  for (let i = 0; i < 420 && fIdx < flowerCount; i++) {
    const x = (rand(i * 3 + 1) - 0.35) * 68;
    const z = (rand(i * 3 + 2) - 0.5) * 64;
    if (!validSpot(x, z)) continue;
    const y = groundHeightAt(x, z) + 0.07;
    const sc = 0.75 + rand(i * 3 + 3) * 0.6;
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, rand(i) * Math.PI * 2, 0);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    flowers.setMatrixAt(fIdx, dummy.matrix);
    dummy.position.set(x, y + 0.05 * sc, z);
    dummy.updateMatrix();
    centers.setMatrixAt(fIdx, dummy.matrix);

    // Mix crisp white daisies, buttercup yellow, and soft pink blossoms
    const pick = i % 5;
    if (pick === 0 || pick === 1) color.setHex(0xfffdf5);
    else if (pick === 2 || pick === 3) color.setHex(0xffe066);
    else color.setHex(0xf9bed0);
    flowers.setColorAt(fIdx, color);
    fIdx++;
  }
  flowers.count = fIdx;
  centers.count = fIdx;
  flowers.instanceMatrix.needsUpdate = true;
  if (flowers.instanceColor) flowers.instanceColor.needsUpdate = true;
  centers.instanceMatrix.needsUpdate = true;
  flowers.computeBoundingSphere();
  centers.computeBoundingSphere();
  root.add(flowers);
  root.add(centers);

  // 2. Instanced Sculpted Four-Leaf Clovers (240 clusters!)
  const cloverCount = 240;
  const cloverGeo = createFourLeafCloverGeometry();
  const cloverMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.85,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  const clovers = new THREE.InstancedMesh(cloverGeo, cloverMat, cloverCount);
  clovers.receiveShadow = true;

  let cIdx = 0;
  for (let i = 0; i < 600 && cIdx < cloverCount; i++) {
    const x = -24 + rand(i * 5 + 11) * 66;
    const z = -30 + rand(i * 5 + 12) * 60;
    if (!validSpot(x, z, true)) continue;
    const y = groundHeightAt(x, z) + 0.015;
    const sc = 0.8 + rand(i * 5 + 13) * 0.9;
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, rand(i * 7) * Math.PI * 2, 0);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    clovers.setMatrixAt(cIdx, dummy.matrix);
    color.setHex(i % 3 === 0 ? 0x4b8e30 : i % 3 === 1 ? 0x62a83f : 0x3f7d29);
    clovers.setColorAt(cIdx, color);
    cIdx++;
  }
  clovers.count = cIdx;
  clovers.instanceMatrix.needsUpdate = true;
  if (clovers.instanceColor) clovers.instanceColor.needsUpdate = true;
  clovers.computeBoundingSphere();
  root.add(clovers);

  // 3. Instanced Rounded Stepping Stones & Pebbles (70 stones)
  const stoneCount = 70;
  const stoneGeo = new THREE.DodecahedronGeometry(0.52, 1);
  stoneGeo.scale(1.25, 0.34, 0.95);
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82, metalness: 0.02 });
  const stones = new THREE.InstancedMesh(stoneGeo, stoneMat, stoneCount);
  stones.castShadow = true;
  stones.receiveShadow = true;

  let sIdx = 0;
  // Leading stepping stone paths radiating cleanly from plaza edges (just like the reference image!)
  const pathPoints: Array<[number, number]> = [
    [-6.5, 11.8], [-8.0, 13.4], [-9.2, 15.2],
    [11.4, -4.5], [13.2, -5.8], [15.1, -6.9],
    [-11.8, -4.8], [-13.6, -6.0], [-15.2, -7.2],
    [1.8, 11.8], [3.2, 13.4], [4.5, 15.0],
    [-2.5, -12.0], [-4.0, -13.8],
  ];
  pathPoints.forEach(([px, pz], idx) => {
    if (sIdx >= stoneCount) return;
    const y = groundHeightAt(px, pz) + 0.04;
    const sc = 0.95 + (idx % 3) * 0.22;
    dummy.position.set(px, y, pz);
    dummy.rotation.set(0, idx * 0.9, 0);
    dummy.scale.set(sc, 1, sc * 0.9);
    dummy.updateMatrix();
    stones.setMatrixAt(sIdx, dummy.matrix);
    color.setHex(idx % 2 === 0 ? 0xe7dfd2 : 0xd9cfc1);
    stones.setColorAt(sIdx, color);
    sIdx++;
  });
  for (let i = 0; i < 180 && sIdx < stoneCount; i++) {
    const x = (rand(i * 9 + 31) - 0.35) * 64;
    const z = (rand(i * 9 + 32) - 0.5) * 60;
    if (!validSpot(x, z)) continue;
    const y = groundHeightAt(x, z) + 0.04;
    const sc = 0.45 + rand(i * 9 + 33) * 0.65;
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, rand(i) * Math.PI, 0);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    stones.setMatrixAt(sIdx, dummy.matrix);
    color.setHex(i % 2 === 0 ? 0xd8d0c5 : 0xe8ded1);
    stones.setColorAt(sIdx, color);
    sIdx++;
  }
  stones.count = sIdx;
  stones.instanceMatrix.needsUpdate = true;
  if (stones.instanceColor) stones.instanceColor.needsUpdate = true;
  stones.computeBoundingSphere();
  root.add(stones);

  // 4. Instanced Cute Red-Capped White-Spotted Mushrooms (44 toadstools)
  const mushCount = 44;
  const stemGeo = new THREE.CylinderGeometry(0.1, 0.14, 0.3, 8);
  const capGeo = new THREE.SphereGeometry(0.29, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.56);
  const mushStems = new THREE.InstancedMesh(stemGeo, mats.clay(0xfdf2de, 0.8), mushCount);
  const mushCaps = new THREE.InstancedMesh(capGeo, mats.spottedMushroomCap(), mushCount);
  mushCaps.castShadow = true;

  let mIdx = 0;
  // Hand-placed storybook spotted mushrooms peeking just outside the plaza rim (matching reference art)
  const featureMushrooms: Array<[number, number, number]> = [
    [-8.4, 9.6, 0.92],
    [-9.1, 9.2, 0.65],
    [8.2, 9.4, 0.85],
    [6.8, -11.4, 0.96],
    [7.4, -10.8, 0.68],
    [-11.6, -2.6, 0.88],
    [-4.8, 12.2, 0.82],
    [10.2, -7.8, 0.9],
  ];
  featureMushrooms.forEach(([mx, mz, sc], idx) => {
    if (mIdx >= mushCount) return;
    const y = groundHeightAt(mx, mz);
    dummy.position.set(mx, y + 0.15 * sc, mz);
    dummy.rotation.set(0, idx * 1.3, 0);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    mushStems.setMatrixAt(mIdx, dummy.matrix);
    dummy.position.set(mx, y + 0.25 * sc, mz);
    dummy.updateMatrix();
    mushCaps.setMatrixAt(mIdx, dummy.matrix);
    color.setHex(0xffffff);
    mushCaps.setColorAt(mIdx, color);
    mIdx++;
  });
  for (let i = 0; i < 180 && mIdx < mushCount; i++) {
    const x = (rand(i * 11 + 51) - 0.35) * 60;
    const z = (rand(i * 11 + 52) - 0.5) * 56;
    if (!validSpot(x, z)) continue;
    const y = groundHeightAt(x, z);
    const sc = 0.68 + rand(i * 11 + 53) * 0.62;
    dummy.position.set(x, y + 0.15 * sc, z);
    dummy.rotation.set(0, rand(i) * Math.PI * 2, 0);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    mushStems.setMatrixAt(mIdx, dummy.matrix);
    dummy.position.set(x, y + 0.25 * sc, z);
    dummy.updateMatrix();
    mushCaps.setMatrixAt(mIdx, dummy.matrix);
    color.setHex(i % 4 === 0 ? 0xffebe6 : 0xffffff);
    mushCaps.setColorAt(mIdx, color);
    mIdx++;
  }
  mushStems.count = mIdx;
  mushCaps.count = mIdx;
  mushStems.instanceMatrix.needsUpdate = true;
  mushCaps.instanceMatrix.needsUpdate = true;
  if (mushCaps.instanceColor) mushCaps.instanceColor.needsUpdate = true;
  mushStems.computeBoundingSphere();
  mushCaps.computeBoundingSphere();
  root.add(mushStems);
  root.add(mushCaps);

  // 5. Plaza Border & Inner Cobblestone Seam Organic Blending (InstancedMesh grass blades, clovers & tiny daisies)
  // Breaks the hard circular edge of the cobblestone plaza and adds cozy tufts between stone seams
  const borderTuftCount = 156;
  const tuftGeo = new THREE.ConeGeometry(0.18, 0.26, 5);
  tuftGeo.translate(0, 0.12, 0);
  const tuftMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.84, metalness: 0.0 });
  const borderTufts = new THREE.InstancedMesh(tuftGeo, tuftMat, borderTuftCount);
  borderTufts.receiveShadow = true;

  let bIdx = 0;
  // Ringing the circular plaza perimeter (r = 10.65..12.15) to feather stone into grass
  for (let i = 0; i < 108 && bIdx < borderTuftCount; i++) {
    const a = (i / 108) * Math.PI * 2 + (rand(i * 17 + 3) - 0.5) * 0.09;
    const r = 10.72 + rand(i * 17 + 7) * 1.45;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    // Skip right under the wooden bridge entry
    if (Math.hypot(x - 6.8, z - 9.2) < 2.2) continue;
    const sc = 0.72 + rand(i * 17 + 11) * 0.85;
    dummy.position.set(x, 0.08, z);
    dummy.rotation.set((rand(i * 19) - 0.5) * 0.25, rand(i * 23) * Math.PI * 2, (rand(i * 29) - 0.5) * 0.25);
    dummy.scale.set(sc * 1.15, sc * 0.82, sc * 1.15);
    dummy.updateMatrix();
    borderTufts.setMatrixAt(bIdx, dummy.matrix);
    const pick = i % 3;
    color.setHex(pick === 0 ? 0x67a944 : pick === 1 ? 0x80bd51 : 0x57963a);
    borderTufts.setColorAt(bIdx, color);
    bIdx++;
  }
  // Sporadic cozy moss/clover sprouts nestled in inner cobblestone paver seams
  for (let i = 0; i < 80 && bIdx < borderTuftCount; i++) {
    const a = rand(i * 31 + 19) * Math.PI * 2;
    const r = 5.4 + rand(i * 31 + 23) * 5.05;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    // Keep clear of the Music Box plinth & player spawn decal
    if (Math.hypot(x, z + 4.2) < 3.6) continue;
    if (Math.hypot(x, z - 3.8) < 2.0) continue;
    const sc = 0.45 + rand(i * 31 + 29) * 0.48;
    dummy.position.set(x, 0.11, z);
    dummy.rotation.set(0, rand(i * 37) * Math.PI * 2, 0);
    dummy.scale.set(sc * 1.25, sc * 0.56, sc * 1.25);
    dummy.updateMatrix();
    borderTufts.setMatrixAt(bIdx, dummy.matrix);
    color.setHex(i % 2 === 0 ? 0x74b34d : 0x8cc65b);
    borderTufts.setColorAt(bIdx, color);
    bIdx++;
  }
  borderTufts.count = bIdx;
  borderTufts.instanceMatrix.needsUpdate = true;
  if (borderTufts.instanceColor) borderTufts.instanceColor.needsUpdate = true;
  borderTufts.computeBoundingSphere();
  root.add(borderTufts);

  // Tiny white/buttercup daisies tucked directly along the plaza border & outer stone crevices (46 blossoms)
  const seamDaisyCount = 46;
  const seamPetalGeo = new THREE.CylinderGeometry(0.16, 0.12, 0.05, 6);
  const seamCenterGeo = new THREE.SphereGeometry(0.065, 6, 6);
  const seamDaisies = new THREE.InstancedMesh(seamPetalGeo, flowerMat, seamDaisyCount);
  const seamCenters = new THREE.InstancedMesh(seamCenterGeo, centerMat, seamDaisyCount);

  let dIdx = 0;
  for (let i = 0; i < 72 && dIdx < seamDaisyCount; i++) {
    const isInner = i % 3 === 0;
    const a = (i / 72) * Math.PI * 2 + rand(i * 41) * 0.18;
    const r = isInner ? 7.6 + rand(i * 43) * 2.8 : 10.85 + rand(i * 43) * 1.1;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (Math.hypot(x - 6.8, z - 9.2) < 2.3) continue;
    if (Math.hypot(x, z + 4.2) < 3.7) continue;
    const sc = 0.72 + rand(i * 47) * 0.5;
    const y = isInner ? 0.14 : 0.11;
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, rand(i * 53) * Math.PI * 2, 0);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    seamDaisies.setMatrixAt(dIdx, dummy.matrix);
    dummy.position.set(x, y + 0.035 * sc, z);
    dummy.updateMatrix();
    seamCenters.setMatrixAt(dIdx, dummy.matrix);
    color.setHex(i % 4 === 0 ? 0xffe478 : i % 5 === 0 ? 0xfac8d8 : 0xfffdf6);
    seamDaisies.setColorAt(dIdx, color);
    dIdx++;
  }
  seamDaisies.count = dIdx;
  seamCenters.count = dIdx;
  seamDaisies.instanceMatrix.needsUpdate = true;
  if (seamDaisies.instanceColor) seamDaisies.instanceColor.needsUpdate = true;
  seamCenters.instanceMatrix.needsUpdate = true;
  seamDaisies.computeBoundingSphere();
  seamCenters.computeBoundingSphere();
  root.add(seamDaisies);
  root.add(seamCenters);
}

/**
 * InstancedMesh scatter for Chapter 2 Mint Mist Forest:
 * 1. Emissive soft-pink glowing miniature mushrooms
 * 2. Rounded matte-wood pinecones
 * 3. Low stylized mint fern clusters
 * 4. Procedural tree-ring stepping stumps
 */
function scatterForestFlora(root: THREE.Group, mats: MaterialLibrary) {
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();

  const rand = (seed: number) => {
    const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  };

  // Avoid placing props dead-center on playable camp/boss centers
  const isClearOfCenters = (x: number, z: number): boolean => {
    if (Math.hypot(x - 0, z - 1.5) < 4.5) return false;
    if (Math.hypot(x - 18, z + 10) < 7.2) return false;
    if (Math.hypot(x + 15, z - 10) < 4.2) return false;
    return true;
  };

  // 1. Softly glowing pink miniature mushrooms (68 instances)
  const mushCount = 68;
  const stemGeo = new THREE.CylinderGeometry(0.09, 0.12, 0.28, 7);
  const capGeo = new THREE.SphereGeometry(0.25, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.56);
  const mushStems = new THREE.InstancedMesh(stemGeo, mats.clay(0xfdf2e6, 0.8), mushCount);
  const pinkMushMat = new THREE.MeshStandardMaterial({
    color: 0xffa6c9,
    emissive: 0xff70a6,
    emissiveIntensity: 0.52,
    roughness: 0.72,
    metalness: 0.04,
  });
  const mushCaps = new THREE.InstancedMesh(capGeo, pinkMushMat, mushCount);
  mushCaps.castShadow = true;

  let mIdx = 0;
  for (let i = 0; i < 240 && mIdx < mushCount; i++) {
    const x = (rand(i * 3 + 101) - 0.45) * 62;
    const z = (rand(i * 3 + 102) - 0.5) * 52;
    if (!isClearOfCenters(x, z)) continue;
    const sc = 0.72 + rand(i * 3 + 103) * 0.78;
    dummy.position.set(x, 0.14 * sc, z);
    dummy.rotation.set(0, rand(i) * Math.PI * 2, 0);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    mushStems.setMatrixAt(mIdx, dummy.matrix);
    dummy.position.set(x, 0.25 * sc, z);
    dummy.updateMatrix();
    mushCaps.setMatrixAt(mIdx, dummy.matrix);
    color.setHex(i % 3 === 0 ? 0xff9ec4 : i % 3 === 1 ? 0xffb6d4 : 0xf98fb8);
    mushCaps.setColorAt(mIdx, color);
    mIdx++;
  }
  mushStems.count = mIdx;
  mushCaps.count = mIdx;
  mushStems.instanceMatrix.needsUpdate = true;
  mushCaps.instanceMatrix.needsUpdate = true;
  if (mushCaps.instanceColor) mushCaps.instanceColor.needsUpdate = true;
  mushStems.computeBoundingSphere();
  mushCaps.computeBoundingSphere();
  root.add(mushStems);
  root.add(mushCaps);

  // 2. Sculpted matte-wood rounded pinecones (56 instances)
  const coneCount = 56;
  const coneGeo = new THREE.DodecahedronGeometry(0.24, 1);
  coneGeo.scale(0.86, 1.24, 0.86);
  const coneMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.84,
    metalness: 0.05,
  });
  const cones = new THREE.InstancedMesh(coneGeo, coneMat, coneCount);
  cones.castShadow = true;
  cones.receiveShadow = true;

  let pIdx = 0;
  for (let i = 0; i < 200 && pIdx < coneCount; i++) {
    const x = (rand(i * 5 + 201) - 0.45) * 60;
    const z = (rand(i * 5 + 202) - 0.5) * 50;
    if (!isClearOfCenters(x, z)) continue;
    const sc = 0.72 + rand(i * 5 + 203) * 0.65;
    dummy.position.set(x, 0.22 * sc, z);
    dummy.rotation.set(0.35 + rand(i) * 0.6, rand(i * 2) * Math.PI * 2, 0.25);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    cones.setMatrixAt(pIdx, dummy.matrix);
    color.setHex(i % 2 === 0 ? 0x9c6742 : 0xb37b52);
    cones.setColorAt(pIdx, color);
    pIdx++;
  }
  cones.count = pIdx;
  cones.instanceMatrix.needsUpdate = true;
  if (cones.instanceColor) cones.instanceColor.needsUpdate = true;
  cones.computeBoundingSphere();
  root.add(cones);

  // 3. Low stylized mint fern clusters (72 instances)
  const fernCount = 72;
  const fernGeo = new THREE.ConeGeometry(0.46, 0.42, 6);
  fernGeo.rotateX(Math.PI);
  fernGeo.scale(1.15, 0.72, 1.15);
  const fernMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.85,
    metalness: 0.04,
  });
  const ferns = new THREE.InstancedMesh(fernGeo, fernMat, fernCount);
  ferns.receiveShadow = true;

  let fIdx = 0;
  for (let i = 0; i < 240 && fIdx < fernCount; i++) {
    const x = (rand(i * 7 + 301) - 0.45) * 64;
    const z = (rand(i * 7 + 302) - 0.5) * 54;
    if (!isClearOfCenters(x, z)) continue;
    const sc = 0.75 + rand(i * 7 + 303) * 0.8;
    dummy.position.set(x, 0.16 * sc, z);
    dummy.rotation.set(0, rand(i * 3) * Math.PI * 2, 0);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    ferns.setMatrixAt(fIdx, dummy.matrix);
    color.setHex(i % 3 === 0 ? 0x52a68a : i % 3 === 1 ? 0x6bc2a3 : 0x7dd4b6);
    ferns.setColorAt(fIdx, color);
    fIdx++;
  }
  ferns.count = fIdx;
  ferns.instanceMatrix.needsUpdate = true;
  if (ferns.instanceColor) ferns.instanceColor.needsUpdate = true;
  ferns.computeBoundingSphere();
  root.add(ferns);

  // 4. Procedural tree-ring stepping stumps (14 stumps lining the forest trail)
  const stumpPositions: Array<[number, number, number]> = [
    [-13.5, 13.5, 0.82], [-8.4, 11.4, 0.72], [-4.2, 8.8, 0.9],
    [-6.6, -1.8, 0.95], [5.8, 5.2, 0.85], [7.2, -8.5, 0.78],
    [13.8, -1.2, 0.92], [11.5, -13.6, 0.8], [23.8, -4.5, 0.95],
    [25.2, -13.8, 0.85], [-18.2, 4.2, 0.9], [-2.5, -6.5, 0.75],
    [15.4, -18.5, 0.88], [2.4, 9.6, 0.74],
  ];
  const stumpGeo = new THREE.CylinderGeometry(0.56, 0.66, 0.46, 14);
  const stumpMats = [mats.woodPainted(0x885c3c), mats.woodRingTop(), mats.woodPainted(0x885c3c)];
  stumpPositions.forEach(([sx, sz, sc], idx) => {
    const stump = new THREE.Mesh(stumpGeo, stumpMats);
    stump.position.set(sx, 0.22 * sc, sz);
    stump.rotation.y = idx * 1.1;
    stump.scale.setScalar(sc);
    stump.castShadow = true;
    stump.receiveShadow = true;
    root.add(stump);
  });

  // 5. 1,550 Wind-Animated 3D Instanced Mint Grass & Moss Blades across Forest floor!
  const forestGrassTarget = 1550;
  const forestGrassGeo = createGrassTuftGeometry(0x18483c, 0x3b8c72, 0x8de2c2);
  const forestGrass = new THREE.InstancedMesh(forestGrassGeo, mats.grassTuft(), forestGrassTarget);
  forestGrass.receiveShadow = true;
  let fgIdx = 0;
  for (let i = 0; i < 4200 && fgIdx < forestGrassTarget; i++) {
    const x = (rand(i * 11 + 601) - 0.44) * 74;
    const z = (rand(i * 11 + 602) - 0.5) * 62;
    if (!isClearOfCenters(x, z)) continue;
    const scXZ = 0.72 + rand(i * 11 + 603) * 0.92;
    const scY = 0.78 + rand(i * 11 + 604) * 0.95;
    dummy.position.set(x, -0.02, z);
    dummy.rotation.set(0, rand(i * 5 + 17) * Math.PI * 2, 0);
    dummy.scale.set(scXZ, scY, scXZ);
    dummy.updateMatrix();
    forestGrass.setMatrixAt(fgIdx, dummy.matrix);
    fgIdx++;
  }
  forestGrass.count = fgIdx;
  forestGrass.instanceMatrix.needsUpdate = true;
  forestGrass.computeBoundingSphere();
  root.add(forestGrass);

  // 6. Flocked Mint Bushes framing the Blacksmith Camp & Forest trail
  const forestBushCoords: Array<[number, number, number]> = [
    [-12.2, 14.2, 1.15], [-6.8, 10.6, 0.95], [-5.4, -3.6, 1.1], [6.4, 4.2, 1.05],
    [7.2, -9.2, 1.0], [12.5, -1.6, 1.12], [23.4, -2.5, 1.2], [11.2, -16.8, 1.05],
  ];
  forestBushCoords.forEach(([bx, bz, sc], idx) => {
    const bush = createFlockedBushProp(mats, sc, idx * 2.1 + 7, 'forest');
    bush.position.set(bx, 0, bz);
    bush.rotation.y = idx * 1.15;
    root.add(bush);
  });
}

function scatterRingGrassTufts(
  root: THREE.Group,
  mats: MaterialLibrary,
  innerR: number,
  outerR: number,
  count: number,
  baseHex: number,
  midHex: number,
  tipHex: number
) {
  const rand = (seed: number) => {
    const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  };
  const geo = createGrassTuftGeometry(baseHex, midHex, tipHex);
  const mesh = new THREE.InstancedMesh(geo, mats.grassTuft(), count);
  mesh.receiveShadow = true;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    const a = rand(i * 7 + 1) * Math.PI * 2;
    const t = Math.sqrt(rand(i * 7 + 2));
    const r = innerR + t * (outerR - innerR);
    const scXZ = 0.72 + rand(i * 7 + 3) * 0.95;
    const scY = 0.78 + rand(i * 7 + 4) * 1.05;
    dummy.position.set(Math.cos(a) * r, -0.04, Math.sin(a) * r);
    dummy.rotation.set(0, rand(i * 7 + 5) * Math.PI * 2, 0);
    dummy.scale.set(scXZ, scY, scXZ);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingSphere();
  root.add(mesh);
}

function createAmbientParticles(
  mats: MaterialLibrary,
  mode: 'spores' | 'stardust' | 'rain' | 'bubbles' | 'snow',
  count: number,
  colorHex: number,
  spreadXZ: number,
  minY: number,
  maxY: number,
  pointSize: number
): AmbientParticleField {
  const positions = new Float32Array(count * 3);
  const basePositions = new Float32Array(count * 3);
  const phases = new Float32Array(count);

  const rand = (seed: number) => {
    const x = Math.sin(seed * 91.7 + 157.3) * 43758.5453;
    return x - Math.floor(x);
  };

  for (let i = 0; i < count; i++) {
    const x = (rand(i * 3 + 1) - 0.5) * spreadXZ;
    const y = minY + rand(i * 3 + 2) * (maxY - minY);
    const z = (rand(i * 3 + 3) - 0.5) * spreadXZ;
    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;
    basePositions[i * 3] = x;
    basePositions[i * 3 + 1] = y;
    basePositions[i * 3 + 2] = z;
    phases[i] = rand(i * 7 + 5) * Math.PI * 2;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const mat = new THREE.PointsMaterial({
    color: colorHex,
    map: mats.glowSpriteTex,
    size: pointSize,
    transparent: true,
    opacity: mode === 'stardust' ? 0.9 : 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true,
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;

  return { points, mode, basePositions, phases };
}

/**
 * Builds one of the 3 compact box-garden chapters with Link's Awakening diorama warmth,
 * pink-and-cream cobblestone plaza, Mint Mist Forest forge & glowing mushrooms,
 * and Frosting Clocktower pocket-watch dial & marshmallow cloud sea.
 */
export function buildChapterMap(chapter: ChapterId, mats: MaterialLibrary): BuiltChapterMap {
  const root = new THREE.Group();
  const walkZones: WalkZone[] = [];
  const obstacles: SolidObstacle[] = [];
  const portals: MapPortal[] = [];
  const plazaFlowers: THREE.Group[] = [];
  const clouds: THREE.Group[] = [];
  const cloudSeaPuffs: CloudSeaPuff[] = [];
  const floatingPetals: FloatingPetal[] = [];
  const plazaLampLights: THREE.PointLight[] = [];
  const workshopGears: THREE.Object3D[] = [];
  const workshopJars: Array<{ mesh: THREE.Object3D; baseY: number; phase: number }> = [];
  let ambientParticles: AmbientParticleField | null = null;
  let rainParticles: AmbientParticleField | null = null;
  let auroraBubbles: AmbientParticleField | null = null;
  let musicBox: MusicBoxRig | null = null;
  let gachaMachine: THREE.Group | null = null;
  let plazaDecorGroup: THREE.Group | null = null;
  let hotAirBalloon: THREE.Group | null = null;
  let bridgeBalloons: THREE.Group | null = null;
  let wasdDecal: THREE.Mesh | null = null;

  if (chapter === 'meadow') {
    const groundHeightAt = (x: number, z: number): number => {
      const distClearing = Math.hypot(x - 24, z + 18);
      if (distClearing < 12) {
        return 0.75 * THREE.MathUtils.smoothstep(12 - distClearing, 0, 5);
      }
      if (x > 22 && z < 10 && z > -14) {
        const t = THREE.MathUtils.clamp((10 - z) / 24, 0, 1);
        return t * 0.75;
      }
      return 0;
    };

    // Rich sunlit meadow base terrain (recessed cleanly under carved river channel so riverbed sits below water!)
    const terrainGeo = new THREE.PlaneGeometry(200, 200, 64, 64);
    terrainGeo.rotateX(-Math.PI / 2);
    const tPos = terrainGeo.attributes.position;
    const cosSt = Math.cos(0.22);
    const sinSt = Math.sin(0.22);
    for (let i = 0; i < tPos.count; i++) {
      const vx = tPos.getX(i);
      const vz = tPos.getZ(i);
      const across = Math.abs((vx - 11.5) * cosSt + (vz - 2) * sinSt);
      // Carve depression where the sloped dirt riverbank & clear stream sit
      if (across < 7.6) {
        const carve = THREE.MathUtils.smoothstep(7.6 - across, 0, 2.2);
        tPos.setY(i, -0.02 - carve * 0.72);
      } else {
        tPos.setY(i, -0.02);
      }
    }
    terrainGeo.computeVertexNormals();
    const baseTerrain = new THREE.Mesh(terrainGeo, mats.groundMats.meadow);
    baseTerrain.receiveShadow = true;
    root.add(baseTerrain);

    // 1. Natural Sloped Undulating Warm Brown Dirt / Fine Sand Riverbank & Submerged Riverbed
    const bankGeo = new THREE.PlaneGeometry(16.6, 98, 28, 72);
    bankGeo.rotateX(-Math.PI / 2);
    const bPos = bankGeo.attributes.position;
    for (let i = 0; i < bPos.count; i++) {
      const lx = bPos.getX(i);
      const lz = bPos.getZ(i);
      // Organic meandering shoreline offset along stream length
      const meander = Math.sin(lz * 0.14) * 0.55 + Math.cos(lz * 0.31) * 0.25;
      const distNorm = Math.abs(lx + meander) / 8.3; // 0 = center channel, 1 = grass rim
      let y = -0.52;
      if (distNorm > 0.84) {
        // Gentle lip tucking cleanly under the grass & moss edge
        const t = (distNorm - 0.84) / 0.16;
        y = THREE.MathUtils.lerp(0.03, -0.06, t);
      } else if (distNorm > 0.56) {
        // Sloped undulating warm brown dirt & sand bank descending into water!
        const t = (distNorm - 0.56) / 0.28;
        const bump = Math.sin(lz * 0.65 + lx * 0.8) * 0.035;
        y = THREE.MathUtils.lerp(-0.38, 0.03, Math.pow(t, 0.82)) + bump;
      } else {
        // Shallow-to-deep sandy riverbed visible beneath the clear refractive water!
        const t = distNorm / 0.56;
        y = THREE.MathUtils.lerp(-0.56, -0.38, t * t) + Math.sin(lz * 0.9 + lx * 1.4) * 0.02;
      }
      bPos.setY(i, y);
    }
    bankGeo.computeVertexNormals();
    const riverBankMesh = new THREE.Mesh(bankGeo, mats.groundMats.riverBank);
    riverBankMesh.rotation.y = -0.22;
    riverBankMesh.position.set(11.5, 0, 2);
    riverBankMesh.receiveShadow = true;
    root.add(riverBankMesh);

    // 2. Varied Riverbank Pebbles, Mossy Shore Rocks & Submerged Riverbed Stones (visible through clear water!)
    const pebbleGeo = new THREE.DodecahedronGeometry(0.46, 1);
    pebbleGeo.scale(1.28, 0.44, 0.96);
    const cosS = Math.cos(0.22);
    const sinS = Math.sin(0.22);
    const foamRockPositions: THREE.Vector3[] = [];

    // 44 Bankside pebbles & mossy boulders hugging both dirt/water transitions
    for (let i = 0; i < 44; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const along = -30 + i * 1.48 + Math.sin(i * 3.7) * 0.55;
      const meander = Math.sin(along * 0.14) * 0.55 + Math.cos(along * 0.31) * 0.25;
      const isWaterEdge = i % 3 === 0;
      const across = side * (isWaterEdge ? 5.15 + (i % 2) * 0.45 : 6.15 + (i % 4) * 0.36) - meander;
      const px = 11.5 + across * cosS - along * sinS;
      const pz = 2 + across * sinS + along * cosS;
      if (Math.hypot(px - 10.5, pz - 11.2) < 3.4) continue;

      const isMossy = i % 4 === 1;
      const rockColor = isMossy ? 0x6b8756 : i % 3 === 0 ? 0x9c9488 : i % 3 === 1 ? 0xb5aa9a : 0x877f75;
      const pebble = new THREE.Mesh(pebbleGeo, mats.clay(rockColor, 0.84));
      const sc = isMossy ? 0.95 + ((i * 29) % 10) * 0.08 : 0.48 + ((i * 37) % 10) * 0.09;
      pebble.scale.set(sc, sc * (isMossy ? 1.25 : 0.92), sc * 0.95);
      const py = isWaterEdge ? -0.14 : -0.02;
      pebble.position.set(px, py, pz);
      pebble.rotation.set((i % 3) * 0.12, i * 1.15, ((i + 1) % 3) * 0.1);
      pebble.receiveShadow = true;
      pebble.castShadow = true;
      root.add(pebble);

      // Add velvety moss cap on mossy river boulders (+ iconic miniature red-spotted mushroom on hero stream rocks!)
      if (isMossy) {
        const mossCap = new THREE.Mesh(new THREE.SphereGeometry(0.32 * sc, 8, 6), mats.clay(0x528f36, 0.9));
        mossCap.scale.set(1.2, 0.42, 1.0);
        mossCap.position.set(px, py + 0.18 * sc, pz);
        mossCap.receiveShadow = true;
        root.add(mossCap);

        if (i === 13 || i === 29) {
          const mStem = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.24, 8), mats.clay(0xf7ead6, 0.84));
          mStem.position.set(px + 0.08, py + 0.26 * sc, pz);
          mStem.castShadow = true;
          root.add(mStem);
          const mCap = new THREE.Mesh(
            new THREE.SphereGeometry(0.24, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.62),
            mats.spottedMushroomCap()
          );
          mCap.position.set(px + 0.08, py + 0.36 * sc, pz);
          mCap.castShadow = true;
          root.add(mCap);
        }
      }

      if (isWaterEdge && foamRockPositions.length < 18 && along > -22 && along < 24) {
        foamRockPositions.push(new THREE.Vector3(px, 0, pz));
      }
    }

    // 26 Submerged riverbed stones + 18 underwater aquatic moss/grass tufts visible under clear shallow water!
    for (let i = 0; i < 26; i++) {
      const along = -24 + i * 2.05;
      const across = (((i * 67) % 100) / 100 - 0.5) * 8.6;
      const px = 11.5 + across * cosS - along * sinS;
      const pz = 2 + across * sinS + along * cosS;
      const stone = new THREE.Mesh(
        pebbleGeo,
        mats.clay(i % 2 === 0 ? 0x8d8576 : 0xa59a86, 0.82)
      );
      const sc = 0.52 + ((i * 43) % 10) * 0.095;
      stone.scale.set(sc, sc * 0.72, sc * 1.05);
      stone.position.set(px, -0.44 + (Math.abs(across) / 5.0) * 0.14, pz);
      stone.rotation.y = i * 1.3;
      stone.receiveShadow = true;
      root.add(stone);
    }

    const aquaTuftGeo = createGrassTuftGeometry(0x1f523a, 0x357c58, 0x62aa78);
    const aquaTufts = new THREE.InstancedMesh(aquaTuftGeo, mats.grassTuft(), 18);
    const aquaDummy = new THREE.Object3D();
    for (let i = 0; i < 18; i++) {
      const along = -20 + i * 2.45;
      const across = (((i * 53) % 100) / 100 - 0.5) * 6.8;
      const px = 11.5 + across * cosS - along * sinS;
      const pz = 2 + across * sinS + along * cosS;
      const sc = 0.75 + (i % 3) * 0.25;
      aquaDummy.position.set(px, -0.46, pz);
      aquaDummy.rotation.set(0, i * 1.4, 0);
      aquaDummy.scale.set(sc, sc * 0.9, sc);
      aquaDummy.updateMatrix();
      aquaTufts.setMatrixAt(i, aquaDummy.matrix);
    }
    aquaTufts.instanceMatrix.needsUpdate = true;
    root.add(aquaTufts);

    // 3. Clear Refractive Shallow Water Shader (transparent banks -> turquoise center + lacy S-meander foam!)
    const waterGeo = new THREE.PlaneGeometry(13.2, 96, 24, 76);
    const stream = new THREE.Mesh(waterGeo, mats.shallowWater(foamRockPositions));
    stream.rotation.x = -Math.PI / 2;
    stream.rotation.z = -0.22;
    stream.position.set(11.5, -0.055, 2);
    stream.renderOrder = 3;
    root.add(stream);

    // 4. Sculpted Floating Lily Pads with Tiny Lotus Blossoms + Drifting Pastel Petals!
    const lilyPadShape = new THREE.Shape();
    lilyPadShape.moveTo(0, 0);
    lilyPadShape.absarc(0, 0, 0.44, 0.28, Math.PI * 2 - 0.28, false);
    lilyPadShape.lineTo(0, 0);
    const lilyPadGeo = new THREE.ExtrudeGeometry(lilyPadShape, {
      depth: 0.03,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 1,
    });
    lilyPadGeo.rotateX(Math.PI / 2);
    const lilyMatA = mats.clay(0x4c9638, 0.76);
    const lilyMatB = mats.clay(0x63ab46, 0.76);

    for (let i = 0; i < 12; i++) {
      const along = -20 + i * 3.8 + Math.sin(i * 2.1) * 0.9;
      const across = (i % 2 === 0 ? -1 : 1) * (1.8 + (i % 3) * 0.95);
      const px = 11.5 + across * cosS - along * sinS;
      const pz = 2 + across * sinS + along * cosS;
      if (Math.hypot(px - 10.5, pz - 11.2) < 3.5) continue;

      const padGroup = new THREE.Group();
      const pad = new THREE.Mesh(lilyPadGeo, i % 2 === 0 ? lilyMatA : lilyMatB);
      const sc = 0.75 + (i % 3) * 0.24;
      pad.scale.setScalar(sc);
      pad.receiveShadow = true;
      padGroup.add(pad);

      // Tiny blooming pastel lotus on every second lily pad!
      if (i % 2 === 0) {
        const lotusColor = i % 4 === 0 ? 0xffb8d2 : 0xfff4dc;
        const lotusMat = mats.clay(lotusColor, 0.78);
        for (let p = 0; p < 5; p++) {
          const pa = (p / 5) * Math.PI * 2;
          const pet = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.19, 5), lotusMat);
          pet.position.set(Math.cos(pa) * 0.09, 0.09, Math.sin(pa) * 0.09);
          pet.rotation.z = -Math.cos(pa) * 0.55;
          pet.rotation.x = Math.sin(pa) * 0.55;
          padGroup.add(pet);
        }
        const stamen = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), mats.clay(0xffd24d, 0.74));
        stamen.position.y = 0.1;
        padGroup.add(stamen);
      }

      padGroup.position.set(px, -0.025, pz);
      padGroup.rotation.y = i * 1.45;
      root.add(padGroup);
      floatingPetals.push({ mesh: padGroup, baseX: px, baseZ: pz, phase: i * 1.37 });
    }

    // Floating pastel blossom petals drifting along the shallow shimmering water
    const petalDriftGeo = new THREE.SphereGeometry(0.13, 7, 5);
    petalDriftGeo.scale(1.35, 0.2, 0.85);
    const petalColors = [0xffd0df, 0xfff8ea, 0xffe49c];
    for (let i = 0; i < 14; i++) {
      const along = -20 + i * 3.1;
      const across = (((i * 73) % 100) / 100 - 0.5) * 8.2;
      const px = 11.5 + across * cosS - along * sinS;
      const pz = 2 + across * sinS + along * cosS;
      const petal = new THREE.Mesh(petalDriftGeo, mats.clay(petalColors[i % petalColors.length], 0.76));
      petal.position.set(px, -0.02, pz);
      petal.rotation.y = i * 0.9;
      root.add(petal);
      floatingPetals.push({ mesh: petal, baseX: px, baseZ: pz, phase: i * 1.17 + 0.5 });
    }

    // 1. Concentric 3D Sculpted Cobblestone Plaza (~410 beveled rose-pink & cream stones + moss crevices!)
    build3DCobblestonePlaza(root, mats);
    walkZones.push({ type: 'circle', x: 0, z: 0, r: 10.8 });

    // Intricate Pastel-Pink & Gold Wishing Music Box at (0, -4.2)
    musicBox = createMusicBoxModel(mats);
    musicBox.root.position.set(0, 0.12, -4.2);
    root.add(musicBox.root);
    obstacles.push({ x: 0, z: -4.2, r: 3.0 });

    // V1.2: Cute Macaron-Pink 3D Star-Sugar Capsule Gacha Machine on west side of plaza
    gachaMachine = createGachaMachineModel(mats);
    gachaMachine.position.set(-5.8, 0.12, 3.2);
    gachaMachine.rotation.y = 0.55;
    root.add(gachaMachine);
    obstacles.push({ x: -5.8, z: 3.2, r: 1.05 });

    // V1.2: Dynamic 6-slot DIY Plaza Decor Group (populated live by GameEngine)
    plazaDecorGroup = new THREE.Group();
    root.add(plazaDecorGroup);

    // Pastel Hot Air Balloon floating nearby northwest of the plaza!
    hotAirBalloon = createHotAirBalloon(mats);
    hotAirBalloon.position.set(-6.4, 3.8, -5.8);
    hotAirBalloon.scale.setScalar(0.95);
    root.add(hotAirBalloon);

    // Low wooden fences with pastel bunting flags framing the plaza perimeter!
    const fenceConfigs: Array<[number, number, number]> = [
      [-8.8, 7.6, 0.72],
      [-11.8, 1.2, 1.45],
      [-5.2, -11.0, -0.35],
      [4.5, -10.8, 0.38],
      [-1.5, 11.6, 0.08],
    ];
    fenceConfigs.forEach(([fx, fz, rotY]) => {
      const fence = createBuntingFence(mats, 4.4);
      fence.position.set(fx, 0.05, fz);
      fence.rotation.y = rotY;
      root.add(fence);
    });

    // Cozy terracotta flower pots & 3D-noise flocked blossom bushes tucked near the plaza rim
    const potCoords: Array<[number, number]> = [
      [-10.2, 5.2], [6.2, -9.8], [-3.4, -10.8], [9.8, 4.2],
      [-7.8, -8.8], [5.4, 10.6],
    ];
    potCoords.forEach(([px, pz]) => {
      const pot = createFlowerPot(mats);
      pot.position.set(px, 0.04, pz);
      root.add(pot);
    });

    // Mix sculpted rosette botanical clay-leaf bushes & flocked blossom bushes around plaza & meadow!
    const bushCoords: Array<[number, number, number]> = [
      [-12.2, 5.4, 1.15], [-9.2, -8.8, 1.0], [3.5, -12.4, 1.1],
      [-6.8, 11.4, 1.05], [13.2, -10.2, 1.2], [16.4, 19.5, 1.15],
      [-11.8, -5.2, 1.08], [1.2, -13.2, 0.95], [11.6, 5.8, 1.0],
      [15.8, 17.2, 1.12], [5.8, 14.2, 1.04],
    ];
    bushCoords.forEach(([bx, bz, sc], idx) => {
      const b =
        idx % 2 === 0
          ? createBotanicalBushProp(mats, sc, idx * 2.1 + 1.3)
          : createFlockedBushProp(mats, sc, idx * 2.1 + 1.3);
      b.position.set(bx, groundHeightAt(bx, bz), bz);
      root.add(b);
    });

    // Q1_01 WASD warm projection decal at wake-up spot (0, 3.8)
    wasdDecal = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 4.0), mats.wasdDecalMat);
    wasdDecal.rotation.x = -Math.PI / 2;
    wasdDecal.position.set(0, 0.16, 3.8);
    root.add(wasdDecal);

    // Blooming plaza flowers (scale up as gears are restored)
    const flowerColors = [0xf7a8c4, 0xffe066, 0xfffdf5, 0xcab6f2];
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const r = 9.2 + (i % 2) * 1.1;
      const fl = createFlowerCluster(mats, flowerColors[i % flowerColors.length]);
      fl.position.set(Math.cos(a) * r, 0.12, Math.sin(a) * r);
      fl.scale.setScalar(0.62);
      root.add(fl);
      plazaFlowers.push(fl);
    }

    // 2. Micro-Sculpted Longitudinal-Plank Miniature Wooden Bridge (matching reference craft!)
    // Warm packed-tan dirt approach landings at both ends of the bridge + winding west footpath
    const dirtLandingGeo = new THREE.CylinderGeometry(3.4, 3.9, 0.06, 24);
    const eastLanding = new THREE.Mesh(dirtLandingGeo, mats.groundMats.riverBank);
    eastLanding.scale.set(1.25, 1, 0.92);
    eastLanding.position.set(16.2, 0.015, 13.8);
    eastLanding.rotation.y = -0.42;
    eastLanding.receiveShadow = true;
    root.add(eastLanding);

    const westDirtTrail = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.65, 0.05, 18), mats.groundMats.riverBank);
    westDirtTrail.scale.set(3.4, 1, 1.0);
    westDirtTrail.position.set(-4.2, 0.01, 13.6);
    westDirtTrail.rotation.y = 0.25;
    westDirtTrail.receiveShadow = true;
    root.add(westDirtTrail);

    const bridgeGroup = new THREE.Group();
    bridgeGroup.position.set(10.5, 0.2, 11.2);
    bridgeGroup.rotation.y = -0.42;

    // 4 Transverse dark timber sleeper crossbeams beneath the longitudinal oak planks
    [-4.9, -1.65, 1.65, 4.9].forEach((bx) => {
      const sleeper = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 4.32), mats.woodPainted(0x6e4528));
      sleeper.position.set(bx, -0.14, 0);
      sleeper.castShadow = true;
      sleeper.receiveShadow = true;
      bridgeGroup.add(sleeper);
    });

    // 8 Longitudinal beveled honey-oak deck planks running lengthwise (matching the reference bridge!)
    const longPlankShape = new THREE.Shape();
    const lpLen = 11.35;
    const lpWid = 0.43;
    longPlankShape.moveTo(-lpLen / 2, -lpWid / 2);
    longPlankShape.lineTo(lpLen / 2, -lpWid / 2);
    longPlankShape.lineTo(lpLen / 2, lpWid / 2);
    longPlankShape.lineTo(-lpLen / 2, lpWid / 2);
    longPlankShape.closePath();
    const longPlankGeo = new THREE.ExtrudeGeometry(longPlankShape, {
      depth: 0.13,
      bevelEnabled: true,
      bevelThickness: 0.026,
      bevelSize: 0.022,
      bevelSegments: 2,
    });
    longPlankGeo.rotateX(Math.PI / 2);
    longPlankGeo.center();

    const plankTones = [0xc9915d, 0xbc834f, 0xc48b58, 0xb37a47, 0xc78f5b];
    const nailMat = mats.clay(0x4b3324, 0.78);
    const nailGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.03, 6);
    const longPlankCount = 8;
    for (let i = 0; i < longPlankCount; i++) {
      const pz = -1.78 + i * 0.508; // Crisp 3.4cm shadow seam between every longitudinal plank!
      const jitterY = Math.sin(i * 2.9) * 0.012;
      const jitterRotX = Math.cos(i * 3.3) * 0.01;
      const plank = new THREE.Mesh(longPlankGeo, mats.woodPainted(plankTones[i % plankTones.length]));
      plank.position.set(0, 0.03 + jitterY, pz);
      plank.rotation.x = jitterRotX;
      plank.castShadow = true;
      plank.receiveShadow = true;
      bridgeGroup.add(plank);

      // Cute iron nail pairs hammered across the sleeper crossbeams on both bridge ends!
      [-4.9, 4.9].forEach((nx) => {
        const nail = new THREE.Mesh(nailGeo, nailMat);
        nail.position.set(nx, 0.12 + jitterY, pz);
        bridgeGroup.add(nail);
      });
    }

    // Low beveled side timber curbs + 4 rope-coil wrapped corner posts (keeps camera view 100% open like reference!)
    const ropeMat = mats.clay(0xdcb982, 0.9);
    const ropeGeo = new THREE.TorusGeometry(0.185, 0.04, 7, 16);
    [-1, 1].forEach((s) => {
      // Low carved side guard curb rail (unobstructed isometric sightline!)
      const sideCurb = new THREE.Mesh(new THREE.BoxGeometry(11.45, 0.24, 0.24), mats.woodPainted(0xae7646));
      sideCurb.position.set(0, 0.14, s * 2.12);
      sideCurb.castShadow = true;
      sideCurb.receiveShadow = true;
      bridgeGroup.add(sideCurb);

      const curbCap = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.08, 0.28), mats.woodPainted(0xc58d5a));
      curbCap.position.set(0, 0.28, s * 2.12);
      curbCap.castShadow = true;
      curbCap.receiveShadow = true;
      bridgeGroup.add(curbCap);

      // Short corner posts wrapped neatly in 3 braided hemp rope coils + subtle mid post
      [-5.25, 0, 5.25].forEach((p) => {
        const isCorner = Math.abs(p) > 4.5;
        const post = new THREE.Mesh(
          new THREE.BoxGeometry(isCorner ? 0.3 : 0.22, isCorner ? 0.86 : 0.52, isCorner ? 0.3 : 0.24),
          mats.woodPainted(0x946037)
        );
        post.position.set(p, isCorner ? 0.36 : 0.22, s * 2.12);
        post.castShadow = true;
        post.receiveShadow = true;
        bridgeGroup.add(post);

        const cap = new THREE.Mesh(
          new THREE.BoxGeometry(isCorner ? 0.34 : 0.25, 0.08, isCorner ? 0.34 : 0.27),
          mats.woodPainted(0xb77f50)
        );
        cap.position.set(p, isCorner ? 0.82 : 0.5, s * 2.12);
        bridgeGroup.add(cap);

        if (isCorner) {
          for (let r = 0; r < 3; r++) {
            const coil = new THREE.Mesh(ropeGeo, ropeMat);
            coil.rotation.x = Math.PI / 2 + (r - 1) * 0.04;
            coil.position.set(p, 0.52 + r * 0.062, s * 2.12);
            bridgeGroup.add(coil);
          }

          // Miniature terracotta flower pots perched neatly on the plaza-side bridge corners (matching reference!)
          if (p < 0) {
            const miniPot = createFlowerPot(mats);
            miniPot.scale.setScalar(0.68);
            miniPot.position.set(p + 0.52, 0.08, s * 1.82);
            bridgeGroup.add(miniPot);
          }
        }
      });
    });

    // Two gently bobbing pastel pink & sky-blue balloons tied to the plaza-side bridge corner post
    bridgeBalloons = createBridgeBalloons(mats);
    bridgeBalloons.position.set(-5.25, 0.82, -2.12);
    bridgeGroup.add(bridgeBalloons);

    root.add(bridgeGroup);
    walkZones.push({ type: 'circle', x: 6.8, z: 9.2, r: 3.6 });
    walkZones.push({ type: 'circle', x: 10.5, z: 11.2, r: 3.6 });
    walkZones.push({ type: 'circle', x: 14.5, z: 12.8, r: 3.8 });

    // 3. Meadow Entry (Trigger_Meadow_01) - deeper rich moss-green harmonizing with 3D grass tufts
    const meadowPad = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 9.2, 0.16, 28), mats.clay(0x6da642, 0.88));
    meadowPad.position.set(21, 0.04, 14);
    meadowPad.receiveShadow = true;
    root.add(meadowPad);
    walkZones.push({ type: 'circle', x: 21, z: 14, r: 8.2 });

    // 4. Bubble Slope (Trigger_Slope_02)
    for (let i = 0; i < 5; i++) {
      const t = i / 4;
      const sx = THREE.MathUtils.lerp(24.5, 27.5, Math.sin(t * Math.PI * 0.7));
      const sz = THREE.MathUtils.lerp(8.5, -9.5, t);
      const sy = groundHeightAt(sx, sz);
      const step = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 6.2, 0.35 + sy, 22), mats.clay(0x74ad48, 0.88));
      step.position.set(sx, (0.35 + sy) * 0.5 - 0.18, sz);
      step.receiveShadow = true;
      root.add(step);
      walkZones.push({ type: 'circle', x: sx, z: sz, r: 5.5 });
    }

    // 5. Dandelion Clearing (Trigger_Clearing_03)
    const clearing = new THREE.Mesh(new THREE.CylinderGeometry(10.5, 11.4, 1.0, 32), mats.clay(0x7ab44d, 0.88));
    clearing.position.set(24, 0.28, -18);
    clearing.receiveShadow = true;
    root.add(clearing);
    walkZones.push({ type: 'circle', x: 24, z: -18, r: 10.0 });
    walkZones.push({ type: 'circle', x: 26, z: -10.5, r: 5.0 });

    // Sculpted giant dandelions with flocked seed-head puffs & leafy bases ringing the boss clearing
    const dandelionFoliageMat = mats.foliage();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const dx = 24 + Math.cos(a) * 10.2;
      const dz = -18 + Math.sin(a) * 10.2;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 2.2, 8), mats.clay(0x528f36, 0.85));
      stem.position.set(dx, 1.6, dz);
      stem.castShadow = true;
      root.add(stem);
      const puff = new THREE.Mesh(
        createFlockedFoliageGeometry(0.68, 0xe8dec9, 0xfaf4e8, 0xffffff, i * 2.1 + 4, 2),
        dandelionFoliageMat
      );
      puff.position.set(dx, 2.8, dz);
      puff.castShadow = true;
      puff.receiveShadow = true;
      root.add(puff);
    }

    // Portals on Plaza perimeter — Fresnel thin-film iridescent dream bubble seals when locked!
    const forestPortalMesh = createPortalArch(mats, 0x62d9b2);
    forestPortalMesh.position.set(8.8, 0.12, -5.2);
    forestPortalMesh.rotation.y = -Math.PI * 0.32;
    root.add(forestPortalMesh);
    const fogWallForest = new THREE.Mesh(new THREE.SphereGeometry(2.25, 26, 20), mats.iridescentBubble(0x88f2d4));
    fogWallForest.position.set(8.8, 1.72, -5.2);
    fogWallForest.renderOrder = 5;
    root.add(fogWallForest);
    portals.push({
      id: 'to_forest',
      x: 8.8,
      z: -5.2,
      targetChapter: 'forest',
      label: '前往：薄荷迷雾林',
      color: 0x62d9b2,
      mesh: forestPortalMesh,
      fogWall: fogWallForest,
    });

    const clockPortalMesh = createPortalArch(mats, 0xc39bff);
    clockPortalMesh.position.set(-8.8, 0.12, -5.2);
    clockPortalMesh.rotation.y = Math.PI * 0.32;
    root.add(clockPortalMesh);
    const fogWallClock = new THREE.Mesh(new THREE.SphereGeometry(2.25, 26, 20), mats.iridescentBubble(0xcbb8ff));
    fogWallClock.position.set(-8.8, 1.72, -5.2);
    fogWallClock.renderOrder = 5;
    root.add(fogWallClock);
    portals.push({
      id: 'to_clocktower',
      x: -8.8,
      z: -5.2,
      targetChapter: 'clocktower',
      label: '前往：糖霜钟楼',
      color: 0xc39bff,
      mesh: clockPortalMesh,
      fogWall: fogWallClock,
    });

    // V1.1: Glowing Endless Dream Tower Portal ("梦境回廊") beside the Wishing Music Box
    const towerPortalMesh = createPortalArch(mats, 0xf59eff);
    towerPortalMesh.position.set(4.5, 0.12, -8.2);
    towerPortalMesh.rotation.y = -0.35;
    towerPortalMesh.scale.setScalar(0.86);
    root.add(towerPortalMesh);
    const fogWallTower = new THREE.Mesh(new THREE.SphereGeometry(1.95, 24, 18), mats.iridescentBubble(0xffb8f2));
    fogWallTower.position.set(4.5, 1.52, -8.2);
    fogWallTower.renderOrder = 5;
    root.add(fogWallTower);
    portals.push({
      id: 'to_tower',
      x: 4.5,
      z: -8.2,
      targetChapter: 'meadow',
      label: '进入：无尽梦境塔',
      color: 0xf59eff,
      mesh: towerPortalMesh,
      fogWall: fogWallTower,
    });

    // V1.3: Hidden Chapter 4 Star-Sugar Workshop Portal ("星糖工坊") unlocked at Tower Floor 15
    const workshopPortalMesh = createPortalArch(mats, 0xffd266);
    workshopPortalMesh.position.set(-4.5, 0.12, -8.2);
    workshopPortalMesh.rotation.y = 0.35;
    workshopPortalMesh.scale.setScalar(0.86);
    root.add(workshopPortalMesh);
    const fogWallWorkshop = new THREE.Mesh(new THREE.SphereGeometry(1.95, 24, 18), mats.iridescentBubble(0xffe49c));
    fogWallWorkshop.position.set(-4.5, 1.52, -8.2);
    fogWallWorkshop.renderOrder = 5;
    root.add(fogWallWorkshop);
    portals.push({
      id: 'to_workshop',
      x: -4.5,
      z: -8.2,
      targetChapter: 'workshop',
      label: '进入：隐藏章 · 星糖工坊',
      color: 0xffd266,
      mesh: workshopPortalMesh,
      fogWall: fogWallWorkshop,
    });

    // Stylized rounded multi-layered Link's Awakening trees around perimeter (keeping SE camera sightlines clear!)
    const treePositions: Array<[number, number, number]> = [
      [-14.5, -9.5, 1.25], [-16.2, 0.8, 1.15], [-13.5, 11.2, 1.3], [-4.2, 15.8, 1.15],
      [2.5, -14.8, 1.25], [13.5, -13.5, 1.12], [35, -26, 1.35], [38, -21, 1.2],
      [38, 12, 1.25], [32, 22, 1.2], [18, 25, 1.3], [7.2, 22.5, 1.15],
      [-21, -18, 1.48], [12, -26, 1.4], [46, -12, 1.4], [-19, 14, 1.35],
    ];
    treePositions.forEach(([x, z, sc]) => {
      const t = createTreeProp(mats, 'meadow', sc);
      t.position.set(x, 0, z);
      t.rotation.y = (x + z) * 0.5;
      root.add(t);
    });

    // Rolling shaded flocked diorama hills framing horizon (deep mossy shadows -> sunlit meadow crests)
    const hillSpecs: Array<[number, number, number, number]> = [
      [-34, -28, 20, 7.5],
      [48, -28, 22, 9.5],
      [48, 26, 20, 7.5],
      [-36, 26, 20, 7.0],
      [6, -44, 28, 10.5],
    ];
    hillSpecs.forEach(([x, z, r, h], idx) => {
      const hill = new THREE.Mesh(
        createFlockedFoliageGeometry(r, 0x356827, 0x56923a, 0x88c24e, idx * 3.1 + 2, 2),
        dandelionFoliageMat
      );
      hill.scale.set(1.2, h / r, 1.0);
      hill.position.set(x, -1.6, z);
      hill.receiveShadow = true;
      root.add(hill);
    });

    // InstancedMesh wildflowers, clovers, stepping stones & cute mushrooms!
    scatterMeadowFlora(root, mats, groundHeightAt);

    // High horizon clouds kept strictly above & behind camera sightline so they never block gameplay on portrait phones
    for (let i = 0; i < 6; i++) {
      const cl = createCloudCluster(mats, 1.3 + (i % 3) * 0.35);
      cl.position.set(-34 + i * 15, 29.5 + (i % 3) * 2.5, -42 - (i % 2) * 8);
      root.add(cl);
      clouds.push(cl);
    }

    // Warm golden afternoon stardust particles floating gently in the sunlit diorama air
    ambientParticles = createAmbientParticles(mats, 'spores', 78, 0xffe896, 36, 0.65, 5.8, 0.72);
    root.add(ambientParticles.points);

    // V1.3 Jukebox Weather Particle Layers (hidden until rainy / aurora track selected)
    rainParticles = createAmbientParticles(mats, 'rain', 150, 0xc7e6ff, 34, 0.5, 14.0, 0.52);
    rainParticles.points.visible = false;
    root.add(rainParticles.points);

    auroraBubbles = createAmbientParticles(mats, 'bubbles', 75, 0xe8b8ff, 34, 0.5, 10.0, 1.15);
    auroraBubbles.points.visible = false;
    root.add(auroraBubbles.points);

    return {
      id: 'meadow',
      root,
      spawnPos: new THREE.Vector3(0, 0.12, 3.8),
      walkZones,
      obstacles,
      groundHeightAt,
      musicBox,
      gachaMachine,
      plazaDecorGroup,
      plazaLampLights,
      hotAirBalloon,
      bridgeBalloons,
      floatingPetals,
      portals,
      plazaFlowers,
      clouds,
      cloudSeaPuffs,
      ambientParticles,
      rainParticles,
      auroraBubbles,
      workshopGears,
      workshopJars,
      wasdDecal,
    };
  }

  if (chapter === 'forest') {
    const groundHeightAt = () => 0;

    // Dappled soft mint felt-moss terrain
    const baseTerrain = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), mats.groundMats.forest);
    baseTerrain.rotation.x = -Math.PI / 2;
    baseTerrain.position.y = -0.02;
    baseTerrain.receiveShadow = true;
    root.add(baseTerrain);

    const pads: Array<[number, number, number]> = [
      [-16, 10, 7.2],
      [-9, 6.5, 5.2],
      [0, 2, 8.8],
      [9.5, -4, 5.4],
      [18, -10, 11.2],
    ];
    pads.forEach(([x, z, r]) => {
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(r, r + 0.5, 0.14, 28), mats.clay(0x69ab94, 0.88));
      pad.position.set(x, 0.04, z);
      pad.receiveShadow = true;
      root.add(pad);
      walkZones.push({ type: 'circle', x, z, r: r - 0.3 });
    });

    // Tree-Hollow Blacksmith Forge Camp (mini hearth + glowing furnace + anvil + warm orange PointLight)
    const forgeCamp = createBlacksmithCampProp(mats);
    forgeCamp.position.set(0.6, 0.1, -1.9);
    forgeCamp.rotation.y = 0.25;
    root.add(forgeCamp);
    obstacles.push({ x: 0.6, z: -1.9, r: 1.45 });

    // Cozy bunting fences at Blacksmith Camp
    const f1 = createBuntingFence(mats, 4.4);
    f1.position.set(-4.8, 0.05, -4.4);
    f1.rotation.y = 0.42;
    root.add(f1);

    // Warm wooden lantern posts casting cozy #ffaa55 orange light pools along the cool mint forest trail
    const lanternPositions: Array<[number, number, number]> = [
      [-12.6, 9.6, 0.6],
      [-5.6, 5.0, 0.9],
      [5.4, -0.8, -0.5],
      [11.8, -6.2, -0.8],
      [13.6, -15.0, 0.3],
    ];
    lanternPositions.forEach(([lx, lz, rotY]) => {
      const post = createForestLanternPost(mats, true);
      post.position.set(lx, 0.06, lz);
      post.rotation.y = rotY;
      root.add(post);
    });

    // Giant Pinecone Bear's Cozy Tree Hollow Landmark — with flocked 3D-noise mint canopy!
    const hollow = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 6.4, 8.8, 18), mats.woodPainted(0x7c5035));
    hollow.position.set(27, 4.2, -16);
    hollow.castShadow = true;
    hollow.receiveShadow = true;
    root.add(hollow);
    const hollowFoliageMat = mats.foliage();
    const hollowPuffs: Array<[number, number, number, number]> = [
      [27, 9.4, -16, 6.4],
      [23.5, 8.2, -13.5, 4.2],
      [30.5, 8.4, -14.2, 4.4],
      [26.8, 12.2, -16.4, 4.2],
      [26.2, 8.6, -19.8, 4.5],
    ];
    hollowPuffs.forEach(([px, py, pz, pr], idx) => {
      const puff = new THREE.Mesh(
        createFlockedFoliageGeometry(pr, 0x1a473b, 0x3b866d, 0x86d9bc, idx * 2.3 + 5, 2),
        hollowFoliageMat
      );
      puff.scale.set(1.06, 0.86, 1.06);
      puff.position.set(px, py, pz);
      puff.castShadow = true;
      puff.receiveShadow = true;
      root.add(puff);
    });

    const returnPortal = createPortalArch(mats, 0xffe082);
    returnPortal.position.set(-19, 0.1, 13.5);
    returnPortal.rotation.y = Math.PI * 0.25;
    root.add(returnPortal);
    portals.push({
      id: 'to_meadow',
      x: -19,
      z: 13.5,
      targetChapter: 'meadow',
      label: '返回：八音盒广场',
      color: 0xffe082,
      mesh: returnPortal,
    });

    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      const rx = 28 + (i % 3) * 5;
      const rz = 24 + (i % 2) * 5;
      const tx = Math.cos(a) * rx + 2;
      const tz = Math.sin(a) * rz;
      const pine = createTreeProp(mats, 'forest', 1.15 + (i % 3) * 0.3);
      pine.position.set(tx, 0, tz);
      pine.rotation.y = i * 0.85;
      root.add(pine);
    }

    // InstancedMesh softly glowing pink mushrooms, pinecones, mint ferns, and tree-ring stumps
    scatterForestFlora(root, mats);

    // Drifting pale-gold spore / firefly particle field (THREE.Points)
    ambientParticles = createAmbientParticles(mats, 'spores', 95, 0xffe999, 54, 0.6, 5.2, 0.85);
    root.add(ambientParticles.points);

    for (let i = 0; i < 5; i++) {
      const cl = createCloudCluster(mats, 1.35);
      cl.position.set(-26 + i * 15, 29 + (i % 2) * 2.5, -38 - (i % 2) * 8);
      root.add(cl);
      clouds.push(cl);
    }

    return {
      id: 'forest',
      root,
      spawnPos: new THREE.Vector3(-15, 0.1, 10),
      walkZones,
      obstacles,
      groundHeightAt,
      musicBox: null,
      gachaMachine: null,
      plazaDecorGroup: null,
      plazaLampLights,
      hotAirBalloon: null,
      bridgeBalloons: null,
      floatingPetals: [],
      portals,
      plazaFlowers,
      clouds,
      cloudSeaPuffs,
      ambientParticles,
      rainParticles: null,
      auroraBubbles: null,
      workshopGears,
      workshopJars,
      wasdDecal: null,
    };
  }

  if (chapter === 'workshop') {
    // V1.3 Hidden Chapter 4: Miniature Indoor Clockwork Star-Sugar Workshop (Boss Rush Arena)
    const groundHeightAt = () => 0.1;

    // Warm dark timber outer floor backdrop
    const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(180, 180), mats.clay(0x3a261c, 0.94));
    backdrop.rotation.x = -Math.PI / 2;
    backdrop.position.y = -0.6;
    root.add(backdrop);

    // Circular warm-wood inlaid workshop arena
    const floor = new THREE.Mesh(new THREE.CylinderGeometry(13.6, 14.0, 0.4, 48), mats.groundMats.wood);
    floor.position.set(0, -0.1, 0);
    floor.receiveShadow = true;
    root.add(floor);
    walkZones.push({ type: 'circle', x: 0, z: 0, r: 12.6 });

    // Brushed brass decorative floor rim & inner clockwork ring
    const outerRim = new THREE.Mesh(new THREE.TorusGeometry(13.6, 0.34, 14, 56), mats.gold());
    outerRim.rotation.x = Math.PI / 2;
    outerRim.position.y = 0.14;
    root.add(outerRim);

    const innerRing = new THREE.Mesh(new THREE.TorusGeometry(5.6, 0.14, 10, 42), mats.brassDark());
    innerRing.rotation.x = Math.PI / 2;
    innerRing.position.y = 0.12;
    root.add(innerRing);

    // Warm timber curved wainscoting wall backdrop along northern half
    const backWall = new THREE.Mesh(
      new THREE.CylinderGeometry(14.8, 14.8, 9.5, 42, 1, true, Math.PI * 0.65, Math.PI * 1.1),
      new THREE.MeshStandardMaterial({ color: 0x5c3c2a, roughness: 0.88, side: THREE.BackSide })
    );
    backWall.position.y = 4.5;
    root.add(backWall);

    // 6 Giant slowly-rotating brass gear walls framing the workshop!
    const gearSpecs: Array<[number, number, number, number, number]> = [
      [-10.5, 4.2, -10.8, 3.6, 0.65],
      [-3.8, 5.4, -14.2, 4.2, 0.15],
      [3.8, 4.6, -14.0, 3.4, -0.15],
      [10.8, 4.0, -10.2, 3.8, -0.72],
      [-14.2, 3.8, -2.5, 3.2, 1.35],
      [14.2, 3.8, -2.5, 3.2, -1.35],
    ];
    gearSpecs.forEach(([gx, gy, gz, rad, ry]) => {
      const gWall = createWorkshopGearWall(mats, rad);
      gWall.position.set(gx, gy, gz);
      gWall.rotation.y = ry;
      root.add(gWall);
      workshopGears.push(gWall);
    });

    // 8 Floating glowing pastel star-sugar glass jars hovering around the perimeter
    const jarColors = [0xffa6d0, 0x8ae8ff, 0xffe078, 0x9cf0c0, 0xd4a8ff, 0xffbe88, 0xff9ec4, 0x92f0ff];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.35;
      const jar = createGlowingCandyJar(mats, jarColors[i % jarColors.length]);
      const baseY = 3.2 + (i % 3) * 0.85;
      jar.position.set(Math.cos(a) * 11.4, baseY, Math.sin(a) * 11.4);
      root.add(jar);
      workshopJars.push({ mesh: jar, baseY, phase: i * 0.9 });
    }

    // Cozy amber overhead workshop chandelier lights
    const centerLight = new THREE.PointLight(0xffcf78, 4.0, 34, 1.3);
    centerLight.position.set(0, 8.2, 0);
    root.add(centerLight);

    const rimPinkLight = new THREE.PointLight(0xffa8d8, 2.2, 24, 1.5);
    rimPinkLight.position.set(-7.5, 4.5, -7.5);
    root.add(rimPinkLight);

    const rimBlueLight = new THREE.PointLight(0x88e6ff, 2.2, 24, 1.5);
    rimBlueLight.position.set(7.5, 4.5, -7.5);
    root.add(rimBlueLight);

    // Return Portal to Meadow Plaza
    const returnPortal = createPortalArch(mats, 0xffe082);
    returnPortal.position.set(0, 0.1, 11.4);
    root.add(returnPortal);
    portals.push({
      id: 'to_meadow',
      x: 0,
      z: 11.4,
      targetChapter: 'meadow',
      label: '返回：八音盒广场',
      color: 0xffe082,
      mesh: returnPortal,
    });

    ambientParticles = createAmbientParticles(mats, 'stardust', 95, 0xffe49c, 28, 0.8, 7.8, 0.82);
    root.add(ambientParticles.points);

    return {
      id: 'workshop',
      root,
      spawnPos: new THREE.Vector3(0, 0.1, 8.2),
      walkZones,
      obstacles,
      groundHeightAt,
      musicBox: null,
      gachaMachine: null,
      plazaDecorGroup: null,
      plazaLampLights,
      hotAirBalloon: null,
      bridgeBalloons: null,
      floatingPetals: [],
      portals,
      plazaFlowers,
      clouds,
      cloudSeaPuffs,
      ambientParticles,
      rainParticles: null,
      auroraBubbles: null,
      workshopGears,
      workshopJars,
      wasdDecal: null,
    };
  }

  // Chapter 3: Frosting Clocktower (Dreamy Twilight Starry-Sky Diorama)
  const groundHeightAt = () => 0.1;

  // Deep twilight mist floor far beneath the floating cloud sea
  const twilightAbyss = new THREE.Mesh(
    new THREE.PlaneGeometry(260, 260),
    mats.clay(0x2a224d, 0.94)
  );
  twilightAbyss.rotation.x = -Math.PI / 2;
  twilightAbyss.position.y = -5.4;
  root.add(twilightAbyss);

  // Rolling marshmallow-white sphere cloud sea ringing the clocktower rooftop (sine-wave animated!)
  const puffMat = mats.wool(0xfffaf2);
  const puffMatTint = mats.wool(0xf3ebff);
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const isOuter = i % 2 === 1;
    const rad = isOuter ? 21.8 + (i % 3) * 1.6 : 17.6 + (i % 3) * 0.9;
    const sphereR = isOuter ? 2.8 + (i % 3) * 0.5 : 2.15 + (i % 2) * 0.45;
    const baseY = isOuter ? -1.45 : -1.05;
    const puff = new THREE.Mesh(
      new THREE.SphereGeometry(sphereR, 14, 12),
      i % 4 === 0 ? puffMatTint : puffMat
    );
    puff.scale.set(1.22, 0.82, 1.22);
    puff.position.set(Math.cos(a) * rad, baseY, -1 + Math.sin(a) * rad);
    puff.receiveShadow = true;
    root.add(puff);
    cloudSeaPuffs.push({ mesh: puff, baseY, phase: a * 3 + (isOuter ? 1.4 : 0) });
  }

  // High-precision Vintage Pocket-Watch Dial Arena
  const arena = new THREE.Mesh(new THREE.CylinderGeometry(15.2, 14.0, 1.2, 56), mats.groundMats.clocktower);
  arena.position.set(0, -0.5, -1);
  arena.receiveShadow = true;
  root.add(arena);
  walkZones.push({ type: 'circle', x: 0, z: -1, r: 14.5 });

  // Sculpted brushed-gold outer pocket-watch bezel ring + 12 golden hour finials
  const goldBezel = new THREE.Mesh(new THREE.TorusGeometry(15.25, 0.36, 14, 60), mats.gold());
  goldBezel.rotation.x = Math.PI / 2;
  goldBezel.position.set(0, 0.16, -1);
  goldBezel.castShadow = true;
  root.add(goldBezel);

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const stud = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), mats.gold());
    stud.position.set(Math.cos(a) * 15.25, 0.46, -1 + Math.sin(a) * 15.25);
    root.add(stud);
  }

  // Central Warm Golden PointLight illuminating the pocket-watch plaza against moonlit twilight
  const centralGoldLight = new THREE.PointLight(0xffd27d, 3.6, 36, 1.25);
  centralGoldLight.position.set(0, 7.2, -1);
  root.add(centralGoldLight);

  // Entry Terrace & Walkway
  const terrace = new THREE.Mesh(new THREE.CylinderGeometry(6.8, 6.2, 1.0, 28), mats.groundMats.plaza);
  terrace.position.set(0, -0.42, 18.5);
  terrace.receiveShadow = true;
  root.add(terrace);
  walkZones.push({ type: 'circle', x: 0, z: 18.5, r: 6.4 });

  const walkway = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.8, 9.5), mats.groundMats.plaza);
  walkway.position.set(0, -0.35, 13.0);
  walkway.receiveShadow = true;
  root.add(walkway);
  walkZones.push({ type: 'box', x: 0, z: 13.0, w: 6.0, d: 9.5 });

  // Starlight clocktower lamps around the dial perimeter
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const lamp = createTreeProp(mats, 'clocktower', 1.15);
    lamp.position.set(Math.cos(a) * 14.3, 0.1, -1 + Math.sin(a) * 14.3);
    root.add(lamp);
  }

  const returnPortal = createPortalArch(mats, 0xffe082);
  returnPortal.position.set(0, 0.1, 22.8);
  root.add(returnPortal);
  portals.push({
    id: 'to_meadow',
    x: 0,
    z: 22.8,
    targetChapter: 'meadow',
    label: '返回：八音盒广场',
    color: 0xffe082,
    mesh: returnPortal,
  });

  // Twinkling golden stardust particle field floating across the twilight sky
  ambientParticles = createAmbientParticles(mats, 'stardust', 150, 0xffe49c, 64, 1.2, 14.5, 0.95);
  root.add(ambientParticles.points);

  return {
    id: 'clocktower',
    root,
    spawnPos: new THREE.Vector3(0, 0.12, 18.5),
    walkZones,
    obstacles,
    groundHeightAt,
    musicBox: null,
    gachaMachine: null,
    plazaDecorGroup: null,
    plazaLampLights,
    hotAirBalloon: null,
    bridgeBalloons: null,
    floatingPetals: [],
    portals,
    plazaFlowers,
    clouds,
    cloudSeaPuffs,
    ambientParticles,
    rainParticles: null,
    auroraBubbles: null,
    workshopGears,
    workshopJars,
    wasdDecal: null,
  };
}

/**
 * 7-Theme Data-Driven Stage Diorama Arena Builder (Stages 1-1 ~ 7-3)
 * Builds compact, lush circular arenas with Chapter 4–7 exclusive mechanics & landmarks.
 */
export function buildStageArenaMap(stage: StageConfig, mats: MaterialLibrary): BuiltChapterMap {
  const root = new THREE.Group();
  const walkZones: WalkZone[] = [{ type: 'circle', x: 0, z: 0, r: 14.0 }];
  const obstacles: SolidObstacle[] = [];
  const portals: MapPortal[] = [];
  const plazaFlowers: THREE.Group[] = [];
  const clouds: THREE.Group[] = [];
  const cloudSeaPuffs: CloudSeaPuff[] = [];
  const workshopGears: THREE.Object3D[] = [];
  const workshopJars: Array<{ mesh: THREE.Object3D; baseY: number; phase: number }> = [];
  let ambientParticles: AmbientParticleField | null = null;

  const stageMechanics: StageMapMechanics = {
    highlandZones: [],
    caramelReefs: [],
    iceZones: [],
    braziers: [],
    floorGears: [],
    laserEmitters: [],
    noteRings: [],
  };

  let groundHeightAt = (_x: number, _z: number): number => 0.1;

  const theme = stage.theme;

  if (theme === 'caramel_bay') {
    // Chapter 4: Caramel Hourglass Bay — Warm orange sand + soda-blue tidal ocean + cream highland reefs + destructible caramel reefs
    const seaBed = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), mats.clay(0x37a8cf, 0.9));
    seaBed.rotation.x = -Math.PI / 2;
    seaBed.position.y = -1.6;
    root.add(seaBed);

    // Wide semi-transparent soda-blue sea whose Y smoothly rises/recedes every 15s!
    const tideWaterMesh = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), mats.groundMats.sodaSea);
    tideWaterMesh.rotation.x = -Math.PI / 2;
    tideWaterMesh.position.y = -0.22;
    tideWaterMesh.receiveShadow = true;
    root.add(tideWaterMesh);
    stageMechanics.tideWaterMesh = tideWaterMesh;

    // White shoreline foam ring
    const tideFoamMesh = new THREE.Mesh(
      new THREE.RingGeometry(13.4, 15.6, 56),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.45,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    tideFoamMesh.rotation.x = -Math.PI / 2;
    tideFoamMesh.position.y = -0.18;
    root.add(tideFoamMesh);
    stageMechanics.tideFoamMesh = tideFoamMesh;

    // Warm orange beach sand island
    const sandIsland = new THREE.Mesh(new THREE.CylinderGeometry(14.8, 16.4, 0.95, 52), mats.groundMats.sand);
    sandIsland.position.y = -0.38;
    sandIsland.receiveShadow = true;
    root.add(sandIsland);

    // 4 Cream Highland Reef plateaus (safe dry ground during high tide!)
    const highlandCoords: Array<[number, number, number]> = [
      [-6.8, -5.8, 3.6],
      [6.8, -5.8, 3.6],
      [-7.2, 5.4, 3.4],
      [7.2, 5.4, 3.4],
    ];
    highlandCoords.forEach(([hx, hz, hr]) => {
      const plateau = new THREE.Mesh(new THREE.CylinderGeometry(hr, hr + 0.65, 0.62, 24), mats.clay(0xfff1dc, 0.82));
      plateau.position.set(hx, 0.24, hz);
      plateau.receiveShadow = true;
      plateau.castShadow = true;
      root.add(plateau);
      stageMechanics.highlandZones.push({ x: hx, z: hz, r: hr });
    });

    groundHeightAt = (x: number, z: number): number => {
      for (const h of stageMechanics.highlandZones) {
        const d = Math.hypot(x - h.x, z - h.z);
        if (d < h.r + 0.55) {
          return 0.1 + 0.45 * THREE.MathUtils.smoothstep(h.r + 0.55 - d, 0, 0.65);
        }
      }
      return 0.1;
    };

    // 4 Destructible Caramel Reef Rocks (used for scenic cover & Crab King crash-stun!)
    const reefCoords: Array<[number, number]> = [
      [0, -8.5],
      [-8.8, 0],
      [8.8, 0],
      [0, 6.2],
    ];
    reefCoords.forEach(([rx, rz], idx) => {
      const reef = createCaramelReefProp(mats);
      reef.position.set(rx, groundHeightAt(rx, rz) - 0.04, rz);
      reef.rotation.y = idx * 1.45;
      root.add(reef);
      stageMechanics.caramelReefs.push({
        id: `reef_${idx}`,
        mesh: reef,
        pos: new THREE.Vector3(rx, 0.1, rz),
        radius: 1.55,
        intact: true,
        respawnTimer: 0,
      });
    });

    // Scattered seashells, starfish, coastal shoreline pebbles & distant caramel boulders
    const shorePebbleGeo = new THREE.DodecahedronGeometry(0.46, 1);
    shorePebbleGeo.scale(1.25, 0.45, 0.95);
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2 + 0.14;
      const r = 14.3 + (i % 3) * 0.42;
      const pColor = i % 3 === 0 ? 0xba8d62 : i % 3 === 1 ? 0xd4ad82 : 0x9c7b5a;
      const peb = new THREE.Mesh(shorePebbleGeo, mats.clay(pColor, 0.86));
      const sc = 0.65 + (i % 4) * 0.24;
      peb.scale.setScalar(sc);
      peb.position.set(Math.cos(a) * r, -0.02, Math.sin(a) * r);
      peb.rotation.y = i * 1.2;
      peb.receiveShadow = true;
      peb.castShadow = true;
      root.add(peb);
    }
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + 0.2;
      const r = 11.4 + (i % 3) * 0.9;
      const shell = createSeaShellProp(mats, i % 2 === 0);
      shell.position.set(Math.cos(a) * r, 0.1, Math.sin(a) * r);
      shell.rotation.y = i * 1.1;
      root.add(shell);
    }
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const rock = createCaramelReefProp(mats);
      rock.scale.setScalar(1.8 + (i % 2) * 0.7);
      rock.position.set(Math.cos(a) * 26, -0.6, Math.sin(a) * 26);
      rock.rotation.y = i * 0.9;
      root.add(rock);
    }

    ambientParticles = createAmbientParticles(mats, 'spores', 68, 0xffe49c, 34, 0.8, 6.5, 0.7);
    root.add(ambientParticles.points);
  } else if (theme === 'snow_peak') {
    // Chapter 5: Strawberry Snow Peak — Fluffy cream snow + glossy pale-blue ice rink + fire braziers + snow cabin + snowflakes
    const snowBackdrop = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), mats.groundMats.snow);
    snowBackdrop.rotation.x = -Math.PI / 2;
    snowBackdrop.position.y = -0.15;
    snowBackdrop.receiveShadow = true;
    root.add(snowBackdrop);

    const snowArena = new THREE.Mesh(new THREE.CylinderGeometry(14.8, 15.6, 0.45, 48), mats.groundMats.snow);
    snowArena.position.y = -0.12;
    snowArena.receiveShadow = true;
    root.add(snowArena);

    // Glossy Pale-Blue Ice Rink (roughness: 0.15) with low-friction skating inertia
    const iceRadius = stage.stageType === 'boss' ? 9.4 : 8.2;
    const iceRink = new THREE.Mesh(new THREE.CylinderGeometry(iceRadius, iceRadius + 0.3, 0.08, 44), mats.groundMats.ice);
    iceRink.position.set(0, 0.11, -0.5);
    iceRink.receiveShadow = true;
    root.add(iceRink);
    stageMechanics.iceZones.push({ x: 0, z: -0.5, r: iceRadius });

    // 3 Relightable Fire Braziers (warm player & melt Penguin Boss Ice Armor!)
    const brazierCoords: Array<[number, number]> = [
      [-8.5, -5.2],
      [8.5, -5.2],
      [0, 8.8],
    ];
    brazierCoords.forEach(([bx, bz], idx) => {
      const brazier = createFireBrazierProp(mats);
      brazier.position.set(bx, 0.1, bz);
      root.add(brazier);
      const flame = brazier.getObjectByName('brazierFlame') ?? null;
      const light = (brazier.getObjectByName('brazierLight') as THREE.PointLight | undefined) ?? null;
      stageMechanics.braziers.push({
        id: `brazier_${idx}`,
        mesh: brazier,
        flame,
        light,
        pos: new THREE.Vector3(bx, 0.1, bz),
        lit: true,
        litTimer: 20 + idx * 5,
      });
      obstacles.push({ x: bx, z: bz, r: 0.95 });
    });

    // Cozy warm-lit Strawberry Snow Cabin on northern hillside
    const cabin = createSnowCabinProp(mats);
    cabin.position.set(-14.5, 0.05, -14.2);
    cabin.rotation.y = 0.52;
    root.add(cabin);

    // Strawberry-ornamented Snow Pines ringing perimeter (keeping SE camera view clean)
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      if (Math.cos(a) > 0.25 && Math.sin(a) > 0.25) continue;
      const dist = 17.8 + (i % 3) * 3.2;
      const pine = createSnowPineProp(mats, 1.05 + (i % 3) * 0.25);
      pine.position.set(Math.cos(a) * dist, -0.05, Math.sin(a) * dist);
      pine.rotation.y = i * 1.1;
      root.add(pine);
    }

    // Frosted berry bushes ringing perimeter for rich miniature craft silhouette
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.22;
      if (Math.cos(a) > 0.35 && Math.sin(a) > 0.35) continue;
      const bush = createFlockedBushProp(mats, 1.05 + (i % 2) * 0.2, i * 1.9 + 3, 'snow');
      bush.position.set(Math.cos(a) * 15.6, 0.02, Math.sin(a) * 15.6);
      bush.rotation.y = i * 0.9;
      root.add(bush);
    }

    // Soft cool-shadowed snowy hills on horizon
    const hillCoords: Array<[number, number, number]> = [
      [-34, -26, 18], [32, -30, 20], [-28, 22, 16], [8, -42, 24],
    ];
    hillCoords.forEach(([hx, hz, hr]) => {
      const hill = new THREE.Mesh(new THREE.SphereGeometry(hr, 16, 12), mats.wool(0xe5effa));
      hill.scale.set(1.25, 0.42, 1.0);
      hill.position.set(hx, -2.5, hz);
      hill.receiveShadow = true;
      root.add(hill);
    });

    // Gentle falling snowflakes!
    ambientParticles = createAmbientParticles(mats, 'snow', 150, 0xffffff, 38, 0.5, 14.0, 0.65);
    root.add(ambientParticles.points);
  } else if (theme === 'cocoa_crypt') {
    // Chapter 6: Cocoa Gear Crypt — Cocoa brick floor + brushed brass walls/pipes + rotating floor gears + laser pillars
    const darkBackdrop = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), mats.clay(0x281812, 0.94));
    darkBackdrop.rotation.x = -Math.PI / 2;
    darkBackdrop.position.y = -0.8;
    root.add(darkBackdrop);

    const floor = new THREE.Mesh(new THREE.CylinderGeometry(14.8, 15.2, 0.45, 48), mats.groundMats.cocoaBrick);
    floor.position.y = -0.12;
    floor.receiveShadow = true;
    root.add(floor);

    const brassRim = new THREE.Mesh(new THREE.TorusGeometry(14.85, 0.38, 14, 56), mats.groundMats.brushedBrass);
    brassRim.rotation.x = Math.PI / 2;
    brassRim.position.y = 0.16;
    root.add(brassRim);

    // Curved cocoa-and-brass clockwork walls + pipes along north & west sides
    const wall = new THREE.Mesh(
      new THREE.CylinderGeometry(15.6, 15.6, 8.8, 42, 1, true, Math.PI * 0.65, Math.PI * 1.15),
      new THREE.MeshStandardMaterial({ color: 0x4e3022, roughness: 0.85, side: THREE.BackSide })
    );
    wall.position.y = 4.2;
    root.add(wall);

    // Vintage brass wall gears & warm orange sconce lights
    const wallGearSpecs: Array<[number, number, number, number, number]> = [
      [-10.8, 4.2, -11.4, 3.4, 0.65],
      [0, 5.0, -15.2, 4.2, 0],
      [10.8, 4.2, -11.4, 3.4, -0.65],
    ];
    wallGearSpecs.forEach(([gx, gy, gz, rad, ry]) => {
      const gWall = createWorkshopGearWall(mats, rad);
      gWall.position.set(gx, gy, gz);
      gWall.rotation.y = ry;
      root.add(gWall);
      workshopGears.push(gWall);
    });

    // Warm orange wall-sconce PointLights
    [[-10, 4.5, -10], [10, 4.5, -10], [0, 7.5, 0]].forEach(([lx, ly, lz], idx) => {
      const light = new THREE.PointLight(0xffa44c, idx === 2 ? 3.2 : 2.6, 26, 1.35);
      light.position.set(lx, ly, lz);
      root.add(light);
    });

    // 3 Nested Giant Rotating Brass Floor Gears (carry standing player tangentially!)
    const floorGearSpecs: Array<[number, number, number, number, number]> = [
      [0, -0.5, 5.2, 14, 0.42],
      [-7.2, 3.8, 3.4, 10, -0.62],
      [7.2, 3.8, 3.4, 10, -0.62],
    ];
    floorGearSpecs.forEach(([gx, gz, rad, teeth, omega]) => {
      const gMesh = new THREE.Mesh(createGearGeometry(rad, rad * 0.8, teeth, 0.14), mats.groundMats.brushedBrass);
      gMesh.rotation.x = Math.PI / 2;
      gMesh.position.set(gx, 0.12, gz);
      gMesh.receiveShadow = true;
      root.add(gMesh);
      stageMechanics.floorGears.push({ mesh: gMesh, x: gx, z: gz, r: rad, omega });
    });

    // Clockwork Laser Turret Pillars (if stage includes 'laser' mechanic)
    if (stage.mechanics.includes('laser')) {
      const laserPositions: Array<[number, number, number]> =
        stage.stageType === 'boss'
          ? [[-12.6, -4.5, 0.25], [12.6, -4.5, Math.PI - 0.25], [0, -12.6, Math.PI / 2]]
          : [[-12.6, 0, 0], [12.6, 0, Math.PI]];
      laserPositions.forEach(([lx, lz, baseAng], idx) => {
        const pillar = createLaserPillarProp(mats);
        pillar.position.set(lx, 0.1, lz);
        root.add(pillar);
        obstacles.push({ x: lx, z: lz, r: 0.9 });

        const beamLen = 25.0;
        const warnGeo = new THREE.PlaneGeometry(beamLen, 0.28);
        warnGeo.translate(beamLen * 0.5, 0, 0);
        const warnLine = new THREE.Mesh(
          warnGeo,
          new THREE.MeshBasicMaterial({
            color: 0xffe484,
            transparent: true,
            opacity: 0.55,
            side: THREE.DoubleSide,
            depthWrite: false,
          })
        );
        warnLine.rotation.x = -Math.PI / 2;
        warnLine.position.set(lx, 0.26, lz);
        warnLine.visible = false;
        root.add(warnLine);

        const beamGeo = new THREE.CylinderGeometry(0.24, 0.24, beamLen, 10);
        beamGeo.rotateZ(-Math.PI / 2);
        beamGeo.translate(beamLen * 0.5, 0, 0);
        const beamMesh = new THREE.Mesh(
          beamGeo,
          new THREE.MeshBasicMaterial({
            color: 0xff7058,
            transparent: true,
            opacity: 0.9,
          })
        );
        beamMesh.position.set(lx, 1.15, lz);
        beamMesh.visible = false;
        root.add(beamMesh);

        stageMechanics.laserEmitters.push({
          origin: new THREE.Vector3(lx, 1.15, lz),
          angle: baseAng,
          baseAngle: baseAng,
          sweepSpeed: idx % 2 === 0 ? 0.32 : -0.32,
          length: beamLen,
          warnLine,
          beamMesh,
          timer: idx * 2.0,
          phase: 'idle',
        });
      });
    }

    ambientParticles = createAmbientParticles(mats, 'stardust', 85, 0xffd27a, 30, 0.6, 7.2, 0.72);
    root.add(ambientParticles.points);
  } else if (theme === 'rainbow_sanctuary') {
    // Chapter 7: Rainbow Star-Sugar Sanctuary — Aurora sky + cloud sea + gold-veined marble floating island + rotating note rings
    const auroraAbyss = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), mats.clay(0x362d6e, 0.94));
    auroraAbyss.rotation.x = -Math.PI / 2;
    auroraAbyss.position.y = -6.0;
    root.add(auroraAbyss);

    // Floating pastel cloud sea puffs encircling the sanctuary
    const puffMats = [mats.wool(0xfff8fc), mats.wool(0xeee8ff), mats.wool(0xe2f6ff)];
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * Math.PI * 2;
      const rad = 18.2 + (i % 3) * 2.2;
      const baseY = -1.35 - (i % 2) * 0.5;
      const puff = new THREE.Mesh(new THREE.SphereGeometry(2.4 + (i % 3) * 0.5, 14, 12), puffMats[i % puffMats.length]);
      puff.scale.set(1.25, 0.78, 1.25);
      puff.position.set(Math.cos(a) * rad, baseY, Math.sin(a) * rad);
      root.add(puff);
      cloudSeaPuffs.push({ mesh: puff, baseY, phase: a * 3 });
    }

    // Luminous Gold-Veined Cream Marble Floating Island
    const island = new THREE.Mesh(new THREE.CylinderGeometry(14.9, 13.4, 1.4, 56), mats.groundMats.auroraMarble);
    island.position.y = -0.6;
    island.receiveShadow = true;
    root.add(island);

    const goldBezel = new THREE.Mesh(new THREE.TorusGeometry(15.0, 0.34, 14, 60), mats.starFinial());
    goldBezel.rotation.x = Math.PI / 2;
    goldBezel.position.y = 0.16;
    root.add(goldBezel);

    // Toggleable Frosted Ice Overlay (activated dynamically during Stage 7-2 & Owl Boss Phase 2!)
    const dynamicIceOverlay = new THREE.Mesh(
      new THREE.CylinderGeometry(13.8, 13.8, 0.06, 48),
      new THREE.MeshPhysicalMaterial({
        color: 0xbceeff,
        roughness: 0.15,
        metalness: 0.05,
        clearcoat: 0.9,
        transparent: true,
        opacity: 0.58,
      })
    );
    dynamicIceOverlay.position.y = 0.12;
    dynamicIceOverlay.visible = false;
    root.add(dynamicIceOverlay);
    stageMechanics.dynamicIceOverlay = dynamicIceOverlay;

    // 2 Rotating Luminous Musical Note Rings hovering above the sanctuary!
    const ring1 = createNoteRingProp(mats, 16.5);
    ring1.position.y = 3.8;
    root.add(ring1);
    stageMechanics.noteRings.push(ring1);

    const ring2 = createNoteRingProp(mats, 19.2);
    ring2.position.y = 7.4;
    ring2.rotation.z = 0.14;
    root.add(ring2);
    stageMechanics.noteRings.push(ring2);

    // Rainbow aurora point lights
    const lPink = new THREE.PointLight(0xffa8df, 2.8, 36, 1.3);
    lPink.position.set(-9, 7, -6);
    root.add(lPink);
    const lCyan = new THREE.PointLight(0x88ecff, 2.8, 36, 1.3);
    lCyan.position.set(9, 7, 6);
    root.add(lCyan);

    ambientParticles = createAmbientParticles(mats, 'stardust', 150, 0xffe8a6, 48, 0.8, 12.5, 0.95);
    root.add(ambientParticles.points);
  } else if (theme === 'forest') {
    // Chapter 2 Compact Stage Diorama Arena (2-1 ~ 2-3)
    const baseTerrain = new THREE.Mesh(new THREE.PlaneGeometry(180, 180), mats.groundMats.forest);
    baseTerrain.rotation.x = -Math.PI / 2;
    baseTerrain.position.y = -0.06;
    baseTerrain.receiveShadow = true;
    root.add(baseTerrain);

    const arena = new THREE.Mesh(new THREE.CylinderGeometry(14.6, 15.2, 0.24, 48), mats.clay(0x69ab94, 0.88));
    arena.position.y = 0;
    arena.receiveShadow = true;
    root.add(arena);

    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      if (Math.cos(a) > 0.25 && Math.sin(a) > 0.25) continue;
      const pine = createTreeProp(mats, 'forest', 1.15 + (i % 3) * 0.22);
      pine.position.set(Math.cos(a) * 17.8, 0, Math.sin(a) * 17.8);
      root.add(pine);
    }
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.35;
      if (Math.cos(a) > 0.35 && Math.sin(a) > 0.35) continue;
      const bush = createFlockedBushProp(mats, 1.05, i * 1.7 + 4, 'forest');
      bush.position.set(Math.cos(a) * 15.8, 0, Math.sin(a) * 15.8);
      root.add(bush);
    }
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const lantern = createForestLanternPost(mats, true);
      lantern.position.set(Math.cos(a) * 13.2, 0.1, Math.sin(a) * 13.2);
      root.add(lantern);
    }

    scatterRingGrassTufts(root, mats, 14.9, 28.0, 900, 0x18483c, 0x3b8c72, 0x8de2c2);

    ambientParticles = createAmbientParticles(mats, 'spores', 90, 0xffe999, 36, 0.6, 5.6, 0.82);
    root.add(ambientParticles.points);
  } else if (theme === 'clocktower') {
    // Chapter 3 Compact Stage Diorama Arena (3-1 ~ 3-3)
    const twilightAbyss = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), mats.clay(0x2a224d, 0.94));
    twilightAbyss.rotation.x = -Math.PI / 2;
    twilightAbyss.position.y = -5.4;
    root.add(twilightAbyss);

    const puffMat = mats.wool(0xfffaf2);
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      const puff = new THREE.Mesh(new THREE.SphereGeometry(2.3 + (i % 2) * 0.5, 12, 10), puffMat);
      puff.scale.set(1.2, 0.8, 1.2);
      puff.position.set(Math.cos(a) * 18.0, -1.2, Math.sin(a) * 18.0);
      root.add(puff);
      cloudSeaPuffs.push({ mesh: puff, baseY: -1.2, phase: a * 3 });
    }

    const arena = new THREE.Mesh(new THREE.CylinderGeometry(14.8, 13.8, 1.1, 52), mats.groundMats.clocktower);
    arena.position.y = -0.45;
    arena.receiveShadow = true;
    root.add(arena);

    const goldBezel = new THREE.Mesh(new THREE.TorusGeometry(14.9, 0.34, 12, 56), mats.gold());
    goldBezel.rotation.x = Math.PI / 2;
    goldBezel.position.y = 0.16;
    root.add(goldBezel);

    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const lamp = createTreeProp(mats, 'clocktower', 1.1);
      lamp.position.set(Math.cos(a) * 14.0, 0.1, Math.sin(a) * 14.0);
      root.add(lamp);
    }

    ambientParticles = createAmbientParticles(mats, 'stardust', 120, 0xffe49c, 42, 1.0, 12.0, 0.9);
    root.add(ambientParticles.points);
  } else {
    // Chapter 1 Compact Meadow Stage Diorama Arena (1-1 ~ 1-3)
    const baseTerrain = new THREE.Mesh(new THREE.PlaneGeometry(180, 180), mats.groundMats.meadow);
    baseTerrain.rotation.x = -Math.PI / 2;
    baseTerrain.position.y = -0.06;
    baseTerrain.receiveShadow = true;
    root.add(baseTerrain);

    const arena = new THREE.Mesh(new THREE.CylinderGeometry(14.6, 15.2, 0.24, 48), mats.groundMats.plaza);
    arena.position.y = 0;
    arena.receiveShadow = true;
    root.add(arena);

    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      if (Math.cos(a) > 0.25 && Math.sin(a) > 0.25) continue;
      const t = createTreeProp(mats, 'meadow', 1.15 + (i % 3) * 0.2);
      t.position.set(Math.cos(a) * 17.5, 0, Math.sin(a) * 17.5);
      root.add(t);
    }
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      const fence = createBuntingFence(mats, 4.2);
      fence.position.set(Math.cos(a) * 15.4, 0.04, Math.sin(a) * 15.4);
      fence.rotation.y = -a + Math.PI / 2;
      root.add(fence);
    }
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.82;
      if (Math.cos(a) > 0.35 && Math.sin(a) > 0.35) continue;
      const bush = createFlockedBushProp(mats, 1.05, i * 2.1 + 1, 'meadow');
      bush.position.set(Math.cos(a) * 16.0, 0, Math.sin(a) * 16.0);
      root.add(bush);
    }

    scatterRingGrassTufts(root, mats, 15.0, 28.0, 900, 0x244f1c, 0x529233, 0xaee055);

    ambientParticles = createAmbientParticles(mats, 'spores', 75, 0xffe896, 32, 0.6, 5.5, 0.72);
    root.add(ambientParticles.points);
  }

  return {
    id: theme === 'forest' ? 'forest' : theme === 'clocktower' ? 'clocktower' : 'meadow',
    root,
    spawnPos: new THREE.Vector3(0, groundHeightAt(0, 8.6), 8.6),
    walkZones,
    obstacles,
    groundHeightAt,
    musicBox: null,
    gachaMachine: null,
    plazaDecorGroup: null,
    plazaLampLights: [],
    hotAirBalloon: null,
    bridgeBalloons: null,
    floatingPetals: [],
    portals,
    plazaFlowers,
    clouds,
    cloudSeaPuffs,
    ambientParticles,
    rainParticles: null,
    auroraBubbles: null,
    workshopGears,
    workshopJars,
    wasdDecal: null,
    stageMechanics,
  };
}

