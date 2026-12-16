import {
  CheckCircle2,
  Crown,
  Flame,
  Lock,
  Map,
  Play,
  Shield,
  Sparkles,
  Star,
  Timer,
  X,
  Zap,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import {
  CHAPTER_THEMES,
  getChapterThemeMeta,
  getNextStageId,
  getStageConfig,
  isStageUnlocked,
  SKILL_META,
  STAGES_CONFIG,
} from '../game/stagesConfig';
import { HudSnapshot, StageMechanicId, UnlockableSkillId } from '../game/types';

const MECHANIC_LABELS: Record<StageMechanicId, string> = {
  tide: '潮汐涨落',
  ice: '滑行冰面',
  cold: '寒气值与烤火盆',
  gear: '旋转齿轮地板',
  laser: '发条激光机关',
  wind: '梦境强风',
  aurora_shift: '极光冰风交替',
};

const SKILL_UNLOCK_STAGE: Record<UnlockableSkillId, string> = {
  charged_heavy: '4-3',
  double_dash: '6-1',
};

interface WorldMapModalProps {
  hud: HudSnapshot;
  onSelectStage: (stageId: string) => void;
  onClose: () => void;
}

export const WorldMapModal: React.FC<WorldMapModalProps> = ({ hud, onSelectStage, onClose }) => {
  const defaultStage = hud.activeStage?.stageId ?? hud.unlockedStage ?? '1-1';
  const [selectedId, setSelectedId] = useState<string>(defaultStage);

  const totalStars = useMemo(
    () => Object.values(hud.stageStars).reduce((acc, s) => acc + (s || 0), 0),
    [hud.stageStars]
  );

  const selectedStage = getStageConfig(selectedId) ?? STAGES_CONFIG[0];
  const selectedTheme = getChapterThemeMeta(selectedStage.theme);
  const selectedUnlocked = isStageUnlocked(selectedStage.id, hud.unlockedStage, hud.devUnlockAll);
  const selectedStars = hud.stageStars[selectedStage.id] ?? 0;

  return (
    <div className="fixed inset-0 z-30 bg-[#4f3626]/48 flex items-center justify-center p-2.5 sm:p-5">
      <div className="clay-surface rounded-[28px] w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Top Storybook Map Header */}
        <div className="px-4 sm:px-6 py-3.5 border-b border-[#f0d5c8] bg-[#fffaf0] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-[#fdebf0] border-2 border-[#f2c4cc] flex items-center justify-center shrink-0">
              <Map className="w-5 h-5 text-[#d15c7c]" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-[#4f3426] leading-tight">
                星糖冒险大地图 · 7 大章节 21 关
              </h2>
              <p className="text-[11px] sm:text-xs text-[#84624f]">
                收集金色星糖评价，通关 4-3 解锁「蓄力重击」，通关 6-1 解锁「二段冲刺」
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <div className="flex items-center gap-1.5 bg-[#fff2cc] border border-[#ebd08c] px-3 py-1.5 rounded-xl">
              <Star className="w-4 h-4 fill-[#f5b429] text-[#d48b22]" />
              <span className="font-mono-num font-black text-xs sm:text-sm text-[#7a4f12]">
                {totalStars} / {STAGES_CONFIG.length * 3}
              </span>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="关闭地图"
              className="w-9 h-9 rounded-xl bg-[#f7ece0] hover:bg-[#efdfd0] flex items-center justify-center text-[#5c3d2e] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Unlocked Action Skills Strip */}
        <div className="px-4 sm:px-6 py-2 bg-[#faf1e6] border-b border-[#f2dfd0] flex flex-wrap items-center gap-2 text-[11px]">
          <span className="font-bold text-[#7c5c4b]">已习得冒险动作：</span>
          {(['charged_heavy', 'double_dash'] as const).map((sk) => {
            const unlocked = hud.unlockedSkills.includes(sk);
            const meta = SKILL_META[sk];
            return (
              <span
                key={sk}
                className={`px-2.5 py-1 rounded-lg font-bold flex items-center gap-1 border ${
                  unlocked
                    ? 'bg-[#fffdf8] text-[#b86d16] border-[#ebc675]'
                    : 'bg-[#efe6dc] text-[#9b8273] border-[#e2d4c6]'
                }`}
              >
                {unlocked ? <Zap className="w-3 h-3 text-[#e09322]" /> : <Lock className="w-3 h-3" />}
                {meta.name}（{unlocked ? meta.hotkey : `通关 ${SKILL_UNLOCK_STAGE[sk]} 解锁`}）
              </span>
            );
          })}
        </div>

        {/* Scrollable 7-Chapter Hand-Drawn Node Map */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 bg-[#fff9f1]">
          {CHAPTER_THEMES.map((ch) => {
            const chapterStages = STAGES_CONFIG.filter((s) => s.chapter === ch.chapter);
            const chapterStars = chapterStages.reduce((sum, s) => sum + (hud.stageStars[s.id] ?? 0), 0);

            return (
              <div
                key={ch.chapter}
                className="rounded-[22px] border-2 p-3.5 sm:p-4 transition-colors"
                style={{
                  backgroundColor: ch.cardBg,
                  borderColor: `${ch.accentColor}66`,
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2">
                    <span
                      className="text-[11px] font-black text-white px-2.5 py-0.5 rounded-lg"
                      style={{ backgroundColor: ch.accentColor }}
                    >
                      {ch.badgeText}
                    </span>
                    <span className="font-black text-sm sm:text-base text-[#4f3426]">{ch.name}</span>
                    <span className="text-[11px] text-[#7c5c4b] hidden sm:inline">· {ch.subtitle}</span>
                  </div>
                  <div className="flex items-center gap-1 font-mono-num text-xs font-bold text-[#8a6020]">
                    <Star className="w-3.5 h-3.5 fill-[#f5b429] text-[#d48b22]" />
                    <span>{chapterStars}/9</span>
                  </div>
                </div>

                {/* 3 Connected Stage Nodes with Dashed Path */}
                <div className="relative grid grid-cols-3 gap-2 sm:gap-4 items-center">
                  {/* Dashed connector line behind nodes */}
                  <div
                    className="absolute top-1/2 left-[14%] right-[14%] border-t-2 border-dashed pointer-events-none"
                    style={{ borderColor: `${ch.accentColor}88` }}
                  />

                  {chapterStages.map((st) => {
                    const unlocked = isStageUnlocked(st.id, hud.unlockedStage, hud.devUnlockAll);
                    const stars = hud.stageStars[st.id] ?? 0;
                    const isSelected = selectedStage.id === st.id;
                    const isBoss = st.stageType === 'boss';
                    const isCurrent = hud.activeStage?.stageId === st.id;

                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setSelectedId(st.id)}
                        className={`relative z-10 rounded-2xl p-2.5 sm:p-3 border-2 text-center transition-transform cursor-pointer flex flex-col items-center ${
                          isSelected
                            ? 'bg-white shadow-md scale-[1.03]'
                            : unlocked
                              ? 'bg-[#fffdf8]/95 hover:bg-white'
                              : 'bg-[#efe6dc]/90 opacity-75'
                        }`}
                        style={{
                          borderColor: isSelected
                            ? ch.accentColor
                            : unlocked
                              ? `${ch.accentColor}55`
                              : '#d9c9ba',
                        }}
                      >
                        <div className="flex items-center justify-center gap-1">
                          {isBoss && (
                            <Crown
                              className="w-3.5 h-3.5 shrink-0"
                              style={{ color: unlocked ? '#d98727' : '#a48d7e' }}
                            />
                          )}
                          <span
                            className="font-mono-num font-black text-xs sm:text-sm"
                            style={{ color: unlocked ? '#4f3426' : '#8f796b' }}
                          >
                            {st.id}
                          </span>
                          {!unlocked && <Lock className="w-3 h-3 text-[#9b8273]" />}
                        </div>

                        <div className="text-[11px] sm:text-xs font-bold text-[#694a39] truncate w-full mt-0.5">
                          {st.title}
                        </div>

                        {/* 3-Star Rating Row */}
                        <div className="flex items-center justify-center gap-0.5 mt-1.5">
                          {[1, 2, 3].map((idx) => (
                            <Star
                              key={idx}
                              className={`w-3.5 h-3.5 ${
                                idx <= stars
                                  ? 'fill-[#f5b429] text-[#d48b22]'
                                  : 'fill-[#ece1d4] text-[#d4c2b2]'
                              }`}
                            />
                          ))}
                        </div>

                        {isCurrent && (
                          <span className="mt-1 text-[10px] font-bold text-[#d15c7c]">当前所在</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Bottom Selected Stage Briefing & Launch Bar */}
        <div className="px-4 sm:px-6 py-3.5 border-t border-[#f0d5c8] bg-[#fffaf0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono-num font-black text-sm text-[#d15c7c]">{selectedStage.id}</span>
              <span className="font-black text-sm sm:text-base text-[#4f3426]">{selectedStage.title}</span>
              {selectedStage.stageType === 'boss' && (
                <span className="text-[10px] font-black bg-[#ffe6b3] text-[#8a5512] px-2 py-0.5 rounded-lg">
                  守关首领战
                </span>
              )}
              {selectedStage.rewards.unlockSkill && (
                <span className="text-[10px] font-black bg-[#fde8ee] text-[#c75272] px-2 py-0.5 rounded-lg">
                  通关解锁：{SKILL_META[selectedStage.rewards.unlockSkill].name}
                </span>
              )}
            </div>

            <p className="text-xs text-[#7c5c4b] mt-0.5">{selectedTheme.name} · {selectedTheme.subtitle}</p>

            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#84624f]">
              <span className="flex items-center gap-1">
                <Timer className="w-3.5 h-3.5 text-[#5696c4]" />
                三星限时：{selectedStage.starConditions.maxSeconds}秒
              </span>
              <span className="flex items-center gap-1">
                <Shield className="w-3.5 h-3.5 text-[#52a67a]" />
                血量 &gt; 50%
              </span>
              <span className="font-mono-num font-bold text-[#b87b22]">
                奖励：+{selectedStage.rewards.starSugar} 星糖
                {selectedStage.rewards.stardustCrystals > 0 ? ` · +${selectedStage.rewards.stardustCrystals} 结晶` : ''}
              </span>
              {selectedStage.mechanics.length > 0 && (
                <span className="flex items-center gap-1 text-[#b86d16] font-bold">
                  <Flame className="w-3.5 h-3.5" />
                  {selectedStage.mechanics.map((m) => MECHANIC_LABELS[m]).join(' / ')}
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            disabled={!selectedUnlocked}
            onClick={() => onSelectStage(selectedStage.id)}
            className={`px-6 py-3 rounded-2xl font-black text-sm flex items-center justify-center gap-1.5 shrink-0 cursor-pointer transition-transform ${
              selectedUnlocked
                ? 'clay-btn-primary text-white hover:scale-[1.02] active:scale-95'
                : 'bg-[#e9ddd2] text-[#9c8273] cursor-not-allowed'
            }`}
          >
            {selectedUnlocked ? (
              <>
                <Play className="w-4 h-4 fill-current" />
                {selectedStars > 0 ? '再次挑战' : '出发冒险'}
              </>
            ) : (
              <>
                <Lock className="w-4 h-4" />
                请先通关前置关卡
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

interface StageClearModalProps {
  hud: HudSnapshot;
  onNextStage: (nextId: string) => void;
  onOpenWorldMap: () => void;
  onReturnPlaza: () => void;
}

export const StageClearModal: React.FC<StageClearModalProps> = ({
  hud,
  onNextStage,
  onOpenWorldMap,
  onReturnPlaza,
}) => {
  const summary = hud.stageClearSummary;
  if (!summary) return null;

  const nextId = summary.nextStageId ?? getNextStageId(summary.stageId);
  const newSkillMeta = summary.unlockedSkill ? SKILL_META[summary.unlockedSkill] : null;
  const isFinalClear = summary.stageId === '7-3' || Boolean(summary.isFinalEnding);

  return (
    <div className="fixed inset-0 z-30 bg-[#4f3626]/48 flex items-center justify-center p-4">
      <div className="clay-surface rounded-[28px] w-full max-w-md p-6 text-center">
        <div className="text-xs font-mono-num font-black text-[#d15c7c]">
          关卡 {summary.stageId} 通关！
        </div>
        <h2 className="text-xl sm:text-2xl font-black text-[#4f3426] mt-0.5">{summary.title}</h2>

        {/* 3 Big Golden Stars */}
        <div className="mt-4 flex items-center justify-center gap-3">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className={`w-12 h-12 rounded-2xl flex items-center justify-center border-2 ${
                idx <= summary.stars
                  ? 'bg-[#fff4cc] border-[#f2c45a] shadow-md'
                  : 'bg-[#f4ece4] border-[#e5d8cc]'
              }`}
            >
              <Star
                className={`w-7 h-7 ${
                  idx <= summary.stars ? 'fill-[#f5b429] text-[#d48b22]' : 'fill-[#e0d4c8] text-[#c7b6a6]'
                }`}
              />
            </div>
          ))}
        </div>

        {/* 3-Star Condition Checkmarks */}
        <div className="mt-4 bg-[#faf1e6] rounded-2xl p-3.5 border border-[#f2dfd0] text-left space-y-2 text-xs">
          <div className="flex items-center justify-between text-[#4f3426] font-bold">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-[#46a875]" />
              成功通关本关
            </span>
            <span className="text-[#46a875]">达成</span>
          </div>
          <div className="flex items-center justify-between font-bold">
            <span className={`flex items-center gap-1.5 ${summary.condHp ? 'text-[#4f3426]' : 'text-[#9b8273]'}`}>
              <CheckCircle2 className={`w-4 h-4 ${summary.condHp ? 'text-[#46a875]' : 'text-[#cbb8a8]'}`} />
              通关剩余血量 &gt; 50%
            </span>
            <span className={`font-mono-num ${summary.condHp ? 'text-[#46a875]' : 'text-[#9b8273]'}`}>
              {Math.round(summary.hpRatio * 100)}%
            </span>
          </div>
          <div className="flex items-center justify-between font-bold">
            <span className={`flex items-center gap-1.5 ${summary.condTime ? 'text-[#4f3426]' : 'text-[#9b8273]'}`}>
              <CheckCircle2 className={`w-4 h-4 ${summary.condTime ? 'text-[#46a875]' : 'text-[#cbb8a8]'}`} />
              限时内完成（{summary.maxSeconds} 秒）
            </span>
            <span className={`font-mono-num ${summary.condTime ? 'text-[#46a875]' : 'text-[#9b8273]'}`}>
              {summary.elapsedSeconds} 秒
            </span>
          </div>
        </div>

        {/* Rewards Strip */}
        <div className="mt-3 flex items-center justify-center gap-3 font-mono-num text-xs font-black">
          <span className="bg-[#fff3cc] text-[#9e6814] px-3 py-1 rounded-xl border border-[#ebd08c]">
            +{summary.rewardSugar} 星糖
          </span>
          {summary.rewardCrystals > 0 && (
            <span className="bg-[#e8f6ff] text-[#357ca5] px-3 py-1 rounded-xl border border-[#b4dff7]">
              +{summary.rewardCrystals} 星尘结晶
            </span>
          )}
        </div>

        {/* New Skill Unlocked Callout */}
        {newSkillMeta && (
          <div className="mt-3 bg-[#fff0f4] border-2 border-[#f2b3c4] rounded-2xl p-3 text-left">
            <div className="text-xs font-black text-[#c75272] flex items-center gap-1">
              <Zap className="w-4 h-4" />
              习得全新冒险动作：【{newSkillMeta.name}】（{newSkillMeta.hotkey}）
            </div>
            <p className="text-[11px] text-[#7c5c4b] mt-1">{newSkillMeta.desc}</p>
          </div>
        )}

        {isFinalClear && (
          <div className="mt-3 bg-[#f3ecff] border-2 border-[#c8b2f5] rounded-2xl p-3 text-left">
            <div className="text-xs font-black text-[#744bc4] flex items-center gap-1">
              <Sparkles className="w-4 h-4" />
              全 21 关大冒险通关！已开启【无尽梦境塔】终极爬塔！
            </div>
            <p className="text-[11px] text-[#6d5894] mt-1">
              返回八音盒广场即可进入发光的梦境回廊，继续挑战 Roguelike 爬塔与星糖工坊！
            </p>
          </div>
        )}

        <div className="mt-5 flex flex-col gap-2">
          {nextId && (
            <button
              type="button"
              onClick={() => onNextStage(nextId)}
              className="clay-btn-primary text-white font-black py-3 rounded-2xl flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              挑战下一关 ({nextId})
            </button>
          )}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onOpenWorldMap}
              className="clay-surface text-[#5c3d2e] font-bold py-2.5 rounded-2xl hover:bg-white text-xs sm:text-sm cursor-pointer"
            >
              冒险大地图
            </button>
            <button
              type="button"
              onClick={onReturnPlaza}
              className="clay-surface text-[#5c3d2e] font-bold py-2.5 rounded-2xl hover:bg-white text-xs sm:text-sm cursor-pointer"
            >
              返回八音盒广场
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
