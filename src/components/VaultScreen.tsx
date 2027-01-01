import React, { useState } from 'react';
import { ArrowUpRight, Coins, RotateCcw, ShieldCheck } from 'lucide-react';
import { VAULT_UPGRADES } from '../game/constants';
import { MetaSaveData, UpgradeId } from '../game/types';

interface VaultScreenProps {
  meta: MetaSaveData;
  onBuyUpgrade: (id: UpgradeId) => void;
  onResetSave: () => void;
  onBackToPlay: () => void;
}

export const VaultScreen: React.FC<VaultScreenProps> = ({
  meta,
  onBuyUpgrade,
  onResetSave,
  onBackToPlay,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <main className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-white/10">
        <div className="space-y-2">
          <div className="text-xs font-mono text-[#d8c3ad]">Persistent Browser Stash</div>
          <h1 className="font-display text-3xl font-bold text-[#dfe2f1]">
            Alchemical Vault & Permanent Upgrades
          </h1>
          <p className="text-sm text-[#d8c3ad] max-w-2xl">
            Gold salvaged from dungeon runs is stored in your browser vault. Invest it here to
            permanently strengthen every future expedition.
          </p>
        </div>

        <div className="flex items-center gap-4">
          <div className="px-4 py-2.5 rounded-lg border border-[#f59e0b]/35 bg-[#1c1f2a] flex items-center gap-2.5">
            <Coins className="w-5 h-5 text-[#f59e0b]" />
            <div>
              <div className="text-[11px] font-mono text-[#d8c3ad]">Vault Gold</div>
              <div className="font-mono text-lg font-bold text-[#ffc174] tabular-nums">
                {meta.vaultGold}g
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onBackToPlay}
            className="px-4 py-3 rounded-lg bg-[#f59e0b] text-[#2a1700] font-semibold text-sm hover:bg-[#ffc174] transition-colors whitespace-nowrap shrink-0"
          >
            Ready Expedition
          </button>
        </div>
      </div>

      {/* Upgrades Grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {VAULT_UPGRADES.map((upg) => {
          const rank = meta.upgrades[upg.id] || 0;
          const maxed = rank >= upg.maxRank;
          const cost = upg.baseCost + rank * upg.costStep;
          const canAfford = !maxed && meta.vaultGold >= cost;

          return (
            <div
              key={upg.id}
              className="p-6 rounded-xl border border-white/10 bg-[#111827]/80 flex flex-col justify-between gap-5"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="font-display text-lg font-semibold text-[#dfe2f1]">{upg.name}</h2>
                  <span className="font-mono text-xs text-[#4edea3] tabular-nums">
                    Rank {rank}/{upg.maxRank}
                  </span>
                </div>

                {/* Progress segments */}
                <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${upg.maxRank}, minmax(0, 1fr))` }}>
                  {Array.from({ length: upg.maxRank }).map((_, idx) => (
                    <div
                      key={idx}
                      className={`h-1.5 rounded-sm ${
                        idx < rank ? 'bg-[#10b981]' : 'bg-[#1f2937]'
                      }`}
                    />
                  ))}
                </div>

                <p className="text-sm text-[#d8c3ad] leading-relaxed">{upg.description}</p>
              </div>

              <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-3">
                {maxed ? (
                  <div className="flex items-center gap-2 text-xs font-mono text-[#4edea3]">
                    <ShieldCheck className="w-4 h-4" />
                    <span>Maximum Rank Reached</span>
                  </div>
                ) : (
                  <>
                    <span className="font-mono text-sm text-[#ffc174] tabular-nums">
                      Cost: {cost}g
                    </span>
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onBuyUpgrade(upg.id)}
                      className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                        canAfford
                          ? 'bg-[#f59e0b] text-[#2a1700] hover:bg-[#ffc174]'
                          : 'bg-[#1f2937] text-[#d8c3ad]/40 cursor-not-allowed'
                      }`}
                    >
                      Upgrade
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </section>

      {/* Browser Storage Management */}
      <section className="p-6 rounded-xl border border-white/10 bg-[#111827]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="font-display text-base font-semibold text-[#dfe2f1]">
            Local Browser Storage
          </h3>
          <p className="text-xs text-[#d8c3ad]">
            All active runs, vault upgrades, codex kills, and leaderboard records are saved automatically in localStorage.
          </p>
        </div>

        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="px-4 py-2 rounded-lg border border-[#ef4444]/40 text-[#ffb4ab] text-xs font-medium hover:bg-[#ef4444]/10 transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Save Data
          </button>
        ) : (
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs text-[#ffb4ab]">Wipe all progress?</span>
            <button
              type="button"
              onClick={() => {
                onResetSave();
                setConfirmReset(false);
              }}
              className="px-3 py-2 rounded-lg bg-[#ef4444] text-white text-xs font-semibold hover:bg-[#dc2626] transition-colors whitespace-nowrap"
            >
              Confirm Wipe
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="px-3 py-2 rounded-lg bg-[#1f2937] text-[#dfe2f1] text-xs font-medium hover:bg-[#313540] transition-colors whitespace-nowrap"
            >
              Cancel
            </button>
          </div>
        )}
      </section>
    </main>
  );
};
