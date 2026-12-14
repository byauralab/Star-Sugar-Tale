import * as THREE from 'three';
import { MaterialLibrary } from './materials';
import { EnemyType, HatId, NpcId, WeaponId } from './types';

/**
 * Composite 3-12+ part procedural diorama models across all 3 chapters:
 * - Soft matte clay / felt wool / painted wood / brushed brass
 * - Every actor & prop sits on a grounded Contact Shadow disc
 * - Ch2: Layered wooden-scale Pinecone Bear Boss, glowing amber forest lanterns, Tree-Hollow Forge Camp
 * - Ch3: Translucent cotton-candy Cloud Whale Boss with floating glowing Star-Moon Crown, emissive pink/sky-blue Resonance Crystals with Sprite halos
 */

export function addContactShadow(parent: THREE.Group, mats: MaterialLibrary, radius = 0.78) {
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2.35, radius * 2.35), mats.contactShadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.035;
  parent.add(shadow);
  return shadow;
}

export function createGlowSprite(mats: MaterialLibrary, colorHex: number, scale = 2.4, opacity = 0.72): THREE.Sprite {
  const mat = new THREE.SpriteMaterial({
    map: mats.glowSpriteTex,
    color: colorHex,
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(scale, scale, 1);
  return sprite;
}

function addCuteEyes(parent: THREE.Group, mats: MaterialLibrary, y: number, z: number, spacing = 0.19, scale = 1, sleepy = false) {
  const eyeMat = mats.candy(0x3a251c);
  const shineMat = mats.candy(0xffffff, 0xffffff, 0.35);
  const blushMat = mats.clay(0xf69ca6, 0.84);

  [-1, 1].forEach((side) => {
    if (sleepy) {
      const lid = new THREE.Mesh(new THREE.BoxGeometry(0.16 * scale, 0.045 * scale, 0.06 * scale), eyeMat);
      lid.position.set(side * spacing, y, z);
      lid.rotation.z = side * -0.15;
      parent.add(lid);
    } else {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.08 * scale, 12, 10), eyeMat);
      eye.position.set(side * spacing, y, z);
      eye.scale.set(1, 1.12, 0.68);
      parent.add(eye);

      const shine = new THREE.Mesh(new THREE.SphereGeometry(0.028 * scale, 8, 8), shineMat);
      shine.position.set(side * spacing + 0.024 * scale, y + 0.028 * scale, z + 0.048 * scale);
      parent.add(shine);
    }

    const blush = new THREE.Mesh(new THREE.SphereGeometry(0.085 * scale, 10, 8), blushMat);
    blush.scale.set(1.25, 0.62, 0.42);
    blush.position.set(side * (spacing + 0.125 * scale), y - 0.085 * scale, z - 0.02 * scale);
    parent.add(blush);
  });
}

