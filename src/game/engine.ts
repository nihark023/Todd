import {
  DIFFICULTIES,
  FINAL_VICTORY_FLOOR,
  FLOOR_THEMES,
  HERO_CLASSES,
  POTION_INFO,
  RELIC_POOL,
  SHOP_SHIELDS,
  SHOP_WEAPONS,
  TRAP_CODEX,
} from './constants';
import {
  computeVisibility,
  generateDungeonFloor,
  hasLineOfSight,
  isWalkableTile,
  nextId,
} from './dungeon';
import { SoundEvent } from './sound';
import {
  ActiveRunState,
  Difficulty,
  FloatingText,
  HeroClassId,
  HeroState,
  LogEntry,
  MetaSaveData,
  MonsterEntity,
  MonsterKind,
  PotionKind,
  RelicItem,
  ShopGearItem,
  TrapType,
} from './types';

export type BossTauntEvent = 'ENGAGE' | 'STRIKE' | 'HERO_LOW_HP' | 'BOSS_LOW_HP';

export interface EngineCallbacks {
  onSound?: (ev: SoundEvent) => void;
  onMonsterKill?: (kind: MonsterKind) => void;
  onTrapTrigger?: (type: TrapType) => void;
  onSecretFound?: () => void;
  onOpenShrine?: () => void;
  onOpenGearShop?: () => void;
  onBossTauntTrigger?: (
    eventType: BossTauntEvent,
    boss: MonsterEntity,
    runSnapshot: ActiveRunState
  ) => void;
  onBossSlainDrop?: (relicId: string, runSnapshot: ActiveRunState) => void;
}

function addLog(
  logs: LogEntry[],
  turn: number,
  category: LogEntry['category'],
  message: string
): LogEntry[] {
  const entry: LogEntry = { id: nextId('log'), turn, category, message };
  return [entry, ...logs].slice(0, 60);
}

function addFloat(
  floats: FloatingText[],
  x: number,
  y: number,
  text: string,
  tone: FloatingText['tone']
): FloatingText[] {
  return [...floats.slice(-10), { id: nextId('flt'), x, y, text, tone }];
}

export function getComputedHeroStats(hero: HeroState) {
  const weaponAtk = hero.weapon?.atkBonus ?? 0;
  const shieldAtk = hero.shield?.atkBonus ?? 0;
  const charmAtk = hero.charm?.atkBonus ?? 0;
  const weaponDef = hero.weapon?.defBonus ?? 0;
  const shieldDef = hero.shield?.defBonus ?? 0;
  const charmDef = hero.charm?.defBonus ?? 0;
  const weaponHp = hero.weapon?.maxHpBonus ?? 0;
  const shieldHp = hero.shield?.maxHpBonus ?? 0;
  const charmHp = hero.charm?.maxHpBonus ?? 0;
  const charmVision = hero.charm?.visionBonus ?? 0;

  const isOverdoseSurge = hero.toxicity >= 60;
  const surgeAtkBonus = isOverdoseSurge ? (hero.classId === 'ALCHEMIST' ? 5 : 4) : 0;
  const elixirAtkBonus = hero.surgeTurns > 0 ? 6 : 0;

  return {
    atk: hero.baseAtk + weaponAtk + shieldAtk + charmAtk + surgeAtkBonus + elixirAtkBonus,
    def: hero.baseDef + weaponDef + shieldDef + charmDef,
    maxHp: hero.maxHp + weaponHp + shieldHp + charmHp,
    visionRadius: hero.visionRadius + charmVision + (hero.revealTurns > 0 ? 2 : 0),
    isOverdoseSurge,
    surgeAtkBonus,
    elixirAtkBonus,
  };
}

export function createNewRun(
  classId: HeroClassId,
  difficulty: Difficulty,
  meta: MetaSaveData
): ActiveRunState {
  const cfg = HERO_CLASSES[classId];
  const vitalityBonus = meta.upgrades.VITALITY * 4;
  const edgeBonus = meta.upgrades.EDGE * 1;
  const toleranceBonus = meta.upgrades.TOLERANCE * 15;
  const bandolierRank = meta.upgrades.BANDOLIER;
  const keenEyeRank = meta.upgrades.KEEN_EYE;

  const startingPotions: Record<PotionKind, number> = {
    ...cfg.startingPotions,
    HEALTH: cfg.startingPotions.HEALTH + (bandolierRank >= 1 ? 1 : 0),
    ANTIDOTE: cfg.startingPotions.ANTIDOTE + (bandolierRank >= 2 ? 1 : 0),
  };

  const { floor, spawnPos } = generateDungeonFloor(1, difficulty, classId, keenEyeRank);

  const hero: HeroState = {
    classId,
    x: spawnPos.x,
    y: spawnPos.y,
    hp: cfg.maxHp + vitalityBonus,
    maxHp: cfg.maxHp + vitalityBonus,
    baseAtk: cfg.atk + edgeBonus,
    baseDef: cfg.def,
    toxicity: 0,
    toxicityThreshold: cfg.toxicityThreshold + toleranceBonus,
    surgeTurns: 0,
    revealTurns: 0,
    poisonTurns: 0,
    snaredTurns: 0,
    visionRadius: cfg.visionRadius,
    gold: 0,
    potions: startingPotions,
    weapon: null,
    shield: null,
    charm: null,
  };

  computeVisibility(floor, hero.x, hero.y, hero.visionRadius);

  const logs: LogEntry[] = [
    {
      id: nextId('log'),
      turn: 0,
      category: 'SYSTEM',
      message: `Entered Floor 1 (${FLOOR_THEMES[1].name}) as ${cfg.name} (${DIFFICULTIES[difficulty].name}). Find the stairs down.`,
    },
  ];

  return {
    runId: nextId('run'),
    startedAt: Date.now(),
    difficulty,
    turn: 0,
    kills: 0,
    secretsFound: 0,
    trapsDisarmed: 0,
    potionsDrunk: 0,
    goldCollected: 0,
    maxFloorReached: 1,
    outcome: 'ACTIVE',
    hero,
    dungeon: floor,
    logs,
    floatingTexts: [],
  };
}

