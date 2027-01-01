import {
  Difficulty,
  HeroClassId,
  MonsterKind,
  PotionKind,
  RelicItem,
  TrapType,
  UpgradeId,
} from './types';

export const DUNGEON_WIDTH = 19;
export const DUNGEON_HEIGHT = 15;
export const FINAL_VICTORY_FLOOR = 3;

export const FLOOR_THEMES: Record<number, { name: string; threatNote: string }> = {
  1: {
    name: 'Upper Catacombs',
    threatNote: 'Scouting vermin and alchemical residue. Watch for concealed floor traps.',
  },
  2: {
    name: 'Alchemical Crucible',
    threatNote: 'Armored Crypt Sentinels and ranged Hex Acolytes patrol denser corridors.',
  },
  3: {
    name: 'Abyssal Core',
    threatNote: 'Peak lethal density. Defeat the Abyssal Overlord Warden to unlock the final gate.',
  },
};

export interface HeroClassConfig {
  id: HeroClassId;
  name: string;
  role: string;
  description: string;
  maxHp: number;
  atk: number;
  def: number;
  visionRadius: number;
  toxicityThreshold: number;
  startingPotions: Record<PotionKind, number>;
  passiveLabel: string;
}

export const HERO_CLASSES: Record<HeroClassId, HeroClassConfig> = {
  ALCHEMIST: {
    id: 'ALCHEMIST',
    name: 'Alchemist Blade',
    role: 'Balanced Duelist',
    description: 'Master of volatile elixirs who thrives near the Overdose Surge threshold.',
    maxHp: 38,
    atk: 7,
    def: 2,
    visionRadius: 4,
    toxicityThreshold: 100,
    startingPotions: { HEALTH: 2, OVERDOSE: 1, ANTIDOTE: 1, REVEAL: 1 },
    passiveLabel: 'Overdose Surge grants +5 ATK instead of +4',
  },
  WARDEN: {
    id: 'WARDEN',
    name: 'Obsidian Warden',
    role: 'Armored Vanguard',
    description: 'Forged in subterranean iron, built to endure traps and heavy boss strikes.',
    maxHp: 48,
    atk: 6,
    def: 4,
    visionRadius: 4,
    toxicityThreshold: 105,
    startingPotions: { HEALTH: 2, OVERDOSE: 0, ANTIDOTE: 1, REVEAL: 1 },
    passiveLabel: 'Takes 25% less damage from traps',
  },
  STALKER: {
    id: 'STALKER',
    name: 'Plague Stalker',
    role: 'Dungeon Scout',
    description: 'Sharp-eyed scavenger with wider torchlight and innate secret-door detection.',
    maxHp: 32,
    atk: 9,
    def: 1,
    visionRadius: 5,
    toxicityThreshold: 95,
    startingPotions: { HEALTH: 1, OVERDOSE: 1, ANTIDOTE: 1, REVEAL: 2 },
    passiveLabel: '+1 Vision Radius and auto-spots adjacent traps',
  },
};

export interface DifficultyConfig {
  id: Difficulty;
  name: string;
  summary: string;
  monsterScale: number;
  trapDamageBonus: number;
  scoreMultiplier: number;
  salvageRate: number;
}

export const DIFFICULTIES: Record<Difficulty, DifficultyConfig> = {
  NORMAL: {
    id: 'NORMAL',
    name: 'Standard',
    summary: 'Balanced dungeon threat with 60% gold salvaged on defeat.',
    monsterScale: 1.0,
    trapDamageBonus: 0,
    scoreMultiplier: 1.0,
    salvageRate: 0.6,
  },
  HARDCORE: {
    id: 'HARDCORE',
    name: 'Hardcore',
    summary: 'Stronger monsters and deadlier traps. 1.5x score and 75% gold salvage.',
    monsterScale: 1.25,
    trapDamageBonus: 3,
    scoreMultiplier: 1.5,
    salvageRate: 0.75,
  },
  ABYSSAL: {
    id: 'ABYSSAL',
    name: 'Abyssal',
    summary: 'Brutal encounters for veterans. 2x score and 90% gold salvage.',
    monsterScale: 1.5,
    trapDamageBonus: 6,
    scoreMultiplier: 2.0,
    salvageRate: 0.9,
  },
};

export interface PotionConfig {
  kind: PotionKind;
  name: string;
  hotkey: string;
  shortDesc: string;
  toxicityDelta: number;
  accentHex: string;
}

export const POTION_INFO: Record<PotionKind, PotionConfig> = {
  HEALTH: {
    kind: 'HEALTH',
    name: 'Crimson Draught',
    hotkey: '1',
    shortDesc: 'Restore +15 HP (+25% Toxicity)',
    toxicityDelta: 25,
    accentHex: '#ef4444',
  },
  OVERDOSE: {
    kind: 'OVERDOSE',
    name: 'Overdose Elixir',
    hotkey: '2',
    shortDesc: '+6 ATK for 6 turns (+35% Toxicity)',
    toxicityDelta: 35,
    accentHex: '#f59e0b',
  },
  ANTIDOTE: {
    kind: 'ANTIDOTE',
    name: 'Purifier Vial',
    hotkey: '3',
    shortDesc: '-45% Toxicity, cure Poison, +5 HP',
    toxicityDelta: -45,
    accentHex: '#10b981',
  },
  REVEAL: {
    kind: 'REVEAL',
    name: 'Oracle Torch',
    hotkey: '4',
    shortDesc: 'Reveal traps & hidden doors for 8 turns (+10% Tox)',
    toxicityDelta: 10,
    accentHex: '#8b5cf6',
  },
};

