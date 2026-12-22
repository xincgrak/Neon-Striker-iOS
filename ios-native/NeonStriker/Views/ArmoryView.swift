import SwiftUI

struct ArmoryView: View {
    @ObservedObject var store: PlayerProfileStore
    let onOpenOverlay: (AppOverlay) -> Void
    @State private var selectedCategory: WeaponCategory? = nil
    @State private var inspectedId: String = "pulse_pistol"

    private var filtered: [WeaponSpec] {
        guard let cat = selectedCategory else { return WeaponCatalog.all }
        return WeaponCatalog.all.filter { $0.category == cat }
    }

    private var inspected: WeaponSpec { WeaponCatalog.byId(inspectedId) }

    var body: some View {
        VStack(spacing: 0) {
            CurrencyHeaderBar(
                title: "ARMORY",
                subtitle: "\(store.profile.ownedWeaponIds.count)/\(WeaponCatalog.all.count) Weapons Owned",
                coins: store.profile.coins,
                gems: store.profile.gems,
                audioEnabled: store.profile.audioEnabled,
                onToggleAudio: { store.profile.audioEnabled.toggle() },
                onOpenSettings: { onOpenOverlay(.settings) }
            )

            ScrollView {
                VStack(spacing: 14) {
                    // Inspected Weapon Card
                    let owned = store.profile.ownedWeaponIds.contains(inspected.id)
                    let equipped = store.profile.selectedWeaponId == inspected.id
                    let lv = store.weaponLevels(for: inspected.id)

                    VStack(alignment: .leading, spacing: 10) {
                        HStack(alignment: .top) {
                            VStack(alignment: .leading, spacing: 3) {
                                Text("\(inspected.category.displayLabel) · \(inspected.physicsType.rawValue)")
                                    .font(NeonFont.mono(10)).foregroundColor(.textSecondary)
                                Text(inspected.name)
                                    .font(NeonFont.display(20, weight: .bold))
                                    .foregroundColor(inspected.accentColor)
                                Text(inspected.subtitle)
                                    .font(NeonFont.body(12)).foregroundColor(.textSecondary)
                            }
                            Spacer()
                            Button {
                                store.buyOrEquipWeapon(inspected)
                            } label: {
                                Text(equipped ? "Equipped" : (owned ? "Equip" : (inspected.unlockCost == 0 ? "Free" : "\(inspected.unlockCost)\(inspected.currency == .GEMS ? "G" : "C")")))
                                    .font(NeonFont.mono(12, weight: .bold))
                                    .foregroundColor(equipped ? .gemEmerald : .voidBlack)
                                    .padding(.horizontal, 14).padding(.vertical, 9)
                                    .background(equipped ? Color.gemEmerald.opacity(0.18) : (owned ? Color.neonCyan : (inspected.currency == .GEMS ? Color.gemEmerald : Color.coinGold)))
                                    .cornerRadius(12)
                            }
                        }

                        // 4 Upgrades
                        VStack(spacing: 8) {
                            WeaponUpgradeRow(title: "Damage", level: lv.damage, color: inspected.accentColor, owned: owned, cost: store.weaponUpgradeCost(inspected, level: lv.damage)) {
                                store.upgradeWeapon(inspected, field: \.damage)
                            }
                            WeaponUpgradeRow(title: "Fire Rate", level: lv.fireRate, color: inspected.accentColor, owned: owned, cost: store.weaponUpgradeCost(inspected, level: lv.fireRate)) {
                                store.upgradeWeapon(inspected, field: \.fireRate)
                            }
                            WeaponUpgradeRow(title: "Magazine", level: lv.magSize, color: inspected.accentColor, owned: owned, cost: store.weaponUpgradeCost(inspected, level: lv.magSize)) {
                                store.upgradeWeapon(inspected, field: \.magSize)
                            }
                            WeaponUpgradeRow(title: "Reload Speed", level: lv.reload, color: inspected.accentColor, owned: owned, cost: store.weaponUpgradeCost(inspected, level: lv.reload)) {
                                store.upgradeWeapon(inspected, field: \.reload)
                            }
                        }
                    }
                    .padding(14)
                    .background(Color.gunmetalDark)
                    .overlay(RoundedRectangle(cornerRadius: 20).stroke(Color.slateBorder, lineWidth: 1))
                    .cornerRadius(20)

                    // Category Filter
                    ScrollView(.horizontal, showsIndicators: false) {
                        HStack(spacing: 8) {
                            FilterChip(label: "All (34)", active: selectedCategory == nil) { selectedCategory = nil }
                            ForEach(WeaponCategory.allCases) { cat in
                                FilterChip(label: cat.displayLabel, active: selectedCategory == cat) { selectedCategory = cat }
                            }
                        }
                    }

                    // Weapons List
                    LazyVGrid(columns: [GridItem(.flexible()), GridItem(.flexible())], spacing: 10) {
                        ForEach(filtered) { w in
                            let isOwned = store.profile.ownedWeaponIds.contains(w.id)
                            let isEq = store.profile.selectedWeaponId == w.id
                            Button {
                                inspectedId = w.id
                            } label: {
                                VStack(alignment: .leading, spacing: 4) {
                                    Text(w.name).font(NeonFont.display(13, weight: .bold)).foregroundColor(w.accentColor).lineLimit(1)
                                    Text(isEq ? "EQUIPPED" : (isOwned ? "OWNED" : "\(w.unlockCost) \(w.currency == .GEMS ? "G" : "C")"))
                                        .font(NeonFont.mono(10)).foregroundColor(.textSecondary)
                                    Text("\(Int(w.baseDamage)) DMG · \(w.baseMagSize) MAG")
                                        .font(NeonFont.mono(9)).foregroundColor(.textMuted)
                                }
                                .frame(maxWidth: .infinity, alignment: .leading)
                                .padding(12)
                                .background(inspectedId == w.id ? Color.gunmetalElevated : Color.gunmetalDark)
                                .overlay(RoundedRectangle(cornerRadius: 14).stroke(inspectedId == w.id ? Color.neonCyan : Color.slateBorder, lineWidth: 1))
                                .cornerRadius(14)
                            }
                        }
                    }
                }
                .padding(.horizontal, 14)
                .padding(.top, 14)
                .padding(.bottom, 24)
            }
        }
        .background(Color.voidBlack)
        .onAppear { inspectedId = store.profile.selectedWeaponId }
    }
}

