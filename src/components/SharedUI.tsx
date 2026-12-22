import React from 'react';
import { Coins, Gem, Settings, Volume2, VolumeX } from 'lucide-react';

interface CurrencyHeaderBarProps {
  title: string;
  subtitle: string;
  coins: number;
  gems: number;
  audioEnabled: boolean;
  onToggleAudio: () => void;
  onOpenSettings: () => void;
}

export const CurrencyHeaderBar: React.FC<CurrencyHeaderBarProps> = ({
  title,
  subtitle,
  coins,
  gems,
  audioEnabled,
  onToggleAudio,
  onOpenSettings,
}) => {
  return (
    <header className="shrink-0 bg-[#090D16]/95 border-b border-[#2E3C57]/70 pt-safe px-4 pb-3 backdrop-blur-md">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-display text-lg font-bold tracking-tight text-[#F8FAFC] truncate">
            {title}
          </h1>
          <p className="text-xs text-[#94A3B8] truncate">{subtitle}</p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-1.5 rounded-[10px] border border-[#FBBF24]/30 bg-[#172033] px-2.5 py-1.5">
            <Coins className="w-3.5 h-3.5 text-[#FBBF24] shrink-0" />
            <span className="font-mono-num text-xs font-bold text-[#FBBF24]">
              {coins.toLocaleString()}
            </span>
          </div>
          <div className="flex items-center gap-1.5 rounded-[10px] border border-[#10F4B2]/30 bg-[#172033] px-2.5 py-1.5">
            <Gem className="w-3.5 h-3.5 text-[#10F4B2] shrink-0" />
            <span className="font-mono-num text-xs font-bold text-[#10F4B2]">
              {gems.toLocaleString()}
            </span>
          </div>
          <button
            onClick={onToggleAudio}
            aria-label={audioEnabled ? 'Mute audio' : 'Unmute audio'}
            className="flex h-9 w-9 items-center justify-center rounded-[10px] border border-[#2E3C57] bg-[#172033] text-[#F8FAFC] transition active:scale-95"
          >
            {audioEnabled ? <Volume2 className="w-4 h-4 text-[#22D3EE]" /> : <VolumeX className="w-4 h-4 text-[#64748B]" />}
          </button>
          <button
            onClick={onOpenSettings}
            aria-label="Open settings"
            className="flex h-9 w-9 items-center justify-center rounded-[10px] border border-[#2E3C57] bg-[#172033] text-[#F8FAFC] transition active:scale-95"
          >
            <Settings className="w-4 h-4 text-[#94A3B8]" />
          </button>
        </div>
      </div>
    </header>
  );
};
