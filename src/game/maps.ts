import * as THREE from 'three';
import { MaterialLibrary } from './materials';
import {
  addContactShadow,
  createBlacksmithCampProp,
  createBuntingFence,
  createFlowerPot,
  createForestLanternPost,
  createHotAirBalloon,
  createMusicBoxModel,
  createPortalArch,
  createTreeProp,
  MusicBoxRig,
} from './models';
import { ChapterId } from './types';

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
  mode: 'spores' | 'stardust';
  basePositions: Float32Array;
  phases: Float32Array;
}

export interface BuiltChapterMap {
  id: ChapterId;
  root: THREE.Group;
  spawnPos: THREE.Vector3;
  walkZones: WalkZone[];
  obstacles: SolidObstacle[];
  groundHeightAt: (x: number, z: number) => number;
  musicBox: MusicBoxRig | null;
  hotAirBalloon: THREE.Group | null;
  portals: MapPortal[];
  plazaFlowers: THREE.Group[];
  clouds: THREE.Group[];
  cloudSeaPuffs: CloudSeaPuff[];
  ambientParticles: AmbientParticleField | null;
  wasdDecal: THREE.Mesh | null;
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

function createBlossomBush(mats: MaterialLibrary, scale = 1): THREE.Group {
  const g = new THREE.Group();
  addContactShadow(g, mats, 0.95);
  const bushMat = mats.clay(0x63a64a, 0.84);
  const spots: Array<[number, number, number, number]> = [
    [0, 0.45, 0, 0.68],
    [-0.48, 0.35, 0.2, 0.48],
    [0.5, 0.36, -0.15, 0.5],
  ];
  spots.forEach(([x, y, z, r]) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), bushMat);
    m.scale.set(1.1, 0.85, 1.1);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
  });
  const flowerColors = [0xf8c6d4, 0xfff6dc];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const fl = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), mats.clay(flowerColors[i % 2], 0.72));
    fl.position.set(Math.cos(a) * 0.48, 0.64 + (i % 2) * 0.14, Math.sin(a) * 0.42);
    g.add(fl);
  }
  g.scale.setScalar(scale);
  return g;
}

/**
 * InstancedMesh scatter of daisies, yellow buttercups, 3-leaf clovers, rounded mossy stones,
 * and cute spotted red/cream toadstool mushrooms across the sunlit meadow!
 */
