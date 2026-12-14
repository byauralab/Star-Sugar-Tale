import { Volume2, VolumeX } from 'lucide-react';
import React from 'react';
import { HudSnapshot } from '../game/types';

interface TitleOverlayProps {
  hud: HudSnapshot;
  onStart: (continueSave: boolean) => void;
  onToggleMute: () => void;
}

export const TitleOverlay: React.FC<TitleOverlayProps> = ({ hud, onStart, onToggleMute }) => {
  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-6 md:p-10">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={hud.muted ? '开启声音' : '静音'}
          className="pointer-events-auto clay-surface rounded-2xl w-11 h-11 flex items-center justify-center text-[#6e4b3a] hover:scale-105 transition-transform cursor-pointer"
        >
          {hud.muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
        </button>
      </div>

      {/* Left-aligned storybook title lockup over golden-hour diorama */}
      <div className="max-w-lg my-auto pointer-events-auto">
        <svg
          viewBox="0 0 460 150"
          className="w-full max-w-[430px] h-auto drop-shadow-[0_8px_18px_rgba(92,61,46,0.22)]"
          role="img"
          aria-label="星糖物语 Star Sugar Tale"
        >
          <defs>
            <linearGradient id="titleCream" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fffdf7" />
              <stop offset="100%" stopColor="#fae7d8" />
            </linearGradient>
            <linearGradient id="titleGold" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#ffe488" />
              <stop offset="100%" stopColor="#d99438" />
            </linearGradient>
            <linearGradient id="titleCocoa" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6e4736" />
              <stop offset="100%" stopColor="#4f3123" />
            </linearGradient>
          </defs>

          {/* Music-box golden gear crest */}
          <g transform="translate(52, 62)">
            <circle cx="0" cy="0" r="30" fill="url(#titleGold)" stroke="#fffaf0" strokeWidth="4" />
            <circle cx="0" cy="0" r="11" fill="#fff7ea" />
            {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
              <rect
                key={deg}
                x="-5"
                y="-38"
                width="10"
                height="12"
                rx="3"
                fill="url(#titleGold)"
                stroke="#fffaf0"
                strokeWidth="2"
                transform={`rotate(${deg})`}
              />
            ))}
            <path
              d="M0,-10 L2.8,-3 L10,-3 L4.2,1.5 L6.4,8.5 L0,4.2 L-6.4,8.5 L-4.2,1.5 L-10,-3 L-2.8,-3 Z"
              fill="#e87091"
            />
          </g>

          <text
            x="104"
            y="84"
            fontFamily="Fredoka, 'Noto Sans SC', sans-serif"
            fontSize="66"
            fontWeight="900"
            fill="url(#titleCream)"
            stroke="#fffaf0"
            strokeWidth="14"
            strokeLinejoin="round"
            paintOrder="stroke fill"
            letterSpacing="4"
          >
            星糖物语
          </text>
          <text
            x="104"
            y="84"
            fontFamily="Fredoka, 'Noto Sans SC', sans-serif"
            fontSize="66"
            fontWeight="900"
            fill="url(#titleCocoa)"
            letterSpacing="4"
          >
            星糖物语
          </text>

          <text
            x="108"
            y="122"
            fontFamily="Fredoka, sans-serif"
            fontSize="20"
            fontWeight="600"
            fill="#855a44"
            stroke="#fffaf0"
            strokeWidth="5"
            paintOrder="stroke fill"
            letterSpacing="3"
          >
            STAR SUGAR TALE
          </text>
        </svg>

        <p className="mt-3 text-sm md:text-base font-medium text-[#5c3d2e] clay-surface-soft inline-block px-4 py-2 rounded-2xl">
          许愿八音盒停转了——挥舞木勺安抚失眠的梦境小怪，找回三枚发条碎片吧。
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          {hud.hasSaveData ? (
            <>
              <button
                type="button"
                onClick={() => onStart(true)}
                className="clay-btn-primary text-white font-bold text-lg px-8 py-3.5 rounded-2xl whitespace-nowrap shrink-0 cursor-pointer"
              >
                继续冒险
              </button>
              <button
                type="button"
                onClick={() => onStart(false)}
                className="clay-surface text-[#5c3d2e] font-semibold text-base px-6 py-3.5 rounded-2xl hover:bg-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                重新开始
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => onStart(false)}
              className="clay-btn-primary text-white font-bold text-lg px-9 py-3.5 rounded-2xl whitespace-nowrap shrink-0 cursor-pointer"
            >
              开始冒险
            </button>
          )}
        </div>
      </div>

      <div className="flex justify-center">
        <div className="clay-surface px-5 py-2 rounded-2xl text-xs md:text-sm font-medium text-[#6b4a3a] tracking-wide">
          WASD 移动 · J 三段连击 · K 冲刺闪避 · L 旋风斩 · U 星光召唤 · E 对话 · Esc 暂停
        </div>
      </div>
    </div>
  );
};
