import SwiftUI

struct PilotView: View {
    @ObservedObject var store: PlayerProfileStore
    let onOpenOverlay: (AppOverlay) -> Void

    var body: some View {
        VStack(spacing: 0) {
            CurrencyHeaderBar(
                title: "PILOT",
                subtitle: "\(store.profile.displayName) · 13 Upgrades & Skins",
                coins: store.profile.coins,
                gems: store.profile.gems,
                audioEnabled: store.profile.audioEnabled,
                onToggleAudio: { store.profile.audioEnabled.toggle() },
                onOpenSettings: { onOpenOverlay(.settings) }
            )

            ScrollView {
                VStack(spacing: 14) {
                    // Operative Skins
                    VStack(alignment: .leading, spacing: 10) {
                        Text("Operative Suit Skins").font(NeonFont.display(16)).foregroundColor(.textPrimary)
                        LazyVGrid(columns: [GridItem(.flexible()), GridItem(.flexible()), GridItem(.flexible())], spacing: 8) {
                            ForEach(SkinCatalog.playerSkins) { skin in
                                let owned = store.profile.ownedPlayerSkinIds.contains(skin.id)
                                let active = store.profile.selectedPlayerSkinId == skin.id
                                Button { store.buyOrEquipSkin(skin) } label: {
                                    VStack(spacing: 6) {
                                        Circle()
                                            .fill(LinearGradient(colors: [skin.primaryColor, skin.secondaryColor], startPoint: .topLeading, endPoint: .bottomTrailing))
                                            .frame(width: 34, height: 34)
                                        Text(skin.name).font(NeonFont.body(11, weight: .semibold)).foregroundColor(.textPrimary).lineLimit(1)
                                        Text(active ? "Equipped" : (owned ? "Owned" : (skin.gemCost > 0 ? "\(skin.gemCost)G" : "\(skin.coinCost)C")))
                                            .font(NeonFont.mono(9)).foregroundColor(active ? .gemEmerald : .textSecondary)
                                    }
                                    .frame(maxWidth: .infinity)
                                    .padding(10)
                                    .background(active ? Color.gunmetalElevated : Color.gunmetalSurface)
                                    .overlay(RoundedRectangle(cornerRadius: 14).stroke(active ? Color.neonCyan : Color.slateBorder, lineWidth: 1))
                                    .cornerRadius(14)
                                }
                            }
                        }
                    }
                    .padding(14).background(Color.gunmetalDark).cornerRadius(20)

                    // 13 Pilot Modules
                    ForEach(PlayerStatKey.allCases) { stat in
                        let lvl = store.pilotLevel(stat)
                        let cost = store.pilotCost(stat)
                        let locked = stat == .OVERDRIVE_CORE && lvl == 0
                        let maxed = lvl >= stat.maxLevel

                        VStack(alignment: .leading, spacing: 8) {
                            HStack {
                                VStack(alignment: .leading, spacing: 2) {
                                    Text(stat.title).font(NeonFont.display(14, weight: .bold)).foregroundColor(.textPrimary)
                                    Text(stat.subtitle).font(NeonFont.body(11)).foregroundColor(.textSecondary)
                                }
                                Spacer()
                                Text(locked ? "LOCKED" : "Lv \(lvl)/\(stat.maxLevel)")
                                    .font(NeonFont.mono(11, weight: .bold)).foregroundColor(stat.accentColor)
                            }
                            HStack {
                                GeometryReader { geo in
                                    ZStack(alignment: .leading) {
                                        Capsule().fill(Color.voidBlack)
                                        Capsule().fill(stat.accentColor)
                                            .frame(width: geo.size.width * CGFloat(lvl) / CGFloat(stat.maxLevel))
                                    }
                                }.frame(height: 6)
                                Button { store.upgradePilot(stat) } label: {
                                    Text(maxed ? "Max" : (locked ? "Unlock \(cost.gems)G" : "\(cost.coins)C"))
                                        .font(NeonFont.mono(11, weight: .bold))
                                        .foregroundColor(maxed ? .textMuted : (locked ? .textPrimary : .coinGold))
                                        .padding(.horizontal, 12).padding(.vertical, 6)
                                        .background(locked ? Color.plasmaViolet : Color.gunmetalSurface)
                                        .cornerRadius(9)
                                }.disabled(maxed)
                            }
                        }
                        .padding(14).background(Color.gunmetalDark)
                        .overlay(RoundedRectangle(cornerRadius: 16).stroke(Color.slateBorder, lineWidth: 1))
                        .cornerRadius(16)
                    }
                }
                .padding(.horizontal, 14).padding(.top, 14).padding(.bottom, 24)
            }
        }
        .background(Color.voidBlack)
    }
}
