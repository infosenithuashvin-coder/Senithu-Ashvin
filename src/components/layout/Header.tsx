import React, { useState } from 'react';
import { 
  Building2, 
  Sparkles, 
  Plus, 
  FileText, 
  Receipt, 
  RotateCcw, 
  Download, 
  Upload, 
  Check, 
  HelpCircle,
  TrendingUp,
  CreditCard,
  Globe,
  Lock,
  DollarSign,
  Sun,
  Moon,
  RefreshCw,
  Database,
  ShieldCheck,
  Cpu,
  Mic,
  MicOff,
  Image as ImageIcon,
  Share2,
  MonitorDown,
  Sliders,
  Play
} from 'lucide-react';
import { useAccounting } from '../../context/AccountingContext';
import { useAppAnimation } from '../../context/AnimationContext';
import { Mark95Logo } from '../common/Mark95Logo';
import { exportPromptHistoryPdf } from '../../utils/printPdfUtils';
import { micManager, MicPermissionState } from '../../utils/microphoneManager';
import { usePWAInstall } from '../../hooks/usePWAInstall';

interface HeaderProps {
  onOpenCreateInvoice: () => void;
  onOpenCreateExpense: () => void;
  onOpenScanReceipt: () => void;
  onOpenAiDrawer: () => void;
  onOpenCurrencySettings: () => void;
  onOpenPriceEditor: () => void;
  onOpenMasterPdfExport?: () => void;
  onOpenJarvis?: () => void;
  onOpenBackgroundSettings: () => void;
  onOpenShareModal: () => void;
  onOpenInstallModal: () => void;
  onOpenAdminStudio?: () => void;
  isAiDrawerOpen: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  onOpenCreateInvoice,
  onOpenCreateExpense,
  onOpenScanReceipt,
  onOpenAiDrawer,
  onOpenCurrencySettings,
  onOpenPriceEditor,
  onOpenMasterPdfExport,
  onOpenJarvis,
  onOpenBackgroundSettings,
  onOpenShareModal,
  onOpenInstallModal,
  onOpenAdminStudio,
  isAiDrawerOpen,
}) => {
  const { 
    company, 
    updateCompanySettings, 
    summary, 
    formatMoney, 
    resetToDemoData, 
    exportDataJson, 
    importDataJson,
    supportedCurrencies,
    setBaseCurrency,
    logout,
    isDarkMode,
    toggleDarkMode,
    isSyncing,
    lastSyncedAt,
    syncWithBackend,
    isIndexedDBReady,
    indexedDBStatus,
    persistToIndexedDB,
    invoices,
    expenses,
    systemBackground
  } = useAccounting();

  const [isPersistingDB, setIsPersistingDB] = useState(false);
  const [persistSuccessMsg, setPersistSuccessMsg] = useState<string | null>(null);

  const [showSettingsMenu, setShowSettingsMenu] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [micState, setMicState] = useState<MicPermissionState>(() => micManager.getState());
  const [micFeedback, setMicFeedback] = useState<string | null>(null);
  const { isInstallable, isStandalone, install } = usePWAInstall();
  const { replaySplash } = useAppAnimation();

  React.useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    const unsubscribeMic = micManager.subscribe(state => setMicState(state));

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      unsubscribeMic();
    };
  }, []);

  const handleToggleMic = async () => {
    const res = await micManager.requestAccess();
    setMicFeedback(res.message);
    setTimeout(() => setMicFeedback(null), 3500);
  };

  const handleExport = () => {
    const json = exportDataJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hansana_tours_backup_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    setShowSettingsMenu(false);
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const content = evt.target?.result as string;
      const success = importDataJson(content);
      if (success) {
        setImportError(null);
        setShowSettingsMenu(false);
      } else {
        setImportError('Invalid backup file');
      }
    };
    reader.readAsText(file);
  };

  const currentCurrencyDef = supportedCurrencies.find(c => c.code === company.currency);

  return (
    <header className="no-print ios-glass border-b border-slate-200/60 dark:border-slate-800/60 sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        
        {/* Left: Brand & Company Identity & Persistent Connectivity Indicator */}
        <div className="flex items-center gap-2 sm:gap-3">
          <Mark95Logo size="md" />
          <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-slate-100/90 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700/80 text-[11px] font-medium text-slate-700 dark:text-slate-300 shadow-2xs" title={isOnline ? 'Connected to Accounting Backend' : 'Offline Mode: Local Ledger Sync'}>
            <span className={`w-2 h-2 rounded-full ${isOnline ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`} />
            <span className="font-semibold tracking-tight">{isOnline ? 'Connected' : 'Offline'}</span>
          </div>

          <div 
            className="hidden lg:flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-[11px] font-medium text-emerald-700 dark:text-emerald-300 shadow-2xs cursor-default"
            title={`IndexedDB Offline Storage Active · ${indexedDBStatus?.invoicesCount ?? invoices.length} invoices & ${indexedDBStatus?.expensesCount ?? expenses.length} expenses accessible offline`}
          >
            <Database className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
            <span className="font-semibold">IndexedDB</span>
            <span className="text-[10px] opacity-75 font-normal">Offline Ready</span>
          </div>
        </div>

        {/* Center / Stats snippet (hidden on small screens) */}
        <div className="hidden md:flex items-center gap-6 text-xs">
          <div className="flex items-center gap-1.5 text-slate-600">
            <span className="text-slate-400">Cash on Hand:</span>
            <span className="font-semibold text-slate-900 font-mono-numbers">{formatMoney(summary.totalCash)}</span>
          </div>
          <div className="flex items-center gap-1.5 text-slate-600">
            <span className="text-slate-400">Receivables:</span>
            <span className="font-semibold text-emerald-700 font-mono-numbers">{formatMoney(summary.totalReceivables)}</span>
          </div>
          {summary.unreconciledCount > 0 && (
            <div className="flex items-center gap-1.5 text-amber-700 font-medium bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
              <span>{summary.unreconciledCount} bank feeds to match</span>
            </div>
          )}
          <button
            onClick={() => syncWithBackend()}
            disabled={isSyncing}
            className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-medium border border-slate-200 dark:border-slate-700 transition-colors"
            title="Cloud Ledger Sync · Pull down on page or click to sync"
          >
            <RefreshCw className={`w-3 h-3 text-emerald-600 dark:text-emerald-400 ${isSyncing ? 'animate-spin' : ''}`} />
            <span>
              {isSyncing 
                ? 'Syncing Cloud...' 
                : lastSyncedAt 
                  ? `Synced ${lastSyncedAt}` 
                  : (isOnline ? 'Online · Cloud Ready' : 'Offline Mode')}
            </span>
          </button>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          
          {/* Global Currency & Exchange Rates Trigger */}
          <button
            onClick={onOpenCurrencySettings}
            className="flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold border border-slate-200 transition-colors"
            title="Configure Global Base Currency & FX Exchange Rates"
          >
            <Globe className="w-3.5 h-3.5 text-emerald-600" />
            <span className="font-mono">{company.currency}</span>
            <span className="hidden sm:inline text-[11px] text-slate-500 font-normal">FX Rates</span>
          </button>

          {/* Master Price Editor Button */}
          <button
            onClick={onOpenPriceEditor}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold shadow-sm transition-colors"
            title="Edit every price in software"
          >
            <DollarSign className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Edit Prices</span>
          </button>

          {/* Master PDF Export Button */}
          {onOpenMasterPdfExport && (
            <button
              onClick={onOpenMasterPdfExport}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors"
              title="Download or Print Master Software Data (All Records PDF)"
            >
              <FileText className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Take All PDF</span>
              <span className="md:hidden">PDF</span>
            </button>
          )}

          {/* Logout / Lock Session */}
          <button
            onClick={logout}
            className="flex items-center gap-1 px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold border border-slate-200 transition-colors"
            title="Lock Session"
          >
            <Lock className="w-3.5 h-3.5 text-slate-500" />
            <span className="hidden lg:inline">Lock</span>
          </button>

          {/* Theme Toggle Button */}
          <button
            onClick={toggleDarkMode}
            className="p-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 transition-colors"
            title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          >
            {isDarkMode ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-slate-600" />}
          </button>

          {/* System Background Wallpaper Button */}
          <button
            onClick={onOpenBackgroundSettings}
            className="flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer"
            title="Upload or Change Entire System Background Picture"
          >
            <ImageIcon className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
            <span className="hidden xl:inline">Wallpaper</span>
          </button>

          {/* Administrator Studio Launcher */}
          {onOpenAdminStudio && (
            <button
              onClick={onOpenAdminStudio}
              className="flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
              title="Open Administrator Studio & Animation Controls"
            >
              <Sliders className="w-3.5 h-3.5 text-emerald-400 dark:text-white" />
              <span className="hidden lg:inline">Admin Studio</span>
            </button>
          )}

          {/* Replay App Intro Animation */}
          <button
            onClick={replaySplash}
            className="p-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer"
            title="Play App Launch Animation"
          >
            <Play className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
          </button>

          {/* Share & Download App Button */}
          <button
            onClick={onOpenShareModal}
            className="flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer"
            title="Get Direct Web Link & Desktop Launcher"
          >
            <Share2 className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300" />
            <span className="hidden xl:inline">Share</span>
          </button>

          {/* Direct Web App (PWA) Install Button */}
          {!isStandalone && (
            <button
              onClick={async () => {
                if (isInstallable) {
                  const res = await install();
                  if (res === 'unsupported') onOpenInstallModal();
                } else {
                  onOpenInstallModal();
                }
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white rounded-lg text-xs font-bold shadow-sm transition-all cursor-pointer transform active:scale-95"
              title={isInstallable ? 'Install Web App directly on this device' : 'Open in new browser tab or install desktop app'}
            >
              <MonitorDown className="w-4 h-4" />
              <span className="hidden sm:inline">{isInstallable ? 'Install App Now' : 'Install Web App'}</span>
              <span className="sm:hidden">Install</span>
            </button>
          )}

          {/* AI Bookkeeper Drawer Button */}
          <button
            onClick={onOpenAiDrawer}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all border ${
              isAiDrawerOpen 
                ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm' 
                : 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-emerald-500 animate-pulse" />
            <span className="hidden sm:inline">AI Bookkeeper</span>
            <span className="sm:hidden">AI</span>
          </button>

          {/* Microphone Access Controller Button */}
          <div className="relative">
            <button
              onClick={handleToggleMic}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                micState === 'granted'
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-300 dark:border-emerald-800'
                  : 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-700 animate-pulse'
              }`}
              title={micState === 'granted' ? 'Microphone Access Enabled' : 'Click to Enable Microphone Access to System'}
            >
              {micState === 'granted' ? (
                <>
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <Mic className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span className="hidden xl:inline">Mic Ready</span>
                </>
              ) : (
                <>
                  <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping" />
                  <MicOff className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                  <span className="hidden sm:inline">Enable Mic</span>
                </>
              )}
            </button>
            {micFeedback && (
              <div className="absolute right-0 top-full mt-1.5 z-50 w-64 p-2 rounded-lg bg-slate-900 text-white text-[11px] shadow-xl border border-slate-700 animate-in fade-in">
                {micFeedback}
              </div>
            )}
          </div>

          {/* J.A.R.V.I.S. Iron Man Voice Assistant Launcher */}
          {onOpenJarvis && (
            <button
              onClick={onOpenJarvis}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-bold bg-slate-950 hover:bg-cyan-950 text-cyan-400 border border-cyan-500/50 shadow-[0_0_12px_rgba(6,182,212,0.3)] transition-all cursor-pointer"
              title="Activate J.A.R.V.I.S. Iron Man Voice Assistant (Password: 1987)"
            >
              <Cpu className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
              <span>J.A.R.V.I.S.</span>
            </button>
          )}

          {/* Quick Create + Invoicing & Expenses */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={onOpenScanReceipt}
              className="hidden lg:flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-medium border border-slate-200 transition-colors"
              title="Scan Receipt with AI OCR"
            >
              <Receipt className="w-3.5 h-3.5 text-slate-500" />
              <span>AI Scan Receipt</span>
            </button>

            <button
              onClick={onOpenCreateExpense}
              className="flex items-center gap-1 px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-medium border border-slate-200 transition-colors"
            >
              <Plus className="w-3.5 h-3.5 text-slate-500" />
              <span className="hidden sm:inline">Expense</span>
            </button>

            <button
              onClick={onOpenCreateInvoice}
              className="flex items-center gap-1 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-medium shadow-xs transition-colors"
            >
              <Plus className="w-3.5 h-3.5 text-emerald-400" />
              <span>New Invoice</span>
            </button>
          </div>

          {/* Settings / Data Menu */}
          <div className="relative">
            <button
              onClick={() => setShowSettingsMenu(!showSettingsMenu)}
              className="p-1.5 text-slate-500 hover:text-slate-800 rounded-lg hover:bg-slate-100 transition-colors"
              title="Data & Company Tools"
            >
              <Building2 className="w-4 h-4" />
            </button>

            {showSettingsMenu && (
              <div className="absolute right-0 mt-2 w-64 bg-white rounded-xl shadow-xl border border-slate-200 py-2 z-50 animate-in fade-in zoom-in-95 duration-100">
                <div className="px-3 py-2 border-b border-slate-100">
                  <div className="text-xs font-semibold text-slate-800">{company.name}</div>
                  <div className="text-[11px] text-slate-500">{company.email}</div>
                </div>

                <div className="py-1">
                  <button
                    onClick={() => {
                      onOpenCurrencySettings();
                      setShowSettingsMenu(false);
                    }}
                    className="w-full text-left px-3 py-2 text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                  >
                    <Globe className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Currency & FX Rates Settings</span>
                  </button>

                  <button
                    onClick={() => {
                      setShowSettingsMenu(false);
                      onOpenBackgroundSettings();
                    }}
                    className="w-full text-left px-3 py-2 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2"
                  >
                    <ImageIcon className="w-3.5 h-3.5 text-cyan-600" />
                    <span>System Background Wallpaper</span>
                  </button>

                  <button
                    onClick={() => {
                      setShowSettingsMenu(false);
                      onOpenShareModal();
                    }}
                    className="w-full text-left px-3 py-2 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2"
                  >
                    <Share2 className="w-3.5 h-3.5 text-slate-500" />
                    <span>Share Link & Data Backup</span>
                  </button>

                  <button
                    onClick={() => {
                      setShowSettingsMenu(false);
                      onOpenInstallModal();
                    }}
                    className="w-full text-left px-3 py-2 text-xs text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 flex items-center gap-2 font-bold"
                  >
                    <Download className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Install Web App (PWA / Desktop)</span>
                  </button>

                  {onOpenMasterPdfExport && (
                    <button
                      onClick={() => {
                        setShowSettingsMenu(false);
                        onOpenMasterPdfExport();
                      }}
                      className="w-full text-left px-3 py-2 text-xs text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center gap-2 font-semibold"
                    >
                      <FileText className="w-3.5 h-3.5 text-rose-600" />
                      <span>Take All Data as Master PDF</span>
                    </button>
                  )}

                  <button
                    onClick={() => {
                      setShowSettingsMenu(false);
                      exportPromptHistoryPdf(company);
                    }}
                    className="w-full text-left px-3 py-2 text-xs text-indigo-700 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 flex items-center gap-2 font-semibold"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Export Prompt & Requirement History (PDF)</span>
                  </button>

                  <button
                    onClick={handleExport}
                    className="w-full text-left px-3 py-2 text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                  >
                    <Download className="w-3.5 h-3.5 text-slate-500" />
                    <span>Export Accounting Data (JSON)</span>
                  </button>

                  {/* IndexedDB Offline Storage Panel */}
                  <div className="mx-2 my-1.5 p-2.5 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-900/50">
                    <div className="flex items-center justify-between text-[11px] mb-1">
                      <div className="flex items-center gap-1.5 font-bold text-emerald-800 dark:text-emerald-300">
                        <Database className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                        <span>IndexedDB Storage</span>
                      </div>
                      <span className="text-[10px] px-1.5 py-0.2 bg-emerald-200/60 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200 rounded font-semibold">Active</span>
                    </div>
                    <p className="text-[10px] text-emerald-700 dark:text-emerald-400 mb-2 leading-relaxed">
                      All financial data, invoices ({indexedDBStatus?.invoicesCount ?? invoices.length}), and expenses ({indexedDBStatus?.expensesCount ?? expenses.length}) are saved locally for offline access.
                    </p>
                    <button
                      onClick={async () => {
                        setIsPersistingDB(true);
                        await persistToIndexedDB();
                        setIsPersistingDB(false);
                        setPersistSuccessMsg('Saved to IndexedDB!');
                        setTimeout(() => setPersistSuccessMsg(null), 3000);
                      }}
                      disabled={isPersistingDB}
                      className="w-full py-1 px-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-[10px] font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <ShieldCheck className="w-3 h-3" />
                      <span>{isPersistingDB ? 'Saving...' : persistSuccessMsg || 'Force Flush to IndexedDB'}</span>
                    </button>
                  </div>

                  <label className="w-full text-left px-3 py-2 text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer">
                    <Upload className="w-3.5 h-3.5 text-slate-500" />
                    <span>Import Backup File</span>
                    <input 
                      type="file" 
                      accept=".json" 
                      onChange={handleImport} 
                      className="hidden" 
                    />
                  </label>

                  <button
                    onClick={() => {
                      if (confirmReset) {
                        resetToDemoData();
                        setShowSettingsMenu(false);
                        setConfirmReset(false);
                      } else {
                        setConfirmReset(true);
                        setTimeout(() => setConfirmReset(false), 5000);
                      }
                    }}
                    className={`w-full text-left px-3 py-2 text-xs flex items-center gap-2 transition-colors ${
                      confirmReset ? 'bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-300 font-bold' : 'text-rose-600 hover:bg-rose-50'
                    }`}
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-rose-500" />
                    <span>{confirmReset ? 'Tap Again to Confirm Clear' : 'Clear All Data & Start Fresh'}</span>
                  </button>
                </div>

                {importError && (
                  <div className="px-3 py-1.5 text-[11px] text-rose-600 bg-rose-50 border-t border-rose-100">
                    {importError}
                  </div>
                )}
              </div>
            )}
          </div>

        </div>

      </div>
    </header>
  );
};
