import React, { useState } from 'react';
import { Check, Coins, Gem, Lock } from 'lucide-react';
import {
  MAX_WEAPON_STAT_LEVEL,
  WEAPON_CATALOG,
  WeaponCategory,
  WeaponSpec,
  getCategoryLabel,
} from '../data/weapons';
import { GUN_FINISHES } from '../data/catalogs';
import { AppOverlay, PlayerProfile, WeaponLevels } from '../state/types';
import { createDefaultLevels, getWeaponUpgradeCost } from '../state/useGameStore';
import { CurrencyHeaderBar } from './SharedUI';

const CATEGORIES: ('ALL' | WeaponCategory)[] = [
  'ALL',
  'PISTOL',
  'SMG',
  'MG',
  'SHOTGUN',
  'RIFLE',
  'SNIPER',
  'SPECIAL_TECH',
  'SUPER_SPECIAL',
];

interface ArmoryScreenProps {
  profile: PlayerProfile;
  onToggleAudio: () => void;
  onOpenOverlay: (overlay: AppOverlay) => void;
  onBuyOrEquip: (weaponId: string) => void;
  onUpgradeStat: (weaponId: string, stat: keyof WeaponLevels) => void;
  onBuyOrEquipFinish: (finishId: string) => void;
}

export const ArmoryScreen: React.FC<ArmoryScreenProps> = ({
  profile,
  onToggleAudio,
  onOpenOverlay,
  onBuyOrEquip,
  onUpgradeStat,
  onBuyOrEquipFinish,
}) => {
  const [cat, setCat] = useState<'ALL' | WeaponCategory>('ALL');
  const [selectedId, setSelectedId] = useState(profile.selectedWeaponId);

  const filtered = cat === 'ALL' ? WEAPON_CATALOG : WEAPON_CATALOG.filter((w) => w.category === cat);
  const inspected: WeaponSpec =
    WEAPON_CATALOG.find((w) => w.id === selectedId) ?? WEAPON_CATALOG[0];
  const owned = profile.ownedWeaponIds.includes(inspected.id);
  const equipped = profile.selectedWeaponId === inspected.id;
  const levels = profile.weaponLevels[inspected.id] ?? createDefaultLevels();

  const statsMeta: { key: keyof WeaponLevels; label: string; value: string }[] = [
    {
      key: 'damage',
      label: 'Damage',
      value: `${(inspected.baseDamage + (levels.damage - 1) * inspected.damagePerLevel).toFixed(0)} DMG`,
    },
    {
      key: 'fireRate',
      label: 'Fire Rate',
      value: `${(inspected.baseFireRate + (levels.fireRate - 1) * inspected.fireRatePerLevel).toFixed(1)} /s`,
    },
    {
      key: 'magSize',
      label: 'Magazine',
      value: `${inspected.baseMagSize + (levels.magSize - 1) * inspected.magSizePerLevel} rds`,
    },
    {
      key: 'reload',
      label: 'Reload Speed',
      value: `${Math.max(0.32, inspected.baseReloadSec - (levels.reload - 1) * inspected.reloadReductionPerLevel).toFixed(2)} s`,
    },
  ];

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <CurrencyHeaderBar
        title="ARMORY"
        subtitle={`${profile.ownedWeaponIds.length}/${WEAPON_CATALOG.length} Weapons Owned`}
        coins={profile.coins}
        gems={profile.gems}
        audioEnabled={profile.settings.audioEnabled}
        onToggleAudio={onToggleAudio}
        onOpenSettings={() => onOpenOverlay('SETTINGS')}
      />

      <main className="flex-1 overflow-y-auto scroll-ios px-4 pt-3 pb-24">
        <div className="mx-auto max-w-5xl space-y-4">
          {/* Inspected Weapon Panel */}
          <div className="rounded-[20px] border border-[#2E3C57] bg-[#111827] p-4">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="text-xs text-[#94A3B8]">
                  {getCategoryLabel(inspected.category)} · {inspected.physicsType.replace(/_/g, ' ')} · {inspected.recoilPattern.replace(/_/g, ' ')}
                </div>
                <h2
                  className="mt-0.5 font-display text-xl font-bold"
                  style={{ color: inspected.accentColor }}
                >
                  {inspected.name}
                </h2>
                <p className="mt-1 text-xs text-[#94A3B8]">{inspected.subtitle}</p>
              </div>
              <button
                onClick={() => onBuyOrEquip(inspected.id)}
                className={`shrink-0 inline-flex items-center justify-center gap-2 rounded-[12px] px-4 py-2.5 text-sm font-bold transition active:scale-95 ${
                  equipped
                    ? 'border border-[#10F4B2]/60 bg-[#10F4B2]/15 text-[#10F4B2]'
                    : owned
                    ? 'bg-[#22D3EE] text-[#090D16]'
                    : inspected.currency === 'GEMS'
                    ? 'bg-[#10F4B2] text-[#090D16]'
                    : 'bg-[#FBBF24] text-[#090D16]'
                }`}
              >
                {equipped ? (
                  <>
                    <Check className="w-4 h-4" /> Equipped
                  </>
                ) : owned ? (
                  'Equip'
                ) : inspected.unlockCost === 0 ? (
                  'Claim Free'
                ) : (
                  <>
                    {inspected.currency === 'GEMS' ? <Gem className="w-4 h-4" /> : <Coins className="w-4 h-4" />}
                    Unlock {inspected.unlockCost.toLocaleString()}
                  </>
                )}
              </button>
            </div>

            {/* Upgrade Grid */}
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {statsMeta.map((s) => {
                const lvl = levels[s.key];
                const isMax = lvl >= MAX_WEAPON_STAT_LEVEL;
                const cost = getWeaponUpgradeCost(inspected.id, lvl);
                return (
                  <div
                    key={s.key}
                    className="rounded-[14px] border border-[#2E3C57] bg-[#172033] p-3"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#F8FAFC]">{s.label}</span>
                      <span className="font-mono-num text-[#94A3B8]">
                        {s.value} · Lv {lvl}/{MAX_WEAPON_STAT_LEVEL}
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#090D16]">
                      <div
                        className="h-full transition-all"
                        style={{
                          width: `${(lvl / MAX_WEAPON_STAT_LEVEL) * 100}%`,
                          backgroundColor: inspected.accentColor,
                        }}
                      />
                    </div>
                    <div className="mt-2.5 flex justify-end">
                      <button
                        onClick={() => onUpgradeStat(inspected.id, s.key)}
                        disabled={!owned || isMax}
                        className={`inline-flex items-center gap-1.5 rounded-[10px] px-3 py-1.5 text-xs font-bold transition active:scale-95 ${
                          !owned || isMax
                            ? 'bg-[#090D16] text-[#64748B]'
                            : 'bg-[#1F2B42] text-[#FBBF24] border border-[#FBBF24]/40'
                        }`}
                      >
                        {!owned ? (
                          <>
                            <Lock className="w-3 h-3" /> Locked
                          </>
                        ) : isMax ? (
                          'Maxed'
                        ) : (
                          <>
                            <Coins className="w-3 h-3" />
                            {cost.coins.toLocaleString()}
                            {cost.gems > 0 && <span className="text-[#10F4B2]">+{cost.gems}G</span>}
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Gun Finishes */}
            <div className="mt-4">
              <div className="text-xs font-semibold text-[#94A3B8]">Weapon Finish</div>
              <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
                {GUN_FINISHES.map((f) => {
                  const fOwned = profile.ownedGunFinishIds.includes(f.id);
                  const fActive = profile.selectedGunFinishId === f.id;
                  return (
                    <button
                      key={f.id}
                      onClick={() => onBuyOrEquipFinish(f.id)}
                      className={`shrink-0 flex items-center gap-2 rounded-[10px] border px-3 py-2 text-xs font-semibold transition active:scale-95 ${
                        fActive
                          ? 'border-[#22D3EE] bg-[#22D3EE]/15 text-[#F8FAFC]'
                          : 'border-[#2E3C57] bg-[#172033] text-[#94A3B8]'
                      }`}
                    >
                      <span
                        className="h-3 w-3 rounded-full shrink-0"
                        style={{ backgroundColor: f.tint }}
                      />
                      <span>{f.name}</span>
                      {!fOwned && (
                        <span className="font-mono-num text-[10px] text-[#FBBF24]">
                          {f.gemCost > 0 ? `${f.gemCost}G` : `${f.coinCost}C`}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Category Filter Tabs */}
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {CATEGORIES.map((c) => (
              <button
                key={c}
                onClick={() => setCat(c)}
                className={`shrink-0 rounded-[10px] px-3 py-2 text-xs font-semibold transition whitespace-nowrap ${
                  cat === c
                    ? 'bg-[#22D3EE] text-[#090D16]'
                    : 'border border-[#2E3C57] bg-[#172033] text-[#94A3B8]'
                }`}
              >
                {c === 'ALL' ? 'All (34)' : getCategoryLabel(c)}
              </button>
            ))}
          </div>

          {/* Weapons Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {filtered.map((w) => {
              const isOwned = profile.ownedWeaponIds.includes(w.id);
              const isEquipped = profile.selectedWeaponId === w.id;
              const isSel = selectedId === w.id;
              return (
                <button
                  key={w.id}
                  onClick={() => setSelectedId(w.id)}
                  className={`rounded-[16px] border p-3.5 text-left transition active:scale-[0.98] ${
                    isSel
                      ? 'border-[#22D3EE] bg-[#1F2B42]'
                      : 'border-[#2E3C57] bg-[#111827]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-sm font-bold truncate" style={{ color: w.accentColor }}>
                      {w.name}
                    </span>
                    <span className="font-mono-num text-[11px] shrink-0 text-[#94A3B8]">
                      {isEquipped
                        ? 'EQUIPPED'
                        : isOwned
                        ? 'OWNED'
                        : w.unlockCost === 0
                        ? 'FREE'
                        : w.currency === 'GEMS'
                        ? `${w.unlockCost}G`
                        : `${w.unlockCost.toLocaleString()}C`}
                    </span>
                  </div>
                  <div className="mt-1 text-xs text-[#94A3B8] line-clamp-1">{w.subtitle}</div>
                  <div className="mt-2 flex items-center gap-3 font-mono-num text-[11px] text-[#64748B]">
                    <span>{w.baseDamage} DMG</span>
                    <span>{w.baseFireRate}/s</span>
                    <span>{w.baseMagSize} MAG</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </main>
    </div>
  );
};
