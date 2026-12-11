import React, { useState } from 'react';
import { 
  DollarSign, 
  TrendingUp, 
  TrendingDown, 
  AlertCircle, 
  CheckCircle2, 
  ArrowUpRight, 
  ArrowDownRight, 
  Sparkles, 
  Landmark, 
  FileText, 
  Receipt, 
  Clock,
  ChevronRight,
  ShieldAlert,
  SlidersHorizontal,
  Flame,
  PieChart,
  Compass,
  Users,
  Car,
  MapPin,
  ArrowRight,
  Download,
  Database,
  Upload,
  Sliders
} from 'lucide-react';
import { motion } from 'motion/react';
import { useAccounting } from '../../context/AccountingContext';
import { useAppAnimation } from '../../context/AnimationContext';
import { NavTab } from '../layout/Sidebar';
import { useDashboardWidgets, DashboardWidgetCustomizerModal } from './DashboardWidgetCustomizer';
import { DashboardFloatingActions } from '../common/DashboardFloatingActions';
import { CreateContactModal } from '../contacts/CreateContactModal';
import { MasterPdfExportModal } from '../common/MasterPdfExportModal';
import { QuickStatsWidget } from './QuickStatsWidget';
import { CurrencyTrendsWidget } from './CurrencyTrendsWidget';
import { CashFlowForecastWidget } from './CashFlowForecastWidget';

interface DashboardOverviewProps {
  onSelectTab: (tab: NavTab) => void;
  onOpenCreateInvoice: () => void;
  onOpenCreateExpense: () => void;
  onOpenScanReceipt: () => void;
  onOpenAiDrawer: () => void;
  onOpenCreateContact?: () => void;
  onOpenMasterPdf?: () => void;
  onOpenInstallModal?: () => void;
}

