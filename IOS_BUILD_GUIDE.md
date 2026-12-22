# Native iOS Xcode & `.ipa` Build Guide — Neon Striker

The native Swift / SwiftUI iOS project lives inside **`ios-native/`** and includes:
- **`ios-native/project.yml`** — XcodeGen manifest that generates `NeonStriker.xcodeproj` cleanly.
- **All 34 exact weapons** (`WeaponModels.swift`) with recoil patterns and physics types.
- **Identical sprites** (`CombatView.swift`) matching the Android canvas: all 5 player skin shapes (`vanguardRing`, `deltaInterceptor`, `hexAegis`, `titanArmor`, `genesisPrism`), `BLACK_HOLE_PULSE`, `WORMHOLE_VORTEX`, `VORTEX_ENGINE_BEAM`, `PIERCING_RAIL` trails, and dynamic recoil spread sight cone.
- **Native LAN Multiplayer** (`LanMultiplayerManager.swift` & `LanLobbyView.swift`) using Apple's `Network.framework` and Bonjour `_neonstriker._tcp` discovery (compatible with local Wi-Fi hosting, auto-scan, manual IP join, squad chat, and co-op launch).
- **Original assets & fonts** bundled in `ios-native/NeonStriker/Assets.xcassets/` (including 1024×1024 `AppIcon`) and `ios-native/NeonStriker/Fonts/`.
- **Story Briefings TTS** using `AVSpeechSynthesizer` + native haptics.

## Option A: Build `.ipa` in the Cloud (No Mac Needed)
1. Push this project to GitHub.
2. Open the **Actions** tab → select **Build Native iOS IPA** → click **Run workflow**.
3. Download **`NeonStriker-Native-iOS-IPA`** from Artifacts to get **`NeonStriker-unsigned.ipa`**.
4. Install on your iPhone/iPad using **Sideloadly** or **AltStore** (or add the 4 `APPLE_*` secrets under **Settings → Secrets and variables → Actions** for a signed `.ipa`).

## Option B: Open Directly in Xcode on a Mac
```bash
brew install xcodegen
cd ios-native
xcodegen generate
open NeonStriker.xcodeproj
```
Then select your Apple ID / Team in **Signing & Capabilities** and run directly on your iPhone or archive a signed `.ipa`.
