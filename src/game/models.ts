import * as THREE from 'three';
import { MaterialLibrary } from './materials';
import { CHROMATIC_BOSS_META, WEAPON_SKINS } from './storyData';
import {
  ChromaticBossVariant,
  EnemyType,
  FigurineId,
  HatId,
  NpcId,
  PlazaDecorStyle,
  PlazaSlotId,
  WeaponId,
  WeaponSkinId,
} from './types';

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
  shadow.visible = false;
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
  setWeapon: (weapon: WeaponId, skin?: WeaponSkinId, awakened?: boolean) => void;
  setHat: (hat: HatId) => void;
}

export function createPlayerRig(mats: MaterialLibrary): PlayerRig {
  const root = new THREE.Group();
  addContactShadow(root, mats, 0.82);

  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const skinMat = mats.clay(0xfce0c8, 0.84);
  const tunicMat = mats.clay(0xc7d7bc, 0.84);
  const scarfMat = mats.wool(0xe5c8a4);
  const bootMat = mats.clay(0x8e5c42, 0.82);
  const hairMat = mats.clay(0xf0dec0, 0.84);

  // Smooth rounded polymer-clay boots with soft ankle cuffs
  const legGeo = new THREE.CapsuleGeometry(0.145, 0.16, 8, 12);
  const cuffGeo = new THREE.TorusGeometry(0.14, 0.042, 8, 14);
  const leftLeg = new THREE.Mesh(legGeo, bootMat);
  leftLeg.position.set(-0.18, 0.22, 0);
  leftLeg.castShadow = true;
  const leftCuff = new THREE.Mesh(cuffGeo, mats.clay(0xe8d9c0, 0.84));
  leftCuff.rotation.x = Math.PI / 2;
  leftCuff.position.y = 0.12;
  leftLeg.add(leftCuff);
  bodyGroup.add(leftLeg);

  const rightLeg = new THREE.Mesh(legGeo, bootMat);
  rightLeg.position.set(0.18, 0.22, 0);
  rightLeg.castShadow = true;
  const rightCuff = new THREE.Mesh(cuffGeo, mats.clay(0xe8d9c0, 0.84));
  rightCuff.rotation.x = Math.PI / 2;
  rightCuff.position.y = 0.12;
  rightLeg.add(rightCuff);
  bodyGroup.add(rightLeg);

  // Rounded clay tunic torso with smooth skirt flare & sculpted shoulder/neck transitions
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.44, 0.56, 18), tunicMat);
  torso.position.y = 0.6;
  torso.castShadow = true;
  bodyGroup.add(torso);

  const torsoDome = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), tunicMat);
  torsoDome.scale.set(1.12, 0.72, 1.0);
  torsoDome.position.y = 0.82;
  torsoDome.castShadow = true;
  bodyGroup.add(torsoDome);

  const skirtRim = new THREE.Mesh(new THREE.TorusGeometry(0.41, 0.06, 8, 20), mats.clay(0xdae6ce, 0.84));
  skirtRim.rotation.x = Math.PI / 2;
  skirtRim.position.y = 0.34;
  bodyGroup.add(skirtRim);

  // Smooth rounded neck joint connecting torso to head seamlessly
  const neckJoint = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.18, 0.2, 12), skinMat);
  neckJoint.position.y = 0.94;
  bodyGroup.add(neckJoint);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.41, 0.1, 18), mats.clay(0x8c593c, 0.82));
  belt.position.y = 0.48;
  bodyGroup.add(belt);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.11, 0.08), mats.gold());
  buckle.position.set(0, 0.48, 0.39);
  bodyGroup.add(buckle);

  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.115, 10, 20), scarfMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 0.87;
  scarf.castShadow = true;
  bodyGroup.add(scarf);

  const scarfTail = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.22, 6, 10), mats.wool(0xd6ae84));
  scarfTail.position.set(0.22, 0.72, 0.29);
  scarfTail.rotation.z = -0.22;
  bodyGroup.add(scarfTail);

  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.22), mats.clay(0xb98259, 0.84));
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

  // Smooth shoulder spheres + soft mittens on arms (no abrupt cylinder joints)
  const armGeo = new THREE.CapsuleGeometry(0.11, 0.2, 8, 12);
  const shoulderGeo = new THREE.SphereGeometry(0.135, 12, 10);
  const handGeo = new THREE.SphereGeometry(0.105, 10, 8);

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.37, 0.77, 0);
  const leftShoulder = new THREE.Mesh(shoulderGeo, tunicMat);
  leftShoulder.castShadow = true;
  leftArm.add(leftShoulder);
  const leftArmMesh = new THREE.Mesh(armGeo, tunicMat);
  leftArmMesh.position.set(-0.04, -0.11, 0);
  leftArmMesh.rotation.z = 0.32;
  leftArmMesh.castShadow = true;
  leftArm.add(leftArmMesh);
  const leftHand = new THREE.Mesh(handGeo, skinMat);
  leftHand.position.set(-0.1, -0.24, 0.02);
  leftArm.add(leftHand);
  bodyGroup.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.37, 0.77, 0);
  const rightShoulder = new THREE.Mesh(shoulderGeo, tunicMat);
  rightShoulder.castShadow = true;
  rightArm.add(rightShoulder);
  const rightArmMesh = new THREE.Mesh(armGeo, tunicMat);
  rightArmMesh.position.set(0.04, -0.11, 0);
  rightArmMesh.rotation.z = -0.32;
  rightArmMesh.castShadow = true;
  rightArm.add(rightArmMesh);
  const rightHand = new THREE.Mesh(handGeo, skinMat);
  rightHand.position.set(0.1, -0.24, 0.04);
  rightArm.add(rightHand);
  bodyGroup.add(rightArm);

  const weaponAnchor = new THREE.Group();
  weaponAnchor.position.set(0.12, -0.22, 0.18);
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

  const buildWeaponMesh = (weapon: WeaponId, skin: WeaponSkinId = 'default', awakened = false) => {
    weaponAnchor.clear();
    if (weapon === 'none') return;

    const skinColor = WEAPON_SKINS[skin]?.colorHex ?? 0xffffff;
    const hasSkin = skin !== 'default';
    const skinEmissive = skin === 'aurora_gold' ? 0xf5c842 : skin === 'mint_crystal' ? 0x45d4a8 : skin === 'sakura' ? 0xf580ad : 0x000000;

    if (weapon === 'spoon') {
      const woodMat = awakened
        ? mats.gold()
        : hasSkin
          ? mats.candy(skinColor, skinEmissive, 0.24)
          : mats.woodPainted(0xc4854f);
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.068, 1.2, 10), woodMat);
      handle.position.y = 0.46;
      handle.rotation.x = Math.PI * 0.25;
      handle.castShadow = true;
      weaponAnchor.add(handle);

      const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.27, 14, 12), woodMat);
      bowl.scale.set(0.88, 1.28, 0.42);
      bowl.position.set(0, 0.96, 0.5);
      bowl.rotation.x = Math.PI * 0.25;
      bowl.castShadow = true;
      weaponAnchor.add(bowl);

      const innerBowl = new THREE.Mesh(
        new THREE.SphereGeometry(0.19, 12, 10),
        awakened ? mats.candy(0xfff4c2, 0xffd54f, 0.55) : mats.clay(hasSkin ? 0xfff4f8 : 0x9d6436, 0.8)
      );
      innerBowl.scale.set(0.82, 1.12, 0.22);
      innerBowl.position.set(0, 0.98, 0.56);
      innerBowl.rotation.x = Math.PI * 0.25;
      weaponAnchor.add(innerBowl);

      const ribbon = new THREE.Mesh(
        new THREE.TorusGeometry(0.095, 0.032, 8, 12),
        awakened ? mats.candy(0xffe07d, 0xffb830, 0.5) : mats.clay(0xee859f)
      );
      ribbon.position.set(0, 0.42, 0.04);
      weaponAnchor.add(ribbon);

      if (awakened) {
        const starCrest = new THREE.Mesh(createStarGeometry(0.18, 0.08, 0.05), mats.starFinial());
        starCrest.position.set(0, 1.16, 0.62);
        weaponAnchor.add(starCrest);
        const glow = createGlowSprite(mats, 0xffe07a, 1.35, 0.55);
        glow.position.set(0, 1.0, 0.54);
        weaponAnchor.add(glow);
      }
    } else if (weapon === 'lollipop') {
      const stick = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.055, 1.28, 10),
        awakened ? mats.gold() : mats.clay(0xfffaf2, 0.75)
      );
      stick.position.y = 0.52;
      stick.rotation.x = Math.PI * 0.25;
      stick.castShadow = true;
      weaponAnchor.add(stick);

      const headColor = hasSkin ? skinColor : awakened ? 0xff70b5 : 0xf6729c;
      const headEm = awakened ? 0xff4fa8 : hasSkin ? skinEmissive : 0xd83b72;
      const headCandy = new THREE.Mesh(
        new THREE.CylinderGeometry(awakened ? 0.43 : 0.38, awakened ? 0.43 : 0.38, 0.24, 18),
        mats.candy(headColor, headEm, awakened ? 0.35 : 0.16)
      );
      headCandy.rotation.z = Math.PI / 2;
      headCandy.position.set(0, 1.0, 0.52);
      headCandy.castShadow = true;
      weaponAnchor.add(headCandy);

      const swirl = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.055, 8, 18), mats.clay(0xfff9f0, 0.74));
      swirl.rotation.y = Math.PI / 2;
      swirl.position.set(0.12, 1.0, 0.52);
      weaponAnchor.add(swirl);

      if (awakened) {
        // Popping sugar crystal studs + vibrant starlight aura
        const popColors = [0x8ef0ff, 0xffe46b, 0xffa6d8, 0xa8f5b8];
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          const crystal = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.085, 0),
            mats.candy(popColors[i % popColors.length], popColors[i % popColors.length], 0.65)
          );
          crystal.position.set(0, 1.0 + Math.cos(a) * 0.42, 0.52 + Math.sin(a) * 0.42);
          weaponAnchor.add(crystal);
        }
        const glow = createGlowSprite(mats, 0xff94d2, 1.5, 0.55);
        glow.position.set(0, 1.0, 0.52);
        weaponAnchor.add(glow);
      }
    } else if (weapon === 'starwand') {
      const shaft = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.06, 1.38, 10),
        hasSkin ? mats.candy(skinColor, skinEmissive, 0.28) : mats.gold()
      );
      shaft.position.y = 0.58;
      shaft.rotation.x = Math.PI * 0.25;
      shaft.castShadow = true;
      weaponAnchor.add(shaft);

      const star = new THREE.Mesh(
        createStarGeometry(0.38, 0.17, 0.12),
        hasSkin ? mats.candy(skinColor, skinEmissive, 0.45) : mats.gold()
      );
      star.position.set(0, 1.14, 0.58);
      star.castShadow = true;
      weaponAnchor.add(star);

      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.44, 0.035, 8, 22),
        mats.candy(hasSkin ? skinColor : 0x9ee3ff, hasSkin ? skinEmissive : 0x56c6f5, 0.48)
      );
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
    } else if (hat === 'bow') {
      const bowMat = mats.candy(0xff84ad, 0xe85186, 0.16);
      const knot = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), mats.candy(0xfff2f6, 0xff9ec0, 0.12));
      knot.position.set(0, 0.11, 0.12);
      hatAnchor.add(knot);
      [-1, 1].forEach((side) => {
        const loop = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), bowMat);
        loop.scale.set(1.25, 0.75, 0.55);
        loop.position.set(side * 0.22, 0.16, 0.1);
        loop.rotation.z = -side * 0.28;
        loop.castShadow = true;
        hatAnchor.add(loop);

        const tail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.22, 0.04), bowMat);
        tail.position.set(side * 0.12, 0.0, 0.14);
        tail.rotation.z = side * 0.38;
        hatAnchor.add(tail);
      });
    } else if (hat === 'starclip') {
      const star = new THREE.Mesh(createStarGeometry(0.24, 0.11, 0.07), mats.starFinial());
      star.position.set(0.26, 0.08, 0.26);
      star.rotation.z = -0.35;
      star.rotation.y = 0.45;
      star.castShadow = true;
      hatAnchor.add(star);

      const miniStar = new THREE.Mesh(createStarGeometry(0.12, 0.055, 0.04), mats.candy(0x9ee8ff, 0x52c8ff, 0.5));
      miniStar.position.set(0.4, -0.02, 0.18);
      miniStar.rotation.y = 0.6;
      hatAnchor.add(miniStar);

      const glow = createGlowSprite(mats, 0xffe680, 1.0, 0.48);
      glow.position.set(0.26, 0.08, 0.26);
      hatAnchor.add(glow);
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
    } else if (hat === 'goldcrown') {
      // True Ending Ultimate Crown: Radiant grand golden crown + starlight halo + floating star finial
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.23, 0.28, 16), mats.starFinial());
      base.position.y = 0.13;
      base.castShadow = true;
      hatAnchor.add(base);

      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.045, 8, 20), mats.gold());
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.02;
      hatAnchor.add(rim);

      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.22, 8), mats.starFinial());
        tip.position.set(Math.cos(a) * 0.24, 0.33, Math.sin(a) * 0.24);
        hatAnchor.add(tip);

        const gem = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.055, 0),
          mats.candy(i % 2 === 0 ? 0xff7eb6 : 0x80ecff, i % 2 === 0 ? 0xff4fa0 : 0x38d8ff, 0.65)
        );
        gem.position.set(Math.cos(a) * 0.27, 0.15, Math.sin(a) * 0.27);
        hatAnchor.add(gem);
      }

      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.028, 8, 24), mats.candy(0xfff0a0, 0xffd040, 0.8));
      halo.rotation.x = Math.PI / 2;
      halo.position.y = 0.38;
      hatAnchor.add(halo);

      const topStar = new THREE.Mesh(createStarGeometry(0.16, 0.07, 0.05), mats.starFinial());
      topStar.position.y = 0.56;
      hatAnchor.add(topStar);

      const crownGlow = createGlowSprite(mats, 0xffe484, 1.55, 0.62);
      crownGlow.position.y = 0.34;
      hatAnchor.add(crownGlow);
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
    const faceMat = mats.clay(0xf3d4b8, 0.85);
    const hornMat = mats.clay(0x9a7558, 0.84);
    const hoofMat = mats.clay(0x5a4033, 0.82);

    [-0.22, 0.22].forEach((x) => {
      const foot = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.14, 6, 10), hoofMat);
      foot.position.set(x, 0.16, 0.04);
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

    // Soft sculpted wool collar + rounded mittens holding cane
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.1, 8, 18), mats.wool(0xd1c5ed));
    scarf.rotation.x = Math.PI / 2;
    scarf.position.set(0, 1.12, 0.04);
    group.add(scarf);

    [-1, 1].forEach((side) => {
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.22, 6, 10), woolMat);
      arm.position.set(side * 0.54, 0.82, 0.16);
      arm.rotation.z = side * 0.28;
      arm.rotation.x = 0.35;
      arm.castShadow = true;
      group.add(arm);
    });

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
    const furMat = mats.clay(0xe39b56, 0.85);
    const creamMat = mats.clay(0xfdf3e1, 0.85);
    // Smooth grounded paws + plump torso + neck scarf collar + rounded forearms holding cookie tray
    [-0.2, 0.2].forEach((px) => {
      const paw = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.14, 6, 10), furMat);
      paw.position.set(px, 0.17, 0.04);
      paw.castShadow = true;
      group.add(paw);
    });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.54, 18, 16), furMat);
    body.position.y = 0.66;
    body.castShadow = true;
    group.add(body);

    const apron = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.46, 0.5, 16), creamMat);
    apron.position.set(0, 0.58, 0.14);
    group.add(apron);

    const neckCollar = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.09, 8, 18), mats.clay(0xf49eb4, 0.84));
    neckCollar.rotation.x = Math.PI / 2;
    neckCollar.position.set(0, 1.02, 0.03);
    group.add(neckCollar);

    [-1, 1].forEach((side) => {
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.24, 6, 10), furMat);
      arm.position.set(side * 0.46, 0.8, 0.28);
      arm.rotation.x = Math.PI * 0.42;
      arm.rotation.z = -side * 0.24;
      arm.castShadow = true;
      group.add(arm);
    });

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.44, 18, 16), furMat);
    head.position.set(0, 1.32, 0.04);
    head.castShadow = true;
    group.add(head);

    const snout = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10), creamMat);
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

    const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.34, 0.06, 16), mats.clay(0xc4b8ad, 0.8));
    tray.position.set(0, 0.85, 0.62);
    group.add(tray);
    const cookie = new THREE.Mesh(createStarGeometry(0.18, 0.09, 0.05), mats.clay(0xeab458, 0.82));
    cookie.rotation.x = Math.PI / 2;
    cookie.position.set(0, 0.91, 0.62);
    group.add(cookie);
  } else if (kind === 'blacksmith') {
    const bearMat = mats.wool(0x966748);
    const snoutMat = mats.clay(0xdfba96, 0.85);
    const apronMat = mats.clay(0x6382a6, 0.85);
    const bootMat = mats.clay(0x52392b, 0.84);

    [-0.24, 0.24].forEach((px) => {
      const boot = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.14, 6, 10), bootMat);
      boot.position.set(px, 0.17, 0.04);
      boot.castShadow = true;
      group.add(boot);
    });

    const body = new THREE.Mesh(new THREE.SphereGeometry(0.62, 18, 16), bearMat);
    body.scale.set(1.0, 1.04, 0.94);
    body.position.y = 0.72;
    body.castShadow = true;
    group.add(body);

    const apron = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.68, 16, 1, false, -0.75, 1.5), apronMat);
    apron.position.set(0, 0.66, 0.18);
    group.add(apron);

    const neckCollar = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.09, 8, 18), mats.clay(0xc98a52, 0.84));
    neckCollar.rotation.x = Math.PI / 2;
    neckCollar.position.set(0, 1.12, 0.02);
    group.add(neckCollar);

    [-1, 1].forEach((side) => {
      const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), bearMat);
      shoulder.position.set(side * 0.56, 0.98, 0.06);
      group.add(shoulder);
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.28, 6, 10), bearMat);
      arm.position.set(side * 0.6, 0.76, 0.18);
      arm.rotation.x = side > 0 ? 0.65 : 0.25;
      arm.rotation.z = -side * 0.22;
      arm.castShadow = true;
      group.add(arm);
    });

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.48, 18, 14), bearMat);
    head.position.set(0, 1.44, 0);
    head.castShadow = true;
    group.add(head);

    const snout = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), snoutMat);
    snout.scale.set(1.25, 0.85, 0.75);
    snout.position.set(0, 1.34, 0.4);
    group.add(snout);

    [-1, 1].forEach((s) => {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 10), bearMat);
      ear.position.set(s * 0.36, 1.8, 0);
      group.add(ear);
    });
    addCuteEyes(group, mats, 1.46, 0.44, 0.17, 1.0, false);

    // Blacksmith hammer in hand
    const hStick = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.62, 8), mats.woodPainted(0x96633c));
    hStick.position.set(0.64, 0.88, 0.3);
    hStick.rotation.x = 0.5;
    hStick.castShadow = true;
    group.add(hStick);
    const hHead = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.19, 0.19), mats.clay(0x4e596e, 0.72));
    hHead.position.set(0.64, 1.13, 0.43);
    hHead.castShadow = true;
    group.add(hHead);
  } else if (kind === 'clockwork_sprite') {
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.46, 18, 16), mats.candy(0xfff2c6, 0xffd066, 0.32));
    body.position.y = 1.22;
    body.castShadow = true;
    group.add(body);

    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.45, 12), mats.candy(0xf594b8, 0xd85a8a, 0.2));
    hat.position.set(0, 1.76, 0);
    hat.rotation.z = 0.18;
    group.add(hat);

    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.035, 8, 20), mats.gold());
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 2.02;
    group.add(halo);

    [-1, 1].forEach((s) => {
      const wing = new THREE.Mesh(createGearGeometry(0.36, 0.25, 8, 0.05), mats.gold());
      wing.position.set(s * 0.56, 1.32, -0.18);
      wing.rotation.y = s * 0.35;
      group.add(wing);
    });

    const wand = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.65, 8), mats.gold());
    wand.position.set(0.48, 1.15, 0.22);
    wand.rotation.z = -0.35;
    group.add(wand);
    const wandStar = new THREE.Mesh(createStarGeometry(0.14, 0.06, 0.04), mats.starFinial());
    wandStar.position.set(0.6, 1.46, 0.22);
    group.add(wandStar);

    const glow = createGlowSprite(mats, 0xffe28a, 2.2, 0.58);
    glow.position.y = 1.3;
    group.add(glow);

    addCuteEyes(group, mats, 1.24, 0.43, 0.15, 0.95, false);
  } else {
    const furMat = mats.wool(0xfef7f4);
    const dressMat = mats.clay(0xf2b5c8, 0.84);
    const creamMat = mats.clay(0xfff7eb, 0.84);

    [-0.18, 0.18].forEach((px) => {
      const paw = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.12, 6, 10), furMat);
      paw.position.set(px, 0.14, 0.04);
      paw.castShadow = true;
      group.add(paw);
    });

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.52, 0.76, 18), dressMat);
    body.position.y = 0.56;
    body.castShadow = true;
    group.add(body);

    const skirtRim = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.06, 8, 20), creamMat);
    skirtRim.rotation.x = Math.PI / 2;
    skirtRim.position.y = 0.22;
    group.add(skirtRim);

    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.075, 8, 18), creamMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.94;
    group.add(collar);

    [-1, 1].forEach((side) => {
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.22, 6, 10), furMat);
      arm.position.set(side * 0.4, 0.74, 0.12);
      arm.rotation.z = side * 0.34;
      arm.rotation.x = side > 0 ? 0.45 : 0.2;
      arm.castShadow = true;
      group.add(arm);
    });

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 18, 14), furMat);
    head.position.set(0, 1.28, 0);
    head.castShadow = true;
    group.add(head);

    [-1, 1].forEach((s) => {
      const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.46, 6, 10), furMat);
      ear.position.set(s * 0.2, 1.86, -0.02);
      ear.rotation.z = -s * 0.16;
      ear.castShadow = true;
      group.add(ear);

      const inner = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.34, 6, 8), mats.clay(0xf5a6bd, 0.84));
      inner.position.set(s * 0.2, 1.84, 0.04);
      inner.rotation.z = -s * 0.16;
      group.add(inner);
    });
    addCuteEyes(group, mats, 1.28, 0.38, 0.15, 0.95, false);

    const spool = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.34, 12), mats.candy(0xf48cb0));
    spool.position.set(0.54, 0.8, 0.22);
    spool.castShadow = true;
    group.add(spool);
  }

  return group;
}