function revealNearbyHidden(run: ActiveRunState, radius: number, keenEyeOnly: boolean, cb?: EngineCallbacks) {
  const { hero, dungeon } = run;
  let newlyRevealed = 0;

  for (const trap of dungeon.traps) {
    if (!trap.revealed && !trap.disarmed && !trap.triggered) {
      const dist = Math.abs(trap.x - hero.x) + Math.abs(trap.y - hero.y);
      if (dist <= radius) {
        trap.revealed = true;
        newlyRevealed += 1;
        run.floatingTexts = addFloat(run.floatingTexts, trap.x, trap.y, 'TRAP!', 'crimson');
      }
    }
  }

  // Highlight secret doors by marking them explored + logging hint when within radius
  if (!keenEyeOnly) {
    for (let y = 0; y < dungeon.height; y++) {
      for (let x = 0; x < dungeon.width; x++) {
        if (dungeon.tiles[y][x] === 'SECRET_DOOR') {
          const dist = Math.abs(x - hero.x) + Math.abs(y - hero.y);
          if (dist <= radius) {
            dungeon.explored[y][x] = true;
            dungeon.visible[y][x] = true;
            newlyRevealed += 1;
            run.floatingTexts = addFloat(run.floatingTexts, x, y, 'SECRET?', 'purple');
          }
        }
      }
    }
  }

  if (newlyRevealed > 0 && !keenEyeOnly) {
    cb?.onSound?.('secret');
  }
  return newlyRevealed;
}

function applyEndOfHeroTurnEffects(run: ActiveRunState, keenEyeRank: number, cb?: EngineCallbacks) {
  const { hero } = run;
  if (hero.surgeTurns > 0) hero.surgeTurns -= 1;
  if (hero.revealTurns > 0) hero.revealTurns -= 1;

  // Natural slight toxicity decay each turn
  if (hero.toxicity > 0) {
    hero.toxicity = Math.max(0, hero.toxicity - 2);
  }

  if (hero.poisonTurns > 0) {
    hero.poisonTurns -= 1;
    hero.hp -= 2;
    run.floatingTexts = addFloat(run.floatingTexts, hero.x, hero.y, '-2 PSN', 'emerald');
    run.logs = addLog(run.logs, run.turn, 'TRAP', 'Alchemical poison sears for 2 DMG.');
    if (hero.hp <= 0) {
      hero.hp = 0;
      run.outcome = 'DEFEATED';
      run.causeOfDeath = 'Succumbed to Alchemical Poison';
      cb?.onSound?.('death');
      return;
    }
  }

  // Passive keen eye / Stalker / Oracle torch detection
  const spotRange = Math.max(
    hero.classId === 'STALKER' ? 1 : 0,
    keenEyeRank,
    hero.revealTurns > 0 ? 5 : 0
  );
  if (spotRange > 0) {
    revealNearbyHidden(run, spotRange, hero.revealTurns === 0, cb);
  }
}

function findNextMonsterStep(
  run: ActiveRunState,
  sx: number,
  sy: number,
  tx: number,
  ty: number,
  blockedSet: Set<string>
): { x: number; y: number } | null {
  const { dungeon } = run;
  const dirs = [
    { dx: 0, dy: -1 },
    { dx: 1, dy: 0 },
    { dx: 0, dy: 1 },
    { dx: -1, dy: 0 },
  ];

  const queue: { x: number; y: number; firstStep: { x: number; y: number } | null }[] = [
    { x: sx, y: sy, firstStep: null },
  ];
  const visited = new Set<string>([`${sx},${sy}`]);

  let iterations = 0;
  while (queue.length > 0 && iterations < 220) {
    iterations += 1;
    const curr = queue.shift()!;
    if (curr.x === tx && curr.y === ty) {
      return curr.firstStep;
    }

    for (const d of dirs) {
      const nx = curr.x + d.dx;
      const ny = curr.y + d.dy;
      const key = `${nx},${ny}`;
      if (nx < 0 || nx >= dungeon.width || ny < 0 || ny >= dungeon.height) continue;
      if (visited.has(key)) continue;
      if (!isWalkableTile(dungeon.tiles[ny][nx])) continue;
      if ((nx !== tx || ny !== ty) && blockedSet.has(key)) continue;

      visited.add(key);
      queue.push({
        x: nx,
        y: ny,
        firstStep: curr.firstStep ?? { x: nx, y: ny },
      });
    }
  }

  // Fallback greedy step
  let best: { x: number; y: number } | null = null;
  let bestDist = Math.abs(sx - tx) + Math.abs(sy - ty);
  for (const d of dirs) {
    const nx = sx + d.dx;
    const ny = sy + d.dy;
    const key = `${nx},${ny}`;
    if (
      nx >= 0 &&
      nx < dungeon.width &&
      ny >= 0 &&
      ny < dungeon.height &&
      isWalkableTile(dungeon.tiles[ny][nx]) &&
      !blockedSet.has(key)
    ) {
      const dist = Math.abs(nx - tx) + Math.abs(ny - ty);
      if (dist < bestDist) {
        bestDist = dist;
        best = { x: nx, y: ny };
      }
    }
  }
  return best;
}

