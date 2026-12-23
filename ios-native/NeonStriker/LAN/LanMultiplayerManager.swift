import Combine
import Foundation
import Network

struct LanDiscoveredRoom: Identifiable, Hashable {
    let id: String
    let name: String
    let hostName: String
    let endpoint: NWEndpoint
}

struct LanChatMessage: Identifiable {
    let id = UUID().uuidString
    let sender: String
    let text: String
    let timestamp = Date()
}

struct LanPacket: Codable {
    var type: String // "JOIN", "CHAT", "START", "STATE"
    var sender: String
    var text: String?
    var stageId: String?
}

@MainActor
final class LanMultiplayerManager: ObservableObject {
    static let serviceType = "_neonstriker._tcp"

    @Published var isHosting = false
    @Published var isConnected = false
    @Published var statusText = "Idle — Host a room or scan local Wi-Fi"
    @Published var discoveredRooms: [LanDiscoveredRoom] = []
    @Published var connectedPeers: [String] = []
    @Published var chatMessages: [LanChatMessage] = []
    @Published var pendingStartStageId: String?

    private var listener: NWListener?
    private var browser: NWBrowser?
    private var hostConnections: [NWConnection] = []
    private var clientConnection: NWConnection?
    private var myCallsign: String = "Striker"

    func startHosting(roomName: String, callsign: String) {
        stopAll()
        myCallsign = callsign
        do {
            let params = NWParameters.tcp
            params.includePeerToPeer = true
            let listener = try NWListener(using: params)
            listener.service = NWListener.Service(name: "\(roomName) (\(callsign))", type: Self.serviceType)

            listener.stateUpdateHandler = { [weak self] state in
                Task { @MainActor in
                    switch state {
                    case .ready:
                        self?.isHosting = true
                        self?.isConnected = true
                        self?.connectedPeers = [callsign]
                        self?.statusText = "Hosting '\(roomName)' on Bonjour _neonstriker._tcp"
                    case .failed(let err):
                        self?.statusText = "Host error: \(err.localizedDescription)"
                    default:
                        break
                    }
                }
            }

            listener.newConnectionHandler = { [weak self] conn in
                Task { @MainActor in
                    self?.acceptConnection(conn)
                }
            }

            listener.start(queue: .global(qos: .userInitiated))
            self.listener = listener
        } catch {
            statusText = "Failed to start LAN host: \(error.localizedDescription)"
        }
    }

    private func acceptConnection(_ conn: NWConnection) {
        hostConnections.append(conn)
        conn.start(queue: .global(qos: .userInitiated))
        receiveLoop(on: conn)
    }

    func startDiscovery() {
        browser?.cancel()
        discoveredRooms = []
        statusText = "Scanning local Wi-Fi for _neonstriker._tcp..."

        let params = NWParameters.tcp
        params.includePeerToPeer = true
        let browser = NWBrowser(for: .bonjour(type: Self.serviceType, domain: nil), using: params)
        browser.browseResultsChangedHandler = { [weak self] results, _ in
            Task { @MainActor in
                self?.discoveredRooms = results.compactMap { res in
                    if case let .service(name, _, _, _) = res.endpoint {
                        return LanDiscoveredRoom(id: name, name: name, hostName: "LAN Host", endpoint: res.endpoint)
                    }
                    return nil
                }
            }
        }
        browser.start(queue: .global(qos: .userInitiated))
        self.browser = browser
    }

    func joinRoom(_ room: LanDiscoveredRoom, callsign: String) {
        stopAll()
        myCallsign = callsign
        let params = NWParameters.tcp
        params.includePeerToPeer = true
        let conn = NWConnection(to: room.endpoint, using: params)
        connectClient(conn, label: room.name)
    }

    func joinByIP(_ hostIP: String, port: UInt16 = 45454, callsign: String) {
        stopAll()
        myCallsign = callsign
        guard let nwPort = NWEndpoint.Port(rawValue: port) else {
            statusText = "Invalid port"
            return
        }
        let conn = NWConnection(host: NWEndpoint.Host(hostIP), port: nwPort, using: .tcp)
        connectClient(conn, label: "\(hostIP):\(port)")
    }

    private func connectClient(_ conn: NWConnection, label: String) {
        clientConnection = conn
        conn.stateUpdateHandler = { [weak self] state in
            Task { @MainActor in
                switch state {
                case .ready:
                    self?.isConnected = true
                    self?.statusText = "Connected to \(label)"
                    self?.send(packet: LanPacket(type: "JOIN", sender: self?.myCallsign ?? "Striker"))
                case .failed(let err):
                    self?.statusText = "Connection failed: \(err.localizedDescription)"
                    self?.isConnected = false
                default:
                    break
                }
            }
        }
        conn.start(queue: .global(qos: .userInitiated))
        receiveLoop(on: conn)
    }

    func sendChat(_ text: String) {
        let clean = text.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !clean.isEmpty else { return }
        chatMessages.append(LanChatMessage(sender: myCallsign, text: clean))
        send(packet: LanPacket(type: "CHAT", sender: myCallsign, text: clean))
    }

    func broadcastStart(stageId: String) {
        pendingStartStageId = stageId
        send(packet: LanPacket(type: "START", sender: myCallsign, stageId: stageId))
    }

    private func send(packet: LanPacket) {
        guard var data = try? JSONEncoder().encode(packet) else { return }
        data.append(0x0A) // newline-delimited JSON matching Android LanMultiplayerManager
        if isHosting {
            for c in hostConnections {
                c.send(content: data, completion: .contentProcessed { _ in })
            }
        } else {
            clientConnection?.send(content: data, completion: .contentProcessed { _ in })
        }
    }

    private func receiveLoop(on conn: NWConnection) {
        conn.receive(minimumIncompleteLength: 1, maximumLength: 65536) { [weak self] data, _, isComplete, error in
            if let data, let text = String(data: data, encoding: .utf8) {
                for line in text.split(separator: "\n") {
                    if let lineData = String(line).data(using: .utf8),
                       let packet = try? JSONDecoder().decode(LanPacket.self, from: lineData) {
                        Task { @MainActor in
                            self?.handlePacket(packet)
                        }
                    }
                }
            }
            if !isComplete && error == nil {
                Task { @MainActor in
                    self?.receiveLoop(on: conn)
                }
            }
        }
    }

    private func handlePacket(_ packet: LanPacket) {
        switch packet.type {
        case "JOIN":
            if !connectedPeers.contains(packet.sender) {
                connectedPeers.append(packet.sender)
            }
            chatMessages.append(LanChatMessage(sender: "SYSTEM", text: "\(packet.sender) joined the lobby"))
        case "CHAT":
            if let msg = packet.text {
                chatMessages.append(LanChatMessage(sender: packet.sender, text: msg))
            }
        case "START":
            if let stageId = packet.stageId {
                pendingStartStageId = stageId
            }
        default:
            break
        }
    }

    func stopAll() {
        listener?.cancel(); listener = nil
        browser?.cancel(); browser = nil
        hostConnections.forEach { $0.cancel() }; hostConnections = []
        clientConnection?.cancel(); clientConnection = nil
        isHosting = false
        isConnected = false
        connectedPeers = []
    }
}
