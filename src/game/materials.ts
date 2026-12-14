import * as THREE from 'three';

/**
 * Procedural CanvasTexture & tactile PBR material library for Star Sugar Tale:
 * - Soft matte clay (roughness 0.78~0.84, metalness 0.05~0.08) & felt wool
 * - Brushed brass/gold (roughness 0.30, metalness 0.80)
 * - Ch1: Pink/cream rounded cobblestone plaza + lush sunlit grass
 * - Ch2: Dappled felt-moss forest floor + tree-ring stump wood
 * - Ch3: Vintage pocket-watch Roman numeral star-moon dial + twilight lavender starry sky
 * - Soft radial glow Sprite texture for crystals, lanterns, and musical note projectiles
 */
export interface MaterialLibrary {
  clay: (color: number, roughness?: number) => THREE.MeshStandardMaterial;
  wool: (color: number) => THREE.MeshStandardMaterial;
  woodPainted: (color?: number) => THREE.MeshStandardMaterial;
  woodRingTop: () => THREE.MeshStandardMaterial;
  candy: (color: number, emissive?: number, emissiveIntensity?: number) => THREE.MeshPhysicalMaterial;
  gold: () => THREE.MeshStandardMaterial;
  brassDark: () => THREE.MeshStandardMaterial;
  bubble: (color?: number, opacity?: number) => THREE.MeshPhysicalMaterial;
  glassDome: () => THREE.MeshPhysicalMaterial;
  glowSpriteTex: THREE.CanvasTexture;
  twilightSkyTex: THREE.CanvasTexture;
  contactShadowMat: THREE.MeshBasicMaterial;
  wasdDecalMat: THREE.MeshBasicMaterial;
  groundMats: {
    meadow: THREE.MeshStandardMaterial;
    plaza: THREE.MeshStandardMaterial;
    forest: THREE.MeshStandardMaterial;
    clocktower: THREE.MeshStandardMaterial;
    water: THREE.MeshPhysicalMaterial;
    wood: THREE.MeshStandardMaterial;
  };
  dispose: () => void;
}