export interface UpgradeConfig {
  id: UpgradeId;
  name: string;
  description: string;
  maxRank: number;
  baseCost: number;
  costStep: number;
}

export const VAULT_UPGRADES: UpgradeConfig[] = [
  {
    id: 'VITALITY',
    name: 'Reinforced Leathers',
    description: 'Gain +4 Starting Max HP per rank across all hero classes.',
    maxRank: 5,
    baseCost: 60,
    costStep: 55,
  },
  {
    id: 'EDGE',
    name: 'Tempered Blade',
    description: 'Gain +1 Starting ATK per rank for sharper melee strikes.',
    maxRank: 4,
    baseCost: 90,
    costStep: 80,
  },
  {
    id: 'TOLERANCE',
    name: 'Alchemical Tolerance',
    description: 'Raise Overdose Toxic Shock threshold by +15% per rank.',
    maxRank: 3,
    baseCost: 85,
    costStep: 75,
  },
  {
    id: 'KEEN_EYE',
    name: 'Sixth Sense',
    description: 'Automatically spot concealed traps and secret doors within 1 tile at rank 1, 2 tiles at rank 2.',
    maxRank: 2,
    baseCost: 110,
    costStep: 140,
  },
  {
    id: 'BANDOLIER',
    name: 'Alchemist Bandolier',
    description: 'Begin every run with +1 Crimson Draught and +1 Purifier Vial at rank 2.',
    maxRank: 2,
    baseCost: 100,
    costStep: 130,
  },
];

export interface MonsterCodexEntry {
  kind: MonsterKind;
  name: string;
  tier: string;
  baseHp: number;
  baseAtk: number;
  baseDef: number;
  behavior: string;
  lore: string;
}

export const MONSTER_CODEX: Record<MonsterKind, MonsterCodexEntry> = {
  RAT: {
    kind: 'RAT',
    name: 'Gloom Rat',
    tier: 'Swarm',
    baseHp: 11,
    baseAtk: 4,
    baseDef: 0,
    behavior: 'Relentless melee pursuer. Fast to awaken when torchlight grazes it.',
    lore: 'Mutated cellar vermin that sip spilled elixir runoff along obsidian cracks.',
  },
  SLIME: {
    kind: 'SLIME',
    name: 'Plague Slime',
    tier: 'Alchemical',
    baseHp: 18,
    baseAtk: 5,
    baseDef: 1,
    behavior: 'Its caustic strikes can inflict 2 turns of Poison damage.',
    lore: 'Sentient residue born from failed immortality tinctures in the lower vaults.',
  },
  SKELETON: {
    kind: 'SKELETON',
    name: 'Crypt Sentinel',
    tier: 'Undead Guard',
    baseHp: 24,
    baseAtk: 7,
    baseDef: 2,
    behavior: 'Armored stalker that guards main corridors and stair approaches.',
    lore: 'Former vault custodians bound by amber seal-runes long after their flesh decayed.',
  },
  CULTIST: {
    kind: 'CULTIST',
    name: 'Hex Acolyte',
    tier: 'Arcane Ranged',
    baseHp: 19,
    baseAtk: 8,
    baseDef: 1,
    behavior: 'Fires arcane bolts from 2–3 tiles away when line-of-sight is clear.',
    lore: 'Obsessed scholars who drink raw Overdose concentrate to channel violet fire.',
  },
  WARDEN: {
    kind: 'WARDEN',
    name: 'Obsidian Warden',
    tier: 'Floor Boss',
    baseHp: 58,
    baseAtk: 11,
    baseDef: 3,
    behavior: 'Final Boss guarding the Abyssal Core on Floor 3. Drops guaranteed Relics.',
    lore: 'Ancient skeletal colossus armored in rune-cracked basalt, sworn to seal the descent.',
  },
};

export const TRAP_CODEX: Record<TrapType, { name: string; damage: string; effect: string }> = {
  SPIKES: {
    name: 'Obsidian Spike Plate',
    damage: '7–11 DMG',
    effect: 'Springs razor stone spikes from floor seams on contact.',
  },
  POISON_VENT: {
    name: 'Alchemical Gas Vent',
    damage: '4 DMG + 3 turns Poison',
    effect: 'Ruptures toxic emerald vapor, dealing damage over time and raising +15% Toxicity.',
  },
  ARCANE_SNARE: {
    name: 'Violet Stasis Rune',
    damage: '5 DMG + 1 turn Snare',
    effect: 'Immobilizes the hero for 1 turn while nearby monsters close in.',
  },
};

