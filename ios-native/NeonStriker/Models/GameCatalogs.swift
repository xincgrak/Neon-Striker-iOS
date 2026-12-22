import SwiftUI

enum EnemyKind: String, Codable, CaseIterable {
    case SWARMER, GRUNT, RANGER, SHIELD_BRUTE, BOMBER, APEX_BOSS

    var displayName: String {
        switch self {
        case .SWARMER: return "Nano-Swarmer"
        case .GRUNT: return "Striker Drone"
        case .RANGER: return "Plasma Ranger"
        case .SHIELD_BRUTE: return "Aegis Brute"
        case .BOMBER: return "Volatile Core"
        case .APEX_BOSS: return "Apex Warden"
        }
    }

    var baseHp: Double {
        switch self {
        case .SWARMER: return 32
        case .GRUNT: return 65
        case .RANGER: return 58
        case .SHIELD_BRUTE: return 165
        case .BOMBER: return 48
        case .APEX_BOSS: return 780
        }
    }

    var speed: Double {
        switch self {
        case .SWARMER: return 165
        case .GRUNT: return 112
        case .RANGER: return 92
        case .SHIELD_BRUTE: return 76
        case .BOMBER: return 150
        case .APEX_BOSS: return 82
        }
    }

    var radius: Double {
        switch self {
        case .SWARMER: return 15
        case .GRUNT: return 20
        case .RANGER: return 19
        case .SHIELD_BRUTE: return 27
        case .BOMBER: return 18
        case .APEX_BOSS: return 40
        }
    }

    var contactDamage: Double {
        switch self {
        case .SWARMER: return 10
        case .GRUNT: return 14
        case .RANGER: return 12
        case .SHIELD_BRUTE: return 22
        case .BOMBER: return 30
        case .APEX_BOSS: return 28
        }
    }

    var coinDrop: Int {
        switch self {
        case .SWARMER: return 10
        case .GRUNT: return 18
        case .RANGER: return 24
        case .SHIELD_BRUTE: return 36
        case .BOMBER: return 22
        case .APEX_BOSS: return 160
        }
    }

    var gemChance: Double {
        switch self {
        case .SWARMER: return 0.03
        case .GRUNT: return 0.06
        case .RANGER: return 0.10
        case .SHIELD_BRUTE: return 0.16
        case .BOMBER: return 0.12
        case .APEX_BOSS: return 1.0
        }
    }

    var color: Color {
        switch self {
        case .SWARMER: return Color(hex: "#FB7185")
        case .GRUNT: return Color(hex: "#F97316")
        case .RANGER: return Color(hex: "#A855F7")
        case .SHIELD_BRUTE: return Color(hex: "#38BDF8")
        case .BOMBER: return Color(hex: "#FACC15")
        case .APEX_BOSS: return Color(hex: "#EF4444")
        }
    }

    var shootsProjectiles: Bool {
        self == .RANGER || self == .APEX_BOSS
    }
}

struct ArenaObstacle: Codable, Identifiable, Hashable {
    var id = UUID().uuidString
    var x: Double
    var y: Double
    var w: Double
    var h: Double
}

struct StageWave: Hashable {
    let counts: [EnemyKind: Int]
    let spawnIntervalSec: Double
}

struct StageSpec: Identifiable, Hashable {
    let id: String
    let number: Int
    let act: Int
    let title: String
    let subtitle: String
    let accentHex: String
    let arenaBgHex: String
    let gridHex: String
    let coinReward: Int
    let gemReward: Int
    let isChallenge: Bool
    var isEndless: Bool = false
    let modifiers: [String]
    let obstacles: [ArenaObstacle]
    let waves: [StageWave]

    var accentColor: Color { Color(hex: accentHex) }
    var arenaBg: Color { Color(hex: arenaBgHex) }
    var gridColor: Color { Color(hex: gridHex) }
}

enum ArenaLayout {
    static let width: Double = 1200
    static let height: Double = 820

