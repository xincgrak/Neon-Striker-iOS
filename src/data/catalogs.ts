export type EnemyKind =
  | 'SWARMER'
  | 'GRUNT'
  | 'RANGER'
  | 'SHIELD_BRUTE'
  | 'BOMBER'
  | 'APEX_BOSS';

export interface EnemySpec {
  kind: EnemyKind;
  displayName: string;
  baseHp: number;
  speed: number;
  radius: number;
  contactDamage: number;
  coinDrop: number;
  gemChance: number;
  color: string;
  shootsProjectiles: boolean;
}

export const ENEMY_SPECS: Record<EnemyKind, EnemySpec> = {
  SWARMER: {
    kind: 'SWARMER',
    displayName: 'Nano-Swarmer',
    baseHp: 32,
    speed: 165,
    radius: 15,
    contactDamage: 10,
    coinDrop: 10,
    gemChance: 0.03,
    color: '#FB7185',
    shootsProjectiles: false,
  },
  GRUNT: {
    kind: 'GRUNT',
    displayName: 'Striker Drone',
    baseHp: 65,
    speed: 112,
    radius: 20,
    contactDamage: 14,
    coinDrop: 18,
    gemChance: 0.06,
    color: '#F97316',
    shootsProjectiles: false,
  },
  RANGER: {
    kind: 'RANGER',
    displayName: 'Plasma Ranger',
    baseHp: 58,
    speed: 92,
    radius: 19,
    contactDamage: 12,
    coinDrop: 24,
    gemChance: 0.1,
    color: '#A855F7',
    shootsProjectiles: true,
  },
  SHIELD_BRUTE: {
    kind: 'SHIELD_BRUTE',
    displayName: 'Aegis Brute',
    baseHp: 165,
    speed: 76,
    radius: 27,
    contactDamage: 22,
    coinDrop: 36,
    gemChance: 0.16,
    color: '#38BDF8',
    shootsProjectiles: false,
  },
  BOMBER: {
    kind: 'BOMBER',
    displayName: 'Volatile Core',
    baseHp: 48,
    speed: 150,
    radius: 18,
    contactDamage: 30,
    coinDrop: 22,
    gemChance: 0.12,
    color: '#FACC15',
    shootsProjectiles: false,
  },
  APEX_BOSS: {
    kind: 'APEX_BOSS',
    displayName: 'Apex Warden',
    baseHp: 780,
    speed: 82,
    radius: 40,
    contactDamage: 28,
    coinDrop: 160,
    gemChance: 1.0,
    color: '#EF4444',
    shootsProjectiles: true,
  },
};

export interface ArenaObstacle {
  x: number;
  y: number;
  w: number;
  h: number;
  color?: string;
}

export interface StageWave {
  counts: Partial<Record<EnemyKind, number>>;
  spawnIntervalSec: number;
}

export interface StageSpec {
  id: string;
  number: number;
  act: number;
  title: string;
  subtitle: string;
  accentColor: string;
  arenaBg: string;
  gridColor: string;
  coinReward: number;
  gemReward: number;
  isChallenge: boolean;
  isEndless?: boolean;
  modifiers: string[];
  obstacles: ArenaObstacle[];
  waves: StageWave[];
}

const ARENA_W = 1200;
const ARENA_H = 820;
export const ARENA_WIDTH = ARENA_W;
export const ARENA_HEIGHT = ARENA_H;

function makePillarLayout(kind: 'open' | 'foundry' | 'corridor' | 'vault' | 'labyrinth' | 'ring'): ArenaObstacle[] {
  switch (kind) {
    case 'open':
      return [
        { x: 260, y: 220, w: 96, h: 48 },
        { x: 844, y: 220, w: 96, h: 48 },
        { x: 260, y: 552, w: 96, h: 48 },
        { x: 844, y: 552, w: 96, h: 48 },
      ];
    case 'foundry':
      return [
        { x: 520, y: 330, w: 160, h: 160 },
        { x: 210, y: 180, w: 72, h: 120 },
        { x: 918, y: 180, w: 72, h: 120 },
        { x: 210, y: 520, w: 72, h: 120 },
        { x: 918, y: 520, w: 72, h: 120 },
      ];
    case 'corridor':
      return [
        { x: 240, y: 270, w: 260, h: 42 },
        { x: 700, y: 270, w: 260, h: 42 },
        { x: 240, y: 508, w: 260, h: 42 },
        { x: 700, y: 508, w: 260, h: 42 },
      ];
    case 'vault':
      return [
        { x: 380, y: 220, w: 68, h: 140 },
        { x: 752, y: 220, w: 68, h: 140 },
        { x: 380, y: 460, w: 68, h: 140 },
        { x: 752, y: 460, w: 68, h: 140 },
        { x: 556, y: 380, w: 88, h: 60 },
      ];
    case 'labyrinth':
      return [
        { x: 220, y: 170, w: 60, h: 160 },
        { x: 430, y: 120, w: 120, h: 52 },
        { x: 650, y: 120, w: 120, h: 52 },
        { x: 920, y: 170, w: 60, h: 160 },
        { x: 220, y: 490, w: 60, h: 160 },
        { x: 920, y: 490, w: 60, h: 160 },
        { x: 430, y: 648, w: 120, h: 52 },
        { x: 650, y: 648, w: 120, h: 52 },
        { x: 550, y: 350, w: 100, h: 120 },
      ];
    case 'ring':
      return [
        { x: 340, y: 180, w: 110, h: 50 },
        { x: 750, y: 180, w: 110, h: 50 },
        { x: 340, y: 590, w: 110, h: 50 },
        { x: 750, y: 590, w: 110, h: 50 },
        { x: 180, y: 355, w: 54, h: 110 },
        { x: 966, y: 355, w: 54, h: 110 },
      ];
  }
}

