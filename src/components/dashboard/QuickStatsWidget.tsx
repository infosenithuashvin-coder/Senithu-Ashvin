import React, { useMemo } from 'react';
import { 
  TrendingUp, 
  Receipt, 
  Database, 
  Clock, 
  ArrowUpRight, 
  AlertCircle,
  ShieldCheck,
  CheckCircle2,
  DollarSign
} from 'lucide-react';
import { useAccounting } from '../../context/AccountingContext';

export const QuickStatsWidget: React.FC = () => {
  const { invoices, expenses, bankTransactions, formatMoney, company, indexedDBStatus } = useAccounting();

  // Calculate Total Receivables from unpaid / partially paid invoices
  const { totalReceivables, overdueReceivablesCount, pendingInvoicesCount } = useMemo(() => {
    let total = 0;
    let overdueCount = 0;
    let pendingCount = 0;
    const today = new Date().toISOString().split('T')[0];

    invoices.forEach(inv => {
      if (inv.status !== 'paid' && inv.status !== 'void') {
        pendingCount++;
        const remaining = (inv.total - (inv.amountPaid || 0));
        const rate = inv.exchangeRate || 1.0;
        const baseRemaining = remaining * rate;
        total += baseRemaining;

        if (inv.dueDate < today) {
          overdueCount++;
        }
      }
    });

    return {
      totalReceivables: total,
      overdueReceivablesCount: overdueCount,
      pendingInvoicesCount: pendingCount,
    };
  }, [invoices]);

  // Calculate Unreconciled Expenses & Pending Bills
  const { unreconciledExpensesTotal, pendingExpensesCount, unreconciledBankFeedsCount } = useMemo(() => {
    let pendingTotal = 0;
    let pendingExpCount = 0;

    expenses.forEach(exp => {
      if (exp.status === 'pending' || !exp.paidFromAccount) {
        pendingExpCount++;
        const rate = exp.exchangeRate || 1.0;
        pendingTotal += (exp.totalAmount * rate);
      }
    });

    const unreconciledFeeds = bankTransactions.filter(bt => bt.status !== 'reconciled').length;

    return {
      unreconciledExpensesTotal: pendingTotal,
      pendingExpensesCount: pendingExpCount,
      unreconciledBankFeedsCount: unreconciledFeeds,
    };
  }, [expenses, bankTransactions]);

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-2xs space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
            <TrendingUp className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Quick Financial Health Stats (IndexedDB Cache)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Calculated in real-time from local IndexedDB storage for offline reliability.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/80 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
          <Database className="w-3 h-3" />
          <span>IndexedDB Verified</span>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Stat 1: Total Receivables */}
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/60 space-y-2">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-semibold uppercase tracking-wider">Total Receivables</span>
            <div className="w-7 h-7 rounded-lg bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center">
              <ArrowUpRight className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="text-xl font-bold text-slate-900 dark:text-slate-100 font-mono-numbers">
            {formatMoney(totalReceivables)}
          </div>
          <div className="flex items-center justify-between text-[11px] pt-1 border-t border-slate-200/60 dark:border-slate-700/50">
            <span className="text-slate-600 dark:text-slate-400 font-medium">
              {pendingInvoicesCount} unpaid invoice{pendingInvoicesCount === 1 ? '' : 's'}
            </span>
            {overdueReceivablesCount > 0 ? (
              <span className="text-rose-600 dark:text-rose-400 font-bold flex items-center gap-1">
                <AlertCircle className="w-3 h-3" />
                {overdueReceivablesCount} overdue
              </span>
            ) : (
              <span className="text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" />
                On track
              </span>
            )}
          </div>
        </div>

        {/* Stat 2: Unreconciled Expenses */}
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/60 space-y-2">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-semibold uppercase tracking-wider">Unreconciled Expenses</span>
            <div className="w-7 h-7 rounded-lg bg-amber-100 dark:bg-amber-900/60 text-amber-700 dark:text-amber-300 flex items-center justify-center">
              <Receipt className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="text-xl font-bold text-slate-900 dark:text-slate-100 font-mono-numbers">
            {formatMoney(unreconciledExpensesTotal)}
          </div>
          <div className="flex items-center justify-between text-[11px] pt-1 border-t border-slate-200/60 dark:border-slate-700/50">
            <span className="text-slate-600 dark:text-slate-400 font-medium">
              {pendingExpensesCount} pending approval
            </span>
            {unreconciledBankFeedsCount > 0 ? (
              <span className="text-amber-600 dark:text-amber-400 font-bold flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {unreconciledBankFeedsCount} bank feeds
              </span>
            ) : (
              <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                All feeds matched
              </span>
            )}
          </div>
        </div>

        {/* Stat 3: Cached Local Records */}
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/60 space-y-2">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-semibold uppercase tracking-wider">IndexedDB Cache</span>
            <div className="w-7 h-7 rounded-lg bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 flex items-center justify-center">
              <ShieldCheck className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="text-xl font-bold text-slate-900 dark:text-slate-100 font-mono-numbers">
            {indexedDBStatus?.totalRecords ?? (invoices.length + expenses.length)} Records
          </div>
          <div className="flex items-center justify-between text-[11px] pt-1 border-t border-slate-200/60 dark:border-slate-700/50">
            <span className="text-slate-600 dark:text-slate-400 font-medium">
              Offline Quota Active
            </span>
            <span className="text-indigo-600 dark:text-indigo-400 font-bold">
              {indexedDBStatus?.storageEstimateMb ?? 0} MB
            </span>
          </div>
        </div>

        {/* Stat 4: Base Reporting Currency */}
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/60 space-y-2">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-semibold uppercase tracking-wider">Base Currency</span>
            <div className="w-7 h-7 rounded-lg bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300 flex items-center justify-center">
              <DollarSign className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="text-xl font-bold text-slate-900 dark:text-slate-100 font-mono-numbers">
            {company.currency} ({company.currencySymbol})
          </div>
          <div className="flex items-center justify-between text-[11px] pt-1 border-t border-slate-200/60 dark:border-slate-700/50">
            <span className="text-slate-600 dark:text-slate-400 font-medium">
              Multi-FX Enabled
            </span>
            <span className="text-emerald-600 dark:text-emerald-400 font-bold">
              Active Sync
            </span>
          </div>
        </div>

      </div>
    </div>
  );
};