    static func pillars(_ kind: String) -> [ArenaObstacle] {
        switch kind {
        case "open":
            return [
                ArenaObstacle(x: 260, y: 220, w: 96, h: 48),
                ArenaObstacle(x: 844, y: 220, w: 96, h: 48),
                ArenaObstacle(x: 260, y: 552, w: 96, h: 48),
                ArenaObstacle(x: 844, y: 552, w: 96, h: 48),
            ]
        case "foundry":
            return [
                ArenaObstacle(x: 520, y: 330, w: 160, h: 160),
                ArenaObstacle(x: 210, y: 180, w: 72, h: 120),
                ArenaObstacle(x: 918, y: 180, w: 72, h: 120),
                ArenaObstacle(x: 210, y: 520, w: 72, h: 120),
                ArenaObstacle(x: 918, y: 520, w: 72, h: 120),
            ]
        case "corridor":
            return [
                ArenaObstacle(x: 240, y: 270, w: 260, h: 42),
                ArenaObstacle(x: 700, y: 270, w: 260, h: 42),
                ArenaObstacle(x: 240, y: 508, w: 260, h: 42),
                ArenaObstacle(x: 700, y: 508, w: 260, h: 42),
            ]
        case "vault":
            return [
                ArenaObstacle(x: 380, y: 220, w: 68, h: 140),
                ArenaObstacle(x: 752, y: 220, w: 68, h: 140),
                ArenaObstacle(x: 380, y: 460, w: 68, h: 140),
                ArenaObstacle(x: 752, y: 460, w: 68, h: 140),
                ArenaObstacle(x: 556, y: 380, w: 88, h: 60),
            ]
        case "labyrinth":
            return [
                ArenaObstacle(x: 220, y: 170, w: 60, h: 160),
                ArenaObstacle(x: 430, y: 120, w: 120, h: 52),
                ArenaObstacle(x: 650, y: 120, w: 120, h: 52),
                ArenaObstacle(x: 920, y: 170, w: 60, h: 160),
                ArenaObstacle(x: 220, y: 490, w: 60, h: 160),
                ArenaObstacle(x: 920, y: 490, w: 60, h: 160),
                ArenaObstacle(x: 430, y: 648, w: 120, h: 52),
                ArenaObstacle(x: 650, y: 648, w: 120, h: 52),
                ArenaObstacle(x: 550, y: 350, w: 100, h: 120),
            ]
        case "ring":
            return [
                ArenaObstacle(x: 340, y: 180, w: 110, h: 50),
                ArenaObstacle(x: 750, y: 180, w: 110, h: 50),
                ArenaObstacle(x: 340, y: 590, w: 110, h: 50),
                ArenaObstacle(x: 750, y: 590, w: 110, h: 50),
                ArenaObstacle(x: 180, y: 355, w: 54, h: 110),
                ArenaObstacle(x: 966, y: 355, w: 54, h: 110),
            ]
        default:
            return []
        }
    }
}

