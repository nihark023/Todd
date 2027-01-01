export type ScreenView = 'TITLE' | 'PLAYING' | 'VAULT' | 'CODEX' | 'RECORDS';

export type OverlayState = 'NONE' | 'PAUSED' | 'SHRINE' | 'GEAR_SHOP' | 'VICTORY' | 'GAME_OVER';

export type Difficulty = 'NORMAL' | 'HARDCORE' | 'ABYSSAL';

export type HeroClassId = 'ALCHEMIST' | 'WARDEN' | 'STALKER';

export type TileType =
  | 'VOID'
  | 'WALL'
  | 'FLOOR'
  | 'CORRIDOR'
  | 'SECRET_DOOR'
  | 'SECRET_FLOOR'
  | 'STAIRS_DOWN'
  | 'SHRINE';

export type TrapType = 'SPIKES' | 'POISON_VENT' | 'ARCANE_SNARE';

export type MonsterKind = 'RAT' | 'SLIME' | 'SKELETON' | 'CULTIST' | 'WARDEN';

export type PotionKind = 'HEALTH' | 'OVERDOSE' | 'ANTIDOTE' | 'REVEAL';

export interface TrapEntity {
  id: string;
  x: number;
  y: number;
  type: TrapType;
  revealed: boolean;
  disarmed: boolean;
  triggered: boolean;
}

export interface GoldPile {
  id: string;
  x: number;
  y: number;
  amount: number;
  isSecretCache?: boolean;
}

export interface PotionPickup {
  id: string;
  x: number;
  y: number;
  kind: PotionKind;
}

export interface RelicItem {
  id: string;
  name: string;
  slot: 'WEAPON' | 'SHIELD' | 'CHARM';
  atkBonus: number;
  defBonus: number;
  maxHpBonus: number;
  visionBonus: number;
  description: string;
  rarity: 'COMMON' | 'RARE' | 'LEGENDARY';
}

export interface ShopGearItem {
  id: string;
  kind: 'GEAR' | 'POTION';
  cost: number;
  purchased: boolean;
  relic?: RelicItem;
  potionKind?: PotionKind;
  label?: string;
  summary?: string;
}

export interface RelicPickup {
  id: string;
  x: number;
  y: number;
  relic: RelicItem;
}

export interface MonsterEntity {
  id: string;
  kind: MonsterKind;
  name: string;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  atk: number;
  def: number;
  goldDrop: number;
  awake: boolean;
  isBoss: boolean;
  cooldown: number;
}

export interface LogEntry {
  id: string;
  turn: number;
  category: 'COMBAT' | 'LOOT' | 'TRAP' | 'SECRET' | 'ALCHEMY' | 'BOSS' | 'SYSTEM';
  message: string;
}

export interface FloatingText {
  id: string;
  x: number;
  y: number;
  text: string;
  tone: 'amber' | 'emerald' | 'crimson' | 'purple' | 'neutral';
}

export interface ShrineOffer {
  id: string;
  label: string;
  effectText: string;
  cost: number;
  purchased: boolean;
}

export interface HeroState {
  classId: HeroClassId;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  baseAtk: number;
  baseDef: number;
  toxicity: number;
  toxicityThreshold: number;
  surgeTurns: number;
  revealTurns: number;
  poisonTurns: number;
  snaredTurns: number;
  visionRadius: number;
  gold: number;
  potions: Record<PotionKind, number>;
  weapon: RelicItem | null;
  shield?: RelicItem | null;
  charm: RelicItem | null;
}

export interface DungeonFloor {
  floorNumber: number;
  width: number;
  height: number;
  tiles: TileType[][];
  explored: boolean[][];
  visible: boolean[][];
  secretRoomsCount: number;
  traps: TrapEntity[];
  goldPiles: GoldPile[];
  potions: PotionPickup[];
  relics: RelicPickup[];
  monsters: MonsterEntity[];
  shrineOffers: ShrineOffer[];
  stairsPos: { x: number; y: number };
}

export interface ActiveRunState {
  runId: string;
  startedAt: number;
  difficulty: Difficulty;
  turn: number;
  kills: number;
  secretsFound: number;
  trapsDisarmed: number;
  potionsDrunk: number;
  goldCollected: number;
  maxFloorReached: number;
  outcome: 'ACTIVE' | 'VICTORY' | 'DEFEATED';
  causeOfDeath?: string;
  hero: HeroState;
  dungeon: DungeonFloor;
  logs: LogEntry[];
  floatingTexts: FloatingText[];
  pendingNextFloor?: number | null;
  shopInventory?: ShopGearItem[];
  bossTaunt?: {
    bossName: string;
    text: string;
    turn: number;
    loading?: boolean;
    error?: string;
  } | null;
  lastBossTauntTurn?: number;
  droppedBossWeaponName?: string | null;
}

export type UpgradeId = 'VITALITY' | 'EDGE' | 'TOLERANCE' | 'KEEN_EYE' | 'BANDOLIER';

export interface RunRecord {
  id: string;
  timestamp: number;
  classId: HeroClassId;
  difficulty: Difficulty;
  floorReached: number;
  turns: number;
  kills: number;
  secretsFound: number;
  goldCollected: number;
  goldSalvaged: number;
  outcome: 'VICTORY' | 'DEFEATED';
  causeOfDeath?: string;
  score: number;
}

export interface MetaSaveData {
  vaultGold: number;
  upgrades: Record<UpgradeId, number>;
  bestiaryKills: Record<MonsterKind, number>;
  trapsEncountered: Record<TrapType, number>;
  secretsTotal: number;
  runsCompleted: number;
  bestScore: number;
  deepestFloor: number;
  soundEnabled: boolean;
  runHistory: RunRecord[];
  highScores?: RunRecord[];
  activeRun: ActiveRunState | null;
}
