import React, { useEffect, useRef, useState } from 'react';
import {
  Coins,
  Gem,
  Lock,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { StageSpec } from '../data/catalogs';
import { CombatSimulation, CombatSnapshot, InputState } from '../game/combatEngine';
import { CombatResultSummary, PlayerProfile } from '../state/types';
import { soundEngine } from '../audio/soundEngine';

interface CombatScreenProps {
  stage: StageSpec;
  profile: PlayerProfile;
  hasNextStage: boolean;
  onToggleAudio: () => void;
  onComplete: (result: CombatResultSummary) => void;
  onNextStage: () => void;
  onExit: () => void;
}

interface StickVisual {
  active: boolean;
  originX: number;
  originY: number;
  knobX: number;
  knobY: number;
}

const STICK_RADIUS = 54;

export const CombatScreen: React.FC<CombatScreenProps> = ({
  stage,
  profile,
  hasNextStage,
  onToggleAudio,
  onComplete,
  onNextStage,
  onExit,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const simRef = useRef<CombatSimulation | null>(null);
  const reportedRef = useRef(false);
  const pausedRef = useRef(false);
  const inputRef = useRef<InputState>({ moveX: 0, moveY: 0, aimX: 0, aimY: 0, firing: false });
  const keysRef = useRef<Set<string>>(new Set());
  const mouseRef = useRef<{ down: boolean; x: number; y: number }>({ down: false, x: 0, y: 0 });
  const touchIdsRef = useRef<{ move: number | null; aim: number | null }>({ move: null, aim: null });

  const [paused, setPaused] = useState(false);
  const [showRestartConfirm, setShowRestartConfirm] = useState(false);
  const [moveVisual, setMoveVisual] = useState<StickVisual>({ active: false, originX: 0, originY: 0, knobX: 0, knobY: 0 });
  const [aimVisual, setAimVisual] = useState<StickVisual>({ active: false, originX: 0, originY: 0, knobX: 0, knobY: 0 });
  const moveOriginRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const aimOriginRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const [snap, setSnap] = useState<CombatSnapshot>(() => {
    const s = new CombatSimulation(stage, profile);
    simRef.current = s;
    return s.getSnapshot();
  });
  const [summary, setSummary] = useState<CombatResultSummary | null>(null);

  useEffect(() => {
    pausedRef.current = paused || showRestartConfirm;
  }, [paused, showRestartConfirm]);

  const restartStage = () => {
    const s = new CombatSimulation(stage, profile);
    simRef.current = s;
    reportedRef.current = false;
    setSummary(null);
    setPaused(false);
    setShowRestartConfirm(false);
    setSnap(s.getSnapshot());
  };

  useEffect(() => {
    const s = new CombatSimulation(stage, profile);
    simRef.current = s;
    reportedRef.current = false;
    setSummary(null);
    setPaused(false);
    setShowRestartConfirm(false);
    setSnap(s.getSnapshot());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage.id]);

  // Main 60fps loop
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();
    let hudAccum = 0;

    const handleResize = () => {
      const c = canvasRef.current;
      if (!c) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      c.width = Math.floor(window.innerWidth * dpr);
      c.height = Math.floor(window.innerHeight * dpr);
    };
    handleResize();
    window.addEventListener('resize', handleResize);

    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      keysRef.current.add(k);
      if (k === 'r') simRef.current?.triggerReload();
      if (k === ' ' || k === 'shift') {
        e.preventDefault();
        simRef.current?.triggerDash(inputRef.current.moveX, inputRef.current.moveY);
      }
      if (k === 'q' || k === 'e') simRef.current?.triggerOverdrive();
      if (k === 'escape' || k === 'p') setPaused((p) => !p);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key.toLowerCase());
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    const tick = (ts: number) => {
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;

      const sim = simRef.current;
      const canvas = canvasRef.current;
      if (sim && canvas) {
        // Keyboard fallback blended cleanly when touch stick is idle
        const keys = keysRef.current;
        let kmx = 0;
        let kmy = 0;
        if (keys.has('w') || keys.has('arrowup')) kmy -= 1;
        if (keys.has('s') || keys.has('arrowdown')) kmy += 1;
        if (keys.has('a') || keys.has('arrowleft')) kmx -= 1;
        if (keys.has('d') || keys.has('arrowright')) kmx += 1;

        const merged: InputState = { ...inputRef.current };
        if (touchIdsRef.current.move === null && (kmx !== 0 || kmy !== 0)) {
          merged.moveX = kmx;
          merged.moveY = kmy;
        }
        if (touchIdsRef.current.aim === null && mouseRef.current.down) {
          merged.aimX = mouseRef.current.x - window.innerWidth / 2;
          merged.aimY = mouseRef.current.y - window.innerHeight / 2;
          merged.firing = true;
        }

        if (!pausedRef.current && !sim.isFinished) {
          sim.step(dt, merged);
        }

        const ctx = canvas.getContext('2d');
        if (ctx) {
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          sim.render(ctx, window.innerWidth, window.innerHeight);
        }

        hudAccum += dt;
        if (hudAccum >= 0.06 || sim.isFinished) {
          hudAccum = 0;
          setSnap(sim.getSnapshot());
        }

        if (sim.isFinished && !reportedRef.current) {
          reportedRef.current = true;
          const res = sim.getResult();
          setSummary(res);
          onComplete(res);
        }
      }

      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [onComplete]);

  // Multi-touch handlers for left (move) and right (aim + fire) floating virtual joysticks
  const handleTouchStartMove = (e: React.TouchEvent) => {
    soundEngine.unlock();
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (touchIdsRef.current.move === null) {
        touchIdsRef.current.move = t.identifier;
        moveOriginRef.current = { x: t.clientX, y: t.clientY };
        setMoveVisual({ active: true, originX: t.clientX, originY: t.clientY, knobX: 0, knobY: 0 });
        inputRef.current.moveX = 0;
        inputRef.current.moveY = 0;
      }
    }
  };

  const handleTouchMoveMove = (e: React.TouchEvent) => {
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === touchIdsRef.current.move) {
        const dx = t.clientX - moveOriginRef.current.x;
        const dy = t.clientY - moveOriginRef.current.y;
        const dist = Math.hypot(dx, dy);
        const clamped = Math.min(dist, STICK_RADIUS);
        const nx = dist > 0.001 ? dx / dist : 0;
        const ny = dist > 0.001 ? dy / dist : 0;
        inputRef.current.moveX = (nx * clamped) / STICK_RADIUS;
        inputRef.current.moveY = (ny * clamped) / STICK_RADIUS;
        setMoveVisual({
          active: true,
          originX: moveOriginRef.current.x,
          originY: moveOriginRef.current.y,
          knobX: nx * clamped,
          knobY: ny * clamped,
        });
      }
    }
  };

  const handleTouchEndMove = (e: React.TouchEvent) => {
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === touchIdsRef.current.move) {
        touchIdsRef.current.move = null;
        inputRef.current.moveX = 0;
        inputRef.current.moveY = 0;
        setMoveVisual((v) => ({ ...v, active: false, knobX: 0, knobY: 0 }));
      }
    }
  };

  const handleTouchStartAim = (e: React.TouchEvent) => {
    soundEngine.unlock();
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (touchIdsRef.current.aim === null) {
        touchIdsRef.current.aim = t.identifier;
        aimOriginRef.current = { x: t.clientX, y: t.clientY };
        setAimVisual({ active: true, originX: t.clientX, originY: t.clientY, knobX: 0, knobY: 0 });
        inputRef.current.firing = profile.settings.autoFireOnAim;
      }
    }
  };

  const handleTouchMoveAim = (e: React.TouchEvent) => {
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === touchIdsRef.current.aim) {
        const dx = t.clientX - aimOriginRef.current.x;
        const dy = t.clientY - aimOriginRef.current.y;
        const dist = Math.hypot(dx, dy);
        const clamped = Math.min(dist, STICK_RADIUS);
        const nx = dist > 0.001 ? dx / dist : 0;
        const ny = dist > 0.001 ? dy / dist : 0;
        if (dist > 8) {
          inputRef.current.aimX = nx;
          inputRef.current.aimY = ny;
        }
        inputRef.current.firing = true;
        setAimVisual({
          active: true,
          originX: aimOriginRef.current.x,
          originY: aimOriginRef.current.y,
          knobX: nx * clamped,
          knobY: ny * clamped,
        });
      }
    }
  };

  const handleTouchEndAim = (e: React.TouchEvent) => {
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === touchIdsRef.current.aim) {
        touchIdsRef.current.aim = null;
        inputRef.current.firing = false;
        setAimVisual((v) => ({ ...v, active: false, knobX: 0, knobY: 0 }));
      }
    }
  };

  const hpPct = Math.max(0, Math.min(100, (snap.hp / Math.max(1, snap.maxHp)) * 100));
  const stamPct = Math.max(0, Math.min(100, (snap.stamina / Math.max(1, snap.maxStamina)) * 100));
  const boostReady = snap.stamina >= snap.boostCost;
  const overdriveReady = snap.overdriveUnlocked && !snap.overdriveActive && snap.overdriveCooldownSec <= 0;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#090D16] ios-touch-surface overflow-hidden"
      onMouseDown={(e) => {
        if ((e.target as HTMLElement).closest('button')) return;
        soundEngine.unlock();
        mouseRef.current = { down: true, x: e.clientX, y: e.clientY };
      }}
      onMouseMove={(e) => {
        mouseRef.current.x = e.clientX;
        mouseRef.current.y = e.clientY;
      }}
      onMouseUp={() => {
        mouseRef.current.down = false;
      }}
    >
      {/* Full-screen Combat Canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full block" />

      {/* Left Floating Virtual Stick Zone (Move) */}
      <div
        className="absolute inset-y-0 left-0 w-1/2 z-10"
        onTouchStart={handleTouchStartMove}
        onTouchMove={handleTouchMoveMove}
        onTouchEnd={handleTouchEndMove}
        onTouchCancel={handleTouchEndMove}
      />

      {/* Right Floating Virtual Stick Zone (Aim & Auto-Fire) */}
      <div
        className="absolute inset-y-0 right-0 w-1/2 z-10"
        onTouchStart={handleTouchStartAim}
        onTouchMove={handleTouchMoveAim}
        onTouchEnd={handleTouchEndAim}
        onTouchCancel={handleTouchEndAim}
      />

      {/* Visual Move Joystick */}
      {moveVisual.active ? (
        <div
          className="pointer-events-none fixed z-20 rounded-full border-2 border-[#22D3EE]/70 bg-[#22D3EE]/10"
          style={{
            width: STICK_RADIUS * 2,
            height: STICK_RADIUS * 2,
            left: moveVisual.originX - STICK_RADIUS,
            top: moveVisual.originY - STICK_RADIUS,
          }}
        >
          <div
            className="absolute rounded-full bg-[#22D3EE]/85 shadow-lg"
            style={{
              width: 44,
              height: 44,
              left: STICK_RADIUS - 22 + moveVisual.knobX,
              top: STICK_RADIUS - 22 + moveVisual.knobY,
            }}
          />
        </div>
      ) : (
        <div className="pointer-events-none fixed bottom-24 left-6 z-20 flex h-24 w-24 items-center justify-center rounded-full border border-dashed border-[#22D3EE]/35 bg-[#090D16]/25">
          <span className="font-mono-num text-[10px] font-bold tracking-wider text-[#22D3EE]/70">MOVE</span>
        </div>
      )}

      {/* Visual Aim Joystick */}
      {aimVisual.active ? (
        <div
          className="pointer-events-none fixed z-20 rounded-full border-2 border-[#EF4444]/75 bg-[#EF4444]/10"
          style={{
            width: STICK_RADIUS * 2,
            height: STICK_RADIUS * 2,
            left: aimVisual.originX - STICK_RADIUS,
            top: aimVisual.originY - STICK_RADIUS,
          }}
        >
          <div
            className="absolute rounded-full bg-[#EF4444]/85 shadow-lg"
            style={{
              width: 44,
              height: 44,
              left: STICK_RADIUS - 22 + aimVisual.knobX,
              top: STICK_RADIUS - 22 + aimVisual.knobY,
            }}
          />
        </div>
      ) : (
        <div className="pointer-events-none fixed bottom-24 right-6 z-20 flex h-24 w-24 items-center justify-center rounded-full border border-dashed border-[#EF4444]/35 bg-[#090D16]/25">
          <span className="font-mono-num text-[10px] font-bold tracking-wider text-[#EF4444]/70">AIM / FIRE</span>
        </div>
      )}

      {/* Top Tactical HUD */}
      <div className="pointer-events-none fixed top-0 inset-x-0 z-30 pt-safe px-3">
        <div className="mx-auto flex max-w-5xl items-start justify-between gap-2">
          {/* HP & Stamina */}
          <div className="w-44 sm:w-56 rounded-[14px] border border-[#2E3C57]/80 bg-[#090D16]/80 p-2 backdrop-blur-md">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-mono-num font-bold text-[#F8FAFC]">HP {snap.hp}/{snap.maxHp}</span>
              <span className="font-mono-num text-[#38BDF8]">{snap.stamina}%</span>
            </div>
            <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-[#172033]">
              <div
                className="h-full transition-all duration-100"
                style={{ width: `${hpPct}%`, backgroundColor: hpPct < 30 ? '#EF4444' : '#22C55E' }}
              />
            </div>
            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#172033]">
              <div className="h-full bg-[#38BDF8] transition-all duration-75" style={{ width: `${stamPct}%` }} />
            </div>
          </div>

          {/* Center Wave / Score */}
          <div className="rounded-[14px] border border-[#2E3C57]/80 bg-[#090D16]/80 px-3 py-1.5 text-center backdrop-blur-md">
            <div className="font-mono-num text-[11px] font-bold text-[#22D3EE]">
              {snap.isEndless ? `WAVE ${snap.waveIndex} · ∞` : `WAVE ${snap.waveIndex}/${snap.totalWaves}`}
            </div>
            <div className="flex items-center justify-center gap-2 text-[10px] text-[#94A3B8] font-mono-num">
              <span>{snap.enemiesRemaining} LEFT</span>
              <span>·</span>
              <span className="text-[#FBBF24]">{snap.coinsEarned}C</span>
              <span className="text-[#10F4B2]">{snap.gemsEarned}G</span>
            </div>
          </div>

          {/* Audio + Pause */}
          <div className="pointer-events-auto flex items-center gap-1.5">
            <button
              onClick={onToggleAudio}
              className="flex h-10 w-10 items-center justify-center rounded-[12px] border border-[#2E3C57] bg-[#090D16]/85 text-[#F8FAFC] backdrop-blur-md active:scale-95"
              aria-label="Toggle audio"
            >
              {profile.settings.audioEnabled ? <Volume2 className="w-4 h-4 text-[#22D3EE]" /> : <VolumeX className="w-4 h-4 text-[#64748B]" />}
            </button>
            <button
              onClick={() => setPaused((p) => !p)}
              className="flex h-10 w-10 items-center justify-center rounded-[12px] border border-[#2E3C57] bg-[#090D16]/85 text-[#F8FAFC] backdrop-blur-md active:scale-95"
              aria-label="Pause"
            >
              <Pause className="w-4 h-4 text-[#F8FAFC]" />
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Action Bar — Exact Android Cluster (Weapon/Ammo + BOOST + DRIVE + RESTART + RELOAD) */}
      <div className="pointer-events-none fixed bottom-0 inset-x-0 z-30 pb-safe px-3">
        <div className="mx-auto flex max-w-2xl flex-col items-center gap-2">
          {/* Ammo Pill */}
          <div className="rounded-[12px] border border-[#2E3C57]/80 bg-[#090D16]/85 px-3 py-1 flex items-center gap-2 backdrop-blur-md">
            <span className="text-[11px] font-medium text-[#94A3B8] max-w-[140px] truncate">{snap.weaponName}</span>
            <span
              className="font-mono-num text-xs font-bold"
              style={{ color: snap.ammo <= 2 && !snap.isReloading ? '#EF4444' : snap.weaponAccent }}
            >
              {snap.isReloading ? `RELOAD ${Math.round(snap.reloadProgress * 100)}%` : snap.overdriveActive ? '∞ MAG' : `${snap.ammo}/${snap.magSize}`}
            </span>
          </div>

          {/* Action Buttons */}
          <div className="pointer-events-auto flex items-center gap-2">
            {/* BOOST */}
            <button
              onClick={() => simRef.current?.triggerDash(inputRef.current.moveX, inputRef.current.moveY)}
              disabled={!boostReady}
              className={`flex h-[54px] w-[66px] flex-col items-center justify-center rounded-[14px] border-[1.5px] transition active:scale-95 ${
                boostReady
                  ? 'border-[#38BDF8] bg-[#38BDF8]/25 text-[#F8FAFC]'
                  : 'border-[#2E3C57] bg-[#111827]/80 text-[#64748B]'
              }`}
            >
              <Zap className={`w-4 h-4 ${boostReady ? 'text-[#38BDF8]' : 'text-[#64748B]'}`} />
              <span className="font-mono-num text-[10px] font-bold mt-0.5">BOOST</span>
            </button>

            {/* DRIVE (Overdrive Core) */}
            <button
              onClick={() => simRef.current?.triggerOverdrive()}
              disabled={!overdriveReady}
              className={`flex h-[54px] w-[66px] flex-col items-center justify-center rounded-[14px] border-[1.5px] transition active:scale-95 ${
                snap.overdriveActive
                  ? 'border-[#A855F7] bg-[#A855F7]/40 text-[#F8FAFC]'
                  : overdriveReady
                  ? 'border-[#A855F7] bg-[#A855F7]/25 text-[#F8FAFC]'
                  : 'border-[#2E3C57] bg-[#111827]/80 text-[#64748B]'
              }`}
            >
              {snap.overdriveUnlocked ? (
                <Sparkles className={`w-4 h-4 ${snap.overdriveActive || overdriveReady ? 'text-[#A855F7]' : 'text-[#64748B]'}`} />
              ) : (
                <Lock className="w-4 h-4 text-[#64748B]" />
              )}
              <span className="font-mono-num text-[10px] font-bold mt-0.5">
                {!snap.overdriveUnlocked
                  ? '5G LOCK'
                  : snap.overdriveActive
                  ? `${snap.overdriveRemainingSec.toFixed(1)}s`
                  : overdriveReady
                  ? 'DRIVE'
                  : `${Math.ceil(snap.overdriveCooldownSec)}s`}
              </span>
            </button>

            {/* RESTART */}
            <button
              onClick={() => setShowRestartConfirm(true)}
              className="flex h-[54px] w-[66px] flex-col items-center justify-center rounded-[14px] border-[1.5px] border-[#F59E0B]/75 bg-[#F59E0B]/20 text-[#F8FAFC] transition active:scale-95"
            >
              <RotateCcw className="w-4 h-4 text-[#F59E0B]" />
              <span className="font-mono-num text-[10px] font-bold mt-0.5">RESTART</span>
            </button>

            {/* RELOAD */}
            <button
              onClick={() => simRef.current?.triggerReload()}
              disabled={snap.isReloading}
              className="flex h-[54px] w-[54px] items-center justify-center rounded-[14px] border-[1.5px] bg-[#172033]/90 transition active:scale-95"
              style={{ borderColor: snap.weaponAccent + '99' }}
              aria-label="Reload weapon"
            >
              <RefreshCw
                className={`w-5 h-5 ${snap.isReloading ? 'animate-spin text-[#64748B]' : ''}`}
                style={{ color: snap.isReloading ? undefined : snap.weaponAccent }}
              />
            </button>
          </div>
        </div>
      </div>

      {/* Pause Modal */}
      {paused && !summary && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-xs rounded-[20px] border border-[#2E3C57] bg-[#111827] p-5 text-center shadow-2xl">
            <h2 className="font-display text-2xl font-bold text-[#F8FAFC]">PAUSED</h2>
            <p className="mt-1 text-xs text-[#94A3B8]">{stage.title} · Wave {snap.waveIndex}</p>
            <div className="mt-5 space-y-2.5">
              <button
                onClick={() => setPaused(false)}
                className="flex w-full items-center justify-center gap-2 rounded-[14px] bg-[#22D3EE] py-3 text-sm font-bold text-[#090D16] active:scale-[0.98]"
              >
                <Play className="w-4 h-4 fill-current" />
                Resume
              </button>
              {snap.isEndless && (
                <button
                  onClick={() => {
                    setPaused(false);
                    simRef.current?.extractEndless();
                  }}
                  className="w-full rounded-[14px] border border-[#10F4B2] bg-[#10F4B2]/15 py-3 text-sm font-bold text-[#10F4B2] active:scale-[0.98]"
                >
                  Extract & Keep Loot
                </button>
              )}
              <button
                onClick={restartStage}
                className="w-full rounded-[14px] border border-[#F59E0B]/50 bg-[#172033] py-3 text-sm font-semibold text-[#F59E0B] active:scale-[0.98]"
              >
                Restart Stage
              </button>
              <button
                onClick={onExit}
                className="w-full rounded-[14px] border border-[#2E3C57] bg-[#172033] py-3 text-sm font-semibold text-[#94A3B8] active:scale-[0.98]"
              >
                Exit to Menu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Restart Confirm Dialog */}
      {showRestartConfirm && !summary && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-xs rounded-[20px] border border-[#2E3C57] bg-[#111827] p-5 text-center">
            <h3 className="font-display text-lg font-bold text-[#F8FAFC]">Restart Stage?</h3>
            <p className="mt-1.5 text-xs text-[#94A3B8]">Current wave progress will reset.</p>
            <div className="mt-4 flex gap-2">
              <button
                onClick={() => setShowRestartConfirm(false)}
                className="flex-1 rounded-[12px] border border-[#2E3C57] bg-[#172033] py-2.5 text-sm font-semibold text-[#94A3B8]"
              >
                Cancel
              </button>
              <button
                onClick={restartStage}
                className="flex-1 rounded-[12px] bg-[#F59E0B] py-2.5 text-sm font-bold text-[#090D16]"
              >
                Restart
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Combat Summary Modal (Victory / Defeat) */}
      {summary && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-[22px] border border-[#2E3C57] bg-[#111827] p-6 text-center shadow-2xl">
            <div
              className="font-mono-num text-xs font-bold tracking-widest"
              style={{ color: summary.victory ? '#10F4B2' : '#EF4444' }}
            >
              {summary.victory ? 'SECTOR CLEARED' : 'OPERATIVE DOWN'}
            </div>
            <h2 className="mt-1 font-display text-2xl font-bold text-[#F8FAFC]">{summary.stageTitle}</h2>

            <div className="mt-5 grid grid-cols-3 gap-2 rounded-[14px] bg-[#172033] p-3 border border-[#2E3C57]/60">
              <div>
                <div className="font-mono-num text-lg font-bold text-[#F8FAFC]">{summary.score.toLocaleString()}</div>
                <div className="text-[11px] text-[#94A3B8]">Score</div>
              </div>
              <div>
                <div className="font-mono-num text-lg font-bold text-[#22D3EE]">{summary.kills}</div>
                <div className="text-[11px] text-[#94A3B8]">Kills</div>
              </div>
              <div>
                <div className="font-mono-num text-lg font-bold text-[#A855F7]">{summary.elapsedSec}s</div>
                <div className="text-[11px] text-[#94A3B8]">Time</div>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-center gap-4 rounded-[14px] border border-[#2E3C57]/60 bg-[#090D16] py-3">
              <div className="flex items-center gap-1.5 text-[#FBBF24] font-mono-num font-bold">
                <Coins className="w-4 h-4" />+{summary.coinsEarned.toLocaleString()}
              </div>
              <div className="flex items-center gap-1.5 text-[#10F4B2] font-mono-num font-bold">
                <Gem className="w-4 h-4" />+{summary.gemsEarned}
              </div>
            </div>
            {summary.firstClearBonus && (
              <p className="mt-2 text-xs text-[#10F4B2]">First clear bonus included</p>
            )}

            <div className="mt-5 space-y-2.5">
              {summary.victory && hasNextStage && (
                <button
                  onClick={onNextStage}
                  className="w-full rounded-[14px] bg-[#22D3EE] py-3 text-sm font-bold text-[#090D16] active:scale-[0.98]"
                >
                  Next Stage
                </button>
              )}
              <button
                onClick={restartStage}
                className={`w-full rounded-[14px] py-3 text-sm font-bold active:scale-[0.98] ${
                  summary.victory && hasNextStage
                    ? 'border border-[#2E3C57] bg-[#172033] text-[#F8FAFC]'
                    : 'bg-[#22D3EE] text-[#090D16]'
                }`}
              >
                Play Again
              </button>
              <button
                onClick={onExit}
                className="w-full rounded-[14px] border border-[#2E3C57] bg-[#172033] py-3 text-sm font-semibold text-[#94A3B8] active:scale-[0.98]"
              >
                Return to Menu
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