function scatterMeadowFlora(root: THREE.Group, mats: MaterialLibrary, groundHeightAt: (x: number, z: number) => number) {
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();

  // Deterministic pseudo-random helper so flora layout is always lush and balanced
  const rand = (seed: number) => {
    const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  };

  const validSpot = (x: number, z: number): boolean => {
    // Keep center cobblestone plaza clear & avoid river strip
    if (Math.hypot(x, z) < 11.4) return false;
    if (Math.abs(x - (11.5 + z * 0.22)) < 4.5 && Math.hypot(x - 10.5, z - 11.2) > 4.2) return false;
    return true;
  };

  // 1. Instanced Daisies & Yellow Buttercups (160 blossoms!)
  const flowerCount = 160;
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

  // 2. Instanced Lush Clover Tufts (180 clusters)
  const cloverCount = 180;
  const cloverGeo = new THREE.SphereGeometry(0.24, 7, 5);
  cloverGeo.scale(1.2, 0.38, 1.2);
  const cloverMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.86, metalness: 0.0 });
  const clovers = new THREE.InstancedMesh(cloverGeo, cloverMat, cloverCount);
  clovers.receiveShadow = true;

  let cIdx = 0;
  for (let i = 0; i < 420 && cIdx < cloverCount; i++) {
    const x = (rand(i * 5 + 11) - 0.35) * 68;
    const z = (rand(i * 5 + 12) - 0.5) * 64;
    if (!validSpot(x, z)) continue;
    const y = groundHeightAt(x, z) + 0.02;
    const sc = 0.7 + rand(i * 5 + 13) * 0.85;
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, rand(i * 7) * Math.PI, 0);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    clovers.setMatrixAt(cIdx, dummy.matrix);
    color.setHex(i % 2 === 0 ? 0x67a844 : 0x82bf54);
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

  // 4. Instanced Cute Spotted Mushrooms (38 toadstools)
  const mushCount = 38;
  const stemGeo = new THREE.CylinderGeometry(0.11, 0.14, 0.3, 8);
  const capGeo = new THREE.SphereGeometry(0.28, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55);
  const mushStems = new THREE.InstancedMesh(stemGeo, mats.clay(0xfdf2de, 0.8), mushCount);
  const mushCaps = new THREE.InstancedMesh(capGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72 }), mushCount);
  mushCaps.castShadow = true;

  let mIdx = 0;
  for (let i = 0; i < 180 && mIdx < mushCount; i++) {
    const x = (rand(i * 11 + 51) - 0.35) * 60;
    const z = (rand(i * 11 + 52) - 0.5) * 56;
    if (!validSpot(x, z)) continue;
    const y = groundHeightAt(x, z);
    const sc = 0.7 + rand(i * 11 + 53) * 0.65;
    dummy.position.set(x, y + 0.15 * sc, z);
    dummy.rotation.set(0, rand(i) * Math.PI * 2, 0);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    mushStems.setMatrixAt(mIdx, dummy.matrix);
    dummy.position.set(x, y + 0.25 * sc, z);
    dummy.updateMatrix();
    mushCaps.setMatrixAt(mIdx, dummy.matrix);
    color.setHex(i % 3 === 0 ? 0xe87b7b : i % 3 === 1 ? 0xf29ab0 : 0xeeb97c);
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
}

