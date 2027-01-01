import { useCallback, useEffect, useState } from 'react';
import { CodexScreen } from './components/CodexScreen';
import { DungeonArena } from './components/DungeonArena';
import { Modals } from './components/Modals';
import { RecordsScreen } from './components/RecordsScreen';
import { TitleScreen } from './components/TitleScreen';
import { TopNav } from './components/TopNav';
import { VaultScreen } from './components/VaultScreen';
import { DIFFICULTIES, VAULT_UPGRADES } from './game/constants';
import {
  BossTauntEvent,
  buyShopGearItem,
  buyShrineOffer,
  createNewRun,
  descendStairs,
  disarmAdjacentTrap,
  EngineCallbacks,
  findNextStepTowardTile,
  getComputedHeroStats,
  proceedToNextFloor,
  searchHeroArea,
  stepHero,
  useHeroPotion,
  waitHeroTurn,
} from './game/engine';
import { nextId } from './game/dungeon';
import { soundFX } from './game/sound';
import {
  buildRunRecord,
  loadMetaSave,
  resetMetaSave,
  saveMetaSave,
  sortHighScores,
} from './game/storage';
import {
  ActiveRunState,
  Difficulty,
  HeroClassId,
  MetaSaveData,
  MonsterEntity,
  OverlayState,
  PotionKind,
  ScreenView,
  UpgradeId,
} from './game/types';

