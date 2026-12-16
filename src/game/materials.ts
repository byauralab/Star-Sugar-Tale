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
  timeUniform: { value: number };
  clay: (color: number, roughness?: number) => THREE.MeshStandardMaterial;
  wool: (color: number) => THREE.MeshStandardMaterial;
  woodPainted: (color?: number) => THREE.MeshStandardMaterial;
  woodRingTop: () => THREE.MeshStandardMaterial;
  candy: (color: number, emissive?: number, emissiveIntensity?: number) => THREE.MeshPhysicalMaterial;
  jelly: (color: number, emissive?: number, emissiveIntensity?: number) => THREE.MeshPhysicalMaterial;
  foliage: () => THREE.MeshStandardMaterial;
  grassTuft: () => THREE.MeshStandardMaterial;
  iridescentBubble: (tintHex?: number) => THREE.ShaderMaterial;
  shallowWater: (rockPositions?: THREE.Vector3[]) => THREE.ShaderMaterial;
  gold: () => THREE.MeshStandardMaterial;
  brassDark: () => THREE.MeshStandardMaterial;
  starFinial: () => THREE.MeshStandardMaterial;
  musicBoxDrum: () => THREE.MeshStandardMaterial;
  wicker: () => THREE.MeshStandardMaterial;
  plazaPaver: () => THREE.MeshStandardMaterial;
  spottedMushroomCap: () => THREE.MeshStandardMaterial;
  bubble: (color?: number, opacity?: number) => THREE.MeshPhysicalMaterial;
  glassDome: () => THREE.MeshPhysicalMaterial;
  waterRippleTex: THREE.CanvasTexture;
  waterBumpTex: THREE.CanvasTexture;
  sodaSeaTex: THREE.CanvasTexture;
  sodaSeaBumpTex: THREE.CanvasTexture;
  glowSpriteTex: THREE.CanvasTexture;
  twilightSkyTex: THREE.CanvasTexture;
  auroraSkyTex: THREE.CanvasTexture;
  contactShadowMat: THREE.MeshBasicMaterial;
  wasdDecalMat: THREE.MeshBasicMaterial;
  groundMats: {
    meadow: THREE.MeshStandardMaterial;
    plaza: THREE.MeshStandardMaterial;
    riverBank: THREE.MeshStandardMaterial;
    forest: THREE.MeshStandardMaterial;
    clocktower: THREE.MeshStandardMaterial;
    water: THREE.MeshPhysicalMaterial;
    wood: THREE.MeshStandardMaterial;
    sand: THREE.MeshStandardMaterial;
    sodaSea: THREE.MeshPhysicalMaterial;
    snow: THREE.MeshStandardMaterial;
    ice: THREE.MeshPhysicalMaterial;
    cocoaBrick: THREE.MeshStandardMaterial;
    brushedBrass: THREE.MeshStandardMaterial;
    auroraMarble: THREE.MeshStandardMaterial;
  };
  isSharedMaterial: (mat: THREE.Material) => boolean;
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

