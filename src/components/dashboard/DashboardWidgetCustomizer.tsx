import React, { useState, useEffect } from 'react';
import { X, SlidersHorizontal, Check, Eye, EyeOff, RotateCcw } from 'lucide-react';

export interface WidgetSetting {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
}

const DEFAULT_WIDGETS: WidgetSetting[] = [
  { id: 'banner', name: 'Welcome & Tourism CFO Banner', description: 'Real-time ledger status and quick actions', enabled: true },
  { id: 'tourism_overview', name: 'Tourism & Tour Bookings Pipeline', description: 'Active tour departures, tourist passenger count, and fleet status', enabled: true },
  { id: 'key_financial_metrics', name: 'Key Financial Metrics', description: 'Real-time Cash at Bank, Accounts Receivable, and Accounts Payable totals from AccountingContext', enabled: true },
  { id: 'metrics', name: 'Core Financial Metrics Cards', description: 'Cash on hand, Receivables, Net Profit, and Tax Clearing', enabled: true },
  { id: 'burn_rate', name: 'Burn Rate & Runway Metric', description: 'Monthly cash burn velocity and estimated runway', enabled: true },
  { id: 'ar_aging', name: 'Accounts Receivable Aging', description: 'Detailed breakdown of overdue invoices by aging brackets', enabled: true },
  { id: 'bank_feed', name: 'AI Bank Feed Matching Queue', description: 'Unreconciled bank transactions with 1-click AI match', enabled: true },
  { id: 'pnl_flow', name: 'P&L Performance Flow Waterfall', description: 'Revenue, Cost of Sales, and Operating Expenses breakdown', enabled: true },
  { id: 'ai_insights', name: 'AI Bookkeeper Alerts & Insights', description: 'Automated health rating and controller recommendations', enabled: true },
  { id: 'recent_invoices', name: 'Recent Invoices Pipeline', description: 'Latest customer invoices and collection statuses', enabled: true },
  { id: 'quick_stats', name: 'Quick Stats (IndexedDB Cached)', description: 'Calculates Total Receivables and Unreconciled Expenses from IndexedDB local storage', enabled: true },
  { id: 'currency_trends', name: 'Currency Trends (30-Day Recharts)', description: 'Visualizes base currency exchange rate fluctuations over the past 30 days using Recharts', enabled: true },
  { id: 'cash_flow_forecast', name: '90-Day Cash Flow Forecast', description: 'Projects upcoming bank balances and liquidity trends using historical income/burn patterns', enabled: true },
];

const STORAGE_KEY = 'ledgerpulse_dashboard_widgets_v1';

export const useDashboardWidgets = () => {
  const [widgets, setWidgets] = useState<WidgetSetting[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        // Merge with defaults in case new widgets were added
        return DEFAULT_WIDGETS.map(def => {
          const found = parsed.find((p: WidgetSetting) => p.id === def.id);
          return found ? { ...def, enabled: found.enabled } : def;
        });
      }
    } catch {
      // fallback
    }
    return DEFAULT_WIDGETS;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(widgets));
    } catch {
      // ignore
    }
  }, [widgets]);

  const toggleWidget = (id: string) => {
    setWidgets(prev => prev.map(w => w.id === id ? { ...w, enabled: !w.enabled } : w));
  };

  const resetWidgets = () => {
    setWidgets(DEFAULT_WIDGETS);
  };

  const isWidgetEnabled = (id: string) => {
    const w = widgets.find(item => item.id === id);
    return w ? w.enabled : true;
  };

  return { widgets, toggleWidget, resetWidgets, isWidgetEnabled };
};

interface DashboardWidgetCustomizerProps {
  isOpen: boolean;
  onClose: () => void;
  widgets: WidgetSetting[];
  onToggle: (id: string) => void;
  onReset: () => void;
}

export const DashboardWidgetCustomizerModal: React.FC<DashboardWidgetCustomizerProps> = ({
  isOpen,
  onClose,
  widgets,
  onToggle,
  onReset,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full shadow-xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-5 h-5 text-emerald-400" />
            <h2 className="font-bold text-base">Customize Dashboard Widgets</h2>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4 max-h-[65vh] overflow-y-auto">
          <p className="text-xs text-slate-500">
            Select which financial metrics and widgets appear on your home dashboard. Changes are saved instantly.
          </p>

          <div className="space-y-2.5">
            {widgets.map(w => (
              <div
                key={w.id}
                onClick={() => onToggle(w.id)}
                className={`flex items-center justify-between p-3.5 rounded-xl border cursor-pointer transition-all ${
                  w.enabled
                    ? 'border-emerald-200 bg-emerald-50/40 text-slate-900'
                    : 'border-slate-200 bg-slate-50 text-slate-400'
                }`}
              >
                <div>
                  <div className="font-semibold text-xs flex items-center gap-2">
                    <span className={w.enabled ? 'text-slate-900' : 'text-slate-500'}>{w.name}</span>
                  </div>
                  <div className={`text-[11px] mt-0.5 ${w.enabled ? 'text-slate-600' : 'text-slate-400'}`}>
                    {w.description}
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className={`text-xs flex items-center gap-1 font-medium ${w.enabled ? 'text-emerald-700' : 'text-slate-400'}`}>
                    {w.enabled ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                    {w.enabled ? 'Visible' : 'Hidden'}
                  </span>
                  <div className={`w-5 h-5 rounded-md flex items-center justify-center transition-colors ${
                    w.enabled ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-400'
                  }`}>
                    {w.enabled && <Check className="w-3.5 h-3.5" />}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
          <button
            onClick={onReset}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded-xl hover:bg-slate-100 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset to Default</span>
          </button>

          <button
            onClick={onClose}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs rounded-xl shadow-xs transition-colors"
          >
            Save & Apply
          </button>
        </div>
      </div>
    </div>
  );
};
