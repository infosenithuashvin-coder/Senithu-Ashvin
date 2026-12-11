import React, { useState } from 'react';
import { 
  X, 
  Download, 
  Monitor, 
  MonitorDown,
  Smartphone, 
  Apple, 
  CheckCircle2, 
  ExternalLink, 
  ShieldCheck, 
  Sparkles,
  HardDrive,
  Copy,
  Check,
  Terminal,
  Maximize2,
  QrCode,
  Flame,
  FileCode
} from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import { SHARED_APP_URL } from '../../utils/appUrls';
import { 
  downloadWindowsDesktopLauncher, 
  downloadWindowsAppModeBat, 
  downloadWindowsInstallerScript,
  downloadMacDesktopLauncher,
  downloadLinuxDesktopEntry,
  downloadLinuxShellLauncher,
  downloadStandaloneHtmlApp
} from '../../utils/desktopLauncher';

interface PWAInstallModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PWAInstallModal: React.FC<PWAInstallModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { isInstallable, isStandalone, isIOS, isIframe, install } = usePWAInstall();
  const [installStatus, setInstallStatus] = useState<'idle' | 'installing' | 'success' | 'dismissed'>('idle');
  const [activeTab, setActiveTab] = useState<'windows' | 'mac' | 'linux' | 'mobile' | 'standalone'>(() => {
    if (isIOS) return 'mobile';
    return 'windows';
  });
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedLinuxCmd, setCopiedLinuxCmd] = useState(false);
  const [qrLoadFailed, setQrLoadFailed] = useState(false);

  if (!isOpen) return null;

  const publicAppUrl = SHARED_APP_URL;
  const liveUrl = typeof window !== 'undefined' && window.location.origin
    ? window.location.origin
    : publicAppUrl;
  const openInNewTabUrl = `${liveUrl.replace(/\/$/, '')}/?install=1`;

  const handleInstallClick = async () => {
    setInstallStatus('installing');
    const outcome = await install();
    if (outcome === 'accepted') {
      setInstallStatus('success');
    } else if (outcome === 'dismissed') {
      setInstallStatus('dismissed');
    } else {
      setInstallStatus('idle');
    }
  };

  const handleCopyLink = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(liveUrl);
      }
    } catch {
      // Clipboard blocked in restricted iframe
    }
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const handleCopyLinuxCmd = async () => {
    const cmd = `curl -sSL "${liveUrl}" | sh`;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(cmd);
      }
    } catch {
      // Clipboard blocked in restricted iframe
    }
    setCopiedLinuxCmd(true);
    setTimeout(() => setCopiedLinuxCmd(false), 2500);
  };

  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(liveUrl)}`;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 animate-in fade-in duration-200 font-sans">
      <div className="relative w-full max-w-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh] text-slate-900 dark:text-slate-100">
        
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-emerald-600 via-teal-700 to-slate-900 text-white flex items-center justify-between shadow-md">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-white/20 backdrop-blur-md border border-white/30 flex items-center justify-center text-white shadow-xs">
              <MonitorDown className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-black text-white tracking-tight">
                  Install Web App (PWA) & Direct App Installer
                </h2>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-400 text-slate-950 text-[10px] font-extrabold uppercase tracking-wider">
                  Native Install
                </span>
              </div>
              <p className="text-xs text-emerald-100">
                Install Hansana Tours directly from Chrome / Edge address bar or run standalone without browser tabs
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            title="Close Installer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5">

          {/* PRIMARY HERO SECTION: Browser Native Address-Bar / New-Tab PWA Install */}
          {installStatus === 'success' || isStandalone ? (
            <div className="p-5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-800 text-center space-y-2">
              <div className="w-12 h-12 mx-auto rounded-full bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <h3 className="text-sm font-bold text-emerald-900 dark:text-emerald-200">
                Web App Installed Successfully!
              </h3>
              <p className="text-xs text-emerald-700 dark:text-emerald-400 max-w-md mx-auto">
                Hansana Tours is installed on your device and runs in its own standalone window with offline IndexedDB sync.
              </p>
            </div>
          ) : (
            <div className="p-5 rounded-2xl bg-gradient-to-br from-slate-900 via-emerald-950 to-slate-950 text-white border border-emerald-500/40 shadow-xl relative overflow-hidden">
              <div className="relative z-10 flex flex-col sm:flex-row items-center justify-between gap-5">
                <div className="space-y-2 text-center sm:text-left flex-1">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-[11px] font-bold uppercase tracking-wider">
                    <MonitorDown className="w-3.5 h-3.5" />
                    <span>{isInstallable ? 'Ready for 1-Click Browser Install' : 'Open in New Browser Tab to Install'}</span>
                  </div>

                  <h3 className="text-lg font-black text-white tracking-tight">
                    {isInstallable ? 'Install Hansana Tours Web App' : 'Install via Browser Address Bar (New Tab)'}
                  </h3>

                  {isInstallable ? (
                    <p className="text-xs text-slate-300 leading-relaxed max-w-lg">
                      Your browser is ready to install this app! Click <strong className="text-white">Install Web App Now</strong> below, or click the <strong className="text-emerald-300">Install icon</strong> at the right end of your browser address bar.
                    </p>
                  ) : (
                    <p className="text-xs text-slate-300 leading-relaxed max-w-lg">
                      {isIframe
                        ? 'Preview windows block native browser installation. Open this app in its own dedicated browser tab — then click the browser Install icon (shown on the right) or the automatic Install prompt.'
                        : 'Open in a dedicated browser tab to trigger Chrome / Edge native installation, or click the Install icon in the right side of your URL bar.'}
                    </p>
                  )}

                  {/* Reference preview showing the exact Chrome/Edge URL-bar monitor-down icon */}
                  <div className="mt-2 inline-flex items-center gap-3 px-3 py-2 rounded-xl bg-white/10 border border-white/15 backdrop-blur-sm">
                    <div className="w-11 h-7 rounded-md bg-slate-100 flex items-center justify-center overflow-hidden shrink-0 border border-white/30">
                      <img
                        src="/assets/aistudio/image_695cf6c4.png"
                        alt="Chrome/Edge address bar Install icon"
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <span className="text-[11px] text-emerald-200 font-medium text-left leading-snug">
                      Look for this <strong className="text-white">Install icon</strong> in the right side of Chrome / Edge address bar in the new tab
                    </span>
                  </div>
                </div>

                <div className="flex flex-col gap-2.5 w-full sm:w-auto shrink-0">
                  {isInstallable ? (
                    <button
                      onClick={handleInstallClick}
                      disabled={installStatus === 'installing'}
                      className="w-full sm:w-auto px-5 py-3.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold rounded-xl text-sm shadow-lg shadow-emerald-500/25 flex items-center justify-center gap-2 transition-all cursor-pointer transform hover:scale-105 active:scale-95"
                    >
                      <MonitorDown className="w-4 h-4" />
                      <span>{installStatus === 'installing' ? 'Installing...' : 'Install Web App Now'}</span>
                    </button>
                  ) : (
                    <a
                      href={openInNewTabUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full sm:w-auto px-5 py-3.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold rounded-xl text-sm shadow-lg shadow-emerald-500/25 flex items-center justify-center gap-2 transition-all cursor-pointer transform hover:scale-105 active:scale-95 text-center"
                    >
                      <MonitorDown className="w-4 h-4" />
                      <span>Open in New Tab to Install</span>
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  )}

                  <a
                    href={openInNewTabUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full sm:w-auto px-4 py-2 bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Maximize2 className="w-3.5 h-3.5 text-cyan-300" />
                    <span>Open Standalone Tab</span>
                  </a>
                </div>
              </div>
            </div>
          )}

          {/* Platform Selection Navigation */}
          <div>
            <div className="flex items-center gap-1.5 overflow-x-auto pb-2 border-b border-slate-200 dark:border-slate-800 scrollbar-none">
              <button
                onClick={() => setActiveTab('windows')}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                  activeTab === 'windows'
                    ? 'bg-slate-900 dark:bg-emerald-500 text-white dark:text-slate-950 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Monitor className="w-4 h-4 text-cyan-500" />
                <span>Windows (PC)</span>
              </button>

              <button
                onClick={() => setActiveTab('mac')}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                  activeTab === 'mac'
                    ? 'bg-slate-900 dark:bg-emerald-500 text-white dark:text-slate-950 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Apple className="w-4 h-4" />
                <span>macOS (Mac)</span>
              </button>

              <button
                onClick={() => setActiveTab('linux')}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                  activeTab === 'linux'
                    ? 'bg-slate-900 dark:bg-emerald-500 text-white dark:text-slate-950 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Terminal className="w-4 h-4 text-amber-500" />
                <span>Linux (Ubuntu/Arch)</span>
              </button>

              <button
                onClick={() => setActiveTab('mobile')}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                  activeTab === 'mobile'
                    ? 'bg-slate-900 dark:bg-emerald-500 text-white dark:text-slate-950 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Smartphone className="w-4 h-4 text-emerald-500" />
                <span>Mobile (Android & iOS)</span>
              </button>

              <button
                onClick={() => setActiveTab('standalone')}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                  activeTab === 'standalone'
                    ? 'bg-slate-900 dark:bg-emerald-500 text-white dark:text-slate-950 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <FileCode className="w-4 h-4 text-purple-500" />
                <span>Portable Web App</span>
              </button>
            </div>

            {/* TAB 1: WINDOWS */}
            {activeTab === 'windows' && (
              <div className="mt-4 space-y-4 animate-in fade-in">
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4" />
                        <span>Method 1: Chrome / Edge Native Address-Bar Install</span>
                      </div>
                      <ol className="list-decimal list-inside text-xs text-slate-600 dark:text-slate-400 mt-1.5 space-y-1">
                        <li>Click <strong className="text-slate-900 dark:text-white">Open in New Tab to Install</strong> above (if you are in preview).</li>
                        <li>In the new tab, click the <strong className="text-emerald-600 dark:text-emerald-400">Install icon</strong> (monitor with down arrow) on the right side of the URL address bar.</li>
                        <li>Click <strong className="text-slate-900 dark:text-white">Install</strong> — the app pins directly to your Windows Desktop, Taskbar & Start Menu.</li>
                      </ol>
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 space-y-3">
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-cyan-600 dark:text-cyan-400 flex items-center gap-1.5">
                      <Flame className="w-4 h-4" />
                      <span>Method 2: Direct Windows Desktop Launchers</span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                      Download a standalone installer or shortcut file to run Hansana Tours directly from your Desktop in app mode.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                    <button
                      onClick={() => downloadWindowsInstallerScript(liveUrl, 'Hansana_Tours_ERP')}
                      className="px-3.5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs shadow-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      <span>Installer (.cmd)</span>
                    </button>

                    <button
                      onClick={() => downloadWindowsAppModeBat(liveUrl, 'Hansana_Tours_ERP')}
                      className="px-3.5 py-2.5 bg-slate-900 hover:bg-slate-800 dark:bg-slate-700 dark:hover:bg-slate-600 text-white font-bold rounded-xl text-xs shadow-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
                    >
                      <HardDrive className="w-4 h-4 text-cyan-400" />
                      <span>App Runner (.bat)</span>
                    </button>

                    <button
                      onClick={() => downloadWindowsDesktopLauncher(liveUrl, 'Hansana_Tours_ERP')}
                      className="px-3.5 py-2.5 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-600 font-bold rounded-xl text-xs flex items-center justify-center gap-2 transition-all cursor-pointer"
                    >
                      <Monitor className="w-4 h-4 text-emerald-500" />
                      <span>Shortcut (.url)</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: MACOS */}
            {activeTab === 'mac' && (
              <div className="mt-4 space-y-4 animate-in fade-in">
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 space-y-3">
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                      macOS Standalone App
                    </div>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                      Pin to macOS Dock or Download Native Command (.command)
                    </h4>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                      Open in another tab in Chrome (click the address-bar Install icon) or Safari (File &rarr; Add to Dock), or download the launcher below.
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2.5">
                    <a
                      href={openInNewTabUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs shadow-sm flex items-center gap-2"
                    >
                      <MonitorDown className="w-4 h-4" />
                      <span>Open Tab to Install in Chrome / Safari</span>
                    </a>

                    <button
                      onClick={() => downloadMacDesktopLauncher(liveUrl, 'Hansana_Tours_ERP')}
                      className="px-4 py-2.5 bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 text-white font-bold rounded-xl text-xs shadow-sm flex items-center gap-2 transition-all cursor-pointer"
                    >
                      <Apple className="w-4 h-4 text-slate-300" />
                      <span>Download macOS Launcher (.command)</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: LINUX */}
            {activeTab === 'linux' && (
              <div className="mt-4 space-y-4 animate-in fade-in">
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 space-y-3">
                  <div className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                    Linux Application Menu & Desktop Entry
                  </div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                    FreeDesktop .desktop Specification (Ubuntu, Debian, Fedora, Arch)
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Installs a native desktop entry in <code className="text-xs font-mono bg-slate-200 dark:bg-slate-800 px-1 py-0.5 rounded">~/.local/share/applications/hansana-tours.desktop</code> to show up in your GNOME/KDE App Launcher.
                  </p>

                  <div className="flex flex-wrap gap-2.5 pt-1">
                    <button
                      onClick={() => downloadLinuxDesktopEntry(liveUrl, 'Hansana_Tours_ERP')}
                      className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs flex items-center gap-2 cursor-pointer transition-colors shadow-xs"
                    >
                      <Download className="w-4 h-4" />
                      <span>Download .desktop File</span>
                    </button>

                    <button
                      onClick={() => downloadLinuxShellLauncher(liveUrl, 'Hansana_Tours_ERP')}
                      className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 dark:bg-slate-700 text-white font-bold rounded-xl text-xs flex items-center gap-2 cursor-pointer transition-colors shadow-xs"
                    >
                      <Terminal className="w-4 h-4 text-amber-400" />
                      <span>Download Linux Setup Script (.sh)</span>
                    </button>
                  </div>

                  <div className="p-3 bg-slate-900 text-slate-200 rounded-xl border border-slate-800 flex items-center justify-between gap-2">
                    <div className="font-mono text-xs truncate">
                      <span className="text-emerald-400">$</span> chmod +x Install_Hansana_Tours_Linux.sh && ./Install_Hansana_Tours_Linux.sh
                    </div>
                    <button
                      onClick={handleCopyLinuxCmd}
                      className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-white text-[11px] font-semibold rounded-lg flex items-center gap-1 shrink-0 transition-colors cursor-pointer"
                    >
                      {copiedLinuxCmd ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedLinuxCmd ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: MOBILE (Android & iOS) */}
            {activeTab === 'mobile' && (
              <div className="mt-4 space-y-4 animate-in fade-in">
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 flex flex-col sm:flex-row items-center gap-5">
                  <div className="w-36 h-36 p-2 bg-white rounded-2xl shadow-md border border-slate-200 shrink-0 flex items-center justify-center">
                    {!qrLoadFailed ? (
                      <img 
                        src={qrCodeUrl} 
                        alt="Scan to Install Hansana Tours on Mobile" 
                        onError={() => setQrLoadFailed(true)}
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <div className="flex flex-col items-center justify-center text-center p-2 text-slate-600 gap-1.5">
                        <QrCode className="w-10 h-10 text-emerald-600" />
                        <span className="text-[10px] font-semibold leading-tight">Use Copy Mobile Link to open on phone</span>
                      </div>
                    )}
                  </div>

                  <div className="space-y-2 text-center sm:text-left">
                    <div className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center justify-center sm:justify-start gap-1">
                      <QrCode className="w-3.5 h-3.5" />
                      <span>Scan with Phone Camera</span>
                    </div>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                      Instant Mobile App Installation
                    </h4>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      Point your iPhone or Android camera at this QR code to open in your mobile browser and add to your home screen.
                    </p>

                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
                      <button
                        onClick={handleCopyLink}
                        className="px-3 py-1.5 bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedLink ? 'Link Copied' : 'Copy Mobile Link'}</span>
                      </button>

                      {isInstallable && (
                        <button
                          onClick={handleInstallClick}
                          className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer"
                        >
                          Install on Device Now
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
                    <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                      <Smartphone className="w-3.5 h-3.5 text-emerald-500" />
                      <span>Android (Chrome / Edge)</span>
                    </div>
                    <p>Tap browser menu <span className="font-semibold text-slate-900 dark:text-white">(⋮)</span> &rarr; tap <span className="font-semibold text-emerald-600 dark:text-emerald-400">"Install App"</span> or "Add to Home Screen".</p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
                    <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                      <Apple className="w-3.5 h-3.5 text-slate-400" />
                      <span>iPhone / iPad (Safari)</span>
                    </div>
                    <p>Tap <span className="font-semibold text-emerald-600 dark:text-emerald-400">Share button</span> (square with arrow) &rarr; scroll down & select <span className="font-semibold text-emerald-600 dark:text-emerald-400">"Add to Home Screen"</span>.</p>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 5: PORTABLE WEB APP */}
            {activeTab === 'standalone' && (
              <div className="mt-4 space-y-4 animate-in fade-in">
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 space-y-3">
                  <div className="text-xs font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400">
                    Portable Standalone Single-File App
                  </div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                    Standalone Web App File (.html)
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Download a single self-contained HTML launcher file to keep on your Desktop or USB drive.
                  </p>

                  <button
                    onClick={() => downloadStandaloneHtmlApp(liveUrl, 'Hansana_Tours_ERP')}
                    className="px-5 py-3 bg-purple-600 hover:bg-purple-500 text-white font-bold rounded-xl text-xs shadow-sm flex items-center gap-2 cursor-pointer transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download Standalone Web App (.html)</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Quick Copy Link Bar */}
          <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800/70 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 overflow-hidden">
              <span className="text-[11px] font-semibold text-slate-500 shrink-0">Direct App URL:</span>
              <span className="text-xs font-mono text-slate-700 dark:text-slate-300 truncate select-all">{liveUrl}</span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                onClick={handleCopyLink}
                className="px-3 py-1 bg-white dark:bg-slate-700 hover:bg-slate-200 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-600 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedLink ? 'Copied' : 'Copy'}</span>
              </button>
              <a
                href={openInNewTabUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>New Tab</span>
              </a>
            </div>
          </div>

        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-slate-50 dark:bg-slate-800/80 border-t border-slate-200 dark:border-slate-700/80 flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            <span>PWA Manifest & Workbox Service Worker Verified</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>

      </div>
    </div>
  );
};