export function createEnemyModel(
  type: EnemyType,
  mats: MaterialLibrary,
  variant?: ChromaticBossVariant
): THREE.Group {
  const group = new THREE.Group();

  if (type === 'slime') {
    addContactShadow(group, mats, 0.74);
    // Plump glossy-translucent sky-blue teardrop jelly dome (transmission 0.75, thickness 1.2, clearcoat 1.0)
    const jellyMat = mats.jelly(0x69cef5, 0x1e8ec4, 0.08);
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.64, 24, 18), jellyMat);
    body.scale.set(1.12, 0.84, 1.12);
    body.position.y = 0.48;
    body.castShadow = true;
    body.renderOrder = 2;
    group.add(body);

    // Subtle candy specular catchlight pearl on upper crown (iconic diorama clay-jelly charm)
    const crownShine = new THREE.Mesh(
      new THREE.SphereGeometry(0.085, 8, 6),
      mats.candy(0xf5fcff, 0xffffff, 0.35)
    );
    crownShine.scale.set(1.25, 0.55, 0.85);
    crownShine.position.set(-0.22, 0.84, 0.24);
    crownShine.rotation.z = 0.45;
    group.add(crownShine);

    // Floating internal golden star & soft glowing sugar core visible inside the jelly!
    const innerCore = new THREE.Mesh(
      new THREE.SphereGeometry(0.26, 14, 12),
      mats.candy(0xbef6ff, 0x72e4ff, 0.35)
    );
    innerCore.position.set(0, 0.5, -0.04);
    group.add(innerCore);

    const innerStar = new THREE.Mesh(createStarGeometry(0.19, 0.09, 0.08), mats.starFinial());
    innerStar.position.set(0, 0.56, -0.06);
    group.add(innerStar);

    // Tiny glossy internal bubbles suspended in the jelly
    const microBubbleMat = mats.candy(0xffffff, 0xcff8ff, 0.25);
    const bOffsets: Array<[number, number, number, number]> = [
      [-0.24, 0.74, 0.1, 0.055],
      [0.28, 0.36, -0.14, 0.045],
      [-0.18, 0.32, -0.22, 0.05],
    ];
    bOffsets.forEach(([bx, by, bz, br]) => {
      const mb = new THREE.Mesh(new THREE.SphereGeometry(br, 8, 8), microBubbleMat);
      mb.position.set(bx, by, bz);
      group.add(mb);
    });

    const topDrop = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), jellyMat);
    topDrop.position.y = 1.04;
    group.add(topDrop);

    // Floating cute glossy eyes suspended just inside the translucent front jelly wall!
    addCuteEyes(group, mats, 0.56, 0.44, 0.19, 1.02, false);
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
    addContactShadow(group, mats, 2.15);
    const jellyMat = mats.jelly(0x6bd8f8, 0x2694d0, 0.12);
    const body = new THREE.Mesh(new THREE.SphereGeometry(1.65, 28, 22), jellyMat);
    body.scale.set(1.12, 0.88, 1.08);
    body.position.y = 1.42;
    body.castShadow = true;
    body.renderOrder = 2;
    group.add(body);

    // Floating translucent inner core & mini stars suspended inside Giant Jelly Boss
    const innerCore = new THREE.Mesh(
      new THREE.SphereGeometry(0.72, 16, 14),
      mats.candy(0xc8f4ff, 0x62d8ff, 0.35)
    );
    innerCore.position.set(0, 1.35, -0.15);
    group.add(innerCore);

    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 12), mats.iridescentBubble(0xfac8dc));
      b.position.set(Math.cos(a) * 0.65, 2.85 + (i % 2) * 0.18, Math.sin(a) * 0.65);
      group.add(b);
    }

    const shard = new THREE.Mesh(createGearGeometry(0.55, 0.38, 8, 0.14), mats.gold());
    shard.position.set(0, 1.15, 1.22);
    shard.name = 'heldShard';
    group.add(shard);

    addCuteEyes(group, mats, 1.85, 1.28, 0.48, 2.0, true);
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
  } else if (type === 'marshmallow_priest') {
    // Functional Mob: Marshmallow Priest (shields nearby allies)
    addContactShadow(group, mats, 0.76);
    const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.56, 0.86, 16), mats.wool(0xfff9f2));
    robe.position.y = 0.45;
    robe.castShadow = true;
    group.add(robe);

    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.4, 0.46, 16), mats.wool(0xfffdf8));
    head.position.y = 1.08;
    head.castShadow = true;
    group.add(head);

    const ribbon = new THREE.Mesh(new THREE.TorusGeometry(0.41, 0.06, 8, 18), mats.clay(0xf698b8, 0.78));
    ribbon.rotation.x = Math.PI / 2;
    ribbon.position.y = 0.85;
    group.add(ribbon);

    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.04, 8, 20), mats.starFinial());
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 1.54;
    group.add(halo);

    // Candy healing/shielding staff
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 1.35, 8), mats.gold());
    staff.position.set(0.54, 0.78, 0.16);
    staff.rotation.z = -0.14;
    group.add(staff);
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), mats.candy(0x8ae8ff, 0x45c8ff, 0.75));
    orb.position.set(0.64, 1.48, 0.16);
    group.add(orb);

    addCuteEyes(group, mats, 1.08, 0.36, 0.14, 0.9, false);
  } else if (type === 'caramel_slime') {
    // Functional Mob: Caramel Slime — Physical Translucent Amber Jelly with suspended golden sugar cube & floating eyes!
    addContactShadow(group, mats, 0.82);
    const caramelMat = mats.jelly(0xe08d30, 0x9e4b08, 0.16);
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.68, 22, 18), caramelMat);
    body.scale.set(1.16, 0.8, 1.16);
    body.position.y = 0.48;
    body.castShadow = true;
    body.renderOrder = 2;
    group.add(body);

    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.13, 8, 18), mats.jelly(0xb56418, 0x703808, 0.12));
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.14;
    collar.renderOrder = 2;
    group.add(collar);

    // Suspended golden caramel sugar cube + mini amber air bubbles inside translucent body
    const cube = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.28), mats.candy(0xffe696, 0xffbe38, 0.55));
    cube.position.set(0, 0.52, -0.02);
    cube.rotation.set(0.5, 0.6, 0.3);
    group.add(cube);

    const bubMat = mats.candy(0xfff4d4, 0xffd27a, 0.45);
    [[-0.28, 0.44, 0.12, 0.07], [0.26, 0.62, -0.1, 0.055], [0.1, 0.34, 0.24, 0.05]].forEach(([bx, by, bz, br]) => {
      const b = new THREE.Mesh(new THREE.SphereGeometry(br, 8, 6), bubMat);
      b.position.set(bx, by, bz);
      group.add(b);
    });

    // Floating internal glossy eyes visible through the translucent amber jelly
    addCuteEyes(group, mats, 0.54, 0.5, 0.2, 1.0, false);
  } else if (type === 'biscuit_shield') {
    // Functional Mob: Biscuit Shield Soldier (blocks frontal attacks, vulnerable from behind)
    addContactShadow(group, mats, 0.86);
    const waferMat = mats.clay(0xdba262, 0.82);
    const creamMat = mats.clay(0xfff5e4, 0.8);
    const chocoMat = mats.clay(0x6b412c, 0.78);

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.5, 0.78, 16), waferMat);
    body.position.y = 0.46;
    body.castShadow = true;
    group.add(body);

    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.48, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), creamMat);
    helmet.position.y = 0.82;
    helmet.castShadow = true;
    group.add(helmet);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.38, 14, 12), mats.clay(0xf5cfa0, 0.8));
    head.position.y = 0.94;
    group.add(head);

    // Prominent front-mounted Oreo/Biscuit Shield (clearly readable direction!)
    const shieldGroup = new THREE.Group();
    shieldGroup.position.set(0, 0.62, 0.66);
    shieldGroup.name = 'frontShield';
    const shieldBack = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.12, 18), chocoMat);
    shieldBack.rotation.x = Math.PI / 2;
    shieldBack.castShadow = true;
    shieldGroup.add(shieldBack);
    const shieldCream = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.14, 18), creamMat);
    shieldCream.rotation.x = Math.PI / 2;
    shieldGroup.add(shieldCream);
    const shieldFace = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.16, 18), chocoMat);
    shieldFace.rotation.x = Math.PI / 2;
    shieldGroup.add(shieldFace);
    const shieldStar = new THREE.Mesh(createStarGeometry(0.2, 0.09, 0.05), mats.gold());
    shieldStar.position.z = 0.09;
    shieldGroup.add(shieldStar);
    group.add(shieldGroup);

    // Wafer spear on right side
    const spear = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.3, 8), waferMat);
    spear.position.set(0.55, 0.72, 0.25);
    spear.rotation.x = Math.PI * 0.35;
    group.add(spear);

    addCuteEyes(group, mats, 0.96, 0.34, 0.14, 0.9, false);
  } else if (type === 'boss_crab') {
    // Chapter 4 Boss: Waffle-Cone Hermit Crab King (甜筒寄居蟹王)
    addContactShadow(group, mats, 2.55);
    const crabMat = mats.clay(0xf57356, 0.78);
    const bellyMat = mats.clay(0xffd2a8, 0.82);
    const waffleMat = mats.clay(0xdfa258, 0.82);

    // Plump crab body
    const body = new THREE.Mesh(new THREE.SphereGeometry(1.32, 20, 16), crabMat);
    body.scale.set(1.25, 0.78, 1.05);
    body.position.set(0, 0.92, 0.4);
    body.castShadow = true;
    group.add(body);

    const apron = new THREE.Mesh(new THREE.SphereGeometry(0.95, 14, 10), bellyMat);
    apron.scale.set(1.1, 0.5, 0.8);
    apron.position.set(0, 0.68, 0.92);
    group.add(apron);

    // Giant crispy Waffle-Cone Shell on back + Strawberry Cream Scoop & Cherry!
    const shellGroup = new THREE.Group();
    shellGroup.position.set(0, 1.65, -0.58);
    shellGroup.rotation.x = -0.62;
    shellGroup.name = 'waffleShell';

    const cone = new THREE.Mesh(new THREE.ConeGeometry(1.56, 3.1, 18), waffleMat);
    cone.position.y = 0.95;
    cone.castShadow = true;
    shellGroup.add(cone);

    // Waffle criss-cross gold rings
    for (let i = 0; i < 4; i++) {
      const r = 1.42 - i * 0.32;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.06, 8, 20), mats.clay(0xb97834, 0.84));
      ring.rotation.x = Math.PI / 2;
      ring.position.y = -0.2 + i * 0.62;
      shellGroup.add(ring);
    }

    // Creamy strawberry swirl cuff at cone rim + cherry finial
    const creamCuff = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.28, 10, 22), mats.wool(0xffdce8));
    creamCuff.rotation.x = Math.PI / 2;
    creamCuff.position.y = -0.52;
    shellGroup.add(creamCuff);

    const cherry = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), mats.candy(0xe83b58, 0xc82040, 0.2));
    cherry.position.set(0, 2.55, 0);
    shellGroup.add(cherry);
    group.add(shellGroup);

    // 6 Crab legs + 2 Oversized Snapping Pincers
    [-1, 1].forEach((side) => {
      for (let l = 0; l < 3; l++) {
        const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.65, 6, 8), crabMat);
        leg.position.set(side * (1.42 + l * 0.1), 0.45, 0.5 - l * 0.52);
        leg.rotation.z = side * 0.62;
        leg.castShadow = true;
        group.add(leg);
      }
      const claw = new THREE.Group();
      claw.position.set(side * 1.48, 1.05, 1.42);
      claw.name = side < 0 ? 'clawL' : 'clawR';
      const clawBase = new THREE.Mesh(new THREE.SphereGeometry(0.62, 14, 12), crabMat);
      clawBase.scale.set(1.0, 0.82, 1.25);
      clawBase.castShadow = true;
      claw.add(clawBase);
      const pincerTop = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.66, 10), mats.clay(0xff9a7a, 0.76));
      pincerTop.rotation.x = Math.PI * 0.42;
      pincerTop.position.set(-side * 0.14, 0.2, 0.68);
      claw.add(pincerTop);
      group.add(claw);

      // Cute eyestalks
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.56, 8), crabMat);
      stalk.position.set(side * 0.48, 1.56, 1.15);
      group.add(stalk);
      const eyeBall = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), mats.clay(0xfffaf2, 0.72));
      eyeBall.position.set(side * 0.48, 1.88, 1.18);
      group.add(eyeBall);
    });
    addCuteEyes(group, mats, 1.88, 1.35, 0.48, 1.35, false);
  } else if (type === 'boss_penguin') {
    // Chapter 5 Boss: Sleepy Snowball Emperor Penguin (贪睡雪球大企鹅)
    addContactShadow(group, mats, 2.45);
    const blueCoat = mats.wool(0x6c9bd2);
    const creamBelly = mats.wool(0xfffaf2);
    const beakMat = mats.clay(0xffb838, 0.75);

    const body = new THREE.Mesh(new THREE.SphereGeometry(1.58, 22, 16), blueCoat);
    body.scale.set(1.06, 1.18, 1.0);
    body.position.y = 1.72;
    body.castShadow = true;
    group.add(body);

    const belly = new THREE.Mesh(new THREE.SphereGeometry(1.24, 18, 14), creamBelly);
    belly.scale.set(1.0, 1.12, 0.52);
    belly.position.set(0, 1.62, 1.05);
    group.add(belly);

    const head = new THREE.Mesh(new THREE.SphereGeometry(1.02, 18, 14), blueCoat);
    head.position.set(0, 3.22, 0.14);
    head.castShadow = true;
    group.add(head);

    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.66, 12), beakMat);
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, 3.02, 1.24);
    beak.castShadow = true;
    group.add(beak);

    // Flapping flippers + orange webbed feet
    [-1, 1].forEach((side) => {
      const flipper = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 1.05, 8, 10), blueCoat);
      flipper.scale.set(0.55, 1.0, 1.1);
      flipper.position.set(side * 1.66, 2.02, 0.15);
      flipper.rotation.z = side * 0.42;
      flipper.name = side < 0 ? 'flipperL' : 'flipperR';
      flipper.castShadow = true;
      group.add(flipper);

      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.22, 0.85), beakMat);
      foot.position.set(side * 0.65, 0.14, 0.35);
      group.add(foot);
    });

    // Cozy pastel striped sleeping cap with fluffy pom-pom
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.88, 1.48, 14), mats.wool(0xf69ab8));
    cap.position.set(0.24, 4.32, -0.05);
    cap.rotation.z = -0.32;
    cap.castShadow = true;
    group.add(cap);
    const capBrim = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.18, 10, 20), creamBelly);
    capBrim.rotation.x = Math.PI / 2;
    capBrim.position.set(0, 3.74, 0.12);
    group.add(capBrim);
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), creamBelly);
    pom.position.set(0.52, 4.98, -0.1);
    group.add(pom);

    addCuteEyes(group, mats, 3.3, 1.06, 0.38, 1.75, true);

    // Glossy translucent Ice Armor shell (toggled off when melted by Fire Brazier or Charged Heavy!)
    const iceArmor = new THREE.Mesh(
      new THREE.IcosahedronGeometry(2.15, 1),
      new THREE.MeshPhysicalMaterial({
        color: 0xa6ecff,
        roughness: 0.14,
        metalness: 0.05,
        clearcoat: 1.0,
        transparent: true,
        opacity: 0.48,
        emissive: 0x48c6ff,
        emissiveIntensity: 0.26,
        depthWrite: false,
      })
    );
    iceArmor.position.y = 2.08;
    iceArmor.name = 'iceArmor';
    group.add(iceArmor);
  } else if (type === 'boss_knight') {
    // Chapter 6 Boss: Overclocked Clockwork Knight (过载发条骑士)
    addContactShadow(group, mats, 2.25);
    const cocoaArmor = mats.clay(0x6b422d, 0.74);
    const brassMat = mats.groundMats.brushedBrass;

    // Armored boots & torso
    [-0.55, 0.55].forEach((x) => {
      const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 0.9, 12), brassMat);
      boot.position.set(x, 0.48, 0);
      boot.castShadow = true;
      group.add(boot);
    });

    const cuirass = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 0.85, 1.55, 16), cocoaArmor);
    cuirass.position.y = 1.65;
    cuirass.castShadow = true;
    group.add(cuirass);

    const chestGear = new THREE.Mesh(createGearGeometry(0.56, 0.38, 8, 0.12), mats.gold());
    chestGear.position.set(0, 1.75, 0.98);
    chestGear.name = 'chestGear';
    group.add(chestGear);

    // Pauldrons
    [-1, 1].forEach((side) => {
      const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.58, 14, 10), brassMat);
      pauldron.position.set(side * 1.24, 2.25, 0);
      pauldron.castShadow = true;
      group.add(pauldron);
    });

    // Knight Helmet + glowing coral visor + festive plume
    const helm = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.82, 1.15, 16), brassMat);
    helm.position.y = 2.98;
    helm.castShadow = true;
    group.add(helm);
    const helmDome = new THREE.Mesh(new THREE.SphereGeometry(0.78, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), brassMat);
    helmDome.position.y = 3.5;
    group.add(helmDome);
    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.92, 0.24, 0.22),
      mats.candy(0xff6b6b, 0xff3b4d, 0.85)
    );
    visor.position.set(0, 2.98, 0.72);
    group.add(visor);
    const plume = new THREE.Mesh(new THREE.ConeGeometry(0.36, 1.1, 10), mats.wool(0xff849c));
    plume.position.set(0, 4.35, -0.15);
    plume.rotation.x = -0.35;
    group.add(plume);

    // Giant spinning golden Wind-Up Key on back
    const backKey = new THREE.Group();
    backKey.position.set(0, 1.85, -1.18);
    backKey.name = 'backKey';
    const keyShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.95, 10), mats.gold());
    keyShaft.rotation.x = Math.PI / 2;
    backKey.add(keyShaft);
    [-1, 1].forEach((s) => {
      const loop = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.11, 8, 18), mats.gold());
      loop.position.set(s * 0.44, 0, -0.45);
      backKey.add(loop);
    });
    group.add(backKey);

    // Oversized Brass Clockwork Greatsword
    const sword = new THREE.Group();
    sword.position.set(1.48, 1.62, 0.55);
    sword.name = 'knightSword';
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.85, 0.14), brassMat);
    blade.position.y = 1.25;
    blade.castShadow = true;
    sword.add(blade);
    const guard = new THREE.Mesh(createGearGeometry(0.48, 0.34, 8, 0.14), mats.gold());
    guard.position.y = -0.12;
    sword.add(guard);
    sword.rotation.x = Math.PI * 0.32;
    group.add(sword);
  } else if (type === 'boss_owl') {
    // Chapter 7 Ultimate Boss: Dream Weaver Starlight Owl (梦境编织者·星光猫头鹰)
    addContactShadow(group, mats, 3.0);
    const lavenderPlush = mats.wool(0xd8c4ff);
    const creamPlush = mats.wool(0xfffaf2);
    const goldMat = mats.starFinial();

    const body = new THREE.Mesh(new THREE.SphereGeometry(1.72, 22, 18), lavenderPlush);
    body.scale.set(1.06, 1.18, 0.96);
    body.position.y = 2.75;
    body.castShadow = true;
    group.add(body);

    const chest = new THREE.Mesh(new THREE.SphereGeometry(1.32, 18, 14), creamPlush);
    chest.scale.set(1.0, 1.12, 0.45);
    chest.position.set(0, 2.65, 1.25);
    group.add(chest);

    const musicEmblem = new THREE.Mesh(createGearGeometry(0.62, 0.44, 10, 0.14), goldMat);
    musicEmblem.position.set(0, 2.65, 1.72);
    musicEmblem.name = 'heldShard';
    group.add(musicEmblem);

    const head = new THREE.Mesh(new THREE.SphereGeometry(1.25, 20, 16), lavenderPlush);
    head.position.set(0, 4.42, 0.12);
    head.castShadow = true;
    group.add(head);

    // Golden beak & crescent moon brow crown
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.56, 10), goldMat);
    beak.rotation.x = Math.PI * 0.62;
    beak.position.set(0, 4.18, 1.38);
    group.add(beak);

    const browMoon = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.1, 8, 18, Math.PI * 1.3), goldMat);
    browMoon.position.set(0, 5.25, 0.95);
    browMoon.rotation.z = 0.85;
    group.add(browMoon);

    // Wide layered star-tipped plush wings + ear tufts
    [-1, 1].forEach((side) => {
      const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.82, 10), lavenderPlush);
      tuft.position.set(side * 0.95, 5.45, 0.1);
      tuft.rotation.z = -side * 0.35;
      group.add(tuft);

      const wing = new THREE.Group();
      wing.position.set(side * 1.78, 3.15, -0.1);
      wing.name = side < 0 ? 'owlWingL' : 'owlWingR';
      const wMain = new THREE.Mesh(new THREE.SphereGeometry(1.15, 14, 10), lavenderPlush);
      wMain.scale.set(1.75, 0.42, 0.85);
      wMain.position.set(side * 0.95, 0, 0);
      wMain.castShadow = true;
      wing.add(wMain);
      const wStar = new THREE.Mesh(createStarGeometry(0.42, 0.18, 0.1), goldMat);
      wStar.position.set(side * 2.55, 0.15, 0.1);
      wing.add(wStar);
      group.add(wing);
    });

    const aura = createGlowSprite(mats, 0xffd2f6, 7.2, 0.46);
    aura.position.y = 3.4;
    group.add(aura);

    addCuteEyes(group, mats, 4.46, 1.24, 0.48, 2.0, false);
  }

  // Apply Chromatic Boss Variant tinting + luminous aura for Dream Tower Floor 5 Bosses
  if (variant && CHROMATIC_BOSS_META[variant]) {
    const meta = CHROMATIC_BOSS_META[variant];
    const bodyTint = new THREE.Color(meta.bodyColor);
    const accentTint = new THREE.Color(meta.accentColor);
    const emissiveTint = new THREE.Color(meta.emissiveColor);
    let meshIdx = 0;

    group.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;
      if (child.material === mats.contactShadowMat) return;
      const mat = child.material;
      if (mat instanceof THREE.MeshStandardMaterial || mat instanceof THREE.MeshPhysicalMaterial) {
        // Keep dark eyes & white eye shines crisp
        const hex = mat.color.getHex();
        if (hex === 0x3a251c || hex === 0xffffff || hex === 0xf69ca6) return;
        const cloned = mat.clone();
        cloned.color.lerp(meshIdx % 3 === 0 ? bodyTint : accentTint, 0.72);
        cloned.emissive.copy(emissiveTint);
        cloned.emissiveIntensity = Math.max(cloned.emissiveIntensity, 0.28);
        child.material = cloned;
        meshIdx++;
      }
    });

    const aura = createGlowSprite(mats, meta.emissiveColor, type === 'boss_whale' ? 6.4 : 4.8, 0.48);
    aura.position.y = type === 'boss_whale' ? 3.2 : 1.9;
    group.add(aura);
  }

  // Universal reusable Shield Bubble (from Marshmallow Priest) & Spinning Stun Stars (from Stagger Break)
  const isBossScale = type.startsWith('boss_');
  const shieldR = isBossScale ? 2.5 : 1.08;
  const shieldY = isBossScale ? 2.1 : 0.85;
  const shieldBubble = new THREE.Mesh(
    new THREE.SphereGeometry(shieldR, 18, 14),
    new THREE.MeshPhysicalMaterial({
      color: 0x9ceeff,
      roughness: 0.14,
      metalness: 0.05,
      transparent: true,
      opacity: 0.34,
      emissive: 0x62d8ff,
      emissiveIntensity: 0.35,
      depthWrite: false,
    })
  );
  shieldBubble.position.y = shieldY;
  shieldBubble.name = 'shieldBubble';
  shieldBubble.visible = false;
  group.add(shieldBubble);

  const stunStars = new THREE.Group();
  stunStars.position.y = isBossScale ? 4.6 : 1.75;
  stunStars.name = 'stunStars';
  stunStars.visible = false;
  const starRadius = isBossScale ? 1.25 : 0.52;
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const s = new THREE.Mesh(createStarGeometry(isBossScale ? 0.32 : 0.18, isBossScale ? 0.14 : 0.08, 0.06), mats.starFinial());
    s.position.set(Math.cos(a) * starRadius, 0, Math.sin(a) * starRadius);
    stunStars.add(s);
  }
  group.add(stunStars);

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
  const plinthBot = new THREE.Mesh(new THREE.CylinderGeometry(2.86, 3.06, 0.22, 40), mats.clay(0xf5e7cc, 0.8));
  plinthBot.position.y = 0.11;
  plinthBot.receiveShadow = true;
  plinthBot.castShadow = true;
  root.add(plinthBot);

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(2.64, 2.82, 0.24, 40), mats.clay(0xf8edd6, 0.78));
  plinth.position.y = 0.32;
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  root.add(plinth);

  const lowerGoldRim = new THREE.Mesh(new THREE.TorusGeometry(2.64, 0.105, 12, 40), mats.gold());
  lowerGoldRim.rotation.x = Math.PI / 2;
  lowerGoldRim.position.y = 0.45;
  root.add(lowerGoldRim);

  // Embossed ivory-cream porcelain & raised antique-gold scrollwork drum
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(2.34, 2.54, 1.32, 40), mats.musicBoxDrum());
  drum.position.y = 1.1;
  drum.castShadow = true;
  drum.receiveShadow = true;
  root.add(drum);

  // Sculpted double brushed-gold upper bezel rims + beaded pearl collar!
  const upperGoldRim = new THREE.Mesh(new THREE.TorusGeometry(2.38, 0.14, 14, 40), mats.gold());
  upperGoldRim.rotation.x = Math.PI / 2;
  upperGoldRim.position.y = 1.76;
  upperGoldRim.castShadow = true;
  root.add(upperGoldRim);

  const innerGoldLip = new THREE.Mesh(new THREE.TorusGeometry(2.14, 0.085, 10, 36), mats.brassDark());
  innerGoldLip.rotation.x = Math.PI / 2;
  innerGoldLip.position.y = 1.82;
  root.add(innerGoldLip);

  // 24 tiny sculpted golden beads circling the upper crown rim
  const beadGeo = new THREE.SphereGeometry(0.062, 8, 6);
  const goldMat = mats.gold();
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const bead = new THREE.Mesh(beadGeo, goldMat);
    bead.position.set(Math.cos(a) * 2.48, 1.63, Math.sin(a) * 2.48);
    root.add(bead);
  }

  // Raised cream-gold O medallions + golden star reliefs around the drum (matching reference!)
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const med = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 0.09, 16),
      mats.clay(0xfff7e6, 0.76)
    );
    med.rotation.z = Math.PI / 2;
    med.rotation.y = -a;
    med.position.set(Math.cos(a) * 2.45, 1.08, Math.sin(a) * 2.45);
    root.add(med);

    const frame = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.048, 8, 18), goldMat);
    frame.rotation.y = Math.PI / 2 - a;
    frame.position.set(Math.cos(a) * 2.48, 1.08, Math.sin(a) * 2.48);
    root.add(frame);

    const sa = a + Math.PI / 8;
    const stud = new THREE.Mesh(createStarGeometry(0.16, 0.07, 0.055), goldMat);
    stud.position.set(Math.cos(sa) * 2.48, 1.1, Math.sin(sa) * 2.48);
    stud.rotation.y = Math.PI / 2 - sa;
    root.add(stud);
  }

  // Deep recessed warm-walnut gear basin so thick golden gears gleam crisply under the glass bell dome!
  const gearWellShadow = new THREE.Mesh(new THREE.CylinderGeometry(2.12, 2.12, 0.14, 36), mats.woodPainted(0x7c5738));
  gearWellShadow.position.y = 1.72;
  gearWellShadow.receiveShadow = true;
  root.add(gearWellShadow);

  const gearPlate = new THREE.Mesh(new THREE.CylinderGeometry(1.96, 1.96, 0.06, 36), mats.clay(0xd8b27c, 0.78));
  gearPlate.position.y = 1.8;
  gearPlate.receiveShadow = true;
  root.add(gearPlate);

  // 9 Multi-tier interlocking thick brushed-brass gears packed richly inside the glass dome
  const gears: THREE.Mesh[] = [];
  const gearSpecs: Array<[number, number, number, number, number, boolean]> = [
    [0, 2.24, 0, 0.96, 14, false],
    [-0.98, 2.08, 0.62, 0.66, 10, true],
    [1.0, 2.12, 0.56, 0.7, 12, false],
    [-0.86, 2.02, -0.78, 0.58, 10, false],
    [0.84, 2.38, -0.68, 0.56, 8, true],
    [0.06, 1.98, 1.16, 0.52, 8, true],
    [-0.22, 2.52, -0.34, 0.46, 8, false],
    [0.54, 2.66, 0.42, 0.42, 8, false],
    [-0.78, 2.46, 0.08, 0.44, 8, true],
  ];
  gearSpecs.forEach(([x, y, z, r, teeth, dark]) => {
    const g = new THREE.Mesh(createGearGeometry(r, r * 0.7, teeth, 0.22), dark ? mats.brassDark() : goldMat);
    g.rotation.x = Math.PI / 2;
    g.position.set(x, y, z);
    g.castShadow = true;
    g.receiveShadow = true;
    root.add(g);
    gears.push(g);

    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, y - 1.72, 10), mats.brassDark());
    pin.position.set(x, 1.74 + (y - 1.72) * 0.5, z);
    root.add(pin);
  });

  // Central golden spire & softly glowing sculpted 5-point star finial
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.145, 2.22, 14), goldMat);
  spire.position.y = 2.94;
  spire.castShadow = true;
  root.add(spire);

  const starCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.19, 0.12, 16), goldMat);
  starCollar.position.y = 3.98;
  root.add(starCollar);

  const finial = new THREE.Mesh(createStarGeometry(0.56, 0.24, 0.18), mats.starFinial());
  finial.position.y = 4.3;
  finial.castShadow = true;
  root.add(finial);

  const starGlow = createGlowSprite(mats, 0xffe48c, 1.85, 0.44);
  starGlow.position.y = 4.3;
  root.add(starGlow);

  // Bell-profile crystal-clear glass dome (tall vertical skirt + rounded hemisphere top)
  const domeSkirt = new THREE.Mesh(new THREE.CylinderGeometry(2.14, 2.14, 0.65, 36, 1, true), mats.glassDome());
  domeSkirt.position.y = 2.14;
  domeSkirt.renderOrder = 4;
  root.add(domeSkirt);

  const dome = new THREE.Mesh(new THREE.SphereGeometry(2.14, 36, 22, 0, Math.PI * 2, 0, Math.PI * 0.5), mats.glassDome());
  dome.position.y = 2.46;
  dome.renderOrder = 4;
  root.add(dome);

  // Prominent antique-gold figure-8 side wind-up handle (matching reference silhouette!)
  const windKey = new THREE.Group();
  windKey.position.set(2.5, 1.12, 0.25);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.68, 12), goldMat);
  shaft.rotation.z = Math.PI / 2;
  windKey.add(shaft);
  [-1, 1].forEach((s) => {
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.1, 10, 20), goldMat);
    loop.position.set(0.48, s * 0.31, 0);
    loop.rotation.y = Math.PI / 2;
    loop.castShadow = true;
    windKey.add(loop);
  });
  root.add(windKey);

  const domeGlow = new THREE.PointLight(0xffe19c, 1.65, 15);
  domeGlow.position.set(0, 2.9, 0);
  root.add(domeGlow);

  return { root, gears, windKey, domeGlow };
}

