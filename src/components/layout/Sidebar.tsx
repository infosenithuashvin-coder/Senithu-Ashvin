import React from 'react';
import { 
  LayoutDashboard, 
  Compass,
  FileText, 
  Receipt, 
  Landmark, 
  BarChart3, 
  BookOpen, 
  Users, 
  Sparkles,
  ShieldCheck, 
  CreditCard,
  Target,
  Clock,
  Download,
  Sliders
} from 'lucide-react';
import { motion } from 'motion/react';
import { useAccounting } from '../../context/AccountingContext';
import { useAppAnimation } from '../../context/AnimationContext';
import { Mark95Logo } from '../common/Mark95Logo';

export type NavTab = 
  | 'dashboard' 
  | 'tours'
  | 'invoices' 
  | 'expenses' 
  | 'budgets'
  | 'banking' 
  | 'payments'
  | 'reports' 
  | 'accounts' 
  | 'contacts'
  | 'activity'
  | 'admin';

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onOpenAiDrawer: () => void;
  onOpenInstallModal?: () => void;
  onOpenItinerarySuite?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  onOpenAiDrawer,
  onOpenInstallModal,
  onOpenItinerarySuite,
}) => {
  const { summary, invoices, gatewayTransactions, expenses, categoryBudgets, tourBookings } = useAccounting();
  const { settings: animSettings, animationsEnabled } = useAppAnimation();

  const unpaidInvoicesCount = invoices.filter(
    inv => inv.status !== 'paid' && inv.status !== 'void'
  ).length;

  const activeToursCount = tourBookings.filter(
    b => b.status === 'confirmed' || b.status === 'in-progress'
  ).length;

  const successfulGatewayTxCount = gatewayTransactions.filter(t => t.status === 'succeeded').length;

  // Calculate over budget count
  const overBudgetCount = Object.entries(categoryBudgets).filter(([category, limit]) => {
    const spent = expenses
      .filter(e => e.category === category)
      .reduce((s, e) => s + e.baseCurrencyTotal, 0);
    return spent > limit;
  }).length;

  const navItems = [
    {
      id: 'dashboard' as NavTab,
      label: 'Tour Dashboard',
      icon: LayoutDashboard,
      badge: null,
    },
    {
      id: 'tours' as NavTab,
      label: 'Tours & Bookings',
      icon: Compass,
      badge: activeToursCount > 0 ? activeToursCount : null,
      badgeColor: 'bg-emerald-100 text-emerald-800',
    },
    {
      id: 'invoices' as NavTab,
      label: 'Tour Invoices',
      icon: FileText,
      badge: unpaidInvoicesCount > 0 ? unpaidInvoicesCount : null,
      badgeColor: 'bg-emerald-100 text-emerald-800',
    },
    {
      id: 'expenses' as NavTab,
      label: 'Tour Expenses & Bills',
      icon: Receipt,
      badge: null,
    },
    {
      id: 'budgets' as NavTab,
      label: 'Budget Tracking',
      icon: Target,
      badge: overBudgetCount > 0 ? overBudgetCount : null,
      badgeColor: 'bg-red-100 text-red-800',
    },
    {
      id: 'banking' as NavTab,
      label: 'Bank Feeds & Statements',
      icon: Landmark,
      badge: summary.unreconciledCount > 0 ? summary.unreconciledCount : null,
      badgeColor: 'bg-amber-100 text-amber-800',
    },
    {
      id: 'payments' as NavTab,
      label: 'Online Tourist Pay',
      icon: CreditCard,
      badge: successfulGatewayTxCount > 0 ? successfulGatewayTxCount : null,
      badgeColor: 'bg-indigo-100 text-indigo-800',
    },
    {
      id: 'reports' as NavTab,
      label: 'Financial Reports',
      icon: BarChart3,
      badge: null,
    },
    {
      id: 'accounts' as NavTab,
      label: 'Chart of Accounts',
      icon: BookOpen,
      badge: null,
    },
    {
      id: 'contacts' as NavTab,
      label: 'Tourists & Directory',
      icon: Users,
      badge: null,
    },
    {
      id: 'activity' as NavTab,
      label: 'Activity & Audit Log',
      icon: Clock,
      badge: null,
    },
    {
      id: 'admin' as NavTab,
      label: 'Administrator Studio',
      icon: Sliders,
      badge: null,
    },
  ];

  return (
    <aside className="no-print w-64 bg-slate-900 text-slate-300 flex flex-col shrink-0 min-h-[calc(100vh-4rem)] border-r border-slate-800">
      
      {/* Sidebar Logo Header */}
      <div className="p-4 border-b border-slate-800 bg-slate-950/40">
        <Mark95Logo size="md" />
      </div>

      {/* Navigation Group */}
      <div className="p-3">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 px-3 py-2">
          Command Center
        </div>
        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <motion.button
                key={item.id}
                whileTap={animationsEnabled ? { scale: 0.985 } : undefined}
                onClick={() => onSelectTab(item.id)}
                className={`relative w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'text-white font-semibold'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId={animSettings.enableAmbientMotion && animationsEnabled ? 'sidebarActiveIndicator' : undefined}
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-lg bg-emerald-600 shadow-xs"
                  />
                )}
                <div className="relative z-10 flex items-center gap-3">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </div>
                {item.badge !== null && (
                  <span
                    className={`relative z-10 text-[11px] font-bold px-2 py-0.5 rounded-full ${
                      isActive ? 'bg-emerald-700 text-white' : item.badgeColor
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </motion.button>
            );
          })}
          {onOpenItinerarySuite && (
            <button
              type="button"
              onClick={onOpenItinerarySuite}
              className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-semibold text-emerald-300 hover:bg-slate-800 hover:text-emerald-200 transition-colors cursor-pointer border border-emerald-500/30 mt-2"
            >
              <div className="flex items-center gap-3">
                <Compass className="w-4 h-4 text-emerald-400" />
                <span>Itinerary Suite</span>
              </div>
              <span className="text-[10px] uppercase tracking-wider text-emerald-400">Suite</span>
            </button>
          )}
        </nav>
      </div>

      {/* AI Assistant Banner in Sidebar */}
      <div className="mt-auto p-4 border-t border-slate-800">
        <div className="bg-slate-800 rounded-xl p-3 border border-slate-700 text-left">
          <div className="flex items-center gap-2 mb-1.5">
            <div className="w-6 h-6 rounded-md bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
              <Sparkles className="w-3.5 h-3.5" />
            </div>
            <span className="text-xs font-bold text-white">AI Bookkeeper Active</span>
          </div>
          <p className="text-[11px] text-slate-400 mb-2.5 leading-relaxed">
            Auto-categorizing bank feeds & scanning receipts with Gemini 3.8 Flash.
          </p>
          <button
            onClick={onOpenAiDrawer}
            className="w-full text-center py-1.5 px-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-lg transition-colors shadow-xs"
          >
            Open CFO Insights
          </button>
        </div>

        {/* Direct App Installer Quick Access */}
        {onOpenInstallModal && (
          <div className="mt-3">
            <button
              onClick={onOpenInstallModal}
              className="w-full py-2.5 px-3 bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold rounded-xl transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer transform active:scale-95"
              title="Direct App Installer: Run standalone on Windows, Mac, Linux & Mobile"
            >
              <Download className="w-3.5 h-3.5 animate-bounce" />
              <span>Direct App Installer</span>
            </button>
            <div className="text-[10px] text-center text-slate-400 mt-1 font-medium">
              Win · Mac · Linux · Mobile
            </div>
          </div>
        )}

        {/* Audit Status */}
        <div className="mt-3 flex items-center gap-2 text-[11px] text-slate-400 px-1">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
          <span>Double-Entry Compliant (GAAP)</span>
        </div>
      </div>

    </aside>
  );
};
