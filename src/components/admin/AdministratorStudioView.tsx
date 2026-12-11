import React, { useState, useRef } from 'react';
import { motion } from 'motion/react';
import {
  Sliders,
  Link2,
  Copy,
  Check,
  ExternalLink,
  Play,
  Sparkles,
  Building2,
  ShieldCheck,
  Database,
  RefreshCw,
  Download,
  Upload,
  Lock,
  Cpu,
  Image as ImageIcon,
  FileText,
  Compass,
  Landmark,
  Users,
  BarChart3,
  CreditCard,
  Clock,
  RotateCcw,
  CheckCircle2,
  Layers,
  Zap,
  Eye,
} from 'lucide-react';
import { useAccounting } from '../../context/AccountingContext';
import { useAppAnimation, MotionProfile } from '../../context/AnimationContext';
import { NavTab } from '../layout/Sidebar';
import {
  DEV_APP_URL,
  SHARED_APP_URL,
  getAdminStudioUrl,
  getLiveOrigin,
} from '../../utils/appUrls';
import { HANSANA_LOGO_SRC } from '../../utils/logoAsset';

interface AdministratorStudioViewProps {
  onSelectTab: (tab: NavTab) => void;
  onOpenBackgroundSettings: () => void;
  onOpenMasterPdf: () => void;
  onOpenJarvis: () => void;
  onOpenCurrencySettings: () => void;
  onOpenPriceEditor: () => void;
}

type StudioSection = 'overview' | 'animations' | 'identity' | 'system';