private struct WeaponUpgradeRow: View {
    let title: String
    let level: Int
    let color: Color
    let owned: Bool
    let cost: (coins: Int, gems: Int)
    let onTap: () -> Void

    var body: some View {
        HStack {
            VStack(alignment: .leading, spacing: 4) {
                Text("\(title) · Lv \(level)/\(WeaponCatalog.maxStatLevel)")
                    .font(NeonFont.mono(11)).foregroundColor(.textPrimary)
                GeometryReader { geo in
                    ZStack(alignment: .leading) {
                        Capsule().fill(Color.voidBlack)
                        Capsule().fill(color).frame(width: geo.size.width * CGFloat(level) / CGFloat(WeaponCatalog.maxStatLevel))
                    }
                }.frame(height: 6)
            }
            Spacer(minLength: 10)
            Button(action: onTap) {
                Text(!owned ? "Locked" : (level >= WeaponCatalog.maxStatLevel ? "Max" : "\(cost.coins)C\(cost.gems > 0 ? "+\(cost.gems)G" : "")"))
                    .font(NeonFont.mono(10, weight: .bold))
                    .foregroundColor(owned && level < WeaponCatalog.maxStatLevel ? .coinGold : .textMuted)
                    .padding(.horizontal, 10).padding(.vertical, 6)
                    .background(Color.gunmetalSurface)
                    .cornerRadius(8)
            }.disabled(!owned || level >= WeaponCatalog.maxStatLevel)
        }
    }
}

private struct FilterChip: View {
    let label: String
    let active: Bool
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            Text(label)
                .font(NeonFont.body(12, weight: .semibold))
                .foregroundColor(active ? .voidBlack : .textSecondary)
                .padding(.horizontal, 12).padding(.vertical, 7)
                .background(active ? Color.neonCyan : Color.gunmetalSurface)
                .cornerRadius(10)
        }
    }
}
