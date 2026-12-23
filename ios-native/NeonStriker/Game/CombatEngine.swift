import Combine
import Foundation
import SwiftUI

struct ActiveBullet: Identifiable {
    let id = UUID().uuidString
    var x: Double
    var y: Double
    var prevX: Double
    var prevY: Double
    var vx: Double
    var vy: Double
    var radius: Double
    var damage: Double
    var color: Color
    var life: Double
    var maxLife: Double
    var isEnemy: Bool
    var pierceLeft: Int
    var bounceLeft: Int
    var splashRadius: Double
    var homingStrength: Double
    var physicsType: BulletPhysicsType
    var drag: Double
    var hitIds: Set<Int> = []
}

struct ActiveEnemy: Identifiable {
    let id: Int
    let kind: EnemyKind
    var x: Double
    var y: Double
    var hp: Double
    var maxHp: Double
    var radius: Double
    var speed: Double
    var contactDamage: Double
    var color: Color
    var shootTimer: Double
    var slowTimer: Double = 0
    var hitFlash: Double = 0
    var angle: Double = 0
}

struct ActivePickup: Identifiable {
    let id = UUID().uuidString
    var x: Double
    var y: Double
    let kind: String // "COIN", "GEM", "MEDKIT"
    let value: Int
    var life: Double
}

struct ShockwaveFx: Identifiable {
    let id = UUID().uuidString
    let x: Double
    let y: Double
    var radius: Double
    let maxRadius: Double
    let color: Color
    var life: Double
    let maxLife: Double
}

struct ParticleFx: Identifiable {
    let id = UUID().uuidString
    var x: Double
    var y: Double
    var vx: Double
    var vy: Double
    var size: Double
    var color: Color
    var life: Double
    let maxLife: Double
}

struct FloatingTextFx: Identifiable {
    let id = UUID().uuidString
    var x: Double
    var y: Double
    let text: String
    let color: Color
    var life: Double
    let maxLife: Double
    let isCrit: Bool
}

@MainActor
final class CombatEngine: ObservableObject {
    let stage: StageSpec
    let weapon: WeaponSpec
    let playerSkin: PlayerSkinSpec
    let gunFinishColor: Color

    @Published var px: Double = ArenaLayout.width / 2
    @Published var py: Double = ArenaLayout.height / 2 + 80
    @Published var aimAngle: Double = -.pi / 2
    @Published var hp: Double = 140
    @Published var maxHp: Double = 140
    @Published var stamina: Double = 100
    @Published var boostCost: Double = 40
    @Published var ammo: Int = 12
    @Published var magSize: Int = 12
    @Published var isReloading = false
    @Published var reloadProgress: Double = 1
    @Published var recoilBloomDegrees: Double = 4
    @Published var waveIndex = 0
    @Published var kills = 0
    @Published var score = 0
    @Published var coinsEarned = 0
    @Published var gemsEarned = 0
    @Published var elapsedSec: Double = 0
    @Published var overdriveUnlocked = false
    @Published var overdriveActive = false
    @Published var overdriveRemaining: Double = 0
    @Published var overdriveCooldown: Double = 0
    @Published var isFinished = false
    @Published var victory = false
    @Published var isPaused = false
    @Published var frameTick: Double = 0
    @Published var invulnTimer: Double = 0
    @Published var hitFlash: Double = 0
    @Published var muzzleFlash: Double = 0
    @Published var isDashing = false

    @Published var bullets: [ActiveBullet] = []
    @Published var enemies: [ActiveEnemy] = []
    @Published var pickups: [ActivePickup] = []
    @Published var shockwaves: [ShockwaveFx] = []
    @Published var particles: [ParticleFx] = []
    @Published var floatingTexts: [FloatingTextFx] = []