enum StageCatalog {
    static let story: [StageSpec] = [
        StageSpec(id: "stage_1", number: 1, act: 1, title: "Neon Courtyard", subtitle: "Clear perimeter scout drones in open cover.", accentHex: "#22D3EE", arenaBgHex: "#090D16", gridHex: "#142038", coinReward: 180, gemReward: 2, isChallenge: false, modifiers: [], obstacles: ArenaLayout.pillars("open"), waves: [
            StageWave(counts: [.SWARMER: 5, .GRUNT: 2], spawnIntervalSec: 0.75),
            StageWave(counts: [.SWARMER: 6, .GRUNT: 4], spawnIntervalSec: 0.65),
            StageWave(counts: [.SWARMER: 5, .GRUNT: 3, .RANGER: 2], spawnIntervalSec: 0.60),
        ]),
        StageSpec(id: "stage_2", number: 2, act: 1, title: "Foundry Core", subtitle: "Rangers & Brutes defend central smelter pillars.", accentHex: "#F97316", arenaBgHex: "#0D0B12", gridHex: "#261A1E", coinReward: 260, gemReward: 2, isChallenge: false, modifiers: [], obstacles: ArenaLayout.pillars("foundry"), waves: [
            StageWave(counts: [.GRUNT: 5, .RANGER: 2], spawnIntervalSec: 0.70),
            StageWave(counts: [.SWARMER: 6, .RANGER: 3, .SHIELD_BRUTE: 1], spawnIntervalSec: 0.62),
            StageWave(counts: [.GRUNT: 5, .RANGER: 4, .SHIELD_BRUTE: 2], spawnIntervalSec: 0.56),
        ]),
        StageSpec(id: "stage_3", number: 3, act: 1, title: "Cryo Conduit", subtitle: "Fast Volatile Cores rush narrow corridors.", accentHex: "#38BDF8", arenaBgHex: "#07111C", gridHex: "#11273F", coinReward: 340, gemReward: 2, isChallenge: false, modifiers: [], obstacles: ArenaLayout.pillars("corridor"), waves: [
            StageWave(counts: [.SWARMER: 8, .BOMBER: 3], spawnIntervalSec: 0.58),
            StageWave(counts: [.GRUNT: 5, .BOMBER: 4, .RANGER: 3], spawnIntervalSec: 0.54),
            StageWave(counts: [.SWARMER: 8, .BOMBER: 5, .SHIELD_BRUTE: 2], spawnIntervalSec: 0.50),
        ]),
        StageSpec(id: "stage_4", number: 4, act: 1, title: "Reactor Vault", subtitle: "Heavy armored squads & Warden guard the vault.", accentHex: "#A855F7", arenaBgHex: "#0B0917", gridHex: "#1E1638", coinReward: 480, gemReward: 3, isChallenge: false, modifiers: [], obstacles: ArenaLayout.pillars("vault"), waves: [
            StageWave(counts: [.GRUNT: 6, .SHIELD_BRUTE: 2, .RANGER: 3], spawnIntervalSec: 0.60),
            StageWave(counts: [.SWARMER: 8, .BOMBER: 4, .SHIELD_BRUTE: 2], spawnIntervalSec: 0.52),
            StageWave(counts: [.APEX_BOSS: 1, .GRUNT: 4, .RANGER: 2], spawnIntervalSec: 0.65),
        ]),
        StageSpec(id: "stage_5", number: 5, act: 2, title: "Obsidian Spire", subtitle: "Relentless elite waves. Master Boost recovery.", accentHex: "#22D3EE", arenaBgHex: "#090D16", gridHex: "#18243C", coinReward: 620, gemReward: 3, isChallenge: false, modifiers: [], obstacles: ArenaLayout.pillars("ring"), waves: [
            StageWave(counts: [.SWARMER: 10, .RANGER: 4, .BOMBER: 3], spawnIntervalSec: 0.50),
            StageWave(counts: [.GRUNT: 7, .SHIELD_BRUTE: 3, .RANGER: 4], spawnIntervalSec: 0.50),
            StageWave(counts: [.APEX_BOSS: 1, .SHIELD_BRUTE: 2, .RANGER: 3], spawnIntervalSec: 0.58),
        ]),
        StageSpec(id: "stage_6", number: 6, act: 2, title: "Apex Citadel", subtitle: "Twin Apex Wardens & elite escorts.", accentHex: "#EF4444", arenaBgHex: "#12090D", gridHex: "#2B141E", coinReward: 820, gemReward: 4, isChallenge: false, modifiers: [], obstacles: ArenaLayout.pillars("vault"), waves: [
            StageWave(counts: [.GRUNT: 8, .RANGER: 4, .BOMBER: 4], spawnIntervalSec: 0.48),
            StageWave(counts: [.SHIELD_BRUTE: 4, .RANGER: 5, .SWARMER: 8], spawnIntervalSec: 0.46),
            StageWave(counts: [.APEX_BOSS: 2, .RANGER: 4], spawnIntervalSec: 0.62),
        ]),
        StageSpec(id: "stage_7", number: 7, act: 2, title: "Laser Refinery", subtitle: "High-speed Ranger crossfire across narrow lanes.", accentHex: "#F59E0B", arenaBgHex: "#100D08", gridHex: "#292012", coinReward: 960, gemReward: 4, isChallenge: false, modifiers: [], obstacles: ArenaLayout.pillars("corridor"), waves: [
            StageWave(counts: [.RANGER: 7, .SWARMER: 10], spawnIntervalSec: 0.48),
            StageWave(counts: [.RANGER: 8, .SHIELD_BRUTE: 3, .BOMBER: 4], spawnIntervalSec: 0.44),
            StageWave(counts: [.APEX_BOSS: 1, .RANGER: 6, .BOMBER: 4], spawnIntervalSec: 0.48),
        ]),
        StageSpec(id: "stage_8", number: 8, act: 2, title: "Mag-Rail Subway", subtitle: "Subterranean convoy tunnel swarming with Brutes.", accentHex: "#38BDF8", arenaBgHex: "#081018", gridHex: "#132638", coinReward: 1120, gemReward: 4, isChallenge: false, modifiers: [], obstacles: ArenaLayout.pillars("corridor"), waves: [
            StageWave(counts: [.SHIELD_BRUTE: 4, .GRUNT: 8, .BOMBER: 3], spawnIntervalSec: 0.50),
            StageWave(counts: [.SHIELD_BRUTE: 5, .RANGER: 5, .SWARMER: 10], spawnIntervalSec: 0.45),
            StageWave(counts: [.APEX_BOSS: 2, .SHIELD_BRUTE: 3], spawnIntervalSec: 0.58),
        ]),
        StageSpec(id: "stage_9", number: 9, act: 3, title: "Skyline Elevator", subtitle: "Zero-cover sprint up the orbital ascent shaft.", accentHex: "#10F4B2", arenaBgHex: "#071212", gridHex: "#122B2B", coinReward: 1320, gemReward: 5, isChallenge: false, modifiers: [], obstacles: [], waves: [
            StageWave(counts: [.SWARMER: 14, .BOMBER: 5], spawnIntervalSec: 0.40),
            StageWave(counts: [.RANGER: 8, .GRUNT: 8, .BOMBER: 5], spawnIntervalSec: 0.40),
            StageWave(counts: [.APEX_BOSS: 2, .SWARMER: 12, .RANGER: 4], spawnIntervalSec: 0.46),
        ]),
        StageSpec(id: "stage_10", number: 10, act: 3, title: "Quantum Labyrinth", subtitle: "Dense pillars favor ricochet & splash weapons.", accentHex: "#A855F7", arenaBgHex: "#0C0918", gridHex: "#21183D", coinReward: 1600, gemReward: 6, isChallenge: false, modifiers: [], obstacles: ArenaLayout.pillars("labyrinth"), waves: [
            StageWave(counts: [.GRUNT: 10, .RANGER: 6, .SHIELD_BRUTE: 3], spawnIntervalSec: 0.44),
            StageWave(counts: [.BOMBER: 8, .SHIELD_BRUTE: 4, .RANGER: 6], spawnIntervalSec: 0.42),
            StageWave(counts: [.APEX_BOSS: 2, .SHIELD_BRUTE: 4, .RANGER: 5], spawnIntervalSec: 0.48),
        ]),
        StageSpec(id: "stage_11", number: 11, act: 4, title: "Antimatter Gate", subtitle: "Siege outside the Act IV Singularity Throne.", accentHex: "#F43F5E", arenaBgHex: "#120810", gridHex: "#2D1426", coinReward: 2100, gemReward: 8, isChallenge: false, modifiers: [], obstacles: ArenaLayout.pillars("ring"), waves: [
            StageWave(counts: [.SWARMER: 12, .RANGER: 6, .BOMBER: 4], spawnIntervalSec: 0.42),
            StageWave(counts: [.SHIELD_BRUTE: 5, .GRUNT: 10, .RANGER: 5], spawnIntervalSec: 0.40),
            StageWave(counts: [.APEX_BOSS: 2, .SHIELD_BRUTE: 4], spawnIntervalSec: 0.46),
        ]),
        StageSpec(id: "stage_12", number: 12, act: 4, title: "Singularity Throne", subtitle: "Act IV boss showdown against Apex Wardens.", accentHex: "#F43F5E", arenaBgHex: "#0E0614", gridHex: "#2A1238", coinReward: 3200, gemReward: 15, isChallenge: false, modifiers: [], obstacles: ArenaLayout.pillars("vault"), waves: [
            StageWave(counts: [.APEX_BOSS: 1, .RANGER: 6, .BOMBER: 5], spawnIntervalSec: 0.44),
            StageWave(counts: [.APEX_BOSS: 2, .SHIELD_BRUTE: 5, .SWARMER: 12], spawnIntervalSec: 0.40),
            StageWave(counts: [.APEX_BOSS: 3, .RANGER: 6, .SHIELD_BRUTE: 3], spawnIntervalSec: 0.46),
        ]),
    ]

