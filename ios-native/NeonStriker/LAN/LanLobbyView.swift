import SwiftUI

struct LanLobbyView: View {
    @ObservedObject var store: PlayerProfileStore
    @StateObject private var lan = LanMultiplayerManager()
    @State private var roomName = "Neon Squad"
    @State private var manualIP = "192.168.1."
    @State private var chatInput = ""
    let onLaunchStage: (StageSpec) -> Void
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        NavigationView {
            ScrollView {
                VStack(spacing: 14) {
                    VStack(alignment: .leading, spacing: 6) {
                        Text("LAN STATUS").font(NeonFont.mono(10)).foregroundColor(.neonCyan)
                        Text(lan.statusText).font(NeonFont.body(13)).foregroundColor(.textPrimary)
                        if !lan.connectedPeers.isEmpty {
                            Text("Players: \(lan.connectedPeers.joined(separator: ", "))")
                                .font(NeonFont.mono(11)).foregroundColor(.gemEmerald)
                        }
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .padding(14)
                    .background(Color.gunmetalDark)
                    .cornerRadius(16)

                    // Host Controls
                    VStack(spacing: 10) {
                        TextField("Room Name", text: $roomName)
                            .padding(10)
                            .background(Color.gunmetalSurface)
                            .foregroundColor(.textPrimary)
                            .cornerRadius(10)
                        HStack(spacing: 10) {
                            Button("Host LAN Room") {
                                lan.startHosting(roomName: roomName, callsign: store.profile.displayName)
                            }.buttonStyle(PrimaryNeonButtonStyle())
                            Button("Scan Wi-Fi") {
                                lan.startDiscovery()
                            }.buttonStyle(SecondaryNeonButtonStyle(color: .gemEmerald))
                        }
                    }
                    .padding(14)
                    .background(Color.gunmetalDark)
                    .cornerRadius(16)

                    // Discovered Nearby Rooms
                    if !lan.discoveredRooms.isEmpty {
                        VStack(alignment: .leading, spacing: 8) {
                            Text("Nearby Rooms (Bonjour)").font(NeonFont.display(14)).foregroundColor(.textPrimary)
                            ForEach(lan.discoveredRooms) { room in
                                HStack {
                                    Text(room.name).font(NeonFont.body(13, weight: .semibold)).foregroundColor(.textPrimary)
                                    Spacer()
                                    Button("Join") {
                                        lan.joinRoom(room, callsign: store.profile.displayName)
                                    }
                                    .font(NeonFont.mono(12, weight: .bold))
                                    .foregroundColor(.voidBlack)
                                    .padding(.horizontal, 12).padding(.vertical, 6)
                                    .background(Color.neonCyan).cornerRadius(8)
                                }
                                .padding(10).background(Color.gunmetalSurface).cornerRadius(10)
                            }
                        }
                        .padding(14).background(Color.gunmetalDark).cornerRadius(16)
                    }

                    // Manual IP Join
                    HStack(spacing: 8) {
                        TextField("Host IP", text: $manualIP)
                            .keyboardType(.decimalPad)
                            .padding(10).background(Color.gunmetalSurface).foregroundColor(.textPrimary).cornerRadius(10)
                        Button("Join IP") {
                            lan.joinByIP(manualIP, callsign: store.profile.displayName)
                        }
                        .font(NeonFont.mono(12, weight: .bold))
                        .foregroundColor(.voidBlack)
                        .padding(.horizontal, 14).padding(.vertical, 10)
                        .background(Color.plasmaViolet).cornerRadius(10)
                    }
                    .padding(14).background(Color.gunmetalDark).cornerRadius(16)

                    // Lobby Chat
                    VStack(alignment: .leading, spacing: 8) {
                        Text("Squad Chat").font(NeonFont.display(14)).foregroundColor(.textPrimary)
                        ForEach(lan.chatMessages) { msg in
                            Text("\(msg.sender): \(msg.text)")
                                .font(NeonFont.body(12)).foregroundColor(.textSecondary)
                        }
                        HStack {
                            TextField("Message...", text: $chatInput)
                                .padding(9).background(Color.gunmetalSurface).foregroundColor(.textPrimary).cornerRadius(10)
                            Button("Send") {
                                lan.sendChat(chatInput); chatInput = ""
                            }
                            .padding(.horizontal, 12).padding(.vertical, 9)
                            .background(Color.neonCyan).foregroundColor(.voidBlack).cornerRadius(10)
                        }
                    }
                    .padding(14).background(Color.gunmetalDark).cornerRadius(16)

                    if lan.isHosting {
                        Button("Launch Co-Op Match (Neon Courtyard)") {
                            lan.broadcastStart(stageId: "stage_1")
                            onLaunchStage(StageCatalog.story[0])
                            dismiss()
                        }.buttonStyle(PrimaryNeonButtonStyle(bg: .gemEmerald))
                    }
                }
                .padding(16)
            }
            .background(Color.voidBlack.ignoresSafeArea())
            .navigationTitle("LAN Multiplayer")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Close") { lan.stopAll(); dismiss() }.foregroundColor(.neonCyan)
                }
            }
            .onChange(of: lan.pendingStartStageId) { id in
                if let id, let stage = StageCatalog.story.first(where: { $0.id == id }) {
                    onLaunchStage(stage)
                    dismiss()
                }
            }
        }
    }
}
