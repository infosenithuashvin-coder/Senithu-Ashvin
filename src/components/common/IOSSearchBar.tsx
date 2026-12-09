import React, { useState, useRef } from 'react';
import { Search, X } from 'lucide-react';

interface IOSSearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

export const IOSSearchBar: React.FC<IOSSearchBarProps> = ({
  value,
  onChange,
  placeholder = 'Search...',
  className = '',
}) => {
  const [isFocused, setIsFocused] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleClear = () => {
    onChange('');
    inputRef.current?.focus();
  };

  const handleCancel = () => {
    onChange('');
    setIsFocused(false);
    setIsExpanded(false);
    inputRef.current?.blur();
  };

  const handleExpand = () => {
    setIsExpanded(true);
    setTimeout(() => {
      inputRef.current?.focus();
    }, 50);
  };

  return (
    <div className={`relative flex items-center transition-all duration-300 ease-out ${className}`}>
      {/* If collapsed and empty, provide a quick-open button */}
      {!isExpanded && !value ? (
        <button
          onClick={handleExpand}
          className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800/80 hover:bg-slate-200/80 dark:hover:bg-slate-700/80 text-slate-500 dark:text-slate-400 text-xs font-medium border border-slate-200/60 dark:border-slate-700/60 transition-all shadow-2xs group"
          title="Search (tap to expand)"
        >
          <Search className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-700 dark:group-hover:text-slate-200 transition-colors" />
          <span className="hidden xs:inline">{placeholder}</span>
          <span className="xs:hidden">Search</span>
        </button>
      ) : (
        <div className="flex items-center gap-2 w-full animate-in fade-in duration-200">
          <div className="relative flex-1">
            {/* iOS Magnifying Glass Icon */}
            <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />

            {/* iOS Native Search Field */}
            <input
              ref={inputRef}
              type="text"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              onFocus={() => {
                setIsFocused(true);
                setIsExpanded(true);
              }}
              placeholder={placeholder}
              className="w-full pl-9 pr-8 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800/90 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 text-xs border border-transparent focus:border-blue-500/50 dark:focus:border-blue-400/50 focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all duration-200 shadow-inner"
            />

            {/* iOS Clear Button (Circle with X) */}
            {value && (
              <button
                type="button"
                onClick={handleClear}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-slate-300 dark:bg-slate-600 hover:bg-slate-400 dark:hover:bg-slate-500 text-slate-600 dark:text-slate-200 flex items-center justify-center transition-colors"
                title="Clear search"
              >
                <X className="w-2.5 h-2.5" />
              </button>
            )}
          </div>

          {/* iOS Cancel Button that animates into view */}
          <button
            type="button"
            onClick={handleCancel}
            className="text-xs font-semibold text-[#007AFF] hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 transition-colors select-none shrink-0 px-1"
          >
            Cancel
          </button>
        </div>
      )}
    </div>
  );
};
