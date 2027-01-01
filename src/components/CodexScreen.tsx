import React, { useState } from 'react';
import { GAME_ART } from '../assets/art';
import {
  MONSTER_CODEX,
  POTION_INFO,
  RELIC_POOL,
  SHOP_SHIELDS,
  SHOP_WEAPONS,
  TRAP_CODEX,
} from '../game/constants';
import { MetaSaveData, MonsterKind, TrapType } from '../game/types';
import { ArtFrame } from './ArtFrame';

interface CodexScreenProps {
  meta: MetaSaveData;
}

type CodexTab = 'MONSTERS' | 'ALCHEMY' | 'TRAPS' | 'RELICS';

export const CodexScreen: React.FC<CodexScreenProps> = ({ meta }) => {
  const [tab, setTab] = useState<CodexTab>('MONSTERS');

  const tabs: { id: CodexTab; label: string }[] = [
    { id: 'MONSTERS', label: 'Bestiary' },
    { id: 'ALCHEMY', label: 'Elixirs' },
    { id: 'TRAPS', label: 'Hazards' },
    { id: 'RELICS', label: 'Relics' },
  ];

  return (
    <main className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-white/10">
        <div className="space-y-2">
          <div className="text-xs font-mono text-[#d8c3ad]">Field Compendium</div>
          <h1 className="font-display text-3xl font-bold text-[#dfe2f1]">
            Bestiary, Elixirs & Vault Hazards
          </h1>
          <p className="text-sm text-[#d8c3ad]">
            Encounter statistics are tracked across all expeditions in browser localStorage.
          </p>
        </div>

        {/* Interactive Segmented Filter Tabs */}
        <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0a0e18] border border-white/10 shrink-0">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                tab === t.id
                  ? 'bg-[#f59e0b] text-[#2a1700] font-semibold'
                  : 'text-[#d8c3ad] hover:text-[#dfe2f1]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'MONSTERS' && (
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {(Object.keys(MONSTER_CODEX) as MonsterKind[]).map((kind) => {
            const entry = MONSTER_CODEX[kind];
            const kills = meta.bestiaryKills[kind] || 0;
            const isBoss = kind === 'WARDEN';
            return (
              <div
                key={kind}
                className={`p-5 rounded-xl border flex flex-col justify-between gap-4 ${
                  isBoss
                    ? 'border-[#8b5cf6]/50 bg-[#171b26] md:col-span-2 lg:col-span-1'
                    : 'border-white/10 bg-[#111827]/80'
                }`}
              >
                <div className="space-y-3">
                  {isBoss && (
                    <ArtFrame
                      src={GAME_ART.bossWarden}
                      alt={entry.name}
                      className="w-full h-44 rounded-lg border border-white/10"
                    />
                  )}
                  <div className="flex items-baseline justify-between gap-2">
                    <h2 className="font-display text-lg font-semibold text-[#dfe2f1]">
                      {entry.name}
                    </h2>
                    <span className="text-xs font-mono text-[#ffc174]">{entry.tier}</span>
                  </div>

                  <p className="text-xs text-[#d8c3ad] leading-relaxed">{entry.lore}</p>
                  <p className="text-xs text-[#4edea3] leading-relaxed">{entry.behavior}</p>
                </div>

                <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs font-mono tabular-nums">
                  <span className="text-[#d8c3ad]">
                    HP {entry.baseHp} · ATK {entry.baseAtk} · DEF {entry.baseDef}
                  </span>
                  <span className="text-[#dfe2f1] font-semibold">Slain: {kills}</span>
                </div>
              </div>
            );
          })}
        </section>
      )}

      {tab === 'ALCHEMY' && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-4 p-5 rounded-xl border border-white/10 bg-[#111827]/80 space-y-4">
            <ArtFrame
              src={GAME_ART.potionRelic}
              alt="Alchemical Overdose Elixir Flask"
              className="w-full aspect-square rounded-lg border border-white/10"
            />
            <div className="space-y-1.5">
              <h2 className="font-display text-lg font-semibold text-[#dfe2f1]">
                The Overdose Threshold
              </h2>
              <p className="text-xs text-[#d8c3ad] leading-relaxed">
                Every elixir shifts your Toxicity gauge. Maintaining 60%–99% Toxicity activates
                Overdose Surge (+4 ATK, or +5 ATK for Alchemist Blade, plus 25% critical strike
                chance). Exceeding 100% triggers Toxic Shock for 7 DMG.
              </p>
            </div>
          </div>

          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {Object.values(POTION_INFO).map((pot) => (
              <div
                key={pot.kind}
                className="p-5 rounded-xl border border-white/10 bg-[#111827]/80 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-base font-semibold text-[#dfe2f1]">
                    {pot.name}
                  </h3>
                  <span className="font-mono text-xs text-[#d8c3ad]">Hotkey {pot.hotkey}</span>
                </div>
                <p className="text-sm text-[#d8c3ad]">{pot.shortDesc}</p>
                <div className="text-xs font-mono tabular-nums" style={{ color: pot.accentHex }}>
                  Toxicity Shift: {pot.toxicityDelta > 0 ? `+${pot.toxicityDelta}%` : `${pot.toxicityDelta}%`}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {tab === 'TRAPS' && (
        <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {(Object.keys(TRAP_CODEX) as TrapType[]).map((type) => {
            const trap = TRAP_CODEX[type];
            const triggered = meta.trapsEncountered[type] || 0;
            return (
              <div
                key={type}
                className="p-5 rounded-xl border border-white/10 bg-[#111827]/80 space-y-3"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="font-display text-lg font-semibold text-[#dfe2f1]">{trap.name}</h2>
                  <span className="font-mono text-xs text-[#ffb4ab]">{trap.damage}</span>
                </div>
                <p className="text-sm text-[#d8c3ad] leading-relaxed">{trap.effect}</p>
                <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs font-mono tabular-nums text-[#d8c3ad]">
                  <span>Disarm Reward: +12g</span>
                  <span className="text-[#dfe2f1]">Triggered: {triggered}</span>
                </div>
              </div>
            );
          })}
        </section>
      )}

      {tab === 'RELICS' && (
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[...RELIC_POOL, ...SHOP_WEAPONS, ...SHOP_SHIELDS].map((relic) => (
            <div
              key={`${relic.slot}-${relic.name}`}
              className="p-5 rounded-xl border border-white/10 bg-[#111827]/80 space-y-3"
            >
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="font-display text-base font-semibold text-[#dfe2f1]">{relic.name}</h2>
                <span className="font-mono text-xs text-[#ffc174]">
                  {relic.rarity} · {relic.slot}
                </span>
              </div>
              <p className="text-xs text-[#d8c3ad] leading-relaxed">{relic.description}</p>
              <div className="pt-3 border-t border-white/10 flex flex-wrap gap-3 text-xs font-mono text-[#4edea3] tabular-nums">
                {relic.atkBonus > 0 && <span>+{relic.atkBonus} ATK</span>}
                {relic.defBonus > 0 && <span>+{relic.defBonus} DEF</span>}
                {relic.maxHpBonus > 0 && <span>+{relic.maxHpBonus} Max HP</span>}
                {relic.visionBonus > 0 && <span>+{relic.visionBonus} Vision</span>}
              </div>
            </div>
          ))}
        </section>
      )}
    </main>
  );
};
