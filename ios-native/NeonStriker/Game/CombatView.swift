import Combine
import SwiftUI

struct CombatView: View {
    let stage: StageSpec
    @ObservedObject var store: PlayerProfileStore
    let onExit: () -> Void

    @StateObject private var engine: CombatEngine
    @State private var moveVec: CGVector = .zero
    @State private var aimVec: CGVector = .zero
    @State private var isFiring = false
    @State private var moveOrigin: CGPoint?
    @State private var moveKnob: CGPoint = .zero
    @State private var aimOrigin: CGPoint?
    @State private var aimKnob: CGPoint = .zero
    @State private var reported = false
    @State private var showRestartConfirm = false
    private let timer = Timer.publish(every: 1.0 / 60.0, on: .main, in: .common).autoconnect()
    private let stickRadius: CGFloat = 54

    init(stage: StageSpec, store: PlayerProfileStore, onExit: @escaping () -> Void) {
        self.stage = stage
        self.store = store
        self.onExit = onExit
        _engine = StateObject(wrappedValue: CombatEngine(stage: stage, store: store))
    }

    var body: some View {
        ZStack {
            Color.voidBlack.ignoresSafeArea()

            // IDENTICAL Android Sprite Rendering Canvas
            Canvas { context, size in
                let scale = max(size.width / ArenaLayout.width, size.height / ArenaLayout.height) * 0.92
                let clamped = min(max(scale, 0.72), 1.35)
                let halfW = size.width / (2 * clamped)
                let halfH = size.height / (2 * clamped)
                let camX = ArenaLayout.width > halfW * 2 ? min(max(engine.px, halfW), ArenaLayout.width - halfW) : ArenaLayout.width / 2
                let camY = ArenaLayout.height > halfH * 2 ? min(max(engine.py, halfH), ArenaLayout.height - halfH) : ArenaLayout.height / 2

                func pt(_ wx: Double, _ wy: Double) -> CGPoint {
                    CGPoint(x: (wx - camX) * clamped + size.width / 2, y: (wy - camY) * clamped + size.height / 2)
                }

                // Arena floor & grid
                let floorRect = CGRect(origin: pt(0, 0), size: CGSize(width: ArenaLayout.width * clamped, height: ArenaLayout.height * clamped))
                context.fill(Path(floorRect), with: .color(stage.arenaBg))
                var grid = Path()
                for x in stride(from: 0.0, through: ArenaLayout.width, by: 60.0) {
                    grid.move(to: pt(x, 0)); grid.addLine(to: pt(x, ArenaLayout.height))
                }
                for y in stride(from: 0.0, through: ArenaLayout.height, by: 60.0) {
                    grid.move(to: pt(0, y)); grid.addLine(to: pt(ArenaLayout.width, y))
                }
                context.stroke(grid, with: .color(stage.gridColor), lineWidth: 1)
                context.stroke(Path(floorRect), with: .color(stage.accentColor), lineWidth: 3)

                // Obstacles
                for o in stage.obstacles {
                    let r = CGRect(origin: pt(o.x, o.y), size: CGSize(width: o.w * clamped, height: o.h * clamped))
                    context.fill(Path(r), with: .color(.gunmetalElevated))
                    context.stroke(Path(r), with: .color(stage.accentColor.opacity(0.45)), lineWidth: 1.5)
                }

                // Shockwaves
                for sw in engine.shockwaves {
                    let c = pt(sw.x, sw.y)
                    let rad = sw.radius * clamped
                    let alpha = max(0, sw.life / sw.maxLife)
                    context.stroke(
                        Path(ellipseIn: CGRect(x: c.x - rad, y: c.y - rad, width: rad * 2, height: rad * 2)),
                        with: .color(sw.color.opacity(alpha)), lineWidth: 4 * alpha + 1
                    )
                }

                // Pickups
                for p in engine.pickups {
                    let c = pt(p.x, p.y)
                    if p.kind == "COIN" {
                        context.fill(Path(ellipseIn: CGRect(x: c.x - 7, y: c.y - 7, width: 14, height: 14)), with: .color(.coinGold))
                    } else if p.kind == "GEM" {
                        var diamond = Path()
                        diamond.move(to: CGPoint(x: c.x, y: c.y - 9))
                        diamond.addLine(to: CGPoint(x: c.x + 7, y: c.y))
                        diamond.addLine(to: CGPoint(x: c.x, y: c.y + 9))
                        diamond.addLine(to: CGPoint(x: c.x - 7, y: c.y))
                        diamond.closeSubpath()
                        context.fill(diamond, with: .color(.gemEmerald))
                    } else {
                        context.fill(Path(CGRect(x: c.x - 8, y: c.y - 8, width: 16, height: 16)), with: .color(.healthGreen))
                    }
                }

                // Exact Android Bullet Sprites (Black Hole, Wormhole, Vortex Beam, Rail, Standard)
                for b in engine.bullets {
                    let pNow = pt(b.x, b.y)
                    let pPrev = pt(b.prevX, b.prevY)
                    switch b.physicsType {
                    case .BLACK_HOLE_PULSE:
                        let spinR = b.radius * 1.85 + 2 * sin(engine.frameTick * 0.25)
                        context.fill(Path(ellipseIn: CGRect(x: pNow.x - spinR - 4, y: pNow.y - spinR - 4, width: (spinR + 4) * 2, height: (spinR + 4) * 2)), with: .color(.plasmaViolet.opacity(0.32)))
                        context.stroke(Path(ellipseIn: CGRect(x: pNow.x - spinR, y: pNow.y - spinR, width: spinR * 2, height: spinR * 2)), with: .color(.plasmaViolet), lineWidth: 3)
                        context.fill(Path(ellipseIn: CGRect(x: pNow.x - b.radius, y: pNow.y - b.radius, width: b.radius * 2, height: b.radius * 2)), with: .color(.voidBlack))
                    case .WORMHOLE_VORTEX:
                        let r1 = b.radius * 1.9
                        let r2 = b.radius * 1.25 + 2.5 * cos(engine.frameTick * 0.3)
                        context.stroke(Path(ellipseIn: CGRect(x: pNow.x - r1, y: pNow.y - r1, width: r1 * 2, height: r1 * 2)), with: .color(.wormholeMagenta), lineWidth: 2.8)
                        context.stroke(Path(ellipseIn: CGRect(x: pNow.x - r2, y: pNow.y - r2, width: r2 * 2, height: r2 * 2)), with: .color(.neonCyan.opacity(0.85)), lineWidth: 2.2)
                        context.fill(Path(ellipseIn: CGRect(x: pNow.x - b.radius * 0.65, y: pNow.y - b.radius * 0.65, width: b.radius * 1.3, height: b.radius * 1.3)), with: .color(.voidBlack))
                    case .VORTEX_ENGINE_BEAM:
                        let spd = max(1, hypot(b.vx, b.vy))
                        let tail = CGPoint(x: pNow.x - (b.vx / spd) * 62, y: pNow.y - (b.vy / spd) * 62)
                        var trail = Path(); trail.move(to: tail); trail.addLine(to: pNow)
                        context.stroke(trail, with: .color(.plasmaViolet.opacity(0.45)), style: StrokeStyle(lineWidth: 14, lineCap: .round))
                        context.stroke(trail, with: .color(.neonCyan.opacity(0.9)), style: StrokeStyle(lineWidth: 7, lineCap: .round))
                    case .PIERCING_RAIL:
                        let spd = max(1, hypot(b.vx, b.vy))
                        let tail = CGPoint(x: pNow.x - (b.vx / spd) * 44, y: pNow.y - (b.vy / spd) * 44)
                        var trail = Path(); trail.move(to: tail); trail.addLine(to: pNow)
                        context.stroke(trail, with: .color(b.color), style: StrokeStyle(lineWidth: 6, lineCap: .round))
                    default:
                        var trail = Path(); trail.move(to: pPrev); trail.addLine(to: pNow)
                        context.stroke(trail, with: .color(b.color.opacity(0.55)), style: StrokeStyle(lineWidth: b.radius * 1.15, lineCap: .round))
                        context.fill(Path(ellipseIn: CGRect(x: pNow.x - b.radius, y: pNow.y - b.radius, width: b.radius * 2, height: b.radius * 2)), with: .color(b.color))
                        context.fill(Path(ellipseIn: CGRect(x: pNow.x - b.radius * 0.45, y: pNow.y - b.radius * 0.45, width: b.radius * 0.9, height: b.radius * 0.9)), with: .color(.white.opacity(0.85)))
                    }
                }

                // Dynamic Recoil Spread Cone (identical to Android)
                let pScreen = pt(engine.px, engine.py)
                let bloomRad = (engine.recoilBloomDegrees * 0.5) * .pi / 180.0
                var cone = Path()
                cone.move(to: pScreen)
                cone.addLine(to: CGPoint(x: pScreen.x + cos(engine.aimAngle - bloomRad) * 190 * clamped, y: pScreen.y + sin(engine.aimAngle - bloomRad) * 190 * clamped))
                cone.move(to: pScreen)
                cone.addLine(to: CGPoint(x: pScreen.x + cos(engine.aimAngle + bloomRad) * 190 * clamped, y: pScreen.y + sin(engine.aimAngle + bloomRad) * 190 * clamped))
                context.stroke(cone, with: .color(engine.weapon.accentColor.opacity(0.38)), lineWidth: 2)

                // Exact Player Operative Sprite styled by PlayerShapeStyle
                let pr = engine.playerRadius * clamped
                let hull = engine.overdriveActive ? Color.plasmaViolet : engine.playerSkin.primaryColor
                let aura = engine.overdriveActive ? Color.plasmaViolet : engine.playerSkin.secondaryColor
                if engine.overdriveActive {
                    context.stroke(Path(ellipseIn: CGRect(x: pScreen.x - pr - 16, y: pScreen.y - pr - 16, width: (pr + 16) * 2, height: (pr + 16) * 2)), with: .color(.plasmaViolet.opacity(0.8)), lineWidth: 3)
                }
                context.fill(Path(ellipseIn: CGRect(x: pScreen.x - pr - 10, y: pScreen.y - pr - 10, width: (pr + 10) * 2, height: (pr + 10) * 2)), with: .color(aura.opacity(0.24)))

                switch engine.playerSkin.shapeStyle {
                case .vanguardRing:
                    context.fill(Path(ellipseIn: CGRect(x: pScreen.x - pr, y: pScreen.y - pr, width: pr * 2, height: pr * 2)), with: .color(hull))
                    context.stroke(Path(ellipseIn: CGRect(x: pScreen.x - pr, y: pScreen.y - pr, width: pr * 2, height: pr * 2)), with: .color(aura), lineWidth: 2.5)
                case .deltaInterceptor:
                    var delta = Path()
                    delta.move(to: CGPoint(x: pScreen.x + cos(engine.aimAngle) * pr * 1.25, y: pScreen.y + sin(engine.aimAngle) * pr * 1.25))
                    delta.addLine(to: CGPoint(x: pScreen.x + cos(engine.aimAngle + 2.35) * pr * 1.15, y: pScreen.y + sin(engine.aimAngle + 2.35) * pr * 1.15))
                    delta.addLine(to: CGPoint(x: pScreen.x - cos(engine.aimAngle) * pr * 0.65, y: pScreen.y - sin(engine.aimAngle) * pr * 0.65))
                    delta.addLine(to: CGPoint(x: pScreen.x + cos(engine.aimAngle - 2.35) * pr * 1.15, y: pScreen.y + sin(engine.aimAngle - 2.35) * pr * 1.15))
                    delta.closeSubpath()
                    context.fill(delta, with: .color(hull))
                    context.stroke(delta, with: .color(aura), lineWidth: 2.5)
                case .hexAegis:
                    var hex = Path()
                    for i in 0..<6 {
                        let a = engine.aimAngle + Double(i) * .pi / 3.0
                        let q = CGPoint(x: pScreen.x + cos(a) * pr * 1.08, y: pScreen.y + sin(a) * pr * 1.08)
                        if i == 0 { hex.move(to: q) } else { hex.addLine(to: q) }
                    }
                    hex.closeSubpath()
                    context.fill(hex, with: .color(hull))
                    context.stroke(hex, with: .color(aura), lineWidth: 3)
                case .titanArmor:
                    var oct = Path()
                    for i in 0..<8 {
                        let a = engine.aimAngle + Double(i) * .pi / 4.0
                        let q = CGPoint(x: pScreen.x + cos(a) * pr * 1.06, y: pScreen.y + sin(a) * pr * 1.06)
                        if i == 0 { oct.move(to: q) } else { oct.addLine(to: q) }
                    }
                    oct.closeSubpath()
                    context.fill(oct, with: .color(hull))
                    context.stroke(oct, with: .color(aura), lineWidth: 3.5)
                case .genesisPrism:
                    var star = Path()
                    for i in 0..<10 {
                        let rr = (i % 2 == 0) ? pr * 1.25 : pr * 0.62
                        let a = engine.aimAngle + Double(i) * .pi / 5.0
                        let q = CGPoint(x: pScreen.x + cos(a) * rr, y: pScreen.y + sin(a) * rr)
                        if i == 0 { star.move(to: q) } else { star.addLine(to: q) }
                    }
                    star.closeSubpath()
                    context.fill(star, with: .color(hull))
                    context.stroke(star, with: .color(.white.opacity(0.85)), lineWidth: 2)
                }

                // Gun barrel + muzzle flash
                let bx = pScreen.x + cos(engine.aimAngle) * (pr + 14)
                let by = pScreen.y + sin(engine.aimAngle) * (pr + 14)
                var barrel = Path(); barrel.move(to: pScreen); barrel.addLine(to: CGPoint(x: bx, y: by))
                context.stroke(barrel, with: .color(engine.gunFinishColor), style: StrokeStyle(lineWidth: 8, lineCap: .round))
                if engine.muzzleFlash > 0 {
                    context.fill(Path(ellipseIn: CGRect(x: bx - 8, y: by - 8, width: 16, height: 16)), with: .color(.yellow))
                }

                // Enemies
                for e in engine.enemies {
                    let c = pt(e.x, e.y)
                    let er = e.radius * clamped
                    let col = e.hitFlash > 0 ? Color.white : e.color
                    if e.kind == .SHIELD_BRUTE || e.kind == .APEX_BOSS {
                        var hex = Path()
                        for i in 0..<6 {
                            let a = e.angle + Double(i) * .pi / 3.0
                            let q = CGPoint(x: c.x + cos(a) * er, y: c.y + sin(a) * er)
                            if i == 0 { hex.move(to: q) } else { hex.addLine(to: q) }
                        }
                        hex.closeSubpath()
                        context.fill(hex, with: .color(col))
                    } else if e.kind == .RANGER || e.kind == .BOMBER {
                        var tri = Path()
                        tri.move(to: CGPoint(x: c.x + cos(e.angle) * er, y: c.y + sin(e.angle) * er))
                        tri.addLine(to: CGPoint(x: c.x + cos(e.angle + 2.4) * er, y: c.y + sin(e.angle + 2.4) * er))
                        tri.addLine(to: CGPoint(x: c.x + cos(e.angle - 2.4) * er, y: c.y + sin(e.angle - 2.4) * er))
                        tri.closeSubpath()
                        context.fill(tri, with: .color(col))
                    } else {
                        context.fill(Path(ellipseIn: CGRect(x: c.x - er, y: c.y - er, width: er * 2, height: er * 2)), with: .color(col))
                    }
                    if e.hp < e.maxHp || e.kind == .APEX_BOSS {
                        let bw = er * 2
                        context.fill(Path(CGRect(x: c.x - bw / 2, y: c.y - er - 10, width: bw, height: 5)), with: .color(.black.opacity(0.75)))
                        context.fill(Path(CGRect(x: c.x - bw / 2, y: c.y - er - 10, width: bw * max(0, e.hp / e.maxHp), height: 5)), with: .color(col))
                    }
                }
            }
            .ignoresSafeArea()

            // Twin-Stick Multi-Touch Virtual Joysticks (Left = Move, Right = Aim & Fire)
            HStack(spacing: 0) {
                Color.clear.contentShape(Rectangle())
                    .gesture(DragGesture(minimumDistance: 0)
                        .onChanged { val in
                            if moveOrigin == nil { moveOrigin = val.startLocation }
                            let dx = val.location.x - (moveOrigin?.x ?? val.startLocation.x)
                            let dy = val.location.y - (moveOrigin?.y ?? val.startLocation.y)
                            let d = hypot(dx, dy)
                            let cl = min(d, stickRadius)
                            let nx = d > 0.01 ? dx / d : 0
                            let ny = d > 0.01 ? dy / d : 0
                            moveKnob = CGPoint(x: nx * cl, y: ny * cl)
                            moveVec = CGVector(dx: (nx * cl) / stickRadius, dy: (ny * cl) / stickRadius)
                        }
                        .onEnded { _ in moveOrigin = nil; moveKnob = .zero; moveVec = .zero }
                    )
                Color.clear.contentShape(Rectangle())
                    .gesture(DragGesture(minimumDistance: 0)
                        .onChanged { val in
                            if aimOrigin == nil { aimOrigin = val.startLocation }
                            let dx = val.location.x - (aimOrigin?.x ?? val.startLocation.x)
                            let dy = val.location.y - (aimOrigin?.y ?? val.startLocation.y)
                            let d = hypot(dx, dy)
                            let cl = min(d, stickRadius)
                            let nx = d > 0.01 ? dx / d : 0
                            let ny = d > 0.01 ? dy / d : 0
                            aimKnob = CGPoint(x: nx * cl, y: ny * cl)
                            if d > 8 { aimVec = CGVector(dx: nx, dy: ny) }
                            isFiring = true
                        }
                        .onEnded { _ in aimOrigin = nil; aimKnob = .zero; isFiring = false }
                    )
            }
            .ignoresSafeArea()

            // Floating Joystick Rings
            if let mo = moveOrigin {
                Circle().stroke(Color.neonCyan.opacity(0.75), lineWidth: 2)
                    .frame(width: stickRadius * 2, height: stickRadius * 2)
                    .position(mo)
                Circle().fill(Color.neonCyan.opacity(0.85))
                    .frame(width: 44, height: 44)
                    .position(x: mo.x + moveKnob.x, y: mo.y + moveKnob.y)
            }
            if let ao = aimOrigin {
                Circle().stroke(Color.dangerCrimson.opacity(0.75), lineWidth: 2)
                    .frame(width: stickRadius * 2, height: stickRadius * 2)
                    .position(ao)
                Circle().fill(Color.dangerCrimson.opacity(0.85))
                    .frame(width: 44, height: 44)
                    .position(x: ao.x + aimKnob.x, y: ao.y + aimKnob.y)
            }

            // Top HUD
            VStack {
                HStack(alignment: .top, spacing: 8) {
                    VStack(alignment: .leading, spacing: 4) {
                        HStack {
                            Text("HP \(Int(engine.hp))/\(Int(engine.maxHp))")
                                .font(NeonFont.mono(11, weight: .bold))
                                .foregroundColor(.textPrimary)
                            Spacer()
                            Text("\(Int(engine.stamina))%")
                                .font(NeonFont.mono(11, weight: .bold))
                                .foregroundColor(.staminaSky)
                        }
                        GeometryReader { geo in
                            ZStack(alignment: .leading) {
                                Capsule().fill(Color.gunmetalSurface)
                                Capsule().fill(engine.hp / engine.maxHp < 0.3 ? Color.dangerCrimson : Color.healthGreen)
                                    .frame(width: geo.size.width * max(0, min(1, engine.hp / engine.maxHp)))
                            }
                        }.frame(height: 8)
                        GeometryReader { geo in
                            ZStack(alignment: .leading) {
                                Capsule().fill(Color.gunmetalSurface)
                                Capsule().fill(Color.staminaSky)
                                    .frame(width: geo.size.width * max(0, min(1, engine.stamina / 100)))
                            }
                        }.frame(height: 5)
                    }
                    .padding(8)
                    .frame(width: 170)
                    .background(Color.voidBlack.opacity(0.82))
                    .cornerRadius(14)

                    Spacer()

                    VStack(spacing: 2) {
                        Text(stage.isEndless ? "WAVE \(engine.waveIndex + 1) · ∞" : "WAVE \(engine.waveIndex + 1)/\(stage.waves.count)")
                            .font(NeonFont.mono(11, weight: .bold))
                            .foregroundColor(.neonCyan)
                        Text("\(engine.enemiesRemaining) LEFT · \(engine.coinsEarned)C · \(engine.gemsEarned)G")
                            .font(NeonFont.mono(10))
                            .foregroundColor(.textSecondary)
                    }
                    .padding(.horizontal, 10)
                    .padding(.vertical, 6)
                    .background(Color.voidBlack.opacity(0.82))
                    .cornerRadius(12)

                    Spacer()

                    Button {
                        engine.isPaused.toggle()
                    } label: {
                        Image(systemName: "pause.fill")
                            .foregroundColor(.textPrimary)
                            .frame(width: 40, height: 40)
                            .background(Color.voidBlack.opacity(0.82))
                            .cornerRadius(12)
                    }
                }
                .padding(.horizontal, 12)
                .padding(.top, 8)

                Spacer()

                // Exact Android Bottom Action Cluster: BOOST, DRIVE, RESTART, RELOAD
                VStack(spacing: 8) {
                    HStack(spacing: 8) {
                        Text(engine.weapon.name)
                            .font(NeonFont.body(11, weight: .semibold))
                            .foregroundColor(.textSecondary)
                            .lineLimit(1)
                        Text(engine.isReloading ? "RELOAD \(Int(engine.reloadProgress * 100))%" : (engine.overdriveActive ? "∞ MAG" : "\(engine.ammo)/\(engine.magSize)"))
                            .font(NeonFont.mono(12, weight: .bold))
                            .foregroundColor(engine.ammo <= 2 && !engine.isReloading ? .dangerCrimson : engine.weapon.accentColor)
                    }
                    .padding(.horizontal, 12)
                    .padding(.vertical, 5)
                    .background(Color.voidBlack.opacity(0.85))
                    .cornerRadius(12)

                    HStack(spacing: 8) {
                        ActionButton(icon: "bolt.fill", label: "BOOST", color: engine.stamina >= engine.boostCost ? .staminaSky : .textMuted) {
                            engine.triggerDash(moveX: Double(moveVec.dx), moveY: Double(moveVec.dy))
                        }
                        ActionButton(
                            icon: engine.overdriveUnlocked ? "sparkles" : "lock.fill",
                            label: !engine.overdriveUnlocked ? "5G LOCK" : (engine.overdriveActive ? String(format: "%.1fs", engine.overdriveRemaining) : (engine.overdriveCooldown > 0 ? "\(Int(ceil(engine.overdriveCooldown)))s" : "DRIVE")),
                            color: engine.overdriveUnlocked && (engine.overdriveActive || engine.overdriveCooldown <= 0) ? .plasmaViolet : .textMuted
                        ) {
                            engine.triggerOverdrive()
                        }
                        ActionButton(icon: "arrow.counterclockwise", label: "RESTART", color: .warningAmber) {
                            showRestartConfirm = true
                        }
                        Button { engine.triggerReload() } label: {
                            Image(systemName: "arrow.clockwise")
                                .font(.system(size: 18, weight: .bold))
                                .foregroundColor(engine.isReloading ? .textMuted : engine.weapon.accentColor)
                                .frame(width: 54, height: 54)
                                .background(Color.gunmetalSurface.opacity(0.9))
                                .overlay(RoundedRectangle(cornerRadius: 14).stroke(engine.weapon.accentColor.opacity(0.7), lineWidth: 1.5))
                                .cornerRadius(14)
                        }
                    }
                }
                .padding(.bottom, 12)
            }

            // Pause Overlay
            if engine.isPaused && !engine.isFinished {
                Color.black.opacity(0.7).ignoresSafeArea()
                VStack(spacing: 12) {
                    Text("PAUSED").font(NeonFont.display(24)).foregroundColor(.textPrimary)
                    Button("Resume") { engine.isPaused = false }
                        .buttonStyle(PrimaryNeonButtonStyle())
                    if stage.isEndless {
                        Button("Extract & Keep Loot") { engine.isPaused = false; engine.extractEndless() }
                            .buttonStyle(SecondaryNeonButtonStyle(color: .gemEmerald))
                    }
                    Button("Exit to Menu", action: onExit)
                        .buttonStyle(SecondaryNeonButtonStyle(color: .textSecondary))
                }
                .padding(24)
                .background(Color.gunmetalDark)
                .cornerRadius(20)
                .padding(32)
            }

            if showRestartConfirm {
                Color.black.opacity(0.7).ignoresSafeArea()
                VStack(spacing: 14) {
                    Text("Restart Stage?").font(NeonFont.display(20)).foregroundColor(.textPrimary)
                    HStack(spacing: 10) {
                        Button("Cancel") { showRestartConfirm = false }.buttonStyle(SecondaryNeonButtonStyle(color: .textSecondary))
                        Button("Restart") {
                            showRestartConfirm = false
                            onExit()
                        }.buttonStyle(PrimaryNeonButtonStyle(bg: .warningAmber))
                    }
                }
                .padding(20)
                .background(Color.gunmetalDark)
                .cornerRadius(20)
                .padding(32)
            }

            // Victory / Defeat Summary
            if engine.isFinished {
                let s = engine.summary()
                Color.black.opacity(0.78).ignoresSafeArea()
                VStack(spacing: 14) {
                    Text(s.victory ? "SECTOR CLEARED" : "OPERATIVE DOWN")
                        .font(NeonFont.mono(12, weight: .bold))
                        .foregroundColor(s.victory ? .gemEmerald : .dangerCrimson)
                    Text(s.stageTitle).font(NeonFont.display(24)).foregroundColor(.textPrimary)
                    HStack(spacing: 20) {
                        VStack { Text("\(s.score)").font(NeonFont.mono(18)).foregroundColor(.textPrimary); Text("Score").font(.caption).foregroundColor(.textSecondary) }
                        VStack { Text("\(s.kills)").font(NeonFont.mono(18)).foregroundColor(.neonCyan); Text("Kills").font(.caption).foregroundColor(.textSecondary) }
                        VStack { Text("\(s.elapsedSec)s").font(NeonFont.mono(18)).foregroundColor(.plasmaViolet); Text("Time").font(.caption).foregroundColor(.textSecondary) }
                    }
                    HStack(spacing: 18) {
                        Text("+\(s.coinsEarned) C").font(NeonFont.mono(15)).foregroundColor(.coinGold)
                        Text("+\(s.gemsEarned) G").font(NeonFont.mono(15)).foregroundColor(.gemEmerald)
                    }
                    Button("Return to Menu", action: onExit).buttonStyle(PrimaryNeonButtonStyle())
                }
                .padding(24)
                .background(Color.gunmetalDark)
                .overlay(RoundedRectangle(cornerRadius: 22).stroke(Color.slateBorder, lineWidth: 1))
                .cornerRadius(22)
                .padding(28)
            }
        }
        .onReceive(timer) { _ in
            engine.step(dtRaw: 1.0 / 60.0, moveX: Double(moveVec.dx), moveY: Double(moveVec.dy), aimX: Double(aimVec.dx), aimY: Double(aimVec.dy), firing: isFiring)
            if engine.isFinished && !reported {
                reported = true
                store.applyCombatResult(engine.summary())
            }
        }
    }
}

