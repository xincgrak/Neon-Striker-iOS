import React, { useState } from 'react';
import {
  Coins,
  Gem,
  Play,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  ArenaObstacle,
  FORTUNE_WHEEL_OUTCOMES,
  FortuneWheelOutcome,
  SHOP_PACKS,
  STORY_FILMS,
  ShopPack,
} from '../data/catalogs';
import { CustomRoom, PlayerProfile } from '../state/types';
import { soundEngine } from '../audio/soundEngine';
import { PWAInstallButton } from './PWAInstallButton';

// ================= SHOP MODAL =================
export const ShopModal: React.FC<{
  profile: PlayerProfile;
  onBuyPack: (pack: ShopPack) => void;
  onOpenWheel: () => void;
  onClose: () => void;
}> = ({ profile, onBuyPack, onOpenWheel, onClose }) => {
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-3 sm:p-4 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full max-w-lg max-h-[88vh] flex flex-col rounded-[22px] border border-[#2E3C57] bg-[#111827] overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-[#2E3C57] px-5 py-4">
          <div>
            <h2 className="font-display text-lg font-bold text-[#F8FAFC]">Tactical Shop</h2>
            <p className="text-xs text-[#94A3B8]">
              {profile.coins.toLocaleString()} Coins · {profile.gems} Gems · {profile.wheelSpins} Spins
            </p>
          </div>
          <button onClick={onClose} className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#172033] text-[#94A3B8]">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto scroll-ios p-4 space-y-3">
          <button
            onClick={onOpenWheel}
            className="flex w-full items-center justify-between rounded-[16px] border border-[#A855F7]/60 bg-[#A855F7]/15 p-4 text-left active:scale-[0.98]"
          >
            <div>
              <div className="flex items-center gap-1.5 text-sm font-bold text-[#F8FAFC]">
                <Sparkles className="w-4 h-4 text-[#A855F7]" />
                Fortune Wheel
              </div>
              <div className="text-xs text-[#94A3B8]">
                {profile.wheelSpins} spins available · Win up to 10K Coins + 100 Gems
              </div>
            </div>
            <span className="rounded-[10px] bg-[#A855F7] px-3 py-1.5 text-xs font-bold text-[#F8FAFC]">Open</span>
          </button>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {SHOP_PACKS.map((pack) => (
              <div key={pack.id} className="rounded-[16px] border border-[#2E3C57] bg-[#172033] p-3.5">
                <div className="font-display text-sm font-bold" style={{ color: pack.accentColor }}>
                  {pack.title}
                </div>
                <p className="mt-1 text-xs text-[#94A3B8]">{pack.subtitle}</p>
                <button
                  onClick={() => onBuyPack(pack)}
                  className="mt-3 w-full inline-flex items-center justify-center gap-1.5 rounded-[10px] bg-[#1F2B42] border border-[#2E3C57] py-2 text-xs font-bold text-[#F8FAFC] active:scale-95"
                >
                  {pack.gemCost ? (
                    <>
                      <Gem className="w-3.5 h-3.5 text-[#10F4B2]" /> {pack.gemCost} Gems
                    </>
                  ) : (
                    <>
                      <Coins className="w-3.5 h-3.5 text-[#FBBF24]" /> {pack.coinCost?.toLocaleString()} Coins
                    </>
                  )}
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

// ================= FORTUNE WHEEL MODAL =================
export const FortuneWheelModal: React.FC<{
  spinsAvailable: number;
  onSpinRoll: () => { allowed: boolean; outcome: FortuneWheelOutcome };
  onGrantReward: (outcome: FortuneWheelOutcome) => void;
  onClose: () => void;
}> = ({ spinsAvailable, onSpinRoll, onGrantReward, onClose }) => {
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [lastOutcome, setLastOutcome] = useState<FortuneWheelOutcome | null>(null);

  const sliceAngle = 360 / FORTUNE_WHEEL_OUTCOMES.length;

  const handleSpin = () => {
    if (spinning || spinsAvailable <= 0) return;
    const { allowed, outcome } = onSpinRoll();
    if (!allowed) return;
    setSpinning(true);
    setLastOutcome(null);
    const idx = FORTUNE_WHEEL_OUTCOMES.findIndex((o) => o.number === outcome.number);
    const targetSliceCenter = idx * sliceAngle + sliceAngle / 2;
    const desiredMod = (360 - targetSliceCenter) % 360;
    const currentMod = rotation % 360;
    const delta = 360 * 5 + ((desiredMod - currentMod + 360) % 360);
    setRotation((r) => r + delta);

    let ticks = 0;
    const tickTimer = window.setInterval(() => {
      soundEngine.wheelTick();
      ticks++;
      if (ticks > 14) window.clearInterval(tickTimer);
    }, 220);

    window.setTimeout(() => {
      setSpinning(false);
      setLastOutcome(outcome);
      onGrantReward(outcome);
    }, 3400);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm" onClick={!spinning ? onClose : undefined}>
      <div className="w-full max-w-sm rounded-[22px] border border-[#2E3C57] bg-[#111827] p-5 text-center" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-[#F8FAFC]">Fortune Wheel</h2>
          <button
            onClick={onClose}
            disabled={spinning}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#172033] text-[#94A3B8]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <p className="mt-1 text-xs text-[#94A3B8] font-mono-num">
          {spinsAvailable} Spins Available
        </p>

        {/* Pointer + SVG Wheel */}
        <div className="relative mx-auto mt-5 h-64 w-64">
          <div
            className="absolute left-1/2 -top-2 z-10 -translate-x-1/2 h-0 w-0"
            style={{
              borderLeft: '10px solid transparent',
              borderRight: '10px solid transparent',
              borderTop: '18px solid #FBBF24',
            }}
          />
          <svg
            viewBox="0 0 240 240"
            className="h-full w-full drop-shadow-2xl"
            style={{
              transform: `rotate(${rotation}deg)`,
              transition: spinning ? 'transform 3.3s cubic-bezier(0.16, 0.85, 0.25, 1)' : 'none',
            }}
          >
            {FORTUNE_WHEEL_OUTCOMES.map((o, i) => {
              const a1 = ((i * sliceAngle - 90) * Math.PI) / 180;
              const a2 = (((i + 1) * sliceAngle - 90) * Math.PI) / 180;
              const r = 112;
              const x1 = 120 + r * Math.cos(a1);
              const y1 = 120 + r * Math.sin(a1);
              const x2 = 120 + r * Math.cos(a2);
              const y2 = 120 + r * Math.sin(a2);
              const mid = (a1 + a2) / 2;
              const tx = 120 + 74 * Math.cos(mid);
              const ty = 120 + 74 * Math.sin(mid);
              const deg = (mid * 180) / Math.PI;
              return (
                <g key={o.number}>
                  <path
                    d={`M120,120 L${x1},${y1} A${r},${r} 0 0,1 ${x2},${y2} Z`}
                    fill={o.accentColor}
                    fillOpacity="0.28"
                    stroke={o.accentColor}
                    strokeWidth="2"
                  />
                  <text
                    x={tx}
                    y={ty}
                    fill="#F8FAFC"
                    fontSize="9"
                    fontWeight="700"
                    textAnchor="middle"
                    dominantBaseline="middle"
                    transform={`rotate(${deg + 90}, ${tx}, ${ty})`}
                  >
                    {o.shortValueLabel}
                  </text>
                </g>
              );
            })}
            <circle cx="120" cy="120" r="24" fill="#090D16" stroke="#22D3EE" strokeWidth="2.5" />
            <text x="120" y="124" fill="#22D3EE" fontSize="9" fontWeight="700" textAnchor="middle">SPIN</text>
          </svg>
        </div>

        {lastOutcome && (
          <div className="mt-4 rounded-[12px] border border-[#2E3C57] bg-[#172033] p-3">
            <div className="font-display text-sm font-bold" style={{ color: lastOutcome.accentColor }}>
              {lastOutcome.title}
            </div>
            <div className="text-xs text-[#94A3B8]">{lastOutcome.subtitle}</div>
          </div>
        )}

        <button
          onClick={handleSpin}
          disabled={spinning || spinsAvailable <= 0}
          className="mt-4 w-full rounded-[14px] bg-[#A855F7] py-3 text-sm font-bold text-[#F8FAFC] transition active:scale-[0.98] disabled:opacity-45"
        >
          {spinning ? 'Spinning...' : spinsAvailable > 0 ? 'Spin Wheel' : 'No Spins Left'}
        </button>
      </div>
    </div>
  );
};

// ================= SETTINGS MODAL =================
export const SettingsModal: React.FC<{
  profile: PlayerProfile;
  onUpdateSettings: (patch: Partial<PlayerProfile['settings']>) => void;
  onUpdateName: (name: string) => void;
  onResetProgress: () => void;
  onClose: () => void;
}> = ({ profile, onUpdateSettings, onUpdateName, onResetProgress, onClose }) => {
  const [nameInput, setNameInput] = useState(profile.displayName);
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-3 sm:p-4 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full max-w-md max-h-[88vh] flex flex-col rounded-[22px] border border-[#2E3C57] bg-[#111827] overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-[#2E3C57] px-5 py-4">
          <h2 className="font-display text-lg font-bold text-[#F8FAFC]">Settings</h2>
          <button onClick={onClose} className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#172033] text-[#94A3B8]">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto scroll-ios p-4 space-y-4">
          {/* Callsign */}
          <div>
            <label className="text-xs font-semibold text-[#94A3B8]">Pilot Callsign</label>
            <div className="mt-1.5 flex gap-2">
              <input
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                maxLength={18}
                className="flex-1 rounded-[12px] border border-[#2E3C57] bg-[#172033] px-3 py-2 text-sm text-[#F8FAFC] outline-none focus:border-[#22D3EE]"
              />
              <button
                onClick={() => onUpdateName(nameInput)}
                className="rounded-[12px] bg-[#22D3EE] px-4 py-2 text-xs font-bold text-[#090D16]"
              >
                Save
              </button>
            </div>
          </div>

          {/* Toggles */}
          <div className="space-y-2.5">
            {([
              { key: 'audioEnabled', label: 'Sound Effects', desc: 'Synthesized weapon & UI audio' },
              { key: 'hapticsEnabled', label: 'Haptic Feedback', desc: 'Subtle vibration on hits & kills' },
              { key: 'autoFireOnAim', label: 'Auto-Fire While Aiming', desc: 'Right thumb stick fires automatically' },
            ] as const).map((item) => (
              <button
                key={item.key}
                onClick={() => onUpdateSettings({ [item.key]: !profile.settings[item.key] })}
                className="flex w-full items-center justify-between rounded-[14px] border border-[#2E3C57] bg-[#172033] p-3 text-left"
              >
                <div>
                  <div className="text-sm font-semibold text-[#F8FAFC]">{item.label}</div>
                  <div className="text-xs text-[#94A3B8]">{item.desc}</div>
                </div>
                <span
                  className={`flex h-6 w-11 items-center rounded-full p-0.5 transition ${
                    profile.settings[item.key] ? 'bg-[#22D3EE] justify-end' : 'bg-[#090D16] justify-start'
                  }`}
                >
                  <span className="h-5 w-5 rounded-full bg-white shadow" />
                </span>
              </button>
            ))}
          </div>

          {/* Volume Slider */}
          <div>
            <div className="flex justify-between text-xs text-[#94A3B8]">
              <span>Sound Volume</span>
              <span className="font-mono-num">{Math.round(profile.settings.soundVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={profile.settings.soundVolume}
              onChange={(e) => onUpdateSettings({ soundVolume: parseFloat(e.target.value) })}
              className="mt-2 w-full accent-[#22D3EE]"
            />
          </div>

          <PWAInstallButton />

          {/* Reset */}
          {!confirmReset ? (
            <button
              onClick={() => setConfirmReset(true)}
              className="w-full rounded-[12px] border border-[#EF4444]/40 bg-[#172033] py-2.5 text-xs font-semibold text-[#EF4444]"
            >
              Reset Local Progress
            </button>
          ) : (
            <div className="rounded-[12px] border border-[#EF4444] bg-[#EF4444]/10 p-3 text-center">
              <p className="text-xs text-[#F8FAFC]">Erase all coins, weapons, upgrades, and stage progress?</p>
              <div className="mt-2.5 flex gap-2">
                <button onClick={() => setConfirmReset(false)} className="flex-1 rounded-lg bg-[#172033] py-2 text-xs text-[#94A3B8]">Cancel</button>
                <button onClick={() => { onResetProgress(); setConfirmReset(false); }} className="flex-1 rounded-lg bg-[#EF4444] py-2 text-xs font-bold text-white">Reset</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ================= ROOM EDITOR MODAL =================
export const RoomEditorModal: React.FC<{
  onSave: (room: CustomRoom) => void;
  onPlay: (room: CustomRoom) => void;
  onClose: () => void;
}> = ({ onSave, onPlay, onClose }) => {
  const [name, setName] = useState('Custom Sector');
  const [density, setDensity] = useState(2);
  const [obstacles, setObstacles] = useState<ArenaObstacle[]>([
    { x: 300, y: 240, w: 96, h: 64 },
    { x: 804, y: 516, w: 96, h: 64 },
  ]);

  const handleTapGrid = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const rx = ((e.clientX - rect.left) / rect.width) * ARENA_WIDTH;
    const ry = ((e.clientY - rect.top) / rect.height) * ARENA_HEIGHT;
    const w = 90;
    const h = 64;
    const existingIdx = obstacles.findIndex((o) => rx >= o.x && rx <= o.x + o.w && ry >= o.y && ry <= o.y + o.h);
    if (existingIdx >= 0) {
      setObstacles((prev) => prev.filter((_, i) => i !== existingIdx));
    } else if (obstacles.length < 14) {
      setObstacles((prev) => [
        ...prev,
        {
          x: Math.round(Math.max(40, Math.min(ARENA_WIDTH - w - 40, rx - w / 2))),
          y: Math.round(Math.max(40, Math.min(ARENA_HEIGHT - h - 40, ry - h / 2))),
          w,
          h,
        },
      ]);
    }
  };

  const buildRoom = (): CustomRoom => ({
    id: `room_${Date.now()}`,
    name: name.trim() || 'Custom Sector',
    accentColor: '#10F4B2',
    enemyDensity: density,
    obstacles,
  });

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 p-3 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full max-w-xl rounded-[22px] border border-[#2E3C57] bg-[#111827] p-4" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-[#F8FAFC]">Room Editor</h2>
            <p className="text-xs text-[#94A3B8]">Tap arena to place or remove cover blocks ({obstacles.length}/14)</p>
          </div>
          <button onClick={onClose} className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#172033] text-[#94A3B8]">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-3 flex gap-2">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="flex-1 rounded-[12px] border border-[#2E3C57] bg-[#172033] px-3 py-2 text-sm text-[#F8FAFC]"
            placeholder="Room name"
          />
          <select
            value={density}
            onChange={(e) => setDensity(Number(e.target.value))}
            className="rounded-[12px] border border-[#2E3C57] bg-[#172033] px-3 py-2 text-xs text-[#F8FAFC]"
          >
            <option value={1}>Intensity 1</option>
            <option value={2}>Intensity 2</option>
            <option value={3}>Intensity 3</option>
          </select>
        </div>

        <div
          onClick={handleTapGrid}
          className="relative mt-3 aspect-[1200/820] w-full cursor-crosshair overflow-hidden rounded-[14px] border border-[#10F4B2]/50 bg-[#090D16]"
        >
          {obstacles.map((o, idx) => (
            <div
              key={idx}
              className="absolute border border-[#10F4B2] bg-[#1F2B42]"
              style={{
                left: `${(o.x / ARENA_WIDTH) * 100}%`,
                top: `${(o.y / ARENA_HEIGHT) * 100}%`,
                width: `${(o.w / ARENA_WIDTH) * 100}%`,
                height: `${(o.h / ARENA_HEIGHT) * 100}%`,
              }}
            />
          ))}
          <div className="pointer-events-none absolute left-1/2 top-[60%] h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#22D3EE]" />
        </div>

        <div className="mt-3 flex gap-2">
          <button
            onClick={() => setObstacles([])}
            className="inline-flex items-center gap-1 rounded-[12px] border border-[#2E3C57] bg-[#172033] px-3 py-2.5 text-xs font-semibold text-[#94A3B8]"
          >
            <Trash2 className="w-3.5 h-3.5" /> Clear
          </button>
          <button
            onClick={() => {
              const r = buildRoom();
              onSave(r);
              onClose();
            }}
            className="flex-1 inline-flex items-center justify-center gap-1 rounded-[12px] border border-[#10F4B2]/60 bg-[#10F4B2]/15 py-2.5 text-xs font-bold text-[#10F4B2]"
          >
            <Plus className="w-3.5 h-3.5" /> Save Room
          </button>
          <button
            onClick={() => {
              const r = buildRoom();
              onSave(r);
              onPlay(r);
            }}
            className="flex-1 inline-flex items-center justify-center gap-1 rounded-[12px] bg-[#22D3EE] py-2.5 text-xs font-bold text-[#090D16]"
          >
            <Play className="w-3.5 h-3.5 fill-current" /> Play Now
          </button>
        </div>
      </div>
    </div>
  );
};

// ================= STORY BRIEFINGS MODAL =================
export const CutsceneModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [filmIdx, setFilmIdx] = useState(0);
  const [lineIdx, setLineIdx] = useState(0);
  const film = STORY_FILMS[filmIdx];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full max-w-lg overflow-hidden rounded-[22px] border border-[#2E3C57] bg-[#111827]" onClick={(e) => e.stopPropagation()}>
        <div className="relative h-56 w-full">
          <img
            src={film.image}
            alt={film.title}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#111827] via-black/30 to-transparent" />
          <button
            onClick={onClose}
            className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-xl bg-black/60 text-white"
          >
            <X className="w-4 h-4" />
          </button>
          <div className="absolute bottom-3 left-4 right-4">
            <div className="text-xs text-[#22D3EE]">{film.subtitle}</div>
            <h2 className="font-display text-xl font-bold text-[#F8FAFC]">{film.title}</h2>
          </div>
        </div>
        <div className="p-4">
          <div className="min-h-[60px] rounded-[14px] border border-[#2E3C57] bg-[#172033] p-3 text-sm text-[#F8FAFC]">
            {film.lines[lineIdx]}
          </div>
          <div className="mt-3 flex items-center justify-between gap-2">
            <div className="flex gap-1.5">
              {STORY_FILMS.map((f, i) => (
                <button
                  key={f.id}
                  onClick={() => { setFilmIdx(i); setLineIdx(0); }}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-bold ${
                    i === filmIdx ? 'bg-[#22D3EE] text-[#090D16]' : 'bg-[#172033] text-[#94A3B8]'
                  }`}
                >
                  0{i + 1}
                </button>
              ))}
            </div>
            <button
              onClick={() => setLineIdx((l) => (l + 1) % film.lines.length)}
              className="rounded-[10px] bg-[#22D3EE] px-4 py-2 text-xs font-bold text-[#090D16]"
            >
              {lineIdx + 1 < film.lines.length ? 'Next Line' : 'Replay'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
