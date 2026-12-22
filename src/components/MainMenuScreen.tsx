import React from 'react';
import {
  ChevronRight,
  Crosshair,
  Film,
  Flag,
  Gift,
  LayoutGrid,
  Play,
  Sparkles,
  Store,
  User,
  Wrench,
} from 'lucide-react';
import { DAILY_REWARDS, STORY_STAGES, StageSpec } from '../data/catalogs';
import { getWeaponById } from '../data/weapons';
import { AppOverlay, AppTab, PlayerProfile } from '../state/types';
import { canClaimDailyReward, createDefaultLevels } from '../state/useGameStore';
import { CurrencyHeaderBar } from './SharedUI';
import { PWAInstallButton } from './PWAInstallButton';

interface MainMenuScreenProps {
  profile: PlayerProfile;
  onToggleAudio: () => void;
  onDeployStage: (stage: StageSpec) => void;
  onClaimDaily: () => void;
  onNavigateTab: (tab: AppTab) => void;
  onOpenOverlay: (overlay: AppOverlay) => void;
}

export const MainMenuScreen: React.FC<MainMenuScreenProps> = ({
  profile,
  onToggleAudio,
  onDeployStage,
  onClaimDaily,
  onNavigateTab,
  onOpenOverlay,
}) => {
  const unlockedCount = STORY_STAGES.filter((s) => profile.stageProgress[s.id]?.unlocked).length;
  const completedCount = STORY_STAGES.filter((s) => profile.stageProgress[s.id]?.completed).length;
  const nextStage =
    [...STORY_STAGES].reverse().find((s) => profile.stageProgress[s.id]?.unlocked) ?? STORY_STAGES[0];
  const equippedWeapon = getWeaponById(profile.selectedWeaponId);
  const wLevels = profile.weaponLevels[equippedWeapon.id] ?? createDefaultLevels();
  const totalWeaponLv = wLevels.damage + wLevels.fireRate + wLevels.magSize + wLevels.reload;
  const canDaily = canClaimDailyReward(profile.lastDailyRewardEpochMs);
  const nextDailyDay = (profile.dailyRewardDay % 7) + 1;

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <CurrencyHeaderBar
        title="MAIN MENU"
        subtitle={`${profile.displayName} (${profile.callsignTag}) · Sector ${unlockedCount}/${STORY_STAGES.length}`}
        coins={profile.coins}
        gems={profile.gems}
        audioEnabled={profile.settings.audioEnabled}
        onToggleAudio={onToggleAudio}
        onOpenSettings={() => onOpenOverlay('SETTINGS')}
      />

      <main className="flex-1 overflow-y-auto scroll-ios px-4 pt-4 pb-24">
        <div className="mx-auto max-w-5xl space-y-4">
          {/* Hero Deploy Banner */}
          <div className="relative h-[200px] sm:h-[220px] w-full overflow-hidden rounded-[20px] border border-[#2E3C57]">
            <img
              src="/src/assets/images/command_banner.jpg"
              alt="Neon Striker Sector Banner"
              referrerPolicy="no-referrer"
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#090D16] via-[#090D16]/65 to-[#090D16]/25" />
            <div className="relative flex h-full flex-col justify-end p-5">
              <div className="text-xs font-mono-num text-[#22D3EE]">
                Sector {nextStage.number} · {completedCount}/{STORY_STAGES.length} Cleared
              </div>
              <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#F8FAFC]">
                {nextStage.title}
              </h2>
              <p className="mt-0.5 text-xs sm:text-sm text-[#94A3B8] line-clamp-1">
                {nextStage.subtitle}
              </p>
              <div className="mt-3 flex items-center gap-2.5">
                <button
                  onClick={() => onDeployStage(nextStage)}
                  className="inline-flex items-center gap-2 rounded-[14px] bg-[#22D3EE] px-5 py-2.5 text-sm font-bold text-[#090D16] transition active:scale-[0.97]"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Deploy
                </button>
                <button
                  onClick={() => onOpenOverlay('WHEEL')}
                  className="inline-flex items-center gap-2 rounded-[14px] border border-[#A855F7]/60 bg-[#172033]/90 px-4 py-2.5 text-sm font-semibold text-[#F8FAFC] transition active:scale-[0.97]"
                >
                  <Sparkles className="w-4 h-4 text-[#A855F7]" />
                  Wheel ({profile.wheelSpins})
                </button>
              </div>
            </div>
          </div>

          {/* 7-Day Daily Rewards */}
          <div className="rounded-[20px] border border-[#2E3C57] bg-[#111827] p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Gift className="w-4 h-4 text-[#FBBF24]" />
                <h3 className="font-display text-base font-bold text-[#F8FAFC]">Daily Rewards</h3>
              </div>
              <button
                onClick={onClaimDaily}
                disabled={!canDaily}
                className={`rounded-[10px] px-3 py-1.5 text-xs font-bold transition active:scale-95 ${
                  canDaily
                    ? 'bg-[#FBBF24] text-[#090D16]'
                    : 'bg-[#172033] text-[#64748B] border border-[#2E3C57]'
                }`}
              >
                {canDaily ? `Claim Day ${nextDailyDay}` : 'Claimed Today'}
              </button>
            </div>
            <div className="mt-3 grid grid-cols-7 gap-1.5">
              {DAILY_REWARDS.map((r) => {
                const claimed = r.day <= (profile.dailyRewardDay % 7 === 0 && !canDaily ? 7 : profile.dailyRewardDay % 7);
                const isNext = canDaily && r.day === nextDailyDay;
                return (
                  <div
                    key={r.day}
                    className={`rounded-[10px] border p-2 text-center ${
                      isNext
                        ? 'border-[#FBBF24] bg-[#FBBF24]/15'
                        : claimed
                        ? 'border-[#10F4B2]/40 bg-[#10F4B2]/10'
                        : 'border-[#2E3C57] bg-[#172033]'
                    }`}
                  >
                    <div className="font-mono-num text-[10px] font-bold text-[#94A3B8]">D{r.day}</div>
                    <div className="mt-0.5 font-mono-num text-[10px] font-bold text-[#FBBF24] truncate">
                      {r.coins >= 1000 ? `${r.coins / 1000}K` : r.coins}
                    </div>
                    {r.gems > 0 && (
                      <div className="font-mono-num text-[9px] text-[#10F4B2]">+{r.gems}G</div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Primary Menu Options (exact Android row: Pilot, Missions, Shop) */}
          <div className="grid grid-cols-3 gap-2.5">
            <button
              onClick={() => onNavigateTab('PILOT')}
              className="rounded-[16px] border border-[#2E3C57] bg-[#172033] p-3.5 text-left transition active:scale-[0.97]"
            >
              <User className="w-5 h-5 text-[#22D3EE]" />
              <div className="mt-2 font-display text-sm font-bold text-[#F8FAFC]">Pilot</div>
              <div className="text-[11px] text-[#94A3B8]">13 Upgrades</div>
            </button>
            <button
              onClick={() => onNavigateTab('MISSIONS')}
              className="rounded-[16px] border border-[#2E3C57] bg-[#172033] p-3.5 text-left transition active:scale-[0.97]"
            >
              <Flag className="w-5 h-5 text-[#A855F7]" />
              <div className="mt-2 font-display text-sm font-bold text-[#F8FAFC]">Missions</div>
              <div className="text-[11px] text-[#94A3B8]">{STORY_STAGES.length} Stages</div>
            </button>
            <button
              onClick={() => onOpenOverlay('SHOP')}
              className="rounded-[16px] border border-[#2E3C57] bg-[#172033] p-3.5 text-left transition active:scale-[0.97]"
            >
              <Store className="w-5 h-5 text-[#FBBF24]" />
              <div className="mt-2 font-display text-sm font-bold text-[#F8FAFC]">Shop</div>
              <div className="text-[11px] text-[#94A3B8]">Packs & Spins</div>
            </button>
          </div>

          {/* Active Loadout & Pilot Summary */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <button
              onClick={() => onNavigateTab('ARMORY')}
              className="flex items-center justify-between gap-3 rounded-[20px] border border-[#2E3C57] bg-[#111827] p-4 text-left transition active:scale-[0.99]"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs text-[#94A3B8]">
                  <Wrench className="w-3.5 h-3.5" style={{ color: equippedWeapon.accentColor }} />
                  Equipped Weapon
                </div>
                <div className="mt-1 font-display text-lg font-bold text-[#F8FAFC] truncate">
                  {equippedWeapon.name}
                </div>
                <div className="mt-0.5 text-xs text-[#94A3B8] font-mono-num">
                  Lv {totalWeaponLv}/60 · {equippedWeapon.physicsType.replace(/_/g, ' ')}
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-[#64748B] shrink-0" />
            </button>

            <div className="rounded-[20px] border border-[#2E3C57] bg-[#111827] p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs text-[#94A3B8]">
                  <Crosshair className="w-3.5 h-3.5 text-[#22D3EE]" />
                  Operative Record
                </div>
                <span className="font-mono-num text-xs text-[#22D3EE]">
                  {profile.overdriveUnlocked ? 'DRIVE Ready' : 'DRIVE Locked'}
                </span>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2">
                <div>
                  <div className="font-mono-num text-lg font-bold text-[#F8FAFC]">{profile.totalKills}</div>
                  <div className="text-[11px] text-[#94A3B8]">Kills</div>
                </div>
                <div>
                  <div className="font-mono-num text-lg font-bold text-[#22D3EE]">{profile.ownedWeaponIds.length}</div>
                  <div className="text-[11px] text-[#94A3B8]">Weapons</div>
                </div>
                <div>
                  <div className="font-mono-num text-lg font-bold text-[#10F4B2]">{profile.totalUpgrades}</div>
                  <div className="text-[11px] text-[#94A3B8]">Upgrades</div>
                </div>
              </div>
            </div>
          </div>

          {/* Extra Modes Row: Room Editor & Story Briefings */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              onClick={() => onOpenOverlay('ROOM_EDITOR')}
              className="flex items-center gap-3 rounded-[16px] border border-[#2E3C57] bg-[#172033] p-3.5 text-left active:scale-[0.98]"
            >
              <LayoutGrid className="w-5 h-5 text-[#10F4B2] shrink-0" />
              <div className="min-w-0">
                <div className="text-sm font-bold text-[#F8FAFC] truncate">Room Editor</div>
                <div className="text-[11px] text-[#94A3B8]">{profile.customRooms.length} custom maps</div>
              </div>
            </button>
            <button
              onClick={() => onOpenOverlay('CUTSCENE')}
              className="flex items-center gap-3 rounded-[16px] border border-[#2E3C57] bg-[#172033] p-3.5 text-left active:scale-[0.98]"
            >
              <Film className="w-5 h-5 text-[#38BDF8] shrink-0" />
              <div className="min-w-0">
                <div className="text-sm font-bold text-[#F8FAFC] truncate">Story Briefings</div>
                <div className="text-[11px] text-[#94A3B8]">3 tactical films</div>
              </div>
            </button>
          </div>

          {/* iOS Install Guide Button */}
          <PWAInstallButton />
        </div>
      </main>
    </div>
  );
};