export function createHotAirBalloon(mats: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const stripeColors = [0xf2a8bc, 0xfdf2d4, 0x9dd8ea, 0xf6c2ce];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const gore = new THREE.Mesh(new THREE.SphereGeometry(1.45, 14, 14), mats.clay(stripeColors[i % stripeColors.length], 0.82));
    gore.scale.set(0.55, 1.15, 0.55);
    gore.position.set(Math.cos(a) * 0.52, 2.55, Math.sin(a) * 0.52);
    gore.castShadow = true;
    g.add(gore);
  }
  const core = new THREE.Mesh(new THREE.SphereGeometry(1.42, 16, 14), mats.clay(0xfef6e6, 0.82));
  core.scale.set(1, 1.12, 1);
  core.position.y = 2.55;
  g.add(core);

  const topStar = new THREE.Mesh(createStarGeometry(0.36, 0.16, 0.1), mats.gold());
  topStar.position.y = 4.3;
  g.add(topStar);

  const ropeMat = mats.clay(0xa47b52, 0.86);
  [-1, 1].forEach((sx) => {
    [-1, 1].forEach((sz) => {
      const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 1.25, 6), ropeMat);
      rope.position.set(sx * 0.42, 1.05, sz * 0.42);
      rope.rotation.z = sx * 0.14;
      rope.rotation.x = -sz * 0.14;
      g.add(rope);
    });
  });

  // Woven rattan wicker basket with braided rim & dark woven interior
  const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.46, 0.72, 16), mats.wicker());
  basket.position.y = 0.34;
  basket.castShadow = true;
  basket.receiveShadow = true;
  g.add(basket);

  const basketInner = new THREE.Mesh(new THREE.CylinderGeometry(0.49, 0.42, 0.12, 14), mats.clay(0x5a3c24, 0.9));
  basketInner.position.y = 0.65;
  g.add(basketInner);

  const basketRim = new THREE.Mesh(new THREE.TorusGeometry(0.57, 0.07, 8, 20), mats.woodPainted(0x9a683c));
  basketRim.rotation.x = Math.PI / 2;
  basketRim.position.y = 0.7;
  basketRim.castShadow = true;
  g.add(basketRim);

  const basketBase = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.055, 8, 18), mats.woodPainted(0x885830));
  basketBase.rotation.x = Math.PI / 2;
  basketBase.position.y = 0.02;
  g.add(basketBase);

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

