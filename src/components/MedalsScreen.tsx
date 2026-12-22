import React from 'react';
import { Award, Check, Coins, Gem } from 'lucide-react';
import { ACHIEVEMENTS } from '../data/catalogs';
import { AppOverlay, PlayerProfile } from '../state/types';
import { getAchievementProgress } from '../state/useGameStore';
import { CurrencyHeaderBar } from './SharedUI';

interface MedalsScreenProps {
  profile: PlayerProfile;
  onToggleAudio: () => void;
  onOpenOverlay: (overlay: AppOverlay) => void;
  onClaim: (achId: string) => void;
}

export const MedalsScreen: React.FC<MedalsScreenProps> = ({
  profile,
  onToggleAudio,
  onOpenOverlay,
  onClaim,
}) => {
  const claimedCount = profile.claimedAchievementIds.length;

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <CurrencyHeaderBar
        title="MEDALS"
        subtitle={`${claimedCount}/${ACHIEVEMENTS.length} Claimed · ${profile.totalKills} Total Kills`}
        coins={profile.coins}
        gems={profile.gems}
        audioEnabled={profile.settings.audioEnabled}
        onToggleAudio={onToggleAudio}
        onOpenSettings={() => onOpenOverlay('SETTINGS')}
      />

      <main className="flex-1 overflow-y-auto scroll-ios px-4 pt-4 pb-24">
        <div className="mx-auto max-w-5xl grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {ACHIEVEMENTS.map((ach) => {
            const prog = Math.min(ach.goal, getAchievementProgress(profile, ach.id));
            const claimed = profile.claimedAchievementIds.includes(ach.id);
            const ready = !claimed && prog >= ach.goal;
            return (
              <div
                key={ach.id}
                className={`rounded-[18px] border p-4 ${
                  ready
                    ? 'border-[#FBBF24] bg-[#FBBF24]/10'
                    : claimed
                    ? 'border-[#10F4B2]/35 bg-[#111827]'
                    : 'border-[#2E3C57] bg-[#111827]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-xs text-[#94A3B8]">
                      <Award className={`w-3.5 h-3.5 ${claimed ? 'text-[#10F4B2]' : ready ? 'text-[#FBBF24]' : 'text-[#64748B]'}`} />
                      {ach.category}
                    </div>
                    <h3 className="mt-0.5 font-display text-sm font-bold text-[#F8FAFC]">{ach.title}</h3>
                    <p className="mt-0.5 text-xs text-[#94A3B8]">{ach.subtitle}</p>
                  </div>
                  <span className="font-mono-num text-xs font-bold text-[#94A3B8] shrink-0">
                    {prog}/{ach.goal}
                  </span>
                </div>

                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#172033]">
                  <div
                    className="h-full transition-all"
                    style={{
                      width: `${Math.min(100, (prog / ach.goal) * 100)}%`,
                      backgroundColor: claimed ? '#10F4B2' : ready ? '#FBBF24' : '#22D3EE',
                    }}
                  />
                </div>

                <div className="mt-3 flex items-center justify-between">
                  <div className="flex items-center gap-3 font-mono-num text-xs">
                    <span className="inline-flex items-center gap-1 text-[#FBBF24]">
                      <Coins className="w-3.5 h-3.5" /> {ach.coinReward.toLocaleString()}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[#10F4B2]">
                      <Gem className="w-3.5 h-3.5" /> {ach.gemReward}
                    </span>
                  </div>
                  {claimed ? (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[#10F4B2]">
                      <Check className="w-3.5 h-3.5" /> Claimed
                    </span>
                  ) : (
                    <button
                      onClick={() => onClaim(ach.id)}
                      disabled={!ready}
                      className={`rounded-[10px] px-3.5 py-1.5 text-xs font-bold transition active:scale-95 ${
                        ready
                          ? 'bg-[#FBBF24] text-[#090D16]'
                          : 'bg-[#172033] text-[#64748B]'
                      }`}
                    >
                      Claim
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
};
