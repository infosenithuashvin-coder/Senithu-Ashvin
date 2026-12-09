import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  User,
} from 'firebase/auth';
import firebaseConfig from '../../../firebase-applet-config.json';

export const DEFAULT_GMAIL_ACCOUNT = 'info.senithuavex128@gmail.com';
export const APPROVED_DEVELOPER_GMAIL = 'info.senithuashvin@gmail.com';
export const GCP_PROJECT_ID = 'gen-lang-client-0306913316';
export const GCP_OAUTH_AUDIENCE_URL =
  'https://console.cloud.google.com/auth/audience?project=gen-lang-client-0306913316';

const GMAIL_SCOPES = [
  'https://www.googleapis.com/auth/gmail.send',
  'https://www.googleapis.com/auth/gmail.readonly',
];

// Keep Google OAuth access token strictly in JS memory (never localStorage/sessionStorage)
let memoryGmailAccessToken: string | null = null;
let memoryGmailEmail: string | null = null;
let memoryAuthMode: 'firebase' | 'gis' | null = null;
let isSigningIn = false;

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);

let gisLoadPromise: Promise<void> | null = null;

export function preloadGoogleIdentityServices(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if ((window as any).google?.accounts?.oauth2) return Promise.resolve();
  if (gisLoadPromise) return gisLoadPromise;

  gisLoadPromise = new Promise((resolve) => {
    const existing = document.querySelector('script[src="https://accounts.google.com/gsi/client"]');
    if (existing) {
      existing.addEventListener('load', () => resolve());
      existing.addEventListener('error', () => resolve());
      setTimeout(resolve, 1500);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => resolve();
    document.head.appendChild(script);
  });

  return gisLoadPromise;
}

export function getInMemoryGmailSession(): { accessToken: string | null; email: string | null } {
  return {
    accessToken: memoryGmailAccessToken,
    email: memoryGmailEmail,
  };
}

export function initGmailAuthListener(
  onUpdate: (session: { accessToken: string | null; email: string | null }) => void
): () => void {
  return onAuthStateChanged(auth, (fbUser: User | null) => {
    if (isSigningIn) return;
    if (!fbUser && memoryAuthMode === 'firebase') {
      memoryGmailAccessToken = null;
      memoryGmailEmail = null;
      memoryAuthMode = null;
      onUpdate({ accessToken: null, email: null });
    } else if (fbUser && memoryGmailAccessToken) {
      memoryGmailEmail = fbUser.email || memoryGmailEmail;
      onUpdate({ accessToken: memoryGmailAccessToken, email: memoryGmailEmail });
    }
  });
}

export function formatGoogleAuthError(err: any): {
  message: string;
  code: string;
  canTryDirectOAuth: boolean;
  isPopupBlocked: boolean;
  showTesterVerificationGuide: boolean;
} {
  const code = String(err?.code || '');
  const raw = String(err?.message || 'Google account connection failed.');
  const lower = `${code} ${raw}`.toLowerCase();

  if (
    lower.includes('access_denied') ||
    lower.includes('verification') ||
    lower.includes('tester') ||
    lower.includes('403')
  ) {
    return {
      code: code || 'access_denied',
      canTryDirectOAuth: true,
      isPopupBlocked: false,
      showTesterVerificationGuide: true,
      message:
        'Google blocked sign-in (Error 403: access_denied) because this OAuth app is in Testing mode and your selected email is not yet listed as an approved Test User.',
    };
  }
  if (code === 'auth/popup-blocked') {
    return {
      code,
      canTryDirectOAuth: true,
      isPopupBlocked: true,
      showTesterVerificationGuide: false,
      message:
        'Browser blocked the sign-in popup (common inside preview frames). Allow popups for this site, open the Itinerary Suite in a new tab, or try Direct Google OAuth.',
    };
  }
  if (code === 'auth/unauthorized-domain') {
    return {
      code,
      canTryDirectOAuth: true,
      isPopupBlocked: false,
      showTesterVerificationGuide: false,
      message:
        'This preview domain is not enabled for Firebase popup auth. Use "Direct Google OAuth" below or open the shared app URL.',
    };
  }
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return {
      code,
      canTryDirectOAuth: true,
      isPopupBlocked: false,
      showTesterVerificationGuide: true,
      message:
        'Sign-in popup was closed before completing (often after seeing Google\'s "Error 403: access_denied" unverified-app screen). See the Test User guide below or sign in with the approved owner account.',
    };
  }
  if (code === 'auth/operation-not-supported-in-this-environment') {
    return {
      code,
      canTryDirectOAuth: true,
      isPopupBlocked: false,
      showTesterVerificationGuide: false,
      message:
        'Embedded frame storage is restricted for Firebase popups. Use "Direct Google OAuth" below or open in a new tab.',
    };
  }

  return {
    code,
    canTryDirectOAuth: true,
    isPopupBlocked: false,
    showTesterVerificationGuide: false,
    message: raw,
  };
}

