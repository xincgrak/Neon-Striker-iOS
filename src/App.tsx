import { useEffect, useState } from 'react';
import { Award, Flag, Home, User, Wrench } from 'lucide-react';
import { LOADING_TIPS, STORY_STAGES, StageSpec } from './data/catalogs';
import { AppOverlay, AppTab, CustomRoom } from './state/types';
import { useGameStore } from './state/useGameStore';
import { MainMenuScreen } from './components/MainMenuScreen';
import { ArmoryScreen } from './components/ArmoryScreen';
import { PilotScreen } from './components/PilotScreen';
import { MissionsScreen } from './components/MissionsScreen';
import { MedalsScreen } from './components/MedalsScreen';
import { CombatScreen } from './components/CombatScreen';
import {
  CutsceneModal,
  FortuneWheelModal,
  RoomEditorModal,
  SettingsModal,
  ShopModal,
} from './components/Overlays';
import { soundEngine } from './audio/soundEngine';

const NAV_ITEMS: { tab: AppTab; label: string; Icon: typeof Home }[] = [
  { tab: 'MAIN_MENU', label: 'Main Menu', Icon: Home },
  { tab: 'ARMORY', label: 'Armory', Icon: Wrench },
  { tab: 'PILOT', label: 'Pilot', Icon: User },
  { tab: 'MISSIONS', label: 'Missions', Icon: Flag },
  { tab: 'MEDALS', label: 'Medals', Icon: Award },
];

