import React from 'react';
import { Pause, Play, Snowflake } from 'lucide-react';
import { GameState, StageConfig } from '../types/game';

interface GameHUDProps {
  stage: StageConfig;
  orbsCollected: number;
  score: number;
  bestScore: number;
  combo: number;
  gameState: GameState;
  frostRemainingSec: number;
  onTogglePause: () => void;
  onOpenMenu: () => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  stage,
  orbsCollected,
  score,
  bestScore,
  combo,
  gameState,
  frostRemainingSec,
  onTogglePause,
  onOpenMenu,
}) => {
  const progressPct = Math.min(100, Math.round((orbsCollected / stage.targetOrbs) * 100));

  return (
    <div className="w-full max-w-[780px] mx-auto mb-3 bg-[#121D22] border border-white/10 rounded-xl px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-4">
        {/* Stage Title & Goal Progress */}
        <div className="flex flex-col min-w-[180px] flex-1">
          <div className="flex items-center gap-2 text-sm">
            <span className="font-display font-bold text-slate-100">
              المرحلة {stage.id}: {stage.name}
            </span>
            <span className="text-slate-500" aria-hidden="true">·</span>
            <span className="text-xs text-slate-400">{stage.subtitle}</span>
          </div>

          <div className="mt-2 flex items-center gap-3">
            <div className="flex-1 h-2 bg-slate-800/90 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-200"
                style={{
                  width: `${progressPct}%`,
                  backgroundColor: stage.theme.accentColor,
                }}
              />
            </div>
            <span className="font-mono-num text-xs font-bold text-slate-200 whitespace-nowrap">
              {orbsCollected} / {stage.targetOrbs}
            </span>
          </div>
        </div>

        {/* Numeric Metrics (clean unboxed text with separators) */}
        <div className="flex items-center gap-5 text-sm">
          {frostRemainingSec > 0 && (
            <div className="flex items-center gap-1.5 text-sky-300 font-mono-num font-bold">
              <Snowflake className="w-4 h-4 shrink-0" />
              <span>{frostRemainingSec.toFixed(1)}ث</span>
            </div>
          )}

          <div className="flex flex-col items-start">
            <span className="text-[11px] text-slate-400">النقاط</span>
            <div className="flex items-baseline gap-1.5">
              <span className="font-mono-num text-lg font-bold text-emerald-400 leading-none">
                {score}
              </span>
              {combo > 1 && (
                <span className="font-mono-num text-xs font-bold text-amber-400">
                  ×{combo}
                </span>
              )}
            </div>
          </div>

          <div className="h-7 w-px bg-white/10" aria-hidden="true" />

          <div className="flex flex-col items-start">
            <span className="text-[11px] text-slate-400">الأعلى</span>
            <span className="font-mono-num text-lg font-bold text-slate-200 leading-none">
              {bestScore}
            </span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onTogglePause}
            disabled={gameState !== 'PLAYING' && gameState !== 'PAUSED'}
            aria-label={gameState === 'PAUSED' ? 'استئناف' : 'إيقاف مؤقت'}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg bg-slate-800/80 hover:bg-slate-700/80 text-slate-200 text-xs font-medium transition-colors whitespace-nowrap shrink-0 disabled:opacity-40 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          >
            {gameState === 'PAUSED' ? (
              <>
                <Play className="w-3.5 h-3.5" />
                <span>استئناف</span>
              </>
            ) : (
              <>
                <Pause className="w-3.5 h-3.5" />
                <span>إيقاف</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenMenu}
            className="inline-flex items-center justify-center px-3 py-2 min-h-[40px] rounded-lg border border-white/10 hover:bg-white/5 text-slate-300 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          >
            المراحل
          </button>
        </div>
      </div>
    </div>
  );
};