    static let challenges: [StageSpec] = [
        StageSpec(id: "challenge_blitz", number: 101, act: 9, title: "Hyper-Fire Blitz", subtitle: "Overclocked fire rate against fast hordes.", accentHex: "#22D3EE", arenaBgHex: "#090D16", gridHex: "#13273E", coinReward: 650, gemReward: 5, isChallenge: true, modifiers: ["hyper_fire", "swarm_surge"], obstacles: ArenaLayout.pillars("open"), waves: [
            StageWave(counts: [.SWARMER: 16, .BOMBER: 5], spawnIntervalSec: 0.34),
            StageWave(counts: [.APEX_BOSS: 1, .SWARMER: 18, .BOMBER: 6], spawnIntervalSec: 0.34),
        ]),
        StageSpec(id: "challenge_oneclip", number: 102, act: 9, title: "Compact Mag Trial", subtitle: "35% smaller magazines. Reload discipline wins.", accentHex: "#FBBF24", arenaBgHex: "#100D08", gridHex: "#292112", coinReward: 780, gemReward: 6, isChallenge: true, modifiers: ["tiny_mags"], obstacles: ArenaLayout.pillars("foundry"), waves: [
            StageWave(counts: [.GRUNT: 8, .RANGER: 5], spawnIntervalSec: 0.50),
            StageWave(counts: [.APEX_BOSS: 1, .SHIELD_BRUTE: 3, .RANGER: 5], spawnIntervalSec: 0.48),
        ]),
        StageSpec(id: "challenge_volatile", number: 103, act: 9, title: "Volatile Gauntlet", subtitle: "No medkits and every foe explodes on defeat.", accentHex: "#EF4444", arenaBgHex: "#130909", gridHex: "#301616", coinReward: 950, gemReward: 8, isChallenge: true, modifiers: ["no_medkits", "volatile_foes"], obstacles: ArenaLayout.pillars("ring"), waves: [
            StageWave(counts: [.BOMBER: 8, .SWARMER: 10], spawnIntervalSec: 0.44),
            StageWave(counts: [.APEX_BOSS: 2, .BOMBER: 8], spawnIntervalSec: 0.46),
        ]),
        StageSpec(id: "challenge_endless", number: 104, act: 9, title: "Genesis Endless Rift", subtitle: "Infinite waves. Extract anytime to keep loot.", accentHex: "#10F4B2", arenaBgHex: "#071112", gridHex: "#12292D", coinReward: 500, gemReward: 5, isChallenge: true, isEndless: true, modifiers: [], obstacles: ArenaLayout.pillars("open"), waves: [
            StageWave(counts: [.SWARMER: 8, .GRUNT: 4], spawnIntervalSec: 0.55),
        ]),
    ]
}