export default function App() {
  const [meta, setMeta] = useState<MetaSaveData>(() => {
    const loaded = loadMetaSave();
    soundFX.setEnabled(loaded.soundEnabled);
    return loaded;
  });

  const [screen, setScreen] = useState<ScreenView>('TITLE');
  const [overlay, setOverlay] = useState<OverlayState>('NONE');
  const [selectedClass, setSelectedClass] = useState<HeroClassId>('ALCHEMIST');
  const [selectedDifficulty, setSelectedDifficulty] = useState<Difficulty>('NORMAL');
  const [endedRun, setEndedRun] = useState<ActiveRunState | null>(null);

  // Persist meta whenever it changes
  useEffect(() => {
    saveMetaSave(meta);
  }, [meta]);

  const currentRun = meta.activeRun && meta.activeRun.outcome === 'ACTIVE'
    ? meta.activeRun
    : endedRun;

  const triggerBossTaunt = useCallback(
    async (eventType: BossTauntEvent, boss: MonsterEntity, snapshot: ActiveRunState) => {
      const stats = getComputedHeroStats(snapshot.hero);
      const runId = snapshot.runId;

      setMeta((prev) => {
        if (!prev.activeRun || prev.activeRun.runId !== runId) return prev;
        return {
          ...prev,
          activeRun: {
            ...prev.activeRun,
            bossTaunt: {
              bossName: boss.name,
              text: prev.activeRun.bossTaunt?.text || '',
              turn: snapshot.turn,
              loading: true,
            },
          },
        };
      });

      try {
        const res = await fetch('/api/boss/taunt', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            bossName: boss.name,
            bossHp: boss.hp,
            bossMaxHp: boss.maxHp,
            heroClass: snapshot.hero.classId,
            heroHp: snapshot.hero.hp,
            heroMaxHp: stats.maxHp,
            toxicity: snapshot.hero.toxicity,
            weaponName: snapshot.hero.weapon?.name || null,
            shieldName: snapshot.hero.shield?.name || null,
            charmName: snapshot.hero.charm?.name || null,
            eventType,
          }),
        });
        const data = (await res.json()) as { taunt?: string; error?: string };
        if (!res.ok || !data.taunt) {
          throw new Error(data.error || 'Boss taunt request failed.');
        }

        const tauntText = data.taunt;
        setMeta((prev) => {
          if (!prev.activeRun || prev.activeRun.runId !== runId) return prev;
          const bossLog = {
            id: nextId('log'),
            turn: prev.activeRun.turn,
            category: 'BOSS' as const,
            message: `${boss.name}: "${tauntText}"`,
          };
          return {
            ...prev,
            activeRun: {
              ...prev.activeRun,
              bossTaunt: {
                bossName: boss.name,
                text: tauntText,
                turn: snapshot.turn,
                loading: false,
              },
              logs: [bossLog, ...prev.activeRun.logs].slice(0, 60),
            },
          };
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to reach Gemini API.';
        setMeta((prev) => {
          if (!prev.activeRun || prev.activeRun.runId !== runId) return prev;
          return {
            ...prev,
            activeRun: {
              ...prev.activeRun,
              bossTaunt: {
                bossName: boss.name,
                text: prev.activeRun.bossTaunt?.text || '',
                turn: snapshot.turn,
                loading: false,
                error: msg,
              },
            },
          };
        });
      }
    },
    []
  );

  const triggerBossLegendaryDrop = useCallback(
    async (relicId: string, snapshot: ActiveRunState) => {
      const runId = snapshot.runId;
      try {
        const res = await fetch('/api/boss/legendary-drop', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            heroClass: snapshot.hero.classId,
            weaponName: snapshot.hero.weapon?.name || null,
            shieldName: snapshot.hero.shield?.name || null,
            difficulty: snapshot.difficulty,
          }),
        });
        const data = (await res.json()) as { name?: string; lore?: string; error?: string };
        if (!res.ok || !data.name) {
          throw new Error(data.error || 'Failed to name legendary weapon.');
        }

        const forgedName = data.name;
        const forgedLore = data.lore || 'Forged from the shattered core of the Abyssal Warden.';

        const patchRun = (run: ActiveRunState): ActiveRunState => {
          const nextRelics = run.dungeon.relics.map((pickup) =>
            pickup.relic.id === relicId
              ? {
                  ...pickup,
                  relic: {
                    ...pickup.relic,
                    name: forgedName,
                    description: forgedLore,
                  },
                }
              : pickup
          );
          const nextWeapon =
            run.hero.weapon?.id === relicId
              ? {
                  ...run.hero.weapon,
                  name: forgedName,
                  description: forgedLore,
                }
              : run.hero.weapon;

          const dropLog = {
            id: nextId('log'),
            turn: run.turn,
            category: 'LOOT' as const,
            message: `Legendary Weapon Forged: ${forgedName} — ${forgedLore}`,
          };

          return {
            ...run,
            droppedBossWeaponName: forgedName,
            hero: {
              ...run.hero,
              weapon: nextWeapon,
            },
            dungeon: {
              ...run.dungeon,
              relics: nextRelics,
            },
            logs: [dropLog, ...run.logs].slice(0, 60),
          };
        };

        setMeta((prev) => {
          if (!prev.activeRun || prev.activeRun.runId !== runId) return prev;
          return {
            ...prev,
            activeRun: patchRun(prev.activeRun),
          };
        });

        setEndedRun((curr) => (curr && curr.runId === runId ? patchRun(curr) : curr));
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to name legendary drop.';
        setMeta((prev) => {
          if (!prev.activeRun || prev.activeRun.runId !== runId) return prev;
          const warnLog = {
            id: nextId('log'),
            turn: prev.activeRun.turn,
            category: 'SYSTEM' as const,
            message: `Boss relic forge note: ${msg}`,
          };
          return {
            ...prev,
            activeRun: {
              ...prev.activeRun,
              logs: [warnLog, ...prev.activeRun.logs].slice(0, 60),
            },
          };
        });
      }
    },
    []
  );

  const commitRunTransition = useCallback(
    (updater: (run: ActiveRunState, currentMeta: MetaSaveData, cb: EngineCallbacks) => ActiveRunState) => {
      let pendingTaunt: { eventType: BossTauntEvent; boss: MonsterEntity; snapshot: ActiveRunState } | null = null;
      let pendingDrop: { relicId: string; snapshot: ActiveRunState } | null = null;

      setMeta((prev) => {
        if (!prev.activeRun || prev.activeRun.outcome !== 'ACTIVE') return prev;

        let nextMeta: MetaSaveData = {
          ...prev,
          bestiaryKills: { ...prev.bestiaryKills },
          trapsEncountered: { ...prev.trapsEncountered },
        };
        let openShrine = false;
        let openGearShop = false;

        const cb: EngineCallbacks = {
          onSound: (ev) => soundFX.play(ev),
          onMonsterKill: (kind) => {
            nextMeta.bestiaryKills[kind] = (nextMeta.bestiaryKills[kind] || 0) + 1;
          },
          onTrapTrigger: (type) => {
            nextMeta.trapsEncountered[type] = (nextMeta.trapsEncountered[type] || 0) + 1;
          },
          onSecretFound: () => {
            nextMeta.secretsTotal += 1;
          },
          onOpenShrine: () => {
            openShrine = true;
          },
          onOpenGearShop: () => {
            openGearShop = true;
          },
          onBossTauntTrigger: (eventType, boss, snapshot) => {
            pendingTaunt = { eventType, boss, snapshot };
          },
          onBossSlainDrop: (relicId, snapshot) => {
            pendingDrop = { relicId, snapshot };
          },
        };

        const updatedRun = updater(prev.activeRun, nextMeta, cb);

        if (updatedRun.outcome === 'VICTORY' || updatedRun.outcome === 'DEFEATED') {
          const diff = DIFFICULTIES[updatedRun.difficulty];
          const record = buildRunRecord(updatedRun, diff.salvageRate, diff.scoreMultiplier);
          const nextHistory = [record, ...nextMeta.runHistory].slice(0, 30);
          const nextHighScores = sortHighScores([
            record,
            ...(nextMeta.highScores && nextMeta.highScores.length > 0
              ? nextMeta.highScores
              : nextMeta.runHistory),
          ]);
          nextMeta = {
            ...nextMeta,
            vaultGold: nextMeta.vaultGold + record.goldSalvaged,
            runsCompleted: nextMeta.runsCompleted + 1,
            bestScore: Math.max(nextMeta.bestScore, record.score),
            deepestFloor: Math.max(nextMeta.deepestFloor, updatedRun.maxFloorReached),
            runHistory: nextHistory,
            highScores: nextHighScores,
            activeRun: null,
          };
          setEndedRun(updatedRun);
          setOverlay(updatedRun.outcome === 'VICTORY' ? 'VICTORY' : 'GAME_OVER');
          return nextMeta;
        }

        if (openGearShop) {
          setOverlay('GEAR_SHOP');
        } else if (openShrine) {
          setOverlay('SHRINE');
        }

        return {
          ...nextMeta,
          deepestFloor: Math.max(nextMeta.deepestFloor, updatedRun.maxFloorReached),
          activeRun: updatedRun,
        };
      });

      queueMicrotask(() => {
        if (pendingTaunt) {
          triggerBossTaunt(pendingTaunt.eventType, pendingTaunt.boss, pendingTaunt.snapshot);
        }
        if (pendingDrop) {
          triggerBossLegendaryDrop(pendingDrop.relicId, pendingDrop.snapshot);
        }
      });
    },
    [triggerBossTaunt, triggerBossLegendaryDrop]
  );

  const handleStartNewRun = useCallback(() => {
    soundFX.play('stairs');
    const freshRun = createNewRun(selectedClass, selectedDifficulty, meta);
    setEndedRun(null);
    setOverlay('NONE');
    setMeta((prev) => ({
      ...prev,
      deepestFloor: Math.max(prev.deepestFloor, 1),
      activeRun: freshRun,
    }));
    setScreen('PLAYING');
  }, [selectedClass, selectedDifficulty, meta]);

  const handleResumeRun = useCallback(() => {
    if (!meta.activeRun) return;
    soundFX.play('ui');
    setEndedRun(null);
    setOverlay(meta.activeRun.pendingNextFloor && meta.activeRun.shopInventory ? 'GEAR_SHOP' : 'NONE');
    setScreen('PLAYING');
  }, [meta.activeRun]);

  const handleMove = useCallback(
    (dx: number, dy: number) => {
      commitRunTransition((run, m, cb) => stepHero(run, dx, dy, m.upgrades.KEEN_EYE, cb));
    },
    [commitRunTransition]
  );

  const handleWait = useCallback(() => {
    commitRunTransition((run, m, cb) => waitHeroTurn(run, m.upgrades.KEEN_EYE, cb));
  }, [commitRunTransition]);

  const handleSearch = useCallback(() => {
    commitRunTransition((run, m, cb) => searchHeroArea(run, m.upgrades.KEEN_EYE, cb));
  }, [commitRunTransition]);

  const handleDisarm = useCallback(() => {
    commitRunTransition((run, m, cb) => disarmAdjacentTrap(run, m.upgrades.KEEN_EYE, cb));
  }, [commitRunTransition]);

  const handleDescend = useCallback(() => {
    commitRunTransition((run, m, cb) => descendStairs(run, m.upgrades.KEEN_EYE, cb));
  }, [commitRunTransition]);

  const handleUsePotion = useCallback(
    (kind: PotionKind) => {
      commitRunTransition((run, m, cb) => useHeroPotion(run, kind, m.upgrades.KEEN_EYE, cb));
    },
    [commitRunTransition]
  );

  const handleClickTile = useCallback(
    (x: number, y: number) => {
      if (!meta.activeRun || meta.activeRun.outcome !== 'ACTIVE') return;
      const { hero, dungeon } = meta.activeRun;

      // Clicking hero tile: descend if on stairs, open shrine if on shrine, else wait
      if (x === hero.x && y === hero.y) {
        if (x === dungeon.stairsPos.x && y === dungeon.stairsPos.y) {
          handleDescend();
        } else if (dungeon.tiles[y]?.[x] === 'SHRINE') {
          setOverlay('SHRINE');
        } else {
          handleWait();
        }
        return;
      }

      const step = findNextStepTowardTile(meta.activeRun, x, y);
      if (step) {
        handleMove(step.dx, step.dy);
      }
    },
    [meta.activeRun, handleDescend, handleWait, handleMove]
  );

  const handleBuyShrineOffer = useCallback(
    (offerId: string) => {
      commitRunTransition((run, _m, cb) => buyShrineOffer(run, offerId, cb));
    },
    [commitRunTransition]
  );

  const handleBuyShopGear = useCallback(
    (itemId: string) => {
      commitRunTransition((run, _m, cb) => buyShopGearItem(run, itemId, cb));
    },
    [commitRunTransition]
  );

  const handleProceedNextFloor = useCallback(() => {
    commitRunTransition((run, m, cb) => proceedToNextFloor(run, m.upgrades.KEEN_EYE, cb));
    setOverlay('NONE');
  }, [commitRunTransition]);

  const handleToggleSound = useCallback(() => {
    setMeta((prev) => {
      const nextVal = !prev.soundEnabled;
      soundFX.setEnabled(nextVal);
      if (nextVal) soundFX.play('ui');
      return { ...prev, soundEnabled: nextVal };
    });
  }, []);

  const handleBuyUpgrade = useCallback((id: UpgradeId) => {
    const cfg = VAULT_UPGRADES.find((u) => u.id === id);
    if (!cfg) return;
    setMeta((prev) => {
      const rank = prev.upgrades[id] || 0;
      if (rank >= cfg.maxRank) return prev;
      const cost = cfg.baseCost + rank * cfg.costStep;
      if (prev.vaultGold < cost) return prev;
      soundFX.play('gold');
      return {
        ...prev,
        vaultGold: prev.vaultGold - cost,
        upgrades: {
          ...prev.upgrades,
          [id]: rank + 1,
        },
      };
    });
  }, []);

  const handleResetSave = useCallback(() => {
    const fresh = resetMetaSave();
    soundFX.setEnabled(fresh.soundEnabled);
    setMeta(fresh);
    setEndedRun(null);
    setOverlay('NONE');
    setScreen('TITLE');
  }, []);

  // Keyboard Controls during active Dungeon Play
  useEffect(() => {
    if (screen !== 'PLAYING') return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        setOverlay((curr) => (curr === 'PAUSED' ? 'NONE' : curr === 'NONE' ? 'PAUSED' : curr));
        return;
      }

      if (overlay !== 'NONE') return;

      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          e.preventDefault();
          handleMove(0, -1);
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          e.preventDefault();
          handleMove(0, 1);
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          e.preventDefault();
          handleMove(-1, 0);
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          e.preventDefault();
          handleMove(1, 0);
          break;
        case ' ':
        case '.':
          e.preventDefault();
          handleWait();
          break;
        case 'e':
        case 'E':
          e.preventDefault();
          handleSearch();
          break;
        case 'f':
        case 'F':
          e.preventDefault();
          handleDisarm();
          break;
        case 'Enter':
          e.preventDefault();
          handleDescend();
          break;
        case '1':
          e.preventDefault();
          handleUsePotion('HEALTH');
          break;
        case '2':
          e.preventDefault();
          handleUsePotion('OVERDOSE');
          break;
        case '3':
          e.preventDefault();
          handleUsePotion('ANTIDOTE');
          break;
        case '4':
          e.preventDefault();
          handleUsePotion('REVEAL');
          break;
        case 'm':
        case 'M':
          e.preventDefault();
          handleToggleSound();
          break;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    screen,
    overlay,
    handleMove,
    handleWait,
    handleSearch,
    handleDisarm,
    handleDescend,
    handleUsePotion,
    handleToggleSound,
  ]);

  const hasActiveRun = Boolean(meta.activeRun && meta.activeRun.outcome === 'ACTIVE');

  const handlePrimaryTopAction = () => {
    if (screen === 'PLAYING') {
      setOverlay((curr) => (curr === 'PAUSED' ? 'NONE' : 'PAUSED'));
    } else if (hasActiveRun) {
      handleResumeRun();
    } else {
      handleStartNewRun();
    }
  };

  return (
    <div className="min-h-screen bg-[#0b0f19] text-[#dfe2f1] flex flex-col">
      <TopNav
        activeScreen={screen}
        hasActiveRun={hasActiveRun}
        onNavigate={(nextScreen) => {
          soundFX.play('ui');
          setOverlay('NONE');
          setScreen(nextScreen);
        }}
        onPrimaryAction={handlePrimaryTopAction}
      />

      <div className="flex-1">
        {screen === 'TITLE' && (
          <TitleScreen
            selectedClass={selectedClass}
            selectedDifficulty={selectedDifficulty}
            meta={meta}
            onSelectClass={(id) => {
              soundFX.play('ui');
              setSelectedClass(id);
            }}
            onSelectDifficulty={(diff) => {
              soundFX.play('ui');
              setSelectedDifficulty(diff);
            }}
            onStartNewRun={handleStartNewRun}
            onResumeRun={handleResumeRun}
            onOpenVault={() => {
              soundFX.play('ui');
              setScreen('VAULT');
            }}
          />
        )}

        {screen === 'PLAYING' && currentRun && (
          <>
            <DungeonArena
              run={currentRun}
              soundEnabled={meta.soundEnabled}
              onMove={handleMove}
              onClickTile={handleClickTile}
              onWait={handleWait}
              onSearch={handleSearch}
              onDisarm={handleDisarm}
              onDescend={handleDescend}
              onUsePotion={handleUsePotion}
              onOpenShrine={() => setOverlay('SHRINE')}
              onOpenPause={() => setOverlay('PAUSED')}
              onToggleSound={handleToggleSound}
            />
            <Modals
              overlay={overlay}
              run={currentRun}
              soundEnabled={meta.soundEnabled}
              onClosePause={() => setOverlay('NONE')}
              onToggleSound={handleToggleSound}
              onRestartRun={handleStartNewRun}
              onExitToTitle={() => {
                setOverlay('NONE');
                setScreen('TITLE');
              }}
              onBuyShrineOffer={handleBuyShrineOffer}
              onCloseShrine={() => setOverlay('NONE')}
              onBuyShopGear={handleBuyShopGear}
              onProceedNextFloor={handleProceedNextFloor}
              onGoToVault={() => {
                setOverlay('NONE');
                setEndedRun(null);
                setScreen('VAULT');
              }}
            />
          </>
        )}

        {screen === 'VAULT' && (
          <VaultScreen
            meta={meta}
            onBuyUpgrade={handleBuyUpgrade}
            onResetSave={handleResetSave}
            onBackToPlay={() => {
              soundFX.play('ui');
              if (hasActiveRun) handleResumeRun();
              else setScreen('TITLE');
            }}
          />
        )}

        {screen === 'CODEX' && <CodexScreen meta={meta} />}

        {screen === 'RECORDS' && (
          <RecordsScreen meta={meta} onStartNewRun={handleStartNewRun} />
        )}
      </div>
    </div>
  );
}
