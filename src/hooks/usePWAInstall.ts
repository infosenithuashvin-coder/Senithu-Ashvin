import { useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(() => {
    if (typeof window !== 'undefined' && (window as any).__pwaPrompt) {
      return (window as any).__pwaPrompt;
    }
    return null;
  });
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);
  const [isIframe, setIsIframe] = useState(false);
  const [isInstallIntent, setIsInstallIntent] = useState(false);
  const [browserType, setBrowserType] = useState<'chrome' | 'edge' | 'safari' | 'firefox' | 'other'>('chrome');

  useEffect(() => {
    // Check if early prompt exists
    if ((window as any).__pwaPrompt && !deferredPrompt) {
      setDeferredPrompt((window as any).__pwaPrompt);
    }

    // Detect ?install=1 intent when opened from another tab
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('install') === '1') {
        setIsInstallIntent(true);
      }
    }

    // Detect standalone mode
    const checkStandalone =
      (typeof window !== 'undefined' &&
        (window.matchMedia('(display-mode: standalone)').matches ||
          (window.navigator as unknown as { standalone?: boolean }).standalone === true)) ||
      false;

    setIsStandalone(checkStandalone);
    setIsInstalled(checkStandalone);

    // Detect if running inside iframe
    try {
      setIsIframe(window.self !== window.top);
    } catch {
      setIsIframe(true);
    }

    // Detect user agent & platform
    if (typeof window !== 'undefined') {
      const ua = window.navigator.userAgent.toLowerCase();
      const isIOSDevice = /iphone|ipad|ipod/.test(ua);
      setIsIOS(isIOSDevice);

      if (ua.includes('edg/')) {
        setBrowserType('edge');
      } else if (ua.includes('chrome') && !ua.includes('edg/')) {
        setBrowserType('chrome');
      } else if (ua.includes('safari') && !ua.includes('chrome')) {
        setBrowserType('safari');
      } else if (ua.includes('firefox')) {
        setBrowserType('firefox');
      } else {
        setBrowserType('other');
      }
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      (window as any).__pwaPrompt = e;
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleEarlyPromptAvailable = () => {
      if ((window as any).__pwaPrompt) {
        setDeferredPrompt((window as any).__pwaPrompt);
      }
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setIsStandalone(true);
      setDeferredPrompt(null);
      (window as any).__pwaPrompt = null;
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('pwa-prompt-available', handleEarlyPromptAvailable);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('pwa-prompt-available', handleEarlyPromptAvailable);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const install = async (): Promise<'accepted' | 'dismissed' | 'unsupported'> => {
    const activePrompt = deferredPrompt || (typeof window !== 'undefined' ? (window as any).__pwaPrompt : null);
    if (!activePrompt) {
      return 'unsupported';
    }

    try {
      await activePrompt.prompt();
      const choiceResult = await activePrompt.userChoice;
      if (choiceResult.outcome === 'accepted') {
        setIsInstalled(true);
        setDeferredPrompt(null);
        (window as any).__pwaPrompt = null;
        return 'accepted';
      }
      return 'dismissed';
    } catch (err) {
      console.warn('PWA install prompt error:', err);
      return 'unsupported';
    }
  };

  return {
    isInstallable: !!deferredPrompt,
    isInstalled,
    isStandalone,
    isIOS,
    isIframe,
    isInstallIntent,
    browserType,
    deferredPrompt,
    install,
  };
}