function createStarGeometry(outerR: number, innerR: number, depth: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: depth * 0.35,
    bevelSize: depth * 0.25,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

export function createGearGeometry(outerR: number, innerR: number, teeth: number, depth: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.18;
    const a2 = a0 + step * 0.52;
    const a3 = a0 + step * 0.7;
    const pts: Array<[number, number]> = [
      [Math.cos(a0) * innerR, Math.sin(a0) * innerR],
      [Math.cos(a1) * outerR, Math.sin(a1) * outerR],
      [Math.cos(a2) * outerR, Math.sin(a2) * outerR],
      [Math.cos(a3) * innerR, Math.sin(a3) * innerR],
    ];
    pts.forEach(([x, y], idx) => {
      if (i === 0 && idx === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    });
  }
  shape.closePath();
  const hole = new THREE.Path();
  hole.absarc(0, 0, innerR * 0.38, 0, Math.PI * 2, true);
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.025,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

export interface PlayerRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  weaponAnchor: THREE.Group;
  hatAnchor: THREE.Group;
  slashArc: THREE.Mesh;
  whirlwindRing: THREE.Mesh;
  setWeapon: (weapon: WeaponId) => void;
  setHat: (hat: HatId) => void;
}

export function createPlayerRig(mats: MaterialLibrary): PlayerRig {
  const root = new THREE.Group();
  addContactShadow(root, mats, 0.82);

  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const skinMat = mats.clay(0xfce0c8, 0.8);
  const tunicMat = mats.clay(0xc7d7bc, 0.82);
  const scarfMat = mats.wool(0xe5c8a4);
  const bootMat = mats.clay(0x8e5c42, 0.78);
  const hairMat = mats.clay(0xf0dec0, 0.8);

  const legGeo = new THREE.CapsuleGeometry(0.14, 0.16, 6, 10);
  const leftLeg = new THREE.Mesh(legGeo, bootMat);
  leftLeg.position.set(-0.18, 0.22, 0);
  leftLeg.castShadow = true;
  bodyGroup.add(leftLeg);

  const rightLeg = new THREE.Mesh(legGeo, bootMat);
  rightLeg.position.set(0.18, 0.22, 0);
  rightLeg.castShadow = true;
  bodyGroup.add(rightLeg);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.44, 0.56, 16), tunicMat);
  torso.position.y = 0.6;
  torso.castShadow = true;
  bodyGroup.add(torso);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.41, 0.1, 16), mats.clay(0x8c593c, 0.76));
  belt.position.y = 0.48;
  bodyGroup.add(belt);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.11, 0.08), mats.gold());
  buckle.position.set(0, 0.48, 0.39);
  bodyGroup.add(buckle);

  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.11, 10, 18), scarfMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 0.87;
  scarf.castShadow = true;
  bodyGroup.add(scarf);

  const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.34, 0.08), mats.wool(0xd6ae84));
  scarfTail.position.set(0.22, 0.72, 0.28);
  scarfTail.rotation.z = -0.22;
  bodyGroup.add(scarfTail);

  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.22), mats.clay(0xb98259, 0.82));
  pack.position.set(0, 0.64, -0.36);
  pack.castShadow = true;
  bodyGroup.add(pack);
  const backStar = new THREE.Mesh(createStarGeometry(0.14, 0.065, 0.04), mats.gold());
  backStar.position.set(0, 0.66, -0.49);
  bodyGroup.add(backStar);

  const headGroup = new THREE.Group();
  headGroup.position.y = 1.28;
  bodyGroup.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.47, 22, 18), skinMat);
  head.scale.set(1.06, 0.96, 1.0);
  head.castShadow = true;
  headGroup.add(head);

  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.51, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.6), hairMat);
  hairCap.position.set(0, 0.05, -0.03);
  hairCap.castShadow = true;
  headGroup.add(hairCap);

  const bangOffsets: Array<[number, number, number, number]> = [
    [-0.18, 0.24, 0.41, 0.16],
    [0.02, 0.27, 0.44, 0.18],
    [0.21, 0.23, 0.4, 0.16],
    [-0.44, -0.02, 0.08, 0.2],
    [0.44, -0.02, 0.08, 0.2],
  ];
  bangOffsets.forEach(([x, y, z, r]) => {
    const tuft = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), hairMat);
    tuft.position.set(x, y, z);
    tuft.castShadow = true;
    headGroup.add(tuft);
  });

  addCuteEyes(headGroup, mats, -0.02, 0.43, 0.165, 1.0, false);

  const hatAnchor = new THREE.Group();
  hatAnchor.position.set(0, 0.49, 0);
  headGroup.add(hatAnchor);

  const armGeo = new THREE.CapsuleGeometry(0.11, 0.22, 6, 10);
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.42, 0.76, 0);
  const leftArmMesh = new THREE.Mesh(armGeo, tunicMat);
  leftArmMesh.position.y = -0.1;
  leftArmMesh.rotation.z = 0.35;
  leftArmMesh.castShadow = true;
  leftArm.add(leftArmMesh);
  bodyGroup.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.42, 0.76, 0);
  const rightArmMesh = new THREE.Mesh(armGeo, tunicMat);
  rightArmMesh.position.y = -0.1;
  rightArmMesh.rotation.z = -0.35;
  rightArmMesh.castShadow = true;
  rightArm.add(rightArmMesh);
  bodyGroup.add(rightArm);

  const weaponAnchor = new THREE.Group();
  weaponAnchor.position.set(0.1, -0.2, 0.18);
  rightArm.add(weaponAnchor);

  const slashArc = new THREE.Mesh(
    new THREE.RingGeometry(0.75, 2.35, 24, 1, -Math.PI * 0.42, Math.PI * 0.84),
    new THREE.MeshBasicMaterial({
      color: 0xffe484,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  slashArc.rotation.x = -Math.PI / 2;
  slashArc.position.y = 0.75;
  root.add(slashArc);

  const whirlwindRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.5, 0.18, 10, 32),
    new THREE.MeshBasicMaterial({
      color: 0xffa8c8,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    })
  );
  whirlwindRing.rotation.x = Math.PI / 2;
  whirlwindRing.position.y = 0.8;
  root.add(whirlwindRing);

  const buildWeaponMesh = (weapon: WeaponId) => {
    weaponAnchor.clear();
    if (weapon === 'none') return;

    if (weapon === 'spoon') {
      const woodMat = mats.woodPainted(0xc4854f);
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.068, 1.2, 10), woodMat);
      handle.position.y = 0.46;
      handle.rotation.x = Math.PI * 0.25;
      handle.castShadow = true;
      weaponAnchor.add(handle);

      const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 12), woodMat);
      bowl.scale.set(0.88, 1.28, 0.42);
      bowl.position.set(0, 0.96, 0.5);
      bowl.rotation.x = Math.PI * 0.25;
      bowl.castShadow = true;
      weaponAnchor.add(bowl);

      const innerBowl = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 10), mats.clay(0x9d6436, 0.84));
      innerBowl.scale.set(0.82, 1.12, 0.22);
      innerBowl.position.set(0, 0.98, 0.56);
      innerBowl.rotation.x = Math.PI * 0.25;
      weaponAnchor.add(innerBowl);

      const ribbon = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.03, 8, 12), mats.clay(0xee859f));
      ribbon.position.set(0, 0.42, 0.04);
      weaponAnchor.add(ribbon);
    } else if (weapon === 'lollipop') {
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.28, 10), mats.clay(0xfffaf2, 0.75));
      stick.position.y = 0.52;
      stick.rotation.x = Math.PI * 0.25;
      stick.castShadow = true;
      weaponAnchor.add(stick);

      const headCandy = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.22, 18), mats.candy(0xf6729c, 0xd83b72, 0.14));
      headCandy.rotation.z = Math.PI / 2;
      headCandy.position.set(0, 1.0, 0.52);
      headCandy.castShadow = true;
      weaponAnchor.add(headCandy);

      const swirl = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.055, 8, 18), mats.clay(0xfff9f0, 0.74));
      swirl.rotation.y = Math.PI / 2;
      swirl.position.set(0.11, 1.0, 0.52);
      weaponAnchor.add(swirl);
    } else if (weapon === 'starwand') {
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 1.38, 10), mats.gold());
      shaft.position.y = 0.58;
      shaft.rotation.x = Math.PI * 0.25;
      shaft.castShadow = true;
      weaponAnchor.add(shaft);

      const star = new THREE.Mesh(createStarGeometry(0.38, 0.17, 0.12), mats.gold());
      star.position.set(0, 1.14, 0.58);
      star.castShadow = true;
      weaponAnchor.add(star);

      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.035, 8, 22), mats.candy(0x9ee3ff, 0x56c6f5, 0.45));
      halo.position.set(0, 1.14, 0.58);
      weaponAnchor.add(halo);
    }
  };

  const buildHatMesh = (hat: HatId) => {
    hatAnchor.clear();
    if (hat === 'none') {
      const curl = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.04, 8, 12, Math.PI * 1.2), hairMat);
      curl.position.set(0, 0.04, 0);
      hatAnchor.add(curl);
      return;
    }

    if (hat === 'leaf') {
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.24, 8), mats.clay(0x5da852));
      stem.position.y = 0.1;
      hatAnchor.add(stem);

      const leafMat = mats.clay(0x7cc85a, 0.76);
      [-1, 1].forEach((side) => {
        const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 10), leafMat);
        leaf.scale.set(1.35, 0.36, 0.78);
        leaf.position.set(side * 0.17, 0.23, 0);
        leaf.rotation.z = side * 0.45;
        leaf.castShadow = true;
        hatAnchor.add(leaf);
      });
    } else if (hat === 'catears') {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.055, 8, 20, Math.PI), mats.clay(0xf39ab4));
      band.position.y = -0.18;
      hatAnchor.add(band);

      [-1, 1].forEach((side) => {
        const outer = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.32, 12), mats.wool(0xfff6ea));
        outer.position.set(side * 0.27, 0.14, 0);
        outer.rotation.z = -side * 0.3;
        outer.castShadow = true;
        hatAnchor.add(outer);

        const inner = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.2, 10), mats.clay(0xf69eb8));
        inner.position.set(side * 0.27, 0.12, 0.06);
        inner.rotation.z = -side * 0.3;
        hatAnchor.add(inner);
      });
    } else if (hat === 'crown') {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.22, 12), mats.gold());
      base.position.y = 0.1;
      base.castShadow = true;
      hatAnchor.add(base);

      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.16, 8), mats.gold());
        tip.position.set(Math.cos(a) * 0.2, 0.25, Math.sin(a) * 0.2);
        hatAnchor.add(tip);

        const gem = new THREE.Mesh(
          new THREE.SphereGeometry(0.045, 8, 8),
          mats.candy(i % 2 === 0 ? 0xf67aa4 : 0x72d8f8, i % 2 === 0 ? 0xe64d84 : 0x38bdf8, 0.35)
        );
        gem.position.set(Math.cos(a) * 0.22, 0.12, Math.sin(a) * 0.22);
        hatAnchor.add(gem);
      }
    }
  };

  buildWeaponMesh('none');
  buildHatMesh('none');

  return {
    root,
    bodyGroup,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    weaponAnchor,
    hatAnchor,
    slashArc,
    whirlwindRing,
    setWeapon: buildWeaponMesh,
    setHat: buildHatMesh,
  };
}

