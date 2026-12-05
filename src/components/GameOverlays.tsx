import React from 'react';
import { ArrowLeft, Play, RotateCcw, Star, Trophy } from 'lucide-react';
import { CrashReason, GameState, StageConfig } from '../types/game';

interface GameOverlaysProps {
  gameState: GameState;
  stage: StageConfig;
  score: number;
  orbsCollected: number;
  starsEarned: number;
  crashReason: CrashReason | null;
  hasNextStage: boolean;
  onResume: () => void;
  onRestartStage: () => void;
  onNextStage: () => void;
  onBackToMenu: () => void;
}

const CRASH_MESSAGES: Record<CrashReason, string> = {
  WALL: 'اصطدم الثعبان بجدار الساحة الخارجي.',
  OBSTACLE: 'اصطدم الثعبان بأحد الحواجز الحجرية.',
  SELF: 'التفّ الثعبان واصطدم بجسمه.',
  HAZARD: 'لمس الثعبان كرة الخطر الشائكة.',
};

export const GameOverlays: React.FC<GameOverlaysProps> = ({
  gameState,
  stage,
  score,
  orbsCollected,
  starsEarned,
  crashReason,
  hasNextStage,
  onResume,
  onRestartStage,
  onNextStage,
  onBackToMenu,
}) => {
  if (gameState === 'PLAYING' || gameState === 'TITLE_MENU') {
    return null;
  }

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-2xl bg-[#121D22] border border-white/15 p-6 sm:p-7 shadow-2xl text-center">
        {gameState === 'PAUSED' && (
          <>
            <h2 className="font-display text-2xl font-bold text-slate-50">
              اللعبة متوقفة مؤقتاً
            </h2>
            <p className="mt-2 text-sm text-slate-400">
              المرحلة {stage.id}: {stage.name}
            </p>
            <div className="mt-6 flex flex-col gap-3">
              <button
                type="button"
                onClick={onResume}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-bold transition-colors cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>استئناف اللعب</span>
              </button>
              <button
                type="button"
                onClick={onRestartStage}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-medium transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>إعادة المرحلة</span>
              </button>
              <button
                type="button"
                onClick={onBackToMenu}
                className="w-full px-5 py-2.5 min-h-[44px] rounded-xl border border-white/10 hover:bg-white/5 text-slate-300 text-sm transition-colors cursor-pointer"
              >
                العودة لقائمة المراحل
              </button>
            </div>
          </>
        )}

        {gameState === 'STAGE_CLEAR' && (
          <>
            <div className="flex items-center justify-center gap-2 mb-3">
              {[1, 2, 3].map((s) => (
                <Star
                  key={s}
                  className={`w-8 h-8 ${
                    s <= starsEarned
                      ? 'text-amber-400 fill-amber-400'
                      : 'text-slate-700'
                  }`}
                />
              ))}
            </div>
            <h2 className="font-display text-2xl font-extrabold text-emerald-400">
              أحسنت! اكتملت المرحلة {stage.id}
            </h2>
            <p className="mt-1.5 text-sm text-slate-300">{stage.name}</p>

            <div className="mt-5 py-3 px-4 rounded-xl bg-[#0D161A] border border-white/10 flex items-center justify-around text-sm">
              <div>
                <div className="text-xs text-slate-400">النقاط</div>
                <div className="font-mono-num text-xl font-bold text-slate-100">
                  {score}
                </div>
              </div>
              <div className="h-8 w-px bg-white/10" aria-hidden="true" />
              <div>
                <div className="text-xs text-slate-400">الكرات الملتقطة</div>
                <div className="font-mono-num text-xl font-bold text-emerald-400">
                  {orbsCollected}
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-3">
              {hasNextStage && (
                <button
                  type="button"
                  onClick={onNextStage}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[46px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-bold transition-colors cursor-pointer"
                >
                  <span>المرحلة التالية</span>
                  <ArrowLeft className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={onRestartStage}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>إعادة لتحسين النقاط</span>
              </button>
              <button
                type="button"
                onClick={onBackToMenu}
                className="w-full px-5 py-2.5 min-h-[44px] rounded-xl border border-white/10 hover:bg-white/5 text-slate-300 text-sm transition-colors cursor-pointer"
              >
                قائمة المراحل
              </button>
            </div>
          </>
        )}

        {gameState === 'GAME_OVER' && (
          <>
            <h2 className="font-display text-2xl font-extrabold text-red-400">
              انتهت المحاولة
            </h2>
            <p className="mt-2 text-sm text-slate-300">
              {crashReason ? CRASH_MESSAGES[crashReason] : 'حاول مرة أخرى للوصول للهدف.'}
            </p>

            <div className="mt-5 py-3 px-4 rounded-xl bg-[#0D161A] border border-white/10 flex items-center justify-around text-sm">
              <div>
                <div className="text-xs text-slate-400">نقاط المرحلة</div>
                <div className="font-mono-num text-xl font-bold text-slate-100">
                  {score}
                </div>
              </div>
              <div className="h-8 w-px bg-white/10" aria-hidden="true" />
              <div>
                <div className="text-xs text-slate-400">التقدم</div>
                <div className="font-mono-num text-xl font-bold text-amber-400">
                  {orbsCollected} / {stage.targetOrbs}
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-3">
              <button
                type="button"
                onClick={onRestartStage}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[46px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-bold transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>حاول مجدداً</span>
              </button>
              <button
                type="button"
                onClick={onBackToMenu}
                className="w-full px-5 py-2.5 min-h-[44px] rounded-xl border border-white/10 hover:bg-white/5 text-slate-300 text-sm transition-colors cursor-pointer"
              >
                العودة لقائمة المراحل
              </button>
            </div>
          </>
        )}

        {gameState === 'VICTORY' && (
          <>
            <div className="w-14 h-14 mx-auto mb-3 rounded-2xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center text-amber-400">
              <Trophy className="w-7 h-7" />
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-amber-400">
              تهانينا! أتممت جميع المراحل
            </h2>
            <p className="mt-2 text-sm text-slate-300">
              لقد تجاوزت القلعة الأخيرة وأثبتّ براعتك في التحكم بالثعبان.
            </p>

            <div className="mt-5 py-3 px-4 rounded-xl bg-[#0D161A] border border-white/10 flex items-center justify-around text-sm">
              <div>
                <div className="text-xs text-slate-400">نقاط المرحلة الأخيرة</div>
                <div className="font-mono-num text-xl font-bold text-emerald-400">
                  {score}
                </div>
              </div>
              <div className="h-8 w-px bg-white/10" aria-hidden="true" />
              <div>
                <div className="text-xs text-slate-400">النجوم</div>
                <div className="flex items-center gap-1 mt-0.5">
                  {[1, 2, 3].map((s) => (
                    <Star
                      key={s}
                      className={`w-4 h-4 ${
                        s <= starsEarned
                          ? 'text-amber-400 fill-amber-400'
                          : 'text-slate-700'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-3">
              <button
                type="button"
                onClick={onBackToMenu}
                className="w-full px-5 py-3 min-h-[46px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-bold transition-colors cursor-pointer"
              >
                قائمة المراحل
              </button>
              <button
                type="button"
                onClick={onRestartStage}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>إعادة المرحلة السادسة</span>
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