/**
 * 3D-noise vertex-displaced flocked foliage cluster geometry (replaces smooth spheres!)
 * Writes rich top-to-bottom vertex color gradient (sunlit yellow-green crown -> shaded deep forest underside).
 */
export function createFlockedFoliageGeometry(
  radius: number,
  bottomHex: number,
  midHex: number,
  topHex: number,
  seed = 1.0,
  detail = 2
): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(radius, detail);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cBot = new THREE.Color(bottomHex);
  const cMid = new THREE.Color(midHex);
  const cTop = new THREE.Color(topHex);
  const cOut = new THREE.Color();
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const dir = v.clone().normalize();
    // Deterministic 3D multi-octave organic lumpy flocking displacement
    const n1 = Math.sin(dir.x * 4.3 + seed * 1.7) * Math.cos(dir.y * 4.7 - seed) * Math.sin(dir.z * 4.1 + seed * 0.6);
    const n2 = Math.sin(dir.x * 8.9 - dir.z * 7.5 + seed * 2.3) * Math.cos(dir.y * 9.2 + seed * 1.1);
    const lump = 1.0 + n1 * 0.145 + n2 * 0.055;
    v.multiplyScalar(lump);
    pos.setXYZ(i, v.x, v.y, v.z);

    // Rich top-lit / dark-crevice bottom gradient modulated slightly by local lump height (cavity AO!)
    const yNorm = THREE.MathUtils.clamp((dir.y * 0.5 + 0.5) + (lump - 1.0) * 0.65, 0, 1);
    if (yNorm < 0.52) {
      cOut.lerpColors(cBot, cMid, yNorm / 0.52);
    } else {
      cOut.lerpColors(cMid, cTop, (yNorm - 0.52) / 0.48);
    }
    colors[i * 3] = cOut.r;
    colors[i * 3 + 1] = cOut.g;
    colors[i * 3 + 2] = cOut.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Miniature flocked lumpy blossom bush with deep forest underside -> bright sunlit leaf tips.
 */
