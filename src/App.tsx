import { useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import { BlacksmithForgeModal, PauseModal, VictoryModal, WardrobeBestiaryModal } from './components/Modals';
import { TitleOverlay } from './components/TitleOverlay';
import { GameEngine } from './game/GameEngine';
import { ChapterId, HatId, HudSnapshot, WeaponId } from './game/types';

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [activeModal, setActiveModal] = useState<'none' | 'wardrobe' | 'forge' | 'victory'>('none');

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
    engineRef.current?.startEndlessMode();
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
          onJoystick={(x, y) => engineRef.current?.setVirtualJoystick(x, y)}
          onOpenWardrobe={() => setActiveModal('wardrobe')}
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
        />
      )}

      {hud && activeModal === 'wardrobe' && (
        <WardrobeBestiaryModal
          hud={hud}
          onEquipWeapon={handleEquipWeapon}
          onEquipHat={handleEquipHat}
          onClose={() => setActiveModal('none')}
        />
      )}

      {hud && activeModal === 'forge' && (
        <BlacksmithForgeModal
          hud={hud}
          onForgeWeapon={handleEquipWeapon}
          onClose={() => setActiveModal('none')}
        />
      )}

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