    let playerRadius: Double = 18
    private var fireCooldown: Double = 0
    private var reloadTimer: Double = 0
    private var reloadSec: Double = 1.5
    private var fireRate: Double = 4.0
    private var damage: Double = 24
    private var moveSpeed: Double = 245
    private var staminaRegen: Double = 24
    private var dashSpeed: Double = 690
    private var dashTimer: Double = 0
    private var dashDirX: Double = 0
    private var dashDirY: Double = 0
    private var magnetRadius: Double = 90
    private var nanoRegen: Double = 0
    private var critChance: Double = 0.06
    private var critMult: Double = 1.65
    private var armorRed: Double = 0
    private var evasion: Double = 0
    private var salvageMult: Double = 1
    private var cooldownMult: Double = 1
    private var globalDmgMult: Double = 1
    private var shotIndex = 0
    private var spawnQueue: [EnemyKind] = []
    private var spawnTimer: Double = 0.5
    private var spawnInterval: Double = 0.65
    private var nextEnemyId = 1

    var enemiesRemaining: Int { enemies.count + spawnQueue.count }

    init(stage: StageSpec, store: PlayerProfileStore) {
        self.stage = stage
        self.weapon = WeaponCatalog.byId(store.profile.selectedWeaponId)
        self.playerSkin = SkinCatalog.playerSkin(store.profile.selectedPlayerSkinId)
        let finishHex = SkinCatalog.gunFinishes.first(where: { $0.id == store.profile.selectedGunFinishId })?.hex ?? "#94A3B8"
        self.gunFinishColor = Color(hex: finishHex)
        let wl = store.weaponLevels(for: weapon.id)

        maxHp = min(5000, 140 + Double(store.pilotLevel(.MAX_HEALTH) - 1) * 45)
        hp = maxHp
        moveSpeed = 245 + Double(store.pilotLevel(.MOVE_SPEED) - 1) * 14
        staminaRegen = 24 + Double(store.pilotLevel(.STAMINA_RECOVERY) - 1) * 4
        let boostLvl = store.pilotLevel(.BOOST_POWER)
        boostCost = max(20, 42 - Double(boostLvl - 1) * 1.5)
        dashSpeed = 690 + Double(boostLvl - 1) * 28
        magnetRadius = 90 + Double(store.pilotLevel(.SHIELD_MAGNET) - 1) * 18
        overdriveUnlocked = store.profile.overdriveUnlocked || store.pilotLevel(.OVERDRIVE_CORE) > 0
        nanoRegen = max(0, Double(store.pilotLevel(.NANO_REGEN) - 1) * 2.2)
        critChance = 0.06 + Double(store.pilotLevel(.CRIT_MODULES) - 1) * 0.028
        critMult = 1.65 + Double(store.pilotLevel(.CRIT_MODULES) - 1) * 0.08
        armorRed = min(0.65, Double(store.pilotLevel(.ARMOR_PLATING) - 1) * 0.045)
        globalDmgMult = 1 + Double(store.pilotLevel(.KINETIC_SURGE) - 1) * 0.08
        evasion = min(0.45, Double(store.pilotLevel(.PHASE_EVASION) - 1) * 0.035)
        salvageMult = 1 + Double(store.pilotLevel(.SALVAGE_SCANNER) - 1) * 0.1
        cooldownMult = max(0.45, 1 - Double(store.pilotLevel(.COOLDOWN_MATRIX) - 1) * 0.045)

        let modSet = Set(stage.modifiers)
        fireRate = (weapon.baseFireRate + Double(wl.fireRate - 1) * weapon.fireRatePerLevel) * (modSet.contains("hyper_fire") ? 1.35 : 1)
        let rawMag = weapon.baseMagSize + (wl.magSize - 1) * weapon.magSizePerLevel
        magSize = max(3, modSet.contains("tiny_mags") ? Int(Double(rawMag) * 0.65) : rawMag)
        ammo = magSize
        damage = (weapon.baseDamage + Double(wl.damage - 1) * weapon.damagePerLevel) * globalDmgMult
        reloadSec = max(0.32, (weapon.baseReloadSec - Double(wl.reload - 1) * weapon.reloadReductionPerLevel) * cooldownMult)

        let safe = resolveObstacles(px, py, playerRadius)
        px = safe.x; py = safe.y
        enqueueWave(0)
    }