export const STORY_STAGES: StageSpec[] = [
  {
    id: 'stage_1', number: 1, act: 1, title: 'Neon Courtyard',
    subtitle: 'Clear perimeter scout drones in open cover.',
    accentColor: '#22D3EE', arenaBg: '#090D16', gridColor: '#142038',
    coinReward: 180, gemReward: 2, isChallenge: false, modifiers: [],
    obstacles: makePillarLayout('open'),
    waves: [
      { counts: { SWARMER: 5, GRUNT: 2 }, spawnIntervalSec: 0.75 },
      { counts: { SWARMER: 6, GRUNT: 4 }, spawnIntervalSec: 0.65 },
      { counts: { SWARMER: 5, GRUNT: 3, RANGER: 2 }, spawnIntervalSec: 0.6 },
    ],
  },
  {
    id: 'stage_2', number: 2, act: 1, title: 'Foundry Core',
    subtitle: 'Rangers & Brutes defend central smelter pillars.',
    accentColor: '#F97316', arenaBg: '#0D0B12', gridColor: '#261A1E',
    coinReward: 260, gemReward: 2, isChallenge: false, modifiers: [],
    obstacles: makePillarLayout('foundry'),
    waves: [
      { counts: { GRUNT: 5, RANGER: 2 }, spawnIntervalSec: 0.7 },
      { counts: { SWARMER: 6, RANGER: 3, SHIELD_BRUTE: 1 }, spawnIntervalSec: 0.62 },
      { counts: { GRUNT: 5, RANGER: 4, SHIELD_BRUTE: 2 }, spawnIntervalSec: 0.56 },
    ],
  },
  {
    id: 'stage_3', number: 3, act: 1, title: 'Cryo Conduit',
    subtitle: 'Fast Volatile Cores rush through narrow corridors.',
    accentColor: '#38BDF8', arenaBg: '#07111C', gridColor: '#11273F',
    coinReward: 340, gemReward: 2, isChallenge: false, modifiers: [],
    obstacles: makePillarLayout('corridor'),
    waves: [
      { counts: { SWARMER: 8, BOMBER: 3 }, spawnIntervalSec: 0.58 },
      { counts: { GRUNT: 5, BOMBER: 4, RANGER: 3 }, spawnIntervalSec: 0.54 },
      { counts: { SWARMER: 8, BOMBER: 5, SHIELD_BRUTE: 2 }, spawnIntervalSec: 0.5 },
    ],
  },
  {
    id: 'stage_4', number: 4, act: 1, title: 'Reactor Vault',
    subtitle: 'Heavy armored squads & Warden guard the vault.',
    accentColor: '#A855F7', arenaBg: '#0B0917', gridColor: '#1E1638',
    coinReward: 480, gemReward: 3, isChallenge: false, modifiers: [],
    obstacles: makePillarLayout('vault'),
    waves: [
      { counts: { GRUNT: 6, SHIELD_BRUTE: 2, RANGER: 3 }, spawnIntervalSec: 0.6 },
      { counts: { SWARMER: 8, BOMBER: 4, SHIELD_BRUTE: 2 }, spawnIntervalSec: 0.52 },
      { counts: { APEX_BOSS: 1, GRUNT: 4, RANGER: 2 }, spawnIntervalSec: 0.65 },
    ],
  },
  {
    id: 'stage_5', number: 5, act: 2, title: 'Obsidian Spire',
    subtitle: 'Relentless elite waves. Master Boost & Stamina recovery.',
    accentColor: '#22D3EE', arenaBg: '#090D16', gridColor: '#18243C',
    coinReward: 620, gemReward: 3, isChallenge: false, modifiers: [],
    obstacles: makePillarLayout('ring'),
    waves: [
      { counts: { SWARMER: 10, RANGER: 4, BOMBER: 3 }, spawnIntervalSec: 0.5 },
      { counts: { GRUNT: 7, SHIELD_BRUTE: 3, RANGER: 4 }, spawnIntervalSec: 0.5 },
      { counts: { SWARMER: 10, BOMBER: 5, RANGER: 5 }, spawnIntervalSec: 0.46 },
      { counts: { APEX_BOSS: 1, SHIELD_BRUTE: 2, RANGER: 3 }, spawnIntervalSec: 0.58 },
    ],
  },
  {
    id: 'stage_6', number: 6, act: 2, title: 'Apex Citadel',
    subtitle: 'Twin Apex Wardens & elite escorts.',
    accentColor: '#EF4444', arenaBg: '#12090D', gridColor: '#2B141E',
    coinReward: 820, gemReward: 4, isChallenge: false, modifiers: [],
    obstacles: makePillarLayout('vault'),
    waves: [
      { counts: { GRUNT: 8, RANGER: 4, BOMBER: 4 }, spawnIntervalSec: 0.48 },
      { counts: { SHIELD_BRUTE: 4, RANGER: 5, SWARMER: 8 }, spawnIntervalSec: 0.46 },
      { counts: { APEX_BOSS: 2, RANGER: 4 }, spawnIntervalSec: 0.62 },
    ],
  },
  {
    id: 'stage_7', number: 7, act: 2, title: 'Laser Refinery',
    subtitle: 'High-speed Ranger crossfire across narrow lanes.',
    accentColor: '#F59E0B', arenaBg: '#100D08', gridColor: '#292012',
    coinReward: 960, gemReward: 4, isChallenge: false, modifiers: [],
    obstacles: makePillarLayout('corridor'),
    waves: [
      { counts: { RANGER: 7, SWARMER: 10 }, spawnIntervalSec: 0.48 },
      { counts: { RANGER: 8, SHIELD_BRUTE: 3, BOMBER: 4 }, spawnIntervalSec: 0.44 },
      { counts: { APEX_BOSS: 1, RANGER: 6, BOMBER: 4 }, spawnIntervalSec: 0.48 },
    ],
  },
  {
    id: 'stage_8', number: 8, act: 2, title: 'Mag-Rail Subway',
    subtitle: 'Subterranean convoy tunnel swarming with Brutes.',
    accentColor: '#38BDF8', arenaBg: '#081018', gridColor: '#132638',
    coinReward: 1120, gemReward: 4, isChallenge: false, modifiers: [],
    obstacles: makePillarLayout('corridor'),
    waves: [
      { counts: { SHIELD_BRUTE: 4, GRUNT: 8, BOMBER: 3 }, spawnIntervalSec: 0.5 },
      { counts: { SHIELD_BRUTE: 5, RANGER: 5, SWARMER: 10 }, spawnIntervalSec: 0.45 },
      { counts: { APEX_BOSS: 2, SHIELD_BRUTE: 3 }, spawnIntervalSec: 0.58 },
    ],
  },
  {
    id: 'stage_9', number: 9, act: 3, title: 'Skyline Elevator',
    subtitle: 'Zero-cover sprint up the orbital ascent shaft.',
    accentColor: '#10F4B2', arenaBg: '#071212', gridColor: '#122B2B',
    coinReward: 1320, gemReward: 5, isChallenge: false, modifiers: [],
    obstacles: [],
    waves: [
      { counts: { SWARMER: 14, BOMBER: 5 }, spawnIntervalSec: 0.4 },
      { counts: { RANGER: 8, GRUNT: 8, BOMBER: 5 }, spawnIntervalSec: 0.4 },
      { counts: { APEX_BOSS: 2, SWARMER: 12, RANGER: 4 }, spawnIntervalSec: 0.46 },
    ],
  },
  {
    id: 'stage_10', number: 10, act: 3, title: 'Quantum Labyrinth',
    subtitle: 'Dense pillars favor ricochet & splash weapons.',
    accentColor: '#A855F7', arenaBg: '#0C0918', gridColor: '#21183D',
    coinReward: 1600, gemReward: 6, isChallenge: false, modifiers: [],
    obstacles: makePillarLayout('labyrinth'),
    waves: [
      { counts: { GRUNT: 10, RANGER: 6, SHIELD_BRUTE: 3 }, spawnIntervalSec: 0.44 },
      { counts: { BOMBER: 8, SHIELD_BRUTE: 4, RANGER: 6 }, spawnIntervalSec: 0.42 },
      { counts: { APEX_BOSS: 2, SHIELD_BRUTE: 4, RANGER: 5 }, spawnIntervalSec: 0.48 },
    ],
  },
  {
    id: 'stage_11', number: 11, act: 4, title: 'Antimatter Gate',
    subtitle: 'Five-wave siege outside the Act IV Singularity Throne.',
    accentColor: '#F43F5E', arenaBg: '#120810', gridColor: '#2D1426',
    coinReward: 2100, gemReward: 8, isChallenge: false, modifiers: [],
    obstacles: makePillarLayout('ring'),
    waves: [
      { counts: { SWARMER: 12, RANGER: 6, BOMBER: 4 }, spawnIntervalSec: 0.42 },
      { counts: { SHIELD_BRUTE: 5, GRUNT: 10, RANGER: 5 }, spawnIntervalSec: 0.4 },
      { counts: { APEX_BOSS: 1, BOMBER: 6, RANGER: 6 }, spawnIntervalSec: 0.42 },
      { counts: { APEX_BOSS: 2, SHIELD_BRUTE: 4 }, spawnIntervalSec: 0.46 },
    ],
  },
  {
    id: 'stage_12', number: 12, act: 4, title: 'Singularity Throne',
    subtitle: 'Act IV boss showdown against core-linked Apex Wardens.',
    accentColor: '#F43F5E', arenaBg: '#0E0614', gridColor: '#2A1238',
    coinReward: 3200, gemReward: 15, isChallenge: false, modifiers: [],
    obstacles: makePillarLayout('vault'),
    waves: [
      { counts: { APEX_BOSS: 1, RANGER: 6, BOMBER: 5 }, spawnIntervalSec: 0.44 },
      { counts: { APEX_BOSS: 2, SHIELD_BRUTE: 5, SWARMER: 12 }, spawnIntervalSec: 0.4 },
      { counts: { APEX_BOSS: 3, RANGER: 6, SHIELD_BRUTE: 3 }, spawnIntervalSec: 0.46 },
    ],
  },
];

