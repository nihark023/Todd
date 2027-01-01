import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowDownToLine,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bug,
  Coins,
  Compass,
  Crown,
  Droplets,
  Eye,
  Flame,
  FlaskConical,
  Footprints,
  Gem,
  Pause,
  Search,
  Shield,
  Skull,
  Sparkles,
  Sword,
  Volume2,
  VolumeX,
  Wrench,
} from 'lucide-react';
import { GAME_ART } from '../assets/art';
import {
  DIFFICULTIES,
  FINAL_VICTORY_FLOOR,
  FLOOR_THEMES,
  HERO_CLASSES,
  POTION_INFO,
  TRAP_CODEX,
} from '../game/constants';
import { getComputedHeroStats } from '../game/engine';
import { ActiveRunState, MonsterEntity, PotionKind } from '../game/types';
import { ArtFrame } from './ArtFrame';

interface DungeonArenaProps {
  run: ActiveRunState;
  soundEnabled: boolean;
  onMove: (dx: number, dy: number) => void;
  onClickTile: (x: number, y: number) => void;
  onWait: () => void;
  onSearch: () => void;
  onDisarm: () => void;
  onDescend: () => void;
  onUsePotion: (kind: PotionKind) => void;
  onOpenShrine: () => void;
  onOpenPause: () => void;
  onToggleSound: () => void;
}

