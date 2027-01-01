import React from 'react';
import { Coins, Compass, FlaskConical, Play, RotateCcw, Shield, Skull, Sword } from 'lucide-react';
import { GAME_ART } from '../assets/art';
import { DIFFICULTIES, HERO_CLASSES } from '../game/constants';
import { ActiveRunState, Difficulty, HeroClassId, MetaSaveData } from '../game/types';
import { ArtFrame } from './ArtFrame';

interface TitleScreenProps {
  selectedClass: HeroClassId;
  selectedDifficulty: Difficulty;
  meta: MetaSaveData;
  onSelectClass: (id: HeroClassId) => void;
  onSelectDifficulty: (diff: Difficulty) => void;
  onStartNewRun: () => void;
  onResumeRun: () => void;
  onOpenVault: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  selectedClass,
  selectedDifficulty,
  meta,
  onSelectClass,
  onSelectDifficulty,
  onStartNewRun,
  onResumeRun,
  onOpenVault,
}) => {
  const activeRun: ActiveRunState | null = meta.activeRun;
  const classList = Object.values(HERO_CLASSES);
  const diffList = Object.values(DIFFICULTIES);
  const chosenClass = HERO_CLASSES[selectedClass];

  return (
    <main className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-8">
      {/* Hero Banner Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch rounded-xl border border-white/10 bg-[#111827]/80 backdrop-blur-md overflow-hidden">
        <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#d8c3ad]">
              <span>Grid Roguelike</span>
              <span aria-hidden="true">·</span>
              <span>3 Progressive Floors</span>
              <span aria-hidden="true">·</span>
              <span>Between-Floor Gear Shop</span>
            </div>

            <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#dfe2f1] text-balance">
              Descend the Vault. Risk the Overdose.
            </h1>

            <p className="text-sm sm:text-base text-[#d8c3ad] leading-relaxed max-w-xl">
              Navigate procedural obsidian grids laced with hidden chambers, sprung traps, gold caches,
              and patrolling monsters that step after every move. Channel alchemical potions for surge
              power without triggering toxic shock.
            </p>
          </div>

          {/* Saved Run Resume Banner or Start Controls */}
          <div className="space-y-4">
            {activeRun && activeRun.outcome === 'ACTIVE' && (
              <div className="p-4 rounded-lg border border-[#f59e0b]/40 bg-[#1c1f2a]/90 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-xs font-mono text-[#ffc174]">Saved Run Detected</div>
                  <div className="text-sm font-medium text-[#dfe2f1] tabular-nums">
                    {HERO_CLASSES[activeRun.hero.classId].name} · Floor {activeRun.dungeon.floorNumber} · HP{' '}
                    {activeRun.hero.hp}/{activeRun.hero.maxHp} · {activeRun.hero.gold}g
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onResumeRun}
                  className="px-4 py-2.5 rounded-lg bg-[#10b981] text-[#002113] font-semibold text-sm hover:bg-[#4edea3] transition-colors flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
                >
                  <Play className="w-4 h-4" />
                  Resume Run
                </button>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onStartNewRun}
                className="px-6 py-3 rounded-lg bg-[#f59e0b] text-[#2a1700] font-semibold text-sm hover:bg-[#ffc174] transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 shadow-[0_0_24px_-4px_rgba(245,158,11,0.45)]"
              >
                {activeRun ? <RotateCcw className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                {activeRun ? 'Start New Run' : 'Start Game'}
              </button>

              <button
                type="button"
                onClick={onOpenVault}
                className="px-5 py-3 rounded-lg border border-white/15 bg-[#1f2937]/80 text-[#dfe2f1] font-medium text-sm hover:bg-[#313540] transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <Coins className="w-4 h-4 text-[#f59e0b]" />
                Vault Upgrades ({meta.vaultGold}g)
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs font-mono text-[#d8c3ad]/80 tabular-nums pt-1">
              <span>Deepest Floor: {Math.min(3, meta.deepestFloor || 0)}/3</span>
              <span aria-hidden="true">·</span>
              <span>Runs Logged: {meta.runsCompleted}</span>
              <span aria-hidden="true">·</span>
              <span>High Score: {meta.bestScore}</span>
            </div>
          </div>
        </div>

        {/* Hero Key Art */}
        <div className="lg:col-span-6 relative min-h-[260px] lg:min-h-[380px]">
          <ArtFrame
            src={GAME_ART.titleBackdrop}
            alt="Subterranean dungeon vault staircase lit by amber torches and toxic emerald mist"
            className="w-full h-full"
            imgClassName="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0b0f19] via-transparent to-transparent lg:bg-gradient-to-r lg:from-[#111827] lg:via-[#111827]/20 lg:to-transparent" />
        </div>
      </section>

      {/* Hero Loadout & Difficulty Configuration */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Class Cards (8 cols) */}
        <div className="lg:col-span-8 space-y-4">
          <div className="flex items-baseline justify-between">
            <h2 className="font-display text-xl font-semibold text-[#dfe2f1]">
              Select Hero Archetype
            </h2>
            <span className="text-xs font-mono text-[#d8c3ad]">
              Vault Bonuses Active: +{meta.upgrades.VITALITY * 4} HP · +{meta.upgrades.EDGE} ATK
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {classList.map((cls) => {
              const isSelected = cls.id === selectedClass;
              return (
                <button
                  key={cls.id}
                  type="button"
                  onClick={() => onSelectClass(cls.id)}
                  className={`text-left p-5 rounded-xl border transition-all flex flex-col justify-between gap-4 ${
                    isSelected
                      ? 'border-[#f59e0b] bg-[#1c1f2a] shadow-[0_0_24px_-6px_rgba(245,158,11,0.35)]'
                      : 'border-white/10 bg-[#111827]/75 hover:border-white/25 hover:bg-[#171b26]'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <ArtFrame
                        src={GAME_ART.heroPortrait}
                        alt={cls.name}
                        className="w-12 h-12 rounded-lg border border-white/10 shrink-0"
                      />
                      <div>
                        <div className="font-display text-base font-semibold text-[#dfe2f1]">
                          {cls.name}
                        </div>
                        <div className="text-xs font-mono text-[#ffc174]">{cls.role}</div>
                      </div>
                    </div>

                    <p className="text-xs text-[#d8c3ad] leading-relaxed">{cls.description}</p>
                  </div>

                  <div className="space-y-2.5 pt-2 border-t border-white/10">
                    <div className="grid grid-cols-3 gap-2 text-xs font-mono tabular-nums">
                      <div>
                        <span className="text-[#d8c3ad]/70 block">HP</span>
                        <span className="text-[#dfe2f1] font-semibold">
                          {cls.maxHp + meta.upgrades.VITALITY * 4}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#d8c3ad]/70 block">ATK</span>
                        <span className="text-[#dfe2f1] font-semibold">
                          {cls.atk + meta.upgrades.EDGE}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#d8c3ad]/70 block">DEF</span>
                        <span className="text-[#dfe2f1] font-semibold">{cls.def}</span>
                      </div>
                    </div>
                    <div className="text-xs text-[#4edea3] leading-snug">{cls.passiveLabel}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Difficulty & Rules Rail (4 cols) */}
        <div className="lg:col-span-4 space-y-4">
          <h2 className="font-display text-xl font-semibold text-[#dfe2f1]">
            Expedition Threat
          </h2>

          <div className="p-5 rounded-xl border border-white/10 bg-[#111827]/75 space-y-4">
            <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#0a0e18] border border-white/5">
              {diffList.map((d) => {
                const active = d.id === selectedDifficulty;
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => onSelectDifficulty(d.id)}
                    className={`py-2 px-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#f59e0b] text-[#2a1700] font-semibold'
                        : 'text-[#d8c3ad] hover:text-[#dfe2f1]'
                    }`}
                  >
                    {d.name}
                  </button>
                );
              })}
            </div>

            <p className="text-xs text-[#d8c3ad] leading-relaxed">
              {DIFFICULTIES[selectedDifficulty].summary}
            </p>

            <div className="pt-3 border-t border-white/10 space-y-2.5 text-xs text-[#d8c3ad]">
              <div className="flex items-start gap-2.5">
                <Compass className="w-4 h-4 text-[#8b5cf6] shrink-0 mt-0.5" />
                <span>
                  <strong className="text-[#dfe2f1]">Hidden Rooms:</strong> Press Search (E) near walls
                  to spot cracked masonry, then bump into it to unlock secret vaults.
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <FlaskConical className="w-4 h-4 text-[#10b981] shrink-0 mt-0.5" />
                <span>
                  <strong className="text-[#dfe2f1]">Overdose Surge:</strong> Drinking potions builds
                  Toxicity. At 60%+ gain bonus ATK; hitting {chosenClass.toxicityThreshold + meta.upgrades.TOLERANCE * 15}% triggers Toxic Shock.
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <Sword className="w-4 h-4 text-[#ef4444] shrink-0 mt-0.5" />
                <span>
                  <strong className="text-[#dfe2f1]">Turn Stepping:</strong> Use WASD, Arrow Keys, or
                  click any explored tile. Every monster steps after your turn.
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <Skull className="w-4 h-4 text-[#f59e0b] shrink-0 mt-0.5" />
                <span>
                  <strong className="text-[#dfe2f1]">Goal:</strong> Clear 3 progressively harder
                  floors, gear up with weapons & shields between depths, and defeat the Abyssal
                  Overlord Warden on Floor 3.
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
};