// Primary Firebase Auth Google Popup (synchronous up to signInWithPopup to preserve click gesture)
export function connectGmailWithPopup(
  preferredEmail: string = DEFAULT_GMAIL_ACCOUNT
): Promise<{ accessToken: string; email: string }> {
  const provider = new GoogleAuthProvider();
  for (const scope of GMAIL_SCOPES) {
    provider.addScope(scope);
  }
  const cleanHint = preferredEmail.trim() || DEFAULT_GMAIL_ACCOUNT;
  provider.setCustomParameters({
    prompt: 'select_account',
    login_hint: cleanHint,
  });

  isSigningIn = true;
  return signInWithPopup(auth, provider)
    .then((result) => {
      const credential = GoogleAuthProvider.credentialFromResult(result);
      const accessToken = credential?.accessToken;
      if (!accessToken) {
        throw new Error(
          'Google sign-in completed, but Gmail permissions were not granted in the token. Please check the Gmail permissions boxes when signing in.'
        );
      }
      memoryGmailAccessToken = accessToken;
      memoryGmailEmail = result.user.email || cleanHint;
      memoryAuthMode = 'firebase';
      return {
        accessToken: memoryGmailAccessToken,
        email: memoryGmailEmail,
      };
    })
    .finally(() => {
      isSigningIn = false;
    });
}

// Direct Google Identity Services OAuth2 Token Client fallback (bypasses firebaseapp.com iframe handler)
export function connectGmailDirectOAuth(
  preferredEmail: string = DEFAULT_GMAIL_ACCOUNT
): Promise<{ accessToken: string; email: string }> {
  const oauth2 = (window as any)?.google?.accounts?.oauth2;
  if (!oauth2?.initTokenClient) {
    return Promise.reject(
      new Error('Google Identity Services script is still loading or blocked by network/adblocker.')
    );
  }
  if (!firebaseConfig.oAuthClientId) {
    return Promise.reject(new Error('OAuth Client ID is not configured in firebase-applet-config.json.'));
  }

  const cleanHint = preferredEmail.trim() || DEFAULT_GMAIL_ACCOUNT;

  return new Promise((resolve, reject) => {
    isSigningIn = true;
    try {
      const client = oauth2.initTokenClient({
        client_id: firebaseConfig.oAuthClientId,
        scope: GMAIL_SCOPES.join(' '),
        hint: cleanHint,
        callback: async (tokenResponse: any) => {
          isSigningIn = false;
          if (tokenResponse?.error) {
            const errCode = String(tokenResponse.error);
            if (errCode === 'access_denied') {
              reject(
                new Error(
                  'Error 403: access_denied — This Gmail address is not yet added under Google Cloud Audience Test Users.'
                )
              );
              return;
            }
            reject(
              new Error(
                tokenResponse.error_description ||
                  `Google OAuth error: ${tokenResponse.error}`
              )
            );
            return;
          }
          const accessToken = tokenResponse?.access_token;
          if (!accessToken) {
            reject(new Error('Google OAuth did not return a Gmail access token.'));
            return;
          }

          let resolvedEmail = cleanHint;
          try {
            const profileRes = await fetch(
              'https://gmail.googleapis.com/gmail/v1/users/me/profile',
              { headers: { Authorization: `Bearer ${accessToken}` } }
            );
            if (profileRes.ok) {
              const profile = await profileRes.json();
              if (profile?.emailAddress) {
                resolvedEmail = profile.emailAddress;
              }
            }
          } catch {
            // Fall back to hint email if profile lookup fails
          }

          memoryGmailAccessToken = accessToken;
          memoryGmailEmail = resolvedEmail;
          memoryAuthMode = 'gis';
          resolve({ accessToken, email: resolvedEmail });
        },
        error_callback: (err: any) => {
          isSigningIn = false;
          reject(
            new Error(
              err?.message ||
                (err?.type === 'popup_failed_to_open'
                  ? 'Browser blocked the Google popup. Allow popups or open the Itinerary Suite in a new tab.'
                  : err?.type === 'popup_closed'
                  ? 'Google sign-in popup was closed before completing (Error 403: access_denied if unverified).'
                  : 'Google OAuth popup failed.')
            )
          );
        },
      });

      client.requestAccessToken({ prompt: 'select_account consent' });
    } catch (err) {
      isSigningIn = false;
      reject(err);
    }
  });
}

export async function disconnectGmailSession(): Promise<void> {
  const tokenToRevoke = memoryGmailAccessToken;
  const prevMode = memoryAuthMode;
  memoryGmailAccessToken = null;
  memoryGmailEmail = null;
  memoryAuthMode = null;

  if (prevMode === 'gis' && tokenToRevoke && (window as any)?.google?.accounts?.oauth2?.revoke) {
    try {
      (window as any).google.accounts.oauth2.revoke(tokenToRevoke, () => {});
    } catch {
      // Ignore revoke errors
    }
  }

  try {
    await signOut(auth);
  } catch {
    // Ignore sign-out errors if no active Firebase session
  }
}