export function stepMonsters(run: ActiveRunState, cb?: EngineCallbacks) {
  if (run.outcome !== 'ACTIVE') return;
  const { hero, dungeon } = run;
  const stats = getComputedHeroStats(hero);

  const occupied = new Set<string>();
  occupied.add(`${hero.x},${hero.y}`);
  for (const m of dungeon.monsters) {
    occupied.add(`${m.x},${m.y}`);
  }

  for (const mob of dungeon.monsters) {
    if (mob.hp <= 0) continue;

    const dist = Math.abs(mob.x - hero.x) + Math.abs(mob.y - hero.y);
    const inSight = dungeon.visible[mob.y]?.[mob.x];

    if (inSight || dist <= 6) {
      mob.awake = true;
    }
    if (mob.cooldown > 0) mob.cooldown -= 1;

    if (!mob.awake) {
      // Idle patrol step 25% of the time
      if (Math.random() < 0.25) {
        const dirs = [
          { dx: 1, dy: 0 },
          { dx: -1, dy: 0 },
          { dx: 0, dy: 1 },
          { dx: 0, dy: -1 },
        ];
        const d = dirs[Math.floor(Math.random() * dirs.length)];
        const nx = mob.x + d.dx;
        const ny = mob.y + d.dy;
        const key = `${nx},${ny}`;
        if (
          nx >= 0 &&
          nx < dungeon.width &&
          ny >= 0 &&
          ny < dungeon.height &&
          isWalkableTile(dungeon.tiles[ny][nx]) &&
          !occupied.has(key)
        ) {
          occupied.delete(`${mob.x},${mob.y}`);
          mob.x = nx;
          mob.y = ny;
          occupied.add(key);
        }
      }
      continue;
    }

    // Ranged Cultist attack from distance 2-3 with LoS
    if (
      mob.kind === 'CULTIST' &&
      dist >= 2 &&
      dist <= 3 &&
      mob.cooldown === 0 &&
      hasLineOfSight(dungeon.tiles, mob.x, mob.y, hero.x, hero.y)
    ) {
      const dmg = Math.max(2, mob.atk - Math.floor(stats.def * 0.6));
      hero.hp -= dmg;
      mob.cooldown = 2;
      cb?.onSound?.('hit');
      run.floatingTexts = addFloat(run.floatingTexts, hero.x, hero.y, `-${dmg} HEX`, 'purple');
      run.logs = addLog(run.logs, run.turn, 'COMBAT', `${mob.name} fires an arcane bolt for ${dmg} DMG!`);
      if (hero.hp <= 0) {
        hero.hp = 0;
        run.outcome = 'DEFEATED';
        run.causeOfDeath = `Slain by ${mob.name}'s arcane bolt on Floor ${dungeon.floorNumber}`;
        cb?.onSound?.('death');
        return;
      }
      continue;
    }

    // Melee attack if adjacent
    if (dist === 1) {
      const dmg = Math.max(1, mob.atk - stats.def + (Math.random() < 0.2 ? 1 : 0));
      hero.hp -= dmg;
      cb?.onSound?.('hit');
      run.floatingTexts = addFloat(run.floatingTexts, hero.x, hero.y, `-${dmg}`, 'crimson');
      run.logs = addLog(run.logs, run.turn, 'COMBAT', `${mob.name} strikes you for ${dmg} DMG.`);

      if (mob.kind === 'SLIME' && Math.random() < 0.35) {
        hero.poisonTurns = Math.max(hero.poisonTurns, 2);
        run.logs = addLog(run.logs, run.turn, 'COMBAT', `${mob.name} coats you in caustic poison!`);
      }

      if (hero.hp <= 0) {
        hero.hp = 0;
        run.outcome = 'DEFEATED';
        run.causeOfDeath = `Slain by ${mob.name} on Floor ${dungeon.floorNumber}`;
        cb?.onSound?.('death');
        return;
      }
      continue;
    }

    // Step 1 tile toward hero
    occupied.delete(`${mob.x},${mob.y}`);
    const nextStep = findNextMonsterStep(run, mob.x, mob.y, hero.x, hero.y, occupied);
    if (nextStep && (nextStep.x !== hero.x || nextStep.y !== hero.y)) {
      mob.x = nextStep.x;
      mob.y = nextStep.y;
    }
    occupied.add(`${mob.x},${mob.y}`);
  }
}

function maybeCheckBossTaunt(
  run: ActiveRunState,
  inCombatExchange: boolean,
  cb?: EngineCallbacks
) {
  if (run.outcome !== 'ACTIVE') return;
  if (run.dungeon.floorNumber !== FINAL_VICTORY_FLOOR) return;
  const boss = run.dungeon.monsters.find((m) => m.isBoss && m.hp > 0);
  if (!boss) return;

  const isVisible = Boolean(run.dungeon.visible[boss.y]?.[boss.x]);
  const dist = Math.abs(boss.x - run.hero.x) + Math.abs(boss.y - run.hero.y);
  if (!isVisible && !boss.awake && dist > 5) return;

  const lastTurn = run.lastBossTauntTurn;
  if (lastTurn === undefined) {
    run.lastBossTauntTurn = run.turn;
    cb?.onBossTauntTrigger?.('ENGAGE', boss, run);
    return;
  }

  if (!inCombatExchange) return;
  if (run.turn - lastTurn < 2) return;

  const stats = getComputedHeroStats(run.hero);
  const heroRatio = run.hero.hp / Math.max(1, stats.maxHp);
  const bossRatio = boss.hp / Math.max(1, boss.maxHp);

  const eventType: BossTauntEvent =
    heroRatio <= 0.4
      ? 'HERO_LOW_HP'
      : bossRatio <= 0.45
        ? 'BOSS_LOW_HP'
        : 'STRIKE';

  run.lastBossTauntTurn = run.turn;
  cb?.onBossTauntTrigger?.(eventType, boss, run);
}

function cloneRun(run: ActiveRunState): ActiveRunState {
  return JSON.parse(JSON.stringify(run)) as ActiveRunState;
}

