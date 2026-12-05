/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { GameCanvas } from './components/GameCanvas';
import { GameHUD } from './components/GameHUD';
import { GameOverlays } from './components/GameOverlays';
import { TitleScreen } from './components/TitleScreen';
import { TouchControls } from './components/TouchControls';
import { GRID_COLS, GRID_ROWS, INITIAL_SNAKE, STAGES } from './data/stages';
import {
  CrashReason,
  Direction,
  FloatingText,
  GameState,
  GridPoint,
  Orb,
  OrbType,
  Particle,
  SaveData,
  StageConfig,
} from './types/game';
import { soundEngine } from './utils/sound';
import { loadSaveData, saveGameData } from './utils/storage';

const OPPOSITE_DIR: Record<Direction, Direction> = {
  UP: 'DOWN',
  DOWN: 'UP',
  LEFT: 'RIGHT',
  RIGHT: 'LEFT',
};

function isSamePoint(a: GridPoint, b: GridPoint): boolean {
  return a.x === b.x && a.y === b.y;
}

function findFreeCell(
  stage: StageConfig,
  snake: GridPoint[],
  orbs: Orb[],
  avoidNearHead: boolean = false
): GridPoint | null {
  const occupied = new Set<string>();
  for (const s of snake) occupied.add(`${s.x},${s.y}`);
  for (const o of stage.obstacles) occupied.add(`${o.x},${o.y}`);
  for (const p of stage.portals) {
    occupied.add(`${p.a.x},${p.a.y}`);
    occupied.add(`${p.b.x},${p.b.y}`);
  }
  for (const orb of orbs) occupied.add(`${orb.x},${orb.y}`);

  const head = snake[0];
  const candidates: GridPoint[] = [];

  for (let x = 0; x < GRID_COLS; x++) {
    for (let y = 0; y < GRID_ROWS; y++) {
      if (occupied.has(`${x},${y}`)) continue;
      if (avoidNearHead && head) {
        const dist = Math.abs(x - head.x) + Math.abs(y - head.y);
        if (dist <= 3) continue;
      }
      candidates.push({ x, y });
    }
  }

  if (candidates.length === 0) return null;
  return candidates[Math.floor(Math.random() * candidates.length)];
}

function createOrb(
  type: OrbType,
  pos: GridPoint,
  now: number
): Orb {
  const id = `${type}-${now}-${Math.random().toString(36).slice(2, 7)}`;
  if (type === 'GOLDEN') {
    return {
      id,
      x: pos.x,
      y: pos.y,
      type,
      points: 30,
      progressValue: 2,
      spawnedAt: now,
      expiresAt: now + 9000,
    };
  }
  if (type === 'FROST') {
    return {
      id,
      x: pos.x,
      y: pos.y,
      type,
      points: 15,
      progressValue: 1,
      spawnedAt: now,
      expiresAt: now + 10000,
    };
  }
  if (type === 'HAZARD') {
    return {
      id,
      x: pos.x,
      y: pos.y,
      type,
      points: 0,
      progressValue: 0,
      spawnedAt: now,
      expiresAt: now + 11000,
    };
  }
  return {
    id,
    x: pos.x,
    y: pos.y,
    type: 'NORMAL',
    points: 10,
    progressValue: 1,
    spawnedAt: now,
  };
}

