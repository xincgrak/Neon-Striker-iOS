import Combine
import Foundation
import SwiftUI

struct WeaponLevels: Codable {
    var damage: Int = 1
    var fireRate: Int = 1
    var magSize: Int = 1
    var reload: Int = 1
}

struct StageProgressEntry: Codable {
    var unlocked: Bool = false
    var completed: Bool = false
    var bestScore: Int = 0
    var bestKills: Int = 0
}

struct CustomRoom: Codable, Identifiable {
    var id: String = UUID().uuidString
    var name: String
    var enemyDensity: Int = 2
    var obstacles: [ArenaObstacle]
}

struct PlayerProfile: Codable {
    var displayName: String = "Striker"
    var callsignTag: String = "#1042"
    var coins: Int = 450
    var gems: Int = 8
    var wheelSpins: Int = 1
    var selectedWeaponId: String = "pulse_pistol"
    var ownedWeaponIds: [String] = ["pulse_pistol"]
    var weaponLevels: [String: WeaponLevels] = ["pulse_pistol": WeaponLevels()]
    var selectedPlayerSkinId: String = "default_cyan"
    var ownedPlayerSkinIds: [String] = ["default_cyan"]
    var selectedGunFinishId: String = "factory_steel"
    var ownedGunFinishIds: [String] = ["factory_steel"]
    var pilotStats: [String: Int] = {
        var d: [String: Int] = [:]
        for k in PlayerStatKey.allCases { d[k.rawValue] = (k == .OVERDRIVE_CORE ? 0 : 1) }
        return d
    }()
    var overdriveUnlocked: Bool = false
    var stageProgress: [String: StageProgressEntry] = {
        var d: [String: StageProgressEntry] = [:]
        for (i, s) in StageCatalog.story.enumerated() {
            d[s.id] = StageProgressEntry(unlocked: i == 0)
        }
        return d
    }()
    var claimedAchievementIds: [String] = []
    var totalKills: Int = 0
    var totalUpgrades: Int = 0
    var dailyRewardDay: Int = 0
    var lastDailyClaimMs: Double = 0
    var customRooms: [CustomRoom] = [
        CustomRoom(name: "Tactical Crossfire", enemyDensity: 2, obstacles: [
            ArenaObstacle(x: 320, y: 240, w: 90, h: 90),
            ArenaObstacle(x: 790, y: 240, w: 90, h: 90),
            ArenaObstacle(x: 320, y: 490, w: 90, h: 90),
            ArenaObstacle(x: 790, y: 490, w: 90, h: 90),
        ])
    ]
    var audioEnabled: Bool = true
    var hapticsEnabled: Bool = true
    var autoFireOnAim: Bool = true
}

struct CombatResultSummary: Identifiable {
    let id = UUID().uuidString
    let stageId: String
    let stageTitle: String
    let victory: Bool
    let score: Int
    let kills: Int
    let elapsedSec: Int
    let coinsEarned: Int
    let gemsEarned: Int
}

@MainActor
final class PlayerProfileStore: ObservableObject {
    @Published var profile: PlayerProfile {
        didSet { save() }
    }
    @Published var toast: String?

    private let key = "neon_striker_native_ios_v1"

    init() {
        if let data = UserDefaults.standard.data(forKey: key),
           let decoded = try? JSONDecoder().decode(PlayerProfile.self, from: data) {
            self.profile = decoded
        } else {
            self.profile = PlayerProfile()
        }
        SoundEngine.shared.enabled = profile.audioEnabled
        SoundEngine.shared.haptics = profile.hapticsEnabled
    }

    private func save() {
        SoundEngine.shared.enabled = profile.audioEnabled
        SoundEngine.shared.haptics = profile.hapticsEnabled
        if let data = try? JSONEncoder().encode(profile) {
            UserDefaults.standard.set(data, forKey: key)
        }
    }

    func showToast(_ msg: String) {
        toast = msg
        Task {
            try? await Task.sleep(nanoseconds: 2_400_000_000)
            if self.toast == msg { self.toast = nil }
        }
    }