export function stepHero(
  currentRun: ActiveRunState,
  dx: number,
  dy: number,
  keenEyeRank: number,
  cb?: EngineCallbacks
): ActiveRunState {
  if (currentRun.outcome !== 'ACTIVE') return currentRun;
  const run = cloneRun(currentRun);
  const { hero, dungeon } = run;
  run.floatingTexts = [];

  // Check snare status
  if (hero.snaredTurns > 0) {
    hero.snaredTurns -= 1;
    run.turn += 1;
    run.floatingTexts = addFloat(run.floatingTexts, hero.x, hero.y, 'SNARED', 'purple');
    run.logs = addLog(run.logs, run.turn, 'TRAP', 'Stasis rune holds you in place for 1 turn!');
    applyEndOfHeroTurnEffects(run, keenEyeRank, cb);
    stepMonsters(run, cb);
    return run;
  }

  const nx = hero.x + dx;
  const ny = hero.y + dy;

  if (nx < 0 || nx >= dungeon.width || ny < 0 || ny >= dungeon.height) {
    return currentRun;
  }

  // 1. Check for monster at target tile (melee bump attack)
  const targetMonsterIdx = dungeon.monsters.findIndex((m) => m.x === nx && m.y === ny);
  if (targetMonsterIdx !== -1) {
    const mob = dungeon.monsters[targetMonsterIdx];
    const stats = getComputedHeroStats(hero);
    const isCrit = stats.isOverdoseSurge && Math.random() < 0.25;
    const rawDmg = Math.max(1, stats.atk - mob.def + (isCrit ? 4 : 0));
    mob.hp -= rawDmg;
    mob.awake = true;
    run.turn += 1;
    cb?.onSound?.('attack');

    run.floatingTexts = addFloat(
      run.floatingTexts,
      mob.x,
      mob.y,
      isCrit ? `CRIT -${rawDmg}` : `-${rawDmg}`,
      isCrit ? 'amber' : 'neutral'
    );

    if (mob.hp <= 0) {
      dungeon.monsters.splice(targetMonsterIdx, 1);
      run.kills += 1;
      hero.gold += mob.goldDrop;
      run.goldCollected += mob.goldDrop;
      cb?.onMonsterKill?.(mob.kind);
      cb?.onSound?.('gold');
      run.floatingTexts = addFloat(run.floatingTexts, nx, ny, `+${mob.goldDrop}g`, 'amber');
      run.logs = addLog(
        run.logs,
        run.turn,
        'COMBAT',
        `Defeated ${mob.name} (+${mob.goldDrop}g).`
      );

      // Boss drops a guaranteed Legendary Weapon on Floor 3 (named dynamically by Gemini)
      if (mob.isBoss) {
        if (dungeon.floorNumber === FINAL_VICTORY_FLOOR) {
          const itemId = nextId('boss_legendary');
          const forgedWeapon: RelicItem = {
            id: itemId,
            name: 'Abyssal Core Blade',
            slot: 'WEAPON',
            atkBonus: 8,
            defBonus: 2,
            maxHpBonus: 8,
            visionBonus: 0,
            description: 'Forged from the shattered obsidian core of the Abyssal Warden.',
            rarity: 'LEGENDARY',
          };
          dungeon.relics.push({
            id: nextId('relic'),
            x: nx,
            y: ny,
            relic: forgedWeapon,
          });
          run.droppedBossWeaponName = forgedWeapon.name;
          run.logs = addLog(
            run.logs,
            run.turn,
            'LOOT',
            `${mob.name} shattered and dropped a legendary weapon! Step onto it to claim.`
          );
          cb?.onBossSlainDrop?.(itemId, run);
        } else {
          const pool = RELIC_POOL.filter((r) => r.rarity !== 'COMMON');
          const baseRelic = pool[Math.floor(Math.random() * pool.length)];
          dungeon.relics.push({
            id: nextId('relic'),
            x: nx,
            y: ny,
            relic: { ...baseRelic, id: nextId('item') },
          });
          run.logs = addLog(
            run.logs,
            run.turn,
            'LOOT',
            `${mob.name} dropped ${baseRelic.name}! Step on it to claim.`
          );
        }
      }
    } else {
      run.logs = addLog(
        run.logs,
        run.turn,
        'COMBAT',
        `Hit ${mob.name} for ${rawDmg} DMG (${mob.hp}/${mob.maxHp} HP left).`
      );
    }

    const hitFloor3Boss = mob.isBoss && dungeon.floorNumber === FINAL_VICTORY_FLOOR && mob.hp > 0;
    applyEndOfHeroTurnEffects(run, keenEyeRank, cb);
    stepMonsters(run, cb);
    computeVisibility(dungeon, hero.x, hero.y, getComputedHeroStats(hero).visionRadius);
    maybeCheckBossTaunt(run, hitFloor3Boss, cb);
    return run;
  }

  // 2. Check for Secret Door (bump to break open hidden room!)
  const tile = dungeon.tiles[ny][nx];
  if (tile === 'SECRET_DOOR') {
    dungeon.tiles[ny][nx] = 'SECRET_FLOOR';
    hero.x = nx;
    hero.y = ny;
    run.turn += 1;
    run.secretsFound += 1;
    cb?.onSound?.('secret');
    cb?.onSecretFound?.();
    run.floatingTexts = addFloat(run.floatingTexts, nx, ny, 'HIDDEN ROOM!', 'purple');
    run.logs = addLog(
      run.logs,
      run.turn,
      'SECRET',
      'Discovered a concealed chamber behind cracked obsidian masonry!'
    );
    computeVisibility(dungeon, hero.x, hero.y, getComputedHeroStats(hero).visionRadius);
    applyEndOfHeroTurnEffects(run, keenEyeRank, cb);
    stepMonsters(run, cb);
    return run;
  }

  // 3. Check walkable
  if (!isWalkableTile(tile)) {
    return currentRun;
  }

  // Move hero
  hero.x = nx;
  hero.y = ny;
  run.turn += 1;
  cb?.onSound?.('step');

  // Pickup Gold
  const goldIdx = dungeon.goldPiles.findIndex((g) => g.x === nx && g.y === ny);
  if (goldIdx !== -1) {
    const pile = dungeon.goldPiles.splice(goldIdx, 1)[0];
    hero.gold += pile.amount;
    run.goldCollected += pile.amount;
    cb?.onSound?.('gold');
    run.floatingTexts = addFloat(run.floatingTexts, nx, ny, `+${pile.amount}g`, 'amber');
    run.logs = addLog(
      run.logs,
      run.turn,
      'LOOT',
      pile.isSecretCache
        ? `Looted hidden vault cache for +${pile.amount} Gold!`
        : `Collected ${pile.amount} Gold.`
    );
  }

  // Pickup Potion
  const potIdx = dungeon.potions.findIndex((p) => p.x === nx && p.y === ny);
  if (potIdx !== -1) {
    const pickup = dungeon.potions.splice(potIdx, 1)[0];
    hero.potions[pickup.kind] = (hero.potions[pickup.kind] || 0) + 1;
    const info = POTION_INFO[pickup.kind];
    cb?.onSound?.('potion');
    run.floatingTexts = addFloat(run.floatingTexts, nx, ny, `+1 ${info.name}`, 'emerald');
    run.logs = addLog(run.logs, run.turn, 'LOOT', `Picked up ${info.name}.`);
  }

  // Pickup Relic
  const relicIdx = dungeon.relics.findIndex((r) => r.x === nx && r.y === ny);
  if (relicIdx !== -1) {
    const pickup = dungeon.relics.splice(relicIdx, 1)[0];
    const r: RelicItem = pickup.relic;
    const existing =
      r.slot === 'WEAPON' ? hero.weapon : r.slot === 'SHIELD' ? (hero.shield ?? null) : hero.charm;
    const newPower = r.atkBonus * 2 + r.defBonus * 2 + r.maxHpBonus + r.visionBonus * 4;
    const oldPower = existing
      ? existing.atkBonus * 2 + existing.defBonus * 2 + existing.maxHpBonus + existing.visionBonus * 4
      : -1;

    if (newPower > oldPower) {
      if (r.slot === 'WEAPON') hero.weapon = r;
      else if (r.slot === 'SHIELD') hero.shield = r;
      else hero.charm = r;
      if (r.maxHpBonus > 0) {
        hero.hp = Math.min(getComputedHeroStats(hero).maxHp, hero.hp + r.maxHpBonus);
      }
      cb?.onSound?.('secret');
      run.floatingTexts = addFloat(run.floatingTexts, nx, ny, `${r.name}`, 'amber');
      run.logs = addLog(
        run.logs,
        run.turn,
        'LOOT',
        `Equipped ${r.rarity} relic: ${r.name} (${r.description})`
      );
    } else {
      const salvage = 35;
      hero.gold += salvage;
      run.goldCollected += salvage;
      cb?.onSound?.('gold');
      run.floatingTexts = addFloat(run.floatingTexts, nx, ny, `+${salvage}g salvage`, 'amber');
      run.logs = addLog(
        run.logs,
        run.turn,
        'LOOT',
        `Salvaged duplicate ${r.name} for +${salvage} Gold.`
      );
    }
  }

  // Trigger Trap
  const trap = dungeon.traps.find((t) => t.x === nx && t.y === ny && !t.disarmed && !t.triggered);
  if (trap) {
    trap.revealed = true;
    trap.triggered = true;
    cb?.onTrapTrigger?.(trap.type);
    cb?.onSound?.('trap');

    const diffBonus = DIFFICULTIES[run.difficulty].trapDamageBonus;
    const wardenMult = hero.classId === 'WARDEN' ? 0.75 : 1.0;

    if (trap.type === 'SPIKES') {
      const dmg = Math.max(2, Math.round((8 + diffBonus) * wardenMult));
      hero.hp -= dmg;
      run.floatingTexts = addFloat(run.floatingTexts, nx, ny, `SPIKES -${dmg}`, 'crimson');
      run.logs = addLog(
        run.logs,
        run.turn,
        'TRAP',
        `${TRAP_CODEX.SPIKES.name} springs for ${dmg} DMG!`
      );
    } else if (trap.type === 'POISON_VENT') {
      const dmg = Math.max(2, Math.round((4 + diffBonus * 0.5) * wardenMult));
      hero.hp -= dmg;
      hero.poisonTurns = Math.max(hero.poisonTurns, 3);
      hero.toxicity = Math.min(130, hero.toxicity + 15);
      run.floatingTexts = addFloat(run.floatingTexts, nx, ny, `GAS -${dmg}`, 'emerald');
      run.logs = addLog(
        run.logs,
        run.turn,
        'TRAP',
        `${TRAP_CODEX.POISON_VENT.name} erupts: ${dmg} DMG, +15% Toxicity & Poison!`
      );
    } else {
      const dmg = Math.max(2, Math.round((5 + diffBonus * 0.5) * wardenMult));
      hero.hp -= dmg;
      hero.snaredTurns = 1;
      run.floatingTexts = addFloat(run.floatingTexts, nx, ny, `SNARE -${dmg}`, 'purple');
      run.logs = addLog(
        run.logs,
        run.turn,
        'TRAP',
        `${TRAP_CODEX.ARCANE_SNARE.name} deals ${dmg} DMG and snares you for 1 turn!`
      );
    }

    if (hero.hp <= 0) {
      hero.hp = 0;
      run.outcome = 'DEFEATED';
      run.causeOfDeath = `Killed by ${TRAP_CODEX[trap.type].name} on Floor ${dungeon.floorNumber}`;
      cb?.onSound?.('death');
      computeVisibility(dungeon, hero.x, hero.y, getComputedHeroStats(hero).visionRadius);
      return run;
    }
  }

  // Open Shrine if standing on SHRINE and unpurchased offers remain
  if (tile === 'SHRINE' && dungeon.shrineOffers.some((o) => !o.purchased)) {
    cb?.onOpenShrine?.();
  }

  computeVisibility(dungeon, hero.x, hero.y, getComputedHeroStats(hero).visionRadius);
  applyEndOfHeroTurnEffects(run, keenEyeRank, cb);
  stepMonsters(run, cb);
  const bossNearby = dungeon.monsters.some(
    (m) => m.isBoss && Math.abs(m.x - hero.x) + Math.abs(m.y - hero.y) <= 1
  );
  maybeCheckBossTaunt(run, bossNearby, cb);
  return run;
}

