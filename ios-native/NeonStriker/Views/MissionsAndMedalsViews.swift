import SwiftUI

struct MissionsView: View {
    @ObservedObject var store: PlayerProfileStore
    let onDeployStage: (StageSpec) -> Void
    let onOpenOverlay: (AppOverlay) -> Void
    @State private var mode = 0 // 0=Story, 1=Challenges, 2=Custom

    var body: some View {
        VStack(spacing: 0) {
            CurrencyHeaderBar(
                title: "MISSIONS",
                subtitle: "Story, Challenges & Custom Rooms",
                coins: store.profile.coins,
                gems: store.profile.gems,
                audioEnabled: store.profile.audioEnabled,
                onToggleAudio: { store.profile.audioEnabled.toggle() },
                onOpenSettings: { onOpenOverlay(.settings) }
            )

            Picker("Mode", selection: $mode) {
                Text("Story (12)").tag(0)
                Text("Challenges").tag(1)
                Text("Custom").tag(2)
            }
            .pickerStyle(.segmented)
            .padding(.horizontal, 14)
            .padding(.vertical, 10)

            ScrollView {
                VStack(spacing: 10) {
                    if mode == 0 {
                        ForEach(StageCatalog.story) { s in
                            let prog = store.profile.stageProgress[s.id]
                            let unlocked = prog?.unlocked == true
                            StageCard(stage: s, unlocked: unlocked, cleared: prog?.completed == true) {
                                onDeployStage(s)
                            }
                        }
                    } else if mode == 1 {
                        ForEach(StageCatalog.challenges) { s in
                            StageCard(stage: s, unlocked: true, cleared: false) {
                                onDeployStage(s)
                            }
                        }
                    } else {
                        Button("Open Room Editor") { onOpenOverlay(.roomEditor) }
                            .buttonStyle(SecondaryNeonButtonStyle(color: .gemEmerald))
                        ForEach(store.profile.customRooms) { room in
                            HStack {
                                VStack(alignment: .leading) {
                                    Text(room.name).font(NeonFont.display(15)).foregroundColor(.textPrimary)
                                    Text("\(room.obstacles.count) blocks · Intensity \(room.enemyDensity)/3")
                                        .font(NeonFont.body(11)).foregroundColor(.textSecondary)
                                }
                                Spacer()
                                Button("Play") {
                                    let st = StageSpec(
                                        id: room.id, number: 99, act: 9, title: room.name, subtitle: "Custom Arena",
                                        accentHex: "#10F4B2", arenaBgHex: "#090D16", gridHex: "#132630",
                                        coinReward: 220 * room.enemyDensity, gemReward: room.enemyDensity,
                                        isChallenge: true, modifiers: [], obstacles: room.obstacles,
                                        waves: [
                                            StageWave(counts: [.SWARMER: 6 * room.enemyDensity, .GRUNT: 2 * room.enemyDensity], spawnIntervalSec: 0.55),
                                            StageWave(counts: [.APEX_BOSS: 1, .RANGER: 2 * room.enemyDensity], spawnIntervalSec: 0.55),
                                        ]
                                    )
                                    onDeployStage(st)
                                }
                                .font(NeonFont.mono(12, weight: .bold))
                                .foregroundColor(.voidBlack)
                                .padding(.horizontal, 14).padding(.vertical, 8)
                                .background(Color.neonCyan).cornerRadius(10)
                            }
                            .padding(14).background(Color.gunmetalDark).cornerRadius(16)
                        }
                    }
                }
                .padding(.horizontal, 14).padding(.bottom, 24)
            }
        }
        .background(Color.voidBlack)
    }
}

private struct StageCard: View {
    let stage: StageSpec
    let unlocked: Bool
    let cleared: Bool
    let onDeploy: () -> Void

