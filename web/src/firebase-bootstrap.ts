/** Public WWW Firebase configuration only. Never put service-account credentials here. */
export type PublicFirebaseEnv = Readonly<Record<string, unknown>>;
export type PublicFirebaseConfig = Readonly<{
  apiKey: string;
  authDomain: string;
  projectId: string;
  appId: string;
}>;

export function resolveFirebaseBootstrap(env: PublicFirebaseEnv) {
  const value = (key: string): string => typeof env[key] === 'string' ? (env[key] as string).trim() : '';
  const config: PublicFirebaseConfig = {
    apiKey: value('VITE_FIREBASE_API_KEY'),
    authDomain: value('VITE_FIREBASE_AUTH_DOMAIN'),
    projectId: value('VITE_FIREBASE_PROJECT_ID'),
    appId: value('VITE_FIREBASE_APP_ID')
  };
  const configured = Object.values(config).every(Boolean);
  const databaseId = value('VITE_FIRESTORE_DATABASE_ID') || '(default)';
  const appCheckSiteKey = value('VITE_APPCHECK_RECAPTCHA_SITE_KEY');
  const appCheckProvider = value('VITE_APPCHECK_PROVIDER') === 'enterprise' ? 'enterprise' : 'recaptcha-v3';
  return { config, configured, databaseId, appCheckConfigured: !!appCheckSiteKey,
    appCheckSiteKey, appCheckProvider } as const;
}
