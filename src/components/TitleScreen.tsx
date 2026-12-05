import React from 'react';
import { Lock, Play, Star } from 'lucide-react';
import { STAGES } from '../data/stages';
import { SaveData } from '../types/game';

interface TitleScreenProps {
  saveData: SaveData;
  onStartStage: (stageId: number) => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({ saveData, onStartStage }) => {
  const continueStageId = Math.min(saveData.unlockedStage, STAGES.length);

  return (
    <div className="w-full max-w-[1040px] mx-auto px-4 py-6 sm:py-10">
      {/* Hero Banner */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-8 pb-8 border-b border-white/10">
        <div className="flex-1 text-right">
          <h1 className="font-display text-3xl sm:text-5xl font-extrabold text-slate-50 leading-tight [text-wrap:balance]">
            أفعى المراحل
          </h1>
          <p className="mt-3 text-base sm:text-lg text-slate-300 max-w-xl leading-relaxed">
            تحكّم بالثعبان لالتقاط الكرات المضيئة وتجاوز الحواجز والبوابات عبر ست مراحل متدرجة التحدي.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => onStartStage(continueStageId)}
              className="inline-flex items-center justify-center gap-2.5 px-7 py-3 min-h-[48px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-bold text-base transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>
                {saveData.unlockedStage > 1
                  ? `متابعة اللعب — المرحلة ${continueStageId}`
                  : 'ابدأ اللعب'}
              </span>
            </button>

            {saveData.totalBestScore > 0 && (
              <div className="text-sm text-slate-400">
                أعلى نتيجة إجمالية:{' '}
                <span className="font-mono-num font-bold text-amber-400">
                  {saveData.totalBestScore}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Crisp Custom SVG Snake & Orb Emblem */}
        <div className="shrink-0 w-44 h-36 sm:w-56 sm:h-44 flex items-center justify-center rounded-2xl bg-[#111C21] border border-white/10">
          <svg viewBox="0 0 200 150" className="w-40 h-32" aria-hidden="true">
            {/* Subtle grid lines */}
            <path
              d="M40 15V135M80 15V135M120 15V135M160 15V135M20 45H180M20 75H180M20 105H180"
              stroke="rgba(16,185,129,0.12)"
              strokeWidth="1"
            />
            {/* Snake path */}
            <path
              d="M36 105 H92 C106 105 106 75 92 75 H68 C54 75 54 45 68 45 H122"
              fill="none"
              stroke="#10B981"
              strokeWidth="18"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Snake head */}
            <circle cx="126" cy="45" r="11" fill="#34D399" />
            <circle cx="129" cy="41" r="2.2" fill="#090D16" />
            <circle cx="129" cy="49" r="2.2" fill="#090D16" />
            {/* Target golden orb */}
            <circle cx="164" cy="45" r="16" fill="rgba(251,191,36,0.16)" />
            <circle cx="164" cy="45" r="8" fill="#FBBF24" />
            <circle cx="161" cy="42" r="2.2" fill="#FEF3C7" />
          </svg>
        </div>
      </div>

      {/* Stages Grid */}
      <section className="mt-8">
        <div className="flex items-baseline justify-between gap-4 mb-4">
          <h2 className="font-display text-xl font-bold text-slate-100">
            اختر المرحلة
          </h2>
          <span className="text-xs text-slate-400">
            تم فتح {saveData.unlockedStage} من {STAGES.length} مراحل
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {STAGES.map((stage) => {
            const isUnlocked = stage.id <= saveData.unlockedStage;
            const prog = saveData.stages[stage.id];
            const stars = prog?.stars ?? 0;

            return (
              <button
                key={stage.id}
                type="button"
                disabled={!isUnlocked}
                onClick={() => onStartStage(stage.id)}
                className={`group text-right rounded-xl p-5 border transition-colors flex flex-col justify-between min-h-[156px] ${
                  isUnlocked
                    ? 'bg-[#121D22] border-white/10 hover:border-emerald-400/50 hover:bg-[#16242A] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400'
                    : 'bg-[#0E161A] border-white/5 opacity-60 cursor-not-allowed'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-base font-bold text-slate-100">
                      0{stage.id}. {stage.name}
                    </span>

                    {isUnlocked ? (
                      <div className="flex items-center gap-0.5" aria-label={`${stars} من 3 نجوم`}>
                        {[1, 2, 3].map((s) => (
                          <Star
                            key={s}
                            className={`w-4 h-4 ${
                              s <= stars
                                ? 'text-amber-400 fill-amber-400'
                                : 'text-slate-700'
                            }`}
                          />
                        ))}
                      </div>
                    ) : (
                      <Lock className="w-4 h-4 text-slate-500 shrink-0" />
                    )}
                  </div>

                  <p className="mt-1.5 text-sm text-slate-400 leading-relaxed">
                    {stage.description}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between text-xs text-slate-400">
                  <span>
                    الهدف:{' '}
                    <strong className="font-mono-num text-slate-200">
                      {stage.targetOrbs}
                    </strong>{' '}
                    كرة
                  </span>
                  <span>
                    {prog?.bestScore ? (
                      <>
                        الأفضل:{' '}
                        <strong className="font-mono-num text-emerald-400">
                          {prog.bestScore}
                        </strong>
                      </>
                    ) : isUnlocked ? (
                      <span className="text-emerald-400 font-medium group-hover:underline">
                        العب الآن
                      </span>
                    ) : (
                      <span>مقفلة</span>
                    )}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Orb Types & Controls Guide */}
      <section className="mt-8 pt-6 border-t border-white/10 grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <h3 className="font-display text-base font-bold text-slate-100 mb-3">
            أنواع الكرات داخل الساحة
          </h3>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="flex items-center gap-3">
              <span
                className="w-4 h-4 rounded-full bg-emerald-500 shrink-0"
                aria-hidden="true"
              />
              <div>
                <div className="font-medium text-slate-200">الكرة الخضراء</div>
                <div className="text-xs text-slate-400">+10 نقاط · +1 هدف</div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span
                className="w-4 h-4 rotate-45 bg-amber-400 shrink-0"
                aria-hidden="true"
              />
              <div>
                <div className="font-medium text-slate-200">الكرة الذهبية</div>
                <div className="text-xs text-slate-400">+30 نقطة · +2 هدف</div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span
                className="w-4 h-4 rotate-45 border-2 border-sky-300 bg-sky-500 shrink-0"
                aria-hidden="true"
              />
              <div>
                <div className="font-medium text-slate-200">كرة الجليد</div>
                <div className="text-xs text-slate-400">تبطئ السرعة 5 ثوانٍ</div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span
                className="w-4 h-4 rounded-sm bg-red-600 border border-red-300 shrink-0"
                aria-hidden="true"
              />
              <div>
                <div className="font-medium text-slate-200">كرة الخطر</div>
                <div className="text-xs text-slate-400">تجنب لمسها تماماً</div>
              </div>
            </div>
          </div>
        </div>

        <div>
          <h3 className="font-display text-base font-bold text-slate-100 mb-3">
            طريقة التحكم
          </h3>
          <div className="space-y-2 text-sm text-slate-300">
            <p>
              <strong className="text-slate-100">لوحة المفاتيح:</strong> الأسهم أو مفاتيح{' '}
              <span className="font-mono-num text-emerald-400">W A S D</span> للتحرك، ومفتاح{' '}
              <span className="font-mono-num text-emerald-400">Space</span> للإيقاف المؤقت.
            </p>
            <p>
              <strong className="text-slate-100">شاشات اللمس:</strong> مرّر إصبعك فوق الساحة أو استخدم أزرار الاتجاه السفلية.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