    var body: some View {
        HStack {
            VStack(alignment: .leading, spacing: 3) {
                Text(stage.isChallenge ? (stage.isEndless ? "ENDLESS" : "TRIAL") : "ACT \(stage.act) · STAGE \(stage.number)\(cleared ? " · CLEARED" : "")")
                    .font(NeonFont.mono(10, weight: .bold)).foregroundColor(stage.accentColor)
                Text(stage.title).font(NeonFont.display(16, weight: .bold)).foregroundColor(.textPrimary)
                Text(stage.subtitle).font(NeonFont.body(11)).foregroundColor(.textSecondary)
                Text("\(stage.coinReward)C · \(stage.gemReward)G").font(NeonFont.mono(10)).foregroundColor(.coinGold)
            }
            Spacer()
            Button(unlocked ? "Deploy" : "Locked", action: onDeploy)
                .font(NeonFont.mono(11, weight: .bold))
                .foregroundColor(unlocked ? .voidBlack : .textMuted)
                .padding(.horizontal, 14).padding(.vertical, 9)
                .background(unlocked ? stage.accentColor : Color.gunmetalSurface)
                .cornerRadius(10)
                .disabled(!unlocked)
        }
        .padding(14)
        .background(Color.gunmetalDark)
        .overlay(RoundedRectangle(cornerRadius: 16).stroke(Color.slateBorder, lineWidth: 1))
        .cornerRadius(16)
        .opacity(unlocked ? 1 : 0.65)
    }
}

struct MedalsView: View {
    @ObservedObject var store: PlayerProfileStore
    let onOpenOverlay: (AppOverlay) -> Void

    var body: some View {
        VStack(spacing: 0) {
            CurrencyHeaderBar(
                title: "MEDALS",
                subtitle: "\(store.profile.claimedAchievementIds.count)/\(AchievementCatalog.all.count) Claimed · \(store.profile.totalKills) Kills",
                coins: store.profile.coins,
                gems: store.profile.gems,
                audioEnabled: store.profile.audioEnabled,
                onToggleAudio: { store.profile.audioEnabled.toggle() },
                onOpenSettings: { onOpenOverlay(.settings) }
            )

            ScrollView {
                VStack(spacing: 10) {
                    ForEach(AchievementCatalog.all) { a in
                        let prog = min(a.goal, store.achievementProgress(a))
                        let claimed = store.profile.claimedAchievementIds.contains(a.id)
                        let ready = !claimed && prog >= a.goal
                        HStack {
                            VStack(alignment: .leading, spacing: 3) {
                                Text("\(a.category) · \(prog)/\(a.goal)").font(NeonFont.mono(10)).foregroundColor(.textSecondary)
                                Text(a.title).font(NeonFont.display(15, weight: .bold)).foregroundColor(.textPrimary)
                                Text(a.subtitle).font(NeonFont.body(11)).foregroundColor(.textSecondary)
                                Text("+\(a.coinReward)C · +\(a.gemReward)G").font(NeonFont.mono(10)).foregroundColor(.coinGold)
                            }
                            Spacer()
                            if claimed {
                                Text("Claimed").font(NeonFont.mono(11)).foregroundColor(.gemEmerald)
                            } else {
                                Button("Claim") { store.claimAchievement(a) }
                                    .font(NeonFont.mono(11, weight: .bold))
                                    .foregroundColor(ready ? .voidBlack : .textMuted)
                                    .padding(.horizontal, 12).padding(.vertical, 8)
                                    .background(ready ? Color.coinGold : Color.gunmetalSurface)
                                    .cornerRadius(10)
                                    .disabled(!ready)
                            }
                        }
                        .padding(14).background(Color.gunmetalDark)
                        .overlay(RoundedRectangle(cornerRadius: 16).stroke(ready ? Color.coinGold : Color.slateBorder, lineWidth: 1))
                        .cornerRadius(16)
                    }
                }
                .padding(.horizontal, 14).padding(.top, 14).padding(.bottom, 24)
            }
        }
        .background(Color.voidBlack)
    }
}