export const RELIC_POOL: Omit<RelicItem, 'id'>[] = [
  {
    name: 'Amber-Etched Dirk',
    slot: 'WEAPON',
    atkBonus: 2,
    defBonus: 0,
    maxHpBonus: 0,
    visionBonus: 0,
    description: 'A balanced blade inlaid with warm sunstone runes.',
    rarity: 'COMMON',
  },
  {
    name: 'Venomglass Sabre',
    slot: 'WEAPON',
    atkBonus: 4,
    defBonus: 0,
    maxHpBonus: 0,
    visionBonus: 0,
    description: 'Hollowed steel carrying stabilized emerald toxin along its edge.',
    rarity: 'RARE',
  },
  {
    name: 'Warden Cleaver',
    slot: 'WEAPON',
    atkBonus: 6,
    defBonus: 1,
    maxHpBonus: 4,
    visionBonus: 0,
    description: 'Heavy obsidian executioner axe pried from the Vault Warden.',
    rarity: 'LEGENDARY',
  },
  {
    name: 'Ironseal Talisman',
    slot: 'CHARM',
    atkBonus: 0,
    defBonus: 2,
    maxHpBonus: 6,
    visionBonus: 0,
    description: 'Etched basalt ward that blunts skeletal blows.',
    rarity: 'COMMON',
  },
  {
    name: 'Lantern of Echoes',
    slot: 'CHARM',
    atkBonus: 1,
    defBonus: 1,
    maxHpBonus: 0,
    visionBonus: 1,
    description: 'Casts amber-violet light through subterranean fog.',
    rarity: 'RARE',
  },
  {
    name: 'Heart of Overdose',
    slot: 'CHARM',
    atkBonus: 3,
    defBonus: 2,
    maxHpBonus: 12,
    visionBonus: 1,
    description: 'Living alchemical core pulsing with relentless battle clarity.',
    rarity: 'LEGENDARY',
  },
];

export const SHOP_WEAPONS: (Omit<RelicItem, 'id'> & { cost: number; minFloor: number })[] = [
  {
    name: 'Obsidian Shortsword',
    slot: 'WEAPON',
    atkBonus: 2,
    defBonus: 0,
    maxHpBonus: 0,
    visionBonus: 0,
    description: 'Chipped volcanic glass edge honed for close-quarters vault delves.',
    rarity: 'COMMON',
    cost: 40,
    minFloor: 1,
  },
  {
    name: 'Alchemist Fang',
    slot: 'WEAPON',
    atkBonus: 4,
    defBonus: 0,
    maxHpBonus: 4,
    visionBonus: 0,
    description: 'Etched twin-channel blade that amplifies combat vitality.',
    rarity: 'RARE',
    cost: 75,
    minFloor: 1,
  },
  {
    name: 'Runed Halberd',
    slot: 'WEAPON',
    atkBonus: 5,
    defBonus: 1,
    maxHpBonus: 0,
    visionBonus: 0,
    description: 'Heavy vault polearm balancing brutal reach with parry steel.',
    rarity: 'RARE',
    cost: 95,
    minFloor: 2,
  },
  {
    name: 'Crimson Executioner',
    slot: 'WEAPON',
    atkBonus: 7,
    defBonus: 1,
    maxHpBonus: 6,
    visionBonus: 0,
    description: 'Forged to cleave the Abyssal Overlord Warden in the Core.',
    rarity: 'LEGENDARY',
    cost: 140,
    minFloor: 2,
  },
];

export const SHOP_SHIELDS: (Omit<RelicItem, 'id'> & { cost: number; minFloor: number })[] = [
  {
    name: 'Iron Rivet Buckler',
    slot: 'SHIELD',
    atkBonus: 0,
    defBonus: 2,
    maxHpBonus: 4,
    visionBonus: 0,
    description: 'Compact iron guard that deflects claws and skeletal blades.',
    rarity: 'COMMON',
    cost: 35,
    minFloor: 1,
  },
  {
    name: 'Basalt Kite Shield',
    slot: 'SHIELD',
    atkBonus: 0,
    defBonus: 3,
    maxHpBonus: 8,
    visionBonus: 0,
    description: 'Carved subterranean slab reinforced with brass bands.',
    rarity: 'RARE',
    cost: 70,
    minFloor: 1,
  },
  {
    name: 'Venomward Aegis',
    slot: 'SHIELD',
    atkBonus: 1,
    defBonus: 4,
    maxHpBonus: 10,
    visionBonus: 0,
    description: 'Emerald-glazed barrier that turns hex bolts and fuels counterstrikes.',
    rarity: 'RARE',
    cost: 100,
    minFloor: 2,
  },
  {
    name: 'Obsidian Bulwark',
    slot: 'SHIELD',
    atkBonus: 1,
    defBonus: 6,
    maxHpBonus: 14,
    visionBonus: 0,
    description: 'Fortress-grade relic shield forged for the Abyssal Core.',
    rarity: 'LEGENDARY',
    cost: 145,
    minFloor: 2,
  },
];
