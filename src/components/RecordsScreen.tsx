import React from 'react';
import { Trophy } from 'lucide-react';
import { FINAL_VICTORY_FLOOR, HERO_CLASSES } from '../game/constants';
import { sortHighScores } from '../game/storage';
import { MetaSaveData } from '../game/types';

interface RecordsScreenProps {
  meta: MetaSaveData;
  onStartNewRun: () => void;
}

export const RecordsScreen: React.FC<RecordsScreenProps> = ({ meta, onStartNewRun }) => {
  const totalKills = Object.values(meta.bestiaryKills).reduce((a, b) => a + b, 0);
  const highScores =
    meta.highScores && meta.highScores.length > 0
      ? sortHighScores(meta.highScores)
      : sortHighScores(meta.runHistory);

  return (
    <main className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-white/10">
        <div className="space-y-2">
          <div className="text-xs font-mono text-[#d8c3ad]">Expedition Ledger</div>
          <h1 className="font-display text-3xl font-bold text-[#dfe2f1]">
            High-Score Board & Run History
          </h1>
        </div>
        <button
          type="button"
          onClick={onStartNewRun}
          className="px-5 py-2.5 rounded-lg bg-[#f59e0b] text-[#2a1700] font-semibold text-sm hover:bg-[#ffc174] transition-colors whitespace-nowrap shrink-0"
        >
          Start New Run
        </button>
      </div>

      {/* Lifetime KPI Row */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-5 rounded-xl border border-white/10 bg-[#111827]/80">
          <div className="text-xs font-mono text-[#d8c3ad]">Best Score</div>
          <div className="font-mono text-2xl font-bold text-[#ffc174] tabular-nums mt-1">
            {meta.bestScore}
          </div>
        </div>
        <div className="p-5 rounded-xl border border-white/10 bg-[#111827]/80">
          <div className="text-xs font-mono text-[#d8c3ad]">Deepest Floor</div>
          <div className="font-mono text-2xl font-bold text-[#dfe2f1] tabular-nums mt-1">
            {Math.min(FINAL_VICTORY_FLOOR, meta.deepestFloor)}/{FINAL_VICTORY_FLOOR}
          </div>
        </div>
        <div className="p-5 rounded-xl border border-white/10 bg-[#111827]/80">
          <div className="text-xs font-mono text-[#d8c3ad]">Monsters Slain</div>
          <div className="font-mono text-2xl font-bold text-[#4edea3] tabular-nums mt-1">
            {totalKills}
          </div>
        </div>
        <div className="p-5 rounded-xl border border-white/10 bg-[#111827]/80">
          <div className="text-xs font-mono text-[#d8c3ad]">Secrets Discovered</div>
          <div className="font-mono text-2xl font-bold text-[#d5c3ff] tabular-nums mt-1">
            {meta.secretsTotal}
          </div>
        </div>
      </section>

      {/* Saved High-Score Board (Top 10 by Score) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-[#f59e0b]" />
            <h2 className="font-display text-xl font-semibold text-[#dfe2f1]">
              Saved High-Score Board
            </h2>
          </div>
          <span className="text-xs font-mono text-[#d8c3ad]">Top 10 Runs · Saved in Browser</span>
        </div>

        <div className="rounded-xl border border-[#f59e0b]/25 bg-[#111827]/85 overflow-hidden">
          {highScores.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <p className="text-sm font-medium text-[#dfe2f1]">No High Scores Recorded Yet</p>
              <p className="text-xs text-[#d8c3ad]">
                Complete or fall in a dungeon run to claim the #1 rank on your local high-score board.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/10 bg-[#0a0e18]/70 text-xs font-mono text-[#d8c3ad]">
                    <th className="py-3 px-4 font-medium">Rank</th>
                    <th className="py-3 px-4 font-medium">Outcome</th>
                    <th className="py-3 px-4 font-medium">Archetype</th>
                    <th className="py-3 px-4 font-medium">Difficulty</th>
                    <th className="py-3 px-4 font-medium text-right">Floor</th>
                    <th className="py-3 px-4 font-medium text-right">Kills</th>
                    <th className="py-3 px-4 font-medium text-right">Gold</th>
                    <th className="py-3 px-4 font-medium text-right">Date</th>
                    <th className="py-3 px-4 font-medium text-right">Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-sm">
                  {highScores.map((rec, idx) => (
                    <tr key={`hs-${rec.id}`} className="hover:bg-white/[0.02]">
                      <td className="py-3 px-4 font-mono font-bold tabular-nums">
                        <span
                          className={
                            idx === 0
                              ? 'text-[#ffc174]'
                              : idx === 1
                                ? 'text-[#dfe2f1]'
                                : idx === 2
                                  ? 'text-[#d8c3ad]'
                                  : 'text-[#d8c3ad]/65'
                          }
                        >
                          #{idx + 1}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`font-mono text-xs font-semibold ${
                            rec.outcome === 'VICTORY' ? 'text-[#4edea3]' : 'text-[#ffb4ab]'
                          }`}
                        >
                          {rec.outcome === 'VICTORY' ? 'Victory' : 'Defeated'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-[#dfe2f1]">
                        {HERO_CLASSES[rec.classId]?.name || rec.classId}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-[#d8c3ad]">
                        {rec.difficulty}
                      </td>
                      <td className="py-3 px-4 font-mono text-right tabular-nums text-[#dfe2f1]">
                        {rec.floorReached}/{FINAL_VICTORY_FLOOR}
                      </td>
                      <td className="py-3 px-4 font-mono text-right tabular-nums text-[#d8c3ad]">
                        {rec.kills}
                      </td>
                      <td className="py-3 px-4 font-mono text-right tabular-nums text-[#ffc174]">
                        {rec.goldCollected}g
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-right tabular-nums text-[#d8c3ad]/75">
                        {new Date(rec.timestamp).toLocaleDateString()}
                      </td>
                      <td className="py-3 px-4 font-mono text-right tabular-nums font-bold text-[#ffc174]">
                        {rec.score}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* Chronological Run History Table */}
      <section className="space-y-3">
        <h2 className="font-display text-xl font-semibold text-[#dfe2f1]">Recent Run Log</h2>
        <div className="rounded-xl border border-white/10 bg-[#111827]/80 overflow-hidden">
          {meta.runHistory.length === 0 ? (
            <div className="p-10 text-center space-y-3">
              <h3 className="font-display text-lg font-semibold text-[#dfe2f1]">
                No Completed Expeditions Yet
              </h3>
              <p className="text-sm text-[#d8c3ad] max-w-md mx-auto">
                Descend into the dungeon to log your first run. Both victories and defeats archive
                salvaged gold and score breakdowns here.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/10 bg-[#0a0e18]/60 text-xs font-mono text-[#d8c3ad]">
                    <th className="py-3.5 px-4 font-medium">Outcome</th>
                    <th className="py-3.5 px-4 font-medium">Archetype</th>
                    <th className="py-3.5 px-4 font-medium">Difficulty</th>
                    <th className="py-3.5 px-4 font-medium text-right">Floor</th>
                    <th className="py-3.5 px-4 font-medium text-right">Turns</th>
                    <th className="py-3.5 px-4 font-medium text-right">Kills</th>
                    <th className="py-3.5 px-4 font-medium text-right">Secrets</th>
                    <th className="py-3.5 px-4 font-medium text-right">Salvaged</th>
                    <th className="py-3.5 px-4 font-medium text-right">Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-sm">
                  {meta.runHistory.map((rec) => (
                    <tr key={rec.id} className="hover:bg-white/[0.02]">
                      <td className="py-3.5 px-4">
                        <div
                          className={`font-mono text-xs font-semibold ${
                            rec.outcome === 'VICTORY' ? 'text-[#4edea3]' : 'text-[#ffb4ab]'
                          }`}
                        >
                          {rec.outcome === 'VICTORY' ? 'Victory' : 'Defeated'}
                        </div>
                        {rec.causeOfDeath && (
                          <div className="text-xs text-[#d8c3ad]/75 truncate max-w-[220px]">
                            {rec.causeOfDeath}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-[#dfe2f1]">
                        {HERO_CLASSES[rec.classId]?.name || rec.classId}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-[#d8c3ad]">
                        {rec.difficulty}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-right tabular-nums text-[#dfe2f1]">
                        {rec.floorReached}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-right tabular-nums text-[#d8c3ad]">
                        {rec.turns}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-right tabular-nums text-[#d8c3ad]">
                        {rec.kills}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-right tabular-nums text-[#d5c3ff]">
                        {rec.secretsFound}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-right tabular-nums text-[#ffc174]">
                        +{rec.goldSalvaged}g
                      </td>
                      <td className="py-3.5 px-4 font-mono text-right tabular-nums font-semibold text-[#dfe2f1]">
                        {rec.score}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </main>
  );
};
