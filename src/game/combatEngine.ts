import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  ArenaObstacle,
  ENEMY_SPECS,
  EnemyKind,
  PLAYER_SKINS,
  StageSpec,
} from '../data/catalogs';
import { GUN_FINISHES } from '../data/catalogs';
import { WeaponSpec, getWeaponById } from '../data/weapons';
import { soundEngine } from '../audio/soundEngine';
import { CombatResultSummary, PlayerProfile } from '../state/types';
import { createDefaultLevels } from '../state/useGameStore';

export interface ActiveBullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  color: string;
  life: number;
  maxLife: number;
  isEnemy: boolean;
  pierceLeft: number;
  bounceLeft: number;
  splashRadius: number;
  homingStrength: number;
  knockback: number;
  physicsType: WeaponSpec['physicsType'];
  drag: number;
  hitIds: Set<number>;
}

export interface ActiveEnemy {
  id: number;
  kind: EnemyKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  radius: number;
  speed: number;
  contactDamage: number;
  color: string;
  shootTimer: number;
  slowTimer: number;
  hitFlash: number;
  angle: number;
}

export interface ActivePickup {
  x: number;
  y: number;
  kind: 'COIN' | 'GEM' | 'MEDKIT';
  value: number;
  life: number;
  bobOffset: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  isCrit: boolean;
}

export interface InputState {
  moveX: number;
  moveY: number;
  aimX: number;
  aimY: number;
  firing: boolean;
}

export interface CombatSnapshot {
  hp: number;
  maxHp: number;
  stamina: number;
  maxStamina: number;
  boostCost: number;
  ammo: number;
  magSize: number;
  isReloading: boolean;
  reloadProgress: number;
  waveIndex: number;
  totalWaves: number;
  isEndless: boolean;
  enemiesRemaining: number;
  kills: number;
  score: number;
  coinsEarned: number;
  gemsEarned: number;
  elapsedSec: number;
  overdriveUnlocked: boolean;
  overdriveActive: boolean;
  overdriveRemainingSec: number;
  overdriveCooldownSec: number;
  weaponName: string;
  weaponAccent: string;
  stageTitle: string;
  isFinished: boolean;
  victory: boolean;
}

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

function circleIntersectsRect(cx: number, cy: number, r: number, o: ArenaObstacle) {
  const nearestX = clamp(cx, o.x, o.x + o.w);
  const nearestY = clamp(cy, o.y, o.y + o.h);
  const dx = cx - nearestX;
  const dy = cy - nearestY;
  return dx * dx + dy * dy < r * r;
}

export class CombatSimulation {
  public stage: StageSpec;
  public weapon: WeaponSpec;
  public playerColor: string;
  public gunColor: string;
  public firstClear: boolean;

  // Player state
  public px = ARENA_WIDTH / 2;
  public py = ARENA_HEIGHT / 2 + 80;
  public playerRadius = 18;
  public aimAngle = -Math.PI / 2;
  public hp: number;
  public maxHp: number;
  public stamina = 100;
  public maxStamina = 100;
  public boostCost: number;
  public moveSpeed: number;
  public staminaRegen: number;
  public magnetRadius: number;
  public nanoRegen: number;
  public critChance: number;
  public critMultiplier: number;
  public armorReduction: number;
  public globalDamageMult: number;
  public evasionChance: number;
  public salvageMult: number;
  public cooldownMult: number;

  // Weapon runtime
  public fireRate: number;
  public magSize: number;
  public damage: number;
  public reloadSec: number;
  public ammo: number;
  public isReloading = false;
  public reloadTimer = 0;
  public fireCooldown = 0;
  public recoilAccum = 0;
  public shotIndex = 0;
  public muzzleFlash = 0;

  // Dash / Drive
  public dashTimer = 0;
  public dashDirX = 0;
  public dashDirY = 0;
  public dashSpeed: number;
  public invulnTimer = 0;
  public overdriveUnlocked: boolean;
  public overdriveActive = false;
  public overdriveRemaining = 0;
  public overdriveCooldown = 0;
  public overdriveDuration: number;

  // Progression
  public waveIndex = 0;
  public spawnQueue: EnemyKind[] = [];
  public spawnTimer = 0.6;
  public spawnInterval = 0.65;
  public kills = 0;
  public score = 0;
  public coinsEarned = 0;
  public gemsEarned = 0;
  public elapsedSec = 0;
  public isFinished = false;
  public victory = false;
  public screenShake = 0;
  public hitFlash = 0;

  // Entities
  public bullets: ActiveBullet[] = [];
  public enemies: ActiveEnemy[] = [];
  public pickups: ActivePickup[] = [];
  public particles: Particle[] = [];
  public shockwaves: Shockwave[] = [];
  public floatingTexts: FloatingText[] = [];
  private nextEnemyId = 1;
  private modifiers: Set<string>;
  private profileSnapshot: PlayerProfile;

