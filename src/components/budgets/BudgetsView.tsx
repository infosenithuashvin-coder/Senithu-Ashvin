import React, { useState } from 'react';
import { 
  Target, 
  TrendingUp, 
  TrendingDown, 
  AlertTriangle, 
  CheckCircle2, 
  Edit2, 
  Sparkles, 
  RefreshCw, 
  DollarSign, 
  PieChart, 
  Sliders, 
  Check, 
  X,
  Info,
  Bell,
  Mail,
  Send,
  ShieldAlert
} from 'lucide-react';
import { useAccounting } from '../../context/AccountingContext';
import { ExpenseCategory } from '../../types/accounting';

export const BudgetsView: React.FC = () => {
  const { 
    categoryBudgets, 
    updateCategoryBudget, 
    resetBudgetsToDefault, 
    expenses, 
    formatMoney, 
    company,
    budgetAlertSettings,
    budgetAlertLogs,
    updateBudgetAlertSettings,
    acknowledgeBudgetAlert,
    sendTestBudgetAlert
  } = useAccounting();

  const [editingCategory, setEditingCategory] = useState<ExpenseCategory | null>(null);
  const [editLimitValue, setEditLimitValue] = useState<string>('');
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [testCategory, setTestCategory] = useState<ExpenseCategory>('Software & Subscriptions');
  const [testThreshold, setTestThreshold] = useState<80 | 95>(80);

  // Calculate actual spending per category (in base currency)
  const categorySpending = expenses.reduce((acc, exp) => {
    acc[exp.category] = (acc[exp.category] || 0) + exp.baseCurrencyTotal;
    return acc;
  }, {} as Record<string, number>);

  const allCategories: ExpenseCategory[] = [
    'Office Supplies',
    'Software & Subscriptions',
    'Travel & Meals',
    'Advertising & Marketing',
    'Utilities & Phone',
    'Professional Services',
    'Hardware & Equipment',
    'Rent & Lease',
    'Contractors',
    'Bank Fees',
    'Motor Vehicle',
    'Insurance',
    'Other Expenses',
  ];

  const totalBudget = Object.values(categoryBudgets).reduce((sum, val) => sum + val, 0);
  const totalActual = Object.values(categorySpending).reduce((sum, val) => sum + val, 0);
  const totalVariance = totalBudget - totalActual;
  const overallUtilization = totalBudget > 0 ? (totalActual / totalBudget) * 100 : 0;

  const handleOpenEdit = (category: ExpenseCategory, currentLimit: number) => {
    setEditingCategory(category);
    setEditLimitValue(currentLimit.toString());
  };

  const handleSaveLimit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCategory) return;
    const num = parseFloat(editLimitValue);
    if (!isNaN(num) && num >= 0) {
      updateCategoryBudget(editingCategory, num);
      setSuccessMessage(`Updated monthly budget for ${editingCategory} to ${formatMoney(num)}`);
      setTimeout(() => setSuccessMessage(null), 3000);
    }
    setEditingCategory(null);
  };

  const handleAutoOptimize = () => {
    allCategories.forEach(cat => {
      const actual = categorySpending[cat] || 0;
      const recommended = Math.max(Math.round(actual * 1.15), 250);
      updateCategoryBudget(cat, recommended);
    });
    setSuccessMessage('Successfully optimized all monthly budgets based on recent actual expenditures + 15% buffer.');
    setTimeout(() => setSuccessMessage(null), 4000);
  };

  const handleTestAlertSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendTestBudgetAlert(testCategory, testThreshold);
    setSuccessMessage(`Simulated automated alert dispatched to ${budgetAlertSettings.emailAddress} for ${testCategory} (${testThreshold}% threshold).`);
    setTimeout(() => setSuccessMessage(null), 4000);
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Target className="w-5 h-5 text-indigo-600" />
            <span>Monthly Budget Tracking & Spending Alerts</span>
          </h1>
          <p className="text-xs text-slate-500">
            Monitor operating expenditures against monthly budget allocations in {company.currency} with automated notifications
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleAutoOptimize}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg text-xs font-bold transition-colors border border-indigo-200"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI Auto-Optimize Budgets</span>
          </button>

          <button
            onClick={() => {
              resetBudgetsToDefault();
              setSuccessMessage('Reset all category budgets to factory recommendations.');
              setTimeout(() => setSuccessMessage(null), 3000);
            }}
            className="flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-medium border border-slate-200 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5 text-slate-500" />
            <span>Reset Defaults</span>
          </button>
        </div>
      </div>

      {successMessage && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {/* Aggregate KPI Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
          <div className="text-xs font-medium text-slate-500 uppercase">Total Monthly Budget</div>
          <div className="text-xl font-bold text-slate-900 font-mono-numbers mt-1">
            {formatMoney(totalBudget)}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">Across 13 expense categories</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
          <div className="text-xs font-medium text-slate-500 uppercase">Actual Spend (MTD)</div>
          <div className="text-xl font-bold text-indigo-600 font-mono-numbers mt-1">
            {formatMoney(totalActual)}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            {overallUtilization.toFixed(1)}% of total budget utilized
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
          <div className="text-xs font-medium text-slate-500 uppercase">Budget Variance</div>
          <div className={`text-xl font-bold font-mono-numbers mt-1 ${totalVariance >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
            {formatMoney(Math.abs(totalVariance))} {totalVariance >= 0 ? 'Under' : 'Over'}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            {totalVariance >= 0 ? 'Remaining headroom' : 'Exceeded budget limit'}
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
          <div className="text-xs font-medium text-slate-500 uppercase">Active Alerts</div>
          <div className="flex items-center gap-2 mt-1.5">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-100 text-amber-800 rounded-full text-xs font-bold">
              <ShieldAlert className="w-3.5 h-3.5" /> {budgetAlertLogs.filter(a => a.status === 'active').length} Unacknowledged
            </span>
          </div>
          <div className="text-[11px] text-slate-400 mt-1">80% & 95% threshold triggers</div>
        </div>
      </div>

      {/* Overall Progress Bar */}
      <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs space-y-3">
        <div className="flex justify-between items-center text-xs font-semibold text-slate-700">
          <span>Overall Monthly Budget Utilization</span>
          <span className="font-mono-numbers">{overallUtilization.toFixed(1)}% ({formatMoney(totalActual)} / {formatMoney(totalBudget)})</span>
        </div>
        <div className="w-full bg-slate-100 h-3 rounded-full overflow-hidden">
          <div 
            className={`h-full transition-all duration-500 rounded-full ${
              overallUtilization > 100 ? 'bg-rose-500' : overallUtilization > 80 ? 'bg-amber-500' : 'bg-indigo-600'
            }`}
            style={{ width: `${Math.min(overallUtilization, 100)}%` }}
          />
        </div>
      </div>

      {/* Automated Email & Notification Alert Settings & Logs */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Settings Card */}
        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs space-y-4 lg:col-span-1">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Bell className="w-4 h-4 text-indigo-600" />
              <span>Automated Alert Rules</span>
            </h2>
            <label className="relative inline-flex items-center cursor-pointer">
              <input 
                type="checkbox" 
                checked={budgetAlertSettings.enabled}
                onChange={e => updateBudgetAlertSettings({ enabled: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600"></div>
            </label>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Recipient Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                <input 
                  type="email"
                  value={budgetAlertSettings.emailAddress}
                  onChange={e => updateBudgetAlertSettings({ emailAddress: e.target.value })}
                  placeholder="finance@company.com"
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-900 focus:bg-white focus:outline-indigo-600"
                />
              </div>
            </div>

            <div className="space-y-2.5 pt-1">
              <span className="block text-xs font-bold text-slate-700">Trigger Thresholds</span>
              
              <label className="flex items-center gap-2.5 p-2.5 rounded-lg border border-slate-100 bg-slate-50/60 hover:bg-slate-50 cursor-pointer">
                <input 
                  type="checkbox"
                  checked={budgetAlertSettings.alertAt80}
                  onChange={e => updateBudgetAlertSettings({ alertAt80: e.target.checked })}
                  className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500"
                />
                <div className="text-xs">
                  <strong className="text-slate-900 block">80% Warning Threshold</strong>
                  <span className="text-slate-500 text-[11px]">Notify when category spending reaches 80% of budget</span>
                </div>
              </label>

              <label className="flex items-center gap-2.5 p-2.5 rounded-lg border border-slate-100 bg-slate-50/60 hover:bg-slate-50 cursor-pointer">
                <input 
                  type="checkbox"
                  checked={budgetAlertSettings.alertAt95}
                  onChange={e => updateBudgetAlertSettings({ alertAt95: e.target.checked })}
                  className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500"
                />
                <div className="text-xs">
                  <strong className="text-slate-900 block">95% Critical Threshold</strong>
                  <span className="text-slate-500 text-[11px]">Immediate alert when spending crosses 95% limit</span>
                </div>
              </label>
            </div>

            {/* Test Simulation Form */}
            <div className="pt-3 border-t border-slate-100 space-y-3">
              <span className="block text-xs font-bold text-slate-700">Simulate / Test Alert</span>
              <form onSubmit={handleTestAlertSubmit} className="space-y-2.5">
                <select
                  value={testCategory}
                  onChange={e => setTestCategory(e.target.value as ExpenseCategory)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-800"
                >
                  {allCategories.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>

                <div className="flex gap-2">
                  <select
                    value={testThreshold}
                    onChange={e => setTestThreshold(Number(e.target.value) as any)}
                    className="w-1/2 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-800"
                  >
                    <option value={80}>80% Warning</option>
                    <option value={95}>95% Critical</option>
                  </select>

                  <button
                    type="submit"
                    className="w-1/2 flex items-center justify-center gap-1.5 px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold transition-colors shadow-xs"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Send Test</span>
                  </button>
                </div>
              </form>
            </div>

          </div>
        </div>

        {/* Triggered Alerts & Notification Logs */}
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden flex flex-col lg:col-span-2">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Triggered Budget Alert Logs</h2>
              <p className="text-[11px] text-slate-500">Automated email and in-app notifications generated when thresholds are exceeded</p>
            </div>
            <span className="px-2.5 py-1 bg-indigo-100 text-indigo-800 rounded-full text-xs font-bold">
              {budgetAlertLogs.length} Total Logs
            </span>
          </div>

          <div className="divide-y divide-slate-100 flex-1 overflow-y-auto max-h-[460px]">
            {budgetAlertLogs.length === 0 ? (
              <div className="p-12 text-center text-slate-400 text-xs">
                No budget alerts triggered yet. Alerts will appear here when category spending crosses 80% or 95%.
              </div>
            ) : (
              budgetAlertLogs.map(log => {
                const isCritical = log.threshold >= 95;
                const isResolved = log.status === 'acknowledged';

                return (
                  <div key={log.id} className="p-4 hover:bg-slate-50/60 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${isCritical ? 'bg-rose-500 animate-pulse' : 'bg-amber-500'}`} />
                        <span className="font-bold text-xs text-slate-900">{log.category}</span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                          isCritical ? 'bg-rose-100 text-rose-800 border-rose-200' : 'bg-amber-100 text-amber-800 border-amber-200'
                        }`}>
                          {log.threshold}% Threshold ({log.percentage}%)
                        </span>
                        {isResolved ? (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                            Acknowledged
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 animate-pulse">
                            Active Alert
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500 flex items-center gap-3">
                        <span>Spent: <strong className="text-slate-800 font-mono-numbers">{formatMoney(log.spent)}</strong> / Budget: <strong className="text-slate-800 font-mono-numbers">{formatMoney(log.budget)}</strong></span>
                        <span>•</span>
                        <span>Dispatched to: {budgetAlertSettings.emailAddress}</span>
                      </div>
                      <div className="text-[10px] text-slate-400">
                        Triggered at: {new Date(log.timestamp).toLocaleString()}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {!isResolved ? (
                        <button
                          onClick={() => acknowledgeBudgetAlert(log.id)}
                          className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg text-xs font-bold transition-colors border border-indigo-200 flex items-center gap-1"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Acknowledge</span>
                        </button>
                      ) : (
                        <span className="text-xs text-emerald-600 font-medium flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Resolved
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

      </div>

      {/* Category Budgets Grid */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">Category Spending Limits vs Actuals</h2>
          <span className="text-xs text-slate-400">Click edit to adjust category monthly cap</span>
        </div>

        <div className="divide-y divide-slate-100">
          {allCategories.map(cat => {
            const limit = categoryBudgets[cat] || 500;
            const actual = categorySpending[cat] || 0;
            const pct = limit > 0 ? (actual / limit) * 100 : 0;
            const variance = limit - actual;

            let badgeColor = 'bg-emerald-100 text-emerald-800 border-emerald-200';
            let badgeText = 'On Track';
            if (pct > 100) {
              badgeColor = 'bg-rose-100 text-rose-800 border-rose-200';
              badgeText = 'Over Budget';
            } else if (pct >= 80) {
              badgeColor = 'bg-amber-100 text-amber-800 border-amber-200';
              badgeText = 'Warning (>80%)';
            }

            return (
              <div key={cat} className="p-4 sm:px-6 hover:bg-slate-50/60 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-4">
                
                <div className="space-y-1 md:w-1/3">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-slate-900">{cat}</span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${badgeColor}`}>
                      {badgeText}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 flex items-center gap-3">
                    <span>Monthly Limit: <strong className="text-slate-800 font-mono-numbers">{formatMoney(limit)}</strong></span>
                  </div>
                </div>

                <div className="flex-1 space-y-1.5 max-w-md">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-600">Spent: <strong className="text-slate-900 font-mono-numbers">{formatMoney(actual)}</strong></span>
                    <span className={`font-mono-numbers font-medium ${variance >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                      {variance >= 0 ? `${formatMoney(variance)} remaining` : `${formatMoney(Math.abs(variance))} over`}
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div 
                      className={`h-full rounded-full transition-all ${
                        pct > 100 ? 'bg-rose-500' : pct >= 80 ? 'bg-amber-500' : 'bg-indigo-600'
                      }`}
                      style={{ width: `${Math.min(pct, 100)}%` }}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 shrink-0">
                  <div className="text-right font-mono-numbers text-xs font-bold text-slate-700">
                    {pct.toFixed(0)}%
                  </div>
                  <button
                    onClick={() => handleOpenEdit(cat, limit)}
                    className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                    title="Edit Monthly Limit"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                </div>

              </div>
            );
          })}
        </div>
      </div>

      {/* Edit Budget Modal */}
      {editingCategory && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Sliders className="w-4 h-4 text-indigo-600" />
                <span>Edit Monthly Budget: {editingCategory}</span>
              </h3>
              <button
                onClick={() => setEditingCategory(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveLimit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Monthly Spending Limit ({company.currency})
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400 font-bold">
                    {company.currencySymbol}
                  </div>
                  <input
                    type="number"
                    step="50"
                    min="0"
                    required
                    value={editLimitValue}
                    onChange={e => setEditLimitValue(e.target.value)}
                    className="w-full pl-8 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:bg-white focus:outline-indigo-600 font-mono-numbers"
                  />
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  Expenses exceeding this monthly threshold will trigger budget warnings and email alerts.
                </p>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingCategory(null)}
                  className="px-4 py-2 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold rounded-xl border border-slate-200 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-sm transition-colors flex items-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Save Limit</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