private struct ActionButton: View {
    let icon: String
    let label: String
    let color: Color
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            VStack(spacing: 2) {
                Image(systemName: icon).font(.system(size: 16, weight: .bold)).foregroundColor(color)
                Text(label).font(NeonFont.mono(9, weight: .bold)).foregroundColor(.textPrimary)
            }
            .frame(width: 66, height: 54)
            .background(color.opacity(0.2))
            .overlay(RoundedRectangle(cornerRadius: 14).stroke(color, lineWidth: 1.5))
            .cornerRadius(14)
        }
    }
}

struct PrimaryNeonButtonStyle: ButtonStyle {
    var bg: Color = .neonCyan
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(NeonFont.display(15, weight: .bold))
            .foregroundColor(.voidBlack)
            .frame(maxWidth: .infinity)
            .padding(.vertical, 12)
            .background(bg)
            .cornerRadius(14)
            .scaleEffect(configuration.isPressed ? 0.97 : 1)
    }
}

struct SecondaryNeonButtonStyle: ButtonStyle {
    var color: Color = .neonCyan
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(NeonFont.display(14, weight: .semibold))
            .foregroundColor(color)
            .frame(maxWidth: .infinity)
            .padding(.vertical, 11)
            .background(Color.gunmetalSurface)
            .overlay(RoundedRectangle(cornerRadius: 14).stroke(color.opacity(0.5), lineWidth: 1))
            .cornerRadius(14)
    }
}