export default function App() {
  const store = useGameStore();
  const [showSplash, setShowSplash] = useState(true);
  const [activeTab, setActiveTab] = useState<AppTab>('MAIN_MENU');
  const [overlay, setOverlay] = useState<AppOverlay>(null);
  const [activeStage, setActiveStage] = useState<StageSpec | null>(null);
  const [tipIndex] = useState(() => Math.floor(Math.random() * LOADING_TIPS.length));

  useEffect(() => {
    const t = window.setTimeout(() => setShowSplash(false), 1250);
    return () => window.clearTimeout(t);
  }, []);

  const toggleAudio = () => {
    store.updateSettings({ audioEnabled: !store.profile.settings.audioEnabled });
  };

  const handleDeployStage = (stage: StageSpec) => {
    soundEngine.unlock();
    soundEngine.uiClick();
    setOverlay(null);
    setActiveStage(stage);
  };

  const handleDeployCustomRoom = (room: CustomRoom) => {
    const density = room.enemyDensity;
    const customStage: StageSpec = {
      id: room.id,
      number: 99,
      act: 9,
      title: room.name,
      subtitle: 'Custom Tactical Arena',
      accentColor: room.accentColor,
      arenaBg: '#090D16',
      gridColor: '#132630',
      coinReward: 220 * density,
      gemReward: density,
      isChallenge: true,
      modifiers: [],
      obstacles: room.obstacles,
      waves: [
        { counts: { SWARMER: 6 * density, GRUNT: 2 * density }, spawnIntervalSec: 0.6 },
        { counts: { GRUNT: 3 * density, RANGER: 2 * density, BOMBER: density }, spawnIntervalSec: 0.5 },
        { counts: { APEX_BOSS: 1, SWARMER: 4 * density, RANGER: density }, spawnIntervalSec: 0.55 },
      ],
    };
    handleDeployStage(customStage);
  };

  const nextStoryStage = activeStage
    ? STORY_STAGES[STORY_STAGES.findIndex((s) => s.id === activeStage.id) + 1] ?? null
    : null;

  if (showSplash) {
    return (
      <div className="fixed inset-0 flex flex-col items-center justify-center bg-[#090D16] px-6 text-center">
        <img
          src="/src/assets/images/ic_neon_striker.jpg"
          alt="Neon Striker"
          referrerPolicy="no-referrer"
          className="h-24 w-24 rounded-[22px] border border-[#22D3EE]/50 shadow-2xl object-cover"
        />
        <h1 className="mt-5 font-display text-3xl font-bold tracking-tight text-[#F8FAFC]">
          NEON STRIKER
        </h1>
        <p className="mt-1 font-mono-num text-xs tracking-widest text-[#22D3EE]">
          XINCGRAK · iOS EDITION
        </p>
        <p className="mt-8 max-w-xs text-xs text-[#64748B]">{LOADING_TIPS[tipIndex]}</p>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#090D16] text-[#F8FAFC]">
      {/* Active Tab Content */}
      <div className="h-full w-full">
        {activeTab === 'MAIN_MENU' && (
          <MainMenuScreen
            profile={store.profile}
            onToggleAudio={toggleAudio}
            onDeployStage={handleDeployStage}
            onClaimDaily={store.claimDailyReward}
            onNavigateTab={(t) => { soundEngine.uiClick(); setActiveTab(t); }}
            onOpenOverlay={(o) => { soundEngine.uiClick(); setOverlay(o); }}
          />
        )}
        {activeTab === 'ARMORY' && (
          <ArmoryScreen
            profile={store.profile}
            onToggleAudio={toggleAudio}
            onOpenOverlay={setOverlay}
            onBuyOrEquip={store.buyOrEquipWeapon}
            onUpgradeStat={store.upgradeWeaponStat}
            onBuyOrEquipFinish={store.buyOrEquipGunFinish}
          />
        )}
        {activeTab === 'PILOT' && (
          <PilotScreen
            profile={store.profile}
            onToggleAudio={toggleAudio}
            onOpenOverlay={setOverlay}
            onUpgradeStat={store.upgradePilotStat}
            onBuyOrEquipSkin={store.buyOrEquipPlayerSkin}
          />
        )}
        {activeTab === 'MISSIONS' && (
          <MissionsScreen
            profile={store.profile}
            onToggleAudio={toggleAudio}
            onOpenOverlay={setOverlay}
            onDeployStage={handleDeployStage}
            onDeployCustomRoom={handleDeployCustomRoom}
            onDeleteCustomRoom={store.deleteCustomRoom}
          />
        )}
        {activeTab === 'MEDALS' && (
          <MedalsScreen
            profile={store.profile}
            onToggleAudio={toggleAudio}
            onOpenOverlay={setOverlay}
            onClaim={store.claimAchievement}
          />
        )}
      </div>

      {/* Exact 5-Tab Bottom Navigation Bar */}
      {!activeStage && (
        <nav className="fixed bottom-0 inset-x-0 z-40 border-t border-[#2E3C57] bg-[#111827]/95 backdrop-blur-md pb-safe">
          <div className="mx-auto grid max-w-5xl grid-cols-5">
            {NAV_ITEMS.map(({ tab, label, Icon }) => {
              const active = activeTab === tab;
              const showBadge = tab === 'MEDALS' && store.claimableAchievementsCount > 0;
              return (
                <button
                  key={tab}
                  onClick={() => {
                    soundEngine.unlock();
                    soundEngine.uiClick();
                    setActiveTab(tab);
                  }}
                  className="relative flex min-h-[58px] flex-col items-center justify-center gap-0.5 py-2 transition active:scale-95"
                >
                  <div className="relative">
                    <Icon
                      className={`w-5 h-5 ${active ? 'text-[#22D3EE]' : 'text-[#94A3B8]'}`}
                    />
                    {showBadge && (
                      <span className="absolute -right-1.5 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#FBBF24] px-1 font-mono-num text-[9px] font-bold text-[#090D16]">
                        {store.claimableAchievementsCount}
                      </span>
                    )}
                  </div>
                  <span
                    className={`text-[10px] font-semibold tracking-tight whitespace-nowrap ${
                      active ? 'text-[#22D3EE]' : 'text-[#94A3B8]'
                    }`}
                  >
                    {label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {/* Fullscreen Combat Screen */}
      {activeStage && (
        <CombatScreen
          stage={activeStage}
          profile={store.profile}
          hasNextStage={!!nextStoryStage}
          onToggleAudio={toggleAudio}
          onComplete={store.applyCombatResult}
          onNextStage={() => {
            if (nextStoryStage) handleDeployStage(nextStoryStage);
          }}
          onExit={() => setActiveStage(null)}
        />
      )}

      {/* Overlays */}
      {overlay === 'SHOP' && (
        <ShopModal
          profile={store.profile}
          onBuyPack={store.buyShopPack}
          onOpenWheel={() => setOverlay('WHEEL')}
          onClose={() => setOverlay(null)}
        />
      )}
      {overlay === 'WHEEL' && (
        <FortuneWheelModal
          spinsAvailable={store.profile.wheelSpins}
          onSpinRoll={store.spinWheel}
          onGrantReward={store.grantWheelReward}
          onClose={() => setOverlay(null)}
        />
      )}
      {overlay === 'SETTINGS' && (
        <SettingsModal
          profile={store.profile}
          onUpdateSettings={store.updateSettings}
          onUpdateName={store.updateDisplayName}
          onResetProgress={store.resetProgress}
          onClose={() => setOverlay(null)}
        />
      )}
      {overlay === 'ROOM_EDITOR' && (
        <RoomEditorModal
          onSave={store.saveCustomRoom}
          onPlay={(r) => handleDeployCustomRoom(r)}
          onClose={() => setOverlay(null)}
        />
      )}
      {overlay === 'CUTSCENE' && <CutsceneModal onClose={() => setOverlay(null)} />}

      {/* Toast Notification */}
      {store.toast && (
        <div className="pointer-events-none fixed left-1/2 top-20 z-[80] -translate-x-1/2 rounded-[14px] border border-[#22D3EE]/50 bg-[#1F2B42]/95 px-4 py-2 text-xs font-semibold text-[#F8FAFC] shadow-2xl backdrop-blur-md">
          {store.toast}
        </div>
      )}
    </div>
  );
}
