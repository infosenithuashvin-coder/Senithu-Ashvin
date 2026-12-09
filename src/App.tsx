import React, { useState } from 'react';
import { AccountingProvider, useAccounting } from './context/AccountingContext';
import { Header } from './components/layout/Header';
import { Sidebar, NavTab } from './components/layout/Sidebar';
import { DashboardOverview } from './components/dashboard/DashboardOverview';
import { InvoicingView } from './components/invoicing/InvoicingView';
import { ExpensesView } from './components/expenses/ExpensesView';
import { BankingReconciliationView } from './components/banking/BankingReconciliationView';
import { FinancialReportsView } from './components/reports/FinancialReportsView';
import { ChartOfAccountsView } from './components/ledger/ChartOfAccountsView';
import { ContactsView } from './components/contacts/ContactsView';
import { CreateInvoiceModal } from './components/invoicing/CreateInvoiceModal';
import { CreateExpenseModal } from './components/expenses/CreateExpenseModal';
import { ReceiptScannerModal } from './components/expenses/ReceiptScannerModal';
import { AIBookkeeperDrawer } from './components/ai/AIBookkeeperDrawer';
import { CurrencySettingsModal } from './components/currency/CurrencySettingsModal';
import { PaymentGatewaysView } from './components/payments/PaymentGatewaysView';
import { BudgetsView } from './components/budgets/BudgetsView';
import { LoginPortal } from './components/auth/LoginPortal';
import { PriceEditorModal } from './components/prices/PriceEditorModal';
import { TourismView } from './components/tourism/TourismView';
import { PullToRefresh } from './components/common/PullToRefresh';
import { CreateContactModal } from './components/contacts/CreateContactModal';
import { MasterPdfExportModal } from './components/common/MasterPdfExportModal';
import { ActivityLogView } from './components/audit/ActivityLogView';
import { JarvisVoiceAssistant } from './components/ai/JarvisVoiceAssistant';
import { SystemBackgroundLayer } from './components/common/SystemBackgroundLayer';
import { BackgroundSettingsModal } from './components/common/BackgroundSettingsModal';
import { ShareAndDownloadModal } from './components/common/ShareAndDownloadModal';
import { PWAInstallModal } from './components/common/PWAInstallModal';
import { AdministratorStudioView } from './components/admin/AdministratorStudioView';
import { AppBootAnimation } from './components/common/AppBootAnimation';
import { AnimationProvider, useAppAnimation } from './context/AnimationContext';
import { isAdminStudioDeepLink, isItinerarySuiteDeepLink } from './utils/appUrls';
import { ItinerarySuiteApp } from './suite/ItinerarySuiteApp';
import { AnimatePresence, motion } from 'motion/react';
import { Cpu } from 'lucide-react';
import { usePWAInstall } from './hooks/usePWAInstall';

