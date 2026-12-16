import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  Compass,
  Gamepad2,
  Home,
  Lock,
  Map,
  MessageCircle,
  Music,
  Pause,
  Snowflake,
  Sparkles,
  Swords,
  Volume2,
  VolumeX,
  Wind,
  Zap,
} from 'lucide-react';
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { BLESSINGS, CHAPTER_INFO } from '../game/storyData';
import { BlessingId, ChapterId, HatId, HudSnapshot, ProjectedLabel } from '../game/types';

interface GameHudProps {
  hud: HudSnapshot;
  onAdvanceDialogue: () => void;
  onAction: (action: 'attack' | 'dash' | 'skill1' | 'skill2' | 'interact') => void;
  onAttackHold: (holding: boolean) => void;
  onJoystick: (x: number, y: number) => void;
  onOpenWorldMap: () => void;
  onOpenWardrobe: () => void;
  onOpenDecor: () => void;
  onOpenJukebox: () => void;
  onToggleMute: () => void;
  onPause: () => void;
  onTravelChapter: (ch: ChapterId) => void;
  onStartEndless: () => void;
}

interface ScreenRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

function rectsOverlap(a: ScreenRect, b: ScreenRect, pad = 0): boolean {
  return !(
    a.right + pad < b.left ||
    a.left - pad > b.right ||
    a.bottom + pad < b.top ||
    a.top - pad > b.bottom
  );
}