export function createNpcModel(kind: NpcId, mats: MaterialLibrary): THREE.Group {
  const group = new THREE.Group();
  addContactShadow(group, mats, 0.96);

  if (kind === 'bobo') {
    const woolMat = mats.wool(0xf7efe0);
    const faceMat = mats.clay(0xf3d4b8, 0.8);
    const hornMat = mats.clay(0x9a7558, 0.8);
    const hoofMat = mats.clay(0x5a4033, 0.78);

    [-0.22, 0.22].forEach((x) => {
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.26, 10), hoofMat);
      foot.position.set(x, 0.15, 0.04);
      foot.castShadow = true;
      group.add(foot);
    });

    const body = new THREE.Mesh(new THREE.SphereGeometry(0.62, 18, 16), woolMat);
    body.position.y = 0.74;
    body.scale.set(1.06, 0.95, 1.0);
    body.castShadow = true;
    group.add(body);

    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.28 + (i % 2) * 0.05, 12, 10), woolMat);
      puff.position.set(Math.cos(a) * 0.48, 0.66 + (i % 3) * 0.12, Math.sin(a) * 0.46);
      puff.castShadow = true;
      group.add(puff);
    }

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 18, 14), faceMat);
    head.position.set(0, 1.4, 0.08);
    head.castShadow = true;
    group.add(head);

    const woolCrown = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), woolMat);
    woolCrown.position.set(0, 1.72, 0.16);
    group.add(woolCrown);

    [-1, 1].forEach((side) => {
      const horn = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.075, 10, 16, Math.PI * 1.4), hornMat);
      horn.position.set(side * 0.44, 1.54, 0.04);
      horn.rotation.y = side * Math.PI * 0.42;
      horn.rotation.z = side * 0.5;
      horn.castShadow = true;
      group.add(horn);
    });

    addCuteEyes(group, mats, 1.41, 0.46, 0.155, 0.95, false);

    const frameMat = mats.clay(0x6b4735, 0.72);
    [-1, 1].forEach((side) => {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.022, 8, 18), frameMat);
      rim.position.set(side * 0.155, 1.41, 0.49);
      group.add(rim);
    });
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.024, 0.024), frameMat);
    bridge.position.set(0, 1.41, 0.49);
    group.add(bridge);

    const capGroup = new THREE.Group();
    capGroup.position.set(-0.04, 1.78, -0.02);
    capGroup.rotation.z = 0.34;
    const capColors = [0xd1c5ed, 0xfaf4e8, 0xc3b5e6, 0xfaf4e8];
    capColors.forEach((c, idx) => {
      const rBot = 0.38 - idx * 0.08;
      const rTop = Math.max(0.05, rBot - 0.08);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, 0.19, 16), mats.wool(c));
      band.position.y = idx * 0.18 + 0.08;
      band.castShadow = true;
      capGroup.add(band);
    });
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), woolMat);
    pom.position.set(0, 0.84, 0);
    capGroup.add(pom);
    group.add(capGroup);

    const caneWood = mats.woodPainted(0x8e5c3a);
    const caneShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.036, 1.05, 8), caneWood);
    caneShaft.position.set(0.68, 0.54, 0.25);
    caneShaft.rotation.z = -0.08;
    caneShaft.castShadow = true;
    group.add(caneShaft);
    const caneHook = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.042, 8, 12, Math.PI), caneWood);
    caneHook.position.set(0.78, 1.05, 0.25);
    group.add(caneHook);
  } else if (kind === 'tuantuan') {
    const furMat = mats.clay(0xe39b56, 0.82);
    const creamMat = mats.clay(0xfdf3e1, 0.82);
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.54, 16, 14), furMat);
    body.position.y = 0.66;
    body.castShadow = true;
    group.add(body);

    const apron = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.46, 0.5, 14), creamMat);
    apron.position.set(0, 0.58, 0.14);
    group.add(apron);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.44, 16, 14), furMat);
    head.position.set(0, 1.32, 0.04);
    head.castShadow = true;
    group.add(head);

    const snout = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), creamMat);
    snout.scale.set(1.2, 0.8, 0.8);
    snout.position.set(0, 1.24, 0.36);
    group.add(snout);

    [-1, 1].forEach((s) => {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.28, 10), furMat);
      ear.position.set(s * 0.28, 1.66, 0.02);
      ear.rotation.z = -s * 0.32;
      group.add(ear);
    });

    addCuteEyes(group, mats, 1.38, 0.43, 0.16, 0.95, false);

    const chefBase = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.22, 14), creamMat);
    chefBase.position.set(0, 1.8, 0.04);
    group.add(chefBase);
    const chefTop = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), creamMat);
    chefTop.position.set(0, 2.0, 0.04);
    chefTop.castShadow = true;
    group.add(chefTop);

    const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.34, 0.06, 16), mats.clay(0xc4b8ad, 0.72));
    tray.position.set(0, 0.85, 0.62);
    group.add(tray);
    const cookie = new THREE.Mesh(createStarGeometry(0.18, 0.09, 0.05), mats.clay(0xeab458, 0.76));
    cookie.rotation.x = Math.PI / 2;
    cookie.position.set(0, 0.91, 0.62);
    group.add(cookie);
  } else if (kind === 'blacksmith') {
    const bearMat = mats.wool(0x966748);
    const apronMat = mats.clay(0x6c8bb0, 0.82);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.62, 0.9, 16), bearMat);
    body.position.y = 0.6;
    body.castShadow = true;
    group.add(body);

    const apron = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.72, 0.14), apronMat);
    apron.position.set(0, 0.6, 0.5);
    group.add(apron);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.48, 16, 14), bearMat);
    head.position.set(0, 1.4, 0);
    head.castShadow = true;
    group.add(head);

    [-1, 1].forEach((s) => {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 10), bearMat);
      ear.position.set(s * 0.36, 1.76, 0);
      group.add(ear);
    });
    addCuteEyes(group, mats, 1.42, 0.44, 0.17, 1.0, false);

    // Blacksmith hammer in hand
    const hStick = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.62, 8), mats.woodPainted(0x96633c));
    hStick.position.set(0.62, 0.85, 0.25);
    hStick.rotation.x = 0.5;
    group.add(hStick);
    const hHead = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.18, 0.18), mats.clay(0x525d73, 0.72));
    hHead.position.set(0.62, 1.1, 0.38);
    group.add(hHead);
  } else {
    const furMat = mats.wool(0xfef7f4);
    const dressMat = mats.clay(0xf2b5c8, 0.8);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.5, 0.76, 16), dressMat);
    body.position.y = 0.54;
    body.castShadow = true;
    group.add(body);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 14), furMat);
    head.position.set(0, 1.26, 0);
    head.castShadow = true;
    group.add(head);

    [-1, 1].forEach((s) => {
      const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.46, 6, 10), furMat);
      ear.position.set(s * 0.2, 1.84, -0.02);
      ear.rotation.z = -s * 0.16;
      ear.castShadow = true;
      group.add(ear);

      const inner = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.34, 6, 8), mats.clay(0xf5a6bd));
      inner.position.set(s * 0.2, 1.82, 0.04);
      inner.rotation.z = -s * 0.16;
      group.add(inner);
    });
    addCuteEyes(group, mats, 1.26, 0.38, 0.15, 0.95, false);

    const spool = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.34, 12), mats.candy(0xf48cb0));
    spool.position.set(0.55, 0.8, 0.2);
    group.add(spool);
  }

  return group;
}