    private func enqueueWave(_ idx: Int) {
        spawnQueue = []
        if stage.isEndless {
            let n = idx + 1
            for _ in 0..<(6 + n * 2) { spawnQueue.append(.SWARMER) }
            for _ in 0..<(2 + n) { spawnQueue.append(.GRUNT) }
            if n >= 2 { for _ in 0..<n { spawnQueue.append(.RANGER) } }
            if n >= 3 { for _ in 0..<(n / 2) { spawnQueue.append(.SHIELD_BRUTE) } }
            if n % 3 == 0 { spawnQueue.append(.APEX_BOSS) }
            spawnInterval = max(0.24, 0.62 - Double(n) * 0.03)
        } else if idx < stage.waves.count {
            for (kind, count) in stage.waves[idx].counts {
                for _ in 0..<count { spawnQueue.append(kind) }
            }
            spawnInterval = stage.waves[idx].spawnIntervalSec
        }
        spawnQueue.shuffle()
        spawnTimer = 0.45
    }

    func triggerReload() {
        guard !isFinished && !isReloading && ammo < magSize else { return }
        isReloading = true
        reloadTimer = reloadSec
    }

    func triggerDash(moveX: Double, moveY: Double) {
        guard !isFinished && stamina >= boostCost && dashTimer <= 0 else { return }
        stamina -= boostCost
        let len = hypot(moveX, moveY)
        if len > 0.1 { dashDirX = moveX / len; dashDirY = moveY / len }
        else { dashDirX = cos(aimAngle); dashDirY = sin(aimAngle) }
        dashTimer = 0.2
        isDashing = true
        invulnTimer = max(invulnTimer, 0.28)
        shockwaves.append(ShockwaveFx(x: px, y: py, radius: 16, maxRadius: 115, color: .staminaSky, life: 0.28, maxLife: 0.28))
        SoundEngine.shared.dash()
        for i in enemies.indices.reversed() {
            if hypot(enemies[i].x - px, enemies[i].y - py) < 120 {
                damageEnemy(at: i, amount: 18 * globalDmgMult, isCrit: false)
            }
        }
    }

    func triggerOverdrive() {
        guard !isFinished && overdriveUnlocked && !overdriveActive && overdriveCooldown <= 0 else { return }
        overdriveActive = true
        overdriveRemaining = 6.0
        ammo = magSize
        isReloading = false
        shockwaves.append(ShockwaveFx(x: px, y: py, radius: 20, maxRadius: 170, color: .plasmaViolet, life: 0.4, maxLife: 0.4))
        SoundEngine.shared.dash()
    }

    func extractEndless() {
        if stage.isEndless { finish(victory: true) }
    }

