import { Volume2, VolumeX } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { HudSnapshot } from '../game/types';

interface TitleOverlayProps {
  hud: HudSnapshot;
  onStart: (continueSave: boolean) => void;
  onToggleMute: () => void;
}

export const TitleOverlay: React.FC<TitleOverlayProps> = ({ hud, onStart, onToggleMute }) => {
  const [isTouchDevice, setIsTouchDevice] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 860 : false
  );

  useEffect(() => {
    const check = () => {
      setIsTouchDevice(window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 860);
    };
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  return (
    <div
      className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between px-4 sm:px-6 md:px-10"
      style={{
        paddingTop: 'max(1rem, env(safe-area-inset-top))',
        paddingBottom: 'max(1rem, env(safe-area-inset-bottom))',
      }}
    >
      <div className="flex justify-end">
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={hud.muted ? '开启声音' : '静音'}
          className="pointer-events-auto clay-surface rounded-2xl w-11 h-11 flex items-center justify-center text-[#6e4b3a] hover:scale-105 active:scale-95 transition-transform cursor-pointer"
        >
          {hud.muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
        </button>
      </div>

      {/* Left-aligned storybook title lockup over golden-hour diorama */}
      <div className="max-w-lg my-auto pointer-events-auto">
        <svg
          viewBox="0 0 470 156"
          className="w-full max-w-[330px] sm:max-w-[435px] h-auto drop-shadow-[0_10px_22px_rgba(92,58,38,0.28)]"
          role="img"
          aria-label="星糖物语 Star Sugar Tale"
        >
          <defs>
            {/* Golden gear-star metallic gradients & specular highlight */}
            <linearGradient id="gearGoldOuter" x1="0" y1="0" x2="0.85" y2="1">
              <stop offset="0%" stopColor="#fff3b8" />
              <stop offset="42%" stopColor="#f6c453" />
              <stop offset="100%" stopColor="#c98026" />
            </linearGradient>
            <radialGradient id="gearGoldCenter" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#fffef8" />
              <stop offset="68%" stopColor="#fcecd2" />
              <stop offset="100%" stopColor="#e8c38a" />
            </radialGradient>
            <linearGradient id="gearGlossArc" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
            </linearGradient>

            {/* Warm rounded cocoa-brown 3D lettering gradient */}
            <linearGradient id="titleCocoa3D" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#a06848" />
              <stop offset="45%" stopColor="#7d4c32" />
              <stop offset="100%" stopColor="#583422" />
            </linearGradient>
            <linearGradient id="titleSubCocoa" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#8d5d43" />
              <stop offset="100%" stopColor="#65402c" />
            </linearGradient>
          </defs>

          {/* Music-box golden gear-star crest with soft cream stroke and specular sheen */}
          <g transform="translate(54, 66)">
            {/* Subtle warm shadow underneath gear */}
            <circle cx="0" cy="4" r="35" fill="rgba(96,58,32,0.22)" />
            {/* 8 sculpted gear teeth */}
            {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
              <rect
                key={deg}
                x="-6"
                y="-40"
                width="12"
                height="15"
                rx="4.5"
                fill="url(#gearGoldOuter)"
                stroke="#fffbf2"
                strokeWidth="3.5"
                strokeLinejoin="round"
                transform={`rotate(${deg})`}
              />
            ))}
            {/* Main golden gear body */}
            <circle cx="0" cy="0" r="31" fill="url(#gearGoldOuter)" stroke="#fffbf2" strokeWidth="4.2" />
            {/* Top specular highlight arc */}
            <path d="M-21,-11 A24,24 0 0,1 21,-11 A22,18 0 0,0 -21,-11 Z" fill="url(#gearGlossArc)" />
            {/* Inner recessed warm cream ring */}
            <circle cx="0" cy="0" r="16.5" fill="url(#gearGoldCenter)" stroke="#d9963a" strokeWidth="2.2" />
            {/* Golden-amber centered 5-point star with highlight */}
            <path
              d="M0,-11.5 L3.1,-3.6 L11.5,-3.2 L4.9,2 L7.1,10.2 L0,5.4 L-7.1,10.2 L-4.9,2 L-11.5,-3.2 L-3.1,-3.6 Z"
              fill="url(#gearGoldOuter)"
              stroke="#b8711c"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
          </g>

          {/* Soft warm 3D underside drop shadow layer for main Chinese title */}
          <text
            x="108"
            y="89"
            fontFamily="Fredoka, 'Noto Sans SC', sans-serif"
            fontSize="67"
            fontWeight="900"
            fill="rgba(104, 62, 38, 0.34)"
            stroke="rgba(104, 62, 38, 0.24)"
            strokeWidth="16"
            strokeLinejoin="round"
            paintOrder="stroke fill"
            letterSpacing="4"
          >
            星糖物语
          </text>

          {/* Thick cream-white storybook outer stroke */}
          <text
            x="108"
            y="84"
            fontFamily="Fredoka, 'Noto Sans SC', sans-serif"
            fontSize="67"
            fontWeight="900"
            fill="#fffbf2"
            stroke="#fffbf2"
            strokeWidth="15"
            strokeLinejoin="round"
            paintOrder="stroke fill"
            letterSpacing="4"
          >
            星糖物语
          </text>

          {/* Warm cocoa-brown 3D fill with subtle inner highlight rim */}
          <text
            x="108"
            y="84"
            fontFamily="Fredoka, 'Noto Sans SC', sans-serif"
            fontSize="67"
            fontWeight="900"
            fill="url(#titleCocoa3D)"
            stroke="#c48a62"
            strokeWidth="1.2"
            letterSpacing="4"
          >
            星糖物语
          </text>

          {/* English subtitle with crisp cream outline */}
          <text
            x="112"
            y="125"
            fontFamily="Fredoka, sans-serif"
            fontSize="20.5"
            fontWeight="700"
            fill="url(#titleSubCocoa)"
            stroke="#fffbf2"
            strokeWidth="6"
            strokeLinejoin="round"
            paintOrder="stroke fill"
            letterSpacing="3.2"
          >
            STAR SUGAR TALE
          </text>
        </svg>

        {/* Creamy micro-frosted intro card with fine blush/gold border */}
        <p className="mt-2.5 sm:mt-3 text-[13px] sm:text-sm md:text-base font-medium text-[#5c3d2e] clay-surface-soft inline-block px-4 py-2.5 sm:px-5 sm:py-3 rounded-2xl leading-relaxed max-w-[92vw] sm:max-w-[470px]">
          许愿八音盒停转了——挥舞木勺安抚失眠的梦境小怪，找回三枚发条碎片吧。
        </p>

        {/* Double-layer glossy candy-pink primary CTA */}
        <div className="mt-5 sm:mt-6 flex flex-wrap items-center gap-3">
          {hud.hasSaveData ? (
            <>
              <button
                type="button"
                onClick={() => onStart(true)}
                className="clay-btn-primary text-white font-bold text-base sm:text-lg px-8 sm:px-9 py-3 sm:py-3.5 rounded-2xl whitespace-nowrap shrink-0 cursor-pointer"
              >
                继续冒险
              </button>
              <button
                type="button"
                onClick={() => onStart(false)}
                className="clay-surface text-[#5c3d2e] font-semibold text-sm sm:text-base px-6 py-3 sm:py-3.5 rounded-2xl hover:bg-white active:scale-95 transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                重新开始
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => onStart(false)}
              className="clay-btn-primary text-white font-bold text-base sm:text-lg px-10 py-3 sm:py-3.5 rounded-2xl whitespace-nowrap shrink-0 cursor-pointer"
            >
              开始冒险
            </button>
          )}
        </div>
      </div>

      {/* Bottom control strip: warm cream micro-frosted pill adapting cleanly to mobile touch vs desktop */}
      <div className="flex justify-center">
        <div className="clay-surface px-4 sm:px-6 py-2 rounded-2xl text-[11px] sm:text-xs md:text-sm font-medium text-[#684736] tracking-wide text-center max-w-[95vw]">
          {isTouchDevice
            ? '左手摇杆移动 · 右手连击 / 冲刺 / 技能 · 靠近角色点击互动'
            : 'WASD 移动 · J 三段连击 · K 冲刺闪避 · L 旋风斩 · U 星光召唤 · E 对话 · Esc 暂停'}
        </div>
      </div>
    </div>
  );
};