export const AdministratorStudioView: React.FC<AdministratorStudioViewProps> = ({
  onSelectTab,
  onOpenBackgroundSettings,
  onOpenMasterPdf,
  onOpenJarvis,
  onOpenCurrencySettings,
  onOpenPriceEditor,
}) => {
  const {
    company,
    updateCompanySettings,
    summary,
    formatMoney,
    invoices,
    expenses,
    tourBookings,
    tourVehicles,
    paymentGateways,
    logout,
    syncWithBackend,
    isSyncing,
    lastSyncedAt,
    indexedDBStatus,
    persistToIndexedDB,
    exportDataJson,
    importDataJson,
    isDarkMode,
    toggleDarkMode,
  } = useAccounting();

  const {
    settings: animSettings,
    updateSettings: updateAnimSettings,
    resetAnimationDefaults,
    replaySplash,
  } = useAppAnimation();

  const [activeSection, setActiveSection] = useState<StudioSection>('overview');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [previewTrigger, setPreviewTrigger] = useState(0);
  const [identityForm, setIdentityForm] = useState({
    name: company.name,
    email: company.email,
    phone: company.phone,
    taxNumber: company.taxNumber,
    address: company.address,
    taxName: company.taxName,
    standardTaxRate: String((company.standardTaxRate || 0.1) * 100),
    fiscalYearEnd: company.fiscalYearEnd,
  });
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [dbFlushMsg, setDbFlushMsg] = useState<string | null>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);

  const liveOrigin = getLiveOrigin();
  const liveStudioUrl = getAdminStudioUrl(liveOrigin);
  const sharedStudioUrl = getAdminStudioUrl(SHARED_APP_URL);
  const devStudioUrl = getAdminStudioUrl(DEV_APP_URL);

  const handleCopy = async (value: string, key: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value);
      }
    } catch {
      // Clipboard blocked in restricted iframe
    }
    setCopiedId(key);
    setTimeout(() => setCopiedId(null), 2500);
  };

  const handleSaveIdentity = (e: React.FormEvent) => {
    e.preventDefault();
    const rateNum = parseFloat(identityForm.standardTaxRate);
    updateCompanySettings({
      name: identityForm.name.trim() || company.name,
      email: identityForm.email.trim(),
      phone: identityForm.phone.trim(),
      taxNumber: identityForm.taxNumber.trim(),
      address: identityForm.address.trim(),
      taxName: identityForm.taxName.trim() || 'GST',
      standardTaxRate: Number.isFinite(rateNum) ? Math.max(0, rateNum / 100) : company.standardTaxRate,
      fiscalYearEnd: identityForm.fiscalYearEnd.trim() || 'December 31',
    });
    setSavedNotice('Organization settings saved to local ledger and IndexedDB.');
    setTimeout(() => setSavedNotice(null), 3500);
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const dataUrl = evt.target?.result as string;
      if (dataUrl) {
        updateCompanySettings({ logoUrl: dataUrl });
        setSavedNotice('Company logo updated.');
        setTimeout(() => setSavedNotice(null), 3000);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const ok = importDataJson((evt.target?.result as string) || '');
      setDbFlushMsg(ok ? 'Backup restored successfully.' : 'Invalid JSON backup file.');
      setTimeout(() => setDbFlushMsg(null), 4000);
    };
    reader.readAsText(file);
  };

  const motionProfiles: Array<{
    id: MotionProfile;
    label: string;
    detail: string;
    timing: string;
  }> = [
    {
      id: 'cinematic',
      label: 'Cinematic',
      detail: 'Extended smooth spring curves and full launch reveal',
      timing: '340ms ease',
    },
    {
      id: 'balanced',
      label: 'Balanced (Default)',
      detail: 'Responsive transitions with clean stagger cadence',
      timing: '220ms ease',
    },
    {
      id: 'crisp',
      label: 'Crisp Fast',
      detail: 'Ultra-snappy productivity feedback for high-volume entry',
      timing: '140ms ease',
    },
    {
      id: 'reduced',
      label: 'Reduced Motion',
      detail: 'Disables non-essential motion for accessibility',
      timing: '0ms instant',
    },
  ];

  const activeTours = tourBookings.filter(
    (b) => b.status === 'confirmed' || b.status === 'in-progress'
  ).length;
  const readyVehicles = tourVehicles.filter((v) => v.status === 'Available').length;
  const enabledGateways = paymentGateways.filter((g) => g.isEnabled).length;

  return (
    <div className="space-y-6">
      {/* Studio Header */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>Administration</span>
            <span aria-hidden="true">/</span>
            <span className="text-emerald-700 dark:text-emerald-400 font-medium">
              Administrator Studio
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Administrator Studio
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
            Manage app animations, brand identity, direct access links, and enterprise ledger controls for{' '}
            {company.name}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            onClick={replaySplash}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5" />
            <span>Play App Animation</span>
          </button>

          <button
            onClick={() => handleCopy(liveStudioUrl, 'header-studio')}
            className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            {copiedId === 'header-studio' ? (
              <Check className="w-3.5 h-3.5 text-emerald-600" />
            ) : (
              <Link2 className="w-3.5 h-3.5 text-emerald-600" />
            )}
            <span>{copiedId === 'header-studio' ? 'Studio Link Copied' : 'Copy Studio Link'}</span>
          </button>
        </div>
      </div>

      {/* Direct Access Links Panel */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Direct Application & Administrator Studio Links
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Open or share these direct URLs to launch straight into the Administrator Studio or the main ERP workspace.
            </p>
          </div>
          <a
            href={liveStudioUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="px-3.5 py-2 bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors self-start sm:self-auto whitespace-nowrap"
          >
            <span>Open Studio in New Tab</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
          {[
            {
              key: 'live-studio',
              label: 'Administrator Studio (Current Environment)',
              url: liveStudioUrl,
            },
            {
              key: 'shared-studio',
              label: 'Shared Production Studio Link',
              url: sharedStudioUrl,
            },
            {
              key: 'dev-studio',
              label: 'Development Studio Link',
              url: devStudioUrl,
            },
          ].map((item) => (
            <div
              key={item.key}
              className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-2"
            >
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                {item.label}
              </div>
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  readOnly
                  value={item.url}
                  aria-label={item.label}
                  className="flex-1 min-w-0 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-700 dark:text-slate-300 select-all"
                />
                <button
                  onClick={() => handleCopy(item.url, item.key)}
                  className="p-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer shrink-0"
                  title="Copy link"
                >
                  {copiedId === item.key ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white transition-colors shrink-0"
                  title="Open link"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Section Navigation Tabs */}
      <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl w-fit overflow-x-auto max-w-full">
        {[
          { id: 'overview' as StudioSection, label: 'Operations Control', icon: Layers },
          { id: 'animations' as StudioSection, label: 'App Animation Studio', icon: Sparkles },
          { id: 'identity' as StudioSection, label: 'Brand & Identity', icon: Building2 },
          { id: 'system' as StudioSection, label: 'Security & Storage', icon: ShieldCheck },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeSection === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveSection(tab.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${active ? 'text-emerald-600 dark:text-emerald-400' : ''}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* SECTION 1: OPERATIONS CONTROL */}
      {activeSection === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">Cash Position</div>
              <div className="text-xl font-bold text-slate-900 dark:text-white mt-1 font-mono tabular-nums">
                {formatMoney(summary.totalCash)}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                Receivables: {formatMoney(summary.totalReceivables)}
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">Active Tour Pipeline</div>
              <div className="text-xl font-bold text-slate-900 dark:text-white mt-1 font-mono tabular-nums">
                {activeTours} / {tourBookings.length}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                {readyVehicles} of {tourVehicles.length} vehicles ready
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">Ledger Documents</div>
              <div className="text-xl font-bold text-slate-900 dark:text-white mt-1 font-mono tabular-nums">
                {invoices.length + expenses.length}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                {invoices.length} invoices · {expenses.length} expenses
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">Gateway & Bank Feeds</div>
              <div className="text-xl font-bold text-slate-900 dark:text-white mt-1 font-mono tabular-nums">
                {enabledGateways} Active
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                {summary.unreconciledCount} unreconciled bank items
              </div>
            </div>
          </div>

          {/* Direct Module Launchers */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4">
              Executive Command Shortcuts
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {[
                {
                  title: 'Tours & Fleet Dispatch',
                  desc: 'Manage tour packages, bookings, and vehicles',
                  icon: Compass,
                  action: () => onSelectTab('tours'),
                },
                {
                  title: 'Master Price Editor',
                  desc: 'Update tour package rates & line pricing',
                  icon: Sliders,
                  action: onOpenPriceEditor,
                },
                {
                  title: 'FX & Currency Studio',
                  desc: `Base currency ${company.currency} & live FX rates`,
                  icon: Landmark,
                  action: onOpenCurrencySettings,
                },
                {
                  title: 'Payment Gateways',
                  desc: 'Configure Stripe, PayPal, Square & bank wire',
                  icon: CreditCard,
                  action: () => onSelectTab('payments'),
                },
                {
                  title: 'Chart of Accounts',
                  desc: 'Inspect double-entry ledger accounts',
                  icon: BarChart3,
                  action: () => onSelectTab('accounts'),
                },
                {
                  title: 'Tourists & Suppliers',
                  desc: 'Manage client & partner directory',
                  icon: Users,
                  action: () => onSelectTab('contacts'),
                },
                {
                  title: 'Activity & Audit Log',
                  desc: 'Review system timeline & journal audit trail',
                  icon: Clock,
                  action: () => onSelectTab('activity'),
                },
                {
                  title: 'J.A.R.V.I.S. Voice HUD',
                  desc: 'Open voice-activated command assistant',
                  icon: Cpu,
                  action: onOpenJarvis,
                },
              ].map((shortcut) => {
                const Icon = shortcut.icon;
                return (
                  <button
                    key={shortcut.title}
                    onClick={shortcut.action}
                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-emerald-500/60 dark:hover:border-emerald-500/50 bg-slate-50/70 dark:bg-slate-950/50 hover:bg-white dark:hover:bg-slate-800/80 text-left transition-colors cursor-pointer group"
                  >
                    <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 flex items-center justify-center mb-2.5">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors">
                      {shortcut.title}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                      {shortcut.desc}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* SECTION 2: APP ANIMATION STUDIO */}
      {activeSection === 'animations' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Motion Profile & Choreography
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Customize app boot animations, page transitions, and GPU-accelerated feedback across all views.
                </p>
              </div>
              <button
                onClick={resetAnimationDefaults}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            </div>

            {/* Profile Selector */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {motionProfiles.map((profile) => {
                const selected = animSettings.motionProfile === profile.id;
                return (
                  <button
                    key={profile.id}
                    onClick={() => {
                      updateAnimSettings({ motionProfile: profile.id });
                      setPreviewTrigger((n) => n + 1);
                    }}
                    className={`p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                      selected
                        ? 'border-emerald-600 bg-emerald-50/70 dark:bg-emerald-950/40'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900 dark:text-white">
                        {profile.label}
                      </span>
                      <span className="text-[11px] font-mono text-emerald-700 dark:text-emerald-400 tabular-nums">
                        {profile.timing}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                      {profile.detail}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Feature Toggles */}
            <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              {[
                {
                  key: 'enableSplashIntro' as const,
                  title: 'Brand Launch Splash Animation',
                  desc: 'Play the orbital emblem reveal when opening the application.',
                },
                {
                  key: 'enablePageTransitions' as const,
                  title: 'Smooth View & Tab Transitions',
                  desc: 'Animate workspace navigation between Dashboard, Tours, Invoices, and Studio.',
                },
                {
                  key: 'enableAmbientMotion' as const,
                  title: 'Ambient Micro-Motion & Stagger',
                  desc: 'Enable staggered KPI card entrances and active sidebar slide indicator.',
                },
              ].map((toggle) => {
                const checked = animSettings[toggle.key];
                return (
                  <div
                    key={toggle.key}
                    className="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/50 border border-slate-200/80 dark:border-slate-800"
                  >
                    <div>
                      <div className="text-xs font-bold text-slate-900 dark:text-white">
                        {toggle.title}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {toggle.desc}
                      </div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={checked}
                      onClick={() => updateAnimSettings({ [toggle.key]: !checked })}
                      className={`w-11 h-6 rounded-full transition-colors p-0.5 cursor-pointer shrink-0 ${
                        checked ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'
                      }`}
                    >
                      <span
                        className={`block w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                          checked ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Live Animation Stage */}
          <div className="lg:col-span-5 bg-slate-950 text-white border border-slate-800 rounded-2xl p-6 flex flex-col justify-between space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Eye className="w-4 h-4 text-emerald-400" />
                <span className="text-xs font-bold text-slate-200">Live Animation Stage</span>
              </div>
              <button
                onClick={() => setPreviewTrigger((n) => n + 1)}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-emerald-300 flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Zap className="w-3.5 h-3.5" />
                <span>Test Transition</span>
              </button>
            </div>

            <div className="relative h-64 rounded-xl bg-slate-900 border border-slate-800 overflow-hidden flex items-center justify-center p-5">
              <motion.div
                key={previewTrigger}
                initial={
                  animSettings.motionProfile === 'reduced'
                    ? { opacity: 1 }
                    : { opacity: 0, y: 18, scale: 0.94 }
                }
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{
                  duration:
                    animSettings.motionProfile === 'reduced'
                      ? 0
                      : animSettings.motionProfile === 'crisp'
                      ? 0.16
                      : animSettings.motionProfile === 'cinematic'
                      ? 0.48
                      : 0.28,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="w-full max-w-xs space-y-3 text-center"
              >
                <div className="relative w-16 h-16 mx-auto flex items-center justify-center">
                  <motion.div
                    animate={
                      animSettings.motionProfile === 'reduced' || !animSettings.enableAmbientMotion
                        ? {}
                        : { rotate: 360 }
                    }
                    transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
                    className="absolute inset-0 rounded-full border border-dashed border-emerald-400/60"
                  />
                  <div className="w-11 h-11 rounded-xl bg-white p-1 flex items-center justify-center">
                    <img
                      src={company?.logoUrl || HANSANA_LOGO_SRC}
                      alt="Preview Emblem"
                      className="w-full h-full object-contain rounded-lg"
                    />
                  </div>
                </div>

                <div>
                  <div className="text-sm font-bold text-white">
                    {company.name}
                  </div>
                  <div className="text-xs text-emerald-400 mt-0.5">
                    Profile: {animSettings.motionProfile}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-1">
                  {[0, 1, 2].map((idx) => (
                    <motion.div
                      key={`${previewTrigger}-${idx}`}
                      initial={animSettings.motionProfile === 'reduced' ? { opacity: 1 } : { opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        delay: animSettings.motionProfile === 'reduced' ? 0 : idx * 0.08,
                        duration: 0.25,
                      }}
                      className="p-2 rounded-lg bg-slate-800/80 border border-slate-700 text-[11px] font-mono tabular-nums text-slate-300"
                    >
                      0{idx + 1}
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            </div>

            <button
              onClick={replaySplash}
              className="w-full py-3 px-4 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Play className="w-4 h-4" />
              <span>Launch Full App Intro Animation</span>
            </button>
          </div>
        </div>
      )}

      {/* SECTION 3: BRAND & IDENTITY */}
      {activeSection === 'identity' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleSaveIdentity}
            className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Company Profile & Fiscal Configuration
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Changes propagate immediately to invoices, PDF exports, and headers.
                </p>
              </div>
              {savedNotice && (
                <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{savedNotice}</span>
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Registered Company Name
                </label>
                <input
                  type="text"
                  value={identityForm.name}
                  onChange={(e) => setIdentityForm({ ...identityForm, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Official Email
                </label>
                <input
                  type="email"
                  value={identityForm.email}
                  onChange={(e) => setIdentityForm({ ...identityForm, email: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Telephone
                </label>
                <input
                  type="text"
                  value={identityForm.phone}
                  onChange={(e) => setIdentityForm({ ...identityForm, phone: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Tax / Business Registration ID
                </label>
                <input
                  type="text"
                  value={identityForm.taxNumber}
                  onChange={(e) => setIdentityForm({ ...identityForm, taxNumber: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-white"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Headquarters Address
                </label>
                <input
                  type="text"
                  value={identityForm.address}
                  onChange={(e) => setIdentityForm({ ...identityForm, address: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Tax Label (GST / VAT)
                </label>
                <input
                  type="text"
                  value={identityForm.taxName}
                  onChange={(e) => setIdentityForm({ ...identityForm, taxName: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Standard Tax Rate (%)
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={identityForm.standardTaxRate}
                  onChange={(e) =>
                    setIdentityForm({ ...identityForm, standardTaxRate: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-white font-mono tabular-nums"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer"
              >
                Save Organization Identity
              </button>
            </div>
          </form>

          {/* Logo & Appearance Card */}
          <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Brand Emblem & Theme
            </h3>

            <div className="flex items-center gap-4">
              <div className="w-20 h-20 rounded-2xl bg-white border border-slate-200 dark:border-slate-700 p-1.5 flex items-center justify-center overflow-hidden shrink-0">
                <img
                  src={company.logoUrl || HANSANA_LOGO_SRC}
                  alt={company.name}
                  className="w-full h-full object-contain rounded-xl"
                />
              </div>
              <div className="space-y-2">
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleLogoUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => logoInputRef.current?.click()}
                  className="px-3.5 py-2 bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Logo</span>
                </button>
                <button
                  type="button"
                  onClick={() => updateCompanySettings({ logoUrl: undefined })}
                  className="block text-xs text-slate-500 hover:text-rose-600 cursor-pointer"
                >
                  Reset to Default Logo
                </button>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
              <button
                type="button"
                onClick={onOpenBackgroundSettings}
                className="w-full py-2.5 px-4 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <ImageIcon className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                <span>Customize System Wallpaper</span>
              </button>

              <button
                type="button"
                onClick={toggleDarkMode}
                className="w-full py-2.5 px-4 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold cursor-pointer transition-colors"
              >
                Switch to {isDarkMode ? 'Light Mode' : 'Dark Mode'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 4: SECURITY & STORAGE */}
      {activeSection === 'system' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <Database className="w-4 h-4 text-emerald-600" />
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                IndexedDB & Cloud Ledger Synchronization
              </h2>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
                <div className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                  {indexedDBStatus?.invoicesCount ?? invoices.length}
                </div>
                <div className="text-[11px] text-slate-500">Invoices</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
                <div className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                  {indexedDBStatus?.expensesCount ?? expenses.length}
                </div>
                <div className="text-[11px] text-slate-500">Expenses</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
                <div className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                  {indexedDBStatus?.totalRecords ?? invoices.length + expenses.length}
                </div>
                <div className="text-[11px] text-slate-500">Total Records</div>
              </div>
            </div>

            {dbFlushMsg && (
              <div className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                {dbFlushMsg}
              </div>
            )}

            <div className="flex flex-wrap gap-2.5 pt-1">
              <button
                onClick={async () => {
                  await persistToIndexedDB();
                  setDbFlushMsg('All records verified and flushed to IndexedDB.');
                  setTimeout(() => setDbFlushMsg(null), 3500);
                }}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Verify & Flush IndexedDB</span>
              </button>

              <button
                onClick={() => syncWithBackend()}
                disabled={isSyncing}
                className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                <span>{isSyncing ? 'Syncing...' : lastSyncedAt ? `Synced ${lastSyncedAt}` : 'Sync Cloud Backend'}</span>
              </button>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <Lock className="w-4 h-4 text-slate-600 dark:text-slate-300" />
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Backups, Master Exports & Access Control
              </h2>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Download full JSON database snapshots, generate a complete Master PDF ledger archive, or lock the current administrator session.
            </p>

            <div className="flex flex-wrap gap-2.5">
              <button
                onClick={() => {
                  const json = exportDataJson();
                  const blob = new Blob([json], { type: 'application/json' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `hansana_admin_backup_${new Date().toISOString().split('T')[0]}.json`;
                  document.body.appendChild(a);
                  a.click();
                  document.body.removeChild(a);
                  setTimeout(() => URL.revokeObjectURL(url), 1500);
                }}
                className="px-4 py-2 bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export JSON</span>
              </button>

              <label className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>Restore JSON</span>
                <input type="file" accept=".json" onChange={handleImportBackup} className="hidden" />
              </label>

              <button
                onClick={onOpenMasterPdf}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Master PDF Export</span>
              </button>

              <button
                onClick={logout}
                className="px-4 py-2 border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Lock Admin Session</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