export const CHALLENGE_STAGES: StageSpec[] = [
  {
    id: 'challenge_blitz', number: 101, act: 9, title: 'Hyper-Fire Blitz',
    subtitle: 'Overclocked fire rate against fast swarming hordes.',
    accentColor: '#22D3EE', arenaBg: '#090D16', gridColor: '#13273E',
    coinReward: 650, gemReward: 5, isChallenge: true, modifiers: ['hyper_fire', 'swarm_surge'],
    obstacles: makePillarLayout('open'),
    waves: [
      { counts: { SWARMER: 16, BOMBER: 5 }, spawnIntervalSec: 0.34 },
      { counts: { SWARMER: 20, GRUNT: 8, RANGER: 5 }, spawnIntervalSec: 0.3 },
      { counts: { APEX_BOSS: 1, SWARMER: 18, BOMBER: 6 }, spawnIntervalSec: 0.34 },
    ],
  },
  {
    id: 'challenge_oneclip', number: 102, act: 9, title: 'Compact Mag Trial',
    subtitle: '35% smaller magazines. Reload discipline is everything.',
    accentColor: '#FBBF24', arenaBg: '#100D08', gridColor: '#292112',
    coinReward: 780, gemReward: 6, isChallenge: true, modifiers: ['tiny_mags'],
    obstacles: makePillarLayout('foundry'),
    waves: [
      { counts: { GRUNT: 8, RANGER: 5 }, spawnIntervalSec: 0.5 },
      { counts: { SHIELD_BRUTE: 4, RANGER: 6, BOMBER: 4 }, spawnIntervalSec: 0.45 },
      { counts: { APEX_BOSS: 1, SHIELD_BRUTE: 3, RANGER: 5 }, spawnIntervalSec: 0.48 },
    ],
  },
  {
    id: 'challenge_volatile', number: 103, act: 9, title: 'Volatile Gauntlet',
    subtitle: 'No medkit drops and every enemy explodes on defeat.',
    accentColor: '#EF4444', arenaBg: '#130909', gridColor: '#301616',
    coinReward: 950, gemReward: 8, isChallenge: true, modifiers: ['no_medkits', 'volatile_foes'],
    obstacles: makePillarLayout('ring'),
    waves: [
      { counts: { BOMBER: 8, SWARMER: 10 }, spawnIntervalSec: 0.44 },
      { counts: { BOMBER: 10, GRUNT: 8, RANGER: 5 }, spawnIntervalSec: 0.4 },
      { counts: { APEX_BOSS: 2, BOMBER: 8 }, spawnIntervalSec: 0.46 },
    ],
  },
  {
    id: 'challenge_endless', number: 104, act: 9, title: 'Genesis Endless Rift',
    subtitle: 'Infinite escalating waves. Extract anytime to keep rewards.',
    accentColor: '#10F4B2', arenaBg: '#071112', gridColor: '#12292D',
    coinReward: 500, gemReward: 5, isChallenge: true, isEndless: true, modifiers: [],
    obstacles: makePillarLayout('open'),
    waves: [
      { counts: { SWARMER: 8, GRUNT: 4 }, spawnIntervalSec: 0.55 },
    ],
  },
];