export function waitHeroTurn(
  currentRun: ActiveRunState,
  keenEyeRank: number,
  cb?: EngineCallbacks
): ActiveRunState {
  if (currentRun.outcome !== 'ACTIVE') return currentRun;
  const run = cloneRun(currentRun);
  run.floatingTexts = [];
  run.turn += 1;

  const stats = getComputedHeroStats(run.hero);
  // Waiting cools down toxicity faster and heals 1 HP if unpoisoned & no monsters adjacent
  const adjacentMonster = run.dungeon.monsters.some(
    (m) => Math.abs(m.x - run.hero.x) + Math.abs(m.y - run.hero.y) <= 1
  );
  run.hero.toxicity = Math.max(0, run.hero.toxicity - 10);
  if (!adjacentMonster && run.hero.poisonTurns === 0 && run.hero.hp < stats.maxHp) {
    run.hero.hp = Math.min(stats.maxHp, run.hero.hp + 1);
    run.floatingTexts = addFloat(run.floatingTexts, run.hero.x, run.hero.y, '+1 HP', 'emerald');
  }

  run.logs = addLog(run.logs, run.turn, 'SYSTEM', 'Held position for 1 turn (-12% Toxicity).');
  cb?.onSound?.('step');
  applyEndOfHeroTurnEffects(run, keenEyeRank, cb);
  stepMonsters(run, cb);
  const bossNearby = run.dungeon.monsters.some(
    (m) => m.isBoss && Math.abs(m.x - run.hero.x) + Math.abs(m.y - run.hero.y) <= 1
  );
  maybeCheckBossTaunt(run, bossNearby, cb);
  return run;
}

