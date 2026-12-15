export const Config = {
  FREE_DAILY_LIMIT: 2,
  STANDARD_DAILY_LIMIT: 10,
  SCRAPING_SOURCES: ['pap'],
};

/**
 * Clés publiques RevenueCat (Project settings → API keys), lues depuis .env.local :
 *   EXPO_PUBLIC_REVENUECAT_IOS_KEY, EXPO_PUBLIC_REVENUECAT_ANDROID_KEY, EXPO_PUBLIC_REVENUECAT_WEB_KEY
 * En Expo Go, mettre la clé « Test Store » pour iOS et Android.
 * Sans clé pour la plateforme courante, l'abonnement est simplement désactivé.
 */
export const RevenueCatConfig = {
  IOS_KEY: process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY ?? '',
  ANDROID_KEY: process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY ?? '',
  WEB_KEY: process.env.EXPO_PUBLIC_REVENUECAT_WEB_KEY ?? '',
  /** Identifiant de l'entitlement créé dans RevenueCat. */
  ENTITLEMENT_ID: 'standard',
};

export const CloudinaryConfig = {
  CLOUD_NAME: 'ytbgrbeb',
  UPLOAD_PRESET: 'vevitahome_uploads',
};