export const ALL_STAGES: StageSpec[] = [...STORY_STAGES, ...CHALLENGE_STAGES];

export function getStageById(id: string): StageSpec {
  return ALL_STAGES.find((s) => s.id === id) ?? STORY_STAGES[0];
}

// 13 Pilot Upgrade Stats (exact from PlayerStats.kt)
export type PlayerStatKey =
  | 'MAX_HEALTH'
  | 'MOVE_SPEED'
  | 'STAMINA_RECOVERY'
  | 'BOOST_POWER'
  | 'SHIELD_MAGNET'
  | 'OVERDRIVE_CORE'
  | 'NANO_REGEN'
  | 'CRIT_MODULES'
  | 'ARMOR_PLATING'
  | 'KINETIC_SURGE'
  | 'PHASE_EVASION'
  | 'SALVAGE_SCANNER'
  | 'COOLDOWN_MATRIX';

export interface PlayerStatSpec {
  key: PlayerStatKey;
  title: string;
  subtitle: string;
  unit: string;
  maxLevel: number;
  baseCoinCost: number;
  unlockGemCost?: number;
  accentColor: string;
}

export const PILOT_STATS: PlayerStatSpec[] = [
  { key: 'MAX_HEALTH', title: 'Bio-Armor Health', subtitle: 'Reinforces operative plating up to the 5,000 HP cap.', unit: 'HP', maxLevel: 15, baseCoinCost: 140, accentColor: '#22C55E' },
  { key: 'MOVE_SPEED', title: 'Kinetic Thrusters', subtitle: 'Increases base ground agility for strafing and kiting swarms.', unit: 'u/s', maxLevel: 15, baseCoinCost: 150, accentColor: '#22D3EE' },
  { key: 'STAMINA_RECOVERY', title: 'Stamina Core', subtitle: 'Accelerates stamina regeneration for rapid tactical Boosts.', unit: '/s', maxLevel: 15, baseCoinCost: 130, accentColor: '#38BDF8' },
  { key: 'BOOST_POWER', title: 'Boost Overdrive', subtitle: 'Increases Boost speed, duration, shockwave, and lowers cost.', unit: 'x', maxLevel: 15, baseCoinCost: 180, accentColor: '#38BDF8' },
  { key: 'SHIELD_MAGNET', title: 'Tactical Field & Magnet', subtitle: 'Extends coin/gem pickup radius and post-hit shield frames.', unit: 'u', maxLevel: 15, baseCoinCost: 120, accentColor: '#FBBF24' },
  { key: 'OVERDRIVE_CORE', title: 'Drive Mode (Overdrive Core)', subtitle: 'Unlock for 5 Gems to activate DRIVE (+45% speed, infinite mag & faster fire).', unit: 's', maxLevel: 10, baseCoinCost: 260, unlockGemCost: 5, accentColor: '#A855F7' },
  { key: 'NANO_REGEN', title: 'Nano-Repair Armor', subtitle: 'Continuously regenerates HP during combat and amplifies Medkits.', unit: 'HP/s', maxLevel: 15, baseCoinCost: 200, accentColor: '#22C55E' },
  { key: 'CRIT_MODULES', title: 'Optic Crit Targeting', subtitle: 'Unlocks & boosts critical hit chance and critical multiplier.', unit: '%', maxLevel: 15, baseCoinCost: 210, accentColor: '#F59E0B' },
  { key: 'ARMOR_PLATING', title: 'Reactive Plating', subtitle: 'Reduces incoming contact and projectile damage.', unit: '%', maxLevel: 12, baseCoinCost: 220, accentColor: '#93C5FD' },
  { key: 'KINETIC_SURGE', title: 'Kinetic Surge', subtitle: 'Boosts global weapon damage output across all equipped guns.', unit: '%', maxLevel: 15, baseCoinCost: 240, accentColor: '#EF4444' },
  { key: 'PHASE_EVASION', title: 'Phase Evasion', subtitle: 'Chance to phase through incoming enemy attacks unscathed.', unit: '%', maxLevel: 10, baseCoinCost: 260, accentColor: '#22D3EE' },
  { key: 'SALVAGE_SCANNER', title: 'Salvage Scanner', subtitle: 'Increases coin and gem drop yield from defeated enemies.', unit: '%', maxLevel: 12, baseCoinCost: 190, accentColor: '#10F4B2' },
  { key: 'COOLDOWN_MATRIX', title: 'Cooldown Matrix', subtitle: 'Reduces Overdrive cooldown and accelerates reload recovery.', unit: '%', maxLevel: 12, baseCoinCost: 230, accentColor: '#A855F7' },
];