function createCanvasTexture(
  size: number,
  draw: (ctx: CanvasRenderingContext2D, size: number) => void,
  maxAnisotropy: number,
  repeat = 1,
  isColor = true
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  draw(ctx, size);
  const tex = new THREE.CanvasTexture(canvas);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  if (repeat !== 1) {
    tex.repeat.set(repeat, repeat);
  }
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createMaterialLibrary(maxAnisotropy: number): MaterialLibrary {
  const disposables: Array<{ dispose: () => void }> = [];
  const clayCache = new Map<string, THREE.MeshStandardMaterial>();
  const woolCache = new Map<number, THREE.MeshStandardMaterial>();
  const woodCache = new Map<number, THREE.MeshStandardMaterial>();
  const candyCache = new Map<string, THREE.MeshPhysicalMaterial>();

  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Micro-grain matte clay bump map
  const clayBumpTex = track(
    createCanvasTexture(
      256,
      (ctx, s) => {
        ctx.fillStyle = '#808080';
        ctx.fillRect(0, 0, s, s);
        for (let i = 0; i < 2400; i++) {
          const x = (Math.sin(i * 12.9898) * 0.5 + 0.5) * s;
          const y = (Math.cos(i * 78.233) * 0.5 + 0.5) * s;
          const v = 112 + (i % 34);
          ctx.fillStyle = `rgb(${v},${v},${v})`;
          ctx.fillRect(x, y, 2, 2);
        }
      },
      1,
      2,
      false
    )
  );

  // Curly felt-wool bump map
  const woolBumpTex = track(
    createCanvasTexture(
      256,
      (ctx, s) => {
        ctx.fillStyle = '#747474';
        ctx.fillRect(0, 0, s, s);
        for (let i = 0; i < 420; i++) {
          const x = (i * 53) % s;
          const y = (i * 97) % s;
          const r = 4 + (i % 7);
          const g = ctx.createRadialGradient(x, y, 1, x, y, r);
          g.addColorStop(0, '#dcdcdc');
          g.addColorStop(0.7, '#909090');
          g.addColorStop(1, '#585858');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
        }
      },
      1,
      3,
      false
    )
  );

  // Painted warm wood grain texture
  const woodGrainTex = track(
    createCanvasTexture(
      256,
      (ctx, s) => {
        ctx.fillStyle = '#a8764d';
        ctx.fillRect(0, 0, s, s);
        for (let y = 0; y < s; y += 3) {
          const shade = Math.sin(y * 0.14) * 10 + Math.cos(y * 0.05) * 8;
          ctx.fillStyle = `rgb(${164 + shade}, ${116 + shade * 0.8}, ${75 + shade * 0.6})`;
          ctx.fillRect(0, y, s, 3);
        }
        ctx.strokeStyle = 'rgba(92, 58, 32, 0.26)';
        ctx.lineWidth = 2;
        for (let i = 0; i < 5; i++) {
          ctx.beginPath();
          ctx.ellipse(40 + i * 48, 36 + ((i * 57) % 190), 14, 5, 0.08, 0, Math.PI * 2);
          ctx.stroke();
        }
      },
      maxAnisotropy,
      1,
      true
    )
  );

  // Tree-ring stump top texture for Chapter 2 Mint Mist Forest
  const woodRingTex = track(
    createCanvasTexture(
      256,
      (ctx, s) => {
        const cx = s / 2;
        const cy = s / 2;
        ctx.fillStyle = '#d9b58a';
        ctx.fillRect(0, 0, s, s);
        for (let r = 112; r >= 10; r -= 12) {
          ctx.strokeStyle = r % 24 === 0 ? '#a87b4f' : '#c29768';
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          for (let a = 0; a <= Math.PI * 2 + 0.2; a += 0.2) {
            const wobble = Math.sin(a * 5 + r * 0.1) * 3.5;
            const px = cx + Math.cos(a) * (r + wobble);
            const py = cy + Math.sin(a) * (r + wobble);
            if (a === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.stroke();
        }
        // Subtle radial wood crack lines
        ctx.strokeStyle = 'rgba(116, 78, 46, 0.35)';
        ctx.lineWidth = 2;
        for (let i = 0; i < 4; i++) {
          const a = i * 1.65 + 0.4;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(a) * 14, cy + Math.sin(a) * 14);
          ctx.lineTo(cx + Math.cos(a) * 96, cy + Math.sin(a) * 96);
          ctx.stroke();
        }
      },
      maxAnisotropy,
      1,
      true
    )
  );

  // Ch1: Vibrant sunlit meadow grass with hand-painted grass tufts & tonal patches
  const meadowTex = track(
    createCanvasTexture(
      512,
      (ctx, s) => {
        ctx.fillStyle = '#8ec55c';
        ctx.fillRect(0, 0, s, s);
        for (let i = 0; i < 240; i++) {
          const x = (Math.sin(i * 19.31) * 0.5 + 0.5) * s;
          const y = (Math.cos(i * 47.17) * 0.5 + 0.5) * s;
          const r = 14 + (i % 34);
          ctx.fillStyle =
            i % 3 === 0
              ? 'rgba(181, 224, 108, 0.34)'
              : i % 3 === 1
                ? 'rgba(116, 173, 72, 0.28)'
                : 'rgba(155, 206, 94, 0.24)';
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
        }
        for (let i = 0; i < 760; i++) {
          const x = (i * 67 + (i % 13) * 11) % s;
          const y = (i * 109 + (i % 7) * 17) % s;
          ctx.fillStyle = i % 4 === 0 ? '#b7e278' : i % 3 === 0 ? '#689e42' : '#7cb54f';
          ctx.fillRect(x, y, 2.5, 8);
          ctx.fillRect(x + 3, y + 2, 2, 6);
        }
      },
      maxAnisotropy,
      16
    )
  );

  // Ch1: Rounded pastel-pink & warm-cream concentric cobblestone plaza + matching bump map
  const drawCobblestones = (ctx: CanvasRenderingContext2D, s: number, isBump: boolean) => {
    const cx = s / 2;
    const cy = s / 2;
    ctx.fillStyle = isBump ? '#222222' : '#9b8d72';
    ctx.fillRect(0, 0, s, s);

    if (!isBump) {
      const outerGrad = ctx.createRadialGradient(cx, cy, s * 0.35, cx, cy, s * 0.5);
      outerGrad.addColorStop(0, 'rgba(130, 178, 84, 0)');
      outerGrad.addColorStop(1, 'rgba(130, 178, 84, 0.65)');
      ctx.fillStyle = outerGrad;
      ctx.fillRect(0, 0, s, s);
    }

    const stoneColors = ['#f4cbc9', '#f7ead6', '#eed8c3', '#f2bdc2', '#f8efe0'];
    const ringRadii = [56, 102, 152, 206, 260, 314, 368, 422, 474];
    let prevR = 16;

    ctx.fillStyle = isBump ? '#e5e5e5' : '#f7e5cf';
    ctx.beginPath();
    ctx.arc(cx, cy, 48, 0, Math.PI * 2);
    ctx.fill();

    ringRadii.forEach((outerR, rIdx) => {
      const innerR = prevR + 6;
      const midR = (innerR + outerR) / 2;
      const count = Math.max(8, Math.round((2 * Math.PI * midR) / 56));
      const angStep = (Math.PI * 2) / count;
      const offset = (rIdx % 2) * (angStep * 0.5);

      for (let j = 0; j < count; j++) {
        const a0 = offset + j * angStep + 0.032;
        const a1 = offset + (j + 1) * angStep - 0.032;
        const colorIdx = (rIdx * 3 + j) % stoneColors.length;

        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, outerR - 3, a0, a1);
        ctx.arc(cx, cy, innerR + 3, a1, a0, true);
        ctx.closePath();

        if (isBump) {
          ctx.fillStyle = '#d8d8d8';
          ctx.fill();
          ctx.strokeStyle = '#606060';
          ctx.lineWidth = 4;
          ctx.stroke();
        } else {
          ctx.fillStyle = stoneColors[colorIdx];
          ctx.fill();
          ctx.strokeStyle = 'rgba(255, 250, 242, 0.55)';
          ctx.lineWidth = 3;
          ctx.stroke();
          ctx.strokeStyle = 'rgba(130, 98, 78, 0.22)';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
        ctx.restore();
      }
      prevR = outerR;
    });
  };

  const plazaTex = track(createCanvasTexture(1024, (ctx, s) => drawCobblestones(ctx, s, false), maxAnisotropy, 1, true));
  const plazaBump = track(createCanvasTexture(1024, (ctx, s) => drawCobblestones(ctx, s, true), maxAnisotropy, 1, false));

  // Ch2: Dappled felt-like Mint Mist Forest moss ground texture
  const forestTex = track(
    createCanvasTexture(
      512,
      (ctx, s) => {
        ctx.fillStyle = '#73beaa';
        ctx.fillRect(0, 0, s, s);
        for (let i = 0; i < 280; i++) {
          const x = (Math.sin(i * 23.17) * 0.5 + 0.5) * s;
          const y = (Math.cos(i * 61.93) * 0.5 + 0.5) * s;
          const r = 12 + (i % 36);
          ctx.fillStyle =
            i % 3 === 0
              ? 'rgba(164, 228, 204, 0.36)'
              : i % 3 === 1
                ? 'rgba(72, 146, 128, 0.32)'
                : 'rgba(128, 205, 178, 0.28)';
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
        }
        // Soft felt-moss dot stipples & fallen pine needles
        for (let i = 0; i < 720; i++) {
          const x = (i * 83) % s;
          const y = (i * 127) % s;
          ctx.fillStyle = i % 3 === 0 ? '#a8e6cf' : i % 3 === 1 ? '#4d9480' : '#d5b990';
          ctx.beginPath();
          ctx.arc(x, y, i % 5 === 0 ? 2.5 : 1.6, 0, Math.PI * 2);
          ctx.fill();
        }
      },
      maxAnisotropy,
      14
    )
  );

  // Ch3: High-precision Vintage Pocket-Watch Dial Floor Texture (cream marble, gold concentric filigree, Roman numerals XII..XI, crescent moon & star motifs!)
  const clockTex = track(
    createCanvasTexture(
      1024,
      (ctx, s) => {
        const cx = s / 2;
        const cy = s / 2;
        // Creamy porcelain marble dial base
        const grad = ctx.createRadialGradient(cx, cy, 24, cx, cy, s * 0.5);
        grad.addColorStop(0, '#fffaf0');
        grad.addColorStop(0.55, '#fbf1e2');
        grad.addColorStop(0.84, '#f0e2d0');
        grad.addColorStop(1, '#d8c2a6');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, s, s);

        // Subtle marble veins
        ctx.strokeStyle = 'rgba(202, 178, 152, 0.22)';
        ctx.lineWidth = 3;
        for (let i = 0; i < 14; i++) {
          ctx.beginPath();
          ctx.arc(cx + Math.cos(i) * 140, cy + Math.sin(i * 1.4) * 140, 120 + i * 18, 0, Math.PI * 1.1);
          ctx.stroke();
        }

        // Outer & inner brushed-gold watch bezels
        const drawRing = (r: number, lw: number, color: string, dash: number[] = []) => {
          ctx.save();
          ctx.strokeStyle = color;
          ctx.lineWidth = lw;
          ctx.setLineDash(dash);
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        };
        drawRing(s * 0.475, 14, '#d9aa4b');
        drawRing(s * 0.452, 4, '#f0ce7d');
        drawRing(s * 0.345, 5, '#d4a346');
        drawRing(s * 0.328, 2, '#c8973c', [8, 8]);
        drawRing(s * 0.21, 3, 'rgba(204, 154, 62, 0.65)');

        // 60 minute ticks
        for (let i = 0; i < 60; i++) {
          const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
          const isHour = i % 5 === 0;
          ctx.strokeStyle = isHour ? '#c48f32' : 'rgba(196, 148, 66, 0.55)';
          ctx.lineWidth = isHour ? 5 : 2;
          const r0 = s * (isHour ? 0.428 : 0.438);
          const r1 = s * 0.452;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
          ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
          ctx.stroke();
        }

        // Crisp Roman numerals (XII, I .. XI)
        const numerals = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
        ctx.fillStyle = '#9c6e26';
        ctx.font = 'bold 42px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        numerals.forEach((num, i) => {
          const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
          const r = s * 0.388;
          ctx.save();
          ctx.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
          ctx.rotate(a + Math.PI / 2);
          ctx.fillText(num, 0, 0);
          ctx.restore();
        });

        // Central Star & Crescent Moon celestial engraving
        ctx.fillStyle = 'rgba(218, 174, 88, 0.26)';
        ctx.beginPath();
        ctx.arc(cx, cy, s * 0.205, 0, Math.PI * 2);
        ctx.fill();

        // 8-point compass star filigree
        ctx.fillStyle = '#d9a84c';
        ctx.beginPath();
        for (let i = 0; i < 16; i++) {
          const r = i % 2 === 0 ? s * 0.165 : s * 0.062;
          const a = (i / 16) * Math.PI * 2 - Math.PI / 2;
          const px = cx + Math.cos(a) * r;
          const py = cy + Math.sin(a) * r;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();

        // Decorative crescent moon & twinkling stars inside inner ring
        const drawStar = (x: number, y: number, r: number) => {
          ctx.fillStyle = '#d49d3b';
          ctx.beginPath();
          for (let i = 0; i < 10; i++) {
            const rad = i % 2 === 0 ? r : r * 0.42;
            const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
            const px = x + Math.cos(a) * rad;
            const py = y + Math.sin(a) * rad;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
        };
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
          drawStar(cx + Math.cos(a) * (s * 0.268), cy + Math.sin(a) * (s * 0.268), 14);
        }

        // Delicate gold clock hands frozen at dreamy midnight
        ctx.strokeStyle = '#b88228';
        ctx.lineCap = 'round';
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx, cy - s * 0.24);
        ctx.stroke();
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + s * 0.18, cy - s * 0.08);
        ctx.stroke();
        ctx.fillStyle = '#e5b858';
        ctx.beginPath();
        ctx.arc(cx, cy, 18, 0, Math.PI * 2);
        ctx.fill();
      },
      maxAnisotropy,
      1,
      true
    )
  );

  // Ch3: Dreamy Twilight Lavender-to-Starry-Blue Gradient Sky Backdrop Texture (#2b244d -> #5e4b8b)
  const twilightSkyTex = track(
    createCanvasTexture(
      512,
      (ctx, s) => {
        const g = ctx.createLinearGradient(0, 0, 0, s);
        g.addColorStop(0, '#2b244d');
        g.addColorStop(0.55, '#463872');
        g.addColorStop(1, '#5e4b8b');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, s, s);
        // Subtle twinkling golden & cream stars
        for (let i = 0; i < 140; i++) {
          const x = (Math.sin(i * 45.12) * 0.5 + 0.5) * s;
          const y = (Math.cos(i * 91.73) * 0.5 + 0.5) * s * 0.78;
          const r = i % 9 === 0 ? 2.6 : 1.3;
          ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 224, 146, 0.9)' : 'rgba(255, 248, 232, 0.75)';
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
        }
      },
      1,
      1,
      true
    )
  );
  twilightSkyTex.wrapS = THREE.ClampToEdgeWrapping;
  twilightSkyTex.wrapT = THREE.ClampToEdgeWrapping;

  // Soft additive glow Sprite texture for lanterns, crystals, and musical note projectiles
  const glowSpriteTex = track(
    createCanvasTexture(
      128,
      (ctx, s) => {
        const g = ctx.createRadialGradient(s / 2, s / 2, 2, s / 2, s / 2, s / 2);
        g.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
        g.addColorStop(0.32, 'rgba(255, 242, 210, 0.52)');
        g.addColorStop(0.7, 'rgba(255, 220, 180, 0.14)');
        g.addColorStop(1, 'rgba(255, 220, 180, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, s, s);
      },
      1,
      1,
      true
    )
  );

  // Wooden bridge planks
  const woodBridgeTex = track(
    createCanvasTexture(
      256,
      (ctx, s) => {
        ctx.fillStyle = '#c89262';
        ctx.fillRect(0, 0, s, s);
        for (let y = 0; y < s; y += 32) {
          ctx.fillStyle = y % 64 === 0 ? '#cfa072' : '#be8758';
          ctx.fillRect(0, y, s, 29);
          ctx.fillStyle = '#8b5e3b';
          ctx.fillRect(0, y + 29, s, 3);
        }
      },
      maxAnisotropy,
      2
    )
  );

  // Warm ambient-occlusion Contact Shadow radial disc
  const shadowTex = track(
    createCanvasTexture(
      128,
      (ctx, s) => {
        const g = ctx.createRadialGradient(s / 2, s / 2, 4, s / 2, s / 2, s / 2);
        g.addColorStop(0, 'rgba(58, 38, 22, 0.58)');
        g.addColorStop(0.55, 'rgba(66, 44, 26, 0.28)');
        g.addColorStop(1, 'rgba(66, 44, 26, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, s, s);
      },
      1,
      1,
      false
    )
  );

  // Ground WASD projection decal (Q1_01)
  const wasdTex = track(
    createCanvasTexture(
      512,
      (ctx, s) => {
        ctx.clearRect(0, 0, s, s);
        const cx = s / 2;
        const cy = s / 2;
        ctx.strokeStyle = 'rgba(255, 244, 214, 0.9)';
        ctx.lineWidth = 8;
        ctx.setLineDash([18, 12]);
        ctx.beginPath();
        ctx.arc(cx, cy, 205, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        const drawKey = (x: number, y: number, label: string) => {
          ctx.fillStyle = 'rgba(255, 249, 236, 0.74)';
          ctx.strokeStyle = '#e8a2b0';
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.roundRect(x - 36, y - 36, 72, 72, 18);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#5c3d2e';
          ctx.font = 'bold 38px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(label, x, y + 2);
        };
        drawKey(cx, cy - 115, 'W');
        drawKey(cx, cy + 115, 'S');
        drawKey(cx - 115, cy, 'A');
        drawKey(cx + 115, cy, 'D');
      },
      maxAnisotropy,
      1
    )
  );

  // Metal brass/gold: roughness 0.30, metalness 0.80 as specified
  const goldMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xeec15c,
      roughness: 0.3,
      metalness: 0.8,
      emissive: 0x3b2400,
      emissiveIntensity: 0.14,
    })
  );

  const brassDarkMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xc9963e,
      roughness: 0.32,
      metalness: 0.8,
      emissive: 0x261600,
      emissiveIntensity: 0.1,
    })
  );

  const woodRingMat = track(
    new THREE.MeshStandardMaterial({
      map: woodRingTex,
      roughness: 0.8,
      metalness: 0.05,
    })
  );

  const glassDomeMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xfffdf8,
      roughness: 0.08,
      metalness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
      envMapIntensity: 1.45,
    })
  );

  const contactShadowMat = track(
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.64,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );

  const wasdDecalMat = track(
    new THREE.MeshBasicMaterial({
      map: wasdTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.88,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })
  );

  const groundMats = {
    meadow: track(
      new THREE.MeshStandardMaterial({
        map: meadowTex,
        bumpMap: clayBumpTex,
        bumpScale: 0.03,
        roughness: 0.84,
        metalness: 0.05,
      })
    ),
    plaza: track(
      new THREE.MeshStandardMaterial({
        map: plazaTex,
        bumpMap: plazaBump,
        bumpScale: 0.09,
        roughness: 0.8,
        metalness: 0.05,
      })
    ),
    forest: track(
      new THREE.MeshStandardMaterial({
        map: forestTex,
        bumpMap: woolBumpTex,
        bumpScale: 0.04,
        roughness: 0.85,
        metalness: 0.05,
      })
    ),
    clocktower: track(
      new THREE.MeshStandardMaterial({
        map: clockTex,
        bumpMap: clayBumpTex,
        bumpScale: 0.02,
        roughness: 0.76,
        metalness: 0.08,
      })
    ),
    water: track(
      new THREE.MeshPhysicalMaterial({
        color: 0x72cde8,
        roughness: 0.14,
        metalness: 0.06,
        clearcoat: 0.9,
        transparent: true,
        opacity: 0.86,
      })
    ),
    wood: track(
      new THREE.MeshStandardMaterial({
        map: woodBridgeTex,
        bumpMap: clayBumpTex,
        bumpScale: 0.025,
        roughness: 0.8,
        metalness: 0.05,
      })
    ),
  };

  return {
    clay(color: number, roughness = 0.8) {
      const clampedR = Math.max(0.72, Math.min(0.88, roughness));
      const key = `${color}_${clampedR}`;
      let mat = clayCache.get(key);
      if (!mat) {
        mat = track(
          new THREE.MeshStandardMaterial({
            color,
            roughness: clampedR,
            metalness: 0.06,
            bumpMap: clayBumpTex,
            bumpScale: 0.016,
          })
        );
        clayCache.set(key, mat);
      }
      return mat;
    },
    wool(color: number) {
      let mat = woolCache.get(color);
      if (!mat) {
        mat = track(
          new THREE.MeshStandardMaterial({
            color,
            roughness: 0.85,
            metalness: 0.05,
            bumpMap: woolBumpTex,
            bumpScale: 0.06,
          })
        );
        woolCache.set(color, mat);
      }
      return mat;
    },
    woodPainted(color = 0xb58054) {
      let mat = woodCache.get(color);
      if (!mat) {
        mat = track(
          new THREE.MeshStandardMaterial({
            color,
            map: woodGrainTex,
            roughness: 0.8,
            metalness: 0.06,
          })
        );
        woodCache.set(color, mat);
      }
      return mat;
    },
    woodRingTop: () => woodRingMat,
    candy(color: number, emissive = 0x000000, emissiveIntensity = 0) {
      const key = `${color}_${emissive}_${emissiveIntensity}`;
      let mat = candyCache.get(key);
      if (!mat) {
        mat = track(
          new THREE.MeshPhysicalMaterial({
            color,
            roughness: 0.24,
            metalness: 0.06,
            clearcoat: 0.78,
            clearcoatRoughness: 0.16,
            emissive,
            emissiveIntensity,
          })
        );
        candyCache.set(key, mat);
      }
      return mat;
    },
    gold: () => goldMat,
    brassDark: () => brassDarkMat,
    bubble(color = 0xbbeeff, opacity = 0.56) {
      return track(
        new THREE.MeshPhysicalMaterial({
          color,
          roughness: 0.14,
          metalness: 0.05,
          clearcoat: 0.95,
          transparent: true,
          opacity,
          depthWrite: false,
          emissive: color,
          emissiveIntensity: 0.16,
        })
      );
    },
    glassDome: () => glassDomeMat,
    glowSpriteTex,
    twilightSkyTex,
    contactShadowMat,
    wasdDecalMat,
    groundMats,
    dispose() {
      disposables.forEach((d) => d.dispose());
    },
  };
}
