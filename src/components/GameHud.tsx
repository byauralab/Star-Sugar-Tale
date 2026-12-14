import { BookOpen, Compass, Gamepad2, Pause, Sparkles, Volume2, VolumeX } from 'lucide-react';
import React, { useRef, useState } from 'react';
import { CHAPTER_INFO } from '../game/storyData';
import { ChapterId, HudSnapshot } from '../game/types';

interface GameHudProps {
  hud: HudSnapshot;
  onAdvanceDialogue: () => void;
  onAction: (action: 'attack' | 'dash' | 'skill1' | 'skill2' | 'interact') => void;
  onJoystick: (x: number, y: number) => void;
  onOpenWardrobe: () => void;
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
        {/* Fluffy sheep ears/horns */}
        <path d="M12,26 C6,22 7,13 14,15" fill="none" stroke="#9e7656" strokeWidth="4.2" strokeLinecap="round" />
        <path d="M44,26 C50,22 49,13 42,15" fill="none" stroke="#9e7656" strokeWidth="4.2" strokeLinecap="round" />
        {/* Woolly cloud silhouette */}
        <circle cx="28" cy="30" r="17" fill="#fffaf0" stroke="#8a624a" strokeWidth="2.2" />
        <circle cx="20" cy="17" r="6.5" fill="#fffaf0" stroke="#8a624a" strokeWidth="2" />
        <circle cx="28" cy="14" r="7" fill="#fffaf0" stroke="#8a624a" strokeWidth="2" />
        <circle cx="36" cy="17" r="6.5" fill="#fffaf0" stroke="#8a624a" strokeWidth="2" />
        {/* Warm cream face */}
        <ellipse cx="28" cy="31" rx="12" ry="10.5" fill="#fae2cc" />
        {/* Round spectacles */}
        <circle cx="22.5" cy="30.5" r="4.2" fill="none" stroke="#7a523c" strokeWidth="1.9" />
        <circle cx="33.5" cy="30.5" r="4.2" fill="none" stroke="#7a523c" strokeWidth="1.9" />
        <line x1="26.7" y1="30.5" x2="29.3" y2="30.5" stroke="#7a523c" strokeWidth="1.8" />
        <circle cx="22.5" cy="30.5" r="1.5" fill="#4f3324" />
        <circle cx="33.5" cy="30.5" r="1.5" fill="#4f3324" />
        {/* Rosy cheeks & gentle smile */}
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
  // Default chibi adventurer portrait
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
  onToggleMute,
  onPause,
  onTravelChapter,
  onStartEndless,
}) => {
  const [showChapterMenu, setShowChapterMenu] = useState(false);
  const [showTouchPad, setShowTouchPad] = useState(false);
  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0 });
  const joyOriginRef = useRef<{ x: number; y: number } | null>(null);

  const hpPct = Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100));
  const expPct = Math.max(0, Math.min(100, (hud.exp / Math.max(1, hud.expToNext)) * 100));

  const handleJoyStart = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    joyOriginRef.current = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    updateJoy(e.clientX, e.clientY);
  };

  const handleJoyMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!joyOriginRef.current) return;
    updateJoy(e.clientX, e.clientY);
  };

  const handleJoyEnd = () => {
    joyOriginRef.current = null;
    setJoyKnob({ x: 0, y: 0 });
    onJoystick(0, 0);
  };

  const updateJoy = (cx: number, cy: number) => {
    if (!joyOriginRef.current) return;
    const maxR = 40;
    const dx = cx - joyOriginRef.current.x;
    const dy = cy - joyOriginRef.current.y;
    const len = Math.hypot(dx, dy);
    const clamped = Math.min(maxR, len);
    const ang = Math.atan2(dy, dx);
    const kx = Math.cos(ang) * clamped;
    const ky = Math.sin(ang) * clamped;
    setJoyKnob({ x: kx, y: ky });
    onJoystick(kx / maxR, -ky / maxR);
  };

  const activeLine = hud.dialogue ? hud.dialogue.lines[hud.dialogue.index] : null;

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
              className="absolute top-0 left-0 font-mono-num font-black text-lg md:text-xl whitespace-nowrap [text-shadow:0_2px_6px_rgba(92,61,46,0.75)]"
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
              className="absolute top-0 left-0 clay-surface rounded-2xl px-3 py-1 text-base font-black text-[#d96182] animate-float-bob"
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
              <div className="w-8 h-8 rounded-full bg-[#ffd66b] border-2 border-[#fffaf0] shadow-md flex items-center justify-center font-black text-lg text-[#6e4516]">
                !
              </div>
              {lbl.subtext && (
                <span className="mt-0.5 text-[11px] font-bold text-[#5c3d2e] bg-[#fff9ee]/95 border border-[#f2c4cc] px-2 py-0.5 rounded-lg">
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
            className={`absolute top-0 left-0 px-3 py-1 rounded-xl text-xs font-bold whitespace-nowrap shadow-md ${
              lbl.highlight
                ? 'bg-[#fff8ea] text-[#5c3d2e] border-2 border-[#f2be7a]'
                : 'bg-[#5c3d2e]/92 text-[#fff9ee] border border-[#f2c4cc]/60'
            }`}
          >
            {lbl.text}
          </div>
        );
      })}

      {/* ==================== Q1_04 0.4x SLOW-MO DODGE CALLOUT ==================== */}
      {hud.slowMoBanner && (
        <div className="absolute top-28 left-1/2 -translate-x-1/2 clay-surface px-6 py-2.5 rounded-2xl text-center">
          <div className="text-lg font-black text-[#d65b7d]">{hud.slowMoBanner}</div>
          <div className="text-xs font-medium text-[#7d5a47]">冲刺期间拥有无敌帧，轻松穿过梦境泡泡</div>
        </div>
      )}

      {/* ==================== TOP PERIMETER CLUSTER ==================== */}
      <div className="flex items-start justify-between p-4 md:p-5 gap-4">
        {/* Top-Left: Cozy Cream Status Card & Quest Tracker */}
        <div className="flex flex-col gap-2.5 max-w-[310px] md:max-w-[350px]">
          <div className="clay-surface rounded-[22px] p-3 flex items-center gap-3">
            {/* Hand-drawn Portrait Frame */}
            <div className="w-12 h-12 rounded-2xl bg-[#fdecf0] border-2 border-[#f3c4cc] flex items-center justify-center shrink-0">
              <SpeakerPortraitSvg speakerId="player" className="w-10 h-10" />
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#614132] whitespace-nowrap">
                <span className="font-mono-num text-[#d65b7d]">Lv.{hud.level}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num">星糖 {hud.starSugar}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num text-[#b87b22]">发条 {hud.gearShardsInstalled}/3</span>
              </div>

              {/* Pastel Rainbow HP Bar matching the storybook mockup */}
              <div className="mt-1.5 h-3 bg-[#f2e4d8] rounded-full overflow-hidden border border-[#fffaf2] shadow-inner">
                <div
                  className="h-full rainbow-hp-fill transition-all duration-150"
                  style={{ width: `${hpPct}%` }}
                />
              </div>

              <div className="flex items-center justify-between text-[11px] font-mono-num font-bold text-[#7d5c4a] mt-1">
                <span>
                  HP {hud.hp}/{hud.maxHp}
                </span>
                <span>
                  EXP {hud.exp}/{hud.expToNext}
                </span>
              </div>

              {/* Slim Cream-Blue EXP Bar */}
              <div className="mt-0.5 h-1.5 bg-[#efe2d8] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#83cbe8] transition-all duration-200"
                  style={{ width: `${expPct}%` }}
                />
              </div>
            </div>
          </div>

          {/* Cozy Cream Quest Tracker */}
          <div className="clay-surface-soft rounded-[18px] px-4 py-2.5 text-xs">
            <div className="font-bold text-[#5c3d2e] flex items-center justify-between gap-2">
              <span className="truncate">{hud.endlessActive ? `无尽梦境 · 第 ${hud.endlessWave} 波` : hud.questTitle}</span>
              <span className="text-[11px] font-semibold text-[#916e5a] shrink-0">{hud.chapterName.split('·')[1]?.trim()}</span>
            </div>
            <p className="text-[#7c5c4b] mt-0.5 leading-snug">
              {hud.endlessActive
                ? `历史最高：第 ${hud.endlessBestWave} 波 · 随时按 Esc 暂停或返回`
                : hud.questObjective}
            </p>
          </div>
        </div>

        {/* Top-Center: Boss Bar */}
        {hud.boss && (
          <div className="clay-surface rounded-[22px] px-5 py-2.5 w-full max-w-md hidden sm:block">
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

        {/* Top-Right: Cozy Cream Rounded Action Buttons */}
        <div className="pointer-events-auto flex items-center gap-2 relative">
          {hud.questNode === 'ENDLESS' && !hud.endlessActive && (
            <button
              type="button"
              onClick={onStartEndless}
              className="clay-btn-mint text-white font-bold text-xs px-3.5 h-11 rounded-2xl flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              无尽派对
            </button>
          )}

          {hud.canSwitchChapters && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowChapterMenu((v) => !v)}
                className="clay-surface text-[#5c3d2e] font-bold text-xs px-3.5 h-11 rounded-2xl flex items-center gap-1.5 hover:bg-white cursor-pointer whitespace-nowrap"
              >
                <Compass className="w-4 h-4 text-[#d16c85]" />
                传送
              </button>
              {showChapterMenu && (
                <div className="absolute right-0 mt-2 w-48 clay-surface rounded-2xl p-1.5 flex flex-col gap-1 z-30">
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

          <button
            type="button"
            onClick={onOpenWardrobe}
            title="衣橱与怪物图鉴"
            className="clay-surface text-[#5c3d2e] font-bold text-xs px-3.5 h-11 rounded-2xl flex items-center gap-1.5 hover:bg-white cursor-pointer whitespace-nowrap"
          >
            <BookOpen className="w-4 h-4 text-[#c96a84]" />
            <span className="hidden sm:inline">衣橱/图鉴</span>
          </button>

          <button
            type="button"
            onClick={() => setShowTouchPad((v) => !v)}
            title="切换单手摇杆"
            aria-label="切换虚拟摇杆"
            className={`clay-surface w-11 h-11 rounded-2xl flex items-center justify-center cursor-pointer ${
              showTouchPad ? 'text-[#d65b7d]' : 'text-[#7c5544]'
            }`}
          >
            <Gamepad2 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={hud.muted ? '开启声音' : '静音'}
            className="clay-surface w-11 h-11 rounded-2xl flex items-center justify-center text-[#7c5544] hover:bg-white cursor-pointer"
          >
            {hud.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onPause}
            aria-label="暂停"
            className="clay-surface w-11 h-11 rounded-2xl flex items-center justify-center text-[#7c5544] hover:bg-white cursor-pointer"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* ==================== NON-BLOCKING BANNER TOAST ==================== */}
      {hud.bannerToast && !activeLine && (
        <div className="absolute top-24 left-1/2 -translate-x-1/2 clay-surface rounded-2xl px-6 py-2.5 text-center max-w-md">
          <div className="font-bold text-sm md:text-base text-[#5c3d2e]">{hud.bannerToast.text}</div>
          {hud.bannerToast.subtext && (
            <div className="text-xs text-[#84624f] mt-0.5">{hud.bannerToast.subtext}</div>
          )}
        </div>
      )}

      {/* ==================== COZY CREAM DIALOGUE CARD WITH PERCHED PORTRAIT ==================== */}
      {activeLine && (
        <div className="absolute bottom-20 left-1/2 -translate-x-1/2 w-[92vw] max-w-2xl pointer-events-auto">
          <div className="relative">
            {/* Perched hand-drawn speaker portrait badge on top-left corner */}
            <div className="absolute -top-6 -left-3 z-10 w-14 h-14 rounded-full bg-[#fffaf0] border-2 border-[#f2c4cc] shadow-md flex items-center justify-center">
              <SpeakerPortraitSvg speakerId={activeLine.speakerId} className="w-12 h-12" />
            </div>

            <button
              type="button"
              onClick={onAdvanceDialogue}
              className="w-full text-left clay-surface rounded-[28px] pl-14 pr-7 py-5 hover:bg-[#fffdf7] transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm text-[#d15c7c]">{activeLine.speaker}</span>
                  {activeLine.emotion && (
                    <span className="text-xs text-[#9c7b67]">[{activeLine.emotion}]</span>
                  )}
                </div>
                <span className="text-xs font-mono-num font-bold text-[#9c7b67]">
                  {(hud.dialogue?.index ?? 0) + 1} / {hud.dialogue?.lines.length ?? 1}
                </span>
              </div>
              <p className="mt-2.5 text-base md:text-lg font-bold text-[#4f3426] leading-relaxed">
                {activeLine.text}
              </p>
              <div className="mt-2 text-right text-xs font-bold text-[#a37d68]">
                点击或按 E / Space 继续 ▸
              </div>
            </button>
          </div>
        </div>
      )}

      {/* ==================== BOTTOM-CENTER UNIFIED ACTION & SKILL DOCK ==================== */}
      {!activeLine && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 pointer-events-auto flex items-center gap-2.5">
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

      {/* ==================== OPTIONAL SINGLE-HAND VIRTUAL JOYSTICK ==================== */}
      {showTouchPad && !activeLine && (
        <div className="absolute bottom-20 left-6 pointer-events-auto">
          <div
            onPointerDown={handleJoyStart}
            onPointerMove={handleJoyMove}
            onPointerUp={handleJoyEnd}
            onPointerCancel={handleJoyEnd}
            className="w-28 h-28 rounded-full bg-[#fff9ee]/85 border-2 border-[#f2c4cc] shadow-lg flex items-center justify-center touch-none cursor-grab"
          >
            <div
              style={{ transform: `translate3d(${joyKnob.x}px, ${joyKnob.y}px, 0)` }}
              className="w-12 h-12 rounded-full bg-[#f28ca8] border-2 border-[#fffaf2] shadow-md"
            />
          </div>
        </div>
      )}
    </div>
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