  constructor(stage: StageSpec, profile: PlayerProfile) {
    this.stage = stage;
    this.profileSnapshot = profile;
    this.modifiers = new Set(stage.modifiers);
    this.weapon = getWeaponById(profile.selectedWeaponId);
    const levels = profile.weaponLevels[this.weapon.id] ?? createDefaultLevels();
    const skin = PLAYER_SKINS.find((s) => s.id === profile.selectedPlayerSkinId) ?? PLAYER_SKINS[0];
    const finish = GUN_FINISHES.find((f) => f.id === profile.selectedGunFinishId) ?? GUN_FINISHES[0];
    this.playerColor = skin.primaryColor;
    this.gunColor = finish.tint;
    this.firstClear = !profile.stageProgress[stage.id]?.completed;

    const ps = profile.pilotStats;
    this.maxHp = Math.min(5000, 140 + ((ps.MAX_HEALTH ?? 1) - 1) * 45);
    this.hp = this.maxHp;
    this.moveSpeed = 245 + ((ps.MOVE_SPEED ?? 1) - 1) * 14;
    this.staminaRegen = 24 + ((ps.STAMINA_RECOVERY ?? 1) - 1) * 4;
    const boostLvl = ps.BOOST_POWER ?? 1;
    this.boostCost = Math.max(20, 42 - (boostLvl - 1) * 1.5);
    this.dashSpeed = 690 + (boostLvl - 1) * 28;
    this.magnetRadius = 90 + ((ps.SHIELD_MAGNET ?? 1) - 1) * 18;
    this.overdriveUnlocked = profile.overdriveUnlocked || (ps.OVERDRIVE_CORE ?? 0) > 0;
    this.overdriveDuration = 5.5 + Math.max(0, (ps.OVERDRIVE_CORE ?? 1) - 1) * 0.65;
    this.nanoRegen = Math.max(0, ((ps.NANO_REGEN ?? 1) - 1) * 2.2);
    this.critChance = 0.06 + ((ps.CRIT_MODULES ?? 1) - 1) * 0.028;
    this.critMultiplier = 1.65 + ((ps.CRIT_MODULES ?? 1) - 1) * 0.08;
    this.armorReduction = Math.min(0.65, ((ps.ARMOR_PLATING ?? 1) - 1) * 0.045);
    this.globalDamageMult = 1 + ((ps.KINETIC_SURGE ?? 1) - 1) * 0.08;
    this.evasionChance = Math.min(0.45, ((ps.PHASE_EVASION ?? 1) - 1) * 0.035);
    this.salvageMult = 1 + ((ps.SALVAGE_SCANNER ?? 1) - 1) * 0.1;
    this.cooldownMult = Math.max(0.45, 1 - ((ps.COOLDOWN_MATRIX ?? 1) - 1) * 0.045);

    this.fireRate = (this.weapon.baseFireRate + (levels.fireRate - 1) * this.weapon.fireRatePerLevel) * (this.modifiers.has('hyper_fire') ? 1.35 : 1);
    const rawMag = this.weapon.baseMagSize + (levels.magSize - 1) * this.weapon.magSizePerLevel;
    this.magSize = Math.max(3, this.modifiers.has('tiny_mags') ? Math.round(rawMag * 0.65) : rawMag);
    this.damage = (this.weapon.baseDamage + (levels.damage - 1) * this.weapon.damagePerLevel) * this.globalDamageMult;
    this.reloadSec = Math.max(0.32, (this.weapon.baseReloadSec - (levels.reload - 1) * this.weapon.reloadReductionPerLevel) * this.cooldownMult);
    this.ammo = this.magSize;

    // Position player clear of obstacles
    const safe = this.resolveObstacles(this.px, this.py, this.playerRadius);
    this.px = safe.x;
    this.py = safe.y;
    this.enqueueWave(0);
  }

  private enqueueWave(idx: number) {
    this.spawnQueue = [];
    if (this.stage.isEndless) {
      const waveNum = idx + 1;
      const swarmers = 6 + waveNum * 2;
      const grunts = 2 + Math.floor(waveNum * 1.3);
      const rangers = waveNum >= 2 ? 1 + Math.floor(waveNum * 0.9) : 0;
      const brutes = waveNum >= 3 ? Math.floor(waveNum / 2) : 0;
      const bombers = waveNum >= 2 ? Math.floor(waveNum * 0.8) : 0;
      const bosses = waveNum % 3 === 0 ? Math.max(1, Math.floor(waveNum / 3)) : 0;
      for (let i = 0; i < swarmers; i++) this.spawnQueue.push('SWARMER');
      for (let i = 0; i < grunts; i++) this.spawnQueue.push('GRUNT');
      for (let i = 0; i < rangers; i++) this.spawnQueue.push('RANGER');
      for (let i = 0; i < brutes; i++) this.spawnQueue.push('SHIELD_BRUTE');
      for (let i = 0; i < bombers; i++) this.spawnQueue.push('BOMBER');
      for (let i = 0; i < bosses; i++) this.spawnQueue.push('APEX_BOSS');
      this.spawnInterval = Math.max(0.24, 0.62 - waveNum * 0.03);
    } else {
      const wave = this.stage.waves[idx];
      if (!wave) return;
      (Object.entries(wave.counts) as [EnemyKind, number][]).forEach(([kind, count]) => {
        for (let i = 0; i < count; i++) this.spawnQueue.push(kind);
      });
      this.spawnInterval = wave.spawnIntervalSec;
    }
    // Shuffle queue
    for (let i = this.spawnQueue.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [this.spawnQueue[i], this.spawnQueue[j]] = [this.spawnQueue[j], this.spawnQueue[i]];
    }
    this.spawnTimer = 0.5;
  }

  public triggerReload() {
    if (this.isFinished || this.isReloading || this.ammo >= this.magSize) return;
    this.isReloading = true;
    this.reloadTimer = this.reloadSec;
    soundEngine.reload();
  }

  public triggerDash(moveX: number, moveY: number) {
    if (this.isFinished || this.stamina < this.boostCost || this.dashTimer > 0) return;
    this.stamina -= this.boostCost;
    const len = Math.hypot(moveX, moveY);
    if (len > 0.1) {
      this.dashDirX = moveX / len;
      this.dashDirY = moveY / len;
    } else {
      this.dashDirX = Math.cos(this.aimAngle);
      this.dashDirY = Math.sin(this.aimAngle);
    }
    this.dashTimer = 0.2;
    this.invulnTimer = Math.max(this.invulnTimer, 0.28);
    this.shockwaves.push({
      x: this.px,
      y: this.py,
      radius: 16,
      maxRadius: 115,
      color: '#38BDF8',
      life: 0.28,
      maxLife: 0.28,
    });
    // Shockwave pushback + chip damage
    for (const e of this.enemies) {
      const d = Math.hypot(e.x - this.px, e.y - this.py);
      if (d < 120) {
        const nx = d > 0.1 ? (e.x - this.px) / d : 1;
        const ny = d > 0.1 ? (e.y - this.py) / d : 0;
        e.x += nx * 36;
        e.y += ny * 36;
        this.damageEnemy(e, 18 * this.globalDamageMult, false);
      }
    }
    soundEngine.dash();
  }

