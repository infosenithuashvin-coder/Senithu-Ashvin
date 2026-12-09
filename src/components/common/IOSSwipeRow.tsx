import React, { useState, useRef } from 'react';
import { Trash2 } from 'lucide-react';

interface IOSSwipeRowProps {
  onDelete: () => void;
  children: React.ReactNode;
  deleteLabel?: string;
}

export const IOSSwipeRow: React.FC<IOSSwipeRowProps> = ({ onDelete, children, deleteLabel = 'Delete' }) => {
  const [isSwiped, setIsSwiped] = useState(false);
  const touchStartX = useRef<number>(0);
  const touchEndX = useRef<number>(0);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.targetTouches[0].clientX;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    touchEndX.current = e.targetTouches[0].clientX;
  };

  const handleTouchEnd = () => {
    const diff = touchStartX.current - touchEndX.current;
    if (diff > 50) {
      setIsSwiped(true); // Swipe left reveals delete
    } else if (diff < -30) {
      setIsSwiped(false); // Swipe right closes
    }
  };

  return (
    <div 
      className="relative overflow-hidden group select-none border-b border-slate-100 dark:border-slate-800/80 last:border-none"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Background iOS Delete Action Button (#FF3B30) */}
      <div 
        className="absolute inset-y-0 right-0 w-28 bg-[#FF3B30] text-white flex flex-col items-center justify-center font-semibold text-xs gap-1 cursor-pointer z-10 shadow-inner transition-all hover:bg-red-600 active:bg-red-700 px-2 text-center select-none"
        onClick={(e) => {
          e.stopPropagation();
          onDelete();
          setIsSwiped(false);
        }}
      >
        <Trash2 className="w-4 h-4 text-white" />
        <span>{deleteLabel}</span>
      </div>

      {/* Foreground Content with iOS slide transition */}
      <div 
        className={`relative z-20 bg-white dark:bg-slate-900 transition-transform duration-300 ease-out ${isSwiped ? '-translate-x-28' : 'translate-x-0'}`}
        onClick={() => {
          if (isSwiped) setIsSwiped(false);
        }}
      >
        {children}

        {/* Quick reveal hint on desktop hover */}
        <div className="absolute right-3 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity no-print">
          <button
            onClick={(e) => {
              e.stopPropagation();
              setIsSwiped(!isSwiped);
            }}
            className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 px-2 py-1 rounded-md font-medium border border-slate-200 dark:border-slate-700 shadow-2xs transition-colors"
            title="iOS Swipe Delete"
          >
            {isSwiped ? 'Close ✕' : 'Swipe 👈'}
          </button>
        </div>
      </div>
    </div>
  );
};