/** Refined miniature-clay storybook portraits matching the 3D characters */
const SpeakerPortraitSvg: React.FC<{
  speakerId: string;
  equippedHat?: HatId;
  className?: string;
}> = ({ speakerId, equippedHat = 'none', className = 'w-12 h-12' }) => {
  if (speakerId === 'bobo') {
    return (
      <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
        <defs>
          <radialGradient id="boboBg" cx="50%" cy="42%" r="58%">
            <stop offset="0%" stopColor="#fffcf5" />
            <stop offset="100%" stopColor="#f8e7d3" />
          </radialGradient>
          <linearGradient id="boboHat" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#e5dcff" />
            <stop offset="100%" stopColor="#b8a8eb" />
          </linearGradient>
        </defs>
        <rect width="80" height="80" rx="18" fill="url(#boboBg)" />
        {/* Curled ram horns */}
        <path d="M18,42 C8,37 9,23 20,25 C25,26 24,33 19,33" fill="none" stroke="#a67c5b" strokeWidth="5.2" strokeLinecap="round" />
        <path d="M62,42 C72,37 71,23 60,25 C55,26 56,33 61,33" fill="none" stroke="#a67c5b" strokeWidth="5.2" strokeLinecap="round" />
        {/* Fluffy sheep wool collar & head puffs */}
        <ellipse cx="40" cy="69" rx="22" ry="12" fill="#f7f2e8" stroke="#8c644b" strokeWidth="2.2" />
        <circle cx="24" cy="30" r="9.5" fill="#fffdf8" stroke="#8c644b" strokeWidth="2.1" />
        <circle cx="56" cy="30" r="9.5" fill="#fffdf8" stroke="#8c644b" strokeWidth="2.1" />
        <circle cx="40" cy="45" r="22" fill="#fffcf5" stroke="#8c644b" strokeWidth="2.3" />
        <circle cx="30" cy="24" r="9" fill="#fffdf8" stroke="#8c644b" strokeWidth="2" />
        <circle cx="40" cy="22" r="9.5" fill="#fffdf8" stroke="#8c644b" strokeWidth="2" />
        <circle cx="50" cy="24" r="9" fill="#fffdf8" stroke="#8c644b" strokeWidth="2" />
        {/* Striped lavender party/sleep cap */}
        <path d="M31,20 L40,4 L49,20 Z" fill="url(#boboHat)" stroke="#7c5e8a" strokeWidth="2" strokeLinejoin="round" />
        <path d="M34.5,14 L45.5,14" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" opacity="0.85" />
        <circle cx="40" cy="4.5" r="3.2" fill="#fffdf8" stroke="#7c5e8a" strokeWidth="1.5" />
        {/* Warm face */}
        <ellipse cx="40" cy="46" rx="16" ry="14" fill="#fbe2cb" />
        {/* Round golden-brown spectacles */}
        <circle cx="32.5" cy="45" r="5.6" fill="#fffdf9" fillOpacity="0.4" stroke="#82563d" strokeWidth="2.1" />
        <circle cx="47.5" cy="45" r="5.6" fill="#fffdf9" fillOpacity="0.4" stroke="#82563d" strokeWidth="2.1" />
        <line x1="38.1" y1="45" x2="41.9" y2="45" stroke="#82563d" strokeWidth="2" />
        <circle cx="32.5" cy="45" r="2.2" fill="#3f261b" />
        <circle cx="47.5" cy="45" r="2.2" fill="#3f261b" />
        <circle cx="33.4" cy="44" r="0.8" fill="#ffffff" />
        <circle cx="48.4" cy="44" r="0.8" fill="#ffffff" />
        <ellipse cx="26.5" cy="50.5" rx="3.4" ry="1.9" fill="#f59eb0" opacity="0.85" />
        <ellipse cx="53.5" cy="50.5" rx="3.4" ry="1.9" fill="#f59eb0" opacity="0.85" />
        <path d="M36.5,52 Q40,55 43.5,52" fill="none" stroke="#7c513a" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  if (speakerId === 'tuantuan') {
    return (
      <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
        <defs>
          <radialGradient id="shibaBg" cx="50%" cy="42%" r="58%">
            <stop offset="0%" stopColor="#fffcf4" />
            <stop offset="100%" stopColor="#fce7cc" />
          </radialGradient>
        </defs>
        <rect width="80" height="80" rx="18" fill="url(#shibaBg)" />
        {/* Shiba ears */}
        <polygon points="18,36 22,14 35,28" fill="#e59d56" stroke="#7d4f32" strokeWidth="2.2" strokeLinejoin="round" />
        <polygon points="22,31 24.5,20 31.5,27" fill="#f9d0c2" />
        <polygon points="62,36 58,14 45,28" fill="#e59d56" stroke="#7d4f32" strokeWidth="2.2" strokeLinejoin="round" />
        <polygon points="58,31 55.5,20 48.5,27" fill="#f9d0c2" />
        {/* Tiny puffy baker chef hat */}
        <path d="M31,20 C27,13 33,8 40,10 C47,8 53,13 49,20 Z" fill="#fffdf9" stroke="#8f6d58" strokeWidth="1.9" />
        <rect x="31" y="18.5" width="18" height="4.5" rx="2" fill="#fff5e6" stroke="#8f6d58" strokeWidth="1.7" />
        {/* Body & face */}
        <ellipse cx="40" cy="70" rx="21" ry="12" fill="#e8a45e" stroke="#7d4f32" strokeWidth="2.2" />
        <circle cx="40" cy="45" r="22" fill="#eba55e" stroke="#7d4f32" strokeWidth="2.3" />
        <path d="M21,49 C23,39 33,40 40,42 C47,40 57,39 59,49 C58,60 50,66 40,66 C30,66 22,60 21,49 Z" fill="#fff7e8" />
        {/* Cute white Shiba eyebrows */}
        <ellipse cx="31.5" cy="36.5" rx="3" ry="1.8" fill="#fff7e8" />
        <ellipse cx="48.5" cy="36.5" rx="3" ry="1.8" fill="#fff7e8" />
        <circle cx="31.5" cy="43" r="3" fill="#3f261b" />
        <circle cx="48.5" cy="43" r="3" fill="#3f261b" />
        <circle cx="32.6" cy="41.8" r="1.1" fill="#ffffff" />
        <circle cx="49.6" cy="41.8" r="1.1" fill="#ffffff" />
        <ellipse cx="40" cy="48.5" rx="3.4" ry="2.4" fill="#523120" />
        <ellipse cx="25" cy="49.5" rx="3.8" ry="2.1" fill="#f59eb0" opacity="0.85" />
        <ellipse cx="55" cy="49.5" rx="3.8" ry="2.1" fill="#f59eb0" opacity="0.85" />
        <path d="M35.5,53.5 Q40,57 44.5,53.5" fill="none" stroke="#7d4f32" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  // Exquisite protagonist ("糖糖") portrait closely matching createPlayerRig 3D model:
  // Fluffy cream-ivory marshmallow hair with twin round side puffs & 3 bangs, sage-mint tunic, chunky knit cream scarf & tail, glossy eyes, and live equipped hat!
  return (
    <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
      <defs>
        <radialGradient id="heroBg" cx="50%" cy="38%" r="60%">
          <stop offset="0%" stopColor="#fffdf7" />
          <stop offset="68%" stopColor="#fdecf0" />
          <stop offset="100%" stopColor="#f8d6df" />
        </radialGradient>
        <radialGradient id="heroSkin" cx="46%" cy="38%" r="62%">
          <stop offset="0%" stopColor="#ffefe1" />
          <stop offset="72%" stopColor="#fce0c8" />
          <stop offset="100%" stopColor="#f3c8a7" />
        </radialGradient>
        <linearGradient id="heroHair" x1="20%" y1="5%" x2="80%" y2="95%">
          <stop offset="0%" stopColor="#fff9ec" />
          <stop offset="52%" stopColor="#f3e2c4" />
          <stop offset="100%" stopColor="#e2cba6" />
        </linearGradient>
        <linearGradient id="heroTunic" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#d5e4ca" />
          <stop offset="100%" stopColor="#b2c8a4" />
        </linearGradient>
        <linearGradient id="heroScarf" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#f0d9ba" />
          <stop offset="100%" stopColor="#d9b68c" />
        </linearGradient>
        <linearGradient id="heroGold" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fff1a8" />
          <stop offset="55%" stopColor="#f5c451" />
          <stop offset="100%" stopColor="#d99426" />
        </linearGradient>
      </defs>

      {/* Soft pastel storybook backdrop */}
      <rect width="80" height="80" rx="18" fill="url(#heroBg)" />
      {/* Tiny subtle warm sparkles */}
      <circle cx="12" cy="15" r="1.5" fill="#fffaf0" opacity="0.9" />
      <circle cx="69" cy="18" r="1.8" fill="#ffd988" opacity="0.85" />
      <circle cx="67" cy="64" r="1.4" fill="#fffaf0" opacity="0.8" />

      {/* Sage-mint tunic shoulders & collar trim (matches tunicMat 0xc7d7bc) */}
      <path
        d="M17,80 C18,65 27,59 40,59 C53,59 62,65 63,80 Z"
        fill="url(#heroTunic)"
        stroke="#7b5642"
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      <path d="M27,67 Q40,72 53,67" fill="none" stroke="#e5f0da" strokeWidth="2.2" strokeLinecap="round" />

      {/* Chunky oatmeal knitted scarf & right-side dangling tail (matches scarf & scarfTail) */}
      <path
        d="M23,60 C27,66 53,66 57,60 C59,64 56,70 40,70 C24,70 21,64 23,60 Z"
        fill="url(#heroScarf)"
        stroke="#7e5742"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M49,64 C54,65 56,71 54,77 C51,78 48,76 47,72 Z"
        fill="#d8b085"
        stroke="#7e5742"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />

      {/* Signature 3D Hero Twin Round Fluffy Ear-Side Hair Puffs (matches bangOffsets [-0.44] & [+0.44]) */}
      <circle cx="18.5" cy="43.5" r="9.5" fill="url(#heroHair)" stroke="#845c44" strokeWidth="2.1" />
      <circle cx="61.5" cy="43.5" r="9.5" fill="url(#heroHair)" stroke="#845c44" strokeWidth="2.1" />
      {/* Soft top hair sheen on side puffs */}
      <ellipse cx="16.5" cy="40" rx="3.2" ry="2" fill="#fffaf0" opacity="0.7" />
      <ellipse cx="60" cy="40" rx="3.2" ry="2" fill="#fffaf0" opacity="0.7" />

      {/* Back Hair Crown Cap */}
      <ellipse cx="40" cy="36" rx="22.5" ry="20.5" fill="url(#heroHair)" stroke="#845c44" strokeWidth="2.2" />

      {/* Plump Soft-Clay Face */}
      <ellipse cx="40" cy="44.5" rx="18.5" ry="16.8" fill="url(#heroSkin)" stroke="#845c44" strokeWidth="2.1" />
      {/* Delicate forehead highlight */}
      <ellipse cx="36" cy="38" rx="6.5" ry="3.2" fill="#fff6ec" opacity="0.45" />

      {/* Three Sculpted Fluffy Cream Bangs matching 3D bangOffsets */}
      <circle cx="28.5" cy="29.5" r="8.2" fill="url(#heroHair)" stroke="#845c44" strokeWidth="1.9" />
      <circle cx="51.5" cy="29.5" r="8.2" fill="url(#heroHair)" stroke="#845c44" strokeWidth="1.9" />
      <circle cx="40" cy="27.5" r="9.6" fill="url(#heroHair)" stroke="#845c44" strokeWidth="2" />
      {/* Blend inner seams of bangs so they look plump and sculpted */}
      <path
        d="M22,31 C24,20 56,20 58,31 C53,33.5 47.5,33 44.5,30.5 C42,33.5 38,33.5 35.5,30.5 C32.5,33 27,33.5 22,31 Z"
        fill="url(#heroHair)"
      />
      {/* Crisp specular clay hair shine */}
      <path d="M31,23.5 Q40,19.5 49,23.5" fill="none" stroke="#fffdf7" strokeWidth="2.8" strokeLinecap="round" opacity="0.85" />

      {/* Glossy Expressive Chibi Eyes */}
      <g>
        {/* Left eye */}
        <ellipse cx="31.5" cy="44.8" rx="3.5" ry="4.2" fill="#3a2319" />
        <ellipse cx="31.5" cy="46.6" rx="2.1" ry="1.3" fill="#6f4632" />
        <circle cx="30.2" cy="43.1" r="1.45" fill="#ffffff" />
        <circle cx="33" cy="45.8" r="0.7" fill="#ffffff" opacity="0.9" />
        <path d="M27.6,41.6 Q31.2,39.6 34.8,41.4" fill="none" stroke="#5b3726" strokeWidth="1.4" strokeLinecap="round" />

        {/* Right eye */}
        <ellipse cx="48.5" cy="44.8" rx="3.5" ry="4.2" fill="#3a2319" />
        <ellipse cx="48.5" cy="46.6" rx="2.1" ry="1.3" fill="#6f4632" />
        <circle cx="47.2" cy="43.1" r="1.45" fill="#ffffff" />
        <circle cx="50" cy="45.8" r="0.7" fill="#ffffff" opacity="0.9" />
        <path d="M45.2,41.4 Q48.8,39.6 52.4,41.6" fill="none" stroke="#5b3726" strokeWidth="1.4" strokeLinecap="round" />
      </g>

      {/* Soft Rosy Peach Cheeks + Highlight Dots */}
      <ellipse cx="25.2" cy="49.8" rx="4.2" ry="2.4" fill="#f698aa" opacity="0.78" />
      <ellipse cx="54.8" cy="49.8" rx="4.2" ry="2.4" fill="#f698aa" opacity="0.78" />
      <circle cx="24" cy="49.2" r="0.9" fill="#ffe6ec" opacity="0.9" />
      <circle cx="53.6" cy="49.2" r="0.9" fill="#ffe6ec" opacity="0.9" />

      {/* Sweet Curved Smile */}
      <path d="M36.5,51.2 Q40,54.8 43.5,51.2" fill="none" stroke="#7d4c37" strokeWidth="2.1" strokeLinecap="round" />

      {/* Live Equipped Hat Accessories matching the 3D protagonist */}
      {equippedHat === 'none' && (
        <path d="M40,17 C38.5,11.5 44,9.5 45.5,13.5 C46,15 43.5,16.5 41.5,16.5" fill="none" stroke="#845c44" strokeWidth="2" strokeLinecap="round" />
      )}
      {equippedHat === 'leaf' && (
        <g>
          <path d="M40,18 L40,11" stroke="#5d8e46" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M40,13 C33,7 27,10 31,15 C34,17.5 38,16 40,13 Z" fill="#8fd46a" stroke="#4f7c3c" strokeWidth="1.6" />
          <path d="M40,13 C46,6 53,9 49,14.5 C46,17 42,16 40,13 Z" fill="#a8e27c" stroke="#4f7c3c" strokeWidth="1.6" />
        </g>
      )}
      {equippedHat === 'catears' && (
        <g>
          <polygon points="21,25 22,8 34,19" fill="#fff5e6" stroke="#845c44" strokeWidth="2" strokeLinejoin="round" />
          <polygon points="23.5,21.5 24,13 30.5,18.5" fill="#f9a7bc" />
          <polygon points="59,25 58,8 46,19" fill="#fff5e6" stroke="#845c44" strokeWidth="2" strokeLinejoin="round" />
          <polygon points="56.5,21.5 56,13 49.5,18.5" fill="#f9a7bc" />
        </g>
      )}
      {equippedHat === 'bow' && (
        <g>
          <path d="M40,17 C31,9 23,13 27,20 C30,24 37,21 40,17 Z" fill="#ff84a6" stroke="#8e3f58" strokeWidth="1.8" />
          <path d="M40,17 C49,9 57,13 53,20 C50,24 43,21 40,17 Z" fill="#ff84a6" stroke="#8e3f58" strokeWidth="1.8" />
          <circle cx="40" cy="17.5" r="3.6" fill="#ffaac2" stroke="#8e3f58" strokeWidth="1.7" />
        </g>
      )}
      {equippedHat === 'starclip' && (
        <polygon
          points="27,19 29,23.5 34,24 30.2,27.2 31.3,32 27,29.5 22.7,32 23.8,27.2 20,24 25,23.5"
          fill="url(#heroGold)"
          stroke="#9c681c"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      )}
      {(equippedHat === 'crown' || equippedHat === 'goldcrown') && (
        <g>
          <path
            d="M28,20 L26,9 L34.5,14.5 L40,6.5 L45.5,14.5 L54,9 L52,20 Z"
            fill="url(#heroGold)"
            stroke="#8e5f18"
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <circle cx="40" cy="15.5" r="2.2" fill={equippedHat === 'goldcrown' ? '#ff5c8a' : '#7ad6f5'} />
          <circle cx="33" cy="16.5" r="1.4" fill="#fffdf5" />
          <circle cx="47" cy="16.5" r="1.4" fill="#fffdf5" />
        </g>
      )}
    </svg>
  );
};

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  onAdvanceDialogue,
  onAction,
  onAttackHold,
  onJoystick,
  onOpenWorldMap,
  onOpenWardrobe,
  onOpenDecor,
  onOpenJukebox,
  onToggleMute,
  onPause,
  onTravelChapter,
  onStartEndless,
}) => {
  const [showChapterMenu, setShowChapterMenu] = useState(false);
  const [questCollapsed, setQuestCollapsed] = useState(false);

  // Refs for live HUD safe-zone collision measurement (so floating 3D labels NEVER overlap UI cards/buttons)
  const topLeftRef = useRef<HTMLDivElement | null>(null);
  const topRightRef = useRef<HTMLDivElement | null>(null);
  const bossInlineRef = useRef<HTMLDivElement | null>(null);
  const bossCompactRef = useRef<HTMLDivElement | null>(null);
  const bottomDockRef = useRef<HTMLDivElement | null>(null);
  const [hudAvoidRects, setHudAvoidRects] = useState<ScreenRect[]>([]);
  const [viewportSize, setViewportSize] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 720,
  }));

  // Auto-enable ergonomic Dual-Thumb ARPG mode on touch screens & narrow mobile viewports
  const [showTouchPad, setShowTouchPad] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 900 : false
  );
  const manualToggleRef = useRef(false);

  // Left Floating Dynamic Thumbstick state with dedicated pointerId for true multi-touch
  const [joyActive, setJoyActive] = useState(false);
  const [joyCenterOffset, setJoyCenterOffset] = useState({ x: 0, y: 0 });
  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0 });
  const joyPointerIdRef = useRef<number | null>(null);
  const joyOriginClientRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const onResize = () => {
      setViewportSize({ w: window.innerWidth, h: window.innerHeight });
      if (manualToggleRef.current) return;
      const mobileLike = window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 900;
      setShowTouchPad(mobileLike);
    };
    const onFirstTouch = (e: PointerEvent) => {
      if (manualToggleRef.current) return;
      if (e.pointerType === 'touch') {
        setShowTouchPad(true);
      }
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('pointerdown', onFirstTouch, { passive: true });
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointerdown', onFirstTouch);
    };
  }, []);

  // Measure live HUD card bounding rects whenever layout-affecting HUD states change
  const hasBoss = Boolean(hud.boss);
  const hasCold = Boolean(hud.activeStage?.mechanics.includes('cold'));
  const hasActivePrompt = Boolean(hud.activePrompt);
  const hasActiveDialogue = Boolean(hud.dialogue);
  useLayoutEffect(() => {
    const rects: ScreenRect[] = [];
    const nodes = [
      topLeftRef.current,
      topRightRef.current,
      bossInlineRef.current,
      bossCompactRef.current,
      bottomDockRef.current,
    ];
    for (const el of nodes) {
      if (!el) continue;
      const r = el.getBoundingClientRect();
      if (r.width > 4 && r.height > 4) {
        rects.push({ left: r.left, top: r.top, right: r.right, bottom: r.bottom });
      }
    }
    if (showTouchPad && !hasActiveDialogue) {
      // Reserve bottom-left joystick & bottom-right action arc safe zones
      rects.push({ left: 0, top: viewportSize.h - 178, right: 174, bottom: viewportSize.h });
      rects.push({ left: viewportSize.w - 216, top: viewportSize.h - 236, right: viewportSize.w, bottom: viewportSize.h });
    }
    setHudAvoidRects(rects);
  }, [
    viewportSize.w,
    viewportSize.h,
    questCollapsed,
    showTouchPad,
    hasBoss,
    hasCold,
    hasActivePrompt,
    hasActiveDialogue,
    hud.chapter,
    hud.tower.active,
    hud.canSwitchChapters,
  ]);

  const hpPct = Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100));
  const expPct = Math.max(0, Math.min(100, (hud.exp / Math.max(1, hud.expToNext)) * 100));

  const resetJoy = () => {
    joyPointerIdRef.current = null;
    joyOriginClientRef.current = null;
    setJoyActive(false);
    setJoyCenterOffset({ x: 0, y: 0 });
    setJoyKnob({ x: 0, y: 0 });
    onJoystick(0, 0);
  };

  // Always release joystick if dialogue opens, touchpad hides, window blurs, or component unmounts
  const hasDialogue = Boolean(hud.dialogue);
  useEffect(() => {
    if (hasDialogue || !showTouchPad) {
      resetJoy();
    }
  }, [hasDialogue, showTouchPad]);

  useEffect(() => {
    const onGlobalRelease = () => {
      if (joyPointerIdRef.current !== null) {
        resetJoy();
      }
    };
    const onPointerUpGlobal = (e: PointerEvent) => {
      if (joyPointerIdRef.current !== null && e.pointerId === joyPointerIdRef.current) {
        resetJoy();
      }
    };
    window.addEventListener('blur', onGlobalRelease);
    document.addEventListener('visibilitychange', onGlobalRelease);
    window.addEventListener('pointerup', onPointerUpGlobal);
    window.addEventListener('pointercancel', onPointerUpGlobal);
    return () => {
      window.removeEventListener('blur', onGlobalRelease);
      document.removeEventListener('visibilitychange', onGlobalRelease);
      window.removeEventListener('pointerup', onPointerUpGlobal);
      window.removeEventListener('pointercancel', onPointerUpGlobal);
      onJoystick(0, 0);
    };
  }, []);

  const handleJoyStart = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    // Cleanly take over even if a previous pointer somehow failed to fire pointerup on iOS Safari
    joyPointerIdRef.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture is unavailable
    }

    const rect = e.currentTarget.getBoundingClientRect();
    const restX = rect.left + rect.width / 2;
    const restY = rect.top + rect.height / 2;
    const offsetX = Math.max(-22, Math.min(22, e.clientX - restX));
    const offsetY = Math.max(-22, Math.min(22, e.clientY - restY));

    joyOriginClientRef.current = { x: restX + offsetX, y: restY + offsetY };
    setJoyCenterOffset({ x: offsetX, y: offsetY });
    setJoyActive(true);
    updateJoy(e.clientX, e.clientY);
  };

  const handleJoyMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerIdRef.current !== e.pointerId || !joyOriginClientRef.current) return;
    e.preventDefault();
    updateJoy(e.clientX, e.clientY);
  };

  const handleJoyEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerIdRef.current !== null && e.pointerId !== joyPointerIdRef.current) return;
    resetJoy();
  };

  const updateJoy = (cx: number, cy: number) => {
    if (!joyOriginClientRef.current) return;
    const maxR = 42;
    const dx = cx - joyOriginClientRef.current.x;
    const dy = cy - joyOriginClientRef.current.y;
    const len = Math.hypot(dx, dy);
    const clamped = Math.min(maxR, len);
    const ang = Math.atan2(dy, dx);
    const kx = Math.cos(ang) * clamped;
    const ky = Math.sin(ang) * clamped;
    setJoyKnob({ x: kx, y: ky });
    onJoystick(kx / maxR, -ky / maxR);
  };

  const fireTouchAction = (action: 'attack' | 'dash' | 'skill1' | 'skill2' | 'interact') => (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    onAction(action);
  };

  const activeLine = hud.dialogue ? hud.dialogue.lines[hud.dialogue.index] : null;

  /** Automatically adapt keyboard prompt strings into touch-friendly text when playing with virtual controls */
  const formatControlText = (text: string): string => {
    if (!showTouchPad) return text;
    return text
      .replace(/按\s*\[?WASD\]?/g, '滑动左摇杆')
      .replace(/按下?\s*\[?J\]?/g, '点「挥击」')
      .replace(/按下?\s*\[?K\]?/g, '点「冲刺」')
      .replace(/按下?\s*\[?L\]?/g, '点「旋风」')
      .replace(/按下?\s*\[?U\]?/g, '点「星光」')
      .replace(/按下?\s*\[?E\]?/g, '点右侧按钮')
      .replace(/\[E\]\s*/g, '点击 ')
      .replace(/\[J\]\s*/g, '挥击 ')
      .replace(/随时按\s*Esc\s*暂停或返回/g, '点右上角暂停');
  };

  const hasChargedHeavy = hud.unlockedSkills.includes('charged_heavy');

  // Filter & de-overlap world-space projected labels so they NEVER cover HUD cards, buttons, or each other
  const safeProjectedLabels = useMemo<ProjectedLabel[]>(() => {
    const out: ProjectedLabel[] = [];
    const placedNonDamageRects: ScreenRect[] = [];
    const vw = viewportSize.w;
    const vh = viewportSize.h;

    for (const lbl of hud.projectedLabels) {
      if (lbl.kind === 'damage' || lbl.kind === 'pickup') {
        // Keep damage numbers inside viewport and clear of top-left/top-right HUD chrome
        const dmgRect: ScreenRect = { left: lbl.x - 28, top: lbl.y - 14, right: lbl.x + 28, bottom: lbl.y + 14 };
        if (hudAvoidRects.some((r) => rectsOverlap(dmgRect, r, 4))) continue;
        out.push(lbl);
        continue;
      }

      // Hide world markers/prompts cleanly while dialogue overlay is open
      if (activeLine) continue;

      const textStr = lbl.kind === 'npc_mark' ? lbl.subtext ?? lbl.text : formatControlText(lbl.text);
      const halfW =
        lbl.kind === 'npc_mark'
          ? Math.max(40, Math.min(82, textStr.length * 7 + 20))
          : lbl.kind === 'emote'
            ? 28
            : Math.max(54, Math.min(140, textStr.length * 6.8 + 24));
      const boxH = lbl.kind === 'npc_mark' ? 62 : 36;

      let x = lbl.x;
      let y = lbl.y;

      // Reject off-screen / edge-clipped markers
      if (x < halfW + 10 || x > vw - halfW - 10 || y < boxH + 10 || y > vh - 12) continue;

      // De-overlap against previously placed world labels
      for (const prev of placedNonDamageRects) {
        const cur: ScreenRect = { left: x - halfW, top: y - boxH, right: x + halfW, bottom: y };
        if (rectsOverlap(cur, prev, 6)) {
          y = prev.top - 8;
        }
      }

      const finalRect: ScreenRect = { left: x - halfW, top: y - boxH, right: x + halfW, bottom: y };
      if (finalRect.top < 8) continue;

      // Hide if overlapping ANY fixed HUD card, button bar, boss bar, or touch pad zone
      if (hudAvoidRects.some((r) => rectsOverlap(finalRect, r, 10))) continue;

      placedNonDamageRects.push(finalRect);
      out.push(x === lbl.x && y === lbl.y ? lbl : { ...lbl, x, y });
    }
    return out;
  }, [hud.projectedLabels, hudAvoidRects, activeLine, viewportSize.w, viewportSize.h, showTouchPad]);

  const safeEnemyBars = useMemo(() => {
    return hud.enemyBars.filter((eb) => {
      const r: ScreenRect = { left: eb.x - 30, top: eb.y - 24, right: eb.x + 30, bottom: eb.y };
      return !hudAvoidRects.some((hr) => rectsOverlap(r, hr, 6));
    });
  }, [hud.enemyBars, hudAvoidRects]);

  return (
    <div className="fixed inset-0 z-10 pointer-events-none overflow-hidden">
      {/* ==================== LAYER 0: WORLD-SPACE OVERHEAD BARS & SAFE-ZONE PROJECTED LABELS ==================== */}
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
        {safeEnemyBars.map((eb) => (
          <div
            key={eb.id}
            style={{
              transform: `translate3d(${eb.x}px, ${eb.y}px, 0) translate(-50%, -100%)`,
            }}
            className="absolute top-0 left-0 w-14 flex flex-col gap-0.5 pointer-events-none"
          >
            {(eb.shieldRatio ?? 0) > 0 && (
              <div className="h-1 bg-[#2b3b4c]/70 rounded-full overflow-hidden border border-white/60">
                <div className="h-full bg-[#7be8ff]" style={{ width: `${Math.round((eb.shieldRatio ?? 0) * 100)}%` }} />
              </div>
            )}
            <div className="h-1.5 bg-[#4a3226]/75 rounded-full overflow-hidden border border-white/70">
              <div
                className={`h-full ${eb.isElite ? 'bg-[#ff729f]' : 'bg-[#ff9cb9]'}`}
                style={{ width: `${Math.round(eb.hpRatio * 100)}%` }}
              />
            </div>
            {eb.staggerRatio !== undefined && (
              <div className="h-1 bg-[#4a3226]/75 rounded-full overflow-hidden border border-white/50">
                <div
                  className={`h-full ${eb.stunned ? 'bg-[#ff6b8b]' : 'bg-[#ffd24a]'}`}
                  style={{ width: `${eb.stunned ? 100 : Math.round((eb.staggerRatio ?? 0) * 100)}%` }}
                />
              </div>
            )}
          </div>
        ))}

        {safeProjectedLabels.map((lbl) => {
          if (lbl.kind === 'damage' || lbl.kind === 'pickup') {
            return (
              <div
                key={lbl.id}
                style={{
                  transform: `translate3d(${lbl.x}px, ${lbl.y}px, 0) translate(-50%, -50%) scale(${lbl.scale ?? 1})`,
                  opacity: lbl.opacity,
                  color: lbl.color ?? '#fffdf7',
                }}
                className="absolute top-0 left-0 font-mono-num font-black text-base sm:text-lg md:text-xl whitespace-nowrap [text-shadow:0_2px_6px_rgba(92,61,46,0.75)]"
              >
                {lbl.text}
              </div>
            );
          }

          if (lbl.kind === 'emote') {
            return (
              <div
                key={lbl.id}
                style={{
                  transform: `translate3d(${lbl.x}px, ${lbl.y}px, 0) translate(-50%, -100%)`,
                  opacity: lbl.opacity,
                }}
                className="absolute top-0 left-0 clay-surface rounded-2xl px-2.5 py-0.5 sm:px-3 sm:py-1 text-sm sm:text-base font-black text-[#d96182] animate-float-bob"
              >
                {lbl.text}
              </div>
            );
          }

          if (lbl.kind === 'npc_mark') {
            return (
              <div
                key={lbl.id}
                style={{
                  transform: `translate3d(${lbl.x}px, ${lbl.y}px, 0) translate(-50%, -100%)`,
                }}
                className="absolute top-0 left-0 flex flex-col items-center animate-float-bob"
              >
                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#ffd66b] border-2 border-[#fffaf0] shadow-md flex items-center justify-center font-black text-base sm:text-lg text-[#6e4516]">
                  !
                </div>
                {lbl.subtext && (
                  <span className="mt-0.5 text-[10px] sm:text-[11px] font-bold text-[#5c3d2e] bg-[#fff9ee]/95 border border-[#f2c4cc] px-1.5 sm:px-2 py-0.5 rounded-lg whitespace-nowrap">
                    {lbl.subtext}
                  </span>
                )}
              </div>
            );
          }

          return (
            <div
              key={lbl.id}
              style={{
                transform: `translate3d(${lbl.x}px, ${lbl.y}px, 0) translate(-50%, -100%)`,
                opacity: lbl.opacity,
              }}
              className={`absolute top-0 left-0 px-2.5 sm:px-3 py-1 rounded-xl text-[11px] sm:text-xs font-bold whitespace-nowrap shadow-md ${
                lbl.highlight
                  ? 'bg-[#fff8ea] text-[#5c3d2e] border-2 border-[#f2be7a]'
                  : 'bg-[#5c3d2e]/92 text-[#fff9ee] border border-[#f2c4cc]/60'
              }`}
            >
              {formatControlText(lbl.text)}
            </div>
          );
        })}
      </div>

      {/* ==================== LAYER 1: FIXED PERIMETER HUD (ZERO OVERLAP FLOW) ==================== */}
      <div className="relative z-20 flex flex-col pointer-events-none">
        {/* TOP PERIMETER CLUSTER (SAFE-AREA AWARE) */}
        <div
          className="flex items-start justify-between gap-2 sm:gap-4"
          style={{
            paddingTop: 'max(0.6rem, env(safe-area-inset-top))',
            paddingLeft: 'max(0.6rem, env(safe-area-inset-left))',
            paddingRight: 'max(0.6rem, env(safe-area-inset-right))',
          }}
        >
          {/* Top-Left: Cozy Cream Status Card & Collapsible Quest Tracker */}
          <div
            ref={topLeftRef}
            className="flex flex-col gap-1.5 sm:gap-2 min-w-0 w-[192px] sm:w-[298px] md:w-[322px] shrink-0"
          >
            <div className="clay-surface rounded-[18px] sm:rounded-[22px] p-2 sm:p-2.5 flex items-center gap-2 sm:gap-3">
              {/* Refined Hand-Crafted Protagonist Portrait Medallion */}
              <div className="w-11 h-11 sm:w-14 sm:h-14 rounded-xl sm:rounded-2xl bg-gradient-to-br from-[#fffaf2] to-[#fde4ea] border-2 border-[#f3bcc7] shadow-inner overflow-hidden flex items-center justify-center shrink-0">
                <SpeakerPortraitSvg
                  speakerId="player"
                  equippedHat={hud.equippedHat}
                  className="w-full h-full"
                />
              </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1 sm:gap-1.5 text-[10px] sm:text-xs font-bold text-[#614132] whitespace-nowrap">
                <span className="font-mono-num text-[#d65b7d]">Lv.{hud.level}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num">糖 {hud.starSugar}</span>
                {hud.stardustCrystals > 0 ? (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num text-[#4e90c4]">晶 {hud.stardustCrystals}</span>
                  </>
                ) : (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num text-[#b87b22]">发条 {hud.gearShardsInstalled}/3</span>
                  </>
                )}
              </div>

              {/* Pastel Rainbow HP Bar */}
              <div className="mt-1 sm:mt-1.5 h-2.5 sm:h-3 bg-[#f2e4d8] rounded-full overflow-hidden border border-[#fffaf2] shadow-inner">
                <div
                  className="h-full rainbow-hp-fill transition-all duration-150"
                  style={{ width: `${hpPct}%` }}
                />
              </div>

              <div className="flex items-center justify-between text-[10px] sm:text-[11px] font-mono-num font-bold text-[#7d5c4a] mt-0.5 sm:mt-1">
                <span>
                  HP {hud.hp}/{hud.maxHp}
                </span>
                <span className="sm:hidden text-[#5b9ec0]">EXP {Math.round(expPct)}%</span>
                <span className="hidden sm:inline">
                  EXP {hud.exp}/{hud.expToNext}
                </span>
              </div>

              {/* Slim Cream-Blue EXP Bar */}
              <div className="mt-0.5 h-1 sm:h-1.5 bg-[#efe2d8] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#83cbe8] transition-all duration-200"
                  style={{ width: `${expPct}%` }}
                />
              </div>
            </div>
          </div>

          {/* Cozy Cream Quest / Dream Tower / Workshop Tracker */}
          <button
            type="button"
            onClick={() => setQuestCollapsed((v) => !v)}
            className="pointer-events-auto text-left clay-surface-soft rounded-[14px] sm:rounded-[18px] px-2.5 sm:px-4 py-1.5 sm:py-2.5 text-[11px] sm:text-xs cursor-pointer"
          >
            <div className="font-bold text-[#5c3d2e] flex items-center justify-between gap-1.5">
              <span className="truncate">
                {hud.tower.active
                  ? `无尽梦境塔 · 第 ${hud.tower.floor} 层 (${hud.tower.themeName})`
                  : hud.workshop.active
                    ? hud.workshop.bossRushStage > 0
                      ? `星糖工坊 · Boss 试炼 ${hud.workshop.bossRushStage}/3`
                      : '隐藏章 · 星糖工坊'
                    : hud.endlessActive
                      ? `无尽梦境 · 第 ${hud.endlessWave} 波`
                      : hud.questTitle}
              </span>
              <span className="text-[10px] sm:text-[11px] font-semibold text-[#916e5a] shrink-0 hidden sm:inline">
                {hud.tower.active ? `最高 ${hud.towerBestFloor} 层` : hud.chapterName.split('·')[1]?.trim()}
              </span>
              <span className="sm:hidden text-[#9c7b67] shrink-0">
                {questCollapsed ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
              </span>
            </div>
            {!questCollapsed && (
              <p className="text-[#7c5c4b] mt-0.5 leading-snug">
                {hud.activeStage ? (
                  <>
                    <span>
                      波次 {Math.min(hud.activeStage.waveIndex + 1, hud.activeStage.totalWaves)}/{hud.activeStage.totalWaves}
                      {' · '}
                      <span className="font-mono-num">
                        {hud.activeStage.elapsedSeconds}s/{hud.activeStage.maxSeconds}s
                      </span>
                    </span>
                    {hud.activeStage.mechanics.includes('tide') && (
                      <span className={`block font-bold mt-0.5 ${hud.activeStage.tideHigh ? 'text-[#2b8fc7]' : 'text-[#b87b22]'}`}>
                        {hud.activeStage.tideHigh ? '涨潮中：低洼沙滩减速，快上奶油高地！' : '退潮中：沙滩畅通'}
                      </span>
                    )}
                    {hud.activeStage.auroraMode && hud.activeStage.auroraMode !== 'normal' && (
                      <span className="block font-bold text-[#7c54c7] mt-0.5">
                        {hud.activeStage.auroraMode === 'ice' ? '极光幻境：冰面滑行中' : '极光幻境：梦境强风中'}
                      </span>
                    )}
                  </>
                ) : hud.tower.active
                  ? hud.tower.roomType === 'rest'
                    ? '安全休息室 · 与团团补给后迎战守层异色 Boss'
                    : hud.tower.roomType === 'boss'
                      ? '异色变体 Boss 战！胜利掉落大量星糖与星尘结晶'
                      : '清空当前层怪物后可抽取 3 选 1 流派祝福'
                  : hud.workshop.active
                    ? hud.workshop.bossRushStage === 0
                      ? '与中央「发条小精灵」对话开启连续 3 场 Boss 试炼'
                      : '连续迎战三位强化首领，每战间隔自动回血 50%'
                    : hud.endlessActive
                      ? `最高第 ${hud.endlessBestWave} 波 · 点右上角可暂停`
                      : formatControlText(hud.questObjective)}
              </p>
            )}
          </button>

          {/* Chapter 5 Cold Meter Bar (寒气槽) on Left Side */}
          {hud.activeStage?.mechanics.includes('cold') && (
            <div className="clay-surface-soft rounded-2xl px-3 py-2 text-[11px]">
              <div className="flex items-center justify-between font-bold">
                <span className={`flex items-center gap-1 ${hud.isChilled ? 'text-[#277eb8]' : 'text-[#4f7c9c]'}`}>
                  <Snowflake className="w-3.5 h-3.5" />
                  {hud.isChilled ? '寒气冻僵！快近火盆' : '寒气槽（靠近/击打火盆回暖）'}
                </span>
                <span className="font-mono-num text-[#3d6f94]">{hud.coldMeter}%</span>
              </div>
              <div className="mt-1 h-2 bg-[#e8eff5] rounded-full overflow-hidden border border-white">
                <div
                  className={`h-full transition-all duration-150 ${
                    hud.isChilled ? 'bg-[#3895d3]' : 'bg-gradient-to-r from-[#99dcff] to-[#4fa8e0]'
                  }`}
                  style={{ width: `${Math.min(100, hud.coldMeter)}%` }}
                />
              </div>
            </div>
          )}

          {/* V1.1 Active Tower Blessings Strip */}
          {hud.tower.active && Object.keys(hud.tower.blessings).length > 0 && (
            <div className="flex flex-wrap gap-1 max-w-[260px]">
              {(Object.entries(hud.tower.blessings) as Array<[BlessingId, number]>).map(([bid, stacks]) => {
                const def = BLESSINGS[bid];
                if (!def || !stacks) return null;
                return (
                  <span
                    key={bid}
                    className="text-[10px] font-bold text-white px-2 py-0.5 rounded-lg shadow-sm"
                    style={{ backgroundColor: def.accentColor }}
                  >
                    {def.name}{stacks > 1 ? `×${stacks}` : ''}
                  </span>
                );
              })}
            </div>
          )}
        </div>

        {/* Top-Center (Wide Desktop xl+): Boss Bar + Non-Overlapping Toast/SlowMo Stack */}
        <div className="hidden xl:flex flex-col items-center gap-2 flex-1 min-w-0 max-w-md mx-auto">
          {hud.boss && (
            <div ref={bossInlineRef} className="clay-surface rounded-[22px] px-5 py-2.5 w-full">
              <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#5c3d2e]">
                <span className="truncate">{hud.boss.name}</span>
                <div className="flex items-center gap-1.5 shrink-0">
                  {hud.boss.stunned && (
                    <span className="bg-[#ffe066] text-[#6e4516] text-[10px] font-black px-2 py-0.5 rounded-md">
                      破防眩晕 · 2倍易伤
                    </span>
                  )}
                  {hud.boss.invincible && (
                    <span className="bg-[#f4a261] text-white text-[10px] font-black px-2 py-0.5 rounded-md">
                      缩壳无敌 · 引撞礁石
                    </span>
                  )}
                  {hud.boss.iceArmor && (
                    <span className="bg-[#7ccbf2] text-white text-[10px] font-black px-2 py-0.5 rounded-md">
                      冰甲护体
                    </span>
                  )}
                  {hud.boss.charging && !hud.boss.invincible && !hud.boss.stunned && (
                    <span className="bg-[#e86485] text-white text-[10px] font-black px-2 py-0.5 rounded-md">
                      蓄力！重击破防
                    </span>
                  )}
                  <span className="font-mono-num text-[#8f6a56]">
                    阶段 {hud.boss.phase}/{hud.boss.maxPhase}
                  </span>
                </div>
              </div>
              <div className="mt-1.5 h-3.5 bg-[#f2e4d8] rounded-full overflow-hidden border border-[#fffaf2]">
                <div
                  className={`h-full transition-all duration-150 ${
                    hud.boss.isSoothingMode
                      ? 'bg-gradient-to-r from-[#8dcdf0] to-[#bfa2f2]'
                      : 'rainbow-hp-fill'
                  }`}
                  style={{ width: `${Math.max(0, (hud.boss.hp / Math.max(1, hud.boss.maxHp)) * 100)}%` }}
                />
              </div>
              {(hud.boss.maxStagger ?? 0) > 0 && (
                <div className="mt-1 flex items-center gap-2">
                  <span className="text-[10px] font-bold text-[#a3701c] shrink-0">架势</span>
                  <div className="flex-1 h-2 bg-[#efe2d4] rounded-full overflow-hidden border border-[#fffaf2]">
                    <div
                      className={`h-full transition-all duration-150 ${
                        hud.boss.stunned ? 'bg-[#ff7aa8]' : 'bg-gradient-to-r from-[#ffd859] to-[#f0a826]'
                      }`}
                      style={{
                        width: `${hud.boss.stunned ? 100 : Math.max(0, ((hud.boss.stagger ?? 0) / Math.max(1, hud.boss.maxStagger ?? 1)) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              )}
              <div className="flex items-center justify-between text-[11px] text-[#84624f] mt-1">
                <span className="truncate">{hud.boss.subtitle}</span>
                <span className="font-mono-num shrink-0">
                  {hud.boss.isSoothingMode ? '焦虑值' : 'HP'} {hud.boss.hp}/{hud.boss.maxHp}
                </span>
              </div>
            </div>
          )}

          {hud.slowMoBanner && (
            <div className="clay-surface px-5 py-2 rounded-2xl text-center max-w-md">
              <div className="text-base font-black text-[#d65b7d]">
                {showTouchPad ? '快点右下角「冲刺」闪避！' : hud.slowMoBanner}
              </div>
              <div className="text-xs font-medium text-[#7d5a47]">冲刺期间拥有无敌帧，轻松穿过梦境泡泡</div>
            </div>
          )}

          {hud.bannerToast && !activeLine && !hud.slowMoBanner && (
            <div className="clay-surface rounded-2xl px-5 py-2 text-center max-w-md">
              <div className="font-bold text-sm text-[#5c3d2e]">
                {formatControlText(hud.bannerToast.text)}
              </div>
              {hud.bannerToast.subtext && (
                <div className="text-xs text-[#84624f] mt-0.5">
                  {formatControlText(hud.bannerToast.subtext)}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Top-Right: Tidy Single-Row Utility Capsule (zero overlap with left status card) */}
        <div
          ref={topRightRef}
          className="pointer-events-auto flex flex-col items-end gap-1.5 relative shrink-0 max-w-[48vw] sm:max-w-none"
        >
          <div className="clay-surface rounded-2xl p-1 flex items-center gap-0.5 sm:gap-1">
            <button
              type="button"
              onClick={onOpenWardrobe}
              title="衣橱与怪物图鉴"
              aria-label="衣橱与怪物图鉴"
              className="text-[#5c3d2e] font-bold text-xs w-9 h-9 sm:w-auto sm:px-3 sm:h-9 rounded-xl flex items-center justify-center gap-1.5 hover:bg-[#fffaf2] active:scale-95 transition-all cursor-pointer whitespace-nowrap"
            >
              <BookOpen className="w-4 h-4 text-[#c96a84]" />
              <span className="hidden sm:inline">衣橱/图鉴</span>
            </button>

            <button
              type="button"
              onClick={() => {
                manualToggleRef.current = true;
                setShowTouchPad((v) => !v);
              }}
              title={showTouchPad ? '切换键盘按键模式' : '切换手机双摇杆模式'}
              aria-label="切换触控摇杆"
              className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all active:scale-95 cursor-pointer ${
                showTouchPad ? 'bg-[#fdebf0] text-[#d65b7d]' : 'text-[#7c5544] hover:bg-[#fffaf2]'
              }`}
            >
              <Gamepad2 className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onToggleMute}
              aria-label={hud.muted ? '开启声音' : '静音'}
              className="w-9 h-9 rounded-xl flex items-center justify-center text-[#7c5544] hover:bg-[#fffaf2] active:scale-95 transition-all cursor-pointer"
            >
              {hud.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={onPause}
              aria-label="暂停"
              className="w-9 h-9 rounded-xl flex items-center justify-center text-[#7c5544] hover:bg-[#fffaf2] active:scale-95 transition-all cursor-pointer"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>

          {/* Optional secondary row for Adventure World Map, Plaza DIY Decor, Jukebox, Dream Tower & Chapter Teleport */}
          {!hud.tower.active && (
            <div className="flex flex-wrap items-center justify-end gap-1.5">
              {!hud.workshop.celebrationActive && (
                <button
                  type="button"
                  onClick={onOpenWorldMap}
                  title="打开 7 大章节 21 关冒险地图"
                  className="clay-btn-primary text-white font-bold text-[11px] px-3 h-8 rounded-xl flex items-center gap-1 whitespace-nowrap cursor-pointer"
                >
                  <Map className="w-3.5 h-3.5" />
                  <span>冒险地图</span>
                </button>
              )}

              {hud.chapter === 'meadow' && !hud.activeStage && !hud.workshop.celebrationActive && (
                <>
                  <button
                    type="button"
                    onClick={onOpenDecor}
                    title="广场小镇 DIY 装扮"
                    className="clay-surface text-[#5c3d2e] font-bold text-[11px] px-2.5 h-8 rounded-xl flex items-center gap-1 hover:bg-white cursor-pointer whitespace-nowrap"
                  >
                    <Home className="w-3.5 h-3.5 text-[#d15c7c]" />
                    <span className="hidden sm:inline">装扮</span>
                  </button>
                  <button
                    type="button"
                    onClick={onOpenJukebox}
                    title="八音盒点歌台与天气"
                    className="clay-surface text-[#5c3d2e] font-bold text-[11px] px-2.5 h-8 rounded-xl flex items-center gap-1 hover:bg-white cursor-pointer whitespace-nowrap"
                  >
                    <Music className="w-3.5 h-3.5 text-[#8a65d4]" />
                    <span className="hidden sm:inline">点歌</span>
                  </button>
                </>
              )}

              {(hud.gearShardsInstalled >= 3 || (hud.stageStars['7-3'] ?? 0) > 0 || hud.devUnlockAll) && !hud.activeStage && (
                <button
                  type="button"
                  onClick={onStartEndless}
                  className="clay-btn-mint text-white font-bold text-[11px] px-3 h-8 rounded-xl flex items-center gap-1 whitespace-nowrap cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  梦境塔
                </button>
              )}

              {hud.canSwitchChapters && !hud.activeStage && (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setShowChapterMenu((v) => !v)}
                    className="clay-surface text-[#5c3d2e] font-bold text-[11px] px-3 h-8 rounded-xl flex items-center gap-1 hover:bg-white cursor-pointer whitespace-nowrap"
                  >
                    <Compass className="w-3.5 h-3.5 text-[#d16c85]" />
                    <span>传送</span>
                  </button>
                  {showChapterMenu && (
                    <div className="absolute right-0 mt-1.5 w-48 clay-surface rounded-2xl p-1.5 flex flex-col gap-1 z-30">
                      {hud.unlockedChapters.map((ch) => (
                        <button
                          key={ch}
                          type="button"
                          onClick={() => {
                            setShowChapterMenu(false);
                            onTravelChapter(ch);
                          }}
                          className={`text-left px-3 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                            hud.chapter === ch ? 'bg-[#fde9ee] text-[#c75272]' : 'text-[#5c3d2e] hover:bg-[#faf0e4]'
                          }`}
                        >
                          {CHAPTER_INFO[ch].name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ==================== COMPACT / TABLET (< xl) CENTER STACK: BOSS BAR + TOAST / SLOW-MO ==================== */}
      <div className="xl:hidden px-3 mt-2 flex flex-col items-center gap-1.5">
        {hud.boss && (
          <div ref={bossCompactRef} className="clay-surface rounded-2xl px-3.5 py-2 w-full max-w-sm">
            <div className="flex items-center justify-between gap-1 text-[11px] font-bold text-[#5c3d2e]">
              <span className="truncate">{hud.boss.name}</span>
              <span className="font-mono-num text-[#8f6a56] shrink-0">
                {hud.boss.stunned
                  ? '破防眩晕!'
                  : hud.boss.invincible
                    ? '缩壳无敌'
                    : `${hud.boss.isSoothingMode ? '焦虑' : 'HP'} ${hud.boss.hp}/${hud.boss.maxHp}`}
              </span>
            </div>
            <div className="mt-1 h-2.5 bg-[#f2e4d8] rounded-full overflow-hidden border border-[#fffaf2]">
              <div
                className={`h-full transition-all duration-150 ${
                  hud.boss.isSoothingMode
                    ? 'bg-gradient-to-r from-[#8dcdf0] to-[#bfa2f2]'
                    : 'rainbow-hp-fill'
                }`}
                style={{ width: `${Math.max(0, (hud.boss.hp / Math.max(1, hud.boss.maxHp)) * 100)}%` }}
              />
            </div>
            {(hud.boss.maxStagger ?? 0) > 0 && (
              <div className="mt-1 h-1.5 bg-[#efe2d4] rounded-full overflow-hidden">
                <div
                  className={`h-full ${hud.boss.stunned ? 'bg-[#ff7aa8]' : 'bg-[#f5b429]'}`}
                  style={{
                    width: `${hud.boss.stunned ? 100 : Math.max(0, ((hud.boss.stagger ?? 0) / Math.max(1, hud.boss.maxStagger ?? 1)) * 100)}%`,
                  }}
                />
              </div>
            )}
          </div>
        )}

        {hud.slowMoBanner && (
          <div className="clay-surface px-4 py-2 rounded-2xl text-center max-w-[90vw]">
            <div className="text-sm sm:text-base font-black text-[#d65b7d]">
              {showTouchPad ? '快点右下角「冲刺」闪避！' : hud.slowMoBanner}
            </div>
            <div className="text-[11px] font-medium text-[#7d5a47]">冲刺期间拥有无敌帧，轻松穿过梦境泡泡</div>
          </div>
        )}

        {hud.bannerToast && !activeLine && !hud.slowMoBanner && (
          <div className="clay-surface rounded-2xl px-4 py-2 text-center max-w-[88vw] sm:max-w-md">
            <div className="font-bold text-xs sm:text-sm text-[#5c3d2e]">
              {formatControlText(hud.bannerToast.text)}
            </div>
            {hud.bannerToast.subtext && (
              <div className="text-[11px] sm:text-xs text-[#84624f] mt-0.5">
                {formatControlText(hud.bannerToast.subtext)}
              </div>
            )}
          </div>
        )}
      </div>
      </div>

      {/* ==================== COZY CREAM DIALOGUE CARD WITH PERCHED PORTRAIT ==================== */}
      {activeLine && (
        <div
          className="absolute z-30 left-1/2 -translate-x-1/2 w-[94vw] max-w-2xl pointer-events-auto"
          style={{ bottom: 'max(1.1rem, env(safe-area-inset-bottom))' }}
        >
          <div className="relative">
            {/* Perched hand-drawn speaker portrait badge on top-left corner */}
            <div className="absolute -top-5 -left-1.5 sm:-top-6 sm:-left-3 z-10 w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-[#fffaf0] border-2 border-[#f2c4cc] shadow-md overflow-hidden flex items-center justify-center">
              <SpeakerPortraitSvg
                speakerId={activeLine.speakerId}
                equippedHat={activeLine.speakerId === 'player' ? hud.equippedHat : 'none'}
                className="w-full h-full"
              />
            </div>

            <button
              type="button"
              onClick={onAdvanceDialogue}
              className="w-full text-left clay-surface rounded-[24px] sm:rounded-[28px] pl-12 sm:pl-14 pr-5 sm:pr-7 py-4 sm:py-5 hover:bg-[#fffdf7] active:scale-[0.99] transition-all cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-xs sm:text-sm text-[#d15c7c]">{activeLine.speaker}</span>
                  {activeLine.emotion && (
                    <span className="text-[11px] sm:text-xs text-[#9c7b67]">[{activeLine.emotion}]</span>
                  )}
                </div>
                <span className="text-[11px] sm:text-xs font-mono-num font-bold text-[#9c7b67]">
                  {(hud.dialogue?.index ?? 0) + 1} / {hud.dialogue?.lines.length ?? 1}
                </span>
              </div>
              <p className="mt-2 sm:mt-2.5 text-sm sm:text-base md:text-lg font-bold text-[#4f3426] leading-relaxed">
                {activeLine.text}
              </p>
              <div className="mt-2 text-right text-[11px] sm:text-xs font-bold text-[#a37d68]">
                {showTouchPad ? '轻点对话继续 ▸' : '点击或按 E / Space 继续 ▸'}
              </div>
            </button>
          </div>
        </div>
      )}

      {/* ==================== DESKTOP BOTTOM-CENTER UNIFIED ACTION & SKILL DOCK ==================== */}
      {!activeLine && !showTouchPad && (
        <div
          ref={bottomDockRef}
          className="absolute z-20 left-1/2 -translate-x-1/2 pointer-events-auto flex flex-wrap sm:flex-nowrap items-center justify-center gap-2.5 max-w-[94vw]"
          style={{ bottom: 'max(1rem, env(safe-area-inset-bottom))' }}
        >
          {hud.activePrompt && (
            <button
              type="button"
              onClick={() => onAction('interact')}
              className="clay-btn-mint text-white font-bold text-xs md:text-sm px-4 h-12 rounded-2xl whitespace-nowrap cursor-pointer shrink-0"
            >
              [E] {hud.activePrompt.label}
            </button>
          )}

          <div className="clay-surface rounded-2xl p-1.5 flex items-center gap-1.5">
            <SkillSlot
              hotkey={hasChargedHeavy ? 'J / 长按' : 'J'}
              label={
                hud.chargeRatio > 0.2
                  ? `蓄力 ${Math.round(hud.chargeRatio * 100)}%`
                  : hud.comboStep > 0
                    ? `连击 ${hud.comboStep}/3`
                    : '挥击'
              }
              accent="#d65b7d"
              unlocked={hud.equippedWeapon !== 'none'}
              cooldownRatio={0}
              onClick={() => onAction('attack')}
            />
            <SkillSlot
              hotkey="K"
              label={
                hud.maxDashCharges > 1
                  ? `二段冲刺 ${hud.dashCharges}/${hud.maxDashCharges}`
                  : hud.dashUpgraded
                    ? '疾步冲刺'
                    : '冲刺'
              }
              accent="#45a8cc"
              unlocked={true}
              cooldownRatio={hud.dashCooldownRatio}
              onClick={() => onAction('dash')}
            />
            <SkillSlot
              hotkey="L"
              label="旋风斩"
              accent="#d18426"
              unlocked={hud.skill1Unlocked}
              lockText="Lv.2"
              highlight={hud.skill1Highlight}
              cooldownRatio={hud.skill1CooldownRatio}
              onClick={() => onAction('skill1')}
            />
            <SkillSlot
              hotkey="U"
              label="星光召唤"
              accent="#8e6cd9"
              unlocked={hud.skill2Unlocked}
              lockText="Lv.4"
              cooldownRatio={hud.skill2CooldownRatio}
              onClick={() => onAction('skill2')}
            />
          </div>
        </div>
      )}

      {/* ==================== MOBILE DUAL-THUMB ARPG CONTROLLER ==================== */}
      {showTouchPad && !activeLine && (
        <>
          {/* LEFT THUMB ZONE: Floating Dynamic Virtual Joystick */}
          <div
            className="absolute z-20 pointer-events-auto"
            style={{
              bottom: 'max(0.85rem, env(safe-area-inset-bottom))',
              left: 'max(0.55rem, env(safe-area-inset-left))',
            }}
          >
            <div
              onPointerDown={handleJoyStart}
              onPointerMove={handleJoyMove}
              onPointerUp={handleJoyEnd}
              onPointerCancel={handleJoyEnd}
              onLostPointerCapture={handleJoyEnd}
              className="w-36 h-36 flex items-center justify-center touch-none cursor-grab select-none"
            >
              {/* Floating outer joystick base ring */}
              <div
                style={{
                  transform: `translate3d(${joyCenterOffset.x}px, ${joyCenterOffset.y}px, 0)`,
                }}
                className={`relative w-[116px] h-[116px] rounded-full border-2 flex items-center justify-center transition-opacity duration-150 ${
                  joyActive
                    ? 'bg-[#fff9ee]/84 border-[#f0a8bc] shadow-[0_8px_22px_rgba(104,64,46,0.22)] opacity-100'
                    : 'bg-[#fff9ee]/60 border-[#f2c8bc]/85 shadow-[0_6px_16px_rgba(104,64,46,0.14)] opacity-85'
                }`}
              >
                {/* Subtle 4-way tactile direction chevrons */}
                <span className="absolute top-2 text-[9px] font-black text-[#c08d78]/70 leading-none">▲</span>
                <span className="absolute bottom-2 text-[9px] font-black text-[#c08d78]/70 leading-none">▼</span>
                <span className="absolute left-2 text-[9px] font-black text-[#c08d78]/70 leading-none">◀</span>
                <span className="absolute right-2 text-[9px] font-black text-[#c08d78]/70 leading-none">▶</span>

                {/* Inner guide ring */}
                <div className="w-14 h-14 rounded-full border border-[#eac6ba]/60 pointer-events-none" />

                {/* Coral-pink tactile thumbstick knob */}
                <div
                  style={{ transform: `translate3d(${joyKnob.x}px, ${joyKnob.y}px, 0)` }}
                  className="absolute w-12 h-12 rounded-full bg-gradient-to-b from-[#ff9cb9] to-[#e6688e] border-[2.5px] border-[#fffaf2] shadow-[0_4px_12px_rgba(182,66,102,0.38)] pointer-events-none"
                />
              </div>
            </div>
          </div>

          {/* RIGHT THUMB ZONE: Compact Ergonomic ARPG Action Arc anchored cleanly at bottom-right */}
          <div
            className="absolute z-20 pointer-events-none w-[186px] h-[216px]"
            style={{
              bottom: 'max(0.85rem, env(safe-area-inset-bottom))',
              right: 'max(0.65rem, env(safe-area-inset-right))',
            }}
          >
            {/* Contextual Mint Interact Pill floating neatly above the action arc */}
            {hud.activePrompt && (
              <button
                type="button"
                onPointerDown={fireTouchAction('interact')}
                style={{ position: 'absolute', right: 4, bottom: 168 }}
                className="pointer-events-auto touch-pad-btn clay-btn-mint text-white font-bold text-xs px-3.5 h-10 rounded-full flex items-center gap-1.5 whitespace-nowrap shadow-lg cursor-pointer"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>{hud.activePrompt.label}</span>
              </button>
            )}

            {/* Skill 2: Starlight Call (Top-Right orbit, directly above Attack) */}
            <TouchArcButton
              style={{ position: 'absolute', right: 12, bottom: 100 }}
              size={52}
              label="星光"
              lockText="Lv.4"
              unlocked={hud.skill2Unlocked}
              cooldownRatio={hud.skill2CooldownRatio}
              gradient="from-[#b89cf6] to-[#8762d6]"
              ringColor="border-[#efe6ff]"
              icon={<Sparkles className="w-4 h-4" />}
              onPointerDown={fireTouchAction('skill2')}
            />

            {/* Skill 1: Whirlwind Spin (Upper-Left 135° orbit from Attack) */}
            <TouchArcButton
              style={{ position: 'absolute', right: 80, bottom: 78 }}
              size={52}
              label="旋风"
              lockText="Lv.2"
              unlocked={hud.skill1Unlocked}
              highlight={hud.skill1Highlight}
              cooldownRatio={hud.skill1CooldownRatio}
              gradient="from-[#f8c460] to-[#d98727]"
              ringColor="border-[#fff4da]"
              icon={<Wind className="w-4 h-4" />}
              onPointerDown={fireTouchAction('skill1')}
            />

            {/* Dash / Dodge (Lower-Left beside Attack for instant thumb flick) */}
            <TouchArcButton
              style={{ position: 'absolute', right: 96, bottom: 10 }}
              size={56}
              label={
                hud.maxDashCharges > 1
                  ? `冲刺 ${hud.dashCharges}/${hud.maxDashCharges}`
                  : hud.dashUpgraded
                    ? '疾步'
                    : '冲刺'
              }
              unlocked={true}
              cooldownRatio={hud.dashCooldownRatio}
              gradient="from-[#75d2ee] to-[#3f9fc4]"
              ringColor="border-[#e6faff]"
              icon={<Zap className="w-4 h-4" />}
              onPointerDown={fireTouchAction('dash')}
            />

            {/* Primary Attack Button: Large Glossy Candy-Pink Anchor fixed strictly at Bottom-Right (supports Hold Charged Heavy!) */}
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (hasChargedHeavy) onAttackHold(true);
                else onAction('attack');
              }}
              onPointerUp={(e) => {
                e.preventDefault();
                if (hasChargedHeavy) onAttackHold(false);
              }}
              onPointerCancel={() => {
                if (hasChargedHeavy) onAttackHold(false);
              }}
              onPointerLeave={() => {
                if (hasChargedHeavy && hud.chargeRatio > 0) onAttackHold(false);
              }}
              disabled={hud.equippedWeapon === 'none'}
              style={{ position: 'absolute', right: 4, bottom: 4, width: 82, height: 82 }}
              className={`pointer-events-auto touch-pad-btn relative overflow-hidden rounded-full flex flex-col items-center justify-center border-[3px] cursor-pointer ${
                hud.equippedWeapon !== 'none'
                  ? 'clay-btn-primary text-white'
                  : 'bg-[#e9ddd2]/85 border-[#f8efe6] text-[#9c8273] opacity-70 cursor-not-allowed'
              } ${hud.chargeRatio >= 0.8 ? 'ring-4 ring-[#ffe066]' : ''}`}
            >
              {hud.chargeRatio > 0.15 && (
                <div
                  className="absolute inset-x-0 bottom-0 bg-[#ffe066]/45 pointer-events-none"
                  style={{ height: `${Math.round(hud.chargeRatio * 100)}%` }}
                />
              )}
              <Swords className="w-6 h-6 drop-shadow-sm relative z-10" />
              <span className="text-[11px] font-black mt-0.5 leading-none relative z-10">
                {hud.equippedWeapon === 'none'
                  ? '先找村长'
                  : hud.chargeRatio > 0.2
                    ? hud.chargeRatio >= 0.82
                      ? '松手重击!'
                      : '蓄力中'
                    : hud.comboStep > 0
                      ? `连击 ${hud.comboStep}/3`
                      : hasChargedHeavy
                        ? '挥击/长按'
                        : '挥击'}
              </span>
            </button>
          </div>
        </>
      )}
    </div>
  );
};

interface TouchArcButtonProps {
  style: React.CSSProperties;
  size: number;
  label: string;
  lockText?: string;
  unlocked: boolean;
  highlight?: boolean;
  cooldownRatio: number;
  gradient: string;
  ringColor: string;
  icon: React.ReactNode;
  onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => void;
}

const TouchArcButton: React.FC<TouchArcButtonProps> = ({
  style,
  size,
  label,
  lockText,
  unlocked,
  highlight,
  cooldownRatio,
  gradient,
  ringColor,
  icon,
  onPointerDown,
}) => {
  return (
    <button
      type="button"
      onPointerDown={unlocked ? onPointerDown : undefined}
      disabled={!unlocked}
      style={{ ...style, width: size, height: size }}
      className={`pointer-events-auto touch-pad-btn absolute rounded-full overflow-hidden flex flex-col items-center justify-center border-2 shadow-[0_5px_14px_rgba(92,58,42,0.28)] cursor-pointer ${
        unlocked
          ? `bg-gradient-to-b ${gradient} ${ringColor} text-white`
          : 'bg-[#ede1d5]/85 border-[#faf1e8] text-[#9b8273] opacity-75 cursor-not-allowed'
      } ${highlight ? 'ring-4 ring-[#ffe27a] animate-float-bob' : ''}`}
    >
      {unlocked && cooldownRatio > 0.01 && (
        <div
          className="absolute inset-x-0 bottom-0 bg-[#3d261a]/45 pointer-events-none"
          style={{ height: `${Math.round(cooldownRatio * 100)}%` }}
        />
      )}
      <div className="relative z-10 flex flex-col items-center justify-center">
        {unlocked ? icon : <Lock className="w-4 h-4" />}
        <span className="text-[10px] font-bold mt-0.5 leading-none whitespace-nowrap">
          {unlocked ? label : lockText ?? '未解锁'}
        </span>
      </div>
    </button>
  );
};

interface SkillSlotProps {
  hotkey: string;
  label: string;
  accent: string;
  unlocked: boolean;
  lockText?: string;
  highlight?: boolean;
  cooldownRatio: number;
  onClick: () => void;
}

const SkillSlot: React.FC<SkillSlotProps> = ({
  hotkey,
  label,
  accent,
  unlocked,
  lockText,
  highlight,
  cooldownRatio,
  onClick,
}) => {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!unlocked}
      className={`relative overflow-hidden rounded-xl px-3.5 h-12 min-w-[68px] flex flex-col items-center justify-center transition-transform cursor-pointer ${
        unlocked ? 'bg-[#fffdf8] hover:scale-[1.03] active:scale-95' : 'bg-[#f4eae0] opacity-65 cursor-not-allowed'
      } ${highlight ? 'ring-2 ring-[#e87898] animate-float-bob' : 'border border-[#f2d6ce]'}`}
    >
      {cooldownRatio > 0.01 && (
        <div
          className="absolute inset-x-0 bottom-0 bg-[#7a523c]/22 pointer-events-none"
          style={{ height: `${Math.round(cooldownRatio * 100)}%` }}
        />
      )}
      <span
        className="text-[11px] font-mono-num font-black leading-none"
        style={{ color: unlocked ? accent : '#a48b7c' }}
      >
        {hotkey}
      </span>
      <span className="text-[11px] font-bold text-[#5c3d2e] mt-1 whitespace-nowrap leading-none">
        {unlocked ? label : lockText ?? '未解锁'}
      </span>
    </button>
  );
};