// Player Skins with exact Android PlayerShapeStyle
enum PlayerShapeStyle: String, Codable {
    case vanguardRing, deltaInterceptor, hexAegis, titanArmor, genesisPrism
}

struct PlayerSkinSpec: Identifiable {
    let id: String
    let name: String
    let primaryHex: String
    let secondaryHex: String
    let shapeStyle: PlayerShapeStyle
    let coinCost: Int
    let gemCost: Int
    var primaryColor: Color { Color(hex: primaryHex) }
    var secondaryColor: Color { Color(hex: secondaryHex) }
}

enum SkinCatalog {
    static let playerSkins: [PlayerSkinSpec] = [
        PlayerSkinSpec(id: "default_cyan", name: "Vanguard Cyan", primaryHex: "#22D3EE", secondaryHex: "#0E7490", shapeStyle: .vanguardRing, coinCost: 0, gemCost: 0),
        PlayerSkinSpec(id: "cobalt_delta", name: "Cobalt Interceptor", primaryHex: "#3B82F6", secondaryHex: "#1E3A8A", shapeStyle: .deltaInterceptor, coinCost: 850, gemCost: 0),
        PlayerSkinSpec(id: "crimson_reaper", name: "Crimson Reaper", primaryHex: "#EF4444", secondaryHex: "#7F1D1D", shapeStyle: .deltaInterceptor, coinCost: 1600, gemCost: 0),
        PlayerSkinSpec(id: "auric_titan", name: "Auric Titan", primaryHex: "#FBBF24", secondaryHex: "#78350F", shapeStyle: .titanArmor, coinCost: 0, gemCost: 18),
        PlayerSkinSpec(id: "phantom_hex", name: "Phantom Hex", primaryHex: "#A855F7", secondaryHex: "#581C87", shapeStyle: .hexAegis, coinCost: 0, gemCost: 28),
        PlayerSkinSpec(id: "genesis_prism", name: "Genesis Prism", primaryHex: "#10F4B2", secondaryHex: "#064E3B", shapeStyle: .genesisPrism, coinCost: 0, gemCost: 45),
    ]

    static let gunFinishes: [(id: String, name: String, hex: String, coinCost: Int, gemCost: Int)] = [
        ("factory_steel", "Factory Alloy", "#94A3B8", 0, 0),
        ("obsidian_carbon", "Obsidian Carbon", "#334155", 450, 0),
        ("arctic_cryo", "Arctic Cryo", "#38BDF8", 900, 0),
        ("solar_gilded", "Solar Gilded", "#FBBF24", 0, 12),
        ("crimson_forge", "Crimson Forge", "#EF4444", 0, 18),
        ("hypernova_prism", "Hypernova Prism", "#A855F7", 0, 30),
    ]

    static func playerSkin(_ id: String) -> PlayerSkinSpec {
        playerSkins.first(where: { $0.id == id }) ?? playerSkins[0]
    }
}

enum PlayerStatKey: String, CaseIterable, Codable, Identifiable {
    case MAX_HEALTH, MOVE_SPEED, STAMINA_RECOVERY, BOOST_POWER, SHIELD_MAGNET
    case OVERDRIVE_CORE, NANO_REGEN, CRIT_MODULES, ARMOR_PLATING, KINETIC_SURGE
    case PHASE_EVASION, SALVAGE_SCANNER, COOLDOWN_MATRIX
    var id: String { rawValue }

