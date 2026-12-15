import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  Compass,
  Gamepad2,
  Home,
  Lock,
  MessageCircle,
  Music,
  Pause,
  Sparkles,
  Swords,
  Volume2,
  VolumeX,
  Wind,
  Zap,
} from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { BLESSINGS, CHAPTER_INFO } from '../game/storyData';
import { BlessingId, ChapterId, HudSnapshot } from '../game/types';

interface GameHudProps {
  hud: HudSnapshot;
  onAdvanceDialogue: () => void;
  onAction: (action: 'attack' | 'dash' | 'skill1' | 'skill2' | 'interact') => void;
  onJoystick: (x: number, y: number) => void;
  onOpenWardrobe: () => void;
  onOpenDecor: () => void;
  onOpenJukebox: () => void;
  onToggleMute: () => void;
  onPause: () => void;
  onTravelChapter: (ch: ChapterId) => void;
  onStartEndless: () => void;
}

/** Hand-drawn style storybook portrait icons matching the cozy cream UI */
const SpeakerPortraitSvg: React.FC<{ speakerId: string; className?: string }> = ({ speakerId, className = 'w-11 h-11' }) => {
  if (speakerId === 'bobo') {
    return (
      <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
        <path d="M12,26 C6,22 7,13 14,15" fill="none" stroke="#9e7656" strokeWidth="4.2" strokeLinecap="round" />
        <path d="M44,26 C50,22 49,13 42,15" fill="none" stroke="#9e7656" strokeWidth="4.2" strokeLinecap="round" />
        <circle cx="28" cy="30" r="17" fill="#fffaf0" stroke="#8a624a" strokeWidth="2.2" />
        <circle cx="20" cy="17" r="6.5" fill="#fffaf0" stroke="#8a624a" strokeWidth="2" />
        <circle cx="28" cy="14" r="7" fill="#fffaf0" stroke="#8a624a" strokeWidth="2" />
        <circle cx="36" cy="17" r="6.5" fill="#fffaf0" stroke="#8a624a" strokeWidth="2" />
        <ellipse cx="28" cy="31" rx="12" ry="10.5" fill="#fae2cc" />
        <circle cx="22.5" cy="30.5" r="4.2" fill="none" stroke="#7a523c" strokeWidth="1.9" />
        <circle cx="33.5" cy="30.5" r="4.2" fill="none" stroke="#7a523c" strokeWidth="1.9" />
        <line x1="26.7" y1="30.5" x2="29.3" y2="30.5" stroke="#7a523c" strokeWidth="1.8" />
        <circle cx="22.5" cy="30.5" r="1.5" fill="#4f3324" />
        <circle cx="33.5" cy="30.5" r="1.5" fill="#4f3324" />
        <ellipse cx="18.5" cy="34.5" rx="2.6" ry="1.4" fill="#f4a2b2" />
        <ellipse cx="37.5" cy="34.5" rx="2.6" ry="1.4" fill="#f4a2b2" />
        <path d="M25.5,35.5 Q28,37.8 30.5,35.5" fill="none" stroke="#7a523c" strokeWidth="1.7" strokeLinecap="round" />
      </svg>
    );
  }
  if (speakerId === 'tuantuan') {
    return (
      <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
        <polygon points="14,22 18,9 26,18" fill="#e29c57" stroke="#7d5033" strokeWidth="2" strokeLinejoin="round" />
        <polygon points="42,22 38,9 30,18" fill="#e29c57" stroke="#7d5033" strokeWidth="2" strokeLinejoin="round" />
        <circle cx="28" cy="30" r="16" fill="#e8a45e" stroke="#7d5033" strokeWidth="2.2" />
        <ellipse cx="28" cy="34" rx="11" ry="8" fill="#fff6e6" />
        <circle cx="22" cy="28" r="2" fill="#4a2f21" />
        <circle cx="34" cy="28" r="2" fill="#4a2f21" />
        <ellipse cx="28" cy="32" rx="2.4" ry="1.7" fill="#5c3928" />
        <ellipse cx="17" cy="32.5" rx="2.6" ry="1.5" fill="#f4a2b2" />
        <ellipse cx="39" cy="32.5" rx="2.6" ry="1.5" fill="#f4a2b2" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
      <circle cx="28" cy="30" r="16.5" fill="#fce3cc" stroke="#855c44" strokeWidth="2.2" />
      <path d="M11,27 C11,12 45,12 45,27 C40,21 35,23 28,20 C21,23 16,21 11,27 Z" fill="#f5e3c0" stroke="#855c44" strokeWidth="2" strokeLinejoin="round" />
      <circle cx="21.5" cy="30.5" r="2.3" fill="#4c3123" />
      <circle cx="34.5" cy="30.5" r="2.3" fill="#4c3123" />
      <circle cx="22.3" cy="29.7" r="0.8" fill="#ffffff" />
      <circle cx="35.3" cy="29.7" r="0.8" fill="#ffffff" />
      <ellipse cx="16.5" cy="34.5" rx="3" ry="1.6" fill="#f4a2b2" />
      <ellipse cx="39.5" cy="34.5" rx="3" ry="1.6" fill="#f4a2b2" />
      <path d="M25,35.5 Q28,38.2 31,35.5" fill="none" stroke="#855c44" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
};

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  onAdvanceDialogue,
  onAction,
  onJoystick,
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

  return (
    <div className="fixed inset-0 z-10 pointer-events-none overflow-hidden">
      {/* ==================== 3D WORLD-SPACE PROJECTED LABELS ==================== */}
      {hud.projectedLabels.map((lbl) => {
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
                <span className="mt-0.5 text-[10px] sm:text-[11px] font-bold text-[#5c3d2e] bg-[#fff9ee]/95 border border-[#f2c4cc] px-1.5 sm:px-2 py-0.5 rounded-lg">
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

      {/* ==================== Q1_04 0.4x SLOW-MO DODGE CALLOUT ==================== */}
      {hud.slowMoBanner && (
        <div className="absolute top-28 sm:top-28 left-1/2 -translate-x-1/2 clay-surface px-4 sm:px-6 py-2 sm:py-2.5 rounded-2xl text-center max-w-[90vw]">
          <div className="text-base sm:text-lg font-black text-[#d65b7d]">
            {showTouchPad ? '快点右下角「冲刺」闪避！' : hud.slowMoBanner}
          </div>
          <div className="text-[11px] sm:text-xs font-medium text-[#7d5a47]">冲刺期间拥有无敌帧，轻松穿过梦境泡泡</div>
        </div>
      )}

      {/* ==================== TOP PERIMETER CLUSTER (SAFE-AREA AWARE) ==================== */}
      <div
        className="flex items-start justify-between gap-2 sm:gap-4"
        style={{
          paddingTop: 'max(0.6rem, env(safe-area-inset-top))',
          paddingLeft: 'max(0.6rem, env(safe-area-inset-left))',
          paddingRight: 'max(0.6rem, env(safe-area-inset-right))',
        }}
      >
        {/* Top-Left: Cozy Cream Status Card & Collapsible Quest Tracker */}
        <div className="flex flex-col gap-1.5 sm:gap-2 min-w-0 max-w-[196px] sm:max-w-[310px] md:max-w-[350px]">
          <div className="clay-surface rounded-[18px] sm:rounded-[22px] p-2 sm:p-3 flex items-center gap-2 sm:gap-3">
            {/* Hand-drawn Portrait Frame */}
            <div className="w-9 h-9 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-[#fdecf0] border-2 border-[#f3c4cc] flex items-center justify-center shrink-0">
              <SpeakerPortraitSvg speakerId="player" className="w-8 h-8 sm:w-10 sm:h-10" />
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
                {hud.tower.active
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

        {/* Top-Center: Desktop Boss Bar */}
        {hud.boss && (
          <div className="clay-surface rounded-[22px] px-5 py-2.5 w-full max-w-md hidden md:block">
            <div className="flex items-center justify-between text-xs font-bold text-[#5c3d2e]">
              <span>{hud.boss.name}</span>
              <span className="font-mono-num text-[#8f6a56]">
                阶段 {hud.boss.phase}/{hud.boss.maxPhase}
              </span>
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
            <div className="flex items-center justify-between text-[11px] text-[#84624f] mt-1">
              <span>{hud.boss.subtitle}</span>
              <span className="font-mono-num">
                {hud.boss.isSoothingMode ? '焦虑值' : 'HP'} {hud.boss.hp}/{hud.boss.maxHp}
              </span>
            </div>
          </div>
        )}

        {/* Top-Right: Tidy Single-Row Utility Capsule (zero orphan wrapping on narrow phones!) */}
        <div className="pointer-events-auto flex flex-col items-end gap-1.5 relative shrink-0">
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

          {/* Optional secondary row for Plaza DIY Decor, Jukebox, Dream Tower & Chapter Teleport */}
          {!hud.tower.active && (
            <div className="flex flex-wrap items-center justify-end gap-1.5">
              {hud.chapter === 'meadow' && !hud.workshop.celebrationActive && (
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

              {(hud.gearShardsInstalled >= 3 || hud.devUnlockAll) && (
                <button
                  type="button"
                  onClick={onStartEndless}
                  className="clay-btn-mint text-white font-bold text-[11px] px-3 h-8 rounded-xl flex items-center gap-1 whitespace-nowrap cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  梦境塔
                </button>
              )}

              {hud.canSwitchChapters && (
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

      {/* ==================== MOBILE / COMPACT BOSS HP BAR ==================== */}
      {hud.boss && (
        <div className="md:hidden px-3 mt-1.5 flex justify-center">
          <div className="clay-surface rounded-2xl px-3.5 py-2 w-full max-w-sm">
            <div className="flex items-center justify-between text-[11px] font-bold text-[#5c3d2e]">
              <span className="truncate">{hud.boss.name}</span>
              <span className="font-mono-num text-[#8f6a56] shrink-0">
                {hud.boss.isSoothingMode ? '焦虑' : 'HP'} {hud.boss.hp}/{hud.boss.maxHp} · P{hud.boss.phase}/{hud.boss.maxPhase}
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
          </div>
        </div>
      )}

      {/* ==================== NON-BLOCKING BANNER TOAST ==================== */}
      {hud.bannerToast && !activeLine && (
        <div className="absolute top-32 sm:top-24 left-1/2 -translate-x-1/2 clay-surface rounded-2xl px-4 sm:px-6 py-2 sm:py-2.5 text-center max-w-[88vw] sm:max-w-md">
          <div className="font-bold text-xs sm:text-sm md:text-base text-[#5c3d2e]">
            {formatControlText(hud.bannerToast.text)}
          </div>
          {hud.bannerToast.subtext && (
            <div className="text-[11px] sm:text-xs text-[#84624f] mt-0.5">
              {formatControlText(hud.bannerToast.subtext)}
            </div>
          )}
        </div>
      )}

      {/* ==================== COZY CREAM DIALOGUE CARD WITH PERCHED PORTRAIT ==================== */}
      {activeLine && (
        <div
          className="absolute left-1/2 -translate-x-1/2 w-[94vw] max-w-2xl pointer-events-auto"
          style={{ bottom: 'max(1.1rem, env(safe-area-inset-bottom))' }}
        >
          <div className="relative">
            {/* Perched hand-drawn speaker portrait badge on top-left corner */}
            <div className="absolute -top-5 -left-1.5 sm:-top-6 sm:-left-3 z-10 w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-[#fffaf0] border-2 border-[#f2c4cc] shadow-md flex items-center justify-center">
              <SpeakerPortraitSvg speakerId={activeLine.speakerId} className="w-10 h-10 sm:w-12 sm:h-12" />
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
          className="absolute left-1/2 -translate-x-1/2 pointer-events-auto flex items-center gap-2.5"
          style={{ bottom: 'max(1rem, env(safe-area-inset-bottom))' }}
        >
          {hud.activePrompt && (
            <button
              type="button"
              onClick={() => onAction('interact')}
              className="clay-btn-mint text-white font-bold text-xs md:text-sm px-4 h-12 rounded-2xl whitespace-nowrap cursor-pointer"
            >
              [E] {hud.activePrompt.label}
            </button>
          )}

          <div className="clay-surface rounded-2xl p-1.5 flex items-center gap-1.5">
            <SkillSlot
              hotkey="J"
              label={hud.comboStep > 0 ? `连击 ${hud.comboStep}/3` : '挥击'}
              accent="#d65b7d"
              unlocked={hud.equippedWeapon !== 'none'}
              cooldownRatio={0}
              onClick={() => onAction('attack')}
            />
            <SkillSlot
              hotkey="K"
              label={hud.dashUpgraded ? '疾步冲刺' : '冲刺'}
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
            className="absolute pointer-events-auto"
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
            className="absolute pointer-events-none w-[186px] h-[210px]"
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
              label={hud.dashUpgraded ? '疾步' : '冲刺'}
              unlocked={true}
              cooldownRatio={hud.dashCooldownRatio}
              gradient="from-[#75d2ee] to-[#3f9fc4]"
              ringColor="border-[#e6faff]"
              icon={<Zap className="w-4 h-4" />}
              onPointerDown={fireTouchAction('dash')}
            />

            {/* Primary Attack Button: Large Glossy Candy-Pink Anchor fixed strictly at Bottom-Right */}
            <button
              type="button"
              onPointerDown={fireTouchAction('attack')}
              disabled={hud.equippedWeapon === 'none'}
              style={{ position: 'absolute', right: 4, bottom: 4, width: 82, height: 82 }}
              className={`pointer-events-auto touch-pad-btn rounded-full flex flex-col items-center justify-center border-[3px] cursor-pointer ${
                hud.equippedWeapon !== 'none'
                  ? 'clay-btn-primary text-white'
                  : 'bg-[#e9ddd2]/85 border-[#f8efe6] text-[#9c8273] opacity-70 cursor-not-allowed'
              }`}
            >
              <Swords className="w-6 h-6 drop-shadow-sm" />
              <span className="text-[11px] font-black mt-0.5 leading-none">
                {hud.equippedWeapon === 'none'
                  ? '先找村长'
                  : hud.comboStep > 0
                    ? `连击 ${hud.comboStep}/3`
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
