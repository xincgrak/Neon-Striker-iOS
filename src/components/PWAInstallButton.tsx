import React, { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        onClick={install}
        className={`inline-flex items-center justify-center gap-2 rounded-[14px] bg-[#22D3EE] text-[#090D16] font-semibold transition active:scale-[0.97] whitespace-nowrap shrink-0 ${
          compact ? 'px-3 py-2 text-xs' : 'w-full py-3 px-4 text-sm'
        }`}
      >
        <Download className="w-4 h-4" />
        Install App
      </button>
    );
  }

  return (
    <>
      <button
        onClick={() => setShowGuide(true)}
        className={`inline-flex items-center justify-center gap-2 rounded-[14px] border border-[#22D3EE]/50 bg-[#172033] text-[#22D3EE] font-semibold transition active:scale-[0.97] whitespace-nowrap shrink-0 ${
          compact ? 'px-3 py-2 text-xs' : 'w-full py-3 px-4 text-sm'
        }`}
      >
        <Share className="w-4 h-4" />
        {isIOS ? 'Add to iPhone Home Screen' : 'iOS Home Screen Guide'}
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-sm rounded-[20px] border border-[#2E3C57] bg-[#111827] p-5 text-[#F8FAFC] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold">Install Neon Striker on iOS</h3>
              <button
                onClick={() => setShowGuide(false)}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1F2B42] text-[#94A3B8]"
                aria-label="Close guide"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <ol className="mt-4 space-y-3 text-sm text-[#94A3B8]">
              <li className="flex gap-3">
                <span className="font-mono-num text-[#22D3EE] font-bold">1.</span>
                <span>Open this app in <strong className="text-[#F8FAFC]">Safari</strong> on your iPhone or iPad.</span>
              </li>
              <li className="flex gap-3">
                <span className="font-mono-num text-[#22D3EE] font-bold">2.</span>
                <span>Tap the <strong className="text-[#F8FAFC]">Share</strong> icon in the Safari toolbar.</span>
              </li>
              <li className="flex gap-3">
                <span className="font-mono-num text-[#22D3EE] font-bold">3.</span>
                <span>Scroll down and choose <strong className="text-[#F8FAFC]">Add to Home Screen</strong>.</span>
              </li>
            </ol>
            <p className="mt-4 text-xs text-[#64748B]">
              Launches full-screen with safe-area padding, offline caching, and twin-stick touch controls.
            </p>
            <button
              onClick={() => setShowGuide(false)}
              className="mt-4 w-full rounded-[14px] bg-[#22D3EE] py-3 text-sm font-bold text-[#090D16] active:scale-[0.98]"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
};