    var title: String {
        switch self {
        case .MAX_HEALTH: return "Bio-Armor Health"
        case .MOVE_SPEED: return "Kinetic Thrusters"
        case .STAMINA_RECOVERY: return "Stamina Core"
        case .BOOST_POWER: return "Boost Overdrive"
        case .SHIELD_MAGNET: return "Tactical Field & Magnet"
        case .OVERDRIVE_CORE: return "Drive Mode (Overdrive Core)"
        case .NANO_REGEN: return "Nano-Repair Armor"
        case .CRIT_MODULES: return "Optic Crit Targeting"
        case .ARMOR_PLATING: return "Reactive Plating"
        case .KINETIC_SURGE: return "Kinetic Surge"
        case .PHASE_EVASION: return "Phase Evasion"
        case .SALVAGE_SCANNER: return "Salvage Scanner"
        case .COOLDOWN_MATRIX: return "Cooldown Matrix"
        }
    }

    var subtitle: String {
        switch self {
        case .MAX_HEALTH: return "Reinforces operative plating up to 5,000 HP."
        case .MOVE_SPEED: return "Increases base agility for strafing and kiting."
        case .STAMINA_RECOVERY: return "Accelerates stamina regen for tactical Boosts."
        case .BOOST_POWER: return "Boosts dash speed, shockwave, and lowers cost."
        case .SHIELD_MAGNET: return "Extends coin & gem pickup magnet radius."
        case .OVERDRIVE_CORE: return "Unlock for 5 Gems: +45% speed & infinite mag."
        case .NANO_REGEN: return "Continuously regenerates HP during combat."
        case .CRIT_MODULES: return "Boosts critical chance & damage multiplier."
        case .ARMOR_PLATING: return "Reduces incoming contact & projectile damage."
        case .KINETIC_SURGE: return "Boosts global damage across all weapons."
        case .PHASE_EVASION: return "Chance to phase through incoming attacks."
        case .SALVAGE_SCANNER: return "Increases coin & gem drop yield."
        case .COOLDOWN_MATRIX: return "Reduces Drive cooldown & speeds reload."
        }
    }

    var maxLevel: Int {
        switch self {
        case .OVERDRIVE_CORE, .PHASE_EVASION: return 10
        case .ARMOR_PLATING, .SALVAGE_SCANNER, .COOLDOWN_MATRIX: return 12
        default: return 15
        }
    }

    var baseCoinCost: Int {
        switch self {
        case .MAX_HEALTH: return 140
        case .MOVE_SPEED: return 150
        case .STAMINA_RECOVERY: return 130
        case .BOOST_POWER: return 180
        case .SHIELD_MAGNET: return 120
        case .OVERDRIVE_CORE: return 260
        case .NANO_REGEN: return 200
        case .CRIT_MODULES: return 210
        case .ARMOR_PLATING: return 220
        case .KINETIC_SURGE: return 240
        case .PHASE_EVASION: return 260
        case .SALVAGE_SCANNER: return 190
        case .COOLDOWN_MATRIX: return 230
        }
    }

    var accentColor: Color {
        switch self {
        case .MAX_HEALTH, .NANO_REGEN: return .healthGreen
        case .MOVE_SPEED, .PHASE_EVASION: return .neonCyan
        case .STAMINA_RECOVERY, .BOOST_POWER: return .staminaSky
        case .SHIELD_MAGNET: return .coinGold
        case .OVERDRIVE_CORE, .COOLDOWN_MATRIX: return .plasmaViolet
        case .CRIT_MODULES: return .warningAmber
        case .ARMOR_PLATING: return Color(hex: "#93C5FD")
        case .KINETIC_SURGE: return .dangerCrimson
        case .SALVAGE_SCANNER: return .gemEmerald
        }
    }
}

struct DailyRewardSpec: Identifiable {
    let id: Int
    let title: String
    let coins: Int
    let gems: Int
    let spins: Int
}

enum DailyRewardCatalog {
    static let rewards: [DailyRewardSpec] = [
        DailyRewardSpec(id: 1, title: "200 Coins", coins: 200, gems: 0, spins: 0),
        DailyRewardSpec(id: 2, title: "400 Coins", coins: 400, gems: 0, spins: 0),
        DailyRewardSpec(id: 3, title: "1,000 Coins", coins: 1000, gems: 0, spins: 0),
        DailyRewardSpec(id: 4, title: "2,000 Coins", coins: 2000, gems: 0, spins: 0),
        DailyRewardSpec(id: 5, title: "2,000 Coins + 10 Gems", coins: 2000, gems: 10, spins: 0),
        DailyRewardSpec(id: 6, title: "4,000 Coins + 20 Gems", coins: 4000, gems: 20, spins: 0),
        DailyRewardSpec(id: 7, title: "1 Wheel + 10K + 10 Gems", coins: 10000, gems: 10, spins: 1),
    ]
}