    func step(dtRaw: Double, moveX: Double, moveY: Double, aimX: Double, aimY: Double, firing: Bool) {
        guard !isFinished && !isPaused else { return }
        let dt = min(0.05, dtRaw)
        frameTick += 1
        elapsedSec += dt
        invulnTimer = max(0, invulnTimer - dt)
        hitFlash = max(0, hitFlash - dt * 3.5)
        muzzleFlash = max(0, muzzleFlash - dt)
        fireCooldown = max(0, fireCooldown - dt)
        recoilBloomDegrees = max(weapon.spreadDegrees * 2, recoilBloomDegrees - weapon.recoilRecoveryRate * dt)

        if overdriveActive {
            overdriveRemaining -= dt
            if overdriveRemaining <= 0 {
                overdriveActive = false
                overdriveCooldown = 14 * cooldownMult
            }
        } else {
            overdriveCooldown = max(0, overdriveCooldown - dt)
        }

        if nanoRegen > 0 && hp < maxHp { hp = min(maxHp, hp + nanoRegen * dt) }
        stamina = min(100, stamina + staminaRegen * dt)

        let speedMult = overdriveActive ? 1.45 : 1.0
        if dashTimer > 0 {
            dashTimer -= dt
            px += dashDirX * dashSpeed * dt
            py += dashDirY * dashSpeed * dt
            if dashTimer <= 0 { isDashing = false }
        } else {
            let mLen = hypot(moveX, moveY)
            if mLen > 0.08 {
                let norm = min(1, mLen)
                px += (moveX / mLen) * moveSpeed * speedMult * norm * dt
                py += (moveY / mLen) * moveSpeed * speedMult * norm * dt
            }
        }
        let pSafe = resolveObstacles(px, py, playerRadius)
        px = pSafe.x; py = pSafe.y

        if hypot(aimX, aimY) > 0.14 {
            aimAngle = atan2(aimY, aimX)
        }

        if isReloading {
            reloadTimer -= dt
            reloadProgress = 1 - max(0, reloadTimer) / reloadSec
            if reloadTimer <= 0 {
                isReloading = false
                ammo = magSize
                reloadProgress = 1
            }
        }

        if firing && !isReloading && fireCooldown <= 0 {
            if overdriveActive || ammo > 0 { fireShot() }
            else { triggerReload() }
        }

        if !spawnQueue.isEmpty {
            spawnTimer -= dt
            if spawnTimer <= 0 {
                spawnEnemy(spawnQueue.removeFirst())
                spawnTimer = spawnInterval
            }
        } else if enemies.isEmpty {
            if stage.isEndless || waveIndex + 1 < stage.waves.count {
                waveIndex += 1
                enqueueWave(waveIndex)
            } else {
                finish(victory: true)
                return
            }
        }

        updateBullets(dt)
        updateEnemies(dt)
        updatePickups(dt)
        updateFx(dt)
    }

    private func fireShot() {
        fireCooldown = 1.0 / (fireRate * (overdriveActive ? 1.4 : 1.0))
        if !overdriveActive {
            ammo -= 1
            if ammo <= 0 { triggerReload() }
        }
        let muzzleDist = playerRadius + 14
        let mx = px + cos(aimAngle) * muzzleDist
        let my = py + sin(aimAngle) * muzzleDist
        let pellets = max(1, weapon.pellets)
        let offsetDeg = computeRecoilOffset(shotIndex)
        shotIndex += 1

        for i in 0..<pellets {
            let randSpread = Double.random(in: -1...1) * (weapon.spreadDegrees + recoilBloomDegrees * 0.22)
            let fan = pellets > 1 ? ((Double(i) / Double(pellets - 1)) - 0.5) * max(10, weapon.spreadDegrees * 2.1) : 0
            let rad = aimAngle + (randSpread + offsetDeg + fan) * .pi / 180.0
            let speed = weapon.bulletSpeed * (weapon.physicsType == .PIERCING_RAIL || weapon.physicsType == .VORTEX_ENGINE_BEAM ? 1.35 : 1.0)
            bullets.append(ActiveBullet(
                x: mx, y: my, prevX: mx, prevY: my,
                vx: cos(rad) * speed, vy: sin(rad) * speed,
                radius: max(4, weapon.bulletRadius),
                damage: damage / (pellets > 1 ? max(1, Double(pellets) * 0.55) : 1),
                color: weapon.accentColor,
                life: 1.5, maxLife: 1.5, isEnemy: false,
                pierceLeft: weapon.pierceCount + (weapon.physicsType == .PIERCING_RAIL || weapon.physicsType == .VORTEX_ENGINE_BEAM ? 4 : 0),
                bounceLeft: weapon.bounceCount + (weapon.physicsType == .RICOCHET_ORB ? 2 : 0),
                splashRadius: weapon.splashRadius > 0 ? weapon.splashRadius : ((weapon.physicsType == .EXPLOSIVE_PLASMA || weapon.physicsType == .BLACK_HOLE_PULSE) ? 88 : 0),
                homingStrength: weapon.homingStrength,
                physicsType: weapon.physicsType,
                drag: weapon.bulletDrag
            ))
        }
        recoilBloomDegrees = min(18, recoilBloomDegrees + weapon.recoilKickDegrees)
        muzzleFlash = 0.065
        SoundEngine.shared.shoot()
    }

