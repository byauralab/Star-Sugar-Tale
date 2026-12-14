import { Check, Hammer, Lock, Sparkles, X } from 'lucide-react';
import React, { useState } from 'react';
import { BESTIARY, HATS, WEAPONS } from '../game/storyData';
import { HatId, HudSnapshot, WeaponId } from '../game/types';

interface WardrobeModalProps {
  hud: HudSnapshot;
  initialTab?: 'wardrobe' | 'bestiary';
  onEquipWeapon: (id: WeaponId) => void;
  onEquipHat: (id: HatId) => void;
  onClose: () => void;
}

export const WardrobeBestiaryModal: React.FC<WardrobeModalProps> = ({
  hud,
  initialTab = 'wardrobe',
  onEquipWeapon,
  onEquipHat,
  onClose,
}) => {
  const [tab, setTab] = useState<'wardrobe' | 'bestiary'>(initialTab);
  const weaponList: WeaponId[] = ['spoon', 'lollipop', 'starwand'];
  const hatList: HatId[] = ['none', 'leaf', 'catears', 'crown'];

  return (
    <div className="fixed inset-0 z-30 bg-[#4f3626]/40 flex items-center justify-center p-4">
      <div className="clay-surface rounded-[28px] w-full max-w-2xl max-h-[86vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#f2d6ce]">
          <div className="flex items-center gap-2 bg-[#f7ece0] p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setTab('wardrobe')}
              className={`px-4 py-1.5 rounded-lg text-sm font-bold transition-colors cursor-pointer ${
                tab === 'wardrobe' ? 'bg-white text-[#d15c7c] shadow-sm' : 'text-[#7c5c4a]'
              }`}
            >
              外观衣橱
            </button>
            <button
              type="button"
              onClick={() => setTab('bestiary')}
              className={`px-4 py-1.5 rounded-lg text-sm font-bold transition-colors cursor-pointer ${
                tab === 'bestiary' ? 'bg-white text-[#d15c7c] shadow-sm' : 'text-[#7c5c4a]'
              }`}
            >
              梦境图鉴 ({hud.discoveredEnemies.length}/{BESTIARY.length})
            </button>
          </div>
          <div className="flex items-center gap-4">
            <span className="font-mono-num text-sm font-bold text-[#b87b22]">星糖 {hud.starSugar}</span>
            <button
              type="button"
              onClick={onClose}
              aria-label="关闭"
              className="w-9 h-9 rounded-xl bg-[#f7ece0] hover:bg-[#efdfd0] flex items-center justify-center text-[#5c3d2e] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-6 overflow-y-auto space-y-6">
          {tab === 'wardrobe' ? (
            <>
              <div>
                <h3 className="text-sm font-bold text-[#5c3d2e] mb-3">头饰外观（实时替换 3D 角色模型）</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {hatList.map((id) => {
                    const def = HATS[id];
                    const owned = hud.unlockedHats.includes(id);
                    const equipped = hud.equippedHat === id;
                    const canBuy = !owned && def.cost > 0 && hud.starSugar >= def.cost;
                    return (
                      <div
                        key={id}
                        className={`rounded-2xl p-4 border-2 transition-colors flex flex-col justify-between ${
                          equipped ? 'bg-[#fff2f5] border-[#f2a8bc]' : 'bg-[#fffdf9] border-[#f2e2d5]'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-sm text-[#4f3426]">{def.name}</span>
                            <span
                              className="w-3.5 h-3.5 rounded-full border border-white shadow-sm"
                              style={{ backgroundColor: def.accentColor }}
                            />
                          </div>
                          <p className="text-xs text-[#84624f] mt-1">{def.subtitle}</p>
                          <div className="mt-2 text-[11px] font-mono-num text-[#6e4f3e]">
                            HP +{def.hpBonus} · 移速 +{def.speedBonus.toFixed(1)}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onEquipHat(id)}
                          disabled={!owned && !canBuy}
                          className={`mt-3 w-full py-2 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                            equipped
                              ? 'bg-[#fde1e8] text-[#c75272]'
                              : owned
                                ? 'bg-[#f6ece2] text-[#5c3d2e] hover:bg-[#eedfd0]'
                                : canBuy
                                  ? 'clay-btn-primary text-white'
                                  : 'bg-[#f4ece4] text-[#ab9282] cursor-not-allowed'
                          }`}
                        >
                          {equipped
                            ? '已穿戴'
                            : owned
                              ? '穿戴'
                              : def.cost === 0
                                ? '完成主线解锁'
                                : `兑换 (${def.cost} 星糖)`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="text-sm font-bold text-[#5c3d2e] mb-3">武器外观与强化</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {weaponList.map((id) => {
                    const def = WEAPONS[id];
                    const owned = hud.unlockedWeapons.includes(id);
                    const equipped = hud.equippedWeapon === id;
                    const canBuy = !owned && def.cost > 0 && hud.starSugar >= def.cost;
                    return (
                      <div
                        key={id}
                        className={`rounded-2xl p-4 border-2 flex flex-col justify-between ${
                          equipped ? 'bg-[#fff7e2] border-[#ebc06a]' : 'bg-[#fffdf9] border-[#f2e2d5]'
                        }`}
                      >
                        <div>
                          <div className="font-bold text-sm text-[#4f3426]">{def.name}</div>
                          <p className="text-xs text-[#84624f] mt-1">{def.subtitle}</p>
                          <div className="mt-2 text-[11px] font-mono-num text-[#6e4f3e]">
                            攻击 +{def.atkBonus}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onEquipWeapon(id)}
                          disabled={!owned && !canBuy}
                          className={`mt-3 w-full py-2 rounded-xl text-xs font-bold cursor-pointer ${
                            equipped
                              ? 'bg-[#fce6a8] text-[#7c5210]'
                              : owned
                                ? 'bg-[#f6ece2] text-[#5c3d2e] hover:bg-[#eedfd0]'
                                : canBuy
                                  ? 'clay-btn-mint text-white'
                                  : 'bg-[#f4ece4] text-[#ab9282] cursor-not-allowed'
                          }`}
                        >
                          {equipped
                            ? '已装备'
                            : owned
                              ? '装备'
                              : def.cost === 0
                                ? '村长处领取'
                                : `锻造 (${def.cost} 星糖)`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {BESTIARY.map((entry) => {
                const seen = hud.discoveredEnemies.includes(entry.type);
                const count = hud.defeatedCounts[entry.type] ?? 0;
                return (
                  <div
                    key={entry.type}
                    className={`rounded-2xl p-4 border-2 ${
                      seen ? 'bg-[#fffdf9] border-[#f2e2d5]' : 'bg-[#f8f1ea] border-[#efe3d8] opacity-75'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-sm text-[#4f3426] flex items-center gap-2">
                        <span
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: seen ? entry.color : '#c7b8ab' }}
                        />
                        {seen ? entry.name : '未发现的梦境小怪'}
                      </span>
                      {seen ? (
                        <span className="font-mono-num text-[11px] text-[#84624f]">安抚 {count} 次</span>
                      ) : (
                        <Lock className="w-3.5 h-3.5 text-[#a89080]" />
                      )}
                    </div>
                    <div className="text-[11px] text-[#967461] mt-1">
                      {entry.chapter} · {entry.role}
                    </div>
                    <p className="text-xs text-[#6f503f] mt-2 leading-relaxed">
                      {seen ? entry.flavor : '继续探索各章箱庭地图以解锁图鉴记录。'}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

interface ForgeModalProps {
  hud: HudSnapshot;
  onForgeWeapon: (id: WeaponId) => void;
  onClose: () => void;
}

export const BlacksmithForgeModal: React.FC<ForgeModalProps> = ({ hud, onForgeWeapon, onClose }) => {
  const list: WeaponId[] = ['spoon', 'lollipop', 'starwand'];
  return (
    <div className="fixed inset-0 z-30 bg-[#4f3626]/40 flex items-center justify-center p-4">
      <div className="clay-surface rounded-[28px] w-full max-w-lg p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-[#5c3d2e] font-bold text-lg">
            <Hammer className="w-5 h-5 text-[#c77d32]" />
            铁匠大叔的星糖工坊
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭"
            className="w-9 h-9 rounded-xl bg-[#f7ece0] hover:bg-[#efdfd0] flex items-center justify-center text-[#5c3d2e] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <p className="text-xs text-[#84624f] mt-1">
          当前星糖：<span className="font-mono-num font-bold text-[#b87b22]">{hud.starSugar}</span> · 锻造后实时替换 3D 武器模型
        </p>

        <div className="mt-4 space-y-3">
          {list.map((id) => {
            const def = WEAPONS[id];
            const owned = hud.unlockedWeapons.includes(id);
            const equipped = hud.equippedWeapon === id;
            const canBuy = !owned && hud.starSugar >= def.cost;
            return (
              <div
                key={id}
                className="rounded-2xl p-4 bg-[#fffdf9] border-2 border-[#f2e2d5] flex items-center justify-between gap-4"
              >
                <div>
                  <div className="font-bold text-sm text-[#4f3426]">{def.name}</div>
                  <div className="text-xs text-[#84624f] mt-0.5">{def.subtitle}</div>
                  <div className="text-[11px] font-mono-num text-[#6e4f3e] mt-1">
                    攻击力 +{def.atkBonus} · 挥击范围 +{def.rangeBonus.toFixed(1)}m
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onForgeWeapon(id)}
                  disabled={!owned && !canBuy}
                  className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                    equipped
                      ? 'bg-[#fce6a8] text-[#7c5210]'
                      : owned
                        ? 'bg-[#f6ece2] text-[#5c3d2e] hover:bg-[#eedfd0]'
                        : canBuy
                          ? 'clay-btn-primary text-white'
                          : 'bg-[#f4ece4] text-[#ab9282] cursor-not-allowed'
                  }`}
                >
                  {equipped ? (
                    <span className="flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" /> 已装备
                    </span>
                  ) : owned ? (
                    '切换装备'
                  ) : (
                    `锻造 · ${def.cost}星糖`
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

interface PauseModalProps {
  hud: HudSnapshot;
  onResume: () => void;
  onReturnTitle: () => void;
  onToggleMute: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({ hud, onResume, onReturnTitle, onToggleMute }) => (
  <div className="fixed inset-0 z-30 bg-[#4f3626]/40 flex items-center justify-center p-4">
    <div className="clay-surface rounded-[28px] w-full max-w-sm p-6 text-center">
      <h2 className="text-xl font-black text-[#4f3426]">游戏已暂停</h2>
      <p className="text-xs text-[#84624f] mt-1">进度已自动保存至本地浏览器，随时可继续冒险</p>

      <div className="mt-5 bg-[#faf1e6] rounded-2xl p-3.5 text-left text-xs text-[#694a39] space-y-1.5 border border-[#f2dfd0]">
        <div>WASD / 方向键：斜45°自由移动</div>
        <div>J：三段轻重连击（内置自动软锁敌）</div>
        <div>K：无敌帧冲刺闪避</div>
        <div>L / U：星糖旋风斩 / 星光召唤</div>
        <div>E：与村长、铁匠、裁缝及传送门交互</div>
      </div>

      <div className="mt-6 flex flex-col gap-2.5">
        <button
          type="button"
          onClick={onResume}
          className="clay-btn-primary text-white font-bold py-3 rounded-2xl cursor-pointer"
        >
          继续冒险
        </button>
        <button
          type="button"
          onClick={onToggleMute}
          className="clay-surface text-[#5c3d2e] font-bold py-2.5 rounded-2xl hover:bg-white cursor-pointer"
        >
          音效与音乐：{hud.muted ? '已静音' : '开启中'}
        </button>
        <button
          type="button"
          onClick={onReturnTitle}
          className="text-sm font-semibold text-[#8a6856] hover:text-[#4f3426] py-2 cursor-pointer"
        >
          返回主界面
        </button>
      </div>
    </div>
  </div>
);

interface VictoryModalProps {
  hud: HudSnapshot;
  onStartEndless: () => void;
  onContinueExplore: () => void;
}

export const VictoryModal: React.FC<VictoryModalProps> = ({ hud, onStartEndless, onContinueExplore }) => (
  <div className="fixed inset-0 z-30 bg-[#4f3626]/40 flex items-center justify-center p-4">
    <div className="clay-surface rounded-[28px] w-full max-w-md p-7 text-center">
      <div className="w-16 h-16 mx-auto rounded-2xl bg-[#fff2cc] border-2 border-[#f2c4cc] flex items-center justify-center shadow-md">
        <Sparkles className="w-8 h-8 text-[#d48b22]" />
      </div>
      <h2 className="mt-4 text-2xl font-black text-[#4f3426]">许愿八音盒重启啦！</h2>
      <p className="mt-2 text-sm text-[#70503e] leading-relaxed">
        温柔的摇篮曲再次飘荡在星糖小镇上空。云朵鲸、松果熊和所有梦境小怪都安心地进入了甜美梦乡。
      </p>

      <div className="mt-5 grid grid-cols-3 gap-2 bg-[#faf1e6] rounded-2xl p-3 text-center border border-[#f2dfd0]">
        <div>
          <div className="text-[11px] text-[#8a6856]">当前等级</div>
          <div className="font-mono-num font-black text-base text-[#d15c7c]">Lv.{hud.level}</div>
        </div>
        <div>
          <div className="text-[11px] text-[#8a6856]">收集星糖</div>
          <div className="font-mono-num font-black text-base text-[#b87b22]">{hud.starSugar}</div>
        </div>
        <div>
          <div className="text-[11px] text-[#8a6856]">怪物图鉴</div>
          <div className="font-mono-num font-black text-base text-[#469e6d]">
            {hud.discoveredEnemies.length}/{BESTIARY.length}
          </div>
        </div>
      </div>

      <p className="mt-4 text-xs font-bold text-[#b87b22]">已解锁奖励外观【星糖小皇冠】与【无尽梦境模式】！</p>

      <div className="mt-6 flex flex-col gap-2.5">
        <button
          type="button"
          onClick={onStartEndless}
          className="clay-btn-primary text-white font-bold py-3 rounded-2xl cursor-pointer"
        >
          开启无尽梦境派对
        </button>
        <button
          type="button"
          onClick={onContinueExplore}
          className="clay-surface text-[#5c3d2e] font-bold py-2.5 rounded-2xl hover:bg-white cursor-pointer"
        >
          留在小镇自由探索与换装
        </button>
      </div>
    </div>
  </div>
);
