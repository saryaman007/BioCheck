import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import {
  initializeAppCheck,
  ReCaptchaEnterpriseProvider,
  ReCaptchaV3Provider,
  CustomProvider,
  AppCheck,
} from 'firebase/app-check';
import { getAI, GoogleAIBackend, AI } from 'firebase/ai';

export const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || '',
};

export function isFirebaseConfigured(): boolean {
  return Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);
}

// Ensure App Check debug token is globally configured before initialization
const activeDebugToken = import.meta.env.VITE_FIREBASE_APPCHECK_DEBUG_TOKEN || (import.meta.env.DEV ? true : undefined);

if (typeof window !== 'undefined' && activeDebugToken !== undefined) {
  (self as unknown as { FIREBASE_APPCHECK_DEBUG_TOKEN: string | boolean }).FIREBASE_APPCHECK_DEBUG_TOKEN = activeDebugToken;
  console.info('[Firebase App Check] Debug token configuration enabled:', activeDebugToken);
}

let firebaseAppInstance: FirebaseApp | null = null;
let appCheckInstance: AppCheck | null = null;
let aiInstance: AI | null = null;

export function getFirebaseApp(): FirebaseApp | null {
  if (!isFirebaseConfigured()) {
    return null;
  }

  if (firebaseAppInstance) {
    return firebaseAppInstance;
  }

  if (getApps().length > 0) {
    firebaseAppInstance = getApp();
  } else {
    firebaseAppInstance = initializeApp(firebaseConfig);
  }

  // Initialize App Check immediately
  initAppCheck(firebaseAppInstance);

  // Initialize optional Analytics in supported browser environments
  if (typeof window !== 'undefined' && firebaseConfig.measurementId) {
    import('firebase/analytics')
      .then(({ getAnalytics, isSupported }) => isSupported().then((ok) => ok && getAnalytics(firebaseAppInstance!)))
      .catch(() => {});
  }

  return firebaseAppInstance;
}

export function initAppCheck(app: FirebaseApp): AppCheck | null {
  if (typeof window === 'undefined') return null;
  if (appCheckInstance) return appCheckInstance;

  const siteKey = import.meta.env.VITE_FIREBASE_RECAPTCHA_SITE_KEY;
  const isEnterprise = import.meta.env.VITE_FIREBASE_RECAPTCHA_ENTERPRISE === 'true';

  try {
    let provider;
    if (siteKey) {
      provider = isEnterprise
        ? new ReCaptchaEnterpriseProvider(siteKey)
        : new ReCaptchaV3Provider(siteKey);
      console.info('[Firebase App Check] Initialized with', isEnterprise ? 'reCAPTCHA Enterprise' : 'reCAPTCHA v3');
    } else {
      // In development or when a production reCAPTCHA siteKey is not configured,
      // use CustomProvider so Firebase App Check debug mode exchanges debug tokens with the backend
      provider = new CustomProvider({
        getToken: async () => {
          return {
            token: '',
            expireTimeMillis: Date.now() + 600000,
          };
        },
      });
      console.info('[Firebase App Check] Initialized with CustomProvider for development / debug token exchange.');
    }

    appCheckInstance = initializeAppCheck(app, {
      provider,
      isTokenAutoRefreshEnabled: true,
    });
  } catch (error) {
    console.warn('[Firebase App Check] Initialization note:', error);
  }

  return appCheckInstance;
}

export function getFirebaseAI(): AI {
  if (aiInstance) return aiInstance;

  const app = getFirebaseApp();
  if (!app) {
    throw new Error('Firebase is not configured. Missing VITE_FIREBASE_API_KEY or VITE_FIREBASE_PROJECT_ID.');
  }

  // Initialize Firebase AI Logic (GoogleAIBackend connects to Gemini Developer API)
  aiInstance = getAI(app, {
    backend: new GoogleAIBackend(),
  });

  return aiInstance;
}