export function createEnemyModel(type: EnemyType, mats: MaterialLibrary): THREE.Group {
  const group = new THREE.Group();

  if (type === 'slime') {
    addContactShadow(group, mats, 0.72);
    const jellyMat = mats.candy(0x7dd8f5, 0x2699cc, 0.08);
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.62, 18, 14), jellyMat);
    body.scale.set(1.08, 0.84, 1.08);
    body.position.y = 0.52;
    body.castShadow = true;
    group.add(body);

    const innerStar = new THREE.Mesh(createStarGeometry(0.2, 0.09, 0.08), mats.gold());
    innerStar.position.y = 0.56;
    group.add(innerStar);

    const topDrop = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), jellyMat);
    topDrop.position.y = 1.05;
    group.add(topDrop);

    addCuteEyes(group, mats, 0.58, 0.58, 0.2, 1.0, false);
  } else if (type === 'mushroom') {
    addContactShadow(group, mats, 0.78);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.68, 14), mats.clay(0xfdf0d8, 0.82));
    stem.position.y = 0.38;
    stem.castShadow = true;
    group.add(stem);

    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.76, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.56),
      mats.clay(0xee859f, 0.76)
    );
    cap.position.y = 0.62;
    cap.castShadow = true;
    group.add(cap);

    const spotMat = mats.clay(0xfff7eb, 0.8);
    const spots: Array<[number, number, number]> = [
      [0.44, 1.02, 0.3],
      [-0.45, 0.98, 0.28],
      [0.05, 1.32, 0.12],
      [0.32, 1.08, -0.42],
      [-0.3, 1.04, -0.4],
    ];
    spots.forEach(([x, y, z]) => {
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), spotMat);
      s.position.set(x, y, z);
      group.add(s);
    });

    addCuteEyes(group, mats, 0.46, 0.37, 0.16, 0.95, true);
  } else if (type === 'shellbug') {
    addContactShadow(group, mats, 0.82);
    const shell = new THREE.Mesh(
      new THREE.SphereGeometry(0.68, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62),
      mats.clay(0x6bc7a4, 0.76)
    );
    shell.position.y = 0.25;
    shell.castShadow = true;
    group.add(shell);

    const ridge = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.11, 8, 18), mats.clay(0xfbf0d4, 0.8));
    ridge.rotation.x = Math.PI / 2;
    ridge.position.y = 0.25;
    group.add(ridge);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), mats.clay(0xf9dac0));
    head.position.set(0, 0.34, 0.56);
    group.add(head);

    addCuteEyes(group, mats, 0.38, 0.84, 0.13, 0.85, false);
  } else if (type === 'bat') {
    addContactShadow(group, mats, 0.56);
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 12), mats.clay(0xb494e8, 0.8));
    body.position.y = 1.25;
    body.castShadow = true;
    group.add(body);

    [-1, 1].forEach((s) => {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.08, 0.32), mats.clay(0xfce3a4, 0.78));
      wing.position.set(s * 0.58, 1.32, -0.05);
      wing.rotation.z = s * 0.22;
      wing.name = s < 0 ? 'wingL' : 'wingR';
      wing.castShadow = true;
      group.add(wing);

      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.24, 8), mats.clay(0xb494e8));
      ear.position.set(s * 0.22, 1.66, 0);
      group.add(ear);
    });
    addCuteEyes(group, mats, 1.28, 0.38, 0.14, 0.9, false);
  } else if (type === 'boss_jelly') {
    addContactShadow(group, mats, 2.1);
    const jellyMat = mats.candy(0x88ddf8, 0x36a8db, 0.14);
    const body = new THREE.Mesh(new THREE.SphereGeometry(1.65, 24, 18), jellyMat);
    body.scale.set(1.12, 0.88, 1.08);
    body.position.y = 1.42;
    body.castShadow = true;
    group.add(body);

    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), mats.bubble(0xfac8dc, 0.72));
      b.position.set(Math.cos(a) * 0.65, 2.85 + (i % 2) * 0.18, Math.sin(a) * 0.65);
      group.add(b);
    }

    const shard = new THREE.Mesh(createGearGeometry(0.55, 0.38, 8, 0.14), mats.gold());
    shard.position.set(0, 1.1, 1.62);
    shard.name = 'heldShard';
    group.add(shard);

    addCuteEyes(group, mats, 1.85, 1.54, 0.48, 2.0, true);
  } else if (type === 'boss_bear') {
    // Chapter 2 Boss: Giant Snoring Pinecone Bear with rich layered wooden pinecone scale geometry!
    addContactShadow(group, mats, 2.4);
    const furMat = mats.wool(0xb67b4f);
    const bellyMat = mats.wool(0xfcedd4);
    const scaleDark = mats.woodPainted(0x7c4c2e);
    const scaleLight = mats.woodPainted(0x9b6440);

    const torso = new THREE.Mesh(new THREE.SphereGeometry(1.58, 20, 16), furMat);
    torso.scale.set(1.08, 1.02, 0.98);
    torso.position.y = 1.55;
    torso.castShadow = true;
    group.add(torso);

    const belly = new THREE.Mesh(new THREE.SphereGeometry(1.06, 16, 14), bellyMat);
    belly.scale.set(1, 0.95, 0.45);
    belly.position.set(0, 1.4, 1.2);
    group.add(belly);

    // 3 Staggered layered rings of sculpted wooden pinecone scales wrapping back & shoulders!
    const scaleRows = [
      { y: 1.2, r: 1.52, count: 7, size: 0.48 },
      { y: 1.82, r: 1.56, count: 7, size: 0.46 },
      { y: 2.38, r: 1.32, count: 6, size: 0.42 },
    ];
    scaleRows.forEach((row, rIdx) => {
      for (let i = 0; i < row.count; i++) {
        // Wrap back arc from left flank around back to right flank
        const frac = i / (row.count - 1);
        const a = Math.PI * 0.42 + frac * Math.PI * 1.16 + (rIdx % 2) * 0.08;
        const scaleMesh = new THREE.Mesh(
          new THREE.ConeGeometry(row.size, row.size * 1.45, 5),
          (i + rIdx) % 2 === 0 ? scaleDark : scaleLight
        );
        scaleMesh.scale.set(1.15, 1.0, 0.48);
        scaleMesh.position.set(Math.sin(a) * row.r, row.y, Math.cos(a) * row.r);
        scaleMesh.lookAt(Math.sin(a) * (row.r + 3), row.y + 0.7, Math.cos(a) * (row.r + 3));
        scaleMesh.rotateX(Math.PI * 0.42);
        scaleMesh.castShadow = true;
        group.add(scaleMesh);
      }
    });

    // Cute mossy tuft & tiny sprout on its shoulder
    const mossCap = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), mats.clay(0x74c298, 0.84));
    mossCap.scale.set(1.2, 0.55, 1.0);
    mossCap.position.set(-0.92, 2.75, -0.35);
    group.add(mossCap);

    const head = new THREE.Mesh(new THREE.SphereGeometry(1.06, 18, 14), furMat);
    head.position.set(0, 3.08, 0.28);
    head.castShadow = true;
    group.add(head);

    [-1, 1].forEach((s) => {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), furMat);
      ear.position.set(s * 0.78, 3.88, 0.2);
      group.add(ear);

      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.85, 8, 12), furMat);
      arm.position.set(s * 1.56, 1.8, 0.35);
      arm.rotation.z = s * 0.35;
      arm.castShadow = true;
      group.add(arm);
    });

    addCuteEyes(group, mats, 3.14, 1.22, 0.38, 1.8, true);

    const snoreBubble = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 10), mats.bubble(0xd6f2ff, 0.65));
    snoreBubble.position.set(0.18, 2.78, 1.42);
    snoreBubble.name = 'snoreBubble';
    group.add(snoreBubble);
  } else if (type === 'boss_whale') {
    // Chapter 3 Finale Boss: Insomniac Cloud Whale sculpted from translucent cotton-candy marshmallow spheres + floating glowing Star-Moon Crown!
    addContactShadow(group, mats, 3.2);

    const cottonBlue = new THREE.MeshPhysicalMaterial({
      color: 0xaec4ff,
      roughness: 0.42,
      metalness: 0.04,
      transparent: true,
      opacity: 0.88,
      emissive: 0x4c5ca8,
      emissiveIntensity: 0.22,
    });
    const cottonPink = new THREE.MeshPhysicalMaterial({
      color: 0xf7c6e4,
      roughness: 0.46,
      metalness: 0.04,
      transparent: true,
      opacity: 0.86,
      emissive: 0x9c5582,
      emissiveIntensity: 0.18,
    });
    const cottonCream = new THREE.MeshPhysicalMaterial({
      color: 0xfff8ee,
      roughness: 0.55,
      metalness: 0.02,
      transparent: true,
      opacity: 0.9,
      emissive: 0xffe4b8,
      emissiveIntensity: 0.12,
    });

    // Multi-sphere marshmallow body cluster
    const bodyPuffs: Array<[number, number, number, number, THREE.Material]> = [
      [0, 3.1, 0.4, 1.85, cottonBlue],
      [0, 3.0, -1.15, 1.5, cottonBlue],
      [0, 3.15, -2.3, 1.05, cottonPink],
      [0, 2.42, 0.25, 1.45, cottonCream],
      [-1.0, 3.65, 0.2, 0.92, cottonCream],
      [1.0, 3.65, 0.2, 0.92, cottonCream],
      [0, 4.35, 0.55, 0.98, cottonCream],
      [-0.65, 4.15, -0.75, 0.85, cottonPink],
      [0.65, 4.15, -0.75, 0.85, cottonPink],
      [0, 3.9, -1.65, 0.78, cottonCream],
    ];
    bodyPuffs.forEach(([x, y, z, r, mat]) => {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 14), mat);
      puff.position.set(x, y, z);
      puff.castShadow = true;
      group.add(puff);
    });

    // Sweeping marshmallow side fins & split tail flukes
    [-1, 1].forEach((s) => {
      const fin = new THREE.Mesh(new THREE.SphereGeometry(0.82, 14, 10), cottonPink);
      fin.scale.set(1.65, 0.32, 0.8);
      fin.position.set(s * 2.2, 2.75, 0.55);
      fin.rotation.z = -s * 0.22;
      fin.name = s < 0 ? 'finL' : 'finR';
      group.add(fin);

      const tailLobe = new THREE.Mesh(new THREE.SphereGeometry(0.68, 12, 10), cottonBlue);
      tailLobe.scale.set(1.35, 0.3, 0.9);
      tailLobe.position.set(s * 0.72, 3.35, -3.25);
      tailLobe.rotation.y = s * 0.35;
      group.add(tailLobe);
    });

    // Floating glowing miniature Star-and-Moon Golden Crown hovering above forehead!
    const crownGroup = new THREE.Group();
    crownGroup.position.set(0, 5.55, 1.25);
    crownGroup.name = 'whaleCrown';

    const crownRing = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.075, 10, 22), mats.gold());
    crownRing.rotation.x = Math.PI / 2;
    crownGroup.add(crownRing);

    // Mini crescent moon on crown
    const moon = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.085, 8, 16, Math.PI * 1.35), mats.candy(0xffe680, 0xffcc40, 0.7));
    moon.position.set(-0.22, 0.34, 0.18);
    moon.rotation.z = 0.65;
    crownGroup.add(moon);

    // Glowing star on crown
    const starTop = new THREE.Mesh(createStarGeometry(0.28, 0.12, 0.08), mats.candy(0xfff099, 0xffd24d, 0.85));
    starTop.position.set(0.24, 0.38, 0.2);
    crownGroup.add(starTop);

    const crownGlow = createGlowSprite(mats, 0xffe082, 2.8, 0.75);
    crownGlow.position.set(0, 0.25, 0);
    crownGroup.add(crownGlow);
    group.add(crownGroup);

    // Core gear glowing softly on belly
    const coreGear = new THREE.Mesh(createGearGeometry(0.68, 0.48, 10, 0.16), mats.gold());
    coreGear.position.set(0, 2.35, 1.95);
    coreGear.name = 'heldShard';
    group.add(coreGear);

    addCuteEyes(group, mats, 3.15, 2.15, 0.82, 2.1, false);
  }

  return group;
}