export function createFlockedBushProp(
  mats: MaterialLibrary,
  scale = 1,
  seed = 1,
  palette: 'meadow' | 'forest' | 'snow' = 'meadow'
): THREE.Group {
  const g = new THREE.Group();
  addContactShadow(g, mats, 1.02);
  const foliageMat = mats.foliage();
  const [cBot, cMid, cTop] =
    palette === 'forest'
      ? [0x1c4a3d, 0x3b866d, 0x7fd2b3]
      : palette === 'snow'
        ? [0x26544a, 0x4b8779, 0xe8f4fb]
        : [0x264e1e, 0x4b8732, 0x8bc64a];

  const clusters: Array<[number, number, number, number, number]> = [
    [0, 0.46, 0, 0.72, seed],
    [-0.5, 0.35, 0.22, 0.52, seed + 1.9],
    [0.52, 0.36, -0.18, 0.54, seed + 3.7],
    [0.08, 0.34, -0.44, 0.46, seed + 5.1],
  ];
  clusters.forEach(([x, y, z, r, s]) => {
    const m = new THREE.Mesh(
      createFlockedFoliageGeometry(r, cBot, cMid, cTop, s, 2),
      foliageMat
    );
    m.scale.set(1.12, 0.84, 1.12);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
  });
  const flowerColors =
    palette === 'forest'
      ? [0xffa6c4, 0x9cf0e0, 0xffe994]
      : palette === 'snow'
        ? [0xf24e68, 0xfffaf6, 0xff8ea6]
        : [0xf8c6d4, 0xfff6dc, 0xffe27a];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + seed * 0.4;
    const fl = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), mats.clay(flowerColors[i % flowerColors.length], 0.8));
    fl.position.set(Math.cos(a) * 0.52, 0.64 + (i % 2) * 0.14, Math.sin(a) * 0.46);
    g.add(fl);
  }
  g.scale.setScalar(scale);
  return g;
}