    private func computeRecoilOffset(_ idx: Int) -> Double {
        switch weapon.recoilPattern {
        case .HORIZONTAL_ZIGZAG: return sin(Double(idx) * 1.4) * 3.2
        case .SPIRAL_ORBIT: return sin(Double(idx) * 0.8) * 4.2
        case .DIAGONAL_CLIMB: return idx < 4 ? 0 : sin(Double(idx) * 0.9) * 2.5
        case .HEAVY_SNAP: return (idx % 2 == 0 ? 1 : -1) * 1.6
        default: return 0
        }
    }

    private func spawnEnemy(_ kind: EnemyKind) {
        let scale = 1 + Double(waveIndex) * 0.14
        let edge = Int.random(in: 0..<4)
        var x = 40.0, y = 40.0
        if edge == 0 { x = Double.random(in: 60...(ArenaLayout.width - 60)); y = 36 }
        else if edge == 1 { x = ArenaLayout.width - 36; y = Double.random(in: 60...(ArenaLayout.height - 60)) }
        else if edge == 2 { x = Double.random(in: 60...(ArenaLayout.width - 60)); y = ArenaLayout.height - 36 }
        else { x = 36; y = Double.random(in: 60...(ArenaLayout.height - 60)) }

        let hp = kind.baseHp * scale
        enemies.append(ActiveEnemy(id: nextEnemyId, kind: kind, x: x, y: y, hp: hp, maxHp: hp, radius: kind.radius, speed: kind.speed, contactDamage: kind.contactDamage, color: kind.color, shootTimer: 1.5))
        nextEnemyId += 1
    }

    private func updateBullets(_ dt: Double) {
        for i in bullets.indices.reversed() {
            bullets[i].life -= dt
            if bullets[i].life <= 0 { bullets.remove(at: i); continue }
            bullets[i].prevX = bullets[i].x
            bullets[i].prevY = bullets[i].y

            if !bullets[i].isEnemy && (bullets[i].physicsType == .BLACK_HOLE_PULSE || bullets[i].physicsType == .WORMHOLE_VORTEX || bullets[i].physicsType == .VORTEX_ENGINE_BEAM) {
                for ei in enemies.indices {
                    let dx = bullets[i].x - enemies[ei].x
                    let dy = bullets[i].y - enemies[ei].y
                    let d = hypot(dx, dy)
                    if d < 160 && d > 8 {
                        enemies[ei].x += (dx / d) * 125 * dt
                        enemies[ei].y += (dy / d) * 125 * dt
                    }
                }
            }

            bullets[i].x += bullets[i].vx * dt
            bullets[i].y += bullets[i].vy * dt

            // Wall bounce or remove
            if bullets[i].x < 6 || bullets[i].x > ArenaLayout.width - 6 {
                if bullets[i].bounceLeft > 0 { bullets[i].vx = -bullets[i].vx; bullets[i].bounceLeft -= 1 }
                else { bullets.remove(at: i); continue }
            }
            if bullets[i].y < 6 || bullets[i].y > ArenaLayout.height - 6 {
                if bullets[i].bounceLeft > 0 { bullets[i].vy = -bullets[i].vy; bullets[i].bounceLeft -= 1 }
                else { bullets.remove(at: i); continue }
            }

            if bullets[i].isEnemy {
                if hypot(bullets[i].x - px, bullets[i].y - py) < bullets[i].radius + playerRadius {
                    damagePlayer(bullets[i].damage)
                    bullets.remove(at: i)
                }
            } else {
                var remove = false
                for ei in enemies.indices.reversed() {
                    if bullets[i].hitIds.contains(enemies[ei].id) { continue }
                    if hypot(bullets[i].x - enemies[ei].x, bullets[i].y - enemies[ei].y) < bullets[i].radius + enemies[ei].radius {
                        bullets[i].hitIds.insert(enemies[ei].id)
                        let isCrit = Double.random(in: 0...1) < critChance
                        let dmg = bullets[i].damage * (isCrit ? critMult : 1)
                        damageEnemy(at: ei, amount: dmg, isCrit: isCrit)
                        if bullets[i].splashRadius > 0 {
                            let sx = bullets[i].x, sy = bullets[i].y, sr = bullets[i].splashRadius, sc = bullets[i].color
                            shockwaves.append(ShockwaveFx(x: sx, y: sy, radius: 12, maxRadius: sr, color: sc, life: 0.3, maxLife: 0.3))
                            for e2 in enemies.indices.reversed() {
                                if hypot(enemies[e2].x - sx, enemies[e2].y - sy) <= sr + enemies[e2].radius {
                                    damageEnemy(at: e2, amount: dmg * 0.65, isCrit: false)
                                }
                            }
                            remove = true
                            break
                        }
                        if bullets[i].pierceLeft > 0 { bullets[i].pierceLeft -= 1 }
                        else { remove = true; break }
                    }
                }
                if remove { bullets.remove(at: i) }
            }
        }
    }

