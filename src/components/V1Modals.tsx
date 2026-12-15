import {
  Check,
  CloudRain,
  Crown,
  Gift,
  Heart,
  Home,
  Lock,
  Music,
  RotateCw,
  Sparkles,
  Sun,
  Trophy,
  X,
} from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { createMaterialLibrary } from '../game/materials';
import { createFigurinePreviewModel } from '../game/models';
import {
  BESTIARY,
  BLESSINGS,
  FIGURINES,
  JUKEBOX_TRACKS,
  PLAZA_DECOR_STYLES,
  PLAZA_SLOTS,
} from '../game/storyData';
import {
  BlessingId,
  FigurineId,
  GachaResult,
  HudSnapshot,
  JukeboxTrackId,
  PlazaDecorStyle,
  PlazaSlotId,
} from '../game/types';

// ==================== V1.1 DREAM TOWER 3-CHOOSE-1 BLESSING MODAL ====================

interface BlessingChoiceModalProps {
  hud: HudSnapshot;
  onSelect: (id: BlessingId) => void;
}

export const BlessingChoiceModal: React.FC<BlessingChoiceModalProps> = ({ hud, onSelect }) => {
  const choices = hud.tower.pendingBlessingChoices;
  if (choices.length === 0) return null;

  return (
    <div className="fixed inset-0 z-30 bg-[#3e2820]/50 flex items-center justify-center p-4">
      <div className="clay-surface rounded-[28px] w-full max-w-3xl p-5 sm:p-7 max-h-[90vh] overflow-y-auto">
        <div className="text-center">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#c46a88] bg-[#fdebf1] px-3 py-1 rounded-full border border-[#f5c7d6]">
            <Sparkles className="w-3.5 h-3.5" />
            无尽梦境塔 · 第 {hud.tower.floor} 层已通关
          </div>
          <h2 className="mt-2.5 text-xl sm:text-2xl font-black text-[#4f3426]">选择一枚梦境祝福（3 选 1）</h2>
          <p className="text-xs text-[#84624f] mt-1">同类流派祝福支持无限叠加，选择后将立刻进入第 {hud.tower.floor + 1} 层</p>
        </div>

        <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {choices.map((id) => {
            const def = BLESSINGS[id];
            const ownedStacks = hud.tower.blessings[id] ?? 0;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelect(id)}
                className="text-left rounded-[22px] p-4 sm:p-5 bg-[#fffdf8] border-2 border-[#f2ded0] hover:border-[#ec9bb5] hover:-translate-y-1 transition-all flex flex-col justify-between shadow-sm cursor-pointer group"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="text-[11px] font-black px-2.5 py-0.5 rounded-lg text-white"
                      style={{ backgroundColor: def.accentColor }}
                    >
                      {def.categoryLabel}
                    </span>
                    {ownedStacks > 0 && (
                      <span className="font-mono-num text-[11px] font-bold text-[#b87b22] bg-[#fff3d1] px-2 py-0.5 rounded-lg">
                        已有 x{ownedStacks}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-3 text-base font-black text-[#4f3426] group-hover:text-[#d15c7c] transition-colors">
                    {def.name}
                  </h3>
                  <p className="mt-2 text-xs text-[#785746] leading-relaxed">{def.desc}</p>
                </div>
                <div className="mt-4 pt-2.5 border-t border-[#f5e7dc] text-center text-xs font-black text-[#d15c7c]">
                  选择此祝福 ▸
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

// ==================== V1.1 DREAM TOWER FLOOR 4 REST SHOP MODAL ====================

interface TowerRestModalProps {
  hud: HudSnapshot;
  onHeal: () => void;
  onBuyBlessing: () => void;
  onProceed: () => void;
  onExitTower: () => void;
}

export const TowerRestModal: React.FC<TowerRestModalProps> = ({
  hud,
  onHeal,
  onBuyBlessing,
  onProceed,
  onExitTower,
}) => {
  if (!hud.tower.restShopOpen) return null;

  return (
    <div className="fixed inset-0 z-30 bg-[#3e2820]/45 flex items-center justify-center p-4">
      <div className="clay-surface rounded-[28px] w-full max-w-md p-6">
        <div className="text-center">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#3a8f72] bg-[#e5f8f1] px-3 py-1 rounded-full">
            <Heart className="w-3.5 h-3.5" /> 第 {hud.tower.floor} 层 · 星糖休息室
          </span>
          <h2 className="mt-2.5 text-xl font-black text-[#4f3426]">团团的梦境补给小推车</h2>
          <p className="text-xs text-[#84624f] mt-1">
            当前生命 {hud.hp}/{hud.maxHp} · 星糖 <span className="font-mono-num font-bold text-[#b87b22]">{hud.starSugar}</span>
          </p>
        </div>

        <div className="mt-5 space-y-2.5">
          <button
            type="button"
            onClick={onHeal}
            disabled={hud.tower.restHealed || hud.starSugar < 30}
            className={`w-full rounded-2xl p-4 border-2 flex items-center justify-between text-left transition-colors cursor-pointer ${
              hud.tower.restHealed
                ? 'bg-[#f4f8f5] border-[#cde8d8] text-[#6d9980] cursor-not-allowed'
                : hud.starSugar >= 30
                  ? 'bg-[#fffdf8] border-[#f2ded0] hover:border-[#7cd6aa]'
                  : 'bg-[#f6efe8] border-[#eee0d4] opacity-65 cursor-not-allowed'
            }`}
          >
            <div>
              <div className="font-bold text-sm text-[#4f3426]">温热星糖奶油派（全额回血）</div>
              <div className="text-xs text-[#84624f] mt-0.5">立刻恢复 100% 生命值，备战守层首领</div>
            </div>
            <span className="font-mono-num text-xs font-black text-[#3b966a] shrink-0">
              {hud.tower.restHealed ? '已享用' : '30 星糖'}
            </span>
          </button>

          <button
            type="button"
            onClick={onBuyBlessing}
            disabled={hud.tower.restBoughtBlessing || hud.starSugar < 50}
            className={`w-full rounded-2xl p-4 border-2 flex items-center justify-between text-left transition-colors cursor-pointer ${
              hud.tower.restBoughtBlessing
                ? 'bg-[#f6f1fa] border-[#dfd2f2] text-[#8d76b3] cursor-not-allowed'
                : hud.starSugar >= 50
                  ? 'bg-[#fffdf8] border-[#f2ded0] hover:border-[#b794f6]'
                  : 'bg-[#f6efe8] border-[#eee0d4] opacity-65 cursor-not-allowed'
            }`}
          >
            <div>
              <div className="font-bold text-sm text-[#4f3426]">星愿盲盒祝福（随机 +1）</div>
              <div className="text-xs text-[#84624f] mt-0.5">额外随机获得一枚强力流派祝福</div>
            </div>
            <span className="font-mono-num text-xs font-black text-[#8259c9] shrink-0">
              {hud.tower.restBoughtBlessing ? '已购入' : '50 星糖'}
            </span>
          </button>
        </div>

        <div className="mt-5 flex flex-col gap-2">
          <button
            type="button"
            onClick={onProceed}
            className="clay-btn-primary text-white font-bold py-3 rounded-2xl cursor-pointer"
          >
            迎战第 {hud.tower.floor + 1} 层异色 Boss ▸
          </button>
          <button
            type="button"
            onClick={onExitTower}
            className="text-xs font-bold text-[#8a6856] hover:text-[#4f3426] py-1.5 cursor-pointer"
          >
            暂时结算并返回八音盒广场
          </button>
        </div>
      </div>
    </div>
  );
};

// ==================== V1.2 INTERACTIVE 360° THREE.JS FIGURINE VIEWER ====================

const Figurine360Viewer: React.FC<{ figurineId: FigurineId }> = ({ figurineId }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const rotYRef = useRef(0.5);
  const rotXRef = useRef(0.18);
  const draggingRef = useRef(false);
  const lastPtrRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const w = container.clientWidth || 260;
    const h = container.clientHeight || 220;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, w / h, 0.1, 40);
    camera.position.set(0, 1.55, 4.3);
    camera.lookAt(0, 0.9, 0);

    const hemi = new THREE.HemisphereLight(0xfff6e5, 0xc7a896, 1.15);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xffe6bd, 1.6);
    key.position.set(4, 7, 5);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0xffb6d4, 0.75);
    rim.position.set(-4, 3, -4);
    scene.add(rim);

    const mats = createMaterialLibrary(renderer.capabilities.getMaxAnisotropy());
    const model = createFigurinePreviewModel(figurineId, mats);
    scene.add(model);

    let raf = 0;
    const animate = () => {
      raf = requestAnimationFrame(animate);
      if (!draggingRef.current) {
        rotYRef.current += 0.012;
      }
      model.rotation.y = rotYRef.current;
      model.rotation.x = rotXRef.current;
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(raf);
      mats.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [figurineId]);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = true;
    lastPtrRef.current = { x: e.clientX, y: e.clientY };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    const dx = e.clientX - lastPtrRef.current.x;
    const dy = e.clientY - lastPtrRef.current.y;
    lastPtrRef.current = { x: e.clientX, y: e.clientY };
    rotYRef.current += dx * 0.014;
    rotXRef.current = Math.max(-0.45, Math.min(0.55, rotXRef.current + dy * 0.008));
  };

  const onPointerUp = () => {
    draggingRef.current = false;
  };

  return (
    <div
      ref={mountRef}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      className="w-full h-56 rounded-2xl bg-gradient-to-b from-[#fff5e4] to-[#fce6ef] border-2 border-[#f2d6ce] cursor-grab active:cursor-grabbing touch-none relative overflow-hidden"
    />
  );
};

// ==================== V1.2 GACHA MACHINE & FIGURINE SHOWCASE MODAL ====================

interface GachaModalProps {
  hud: HudSnapshot;
  initialTab?: 'machine' | 'showcase';
  onRollGacha: () => GachaResult | null;
  onClose: () => void;
}

export const GachaModal: React.FC<GachaModalProps> = ({
  hud,
  initialTab = 'machine',
  onRollGacha,
  onClose,
}) => {
  const [tab, setTab] = useState<'machine' | 'showcase'>(initialTab);
  const [spinning, setSpinning] = useState(false);
  const [lastResult, setLastResult] = useState<GachaResult | null>(null);
  const [selectedFig, setSelectedFig] = useState<FigurineId>(
    hud.gachaFigurines[0] ?? 'fig_bobo'
  );

  const handlePull = () => {
    if (spinning || hud.starSugar < 100) return;
    setSpinning(true);
    setLastResult(null);
    const res = onRollGacha();
    window.setTimeout(() => {
      setSpinning(false);
      if (res) {
        setLastResult(res);
        if (res.kind === 'figurine') {
          setSelectedFig(res.id as FigurineId);
        }
      }
    }, 520);
  };

  const figDef = FIGURINES.find((f) => f.id === selectedFig) ?? FIGURINES[0];
  const figOwned = hud.gachaFigurines.includes(selectedFig);

  return (
    <div className="fixed inset-0 z-30 bg-[#4f3626]/45 flex items-center justify-center p-4">
      <div className="clay-surface rounded-[28px] w-full max-w-2xl max-h-[88vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#f2d6ce] gap-2">
          <div className="flex items-center gap-1.5 bg-[#f7ece0] p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setTab('machine')}
              className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-bold cursor-pointer ${
                tab === 'machine' ? 'bg-white text-[#d15c7c] shadow-sm' : 'text-[#7c5c4a]'
              }`}
            >
              星糖盲盒扭蛋
            </button>
            <button
              type="button"
              onClick={() => setTab('showcase')}
              className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-bold cursor-pointer ${
                tab === 'showcase' ? 'bg-white text-[#d15c7c] shadow-sm' : 'text-[#7c5c4a]'
              }`}
            >
              手办展示柜 ({hud.gachaFigurines.length}/{FIGURINES.length})
            </button>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-mono-num text-xs sm:text-sm font-bold text-[#b87b22]">星糖 {hud.starSugar}</span>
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

        <div className="p-5 sm:p-6 overflow-y-auto">
          {tab === 'machine' ? (
            <div className="text-center">
              <div className="mx-auto w-24 h-24 rounded-full bg-gradient-to-b from-[#fff3f7] to-[#ffd2e2] border-4 border-[#fffaf0] shadow-md flex items-center justify-center">
                <Gift className={`w-11 h-11 text-[#d65b7d] ${spinning ? 'animate-spin' : 'animate-float-bob'}`} />
              </div>
              <h3 className="mt-3 text-lg font-black text-[#4f3426]">马卡龙星糖盲盒机</h3>
              <p className="text-xs text-[#84624f] mt-1">
                奖池含限定头饰、武器涂装、移动星尘拖尾及 6 款 3D Q 版手办摆件（重复自动返还 45 星糖 + 1 结晶）
              </p>

              {lastResult && (
                <div className="mt-4 rounded-2xl p-4 bg-[#fffdf8] border-2 border-[#f2be98] text-center">
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-black px-2.5 py-0.5 rounded-full text-white" style={{ backgroundColor: lastResult.accentColor }}>
                    {lastResult.isNew ? 'NEW 解锁新品！' : '重复转化返还'}
                  </div>
                  <div className="mt-1.5 text-base font-black text-[#4f3426]">{lastResult.name}</div>
                  <div className="text-xs text-[#7c5c4a] mt-0.5">{lastResult.subtitle}</div>
                  {lastResult.kind === 'figurine' && (
                    <button
                      type="button"
                      onClick={() => setTab('showcase')}
                      className="mt-2.5 text-xs font-bold text-[#d15c7c] underline cursor-pointer"
                    >
                      去手办展示柜 360° 欣赏 ▸
                    </button>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={handlePull}
                disabled={spinning || hud.starSugar < 100}
                className={`mt-5 px-8 py-3.5 rounded-2xl font-black text-sm cursor-pointer ${
                  hud.starSugar >= 100 && !spinning
                    ? 'clay-btn-primary text-white'
                    : 'bg-[#ebe0d6] text-[#a58c7c] cursor-not-allowed'
                }`}
              >
                {spinning ? '扭蛋咕噜噜旋转中...' : '扭一次盲盒 · 消耗 100 星糖'}
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {figOwned ? (
                <div className="relative">
                  <Figurine360Viewer figurineId={selectedFig} />
                  <div className="absolute bottom-2.5 right-3 inline-flex items-center gap-1 text-[11px] font-bold text-[#7c5c4a] bg-[#fffaf0]/90 px-2.5 py-1 rounded-full border border-[#f2d6ce]">
                    <RotateCw className="w-3 h-3" /> 按住拖动 360° 旋转预览
                  </div>
                </div>
              ) : (
                <div className="w-full h-56 rounded-2xl bg-[#f5ebe1] border-2 border-[#e8d9cb] flex flex-col items-center justify-center text-[#967764]">
                  <Lock className="w-8 h-8 mb-2 opacity-70" />
                  <div className="font-bold text-sm">尚未收集「{figDef.name}」</div>
                  <div className="text-xs mt-1">在广场盲盒扭蛋机抽取后即可 360° 鉴赏</div>
                </div>
              )}

              <div className="text-center">
                <div className="font-black text-base text-[#4f3426]">{figDef.name}</div>
                <div className="text-xs text-[#84624f] mt-0.5">{figDef.subtitle}</div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {FIGURINES.map((f) => {
                  const owned = hud.gachaFigurines.includes(f.id);
                  const active = selectedFig === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setSelectedFig(f.id)}
                      className={`p-3 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                        active
                          ? 'bg-[#fff2f6] border-[#ec9bb5]'
                          : owned
                            ? 'bg-[#fffdf8] border-[#f2e2d5] hover:border-[#e6c7b5]'
                            : 'bg-[#f6ede5] border-[#ebdfd4] opacity-75'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: owned ? f.accentColor : '#c5b4a7' }} />
                        <span className="text-[11px] font-bold truncate flex-1 text-[#4f3426]">{f.name}</span>
                        {!owned && <Lock className="w-3 h-3 text-[#a58c7c] shrink-0" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ==================== V1.2 PLAZA DIY TOWN DECOR MODAL ====================

interface TownDecorModalProps {
  hud: HudSnapshot;
  onSetDecor: (slot: PlazaSlotId, style: PlazaDecorStyle) => void;
  onClose: () => void;
}

export const TownDecorModal: React.FC<TownDecorModalProps> = ({ hud, onSetDecor, onClose }) => {
  return (
    <div className="fixed inset-0 z-30 bg-[#4f3626]/45 flex items-center justify-center p-4">
      <div className="clay-surface rounded-[28px] w-full max-w-2xl max-h-[88vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#f2d6ce]">
          <div className="flex items-center gap-2 font-black text-base sm:text-lg text-[#4f3426]">
            <Home className="w-5 h-5 text-[#d15c7c]" />
            星糖广场 DIY 小镇装扮
          </div>
          <div className="flex items-center gap-3">
            <span className="font-mono-num text-xs sm:text-sm font-bold text-[#b87b22]">星糖 {hud.starSugar}</span>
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

        <div className="p-5 sm:p-6 overflow-y-auto space-y-3.5">
          <p className="text-xs text-[#84624f]">
            解锁并切换广场外围 6 处装扮槽位，3D 场景实时刷新模型并绽放粒子特效（星星路灯在雨夜曲目下会自动点亮暖光）。
          </p>

          {PLAZA_SLOTS.map((slot) => {
            const currentStyle = hud.plazaDecor[slot.id] ?? 'none';
            return (
              <div key={slot.id} className="rounded-2xl p-4 bg-[#fffdf8] border-2 border-[#f2e2d5]">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-sm text-[#4f3426]">{slot.name}</div>
                    <div className="text-[11px] text-[#8a6a57]">{slot.desc}</div>
                  </div>
                  <span className="text-[11px] font-bold text-[#c75272] bg-[#fdecf1] px-2.5 py-0.5 rounded-lg">
                    {PLAZA_DECOR_STYLES.find((s) => s.id === currentStyle)?.name ?? '未摆放'}
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {PLAZA_DECOR_STYLES.map((st) => {
                    const key = `${slot.id}:${st.id}`;
                    const unlocked = st.id === 'none' || hud.unlockedDecorKeys.includes(key);
                    const active = currentStyle === st.id;
                    const canBuy = !unlocked && hud.starSugar >= st.cost;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => onSetDecor(slot.id, st.id)}
                        disabled={!unlocked && !canBuy}
                        className={`px-2.5 py-2 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 border transition-all cursor-pointer ${
                          active
                            ? 'bg-[#fde4ec] border-[#ec9bb5] text-[#c75272]'
                            : unlocked
                              ? 'bg-[#f8efe6] border-[#ebd9ca] text-[#5c3d2e] hover:bg-[#f0e2d3]'
                              : canBuy
                                ? 'bg-[#fff7e2] border-[#ebc06a] text-[#7c5210] hover:bg-[#fcecc2]'
                                : 'bg-[#f4ece4] border-[#ebe0d5] text-[#ab9282] cursor-not-allowed'
                        }`}
                      >
                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: st.color }} />
                        <span className="truncate">
                          {active ? (
                            <span className="inline-flex items-center gap-0.5">
                              <Check className="w-3 h-3" /> {st.name}
                            </span>
                          ) : unlocked ? (
                            st.name
                          ) : (
                            `${st.name} ${st.cost}糖`
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

// ==================== V1.3 MUSIC BOX JUKEBOX & WEATHER MODAL ====================

interface JukeboxModalProps {
  hud: HudSnapshot;
  onSelectTrack: (track: JukeboxTrackId) => void;
  onClose: () => void;
}

export const JukeboxModal: React.FC<JukeboxModalProps> = ({ hud, onSelectTrack, onClose }) => {
  const iconFor = (id: JukeboxTrackId) => {
    if (id === 'sunny') return <Sun className="w-5 h-5 text-[#e69f22]" />;
    if (id === 'rainy') return <CloudRain className="w-5 h-5 text-[#5e7fd6]" />;
    return <Sparkles className="w-5 h-5 text-[#a96be8]" />;
  };

  return (
    <div className="fixed inset-0 z-30 bg-[#4f3626]/45 flex items-center justify-center p-4">
      <div className="clay-surface rounded-[28px] w-full max-w-lg p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 font-black text-lg text-[#4f3426]">
            <Music className="w-5 h-5 text-[#d15c7c]" />
            许愿八音盒点歌台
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
          切换不同风格的治愈系循环曲目，星糖广场的天空光影、路灯与空中粒子将同步平滑过渡！
        </p>

        <div className="mt-4 space-y-3">
          {JUKEBOX_TRACKS.map((t) => {
            const active = hud.jukeboxTrack === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onSelectTrack(t.id)}
                className={`w-full rounded-2xl p-4 border-2 text-left flex items-center justify-between gap-3 transition-all cursor-pointer ${
                  active
                    ? 'bg-[#fff2f6] border-[#ec9bb5] shadow-sm'
                    : 'bg-[#fffdf8] border-[#f2e2d5] hover:border-[#e6c4b2]'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#faf0e6] flex items-center justify-center shrink-0">
                    {iconFor(t.id)}
                  </div>
                  <div>
                    <div className="font-bold text-sm text-[#4f3426]">{t.name}</div>
                    <div className="text-xs text-[#7c5c4a] mt-0.5">{t.subtitle}</div>
                    <div className="mt-1.5 inline-block text-[10px] font-bold px-2 py-0.5 rounded-md text-white" style={{ backgroundColor: t.accentColor }}>
                      {t.weatherLabel}
                    </div>
                  </div>
                </div>
                <span className="text-xs font-black shrink-0 text-[#d15c7c]">
                  {active ? '播放中 ♪' : '切换'}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

// ==================== V1.3 TRUE ENDING COMMEMORATIVE POSTCARD MODAL ====================

interface TrueEndingPostcardModalProps {
  hud: HudSnapshot;
  onClimbTower: () => void;
  onContinue: () => void;
}

export const TrueEndingPostcardModal: React.FC<TrueEndingPostcardModalProps> = ({
  hud,
  onClimbTower,
  onContinue,
}) => {
  const mins = Math.floor(hud.totalPlaySeconds / 60);
  const secs = hud.totalPlaySeconds % 60;
  const hrs = Math.floor(mins / 60);
  const timeText = hrs > 0 ? `${hrs}小时 ${mins % 60}分` : `${mins}分 ${secs}秒`;

  const totalCollect = BESTIARY.length + FIGURINES.length;
  const ownedCollect = hud.discoveredEnemies.length + hud.gachaFigurines.length;
  const collectPct = Math.round((ownedCollect / Math.max(1, totalCollect)) * 100);

  return (
    <div className="fixed inset-0 z-30 bg-[#3a2520]/45 flex items-center justify-center p-4">
      <div className="clay-surface rounded-[30px] w-full max-w-lg p-6 sm:p-7 text-center border-4 border-[#fff6dc]">
        <div className="inline-flex items-center gap-1.5 text-xs font-black text-[#8f5b12] bg-[#fff0bf] px-3.5 py-1 rounded-full border border-[#f2cf78]">
          <Crown className="w-4 h-4 text-[#d68d1e]" />
          真结局达成 · 星糖小镇纪念明信片
        </div>

        <h2 className="mt-3 text-2xl font-black text-[#4f3426]">感谢你守护星糖小镇的每一场好梦！</h2>
        <p className="mt-2 text-xs sm:text-sm text-[#785746] leading-relaxed">
          波波村长、团团、铁匠大叔、裁缝小兔与发条小精灵正在八音盒前为你燃放马卡龙星糖烟花。
          已解锁并穿戴终极限定头饰【星糖金皇冠】！
        </p>

        <div className="mt-5 grid grid-cols-3 gap-2.5 bg-[#faf1e6] rounded-2xl p-3.5 border border-[#f2dfd0]">
          <div>
            <div className="text-[11px] text-[#8a6856]">游戏总时长</div>
            <div className="font-mono-num font-black text-sm sm:text-base text-[#d15c7c] mt-0.5">{timeText}</div>
          </div>
          <div>
            <div className="text-[11px] text-[#8a6856]">最高梦境塔</div>
            <div className="font-mono-num font-black text-sm sm:text-base text-[#7b55c9] mt-0.5 flex items-center justify-center gap-1">
              <Trophy className="w-3.5 h-3.5" /> 第 {hud.towerBestFloor} 层
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#8a6856]">图鉴收集率</div>
            <div className="font-mono-num font-black text-sm sm:text-base text-[#3b966a] mt-0.5">{collectPct}%</div>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onContinue}
            className="clay-btn-primary text-white font-bold py-3 rounded-2xl cursor-pointer"
          >
            留在广场欣赏烟花与自由探索
          </button>
          <button
            type="button"
            onClick={onClimbTower}
            className="clay-surface text-[#5c3d2e] font-bold py-2.5 rounded-2xl hover:bg-white cursor-pointer"
          >
            继续挑战更高层无尽梦境塔
          </button>
        </div>
      </div>
    </div>
  );
};