export interface MusicBoxRig {
  root: THREE.Group;
  gears: THREE.Mesh[];
  windKey: THREE.Group;
  domeGlow: THREE.PointLight;
}

export function createMusicBoxModel(mats: MaterialLibrary): MusicBoxRig {
  const root = new THREE.Group();
  addContactShadow(root, mats, 3.55);

  // Cream porcelain double-stepped plinth with soft warm bevel
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(2.68, 3.0, 0.36, 36), mats.clay(0xf7ead6, 0.78));
  plinth.position.y = 0.18;
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  root.add(plinth);

  const lowerGoldRim = new THREE.Mesh(new THREE.TorusGeometry(2.68, 0.1, 12, 36), mats.gold());
  lowerGoldRim.rotation.x = Math.PI / 2;
  lowerGoldRim.position.y = 0.38;
  root.add(lowerGoldRim);

  // Embossed rose-pink & raised-gold scrollwork drum
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(2.34, 2.52, 1.32, 36), mats.musicBoxDrum());
  drum.position.y = 1.04;
  drum.castShadow = true;
  drum.receiveShadow = true;
  root.add(drum);

  // Sculpted double brushed-gold upper bezel rims
  const upperGoldRim = new THREE.Mesh(new THREE.TorusGeometry(2.38, 0.14, 14, 36), mats.gold());
  upperGoldRim.rotation.x = Math.PI / 2;
  upperGoldRim.position.y = 1.7;
  upperGoldRim.castShadow = true;
  root.add(upperGoldRim);

  const innerGoldLip = new THREE.Mesh(new THREE.TorusGeometry(2.14, 0.08, 10, 32), mats.brassDark());
  innerGoldLip.rotation.x = Math.PI / 2;
  innerGoldLip.position.y = 1.76;
  root.add(innerGoldLip);

  // Raised cream medallions with golden bezels + sculpted golden star studs around the drum
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const med = new THREE.Mesh(
      new THREE.CylinderGeometry(0.25, 0.25, 0.09, 16),
      mats.clay(0xfff7e8, 0.72)
    );
    med.rotation.z = Math.PI / 2;
    med.rotation.y = -a;
    med.position.set(Math.cos(a) * 2.43, 1.02, Math.sin(a) * 2.43);
    root.add(med);

    const frame = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.045, 8, 18), mats.gold());
    frame.rotation.y = Math.PI / 2 - a;
    frame.position.set(Math.cos(a) * 2.46, 1.02, Math.sin(a) * 2.46);
    root.add(frame);

    // Sculpted 3D golden star accent mid-way between medallions
    const sa = a + Math.PI / 8;
    const stud = new THREE.Mesh(createStarGeometry(0.14, 0.06, 0.05), mats.gold());
    stud.position.set(Math.cos(sa) * 2.46, 1.05, Math.sin(sa) * 2.46);
    stud.rotation.y = Math.PI / 2 - sa;
    root.add(stud);
  }

  // Deep recessed warm-shadow gear basin so interlocking brass gears stand out crisply through glass!
  const gearWellShadow = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 0.14, 32), mats.clay(0x6e4f34, 0.88));
  gearWellShadow.position.y = 1.66;
  gearWellShadow.receiveShadow = true;
  root.add(gearWellShadow);

  const gearPlate = new THREE.Mesh(new THREE.CylinderGeometry(1.96, 1.96, 0.06, 32), mats.brassDark());
  gearPlate.position.y = 1.74;
  gearPlate.receiveShadow = true;
  root.add(gearPlate);

  // 7 Multi-tier interlocking brushed-brass gears
  const gears: THREE.Mesh[] = [];
  const gearSpecs: Array<[number, number, number, number, number, boolean]> = [
    [0, 2.16, 0, 0.94, 14, false],
    [-0.96, 2.0, 0.6, 0.64, 10, true],
    [0.98, 2.04, 0.56, 0.68, 12, false],
    [-0.82, 1.96, -0.78, 0.56, 10, false],
    [0.82, 2.3, -0.68, 0.54, 8, true],
    [0.06, 1.92, 1.14, 0.5, 8, true],
    [-0.18, 2.44, -0.34, 0.44, 8, false],
  ];
  gearSpecs.forEach(([x, y, z, r, teeth, dark]) => {
    const g = new THREE.Mesh(createGearGeometry(r, r * 0.72, teeth, 0.18), dark ? mats.brassDark() : mats.gold());
    g.rotation.x = Math.PI / 2;
    g.position.set(x, y, z);
    g.castShadow = true;
    g.receiveShadow = true;
    root.add(g);
    gears.push(g);

    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, y - 1.65, 10), mats.brassDark());
    pin.position.set(x, 1.68 + (y - 1.65) * 0.5, z);
    root.add(pin);
  });

  // Central golden spire & softly glowing sculpted 5-point star finial
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.145, 2.28, 14), mats.gold());
  spire.position.y = 2.88;
  spire.castShadow = true;
  root.add(spire);

  const starCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.12, 16), mats.gold());
  starCollar.position.y = 3.92;
  root.add(starCollar);

  const finial = new THREE.Mesh(createStarGeometry(0.56, 0.24, 0.18), mats.starFinial());
  finial.position.y = 4.24;
  finial.castShadow = true;
  root.add(finial);

  const starGlow = createGlowSprite(mats, 0xffe48c, 1.85, 0.46);
  starGlow.position.y = 4.24;
  root.add(starGlow);

  // Refractive crystal glass dome with crisp glossy arc window highlight
  const dome = new THREE.Mesh(new THREE.SphereGeometry(2.14, 32, 22, 0, Math.PI * 2, 0, Math.PI * 0.52), mats.glassDome());
  dome.position.y = 1.74;
  dome.renderOrder = 4;
  root.add(dome);

  // Brass side wind-up handle
  const windKey = new THREE.Group();
  windKey.position.set(2.46, 1.05, 0.25);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.65, 10), mats.gold());
  shaft.rotation.z = Math.PI / 2;
  windKey.add(shaft);
  [-1, 1].forEach((s) => {
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.09, 10, 18), mats.gold());
    loop.position.set(0.45, s * 0.27, 0);
    loop.rotation.y = Math.PI / 2;
    loop.castShadow = true;
    windKey.add(loop);
  });
  root.add(windKey);

  const domeGlow = new THREE.PointLight(0xffe19c, 1.5, 15);
  domeGlow.position.set(0, 2.8, 0);
  root.add(domeGlow);

  return { root, gears, windKey, domeGlow };
}

