/**
 * Loads Google Identity Services (GIS) script and opens the real Google account chooser.
 * Returns the verified Google OAuth access_token.
 */
let gisLoadPromise: Promise<void> | null = null;

export function loadGoogleIdentityScript(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Google Sign-In is only available in the browser.'));
  }
  if ((window as any).google?.accounts?.oauth2) {
    return Promise.resolve();
  }
  if (gisLoadPromise) return gisLoadPromise;

  gisLoadPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[src="https://accounts.google.com/gsi/client"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('Failed to load Google Sign-In script.')), { once: true });
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load Google Sign-In script.'));
    document.head.appendChild(script);
  });

  return gisLoadPromise;
}

export async function requestGoogleAccessToken(): Promise<string> {
  const clientId = (process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '').trim();
  if (!clientId) {
    throw new Error(
      'Google Sign-In is not configured yet. Add NEXT_PUBLIC_GOOGLE_CLIENT_ID in Vercel / .env.local.'
    );
  }

  await loadGoogleIdentityScript();
  const googleOAuth2 = (window as any).google?.accounts?.oauth2;
  if (!googleOAuth2) {
    throw new Error('Google OAuth2 client failed to initialize.');
  }

  return new Promise((resolve, reject) => {
    const tokenClient = googleOAuth2.initTokenClient({
      client_id: clientId,
      scope: 'openid email profile',
      callback: (resp: any) => {
        if (resp?.error) {
          reject(new Error(resp.error_description || resp.error || 'Google sign-in cancelled.'));
          return;
        }
        if (!resp?.access_token) {
          reject(new Error('No access token returned by Google.'));
          return;
        }
        resolve(resp.access_token);
      },
      error_callback: (err: any) => {
        reject(new Error(err?.message || 'Google sign-in popup was closed or blocked.'));
      },
    });

    tokenClient.requestAccessToken({ prompt: 'select_account' });
  });
}