    private func damageEnemy(at idx: Int, amount: Double, isCrit: Bool) {
        guard enemies.indices.contains(idx) else { return }
        enemies[idx].hp -= amount
        enemies[idx].hitFlash = 0.12
        floatingTexts.append(FloatingTextFx(
            x: enemies[idx].x, y: enemies[idx].y - enemies[idx].radius - 6,
            text: "\(Int(amount))\(isCrit ? "!" : "")",
            color: isCrit ? .coinGold : .textPrimary, life: 0.45, maxLife: 0.45, isCrit: isCrit
        ))
        if enemies[idx].hp <= 0 {
            let e = enemies.remove(at: idx)
            kills += 1
            score += (e.kind == .APEX_BOSS ? 1200 : e.kind == .SHIELD_BRUTE ? 240 : 100)
            SoundEngine.shared.kill()
            let cv = max(5, Int((Double(e.kind.coinDrop) * salvageMult).rounded()))
            pickups.append(ActivePickup(x: e.x, y: e.y, kind: "COIN", value: cv, life: 14))
            if Double.random(in: 0...1) < e.kind.gemChance * salvageMult {
                pickups.append(ActivePickup(x: e.x + 12, y: e.y, kind: "GEM", value: e.kind == .APEX_BOSS ? 2 : 1, life: 16))
            } else if !stage.modifiers.contains("no_medkits") && Double.random(in: 0...1) < 0.09 {
                pickups.append(ActivePickup(x: e.x, y: e.y, kind: "MEDKIT", value: Int(maxHp * 0.22), life: 16))
            }
        }
    }

    private func damagePlayer(_ raw: Double) {
        guard invulnTimer <= 0 && !isFinished else { return }
        if Double.random(in: 0...1) < evasion { return }
        let dmg = max(2, raw * (1 - armorRed))
        hp = max(0, hp - dmg)
        invulnTimer = 0.42
        hitFlash = 0.75
        SoundEngine.shared.hitPlayer()
        if hp <= 0 { finish(victory: false) }
    }

