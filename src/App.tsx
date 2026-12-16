import { useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import { BlacksmithForgeModal, PauseModal, VictoryModal, WardrobeBestiaryModal } from './components/Modals';
import { TitleOverlay } from './components/TitleOverlay';
import {
  BlessingChoiceModal,
  GachaModal,
  JukeboxModal,
  TowerRestModal,
  TownDecorModal,
  TrueEndingPostcardModal,
} from './components/V1Modals';
import { StageClearModal, WorldMapModal } from './components/WorldMapModal';
import { GameEngine } from './game/GameEngine';
import { ChapterId, HatId, HudSnapshot, WeaponId } from './game/types';

type ActiveModalType =
  | 'none'
  | 'worldmap'
  | 'wardrobe'
  | 'forge'
  | 'victory'
  | 'gacha'
  | 'showcase'
  | 'decor'
  | 'jukebox'
  | 'postcard';

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [activeModal, setActiveModal] = useState<ActiveModalType>('none');

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const engine = new GameEngine(mount, {
      onHudUpdate: (snapshot) => setHud(snapshot),
      onOpenModal: (modal) => setActiveModal(modal),
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const handleStart = (continueSave: boolean) => {
    setActiveModal('none');
    engineRef.current?.startGame(continueSave);
  };

  const handleEquipWeapon = (id: WeaponId) => {
    engineRef.current?.buyOrEquipWeapon(id);
  };

  const handleEquipHat = (id: HatId) => {
    engineRef.current?.buyOrEquipHat(id);
  };

  const handleTravel = (ch: ChapterId) => {
    setActiveModal('none');
    engineRef.current?.travelToChapter(ch);
  };

  const handleStartEndless = () => {
    setActiveModal('none');
    engineRef.current?.startDreamTower();
  };

  const handleStartStage = (stageId: string) => {
    setActiveModal('none');
    engineRef.current?.setPaused(false);
    engineRef.current?.loadStage(stageId);
  };

  return (
    <div className="relative w-screen h-[100dvh] overflow-hidden bg-[#f7ebd2]">
      {/* Isolated WebGL canvas mount so React HUD updates never tear down or re-render Three.js */}
      <div ref={canvasMountRef} className="absolute inset-0 w-full h-full" />

      {hud && hud.screen === 'title' && (
        <TitleOverlay
          hud={hud}
          onStart={handleStart}
          onToggleMute={() => engineRef.current?.toggleMute()}
        />
      )}

      {hud && hud.screen === 'playing' && (
        <GameHud
          hud={hud}
          onAdvanceDialogue={() => engineRef.current?.advanceDialogue()}
          onAction={(act) => engineRef.current?.triggerAction(act)}
          onAttackHold={(holding) => engineRef.current?.setAttackHolding(holding)}
          onJoystick={(x, y) => engineRef.current?.setVirtualJoystick(x, y)}
          onOpenWorldMap={() => setActiveModal('worldmap')}
          onOpenWardrobe={() => setActiveModal('wardrobe')}
          onOpenDecor={() => setActiveModal('decor')}
          onOpenJukebox={() => setActiveModal('jukebox')}
          onToggleMute={() => engineRef.current?.toggleMute()}
          onPause={() => engineRef.current?.setPaused(true)}
          onTravelChapter={handleTravel}
          onStartEndless={handleStartEndless}
        />
      )}

      {hud && hud.screen === 'paused' && (
        <PauseModal
          hud={hud}
          onResume={() => engineRef.current?.setPaused(false)}
          onReturnTitle={() => {
            setActiveModal('none');
            engineRef.current?.returnToTitle();
          }}
          onToggleMute={() => engineRef.current?.toggleMute()}
          onOpenWorldMap={() => {
            engineRef.current?.setPaused(false);
            setActiveModal('worldmap');
          }}
          onOpenDecor={() => {
            engineRef.current?.setPaused(false);
            setActiveModal('decor');
          }}
          onExitStage={() => {
            engineRef.current?.setPaused(false);
            engineRef.current?.exitStageToPlaza();
          }}
          onExitTower={() => {
            engineRef.current?.setPaused(false);
            engineRef.current?.exitDreamTower();
          }}
          onDevUnlock={() => {
            engineRef.current?.toggleDevUnlock();
            engineRef.current?.setPaused(false);
          }}
        />
      )}

      {/* 21-Stage Adventure World Map */}
      {hud && activeModal === 'worldmap' && (
        <WorldMapModal
          hud={hud}
          onSelectStage={handleStartStage}
          onClose={() => setActiveModal('none')}
        />
      )}

      {/* 21-Stage 3-Star Victory Evaluation Card */}
      {hud && hud.screen === 'playing' && hud.stageClearSummary && activeModal === 'none' && (
        <StageClearModal
          hud={hud}
          onNextStage={(nextId) => handleStartStage(nextId)}
          onOpenWorldMap={() => {
            engineRef.current?.dismissStageClear();
            setActiveModal('worldmap');
          }}
          onReturnPlaza={() => {
            engineRef.current?.exitStageToPlaza();
          }}
        />
      )}

      {/* V1.1 Dream Tower Auto Modals */}
      {hud && hud.screen === 'playing' && hud.tower.pendingBlessingChoices.length > 0 && (
        <BlessingChoiceModal
          hud={hud}
          onSelect={(bid) => engineRef.current?.selectTowerBlessing(bid)}
        />
      )}

      {hud && hud.screen === 'playing' && hud.tower.restShopOpen && (
        <TowerRestModal
          hud={hud}
          onHeal={() => engineRef.current?.towerRestHeal()}
          onBuyBlessing={() => engineRef.current?.towerRestBuyBlessing()}
          onProceed={() => engineRef.current?.towerRestProceed()}
          onExitTower={() => engineRef.current?.exitDreamTower()}
        />
      )}

      {/* Wardrobe, Badges & Bestiary */}
      {hud && activeModal === 'wardrobe' && (
        <WardrobeBestiaryModal
          hud={hud}
          onEquipWeapon={handleEquipWeapon}
          onEquipWeaponSkin={(sid) => engineRef.current?.equipWeaponSkin(sid)}
          onEquipHat={handleEquipHat}
          onEquipTrail={(tid) => engineRef.current?.equipTrail(tid)}
          onToggleBadge={(bid) => engineRef.current?.buyOrToggleBadge(bid)}
          onOpenShowcase={() => setActiveModal('showcase')}
          onClose={() => setActiveModal('none')}
        />
      )}

      {/* Blacksmith Forge & Weapon Awakening */}
      {hud && activeModal === 'forge' && (
        <BlacksmithForgeModal
          hud={hud}
          onForgeWeapon={handleEquipWeapon}
          onAwakenWeapon={(wid) => engineRef.current?.awakenWeapon(wid)}
          onClose={() => setActiveModal('none')}
        />
      )}

      {/* V1.2 Gacha Machine & 360° Figurine Showcase */}
      {hud && (activeModal === 'gacha' || activeModal === 'showcase') && (
        <GachaModal
          hud={hud}
          initialTab={activeModal === 'showcase' ? 'showcase' : 'machine'}
          onRollGacha={() => engineRef.current?.rollGacha() ?? null}
          onClose={() => setActiveModal('none')}
        />
      )}

      {/* V1.2 Plaza DIY Town Decor */}
      {hud && activeModal === 'decor' && (
        <TownDecorModal
          hud={hud}
          onSetDecor={(slot, style) => engineRef.current?.setPlazaDecor(slot, style)}
          onClose={() => setActiveModal('none')}
        />
      )}

      {/* V1.3 Music Box Jukebox & Weather */}
      {hud && activeModal === 'jukebox' && (
        <JukeboxModal
          hud={hud}
          onSelectTrack={(track) => engineRef.current?.setJukeboxTrack(track)}
          onClose={() => setActiveModal('none')}
        />
      )}

      {/* V1.3 True Ending Commemorative Postcard */}
      {hud && activeModal === 'postcard' && (
        <TrueEndingPostcardModal
          hud={hud}
          onClimbTower={() => {
            setActiveModal('none');
            engineRef.current?.startDreamTower();
          }}
          onContinue={() => {
            setActiveModal('none');
            engineRef.current?.closeVictoryAndContinue();
          }}
        />
      )}

      {/* Main Story Ch.3 Victory Modal */}
      {hud && (activeModal === 'victory' || hud.screen === 'victory') && (
        <VictoryModal
          hud={hud}
          onStartEndless={handleStartEndless}
          onContinueExplore={() => {
            setActiveModal('none');
            engineRef.current?.closeVictoryAndContinue();
          }}
        />
      )}
    </div>
  );
}