    var canClaimDaily: Bool {
        let now = Date().timeIntervalSince1970 * 1000
        return profile.lastDailyClaimMs <= 0 || (now - profile.lastDailyClaimMs) >= 86_400_000
    }

    func claimDaily() {
        guard canClaimDaily else { return }
        let next = (profile.dailyRewardDay % 7) + 1
        let reward = DailyRewardCatalog.rewards[next - 1]
        profile.coins += reward.coins
        profile.gems += reward.gems
        profile.wheelSpins += reward.spins
        profile.dailyRewardDay = next
        profile.lastDailyClaimMs = Date().timeIntervalSince1970 * 1000
        SoundEngine.shared.pickup(isGem: reward.gems > 0)
        showToast("Day \(next): \(reward.title)")
    }

    func weaponLevels(for id: String) -> WeaponLevels {
        profile.weaponLevels[id] ?? WeaponLevels()
    }

    func weaponUpgradeCost(_ weapon: WeaponSpec, level: Int) -> (coins: Int, gems: Int) {
        let scale = pow(1.24, Double(max(0, level - 1)))
        let coins = Int((Double(weapon.baseUpgradeCoinCost) * scale).rounded())
        let gems = weapon.baseUpgradeGemCost > 0 ? max(1, Int((Double(weapon.baseUpgradeGemCost) * pow(1.15, Double(max(0, level - 1)))).rounded())) : 0
        return (coins, gems)
    }

    func buyOrEquipWeapon(_ w: WeaponSpec) {
        if profile.ownedWeaponIds.contains(w.id) {
            profile.selectedWeaponId = w.id
            SoundEngine.shared.click()
            return
        }
        if w.currency == .COINS {
            guard profile.coins >= w.unlockCost else { showToast("Need more Coins"); return }
            profile.coins -= w.unlockCost
        } else {
            guard profile.gems >= w.unlockCost else { showToast("Need more Gems"); return }
            profile.gems -= w.unlockCost
        }
        profile.ownedWeaponIds.append(w.id)
        profile.weaponLevels[w.id] = WeaponLevels()
        profile.selectedWeaponId = w.id
        SoundEngine.shared.pickup(isGem: w.currency == .GEMS)
        showToast("Unlocked \(w.name)")
    }

    func upgradeWeapon(_ w: WeaponSpec, field: WritableKeyPath<WeaponLevels, Int>) {
        guard profile.ownedWeaponIds.contains(w.id) else { return }
        var lvl = weaponLevels(for: w.id)
        let cur = lvl[keyPath: field]
        guard cur < WeaponCatalog.maxStatLevel else { return }
        let cost = weaponUpgradeCost(w, level: cur)
        guard profile.coins >= cost.coins && profile.gems >= cost.gems else {
            showToast("Insufficient currency")
            return
        }
        profile.coins -= cost.coins
        profile.gems -= cost.gems
        lvl[keyPath: field] = cur + 1
        profile.weaponLevels[w.id] = lvl
        profile.totalUpgrades += 1
        SoundEngine.shared.pickup(isGem: cost.gems > 0)
    }

    func pilotLevel(_ key: PlayerStatKey) -> Int {
        profile.pilotStats[key.rawValue] ?? (key == .OVERDRIVE_CORE ? 0 : 1)
    }

    func pilotCost(_ key: PlayerStatKey) -> (coins: Int, gems: Int) {
        let lvl = pilotLevel(key)
        if key == .OVERDRIVE_CORE && lvl == 0 { return (0, 5) }
        return (Int((Double(key.baseCoinCost) * pow(1.26, Double(max(0, lvl - 1)))).rounded()), 0)
    }

