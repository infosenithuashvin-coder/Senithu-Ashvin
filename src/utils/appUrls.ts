export const DEV_APP_URL = 'https://ais-dev-fsaq4ezlfevznaujaw2m7x-443081007500.asia-east1.run.app';
export const SHARED_APP_URL = 'https://ais-pre-fsaq4ezlfevznaujaw2m7x-443081007500.asia-east1.run.app';

export function getLiveOrigin(): string {
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin.replace(/\/$/, '');
  }
  return SHARED_APP_URL;
}

export function getAdminStudioUrl(baseUrl?: string): string {
  const origin = (baseUrl || getLiveOrigin()).replace(/\/$/, '');
  return `${origin}/?studio=admin`;
}

export function isAdminStudioDeepLink(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const pathname = window.location.pathname.toLowerCase();
    const params = new URLSearchParams(window.location.search);
    const studioParam = (params.get('studio') || params.get('tab') || params.get('view') || '').toLowerCase();
    const hash = window.location.hash.toLowerCase();
    return (
      pathname === '/admin' ||
      pathname === '/administrator-studio' ||
      pathname.startsWith('/admin/') ||
      studioParam === 'admin' ||
      studioParam === 'administrator-studio' ||
      hash === '#admin' ||
      hash === '#admin-studio'
    );
  } catch {
    return false;
  }
}