// 7-Day Daily Rewards (exact from ShopModels.kt)
export interface DailyRewardSpec {
  day: number;
  title: string;
  coins: number;
  gems: number;
  wheelSpins: number;
}

export const DAILY_REWARDS: DailyRewardSpec[] = [
  { day: 1, title: '200 Coins', coins: 200, gems: 0, wheelSpins: 0 },
  { day: 2, title: '400 Coins', coins: 400, gems: 0, wheelSpins: 0 },
  { day: 3, title: '1,000 Coins', coins: 1000, gems: 0, wheelSpins: 0 },
  { day: 4, title: '2,000 Coins', coins: 2000, gems: 0, wheelSpins: 0 },
  { day: 5, title: '2,000 Coins + 10 Gems', coins: 2000, gems: 10, wheelSpins: 0 },
  { day: 6, title: '4,000 Coins + 20 Gems', coins: 4000, gems: 20, wheelSpins: 0 },
  { day: 7, title: '1 Wheel + 10,000 Coins + 10 Gems', coins: 10000, gems: 10, wheelSpins: 1 },
];

// 8 Fortune Wheel Outcomes (exact from FortuneWheelCatalog in ShopModels.kt)
export interface FortuneWheelOutcome {
  number: number;
  weightPermille: number;
  probabilityLabel: string;
  shortValueLabel: string;
  title: string;
  subtitle: string;
  spinsGranted: number;
  coinsGranted: number;
  gemsGranted: number;
  accentColor: string;
}