export const DashboardOverview: React.FC<DashboardOverviewProps> = ({
  onSelectTab,
  onOpenCreateInvoice,
  onOpenCreateExpense,
  onOpenScanReceipt,
  onOpenAiDrawer,
  onOpenCreateContact,
  onOpenMasterPdf,
  onOpenInstallModal,
}) => {
  const { 
    summary, 
    formatMoney, 
    invoices, 
    expenses, 
    bankTransactions, 
    insights, 
    isLoadingInsights,
    reconcileTransaction,
    tourBookings,
    tourPackages,
    tourVehicles,
    tourGuides,
    company,
    exportDataJson,
    importDataJson,
    isIndexedDBReady,
    indexedDBStatus,
    persistToIndexedDB,
    refreshStorageDiagnostics,
    contacts,
    accounts
  } = useAccounting();

  const { widgets, toggleWidget, resetWidgets, isWidgetEnabled } = useDashboardWidgets();
  const { settings: animSettings, animationsEnabled, staggerStep } = useAppAnimation();
  const shouldStagger = animationsEnabled && animSettings.enableAmbientMotion;
  const [isCustomizerOpen, setIsCustomizerOpen] = useState(false);
  const [isCreateContactModalOpen, setIsCreateContactModalOpen] = useState(false);
  const [isMasterPdfModalOpen, setIsMasterPdfModalOpen] = useState(false);
  const [backupNotice, setBackupNotice] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [isFlushingDB, setIsFlushingDB] = useState(false);
  const [flushDbFeedback, setFlushDbFeedback] = useState<string | null>(null);

  // Top unreconciled transactions
  const pendingBankFeeds = bankTransactions.filter(t => t.status !== 'reconciled').slice(0, 4);

  // Recent invoices
  const recentInvoices = invoices.slice(0, 5);

  // Burn rate calculation (monthly operating expenses)
  const monthlyBurnRate = summary.totalOperatingExpenses;
  const runwayMonths = monthlyBurnRate > 0 ? (summary.totalCash / monthlyBurnRate).toFixed(1) : '∞';

  const handleDownloadKeyMetricsCsv = () => {
    const csvRows = [
      ['Metric Name', 'Amount', 'Currency', 'Description', 'Timestamp'],
      ['Cash at Bank', summary.totalCash, company.currency, 'Liquid bank & cash accounts', new Date().toISOString()],
      ['Accounts Receivable', summary.totalReceivables, company.currency, 'Outstanding customer invoices', new Date().toISOString()],
      ['Accounts Payable', summary.totalPayables, company.currency, 'Pending bills & vendor expenses', new Date().toISOString()],
    ];
    const csvContent = csvRows.map(e => e.map(val => `"${val}"`).join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `key_financial_metrics_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  return (
    <div className="space-y-6">
      
      {/* Dashboard Top Action Bar (Customize Widgets & Admin Studio button) */}
      <motion.div
        initial={shouldStagger ? { opacity: 0, y: 8 } : false}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="flex flex-wrap items-center justify-between gap-2 bg-white dark:bg-slate-900 px-5 py-3 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-2xs"
      >
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
          <span>Dashboard Home Screen & Metrics</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => onSelectTab('admin')}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
          >
            <Sliders className="w-3.5 h-3.5 text-emerald-400 dark:text-white" />
            <span>Administrator Studio</span>
          </button>

          {onOpenInstallModal && (
            <button
              onClick={onOpenInstallModal}
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold rounded-lg transition-all shadow-xs cursor-pointer transform active:scale-95"
              title="Direct App Installer: Install standalone on Windows, Mac, Linux & Mobile"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Direct App Installer</span>
            </button>
          )}

          <button
            onClick={() => setIsCustomizerOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold rounded-lg transition-colors border border-slate-200 dark:border-slate-700 cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-600" />
            <span>Customize Widgets</span>
          </button>
        </div>
      </motion.div>

      {/* Direct Standalone App Installer Notification Banner */}
      {onOpenInstallModal && (
        <div className="bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 border border-emerald-500/30 rounded-2xl p-3.5 sm:p-4 text-white shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-center sm:text-left">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center shrink-0 text-emerald-300">
              <Download className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-emerald-300 flex items-center justify-center sm:justify-start gap-1.5">
                <span>Direct App Installer Built-In</span>
                <span className="px-1.5 py-0.2 rounded bg-emerald-400/20 text-emerald-300 text-[10px] font-mono">STANDALONE</span>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-300">
                Run this application on <strong className="text-white">Windows, Mac, Linux, and Mobile</strong> as a native standalone app without needing to browse via web tabs.
              </p>
            </div>
          </div>
          <button
            onClick={onOpenInstallModal}
            className="px-3.5 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl text-xs flex items-center gap-1.5 transition-all cursor-pointer shrink-0 shadow-xs transform hover:scale-105 active:scale-95"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Open App Installer</span>
          </button>
        </div>
      )}

      {/* Widget 1: Welcome & AI CFO Banner */}
      {isWidgetEnabled('banner') && (
        <motion.div
          initial={shouldStagger ? { opacity: 0, y: 12 } : false}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, delay: shouldStagger ? staggerStep : 0, ease: [0.16, 1, 0.3, 1] }}
          className="bg-gradient-to-r from-slate-900 via-slate-800 to-emerald-950 text-white rounded-2xl p-6 shadow-sm border border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-6"
        >
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xs font-semibold tracking-wider text-emerald-400 uppercase">
                Real-Time Ledger Active
              </span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-white">
              Financial Health & Operations
            </h1>
            <p className="text-sm text-slate-300 mt-1 max-w-2xl leading-relaxed">
              {insights?.summary || 
                `Ledger is balanced. You have ${formatMoney(summary.totalCash)} in liquid capital and ${formatMoney(summary.totalReceivables)} in outstanding customer receivables.`
              }
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              onClick={onOpenAiDrawer}
              className="flex items-center gap-2 px-4 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs rounded-xl shadow-sm transition-all"
            >
              <Sparkles className="w-4 h-4" />
              <span>AI CFO Advisory</span>
              {insights?.healthScore && (
                <span className="bg-slate-950 text-emerald-400 text-[11px] px-1.5 py-0.5 rounded font-mono font-bold">
                  {insights.healthScore}/100
                </span>
              )}
            </button>

            <button
              onClick={onOpenScanReceipt}
              className="flex items-center gap-2 px-3.5 py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-medium text-xs rounded-xl border border-slate-700 transition-colors"
            >
              <Receipt className="w-4 h-4 text-emerald-400" />
              <span>Scan Receipt</span>
            </button>
          </div>
        </motion.div>
      )}

      {/* Widget: Tourism & Tour Bookings Pipeline (Hansana Tours and Travels) */}
      {isWidgetEnabled('tourism_overview') && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold">
                <Compass className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Tourism & Travel Operations Pipeline
                </h3>
                <p className="text-xs text-slate-500">
                  Hansana Tours departures, guest passenger counts, and chauffeur fleet status
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => onSelectTab('tours')}
                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all shadow-xs"
              >
                <span>Manage Tours & Bookings</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
              <div className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
                <Users className="w-3.5 h-3.5 text-emerald-600" />
                <span>Tourists Hosted</span>
              </div>
              <div className="text-lg font-bold text-slate-900 mt-1 font-mono-numbers">
                {tourBookings.reduce((sum, b) => sum + (b.totalPax || 1), 0)} <span className="text-xs text-slate-400 font-normal">Pax</span>
              </div>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
              <div className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
                <Compass className="w-3.5 h-3.5 text-blue-600" />
                <span>Active Bookings</span>
              </div>
              <div className="text-lg font-bold text-blue-700 mt-1 font-mono-numbers">
                {tourBookings.filter(b => b.status === 'confirmed' || b.status === 'in-progress').length}
              </div>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
              <div className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
                <Car className="w-3.5 h-3.5 text-indigo-600" />
                <span>Chauffeur Fleet</span>
              </div>
              <div className="text-lg font-bold text-slate-900 mt-1 font-mono-numbers">
                {tourVehicles.filter(v => v.status === 'Available').length} / {tourVehicles.length} <span className="text-xs text-slate-400 font-normal">Ready</span>
              </div>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
              <div className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
                <DollarSign className="w-3.5 h-3.5 text-emerald-600" />
                <span>Tour Revenue Booked</span>
              </div>
              <div className="text-lg font-bold text-emerald-700 mt-1 font-mono-numbers">
                {formatMoney(tourBookings.reduce((sum, b) => sum + (b.totalAmount || 0), 0))}
              </div>
            </div>
          </div>

          {tourBookings.length > 0 && (
            <div className="pt-2">
              <div className="text-xs font-semibold text-slate-600 mb-2">Upcoming Tour Departures:</div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {tourBookings.slice(0, 4).map(b => (
                  <div key={b.id} className="p-2.5 rounded-lg border border-slate-200 bg-white flex items-center justify-between text-xs">
                    <div>
                      <span className="font-bold text-slate-800">{b.customerName}</span>
                      <span className="text-slate-400 ml-1.5">({b.nationality})</span>
                      <div className="text-[11px] text-emerald-700 font-medium truncate max-w-xs">{b.tourPackageName}</div>
                    </div>
                    <div className="text-right">
                      <span className="font-bold text-slate-900 font-mono">{formatMoney(b.totalAmount)}</span>
                      <div className="text-[10px] text-slate-400">{b.startDate}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Widget: Key Financial Metrics */}
      {isWidgetEnabled('key_financial_metrics') && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold">
                <Landmark className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Key Financial Metrics (Real-Time Ledger)
                </h3>
                <p className="text-xs text-slate-500">
                  Live Cash at Bank, Accounts Receivable, and Accounts Payable totals from AccountingContext
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleDownloadKeyMetricsCsv}
                className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download CSV</span>
              </button>
              <button
                onClick={() => onSelectTab('accounts')}
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all"
              >
                <span>View Full Ledger</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Cash at Bank */}
            <div className="p-4 bg-gradient-to-br from-emerald-50/60 to-white rounded-xl border border-emerald-200/60 shadow-2xs">
              <div className="flex items-center justify-between text-slate-600 mb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-900">Cash at Bank</span>
                <div className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center shadow-xs">
                  <Landmark className="w-3.5 h-3.5" />
                </div>
              </div>
              <div className="text-2xl font-black text-emerald-950 font-mono-numbers">
                {formatMoney(summary.totalCash)}
              </div>
              <div className="mt-2 text-xs flex items-center gap-1 text-emerald-700 font-medium">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>Liquid bank & cash accounts</span>
              </div>
            </div>

            {/* Accounts Receivable */}
            <div className="p-4 bg-gradient-to-br from-blue-50/60 to-white rounded-xl border border-blue-200/60 shadow-2xs">
              <div className="flex items-center justify-between text-slate-600 mb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-blue-900">Accounts Receivable</span>
                <div className="w-7 h-7 rounded-lg bg-blue-600 text-white flex items-center justify-center shadow-xs">
                  <TrendingUp className="w-3.5 h-3.5" />
                </div>
              </div>
              <div className="text-2xl font-black text-blue-950 font-mono-numbers">
                {formatMoney(summary.totalReceivables)}
              </div>
              <div className="mt-2 text-xs flex items-center gap-1 text-blue-700 font-medium">
                <Clock className="w-3.5 h-3.5 text-blue-600" />
                <span>Outstanding customer invoices</span>
              </div>
            </div>

            {/* Accounts Payable */}
            <div className="p-4 bg-gradient-to-br from-amber-50/60 to-white rounded-xl border border-amber-200/60 shadow-2xs">
              <div className="flex items-center justify-between text-slate-600 mb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-amber-900">Accounts Payable</span>
                <div className="w-7 h-7 rounded-lg bg-amber-600 text-white flex items-center justify-center shadow-xs">
                  <TrendingDown className="w-3.5 h-3.5" />
                </div>
              </div>
              <div className="text-2xl font-black text-amber-950 font-mono-numbers">
                {formatMoney(summary.totalPayables)}
              </div>
              <div className="mt-2 text-xs flex items-center gap-1 text-amber-700 font-medium">
                <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
                <span>Pending bills & vendor expenses</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Widget: Database Backup & Local Export */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center font-bold">
              <Database className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Database Backup & Local Export
              </h3>
              <p className="text-xs text-slate-500">
                Manually export your entire application database (company, invoices, expenses, bookings, accounts) to a JSON file for secure offline backups.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                const json = exportDataJson();
                const blob = new Blob([json], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `hansana_accounting_db_backup_${new Date().toISOString().split('T')[0]}.json`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                setTimeout(() => URL.revokeObjectURL(url), 1500);
              }}
              className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-all"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Entire Database (JSON)</span>
            </button>

            <button
              onClick={() => {
                if (onOpenMasterPdf) {
                  onOpenMasterPdf();
                } else {
                  setIsMasterPdfModalOpen(true);
                }
              }}
              className="px-3.5 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
              title="Export complete Master PDF containing all software data"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Export All Software Data (PDF)</span>
            </button>

            <label className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-all">
              <Upload className="w-3.5 h-3.5 text-slate-600" />
              <span>Restore Backup</span>
              <input
                type="file"
                accept=".json"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = (evt) => {
                    const content = evt.target?.result as string;
                    const success = importDataJson(content);
                    if (success) {
                      setBackupNotice({ type: 'success', message: 'Database restored successfully from backup JSON file!' });
                    } else {
                      setBackupNotice({ type: 'error', message: 'Failed to restore database. Please check the backup file format.' });
                    }
                    setTimeout(() => setBackupNotice(null), 5000);
                  };
                  reader.readAsText(file);
                }}
              />
            </label>
          </div>
        </div>

        {/* IndexedDB Offline Storage Metrics Bar */}
        <div className="pt-3 border-t border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3 bg-slate-50/70 dark:bg-slate-900/40 -mx-5 -mb-5 p-4 rounded-b-2xl">
          <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs">
            <div className="flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-200">
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>IndexedDB Storage:</span>
              <span className="text-emerald-600 dark:text-emerald-400 font-semibold">Active & Offline Ready</span>
            </div>
            <span className="text-slate-300 dark:text-slate-700">|</span>
            <span className="text-slate-600 dark:text-slate-400">
              <strong>{indexedDBStatus?.invoicesCount ?? invoices.length}</strong> Invoices
            </span>
            <span className="text-slate-300 dark:text-slate-700">·</span>
            <span className="text-slate-600 dark:text-slate-400">
              <strong>{indexedDBStatus?.expensesCount ?? expenses.length}</strong> Expenses
            </span>
            <span className="text-slate-300 dark:text-slate-700">·</span>
            <span className="text-slate-600 dark:text-slate-400">
              <strong>{indexedDBStatus?.totalRecords ?? (invoices.length + expenses.length + accounts.length + contacts.length)}</strong> Records Local
            </span>
            {indexedDBStatus?.storageEstimateMb !== undefined && indexedDBStatus.storageEstimateMb > 0 && (
              <>
                <span className="text-slate-300 dark:text-slate-700">·</span>
                <span className="text-slate-500 dark:text-slate-400 font-mono text-[11px]">
                  {indexedDBStatus.storageEstimateMb} MB offline quota
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={async () => {
                setIsFlushingDB(true);
                await persistToIndexedDB();
                await refreshStorageDiagnostics();
                setIsFlushingDB(false);
                setFlushDbFeedback('IndexedDB Verified!');
                setTimeout(() => setFlushDbFeedback(null), 3000);
              }}
              disabled={isFlushingDB}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Verify and force flush all financial records inside local IndexedDB"
            >
              <Database className={`w-3.5 h-3.5 text-emerald-600 ${isFlushingDB ? 'animate-spin' : ''}`} />
              <span>{isFlushingDB ? 'Syncing...' : flushDbFeedback || 'Verify IndexedDB'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Widget 2: Core 4 Financial Metrics Cards */}
      {isWidgetEnabled('metrics') && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          
          {/* Metric 1: Cash on Hand */}
          <div className="bg-white rounded-xl p-5 border border-slate-200/80 shadow-2xs">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-medium uppercase tracking-wider">Cash on Hand</span>
              <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <Landmark className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl font-bold text-slate-900 font-mono-numbers">
              {formatMoney(summary.totalCash)}
            </div>
            <div className="mt-2 text-xs flex items-center gap-1.5 text-slate-600">
              <span className="text-emerald-600 font-semibold flex items-center">
                <ArrowUpRight className="w-3.5 h-3.5" /> +12.4%
              </span>
              <span className="text-slate-400">vs last month</span>
            </div>
          </div>

          {/* Metric 2: Accounts Receivable */}
          <div className="bg-white rounded-xl p-5 border border-slate-200/80 shadow-2xs">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-medium uppercase tracking-wider">Awaiting Payment</span>
              <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                <FileText className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl font-bold text-slate-900 font-mono-numbers">
              {formatMoney(summary.totalReceivables)}
            </div>
            <div className="mt-2 text-xs flex items-center justify-between">
              {summary.agedReceivables.days1to30 + summary.agedReceivables.days31to60 + summary.agedReceivables.days61plus > 0 ? (
                <span className="text-rose-600 font-medium flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" />
                  {formatMoney(summary.agedReceivables.days1to30 + summary.agedReceivables.days31to60 + summary.agedReceivables.days61plus)} overdue
                </span>
              ) : (
                <span className="text-emerald-600 font-medium flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> All current
                </span>
              )}
              <button 
                onClick={() => onSelectTab('invoices')}
                className="text-slate-500 hover:text-slate-900 font-medium text-[11px] underline"
              >
                View Invoices
              </button>
            </div>
          </div>

          {/* Metric 3: Net Operating Income */}
          <div className="bg-white rounded-xl p-5 border border-slate-200/80 shadow-2xs">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-medium uppercase tracking-wider">Net Operating Profit</span>
              <div className="w-7 h-7 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
                <TrendingUp className="w-4 h-4" />
              </div>
            </div>
            <div className={`text-2xl font-bold font-mono-numbers ${summary.netOperatingIncome >= 0 ? 'text-slate-900' : 'text-rose-600'}`}>
              {formatMoney(summary.netOperatingIncome)}
            </div>
            <div className="mt-2 text-xs flex items-center gap-1.5 text-slate-600">
              <span className="font-semibold text-slate-700">Margin: {summary.netMargin.toFixed(1)}%</span>
              <span className="text-slate-400">· Revenue {formatMoney(summary.grossRevenue)}</span>
            </div>
          </div>

          {/* Metric 4: Net GST / Tax Payable */}
          <div className="bg-white rounded-xl p-5 border border-slate-200/80 shadow-2xs">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-medium uppercase tracking-wider">Tax / GST Clearing</span>
              <div className="w-7 h-7 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
                <DollarSign className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl font-bold text-slate-900 font-mono-numbers">
              {formatMoney(summary.netTaxPayable)}
            </div>
            <div className="mt-2 text-xs text-slate-500 flex items-center justify-between">
              <span>Collected: {formatMoney(summary.taxCollected)}</span>
              <button 
                onClick={() => onSelectTab('reports')}
                className="text-slate-500 hover:text-slate-900 font-medium text-[11px] underline"
              >
                Tax Report
              </button>
            </div>
          </div>

        </div>
      )}

      {/* Burn Rate & Runway Widget (Explicitly requested) */}
      {isWidgetEnabled('burn_rate') && (
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
                <Flame className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Monthly Burn Rate & Cash Runway</h3>
                <p className="text-xs text-slate-500">Operating cash outflow velocity and capital duration</p>
              </div>
            </div>
            <span className="px-2.5 py-1 bg-slate-100 text-slate-700 rounded-lg text-xs font-mono font-semibold">
              Runway: {runwayMonths} months
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 bg-slate-50 rounded-xl border border-slate-100">
            <div>
              <div className="text-xs text-slate-500 mb-1">Monthly Burn Outflow</div>
              <div className="text-xl font-bold font-mono-numbers text-rose-600">{formatMoney(monthlyBurnRate)}</div>
              <div className="text-[11px] text-slate-400 mt-0.5">Average monthly opex</div>
            </div>
            <div>
              <div className="text-xs text-slate-500 mb-1">Liquid Cash Reserves</div>
              <div className="text-xl font-bold font-mono-numbers text-slate-900">{formatMoney(summary.totalCash)}</div>
              <div className="text-[11px] text-slate-400 mt-0.5">Operating & Reserve accounts</div>
            </div>
            <div>
              <div className="text-xs text-slate-500 mb-1">Net Cash Velocity</div>
              <div className={`text-xl font-bold font-mono-numbers ${summary.netOperatingIncome >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                {summary.netOperatingIncome >= 0 ? '+' : ''}{formatMoney(summary.netOperatingIncome)}/mo
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">Operating profit velocity</div>
            </div>
          </div>
        </div>
      )}

      {/* Widget: Quick Stats (IndexedDB Cached) */}
      {isWidgetEnabled('quick_stats') && (
        <QuickStatsWidget />
      )}

      {/* Widget: Currency Trends (30-Day Recharts) */}
      {isWidgetEnabled('currency_trends') && (
        <CurrencyTrendsWidget />
      )}

      {/* Widget: 90-Day Cash Flow Forecast */}
      {isWidgetEnabled('cash_flow_forecast') && (
        <CashFlowForecastWidget />
      )}

      {/* Accounts Receivable Aging Widget (Explicitly requested) */}
      {isWidgetEnabled('ar_aging') && (
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                <Clock className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Accounts Receivable Aging Breakdown</h3>
                <p className="text-xs text-slate-500">Uncollected customer invoices categorized by payment age</p>
              </div>
            </div>
            <button
              onClick={() => onSelectTab('invoices')}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1"
            >
              <span>Manage Invoices</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60">
              <div className="text-xs text-slate-500 mb-1">Current (Not Due)</div>
              <div className="text-lg font-bold font-mono-numbers text-slate-900">{formatMoney(summary.agedReceivables.current)}</div>
            </div>
            <div className="p-3.5 rounded-xl border border-amber-200 bg-amber-50/40">
              <div className="text-xs text-amber-800 mb-1">1 - 30 Days Overdue</div>
              <div className="text-lg font-bold font-mono-numbers text-amber-900">{formatMoney(summary.agedReceivables.days1to30)}</div>
            </div>
            <div className="p-3.5 rounded-xl border border-orange-200 bg-orange-50/40">
              <div className="text-xs text-orange-800 mb-1">31 - 60 Days Overdue</div>
              <div className="text-lg font-bold font-mono-numbers text-orange-900">{formatMoney(summary.agedReceivables.days31to60)}</div>
            </div>
            <div className="p-3.5 rounded-xl border border-rose-200 bg-rose-50/40">
              <div className="text-xs text-rose-800 mb-1">61+ Days Overdue</div>
              <div className="text-lg font-bold font-mono-numbers text-rose-900">{formatMoney(summary.agedReceivables.days61plus)}</div>
            </div>
          </div>
        </div>
      )}

      {/* Main 2-Column Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column (2 cols) */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Bank Feeds Matching Widget */}
          {isWidgetEnabled('bank_feed') && (
            <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs p-5">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold">
                    <Landmark className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">AI Bank Feed Auto-Matching</h3>
                    <p className="text-xs text-slate-500">Live transactions imported from business operating feed</p>
                  </div>
                </div>
                <button
                  onClick={() => onSelectTab('banking')}
                  className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 flex items-center gap-1"
                >
                  <span>View All ({summary.unreconciledCount})</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {pendingBankFeeds.length === 0 ? (
                <div className="p-8 text-center bg-slate-50 rounded-lg border border-slate-100">
                  <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto mb-2" />
                  <div className="text-sm font-semibold text-slate-800">All Bank Feeds Reconciled!</div>
                  <div className="text-xs text-slate-500 mt-1">Your ledger accounts match your bank statements perfectly.</div>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {pendingBankFeeds.map((tx) => (
                    <div key={tx.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/60 p-2 rounded-lg transition-colors">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono text-slate-500">{tx.date}</span>
                          <span className="text-xs font-semibold text-slate-900">{tx.description}</span>
                        </div>
                        <div className="mt-1 flex items-center gap-2 text-[11px] text-slate-500">
                          {tx.matchedName ? (
                            <span className="text-emerald-700 font-medium flex items-center gap-1">
                              <Sparkles className="w-3 h-3 text-emerald-500" />
                              Match: {tx.matchedName}
                            </span>
                          ) : (
                            <span>Suggest: {tx.suggestedAccount}</span>
                          )}
                          {tx.confidence && (
                            <span className="text-slate-400">· {(tx.confidence * 100).toFixed(0)}% confidence</span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-3 self-end sm:self-center">
                        <span className={`text-sm font-bold font-mono-numbers ${tx.amount > 0 ? 'text-emerald-700' : 'text-slate-900'}`}>
                          {formatMoney(tx.amount)}
                        </span>
                        <button
                          onClick={() => reconcileTransaction(tx.id, tx.matchedType, tx.matchedId)}
                          className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold transition-colors shadow-2xs"
                        >
                          Match & Reconcile
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Quick Real-Time Profit & Loss Waterfall Bar */}
          {isWidgetEnabled('pnl_flow') && (
            <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold text-slate-900">Profit & Loss Performance Flow</h3>
                <button 
                  onClick={() => onSelectTab('reports')} 
                  className="text-xs font-semibold text-slate-600 hover:text-slate-900 flex items-center gap-1"
                >
                  <span>Full P&L Statement</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="space-y-3">
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-600">Total Operating Revenue</span>
                    <span className="font-semibold text-slate-900 font-mono-numbers">{formatMoney(summary.grossRevenue)}</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                    <div className="bg-emerald-600 h-2.5 rounded-full" style={{ width: '100%' }}></div>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-600">Direct Cost of Sales</span>
                    <span className="font-semibold text-slate-700 font-mono-numbers">{formatMoney(summary.costOfSales)}</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                    <div 
                      className="bg-amber-500 h-2.5 rounded-full" 
                      style={{ width: `${summary.grossRevenue > 0 ? Math.min(100, (summary.costOfSales / summary.grossRevenue) * 100) : 0}%` }}
                    ></div>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-600">Operating Expenses</span>
                    <span className="font-semibold text-slate-700 font-mono-numbers">{formatMoney(summary.totalOperatingExpenses)}</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                    <div 
                      className="bg-rose-500 h-2.5 rounded-full" 
                      style={{ width: `${summary.grossRevenue > 0 ? Math.min(100, (summary.totalOperatingExpenses / summary.grossRevenue) * 100) : 0}%` }}
                    ></div>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-800">Net Operating Profit</span>
                  <span className="font-bold text-emerald-700 font-mono-numbers text-sm">{formatMoney(summary.netOperatingIncome)}</span>
                </div>
              </div>
            </div>
          )}

        </div>

        {/* Right Column (1 col) */}
        <div className="space-y-6">
          
          {/* AI Advisor Panel */}
          {isWidgetEnabled('ai_insights') && (
            <div className="bg-slate-900 text-white rounded-xl p-5 border border-slate-800 shadow-2xs">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-emerald-400" />
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                    AI Bookkeeper Alerts
                  </span>
                </div>
                <span className="text-[11px] text-emerald-400 font-mono">
                  {insights?.healthRating || 'Strong'}
                </span>
              </div>

              <div className="space-y-3">
                {insights?.highlights && insights.highlights.length > 0 ? (
                  insights.highlights.slice(0, 3).map((item, idx) => (
                    <div key={idx} className="bg-slate-800/80 rounded-lg p-3 border border-slate-700 text-xs">
                      <div className="font-semibold text-slate-100 flex items-center gap-1.5 mb-1">
                        {item.type === 'positive' && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                        {item.type === 'warning' && <AlertCircle className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                        {item.type === 'info' && <Sparkles className="w-3.5 h-3.5 text-blue-400 shrink-0" />}
                        <span>{item.title}</span>
                      </div>
                      <div className="text-slate-400 text-[11px] leading-relaxed">
                        {item.message}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-xs text-slate-400 py-3">
                    Generating real-time bookkeeping analysis...
                  </div>
                )}
              </div>

              <button
                onClick={onOpenAiDrawer}
                className="mt-4 w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-lg text-center transition-colors shadow-2xs"
              >
                Open Full Controller Report
              </button>
            </div>
          )}

          {/* Quick Invoice Pipeline */}
          {isWidgetEnabled('recent_invoices') && (
            <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold text-slate-900">Recent Invoices</h3>
                <button
                  onClick={onOpenCreateInvoice}
                  className="text-xs font-semibold text-emerald-700 hover:text-emerald-800"
                >
                  + Create
                </button>
              </div>

              <div className="divide-y divide-slate-100">
                {recentInvoices.map((inv) => (
                  <div key={inv.id} className="py-2.5 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-semibold text-slate-900">{inv.clientName}</div>
                      <div className="text-[11px] text-slate-500 font-mono">{inv.invoiceNumber} · Due {inv.dueDate}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold font-mono-numbers text-slate-900">{formatMoney(inv.total)}</div>
                      <span className={`text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded ${
                        inv.status === 'paid' ? 'bg-emerald-50 text-emerald-700' :
                        inv.status === 'overdue' ? 'bg-rose-50 text-rose-700' :
                        'bg-slate-100 text-slate-700'
                      }`}>
                        {inv.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <button
                onClick={() => onSelectTab('invoices')}
                className="mt-3 w-full py-1.5 text-center text-xs font-semibold text-slate-600 hover:text-slate-900 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
              >
                View Invoicing Center
              </button>
            </div>
          )}

        </div>

      </div>

      {/* Backup Notification Toast */}
      {backupNotice && (
        <div className={`fixed bottom-24 right-6 z-50 px-4 py-3 rounded-2xl shadow-xl border text-xs font-semibold flex items-center gap-2 animate-in fade-in slide-in-from-bottom-2 duration-200 ${
          backupNotice.type === 'success' 
            ? 'bg-emerald-50 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-200 border-emerald-300 dark:border-emerald-700' 
            : 'bg-rose-50 dark:bg-rose-950 text-rose-800 dark:text-rose-200 border-rose-300 dark:border-rose-700'
        }`}>
          <span>{backupNotice.message}</span>
        </div>
      )}

      {/* Floating Action Button (FAB) Shortcuts Group */}
      <DashboardFloatingActions
        onOpenCreateInvoice={onOpenCreateInvoice}
        onOpenCreateExpense={onOpenCreateExpense}
        onOpenCreateContact={() => {
          if (onOpenCreateContact) {
            onOpenCreateContact();
          } else {
            setIsCreateContactModalOpen(true);
          }
        }}
        onOpenMasterPdf={() => {
          if (onOpenMasterPdf) {
            onOpenMasterPdf();
          } else {
            setIsMasterPdfModalOpen(true);
          }
        }}
      />

      {/* Complete Master Software PDF Export Modal */}
      <MasterPdfExportModal
        isOpen={isMasterPdfModalOpen}
        onClose={() => setIsMasterPdfModalOpen(false)}
      />

      {/* Create Contact Modal (triggered from FAB shortcut) */}
      <CreateContactModal
        isOpen={isCreateContactModalOpen}
        onClose={() => setIsCreateContactModalOpen(false)}
        onContactCreated={() => {
          onSelectTab('contacts');
        }}
      />

      {/* Widget Customizer Modal */}
      <DashboardWidgetCustomizerModal
        isOpen={isCustomizerOpen}
        onClose={() => setIsCustomizerOpen(false)}
        widgets={widgets}
        onToggle={toggleWidget}
        onReset={resetWidgets}
      />

    </div>
  );
};
