import SwiftUI

struct ShopSheetView: View {
    @ObservedObject var store: PlayerProfileStore
    let onOpenWheel: () -> Void
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        NavigationView {
            ScrollView {
                VStack(spacing: 12) {
                    Button(action: { dismiss(); onOpenWheel() }) {
                        HStack {
                            VStack(alignment: .leading) {
                                Text("Fortune Wheel").font(NeonFont.display(16, weight: .bold)).foregroundColor(.textPrimary)
                                Text("\(store.profile.wheelSpins) spins · Up to 10K + 100 Gems").font(NeonFont.body(11)).foregroundColor(.textSecondary)
                            }
                            Spacer()
                            Text("Open").font(NeonFont.mono(12, weight: .bold)).foregroundColor(.textPrimary)
                                .padding(.horizontal, 12).padding(.vertical, 7).background(Color.plasmaViolet).cornerRadius(10)
                        }
                        .padding(14).background(Color.plasmaViolet.opacity(0.18)).cornerRadius(16)
                    }
                    ForEach(ShopCatalog.packs) { pack in
                        HStack {
                            VStack(alignment: .leading, spacing: 2) {
                                Text(pack.title).font(NeonFont.display(15, weight: .bold)).foregroundColor(Color(hex: pack.accentHex))
                                Text(pack.subtitle).font(NeonFont.body(11)).foregroundColor(.textSecondary)
                            }
                            Spacer()
                            Button(pack.gemCost > 0 ? "\(pack.gemCost)G" : "\(pack.coinCost)C") {
                                store.buyPack(pack)
                            }
                            .font(NeonFont.mono(12, weight: .bold))
                            .foregroundColor(.voidBlack)
                            .padding(.horizontal, 14).padding(.vertical, 8)
                            .background(Color(hex: pack.accentHex)).cornerRadius(10)
                        }
                        .padding(14).background(Color.gunmetalDark).cornerRadius(16)
                    }
                }.padding(16)
            }
            .background(Color.voidBlack.ignoresSafeArea())
            .navigationTitle("Tactical Shop")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .cancellationAction) { Button("Close") { dismiss() }.foregroundColor(.neonCyan) } }
        }
    }
}

struct FortuneWheelSheetView: View {
    @ObservedObject var store: PlayerProfileStore
    @State private var angle: Double = 0
    @State private var spinning = false
    @State private var lastResult: WheelOutcome?
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        NavigationView {
            VStack(spacing: 18) {
                Text("\(store.profile.wheelSpins) Spins Available")
                    .font(NeonFont.mono(13, weight: .bold)).foregroundColor(.neonCyan)

                ZStack {
                    Circle().stroke(Color.plasmaViolet, lineWidth: 5).frame(width: 240, height: 240)
                    ForEach(Array(FortuneWheelCatalog.outcomes.enumerated()), id: \.element.id) { idx, o in
                        let deg = Double(idx) * 45.0
                        Text(o.shortLabel)
                            .font(NeonFont.mono(10, weight: .bold))
                            .foregroundColor(o.color)
                            .offset(y: -85)
                            .rotationEffect(.degrees(deg))
                    }
                    Circle().fill(Color.voidBlack).frame(width: 50, height: 50)
                        .overlay(Circle().stroke(Color.neonCyan, lineWidth: 2))
                    Text("SPIN").font(NeonFont.mono(10)).foregroundColor(.neonCyan)
                }
                .rotationEffect(.degrees(angle))

                if let res = lastResult {
                    Text(res.title).font(NeonFont.display(16, weight: .bold)).foregroundColor(res.color)
                }

                Button(spinning ? "Spinning..." : "Spin Wheel") {
                    guard !spinning && store.profile.wheelSpins > 0 else { return }
                    spinning = true
                    store.profile.wheelSpins -= 1
                    let outcome = FortuneWheelCatalog.roll()
                    let target = Double(360 * 5 + (8 - outcome.id) * 45)
                    withAnimation(.timingCurve(0.16, 0.85, 0.25, 1, duration: 2.8)) {
                        angle += target
                    }
                    DispatchQueue.main.asyncAfter(deadline: .now() + 2.9) {
                        spinning = false
                        lastResult = outcome
                        store.profile.coins += outcome.coins
                        store.profile.gems += outcome.gems
                        store.profile.wheelSpins += outcome.spins
                        SoundEngine.shared.pickup(isGem: outcome.gems > 0)
                    }
                }
                .buttonStyle(PrimaryNeonButtonStyle(bg: .plasmaViolet))
                .disabled(spinning || store.profile.wheelSpins <= 0)
                .padding(.horizontal, 28)

                Spacer()
            }
            .padding(.top, 24)
            .background(Color.voidBlack.ignoresSafeArea())
            .navigationTitle("Fortune Wheel")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .cancellationAction) { Button("Close") { dismiss() }.foregroundColor(.neonCyan) } }
        }
    }
}