export function createHotAirBalloon(mats: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const stripeColors = [0x9dd8ea, 0xfdf2d0, 0xf4b6c8, 0xb8e6c6];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const gore = new THREE.Mesh(new THREE.SphereGeometry(1.45, 14, 14), mats.clay(stripeColors[i % stripeColors.length], 0.8));
    gore.scale.set(0.55, 1.15, 0.55);
    gore.position.set(Math.cos(a) * 0.52, 2.5, Math.sin(a) * 0.52);
    gore.castShadow = true;
    g.add(gore);
  }
  const core = new THREE.Mesh(new THREE.SphereGeometry(1.42, 16, 14), mats.clay(0xfef6e6, 0.82));
  core.scale.set(1, 1.12, 1);
  core.position.y = 2.5;
  g.add(core);

  const topStar = new THREE.Mesh(createStarGeometry(0.36, 0.16, 0.1), mats.gold());
  topStar.position.y = 4.25;
  g.add(topStar);

  const cloudMat = mats.wool(0xfcfaf6);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const cl = new THREE.Mesh(new THREE.SphereGeometry(0.46 + (i % 2) * 0.1, 10, 8), cloudMat);
    cl.position.set(Math.cos(a) * 1.05, 1.62 + (i % 2) * 0.12, Math.sin(a) * 1.05);
    g.add(cl);
  }

  const ropeMat = mats.clay(0x9a7452, 0.84);
  [-1, 1].forEach((sx) => {
    [-1, 1].forEach((sz) => {
      const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.1, 6), ropeMat);
      rope.position.set(sx * 0.34, 0.9, sz * 0.34);
      g.add(rope);
    });
  });

  const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.42, 0.62, 12), mats.woodPainted(0xc49564));
  basket.position.y = 0.25;
  basket.castShadow = true;
  g.add(basket);

  const basketRim = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.06, 8, 16), mats.woodPainted(0xa87648));
  basketRim.rotation.x = Math.PI / 2;
  basketRim.position.y = 0.55;
  g.add(basketRim);

  return g;
}

export function createBuntingFence(mats: MaterialLibrary, length = 4.4): THREE.Group {
  const g = new THREE.Group();
  const woodMat = mats.woodPainted(0xa87549);

  const postXs = [-length * 0.48, 0, length * 0.48];
  postXs.forEach((px) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.15, 0.22), woodMat);
    post.position.set(px, 0.57, 0);
    post.castShadow = true;
    post.receiveShadow = true;
    g.add(post);

    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), mats.woodPainted(0xbf8c5e));
    cap.scale.set(1, 0.5, 1);
    cap.position.set(px, 1.16, 0);
    g.add(cap);
  });

  [0.42, 0.82].forEach((ry) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(length, 0.14, 0.09), mats.woodPainted(0xb78254));
    rail.position.set(0, ry, 0.08);
    rail.castShadow = true;
    g.add(rail);
  });

  // Sagging catenary bunting cord & pastel triangular flags between fence posts!
  const cordMat = mats.clay(0x9b7454, 0.85);
  const flagColors = [0xf4a4b8, 0x9cd8ea, 0xf9de82, 0x9de0b5, 0xf7c2d0, 0xd4b5f0];
  const spans: Array<[number, number]> = [
    [-length * 0.48, 0],
    [0, length * 0.48],
  ];
  spans.forEach(([xA, xB], sIdx) => {
    const xm = (xA + xB) * 0.5;
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(xA, 1.04, 0.15),
      new THREE.Vector3(xm, 0.58, 0.24),
      new THREE.Vector3(xB, 1.04, 0.15)
    );
    const cord = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.018, 6, false), cordMat);
    g.add(cord);

    const flagsPerSpan = 3;
    for (let f = 0; f < flagsPerSpan; f++) {
      const t = (f + 0.5) / flagsPerSpan;
      const pt = curve.getPoint(t);
      const flag = new THREE.Mesh(
        new THREE.ConeGeometry(0.16, 0.3, 3),
        mats.clay(flagColors[(sIdx * 3 + f) % flagColors.length], 0.82)
      );
      flag.rotation.x = Math.PI;
      flag.position.set(pt.x, pt.y - 0.15, pt.z);
      flag.castShadow = true;
      g.add(flag);
    }
  });

  return g;
}

