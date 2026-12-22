import SwiftUI

extension Color {
    init(hex: String) {
        let cleaned = hex.trimmingCharacters(in: CharacterSet.alphanumerics.inverted)
        var int: UInt64 = 0
        Scanner(string: cleaned).scanHexInt64(&int)
        let r, g, b, a: Double
        if cleaned.count == 8 {
            a = Double((int >> 24) & 0xFF) / 255.0
            r = Double((int >> 16) & 0xFF) / 255.0
            g = Double((int >> 8) & 0xFF) / 255.0
            b = Double(int & 0xFF) / 255.0
        } else {
            a = 1.0
            r = Double((int >> 16) & 0xFF) / 255.0
            g = Double((int >> 8) & 0xFF) / 255.0
            b = Double(int & 0xFF) / 255.0
        }
        self.init(.sRGB, red: r, green: g, blue: b, opacity: a)
    }

    // Core Tactical Obsidian & Gunmetal Surfaces (exact from Android Color.kt)
    static let voidBlack = Color(hex: "#090D16")
    static let gunmetalDark = Color(hex: "#111827")
    static let gunmetalSurface = Color(hex: "#172033")
    static let gunmetalElevated = Color(hex: "#1F2B42")
    static let slateBorder = Color(hex: "#2E3C57")

    // Primary Accents
    static let neonCyan = Color(hex: "#22D3EE")
    static let neonCyanDim = Color(hex: "#0E7490")
    static let plasmaViolet = Color(hex: "#A855F7")
    static let plasmaVioletDim = Color(hex: "#6B21A8")

    // Currencies & Semantic
    static let coinGold = Color(hex: "#FBBF24")
    static let coinGoldDark = Color(hex: "#78350F")
    static let gemEmerald = Color(hex: "#10F4B2")
    static let gemEmeraldDark = Color(hex: "#064E3B")
    static let dangerCrimson = Color(hex: "#EF4444")
    static let healthGreen = Color(hex: "#22C55E")
    static let staminaSky = Color(hex: "#38BDF8")
    static let warningAmber = Color(hex: "#F59E0B")
    static let wormholeMagenta = Color(hex: "#FF4CE6")

    // Text
    static let textPrimary = Color(hex: "#F8FAFC")
    static let textSecondary = Color(hex: "#94A3B8")
    static let textMuted = Color(hex: "#64748B")
}

enum NeonFont {
    static func display(_ size: CGFloat, weight: Font.Weight = .bold) -> Font {
        .custom("SpaceGrotesk-Bold", size: size).weight(weight)
    }

    static func body(_ size: CGFloat, weight: Font.Weight = .regular) -> Font {
        .custom("PlusJakartaSans-Regular", size: size).weight(weight)
    }

    static func mono(_ size: CGFloat, weight: Font.Weight = .bold) -> Font {
        .custom("JetBrainsMono-Regular", size: size).weight(weight)
    }
}

struct CurrencyHeaderBar: View {
    let title: String
    let subtitle: String
    let coins: Int
    let gems: Int
    let audioEnabled: Bool
    let onToggleAudio: () -> Void
    let onOpenSettings: () -> Void

    var body: some View {
        HStack(spacing: 10) {
            VStack(alignment: .leading, spacing: 2) {
                Text(title)
                    .font(NeonFont.display(18, weight: .bold))
                    .foregroundColor(.textPrimary)
                    .lineLimit(1)
                Text(subtitle)
                    .font(NeonFont.body(11))
                    .foregroundColor(.textSecondary)
                    .lineLimit(1)
            }
            Spacer(minLength: 4)
            HStack(spacing: 6) {
                HStack(spacing: 4) {
                    Image(systemName: "dollarsign.circle.fill")
                        .font(.system(size: 13))
                        .foregroundColor(.coinGold)
                    Text("\(coins.formatted())")
                        .font(NeonFont.mono(12, weight: .bold))
                        .foregroundColor(.coinGold)
                }
                .padding(.horizontal, 8)
                .padding(.vertical, 6)
                .background(Color.gunmetalSurface)
                .overlay(RoundedRectangle(cornerRadius: 10).stroke(Color.coinGold.opacity(0.35), lineWidth: 1))
                .cornerRadius(10)

                HStack(spacing: 4) {
                    Image(systemName: "diamond.fill")
                        .font(.system(size: 12))
                        .foregroundColor(.gemEmerald)
                    Text("\(gems.formatted())")
                        .font(NeonFont.mono(12, weight: .bold))
                        .foregroundColor(.gemEmerald)
                }
                .padding(.horizontal, 8)
                .padding(.vertical, 6)
                .background(Color.gunmetalSurface)
                .overlay(RoundedRectangle(cornerRadius: 10).stroke(Color.gemEmerald.opacity(0.35), lineWidth: 1))
                .cornerRadius(10)

                Button(action: onToggleAudio) {
                    Image(systemName: audioEnabled ? "speaker.wave.2.fill" : "speaker.slash.fill")
                        .font(.system(size: 14))
                        .foregroundColor(audioEnabled ? .neonCyan : .textMuted)
                        .frame(width: 34, height: 34)
                        .background(Color.gunmetalSurface)
                        .overlay(RoundedRectangle(cornerRadius: 10).stroke(Color.slateBorder, lineWidth: 1))
                        .cornerRadius(10)
                }

                Button(action: onOpenSettings) {
                    Image(systemName: "gearshape.fill")
                        .font(.system(size: 14))
                        .foregroundColor(.textSecondary)
                        .frame(width: 34, height: 34)
                        .background(Color.gunmetalSurface)
                        .overlay(RoundedRectangle(cornerRadius: 10).stroke(Color.slateBorder, lineWidth: 1))
                        .cornerRadius(10)
                }
            }
        }
        .padding(.horizontal, 14)
        .padding(.vertical, 10)
        .background(Color.voidBlack.opacity(0.95))
        .overlay(Rectangle().frame(height: 1).foregroundColor(Color.slateBorder.opacity(0.7)), alignment: .bottom)
    }
}