struct WheelOutcome: Identifiable {
    let id: Int
    let weight: Int
    let shortLabel: String
    let title: String
    let spins: Int
    let coins: Int
    let gems: Int
    let accentHex: String
    var color: Color { Color(hex: accentHex) }
}

enum FortuneWheelCatalog {
    static let outcomes: [WheelOutcome] = [
        WheelOutcome(id: 1, weight: 55, shortLabel: "2W+10G", title: "2 Wheel Spins + 10 Gems", spins: 2, coins: 0, gems: 10, accentHex: "#93C5FD"),
        WheelOutcome(id: 2, weight: 72, shortLabel: "10K+100G", title: "10,000 Coins + 100 Gems", spins: 0, coins: 10000, gems: 100, accentHex: "#A855F7"),
        WheelOutcome(id: 3, weight: 91, shortLabel: "5K+50G", title: "5,000 Coins + 50 Gems", spins: 0, coins: 5000, gems: 50, accentHex: "#10F4B2"),
        WheelOutcome(id: 4, weight: 105, shortLabel: "3K+30G", title: "3,000 Coins + 30 Gems", spins: 0, coins: 3000, gems: 30, accentHex: "#22D3EE"),
        WheelOutcome(id: 5, weight: 127, shortLabel: "1K+10G", title: "1,000 Coins + 10 Gems", spins: 0, coins: 1000, gems: 10, accentHex: "#38BDF8"),
        WheelOutcome(id: 6, weight: 150, shortLabel: "1,000 C", title: "1,000 Gold Coins", spins: 0, coins: 1000, gems: 0, accentHex: "#FBBF24"),
        WheelOutcome(id: 7, weight: 180, shortLabel: "500 C", title: "500 Gold Coins", spins: 0, coins: 500, gems: 0, accentHex: "#F59E0B"),
        WheelOutcome(id: 8, weight: 220, shortLabel: "0", title: "No Prize", spins: 0, coins: 0, gems: 0, accentHex: "#64748B"),
    ]

    static func roll() -> WheelOutcome {
        let r = Int.random(in: 0..<1000)
        var acc = 0
        for o in outcomes {
            acc += o.weight
            if r < acc { return o }
        }
        return outcomes.last!
    }
}

struct AchievementSpec: Identifiable {
    let id: String
    let title: String
    let subtitle: String
    let category: String
    let goal: Int
    let coinReward: Int
    let gemReward: Int
}

enum AchievementCatalog {
    static let all: [AchievementSpec] = [
        AchievementSpec(id: "ach_guns_2", title: "Dual Armory", subtitle: "Own 2 weapons.", category: "ARSENAL", goal: 2, coinReward: 250, gemReward: 2),
        AchievementSpec(id: "ach_guns_5", title: "Field Collector", subtitle: "Own 5 weapons.", category: "ARSENAL", goal: 5, coinReward: 600, gemReward: 5),
        AchievementSpec(id: "ach_guns_10", title: "Ordnance Master", subtitle: "Own 10 weapons.", category: "ARSENAL", goal: 10, coinReward: 1500, gemReward: 12),
        AchievementSpec(id: "ach_upg_first", title: "First Tuning", subtitle: "Complete 1 upgrade.", category: "UPGRADES", goal: 1, coinReward: 150, gemReward: 1),
        AchievementSpec(id: "ach_upg_15", title: "Tactical Engineer", subtitle: "Complete 15 upgrades.", category: "UPGRADES", goal: 15, coinReward: 700, gemReward: 6),
        AchievementSpec(id: "ach_upg_50", title: "Apex Mechanic", subtitle: "Complete 50 upgrades.", category: "UPGRADES", goal: 50, coinReward: 2200, gemReward: 18),
        AchievementSpec(id: "ach_kills_25", title: "First Sweep", subtitle: "Defeat 25 hostile drones.", category: "COMBAT", goal: 25, coinReward: 300, gemReward: 2),
        AchievementSpec(id: "ach_kills_150", title: "Sector Breaker", subtitle: "Defeat 150 hostile drones.", category: "COMBAT", goal: 150, coinReward: 950, gemReward: 8),
        AchievementSpec(id: "ach_kills_500", title: "Phantom Striker", subtitle: "Defeat 500 hostile drones.", category: "COMBAT", goal: 500, coinReward: 2500, gemReward: 20),
        AchievementSpec(id: "ach_stage_1", title: "Perimeter Cleared", subtitle: "Complete Neon Courtyard.", category: "STAGES", goal: 1, coinReward: 200, gemReward: 2),
        AchievementSpec(id: "ach_stage_4", title: "Vault Guardian", subtitle: "Complete 4 story stages.", category: "STAGES", goal: 4, coinReward: 800, gemReward: 8),
        AchievementSpec(id: "ach_stage_8", title: "Citadel Victor", subtitle: "Complete 8 story stages.", category: "STAGES", goal: 8, coinReward: 2000, gemReward: 16),
    ]
}

