import React from 'react';
import { ScreenView } from '../game/types';

interface TopNavProps {
  activeScreen: ScreenView;
  hasActiveRun: boolean;
  onNavigate: (screen: ScreenView) => void;
  onPrimaryAction: () => void;
}

export const TopNav: React.FC<TopNavProps> = ({
  activeScreen,
  hasActiveRun,
  onNavigate,
  onPrimaryAction,
}) => {
  const navItems: { id: ScreenView; label: string }[] = [
    { id: 'TITLE', label: 'Setup' },
    { id: 'VAULT', label: 'Vault' },
    { id: 'CODEX', label: 'Codex' },
    { id: 'RECORDS', label: 'Records' },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0b0f19]/90 backdrop-blur-md">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element Brand Wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('TITLE')}
          className="font-display text-lg font-bold tracking-tight text-[#dfe2f1] hover:text-[#ffc174] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f59e0b] rounded"
        >
          Totally Overdose
        </button>

        {/* Zone 2: Concise single-line navigation */}
        <nav className="flex items-center gap-4 sm:gap-6 overflow-x-auto" aria-label="Primary">
          {navItems.map((item) => {
            const isActive = activeScreen === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`py-1.5 text-sm font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f59e0b] ${
                  isActive
                    ? 'border-[#f59e0b] text-[#ffc174]'
                    : 'border-transparent text-[#d8c3ad]/80 hover:text-[#dfe2f1]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={onPrimaryAction}
            className="px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg bg-[#f59e0b] text-[#2a1700] hover:bg-[#ffc174] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffc174]"
          >
            {activeScreen === 'PLAYING'
              ? 'Pause Menu'
              : hasActiveRun
                ? 'Resume Run'
                : 'Start Game'}
          </button>
        </div>
      </div>
    </header>
  );
};
