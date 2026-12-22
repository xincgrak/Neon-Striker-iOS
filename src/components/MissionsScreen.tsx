import React, { useState } from 'react';
import { Check, Coins, Gem, LayoutGrid, Lock, Play, Trash2 } from 'lucide-react';
import { CHALLENGE_STAGES, STORY_STAGES, StageSpec } from '../data/catalogs';
import { AppOverlay, CustomRoom, PlayerProfile } from '../state/types';
import { CurrencyHeaderBar } from './SharedUI';

interface MissionsScreenProps {
  profile: PlayerProfile;
  onToggleAudio: () => void;
  onOpenOverlay: (overlay: AppOverlay) => void;
  onDeployStage: (stage: StageSpec) => void;
  onDeployCustomRoom: (room: CustomRoom) => void;
  onDeleteCustomRoom: (roomId: string) => void;
}

export const MissionsScreen: React.FC<MissionsScreenProps> = ({
  profile,
  onToggleAudio,
  onOpenOverlay,
  onDeployStage,
  onDeployCustomRoom,
  onDeleteCustomRoom,
}) => {
  const [tab, setTab] = useState<'STORY' | 'CHALLENGES' | 'CUSTOM'>('STORY');

  const completed = STORY_STAGES.filter((s) => profile.stageProgress[s.id]?.completed).length;

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <CurrencyHeaderBar
        title="MISSIONS"
        subtitle={`${completed}/${STORY_STAGES.length} Story Stages Cleared`}
        coins={profile.coins}
        gems={profile.gems}
        audioEnabled={profile.settings.audioEnabled}
        onToggleAudio={onToggleAudio}
        onOpenSettings={() => onOpenOverlay('SETTINGS')}
      />

      <main className="flex-1 overflow-y-auto scroll-ios px-4 pt-3 pb-24">
        <div className="mx-auto max-w-5xl space-y-4">
          {/* Segmented Mode Selector */}
          <div className="grid grid-cols-3 gap-1.5 rounded-[14px] border border-[#2E3C57] bg-[#111827] p-1">
            {([
              { id: 'STORY', label: 'Story (12)' },
              { id: 'CHALLENGES', label: 'Challenges (4)' },
              { id: 'CUSTOM', label: `Custom (${profile.customRooms.length})` },
            ] as const).map((item) => (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`rounded-[10px] py-2 text-xs font-bold transition whitespace-nowrap ${
                  tab === item.id ? 'bg-[#22D3EE] text-[#090D16]' : 'text-[#94A3B8]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {tab === 'STORY' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {STORY_STAGES.map((stage) => {
                const prog = profile.stageProgress[stage.id];
                const unlocked = !!prog?.unlocked;
                const done = !!prog?.completed;
                return (
                  <div
                    key={stage.id}
                    className={`rounded-[18px] border p-4 ${
                      unlocked ? 'border-[#2E3C57] bg-[#111827]' : 'border-[#2E3C57]/50 bg-[#0D1320] opacity-70'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-mono-num text-[11px] font-bold" style={{ color: stage.accentColor }}>
                          Act {stage.act} · Stage {stage.number}
                          {done ? ' · Cleared' : ''}
                        </div>
                        <h3 className="mt-0.5 font-display text-base font-bold text-[#F8FAFC] truncate">
                          {stage.title}
                        </h3>
                        <p className="mt-1 text-xs text-[#94A3B8]">{stage.subtitle}</p>
                      </div>
                      {done ? (
                        <Check className="w-5 h-5 text-[#10F4B2] shrink-0" />
                      ) : !unlocked ? (
                        <Lock className="w-4 h-4 text-[#64748B] shrink-0" />
                      ) : null}
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-3 font-mono-num text-xs">
                        <span className="inline-flex items-center gap-1 text-[#FBBF24]">
                          <Coins className="w-3.5 h-3.5" /> {stage.coinReward}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[#10F4B2]">
                          <Gem className="w-3.5 h-3.5" /> {stage.gemReward}
                        </span>
                        <span className="text-[#64748B]">{stage.waves.length} Waves</span>
                      </div>
                      <button
                        onClick={() => onDeployStage(stage)}
                        disabled={!unlocked}
                        className={`inline-flex items-center gap-1.5 rounded-[10px] px-3.5 py-2 text-xs font-bold transition active:scale-95 ${
                          unlocked
                            ? 'bg-[#22D3EE] text-[#090D16]'
                            : 'bg-[#172033] text-[#64748B]'
                        }`}
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        {unlocked ? 'Deploy' : 'Locked'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'CHALLENGES' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {CHALLENGE_STAGES.map((stage) => (
                <div
                  key={stage.id}
                  className="rounded-[18px] border border-[#2E3C57] bg-[#111827] p-4"
                >
                  <div className="font-mono-num text-[11px] font-bold" style={{ color: stage.accentColor }}>
                    {stage.isEndless ? 'Endless Mode' : 'Challenge Trial'}
                  </div>
                  <h3 className="mt-0.5 font-display text-base font-bold text-[#F8FAFC]">{stage.title}</h3>
                  <p className="mt-1 text-xs text-[#94A3B8]">{stage.subtitle}</p>
                  <div className="mt-3 flex items-center justify-between">
                    <div className="flex items-center gap-3 font-mono-num text-xs">
                      <span className="inline-flex items-center gap-1 text-[#FBBF24]">
                        <Coins className="w-3.5 h-3.5" /> {stage.coinReward}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[#10F4B2]">
                        <Gem className="w-3.5 h-3.5" /> {stage.gemReward}
                      </span>
                    </div>
                    <button
                      onClick={() => onDeployStage(stage)}
                      className="inline-flex items-center gap-1.5 rounded-[10px] px-3.5 py-2 text-xs font-bold text-[#090D16] active:scale-95"
                      style={{ backgroundColor: stage.accentColor }}
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      Launch
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'CUSTOM' && (
            <div className="space-y-3">
              <button
                onClick={() => onOpenOverlay('ROOM_EDITOR')}
                className="flex w-full items-center justify-center gap-2 rounded-[14px] border border-[#10F4B2]/50 bg-[#10F4B2]/10 py-3 text-sm font-bold text-[#10F4B2] active:scale-[0.98]"
              >
                <LayoutGrid className="w-4 h-4" />
                Open Room Editor
              </button>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {profile.customRooms.map((room) => (
                  <div
                    key={room.id}
                    className="rounded-[18px] border border-[#2E3C57] bg-[#111827] p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-display text-base font-bold text-[#F8FAFC]">{room.name}</h3>
                        <p className="text-xs text-[#94A3B8]">
                          {room.obstacles.length} cover blocks · Intensity {room.enemyDensity}/3
                        </p>
                      </div>
                      <button
                        onClick={() => onDeleteCustomRoom(room.id)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#172033] text-[#EF4444]"
                        aria-label="Delete room"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="mt-3 flex justify-end">
                      <button
                        onClick={() => onDeployCustomRoom(room)}
                        className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#22D3EE] px-3.5 py-2 text-xs font-bold text-[#090D16] active:scale-95"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        Play Room
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
