import { initializeApp, type FirebaseApp } from 'firebase/app';
import {
  getAnalytics,
  isSupported as isAnalyticsSupported,
  type Analytics,
} from 'firebase/analytics';
import { getAuth, type Auth } from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  getFirestore,
  type Firestore,
} from 'firebase/firestore';

/**
 * ============================================================================
 * CONFIGURACAO DO FIREBASE (SDK WEB VIA NPM)
 * ----------------------------------------------------------------------------
 * Inicializa o projeto Firebase `entregas-noturnas-aa3ac` via pacotes npm
 * (`firebase/app`, `firebase/analytics`, `firebase/auth`, `firebase/firestore`),
 * permitindo sobrescrever qualquer chave via variaveis `VITE_FIREBASE_*`.
 * ============================================================================
 */
const env = (typeof import.meta !== 'undefined' && import.meta.env
  ? import.meta.env
  : {}) as Record<string, string | undefined>;

const DEFAULT_FIREBASE_CONFIG = {
  apiKey: 'AIzaSyDHAqUax4REmAYDfzWx1YSxjeKNlR65-Sg',
  authDomain: 'entregas-noturnas-aa3ac.firebaseapp.com',
  projectId: 'entregas-noturnas-aa3ac',
  storageBucket: 'entregas-noturnas-aa3ac.firebasestorage.app',
  messagingSenderId: '1036993364646',
  appId: '1:1036993364646:web:dc793051390190d94aea67',
  measurementId: 'G-JKVXNB8YNX',
  firestoreDatabaseId: '',
};

export const FIREBASE_CONFIG = {
  apiKey: env.VITE_FIREBASE_API_KEY || DEFAULT_FIREBASE_CONFIG.apiKey,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || DEFAULT_FIREBASE_CONFIG.authDomain,
  projectId: env.VITE_FIREBASE_PROJECT_ID || DEFAULT_FIREBASE_CONFIG.projectId,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || DEFAULT_FIREBASE_CONFIG.storageBucket,
  messagingSenderId:
    env.VITE_FIREBASE_MESSAGING_SENDER_ID || DEFAULT_FIREBASE_CONFIG.messagingSenderId,
  appId: env.VITE_FIREBASE_APP_ID || DEFAULT_FIREBASE_CONFIG.appId,
  measurementId:
    env.VITE_FIREBASE_MEASUREMENT_ID || DEFAULT_FIREBASE_CONFIG.measurementId,
  firestoreDatabaseId:
    env.VITE_FIREBASE_FIRESTORE_DATABASE_ID || DEFAULT_FIREBASE_CONFIG.firestoreDatabaseId,
};

export function isFirebaseConfigured(config = FIREBASE_CONFIG): boolean {
  return Boolean(
    config.apiKey &&
      config.authDomain &&
      config.projectId &&
      config.appId &&
      !config.projectId.includes('remixed-project-id') &&
      !config.apiKey.includes('YOUR_')
  );
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

let appInstance: FirebaseApp | null = null;
let authInstance: Auth | null = null;
let dbInstance: Firestore | null = null;
let analyticsInstance: Analytics | null = null;
let connectionCheckPromise: Promise<boolean> | null = null;
let firestoreReachable = false;

export const firebaseEnabled = isFirebaseConfigured(FIREBASE_CONFIG);

if (firebaseEnabled) {
  try {
    appInstance = initializeApp({
      apiKey: FIREBASE_CONFIG.apiKey,
      authDomain: FIREBASE_CONFIG.authDomain,
      projectId: FIREBASE_CONFIG.projectId,
      storageBucket: FIREBASE_CONFIG.storageBucket,
      messagingSenderId: FIREBASE_CONFIG.messagingSenderId,
      appId: FIREBASE_CONFIG.appId,
      measurementId: FIREBASE_CONFIG.measurementId,
    });
    dbInstance = FIREBASE_CONFIG.firestoreDatabaseId
      ? getFirestore(appInstance, FIREBASE_CONFIG.firestoreDatabaseId)
      : getFirestore(appInstance);
    authInstance = getAuth(appInstance);
    firestoreReachable = true;
    if (typeof window !== 'undefined' && FIREBASE_CONFIG.measurementId) {
      void isAnalyticsSupported()
        .then((supported) => {
          if (supported && appInstance) {
            analyticsInstance = getAnalytics(appInstance);
            analytics = analyticsInstance;
          }
        })
        .catch(() => {
          // Ignore analytics unavailability in restricted browser contexts
        });
    }
  } catch (err) {
    console.warn('Falha ao inicializar Firebase; fallback para modo convidado local.', err);
    appInstance = null;
    authInstance = null;
    dbInstance = null;
    analyticsInstance = null;
    firestoreReachable = false;
  }
}

export const firebaseApp = appInstance;
export const auth = authInstance;
export const db = dbInstance;
export let analytics: Analytics | null = analyticsInstance;

export function isFirestoreAvailable(): boolean {
  return Boolean(db && firestoreReachable);
}

export function isFirestoreServiceUnavailableError(error: unknown): boolean {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code).toLowerCase()
      : '';
  const msg = (error instanceof Error ? error.message : String(error)).toLowerCase();
  return (
    code === 'unavailable' ||
    msg.includes('the client is offline') ||
    msg.includes('client is offline') ||
    msg.includes('permission denied on the service') ||
    msg.includes('could not reach cloud firestore backend')
  );
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth?.currentUser?.uid ?? null,
      email: auth?.currentUser?.email ?? null,
      emailVerified: auth?.currentUser?.emailVerified ?? null,
      isAnonymous: auth?.currentUser?.isAnonymous ?? null,
      tenantId: auth?.currentUser?.tenantId ?? null,
      providerInfo:
        auth?.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) ?? [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<boolean> {
  if (!db) {
    firestoreReachable = false;
    return false;
  }
  if (connectionCheckPromise) return connectionCheckPromise;

  connectionCheckPromise = (async () => {
    try {
      await getDocFromServer(doc(db, 'test', 'connection'));
      firestoreReachable = true;
      return true;
    } catch (error) {
      if (isFirestoreServiceUnavailableError(error)) {
        firestoreReachable = false;
        console.warn(
          `Firestore offline or not yet enabled for project "${FIREBASE_CONFIG.projectId}". Using local save fallback until Cloud Firestore is enabled.`
        );
        return false;
      }
      // Permission denied on default-deny test doc confirms server reachability
      firestoreReachable = true;
      return true;
    }
  })();

  return connectionCheckPromise;
}

if (typeof window !== 'undefined' && db) {
  void testConnection();
}
