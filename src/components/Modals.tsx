import React from 'react';
import {
  ArrowDownToLine,
  Coins,
  FlaskConical,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Sword,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { DIFFICULTIES, FINAL_VICTORY_FLOOR, FLOOR_THEMES, HERO_CLASSES } from '../game/constants';
import { calculateRunScore } from '../game/storage';
import { ActiveRunState, OverlayState } from '../game/types';

interface ModalsProps {
  overlay: OverlayState;
  run: ActiveRunState;
  soundEnabled: boolean;
  onClosePause: () => void;
  onToggleSound: () => void;
  onRestartRun: () => void;
  onExitToTitle: () => void;
  onBuyShrineOffer: (offerId: string) => void;
  onCloseShrine: () => void;
  onBuyShopGear: (itemId: string) => void;
  onProceedNextFloor: () => void;
  onGoToVault: () => void;
}

export const Modals: React.FC<ModalsProps> = ({
  overlay,
  run,
  soundEnabled,
  onClosePause,
  onToggleSound,
  onRestartRun,
  onExitToTitle,
  onBuyShrineOffer,
  onCloseShrine,
  onBuyShopGear,
  onProceedNextFloor,
  onGoToVault,
}) => {
  if (overlay === 'NONE') return null;

  if (overlay === 'PAUSED') {
    return (
      <div
        className="fixed inset-0 z-40 bg-[#0b0f19]/80 backdrop-blur-md flex items-center justify-center p-4"
        role="dialog"
        aria-modal="true"
        aria-label="Pause Menu"
      >
        <div className="w-full max-w-md rounded-xl border border-white/15 bg-[#111827] p-6 space-y-6 shadow-2xl">
          <div className="space-y-1">
            <div className="text-xs font-mono text-[#d8c3ad]">
              Floor {run.dungeon.floorNumber} · Turn {run.turn}
            </div>
            <h2 className="font-display text-2xl font-bold text-[#dfe2f1]">Expedition Paused</h2>
            <p className="text-xs text-[#d8c3ad]">
              Your progress is automatically saved to browser localStorage after every turn.
            </p>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={onClosePause}
              className="w-full py-2.5 px-4 rounded-lg bg-[#f59e0b] text-[#2a1700] font-semibold text-sm hover:bg-[#ffc174] transition-colors flex items-center justify-center gap-2"
            >
              <Play className="w-4 h-4" />
              Resume Run
            </button>

            <button
              type="button"
              onClick={onToggleSound}
              className="w-full py-2.5 px-4 rounded-lg border border-white/10 bg-[#1f2937] text-[#dfe2f1] text-sm font-medium hover:bg-[#313540] transition-colors flex items-center justify-center gap-2"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4 text-[#4edea3]" /> : <VolumeX className="w-4 h-4 text-[#ffb4ab]" />}
              {soundEnabled ? 'Sound Effects: On' : 'Sound Effects: Off'}
            </button>

            <button
              type="button"
              onClick={onRestartRun}
              className="w-full py-2.5 px-4 rounded-lg border border-white/10 bg-[#1f2937] text-[#dfe2f1] text-sm font-medium hover:bg-[#313540] transition-colors flex items-center justify-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              Restart Floor 1
            </button>

            <button
              type="button"
              onClick={onExitToTitle}
              className="w-full py-2.5 px-4 rounded-lg border border-white/10 bg-transparent text-[#d8c3ad] text-sm font-medium hover:bg-white/5 transition-colors"
            >
              Save & Return to Setup
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (overlay === 'SHRINE') {
    return (
      <div
        className="fixed inset-0 z-40 bg-[#0b0f19]/80 backdrop-blur-md flex items-center justify-center p-4"
        role="dialog"
        aria-modal="true"
        aria-label="Alchemical Shrine"
      >
        <div className="w-full max-w-lg rounded-xl border border-[#8b5cf6]/40 bg-[#111827] p-6 space-y-5 shadow-2xl">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-mono text-[#d5c3ff]">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Subterranean Shrine</span>
              </div>
              <h2 className="font-display text-2xl font-bold text-[#dfe2f1]">
                Alchemical Offering Altar
              </h2>
            </div>
            <div className="px-3 py-1.5 rounded-lg bg-[#1c1f2a] border border-white/10 font-mono text-sm text-[#ffc174] tabular-nums flex items-center gap-1.5">
              <Coins className="w-4 h-4" />
              {run.hero.gold}g
            </div>
          </div>

          <div className="space-y-3">
            {run.dungeon.shrineOffers.map((offer) => {
              const affordable = !offer.purchased && run.hero.gold >= offer.cost;
              return (
                <div
                  key={offer.id}
                  className="p-4 rounded-lg border border-white/10 bg-[#171b26] flex items-center justify-between gap-4"
                >
                  <div className="space-y-0.5">
                    <div className="font-display text-sm font-semibold text-[#dfe2f1]">
                      {offer.label}
                    </div>
                    <div className="text-xs text-[#d8c3ad]">{offer.effectText}</div>
                  </div>

                  {offer.purchased ? (
                    <span className="font-mono text-xs text-[#4edea3] shrink-0">Claimed</span>
                  ) : (
                    <button
                      type="button"
                      disabled={!affordable}
                      onClick={() => onBuyShrineOffer(offer.id)}
                      className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                        affordable
                          ? 'bg-[#f59e0b] text-[#2a1700] hover:bg-[#ffc174]'
                          : 'bg-[#1f2937] text-[#d8c3ad]/40 cursor-not-allowed'
                      }`}
                    >
                      Buy ({offer.cost}g)
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onCloseShrine}
            className="w-full py-2.5 px-4 rounded-lg border border-white/15 bg-[#1f2937] text-[#dfe2f1] text-sm font-medium hover:bg-[#313540] transition-colors"
          >
            Leave Altar
          </button>
        </div>
      </div>
    );
  }

  if (overlay === 'GEAR_SHOP') {
    const nextFloor = run.pendingNextFloor || run.dungeon.floorNumber + 1;
    const theme = FLOOR_THEMES[nextFloor];
    const items = run.shopInventory || [];

    return (
      <div
        className="fixed inset-0 z-40 bg-[#0b0f19]/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto"
        role="dialog"
        aria-modal="true"
        aria-label="Between-Floor Gear Outfitter"
      >
        <div className="w-full max-w-2xl rounded-xl border border-[#f59e0b]/40 bg-[#111827] p-6 space-y-5 shadow-2xl my-auto">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-white/10">
            <div className="space-y-1">
              <div className="text-xs font-mono text-[#4edea3]">
                Floor {run.dungeon.floorNumber} Cleared · Outfitter Camp
              </div>
              <h2 className="font-display text-2xl font-bold text-[#dfe2f1]">
                Between-Floor Gear Shop
              </h2>
              <p className="text-xs text-[#d8c3ad]">
                Next Depth: Floor {nextFloor}/{FINAL_VICTORY_FLOOR}
                {theme ? ` (${theme.name}) — ${theme.threatNote}` : ''}
              </p>
            </div>
            <div className="px-3.5 py-2 rounded-lg bg-[#1c1f2a] border border-[#f59e0b]/35 font-mono text-base font-bold text-[#ffc174] tabular-nums flex items-center gap-2 shrink-0">
              <Coins className="w-4 h-4 text-[#f59e0b]" />
              {run.hero.gold}g
            </div>
          </div>

          {/* Current Loadout Snapshot */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="px-3.5 py-2.5 rounded-lg bg-[#171b26] border border-white/10 flex items-center justify-between gap-2">
              <span className="font-mono text-[#d8c3ad]">Equipped Weapon</span>
              <span className="font-semibold text-[#ffc174]">
                {run.hero.weapon
                  ? `${run.hero.weapon.name} (+${run.hero.weapon.atkBonus} ATK)`
                  : 'Iron Shortsword (Base)'}
              </span>
            </div>
            <div className="px-3.5 py-2.5 rounded-lg bg-[#171b26] border border-white/10 flex items-center justify-between gap-2">
              <span className="font-mono text-[#d8c3ad]">Equipped Shield</span>
              <span className="font-semibold text-[#4edea3]">
                {run.hero.shield
                  ? `${run.hero.shield.name} (+${run.hero.shield.defBonus} DEF)`
                  : 'No Shield Equipped'}
              </span>
            </div>
          </div>

          {/* Shop Merchandise Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[46vh] overflow-y-auto hud-scroll pr-1">
            {items.map((item) => {
              const affordable = !item.purchased && run.hero.gold >= item.cost;
              const isGear = item.kind === 'GEAR' && item.relic;
              const slot = item.relic?.slot;

              return (
                <div
                  key={item.id}
                  className="p-4 rounded-lg border border-white/10 bg-[#171b26] flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {isGear ? (
                          slot === 'SHIELD' ? (
                            <Shield className="w-4 h-4 text-[#4edea3] shrink-0" />
                          ) : (
                            <Sword className="w-4 h-4 text-[#ffc174] shrink-0" />
                          )
                        ) : (
                          <FlaskConical className="w-4 h-4 text-[#10b981] shrink-0" />
                        )}
                        <span className="font-display text-sm font-semibold text-[#dfe2f1]">
                          {isGear ? item.relic!.name : item.label}
                        </span>
                      </div>
                      <span className="text-[11px] font-mono text-[#d8c3ad] shrink-0">
                        {isGear ? item.relic!.slot : 'SUPPLY'}
                      </span>
                    </div>

                    <p className="text-xs text-[#d8c3ad] leading-relaxed">
                      {isGear ? item.relic!.description : item.summary}
                    </p>

                    {isGear && (
                      <div className="flex flex-wrap gap-2.5 text-[11px] font-mono text-[#4edea3] tabular-nums pt-0.5">
                        {item.relic!.atkBonus > 0 && <span>+{item.relic!.atkBonus} ATK</span>}
                        {item.relic!.defBonus > 0 && <span>+{item.relic!.defBonus} DEF</span>}
                        {item.relic!.maxHpBonus > 0 && <span>+{item.relic!.maxHpBonus} Max HP</span>}
                      </div>
                    )}
                  </div>

                  <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-[#ffc174] tabular-nums">
                      {item.cost}g
                    </span>
                    {item.purchased ? (
                      <span className="font-mono text-xs text-[#4edea3]">Purchased</span>
                    ) : (
                      <button
                        type="button"
                        disabled={!affordable}
                        onClick={() => onBuyShopGear(item.id)}
                        className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                          affordable
                            ? 'bg-[#f59e0b] text-[#2a1700] hover:bg-[#ffc174]'
                            : 'bg-[#1f2937] text-[#d8c3ad]/40 cursor-not-allowed'
                        }`}
                      >
                        {isGear ? 'Buy & Equip' : 'Buy Vial'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onProceedNextFloor}
            className="w-full py-3 px-4 rounded-lg bg-[#f59e0b] text-[#2a1700] font-semibold text-sm hover:bg-[#ffc174] transition-colors flex items-center justify-center gap-2"
          >
            <ArrowDownToLine className="w-4 h-4" />
            Descend to Floor {nextFloor}
          </button>
        </div>
      </div>
    );
  }

  // VICTORY or GAME_OVER
  const isVictory = overlay === 'VICTORY';
  const diff = DIFFICULTIES[run.difficulty];
  const salvaged = isVictory ? run.hero.gold : Math.round(run.hero.gold * diff.salvageRate);
  const finalScore = calculateRunScore(run, diff.scoreMultiplier);

  return (
    <div
      className="fixed inset-0 z-40 bg-[#0b0f19]/85 backdrop-blur-md flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={isVictory ? 'Victory Summary' : 'Game Over Summary'}
    >
      <div
        className={`w-full max-w-lg rounded-xl border p-6 sm:p-8 space-y-6 shadow-2xl bg-[#111827] ${
          isVictory ? 'border-[#10b981]/50' : 'border-[#ef4444]/40'
        }`}
      >
        <div className="space-y-2">
          <div
            className={`text-xs font-mono font-semibold ${
              isVictory ? 'text-[#4edea3]' : 'text-[#ffb4ab]'
            }`}
          >
            {isVictory ? 'Abyssal Vault Conquered' : 'Expedition Terminated'}
          </div>
          <h2 className="font-display text-3xl font-bold text-[#dfe2f1]">
            {isVictory ? 'Victory Achieved' : 'Fallen in the Vault'}
          </h2>
          <p className="text-sm text-[#d8c3ad]">
            {isVictory
              ? `Your ${HERO_CLASSES[run.hero.classId].name} defeated the Abyssal Overlord Warden and escaped Floor ${FINAL_VICTORY_FLOOR}.`
              : run.causeOfDeath || 'Overwhelmed by subterranean hazards.'}
          </p>
          {isVictory && (run.droppedBossWeaponName || run.hero.weapon?.rarity === 'LEGENDARY') && (
            <div className="px-3.5 py-2.5 rounded-lg border border-[#f59e0b]/35 bg-[#1c1f2a] text-xs text-[#ffc174]">
              Legendary Trophy Claimed:{' '}
              <strong className="text-[#dfe2f1]">
                {run.hero.weapon?.rarity === 'LEGENDARY'
                  ? run.hero.weapon.name
                  : run.droppedBossWeaponName}
              </strong>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <div className="p-3.5 rounded-lg bg-[#171b26] border border-white/10">
            <div className="text-[11px] font-mono text-[#d8c3ad]">Final Score</div>
            <div className="font-mono text-xl font-bold text-[#ffc174] tabular-nums mt-0.5">
              {finalScore}
            </div>
          </div>
          <div className="p-3.5 rounded-lg bg-[#171b26] border border-white/10">
            <div className="text-[11px] font-mono text-[#d8c3ad]">Floor Reached</div>
            <div className="font-mono text-xl font-bold text-[#dfe2f1] tabular-nums mt-0.5">
              {run.maxFloorReached}/{FINAL_VICTORY_FLOOR}
            </div>
          </div>
          <div className="p-3.5 rounded-lg bg-[#171b26] border border-white/10">
            <div className="text-[11px] font-mono text-[#d8c3ad]">Vault Salvage</div>
            <div className="font-mono text-xl font-bold text-[#4edea3] tabular-nums mt-0.5">
              +{salvaged}g
            </div>
          </div>
          <div className="p-3.5 rounded-lg bg-[#171b26] border border-white/10">
            <div className="text-[11px] font-mono text-[#d8c3ad]">Monsters Slain</div>
            <div className="font-mono text-lg font-semibold text-[#dfe2f1] tabular-nums mt-0.5">
              {run.kills}
            </div>
          </div>
          <div className="p-3.5 rounded-lg bg-[#171b26] border border-white/10">
            <div className="text-[11px] font-mono text-[#d8c3ad]">Secrets Found</div>
            <div className="font-mono text-lg font-semibold text-[#d5c3ff] tabular-nums mt-0.5">
              {run.secretsFound}
            </div>
          </div>
          <div className="p-3.5 rounded-lg bg-[#171b26] border border-white/10">
            <div className="text-[11px] font-mono text-[#d8c3ad]">Turns Taken</div>
            <div className="font-mono text-lg font-semibold text-[#dfe2f1] tabular-nums mt-0.5">
              {run.turn}
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <button
            type="button"
            onClick={onRestartRun}
            className="flex-1 py-3 px-4 rounded-lg bg-[#f59e0b] text-[#2a1700] font-semibold text-sm hover:bg-[#ffc174] transition-colors whitespace-nowrap"
          >
            Play Again
          </button>
          <button
            type="button"
            onClick={onGoToVault}
            className="flex-1 py-3 px-4 rounded-lg border border-white/15 bg-[#1f2937] text-[#dfe2f1] font-medium text-sm hover:bg-[#313540] transition-colors whitespace-nowrap"
          >
            Spend Gold in Vault
          </button>
        </div>
      </div>
    </div>
  );
};
