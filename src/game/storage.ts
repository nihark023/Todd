import { ActiveRunState, MetaSaveData, RunRecord } from './types';

const STORAGE_KEY = 'totally_overdose_save_v1';

export function getDefaultMetaSave(): MetaSaveData {
  return {
    vaultGold: 40,
    upgrades: {
      VITALITY: 0,
      EDGE: 0,
      TOLERANCE: 0,
      KEEN_EYE: 0,
      BANDOLIER: 0,
    },
    bestiaryKills: {
      RAT: 0,
      SLIME: 0,
      SKELETON: 0,
      CULTIST: 0,
      WARDEN: 0,
    },
    trapsEncountered: {
      SPIKES: 0,
      POISON_VENT: 0,
      ARCANE_SNARE: 0,
    },
    secretsTotal: 0,
    runsCompleted: 0,
    bestScore: 0,
    deepestFloor: 0,
    soundEnabled: true,
    runHistory: [],
    highScores: [],
    activeRun: null,
  };
}

export function sortHighScores(records: RunRecord[]): RunRecord[] {
  const seen = new Set<string>();
  return [...records]
    .filter((r) => {
      if (seen.has(r.id)) return false;
      seen.add(r.id);
      return true;
    })
    .sort((a, b) => b.score - a.score || b.floorReached - a.floorReached || b.timestamp - a.timestamp)
    .slice(0, 10);
}

export function loadMetaSave(): MetaSaveData {
  if (typeof window === 'undefined') return getDefaultMetaSave();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultMetaSave();
    const parsed = JSON.parse(raw) as Partial<MetaSaveData>;
    const defaults = getDefaultMetaSave();
    const runHistory = Array.isArray(parsed.runHistory) ? parsed.runHistory : [];
    const highScores = Array.isArray(parsed.highScores) && parsed.highScores.length > 0
      ? sortHighScores(parsed.highScores)
      : sortHighScores(runHistory);

    return {
      ...defaults,
      ...parsed,
      upgrades: { ...defaults.upgrades, ...(parsed.upgrades || {}) },
      bestiaryKills: { ...defaults.bestiaryKills, ...(parsed.bestiaryKills || {}) },
      trapsEncountered: { ...defaults.trapsEncountered, ...(parsed.trapsEncountered || {}) },
      runHistory,
      highScores,
      activeRun: parsed.activeRun || null,
    };
  } catch {
    return getDefaultMetaSave();
  }
}

export function saveMetaSave(data: MetaSaveData): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota issues safely
  }
}

export function resetMetaSave(): MetaSaveData {
  const fresh = getDefaultMetaSave();
  saveMetaSave(fresh);
  return fresh;
}

export function calculateRunScore(run: ActiveRunState, multiplier: number): number {
  const base =
    run.maxFloorReached * 150 +
    run.kills * 35 +
    run.secretsFound * 90 +
    run.trapsDisarmed * 25 +
    run.goldCollected +
    (run.outcome === 'VICTORY' ? 1000 : 0);
  return Math.round(base * multiplier);
}

export function buildRunRecord(
  run: ActiveRunState,
  salvageRate: number,
  scoreMultiplier: number
): RunRecord {
  const goldSalvaged =
    run.outcome === 'VICTORY'
      ? run.hero.gold
      : Math.round(run.hero.gold * salvageRate);

  return {
    id: run.runId,
    timestamp: Date.now(),
    classId: run.hero.classId,
    difficulty: run.difficulty,
    floorReached: run.maxFloorReached,
    turns: run.turn,
    kills: run.kills,
    secretsFound: run.secretsFound,
    goldCollected: run.goldCollected,
    goldSalvaged,
    outcome: run.outcome === 'VICTORY' ? 'VICTORY' : 'DEFEATED',
    causeOfDeath: run.causeOfDeath,
    score: calculateRunScore(run, scoreMultiplier),
  };
}