    private func updateEnemies(_ dt: Double) {
        for i in enemies.indices {
            enemies[i].hitFlash = max(0, enemies[i].hitFlash - dt)
            let dx = px - enemies[i].x
            let dy = py - enemies[i].y
            let d = max(1, hypot(dx, dy))
            enemies[i].angle = atan2(dy, dx)
            let pref: Double = enemies[i].kind == .RANGER ? 240 : (enemies[i].kind == .APEX_BOSS ? 190 : 0)
            if d > pref {
                enemies[i].x += (dx / d) * enemies[i].speed * dt
                enemies[i].y += (dy / d) * enemies[i].speed * dt
            }
            let safe = resolveObstacles(enemies[i].x, enemies[i].y, enemies[i].radius)
            enemies[i].x = safe.x; enemies[i].y = safe.y
            if d < enemies[i].radius + playerRadius { damagePlayer(enemies[i].contactDamage) }
            if enemies[i].kind.shootsProjectiles {
                enemies[i].shootTimer -= dt
                if enemies[i].shootTimer <= 0 {
                    bullets.append(ActiveBullet(
                        x: enemies[i].x, y: enemies[i].y, prevX: enemies[i].x, prevY: enemies[i].y,
                        vx: cos(enemies[i].angle) * 320, vy: sin(enemies[i].angle) * 320,
                        radius: enemies[i].kind == .APEX_BOSS ? 8 : 6, damage: enemies[i].kind == .APEX_BOSS ? 16 : 12,
                        color: enemies[i].kind == .APEX_BOSS ? .dangerCrimson : .plasmaViolet,
                        life: 3.0, maxLife: 3.0, isEnemy: true,
                        pierceLeft: 0, bounceLeft: 0, splashRadius: 0, homingStrength: 0,
                        physicsType: .STANDARD, drag: 0
                    ))
                    enemies[i].shootTimer = enemies[i].kind == .APEX_BOSS ? 1.8 : 2.2
                }
            }
        }
    }

    private func updatePickups(_ dt: Double) {
        for i in pickups.indices.reversed() {
            pickups[i].life -= dt
            if pickups[i].life <= 0 { pickups.remove(at: i); continue }
            let dx = px - pickups[i].x
            let dy = py - pickups[i].y
            let d = max(1, hypot(dx, dy))
            if d < magnetRadius {
                pickups[i].x += (dx / d) * 380 * dt
                pickups[i].y += (dy / d) * 380 * dt
            }
            if d < playerRadius + 14 {
                let p = pickups.remove(at: i)
                if p.kind == "COIN" { coinsEarned += p.value; SoundEngine.shared.pickup(isGem: false) }
                else if p.kind == "GEM" { gemsEarned += p.value; SoundEngine.shared.pickup(isGem: true) }
                else { hp = min(maxHp, hp + Double(p.value)); SoundEngine.shared.pickup(isGem: false) }
            }
        }
    }

    private func updateFx(_ dt: Double) {
        for i in shockwaves.indices.reversed() {
            shockwaves[i].life -= dt
            shockwaves[i].radius = shockwaves[i].maxRadius * (1 - max(0, shockwaves[i].life) / shockwaves[i].maxLife)
            if shockwaves[i].life <= 0 { shockwaves.remove(at: i) }
        }
        for i in floatingTexts.indices.reversed() {
            floatingTexts[i].life -= dt
            floatingTexts[i].y -= 42 * dt
            if floatingTexts[i].life <= 0 { floatingTexts.remove(at: i) }
        }
    }

    private func resolveObstacles(_ x: Double, _ y: Double, _ r: Double) -> (x: Double, y: Double) {
        var rx = max(r + 6, min(ArenaLayout.width - r - 6, x))
        var ry = max(r + 6, min(ArenaLayout.height - r - 6, y))
        for o in stage.obstacles {
            let nx = max(o.x, min(rx, o.x + o.w))
            let ny = max(o.y, min(ry, o.y + o.h))
            let dx = rx - nx, dy = ry - ny
            let d = hypot(dx, dy)
            if d < r && d > 0.001 {
                rx += (dx / d) * (r - d)
                ry += (dy / d) * (r - d)
            }
        }
        return (max(r + 6, min(ArenaLayout.width - r - 6, rx)), max(r + 6, min(ArenaLayout.height - r - 6, ry)))
    }

    private func finish(victory: Bool) {
        guard !isFinished else { return }
        isFinished = true
        self.victory = victory
        if victory {
            coinsEarned += stage.coinReward
            gemsEarned += stage.gemReward
            SoundEngine.shared.victory()
        } else {
            SoundEngine.shared.defeat()
        }
    }

    func summary() -> CombatResultSummary {
        CombatResultSummary(
            stageId: stage.id, stageTitle: stage.title, victory: victory,
            score: score, kills: kills, elapsedSec: Int(elapsedSec),
            coinsEarned: coinsEarned, gemsEarned: gemsEarned
        )
    }
}