export const FORTUNE_WHEEL_OUTCOMES: FortuneWheelOutcome[] = [
  { number: 1, weightPermille: 55, probabilityLabel: '5.5%', shortValueLabel: '2W + 10G', title: '2 Wheel Spins + 10 Gems', subtitle: 'Jackpot supply drop', spinsGranted: 2, coinsGranted: 0, gemsGranted: 10, accentColor: '#93C5FD' },
  { number: 2, weightPermille: 72, probabilityLabel: '7.2%', shortValueLabel: '10K + 100G', title: '10,000 Gold Coins + 100 Gems', subtitle: 'High-yield tactical cache', spinsGranted: 0, coinsGranted: 10000, gemsGranted: 100, accentColor: '#A855F7' },
  { number: 3, weightPermille: 91, probabilityLabel: '9.1%', shortValueLabel: '5K + 50G', title: '5,000 Gold Coins + 50 Gems', subtitle: 'Heavy ordnance crate', spinsGranted: 0, coinsGranted: 5000, gemsGranted: 50, accentColor: '#10F4B2' },
  { number: 4, weightPermille: 105, probabilityLabel: '10.5%', shortValueLabel: '3K + 30G', title: '3,000 Gold Coins + 30 Gems', subtitle: 'Armory vanguard drop', spinsGranted: 0, coinsGranted: 3000, gemsGranted: 30, accentColor: '#22D3EE' },
  { number: 5, weightPermille: 127, probabilityLabel: '12.7%', shortValueLabel: '1K + 10G', title: '1,000 Gold Coins + 10 Gems', subtitle: 'Standard reserve drop', spinsGranted: 0, coinsGranted: 1000, gemsGranted: 10, accentColor: '#38BDF8' },
  { number: 6, weightPermille: 150, probabilityLabel: '15%', shortValueLabel: '1,000 C', title: '1,000 Gold Coins', subtitle: 'Tactical coin payout', spinsGranted: 0, coinsGranted: 1000, gemsGranted: 0, accentColor: '#FBBF24' },
  { number: 7, weightPermille: 180, probabilityLabel: '18%', shortValueLabel: '500 C', title: '500 Gold Coins', subtitle: 'Basic coin cache', spinsGranted: 0, coinsGranted: 500, gemsGranted: 0, accentColor: '#F59E0B' },
  { number: 8, weightPermille: 220, probabilityLabel: '22%', shortValueLabel: '0', title: 'No Prize', subtitle: 'Better luck next spin', spinsGranted: 0, coinsGranted: 0, gemsGranted: 0, accentColor: '#64748B' },
];

export function rollFortuneWheel(): FortuneWheelOutcome {
  const roll = Math.random() * 1000;
  let acc = 0;
  for (const outcome of FORTUNE_WHEEL_OUTCOMES) {
    acc += outcome.weightPermille;
    if (roll < acc) return outcome;
  }
  return FORTUNE_WHEEL_OUTCOMES[FORTUNE_WHEEL_OUTCOMES.length - 1];
}

