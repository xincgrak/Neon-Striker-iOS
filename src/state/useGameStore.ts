import { useCallback, useEffect, useState } from 'react';
import {
  ACHIEVEMENTS,
  ArenaObstacle,
  DAILY_REWARDS,
  FORTUNE_WHEEL_OUTCOMES,
  GUN_FINISHES,
  PILOT_STATS,
  PLAYER_SKINS,
  PlayerStatKey,
  STORY_STAGES,
  ShopPack,
  rollFortuneWheel,
} from '../data/catalogs';
import { MAX_WEAPON_STAT_LEVEL, WEAPON_CATALOG, getWeaponById } from '../data/weapons';
import { soundEngine } from '../audio/soundEngine';
import { CombatResultSummary, CustomRoom, PlayerProfile, WeaponLevels } from './types';

const STORAGE_KEY = 'neon_striker_ios_profile_v1';
const DAY_MS = 24 * 60 * 60 * 1000;

export function createDefaultLevels(): WeaponLevels {
  return { damage: 1, fireRate: 1, magSize: 1, reload: 1 };
}

function createInitialProfile(): PlayerProfile {
  const stageProgress: PlayerProfile['stageProgress'] = {};
  STORY_STAGES.forEach((s, idx) => {
    stageProgress[s.id] = {
      unlocked: idx === 0,
      completed: false,
      bestScore: 0,
      bestKills: 0,
      bestWave: 0,
    };
  });
  const pilotStats = {} as Record<PlayerStatKey, number>;
  PILOT_STATS.forEach((p) => {
    pilotStats[p.key] = p.key === 'OVERDRIVE_CORE' ? 0 : 1;
  });

  return {
    displayName: 'Striker',
    callsignTag: '#1042',
    coins: 450,
    gems: 8,
    wheelSpins: 1,
    selectedWeaponId: 'pulse_pistol',
    ownedWeaponIds: ['pulse_pistol'],
    weaponLevels: { pulse_pistol: createDefaultLevels() },
    selectedPlayerSkinId: 'default_cyan',
    ownedPlayerSkinIds: ['default_cyan'],
    selectedGunFinishId: 'factory_steel',
    ownedGunFinishIds: ['factory_steel'],
    pilotStats,
    overdriveUnlocked: false,
    stageProgress,
    claimedAchievementIds: [],
    totalKills: 0,
    totalUpgrades: 0,
    totalMatches: 0,
    dailyRewardDay: 0,
    lastDailyRewardEpochMs: 0,
    customRooms: [
      {
        id: 'room_default_arena',
        name: 'Tactical Crossfire',
        accentColor: '#22D3EE',
        enemyDensity: 2,
        obstacles: [
          { x: 320, y: 240, w: 90, h: 90 },
          { x: 790, y: 240, w: 90, h: 90 },
          { x: 320, y: 490, w: 90, h: 90 },
          { x: 790, y: 490, w: 90, h: 90 },
        ],
      },
    ],
    settings: {
      audioEnabled: true,
      soundVolume: 0.65,
      hapticsEnabled: true,
      autoFireOnAim: true,
      fixedJoysticks: false,
      brightness: 1.0,
    },
  };
}

function loadProfile(): PlayerProfile {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialProfile();
    const parsed = JSON.parse(raw) as Partial<PlayerProfile>;
    const base = createInitialProfile();
    return {
      ...base,
      ...parsed,
      stageProgress: { ...base.stageProgress, ...(parsed.stageProgress ?? {}) },
      pilotStats: { ...base.pilotStats, ...(parsed.pilotStats ?? {}) },
      weaponLevels: { ...base.weaponLevels, ...(parsed.weaponLevels ?? {}) },
      settings: { ...base.settings, ...(parsed.settings ?? {}) },
      ownedWeaponIds: Array.isArray(parsed.ownedWeaponIds) && parsed.ownedWeaponIds.length > 0
        ? parsed.ownedWeaponIds
        : base.ownedWeaponIds,
      ownedPlayerSkinIds: Array.isArray(parsed.ownedPlayerSkinIds) && parsed.ownedPlayerSkinIds.length > 0
        ? parsed.ownedPlayerSkinIds
        : base.ownedPlayerSkinIds,
      ownedGunFinishIds: Array.isArray(parsed.ownedGunFinishIds) && parsed.ownedGunFinishIds.length > 0
        ? parsed.ownedGunFinishIds
        : base.ownedGunFinishIds,
    };
  } catch {
    return createInitialProfile();
  }
}