/**
 * Hand-sculpted rosette botanical bush made of individually layered cupped clay leaves
 * (matching the miniature diorama leaf-cluster shrub in the reference illustration!).
 */
export function createBotanicalBushProp(mats: MaterialLibrary, scale = 1, seed = 1): THREE.Group {
  const g = new THREE.Group();
  addContactShadow(g, mats, 1.15);

  // Shaded inner core prevents gaps between leaves from looking hollow
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.46, 10, 8), mats.clay(0x234c1d, 0.9));
  core.scale.set(1.15, 0.72, 1.15);
  core.position.y = 0.32;
  g.add(core);

  // Cupped almond leaf shape extruded with soft beveled edges
  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.quadraticCurveTo(0.22, 0.16, 0.18, 0.46);
  leafShape.quadraticCurveTo(0.08, 0.64, 0, 0.72);
  leafShape.quadraticCurveTo(-0.08, 0.64, -0.18, 0.46);
  leafShape.quadraticCurveTo(-0.22, 0.16, 0, 0);
  const leafGeo = new THREE.ExtrudeGeometry(leafShape, {
    depth: 0.036,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.016,
    bevelSegments: 1,
  });
  leafGeo.rotateX(-Math.PI / 2);

  const tiers: Array<{ count: number; y: number; r: number; tilt: number; sc: number; color: number }> = [
    { count: 9, y: 0.16, r: 0.24, tilt: 0.42, sc: 1.05, color: 0x2f6828 },
    { count: 8, y: 0.36, r: 0.18, tilt: 0.66, sc: 0.94, color: 0x4b8c34 },
    { count: 6, y: 0.56, r: 0.1, tilt: 0.92, sc: 0.78, color: 0x7ab845 },
  ];
  tiers.forEach((tier, tIdx) => {
    const mat = mats.clay(tier.color, 0.84);
    for (let i = 0; i < tier.count; i++) {
      const a = (i / tier.count) * Math.PI * 2 + tIdx * 0.45 + seed * 0.7;
      const leaf = new THREE.Mesh(leafGeo, mat);
      leaf.position.set(Math.cos(a) * tier.r, tier.y, Math.sin(a) * tier.r);
      leaf.rotation.order = 'YXZ';
      leaf.rotation.y = -a + Math.PI / 2;
      leaf.rotation.x = tier.tilt + Math.sin(i * 2.1 + seed) * 0.08;
      leaf.scale.setScalar(tier.sc);
      leaf.castShadow = true;
      leaf.receiveShadow = true;
      g.add(leaf);
    }
  });

  g.scale.setScalar(scale);
  return g;
}

export function createTreeProp(mats: MaterialLibrary, style: 'meadow' | 'forest' | 'clocktower', scale = 1): THREE.Group {
  const g = new THREE.Group();
  if (style === 'meadow') {
    addContactShadow(g, mats, 2.25);
    const trunkMat = mats.woodPainted(0x7c4e2e);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.58, 1.92, 12), trunkMat);
    trunk.position.y = 0.96;
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    g.add(trunk);

    // 5 Flared organic root buttresses gripping the meadow ground
    for (let r = 0; r < 5; r++) {
      const a = (r / 5) * Math.PI * 2 + 0.3;
      const root = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.25, 0.66, 8), trunkMat);
      root.position.set(Math.cos(a) * 0.5, 0.16, Math.sin(a) * 0.5);
      root.rotation.z = -Math.cos(a) * 0.7;
      root.rotation.x = Math.sin(a) * 0.7;
      root.castShadow = true;
      root.receiveShadow = true;
      g.add(root);
    }

    const foliageMat = mats.foliage();
    // 3D-noise flocked canopy clusters with rich deep-forest undersides -> sunlit yellow-green tips!
    const canopyPuffs: Array<[number, number, number, number, number, number, number]> = [
      [-0.86, 2.02, 0.48, 0.88, 0x264e1e, 0x4b8732, 0x86c048],
      [0.88, 2.04, 0.42, 0.86, 0x264e1e, 0x4b8732, 0x86c048],
      [0.05, 1.98, -0.88, 0.9, 0x244a1c, 0x47822f, 0x82bc45],
      [-0.65, 2.1, -0.58, 0.82, 0x285220, 0x4f8c35, 0x8dc74d],
      [0.0, 2.42, 0.72, 0.96, 0x2e5e24, 0x5ba03c, 0x9ed455],
      [-0.74, 2.52, -0.05, 0.88, 0x2e5e24, 0x5ba03c, 0x9ed455],
      [0.74, 2.54, -0.22, 0.9, 0x2e5e24, 0x5ba03c, 0x9ed455],
      [0.0, 3.0, 0.05, 1.06, 0x386d2a, 0x6eb644, 0xb8e260],
      [-0.38, 3.3, 0.22, 0.72, 0x3f782f, 0x7ac24a, 0xc2e968],
      [0.36, 3.22, -0.14, 0.68, 0x3f782f, 0x7ac24a, 0xc2e968],
    ];
    canopyPuffs.forEach(([x, y, z, r, cBot, cMid, cTop], idx) => {
      const p = new THREE.Mesh(createFlockedFoliageGeometry(r, cBot, cMid, cTop, idx * 1.37 + scale * 3.1, 2), foliageMat);
      p.scale.set(1.06, 0.86, 1.06);
      p.position.set(x, y, z);
      p.castShadow = true;
      p.receiveShadow = true;
      g.add(p);
    });

    // Sculpted overlapping outer leaf-scallop pads hugging the crown for handcrafted miniature foliage detail!
    const leafPadGeo = new THREE.SphereGeometry(0.32, 8, 6);
    leafPadGeo.scale(1.15, 0.36, 1.42);
    const padMats = [mats.clay(0x47862e, 0.86), mats.clay(0x64a83b, 0.85), mats.clay(0x88c448, 0.84)];
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + scale;
      const tier = i % 3;
      const rad = tier === 0 ? 1.48 : tier === 1 ? 1.15 : 0.68;
      const py = tier === 0 ? 2.15 : tier === 1 ? 2.86 : 3.45;
      const pad = new THREE.Mesh(leafPadGeo, padMats[tier]);
      pad.position.set(Math.cos(a) * rad, py, Math.sin(a) * rad);
      pad.rotation.order = 'YXZ';
      pad.rotation.y = -a + Math.PI / 2;
      pad.rotation.x = tier === 0 ? 0.45 : tier === 1 ? 0.28 : 0.14;
      pad.castShadow = true;
      pad.receiveShadow = true;
      g.add(pad);
    }
  } else if (style === 'forest') {
    // 3D-noise flocked mint-pine diorama tree with root buttresses & hanging glowing amber glass lantern!
    addContactShadow(g, mats, 1.85);
    const trunkMat = mats.woodPainted(0x7c5038);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.44, 1.95, 10), trunkMat);
    trunk.position.y = 0.98;
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    g.add(trunk);

    // 4 Root buttresses gripping the forest moss
    for (let r = 0; r < 4; r++) {
      const a = (r / 4) * Math.PI * 2 + 0.5;
      const root = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.2, 0.54, 8), trunkMat);
      root.position.set(Math.cos(a) * 0.38, 0.14, Math.sin(a) * 0.38);
      root.rotation.z = -Math.cos(a) * 0.68;
      root.rotation.x = Math.sin(a) * 0.68;
      root.castShadow = true;
      g.add(root);
    }

    const foliageMat = mats.foliage();
    // Multi-lobe flocked mint-pine bough tiers (deep pine underside -> bright sunlit mint tips!)
    const tierRings: Array<{ y: number; ringR: number; puffR: number; count: number; cBot: number; cMid: number; cTop: number }> = [
      { y: 1.72, ringR: 0.78, puffR: 0.72, count: 5, cBot: 0x1a473b, cMid: 0x357d66, cTop: 0x6ec2a5 },
      { y: 2.52, ringR: 0.56, puffR: 0.64, count: 4, cBot: 0x205445, cMid: 0x429178, cTop: 0x82d4b8 },
      { y: 3.28, ringR: 0.28, puffR: 0.56, count: 3, cBot: 0x286352, cMid: 0x52a68b, cTop: 0x99e4ca },
    ];
    tierRings.forEach((tier, tIdx) => {
      for (let i = 0; i < tier.count; i++) {
        const a = (i / tier.count) * Math.PI * 2 + tIdx * 0.65;
        const p = new THREE.Mesh(
          createFlockedFoliageGeometry(tier.puffR, tier.cBot, tier.cMid, tier.cTop, tIdx * 3.1 + i * 1.7 + scale, 2),
          foliageMat
        );
        p.scale.set(1.12, 0.78, 1.12);
        p.position.set(Math.cos(a) * tier.ringR, tier.y, Math.sin(a) * tier.ringR);
        p.castShadow = true;
        p.receiveShadow = true;
        g.add(p);
      }
    });
    const crownTip = new THREE.Mesh(
      createFlockedFoliageGeometry(0.54, 0x30705d, 0x62b89b, 0xaef0d8, scale * 4.3, 2),
      foliageMat
    );
    crownTip.scale.set(0.95, 1.15, 0.95);
    crownTip.position.y = 3.92;
    crownTip.castShadow = true;
    g.add(crownTip);

    // Hanging miniature amber glass lantern on carved wooden branch hook
    const hook = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.52, 6), trunkMat);
    hook.rotation.z = Math.PI * 0.38;
    hook.position.set(0.96, 1.56, 0.36);
    g.add(hook);
    const lOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 10, 8),
      mats.candy(0xffcf7a, 0xffa63d, 1.1)
    );
    lOrb.position.set(1.14, 1.36, 0.44);
    g.add(lOrb);
    const lGlow = createGlowSprite(mats, 0xffaa55, 1.5, 0.55);
    lGlow.position.set(1.14, 1.36, 0.44);
    g.add(lGlow);
  } else {
    addContactShadow(g, mats, 0.9);
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 2.8, 12), mats.clay(0xf6eeff, 0.82));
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
  addContactShadow(g, mats, 0.96);

  // Fresnel thin-film iridescent soap bubble (crystal-clear center, pink/cyan/violet rainbow rim!)
  const main = new THREE.Mesh(new THREE.SphereGeometry(0.98, 28, 22), mats.iridescentBubble(0xffcde8));
  main.position.y = 0.98;
  main.renderOrder = 5;
  g.add(main);

  // Companion iridescent mini soap bubbles clinging to side
  const sideB = new THREE.Mesh(new THREE.SphereGeometry(0.46, 20, 16), mats.iridescentBubble(0xa6f0ff));
  sideB.position.set(-0.66, 0.52, 0.34);
  sideB.renderOrder = 5;
  g.add(sideB);

  const sideC = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), mats.iridescentBubble(0xd8c2ff));
  sideC.position.set(0.62, 1.42, -0.24);
  sideC.renderOrder = 5;
  g.add(sideC);

  // Slowly rotating internal starlight micro-particles suspended inside the clear bubble!
  const starMotes = new THREE.Group();
  starMotes.name = 'starMotes';
  starMotes.position.set(0, 0.98, 0);

  const centerStar = new THREE.Mesh(createStarGeometry(0.24, 0.11, 0.06), mats.starFinial());
  starMotes.add(centerStar);

  const moteColors = [0xffe885, 0xffb3da, 0x8ef2ff, 0xd8beff];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rad = 0.34 + (i % 3) * 0.14;
    const yOff = ((i % 4) - 1.5) * 0.22;
    const mote = new THREE.Mesh(
      i % 2 === 0 ? createStarGeometry(0.09, 0.04, 0.025) : new THREE.OctahedronGeometry(0.065, 0),
      mats.candy(moteColors[i % moteColors.length], moteColors[i % moteColors.length], 0.9)
    );
    mote.position.set(Math.cos(a) * rad, yOff, Math.sin(a) * rad);
    starMotes.add(mote);
  }

  const innerGlow = createGlowSprite(mats, 0xffeef8, 1.25, 0.36);
  starMotes.add(innerGlow);
  g.add(starMotes);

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

