import {
  DIFFICULTIES,
  DUNGEON_HEIGHT,
  DUNGEON_WIDTH,
  FINAL_VICTORY_FLOOR,
  MONSTER_CODEX,
  RELIC_POOL,
} from './constants';
import {
  Difficulty,
  DungeonFloor,
  GoldPile,
  HeroClassId,
  MonsterEntity,
  MonsterKind,
  PotionKind,
  PotionPickup,
  RelicPickup,
  ShrineOffer,
  TileType,
  TrapEntity,
  TrapType,
} from './types';

interface Room {
  x: number;
  y: number;
  w: number;
  h: number;
  cx: number;
  cy: number;
}

let uidCounter = 1;
export function nextId(prefix: string): string {
  uidCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${uidCounter}`;
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function isWalkableTile(tile: TileType): boolean {
  return (
    tile === 'FLOOR' ||
    tile === 'CORRIDOR' ||
    tile === 'SECRET_FLOOR' ||
    tile === 'STAIRS_DOWN' ||
    tile === 'SHRINE'
  );
}

export function blocksSight(tile: TileType): boolean {
  return tile === 'WALL' || tile === 'VOID' || tile === 'SECRET_DOOR';
}

export function generateDungeonFloor(
  floorNumber: number,
  difficulty: Difficulty,
  heroClass: HeroClassId,
  keenEyeRank: number
): { floor: DungeonFloor; spawnPos: { x: number; y: number } } {
  const width = DUNGEON_WIDTH;
  const height = DUNGEON_HEIGHT;

  const tiles: TileType[][] = Array.from({ length: height }, () =>
    Array.from({ length: width }, () => 'VOID' as TileType)
  );
  const explored: boolean[][] = Array.from({ length: height }, () =>
    Array.from({ length: width }, () => false)
  );
  const visible: boolean[][] = Array.from({ length: height }, () =>
    Array.from({ length: width }, () => false)
  );

  // Carve 5-7 non-overlapping rooms
  const rooms: Room[] = [];
  const targetRooms = randInt(5, 7);

  for (let attempt = 0; attempt < 90 && rooms.length < targetRooms; attempt++) {
    const w = randInt(3, 5);
    const h = randInt(3, 4);
    const x = randInt(1, width - w - 2);
    const y = randInt(1, height - h - 2);

    const overlaps = rooms.some(
      (r) => x < r.x + r.w + 2 && x + w + 2 > r.x && y < r.y + r.h + 2 && y + h + 2 > r.y
    );
    if (overlaps) continue;

    for (let ry = y; ry < y + h; ry++) {
      for (let rx = x; rx < x + w; rx++) {
        tiles[ry][rx] = 'FLOOR';
      }
    }

    rooms.push({
      x,
      y,
      w,
      h,
      cx: Math.floor(x + w / 2),
      cy: Math.floor(y + h / 2),
    });
  }

  // Fallback rooms if RNG got unlucky
  if (rooms.length < 3) {
    const fallback: Room[] = [
      { x: 2, y: 2, w: 4, h: 3, cx: 4, cy: 3 },
      { x: 8, y: 6, w: 4, h: 3, cx: 10, cy: 7 },
      { x: 13, y: 10, w: 4, h: 3, cx: 15, cy: 11 },
    ];
    for (const r of fallback) {
      for (let ry = r.y; ry < r.y + r.h; ry++) {
        for (let rx = r.x; rx < r.x + r.w; rx++) {
          tiles[ry][rx] = 'FLOOR';
        }
      }
      rooms.push(r);
    }
  }

  // Sort rooms left-to-right and connect sequentially with L-shaped corridors
  rooms.sort((a, b) => a.cx - b.cx);
  for (let i = 1; i < rooms.length; i++) {
    const prev = rooms[i - 1];
    const curr = rooms[i];
    let cx = prev.cx;
    let cy = prev.cy;

    const horizFirst = Math.random() < 0.5;
    if (horizFirst) {
      while (cx !== curr.cx) {
        if (tiles[cy][cx] === 'VOID') tiles[cy][cx] = 'CORRIDOR';
        cx += cx < curr.cx ? 1 : -1;
      }
      while (cy !== curr.cy) {
        if (tiles[cy][cx] === 'VOID') tiles[cy][cx] = 'CORRIDOR';
        cy += cy < curr.cy ? 1 : -1;
      }
    } else {
      while (cy !== curr.cy) {
        if (tiles[cy][cx] === 'VOID') tiles[cy][cx] = 'CORRIDOR';
        cy += cy < curr.cy ? 1 : -1;
      }
      while (cx !== curr.cx) {
        if (tiles[cy][cx] === 'VOID') tiles[cy][cx] = 'CORRIDOR';
        cx += cx < curr.cx ? 1 : -1;
      }
    }
    if (tiles[cy][cx] === 'VOID') tiles[cy][cx] = 'CORRIDOR';
  }

  // Extra loop connection for tactical flanking
  if (rooms.length >= 4) {
    const a = rooms[0];
    const b = rooms[rooms.length - 1];
    let cx = a.cx;
    let cy = a.cy;
    while (cy !== b.cy) {
      if (tiles[cy][cx] === 'VOID') tiles[cy][cx] = 'CORRIDOR';
      cy += cy < b.cy ? 1 : -1;
    }
    while (cx !== b.cx) {
      if (tiles[cy][cx] === 'VOID') tiles[cy][cx] = 'CORRIDOR';
      cx += cx < b.cx ? 1 : -1;
    }
  }

  // Wrap all walkable tiles with WALL tiles
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (tiles[y][x] !== 'VOID') continue;
      let adjacentFloor = false;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const ny = y + dy;
          const nx = x + dx;
          if (ny >= 0 && ny < height && nx >= 0 && nx < width) {
            if (isWalkableTile(tiles[ny][nx])) {
              adjacentFloor = true;
            }
          }
        }
      }
      if (adjacentFloor) {
        tiles[y][x] = 'WALL';
      }
    }
  }

  // Spawn hero in first room, stairs in last room
  const startRoom = rooms[0];
  const endRoom = rooms[rooms.length - 1];
  const spawnPos = { x: startRoom.cx, y: startRoom.cy };
  const stairsPos = { x: endRoom.cx, y: endRoom.cy };
  tiles[stairsPos.y][stairsPos.x] = 'STAIRS_DOWN';

  // Carve 1-2 Hidden Rooms behind SECRET_DOOR walls
  const secretRoomsTiles: { x: number; y: number }[][] = [];
  const dirs = [
    { dx: 1, dy: 0 },
    { dx: -1, dy: 0 },
    { dx: 0, dy: 1 },
    { dx: 0, dy: -1 },
  ];

  // Collect candidate wall tiles that separate a walkable tile from VOID space
  const candidates: { wx: number; wy: number; dx: number; dy: number }[] = [];
  for (let y = 2; y < height - 2; y++) {
    for (let x = 2; x < width - 2; x++) {
      if (tiles[y][x] !== 'WALL') continue;
      for (const d of dirs) {
        const backX = x - d.dx;
        const backY = y - d.dy;
        const fwdX = x + d.dx;
        const fwdY = y + d.dy;
        const fwd2X = x + d.dx * 2;
        const fwd2Y = y + d.dy * 2;
        if (
          fwd2X > 0 &&
          fwd2X < width - 1 &&
          fwd2Y > 0 &&
          fwd2Y < height - 1 &&
          isWalkableTile(tiles[backY][backX]) &&
          tiles[fwdY][fwdX] === 'VOID' &&
          tiles[fwd2Y][fwd2X] === 'VOID'
        ) {
          candidates.push({ wx: x, wy: y, dx: d.dx, dy: d.dy });
        }
      }
    }
  }

  const desiredSecrets = randInt(1, 2);
  for (let s = 0; s < desiredSecrets && candidates.length > 0; s++) {
    const idx = randInt(0, candidates.length - 1);
    const cand = candidates.splice(idx, 1)[0];

    // Try carving a 2x2 or 3x2 secret chamber beyond (wx + dx, wy + dy)
    const chamberTiles: { x: number; y: number }[] = [];
    const originX = cand.wx + cand.dx;
    const originY = cand.wy + cand.dy;

    const offsets =
      cand.dx !== 0
        ? [
            { ox: 0, oy: 0 },
            { ox: cand.dx, oy: 0 },
            { ox: 0, oy: 1 },
            { ox: cand.dx, oy: 1 },
          ]
        : [
            { ox: 0, oy: 0 },
            { ox: 0, oy: cand.dy },
            { ox: 1, oy: 0 },
            { ox: 1, oy: cand.dy },
          ];

    const validChamber = offsets.every(({ ox, oy }) => {
      const tx = originX + ox;
      const ty = originY + oy;
      if (tx <= 0 || tx >= width - 1 || ty <= 0 || ty >= height - 1) return false;
      return tiles[ty][tx] === 'VOID';
    });

    if (!validChamber) continue;

    tiles[cand.wy][cand.wx] = 'SECRET_DOOR';
    for (const { ox, oy } of offsets) {
      const tx = originX + ox;
      const ty = originY + oy;
      tiles[ty][tx] = 'SECRET_FLOOR';
      chamberTiles.push({ x: tx, y: ty });
    }

    // Wrap secret chamber with walls
    for (const ct of chamberTiles) {
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const ny = ct.y + dy;
          const nx = ct.x + dx;
          if (ny >= 0 && ny < height && nx >= 0 && nx < width && tiles[ny][nx] === 'VOID') {
            tiles[ny][nx] = 'WALL';
          }
        }
      }
    }

    secretRoomsTiles.push(chamberTiles);
  }

  // Optional Alchemical Shrine on even floors or floor 1 (if rooms >= 4)
  const shrineOffers: ShrineOffer[] = [];
  if (floorNumber % 2 === 0 && rooms.length >= 3) {
    const midRoom = rooms[Math.floor(rooms.length / 2)];
    if (
      (midRoom.cx !== spawnPos.x || midRoom.cy !== spawnPos.y) &&
      (midRoom.cx !== stairsPos.x || midRoom.cy !== stairsPos.y)
    ) {
      tiles[midRoom.cy][midRoom.cx] = 'SHRINE';
      shrineOffers.push(
        {
          id: 'shrine_heal',
          label: 'Crimson Infusion',
          effectText: 'Restore 100% HP and reset Toxicity to 0%',
          cost: 35 + floorNumber * 5,
          purchased: false,
        },
        {
          id: 'shrine_blade',
          label: 'Runic Honing',
          effectText: 'Permanently gain +2 ATK for this run',
          cost: 55 + floorNumber * 8,
          purchased: false,
        },
        {
          id: 'shrine_potions',
          label: 'Alchemist Pack',
          effectText: '+1 Crimson Draught, +1 Overdose Elixir, +1 Oracle Torch',
          cost: 45 + floorNumber * 6,
          purchased: false,
        }
      );
    }
  }

  // Helper to collect free walkable tiles avoiding spawn/stairs/shrine
  const occupied = new Set<string>([
    `${spawnPos.x},${spawnPos.y}`,
    `${stairsPos.x},${stairsPos.y}`,
  ]);

  const freeMainTiles: { x: number; y: number }[] = [];
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const t = tiles[y][x];
      if ((t === 'FLOOR' || t === 'CORRIDOR') && !occupied.has(`${x},${y}`)) {
        freeMainTiles.push({ x, y });
      }
    }
  }

  // Shuffle freeMainTiles
  for (let i = freeMainTiles.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [freeMainTiles[i], freeMainTiles[j]] = [freeMainTiles[j], freeMainTiles[i]];
  }

  const takeFreeTile = (minDistFromSpawn = 0): { x: number; y: number } | null => {
    const idx = freeMainTiles.findIndex((p) => {
      const dist = Math.abs(p.x - spawnPos.x) + Math.abs(p.y - spawnPos.y);
      return dist >= minDistFromSpawn && !occupied.has(`${p.x},${p.y}`);
    });
    if (idx === -1) return null;
    const picked = freeMainTiles.splice(idx, 1)[0];
    occupied.add(`${picked.x},${picked.y}`);
    return picked;
  };

  // Populate Secret Rooms with rich gold, potions, or relics
  const goldPiles: GoldPile[] = [];
  const potions: PotionPickup[] = [];
  const relics: RelicPickup[] = [];

  for (const chamber of secretRoomsTiles) {
    if (chamber.length === 0) continue;
    const spot1 = chamber[0];
    goldPiles.push({
      id: nextId('gold'),
      x: spot1.x,
      y: spot1.y,
      amount: randInt(35, 65) + floorNumber * 10,
      isSecretCache: true,
    });
    occupied.add(`${spot1.x},${spot1.y}`);

    if (chamber.length >= 2) {
      const spot2 = chamber[1];
      if (Math.random() < 0.65) {
        const pool =
          floorNumber >= 2
            ? RELIC_POOL
            : RELIC_POOL.filter((r) => r.rarity !== 'LEGENDARY');
        const pickedRelic = pickRandom(pool);
        relics.push({
          id: nextId('relic'),
          x: spot2.x,
          y: spot2.y,
          relic: { ...pickedRelic, id: nextId('item') },
        });
      } else {
        potions.push({
          id: nextId('pot'),
          x: spot2.x,
          y: spot2.y,
          kind: pickRandom<PotionKind>(['HEALTH', 'OVERDOSE', 'ANTIDOTE', 'REVEAL']),
        });
      }
      occupied.add(`${spot2.x},${spot2.y}`);
    }
  }

  // Place normal Gold Piles
  const goldCount = randInt(4, 6);
  for (let i = 0; i < goldCount; i++) {
    const pos = takeFreeTile(2);
    if (!pos) break;
    goldPiles.push({
      id: nextId('gold'),
      x: pos.x,
      y: pos.y,
      amount: randInt(14, 26) + floorNumber * 6,
    });
  }

  // Place Potions
  const potionCount = randInt(2, 3);
  const potionKinds: PotionKind[] = ['HEALTH', 'OVERDOSE', 'ANTIDOTE', 'REVEAL'];
  for (let i = 0; i < potionCount; i++) {
    const pos = takeFreeTile(2);
    if (!pos) break;
    potions.push({
      id: nextId('pot'),
      x: pos.x,
      y: pos.y,
      kind: pickRandom(potionKinds),
    });
  }

  // Place Traps (never right next to spawn)
  const traps: TrapEntity[] = [];
  const trapTypes: TrapType[] = ['SPIKES', 'POISON_VENT', 'ARCANE_SNARE'];
  const trapCount = Math.min(7, 2 + Math.floor(floorNumber * 1.4));
  for (let i = 0; i < trapCount; i++) {
    const pos = takeFreeTile(3);
    if (!pos) break;
    const dist = Math.abs(pos.x - spawnPos.x) + Math.abs(pos.y - spawnPos.y);
    const autoSpotted =
      (heroClass === 'STALKER' && dist <= 1) || (keenEyeRank > 0 && dist <= keenEyeRank);
    traps.push({
      id: nextId('trap'),
      x: pos.x,
      y: pos.y,
      type: pickRandom(trapTypes),
      revealed: autoSpotted,
      disarmed: false,
      triggered: false,
    });
  }

  // Place Monsters (step after each hero turn) — 3 progressively harder floors
  const monsters: MonsterEntity[] = [];
  const diffConfig = DIFFICULTIES[difficulty];
  const monsterPool: MonsterKind[] =
    floorNumber === 1
      ? ['RAT', 'RAT', 'SLIME', 'SKELETON']
      : floorNumber === 2
        ? ['SLIME', 'SKELETON', 'CULTIST']
        : ['SKELETON', 'CULTIST', 'SLIME'];

  const monsterCount = floorNumber === 1 ? 4 : floorNumber === 2 ? 6 : 7;
  const floorScale = 1 + (floorNumber - 1) * 0.32;
  const atkScale = 1 + (floorNumber - 1) * 0.22;

  for (let i = 0; i < monsterCount; i++) {
    const pos = takeFreeTile(3);
    if (!pos) break;
    const kind = pickRandom(monsterPool);
    const base = MONSTER_CODEX[kind];
    const maxHp = Math.round(base.baseHp * floorScale * diffConfig.monsterScale);
    monsters.push({
      id: nextId('mob'),
      kind,
      name: base.name,
      x: pos.x,
      y: pos.y,
      hp: maxHp,
      maxHp,
      atk: Math.round(base.baseAtk * atkScale * diffConfig.monsterScale),
      def: base.baseDef + (floorNumber >= 3 ? 1 : 0),
      goldDrop: randInt(10, 18) + floorNumber * 5,
      awake: false,
      isBoss: false,
      cooldown: 0,
    });
  }

  // Spawn Floor Boss (Obsidian Warden) on Floor 3, 6, 9, and Final Floor 10 near stairs
  if (floorNumber % 3 === 0 || floorNumber === FINAL_VICTORY_FLOOR) {
    // Pick nearest free tile to stairs
    let bossPos: { x: number; y: number } | null = null;
    for (let radius = 1; radius <= 4 && !bossPos; radius++) {
      for (let dy = -radius; dy <= radius && !bossPos; dy++) {
        for (let dx = -radius; dx <= radius && !bossPos; dx++) {
          const tx = stairsPos.x + dx;
          const ty = stairsPos.y + dy;
          if (
            tx > 0 &&
            tx < width - 1 &&
            ty > 0 &&
            ty < height - 1 &&
            isWalkableTile(tiles[ty][tx]) &&
            !occupied.has(`${tx},${ty}`)
          ) {
            bossPos = { x: tx, y: ty };
          }
        }
      }
    }
    if (bossPos) {
      occupied.add(`${bossPos.x},${bossPos.y}`);
      const base = MONSTER_CODEX.WARDEN;
      const scale = (1 + (floorNumber - 1) * 0.15) * diffConfig.monsterScale;
      const bossHp = Math.round(base.baseHp * scale);
      monsters.push({
        id: nextId('boss'),
        kind: 'WARDEN',
        name:
          floorNumber === FINAL_VICTORY_FLOOR
            ? 'Abyssal Overlord Warden'
            : `Floor ${floorNumber} Obsidian Warden`,
        x: bossPos.x,
        y: bossPos.y,
        hp: bossHp,
        maxHp: bossHp,
        atk: Math.round(base.baseAtk * (1 + (floorNumber - 1) * 0.1) * diffConfig.monsterScale),
        def: base.baseDef + Math.floor(floorNumber / 3),
        goldDrop: 75 + floorNumber * 15,
        awake: false,
        isBoss: true,
        cooldown: 0,
      });
    }
  }

  return {
    floor: {
      floorNumber,
      width,
      height,
      tiles,
      explored,
      visible,
      secretRoomsCount: secretRoomsTiles.length,
      traps,
      goldPiles,
      potions,
      relics,
      monsters,
      shrineOffers,
      stairsPos,
    },
    spawnPos,
  };
}

export function hasLineOfSight(
  tiles: TileType[][],
  x0: number,
  y0: number,
  x1: number,
  y1: number
): boolean {
  let cx = x0;
  let cy = y0;
  const dx = Math.abs(x1 - x0);
  const dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx - dy;

  while (cx !== x1 || cy !== y1) {
    if (!(cx === x0 && cy === y0) && blocksSight(tiles[cy][cx])) {
      return false;
    }
    const e2 = 2 * err;
    if (e2 > -dy) {
      err -= dy;
      cx += sx;
    }
    if (e2 < dx) {
      err += dx;
      cy += sy;
    }
  }
  return true;
}

export function computeVisibility(floor: DungeonFloor, heroX: number, heroY: number, radius: number): void {
  for (let y = 0; y < floor.height; y++) {
    for (let x = 0; x < floor.width; x++) {
      floor.visible[y][x] = false;
    }
  }

  for (let y = Math.max(0, heroY - radius); y <= Math.min(floor.height - 1, heroY + radius); y++) {
    for (let x = Math.max(0, heroX - radius); x <= Math.min(floor.width - 1, heroX + radius); x++) {
      const dist = Math.hypot(x - heroX, y - heroY);
      if (dist <= radius + 0.45 && hasLineOfSight(floor.tiles, heroX, heroY, x, y)) {
        floor.visible[y][x] = true;
        floor.explored[y][x] = true;
      }
    }
  }
}
