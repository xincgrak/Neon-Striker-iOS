import SwiftUI

enum AppTab: String, CaseIterable {
    case mainMenu = "Main Menu"
    case armory = "Armory"
    case pilot = "Pilot"
    case missions = "Missions"
    case medals = "Medals"

    var icon: String {
        switch self {
        case .mainMenu: return "house.fill"
        case .armory: return "wrench.and.screwdriver.fill"
        case .pilot: return "person.fill"
        case .missions: return "flag.fill"
        case .medals: return "trophy.fill"
        }
    }
}

enum AppOverlay: String, Identifiable {
    case shop, wheel, settings, roomEditor, cutscene, lanLobby
    var id: String { rawValue }
}

@main
struct NeonStrikerApp: App {
    @StateObject private var store = PlayerProfileStore()

    var body: some Scene {
        WindowGroup {
            RootContainerView(store: store)
                .preferredColorScheme(.dark)
        }
    }
}

struct RootContainerView: View {
    @ObservedObject var store: PlayerProfileStore
    @State private var showSplash = true
    @State private var activeTab: AppTab = .mainMenu
    @State private var activeOverlay: AppOverlay?
    @State private var activeStage: StageSpec?

    var body: some View {
        ZStack {
            if showSplash {
                VStack(spacing: 14) {
                    Image("ic_neon_striker")
                        .resizable()
                        .aspectRatio(contentMode: .fill)
                        .frame(width: 96, height: 96)
                        .clipShape(RoundedRectangle(cornerRadius: 22))
                        .overlay(RoundedRectangle(cornerRadius: 22).stroke(Color.neonCyan.opacity(0.6), lineWidth: 1.5))
                    Text("NEON STRIKER").font(NeonFont.display(30, weight: .bold)).foregroundColor(.textPrimary)
                    Text("XINCGRAK · NATIVE iOS").font(NeonFont.mono(11, weight: .bold)).foregroundColor(.neonCyan)
                }
                .frame(maxWidth: .infinity, maxHeight: .infinity)
                .background(Color.voidBlack.ignoresSafeArea())
                .onAppear {
                    DispatchQueue.main.asyncAfter(deadline: .now() + 1.1) {
                        withAnimation { showSplash = false }
                    }
                }
            } else {
                TabView(selection: $activeTab) {
                    MainMenuView(store: store, onDeployStage: { activeStage = $0 }, onSelectTab: { activeTab = $0 }, onOpenOverlay: { activeOverlay = $0 })
                        .tabItem { Label(AppTab.mainMenu.rawValue, systemImage: AppTab.mainMenu.icon) }
                        .tag(AppTab.mainMenu)

                    ArmoryView(store: store, onOpenOverlay: { activeOverlay = $0 })
                        .tabItem { Label(AppTab.armory.rawValue, systemImage: AppTab.armory.icon) }
                        .tag(AppTab.armory)

                    PilotView(store: store, onOpenOverlay: { activeOverlay = $0 })
                        .tabItem { Label(AppTab.pilot.rawValue, systemImage: AppTab.pilot.icon) }
                        .tag(AppTab.pilot)

                    MissionsView(store: store, onDeployStage: { activeStage = $0 }, onOpenOverlay: { activeOverlay = $0 })
                        .tabItem { Label(AppTab.missions.rawValue, systemImage: AppTab.missions.icon) }
                        .tag(AppTab.missions)

                    MedalsView(store: store, onOpenOverlay: { activeOverlay = $0 })
                        .tabItem { Label(AppTab.medals.rawValue, systemImage: AppTab.medals.icon) }
                        .badge(store.claimableMedalsCount > 0 ? store.claimableMedalsCount : 0)
                        .tag(AppTab.medals)
                }
                .accentColor(.neonCyan)
                .fullScreenCover(item: $activeStage) { stage in
                    CombatView(stage: stage, store: store) {
                        activeStage = nil
                    }
                }
                .sheet(item: $activeOverlay) { ov in
                    switch ov {
                    case .shop: ShopSheetView(store: store) { activeOverlay = .wheel }
                    case .wheel: FortuneWheelSheetView(store: store)
                    case .settings: SettingsSheetView(store: store)
                    case .roomEditor: RoomEditorSheetView(store: store)
                    case .cutscene: CutsceneSheetView()
                    case .lanLobby: LanLobbyView(store: store) { st in activeStage = st }
                    }
                }
            }

            if let msg = store.toast {
                VStack {
                    Text(msg)
                        .font(NeonFont.body(12, weight: .semibold))
                        .foregroundColor(.textPrimary)
                        .padding(.horizontal, 16).padding(.vertical, 10)
                        .background(Color.gunmetalElevated)
                        .overlay(RoundedRectangle(cornerRadius: 12).stroke(Color.neonCyan.opacity(0.6), lineWidth: 1))
                        .cornerRadius(12)
                        .padding(.top, 56)
                    Spacer()
                }
                .transition(.opacity)
            }
        }
    }
}