export function getWeaponUpgradeCost(weaponId: string, level: number): { coins: number; gems: number } {
  const w = getWeaponById(weaponId);
  const scale = Math.pow(1.24, Math.max(0, level - 1));
  const coins = Math.round(w.baseUpgradeCoinCost * scale);
  const gems = w.baseUpgradeGemCost > 0 ? Math.max(1, Math.round(w.baseUpgradeGemCost * Math.pow(1.15, Math.max(0, level - 1)))) : 0;
  return { coins, gems };
}

export function getPilotUpgradeCost(key: PlayerStatKey, level: number): { coins: number; gems: number } {
  const spec = PILOT_STATS.find((p) => p.key === key)!;
  if (key === 'OVERDRIVE_CORE' && level === 0) {
    return { coins: 0, gems: spec.unlockGemCost ?? 5 };
  }
  const scale = Math.pow(1.26, Math.max(0, level - 1));
  return { coins: Math.round(spec.baseCoinCost * scale), gems: 0 };
}

export function canClaimDailyReward(lastEpochMs: number): boolean {
  return lastEpochMs <= 0 || Date.now() - lastEpochMs >= DAY_MS;
}

export function getAchievementProgress(profile: PlayerProfile, achId: string): number {
  const completedStages = Object.values(profile.stageProgress).filter((s) => s.completed).length;
  switch (achId) {
    case 'ach_guns_2':
    case 'ach_guns_5':
    case 'ach_guns_10':
      return profile.ownedWeaponIds.length;
    case 'ach_upg_first':
    case 'ach_upg_15':
    case 'ach_upg_50':
      return profile.totalUpgrades;
    case 'ach_kills_25':
    case 'ach_kills_150':
    case 'ach_kills_500':
      return profile.totalKills;
    case 'ach_stage_1':
      return profile.stageProgress['stage_1']?.completed ? 1 : 0;
    case 'ach_stage_4':
    case 'ach_stage_8':
      return completedStages;
    default:
      return 0;
  }
}