/**
 * V1.2: Cute Macaron-Pink 3D Transparent Globe Capsule Gacha Machine for Meadow Plaza
 */
export function createGachaMachineModel(mats: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  addContactShadow(g, mats, 1.25);

  // Cream porcelain base pedestal
  const feet = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.94, 0.24, 20), mats.clay(0xfff5e4, 0.78));
  feet.position.y = 0.12;
  feet.castShadow = true;
  feet.receiveShadow = true;
  g.add(feet);

  // Macaron pink lower cabinet body
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.82, 1.08, 22), mats.clay(0xf7a4be, 0.72));
  body.position.y = 0.78;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Gold collar rings
  [0.26, 1.32].forEach((y) => {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.065, 10, 26), mats.gold());
    rim.rotation.x = Math.PI / 2;
    rim.position.y = y;
    g.add(rim);
  });

  // Coin slot & dispenser chute on front
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.78, 0.12), mats.clay(0xfff8ec, 0.74));
  plate.position.set(0, 0.78, 0.74);
  g.add(plate);

  const chute = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.26, 0.16), mats.clay(0x7c5a4a, 0.8));
  chute.position.set(0, 0.48, 0.78);
  g.add(chute);

  // Golden twist crank handle (animated on pull!)
  const crank = new THREE.Group();
  crank.name = 'gachaCrank';
  crank.position.set(0, 0.92, 0.84);
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 16), mats.gold());
  knob.rotation.x = Math.PI / 2;
  crank.add(knob);
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.065, 0.07), mats.gold());
  bar.position.z = 0.05;
  crank.add(bar);
  g.add(crank);

  // 14 Colorful pastel capsules tumbling inside the transparent dome!
  const capsuleColors = [0xff8ab5, 0x86defa, 0xffe06b, 0xa8ecc0, 0xd4b2ff, 0xffb38a];
  const capPositions: Array<[number, number, number]> = [
    [0, 1.62, 0],
    [-0.36, 1.65, 0.24],
    [0.36, 1.66, 0.22],
    [-0.28, 1.64, -0.32],
    [0.32, 1.68, -0.28],
    [0, 1.92, 0.34],
    [-0.38, 1.94, -0.05],
    [0.38, 1.96, -0.06],
    [0.04, 1.95, -0.36],
    [-0.18, 2.2, 0.14],
    [0.22, 2.18, 0.12],
    [0, 2.24, -0.18],
  ];
  capPositions.forEach(([cx, cy, cz], idx) => {
    const capGroup = new THREE.Group();
    capGroup.position.set(cx, cy, cz);
    capGroup.rotation.set(idx * 0.7, idx * 1.1, idx * 0.5);
    const topHalf = new THREE.Mesh(
      new THREE.SphereGeometry(0.19, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.5),
      mats.candy(capsuleColors[idx % capsuleColors.length])
    );
    const botHalf = new THREE.Mesh(
      new THREE.SphereGeometry(0.19, 10, 8, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5),
      mats.clay(0xfffaf0, 0.65)
    );
    capGroup.add(topHalf);
    capGroup.add(botHalf);
    g.add(capGroup);
  });

  // Transparent crystal glass globe
  const glassDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.84, 24, 18),
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.08,
      metalness: 0.0,
      transmission: 0.78,
      transparent: true,
      opacity: 0.42,
      ior: 1.45,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      depthWrite: false,
    })
  );
  glassDome.position.y = 2.04;
  glassDome.renderOrder = 3;
  g.add(glassDome);

  // Cute macaron cap & golden star finial on top
  const topCap = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.46, 0.22, 16), mats.clay(0xf7a4be, 0.72));
  topCap.position.y = 2.86;
  topCap.castShadow = true;
  g.add(topCap);

  const finial = new THREE.Mesh(createStarGeometry(0.28, 0.12, 0.08), mats.starFinial());
  finial.position.y = 3.16;
  g.add(finial);

  const glow = createGlowSprite(mats, 0xffd2e6, 2.0, 0.35);
  glow.position.y = 2.15;
  g.add(glow);

  return g;
}

/**
 * V1.2: 6 DIY Plaza Decor Props x 3 Styles (classic / pastel / starlight)
 */
export function createPlazaDecorProp(
  slotId: PlazaSlotId,
  style: PlazaDecorStyle,
  mats: MaterialLibrary
): THREE.Group | null {
  if (style === 'none') return null;

  const g = new THREE.Group();
  const palette =
    style === 'classic'
      ? { primary: 0xf4e3c8, secondary: 0xc28a58, accent: 0xffe078, emissive: 0xffc048 }
      : style === 'pastel'
        ? { primary: 0xf9b4cb, secondary: 0x9ce2f2, accent: 0xffe696, emissive: 0xff88b8 }
        : { primary: 0xb7c2ff, secondary: 0xffe07d, accent: 0x8ef2ff, emissive: 0x76b8ff };

  const primaryMat = mats.clay(palette.primary, 0.76);
  const secondaryMat = style === 'starlight' ? mats.gold() : mats.woodPainted(palette.secondary);
  const accentMat = mats.candy(palette.accent, palette.emissive, style === 'starlight' ? 0.65 : 0.35);

  if (slotId === 'lamp') {
    addContactShadow(g, mats, 0.7);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.36, 12), primaryMat);
    base.position.y = 0.18;
    base.castShadow = true;
    g.add(base);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 2.45, 10), secondaryMat);
    pole.position.y = 1.48;
    pole.castShadow = true;
    g.add(pole);

    const arm = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.055, 8, 14, Math.PI), secondaryMat);
    arm.position.set(0.3, 2.62, 0);
    g.add(arm);

    const bulb = new THREE.Mesh(createStarGeometry(0.28, 0.13, 0.12), accentMat);
    bulb.position.set(0.6, 2.42, 0);
    g.add(bulb);

    const glow = createGlowSprite(mats, palette.accent, 2.1, 0.52);
    glow.position.set(0.6, 2.42, 0);
    glow.name = 'plazaLampGlow';
    g.add(glow);

    const pt = new THREE.PointLight(palette.accent, 0.7, 13, 1.5);
    pt.position.set(0.6, 2.45, 0);
    pt.name = 'plazaLampLight';
    g.add(pt);
  } else if (slotId === 'flowerbed') {
    addContactShadow(g, mats, 1.25);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.22, 0.42, 18), primaryMat);
    rim.position.y = 0.21;
    rim.castShadow = true;
    rim.receiveShadow = true;
    g.add(rim);

    const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.38, 16), mats.clay(0x7c583c, 0.9));
    soil.position.y = 0.26;
    g.add(soil);

    const foliage = new THREE.Mesh(new THREE.SphereGeometry(0.86, 12, 8), mats.clay(0x6fb856, 0.84));
    foliage.scale.set(1.05, 0.48, 1.05);
    foliage.position.y = 0.56;
    g.add(foliage);

    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const r = i === 0 ? 0 : 0.55;
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), i % 2 === 0 ? accentMat : mats.clay(0xfffaf0, 0.7));
      fl.position.set(Math.cos(a) * r, 0.84 + (i === 0 ? 0.16 : 0), Math.sin(a) * r);
      g.add(fl);
    }
  } else if (slotId === 'bench') {
    addContactShadow(g, mats, 1.3);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.16, 0.72), secondaryMat);
    seat.position.y = 0.55;
    seat.castShadow = true;
    seat.receiveShadow = true;
    g.add(seat);

    const back = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.55, 0.14), primaryMat);
    back.position.set(0, 0.95, -0.3);
    back.rotation.x = -0.14;
    back.castShadow = true;
    g.add(back);

    [-0.78, 0.78].forEach((lx) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.55, 0.66), primaryMat);
      leg.position.set(lx, 0.27, 0);
      leg.castShadow = true;
      g.add(leg);
    });

    const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.18, 0.44), accentMat);
    cushion.position.set(-0.45, 0.72, 0.02);
    cushion.rotation.y = 0.16;
    g.add(cushion);
  } else if (slotId === 'balloons') {
    addContactShadow(g, mats, 0.85);
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.58, 0.42, 14), primaryMat);
    stand.position.y = 0.21;
    stand.castShadow = true;
    g.add(stand);

    const balloonCols =
      style === 'classic'
        ? [0xf9b2c8, 0x9adff2, 0xffe482]
        : style === 'pastel'
          ? [0xff8ab8, 0xa8ecc0, 0xd8b5ff]
          : [0x8ef0ff, 0xffe27a, 0xc9a0ff];

    balloonCols.forEach((col, i) => {
      const a = (i / 3) * Math.PI * 2;
      const bx = Math.cos(a) * 0.34;
      const bz = Math.sin(a) * 0.34;
      const by = 1.85 + i * 0.26;
      const str = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, by - 0.35, 6), mats.clay(0xf5e8d6));
      str.position.set(bx * 0.55, 0.35 + (by - 0.35) * 0.5, bz * 0.55);
      g.add(str);

      const bal = new THREE.Mesh(new THREE.SphereGeometry(0.38, 14, 12), mats.candy(col, col, style === 'starlight' ? 0.35 : 0.1));
      bal.scale.set(0.95, 1.15, 0.95);
      bal.position.set(bx, by, bz);
      bal.castShadow = true;
      g.add(bal);
    });
  } else if (slotId === 'stall') {
    addContactShadow(g, mats, 1.45);
    const counter = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.92, 1.0), secondaryMat);
    counter.position.y = 0.46;
    counter.castShadow = true;
    counter.receiveShadow = true;
    g.add(counter);

    [-0.84, 0.84].forEach((px) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.45, 8), mats.clay(0xfff7ea));
      pole.position.set(px, 1.55, -0.35);
      g.add(pole);
    });

    const canopy = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.24, 1.25), primaryMat);
    canopy.position.set(0, 2.24, 0);
    canopy.rotation.x = 0.15;
    canopy.castShadow = true;
    g.add(canopy);

    // Cute cupcakes on counter
    [-0.5, 0, 0.5].forEach((cx, idx) => {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.16, 10), mats.clay(0xe5b27e));
      cup.position.set(cx, 1.0, 0.1);
      g.add(cup);
      const icing = new THREE.Mesh(
        new THREE.SphereGeometry(0.17, 10, 8),
        idx === 1 ? accentMat : mats.candy(idx === 0 ? 0xff9ec2 : 0x9ce2f2)
      );
      icing.position.set(cx, 1.14, 0.1);
      g.add(icing);
    });
  } else if (slotId === 'fountain') {
    addContactShadow(g, mats, 1.55);
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.48, 0.44, 24), primaryMat);
    basin.position.y = 0.22;
    basin.castShadow = true;
    basin.receiveShadow = true;
    g.add(basin);

    const water = new THREE.Mesh(
      new THREE.CylinderGeometry(1.16, 1.16, 0.36, 22),
      mats.candy(0x88e4fa, 0x3dc6f0, 0.25)
    );
    water.position.y = 0.29;
    g.add(water);

    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 1.25, 14), primaryMat);
    spire.position.y = 0.88;
    spire.castShadow = true;
    g.add(spire);

    const upperBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.34, 0.24, 18), secondaryMat);
    upperBowl.position.y = 1.42;
    g.add(upperBowl);

    const starJet = new THREE.Mesh(createStarGeometry(0.32, 0.14, 0.1), accentMat);
    starJet.position.y = 1.88;
    g.add(starJet);
  }

  return g;
}

/**
 * V1.3 Chapter 4 Workshop: Giant rotating brass gear wall sculpture
 */
export function createWorkshopGearWall(mats: MaterialLibrary, radius = 3.2): THREE.Group {
  const g = new THREE.Group();
  const gear = new THREE.Mesh(createGearGeometry(radius, radius * 0.78, 14, 0.32), mats.gold());
  gear.castShadow = true;
  gear.receiveShadow = true;
  g.add(gear);

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.26, radius * 0.26, 0.46, 16), mats.brassDark());
  hub.rotation.x = Math.PI / 2;
  g.add(hub);
  return g;
}

