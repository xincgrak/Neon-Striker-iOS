import React from 'react';
import { Check, Coins, Gem, Lock, Sparkles } from 'lucide-react';
import { PILOT_STATS, PLAYER_SKINS, PlayerStatKey } from '../data/catalogs';
import { AppOverlay, PlayerProfile } from '../state/types';
import { getPilotUpgradeCost } from '../state/useGameStore';
import { CurrencyHeaderBar } from './SharedUI';

interface PilotScreenProps {
  profile: PlayerProfile;
  onToggleAudio: () => void;
  onOpenOverlay: (overlay: AppOverlay) => void;
  onUpgradeStat: (key: PlayerStatKey) => void;
  onBuyOrEquipSkin: (skinId: string) => void;
}

export const PilotScreen: React.FC<PilotScreenProps> = ({
  profile,
  onToggleAudio,
  onOpenOverlay,
  onUpgradeStat,
  onBuyOrEquipSkin,
}) => {
  return (
    <div className="flex h-full flex-col overflow-hidden">
      <CurrencyHeaderBar
        title="PILOT"
        subtitle={`${profile.displayName} · 13 Operative Upgrades & Skins`}
        coins={profile.coins}
        gems={profile.gems}
        audioEnabled={profile.settings.audioEnabled}
        onToggleAudio={onToggleAudio}
        onOpenSettings={() => onOpenOverlay('SETTINGS')}
      />

      <main className="flex-1 overflow-y-auto scroll-ios px-4 pt-4 pb-24">
        <div className="mx-auto max-w-5xl space-y-4">
          {/* Player Skins */}
          <section className="rounded-[20px] border border-[#2E3C57] bg-[#111827] p-4">
            <h2 className="font-display text-base font-bold text-[#F8FAFC]">Operative Suit Skins</h2>
            <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
              {PLAYER_SKINS.map((skin) => {
                const owned = profile.ownedPlayerSkinIds.includes(skin.id);
                const active = profile.selectedPlayerSkinId === skin.id;
                return (
                  <button
                    key={skin.id}
                    onClick={() => onBuyOrEquipSkin(skin.id)}
                    className={`rounded-[14px] border p-3 text-center transition active:scale-95 ${
                      active
                        ? 'border-[#22D3EE] bg-[#1F2B42]'
                        : 'border-[#2E3C57] bg-[#172033]'
                    }`}
                  >
                    <div
                      className="mx-auto h-10 w-10 rounded-full border-2 border-[#090D16] shadow-md"
                      style={{
                        background: `radial-gradient(circle at 35% 35%, ${skin.primaryColor}, ${skin.secondaryColor})`,
                      }}
                    />
                    <div className="mt-2 text-xs font-bold text-[#F8FAFC] truncate">{skin.name}</div>
                    <div className="mt-0.5 font-mono-num text-[10px] text-[#94A3B8]">
                      {active ? (
                        <span className="inline-flex items-center gap-1 text-[#10F4B2]">
                          <Check className="w-3 h-3" /> Equipped
                        </span>
                      ) : owned ? (
                        'Owned'
                      ) : skin.gemCost > 0 ? (
                        <span className="text-[#10F4B2]">{skin.gemCost} Gems</span>
                      ) : (
                        <span className="text-[#FBBF24]">{skin.coinCost.toLocaleString()} Coins</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 13 Pilot Upgrade Slots */}
          <section className="space-y-2.5">
            <h2 className="font-display text-base font-bold text-[#F8FAFC] px-1">
              Operative Upgrade Modules
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {PILOT_STATS.map((stat) => {
                const lvl = profile.pilotStats[stat.key] ?? 0;
                const isMax = lvl >= stat.maxLevel;
                const isDriveLocked = stat.key === 'OVERDRIVE_CORE' && lvl === 0;
                const cost = getPilotUpgradeCost(stat.key, lvl);
                return (
                  <div
                    key={stat.key}
                    className="rounded-[16px] border border-[#2E3C57] bg-[#111827] p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          {stat.key === 'OVERDRIVE_CORE' && (
                            <Sparkles className="w-3.5 h-3.5 text-[#A855F7] shrink-0" />
                          )}
                          <h3 className="font-display text-sm font-bold text-[#F8FAFC] truncate">
                            {stat.title}
                          </h3>
                        </div>
                        <p className="mt-1 text-xs text-[#94A3B8]">{stat.subtitle}</p>
                      </div>
                      <span className="font-mono-num text-xs font-bold shrink-0" style={{ color: stat.accentColor }}>
                        {isDriveLocked ? 'LOCKED' : `Lv ${lvl}/${stat.maxLevel}`}
                      </span>
                    </div>

                    <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#172033]">
                      <div
                        className="h-full transition-all"
                        style={{
                          width: `${(lvl / stat.maxLevel) * 100}%`,
                          backgroundColor: stat.accentColor,
                        }}
                      />
                    </div>

                    <div className="mt-3 flex justify-end">
                      <button
                        onClick={() => onUpgradeStat(stat.key)}
                        disabled={isMax}
                        className={`inline-flex items-center gap-1.5 rounded-[10px] px-3.5 py-2 text-xs font-bold transition active:scale-95 ${
                          isMax
                            ? 'bg-[#172033] text-[#64748B]'
                            : isDriveLocked
                            ? 'bg-[#A855F7] text-[#F8FAFC]'
                            : 'border border-[#FBBF24]/40 bg-[#172033] text-[#FBBF24]'
                        }`}
                      >
                        {isMax ? (
                          'Max Level'
                        ) : isDriveLocked ? (
                          <>
                            <Lock className="w-3.5 h-3.5" />
                            Unlock {cost.gems} Gems
                          </>
                        ) : cost.gems > 0 ? (
                          <>
                            <Gem className="w-3.5 h-3.5" /> {cost.gems}
                          </>
                        ) : (
                          <>
                            <Coins className="w-3.5 h-3.5" /> Upgrade · {cost.coins.toLocaleString()}
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
};