// Player Skins (exact from SkinCatalog.kt)
export interface PlayerSkinSpec {
  id: string;
  name: string;
  primaryColor: string;
  secondaryColor: string;
  coinCost: number;
  gemCost: number;
}

export const PLAYER_SKINS: PlayerSkinSpec[] = [
  { id: 'default_cyan', name: 'Vanguard Cyan', primaryColor: '#22D3EE', secondaryColor: '#0E7490', coinCost: 0, gemCost: 0 },
  { id: 'cobalt_delta', name: 'Cobalt Interceptor', primaryColor: '#3B82F6', secondaryColor: '#1E3A8A', coinCost: 850, gemCost: 0 },
  { id: 'crimson_reaper', name: 'Crimson Reaper', primaryColor: '#EF4444', secondaryColor: '#7F1D1D', coinCost: 1600, gemCost: 0 },
  { id: 'auric_titan', name: 'Auric Titan', primaryColor: '#FBBF24', secondaryColor: '#78350F', coinCost: 0, gemCost: 18 },
  { id: 'phantom_hex', name: 'Phantom Hex', primaryColor: '#A855F7', secondaryColor: '#581C87', coinCost: 0, gemCost: 28 },
  { id: 'genesis_prism', name: 'Genesis Prism', primaryColor: '#10F4B2', secondaryColor: '#064E3B', coinCost: 0, gemCost: 45 },
];

export interface GunFinishSpec {
  id: string;
  name: string;
  tint: string;
  coinCost: number;
  gemCost: number;
}

export const GUN_FINISHES: GunFinishSpec[] = [
  { id: 'factory_steel', name: 'Factory Alloy', tint: '#94A3B8', coinCost: 0, gemCost: 0 },
  { id: 'obsidian_carbon', name: 'Obsidian Carbon', tint: '#334155', coinCost: 450, gemCost: 0 },
  { id: 'arctic_cryo', name: 'Arctic Cryo', tint: '#38BDF8', coinCost: 900, gemCost: 0 },
  { id: 'solar_gilded', name: 'Solar Gilded', tint: '#FBBF24', coinCost: 0, gemCost: 12 },
  { id: 'crimson_forge', name: 'Crimson Forge', tint: '#EF4444', coinCost: 0, gemCost: 18 },
  { id: 'hypernova_prism', name: 'Hypernova Prism', tint: '#A855F7', coinCost: 0, gemCost: 30 },
];

// Achievements / Medals
export interface AchievementSpec {
  id: string;
  title: string;
  subtitle: string;
  category: 'ARSENAL' | 'UPGRADES' | 'COMBAT' | 'STAGES';
  goal: number;
  coinReward: number;
  gemReward: number;
}

export const ACHIEVEMENTS: AchievementSpec[] = [
  { id: 'ach_guns_2', title: 'Dual Armory', subtitle: 'Own 2 weapons in your Armory.', category: 'ARSENAL', goal: 2, coinReward: 250, gemReward: 2 },
  { id: 'ach_guns_5', title: 'Field Collector', subtitle: 'Own 5 weapons in your Armory.', category: 'ARSENAL', goal: 5, coinReward: 600, gemReward: 5 },
  { id: 'ach_guns_10', title: 'Ordnance Master', subtitle: 'Own 10 weapons in your Armory.', category: 'ARSENAL', goal: 10, coinReward: 1500, gemReward: 12 },
  { id: 'ach_upg_first', title: 'First Tuning', subtitle: 'Perform your first weapon or pilot upgrade.', category: 'UPGRADES', goal: 1, coinReward: 150, gemReward: 1 },
  { id: 'ach_upg_15', title: 'Tactical Engineer', subtitle: 'Complete 15 total upgrades.', category: 'UPGRADES', goal: 15, coinReward: 700, gemReward: 6 },
  { id: 'ach_upg_50', title: 'Apex Mechanic', subtitle: 'Complete 50 total upgrades.', category: 'UPGRADES', goal: 50, coinReward: 2200, gemReward: 18 },
  { id: 'ach_kills_25', title: 'First Sweep', subtitle: 'Defeat 25 hostile drones.', category: 'COMBAT', goal: 25, coinReward: 300, gemReward: 2 },
  { id: 'ach_kills_150', title: 'Sector Breaker', subtitle: 'Defeat 150 hostile drones.', category: 'COMBAT', goal: 150, coinReward: 950, gemReward: 8 },
  { id: 'ach_kills_500', title: 'Phantom Striker', subtitle: 'Defeat 500 hostile drones.', category: 'COMBAT', goal: 500, coinReward: 2500, gemReward: 20 },
  { id: 'ach_stage_1', title: 'Perimeter Cleared', subtitle: 'Complete Stage 1: Neon Courtyard.', category: 'STAGES', goal: 1, coinReward: 200, gemReward: 2 },
  { id: 'ach_stage_4', title: 'Vault Guardian', subtitle: 'Complete 4 story stages.', category: 'STAGES', goal: 4, coinReward: 800, gemReward: 8 },
  { id: 'ach_stage_8', title: 'Citadel Victor', subtitle: 'Complete 8 story stages.', category: 'STAGES', goal: 8, coinReward: 2000, gemReward: 16 },
];