export function useGameStore() {
  const [profile, setProfile] = useState<PlayerProfile>(loadProfile);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
    } catch {
      // Ignore quota errors
    }
  }, [profile]);

  useEffect(() => {
    soundEngine.enabled = profile.settings.audioEnabled;
    soundEngine.volume = profile.settings.soundVolume;
    soundEngine.haptics = profile.settings.hapticsEnabled;
  }, [profile.settings]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);

  const claimDailyReward = useCallback(() => {
    setProfile((prev) => {
      if (!canClaimDailyReward(prev.lastDailyRewardEpochMs)) return prev;
      const nextDay = (prev.dailyRewardDay % 7) + 1;
      const reward = DAILY_REWARDS[nextDay - 1];
      soundEngine.pickup(reward.gems > 0);
      showToast(`Day ${nextDay} claimed: ${reward.title}`);
      return {
        ...prev,
        coins: prev.coins + reward.coins,
        gems: prev.gems + reward.gems,
        wheelSpins: prev.wheelSpins + reward.wheelSpins,
        dailyRewardDay: nextDay,
        lastDailyRewardEpochMs: Date.now(),
      };
    });
  }, [showToast]);

  const buyOrEquipWeapon = useCallback((weaponId: string) => {
    const w = WEAPON_CATALOG.find((x) => x.id === weaponId);
    if (!w) return;
    setProfile((prev) => {
      if (prev.ownedWeaponIds.includes(weaponId)) {
        soundEngine.uiClick();
        return { ...prev, selectedWeaponId: weaponId };
      }
      if (w.currency === 'COINS') {
        if (prev.coins < w.unlockCost) {
          showToast(`Need ${(w.unlockCost - prev.coins).toLocaleString()} more Coins`);
          return prev;
        }
        soundEngine.pickup(false);
        showToast(`Unlocked ${w.name}`);
        return {
          ...prev,
          coins: prev.coins - w.unlockCost,
          ownedWeaponIds: [...prev.ownedWeaponIds, weaponId],
          selectedWeaponId: weaponId,
          weaponLevels: {
            ...prev.weaponLevels,
            [weaponId]: prev.weaponLevels[weaponId] ?? createDefaultLevels(),
          },
        };
      } else {
        if (prev.gems < w.unlockCost) {
          showToast(`Need ${w.unlockCost - prev.gems} more Gems`);
          return prev;
        }
        soundEngine.pickup(true);
        showToast(`Unlocked ${w.name}`);
        return {
          ...prev,
          gems: prev.gems - w.unlockCost,
          ownedWeaponIds: [...prev.ownedWeaponIds, weaponId],
          selectedWeaponId: weaponId,
          weaponLevels: {
            ...prev.weaponLevels,
            [weaponId]: prev.weaponLevels[weaponId] ?? createDefaultLevels(),
          },
        };
      }
    });
  }, [showToast]);

  const upgradeWeaponStat = useCallback((weaponId: string, stat: keyof WeaponLevels) => {
    setProfile((prev) => {
      if (!prev.ownedWeaponIds.includes(weaponId)) return prev;
      const cur = prev.weaponLevels[weaponId] ?? createDefaultLevels();
      const lvl = cur[stat];
      if (lvl >= MAX_WEAPON_STAT_LEVEL) return prev;
      const cost = getWeaponUpgradeCost(weaponId, lvl);
      if (prev.coins < cost.coins || prev.gems < cost.gems) {
        showToast('Not enough currency for upgrade');
        return prev;
      }
      soundEngine.pickup(cost.gems > 0);
      return {
        ...prev,
        coins: prev.coins - cost.coins,
        gems: prev.gems - cost.gems,
        totalUpgrades: prev.totalUpgrades + 1,
        weaponLevels: {
          ...prev.weaponLevels,
          [weaponId]: { ...cur, [stat]: lvl + 1 },
        },
      };
    });
  }, [showToast]);

  const upgradePilotStat = useCallback((key: PlayerStatKey) => {
    const spec = PILOT_STATS.find((p) => p.key === key);
    if (!spec) return;
    setProfile((prev) => {
      const curLvl = prev.pilotStats[key] ?? 0;
      if (curLvl >= spec.maxLevel) return prev;
      const cost = getPilotUpgradeCost(key, curLvl);
      if (prev.coins < cost.coins || prev.gems < cost.gems) {
        showToast(cost.gems > 0 ? `Need ${cost.gems} Gems to unlock` : 'Not enough Coins');
        return prev;
      }
      soundEngine.pickup(cost.gems > 0);
      const isUnlockingDrive = key === 'OVERDRIVE_CORE' && curLvl === 0;
      if (isUnlockingDrive) {
        showToast('Drive Mode unlocked! Tap DRIVE in combat.');
      }
      return {
        ...prev,
        coins: prev.coins - cost.coins,
        gems: prev.gems - cost.gems,
        totalUpgrades: prev.totalUpgrades + 1,
        overdriveUnlocked: prev.overdriveUnlocked || key === 'OVERDRIVE_CORE',
        pilotStats: { ...prev.pilotStats, [key]: curLvl + 1 },
      };
    });
  }, [showToast]);

  const buyOrEquipPlayerSkin = useCallback((skinId: string) => {
    const skin = PLAYER_SKINS.find((s) => s.id === skinId);
    if (!skin) return;
    setProfile((prev) => {
      if (prev.ownedPlayerSkinIds.includes(skinId)) {
        soundEngine.uiClick();
        return { ...prev, selectedPlayerSkinId: skinId };
      }
      if (prev.coins < skin.coinCost || prev.gems < skin.gemCost) {
        showToast('Not enough currency for skin');
        return prev;
      }
      soundEngine.pickup(skin.gemCost > 0);
      showToast(`Equipped ${skin.name}`);
      return {
        ...prev,
        coins: prev.coins - skin.coinCost,
        gems: prev.gems - skin.gemCost,
        ownedPlayerSkinIds: [...prev.ownedPlayerSkinIds, skinId],
        selectedPlayerSkinId: skinId,
      };
    });
  }, [showToast]);

  const buyOrEquipGunFinish = useCallback((finishId: string) => {
    const finish = GUN_FINISHES.find((f) => f.id === finishId);
    if (!finish) return;
    setProfile((prev) => {
      if (prev.ownedGunFinishIds.includes(finishId)) {
        soundEngine.uiClick();
        return { ...prev, selectedGunFinishId: finishId };
      }
      if (prev.coins < finish.coinCost || prev.gems < finish.gemCost) {
        showToast('Not enough currency for finish');
        return prev;
      }
      soundEngine.pickup(finish.gemCost > 0);
      showToast(`Applied ${finish.name}`);
      return {
        ...prev,
        coins: prev.coins - finish.coinCost,
        gems: prev.gems - finish.gemCost,
        ownedGunFinishIds: [...prev.ownedGunFinishIds, finishId],
        selectedGunFinishId: finishId,
      };
    });
  }, [showToast]);

  const claimAchievement = useCallback((achId: string) => {
    const spec = ACHIEVEMENTS.find((a) => a.id === achId);
    if (!spec) return;
    setProfile((prev) => {
      if (prev.claimedAchievementIds.includes(achId)) return prev;
      if (getAchievementProgress(prev, achId) < spec.goal) return prev;
      soundEngine.pickup(true);
      showToast(`Medal claimed: +${spec.coinReward.toLocaleString()} C, +${spec.gemReward} G`);
      return {
        ...prev,
        coins: prev.coins + spec.coinReward,
        gems: prev.gems + spec.gemReward,
        claimedAchievementIds: [...prev.claimedAchievementIds, achId],
      };
    });
  }, [showToast]);

  const buyShopPack = useCallback((pack: ShopPack) => {
    setProfile((prev) => {
      if (pack.gemCost && prev.gems < pack.gemCost) {
        showToast(`Need ${pack.gemCost - prev.gems} more Gems`);
        return prev;
      }
      if (pack.coinCost && prev.coins < pack.coinCost) {
        showToast(`Need ${(pack.coinCost - prev.coins).toLocaleString()} more Coins`);
        return prev;
      }
      soundEngine.pickup(!!pack.gemsGranted);
      showToast(`Purchased ${pack.title}`);
      return {
        ...prev,
        coins: prev.coins - (pack.coinCost ?? 0) + (pack.coinsGranted ?? 0),
        gems: prev.gems - (pack.gemCost ?? 0) + (pack.gemsGranted ?? 0),
        wheelSpins: prev.wheelSpins + (pack.spinsGranted ?? 0),
      };
    });
  }, [showToast]);

  const spinWheel = useCallback(() => {
    let outcome = FORTUNE_WHEEL_OUTCOMES[FORTUNE_WHEEL_OUTCOMES.length - 1];
    let allowed = false;
    setProfile((prev) => {
      if (prev.wheelSpins <= 0) return prev;
      allowed = true;
      outcome = rollFortuneWheel();
      return {
        ...prev,
        wheelSpins: prev.wheelSpins - 1,
      };
    });
    return { allowed, outcome };
  }, []);

  const grantWheelReward = useCallback((outcome: typeof FORTUNE_WHEEL_OUTCOMES[number]) => {
    setProfile((prev) => ({
      ...prev,
      coins: prev.coins + outcome.coinsGranted,
      gems: prev.gems + outcome.gemsGranted,
      wheelSpins: prev.wheelSpins + outcome.spinsGranted,
    }));
    if (outcome.coinsGranted > 0 || outcome.gemsGranted > 0 || outcome.spinsGranted > 0) {
      soundEngine.pickup(outcome.gemsGranted > 0);
      showToast(`Won: ${outcome.title}`);
    } else {
      showToast('No prize — spin again!');
    }
  }, [showToast]);

  const applyCombatResult = useCallback((result: CombatResultSummary) => {
    setProfile((prev) => {
      const nextProgress = { ...prev.stageProgress };
      const existing = nextProgress[result.stageId] ?? {
        unlocked: true,
        completed: false,
        bestScore: 0,
        bestKills: 0,
        bestWave: 0,
      };
      nextProgress[result.stageId] = {
        unlocked: true,
        completed: existing.completed || result.victory,
        bestScore: Math.max(existing.bestScore, result.score),
        bestKills: Math.max(existing.bestKills, result.kills),
        bestWave: Math.max(existing.bestWave, result.waveReached),
      };
      if (result.victory) {
        const idx = STORY_STAGES.findIndex((s) => s.id === result.stageId);
        if (idx >= 0 && idx + 1 < STORY_STAGES.length) {
          const nextId = STORY_STAGES[idx + 1].id;
          nextProgress[nextId] = {
            ...(nextProgress[nextId] ?? { completed: false, bestScore: 0, bestKills: 0, bestWave: 0 }),
            unlocked: true,
          };
        }
      }
      return {
        ...prev,
        coins: prev.coins + result.coinsEarned,
        gems: prev.gems + result.gemsEarned,
        totalKills: prev.totalKills + result.kills,
        totalMatches: prev.totalMatches + 1,
        stageProgress: nextProgress,
      };
    });
  }, []);

  const updateSettings = useCallback((patch: Partial<PlayerProfile['settings']>) => {
    setProfile((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));
  }, []);

  const updateDisplayName = useCallback((name: string) => {
    const clean = name.trim().slice(0, 18);
    if (!clean) return;
    setProfile((prev) => ({ ...prev, displayName: clean }));
    showToast(`Callsign updated to ${clean}`);
  }, [showToast]);

  const saveCustomRoom = useCallback((room: CustomRoom) => {
    setProfile((prev) => {
      const idx = prev.customRooms.findIndex((r) => r.id === room.id);
      const next = [...prev.customRooms];
      if (idx >= 0) next[idx] = room;
      else next.unshift(room);
      return { ...prev, customRooms: next };
    });
    soundEngine.pickup(false);
    showToast(`Saved room "${room.name}"`);
  }, [showToast]);

  const deleteCustomRoom = useCallback((roomId: string) => {
    setProfile((prev) => ({
      ...prev,
      customRooms: prev.customRooms.filter((r) => r.id !== roomId),
    }));
  }, []);

  const resetProgress = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setProfile(createInitialProfile());
    showToast('Progress reset to defaults');
  }, [showToast]);

  const claimableAchievementsCount = ACHIEVEMENTS.filter(
    (a) => !profile.claimedAchievementIds.includes(a.id) && getAchievementProgress(profile, a.id) >= a.goal
  ).length;

  return {
    profile,
    toast,
    showToast,
    claimableAchievementsCount,
    claimDailyReward,
    buyOrEquipWeapon,
    upgradeWeaponStat,
    upgradePilotStat,
    buyOrEquipPlayerSkin,
    buyOrEquipGunFinish,
    claimAchievement,
    buyShopPack,
    spinWheel,
    grantWheelReward,
    applyCombatResult,
    updateSettings,
    updateDisplayName,
    saveCustomRoom,
    deleteCustomRoom,
    resetProgress,
  };
}