export function searchHeroArea(
  currentRun: ActiveRunState,
  keenEyeRank: number,
  cb?: EngineCallbacks
): ActiveRunState {
  if (currentRun.outcome !== 'ACTIVE') return currentRun;
  const run = cloneRun(currentRun);
  run.floatingTexts = [];
  run.turn += 1;

  const found = revealNearbyHidden(run, 4, false, cb);
  if (found > 0) {
    run.logs = addLog(
      run.logs,
      run.turn,
      'SECRET',
      `Search revealed ${found} concealed hazard or secret passage!`
    );
  } else {
    run.logs = addLog(
      run.logs,
      run.turn,
      'SYSTEM',
      'Searched nearby stone walls and tiles — nothing hidden in range.'
    );
    cb?.onSound?.('ui');
  }

  applyEndOfHeroTurnEffects(run, keenEyeRank, cb);
  stepMonsters(run, cb);
  return run;
}

export function disarmAdjacentTrap(
  currentRun: ActiveRunState,
  keenEyeRank: number,
  cb?: EngineCallbacks
): ActiveRunState {
  if (currentRun.outcome !== 'ACTIVE') return currentRun;
  const run = cloneRun(currentRun);
  run.floatingTexts = [];

  const targetTrap = run.dungeon.traps.find(
    (t) =>
      t.revealed &&
      !t.disarmed &&
      !t.triggered &&
      Math.abs(t.x - run.hero.x) + Math.abs(t.y - run.hero.y) <= 1
  );

  if (!targetTrap) {
    run.logs = addLog(
      run.logs,
      run.turn,
      'SYSTEM',
      'No revealed armed trap adjacent to disarm. Use Search (E) first.'
    );
    return run;
  }

  targetTrap.disarmed = true;
  run.turn += 1;
  run.trapsDisarmed += 1;
  const bonusGold = 12;
  run.hero.gold += bonusGold;
  run.goldCollected += bonusGold;
  cb?.onSound?.('disarm');
  run.floatingTexts = addFloat(
    run.floatingTexts,
    targetTrap.x,
    targetTrap.y,
    `DISARMED +${bonusGold}g`,
    'emerald'
  );
  run.logs = addLog(
    run.logs,
    run.turn,
    'TRAP',
    `Disarmed ${TRAP_CODEX[targetTrap.type].name} and salvaged +${bonusGold} Gold.`
  );

  applyEndOfHeroTurnEffects(run, keenEyeRank, cb);
  stepMonsters(run, cb);
  return run;
}

export function useHeroPotion(
  currentRun: ActiveRunState,
  kind: PotionKind,
  keenEyeRank: number,
  cb?: EngineCallbacks
): ActiveRunState {
  if (currentRun.outcome !== 'ACTIVE') return currentRun;
  if ((currentRun.hero.potions[kind] || 0) <= 0) return currentRun;

  const run = cloneRun(currentRun);
  run.floatingTexts = [];
  const { hero } = run;
  const stats = getComputedHeroStats(hero);
  const info = POTION_INFO[kind];

  hero.potions[kind] -= 1;
  run.turn += 1;
  run.potionsDrunk += 1;
  cb?.onSound?.('potion');

  if (kind === 'HEALTH') {
    const healed = Math.min(stats.maxHp - hero.hp, 15);
    hero.hp = Math.min(stats.maxHp, hero.hp + 15);
    hero.toxicity = Math.max(0, hero.toxicity + info.toxicityDelta);
    run.floatingTexts = addFloat(run.floatingTexts, hero.x, hero.y, `+${healed} HP`, 'emerald');
    run.logs = addLog(
      run.logs,
      run.turn,
      'ALCHEMY',
      `Drank ${info.name}: restored ${healed} HP (+${info.toxicityDelta}% Toxicity).`
    );
  } else if (kind === 'OVERDOSE') {
    hero.surgeTurns = 6;
    hero.toxicity = Math.max(0, hero.toxicity + info.toxicityDelta);
    run.floatingTexts = addFloat(run.floatingTexts, hero.x, hero.y, '+6 ATK SURGE', 'amber');
    run.logs = addLog(
      run.logs,
      run.turn,
      'ALCHEMY',
      `Drank ${info.name}: +6 ATK for 6 turns (+${info.toxicityDelta}% Toxicity).`
    );
  } else if (kind === 'ANTIDOTE') {
    hero.toxicity = Math.max(0, hero.toxicity + info.toxicityDelta);
    hero.poisonTurns = 0;
    const healed = Math.min(stats.maxHp - hero.hp, 5);
    hero.hp = Math.min(stats.maxHp, hero.hp + 5);
    run.floatingTexts = addFloat(run.floatingTexts, hero.x, hero.y, 'PURIFIED', 'emerald');
    run.logs = addLog(
      run.logs,
      run.turn,
      'ALCHEMY',
      `Drank ${info.name}: Toxicity reduced by 45%, cured Poison, +${healed} HP.`
    );
  } else if (kind === 'REVEAL') {
    hero.revealTurns = 8;
    hero.toxicity = Math.max(0, hero.toxicity + info.toxicityDelta);
    revealNearbyHidden(run, 6, false, cb);
    computeVisibility(run.dungeon, hero.x, hero.y, getComputedHeroStats(hero).visionRadius);
    run.floatingTexts = addFloat(run.floatingTexts, hero.x, hero.y, 'TRUESIGHT', 'purple');
    run.logs = addLog(
      run.logs,
      run.turn,
      'ALCHEMY',
      `Used ${info.name}: Traps and hidden rooms illuminated for 8 turns.`
    );
  }

  // Check Overdose Toxic Shock!
  if (hero.toxicity >= hero.toxicityThreshold) {
    const shockDmg = 7;
    hero.hp -= shockDmg;
    hero.toxicity = Math.max(50, hero.toxicity - 25);
    cb?.onSound?.('trap');
    run.floatingTexts = addFloat(
      run.floatingTexts,
      hero.x,
      hero.y,
      `OVERDOSE -${shockDmg}`,
      'crimson'
    );
    run.logs = addLog(
      run.logs,
      run.turn,
      'ALCHEMY',
      `TOXIC OVERDOSE! Toxicity exceeded ${hero.toxicityThreshold}%, dealing ${shockDmg} shock DMG!`
    );
    if (hero.hp <= 0) {
      hero.hp = 0;
      run.outcome = 'DEFEATED';
      run.causeOfDeath = `Lethal Alchemical Overdose on Floor ${run.dungeon.floorNumber}`;
      cb?.onSound?.('death');
      return run;
    }
  }

  // Monsters still step after potion turn!
  stepMonsters(run, cb);
  const bossNearby = run.dungeon.monsters.some(
    (m) => m.isBoss && Math.abs(m.x - hero.x) + Math.abs(m.y - hero.y) <= 1
  );
  maybeCheckBossTaunt(run, bossNearby, cb);
  return run;
}