struct ShopPackSpec: Identifiable {
    let id: String
    let title: String
    let subtitle: String
    let coinsGranted: Int
    let gemsGranted: Int
    let spinsGranted: Int
    let coinCost: Int
    let gemCost: Int
    let accentHex: String
}

enum ShopCatalog {
    static let packs: [ShopPackSpec] = [
        ShopPackSpec(id: "pack_c_1", title: "1,200 Gold Coins", subtitle: "Exchange 5 Gems for upgrades.", coinsGranted: 1200, gemsGranted: 0, spinsGranted: 0, coinCost: 0, gemCost: 5, accentHex: "#FBBF24"),
        ShopPackSpec(id: "pack_c_2", title: "3,500 Gold Coins", subtitle: "Exchange 12 Gems for mid-tier guns.", coinsGranted: 3500, gemsGranted: 0, spinsGranted: 0, coinCost: 0, gemCost: 12, accentHex: "#F59E0B"),
        ShopPackSpec(id: "pack_c_3", title: "10,000 Gold Coins", subtitle: "Exchange 30 Gems for elite tuning.", coinsGranted: 10000, gemsGranted: 0, spinsGranted: 0, coinCost: 0, gemCost: 30, accentHex: "#FBBF24"),
        ShopPackSpec(id: "pack_g_1", title: "5 Bonus Gems", subtitle: "Exchange 900 Coins for Gems.", coinsGranted: 0, gemsGranted: 5, spinsGranted: 0, coinCost: 900, gemCost: 0, accentHex: "#10F4B2"),
        ShopPackSpec(id: "pack_g_2", title: "15 Bonus Gems", subtitle: "Exchange 2,400 Coins for Gems.", coinsGranted: 0, gemsGranted: 15, spinsGranted: 0, coinCost: 2400, gemCost: 0, accentHex: "#10F4B2"),
        ShopPackSpec(id: "pack_w_1", title: "1 Fortune Wheel Spin", subtitle: "Exchange 600 Coins.", coinsGranted: 0, gemsGranted: 0, spinsGranted: 1, coinCost: 600, gemCost: 0, accentHex: "#A855F7"),
        ShopPackSpec(id: "pack_w_2", title: "3 Fortune Wheel Spins", subtitle: "Exchange 10 Gems.", coinsGranted: 0, gemsGranted: 0, spinsGranted: 3, coinCost: 0, gemCost: 10, accentHex: "#A855F7"),
    ]
}

struct StoryFilmSpec: Identifiable {
    let id: String
    let title: String
    let subtitle: String
    let imageName: String
    let lines: [String]
}

enum StoryFilmCatalog {
    static let all: [StoryFilmSpec] = [
        StoryFilmSpec(id: "film_1", title: "Breach at Neon Courtyard", subtitle: "Act I · Orbital Drop Briefing", imageName: "cutscene_breach", lines: [
            "Command: Perimeter sensors have gone dark across Sector 01.",
            "Striker: Dropping into the Courtyard with MK-II Pulse hot.",
            "Command: Clear the Nano-Swarmer scouts and secure the Foundry relay.",
        ]),
        StoryFilmSpec(id: "film_2", title: "Orbital Ascent", subtitle: "Act III · Command Ring Approach", imageName: "cutscene_orbital", lines: [
            "Command: Apex Wardens are channeling power from the Orbital Ring.",
            "Striker: Thrusters locked. Going straight up the Skyline Elevator.",
            "Command: Use Boost shockwaves to break their shield formations.",
        ]),
        StoryFilmSpec(id: "film_3", title: "Vault Heist Protocol", subtitle: "Bonus Operation · High-Yield Cache", imageName: "event_heist", lines: [
            "Intel: A sealed Gem reserve was detected inside the lower corridor.",
            "Striker: Watch the Volatile Cores—one wrong blast seals the gate.",
            "Command: Extract with every Coin and Gem you can carry.",
        ]),
    ]
}