struct SettingsSheetView: View {
    @ObservedObject var store: PlayerProfileStore
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        NavigationView {
            Form {
                Section("Pilot Callsign") {
                    TextField("Name", text: $store.profile.displayName)
                }
                Section("Audio & Controls") {
                    Toggle("Sound Effects", isOn: $store.profile.audioEnabled)
                    Toggle("Haptic Feedback", isOn: $store.profile.hapticsEnabled)
                    Toggle("Auto-Fire While Aiming", isOn: $store.profile.autoFireOnAim)
                }
                Section("Data") {
                    Button("Reset Local Progress", role: .destructive) {
                        store.resetProgress()
                    }
                }
            }
            .navigationTitle("Settings")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .cancellationAction) { Button("Done") { dismiss() }.foregroundColor(.neonCyan) } }
        }
    }
}

struct RoomEditorSheetView: View {
    @ObservedObject var store: PlayerProfileStore
    @State private var name = "Custom Sector"
    @State private var density = 2
    @State private var obstacles: [ArenaObstacle] = [
        ArenaObstacle(x: 300, y: 240, w: 96, h: 64),
        ArenaObstacle(x: 804, y: 516, w: 96, h: 64),
    ]
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        NavigationView {
            VStack(spacing: 14) {
                TextField("Room Name", text: $name)
                    .padding(10).background(Color.gunmetalSurface).foregroundColor(.textPrimary).cornerRadius(10)
                Stepper("Enemy Intensity: \(density)/3", value: $density, in: 1...3)
                    .foregroundColor(.textPrimary)
                Text("Cover blocks: \(obstacles.count) (tap buttons to adjust)")
                    .font(NeonFont.body(12)).foregroundColor(.textSecondary)
                HStack(spacing: 10) {
                    Button("Add Block") {
                        let x = Double.random(in: 120...(ArenaLayout.width - 220))
                        let y = Double.random(in: 120...(ArenaLayout.height - 190))
                        obstacles.append(ArenaObstacle(x: x, y: y, w: 90, h: 64))
                    }.buttonStyle(SecondaryNeonButtonStyle(color: .gemEmerald))
                    Button("Clear") { obstacles.removeAll() }
                        .buttonStyle(SecondaryNeonButtonStyle(color: .warningAmber))
                }
                Button("Save Room") {
                    store.profile.customRooms.insert(CustomRoom(name: name, enemyDensity: density, obstacles: obstacles), at: 0)
                    store.showToast("Saved \(name)")
                    dismiss()
                }.buttonStyle(PrimaryNeonButtonStyle())
                Spacer()
            }
            .padding(16)
            .background(Color.voidBlack.ignoresSafeArea())
            .navigationTitle("Room Editor")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .cancellationAction) { Button("Close") { dismiss() }.foregroundColor(.neonCyan) } }
        }
    }
}

struct CutsceneSheetView: View {
    @State private var filmIdx = 0
    @State private var lineIdx = 0
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        let film = StoryFilmCatalog.all[filmIdx]
        NavigationView {
            VStack(spacing: 14) {
                Image(film.imageName).resizable().aspectRatio(contentMode: .fill)
                    .frame(height: 220).clipped().cornerRadius(16)
                Text(film.subtitle).font(NeonFont.mono(11)).foregroundColor(.neonCyan)
                Text(film.title).font(NeonFont.display(22, weight: .bold)).foregroundColor(.textPrimary)
                Text(film.lines[lineIdx])
                    .font(NeonFont.body(14)).foregroundColor(.textPrimary)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .padding(14).background(Color.gunmetalSurface).cornerRadius(14)
                HStack(spacing: 8) {
                    ForEach(Array(StoryFilmCatalog.all.enumerated()), id: \.element.id) { idx, _ in
                        Button("0\(idx + 1)") { filmIdx = idx; lineIdx = 0 }
                            .padding(.horizontal, 14).padding(.vertical, 8)
                            .background(filmIdx == idx ? Color.neonCyan : Color.gunmetalSurface)
                            .foregroundColor(filmIdx == idx ? .voidBlack : .textSecondary)
                            .cornerRadius(10)
                    }
                    Spacer()
                    Button("Next + Speak") {
                        lineIdx = (lineIdx + 1) % film.lines.count
                        SoundEngine.shared.speak(film.lines[lineIdx])
                    }
                    .padding(.horizontal, 14).padding(.vertical, 8)
                    .background(Color.neonCyan).foregroundColor(.voidBlack).cornerRadius(10)
                }
                Spacer()
            }
            .padding(16)
            .background(Color.voidBlack.ignoresSafeArea())
            .navigationTitle("Story Briefings")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .cancellationAction) { Button("Close") { SoundEngine.shared.stopSpeech(); dismiss() }.foregroundColor(.neonCyan) } }
        }
    }
}