export default function App() {
  const [saveData, setSaveData] = useState<SaveData>(() => {
    const loaded = loadSaveData();
    soundEngine.setEnabled(loaded.soundEnabled);
    return loaded;
  });

  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [stageIndex, setStageIndex] = useState<number>(0);

  const [snake, setSnake] = useState<GridPoint[]>(INITIAL_SNAKE);
  const [prevSnake, setPrevSnake] = useState<GridPoint[]>(INITIAL_SNAKE);
  const [direction, setDirection] = useState<Direction>('RIGHT');
  const [orbs, setOrbs] = useState<Orb[]>([]);
  const [score, setScore] = useState<number>(0);
  const [orbsCollected, setOrbsCollected] = useState<number>(0);
  const [combo, setCombo] = useState<number>(1);
  const [starsEarned, setStarsEarned] = useState<number>(0);
  const [crashReason, setCrashReason] = useState<CrashReason | null>(null);
  const [lastTickTime, setLastTickTime] = useState<number>(() => performance.now());
  const [frostActiveUntil, setFrostActiveUntil] = useState<number>(0);
  const [frostRemainingSec, setFrostRemainingSec] = useState<number>(0);
  const [shakeUntil, setShakeUntil] = useState<number>(0);

  const particlesRef = useRef<Particle[]>([]);
  const floatingTextsRef = useRef<FloatingText[]>([]);

  // Mutable simulation refs to keep tick logic deterministic without stale closures
  const snakeRef = useRef<GridPoint[]>(INITIAL_SNAKE);
  const dirRef = useRef<Direction>('RIGHT');
  const dirQueueRef = useRef<Direction[]>([]);
  const orbsRef = useRef<Orb[]>([]);
  const scoreRef = useRef<number>(0);
  const collectedRef = useRef<number>(0);
  const comboRef = useRef<number>(1);
  const lastEatTimeRef = useRef<number>(0);
  const growthPendingRef = useRef<number>(0);
  const frostUntilRef = useRef<number>(0);
  const stageRef = useRef<StageConfig>(STAGES[0]);

  const currentStage = STAGES[stageIndex];
  stageRef.current = currentStage;

  const spawnBurst = useCallback((x: number, y: number, color: string, count: number = 12) => {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const speed = 2.2 + Math.random() * 3.8;
      particlesRef.current.push({
        x: x + 0.5,
        y: y + 0.5,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7,
        size: 2.2 + Math.random() * 2.5,
        color,
      });
    }
  }, []);

  const addFloatingText = useCallback((x: number, y: number, text: string, color: string) => {
    floatingTextsRef.current.push({
      id: `${Date.now()}-${Math.random()}`,
      x: x + 0.5,
      y: y + 0.2,
      text,
      color,
      life: 0.85,
      maxLife: 0.85,
    });
  }, []);

  const startStage = useCallback((stageId: number) => {
    const idx = Math.max(0, Math.min(STAGES.length - 1, stageId - 1));
    const stage = STAGES[idx];
    const now = performance.now();

    const startSnake = INITIAL_SNAKE.map((p) => ({ ...p }));
    const firstOrbCell = findFreeCell(stage, startSnake, [], true);
    const initialOrbs: Orb[] = firstOrbCell
      ? [createOrb('NORMAL', firstOrbCell, now)]
      : [];

    snakeRef.current = startSnake;
    dirRef.current = 'RIGHT';
    dirQueueRef.current = [];
    orbsRef.current = initialOrbs;
    scoreRef.current = 0;
    collectedRef.current = 0;
    comboRef.current = 1;
    lastEatTimeRef.current = 0;
    growthPendingRef.current = 0;
    frostUntilRef.current = 0;
    particlesRef.current = [];
    floatingTextsRef.current = [];

    setStageIndex(idx);
    setSnake(startSnake);
    setPrevSnake(startSnake);
    setDirection('RIGHT');
    setOrbs(initialOrbs);
    setScore(0);
    setOrbsCollected(0);
    setCombo(1);
    setStarsEarned(0);
    setCrashReason(null);
    setFrostActiveUntil(0);
    setFrostRemainingSec(0);
    setLastTickTime(now);
    setGameState('PLAYING');
  }, []);

  const handleDirectionInput = useCallback((newDir: Direction) => {
    if (gameState !== 'PLAYING') return;
    const queue = dirQueueRef.current;
    const lastPlanned = queue.length > 0 ? queue[queue.length - 1] : dirRef.current;

    if (newDir === lastPlanned || OPPOSITE_DIR[newDir] === lastPlanned) {
      return;
    }
    if (queue.length < 2) {
      queue.push(newDir);
    }
  }, [gameState]);

  const togglePause = useCallback(() => {
    setGameState((prev) => {
      if (prev === 'PLAYING') return 'PAUSED';
      if (prev === 'PAUSED') {
        setLastTickTime(performance.now());
        return 'PLAYING';
      }
      return prev;
    });
  }, []);

  const toggleSound = useCallback(() => {
    setSaveData((prev) => {
      const nextEnabled = !prev.soundEnabled;
      soundEngine.setEnabled(nextEnabled);
      const updated = { ...prev, soundEnabled: nextEnabled };
      saveGameData(updated);
      return updated;
    });
  }, []);

  // Keyboard listener
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (gameState === 'PLAYING') {
        switch (e.key) {
          case 'ArrowUp':
          case 'w':
          case 'W':
            e.preventDefault();
            handleDirectionInput('UP');
            break;
          case 'ArrowDown':
          case 's':
          case 'S':
            e.preventDefault();
            handleDirectionInput('DOWN');
            break;
          case 'ArrowLeft':
          case 'a':
          case 'A':
            e.preventDefault();
            handleDirectionInput('LEFT');
            break;
          case 'ArrowRight':
          case 'd':
          case 'D':
            e.preventDefault();
            handleDirectionInput('RIGHT');
            break;
          case ' ':
          case 'Escape':
          case 'p':
          case 'P':
            e.preventDefault();
            togglePause();
            break;
        }
      } else if (gameState === 'PAUSED') {
        if (e.key === ' ' || e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
          e.preventDefault();
          togglePause();
        }
      } else if (gameState === 'GAME_OVER' && e.key === 'Enter') {
        e.preventDefault();
        startStage(currentStage.id);
      } else if (gameState === 'STAGE_CLEAR' && e.key === 'Enter') {
        e.preventDefault();
        if (stageIndex + 1 < STAGES.length) {
          startStage(STAGES[stageIndex + 1].id);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [gameState, handleDirectionInput, togglePause, startStage, currentStage.id, stageIndex]);

  // Frost countdown display updater
  useEffect(() => {
    if (gameState !== 'PLAYING' || frostActiveUntil <= performance.now()) {
      setFrostRemainingSec(0);
      return;
    }
    const interval = window.setInterval(() => {
      const rem = Math.max(0, (frostActiveUntil - performance.now()) / 1000);
      setFrostRemainingSec(rem);
      if (rem <= 0) {
        window.clearInterval(interval);
      }
    }, 100);
    return () => window.clearInterval(interval);
  }, [gameState, frostActiveUntil]);

  // Compute current tick duration (with frost slow-mo support)
  const activeTickDuration =
    frostActiveUntil > performance.now()
      ? Math.round(currentStage.tickMs * 1.48)
      : currentStage.tickMs;

  // Main deterministic tick loop
  useEffect(() => {
    if (gameState !== 'PLAYING') return;

    const triggerCrash = (reason: CrashReason, headPos: GridPoint) => {
      const now = performance.now();
      soundEngine.playCrash();
      spawnBurst(headPos.x, headPos.y, '#EF4444', 18);
      setShakeUntil(now + 260);
      setCrashReason(reason);
      setGameState('GAME_OVER');

      // Record best score even on game over
      setSaveData((prev) => {
        const stId = stageRef.current.id;
        const oldStage = prev.stages[stId] || { bestScore: 0, stars: 0, completed: false };
        const newBest = Math.max(oldStage.bestScore, scoreRef.current);
        const totalBest = Math.max(prev.totalBestScore, scoreRef.current);
        if (newBest === oldStage.bestScore && totalBest === prev.totalBestScore) return prev;
        const updated: SaveData = {
          ...prev,
          totalBestScore: totalBest,
          stages: {
            ...prev.stages,
            [stId]: { ...oldStage, bestScore: newBest },
          },
        };
        saveGameData(updated);
        return updated;
      });
    };

    const step = () => {
      const now = performance.now();
      const stage = stageRef.current;
      const currentSnake = snakeRef.current;

      // Consume next buffered direction
      const nextDir = dirQueueRef.current.shift() ?? dirRef.current;
      dirRef.current = nextDir;
      setDirection(nextDir);

      const head = currentSnake[0];
      let nextX = head.x;
      let nextY = head.y;
      if (nextDir === 'UP') nextY -= 1;
      if (nextDir === 'DOWN') nextY += 1;
      if (nextDir === 'LEFT') nextX -= 1;
      if (nextDir === 'RIGHT') nextX += 1;

      // 1. Wall check
      if (nextX < 0 || nextX >= GRID_COLS || nextY < 0 || nextY >= GRID_ROWS) {
        triggerCrash('WALL', head);
        return;
      }

      let nextHead: GridPoint = { x: nextX, y: nextY };

      // 2. Portal teleport check
      for (const portal of stage.portals) {
        if (isSamePoint(nextHead, portal.a)) {
          nextHead = { ...portal.b };
          soundEngine.playPortal();
          spawnBurst(portal.a.x, portal.a.y, portal.color, 10);
          spawnBurst(portal.b.x, portal.b.y, portal.color, 10);
          break;
        } else if (isSamePoint(nextHead, portal.b)) {
          nextHead = { ...portal.a };
          soundEngine.playPortal();
          spawnBurst(portal.b.x, portal.b.y, portal.color, 10);
          spawnBurst(portal.a.x, portal.a.y, portal.color, 10);
          break;
        }
      }

      // 3. Obstacle check
      if (stage.obstacles.some((obs) => isSamePoint(obs, nextHead))) {
        triggerCrash('OBSTACLE', head);
        return;
      }

      // 4. Filter expired timed orbs & check orb collision
      let activeOrbs = orbsRef.current.filter(
        (o) => !o.expiresAt || o.expiresAt > now
      );
      const eatenIndex = activeOrbs.findIndex((o) => isSamePoint(o, nextHead));
      const eatenOrb = eatenIndex >= 0 ? activeOrbs[eatenIndex] : null;

      if (eatenOrb && eatenOrb.type === 'HAZARD') {
        triggerCrash('HAZARD', nextHead);
        return;
      }

      const willGrow = growthPendingRef.current > 0 || eatenOrb !== null;

      // 5. Self collision check (ignore tail tip if not growing this tick)
      const bodyToCheck = willGrow
        ? currentSnake
        : currentSnake.slice(0, currentSnake.length - 1);

      if (bodyToCheck.some((seg) => isSamePoint(seg, nextHead))) {
        triggerCrash('SELF', head);
        return;
      }

      // Move snake
      const newSnake = [nextHead, ...currentSnake];
      if (!willGrow) {
        newSnake.pop();
      } else if (growthPendingRef.current > 0 && !eatenOrb) {
        growthPendingRef.current -= 1;
      }

      // Handle eating orb
      if (eatenOrb) {
        activeOrbs.splice(eatenIndex, 1);

        // Combo window: 4.5 seconds
        const withinCombo =
          lastEatTimeRef.current > 0 && now - lastEatTimeRef.current <= 4500;
        const nextCombo = withinCombo ? Math.min(4, comboRef.current + 1) : 1;
        comboRef.current = nextCombo;
        lastEatTimeRef.current = now;
        setCombo(nextCombo);

        const gained = eatenOrb.points * nextCombo;
        scoreRef.current += gained;
        collectedRef.current = Math.min(
          stage.targetOrbs,
          collectedRef.current + eatenOrb.progressValue
        );

        setScore(scoreRef.current);
        setOrbsCollected(collectedRef.current);

        if (eatenOrb.type === 'GOLDEN') {
          soundEngine.playGolden();
          spawnBurst(eatenOrb.x, eatenOrb.y, '#FBBF24', 18);
          addFloatingText(eatenOrb.x, eatenOrb.y, `+${gained}`, '#FBBF24');
          growthPendingRef.current += 1;
        } else if (eatenOrb.type === 'FROST') {
          soundEngine.playFrost();
          const until = now + 5000;
          frostUntilRef.current = until;
          setFrostActiveUntil(until);
          setFrostRemainingSec(5);
          spawnBurst(eatenOrb.x, eatenOrb.y, '#38BDF8', 16);
          addFloatingText(eatenOrb.x, eatenOrb.y, `+${gained} تبطيء`, '#38BDF8');
        } else {
          soundEngine.playEat(nextCombo);
          spawnBurst(eatenOrb.x, eatenOrb.y, '#10B981', 12);
          addFloatingText(
            eatenOrb.x,
            eatenOrb.y,
            nextCombo > 1 ? `+${gained} ×${nextCombo}` : `+${gained}`,
            '#34D399'
          );
        }

        // Check Stage Clear!
        if (collectedRef.current >= stage.targetOrbs) {
          setPrevSnake(currentSnake);
          snakeRef.current = newSnake;
          setSnake(newSnake);
          setOrbs(activeOrbs);

          const finalScore = scoreRef.current;
          const stars =
            finalScore >= stage.targetOrbs * 18
              ? 3
              : finalScore >= stage.targetOrbs * 12
                ? 2
                : 1;
          setStarsEarned(stars);

          const isFinalStage = stage.id >= STAGES.length;
          if (isFinalStage) {
            soundEngine.playVictory();
            setGameState('VICTORY');
          } else {
            soundEngine.playStageClear();
            setGameState('STAGE_CLEAR');
          }

          setSaveData((prev) => {
            const oldSt = prev.stages[stage.id] || {
              bestScore: 0,
              stars: 0,
              completed: false,
            };
            const updated: SaveData = {
              ...prev,
              unlockedStage: Math.max(
                prev.unlockedStage,
                Math.min(STAGES.length, stage.id + 1)
              ),
              totalBestScore: Math.max(prev.totalBestScore, finalScore),
              stages: {
                ...prev.stages,
                [stage.id]: {
                  bestScore: Math.max(oldSt.bestScore, finalScore),
                  stars: Math.max(oldSt.stars, stars),
                  completed: true,
                },
              },
            };
            saveGameData(updated);
            return updated;
          });
          return;
        }
      }

      // Ensure at least one NORMAL orb is always present
      const hasNormal = activeOrbs.some((o) => o.type === 'NORMAL');
      if (!hasNormal) {
        const free = findFreeCell(stage, newSnake, activeOrbs, false);
        if (free) {
          activeOrbs.push(createOrb('NORMAL', free, now));
        }
      }

      // Spawn bonus / special / hazard orbs up to stage cap
      if (activeOrbs.length < stage.maxSimultaneousOrbs && Math.random() < 0.14) {
        const pool: OrbType[] = [];
        if (stage.allowGolden && !activeOrbs.some((o) => o.type === 'GOLDEN')) {
          pool.push('GOLDEN');
        }
        if (stage.allowFrost && !activeOrbs.some((o) => o.type === 'FROST')) {
          pool.push('FROST');
        }
        if (stage.allowHazard && !activeOrbs.some((o) => o.type === 'HAZARD')) {
          pool.push('HAZARD');
        }
        if (pool.length > 0) {
          const picked = pool[Math.floor(Math.random() * pool.length)];
          const free = findFreeCell(stage, newSnake, activeOrbs, picked === 'HAZARD');
          if (free) {
            activeOrbs.push(createOrb(picked, free, now));
          }
        }
      }

      setPrevSnake(currentSnake);
      snakeRef.current = newSnake;
      orbsRef.current = activeOrbs;
      setSnake(newSnake);
      setOrbs(activeOrbs);
      setLastTickTime(now);
    };

    const tickDelay =
      frostUntilRef.current > performance.now()
        ? Math.round(currentStage.tickMs * 1.48)
        : currentStage.tickMs;

    const timerId = window.setTimeout(step, tickDelay);
    return () => window.clearTimeout(timerId);
  }, [gameState, snake, currentStage, spawnBurst, addFloatingText]);

  const currentStageBest = Math.max(
    score,
    saveData.stages[currentStage.id]?.bestScore ?? 0
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#0B1215] text-slate-100">
      {/* Clean 3-Zone Top Bar */}
      <header className="w-full border-b border-white/10 bg-[#0D161A]/90">
        <div className="max-w-[1040px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setGameState('TITLE_MENU')}
            className="font-display text-lg font-bold text-slate-50 hover:text-emerald-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            أفعى المراحل
          </button>

          <div className="hidden sm:flex items-center gap-6 text-xs text-slate-400 whitespace-nowrap shrink-0">
            {gameState === 'TITLE_MENU' ? (
              <span>ست مراحل متدرجة · تحديات وبوابات</span>
            ) : (
              <span>
                المرحلة {currentStage.id} من {STAGES.length} · هدف المرحلة: {currentStage.targetOrbs} كرة
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleSound}
              aria-label={saveData.soundEnabled ? 'كتم الصوت' : 'تفعيل الصوت'}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 min-h-[40px] rounded-lg border border-white/10 hover:bg-white/5 text-slate-300 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
            >
              {saveData.soundEnabled ? (
                <>
                  <Volume2 className="w-4 h-4 text-emerald-400" />
                  <span>الصوت</span>
                </>
              ) : (
                <>
                  <VolumeX className="w-4 h-4 text-slate-500" />
                  <span>صامت</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col justify-center">
        {gameState === 'TITLE_MENU' ? (
          <TitleScreen saveData={saveData} onStartStage={startStage} />
        ) : (
          <div className="w-full px-3 sm:px-6 py-4 flex flex-col items-center">
            <GameHUD
              stage={currentStage}
              orbsCollected={orbsCollected}
              score={score}
              bestScore={currentStageBest}
              combo={combo}
              gameState={gameState}
              frostRemainingSec={frostRemainingSec}
              onTogglePause={togglePause}
              onOpenMenu={() => setGameState('TITLE_MENU')}
            />

            <GameCanvas
              stage={currentStage}
              snake={snake}
              prevSnake={prevSnake}
              direction={direction}
              orbs={orbs}
              particlesRef={particlesRef}
              floatingTextsRef={floatingTextsRef}
              lastTickTime={lastTickTime}
              tickDuration={activeTickDuration}
              gameState={gameState}
              frostActiveUntil={frostActiveUntil}
              shakeUntil={shakeUntil}
              onDirectionInput={handleDirectionInput}
            />

            <TouchControls onDirection={handleDirectionInput} />

            <p className="hidden lg:block mt-3 text-xs text-slate-500">
              استخدم الأسهم أو WASD للتحكم · Space للإيقاف المؤقت
            </p>
          </div>
        )}
      </main>

      <GameOverlays
        gameState={gameState}
        stage={currentStage}
        score={score}
        orbsCollected={orbsCollected}
        starsEarned={starsEarned}
        crashReason={crashReason}
        hasNextStage={stageIndex + 1 < STAGES.length}
        onResume={togglePause}
        onRestartStage={() => startStage(currentStage.id)}
        onNextStage={() => {
          if (stageIndex + 1 < STAGES.length) {
            startStage(STAGES[stageIndex + 1].id);
          }
        }}
        onBackToMenu={() => setGameState('TITLE_MENU')}
      />
    </div>
  );
}
