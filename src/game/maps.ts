import * as THREE from 'three';
import { MaterialLibrary } from './materials';
import {
  addContactShadow,
  createBlacksmithCampProp,
  createBridgeBalloons,
  createBuntingFence,
  createFlowerPot,
  createForestLanternPost,
  createGachaMachineModel,
  createGlowingCandyJar,
  createHotAirBalloon,
  createMusicBoxModel,
  createPlazaDecorProp,
  createPortalArch,
  createTreeProp,
  createWorkshopGearWall,
  MusicBoxRig,
} from './models';
import { PLAZA_SLOTS } from './storyData';
import { ChapterId, PlazaDecorStyle, PlazaSlotId } from './types';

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
  mode: 'spores' | 'stardust' | 'rain' | 'bubbles';
  basePositions: Float32Array;
  phases: Float32Array;
}

export interface FloatingPetal {
  mesh: THREE.Object3D;
  baseX: number;
  baseZ: number;
  phase: number;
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
}

function createAmbientParticles(
  mats: MaterialLibrary,
  mode: 'spores' | 'stardust' | 'rain' | 'bubbles',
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

    // Rich sunlit meadow base terrain
    const baseTerrain = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), mats.groundMats.meadow);
    baseTerrain.rotation.x = -Math.PI / 2;
    baseTerrain.position.y = -0.02;
    baseTerrain.receiveShadow = true;
    root.add(baseTerrain);

    // Sparkling soda stream separating Plaza from Meadow with soft cream sandy shoreline, pebbles & drifting petals
    const streamBank = new THREE.Mesh(
      new THREE.PlaneGeometry(14.8, 96),
      mats.clay(0xecdcbe, 0.88)
    );
    streamBank.rotation.x = -Math.PI / 2;
    streamBank.rotation.z = -0.22;
    streamBank.position.set(11.5, 0.002, 2);
    streamBank.receiveShadow = true;
    root.add(streamBank);

    const stream = new THREE.Mesh(new THREE.PlaneGeometry(12.6, 95), mats.groundMats.water);
    stream.rotation.x = -Math.PI / 2;
    stream.rotation.z = -0.22;
    stream.position.set(11.5, 0.02, 2);
    stream.receiveShadow = true;
    root.add(stream);

    // Smooth rounded river pebbles tucked along both cream shorelines & shallow edges
    const pebbleGeo = new THREE.DodecahedronGeometry(0.46, 1);
    pebbleGeo.scale(1.28, 0.42, 0.96);
    const cosS = Math.cos(-0.22);
    const sinS = Math.sin(-0.22);
    for (let i = 0; i < 28; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const along = -26 + i * 2.15 + Math.sin(i * 3.7) * 0.6;
      const across = side * (5.95 + (i % 3) * 0.48 - (i % 5 === 0 ? 1.1 : 0));
      const px = 11.5 + across * cosS - along * sinS;
      const pz = 2 + across * sinS + along * cosS;
      if (Math.hypot(px - 10.5, pz - 11.2) < 3.6) continue;
      const pebble = new THREE.Mesh(
        pebbleGeo,
        mats.clay(i % 3 === 0 ? 0xd9d1c5 : i % 3 === 1 ? 0xcac2b4 : 0xe4dbce, 0.68)
      );
      const sc = 0.55 + ((i * 37) % 10) * 0.095;
      pebble.scale.setScalar(sc);
      pebble.position.set(px, 0.05, pz);
      pebble.rotation.y = i * 1.15;
      pebble.receiveShadow = true;
      pebble.castShadow = true;
      root.add(pebble);
    }

    // Floating pastel blossom petals drifting along the shallow shimmering water
    const petalDriftGeo = new THREE.SphereGeometry(0.14, 7, 5);
    petalDriftGeo.scale(1.35, 0.22, 0.85);
    const petalColors = [0xffd0df, 0xfff8ea, 0xffe49c];
    for (let i = 0; i < 20; i++) {
      const along = -22 + i * 2.4;
      const across = (((i * 73) % 100) / 100 - 0.5) * 9.2;
      const px = 11.5 + across * cosS - along * sinS;
      const pz = 2 + across * sinS + along * cosS;
      const petal = new THREE.Mesh(petalDriftGeo, mats.clay(petalColors[i % petalColors.length], 0.65));
      petal.position.set(px, 0.036, pz);
      petal.rotation.y = i * 0.9;
      root.add(petal);
      floatingPetals.push({ mesh: petal, baseX: px, baseZ: pz, phase: i * 1.17 });
    }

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

    // Cozy terracotta flower pots & flowering bushes tucked near the plaza rim
    const potCoords: Array<[number, number]> = [
      [-10.2, 5.2], [6.2, -9.8], [-3.4, -10.8], [9.8, 4.2],
      [-7.8, -8.8], [5.4, 10.6],
    ];
    potCoords.forEach(([px, pz]) => {
      const pot = createFlowerPot(mats);
      pot.position.set(px, 0.04, pz);
      root.add(pot);
    });

    const bushCoords: Array<[number, number, number]> = [
      [-12.2, 5.4, 1.15], [-9.2, -8.8, 1.0], [3.5, -12.4, 1.1],
      [-6.8, 11.4, 1.05], [13.2, -10.2, 1.2], [16.4, 19.5, 1.1],
      [-11.8, -5.2, 1.08], [1.2, -13.2, 0.95], [11.6, 5.8, 1.0],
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
    // Two gently bobbing pastel pink & sky-blue balloons tied to the plaza-side bridge corner post
    bridgeBalloons = createBridgeBalloons(mats);
    bridgeBalloons.position.set(-5.0, 0.85, -2.05);
    bridgeGroup.add(bridgeBalloons);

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

    // V1.1: Glowing Endless Dream Tower Portal ("梦境回廊") beside the Wishing Music Box
    const towerPortalMesh = createPortalArch(mats, 0xf59eff);
    towerPortalMesh.position.set(4.5, 0.12, -8.2);
    towerPortalMesh.rotation.y = -0.35;
    towerPortalMesh.scale.setScalar(0.86);
    root.add(towerPortalMesh);
    const fogWallTower = new THREE.Mesh(new THREE.SphereGeometry(2.0, 14, 12), mats.bubble(0xf5b8ff, 0.65));
    fogWallTower.position.set(4.5, 1.5, -8.2);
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
    const fogWallWorkshop = new THREE.Mesh(new THREE.SphereGeometry(2.0, 14, 12), mats.bubble(0xffe09c, 0.65));
    fogWallWorkshop.position.set(-4.5, 1.5, -8.2);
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
