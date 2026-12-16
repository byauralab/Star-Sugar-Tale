import { Check, Flame, Gift, Hammer, Home, Lock, Map, Shield, Sparkles, Wrench, X } from 'lucide-react';
import React, { useState } from 'react';
import { BADGES, BESTIARY, HATS, TRAILS, WEAPON_SKINS, WEAPONS } from '../game/storyData';
import { BadgeId, HatId, HudSnapshot, TrailId, WeaponId, WeaponSkinId } from '../game/types';

interface WardrobeModalProps {
  hud: HudSnapshot;
  initialTab?: 'wardrobe' | 'badges' | 'bestiary';
  onEquipWeapon: (id: WeaponId) => void;
  onEquipWeaponSkin: (id: WeaponSkinId) => void;
  onEquipHat: (id: HatId) => void;
  onEquipTrail: (id: TrailId) => void;
  onToggleBadge: (id: BadgeId) => void;
  onOpenShowcase: () => void;
  onClose: () => void;
}

export const WardrobeBestiaryModal: React.FC<WardrobeModalProps> = ({
  hud,
  initialTab = 'wardrobe',
  onEquipWeapon,
  onEquipWeaponSkin,
  onEquipHat,
  onEquipTrail,
  onToggleBadge,
  onOpenShowcase,
  onClose,
}) => {
  const [tab, setTab] = useState<'wardrobe' | 'badges' | 'bestiary'>(initialTab);
  const weaponList: WeaponId[] = ['spoon', 'lollipop', 'starwand'];
  const hatList: HatId[] = ['none', 'leaf', 'catears', 'bow', 'starclip', 'crown', 'goldcrown'];
  const skinList: WeaponSkinId[] = ['default', 'sakura', 'mint_crystal', 'aurora_gold'];
  const trailList: TrailId[] = ['none', 'gold_stardust', 'sakura_petals', 'aurora_bubbles'];
  const badgeList: BadgeId[] = ['glutton', 'glass_cannon', 'lazy'];

  return (
    <div className="fixed inset-0 z-30 bg-[#4f3626]/40 flex items-center justify-center p-4">
      <div className="clay-surface rounded-[28px] w-full max-w-2xl max-h-[88vh] flex flex-col overflow-hidden">
        <div className="flex flex-wrap items-center justify-between px-5 py-3.5 border-b border-[#f2d6ce] gap-2">
          <div className="flex items-center gap-1 bg-[#f7ece0] p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setTab('wardrobe')}
              className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                tab === 'wardrobe' ? 'bg-white text-[#d15c7c] shadow-sm' : 'text-[#7c5c4a]'
              }`}
            >
              外观衣橱
            </button>
            <button
              type="button"
              onClick={() => setTab('badges')}
              className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                tab === 'badges' ? 'bg-white text-[#d15c7c] shadow-sm' : 'text-[#7c5c4a]'
              }`}
            >
              梦境徽章 ({hud.equippedBadges.length}/3)
            </button>
            <button
              type="button"
              onClick={() => setTab('bestiary')}
              className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                tab === 'bestiary' ? 'bg-white text-[#d15c7c] shadow-sm' : 'text-[#7c5c4a]'
              }`}
            >
              图鉴 ({hud.discoveredEnemies.length}/{BESTIARY.length})
            </button>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 font-mono-num text-xs sm:text-sm font-bold">
              <span className="text-[#b87b22]">糖 {hud.starSugar}</span>
              <span className="text-[#5696c4]">结晶 {hud.stardustCrystals}</span>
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
        </div>

        <div className="p-5 sm:p-6 overflow-y-auto space-y-6">
          {tab === 'wardrobe' && (
            <>
              <div className="flex items-center justify-between gap-2 bg-[#fff6eb] rounded-2xl px-4 py-3 border border-[#f2dfd0]">
                <div className="text-xs text-[#6e4f3e]">
                  已收集 Q 版手办 <span className="font-mono-num font-black text-[#d15c7c]">{hud.gachaFigurines.length}/6</span> · 支持 360° 拖拽旋转欣赏
                </div>
                <button
                  type="button"
                  onClick={onOpenShowcase}
                  className="clay-btn-primary text-white text-xs font-bold px-3.5 py-1.5 rounded-xl flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  <Gift className="w-3.5 h-3.5" /> 手办展示柜
                </button>
              </div>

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
                        className={`rounded-2xl p-3.5 border-2 transition-colors flex flex-col justify-between ${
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
                              : def.gachaOnly
                                ? '广场扭蛋机获取'
                                : def.specialOnly
                                  ? '通关星糖工坊解锁'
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
                <h3 className="text-sm font-bold text-[#5c3d2e] mb-3">武器与涂装皮肤</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {weaponList.map((id) => {
                    const def = WEAPONS[id];
                    const owned = hud.unlockedWeapons.includes(id);
                    const awakened = hud.awakenedWeapons.includes(id);
                    const equipped = hud.equippedWeapon === id;
                    const canBuy = !owned && def.cost > 0 && hud.starSugar >= def.cost;
                    return (
                      <div
                        key={id}
                        className={`rounded-2xl p-3.5 border-2 flex flex-col justify-between ${
                          equipped ? 'bg-[#fff7e2] border-[#ebc06a]' : 'bg-[#fffdf9] border-[#f2e2d5]'
                        }`}
                      >
                        <div>
                          <div className="font-bold text-sm text-[#4f3426]">
                            {awakened && def.awakenedName ? `${def.awakenedName} ★` : def.name}
                          </div>
                          <p className="text-xs text-[#84624f] mt-1">
                            {awakened && def.awakenedDesc ? def.awakenedDesc : def.subtitle}
                          </p>
                          <div className="mt-2 text-[11px] font-mono-num text-[#6e4f3e]">
                            攻击 +{def.atkBonus + (awakened ? def.awakenAtkBonus ?? 0 : 0)}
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

                <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {skinList.map((sid) => {
                    const sdef = WEAPON_SKINS[sid];
                    const owned = hud.unlockedWeaponSkins.includes(sid);
                    const active = hud.equippedWeaponSkin === sid;
                    return (
                      <button
                        key={sid}
                        type="button"
                        onClick={() => owned && onEquipWeaponSkin(sid)}
                        disabled={!owned}
                        className={`p-2.5 rounded-xl border text-left text-xs font-bold cursor-pointer ${
                          active
                            ? 'bg-[#fff2f6] border-[#ec9bb5] text-[#c75272]'
                            : owned
                              ? 'bg-[#fffdf9] border-[#f2e2d5] text-[#5c3d2e]'
                              : 'bg-[#f4ece4] border-[#eae0d7] text-[#ab9282] cursor-not-allowed'
                        }`}
                      >
                        <div className="flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: sdef.accentColor }} />
                          <span className="truncate">{sdef.name}</span>
                        </div>
                        <div className="text-[10px] font-normal mt-1 opacity-80">
                          {active ? '涂装生效中' : owned ? '点击切换' : '扭蛋机解锁'}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="text-sm font-bold text-[#5c3d2e] mb-2.5">移动星尘拖尾特效</h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {trailList.map((tid) => {
                    const tdef = TRAILS[tid];
                    const owned = hud.unlockedTrails.includes(tid);
                    const active = hud.equippedTrail === tid;
                    return (
                      <button
                        key={tid}
                        type="button"
                        onClick={() => owned && onEquipTrail(tid)}
                        disabled={!owned}
                        className={`p-2.5 rounded-xl border text-left text-xs font-bold cursor-pointer ${
                          active
                            ? 'bg-[#eef8ff] border-[#8cc8f2] text-[#3a7cb0]'
                            : owned
                              ? 'bg-[#fffdf9] border-[#f2e2d5] text-[#5c3d2e]'
                              : 'bg-[#f4ece4] border-[#eae0d7] text-[#ab9282] cursor-not-allowed'
                        }`}
                      >
                        <div className="flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: tdef.accentColor }} />
                          <span className="truncate">{tdef.name}</span>
                        </div>
                        <div className="text-[10px] font-normal mt-1 opacity-80">
                          {active ? '已启用' : owned ? '点击切换' : '扭蛋机解锁'}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {tab === 'badges' && (
            <div className="space-y-3">
              <div className="rounded-2xl bg-[#faf1e6] px-4 py-3 text-xs text-[#6e4f3e] border border-[#f2dfd0] flex items-center gap-2">
                <Shield className="w-4 h-4 text-[#d15c7c] shrink-0" />
                最多同时装备 3 枚【梦境徽章】，效果在主线、无尽梦境塔与星糖工坊全程生效！
              </div>
              {badgeList.map((bid) => {
                const b = BADGES[bid];
                const unlocked = hud.unlockedBadges.includes(bid);
                const equipped = hud.equippedBadges.includes(bid);
                const canBuy = !unlocked && hud.starSugar >= b.cost;
                return (
                  <div
                    key={bid}
                    className={`rounded-2xl p-4 border-2 flex items-center justify-between gap-4 ${
                      equipped ? 'bg-[#fff2f6] border-[#ec9bb5]' : 'bg-[#fffdf9] border-[#f2e2d5]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="w-3 h-3 rounded-full" style={{ backgroundColor: b.accentColor }} />
                        <span className="font-bold text-sm text-[#4f3426]">{b.name}</span>
                      </div>
                      <p className="text-xs text-[#7c5c4a] mt-1">{b.desc}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleBadge(bid)}
                      disabled={!unlocked && !canBuy}
                      className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                        equipped
                          ? 'bg-[#fde1e8] text-[#c75272]'
                          : unlocked
                            ? 'bg-[#f6ece2] text-[#5c3d2e] hover:bg-[#eedfd0]'
                            : canBuy
                              ? 'clay-btn-primary text-white'
                              : 'bg-[#f4ece4] text-[#ab9282] cursor-not-allowed'
                      }`}
                    >
                      {equipped ? '已佩戴（卸下）' : unlocked ? '佩戴徽章' : `解锁 · ${b.cost}星糖`}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'bestiary' && (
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
  onAwakenWeapon: (id: WeaponId) => void;
  onClose: () => void;
}

export const BlacksmithForgeModal: React.FC<ForgeModalProps> = ({
  hud,
  onForgeWeapon,
  onAwakenWeapon,
  onClose,
}) => {
  const [tab, setTab] = useState<'forge' | 'awaken'>('forge');
  const list: WeaponId[] = ['spoon', 'lollipop', 'starwand'];
  const awakenList: WeaponId[] = ['spoon', 'lollipop'];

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

        <div className="mt-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1 bg-[#f7ece0] p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setTab('forge')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                tab === 'forge' ? 'bg-white text-[#c77d32] shadow-sm' : 'text-[#7c5c4a]'
              }`}
            >
              武器锻造
            </button>
            <button
              type="button"
              onClick={() => setTab('awaken')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer ${
                tab === 'awaken' ? 'bg-white text-[#d15c7c] shadow-sm' : 'text-[#7c5c4a]'
              }`}
            >
              <Flame className="w-3.5 h-3.5" /> 武器觉醒
            </button>
          </div>
          <div className="text-xs font-mono-num font-bold flex items-center gap-2">
            <span className="text-[#b87b22]">糖 {hud.starSugar}</span>
            <span className="text-[#5696c4]">结晶 {hud.stardustCrystals}</span>
          </div>
        </div>

        {tab === 'forge' ? (
          <div className="mt-4 space-y-3">
            {list.map((id) => {
              const def = WEAPONS[id];
              const owned = hud.unlockedWeapons.includes(id);
              const awakened = hud.awakenedWeapons.includes(id);
              const equipped = hud.equippedWeapon === id;
              const canBuy = !owned && hud.starSugar >= def.cost;
              return (
                <div
                  key={id}
                  className="rounded-2xl p-4 bg-[#fffdf9] border-2 border-[#f2e2d5] flex items-center justify-between gap-4"
                >
                  <div>
                    <div className="font-bold text-sm text-[#4f3426]">
                      {awakened && def.awakenedName ? `${def.awakenedName} ★` : def.name}
                    </div>
                    <div className="text-xs text-[#84624f] mt-0.5">{def.subtitle}</div>
                    <div className="text-[11px] font-mono-num text-[#6e4f3e] mt-1">
                      攻击力 +{def.atkBonus + (awakened ? def.awakenAtkBonus ?? 0 : 0)} · 挥击范围 +{def.rangeBonus.toFixed(1)}m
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
        ) : (
          <div className="mt-4 space-y-3">
            <p className="text-xs text-[#84624f]">
              消耗无尽梦境塔首领掉落的「星尘结晶」觉醒武器，大幅强化攻击力并赋予全新三段重击特效！
            </p>
            {awakenList.map((id) => {
              const def = WEAPONS[id];
              const owned = hud.unlockedWeapons.includes(id);
              const awakened = hud.awakenedWeapons.includes(id);
              const cost = def.awakenCostCrystals ?? 5;
              const canAwaken = owned && !awakened && hud.stardustCrystals >= cost;
              return (
                <div
                  key={id}
                  className={`rounded-2xl p-4 border-2 flex items-center justify-between gap-4 ${
                    awakened ? 'bg-[#fff7e2] border-[#ebc06a]' : 'bg-[#fffdf9] border-[#f2e2d5]'
                  }`}
                >
                  <div>
                    <div className="font-bold text-sm text-[#4f3426]">
                      {def.name} → <span className="text-[#c9761c]">{def.awakenedName}</span>
                    </div>
                    <div className="text-xs text-[#7c5c4a] mt-1">{def.awakenedDesc}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onAwakenWeapon(id)}
                    disabled={!canAwaken}
                    className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                      awakened
                        ? 'bg-[#fce6a8] text-[#7c5210]'
                        : canAwaken
                          ? 'clay-btn-primary text-white'
                          : 'bg-[#f4ece4] text-[#ab9282] cursor-not-allowed'
                    }`}
                  >
                    {awakened ? '已觉醒 ★' : !owned ? '需先拥有原武器' : `觉醒 · ${cost}结晶`}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

interface PauseModalProps {
  hud: HudSnapshot;
  onResume: () => void;
  onReturnTitle: () => void;
  onToggleMute: () => void;
  onOpenWorldMap: () => void;
  onOpenDecor: () => void;
  onExitStage: () => void;
  onExitTower: () => void;
  onDevUnlock: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  hud,
  onResume,
  onReturnTitle,
  onToggleMute,
  onOpenWorldMap,
  onOpenDecor,
  onExitStage,
  onExitTower,
  onDevUnlock,
}) => (
  <div className="fixed inset-0 z-30 bg-[#4f3626]/40 flex items-center justify-center p-4">
    <div className="clay-surface rounded-[28px] w-full max-w-sm p-6 text-center max-h-[90vh] overflow-y-auto">
      <h2 className="text-xl font-black text-[#4f3426]">游戏已暂停</h2>
      <p className="text-xs text-[#84624f] mt-1">进度已自动保存至本地浏览器，随时可继续冒险</p>

      <div className="mt-4 bg-[#faf1e6] rounded-2xl p-3 text-left text-xs text-[#694a39] space-y-1 border border-[#f2dfd0]">
        <div>WASD / 摇杆：斜45°自由移动</div>
        <div>J：三段连击 / 长按 J 蓄力重击（4-3解锁破盾）</div>
        <div>K：无敌帧冲刺 / 连按 K 二段冲刺（6-1解锁）</div>
        <div>L / U：星糖旋风斩 / 星光召唤</div>
        <div>E：与 NPC、扭蛋机、八音盒点歌台及传送门交互</div>
      </div>

      <div className="mt-5 flex flex-col gap-2">
        <button
          type="button"
          onClick={onResume}
          className="clay-btn-primary text-white font-bold py-2.5 rounded-2xl cursor-pointer"
        >
          继续冒险
        </button>

        {!hud.tower.active && (
          <button
            type="button"
            onClick={onOpenWorldMap}
            className="clay-surface text-[#5c3d2e] font-bold py-2.5 rounded-2xl hover:bg-white flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Map className="w-4 h-4 text-[#d15c7c]" /> 21 关冒险大地图
          </button>
        )}

        {hud.activeStage && (
          <button
            type="button"
            onClick={onExitStage}
            className="clay-surface text-[#c75272] font-bold py-2.5 rounded-2xl hover:bg-white cursor-pointer"
          >
            退出当前关卡 · 返回八音盒广场
          </button>
        )}

        {hud.chapter === 'meadow' && !hud.tower.active && !hud.activeStage && (
          <button
            type="button"
            onClick={onOpenDecor}
            className="clay-surface text-[#5c3d2e] font-bold py-2.5 rounded-2xl hover:bg-white flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Home className="w-4 h-4 text-[#d15c7c]" /> 小镇装扮 DIY
          </button>
        )}

        {hud.tower.active && (
          <button
            type="button"
            onClick={onExitTower}
            className="clay-surface text-[#c75272] font-bold py-2.5 rounded-2xl hover:bg-white cursor-pointer"
          >
            结算并退出无尽梦境塔
          </button>
        )}

        <button
          type="button"
          onClick={onToggleMute}
          className="clay-surface text-[#5c3d2e] font-bold py-2.5 rounded-2xl hover:bg-white cursor-pointer"
        >
          音效与音乐：{hud.muted ? '已静音' : '开启中'}
        </button>

        <button
          type="button"
          onClick={onDevUnlock}
          className="bg-[#fff3d6] border border-[#ebd08c] text-[#855814] font-bold text-xs py-2.5 px-3 rounded-2xl hover:bg-[#fceac0] flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Wrench className="w-3.5 h-3.5" />
          {hud.devUnlockAll ? '开发者测试模式已开启（再补给资源）' : '开发者测试解锁（全21关/双技能/梦境塔）'}
        </button>

        <button
          type="button"
          onClick={onReturnTitle}
          className="text-sm font-semibold text-[#8a6856] hover:text-[#4f3426] py-1.5 cursor-pointer"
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
        温柔的摇篮曲再次飘荡在星糖小镇上空。广场底座已开启发光的「梦境回廊」，等你挑战无尽梦境塔！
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

      <p className="mt-4 text-xs font-bold text-[#b87b22]">已解锁【星糖小皇冠】与【无尽梦境塔】传送门！</p>

      <div className="mt-6 flex flex-col gap-2.5">
        <button
          type="button"
          onClick={onStartEndless}
          className="clay-btn-primary text-white font-bold py-3 rounded-2xl cursor-pointer"
        >
          立刻进入无尽梦境塔
        </button>
        <button
          type="button"
          onClick={onContinueExplore}
          className="clay-surface text-[#5c3d2e] font-bold py-2.5 rounded-2xl hover:bg-white cursor-pointer"
        >
          留在广场扭蛋、装扮与点歌
        </button>
      </div>
    </div>
  </div>
);