    func upgradePilot(_ key: PlayerStatKey) {
        let cur = pilotLevel(key)
        guard cur < key.maxLevel else { return }
        let cost = pilotCost(key)
        guard profile.coins >= cost.coins && profile.gems >= cost.gems else {
            showToast(cost.gems > 0 ? "Need \(cost.gems) Gems" : "Need more Coins")
            return
        }
        profile.coins -= cost.coins
        profile.gems -= cost.gems
        profile.pilotStats[key.rawValue] = cur + 1
        profile.totalUpgrades += 1
        if key == .OVERDRIVE_CORE {
            profile.overdriveUnlocked = true
            showToast("Drive Mode unlocked!")
        }
        SoundEngine.shared.pickup(isGem: cost.gems > 0)
    }

    func buyOrEquipSkin(_ skin: PlayerSkinSpec) {
        if profile.ownedPlayerSkinIds.contains(skin.id) {
            profile.selectedPlayerSkinId = skin.id
            SoundEngine.shared.click()
            return
        }
        guard profile.coins >= skin.coinCost && profile.gems >= skin.gemCost else {
            showToast("Not enough currency")
            return
        }
        profile.coins -= skin.coinCost
        profile.gems -= skin.gemCost
        profile.ownedPlayerSkinIds.append(skin.id)
        profile.selectedPlayerSkinId = skin.id
        SoundEngine.shared.pickup(isGem: skin.gemCost > 0)
        showToast("Equipped \(skin.name)")
    }

    func buyPack(_ pack: ShopPackSpec) {
        guard profile.coins >= pack.coinCost && profile.gems >= pack.gemCost else {
            showToast("Not enough currency")
            return
        }
        profile.coins = profile.coins - pack.coinCost + pack.coinsGranted
        profile.gems = profile.gems - pack.gemCost + pack.gemsGranted
        profile.wheelSpins += pack.spinsGranted
        SoundEngine.shared.pickup(isGem: pack.gemsGranted > 0)
        showToast("Purchased \(pack.title)")
    }

    func achievementProgress(_ a: AchievementSpec) -> Int {
        switch a.id {
        case "ach_guns_2", "ach_guns_5", "ach_guns_10": return profile.ownedWeaponIds.count
        case "ach_upg_first", "ach_upg_15", "ach_upg_50": return profile.totalUpgrades
        case "ach_kills_25", "ach_kills_150", "ach_kills_500": return profile.totalKills
        case "ach_stage_1": return (profile.stageProgress["stage_1"]?.completed == true) ? 1 : 0
        case "ach_stage_4", "ach_stage_8": return profile.stageProgress.values.filter { $0.completed }.count
        default: return 0
        }
    }

    var claimableMedalsCount: Int {
        AchievementCatalog.all.filter {
            !profile.claimedAchievementIds.contains($0.id) && achievementProgress($0) >= $0.goal
        }.count
    }

    func claimAchievement(_ a: AchievementSpec) {
        guard !profile.claimedAchievementIds.contains(a.id), achievementProgress(a) >= a.goal else { return }
        profile.claimedAchievementIds.append(a.id)
        profile.coins += a.coinReward
        profile.gems += a.gemReward
        SoundEngine.shared.pickup(isGem: true)
        showToast("Claimed \(a.title)!")
    }

    func applyCombatResult(_ result: CombatResultSummary) {
        profile.coins += result.coinsEarned
        profile.gems += result.gemsEarned
        profile.totalKills += result.kills
        var entry = profile.stageProgress[result.stageId] ?? StageProgressEntry(unlocked: true)
        entry.unlocked = true
        entry.completed = entry.completed || result.victory
        entry.bestScore = max(entry.bestScore, result.score)
        entry.bestKills = max(entry.bestKills, result.kills)
        profile.stageProgress[result.stageId] = entry

        if result.victory, let idx = StageCatalog.story.firstIndex(where: { $0.id == result.stageId }), idx + 1 < StageCatalog.story.count {
            let nextId = StageCatalog.story[idx + 1].id
            var nextEntry = profile.stageProgress[nextId] ?? StageProgressEntry()
            nextEntry.unlocked = true
            profile.stageProgress[nextId] = nextEntry
        }
    }

    func resetProgress() {
        UserDefaults.standard.removeObject(forKey: key)
        profile = PlayerProfile()
        showToast("Progress reset")
    }
}