function AccountingAppContent() {
  const { isAuthenticated, syncWithBackend, isSyncing, lastSyncedAt } = useAccounting();
  const { settings: animSettings, transitionDuration, animationsEnabled } = useAppAnimation();

  const [isSuiteMode, setIsSuiteMode] = useState<boolean>(() => isItinerarySuiteDeepLink());
  const [activeTab, setActiveTab] = useState<NavTab>(() =>
    isAdminStudioDeepLink() ? 'admin' : 'dashboard'
  );

  const openItinerarySuite = () => {
    setIsSuiteMode(true);
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('section', 'itinerary-suite');
      window.history.replaceState({}, '', url.toString());
    } catch {}
  };

  const exitItinerarySuite = () => {
    setIsSuiteMode(false);
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('section');
      url.searchParams.delete('suite');
      if (url.pathname.toLowerCase().startsWith('/itinerary-suite')) {
        url.pathname = '/';
      }
      window.history.replaceState({}, '', url.toString());
    } catch {}
  };
  const [isCreateInvoiceOpen, setIsCreateInvoiceOpen] = useState(false);
  const [isCreateExpenseOpen, setIsCreateExpenseOpen] = useState(false);
  const [isCreateContactOpen, setIsCreateContactOpen] = useState(false);
  const [isMasterPdfModalOpen, setIsMasterPdfModalOpen] = useState(false);
  const [isScanReceiptOpen, setIsScanReceiptOpen] = useState(false);
  const [isAiDrawerOpen, setIsAiDrawerOpen] = useState(false);
  const [isCurrencyModalOpen, setIsCurrencyModalOpen] = useState(false);
  const [isPriceEditorOpen, setIsPriceEditorOpen] = useState(false);
  const [isJarvisOpen, setIsJarvisOpen] = useState(false);
  const [isBackgroundModalOpen, setIsBackgroundModalOpen] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [isInstallModalOpen, setIsInstallModalOpen] = useState(false);
  const { isStandalone, isIframe, isInstallIntent } = usePWAInstall();

  React.useEffect(() => {
    if (isInstallIntent && !isIframe && !isStandalone) {
      setIsInstallModalOpen(true);
      try {
        const url = new URL(window.location.href);
        url.searchParams.delete('install');
        window.history.replaceState({}, '', url.toString());
      } catch {}
    }
  }, [isInstallIntent, isIframe, isStandalone]);

  if (isSuiteMode) {
    return <ItinerarySuiteApp onExitToErp={exitItinerarySuite} />;
  }

  if (!isAuthenticated) {
    return (
      <>
        <AppBootAnimation />
        <LoginPortal onOpenItinerarySuite={openItinerarySuite} />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col font-sans text-slate-900 dark:text-slate-100 transition-colors relative">
      {/* System Entire Background Image Layer */}
      <SystemBackgroundLayer />
      
      {/* App Launch Animation Overlay */}
      <AppBootAnimation />

      {/* Top Navbar */}
      <Header
        onOpenCreateInvoice={() => setIsCreateInvoiceOpen(true)}
        onOpenCreateExpense={() => setIsCreateExpenseOpen(true)}
        onOpenScanReceipt={() => setIsScanReceiptOpen(true)}
        onOpenAiDrawer={() => setIsAiDrawerOpen(true)}
        onOpenCurrencySettings={() => setIsCurrencyModalOpen(true)}
        onOpenPriceEditor={() => setIsPriceEditorOpen(true)}
        onOpenMasterPdfExport={() => setIsMasterPdfModalOpen(true)}
        onOpenJarvis={() => setIsJarvisOpen(true)}
        onOpenBackgroundSettings={() => setIsBackgroundModalOpen(true)}
        onOpenShareModal={() => setIsShareModalOpen(true)}
        onOpenInstallModal={() => setIsInstallModalOpen(true)}
        onOpenAdminStudio={() => setActiveTab('admin')}
        isAiDrawerOpen={isAiDrawerOpen}
      />

      {/* Main Layout Area */}
      <div className="flex-1 flex flex-col md:flex-row">
        
        {/* Left Sidebar */}
        <Sidebar
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          onOpenAiDrawer={() => setIsAiDrawerOpen(true)}
          onOpenInstallModal={() => setIsInstallModalOpen(true)}
          onOpenItinerarySuite={openItinerarySuite}
        />

        {/* Content View Area with iOS Pull-to-Refresh Gesture & Motion View Transitions */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full">
          <PullToRefresh
            onRefresh={syncWithBackend}
            isRefreshing={isSyncing}
            lastSyncedAt={lastSyncedAt}
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={
                  animSettings.enablePageTransitions && animationsEnabled
                    ? { opacity: 0, y: 10 }
                    : { opacity: 1, y: 0 }
                }
                animate={{ opacity: 1, y: 0 }}
                exit={
                  animSettings.enablePageTransitions && animationsEnabled
                    ? { opacity: 0, y: -6 }
                    : { opacity: 1, y: 0 }
                }
                transition={{
                  duration: animSettings.enablePageTransitions ? transitionDuration : 0,
                  ease: [0.16, 1, 0.3, 1],
                }}
              >
                {activeTab === 'dashboard' && (
                  <DashboardOverview
                    onSelectTab={setActiveTab}
                    onOpenCreateInvoice={() => setIsCreateInvoiceOpen(true)}
                    onOpenCreateExpense={() => setIsCreateExpenseOpen(true)}
                    onOpenScanReceipt={() => setIsScanReceiptOpen(true)}
                    onOpenAiDrawer={() => setIsAiDrawerOpen(true)}
                    onOpenCreateContact={() => setIsCreateContactOpen(true)}
                    onOpenMasterPdf={() => setIsMasterPdfModalOpen(true)}
                    onOpenInstallModal={() => setIsInstallModalOpen(true)}
                  />
                )}

                {activeTab === 'tours' && <TourismView />}
                {activeTab === 'invoices' && <InvoicingView />}
                {activeTab === 'expenses' && <ExpensesView />}
                {activeTab === 'budgets' && <BudgetsView />}
                {activeTab === 'banking' && <BankingReconciliationView />}
                {activeTab === 'payments' && <PaymentGatewaysView />}
                {activeTab === 'reports' && <FinancialReportsView />}
                {activeTab === 'accounts' && <ChartOfAccountsView />}
                {activeTab === 'contacts' && <ContactsView />}
                {activeTab === 'activity' && <ActivityLogView />}
                {activeTab === 'admin' && (
                  <AdministratorStudioView
                    onSelectTab={setActiveTab}
                    onOpenBackgroundSettings={() => setIsBackgroundModalOpen(true)}
                    onOpenMasterPdf={() => setIsMasterPdfModalOpen(true)}
                    onOpenJarvis={() => setIsJarvisOpen(true)}
                    onOpenCurrencySettings={() => setIsCurrencyModalOpen(true)}
                    onOpenPriceEditor={() => setIsPriceEditorOpen(true)}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </PullToRefresh>
        </main>

      </div>

      {/* Modals & Slide-overs */}
      <CreateInvoiceModal
        isOpen={isCreateInvoiceOpen}
        onClose={() => setIsCreateInvoiceOpen(false)}
        onInvoiceCreated={() => {
          setActiveTab('invoices');
        }}
      />

      <CreateExpenseModal
        isOpen={isCreateExpenseOpen}
        onClose={() => setIsCreateExpenseOpen(false)}
        onExpenseCreated={() => {
          setActiveTab('expenses');
        }}
      />

      <ReceiptScannerModal
        isOpen={isScanReceiptOpen}
        onClose={() => setIsScanReceiptOpen(false)}
        onExpenseCreated={() => {
          setActiveTab('expenses');
        }}
      />

      <CurrencySettingsModal
        isOpen={isCurrencyModalOpen}
        onClose={() => setIsCurrencyModalOpen(false)}
      />

      <PriceEditorModal
        isOpen={isPriceEditorOpen}
        onClose={() => setIsPriceEditorOpen(false)}
      />

      <CreateContactModal
        isOpen={isCreateContactOpen}
        onClose={() => setIsCreateContactOpen(false)}
        onContactCreated={() => {
          setActiveTab('contacts');
        }}
      />

      <MasterPdfExportModal
        isOpen={isMasterPdfModalOpen}
        onClose={() => setIsMasterPdfModalOpen(false)}
      />

      <AIBookkeeperDrawer
        isOpen={isAiDrawerOpen}
        onClose={() => setIsAiDrawerOpen(false)}
        onNavigateToTab={setActiveTab}
      />

      {/* J.A.R.V.I.S. Iron Man Voice Assistant */}
      <JarvisVoiceAssistant
        isOpen={isJarvisOpen}
        onClose={() => setIsJarvisOpen(false)}
        onNavigateToTab={setActiveTab}
        onOpenCreateInvoice={() => setIsCreateInvoiceOpen(true)}
        onOpenCreateExpense={() => setIsCreateExpenseOpen(true)}
        onOpenMasterPdf={() => setIsMasterPdfModalOpen(true)}
        onOpenBackgroundSettings={() => setIsBackgroundModalOpen(true)}
        onOpenInstallModal={() => setIsInstallModalOpen(true)}
      />

      {/* Entire System Background Wallpaper Customizer Modal */}
      <BackgroundSettingsModal
        isOpen={isBackgroundModalOpen}
        onClose={() => setIsBackgroundModalOpen(false)}
      />

      {/* Share & Download Web/Desktop App Modal */}
      <ShareAndDownloadModal
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        onOpenInstallModal={() => {
          setIsShareModalOpen(false);
          setIsInstallModalOpen(true);
        }}
      />

      {/* In-App Web App (PWA) Install Modal */}
      <PWAInstallModal
        isOpen={isInstallModalOpen}
        onClose={() => setIsInstallModalOpen(false)}
      />

      {/* Floating Arc Reactor Summon Button for J.A.R.V.I.S. */}
      <button
        onClick={() => setIsJarvisOpen(true)}
        className="fixed bottom-6 right-6 z-40 w-14 h-14 rounded-full bg-slate-950 border-2 border-cyan-400 shadow-[0_0_25px_rgba(6,182,212,0.6)] flex items-center justify-center text-cyan-300 hover:scale-110 active:scale-95 transition-all group cursor-pointer"
        title="J.A.R.V.I.S. Iron Man Voice Assistant (Password: 1987)"
      >
        <div className="absolute inset-1 rounded-full border border-dashed border-cyan-400/50 group-hover:animate-spin" />
        <Cpu className="w-6 h-6 text-cyan-400 animate-pulse" />
      </button>

    </div>
  );
}

export default function App() {
  return (
    <AnimationProvider>
      <AccountingProvider>
        <AccountingAppContent />
      </AccountingProvider>
    </AnimationProvider>
  );
}