function buildBetweenFloorShop(clearedFloor: number): ShopGearItem[] {
  const weapons = SHOP_WEAPONS.filter((w) => w.minFloor <= clearedFloor).slice(-2);
  const shields = SHOP_SHIELDS.filter((s) => s.minFloor <= clearedFloor).slice(-2);

  const items: ShopGearItem[] = [
    ...weapons.map((w) => ({
      id: nextId('shop_w'),
      kind: 'GEAR' as const,
      cost: w.cost,
      purchased: false,
      relic: { ...w, id: nextId('item') },
    })),
    ...shields.map((s) => ({
      id: nextId('shop_s'),
      kind: 'GEAR' as const,
      cost: s.cost,
      purchased: false,
      relic: { ...s, id: nextId('item') },
    })),
    {
      id: nextId('shop_pot_hp'),
      kind: 'POTION',
      potionKind: 'HEALTH',
      label: POTION_INFO.HEALTH.name,
      summary: POTION_INFO.HEALTH.shortDesc,
      cost: 24,
      purchased: false,
    },
    {
      id: nextId('shop_pot_purify'),
      kind: 'POTION',
      potionKind: 'ANTIDOTE',
      label: POTION_INFO.ANTIDOTE.name,
      summary: POTION_INFO.ANTIDOTE.shortDesc,
      cost: 22,
      purchased: false,
    },
  ];

  return items;
}

export function descendStairs(
  currentRun: ActiveRunState,
  _keenEyeRank: number,
  cb?: EngineCallbacks
): ActiveRunState {
  if (currentRun.outcome !== 'ACTIVE') return currentRun;
  const { hero, dungeon } = currentRun;
  if (hero.x !== dungeon.stairsPos.x || hero.y !== dungeon.stairsPos.y) {
    return currentRun;
  }

  const run = cloneRun(currentRun);
  run.floatingTexts = [];

  // On Final Floor (3), require defeating the Abyssal Overlord Warden before claiming victory
  if (dungeon.floorNumber >= FINAL_VICTORY_FLOOR) {
    const bossAlive = dungeon.monsters.some((m) => m.isBoss);
    if (bossAlive) {
      run.logs = addLog(
        run.logs,
        run.turn,
        'SYSTEM',
        'The Abyssal Overlord Warden seals the final gate! Defeat the Warden first.'
      );
      cb?.onSound?.('ui');
      return run;
    }

    run.outcome = 'VICTORY';
    cb?.onSound?.('victory');
    run.logs = addLog(
      run.logs,
      run.turn,
      'SYSTEM',
      `Victory! You conquered Floor ${FINAL_VICTORY_FLOOR} and escaped the Abyssal Vault with your full fortune!`
    );
    return run;
  }

  const nextFloorNum = dungeon.floorNumber + 1;
  run.pendingNextFloor = nextFloorNum;
  run.shopInventory = buildBetweenFloorShop(dungeon.floorNumber);
  cb?.onSound?.('stairs');
  cb?.onOpenGearShop?.();
  return run;
}

export function buyShopGearItem(
  currentRun: ActiveRunState,
  shopItemId: string,
  cb?: EngineCallbacks
): ActiveRunState {
  if (currentRun.outcome !== 'ACTIVE' || !currentRun.shopInventory) return currentRun;
  const run = cloneRun(currentRun);
  const item = run.shopInventory?.find((i) => i.id === shopItemId);
  if (!item || item.purchased || run.hero.gold < item.cost) {
    return currentRun;
  }

  run.hero.gold -= item.cost;
  item.purchased = true;
  cb?.onSound?.('gold');

  if (item.kind === 'GEAR' && item.relic) {
    const gear = item.relic;
    if (gear.slot === 'WEAPON') {
      run.hero.weapon = gear;
    } else if (gear.slot === 'SHIELD') {
      run.hero.shield = gear;
    } else {
      run.hero.charm = gear;
    }
    if (gear.maxHpBonus > 0) {
      run.hero.hp = Math.min(getComputedHeroStats(run.hero).maxHp, run.hero.hp + gear.maxHpBonus);
    }
    run.logs = addLog(
      run.logs,
      run.turn,
      'LOOT',
      `Purchased and equipped ${gear.name} (${gear.slot}) for ${item.cost}g.`
    );
  } else if (item.kind === 'POTION' && item.potionKind) {
    run.hero.potions[item.potionKind] = (run.hero.potions[item.potionKind] || 0) + 1;
    run.logs = addLog(
      run.logs,
      run.turn,
      'LOOT',
      `Purchased ${POTION_INFO[item.potionKind].name} for ${item.cost}g.`
    );
  }

  return run;
}