/**
 * V1.3 Chapter 4 Workshop: Floating luminous star-sugar glass jar
 */
export function createGlowingCandyJar(mats: MaterialLibrary, colorHex: number): THREE.Group {
  const g = new THREE.Group();
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 14, 12),
    mats.candy(colorHex, colorHex, 0.85)
  );
  core.position.y = 0.0;
  g.add(core);

  const jar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.62, 0.62, 1.35, 18),
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.12,
      transmission: 0.72,
      transparent: true,
      opacity: 0.45,
      clearcoat: 1.0,
      depthWrite: false,
    })
  );
  g.add(jar);

  const cork = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.42, 0.26, 14), mats.woodPainted(0xb98252));
  cork.position.y = 0.78;
  g.add(cork);

  const glow = createGlowSprite(mats, colorHex, 2.8, 0.55);
  g.add(glow);
  return g;
}

/**
 * V1.2: Centered Q-version Miniature Figurine on Cream Pedestal for 360° Interactive UI Showcase
 */
export function createFigurinePreviewModel(figId: FigurineId, mats: MaterialLibrary): THREE.Group {
  const root = new THREE.Group();

  // Collectible cream & gold display base
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.28, 0.26, 28), mats.clay(0xfff6e8, 0.76));
  base.position.y = 0.13;
  root.add(base);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.16, 0.055, 10, 28), mats.gold());
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.26;
  root.add(rim);

  let subject: THREE.Group;
  if (figId === 'fig_bobo') {
    subject = createNpcModel('bobo', mats);
    subject.position.y = 0.26;
    subject.scale.setScalar(0.95);
  } else if (figId === 'fig_tuantuan') {
    subject = createNpcModel('tuantuan', mats);
    subject.position.y = 0.26;
    subject.scale.setScalar(1.0);
  } else if (figId === 'fig_slime') {
    subject = createEnemyModel('slime', mats);
    subject.position.y = 0.26;
    subject.scale.setScalar(1.35);
  } else if (figId === 'fig_bear') {
    subject = createEnemyModel('boss_bear', mats);
    subject.position.y = 0.26;
    subject.scale.setScalar(0.52);
  } else if (figId === 'fig_whale') {
    subject = createEnemyModel('boss_whale', mats);
    subject.position.y = -0.22;
    subject.scale.setScalar(0.4);
  } else {
    subject = createMusicBoxModel(mats).root;
    subject.position.y = 0.26;
    subject.scale.setScalar(0.4);
  }

  root.add(subject);
  return root;
}

/**
 * Chapter 4: Destructible Caramel Coastal Reef Rock (used to crash-stun Crab Boss!)
 */
export function createCaramelReefProp(mats: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  addContactShadow(g, mats, 1.45);
  const caramelMat = mats.clay(0xd88d42, 0.78);
  const creamCapMat = mats.clay(0xfff1dc, 0.82);

  const mainRock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.22, 1), caramelMat);
  mainRock.scale.set(1.12, 1.25, 1.0);
  mainRock.position.y = 1.05;
  mainRock.castShadow = true;
  mainRock.receiveShadow = true;
  g.add(mainRock);

  const sideRock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.72, 1), mats.clay(0xc67934, 0.8));
  sideRock.position.set(0.85, 0.56, 0.35);
  sideRock.castShadow = true;
  g.add(sideRock);

  const creamTop = new THREE.Mesh(new THREE.SphereGeometry(0.78, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), creamCapMat);
  creamTop.scale.set(1.1, 0.65, 1.0);
  creamTop.position.set(0, 1.92, 0);
  g.add(creamTop);

  // Cute coral starfish stuck to the side
  const star = new THREE.Mesh(createStarGeometry(0.28, 0.12, 0.08), mats.clay(0xff7e79, 0.76));
  star.position.set(-0.78, 1.12, 0.72);
  star.rotation.y = -0.6;
  g.add(star);

  return g;
}

/**
 * Chapter 4: Seashell / Starfish beach prop
 */
export function createSeaShellProp(mats: MaterialLibrary, isStarfish = false): THREE.Group {
  const g = new THREE.Group();
  if (isStarfish) {
    const star = new THREE.Mesh(createStarGeometry(0.45, 0.18, 0.12), mats.clay(0xff847c, 0.78));
    star.rotation.x = Math.PI / 2;
    star.position.y = 0.08;
    star.castShadow = true;
    g.add(star);
  } else {
    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), mats.clay(0xffdce8, 0.72));
    shell.scale.set(1.2, 0.7, 1.0);
    shell.position.y = 0.06;
    shell.castShadow = true;
    g.add(shell);
  }
  return g;
}

/**
 * Chapter 5: Snow-dusted Pine Tree with Strawberry-Red Ornaments
 */
export function createSnowPineProp(mats: MaterialLibrary, scale = 1): THREE.Group {
  const g = new THREE.Group();
  addContactShadow(g, mats, 1.45 * scale);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.4, 1.25, 10), mats.woodPainted(0x74472c));
  trunk.position.y = 0.62;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  const foliageMat = mats.foliage();
  const snowMat = mats.wool(0xf7fbff);
  const berryMat = mats.candy(0xf24e68, 0xc82442, 0.22);

  // Flocked evergreen bough tiers dusted with thick sculpted wool snow-caps & strawberry ornaments!
  const tierSpecs: Array<{ y: number; ringR: number; puffR: number; count: number }> = [
    { y: 1.32, ringR: 0.78, puffR: 0.7, count: 5 },
    { y: 2.18, ringR: 0.54, puffR: 0.6, count: 4 },
    { y: 2.95, ringR: 0.26, puffR: 0.5, count: 3 },
  ];
  tierSpecs.forEach((tier, tIdx) => {
    for (let i = 0; i < tier.count; i++) {
      const a = (i / tier.count) * Math.PI * 2 + tIdx * 0.7;
      const bx = Math.cos(a) * tier.ringR;
      const bz = Math.sin(a) * tier.ringR;
      const bough = new THREE.Mesh(
        createFlockedFoliageGeometry(tier.puffR, 0x1d473d, 0x3b7b69, 0x6cb09a, tIdx * 2.7 + i * 1.4 + scale, 2),
        foliageMat
      );
      bough.scale.set(1.12, 0.72, 1.12);
      bough.position.set(bx, tier.y, bz);
      bough.castShadow = true;
      bough.receiveShadow = true;
      g.add(bough);

      // Sculpted pillowy snow drift resting atop each bough lobe
      const snowDrift = new THREE.Mesh(new THREE.SphereGeometry(tier.puffR * 0.78, 10, 8), snowMat);
      snowDrift.scale.set(1.05, 0.42, 1.05);
      snowDrift.position.set(bx * 0.92, tier.y + tier.puffR * 0.44, bz * 0.92);
      snowDrift.receiveShadow = true;
      g.add(snowDrift);

      // Strawberry ornament hanging beneath bough edge
      if (i % 2 === 0 || tIdx === 2) {
        const berry = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), berryMat);
        berry.position.set(bx * 1.38, tier.y - 0.16, bz * 1.38);
        g.add(berry);
      }
    }
  });

  const snowPeak = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), snowMat);
  snowPeak.scale.set(0.95, 1.08, 0.95);
  snowPeak.position.y = 3.55;
  snowPeak.castShadow = true;
  g.add(snowPeak);

  g.scale.setScalar(scale);
  return g;
}

/**
 * Chapter 5: Cozy Warm-Lit Strawberry Snow Cabin
 */
export function createSnowCabinProp(mats: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  addContactShadow(g, mats, 2.4);
  const walls = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.2, 2.6), mats.woodPainted(0x9a623c));
  walls.position.y = 1.1;
  walls.castShadow = true;
  walls.receiveShadow = true;
  g.add(walls);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.65, 1.75, 4), mats.clay(0xe85a72, 0.78));
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 3.02;
  roof.castShadow = true;
  g.add(roof);

  const roofSnow = new THREE.Mesh(new THREE.ConeGeometry(2.35, 1.15, 4), mats.wool(0xfffaf6));
  roofSnow.rotation.y = Math.PI / 4;
  roofSnow.position.y = 3.38;
  g.add(roofSnow);

  // Warm glowing window + golden glow light
  const win = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.75, 0.12), mats.candy(0xffe082, 0xffb340, 0.95));
  win.position.set(0, 1.25, 1.32);
  g.add(win);

  const glow = createGlowSprite(mats, 0xffcc66, 3.6, 0.55);
  glow.position.set(0, 1.3, 1.55);
  g.add(glow);

  return g;
}

/**
 * Chapter 5: Interactive Fire Brazier (warms player & melts Penguin Ice Armor; relights when hit!)
 */
export function createFireBrazierProp(mats: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  addContactShadow(g, mats, 1.1);

  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.62, 0.72, 12), mats.brassDark());
  stand.position.y = 0.36;
  stand.castShadow = true;
  g.add(stand);

  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.48, 0.42, 14), mats.clay(0x4c3c36, 0.76));
  bowl.position.y = 0.85;
  bowl.castShadow = true;
  g.add(bowl);

  const coal = new THREE.Mesh(new THREE.SphereGeometry(0.62, 12, 8), mats.candy(0xff7838, 0xff4518, 0.55));
  coal.scale.set(1, 0.35, 1);
  coal.position.y = 1.04;
  g.add(coal);

  // Animated flame group (toggled visible when lit)
  const flame = new THREE.Group();
  flame.name = 'brazierFlame';
  flame.position.y = 1.12;
  const fOuter = new THREE.Mesh(new THREE.ConeGeometry(0.48, 1.08, 10), mats.candy(0xff8c32, 0xff5a18, 0.92));
  fOuter.position.y = 0.48;
  flame.add(fOuter);
  const fInner = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.72, 10), mats.candy(0xfff08a, 0xffd54f, 0.98));
  fInner.position.y = 0.36;
  flame.add(fInner);
  const fGlow = createGlowSprite(mats, 0xffa842, 4.2, 0.68);
  fGlow.position.y = 0.56;
  flame.add(fGlow);
  g.add(flame);

  const light = new THREE.PointLight(0xff9c42, 2.8, 13, 1.4);
  light.position.y = 1.7;
  light.name = 'brazierLight';
  g.add(light);

  return g;
}

/**
 * Chapter 6: Vintage Brass Clockwork Laser Turret Pillar
 */
export function createLaserPillarProp(mats: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  addContactShadow(g, mats, 0.9);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.82, 0.5, 14), mats.brassDark());
  base.position.y = 0.25;
  base.castShadow = true;
  g.add(base);

  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.52, 1.65, 14), mats.groundMats.brushedBrass);
  col.position.y = 1.25;
  col.castShadow = true;
  g.add(col);

  const gearCrown = new THREE.Mesh(createGearGeometry(0.68, 0.5, 10, 0.14), mats.gold());
  gearCrown.rotation.x = Math.PI / 2;
  gearCrown.position.y = 2.08;
  g.add(gearCrown);

  const lens = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), mats.candy(0xffe066, 0xffa838, 0.9));
  lens.position.y = 1.22;
  g.add(lens);

  return g;
}

/**
 * Chapter 7: Floating Luminous Musical Note Ring
 */
export function createNoteRingProp(mats: MaterialLibrary, radius: number): THREE.Group {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(radius, 0.08, 8, 56),
    mats.candy(0xffe69c, 0xffcc48, 0.65)
  );
  ring.rotation.x = Math.PI / 2;
  g.add(ring);

  const noteColors = [0xffa6d8, 0x8ae8ff, 0xffe484, 0xc8a8ff];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const note = new THREE.Group();
    note.position.set(Math.cos(a) * radius, Math.sin(i * 1.4) * 0.65, Math.sin(a) * radius);
    const col = noteColors[i % noteColors.length];
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), mats.candy(col, col, 0.72));
    head.scale.set(1.2, 0.85, 0.75);
    note.add(head);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.85, 6), mats.gold());
    stem.position.set(0.22, 0.42, 0);
    note.add(stem);
    g.add(note);
  }
  return g;
}

