import { ArenaObstacle, PlayerStatKey } from '../data/catalogs';

export type AppTab = 'MAIN_MENU' | 'ARMORY' | 'PILOT' | 'MISSIONS' | 'MEDALS';
export type AppOverlay =
  | null
  | 'SHOP'
  | 'WHEEL'
  | 'SETTINGS'
  | 'ROOM_EDITOR'
  | 'CUTSCENE';

export interface WeaponLevels {
  damage: number;
  fireRate: number;
  magSize: number;
  reload: number;
}

export interface StageProgressEntry {
  unlocked: boolean;
  completed: boolean;
  bestScore: number;
  bestKills: number;
  bestWave: number;
}

export interface CustomRoom {
  id: string;
  name: string;
  accentColor: string;
  obstacles: ArenaObstacle[];
  enemyDensity: number; // 1..3
}

export interface GameSettings {
  audioEnabled: boolean;
  soundVolume: number;
  hapticsEnabled: boolean;
  autoFireOnAim: boolean;
  fixedJoysticks: boolean;
  brightness: number;
}

export interface PlayerProfile {
  displayName: string;
  callsignTag: string;
  coins: number;
  gems: number;
  wheelSpins: number;
  selectedWeaponId: string;
  ownedWeaponIds: string[];
  weaponLevels: Record<string, WeaponLevels>;
  selectedPlayerSkinId: string;
  ownedPlayerSkinIds: string[];
  selectedGunFinishId: string;
  ownedGunFinishIds: string[];
  pilotStats: Record<PlayerStatKey, number>;
  overdriveUnlocked: boolean;
  stageProgress: Record<string, StageProgressEntry>;
  claimedAchievementIds: string[];
  totalKills: number;
  totalUpgrades: number;
  totalMatches: number;
  dailyRewardDay: number;
  lastDailyRewardEpochMs: number;
  customRooms: CustomRoom[];
  settings: GameSettings;
}

export interface CombatResultSummary {
  stageId: string;
  stageTitle: string;
  victory: boolean;
  score: number;
  kills: number;
  waveReached: number;
  totalWaves: number;
  elapsedSec: number;
  coinsEarned: number;
  gemsEarned: number;
  firstClearBonus: boolean;
}