export const DungeonArena: React.FC<DungeonArenaProps> = ({
  run,
  soundEnabled,
  onMove,
  onClickTile,
  onWait,
  onSearch,
  onDisarm,
  onDescend,
  onUsePotion,
  onOpenShrine,
  onOpenPause,
  onToggleSound,
}) => {
  const [hoveredCoord, setHoveredCoord] = useState<{ x: number; y: number } | null>(null);
  const { hero, dungeon } = run;
  const stats = getComputedHeroStats(hero);
  const classCfg = HERO_CLASSES[hero.classId];

  const hpPct = Math.max(0, Math.min(100, Math.round((hero.hp / stats.maxHp) * 100)));
  const hpStateLabel =
    hpPct <= 25 ? 'CRITICAL' : hpPct <= 55 ? 'WOUNDED' : 'STABLE';
  const hpColorClass =
    hpPct <= 25 ? 'bg-[#ef4444]' : hpPct <= 55 ? 'bg-[#f59e0b]' : 'bg-[#10b981]';

  const toxPct = Math.max(0, Math.min(100, Math.round((hero.toxicity / hero.toxicityThreshold) * 100)));
  const toxStateLabel =
    hero.toxicity >= hero.toxicityThreshold - 15
      ? 'NEAR SHOCK'
      : stats.isOverdoseSurge
        ? `SURGE +${stats.surgeAtkBonus} ATK`
        : hero.toxicity >= 30
          ? 'PRIMED'
          : 'CALM';

  const standingOnStairs = hero.x === dungeon.stairsPos.x && hero.y === dungeon.stairsPos.y;
  const standingOnShrine = dungeon.tiles[hero.y]?.[hero.x] === 'SHRINE';
  const adjacentArmedTrap = dungeon.traps.some(
    (t) =>
      t.revealed &&
      !t.disarmed &&
      !t.triggered &&
      Math.abs(t.x - hero.x) + Math.abs(t.y - hero.y) <= 1
  );

  // Tile Inspector readout
  const inspectText = useMemo(() => {
    if (!hoveredCoord) {
      if (standingOnStairs) {
        return dungeon.floorNumber >= FINAL_VICTORY_FLOOR
          ? 'Final Gate reached — defeat the Abyssal Overlord Warden, then press Descend (Enter) to claim Victory.'
          : 'Standing on Stairs Down — press Enter or click Descend to enter the next floor.';
      }
      if (standingOnShrine) {
        return 'Standing at Alchemical Offering Altar — click Open Altar to trade gold for blessings.';
      }
      return 'Move with WASD, Arrow Keys, or click any explored tile. Monsters step after each turn.';
    }

    const { x, y } = hoveredCoord;
    if (!dungeon.explored[y]?.[x]) return 'Uncharted Void — move closer to illuminate.';

    const isVis = dungeon.visible[y][x];
    if (hero.x === x && hero.y === y) {
      return `${classCfg.name} · HP ${hero.hp}/${stats.maxHp} · Toxicity ${hero.toxicity}/${hero.toxicityThreshold}%`;
    }

    if (isVis) {
      const mob = dungeon.monsters.find((m) => m.x === x && m.y === y);
      if (mob) {
        return `${mob.name} (${mob.isBoss ? 'Boss' : 'Hostile'}) · HP ${mob.hp}/${mob.maxHp} · ATK ${mob.atk} · DEF ${mob.def}`;
      }
      const relic = dungeon.relics.find((r) => r.x === x && r.y === y);
      if (relic) return `Relic: ${relic.relic.name} (${relic.relic.rarity}) — ${relic.relic.description}`;
      const pot = dungeon.potions.find((p) => p.x === x && p.y === y);
      if (pot) return `${POTION_INFO[pot.kind].name} — ${POTION_INFO[pot.kind].shortDesc}`;
      const gold = dungeon.goldPiles.find((g) => g.x === x && g.y === y);
      if (gold) return `${gold.isSecretCache ? 'Hidden Gold Cache' : 'Gold Pile'} (${gold.amount}g)`;
    }

    const trap = dungeon.traps.find((t) => t.x === x && t.y === y && t.revealed);
    if (trap) {
      const info = TRAP_CODEX[trap.type];
      if (trap.disarmed) return `${info.name} (Disarmed)`;
      if (trap.triggered) return `${info.name} (Sprung)`;
      return `${info.name} (Armed · ${info.damage}) — move adjacent and press F to Disarm`;
    }

    const tile = dungeon.tiles[y][x];
    if (tile === 'STAIRS_DOWN') return 'Stairs Down — leads deeper into the vault.';
    if (tile === 'SHRINE') return 'Alchemical Offering Altar — step onto it to trade gold.';
    if (tile === 'SECRET_DOOR') return 'Cracked Secret Masonry — bump into it to unlock a Hidden Room!';
    if (tile === 'SECRET_FLOOR') return 'Hidden Chamber Floor';
    if (tile === 'WALL') return 'Obsidian Stone Wall';
    return isVis ? 'Explored Stone Floor — click to step toward this tile.' : 'Previously Explored Floor';
  }, [hoveredCoord, dungeon, hero, classCfg.name, stats.maxHp, standingOnStairs, standingOnShrine]);

  const renderMonsterIcon = (mob: MonsterEntity) => {
    switch (mob.kind) {
      case 'RAT':
        return <Bug className="w-4 h-4 text-[#fbbf24]" />;
      case 'SLIME':
        return <Droplets className="w-4 h-4 text-[#4edea3]" />;
      case 'SKELETON':
        return <Skull className="w-4 h-4 text-[#e2e8f0]" />;
      case 'CULTIST':
        return <Flame className="w-4 h-4 text-[#d5c3ff]" />;
      case 'WARDEN':
        return <Crown className="w-5 h-5 text-[#ff8a80]" />;
    }
  };

  return (
    <main className="max-w-[1440px] mx-auto px-3 sm:px-5 py-4">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* LEFT RAIL: Hero Vitals, Overdose Gauge, Equipment & Quick-Draw Belt */}
        <aside className="xl:col-span-3 space-y-4 order-2 xl:order-1">
          <div className="p-4 rounded-xl border border-white/10 bg-[#111827]/85 backdrop-blur-md space-y-4">
            {/* Hero Identity Header */}
            <div className="flex items-center gap-3">
              <ArtFrame
                src={GAME_ART.heroPortrait}
                alt={classCfg.name}
                className="w-14 h-14 rounded-lg border border-white/15 shrink-0"
              />
              <div className="min-w-0 flex-1">
                <div className="font-display text-base font-bold text-[#dfe2f1] truncate">
                  {classCfg.name}
                </div>
                <div className="text-xs font-mono text-[#ffc174] tabular-nums">
                  Floor {dungeon.floorNumber}/{FINAL_VICTORY_FLOOR} · {FLOOR_THEMES[dungeon.floorNumber]?.name || 'Vault'}
                </div>
                <div className="text-[11px] font-mono text-[#d8c3ad]/80 tabular-nums">
                  {DIFFICULTIES[run.difficulty].name} · Turn {run.turn}
                </div>
              </div>
            </div>

            {/* Vitality HP Bar */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                <span className="text-[#dfe2f1] font-semibold">
                  HP {hero.hp}/{stats.maxHp}
                </span>
                <span
                  className={
                    hpPct <= 25
                      ? 'text-[#ffb4ab] font-semibold'
                      : hpPct <= 55
                        ? 'text-[#ffc174]'
                        : 'text-[#4edea3]'
                  }
                >
                  {hpStateLabel}
                </span>
              </div>
              <div className="h-2.5 rounded-sm bg-[#0a0e18] border border-white/10 overflow-hidden">
                <div
                  className={`h-full transition-all duration-200 ${hpColorClass}`}
                  style={{ width: `${hpPct}%` }}
                />
              </div>
            </div>

            {/* Overdose Toxicity Bar */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                <span className="text-[#d8c3ad]">
                  TOX {hero.toxicity}/{hero.toxicityThreshold}%
                </span>
                <span
                  className={
                    hero.toxicity >= hero.toxicityThreshold - 15
                      ? 'text-[#ffb4ab] font-semibold'
                      : stats.isOverdoseSurge
                        ? 'text-[#ffc174] font-semibold'
                        : 'text-[#4edea3]'
                  }
                >
                  {toxStateLabel}
                </span>
              </div>
              <div className="relative h-2.5 rounded-sm bg-[#0a0e18] border border-white/10 overflow-hidden">
                {/* 60% Surge marker */}
                <div
                  className="absolute top-0 bottom-0 w-px bg-white/40 z-10"
                  style={{ left: `${Math.round((60 / hero.toxicityThreshold) * 100)}%` }}
                  title="Overdose Surge Threshold (60%)"
                />
                <div
                  className={`h-full transition-all duration-200 ${
                    hero.toxicity >= hero.toxicityThreshold - 15
                      ? 'bg-[#ef4444]'
                      : stats.isOverdoseSurge
                        ? 'bg-[#f59e0b]'
                        : 'bg-[#10b981]'
                  }`}
                  style={{ width: `${toxPct}%` }}
                />
              </div>
            </div>

            {/* Active Status Effects (clean inline text, no pill clutter) */}
            {(hero.poisonTurns > 0 ||
              hero.surgeTurns > 0 ||
              hero.revealTurns > 0 ||
              hero.snaredTurns > 0) && (
              <div className="pt-2 border-t border-white/10 flex flex-wrap gap-x-3 gap-y-1 text-xs font-mono tabular-nums">
                {hero.surgeTurns > 0 && (
                  <span className="text-[#ffc174]">Elixir +6 ATK ({hero.surgeTurns}t)</span>
                )}
                {hero.revealTurns > 0 && (
                  <span className="text-[#d5c3ff]">Truesight ({hero.revealTurns}t)</span>
                )}
                {hero.poisonTurns > 0 && (
                  <span className="text-[#4edea3]">Poisoned ({hero.poisonTurns}t)</span>
                )}
                {hero.snaredTurns > 0 && (
                  <span className="text-[#ffb4ab]">Snared ({hero.snaredTurns}t)</span>
                )}
              </div>
            )}

            {/* Combat & Plunder Stats */}
            <div className="grid grid-cols-3 gap-2 pt-3 border-t border-white/10 text-xs font-mono tabular-nums">
              <div className="p-2 rounded-lg bg-[#0a0e18]/70 border border-white/5">
                <div className="text-[#d8c3ad]/70">ATK</div>
                <div className="text-sm font-bold text-[#dfe2f1]">{stats.atk}</div>
              </div>
              <div className="p-2 rounded-lg bg-[#0a0e18]/70 border border-white/5">
                <div className="text-[#d8c3ad]/70">DEF</div>
                <div className="text-sm font-bold text-[#dfe2f1]">{stats.def}</div>
              </div>
              <div className="p-2 rounded-lg bg-[#0a0e18]/70 border border-white/5">
                <div className="text-[#d8c3ad]/70">Gold</div>
                <div className="text-sm font-bold text-[#ffc174]">{hero.gold}g</div>
              </div>
              <div className="p-2 rounded-lg bg-[#0a0e18]/70 border border-white/5">
                <div className="text-[#d8c3ad]/70">Kills</div>
                <div className="text-sm font-bold text-[#dfe2f1]">{run.kills}</div>
              </div>
              <div className="p-2 rounded-lg bg-[#0a0e18]/70 border border-white/5">
                <div className="text-[#d8c3ad]/70">Secrets</div>
                <div className="text-sm font-bold text-[#d5c3ff]">{run.secretsFound}</div>
              </div>
              <div className="p-2 rounded-lg bg-[#0a0e18]/70 border border-white/5">
                <div className="text-[#d8c3ad]/70">Vision</div>
                <div className="text-sm font-bold text-[#4edea3]">{stats.visionRadius}</div>
              </div>
            </div>

            {/* Equipped Gear */}
            <div className="pt-3 border-t border-white/10 space-y-2">
              <div className="text-xs font-mono text-[#d8c3ad]">Equipped Gear</div>
              <div className="grid grid-cols-1 gap-2 text-xs">
                <div className="px-3 py-2 rounded-lg bg-[#171b26] border border-white/10 flex items-center justify-between gap-2">
                  <span className="text-[#d8c3ad]/75 font-mono">Weapon</span>
                  <span className={hero.weapon ? 'text-[#ffc174] font-medium truncate' : 'text-[#d8c3ad]/40'}>
                    {hero.weapon ? `${hero.weapon.name} (+${hero.weapon.atkBonus} ATK)` : 'Iron Shortsword'}
                  </span>
                </div>
                <div className="px-3 py-2 rounded-lg bg-[#171b26] border border-white/10 flex items-center justify-between gap-2">
                  <span className="text-[#d8c3ad]/75 font-mono">Shield</span>
                  <span className={hero.shield ? 'text-[#4edea3] font-medium truncate' : 'text-[#d8c3ad]/40'}>
                    {hero.shield ? `${hero.shield.name} (+${hero.shield.defBonus} DEF)` : 'No Shield'}
                  </span>
                </div>
                <div className="px-3 py-2 rounded-lg bg-[#171b26] border border-white/10 flex items-center justify-between gap-2">
                  <span className="text-[#d8c3ad]/75 font-mono">Charm</span>
                  <span className={hero.charm ? 'text-[#d5c3ff] font-medium truncate' : 'text-[#d8c3ad]/40'}>
                    {hero.charm
                      ? `${hero.charm.name} (+${hero.charm.defBonus} DEF)`
                      : 'Empty Socket'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Quick-Draw Consumable Belt */}
          <div className="p-4 rounded-xl border border-white/10 bg-[#111827]/85 backdrop-blur-md space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-semibold text-[#dfe2f1]">
                Consumable Belt
              </h2>
              <span className="text-[11px] font-mono text-[#d8c3ad]">Keys 1–4</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-1 gap-2">
              {(Object.keys(POTION_INFO) as PotionKind[]).map((kind) => {
                const info = POTION_INFO[kind];
                const qty = hero.potions[kind] || 0;
                return (
                  <button
                    key={kind}
                    type="button"
                    disabled={qty <= 0}
                    onClick={() => onUsePotion(kind)}
                    className={`w-full text-left px-3 py-2.5 rounded-lg border transition-colors flex items-center justify-between gap-3 ${
                      qty > 0
                        ? 'border-white/15 bg-[#171b26] hover:border-[#f59e0b]/60 hover:bg-[#1f2937]'
                        : 'border-white/5 bg-[#0a0e18]/50 opacity-45 cursor-not-allowed'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-6 h-6 rounded flex items-center justify-center font-mono text-xs font-bold shrink-0"
                        style={{
                          backgroundColor: `${info.accentHex}22`,
                          color: info.accentHex,
                        }}
                      >
                        {info.hotkey}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#dfe2f1] truncate">
                          {info.name}
                        </div>
                        <div className="text-[11px] text-[#d8c3ad] truncate">{info.shortDesc}</div>
                      </div>
                    </div>
                    <span className="font-mono text-xs font-bold text-[#dfe2f1] tabular-nums shrink-0">
                      x{qty}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </aside>

        {/* CENTER VIEWPORT: Live Procedural Grid Dungeon */}
        <section className="xl:col-span-6 space-y-3 order-1 xl:order-2">
          {dungeon.floorNumber === FINAL_VICTORY_FLOOR &&
            (() => {
              const floorBoss = dungeon.monsters.find((m) => m.isBoss);
              const showBossPanel =
                Boolean(run.bossTaunt) ||
                Boolean(
                  floorBoss &&
                    (floorBoss.awake || dungeon.visible[floorBoss.y]?.[floorBoss.x])
                );
              if (!showBossPanel) return null;

              return (
                <div className="p-3.5 rounded-xl border border-[#8b5cf6]/45 bg-[#111827]/90 backdrop-blur-md flex items-start gap-3.5 shadow-[0_0_24px_-6px_rgba(139,92,246,0.35)]">
                  <ArtFrame
                    src={GAME_ART.bossWarden}
                    alt={floorBoss?.name || 'Abyssal Overlord Warden'}
                    className="w-12 h-12 rounded-lg border border-white/15 shrink-0"
                  />
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-sm font-bold text-[#dfe2f1] truncate">
                        {floorBoss?.name || run.bossTaunt?.bossName || 'Abyssal Overlord Warden'}
                      </span>
                      {floorBoss ? (
                        <span className="font-mono text-xs font-semibold text-[#ffb4ab] tabular-nums shrink-0">
                          HP {floorBoss.hp}/{floorBoss.maxHp}
                        </span>
                      ) : (
                        <span className="font-mono text-xs font-semibold text-[#4edea3] shrink-0">
                          Defeated{run.droppedBossWeaponName ? ` · Dropped ${run.droppedBossWeaponName}` : ''}
                        </span>
                      )}
                    </div>

                    {floorBoss && (
                      <div className="h-1.5 rounded-sm bg-[#0a0e18] border border-white/10 overflow-hidden">
                        <div
                          className="h-full bg-[#ef4444] transition-all duration-200"
                          style={{
                            width: `${Math.max(0, Math.min(100, Math.round((floorBoss.hp / floorBoss.maxHp) * 100)))}%`,
                          }}
                        />
                      </div>
                    )}

                    {run.bossTaunt?.error ? (
                      <p className="text-xs text-[#ffb4ab]/90">{run.bossTaunt.error}</p>
                    ) : run.bossTaunt?.text ? (
                      <p className="text-xs text-[#d5c3ff] italic leading-relaxed">
                        &ldquo;{run.bossTaunt.text}&rdquo;
                      </p>
                    ) : run.bossTaunt?.loading ? (
                      <p className="text-xs font-mono text-[#d8c3ad]/70">
                        The Warden raises its runed axe...
                      </p>
                    ) : null}
                  </div>
                </div>
              );
            })()}

          <div className="relative p-3 sm:p-4 rounded-xl border border-white/10 bg-[#0a0e18] shadow-[0_0_40px_rgba(0,0,0,0.65)] overflow-hidden">
            {/* Subtle Torchlight Radial Vignette */}
            <div
              className="pointer-events-none absolute inset-0 opacity-25"
              style={{
                background:
                  'radial-gradient(circle at 50% 45%, rgba(245,158,11,0.18), rgba(16,185,129,0.06) 45%, transparent 75%)',
              }}
            />

            {/* Dungeon Grid */}
            <div
              className="relative z-10 grid gap-[2px] mx-auto select-none"
              style={{
                gridTemplateColumns: `repeat(${dungeon.width}, minmax(0, 1fr))`,
              }}
              onMouseLeave={() => setHoveredCoord(null)}
            >
              {dungeon.tiles.map((row, y) =>
                row.map((tile, x) => {
                  const isExplored = dungeon.explored[y][x];
                  const isVisible = dungeon.visible[y][x];
                  const isHero = hero.x === x && hero.y === y;
                  const monster = isVisible
                    ? dungeon.monsters.find((m) => m.x === x && m.y === y)
                    : undefined;
                  const gold = isVisible
                    ? dungeon.goldPiles.find((g) => g.x === x && g.y === y)
                    : undefined;
                  const potion = isVisible
                    ? dungeon.potions.find((p) => p.x === x && p.y === y)
                    : undefined;
                  const relic = isVisible
                    ? dungeon.relics.find((r) => r.x === x && r.y === y)
                    : undefined;
                  const trap = dungeon.traps.find(
                    (t) => t.x === x && t.y === y && t.revealed
                  );

                  const floatMarker = run.floatingTexts.find((f) => f.x === x && f.y === y);

                  // Determine tile surface style
                  let tileStyle = 'bg-[#070a12] border-transparent';
                  if (isExplored) {
                    if (tile === 'WALL') {
                      tileStyle = isVisible
                        ? 'bg-[#262a35] border-white/15 shadow-inner'
                        : 'bg-[#171b26]/70 border-white/5';
                    } else if (tile === 'SECRET_DOOR') {
                      tileStyle = isVisible
                        ? 'bg-[#31244a] border-[#8b5cf6]/60 shadow-[inset_0_0_8px_rgba(139,92,246,0.45)]'
                        : 'bg-[#221a35]/70 border-[#8b5cf6]/30';
                    } else if (tile === 'SECRET_FLOOR') {
                      tileStyle = isVisible
                        ? 'bg-[#1b162a] border-[#8b5cf6]/20'
                        : 'bg-[#12101c]/70 border-white/5';
                    } else if (tile === 'STAIRS_DOWN') {
                      tileStyle = isVisible
                        ? 'bg-[#2a2010] border-[#f59e0b]/60'
                        : 'bg-[#1c160c]/80 border-[#f59e0b]/30';
                    } else if (tile === 'SHRINE') {
                      tileStyle = isVisible
                        ? 'bg-[#1a1630] border-[#8b5cf6]/50'
                        : 'bg-[#131122]/80 border-[#8b5cf6]/25';
                    } else if (tile === 'FLOOR' || tile === 'CORRIDOR') {
                      tileStyle = isVisible
                        ? 'bg-[#171b26] border-white/[0.06] hover:border-[#f59e0b]/40'
                        : 'bg-[#0f131d]/80 border-white/[0.02] opacity-45';
                    }
                  }

                  const adjacentToHero = Math.abs(x - hero.x) + Math.abs(y - hero.y) === 1;

                  return (
                    <button
                      key={`${x}-${y}`}
                      type="button"
                      onClick={() => onClickTile(x, y)}
                      onMouseEnter={() => setHoveredCoord({ x, y })}
                      aria-label={`Grid tile ${x}, ${y}`}
                      className={`relative aspect-square w-full rounded-[3px] border flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#f59e0b] ${tileStyle} ${
                        adjacentToHero && isExplored && tile !== 'WALL' && tile !== 'VOID'
                          ? 'cursor-pointer'
                          : ''
                      }`}
                    >
                      {/* Stairs Down */}
                      {isExplored && tile === 'STAIRS_DOWN' && !isHero && !monster && (
                        <ArrowDownToLine className="w-4 h-4 text-[#ffc174]" />
                      )}

                      {/* Alchemical Shrine */}
                      {isExplored && tile === 'SHRINE' && !isHero && !monster && (
                        <Sparkles className="w-4 h-4 text-[#d5c3ff]" />
                      )}

                      {/* Secret Door Marker (when revealed/explored) */}
                      {isExplored && tile === 'SECRET_DOOR' && (
                        <Search className="w-3.5 h-3.5 text-[#d5c3ff]" />
                      )}

                      {/* Traps */}
                      {isExplored && trap && !isHero && !monster && (
                        <AlertTriangle
                          className={`w-3.5 h-3.5 ${
                            trap.disarmed || trap.triggered
                              ? 'text-[#d8c3ad]/30'
                              : 'text-[#ef4444]'
                          }`}
                        />
                      )}

                      {/* Gold Pile */}
                      {gold && !isHero && !monster && (
                        <Coins className="w-3.5 h-3.5 text-[#f59e0b]" />
                      )}

                      {/* Potion Pickup */}
                      {potion && !isHero && !monster && (
                        <FlaskConical
                          className="w-3.5 h-3.5"
                          style={{ color: POTION_INFO[potion.kind].accentHex }}
                        />
                      )}

                      {/* Relic Pickup */}
                      {relic && !isHero && !monster && (
                        <Gem className="w-4 h-4 text-[#ffc174]" />
                      )}

                      {/* Monster */}
                      {monster && (
                        <div className="relative w-full h-full flex items-center justify-center">
                          {renderMonsterIcon(monster)}
                          {/* Monster HP Micro Bar */}
                          <div className="absolute bottom-[1px] left-[2px] right-[2px] h-[2px] bg-black/70 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[#ef4444]"
                              style={{
                                width: `${Math.max(10, Math.round((monster.hp / monster.maxHp) * 100))}%`,
                              }}
                            />
                          </div>
                        </div>
                      )}

                      {/* Hero Avatar Tile */}
                      {isHero && (
                        <div
                          className={`w-[82%] h-[82%] rounded-[4px] flex items-center justify-center shadow-[0_0_12px_rgba(245,158,11,0.55)] ${
                            stats.isOverdoseSurge
                              ? 'bg-[#f59e0b] text-[#2a1700]'
                              : 'bg-[#10b981] text-[#002113]'
                          }`}
                        >
                          <Sword className="w-3.5 h-3.5 stroke-[2.5]" />
                        </div>
                      )}

                      {/* Floating Combat Feedback */}
                      {floatMarker && (
                        <span
                          key={floatMarker.id}
                          className={`pointer-events-none absolute left-1/2 -top-1 z-30 font-mono text-[10px] font-bold whitespace-nowrap animate-float-combat drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] ${
                            floatMarker.tone === 'amber'
                              ? 'text-[#ffc174]'
                              : floatMarker.tone === 'emerald'
                                ? 'text-[#4edea3]'
                                : floatMarker.tone === 'crimson'
                                  ? 'text-[#ffb4ab]'
                                  : floatMarker.tone === 'purple'
                                    ? 'text-[#d5c3ff]'
                                    : 'text-white'
                          }`}
                        >
                          {floatMarker.text}
                        </span>
                      )}
                    </button>
                  );
                })
              )}
            </div>

            {/* Tile Inspector Strip */}
            <div className="relative z-10 mt-3 pt-2.5 border-t border-white/10 flex items-center justify-between gap-3 text-xs font-mono text-[#d8c3ad]">
              <span className="truncate">{inspectText}</span>
              <span className="shrink-0 text-[#d8c3ad]/60 tabular-nums">
                Monsters: {dungeon.monsters.length}
              </span>
            </div>
          </div>

          {/* Interactive Tactical Controls & Touch D-Pad */}
          <div className="p-3.5 rounded-xl border border-white/10 bg-[#111827]/85 flex flex-col sm:flex-row items-center justify-between gap-4">
            {/* Compact D-Pad */}
            <div className="grid grid-cols-3 gap-1.5 shrink-0">
              <div />
              <button
                type="button"
                onClick={() => onMove(0, -1)}
                aria-label="Move North"
                className="w-10 h-10 rounded-lg bg-[#1f2937] border border-white/10 hover:border-[#f59e0b]/60 hover:bg-[#313540] flex items-center justify-center text-[#dfe2f1] transition-colors"
              >
                <ArrowUp className="w-4 h-4" />
              </button>
              <div />
              <button
                type="button"
                onClick={() => onMove(-1, 0)}
                aria-label="Move West"
                className="w-10 h-10 rounded-lg bg-[#1f2937] border border-white/10 hover:border-[#f59e0b]/60 hover:bg-[#313540] flex items-center justify-center text-[#dfe2f1] transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onWait}
                aria-label="Wait 1 Turn"
                title="Wait 1 Turn (Space)"
                className="w-10 h-10 rounded-lg bg-[#171b26] border border-white/10 hover:border-[#10b981]/60 hover:bg-[#1f2937] flex items-center justify-center text-[#4edea3] transition-colors"
              >
                <Footprints className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onMove(1, 0)}
                aria-label="Move East"
                className="w-10 h-10 rounded-lg bg-[#1f2937] border border-white/10 hover:border-[#f59e0b]/60 hover:bg-[#313540] flex items-center justify-center text-[#dfe2f1] transition-colors"
              >
                <ArrowRight className="w-4 h-4" />
              </button>
              <div />
              <button
                type="button"
                onClick={() => onMove(0, 1)}
                aria-label="Move South"
                className="w-10 h-10 rounded-lg bg-[#1f2937] border border-white/10 hover:border-[#f59e0b]/60 hover:bg-[#313540] flex items-center justify-center text-[#dfe2f1] transition-colors"
              >
                <ArrowDown className="w-4 h-4" />
              </button>
              <div />
            </div>

            {/* Action Triggers */}
            <div className="flex flex-wrap items-center justify-center sm:justify-end gap-2 flex-1">
              <button
                type="button"
                onClick={onWait}
                className="px-3.5 py-2.5 rounded-lg border border-white/10 bg-[#171b26] hover:bg-[#1f2937] text-xs font-medium text-[#dfe2f1] transition-colors whitespace-nowrap"
              >
                Wait (Space)
              </button>

              <button
                type="button"
                onClick={onSearch}
                className="px-3.5 py-2.5 rounded-lg border border-[#8b5cf6]/40 bg-[#1c1830] hover:bg-[#272144] text-xs font-medium text-[#d5c3ff] flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <Eye className="w-3.5 h-3.5" />
                Search (E)
              </button>

              <button
                type="button"
                disabled={!adjacentArmedTrap}
                onClick={onDisarm}
                className={`px-3.5 py-2.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                  adjacentArmedTrap
                    ? 'border-[#10b981]/50 bg-[#0d261e] text-[#4edea3] hover:bg-[#13382c]'
                    : 'border-white/5 bg-[#0a0e18]/50 text-[#d8c3ad]/40 cursor-not-allowed'
                }`}
              >
                <Wrench className="w-3.5 h-3.5" />
                Disarm (F)
              </button>

              {standingOnShrine && (
                <button
                  type="button"
                  onClick={onOpenShrine}
                  className="px-4 py-2.5 rounded-lg bg-[#8b5cf6] text-white text-xs font-semibold hover:bg-[#a78bfa] flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Open Altar
                </button>
              )}

              <button
                type="button"
                disabled={!standingOnStairs}
                onClick={onDescend}
                className={`px-4 py-2.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                  standingOnStairs
                    ? 'bg-[#f59e0b] text-[#2a1700] hover:bg-[#ffc174] shadow-[0_0_16px_rgba(245,158,11,0.45)]'
                    : 'border border-white/5 bg-[#0a0e18]/50 text-[#d8c3ad]/40 cursor-not-allowed'
                }`}
              >
                <ArrowDownToLine className="w-3.5 h-3.5" />
                {dungeon.floorNumber >= FINAL_VICTORY_FLOOR ? 'Claim Victory' : 'Descend (Enter)'}
              </button>
            </div>
          </div>
        </section>

        {/* RIGHT RAIL: Floor Minimap, Live Combat Telemetry & Legend */}
        <aside className="xl:col-span-3 space-y-4 order-3">
          {/* Floor Minimap */}
          <div className="p-4 rounded-xl border border-white/10 bg-[#111827]/85 backdrop-blur-md space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Compass className="w-4 h-4 text-[#f59e0b]" />
                <h2 className="font-display text-sm font-semibold text-[#dfe2f1]">
                  Floor {dungeon.floorNumber} Radar
                </h2>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onToggleSound}
                  aria-label={soundEnabled ? 'Mute Sound' : 'Enable Sound'}
                  title="Toggle Sound (M)"
                  className="p-1.5 rounded-md border border-white/10 bg-[#171b26] hover:bg-[#1f2937] text-[#d8c3ad]"
                >
                  {soundEnabled ? (
                    <Volume2 className="w-3.5 h-3.5 text-[#4edea3]" />
                  ) : (
                    <VolumeX className="w-3.5 h-3.5 text-[#ffb4ab]" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={onOpenPause}
                  aria-label="Pause Menu"
                  title="Pause (Esc)"
                  className="p-1.5 rounded-md border border-white/10 bg-[#171b26] hover:bg-[#1f2937] text-[#d8c3ad]"
                >
                  <Pause className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div
              className="grid gap-[1px] p-2 rounded-lg bg-[#070a12] border border-white/10"
              style={{
                gridTemplateColumns: `repeat(${dungeon.width}, minmax(0, 1fr))`,
              }}
            >
              {dungeon.tiles.map((row, y) =>
                row.map((tile, x) => {
                  const explored = dungeon.explored[y][x];
                  const visible = dungeon.visible[y][x];
                  const isHero = hero.x === x && hero.y === y;
                  const hasMob = visible && dungeon.monsters.some((m) => m.x === x && m.y === y);

                  let cellClass = 'bg-transparent';
                  if (isHero) cellClass = 'bg-[#10b981]';
                  else if (hasMob) cellClass = 'bg-[#ef4444]';
                  else if (explored) {
                    if (tile === 'STAIRS_DOWN') cellClass = 'bg-[#f59e0b]';
                    else if (tile === 'SECRET_DOOR' || tile === 'SHRINE') cellClass = 'bg-[#8b5cf6]';
                    else if (tile === 'WALL') cellClass = 'bg-[#313540]';
                    else if (tile !== 'VOID') cellClass = 'bg-[#1c1f2a]';
                  }

                  return <div key={`mm-${x}-${y}`} className={`aspect-square rounded-[1px] ${cellClass}`} />;
                })
              )}
            </div>
          </div>

          {/* Live Combat & Event Feed */}
          <div className="p-4 rounded-xl border border-white/10 bg-[#111827]/85 backdrop-blur-md space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-semibold text-[#dfe2f1]">
                Combat Telemetry
              </h2>
              <span className="text-[11px] font-mono text-[#d8c3ad] tabular-nums">
                {run.logs.length} events
              </span>
            </div>

            <div className="h-[230px] overflow-y-auto hud-scroll pr-1 space-y-2">
              {run.logs.map((entry) => {
                const tagColor =
                  entry.category === 'COMBAT'
                    ? 'text-[#ffb4ab]'
                    : entry.category === 'BOSS'
                      ? 'text-[#d5c3ff]'
                      : entry.category === 'LOOT'
                        ? 'text-[#ffc174]'
                        : entry.category === 'SECRET'
                          ? 'text-[#d5c3ff]'
                          : entry.category === 'ALCHEMY'
                            ? 'text-[#4edea3]'
                            : entry.category === 'TRAP'
                              ? 'text-[#ef4444]'
                              : 'text-[#d8c3ad]';

                return (
                  <div
                    key={entry.id}
                    className="text-xs leading-relaxed pb-1.5 border-b border-white/[0.05] last:border-0"
                  >
                    <span className="font-mono text-[11px] text-[#d8c3ad]/55 mr-1.5 tabular-nums">
                      [T{entry.turn}]
                    </span>
                    <span className={`font-mono text-[11px] font-semibold mr-1.5 ${tagColor}`}>
                      {entry.category}
                    </span>
                    <span className="text-[#dfe2f1]/90">{entry.message}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Concise Symbol Legend */}
          <div className="p-4 rounded-xl border border-white/10 bg-[#111827]/70 space-y-2.5">
            <div className="text-xs font-mono text-[#d8c3ad]">Dungeon Symbols</div>
            <div className="grid grid-cols-2 gap-2 text-xs text-[#d8c3ad]">
              <div className="flex items-center gap-2">
                <ArrowDownToLine className="w-3.5 h-3.5 text-[#ffc174]" />
                <span>Stairs Down</span>
              </div>
              <div className="flex items-center gap-2">
                <Search className="w-3.5 h-3.5 text-[#d5c3ff]" />
                <span>Secret Door</span>
              </div>
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-3.5 h-3.5 text-[#ef4444]" />
                <span>Armed Trap</span>
              </div>
              <div className="flex items-center gap-2">
                <Coins className="w-3.5 h-3.5 text-[#f59e0b]" />
                <span>Gold Cache</span>
              </div>
              <div className="flex items-center gap-2">
                <FlaskConical className="w-3.5 h-3.5 text-[#4edea3]" />
                <span>Elixir Vial</span>
              </div>
              <div className="flex items-center gap-2">
                <Gem className="w-3.5 h-3.5 text-[#ffc174]" />
                <span>Relic Gear</span>
              </div>
              <div className="flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5 text-[#d5c3ff]" />
                <span>Offering Altar</span>
              </div>
              <div className="flex items-center gap-2">
                <Shield className="w-3.5 h-3.5 text-[#10b981]" />
                <span>Hero Tile</span>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
};