export function createMaterialLibrary(maxAnisotropy: number, isSoftwareGl = false): MaterialLibrary {
  const disposables: Array<{ dispose: () => void }> = [];
  const sharedMaterials = new Set<THREE.Material>();
  const clayCache = new Map<string, THREE.MeshStandardMaterial>();
  const woolCache = new Map<number, THREE.MeshStandardMaterial>();
  const woodCache = new Map<number, THREE.MeshStandardMaterial>();
  const candyCache = new Map<string, THREE.MeshPhysicalMaterial>();
  const jellyCache = new Map<string, THREE.MeshPhysicalMaterial>();
  const timeUniform = { value: 0 };

  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    if (item instanceof THREE.Material) {
      sharedMaterials.add(item);
    }
    return item;
  };

  // Tactile hand-sculpted polymer clay micro-grain bump map (removes plastic sheen)
  const clayBumpTex = track(
    createCanvasTexture(
      256,
      (ctx, s) => {
        ctx.fillStyle = '#808080';
        ctx.fillRect(0, 0, s, s);
        // Subtle hand-thumb organic dimples
        for (let i = 0; i < 160; i++) {
          const x = (Math.sin(i * 41.7 + 13.1) * 0.5 + 0.5) * s;
          const y = (Math.cos(i * 73.3 + 5.7) * 0.5 + 0.5) * s;
          const r = 6 + (i % 12);
          const g = ctx.createRadialGradient(x, y, 1, x, y, r);
          const peak = i % 2 === 0 ? 'rgba(155,155,155,0.22)' : 'rgba(100,100,100,0.22)';
          g.addColorStop(0, peak);
          g.addColorStop(1, 'rgba(128,128,128,0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
        }
        // Fine matte clay mineral grain
        for (let i = 0; i < 4200; i++) {
          const x = (Math.sin(i * 12.9898 + 1.3) * 0.5 + 0.5) * s;
          const y = (Math.cos(i * 78.233 + 2.9) * 0.5 + 0.5) * s;
          const v = 98 + (i % 60);
          ctx.fillStyle = `rgb(${v},${v},${v})`;
          ctx.fillRect(x, y, 2, 2);
        }
      },
      1,
      3,
      false
    )
  );

  // Curly felt-wool & flocked foliage bump map
  const woolBumpTex = track(
    createCanvasTexture(
      256,
      (ctx, s) => {
        ctx.fillStyle = '#747474';
        ctx.fillRect(0, 0, s, s);
        for (let i = 0; i < 460; i++) {
          const x = (i * 53) % s;
          const y = (i * 97) % s;
          const r = 4 + (i % 7);
          const g = ctx.createRadialGradient(x, y, 1, x, y, r);
          g.addColorStop(0, '#e2e2e2');
          g.addColorStop(0.68, '#909090');
          g.addColorStop(1, '#4c4c4c');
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

  // Painted warm carved cedar wood grain texture + matching bump map
  const drawCarvedWood = (ctx: CanvasRenderingContext2D, s: number, isBump: boolean) => {
    ctx.fillStyle = isBump ? '#828282' : '#a8744a';
    ctx.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 2) {
      const wave = Math.sin(y * 0.16) * 14 + Math.cos(y * 0.06) * 10 + Math.sin(y * 0.42) * 5;
      if (isBump) {
        const b = Math.max(30, Math.min(230, Math.round(128 + wave * 1.6)));
        ctx.fillStyle = `rgb(${b},${b},${b})`;
      } else {
        ctx.fillStyle = `rgb(${Math.round(166 + wave)}, ${Math.round(115 + wave * 0.78)}, ${Math.round(72 + wave * 0.58)})`;
      }
      ctx.fillRect(0, y, s, 2);
    }
    // Wood grain fibers & subtle knots
    ctx.strokeStyle = isBump ? 'rgba(38, 38, 38, 0.55)' : 'rgba(78, 46, 24, 0.34)';
    ctx.lineWidth = isBump ? 2.4 : 2;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.ellipse(36 + i * 42, 32 + ((i * 57) % 192), 16, 5.5, 0.08, 0, Math.PI * 2);
      ctx.stroke();
    }
  };

  const woodGrainTex = track(createCanvasTexture(256, (ctx, s) => drawCarvedWood(ctx, s, false), maxAnisotropy, 1, true));
  const woodGrainBumpTex = track(createCanvasTexture(256, (ctx, s) => drawCarvedWood(ctx, s, true), maxAnisotropy, 1, false));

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

  // Ch1: Deep, rich miniature flocked-meadow grass with warm moss & shadowed blade strokes (never pale/washed-out)
  const meadowTex = track(
    createCanvasTexture(
      512,
      (ctx, s) => {
        ctx.fillStyle = '#6da643';
        ctx.fillRect(0, 0, s, s);
        for (let i = 0; i < 280; i++) {
          const x = (Math.sin(i * 19.31) * 0.5 + 0.5) * s;
          const y = (Math.cos(i * 47.17) * 0.5 + 0.5) * s;
          const r = 14 + (i % 38);
          ctx.fillStyle =
            i % 3 === 0
              ? 'rgba(148, 198, 82, 0.32)'
              : i % 3 === 1
                ? 'rgba(72, 124, 44, 0.38)'
                : 'rgba(104, 158, 58, 0.28)';
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
        }
        for (let i = 0; i < 1100; i++) {
          const x = (i * 67 + (i % 13) * 11) % s;
          const y = (i * 109 + (i % 7) * 17) % s;
          ctx.fillStyle = i % 4 === 0 ? '#97ce58' : i % 3 === 0 ? '#45762b' : '#5b9238';
          ctx.fillRect(x, y, 2.4, 8.5);
          ctx.fillRect(x + 2.8, y + 2, 2, 6);
        }
      },
      maxAnisotropy,
      16
    )
  );

  // Natural warm brown dirt & fine-sand riverbank texture + pebble grain bump
  const drawRiverBank = (ctx: CanvasRenderingContext2D, s: number, isBump: boolean) => {
    ctx.fillStyle = isBump ? '#7e7e7e' : '#b28558';
    ctx.fillRect(0, 0, s, s);
    if (!isBump) {
      // Smooth moisture gradient across bank width: warm dry soil -> damp darker earth near water
      const g = ctx.createLinearGradient(0, 0, s, 0);
      g.addColorStop(0, '#a27b52');
      g.addColorStop(0.24, '#c2996a');
      g.addColorStop(0.5, '#9d744b');
      g.addColorStop(0.76, '#c2996a');
      g.addColorStop(1, '#a27b52');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, s, s);
    }
    for (let i = 0; i < 1600; i++) {
      const x = (Math.sin(i * 27.91 + 3.1) * 0.5 + 0.5) * s;
      const y = (Math.cos(i * 63.47 + 9.2) * 0.5 + 0.5) * s;
      const r = 1.2 + (i % 5) * 0.9;
      if (isBump) {
        const b = i % 2 === 0 ? 180 : 62;
        ctx.fillStyle = `rgb(${b},${b},${b})`;
      } else {
        ctx.fillStyle = i % 4 === 0 ? '#d8b688' : i % 3 === 0 ? '#7f5938' : '#9c7149';
      }
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  const riverBankTex = track(createCanvasTexture(256, (ctx, s) => drawRiverBank(ctx, s, false), maxAnisotropy, 4, true));
  const riverBankBump = track(createCanvasTexture(256, (ctx, s) => drawRiverBank(ctx, s, true), maxAnisotropy, 4, false));

  // Ch1: Rounded pastel-pink & warm-cream concentric cobblestone plaza with rich deep crevices
  const drawCobblestones = (ctx: CanvasRenderingContext2D, s: number, mode: 'color' | 'bump' | 'roughness') => {
    const cx = s / 2;
    const cy = s / 2;
    // Deep rich earth-moss mortar crevice AO base
    ctx.fillStyle = mode === 'bump' ? '#0e0e0e' : mode === 'roughness' ? '#f6f6f6' : '#5b4f3a';
    ctx.fillRect(0, 0, s, s);

    if (mode === 'color') {
      // Soft mossy green blending in outer mortar seams so plaza dissolves organically into sunlit grass
      const outerGrad = ctx.createRadialGradient(cx, cy, s * 0.34, cx, cy, s * 0.5);
      outerGrad.addColorStop(0, 'rgba(84, 132, 48, 0)');
      outerGrad.addColorStop(0.68, 'rgba(82, 130, 48, 0.42)');
      outerGrad.addColorStop(1, 'rgba(78, 126, 46, 0.9)');
      ctx.fillStyle = outerGrad;
      ctx.fillRect(0, 0, s, s);
    }

    const stoneColors = ['#f3c5c3', '#f7ead6', '#ecd5bf', '#f0b9be', '#f9f0e2', '#e9cfc0'];
    const ringRadii = [56, 102, 152, 206, 260, 314, 368, 422, 476];
    let prevR = 16;

    // Central circular medallion stone
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, 48, 0, Math.PI * 2);
    if (mode === 'bump') {
      const g = ctx.createRadialGradient(cx, cy, 10, cx, cy, 48);
      g.addColorStop(0, '#f2f2f2');
      g.addColorStop(0.82, '#cfcfcf');
      g.addColorStop(1, '#3a3a3a');
      ctx.fillStyle = g;
    } else if (mode === 'roughness') {
      ctx.fillStyle = '#bababa';
    } else {
      ctx.fillStyle = '#f7e5cf';
    }
    ctx.fill();
    ctx.restore();

    const hash = (a: number, b: number) => {
      const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
      return v - Math.floor(v);
    };

    ringRadii.forEach((outerR, rIdx) => {
      const innerR = prevR + 7;
      const midR = (innerR + outerR) / 2;
      const count = Math.max(8, Math.round((2 * Math.PI * midR) / 56));
      const angStep = (Math.PI * 2) / count;
      const offset = (rIdx % 2) * (angStep * 0.5);

      for (let j = 0; j < count; j++) {
        // Leave occasional subtle outer-ring stone gaps so grass creeps organically between pavers
        if (rIdx === ringRadii.length - 1 && hash(rIdx, j) > 0.86) continue;

        const gap = 0.036;
        const a0 = offset + j * angStep + gap;
        const a1 = offset + (j + 1) * angStep - gap;
        const colorIdx = (rIdx * 3 + j + Math.floor(hash(rIdx, j) * 2)) % stoneColors.length;
        const stoneShade = (hash(j + 11, rIdx + 5) - 0.5) * 14;

        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, outerR - 3.5, a0, a1);
        ctx.arc(cx, cy, innerR + 3.5, a1, a0, true);
        ctx.closePath();
        ctx.lineJoin = 'round';

        if (mode === 'bump') {
          // Soft outer dark shoulder -> bright convex pillowy paver top!
          ctx.fillStyle = '#ececec';
          ctx.fill();
          ctx.strokeStyle = '#707070';
          ctx.lineWidth = 7;
          ctx.stroke();
          ctx.strokeStyle = '#242424';
          ctx.lineWidth = 3;
          ctx.stroke();
        } else if (mode === 'roughness') {
          const rVal = Math.round(176 + stoneShade * 1.4);
          ctx.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
          ctx.fill();
          ctx.strokeStyle = '#ececec';
          ctx.lineWidth = 5;
          ctx.stroke();
        } else {
          // Per-stone warm color + subtle shadow bevel + top highlight + mineral speckles
          ctx.fillStyle = stoneColors[colorIdx];
          ctx.fill();
          if (stoneShade > 0) {
            ctx.fillStyle = `rgba(255, 250, 240, ${(stoneShade / 14) * 0.22})`;
            ctx.fill();
          } else {
            ctx.fillStyle = `rgba(148, 102, 82, ${(-stoneShade / 14) * 0.16})`;
            ctx.fill();
          }
          // Crisp dark crevice AO outline around every stone
          ctx.strokeStyle = 'rgba(62, 42, 28, 0.52)';
          ctx.lineWidth = 5.0;
          ctx.stroke();
          // Soft pillowed inner bevel highlight
          ctx.strokeStyle = 'rgba(255, 250, 238, 0.45)';
          ctx.lineWidth = 2.0;
          ctx.stroke();
        }
        ctx.restore();
      }
      prevR = outerR;
    });
  };

  const plazaTex = track(createCanvasTexture(1024, (ctx, s) => drawCobblestones(ctx, s, 'color'), maxAnisotropy, 1, true));
  const plazaBump = track(createCanvasTexture(1024, (ctx, s) => drawCobblestones(ctx, s, 'bump'), maxAnisotropy, 1, false));
  const plazaRoughness = track(createCanvasTexture(1024, (ctx, s) => drawCobblestones(ctx, s, 'roughness'), maxAnisotropy, 1, false));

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

  // Warm wooden bridge planks (color + crisp seam bumpMap!)
  const drawBridgeWood = (ctx: CanvasRenderingContext2D, s: number, isBump: boolean) => {
    ctx.fillStyle = isBump ? '#b8b8b8' : '#c68f5d';
    ctx.fillRect(0, 0, s, s);
    const plankH = 32;
    for (let y = 0; y < s; y += plankH) {
      const pIdx = y / plankH;
      if (!isBump) {
        const tones = ['#cf9b6b', '#bf8757', '#ca9464', '#b98050'];
        ctx.fillStyle = tones[pIdx % tones.length];
        ctx.fillRect(0, y, s, plankH - 3);
        // Subtle warm horizontal wood grain streaks
        for (let g = 3; g < plankH - 4; g += 5) {
          ctx.fillStyle = g % 2 === 0 ? 'rgba(255, 232, 200, 0.14)' : 'rgba(104, 66, 36, 0.14)';
          ctx.fillRect(0, y + g, s, 2);
        }
        // Cute brass/iron plank nail dots at ends
        ctx.fillStyle = '#6f482b';
        [18, s - 18].forEach((nx) => {
          ctx.beginPath();
          ctx.arc(nx, y + 10, 2.6, 0, Math.PI * 2);
          ctx.arc(nx, y + 20, 2.6, 0, Math.PI * 2);
          ctx.fill();
        });
        // Deep dark plank seam
        ctx.fillStyle = '#6e4729';
        ctx.fillRect(0, y + plankH - 3, s, 3);
      } else {
        ctx.fillStyle = '#e0e0e0';
        ctx.fillRect(0, y + 1, s, plankH - 5);
        ctx.fillStyle = '#202020';
        ctx.fillRect(0, y + plankH - 3, s, 3);
      }
    }
  };

  const woodBridgeTex = track(createCanvasTexture(256, (ctx, s) => drawBridgeWood(ctx, s, false), maxAnisotropy, 2, true));
  const woodBridgeBump = track(createCanvasTexture(256, (ctx, s) => drawBridgeWood(ctx, s, true), maxAnisotropy, 2, false));

  // Animated flowing stream ripple & caustic highlight textures
  const drawWaterRipples = (ctx: CanvasRenderingContext2D, s: number, isBump: boolean) => {
    ctx.fillStyle = isBump ? '#787878' : '#7fd3ec';
    ctx.fillRect(0, 0, s, s);
    // Soft translucent shallow water color bands
    if (!isBump) {
      const g = ctx.createLinearGradient(0, 0, s, 0);
      g.addColorStop(0, '#c6e8e2');
      g.addColorStop(0.14, '#88d6ee');
      g.addColorStop(0.5, '#6ec5e6');
      g.addColorStop(0.86, '#88d6ee');
      g.addColorStop(1, '#c6e8e2');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, s, s);
    }
    for (let i = 0; i < 42; i++) {
      const rx = ((i * 59) % (s - 40)) + 20;
      const ry = (i * 47) % s;
      const rw = 16 + (i % 4) * 10;
      const rh = 42 + (i % 5) * 18;
      ctx.strokeStyle = isBump ? 'rgba(235,235,235,0.45)' : 'rgba(255, 253, 246, 0.34)';
      ctx.lineWidth = isBump ? 4 : 2.5;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.bezierCurveTo(rx - rw * 0.4, ry + rh * 0.33, rx + rw * 0.4, ry + rh * 0.66, rx, ry + rh);
      ctx.stroke();
    }
  };

  const waterRippleTex = track(createCanvasTexture(256, (ctx, s) => drawWaterRipples(ctx, s, false), maxAnisotropy, 1, true));
  waterRippleTex.repeat.set(1, 5);
  const waterBumpTex = track(createCanvasTexture(256, (ctx, s) => drawWaterRipples(ctx, s, true), maxAnisotropy, 1, false));
  waterBumpTex.repeat.set(1, 5);

  // Ornate warm ivory-cream porcelain & antique raised-gold scrollwork drum texture + bumpMap for the Wishing Music Box!
  const drawFiligreeDrum = (ctx: CanvasRenderingContext2D, s: number, isBump: boolean) => {
    ctx.fillStyle = isBump ? '#4c4c4c' : '#f4e6ca';
    ctx.fillRect(0, 0, s, s);
    if (!isBump) {
      const grad = ctx.createLinearGradient(0, 0, 0, s);
      grad.addColorStop(0, '#ead8b6');
      grad.addColorStop(0.16, '#f8edd6');
      grad.addColorStop(0.82, '#f2e2c2');
      grad.addColorStop(1, '#dcc7a0');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, s, s);
    }
    const repeats = 8;
    const cellW = s / repeats;
    for (let i = 0; i < repeats; i++) {
      const x0 = i * cellW;
      const xm = x0 + cellW * 0.5;
      // Top & bottom beaded gold trim bands
      ctx.strokeStyle = isBump ? '#ededed' : '#dfaf4c';
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.moveTo(x0, s * 0.14);
      ctx.lineTo(x0 + cellW, s * 0.14);
      ctx.moveTo(x0, s * 0.86);
      ctx.lineTo(x0 + cellW, s * 0.86);
      ctx.stroke();

      // Baroque S-scroll golden filigree curves underneath each medallion
      ctx.strokeStyle = isBump ? '#f4f4f4' : '#d6a03a';
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x0 + cellW * 0.12, s * 0.72);
      ctx.bezierCurveTo(x0 + cellW * 0.25, s * 0.9, xm - cellW * 0.14, s * 0.52, xm, s * 0.76);
      ctx.bezierCurveTo(xm + cellW * 0.14, s * 0.52, x0 + cellW * 0.75, s * 0.9, x0 + cellW * 0.88, s * 0.72);
      ctx.stroke();

      // 4-point twinkling golden star motif between medallions
      const sx = x0;
      const sy = s * 0.5;
      ctx.fillStyle = isBump ? '#ffffff' : '#f4cf73';
      ctx.beginPath();
      ctx.moveTo(sx, sy - 26);
      ctx.quadraticCurveTo(sx + 4, sy - 4, sx + 22, sy);
      ctx.quadraticCurveTo(sx + 4, sy + 4, sx, sy + 26);
      ctx.quadraticCurveTo(sx - 4, sy + 4, sx - 22, sy);
      ctx.quadraticCurveTo(sx - 4, sy - 4, sx, sy - 26);
      ctx.fill();

      // Tiny accent pearls
      [0.24, 0.76].forEach((u) => {
        ctx.fillStyle = isBump ? '#ffffff' : '#fff4d8';
        ctx.beginPath();
        ctx.arc(x0 + cellW * u, s * 0.34, 7, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  };

  const filigreeTex = track(createCanvasTexture(1024, (ctx, s) => drawFiligreeDrum(ctx, s, false), maxAnisotropy, 1, true));
  const filigreeBump = track(createCanvasTexture(1024, (ctx, s) => drawFiligreeDrum(ctx, s, true), maxAnisotropy, 1, false));

  // Red toadstool mushroom cap with crisp cream-white polka spots!
  const spottedMushroomTex = track(
    createCanvasTexture(
      256,
      (ctx, s) => {
        const g = ctx.createLinearGradient(0, 0, 0, s);
        g.addColorStop(0, '#e85b4f');
        g.addColorStop(0.6, '#d94d43');
        g.addColorStop(1, '#ba3a32');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, s, s);
        ctx.fillStyle = '#fff9ee';
        const spots: Array<[number, number, number]> = [
          [42, 62, 16], [116, 48, 19], [198, 66, 15],
          [26, 134, 14], [92, 128, 18], [164, 138, 16], [228, 122, 14],
          [56, 194, 15], [134, 192, 17], [208, 196, 14],
        ];
        spots.forEach(([x, y, r]) => {
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
        });
      },
      maxAnisotropy,
      1,
      true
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

  // Brushed metallic brass/gold: roughness 0.28~0.32, metalness 0.82
  const goldMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xf0c258,
      roughness: 0.28,
      metalness: 0.82,
      bumpMap: clayBumpTex,
      bumpScale: 0.008,
      emissive: 0x3b2400,
      emissiveIntensity: 0.14,
    })
  );

  const brassDarkMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xc9943a,
      roughness: 0.32,
      metalness: 0.82,
      bumpMap: clayBumpTex,
      bumpScale: 0.01,
      emissive: 0x261600,
      emissiveIntensity: 0.1,
    })
  );

  // Softly glowing golden star finial atop the Music Box
  const starFinialMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffd768,
      roughness: 0.22,
      metalness: 0.86,
      emissive: 0xffbe38,
      emissiveIntensity: 0.34,
    })
  );

  // Pink & raised-gold filigree Music Box drum
  const musicBoxDrumMat = track(
    new THREE.MeshStandardMaterial({
      map: filigreeTex,
      bumpMap: filigreeBump,
      bumpScale: 0.085,
      roughness: 0.68,
      metalness: 0.18,
    })
  );

  // Crisp spotted red-and-white toadstool cap material
  const spottedMushroomCapMat = track(
    new THREE.MeshStandardMaterial({
      map: spottedMushroomTex,
      bumpMap: clayBumpTex,
      bumpScale: 0.014,
      roughness: 0.72,
      metalness: 0.04,
    })
  );

  const woodRingMat = track(
    new THREE.MeshStandardMaterial({
      map: woodRingTex,
      roughness: 0.8,
      metalness: 0.05,
    })
  );

  // Woven rattan wicker texture + bump for miniature Hot Air Balloon basket
  const drawWicker = (ctx: CanvasRenderingContext2D, s: number, isBump: boolean) => {
    ctx.fillStyle = isBump ? '#404040' : '#8d5c34';
    ctx.fillRect(0, 0, s, s);
    const cells = 8;
    const cell = s / cells;
    for (let row = 0; row < cells; row++) {
      for (let col = 0; col < cells; col++) {
        const x = col * cell;
        const y = row * cell;
        const horizontal = (row + col) % 2 === 0;
        const grad = horizontal
          ? ctx.createLinearGradient(x, y, x + cell, y)
          : ctx.createLinearGradient(x, y, x, y + cell);
        if (isBump) {
          grad.addColorStop(0, '#5a5a5a');
          grad.addColorStop(0.5, '#f0f0f0');
          grad.addColorStop(1, '#5a5a5a');
        } else {
          grad.addColorStop(0, '#966339');
          grad.addColorStop(0.5, '#d19b64');
          grad.addColorStop(1, '#8c5a32');
        }
        ctx.fillStyle = grad;
        ctx.fillRect(x + 2, y + 2, cell - 4, cell - 4);
      }
    }
  };
  const wickerTex = track(createCanvasTexture(256, (ctx, s) => drawWicker(ctx, s, false), maxAnisotropy, 2, true));
  const wickerBump = track(createCanvasTexture(256, (ctx, s) => drawWicker(ctx, s, true), maxAnisotropy, 2, false));
  const wickerMat = track(
    new THREE.MeshStandardMaterial({
      map: wickerTex,
      bumpMap: wickerBump,
      bumpScale: 0.085,
      roughness: 0.86,
      metalness: 0.02,
    })
  );

  // Tactile matte stone paver material for 3D InstancedMesh concentric plaza tiles
  const plazaPaverMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      bumpMap: clayBumpTex,
      bumpScale: 0.036,
      roughness: 0.84,
      metalness: 0.02,
    })
  );

  // Crystal-clear studio glass dome with bright glossy reflections and zero dark fringes
  const glassDomeMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.06,
      metalness: 0.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      transparent: true,
      opacity: 0.22,
      envMapIntensity: 2.1,
      depthWrite: false,
    })
  );

  const contactShadowMat = track(
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0,
      visible: false,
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

  // Ch4: Warm orange beach sand with fine grains & gentle wind ripples
  const drawBeachSand = (ctx: CanvasRenderingContext2D, s: number, isBump: boolean) => {
    ctx.fillStyle = isBump ? '#808080' : '#f2c185';
    ctx.fillRect(0, 0, s, s);
    // Soft wind-blown sand ripples
    for (let y = 0; y < s; y += 16) {
      ctx.strokeStyle = isBump ? 'rgba(215,215,215,0.42)' : 'rgba(255, 234, 196, 0.36)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      for (let x = 0; x <= s; x += 24) {
        const py = y + Math.sin((x / s) * Math.PI * 4 + y * 0.05) * 4.5;
        if (x === 0) ctx.moveTo(x, py);
        else ctx.lineTo(x, py);
      }
      ctx.stroke();
    }
    // Fine caramel/cream sand grain stipples
    for (let i = 0; i < 3200; i++) {
      const x = (Math.sin(i * 17.31) * 0.5 + 0.5) * s;
      const y = (Math.cos(i * 63.77) * 0.5 + 0.5) * s;
      if (isBump) {
        const v = 104 + (i % 48);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
      } else {
        ctx.fillStyle = i % 3 === 0 ? '#fce0b2' : i % 3 === 1 ? '#dc9f5e' : '#f5cc96';
      }
      ctx.fillRect(x, y, 2, 2);
    }
  };
  const sandTex = track(createCanvasTexture(512, (ctx, s) => drawBeachSand(ctx, s, false), maxAnisotropy, 6, true));
  const sandBump = track(createCanvasTexture(512, (ctx, s) => drawBeachSand(ctx, s, true), maxAnisotropy, 6, false));

  // Ch4: Semi-transparent Soda-Blue Ocean with flowing UV ripples & foamy wave crests
  const drawSodaSea = (ctx: CanvasRenderingContext2D, s: number, isBump: boolean) => {
    ctx.fillStyle = isBump ? '#787878' : '#58c9e8';
    ctx.fillRect(0, 0, s, s);
    if (!isBump) {
      const grad = ctx.createLinearGradient(0, 0, 0, s);
      grad.addColorStop(0, '#62d4f0');
      grad.addColorStop(0.5, '#46bbe2');
      grad.addColorStop(1, '#62d4f0');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, s, s);
    }
    for (let i = 0; i < 38; i++) {
      const rx = (i * 53) % s;
      const ry = (i * 71) % s;
      ctx.strokeStyle = isBump ? 'rgba(240,240,240,0.48)' : 'rgba(255, 255, 255, 0.45)';
      ctx.lineWidth = isBump ? 5 : 3.5;
      ctx.beginPath();
      ctx.arc(rx, ry, 18 + (i % 4) * 10, 0.2, Math.PI * 0.85);
      ctx.stroke();
    }
    // Sparkle soda foam dots
    for (let i = 0; i < 120; i++) {
      const x = (i * 89) % s;
      const y = (i * 41) % s;
      ctx.fillStyle = isBump ? '#dcdcdc' : 'rgba(255,255,255,0.68)';
      ctx.beginPath();
      ctx.arc(x, y, 1.5 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }
  };
  const sodaSeaTex = track(createCanvasTexture(256, (ctx, s) => drawSodaSea(ctx, s, false), maxAnisotropy, 6, true));
  const sodaSeaBumpTex = track(createCanvasTexture(256, (ctx, s) => drawSodaSea(ctx, s, true), maxAnisotropy, 6, false));

  // Ch5: Fluffy Cream-White Snow
  const snowTex = track(
    createCanvasTexture(
      512,
      (ctx, s) => {
        ctx.fillStyle = '#fbf8f3';
        ctx.fillRect(0, 0, s, s);
        for (let i = 0; i < 240; i++) {
          const x = (Math.sin(i * 21.7) * 0.5 + 0.5) * s;
          const y = (Math.cos(i * 49.3) * 0.5 + 0.5) * s;
          const r = 16 + (i % 34);
          ctx.fillStyle = i % 2 === 0 ? 'rgba(224, 236, 248, 0.34)' : 'rgba(255, 255, 255, 0.5)';
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
        }
        // Subtle crystalline snow glints
        for (let i = 0; i < 480; i++) {
          const x = (i * 79) % s;
          const y = (i * 113) % s;
          ctx.fillStyle = i % 3 === 0 ? '#ffffff' : 'rgba(188, 224, 248, 0.55)';
          ctx.fillRect(x, y, 2, 2);
        }
      },
      maxAnisotropy,
      8,
      true
    )
  );

  // Ch5: Glossy Pale-Blue Ice Rink Texture (roughness: 0.15)
  const iceTex = track(
    createCanvasTexture(
      512,
      (ctx, s) => {
        const g = ctx.createRadialGradient(s / 2, s / 2, 20, s / 2, s / 2, s * 0.55);
        g.addColorStop(0, '#dff6ff');
        g.addColorStop(0.6, '#b8e8fc');
        g.addColorStop(1, '#9ad9f5');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, s, s);
        // Delicate skate frost streaks
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.58)';
        ctx.lineWidth = 2.4;
        for (let i = 0; i < 36; i++) {
          const x0 = (i * 61) % s;
          const y0 = (i * 89) % s;
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.quadraticCurveTo(x0 + 36, y0 - 18, x0 + 82, y0 + 24);
          ctx.stroke();
        }
      },
      maxAnisotropy,
      2,
      true
    )
  );

  // Ch6: Warm Cocoa-Brown Masonry Brick Floor + Bump
  const drawCocoaBrick = (ctx: CanvasRenderingContext2D, s: number, isBump: boolean) => {
    ctx.fillStyle = isBump ? '#1e1e1e' : '#4a2e22';
    ctx.fillRect(0, 0, s, s);
    const rows = 8;
    const cols = 4;
    const bh = s / rows;
    const bw = s / cols;
    const tones = ['#7c523c', '#704834', '#865a42', '#6a4330'];
    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (bw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const bx = c * bw + offset;
        const by = r * bh;
        ctx.fillStyle = isBump ? '#dcdcdc' : tones[(r * 3 + c + 8) % tones.length];
        ctx.beginPath();
        ctx.roundRect(bx + 4, by + 4, bw - 8, bh - 8, 8);
        ctx.fill();
        if (!isBump) {
          ctx.strokeStyle = 'rgba(255, 214, 174, 0.16)';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }
    }
  };
  const cocoaBrickTex = track(createCanvasTexture(512, (ctx, s) => drawCocoaBrick(ctx, s, false), maxAnisotropy, 4, true));
  const cocoaBrickBump = track(createCanvasTexture(512, (ctx, s) => drawCocoaBrick(ctx, s, true), maxAnisotropy, 4, false));

  // Ch6: Vintage Brushed Brass Texture
  const brushedBrassTex = track(
    createCanvasTexture(
      256,
      (ctx, s) => {
        ctx.fillStyle = '#d4a348';
        ctx.fillRect(0, 0, s, s);
        for (let y = 0; y < s; y += 2) {
          const v = Math.sin(y * 0.45) * 12;
          ctx.fillStyle = `rgb(${212 + v}, ${163 + v * 0.8}, ${72 + v * 0.5})`;
          ctx.fillRect(0, y, s, 2);
        }
      },
      maxAnisotropy,
      2,
      true
    )
  );

  // Ch7: Luminous Gold-Veined Cream Marble Sanctuary Floor
  const auroraMarbleTex = track(
    createCanvasTexture(
      1024,
      (ctx, s) => {
        const cx = s / 2;
        const cy = s / 2;
        const g = ctx.createRadialGradient(cx, cy, 30, cx, cy, s * 0.5);
        g.addColorStop(0, '#fffdf9');
        g.addColorStop(0.55, '#fdf2f8');
        g.addColorStop(0.85, '#eee9ff');
        g.addColorStop(1, '#dfd6ff');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, s, s);

        // Luminous golden veins
        ctx.strokeStyle = 'rgba(240, 198, 92, 0.52)';
        ctx.lineWidth = 3.5;
        for (let i = 0; i < 16; i++) {
          ctx.beginPath();
          let px = (i * 73) % s;
          let py = 0;
          ctx.moveTo(px, py);
          for (let step = 0; step < 8; step++) {
            px += Math.sin(step * 1.4 + i) * 58;
            py += s / 8;
            ctx.lineTo(px, py);
          }
          ctx.stroke();
        }
        // Concentric sanctuary golden star rings
        [0.46, 0.34, 0.2].forEach((rf, idx) => {
          ctx.strokeStyle = idx === 0 ? '#e8bd58' : 'rgba(232, 189, 88, 0.65)';
          ctx.lineWidth = idx === 0 ? 10 : 4;
          ctx.beginPath();
          ctx.arc(cx, cy, s * rf, 0, Math.PI * 2);
          ctx.stroke();
        });
      },
      maxAnisotropy,
      1,
      true
    )
  );

  // Ch7: Aurora Pink-Lavender-Cyan Gradient Sky Dome Texture
  const auroraSkyTex = track(
    createCanvasTexture(
      512,
      (ctx, s) => {
        const g = ctx.createLinearGradient(0, 0, s * 0.4, s);
        g.addColorStop(0, '#362d6e');
        g.addColorStop(0.28, '#7b5cb8');
        g.addColorStop(0.56, '#e288c4');
        g.addColorStop(0.82, '#85d6f5');
        g.addColorStop(1, '#d8f3ff');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, s, s);

        // Flowing aurora ribbons
        for (let r = 0; r < 3; r++) {
          const rg = ctx.createLinearGradient(0, s * (0.2 + r * 0.16), s, s * (0.34 + r * 0.16));
          rg.addColorStop(0, 'rgba(134, 245, 224, 0)');
          rg.addColorStop(0.45, r === 1 ? 'rgba(255, 186, 232, 0.48)' : 'rgba(134, 245, 224, 0.42)');
          rg.addColorStop(1, 'rgba(255, 236, 150, 0)');
          ctx.fillStyle = rg;
          ctx.beginPath();
          ctx.ellipse(s * 0.5, s * (0.28 + r * 0.14), s * 0.58, s * 0.08, (r - 1) * 0.16, 0, Math.PI * 2);
          ctx.fill();
        }
        // Twinkling rainbow stars
        for (let i = 0; i < 160; i++) {
          const x = (Math.sin(i * 33.7) * 0.5 + 0.5) * s;
          const y = (Math.cos(i * 77.3) * 0.5 + 0.5) * s * 0.72;
          ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 244, 178, 0.92)' : 'rgba(255, 255, 255, 0.85)';
          ctx.beginPath();
          ctx.arc(x, y, i % 7 === 0 ? 2.6 : 1.4, 0, Math.PI * 2);
          ctx.fill();
        }
      },
      1,
      1,
      true
    )
  );
  auroraSkyTex.wrapS = THREE.ClampToEdgeWrapping;
  auroraSkyTex.wrapT = THREE.ClampToEdgeWrapping;

  const groundMats = {
    meadow: track(
      new THREE.MeshStandardMaterial({
        map: meadowTex,
        bumpMap: clayBumpTex,
        bumpScale: 0.042,
        roughness: 0.88,
        metalness: 0.02,
      })
    ),
    plaza: track(
      new THREE.MeshStandardMaterial({
        map: plazaTex,
        bumpMap: plazaBump,
        bumpScale: 0.22,
        roughnessMap: plazaRoughness,
        roughness: 0.85,
        metalness: 0.02,
      })
    ),
    riverBank: track(
      new THREE.MeshStandardMaterial({
        map: riverBankTex,
        bumpMap: riverBankBump,
        bumpScale: 0.09,
        roughness: 0.9,
        metalness: 0.02,
      })
    ),
    forest: track(
      new THREE.MeshStandardMaterial({
        map: forestTex,
        bumpMap: woolBumpTex,
        bumpScale: 0.045,
        roughness: 0.86,
        metalness: 0.03,
      })
    ),
    clocktower: track(
      new THREE.MeshStandardMaterial({
        map: clockTex,
        bumpMap: clayBumpTex,
        bumpScale: 0.024,
        roughness: 0.78,
        metalness: 0.06,
      })
    ),
    water: track(
      new THREE.MeshPhysicalMaterial({
        color: 0x4ecdc4,
        map: waterRippleTex,
        bumpMap: waterBumpTex,
        bumpScale: 0.06,
        roughness: 0.09,
        metalness: 0.04,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
        ior: 1.33,
        transparent: true,
        opacity: 0.82,
        envMapIntensity: 1.4,
      })
    ),
    wood: track(
      new THREE.MeshStandardMaterial({
        map: woodBridgeTex,
        bumpMap: woodBridgeBump,
        bumpScale: 0.095,
        roughness: 0.82,
        metalness: 0.02,
      })
    ),
    sand: track(
      new THREE.MeshStandardMaterial({
        map: sandTex,
        bumpMap: sandBump,
        bumpScale: 0.06,
        roughness: 0.88,
        metalness: 0.02,
      })
    ),
    sodaSea: track(
      new THREE.MeshPhysicalMaterial({
        color: 0x56cfe8,
        map: sodaSeaTex,
        bumpMap: sodaSeaBumpTex,
        bumpScale: 0.075,
        roughness: 0.12,
        metalness: 0.04,
        clearcoat: 0.9,
        clearcoatRoughness: 0.08,
        ior: 1.33,
        transparent: true,
        opacity: 0.78,
        envMapIntensity: 1.45,
      })
    ),
    snow: track(
      new THREE.MeshStandardMaterial({
        map: snowTex,
        bumpMap: woolBumpTex,
        bumpScale: 0.036,
        roughness: 0.88,
        metalness: 0.02,
      })
    ),
    ice: track(
      new THREE.MeshPhysicalMaterial({
        color: 0xd0f0ff,
        map: iceTex,
        roughness: 0.15,
        metalness: 0.04,
        clearcoat: 0.85,
        clearcoatRoughness: 0.08,
        ior: 1.31,
        envMapIntensity: 1.35,
      })
    ),
    cocoaBrick: track(
      new THREE.MeshStandardMaterial({
        map: cocoaBrickTex,
        bumpMap: cocoaBrickBump,
        bumpScale: 0.095,
        roughness: 0.84,
        metalness: 0.04,
      })
    ),
    brushedBrass: track(
      new THREE.MeshStandardMaterial({
        map: brushedBrassTex,
        roughness: 0.25,
        metalness: 0.85,
        emissive: 0x2a1800,
        emissiveIntensity: 0.12,
      })
    ),
    auroraMarble: track(
      new THREE.MeshStandardMaterial({
        map: auroraMarbleTex,
        bumpMap: clayBumpTex,
        bumpScale: 0.016,
        roughness: 0.35,
        metalness: 0.12,
        emissive: 0x26183b,
        emissiveIntensity: 0.08,
      })
    ),
  };

  // Shared flocked foliage material (bumpy miniature wool/flocking + vertex colors)
  const foliageMat = track(
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.88,
      metalness: 0.02,
      bumpMap: woolBumpTex,
      bumpScale: 0.055,
    })
  );

  // Shared wind-animated 3D instanced grass blade material (vertex colors + sine-wave breeze!)
  const grassTuftMat = track(
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      side: THREE.DoubleSide,
      roughness: 0.86,
      metalness: 0.02,
    })
  );
  grassTuftMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = timeUniform;
    shader.vertexShader = 'uniform float uTime;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
      #include <begin_vertex>
      float bladeH = max(0.0, position.y);
      #ifdef USE_INSTANCING
        vec2 worldPhase = instanceMatrix[3].xz;
      #else
        vec2 worldPhase = vec2(0.0);
      #endif
      float wind = sin(uTime * 2.15 + worldPhase.x * 0.45 + worldPhase.y * 0.32) * 0.11
                 + cos(uTime * 1.45 + worldPhase.x * 0.22 - worldPhase.y * 0.55) * 0.05;
      float bend = bladeH * bladeH * 2.4;
      transformed.x += wind * bend;
      transformed.z += wind * 0.65 * bend;
      `
    );
  };

  return {
    timeUniform,
    clay(color: number, roughness = 0.82) {
      const clampedR = Math.max(0.76, Math.min(0.9, roughness));
      const key = `${color}_${clampedR}`;
      let mat = clayCache.get(key);
      if (!mat) {
        mat = track(
          new THREE.MeshStandardMaterial({
            color,
            roughness: clampedR,
            metalness: 0.02,
            bumpMap: clayBumpTex,
            bumpScale: 0.024,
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
            roughness: 0.88,
            metalness: 0.02,
            bumpMap: woolBumpTex,
            bumpScale: 0.068,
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
            bumpMap: woodGrainBumpTex,
            bumpScale: 0.052,
            roughness: 0.82,
            metalness: 0.02,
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
            metalness: 0.05,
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
    jelly(color: number, emissive = 0x000000, emissiveIntensity = 0.06) {
      const key = `${color}_${emissive}_${emissiveIntensity}`;
      let mat = jellyCache.get(key);
      if (!mat) {
        mat = track(
          new THREE.MeshPhysicalMaterial({
            color,
            roughness: 0.08,
            metalness: 0.0,
            transmission: isSoftwareGl ? 0 : 0.75,
            thickness: 1.2,
            ior: 1.38,
            clearcoat: 1.0,
            clearcoatRoughness: 0.05,
            attenuationColor: new THREE.Color(color),
            attenuationDistance: 1.45,
            emissive,
            emissiveIntensity,
            transparent: true,
            opacity: isSoftwareGl ? 0.74 : 0.96,
          })
        );
        jellyCache.set(key, mat);
      }
      return mat;
    },
    foliage: () => foliageMat,
    grassTuft: () => grassTuftMat,
    iridescentBubble(tintHex = 0xffcce6) {
      // Custom Fresnel thin-film interference soap bubble shader (transparent center, pink/cyan/violet iridescent rim)
      return new THREE.ShaderMaterial({
        uniforms: {
          uTime: timeUniform,
          uTint: { value: new THREE.Color(tintHex) },
          uSunDir: { value: new THREE.Vector3(0.55, 0.75, 0.36).normalize() },
        },
        vertexShader: `
          varying vec3 vWorldNormal;
          varying vec3 vWorldPos;
          varying vec3 vLocalPos;
          uniform float uTime;

          void main() {
            vLocalPos = position;
            // Gentle organic soap-bubble wobble
            vec3 pos = position;
            float wob = sin(position.y * 4.2 + uTime * 2.4) * cos(position.x * 3.8 - uTime * 1.9) * 0.025;
            pos += normal * wob;

            vec4 worldPos = modelMatrix * vec4(pos, 1.0);
            vWorldPos = worldPos.xyz;
            vWorldNormal = normalize(mat3(modelMatrix) * normal);
            gl_Position = projectionMatrix * viewMatrix * worldPos;
          }
        `,
        fragmentShader: `
          uniform float uTime;
          uniform vec3 uTint;
          uniform vec3 uSunDir;
          varying vec3 vWorldNormal;
          varying vec3 vWorldPos;
          varying vec3 vLocalPos;

          void main() {
            vec3 N = normalize(vWorldNormal);
            vec3 V = normalize(cameraPosition - vWorldPos);
            float NdotV = abs(dot(N, V));
            float fresnel = pow(1.0 - NdotV, 2.25);

            // Thin-film pearlescent rainbow interference cycling through rose-pink, dream-lilac & aqua-cyan
            float film = (1.0 - NdotV) * 4.8 + vLocalPos.y * 2.1 + sin(vLocalPos.x * 3.4 + uTime * 1.1) * 0.6 + uTime * 0.42;
            vec3 rosePink = vec3(1.0, 0.72, 0.88);
            vec3 lilac = vec3(0.84, 0.72, 1.0);
            vec3 aqua = vec3(0.62, 0.94, 1.0);
            float t1 = 0.5 + 0.5 * sin(film);
            float t2 = 0.5 + 0.5 * cos(film * 0.8 + 1.2);
            vec3 irid = mix(mix(rosePink, lilac, t1), aqua, t2 * 0.52);

            // Crisp twin glossy studio-window specular highlights matching miniature photography
            vec3 H = normalize(uSunDir + V);
            float spec1 = pow(max(dot(N, H), 0.0), 72.0) * 1.55;
            float specSoft = pow(max(dot(N, H), 0.0), 14.0) * 0.24;
            vec3 skyDir = normalize(vec3(-0.48, 0.82, -0.32));
            float spec2 = pow(max(dot(N, normalize(skyDir + V)), 0.0), 28.0) * 0.42;

            vec3 col = mix(mix(uTint, rosePink, 0.35), irid * 1.12, clamp(fresnel * 1.3 + 0.28, 0.0, 1.0));
            col += vec3(1.0, 0.98, 0.94) * (spec1 + specSoft) + vec3(0.92, 0.96, 1.0) * spec2;

            // Crystal-clear translucent interior showing wooden bridge planks through, luminous pearlescent rim!
            float alpha = clamp(0.14 + fresnel * 0.72 + spec1 * 0.7 + spec2 * 0.28, 0.12, 0.92);
            gl_FragColor = vec4(col, alpha);
          }
        `,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
    },
    shallowWater(rockPositions: THREE.Vector3[] = []) {
      const MAX_ROCKS = 20;
      const paddedRocks: THREE.Vector3[] = [];
      for (let i = 0; i < MAX_ROCKS; i++) {
        paddedRocks.push(rockPositions[i] ? rockPositions[i].clone() : new THREE.Vector3(9999, 0, 9999));
      }
      return new THREE.ShaderMaterial({
        uniforms: {
          uTime: timeUniform,
          uSunDir: { value: new THREE.Vector3(0.55, 0.75, 0.36).normalize() },
          uRocks: { value: paddedRocks },
          uRockCount: { value: Math.min(rockPositions.length, MAX_ROCKS) },
        },
        vertexShader: `
          uniform float uTime;
          varying vec2 vUv;
          varying vec3 vWorldPos;
          varying vec3 vLocalPos;
          varying float vWave;

          void main() {
            vUv = uv;
            vLocalPos = position;
            vec3 pos = position;
            vec4 wp = modelMatrix * vec4(pos, 1.0);
            float w = sin(wp.z * 0.85 - uTime * 2.0 + wp.x * 0.5) * 0.018
                    + cos(wp.x * 1.35 + wp.z * 0.45 - uTime * 1.5) * 0.012;
            pos.z += w;
            vWave = w;
            vec4 finalWp = modelMatrix * vec4(pos, 1.0);
            vWorldPos = finalWp.xyz;
            gl_Position = projectionMatrix * viewMatrix * finalWp;
          }
        `,
        fragmentShader: `
          uniform float uTime;
          uniform vec3 uSunDir;
          uniform vec3 uRocks[20];
          uniform int uRockCount;
          varying vec2 vUv;
          varying vec3 vWorldPos;
          varying vec3 vLocalPos;
          varying float vWave;

          float hash2(vec2 p) {
            return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
          }

          float vnoise(vec2 p) {
            vec2 i = floor(p);
            vec2 f = fract(p);
            vec2 u = f * f * (3.0 - 2.0 * f);
            return mix(
              mix(hash2(i), hash2(i + vec2(1.0, 0.0)), u.x),
              mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), u.x),
              u.y
            );
          }

          void main() {
            // Exact organic S-meander matching riverBankMesh (PlaneGeometry rotated -PI/2 on X -> local -y == alongZ)
            float alongZ = -vLocalPos.y;
            float meander = sin(alongZ * 0.14) * 0.55 + cos(alongZ * 0.31) * 0.25;
            float halfWidth = 5.45;
            float signedAcross = vLocalPos.x + meander;
            float normDist = abs(signedAcross) / halfWidth; // 0 = deep center, 1 = organic sandy bank edge!
            float nShore = (vnoise(vec2(alongZ * 0.55, uTime * 0.45)) - 0.5) * 0.085;
            float edgeDist = max(0.0, 1.0 - (normDist + nShore)); // 0 at shoreline, 1 at center
            float depth = smoothstep(0.03, 0.52, edgeDist);

            // Flowing UV ripples & bright sunlit underwater caustic net
            vec2 flowUv1 = vWorldPos.xz * 0.58 + vec2(0.0, -uTime * 0.48);
            vec2 flowUv2 = vWorldPos.xz * 0.92 + vec2(uTime * 0.18, -uTime * 0.34);
            float r1 = vnoise(flowUv1 * 2.3);
            float r2 = vnoise(flowUv2 * 2.9);
            float caustic = smoothstep(0.54, 0.9, (r1 + r2) * 0.58);

            // Crystal-clear sandy shallow aqua -> luminous turquoise-cerulean center
            vec3 shallowCol = vec3(0.74, 0.92, 0.88);
            vec3 midTurq = vec3(0.36, 0.78, 0.82);
            vec3 deepTeal = vec3(0.2, 0.62, 0.72);
            vec3 waterCol = mix(shallowCol, mix(midTurq, deepTeal, smoothstep(0.35, 1.0, depth)), depth);

            // Sunlit underwater caustic highlights
            waterCol += vec3(0.55, 0.95, 0.94) * caustic * (0.24 + 0.18 * (1.0 - depth));

            // Crisp lacy double-ribbon white shoreline foam hugging the exact S-meander curve!
            float bankFoamWave = sin(edgeDist * 38.0 - uTime * 2.8 + r1 * 5.0);
            float innerRibbon = smoothstep(0.22, 0.04, edgeDist) * smoothstep(0.02, 0.08, edgeDist) * smoothstep(0.05, 0.72, bankFoamWave + 0.32);
            float outerLace = smoothstep(0.085, 0.012, edgeDist) * smoothstep(0.0, 0.022, edgeDist);
            float foam = max(innerRibbon * 0.74, outerLace * 0.94);

            // Animated lacy white foam collars wrapping around submerged/emerging river boulders!
            for (int i = 0; i < 20; i++) {
              if (i >= uRockCount) break;
              float dRock = length(vWorldPos.xz - uRocks[i].xz);
              float ring = smoothstep(1.18, 0.52, dRock) * (0.58 + 0.42 * sin(dRock * 13.0 - uTime * 3.1 + r2 * 2.5));
              foam = max(foam, ring * 0.9);
            }

            // Perturbed wave normal for sunlit golden sparkle & crisp sky Fresnel
            float nx = (r1 - 0.5) * 0.32 + (r2 - 0.5) * 0.2;
            float nz = (r2 - 0.5) * 0.32 - (r1 - 0.5) * 0.16;
            vec3 N = normalize(vec3(nx, 1.0, nz));
            vec3 V = normalize(cameraPosition - vWorldPos);
            vec3 H = normalize(uSunDir + V);
            float spec = pow(max(dot(N, H), 0.0), 48.0) * 1.25;
            float sparkle = smoothstep(0.75, 0.96, r1 * r2 * 1.68) * 0.55;
            float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.8);

            vec3 skyRefl = vec3(0.84, 0.96, 1.0);
            waterCol = mix(waterCol, skyRefl, fresnel * 0.32);
            waterCol += vec3(1.0, 0.97, 0.88) * (spec + sparkle);

            vec3 finalCol = mix(waterCol, vec3(0.98, 0.99, 0.99), clamp(foam, 0.0, 0.94));

            // Feather completely transparent beyond the organic wet sand edge so riverbanks blend naturally!
            float shoreMask = smoothstep(0.0, 0.055, edgeDist);
            float alpha = shoreMask * clamp(mix(0.24, 0.78, depth) + foam * 0.55 + spec * 0.28, 0.18, 0.95);
            gl_FragColor = vec4(finalCol, alpha);
          }
        `,
        transparent: true,
        depthWrite: false,
      });
    },
    gold: () => goldMat,
    brassDark: () => brassDarkMat,
    starFinial: () => starFinialMat,
    musicBoxDrum: () => musicBoxDrumMat,
    wicker: () => wickerMat,
    plazaPaver: () => plazaPaverMat,
    spottedMushroomCap: () => spottedMushroomCapMat,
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
    waterRippleTex,
    waterBumpTex,
    sodaSeaTex,
    sodaSeaBumpTex,
    glowSpriteTex,
    twilightSkyTex,
    auroraSkyTex,
    contactShadowMat,
    wasdDecalMat,
    groundMats,
    isSharedMaterial(mat: THREE.Material) {
      return sharedMaterials.has(mat);
    },
    dispose() {
      disposables.forEach((d) => d.dispose());
    },
  };
}
