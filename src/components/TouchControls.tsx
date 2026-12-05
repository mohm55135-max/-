import React from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from 'lucide-react';
import { Direction } from '../types/game';

interface TouchControlsProps {
  onDirection: (dir: Direction) => void;
}

export const TouchControls: React.FC<TouchControlsProps> = ({ onDirection }) => {
  const btnClass =
    'flex items-center justify-center w-14 h-12 rounded-xl bg-[#162329] active:bg-emerald-600/40 border border-white/15 text-slate-100 transition-colors touch-manipulation select-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400';

  return (
    <div
      dir="ltr"
      className="mt-4 flex flex-col items-center gap-2 lg:hidden"
      aria-label="أزرار التحكم بالاتجاه"
    >
      <button
        type="button"
        onClick={() => onDirection('UP')}
        aria-label="أعلى"
        className={btnClass}
      >
        <ChevronUp className="w-6 h-6" />
      </button>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => onDirection('LEFT')}
          aria-label="يسار"
          className={btnClass}
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
        <button
          type="button"
          onClick={() => onDirection('DOWN')}
          aria-label="أسفل"
          className={btnClass}
        >
          <ChevronDown className="w-6 h-6" />
        </button>
        <button
          type="button"
          onClick={() => onDirection('RIGHT')}
          aria-label="يمين"
          className={btnClass}
        >
          <ChevronRight className="w-6 h-6" />
        </button>
      </div>
    </div>
  );
};