function createAmbientParticles(
  mats: MaterialLibrary,
  mode: 'spores' | 'stardust',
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
  let ambientParticles: AmbientParticleField | null = null;
  let musicBox: MusicBoxRig | null = null;
  let hotAirBalloon: THREE.Group | null = null;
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

    // Rich sunlit meadow base terrain
    const baseTerrain = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), mats.groundMats.meadow);
    baseTerrain.rotation.x = -Math.PI / 2;
    baseTerrain.position.y = -0.02;
    baseTerrain.receiveShadow = true;
    root.add(baseTerrain);

    // Sparkling soda stream separating Plaza from Meadow
    const stream = new THREE.Mesh(new THREE.PlaneGeometry(13, 95), mats.groundMats.water);
    stream.rotation.x = -Math.PI / 2;
    stream.rotation.z = -0.22;
    stream.position.set(11.5, 0.015, 2);
    root.add(stream);

    // 1. Circular Plaza paved with rounded pastel pink & cream cobblestones!
    const plaza = new THREE.Mesh(new THREE.CylinderGeometry(11.4, 11.7, 0.14, 48), mats.groundMats.plaza);
    plaza.position.set(0, 0.05, 0);
    plaza.receiveShadow = true;
    root.add(plaza);
    walkZones.push({ type: 'circle', x: 0, z: 0, r: 10.8 });

    // Intricate Pastel-Pink & Gold Wishing Music Box at (0, -4.2)
    musicBox = createMusicBoxModel(mats);
    musicBox.root.position.set(0, 0.12, -4.2);
    root.add(musicBox.root);
    obstacles.push({ x: 0, z: -4.2, r: 3.0 });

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

    // Cozy terracotta flower pots & flowering bushes tucked near the plaza rim
    const potCoords: Array<[number, number]> = [
      [-10.2, 5.2], [6.2, -9.8], [-3.4, -10.8], [9.8, 4.2],
    ];
    potCoords.forEach(([px, pz]) => {
      const pot = createFlowerPot(mats);
      pot.position.set(px, 0.04, pz);
      root.add(pot);
    });

    const bushCoords: Array<[number, number, number]> = [
      [-12.2, 5.4, 1.15], [-9.2, -8.8, 1.0], [3.5, -12.4, 1.1],
      [-6.8, 11.4, 1.05], [13.2, -10.2, 1.2], [16.4, 19.5, 1.1],
    ];
    bushCoords.forEach(([bx, bz, sc]) => {
      const b = createBlossomBush(mats, sc);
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

    // 2. Frosting Wooden Bridge
    const bridgeGroup = new THREE.Group();
    bridgeGroup.position.set(10.5, 0.18, 11.2);
    bridgeGroup.rotation.y = -0.42;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.24, 4.4), mats.groundMats.wood);
    deck.receiveShadow = true;
    deck.castShadow = true;
    bridgeGroup.add(deck);
    [-1, 1].forEach((s) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.18, 0.22), mats.woodPainted(0xc48e5e));
      rail.position.set(0, 0.72, s * 2.05);
      rail.castShadow = true;
      bridgeGroup.add(rail);
      for (let p = -5; p <= 5; p += 2.5) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.85, 8), mats.woodPainted(0xa06d42));
        post.position.set(p, 0.42, s * 2.05);
        post.castShadow = true;
        bridgeGroup.add(post);
      }
    });
    root.add(bridgeGroup);
    walkZones.push({ type: 'circle', x: 6.8, z: 9.2, r: 3.6 });
    walkZones.push({ type: 'circle', x: 10.5, z: 11.2, r: 3.6 });
    walkZones.push({ type: 'circle', x: 14.5, z: 12.8, r: 3.8 });

    // 3. Meadow Entry (Trigger_Meadow_01)
    const meadowPad = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 9.2, 0.16, 28), mats.clay(0xa3d46d, 0.86));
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
      const step = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 6.2, 0.35 + sy, 22), mats.clay(0xaddb74, 0.85));
      step.position.set(sx, (0.35 + sy) * 0.5 - 0.18, sz);
      step.receiveShadow = true;
      root.add(step);
      walkZones.push({ type: 'circle', x: sx, z: sz, r: 5.5 });
    }

    // 5. Dandelion Clearing (Trigger_Clearing_03)
    const clearing = new THREE.Mesh(new THREE.CylinderGeometry(10.5, 11.4, 1.0, 32), mats.clay(0xb2df7b, 0.85));
    clearing.position.set(24, 0.28, -18);
    clearing.receiveShadow = true;
    root.add(clearing);
    walkZones.push({ type: 'circle', x: 24, z: -18, r: 10.0 });
    walkZones.push({ type: 'circle', x: 26, z: -10.5, r: 5.0 });

    // Fluffy giant dandelions ringing the boss clearing
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const dx = 24 + Math.cos(a) * 10.2;
      const dz = -18 + Math.sin(a) * 10.2;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.2, 8), mats.clay(0x69ab4c));
      stem.position.set(dx, 1.6, dz);
      root.add(stem);
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.68, 12, 10), mats.wool(0xfffaf0));
      puff.position.set(dx, 2.8, dz);
      puff.castShadow = true;
      root.add(puff);
    }

    // Portals on Plaza perimeter
    const forestPortalMesh = createPortalArch(mats, 0x62d9b2);
    forestPortalMesh.position.set(8.8, 0.12, -5.2);
    forestPortalMesh.rotation.y = -Math.PI * 0.32;
    root.add(forestPortalMesh);
    const fogWallForest = new THREE.Mesh(new THREE.SphereGeometry(2.3, 14, 12), mats.bubble(0x88e8cc, 0.68));
    fogWallForest.position.set(8.8, 1.7, -5.2);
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
    const fogWallClock = new THREE.Mesh(new THREE.SphereGeometry(2.3, 14, 12), mats.bubble(0xc8b5ff, 0.68));
    fogWallClock.position.set(-8.8, 1.7, -5.2);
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

    // Stylized rounded multi-layered Link's Awakening trees around perimeter
    const treePositions: Array<[number, number, number]> = [
      [-14.5, -9.5, 1.25], [-16.2, 0.8, 1.15], [-13.5, 11.2, 1.3], [-4.2, 15.8, 1.15],
      [2.5, -14.8, 1.25], [13.5, -13.5, 1.12], [34, -22, 1.35], [36, -8, 1.2],
      [36, 8, 1.25], [32, 22, 1.2], [18, 25, 1.3], [7.2, 22.5, 1.15],
      [-21, -18, 1.48], [12, -26, 1.4], [42, -2, 1.45], [-19, 14, 1.35],
    ];
    treePositions.forEach(([x, z, sc]) => {
      const t = createTreeProp(mats, 'meadow', sc);
      t.position.set(x, 0, z);
      t.rotation.y = (x + z) * 0.5;
      root.add(t);
    });

    // Rolling warm-green sunlit hills framing horizon
    const hillSpecs: Array<[number, number, number, number, number]> = [
      [-34, -28, 20, 7.5, 0x84bd56],
      [48, -28, 22, 9.5, 0x7cb54f],
      [48, 26, 20, 7.5, 0x8cc45c],
      [-36, 26, 20, 7.0, 0x89c159],
      [6, -44, 28, 10.5, 0x82bb54],
    ];
    hillSpecs.forEach(([x, z, r, h, c]) => {
      const hill = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 12), mats.clay(c, 0.88));
      hill.scale.set(1.2, h / r, 1.0);
      hill.position.set(x, -1.6, z);
      root.add(hill);
    });

    // InstancedMesh wildflowers, clovers, stepping stones & cute mushrooms!
    scatterMeadowFlora(root, mats, groundHeightAt);

    for (let i = 0; i < 6; i++) {
      const cl = createCloudCluster(mats, 1.2 + (i % 3) * 0.4);
      cl.position.set(-28 + i * 13, 15.5 + (i % 3) * 2.2, -26 + (i % 4) * 14);
      root.add(cl);
      clouds.push(cl);
    }

    // Subtle golden sunlit sparkles hovering around the Wishing Music Box & plaza
    ambientParticles = createAmbientParticles(mats, 'spores', 45, 0xfff0aa, 28, 0.8, 5.4, 0.65);
    root.add(ambientParticles.points);

    return {
      id: 'meadow',
      root,
      spawnPos: new THREE.Vector3(0, 0.12, 3.8),
      walkZones,
      obstacles,
      groundHeightAt,
      musicBox,
      hotAirBalloon,
      portals,
      plazaFlowers,
      clouds,
      cloudSeaPuffs,
      ambientParticles,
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
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(r, r + 0.5, 0.14, 28), mats.clay(0x9fd8c4, 0.84));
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

    // Giant Pinecone Bear's Cozy Tree Hollow Landmark
    const hollow = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 6.4, 8.8, 18), mats.woodPainted(0x885c3c));
    hollow.position.set(27, 4.2, -16);
    hollow.castShadow = true;
    hollow.receiveShadow = true;
    root.add(hollow);
    // Layered mint foliage puffs atop the hollow
    const hollowPuffs: Array<[number, number, number, number, number]> = [
      [27, 9.4, -16, 6.4, 0x5ab397],
      [23.5, 8.2, -13.5, 4.2, 0x6cc4a7],
      [30.5, 8.4, -14.2, 4.4, 0x4ca186],
      [26.8, 12.2, -16.4, 4.2, 0x7cd4b7],
    ];
    hollowPuffs.forEach(([px, py, pz, pr, pc]) => {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(pr, 14, 12), mats.clay(pc, 0.84));
      puff.position.set(px, py, pz);
      puff.castShadow = true;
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
      const cl = createCloudCluster(mats, 1.3);
      cl.position.set(-22 + i * 13, 15 + (i % 2) * 2, -20 + (i % 3) * 14);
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
      hotAirBalloon: null,
      portals,
      plazaFlowers,
      clouds,
      cloudSeaPuffs,
      ambientParticles,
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
    hotAirBalloon: null,
    portals,
    plazaFlowers,
    clouds,
    cloudSeaPuffs,
    ambientParticles,
    wasdDecal: null,
  };
}
