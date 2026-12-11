import React, { useState } from 'react';
import { 
  X, 
  Globe, 
  Download, 
  Monitor, 
  Smartphone, 
  Copy, 
  Check, 
  ExternalLink, 
  ShieldCheck, 
  Cpu, 
  Share2,
  HardDrive,
  Sliders
} from 'lucide-react';
import { useAccounting } from '../../context/AccountingContext';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import { SHARED_APP_URL, getAdminStudioUrl, getLiveOrigin } from '../../utils/appUrls';
import { 
  downloadWindowsDesktopLauncher, 
  downloadWindowsAppModeBat, 
  downloadMacDesktopLauncher 
} from '../../utils/desktopLauncher';

interface ShareAndDownloadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenInstallModal?: () => void;
}

export const ShareAndDownloadModal: React.FC<ShareAndDownloadModalProps> = ({
  isOpen,
  onClose,
  onOpenInstallModal,
}) => {
  const { company, exportDataJson } = useAccounting();
  const { isInstallable, install } = usePWAInstall();
  const [copiedLink, setCopiedLink] = useState<string | null>(null);

  if (!isOpen) return null;

  const sharedUrl = SHARED_APP_URL;
  const adminStudioUrl = getAdminStudioUrl(getLiveOrigin());
  const sharedAdminStudioUrl = getAdminStudioUrl(SHARED_APP_URL);

  const handleCopy = async (text: string, label: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      }
    } catch {
      // Clipboard blocked in restricted iframe
    }
    setCopiedLink(label);
    setTimeout(() => setCopiedLink(null), 3000);
  };

  const handleDownloadBackup = () => {
    const json = exportDataJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mark95_accounting_backup_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] text-slate-900 dark:text-slate-100">
        
        {/* Modal Header */}
        <div className="px-6 py-4 bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700/80 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <Share2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Share & Download Application
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {company.name} · Direct Web Link & Desktop/Web App Packages
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          
          {/* SECTION 1: Direct Web Link */}
          <div className="p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/60">
            <div className="flex items-center gap-2 mb-2">
              <Globe className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-900 dark:text-emerald-300">
                1. Direct Public Web Link (Anyone Can Open)
              </h3>
            </div>
            <p className="text-xs text-emerald-700 dark:text-emerald-400 mb-3 leading-relaxed">
              Share this live cloud link with team members, accountants, or executives so they can access the live accounting system instantly from any web browser worldwide.
            </p>

            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={sharedUrl}
                  className="flex-1 bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-800 rounded-xl px-3 py-2 text-xs font-mono text-slate-800 dark:text-slate-200 select-all"
                />
                <button
                  onClick={() => handleCopy(sharedUrl, 'shared')}
                  className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors shrink-0 shadow-xs cursor-pointer"
                >
                  {copiedLink === 'shared' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedLink === 'shared' ? 'Copied!' : 'Copy Link'}</span>
                </button>
                <a
                  href={sharedUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="p-2 bg-emerald-100 dark:bg-emerald-900/60 hover:bg-emerald-200 text-emerald-800 dark:text-emerald-200 rounded-xl transition-colors shrink-0"
                  title="Open in new tab"
                >
                  <ExternalLink className="w-4 h-4" />
                </a>
              </div>

              {/* Direct Administrator Studio Link */}
              <div className="pt-2 border-t border-emerald-200/70 dark:border-emerald-800/50 space-y-1.5">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-900 dark:text-emerald-300">
                  <Sliders className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>Direct Administrator Studio Link</span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={sharedAdminStudioUrl}
                    className="flex-1 bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-800 rounded-xl px-3 py-2 text-xs font-mono text-slate-800 dark:text-slate-200 select-all"
                  />
                  <button
                    onClick={() => handleCopy(sharedAdminStudioUrl, 'admin-studio')}
                    className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors shrink-0 shadow-xs cursor-pointer"
                  >
                    {copiedLink === 'admin-studio' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedLink === 'admin-studio' ? 'Copied!' : 'Copy Studio'}</span>
                  </button>
                  <a
                    href={adminStudioUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="p-2 bg-emerald-100 dark:bg-emerald-900/60 hover:bg-emerald-200 text-emerald-800 dark:text-emerald-200 rounded-xl transition-colors shrink-0"
                    title="Open Administrator Studio in new tab"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* SECTION 2: Web App (PWA) Direct Installation */}
          <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-950/40 via-slate-900 to-slate-950 border border-emerald-500/40 text-white shadow-md">
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-emerald-400" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                  2. Direct Web App Installation (PWA)
                </h3>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold uppercase tracking-wider">
                Recommended
              </span>
            </div>
            <p className="text-xs text-slate-300 mb-3.5 leading-relaxed">
              Install Hansana Tours directly onto this device as an official Progressive Web Application. Opens in a full-screen window with no browser address bar, instant boot, and 100% offline access.
            </p>
            
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                onClick={() => {
                  if (onOpenInstallModal) {
                    onClose();
                    onOpenInstallModal();
                  } else {
                    install();
                  }
                }}
                className="px-4 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl text-xs flex items-center gap-2 shadow-md transition-all cursor-pointer transform hover:scale-105 active:scale-95"
              >
                <Download className="w-4 h-4 animate-bounce" />
                <span>Install Web App on this Device</span>
              </button>

              <a
                href={sharedUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2.5 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors border border-white/20"
                title="Open in new tab"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Open in App Window</span>
              </a>
            </div>
          </div>

          {/* SECTION 3: Desktop App Launcher Files */}
          <div className="p-4 rounded-2xl bg-cyan-950/40 dark:bg-cyan-950/60 border border-cyan-500/30">
            <div className="flex items-center gap-2 mb-2">
              <Cpu className="w-4 h-4 text-cyan-400" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-300">
                3. Download Desktop Application Launchers
              </h3>
            </div>
            <p className="text-xs text-cyan-200/80 mb-3 leading-relaxed">
              Download double-clickable native desktop launcher packages. These run Hansana Tours directly from your Desktop in full standalone application mode without any browser tabs.
            </p>

            <div className="flex flex-wrap gap-2.5">
              <button
                onClick={() => downloadWindowsAppModeBat(sharedUrl, 'Hansana_Tours_ERP')}
                className="px-3.5 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl text-xs font-semibold flex items-center gap-2 shadow-sm transition-colors cursor-pointer"
              >
                <HardDrive className="w-3.5 h-3.5" />
                <span>Download Windows App Launcher (.bat)</span>
              </button>

              <button
                onClick={() => downloadWindowsDesktopLauncher(sharedUrl, 'Hansana_Tours_ERP')}
                className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-cyan-300 border border-cyan-500/40 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer"
              >
                <Monitor className="w-3.5 h-3.5 text-cyan-400" />
                <span>Windows Shortcut (.url)</span>
              </button>

              <button
                onClick={() => downloadMacDesktopLauncher(sharedUrl, 'Hansana_Tours_ERP')}
                className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-cyan-300 border border-cyan-500/40 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer"
              >
                <Cpu className="w-3.5 h-3.5 text-cyan-400" />
                <span>macOS Launcher (.command)</span>
              </button>

              <button
                onClick={handleDownloadBackup}
                className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Ledger JSON</span>
              </button>
            </div>
          </div>

        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 bg-slate-50 dark:bg-slate-800/80 border-t border-slate-200 dark:border-slate-700/80 flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            <span>Secure TLS Cloud Deployment & IndexedDB Offline Sync</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
};
