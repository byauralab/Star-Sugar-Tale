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
  starFinial: () => THREE.MeshStandardMaterial;
  musicBoxDrum: () => THREE.MeshStandardMaterial;
  spottedMushroomCap: () => THREE.MeshStandardMaterial;
  bubble: (color?: number, opacity?: number) => THREE.MeshPhysicalMaterial;
  glassDome: () => THREE.MeshPhysicalMaterial;
  waterRippleTex: THREE.CanvasTexture;
  waterBumpTex: THREE.CanvasTexture;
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

  // Ch1: Rounded pastel-pink & warm-cream concentric cobblestone plaza with rich bevel bumpMap & roughnessMap
  const drawCobblestones = (ctx: CanvasRenderingContext2D, s: number, mode: 'color' | 'bump' | 'roughness') => {
    const cx = s / 2;
    const cy = s / 2;
    // Deep warm moss-earth mortar AO base
    ctx.fillStyle = mode === 'bump' ? '#141414' : mode === 'roughness' ? '#f4f4f4' : '#7c6f55';
    ctx.fillRect(0, 0, s, s);

    if (mode === 'color') {
      // Soft mossy green blending in outer mortar seams so plaza dissolves organically into sunlit grass
      const outerGrad = ctx.createRadialGradient(cx, cy, s * 0.34, cx, cy, s * 0.5);
      outerGrad.addColorStop(0, 'rgba(116, 166, 70, 0)');
      outerGrad.addColorStop(0.68, 'rgba(112, 162, 68, 0.38)');
      outerGrad.addColorStop(1, 'rgba(104, 158, 62, 0.85)');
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
          // Soft dark AO seam outline
          ctx.strokeStyle = 'rgba(92, 68, 48, 0.38)';
          ctx.lineWidth = 4.5;
          ctx.stroke();
          // Soft pillowed inner bevel highlight
          ctx.strokeStyle = 'rgba(255, 252, 245, 0.58)';
          ctx.lineWidth = 2.2;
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

  // Ornate pastel-pink & raised-gold scrollwork drum texture + bumpMap for the Wishing Music Box!
  const drawFiligreeDrum = (ctx: CanvasRenderingContext2D, s: number, isBump: boolean) => {
    ctx.fillStyle = isBump ? '#505050' : '#f1bac7';
    ctx.fillRect(0, 0, s, s);
    if (!isBump) {
      const grad = ctx.createLinearGradient(0, 0, 0, s);
      grad.addColorStop(0, '#e8aebc');
      grad.addColorStop(0.18, '#f5c3cf');
      grad.addColorStop(0.82, '#efbac7');
      grad.addColorStop(1, '#d89ca9');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, s, s);
    }
    const repeats = 8;
    const cellW = s / repeats;
    for (let i = 0; i < repeats; i++) {
      const x0 = i * cellW;
      const xm = x0 + cellW * 0.5;
      // Top & bottom beaded gold trim bands
      ctx.strokeStyle = isBump ? '#e8e8e8' : '#e5b856';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(x0, s * 0.14);
      ctx.lineTo(x0 + cellW, s * 0.14);
      ctx.moveTo(x0, s * 0.86);
      ctx.lineTo(x0 + cellW, s * 0.86);
      ctx.stroke();

      // Baroque S-scroll golden filigree curves underneath each medallion
      ctx.strokeStyle = isBump ? '#f0f0f0' : '#dfa944';
      ctx.lineWidth = 7;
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

  // Crystal-clear refractive glass dome with glossy arc window reflections (MeshPhysicalMaterial)
  const glassDomeMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xfffef8,
      transmission: 0.85,
      thickness: 0.55,
      roughness: 0.08,
      ior: 1.45,
      metalness: 0.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      transparent: true,
      opacity: 1.0,
      envMapIntensity: 1.85,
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
        bumpScale: 0.032,
        roughness: 0.84,
        metalness: 0.05,
      })
    ),
    plaza: track(
      new THREE.MeshStandardMaterial({
        map: plazaTex,
        bumpMap: plazaBump,
        bumpScale: 0.16,
        roughnessMap: plazaRoughness,
        roughness: 0.84,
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
        color: 0x8cdcf2,
        map: waterRippleTex,
        bumpMap: waterBumpTex,
        bumpScale: 0.06,
        roughness: 0.1,
        metalness: 0.04,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
        ior: 1.33,
        transparent: true,
        opacity: 0.84,
        envMapIntensity: 1.4,
      })
    ),
    wood: track(
      new THREE.MeshStandardMaterial({
        map: woodBridgeTex,
        bumpMap: woodBridgeBump,
        bumpScale: 0.075,
        roughness: 0.78,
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
    starFinial: () => starFinialMat,
    musicBoxDrum: () => musicBoxDrumMat,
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