/** Two cute floating pastel balloons tied on slender strings to the wooden bridge post */
export function createBridgeBalloons(mats: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const stringMat = mats.clay(0xf5e8d6, 0.82);

  const specs: Array<{ x: number; y: number; z: number; color: number; scale: number; name: string }> = [
    { x: -0.24, y: 1.55, z: 0.1, color: 0xf7a4bc, scale: 1.0, name: 'balloonPink' },
    { x: 0.26, y: 1.28, z: -0.14, color: 0x9adcf2, scale: 0.88, name: 'balloonBlue' },
  ];

  specs.forEach((sp) => {
    const bGroup = new THREE.Group();
    bGroup.name = sp.name;

    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(sp.x * 0.45, sp.y * 0.52, sp.z * 0.45),
      new THREE.Vector3(sp.x, sp.y - 0.35 * sp.scale, sp.z)
    );
    const cord = new THREE.Mesh(new THREE.TubeGeometry(curve, 8, 0.014, 5, false), stringMat);
    bGroup.add(cord);

    const body = new THREE.Mesh(new THREE.SphereGeometry(0.36 * sp.scale, 14, 12), mats.candy(sp.color));
    body.scale.set(0.95, 1.14, 0.95);
    body.position.set(sp.x, sp.y, sp.z);
    body.castShadow = true;
    bGroup.add(body);

    const knot = new THREE.Mesh(new THREE.ConeGeometry(0.06 * sp.scale, 0.09 * sp.scale, 6), mats.candy(sp.color));
    knot.position.set(sp.x, sp.y - 0.41 * sp.scale, sp.z);
    bGroup.add(knot);

    g.add(bGroup);
  });

  return g;
}

/**
 * Chapter 2: Cozy wooden stump lantern post with glowing amber glass lantern + warm PointLight (#ffaa55)
 */
export function createForestLanternPost(mats: MaterialLibrary, withLight = true): THREE.Group {
  const g = new THREE.Group();
  addContactShadow(g, mats, 0.72);

  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 2.2, 10), mats.woodPainted(0x8a5d3b));
  post.position.y = 1.1;
  post.castShadow = true;
  g.add(post);

  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.12, 0.12), mats.woodPainted(0x9a6a46));
  arm.position.set(0.32, 2.08, 0);
  arm.castShadow = true;
  g.add(arm);

  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.18, 8), mats.clay(0x524542, 0.78));
  cap.position.set(0.64, 1.92, 0);
  g.add(cap);

  const amberGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.13, 0.32, 10),
    mats.candy(0xffc978, 0xff9f38, 1.2)
  );
  amberGlass.position.set(0.64, 1.68, 0);
  g.add(amberGlass);

  const halo = createGlowSprite(mats, 0xffaa55, 2.1, 0.65);
  halo.position.set(0.64, 1.68, 0);
  g.add(halo);

  if (withLight) {
    const pt = new THREE.PointLight(0xffaa55, 2.6, 13, 1.6);
    pt.position.set(0.64, 1.75, 0);
    g.add(pt);
  }

  return g;
}

/**
 * Chapter 2: Cozy Tree-Hollow Blacksmith Forge Camp (mini stone furnace with glowing ember fire, anvil & tree-ring stump!)
 */
export function createBlacksmithCampProp(mats: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  addContactShadow(g, mats, 2.2);

  // Cozy miniature stone & clay forge hearth
  const hearthBase = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, 1.25, 12), mats.clay(0x88817a, 0.85));
  hearthBase.position.set(-1.35, 0.62, -0.8);
  hearthBase.castShadow = true;
  hearthBase.receiveShadow = true;
  g.add(hearthBase);

  const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.68, 1.45, 10), mats.clay(0x78716b, 0.85));
  chimney.position.set(-1.35, 1.85, -0.8);
  chimney.castShadow = true;
  g.add(chimney);

  // Glowing warm ember coals inside forge opening
  const embers = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 12, 10),
    mats.candy(0xffaa44, 0xff7b22, 1.5)
  );
  embers.scale.set(1.1, 0.72, 0.85);
  embers.position.set(-1.1, 0.78, -0.15);
  g.add(embers);

  const fireGlow = createGlowSprite(mats, 0xffaa55, 2.6, 0.75);
  fireGlow.position.set(-1.05, 0.92, -0.05);
  g.add(fireGlow);

  const forgeLight = new THREE.PointLight(0xffaa55, 3.4, 16, 1.5);
  forgeLight.position.set(-0.9, 1.45, 0.25);
  g.add(forgeLight);

  // Tree-ring stump pedestal + miniature iron anvil
  const stump = new THREE.Mesh(
    new THREE.CylinderGeometry(0.54, 0.62, 0.56, 14),
    [mats.woodPainted(0x8d5f3e), mats.woodRingTop(), mats.woodPainted(0x8d5f3e)]
  );
  stump.position.set(1.35, 0.28, 0.1);
  stump.castShadow = true;
  stump.receiveShadow = true;
  g.add(stump);

  const anvil = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.36, 0.44), mats.clay(0x4c5466, 0.68));
  anvil.position.set(1.35, 0.74, 0.1);
  anvil.castShadow = true;
  g.add(anvil);

  const horn = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.42, 8), mats.clay(0x4c5466, 0.68));
  horn.rotation.z = -Math.PI / 2;
  horn.position.set(1.86, 0.76, 0.1);
  g.add(horn);

  return g;
}

export function createFlowerPot(mats: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  addContactShadow(g, mats, 0.52);
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.28, 0.46, 12), mats.clay(0xc77452, 0.84));
  pot.position.y = 0.23;
  pot.castShadow = true;
  g.add(pot);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.06, 8, 16), mats.clay(0xd48361, 0.82));
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.45;
  g.add(rim);

  const bush = new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 8), mats.clay(0x6fae4c, 0.84));
  bush.scale.set(1.1, 0.65, 1.1);
  bush.position.y = 0.54;
  g.add(bush);

  const blossomColors = [0xf7b5c8, 0xfff4d4, 0xf9cad8];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const fl = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), mats.clay(blossomColors[i % blossomColors.length], 0.78));
    fl.position.set(Math.cos(a) * 0.22, 0.72 + (i % 2) * 0.07, Math.sin(a) * 0.22);
    g.add(fl);
  }
  return g;
}

// Shared vertex-colored soft matte canopy material for lush bottom-to-top foliage gradients
let _gradientFoliageMat: THREE.MeshStandardMaterial | null = null;
function getGradientFoliageMaterial(): THREE.MeshStandardMaterial {
  if (!_gradientFoliageMat) {
    _gradientFoliageMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.83,
      metalness: 0.04,
    });
  }
  return _gradientFoliageMat;
}

function createGradientCanopySphere(
  radius: number,
  bottomHex: number,
  midHex: number,
  topHex: number
): THREE.SphereGeometry {
  const geo = new THREE.SphereGeometry(radius, 14, 12);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cBot = new THREE.Color(bottomHex);
  const cMid = new THREE.Color(midHex);
  const cTop = new THREE.Color(topHex);
  const cOut = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const yNorm = THREE.MathUtils.clamp((pos.getY(i) / radius) * 0.5 + 0.5, 0, 1);
    if (yNorm < 0.5) {
      cOut.lerpColors(cBot, cMid, yNorm * 2);
    } else {
      cOut.lerpColors(cMid, cTop, (yNorm - 0.5) * 2);
    }
    colors[i * 3] = cOut.r;
    colors[i * 3 + 1] = cOut.g;
    colors[i * 3 + 2] = cOut.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geo;
}

