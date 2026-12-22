import SwiftUI

struct MainMenuView: View {
    @ObservedObject var store: PlayerProfileStore
    let onDeployStage: (StageSpec) -> Void
    let onSelectTab: (AppTab) -> Void
    let onOpenOverlay: (AppOverlay) -> Void

    private var unlockedCount: Int {
        StageCatalog.story.filter { store.profile.stageProgress[$0.id]?.unlocked == true }.count
    }
    private var completedCount: Int {
        StageCatalog.story.filter { store.profile.stageProgress[$0.id]?.completed == true }.count
    }
    private var nextStage: StageSpec {
        StageCatalog.story.reversed().first { store.profile.stageProgress[$0.id]?.unlocked == true } ?? StageCatalog.story[0]
    }
    private var equippedWeapon: WeaponSpec {
        WeaponCatalog.byId(store.profile.selectedWeaponId)
    }

    var body: some View {
        VStack(spacing: 0) {
            CurrencyHeaderBar(
                title: "MAIN MENU",
                subtitle: "\(store.profile.displayName) (\(store.profile.callsignTag)) · Sector \(unlockedCount)/\(StageCatalog.story.count)",
                coins: store.profile.coins,
                gems: store.profile.gems,
                audioEnabled: store.profile.audioEnabled,
                onToggleAudio: { store.profile.audioEnabled.toggle() },
                onOpenSettings: { onOpenOverlay(.settings) }
            )

            ScrollView {
                VStack(spacing: 14) {
                    // Hero Deploy Banner (original command_banner asset)
                    ZStack(alignment: .bottomLeading) {
                        Image("command_banner")
                            .resizable()
                            .aspectRatio(contentMode: .fill)
                            .frame(height: 204)
                            .clipped()
                        LinearGradient(colors: [.voidBlack, .voidBlack.opacity(0.6), .clear], startPoint: .bottom, endPoint: .top)
                        VStack(alignment: .leading, spacing: 4) {
                            Text("Sector \(nextStage.number) · \(completedCount)/\(StageCatalog.story.count) Cleared")
                                .font(NeonFont.mono(11, weight: .bold))
                                .foregroundColor(.neonCyan)
                            Text(nextStage.title)
                                .font(NeonFont.display(26, weight: .bold))
                                .foregroundColor(.textPrimary)
                            Text(nextStage.subtitle)
                                .font(NeonFont.body(12))
                                .foregroundColor(.textSecondary)
                                .lineLimit(1)
                            HStack(spacing: 10) {
                                Button {
                                    onDeployStage(nextStage)
                                } label: {
                                    Label("Deploy", systemImage: "play.fill")
                                        .font(NeonFont.display(14, weight: .bold))
                                        .foregroundColor(.voidBlack)
                                        .padding(.horizontal, 18)
                                        .padding(.vertical, 10)
                                        .background(Color.neonCyan)
                                        .cornerRadius(14)
                                }
                                Button {
                                    onOpenOverlay(.wheel)
                                } label: {
                                    Label("Wheel (\(store.profile.wheelSpins))", systemImage: "sparkles")
                                        .font(NeonFont.display(13, weight: .semibold))
                                        .foregroundColor(.textPrimary)
                                        .padding(.horizontal, 14)
                                        .padding(.vertical, 10)
                                        .background(Color.gunmetalSurface.opacity(0.9))
                                        .overlay(RoundedRectangle(cornerRadius: 14).stroke(Color.plasmaViolet.opacity(0.7), lineWidth: 1))
                                        .cornerRadius(14)
                                }
                            }
                            .padding(.top, 6)
                        }
                        .padding(16)
                    }
                    .frame(height: 204)
                    .cornerRadius(20)
                    .overlay(RoundedRectangle(cornerRadius: 20).stroke(Color.slateBorder, lineWidth: 1))

                    // 7-Day Daily Rewards
                    VStack(spacing: 10) {
                        HStack {
                            Label("Daily Rewards", systemImage: "gift.fill")
                                .font(NeonFont.display(15, weight: .bold))
                                .foregroundColor(.textPrimary)
                            Spacer()
                            Button(store.canClaimDaily ? "Claim Day \((store.profile.dailyRewardDay % 7) + 1)" : "Claimed") {
                                store.claimDaily()
                            }
                            .font(NeonFont.mono(11, weight: .bold))
                            .foregroundColor(store.canClaimDaily ? .voidBlack : .textMuted)
                            .padding(.horizontal, 12).padding(.vertical, 7)
                            .background(store.canClaimDaily ? Color.coinGold : Color.gunmetalSurface)
                            .cornerRadius(10)
                            .disabled(!store.canClaimDaily)
                        }
                        HStack(spacing: 6) {
                            ForEach(DailyRewardCatalog.rewards) { r in
                                VStack(spacing: 2) {
                                    Text("D\(r.id)").font(NeonFont.mono(9)).foregroundColor(.textSecondary)
                                    Text(r.coins >= 1000 ? "\(r.coins / 1000)K" : "\(r.coins)")
                                        .font(NeonFont.mono(10, weight: .bold)).foregroundColor(.coinGold)
                                    if r.gems > 0 {
                                        Text("+\(r.gems)G").font(NeonFont.mono(8)).foregroundColor(.gemEmerald)
                                    }
                                }
                                .frame(maxWidth: .infinity)
                                .padding(.vertical, 7)
                                .background(Color.gunmetalSurface)
                                .overlay(RoundedRectangle(cornerRadius: 10).stroke(r.id == (store.profile.dailyRewardDay % 7) + 1 && store.canClaimDaily ? Color.coinGold : Color.slateBorder, lineWidth: 1))
                                .cornerRadius(10)
                            }
                        }
                    }
                    .padding(14)
                    .background(Color.gunmetalDark)
                    .overlay(RoundedRectangle(cornerRadius: 20).stroke(Color.slateBorder, lineWidth: 1))
                    .cornerRadius(20)

                    // Quick Action Cards
                    HStack(spacing: 10) {
                        QuickCard(icon: "person.fill", title: "Pilot", subtitle: "13 Upgrades", accent: .neonCyan) { onSelectTab(.pilot) }
                        QuickCard(icon: "flag.fill", title: "Missions", subtitle: "\(StageCatalog.story.count) Stages", accent: .plasmaViolet) { onSelectTab(.missions) }
                        QuickCard(icon: "bag.fill", title: "Shop", subtitle: "Packs & Spins", accent: .coinGold) { onOpenOverlay(.shop) }
                    }

                    // Active Weapon Showcase
                    Button { onSelectTab(.armory) } label: {
                        let lv = store.weaponLevels(for: equippedWeapon.id)
                        HStack {
                            VStack(alignment: .leading, spacing: 3) {
                                Text("Equipped Weapon").font(NeonFont.body(11)).foregroundColor(.textSecondary)
                                Text(equippedWeapon.name).font(NeonFont.display(17)).foregroundColor(equippedWeapon.accentColor)
                                Text("Lv \(lv.damage + lv.fireRate + lv.magSize + lv.reload)/60 · \(equippedWeapon.physicsType.rawValue)")
                                    .font(NeonFont.mono(10)).foregroundColor(.textSecondary)
                            }
                            Spacer()
                            Image(systemName: "chevron.right").foregroundColor(.textMuted)
                        }
                        .padding(14)
                        .background(Color.gunmetalDark)
                        .overlay(RoundedRectangle(cornerRadius: 18).stroke(Color.slateBorder, lineWidth: 1))
                        .cornerRadius(18)
                    }

                    // Extra Modes: LAN Multiplayer, Room Editor, Story Briefings
                    HStack(spacing: 10) {
                        QuickCard(icon: "wifi", title: "LAN Co-Op", subtitle: "Local Wi-Fi", accent: .gemEmerald) { onOpenOverlay(.lanLobby) }
                        QuickCard(icon: "square.grid.2x2.fill", title: "Room Editor", subtitle: "\(store.profile.customRooms.count) Maps", accent: .staminaSky) { onOpenOverlay(.roomEditor) }
                        QuickCard(icon: "film.fill", title: "Briefings", subtitle: "3 Films + TTS", accent: .warningAmber) { onOpenOverlay(.cutscene) }
                    }
                }
                .padding(.horizontal, 14)
                .padding(.top, 14)
                .padding(.bottom, 24)
            }
        }
        .background(Color.voidBlack)
    }
}

private struct QuickCard: View {
    let icon: String
    let title: String
    let subtitle: String
    let accent: Color
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            VStack(alignment: .leading, spacing: 4) {
                Image(systemName: icon).font(.system(size: 18)).foregroundColor(accent)
                Spacer(minLength: 4)
                Text(title).font(NeonFont.display(13, weight: .bold)).foregroundColor(.textPrimary).lineLimit(1)
                Text(subtitle).font(NeonFont.body(10)).foregroundColor(.textSecondary).lineLimit(1)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(12)
            .background(Color.gunmetalSurface)
            .overlay(RoundedRectangle(cornerRadius: 16).stroke(Color.slateBorder, lineWidth: 1))
            .cornerRadius(16)
        }
    }
}
