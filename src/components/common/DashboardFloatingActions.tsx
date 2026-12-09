import React, { useState, useEffect, useRef } from 'react';
import { Plus, FileText, Receipt, UserPlus, X, FileDown } from 'lucide-react';

interface DashboardFloatingActionsProps {
  onOpenCreateInvoice: () => void;
  onOpenCreateExpense: () => void;
  onOpenCreateContact: () => void;
  onOpenMasterPdf?: () => void;
}

export const DashboardFloatingActions: React.FC<DashboardFloatingActionsProps> = ({
  onOpenCreateInvoice,
  onOpenCreateExpense,
  onOpenCreateContact,
  onOpenMasterPdf,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const actions = [
    {
      id: 'contact',
      label: 'Add New Contact',
      icon: UserPlus,
      color: 'bg-blue-600 hover:bg-blue-500 text-white',
      badgeColor: 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800',
      onClick: () => {
        setIsOpen(false);
        onOpenCreateContact();
      },
    },
    {
      id: 'expense',
      label: 'Log Expense',
      icon: Receipt,
      color: 'bg-rose-600 hover:bg-rose-500 text-white',
      badgeColor: 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800',
      onClick: () => {
        setIsOpen(false);
        onOpenCreateExpense();
      },
    },
    {
      id: 'invoice',
      label: 'Create New Invoice',
      icon: FileText,
      color: 'bg-emerald-600 hover:bg-emerald-500 text-white',
      badgeColor: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
      onClick: () => {
        setIsOpen(false);
        onOpenCreateInvoice();
      },
    },
    ...(onOpenMasterPdf ? [{
      id: 'master-pdf',
      label: 'Take All Software PDF',
      icon: FileDown,
      color: 'bg-rose-600 hover:bg-rose-500 text-white',
      badgeColor: 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800 font-bold',
      onClick: () => {
        setIsOpen(false);
        onOpenMasterPdf();
      },
    }] : []),
  ];

  return (
    <div 
      ref={containerRef} 
      className="fixed bottom-6 right-6 z-40 sm:bottom-8 sm:right-8 flex flex-col items-end no-print"
    >
      {/* Dimmed backdrop when FAB menu is opened */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-slate-950/30 backdrop-blur-[2px] z-30 transition-opacity animate-in fade-in duration-200"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Floating Action Menu Items (expands upwards) */}
      <div 
        className={`flex flex-col items-end gap-3 mb-3 z-40 transition-all duration-300 ${
          isOpen 
            ? 'opacity-100 translate-y-0 pointer-events-auto' 
            : 'opacity-0 translate-y-4 pointer-events-none'
        }`}
      >
        {actions.map((action, index) => {
          const Icon = action.icon;
          return (
            <div 
              key={action.id}
              className="flex items-center gap-3 transition-transform duration-200 hover:scale-[1.02]"
              style={{
                transitionDelay: isOpen ? `${index * 40}ms` : '0ms'
              }}
            >
              {/* Label Pill */}
              <button
                onClick={action.onClick}
                className="ios-glass px-3.5 py-1.5 rounded-full text-xs font-semibold text-slate-800 dark:text-slate-100 shadow-lg border border-slate-200/80 dark:border-slate-700/80 hover:bg-white dark:hover:bg-slate-800 transition-colors cursor-pointer select-none"
              >
                {action.label}
              </button>

              {/* Action Button */}
              <button
                onClick={action.onClick}
                className={`w-11 h-11 rounded-full flex items-center justify-center shadow-lg transition-transform active:scale-90 ${action.color}`}
                title={action.label}
              >
                <Icon className="w-5 h-5" />
              </button>
            </div>
          );
        })}
      </div>

      {/* Main Floating Trigger Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`z-40 w-14 h-14 rounded-full flex items-center justify-center shadow-xl transition-all duration-300 active:scale-95 border border-white/20 dark:border-slate-700/50 ${
          isOpen
            ? 'bg-slate-800 dark:bg-slate-700 text-white rotate-45'
            : 'bg-[#007AFF] hover:bg-blue-600 text-white hover:shadow-blue-500/25'
        }`}
        aria-label="Quick Action Menu"
        title={isOpen ? 'Close Quick Actions' : 'Quick Actions'}
      >
        <Plus className="w-6 h-6 transition-transform duration-300" />
      </button>
    </div>
  );
};