  public triggerOverdrive() {
    if (this.isFinished || !this.overdriveUnlocked || this.overdriveActive || this.overdriveCooldown > 0) return;
    this.overdriveActive = true;
    this.overdriveRemaining = this.overdriveDuration;
    this.ammo = this.magSize;
    this.isReloading = false;
    this.shockwaves.push({
      x: this.px,
      y: this.py,
      radius: 20,
      maxRadius: 170,
      color: '#A855F7',
      life: 0.4,
      maxLife: 0.4,
    });
    soundEngine.overdrive();
  }

  public extractEndless() {
    if (!this.stage.isEndless || this.isFinished) return;
    this.finish(true);
  }

  public step(dtRaw: number, input: InputState) {
    if (this.isFinished) return;
    const dt = Math.min(0.05, dtRaw);
    this.elapsedSec += dt;

    // Timers
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.muzzleFlash > 0) this.muzzleFlash = Math.max(0, this.muzzleFlash - dt);
    if (this.screenShake > 0) this.screenShake = Math.max(0, this.screenShake - dt * 28);
    if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt * 3.5);
    if (this.fireCooldown > 0) this.fireCooldown = Math.max(0, this.fireCooldown - dt);
    if (this.recoilAccum > 0) {
      this.recoilAccum = Math.max(0, this.recoilAccum - this.weapon.recoilRecoveryRate * dt);
    }
    if (this.overdriveActive) {
      this.overdriveRemaining -= dt;
      if (this.overdriveRemaining <= 0) {
        this.overdriveActive = false;
        this.overdriveCooldown = 14 * this.cooldownMult;
      }
    } else if (this.overdriveCooldown > 0) {
      this.overdriveCooldown = Math.max(0, this.overdriveCooldown - dt);
    }

    // Nano regen
    if (this.nanoRegen > 0 && this.hp < this.maxHp) {
      this.hp = Math.min(this.maxHp, this.hp + this.nanoRegen * dt);
    }

    // Stamina regen
    this.stamina = Math.min(this.maxStamina, this.stamina + this.staminaRegen * dt);

    // Movement
    const speedMult = this.overdriveActive ? 1.45 : 1.0;
    if (this.dashTimer > 0) {
      this.dashTimer -= dt;
      this.px += this.dashDirX * this.dashSpeed * dt;
      this.py += this.dashDirY * this.dashSpeed * dt;
      if (Math.random() < 0.8) {
        this.particles.push({
          x: this.px,
          y: this.py,
          vx: -this.dashDirX * 60 + (Math.random() - 0.5) * 30,
          vy: -this.dashDirY * 60 + (Math.random() - 0.5) * 30,
          size: 5 + Math.random() * 4,
          color: '#38BDF8',
          life: 0.22,
          maxLife: 0.22,
        });
      }
    } else {
      const mLen = Math.hypot(input.moveX, input.moveY);
      if (mLen > 0.08) {
        const norm = Math.min(1, mLen);
        this.px += (input.moveX / mLen) * this.moveSpeed * speedMult * norm * dt;
        this.py += (input.moveY / mLen) * this.moveSpeed * speedMult * norm * dt;
      }
    }
    const resolved = this.resolveObstacles(this.px, this.py, this.playerRadius);
    this.px = resolved.x;
    this.py = resolved.y;

    // Aim
    const aLen = Math.hypot(input.aimX, input.aimY);
    if (aLen > 0.14) {
      this.aimAngle = Math.atan2(input.aimY, input.aimX);
    }

    // Reloading
    if (this.isReloading) {
      this.reloadTimer -= dt;
      if (this.reloadTimer <= 0) {
        this.isReloading = false;
        this.ammo = this.magSize;
      }
    }

    // Firing
    if (input.firing && !this.isReloading && this.fireCooldown <= 0) {
      if (this.overdriveActive || this.ammo > 0) {
        this.fireShot();
      } else {
        this.triggerReload();
      }
    }

    // Waves & spawning
    if (this.spawnQueue.length > 0) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        const kind = this.spawnQueue.shift()!;
        this.spawnEnemy(kind);
        this.spawnTimer = this.spawnInterval;
      }
    } else if (this.enemies.length === 0) {
      if (this.stage.isEndless || this.waveIndex + 1 < this.stage.waves.length) {
        this.waveIndex += 1;
        this.enqueueWave(this.waveIndex);
        this.floatingTexts.push({
          x: this.px,
          y: this.py - 46,
          vy: -42,
          text: `WAVE ${this.waveIndex + 1}`,
          color: '#22D3EE',
          life: 1.2,
          maxLife: 1.2,
          isCrit: true,
        });
      } else {
        this.finish(true);
        return;
      }
    }

    this.updateBullets(dt);
    this.updateEnemies(dt);
    this.updatePickups(dt);
    this.updateFx(dt);
  }

  private fireShot() {
    const w = this.weapon;
    const rateMult = this.overdriveActive ? 1.4 : 1.0;
    this.fireCooldown = 1 / (this.fireRate * rateMult);
    if (!this.overdriveActive) {
      this.ammo -= 1;
      if (this.ammo <= 0) {
        this.triggerReload();
      }
    }

    const patternOffsetDeg = this.computeRecoilOffset(this.shotIndex++);
    const muzzleDist = this.playerRadius + 14;
    const mx = this.px + Math.cos(this.aimAngle) * muzzleDist;
    const my = this.py + Math.sin(this.aimAngle) * muzzleDist;

    const pellets = Math.max(1, w.pellets);
    for (let i = 0; i < pellets; i++) {
      const spread = (Math.random() - 0.5) * 2 * (w.spreadDegrees + this.recoilAccum * 0.45);
      const fan = pellets > 1 ? ((i / (pellets - 1)) - 0.5) * Math.max(10, w.spreadDegrees * 2.1) : 0;
      const angleRad = this.aimAngle + ((spread + patternOffsetDeg + fan) * Math.PI) / 180;
      const speed = w.bulletSpeed * (w.physicsType === 'PIERCING_RAIL' || w.physicsType === 'VORTEX_ENGINE_BEAM' ? 1.35 : 1);

      this.bullets.push({
        x: mx,
        y: my,
        vx: Math.cos(angleRad) * speed,
        vy: Math.sin(angleRad) * speed,
        radius: Math.max(4, w.bulletRadius),
        damage: this.damage / (pellets > 1 ? Math.max(1, pellets * 0.55) : 1),
        color: w.accentColor,
        life: w.physicsType === 'PIERCING_RAIL' || w.physicsType === 'VORTEX_ENGINE_BEAM' ? 0.85 : 1.6,
        maxLife: w.physicsType === 'PIERCING_RAIL' || w.physicsType === 'VORTEX_ENGINE_BEAM' ? 0.85 : 1.6,
        isEnemy: false,
        pierceLeft: w.pierceCount + (w.physicsType === 'PIERCING_RAIL' || w.physicsType === 'VORTEX_ENGINE_BEAM' ? 4 : 0),
        bounceLeft: w.bounceCount + (w.physicsType === 'RICOCHET_ORB' ? 2 : 0),
        splashRadius: w.splashRadius || (w.physicsType === 'EXPLOSIVE_PLASMA' || w.physicsType === 'BLACK_HOLE_PULSE' ? 88 : 0),
        homingStrength: w.homingStrength,
        knockback: w.knockback,
        physicsType: w.physicsType,
        drag: w.bulletDrag,
        hitIds: new Set<number>(),
      });
    }

    this.recoilAccum = Math.min(10, this.recoilAccum + w.recoilKickDegrees);
    this.muzzleFlash = 0.065;
    this.screenShake = Math.max(this.screenShake, Math.min(6, w.recoilKickDegrees * 0.45));
    soundEngine.shoot(w.category);
  }

  private computeRecoilOffset(shotIdx: number): number {
    switch (this.weapon.recoilPattern) {
      case 'HORIZONTAL_ZIGZAG':
        return Math.sin(shotIdx * 1.4) * 3.2;
      case 'SPIRAL_ORBIT':
        return Math.sin(shotIdx * 0.8) * 4.2;
      case 'DIAGONAL_CLIMB':
        return shotIdx < 4 ? 0 : Math.sin(shotIdx * 0.9) * 2.5;
      case 'HEAVY_SNAP':
        return (shotIdx % 2 === 0 ? 1 : -1) * 1.6;
      default:
        return 0;
    }
  }

  private spawnEnemy(kind: EnemyKind) {
    const spec = ENEMY_SPECS[kind];
    const waveScale = 1 + this.waveIndex * 0.14 + (this.stage.isChallenge ? 0.15 : 0);
    const edge = Math.floor(Math.random() * 4);
    let x = 40;
    let y = 40;
    if (edge === 0) { x = 60 + Math.random() * (ARENA_WIDTH - 120); y = 36; }
    else if (edge === 1) { x = ARENA_WIDTH - 36; y = 60 + Math.random() * (ARENA_HEIGHT - 120); }
    else if (edge === 2) { x = 60 + Math.random() * (ARENA_WIDTH - 120); y = ARENA_HEIGHT - 36; }
    else { x = 36; y = 60 + Math.random() * (ARENA_HEIGHT - 120); }

    const maxHp = Math.round(spec.baseHp * waveScale);
    this.enemies.push({
      id: this.nextEnemyId++,
      kind,
      x,
      y,
      vx: 0,
      vy: 0,
      hp: maxHp,
      maxHp,
      radius: spec.radius,
      speed: spec.speed * (this.modifiers.has('swarm_surge') ? 1.16 : 1),
      contactDamage: spec.contactDamage,
      color: spec.color,
      shootTimer: 1.4 + Math.random() * 1.2,
      slowTimer: 0,
      hitFlash: 0,
      angle: 0,
    });
  }

  private updateBullets(dt: number) {
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      b.life -= dt;
      if (b.life <= 0) {
        this.bullets.splice(i, 1);
        continue;
      }

      // Homing
      if (!b.isEnemy && b.homingStrength > 0 && this.enemies.length > 0) {
        let best: ActiveEnemy | null = null;
        let bestD = 320;
        for (const e of this.enemies) {
          const d = Math.hypot(e.x - b.x, e.y - b.y);
          if (d < bestD) { bestD = d; best = e; }
        }
        if (best) {
          const speed = Math.hypot(b.vx, b.vy);
          const curA = Math.atan2(b.vy, b.vx);
          const targetA = Math.atan2(best.y - b.y, best.x - b.x);
          let diff = targetA - curA;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          const nextA = curA + clamp(diff, -b.homingStrength * dt, b.homingStrength * dt);
          b.vx = Math.cos(nextA) * speed;
          b.vy = Math.sin(nextA) * speed;
        }
      }

      // Black Hole / Wormhole / Vortex pull
      if (
        !b.isEnemy &&
        (b.physicsType === 'BLACK_HOLE_PULSE' ||
          b.physicsType === 'WORMHOLE_VORTEX' ||
          b.physicsType === 'VORTEX_ENGINE_BEAM')
      ) {
        for (const e of this.enemies) {
          const dx = b.x - e.x;
          const dy = b.y - e.y;
          const d = Math.hypot(dx, dy);
          if (d < 160 && d > 8) {
            e.x += (dx / d) * 125 * dt;
            e.y += (dy / d) * 125 * dt;
          }
        }
      }

      if (b.drag > 0) {
        const damp = Math.max(0.2, 1 - b.drag * dt);
        b.vx *= damp;
        b.vy *= damp;
      }

      const prevX = b.x;
      const prevY = b.y;
      b.x += b.vx * dt;
      b.y += b.vy * dt;

      // Arena walls
      if (b.x < b.radius || b.x > ARENA_WIDTH - b.radius) {
        if (b.bounceLeft > 0) {
          b.vx = -b.vx;
          b.x = clamp(b.x, b.radius, ARENA_WIDTH - b.radius);
          b.bounceLeft--;
        } else {
          this.spawnSparks(b.x, b.y, b.color, 3);
          this.bullets.splice(i, 1);
          continue;
        }
      }
      if (b.y < b.radius || b.y > ARENA_HEIGHT - b.radius) {
        if (b.bounceLeft > 0) {
          b.vy = -b.vy;
          b.y = clamp(b.y, b.radius, ARENA_HEIGHT - b.radius);
          b.bounceLeft--;
        } else {
          this.spawnSparks(b.x, b.y, b.color, 3);
          this.bullets.splice(i, 1);
          continue;
        }
      }

      // Obstacle hit
      let hitObs = false;
      for (const o of this.stage.obstacles) {
        if (circleIntersectsRect(b.x, b.y, b.radius, o)) {
          if (b.bounceLeft > 0) {
            if (prevX < o.x || prevX > o.x + o.w) b.vx = -b.vx;
            else b.vy = -b.vy;
            b.x = prevX;
            b.y = prevY;
            b.bounceLeft--;
          } else {
            hitObs = true;
          }
          break;
        }
      }
      if (hitObs) {
        if (b.splashRadius > 0) this.triggerExplosion(b.x, b.y, b.splashRadius, b.damage * 0.85, b.color);
        else this.spawnSparks(b.x, b.y, b.color, 4);
        this.bullets.splice(i, 1);
        continue;
      }

      if (b.isEnemy) {
        if (Math.hypot(b.x - this.px, b.y - this.py) < b.radius + this.playerRadius) {
          this.damagePlayer(b.damage);
          this.spawnSparks(b.x, b.y, b.color, 6);
          this.bullets.splice(i, 1);
        }
      } else {
        let remove = false;
        for (let j = this.enemies.length - 1; j >= 0; j--) {
          const e = this.enemies[j];
          if (b.hitIds.has(e.id)) continue;
          if (Math.hypot(b.x - e.x, b.y - e.y) < b.radius + e.radius) {
            b.hitIds.add(e.id);
            const isCrit = Math.random() < this.critChance;
            const dmg = b.damage * (isCrit ? this.critMultiplier : 1);
            this.damageEnemy(e, dmg, isCrit);
            if (b.physicsType === 'HELIX_WAVE' || b.physicsType === 'RANGED_WAVE_INVISIBLE') e.slowTimer = 1.6;

            // Knockback
            const len = Math.hypot(b.vx, b.vy) || 1;
            const kb = b.knockback * (e.kind === 'APEX_BOSS' ? 0.12 : e.kind === 'SHIELD_BRUTE' ? 0.45 : 1);
            e.x += (b.vx / len) * kb * 0.12;
            e.y += (b.vy / len) * kb * 0.12;

            if (b.splashRadius > 0) {
              this.triggerExplosion(b.x, b.y, b.splashRadius, dmg * 0.72, b.color);
              remove = true;
              break;
            }
            if (b.pierceLeft > 0) {
              b.pierceLeft--;
            } else {
              remove = true;
              break;
            }
          }
        }
        if (remove) this.bullets.splice(i, 1);
      }
    }
  }

  private triggerExplosion(x: number, y: number, radius: number, damage: number, color: string) {
    this.shockwaves.push({ x, y, radius: 12, maxRadius: radius, color, life: 0.3, maxLife: 0.3 });
    this.spawnSparks(x, y, color, 12);
    this.screenShake = Math.max(this.screenShake, 7);
    soundEngine.explosion();
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (Math.hypot(e.x - x, e.y - y) <= radius + e.radius) {
        this.damageEnemy(e, damage, false);
      }
    }
  }

  private damageEnemy(e: ActiveEnemy, amount: number, isCrit: boolean) {
    e.hp -= amount;
    e.hitFlash = 0.12;
    this.spawnSparks(e.x, e.y, isCrit ? '#FBBF24' : e.color, isCrit ? 6 : 3);
    this.floatingTexts.push({
      x: e.x + (Math.random() - 0.5) * 18,
      y: e.y - e.radius - 6,
      vy: -48,
      text: `${Math.round(amount)}${isCrit ? '!' : ''}`,
      color: isCrit ? '#FBBF24' : '#F8FAFC',
      life: 0.48,
      maxLife: 0.48,
      isCrit,
    });
    soundEngine.hit(isCrit);

    if (e.hp <= 0) {
      const idx = this.enemies.indexOf(e);
      if (idx >= 0) this.enemies.splice(idx, 1);
      this.onEnemyKilled(e);
    }
  }

  private onEnemyKilled(e: ActiveEnemy) {
    const spec = ENEMY_SPECS[e.kind];
    this.kills += 1;
    this.score += e.kind === 'APEX_BOSS' ? 1200 : e.kind === 'SHIELD_BRUTE' ? 240 : 100;
    this.spawnSparks(e.x, e.y, e.color, e.kind === 'APEX_BOSS' ? 28 : 12);
    soundEngine.enemyKill();

    if (e.kind === 'BOMBER' || this.modifiers.has('volatile_foes')) {
      this.shockwaves.push({ x: e.x, y: e.y, radius: 10, maxRadius: 85, color: '#FACC15', life: 0.3, maxLife: 0.3 });
      if (Math.hypot(this.px - e.x, this.py - e.y) < 82) {
        this.damagePlayer(18);
      }
    }

    const coinVal = Math.max(5, Math.round(spec.coinDrop * this.salvageMult));
    this.pickups.push({ x: e.x, y: e.y, kind: 'COIN', value: coinVal, life: 14, bobOffset: Math.random() * 6 });

    if (Math.random() < spec.gemChance * this.salvageMult) {
      this.pickups.push({
        x: e.x + (Math.random() - 0.5) * 20,
        y: e.y + (Math.random() - 0.5) * 20,
        kind: 'GEM',
        value: e.kind === 'APEX_BOSS' ? 2 : 1,
        life: 16,
        bobOffset: Math.random() * 6,
      });
    } else if (!this.modifiers.has('no_medkits') && Math.random() < 0.09) {
      this.pickups.push({ x: e.x, y: e.y, kind: 'MEDKIT', value: Math.round(this.maxHp * 0.22), life: 16, bobOffset: Math.random() * 6 });
    }
  }

  private damagePlayer(rawAmount: number) {
    if (this.invulnTimer > 0 || this.isFinished) return;
    if (Math.random() < this.evasionChance) {
      this.floatingTexts.push({ x: this.px, y: this.py - 28, vy: -42, text: 'PHASE', color: '#22D3EE', life: 0.55, maxLife: 0.55, isCrit: false });
      return;
    }
    const dmg = Math.max(2, Math.round(rawAmount * (1 - this.armorReduction)));
    this.hp = Math.max(0, this.hp - dmg);
    this.invulnTimer = 0.42;
    this.hitFlash = 0.8;
    this.screenShake = Math.max(this.screenShake, 10);
    soundEngine.playerHit();
    this.floatingTexts.push({ x: this.px, y: this.py - 28, vy: -50, text: `-${dmg}`, color: '#EF4444', life: 0.55, maxLife: 0.55, isCrit: true });
    if (this.hp <= 0) {
      this.finish(false);
    }
  }

  private updateEnemies(dt: number) {
    for (const e of this.enemies) {
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
      if (e.slowTimer > 0) e.slowTimer = Math.max(0, e.slowTimer - dt);
      const dx = this.px - e.x;
      const dy = this.py - e.y;
      const dist = Math.hypot(dx, dy) || 1;
      e.angle = Math.atan2(dy, dx);

      const moveMult = e.slowTimer > 0 ? 0.52 : 1;
      const preferredDist = e.kind === 'RANGER' ? 250 : e.kind === 'APEX_BOSS' ? 190 : 0;
      if (dist > preferredDist) {
        e.x += (dx / dist) * e.speed * moveMult * dt;
        e.y += (dy / dist) * e.speed * moveMult * dt;
      }

      // Soft separation
      for (const other of this.enemies) {
        if (other.id === e.id) continue;
        const ox = e.x - other.x;
        const oy = e.y - other.y;
        const od = Math.hypot(ox, oy);
        const minSep = e.radius + other.radius;
        if (od > 0.1 && od < minSep) {
          e.x += (ox / od) * 32 * dt;
          e.y += (oy / od) * 32 * dt;
        }
      }

      const r = this.resolveObstacles(e.x, e.y, e.radius);
      e.x = r.x;
      e.y = r.y;

      // Contact damage
      if (dist < e.radius + this.playerRadius) {
        this.damagePlayer(e.contactDamage);
      }

      // Ranged shooting
      const spec = ENEMY_SPECS[e.kind];
      if (spec.shootsProjectiles) {
        e.shootTimer -= dt;
        if (e.shootTimer <= 0) {
          if (e.kind === 'APEX_BOSS') {
            const count = 5;
            for (let k = 0; k < count; k++) {
              const a = e.angle + (k - 2) * 0.24;
              this.bullets.push({
                x: e.x + Math.cos(a) * e.radius,
                y: e.y + Math.sin(a) * e.radius,
                vx: Math.cos(a) * 340,
                vy: Math.sin(a) * 340,
                radius: 8,
                damage: 16,
                color: '#EF4444',
                life: 3.2,
                maxLife: 3.2,
                isEnemy: true,
                pierceLeft: 0,
                bounceLeft: 0,
                splashRadius: 0,
                homingStrength: 0,
                knockback: 0,
                physicsType: 'STANDARD',
                drag: 0,
                hitIds: new Set(),
              });
            }
            e.shootTimer = 2.0;
          } else {
            this.bullets.push({
              x: e.x + Math.cos(e.angle) * e.radius,
              y: e.y + Math.sin(e.angle) * e.radius,
              vx: Math.cos(e.angle) * 310,
              vy: Math.sin(e.angle) * 310,
              radius: 6,
              damage: 13,
              color: '#A855F7',
              life: 2.8,
              maxLife: 2.8,
              isEnemy: true,
              pierceLeft: 0,
              bounceLeft: 0,
              splashRadius: 0,
              homingStrength: 0,
              knockback: 0,
              physicsType: 'STANDARD',
              drag: 0,
              hitIds: new Set(),
            });
            e.shootTimer = 2.2;
          }
        }
      }
    }
  }

  private updatePickups(dt: number) {
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const p = this.pickups[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.pickups.splice(i, 1);
        continue;
      }
      const dx = this.px - p.x;
      const dy = this.py - p.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d < this.magnetRadius) {
        const pull = 360 * (1 - d / (this.magnetRadius + 20)) + 160;
        p.x += (dx / d) * pull * dt;
        p.y += (dy / d) * pull * dt;
      }
      if (d < this.playerRadius + 14) {
        if (p.kind === 'COIN') {
          this.coinsEarned += p.value;
          soundEngine.pickup(false);
        } else if (p.kind === 'GEM') {
          this.gemsEarned += p.value;
          soundEngine.pickup(true);
        } else {
          this.hp = Math.min(this.maxHp, this.hp + p.value);
          this.floatingTexts.push({ x: this.px, y: this.py - 32, vy: -36, text: `+${p.value} HP`, color: '#22C55E', life: 0.7, maxLife: 0.7, isCrit: false });
          soundEngine.pickup(false);
        }
        this.pickups.splice(i, 1);
      }
    }
  }

  private updateFx(dt: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.92;
      p.vy *= 0.92;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const s = this.shockwaves[i];
      s.life -= dt;
      s.radius = s.maxRadius * (1 - Math.max(0, s.life) / s.maxLife);
      if (s.life <= 0) this.shockwaves.splice(i, 1);
    }
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const t = this.floatingTexts[i];
      t.life -= dt;
      t.y += t.vy * dt;
      if (t.life <= 0) this.floatingTexts.splice(i, 1);
    }
  }

  private spawnSparks(x: number, y: number, color: string, count: number) {
    for (let i = 0; i < count; i++) {
      if (this.particles.length > 220) break;
      const a = Math.random() * Math.PI * 2;
      const spd = 70 + Math.random() * 220;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 2.5 + Math.random() * 3.5,
        color,
        life: 0.22 + Math.random() * 0.22,
        maxLife: 0.44,
      });
    }
  }

  private resolveObstacles(x: number, y: number, r: number): { x: number; y: number } {
    let rx = clamp(x, r + 6, ARENA_WIDTH - r - 6);
    let ry = clamp(y, r + 6, ARENA_HEIGHT - r - 6);
    for (const o of this.stage.obstacles) {
      const nx = clamp(rx, o.x, o.x + o.w);
      const ny = clamp(ry, o.y, o.y + o.h);
      const dx = rx - nx;
      const dy = ry - ny;
      const dist = Math.hypot(dx, dy);
      if (dist < r) {
        if (dist > 0.001) {
          const push = r - dist;
          rx += (dx / dist) * push;
          ry += (dy / dist) * push;
        } else {
          const dl = Math.abs(rx - o.x);
          const dr = Math.abs(o.x + o.w - rx);
          const dt = Math.abs(ry - o.y);
          const db = Math.abs(o.y + o.h - ry);
          const m = Math.min(dl, dr, dt, db);
          if (m === dl) rx = o.x - r;
          else if (m === dr) rx = o.x + o.w + r;
          else if (m === dt) ry = o.y - r;
          else ry = o.y + o.h + r;
        }
      }
    }
    return { x: clamp(rx, r + 6, ARENA_WIDTH - r - 6), y: clamp(ry, r + 6, ARENA_HEIGHT - r - 6) };
  }

  private finish(victory: boolean) {
    if (this.isFinished) return;
    this.isFinished = true;
    this.victory = victory;
    if (victory) {
      this.coinsEarned += this.stage.coinReward;
      this.gemsEarned += this.firstClear ? this.stage.gemReward : Math.max(1, Math.round(this.stage.gemReward * 0.5));
      soundEngine.victory();
    } else {
      soundEngine.defeat();
    }
  }

  public getResult(): CombatResultSummary {
    return {
      stageId: this.stage.id,
      stageTitle: this.stage.title,
      victory: this.victory,
      score: this.score,
      kills: this.kills,
      waveReached: this.waveIndex + 1,
      totalWaves: this.stage.isEndless ? this.waveIndex + 1 : this.stage.waves.length,
      elapsedSec: Math.round(this.elapsedSec),
      coinsEarned: this.coinsEarned,
      gemsEarned: this.gemsEarned,
      firstClearBonus: this.victory && this.firstClear,
    };
  }

  public getSnapshot(): CombatSnapshot {
    return {
      hp: Math.round(this.hp),
      maxHp: Math.round(this.maxHp),
      stamina: Math.round(this.stamina),
      maxStamina: Math.round(this.maxStamina),
      boostCost: Math.round(this.boostCost),
      ammo: this.ammo,
      magSize: this.magSize,
      isReloading: this.isReloading,
      reloadProgress: this.isReloading ? 1 - Math.max(0, this.reloadTimer) / this.reloadSec : 1,
      waveIndex: this.waveIndex + 1,
      totalWaves: this.stage.isEndless ? 0 : this.stage.waves.length,
      isEndless: !!this.stage.isEndless,
      enemiesRemaining: this.enemies.length + this.spawnQueue.length,
      kills: this.kills,
      score: this.score,
      coinsEarned: this.coinsEarned,
      gemsEarned: this.gemsEarned,
      elapsedSec: Math.floor(this.elapsedSec),
      overdriveUnlocked: this.overdriveUnlocked,
      overdriveActive: this.overdriveActive,
      overdriveRemainingSec: this.overdriveRemaining,
      overdriveCooldownSec: this.overdriveCooldown,
      weaponName: this.weapon.name,
      weaponAccent: this.weapon.accentColor,
      stageTitle: this.stage.title,
      isFinished: this.isFinished,
      victory: this.victory,
    };
  }

  public render(ctx: CanvasRenderingContext2D, viewW: number, viewH: number) {
    ctx.save();
    ctx.fillStyle = this.stage.arenaBg;
    ctx.fillRect(0, 0, viewW, viewH);

    // Camera follows player cleanly inside arena
    const scale = Math.max(viewW / ARENA_WIDTH, viewH / ARENA_HEIGHT) * 0.92;
    const clampedScale = clamp(scale, 0.72, 1.35);
    const halfW = viewW / (2 * clampedScale);
    const halfH = viewH / (2 * clampedScale);
    let camX = this.px;
    let camY = this.py;
    if (ARENA_WIDTH > halfW * 2) camX = clamp(camX, halfW, ARENA_WIDTH - halfW);
    else camX = ARENA_WIDTH / 2;
    if (ARENA_HEIGHT > halfH * 2) camY = clamp(camY, halfH, ARENA_HEIGHT - halfH);
    else camY = ARENA_HEIGHT / 2;

    const shakeX = this.screenShake > 0.2 ? (Math.random() - 0.5) * this.screenShake : 0;
    const shakeY = this.screenShake > 0.2 ? (Math.random() - 0.5) * this.screenShake : 0;

    ctx.translate(viewW / 2 + shakeX, viewH / 2 + shakeY);
    ctx.scale(clampedScale, clampedScale);
    ctx.translate(-camX, -camY);

    // Grid floor
    ctx.fillStyle = this.stage.arenaBg;
    ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);
    ctx.strokeStyle = this.stage.gridColor;
    ctx.lineWidth = 1;
    const step = 60;
    ctx.beginPath();
    for (let x = 0; x <= ARENA_WIDTH; x += step) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, ARENA_HEIGHT);
    }
    for (let y = 0; y <= ARENA_HEIGHT; y += step) {
      ctx.moveTo(0, y);
      ctx.lineTo(ARENA_WIDTH, y);
    }
    ctx.stroke();

    // Arena boundary glow
    ctx.strokeStyle = this.stage.accentColor;
    ctx.lineWidth = 3;
    ctx.strokeRect(2, 2, ARENA_WIDTH - 4, ARENA_HEIGHT - 4);

    // Obstacles
    for (const o of this.stage.obstacles) {
      ctx.fillStyle = '#111827';
      ctx.fillRect(o.x, o.y, o.w, o.h);
      ctx.fillStyle = '#1F2B42';
      ctx.fillRect(o.x + 3, o.y + 3, o.w - 6, o.h - 6);
      ctx.strokeStyle = this.stage.accentColor + '66';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(o.x, o.y, o.w, o.h);
    }

    // Shockwaves
    for (const s of this.shockwaves) {
      const alpha = Math.max(0, s.life / s.maxLife);
      ctx.strokeStyle = s.color;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = 4 * alpha + 1;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Pickups
    const now = performance.now() / 1000;
    for (const p of this.pickups) {
      const bob = Math.sin(now * 5 + p.bobOffset) * 3;
      const py = p.y + bob;
      if (p.kind === 'COIN') {
        ctx.fillStyle = '#FBBF24';
        ctx.beginPath();
        ctx.arc(p.x, py, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#78350F';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      } else if (p.kind === 'GEM') {
        ctx.fillStyle = '#10F4B2';
        ctx.beginPath();
        ctx.moveTo(p.x, py - 9);
        ctx.lineTo(p.x + 7, py);
        ctx.lineTo(p.x, py + 9);
        ctx.lineTo(p.x - 7, py);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillStyle = '#22C55E';
        ctx.fillRect(p.x - 8, py - 8, 16, 16);
        ctx.fillStyle = '#F8FAFC';
        ctx.fillRect(p.x - 2, py - 5, 4, 10);
        ctx.fillRect(p.x - 5, py - 2, 10, 4);
      }
    }

    // Aim laser line
    ctx.strokeStyle = (this.overdriveActive ? '#A855F7' : this.weapon.accentColor) + '44';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(this.px, this.py);
    ctx.lineTo(this.px + Math.cos(this.aimAngle) * 260, this.py + Math.sin(this.aimAngle) * 260);
    ctx.stroke();
    ctx.setLineDash([]);

    // Player operative
    ctx.save();
    ctx.translate(this.px, this.py);
    if (this.overdriveActive) {
      ctx.strokeStyle = '#A855F7';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, this.playerRadius + 9 + Math.sin(now * 16) * 2, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (this.invulnTimer > 0 && Math.floor(now * 20) % 2 === 0) {
      ctx.globalAlpha = 0.55;
    }
    ctx.rotate(this.aimAngle);
    // Gun barrel
    ctx.fillStyle = this.gunColor;
    ctx.fillRect(6, -5, 22, 10);
    ctx.fillStyle = this.weapon.accentColor;
    ctx.fillRect(18, -3, 10, 6);
    if (this.muzzleFlash > 0) {
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(30, 0, 8, 0, Math.PI * 2);
      ctx.fill();
    }
    // Body
    ctx.fillStyle = '#090D16';
    ctx.beginPath();
    ctx.arc(0, 0, this.playerRadius + 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = this.playerColor;
    ctx.beginPath();
    ctx.arc(0, 0, this.playerRadius, 0, Math.PI * 2);
    ctx.fill();
    // Visor
    ctx.fillStyle = '#090D16';
    ctx.fillRect(3, -8, 10, 16);
    ctx.fillStyle = '#E0F2FE';
    ctx.fillRect(6, -6, 5, 12);
    ctx.restore();
    ctx.globalAlpha = 1;

    // Enemies
    for (const e of this.enemies) {
      ctx.save();
      ctx.translate(e.x, e.y);
      ctx.fillStyle = e.hitFlash > 0 ? '#FFFFFF' : e.slowTimer > 0 ? '#38BDF8' : e.color;
      ctx.beginPath();
      if (e.kind === 'SHIELD_BRUTE' || e.kind === 'APEX_BOSS') {
        for (let s = 0; s < 6; s++) {
          const a = e.angle + (s * Math.PI) / 3;
          const x = Math.cos(a) * e.radius;
          const y = Math.sin(a) * e.radius;
          if (s === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
      } else if (e.kind === 'RANGER' || e.kind === 'BOMBER') {
        ctx.rotate(e.angle);
        ctx.moveTo(e.radius, 0);
        ctx.lineTo(-e.radius * 0.8, -e.radius * 0.85);
        ctx.lineTo(-e.radius * 0.4, 0);
        ctx.lineTo(-e.radius * 0.8, e.radius * 0.85);
        ctx.closePath();
      } else {
        ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.strokeStyle = '#090D16';
      ctx.lineWidth = 2;
      ctx.stroke();

      // HP bar for damaged enemies / bosses
      if (e.hp < e.maxHp || e.kind === 'APEX_BOSS') {
        const bw = e.radius * 2;
        ctx.fillStyle = '#090D16CC';
        ctx.fillRect(-bw / 2, -e.radius - 11, bw, 5);
        ctx.fillStyle = e.kind === 'APEX_BOSS' ? '#EF4444' : e.color;
        ctx.fillRect(-bw / 2, -e.radius - 11, bw * clamp(e.hp / e.maxHp, 0, 1), 5);
      }
      ctx.restore();
    }

    // Bullets
    for (const b of this.bullets) {
      ctx.fillStyle = b.color;
      ctx.beginPath();
      if ((b.physicsType === 'PIERCING_RAIL' || b.physicsType === 'VORTEX_ENGINE_BEAM') && !b.isEnemy) {
        const a = Math.atan2(b.vy, b.vx);
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(a);
        ctx.fillRect(-16, -b.radius * 0.5, 32, b.radius);
        ctx.restore();
      } else {
        ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Particles
    for (const p of this.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Floating damage text
    ctx.textAlign = 'center';
    for (const t of this.floatingTexts) {
      ctx.globalAlpha = Math.max(0, t.life / t.maxLife);
      ctx.font = t.isCrit ? '700 15px "JetBrains Mono", monospace' : '600 12px "JetBrains Mono", monospace';
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.globalAlpha = 1;

    ctx.restore();

    // Red damage vignette
    if (this.hitFlash > 0.02) {
      ctx.fillStyle = `rgba(239,68,68,${Math.min(0.32, this.hitFlash * 0.35)})`;
      ctx.fillRect(0, 0, viewW, viewH);
    }
  }
}