export function createTreeProp(mats: MaterialLibrary, style: 'meadow' | 'forest' | 'clocktower', scale = 1): THREE.Group {
  const g = new THREE.Group();
  if (style === 'meadow') {
    addContactShadow(g, mats, 2.1);
    const trunkMat = mats.woodPainted(0x8e5d3b);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.56, 1.9, 12), trunkMat);
    trunk.position.y = 0.95;
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    g.add(trunk);

    // 5 Flared organic root buttresses gripping the meadow ground
    for (let r = 0; r < 5; r++) {
      const a = (r / 5) * Math.PI * 2 + 0.3;
      const root = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.24, 0.62, 8), trunkMat);
      root.position.set(Math.cos(a) * 0.48, 0.16, Math.sin(a) * 0.48);
      root.rotation.z = -Math.cos(a) * 0.68;
      root.rotation.x = Math.sin(a) * 0.68;
      root.castShadow = true;
      root.receiveShadow = true;
      g.add(root);
    }

    const foliageMat = getGradientFoliageMaterial();
    // Bottom-deep-green -> mid-vibrant-green -> top-sunlit-yellow-green gradient puffs!
    const canopyPuffs: Array<[number, number, number, number, number, number, number]> = [
      [-0.86, 2.02, 0.48, 0.86, 0x3b6e2d, 0x5c9b40, 0x8cc654],
      [0.88, 2.04, 0.42, 0.84, 0x3b6e2d, 0x5c9b40, 0x8cc654],
      [0.05, 1.98, -0.88, 0.88, 0x3b6e2d, 0x59963e, 0x88c250],
      [-0.65, 2.1, -0.58, 0.8, 0x3e732f, 0x62a244, 0x94cc58],
      [0.0, 2.4, 0.72, 0.94, 0x457d34, 0x6eb048, 0xa8d860],
      [-0.74, 2.5, -0.05, 0.86, 0x457d34, 0x6eb048, 0xa8d860],
      [0.74, 2.54, -0.22, 0.88, 0x457d34, 0x6eb048, 0xa8d860],
      [0.0, 2.98, 0.05, 1.04, 0x4f8c3a, 0x84c450, 0xc2e66a],
      [-0.38, 3.28, 0.22, 0.7, 0x5a9a40, 0x90ce56, 0xc9eb70],
      [0.36, 3.2, -0.14, 0.66, 0x5a9a40, 0x90ce56, 0xc9eb70],
    ];
    canopyPuffs.forEach(([x, y, z, r, cBot, cMid, cTop]) => {
      const p = new THREE.Mesh(createGradientCanopySphere(r, cBot, cMid, cTop), foliageMat);
      p.scale.set(1.06, 0.86, 1.06);
      p.position.set(x, y, z);
      p.castShadow = true;
      p.receiveShadow = true;
      g.add(p);
    });
  } else if (style === 'forest') {
    // Puffy tiered mint pine tree with hanging glowing amber glass lantern!
    addContactShadow(g, mats, 1.72);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.42, 1.9, 10), mats.woodPainted(0x885d45));
    trunk.position.y = 0.95;
    trunk.castShadow = true;
    g.add(trunk);

    const tiers = [
      { y: 1.85, r: 1.45, h: 1.55, c: 0x52a68c },
      { y: 2.8, r: 1.15, h: 1.4, c: 0x6ac0a4 },
      { y: 3.68, r: 0.8, h: 1.15, c: 0x8cd6bb },
    ];
    tiers.forEach((t) => {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(t.r, t.h, 14), mats.clay(t.c, 0.82));
      cone.position.y = t.y;
      cone.castShadow = true;
      cone.receiveShadow = true;
      g.add(cone);
    });

    // Hanging miniature amber glass lantern on lower branch
    const lOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 10, 8),
      mats.candy(0xffcf7a, 0xffa63d, 1.1)
    );
    lOrb.position.set(1.12, 1.38, 0.45);
    g.add(lOrb);
    const lGlow = createGlowSprite(mats, 0xffaa55, 1.5, 0.55);
    lGlow.position.set(1.12, 1.38, 0.45);
    g.add(lGlow);
  } else {
    addContactShadow(g, mats, 0.9);
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 2.8, 12), mats.clay(0xf6eeff, 0.78));
    pillar.position.y = 1.4;
    pillar.castShadow = true;
    g.add(pillar);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.06, 8, 16), mats.gold());
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 2.65;
    g.add(ring);

    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 12), mats.candy(0xffe896, 0xffcc4d, 0.85));
    orb.position.y = 3.1;
    g.add(orb);

    const halo = createGlowSprite(mats, 0xffd27d, 2.2, 0.65);
    halo.position.y = 3.1;
    g.add(halo);
  }
  g.scale.setScalar(scale);
  return g;
}

export function createBubbleBarrier(mats: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  addContactShadow(g, mats, 0.95);
  const main = new THREE.Mesh(new THREE.SphereGeometry(0.95, 18, 14), mats.bubble(0xfab2d2, 0.62));
  main.position.y = 0.95;
  g.add(main);

  const inner = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 10), mats.candy(0xffe7f3, 0xff9ec7, 0.2));
  inner.position.set(0.18, 1.12, 0.15);
  g.add(inner);

  const sideB = new THREE.Mesh(new THREE.SphereGeometry(0.48, 12, 10), mats.bubble(0x9ee6ff, 0.58));
  sideB.position.set(-0.62, 0.52, 0.32);
  g.add(sideB);
  return g;
}

export function createBounceMushroom(mats: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  addContactShadow(g, mats, 1.25);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 0.72, 14), mats.clay(0xfff5e4, 0.8));
  stem.position.y = 0.36;
  stem.castShadow = true;
  g.add(stem);

  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(1.25, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.52),
    mats.candy(0x52c2ff, 0x2699ff, 0.24)
  );
  cap.position.y = 0.65;
  cap.castShadow = true;
  g.add(cap);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.09, 8, 22), mats.candy(0xc4f0ff, 0x7dd3fc, 0.35));
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.85;
  g.add(ring);

  return g;
}

/**
 * Chapter 3: Floating Pastel Pink / Sky-Blue Emissive Resonance Crystal with Soft Additive Halo Sprite
 */
export function createResonanceCrystal(mats: MaterialLibrary, tintIndex = 0): THREE.Group {
  const g = new THREE.Group();
  addContactShadow(g, mats, 1.05);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.86, 0.35, 12), mats.gold());
  base.position.y = 0.18;
  base.castShadow = true;
  g.add(base);

  const isPink = tintIndex % 2 === 1;
  const col = isPink ? 0xffa6d4 : 0x80e6ff;
  const em = isPink ? 0xff6eb4 : 0x38d2ff;

  const crystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.75, 0),
    mats.candy(col, em, 0.85)
  );
  crystal.scale.set(0.72, 1.68, 0.72);
  crystal.position.y = 1.65;
  crystal.castShadow = true;
  crystal.name = 'crystalMesh';
  g.add(crystal);

  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.06, 8, 24), mats.gold());
  halo.rotation.x = Math.PI / 2;
  halo.position.y = 1.55;
  halo.name = 'crystalHalo';
  g.add(halo);

  const spriteGlow = createGlowSprite(mats, col, 3.4, 0.72);
  spriteGlow.position.y = 1.65;
  spriteGlow.name = 'crystalGlow';
  g.add(spriteGlow);
  return g;
}

export function createPortalArch(mats: MaterialLibrary, color: number): THREE.Group {
  const g = new THREE.Group();
  addContactShadow(g, mats, 1.8);
  const arch = new THREE.Mesh(new THREE.TorusGeometry(1.9, 0.26, 12, 24, Math.PI), mats.clay(0xf7ead6, 0.8));
  arch.position.y = 1.6;
  arch.castShadow = true;
  g.add(arch);

  [-1, 1].forEach((s) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 1.7, 12), mats.clay(0xf7ead6, 0.8));
    col.position.set(s * 1.9, 0.85, 0);
    col.castShadow = true;
    g.add(col);
  });

  const swirl = new THREE.Mesh(
    new THREE.CircleGeometry(1.68, 24),
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.38,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  swirl.position.y = 1.65;
  swirl.name = 'portalSwirl';
  g.add(swirl);

  const star = new THREE.Mesh(createStarGeometry(0.42, 0.18, 0.12), mats.gold());
  star.position.y = 3.7;
  g.add(star);
  return g;
}
