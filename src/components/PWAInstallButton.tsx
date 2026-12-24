import React, { useState } from 'react';
import { Download, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'title' | 'compact';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'title' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={
          variant === 'title'
            ? 'min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg border border-white/20 text-[#f3e6cf] font-medium text-sm hover:bg-white/10 transition-colors whitespace-nowrap cursor-pointer touch-manipulation'
            : 'inline-flex items-center gap-1.5 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer touch-manipulation'
        }
      >
        <Download className="w-4 h-4 text-[#d4af6a]" />
        {isIOS ? 'Install on iOS' : 'Install App'}
      </button>

      {showGuide && (
        <div
          role="dialog"
          aria-label="Install Royal Clash Chess"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs"
        >
          <div className="w-full max-w-sm rounded-xl border border-[#b89352]/45 bg-[#1b1512] p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <h2
                className="text-xl font-bold text-[#f7eedf]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Install Royal Clash
              </h2>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close install instructions"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-[#c8b9a1] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isIOS ? (
              <ol className="mt-4 space-y-2 text-sm text-[#d8cbb7] leading-relaxed list-decimal list-inside">
                <li>Tap the <strong>Share</strong> button in Safari.</li>
                <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
                <li>Tap <strong>Add</strong> to install and play offline.</li>
              </ol>
            ) : (
              <ol className="mt-4 space-y-2 text-sm text-[#d8cbb7] leading-relaxed list-decimal list-inside">
                <li>Open the published game URL in Chrome, Edge, or Safari.</li>
                <li>Tap the <strong>Install App</strong> icon in the address bar (or browser menu → <strong>Add to Home screen</strong>).</li>
                <li>Launch <strong>Royal Clash</strong> anytime directly from your device.</li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 min-h-[44px] w-full rounded-lg bg-[#c89a45] text-[#17110d] font-semibold text-sm hover:bg-[#dfb460] transition-colors cursor-pointer"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </>
  );
};