export function proceedToNextFloor(
  currentRun: ActiveRunState,
  keenEyeRank: number,
  cb?: EngineCallbacks
): ActiveRunState {
  if (currentRun.outcome !== 'ACTIVE') return currentRun;
  const run = cloneRun(currentRun);
  const nextFloorNum = run.pendingNextFloor || Math.min(FINAL_VICTORY_FLOOR, run.dungeon.floorNumber + 1);

  const { floor: nextFloor, spawnPos } = generateDungeonFloor(
    nextFloorNum,
    run.difficulty,
    run.hero.classId,
    keenEyeRank
  );

  run.dungeon = nextFloor;
  run.hero.x = spawnPos.x;
  run.hero.y = spawnPos.y;
  run.pendingNextFloor = null;
  run.shopInventory = undefined;
  run.maxFloorReached = Math.max(run.maxFloorReached, nextFloorNum);

  const stats = getComputedHeroStats(run.hero);
  run.hero.hp = Math.min(stats.maxHp, run.hero.hp + 6);
  run.hero.toxicity = Math.max(0, run.hero.toxicity - 15);
  run.hero.poisonTurns = 0;

  computeVisibility(nextFloor, run.hero.x, run.hero.y, stats.visionRadius);
  cb?.onSound?.('stairs');
  const theme = FLOOR_THEMES[nextFloorNum];
  run.logs = addLog(
    run.logs,
    run.turn,
    'SYSTEM',
    `Entered Floor ${nextFloorNum}${theme ? ` (${theme.name})` : ''}. (+6 HP breather, -15% Toxicity)`
  );
  maybeCheckBossTaunt(run, false, cb);
  return run;
}

export function buyShrineOffer(
  currentRun: ActiveRunState,
  offerId: string,
  cb?: EngineCallbacks
): ActiveRunState {
  if (currentRun.outcome !== 'ACTIVE') return currentRun;
  const run = cloneRun(currentRun);
  const offer = run.dungeon.shrineOffers.find((o) => o.id === offerId);
  if (!offer || offer.purchased || run.hero.gold < offer.cost) {
    return currentRun;
  }

  run.hero.gold -= offer.cost;
  offer.purchased = true;
  cb?.onSound?.('potion');

  if (offer.id === 'shrine_heal') {
    const stats = getComputedHeroStats(run.hero);
    run.hero.hp = stats.maxHp;
    run.hero.toxicity = 0;
    run.hero.poisonTurns = 0;
    run.logs = addLog(run.logs, run.turn, 'ALCHEMY', 'Shrine blessing: HP fully restored & Toxicity purged.');
  } else if (offer.id === 'shrine_blade') {
    run.hero.baseAtk += 2;
    run.logs = addLog(run.logs, run.turn, 'ALCHEMY', 'Shrine blessing: +2 Base ATK gained.');
  } else if (offer.id === 'shrine_potions') {
    run.hero.potions.HEALTH += 1;
    run.hero.potions.OVERDOSE += 1;
    run.hero.potions.REVEAL += 1;
    run.logs = addLog(run.logs, run.turn, 'LOOT', 'Shrine cache: +1 Crimson Draught, +1 Overdose Elixir, +1 Oracle Torch.');
  }

  return run;
}

export function findNextStepTowardTile(
  run: ActiveRunState,
  tx: number,
  ty: number
): { dx: number; dy: number } | null {
  const { hero, dungeon } = run;
  if (tx === hero.x && ty === hero.y) return null;

  const dist = Math.abs(tx - hero.x) + Math.abs(ty - hero.y);
  if (dist === 1) {
    return { dx: tx - hero.x, dy: ty - hero.y };
  }

  // BFS on explored walkable tiles toward (tx, ty)
  const dirs = [
    { dx: 0, dy: -1 },
    { dx: 1, dy: 0 },
    { dx: 0, dy: 1 },
    { dx: -1, dy: 0 },
  ];

  const queue: { x: number; y: number; firstDir: { dx: number; dy: number } | null }[] = [
    { x: hero.x, y: hero.y, firstDir: null },
  ];
  const visited = new Set<string>([`${hero.x},${hero.y}`]);

  while (queue.length > 0) {
    const curr = queue.shift()!;
    if (curr.x === tx && curr.y === ty) {
      return curr.firstDir;
    }

    for (const d of dirs) {
      const nx = curr.x + d.dx;
      const ny = curr.y + d.dy;
      const key = `${nx},${ny}`;
      if (nx < 0 || nx >= dungeon.width || ny < 0 || ny >= dungeon.height) continue;
      if (visited.has(key)) continue;
      if (!dungeon.explored[ny][nx]) continue;

      const tile = dungeon.tiles[ny][nx];
      const isDest = nx === tx && ny === ty;
      const walkable = isWalkableTile(tile) || (isDest && tile === 'SECRET_DOOR');
      if (!walkable) continue;

      // Avoid stepping onto revealed armed traps unless destination itself is that tile
      if (!isDest) {
        const armedTrap = dungeon.traps.some(
          (t) => t.x === nx && t.y === ny && t.revealed && !t.disarmed && !t.triggered
        );
        if (armedTrap) continue;
      }

      visited.add(key);
      queue.push({
        x: nx,
        y: ny,
        firstDir: curr.firstDir ?? d,
      });
    }
  }

  return null;
}
