import AudioToolbox
import AVFoundation
import UIKit

final class SoundEngine {
    static let shared = SoundEngine()
    var enabled = true
    var haptics = true

    private let tts = AVSpeechSynthesizer()
    private let lightImpact = UIImpactFeedbackGenerator(style: .light)
    private let heavyImpact = UIImpactFeedbackGenerator(style: .heavy)
    private let notifFeedback = UINotificationFeedbackGenerator()

    private init() {
        try? AVAudioSession.sharedInstance().setCategory(.ambient, mode: .default, options: [.mixWithOthers])
        try? AVAudioSession.sharedInstance().setActive(true)
    }

    private func playSystemSound(_ id: SystemSoundID) {
        guard enabled else { return }
        AudioServicesPlaySystemSound(id)
    }

    func shoot() {
        playSystemSound(1104)
        if haptics { lightImpact.impactOccurred(intensity: 0.45) }
    }

    func kill() {
        playSystemSound(1057)
        if haptics { lightImpact.impactOccurred(intensity: 0.8) }
    }

    func pickup(isGem: Bool) {
        playSystemSound(isGem ? 1054 : 1103)
        if haptics && isGem { notifFeedback.notificationOccurred(.success) }
    }

    func dash() {
        playSystemSound(1105)
        if haptics { heavyImpact.impactOccurred(intensity: 0.7) }
    }

    func hitPlayer() {
        playSystemSound(1107)
        if haptics { heavyImpact.impactOccurred(intensity: 1.0) }
    }

    func click() {
        playSystemSound(1104)
    }

    func victory() {
        playSystemSound(1025)
        if haptics { notifFeedback.notificationOccurred(.success) }
    }

    func defeat() {
        playSystemSound(1006)
        if haptics { notifFeedback.notificationOccurred(.error) }
    }

    func speak(_ text: String) {
        guard enabled else { return }
        tts.stopSpeaking(at: .immediate)
        let utt = AVSpeechUtterance(string: text)
        utt.rate = 0.50
        utt.pitchMultiplier = 0.96
        tts.speak(utt)
    }

    func stopSpeech() {
        tts.stopSpeaking(at: .immediate)
    }
}