export interface ShopPack {
  id: string;
  category: 'COINS' | 'GEMS' | 'WHEEL';
  title: string;
  subtitle: string;
  coinsGranted?: number;
  gemsGranted?: number;
  spinsGranted?: number;
  gemCost?: number;
  coinCost?: number;
  accentColor: string;
}

export const SHOP_PACKS: ShopPack[] = [
  { id: 'pack_c_1', category: 'COINS', title: '1,200 Gold Coins', subtitle: 'Convert 5 Gems for quick gun upgrades.', coinsGranted: 1200, gemCost: 5, accentColor: '#FBBF24' },
  { id: 'pack_c_2', category: 'COINS', title: '3,500 Gold Coins', subtitle: 'Convert 12 Gems for mid-tier arsenal unlocks.', coinsGranted: 3500, gemCost: 12, accentColor: '#F59E0B' },
  { id: 'pack_c_3', category: 'COINS', title: '10,000 Gold Coins', subtitle: 'Convert 30 Gems for high-tier weapon tuning.', coinsGranted: 10000, gemCost: 30, accentColor: '#FBBF24' },
  { id: 'pack_g_1', category: 'GEMS', title: '5 Bonus Gems', subtitle: 'Exchange 900 Coins for tactical Gems.', gemsGranted: 5, coinCost: 900, accentColor: '#10F4B2' },
  { id: 'pack_g_2', category: 'GEMS', title: '15 Bonus Gems', subtitle: 'Exchange 2,400 Coins for a Gem reserve.', gemsGranted: 15, coinCost: 2400, accentColor: '#10F4B2' },
  { id: 'pack_w_1', category: 'WHEEL', title: '1 Fortune Wheel Spin', subtitle: 'Exchange 600 Coins for a spin.', spinsGranted: 1, coinCost: 600, accentColor: '#A855F7' },
  { id: 'pack_w_2', category: 'WHEEL', title: '3 Fortune Wheel Spins', subtitle: 'Exchange 10 Gems for 3 wheel spins.', spinsGranted: 3, gemCost: 10, accentColor: '#A855F7' },
];

export const STORY_FILMS = [
  {
    id: 'film_1',
    title: 'Breach at Neon Courtyard',
    subtitle: 'Act I · Orbital Drop Briefing',
    image: '/src/assets/images/cutscene_breach.jpg',
    lines: [
      'Command: Perimeter sensors have gone dark across Sector 01.',
      'Striker: Dropping into the Courtyard with MK-II Pulse hot.',
      'Command: Clear the Nano-Swarmer scouts and secure the Foundry relay.',
    ],
  },
  {
    id: 'film_2',
    title: 'Orbital Ascent',
    subtitle: 'Act III · Command Ring Approach',
    image: '/src/assets/images/cutscene_orbital.jpg',
    lines: [
      'Command: Apex Wardens are channeling power from the Orbital Ring.',
      'Striker: Thrusters locked. Going straight up the Skyline Elevator.',
      'Command: Use Boost shockwaves to break their shield formations.',
    ],
  },
  {
    id: 'film_3',
    title: 'Vault Heist Protocol',
    subtitle: 'Bonus Operation · High-Yield Cache',
    image: '/src/assets/images/event_heist.jpg',
    lines: [
      'Intel: A sealed Gem reserve was detected inside the lower corridor.',
      'Striker: Watch the Volatile Cores—one wrong blast seals the gate.',
      'Command: Extract with every Coin and Gem you can carry.',
    ],
  },
];

export const LOADING_TIPS = [
  'Drag anywhere on the left side to move, and anywhere on the right side to aim & fire.',
  'BOOST triggers a tactical dash shockwave that damages nearby Nano-Swarmers.',
  'Unlock Drive Mode in the Pilot tab for 5 Gems to gain +45% speed and infinite magazines.',
  'Upgrade individual weapon Damage, Fire Rate, Mag Size, and Reload Speed in the Armory.',
  'Ricochet and explosive weapons excel inside dense labyrinth cover.',
  'On iPhone/iPad: tap Share → Add to Home Screen in Safari for full-screen standalone play.',
];
