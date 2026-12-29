import { Platform } from 'react-native';
import Purchases, { CustomerInfo, PurchasesPackage } from 'react-native-purchases';
import { httpsCallable } from 'firebase/functions';
import { functions } from './firebase';
import { RevenueCatConfig } from '../constants/Config';

const API_KEY =
  Platform.select({
    ios: RevenueCatConfig.IOS_KEY,
    android: RevenueCatConfig.ANDROID_KEY,
    web: RevenueCatConfig.WEB_KEY,
  }) ?? '';

/** false si aucune clé RevenueCat n'est fournie pour cette plateforme : l'achat est alors désactivé. */
export const abonnementDisponible = API_KEY.length > 0;

let configure = false;
let uidCourant: string | null = null;

export function aLePlanStandard(info: CustomerInfo): boolean {
  return info.entitlements.active[RevenueCatConfig.ENTITLEMENT_ID] !== undefined;
}

const appelerSynchro = httpsCallable<void, { plan: 'free' | 'standard' }>(functions, 'synchroniserPlan');

/**
 * Demande au serveur de relire le plan chez RevenueCat et de l'écrire dans Firestore : le client n'a pas le droit
 * d'écrire son plan lui-même. Le webhook RevenueCat fait la même chose pour les renouvellements et expirations.
 */
export async function synchroniserPlan(): Promise<void> {
  await appelerSynchro();
}

/** Associe RevenueCat à l'utilisateur Firebase (appUserID = uid) puis synchronise son plan. */
export async function connecterAbonnement(uid: string): Promise<void> {
  if (!abonnementDisponible) return;
  if (!configure) {
    Purchases.configure({ apiKey: API_KEY, appUserID: uid });
    // Renouvellement, expiration, achat sur un autre appareil…
    Purchases.addCustomerInfoUpdateListener(info => {
      if (uidCourant) synchroniserPlan().catch(e => console.warn('synchroniserPlan', e));
    });
    configure = true;
  } else if (uidCourant !== uid) {
    await Purchases.logIn(uid);
  }
  uidCourant = uid;
  await synchroniserPlan();
}

export async function deconnecterAbonnement(): Promise<void> {
  if (!configure || !uidCourant) return;
  uidCourant = null;
  try {
    await Purchases.logOut();
  } catch (e) {
    console.warn('Purchases.logOut', e);
  }
}

/** Le package mensuel de l'offre courante (configurée dans RevenueCat → Offerings). */
export async function getOffreStandard(): Promise<PurchasesPackage | null> {
  if (!abonnementDisponible) return null;
  const offerings = await Purchases.getOfferings();
  return offerings.current?.monthly ?? offerings.current?.availablePackages[0] ?? null;
}

/** Retourne true si le plan Standard est actif, false si l'utilisateur a annulé l'achat. */
export async function acheterStandard(pkg: PurchasesPackage): Promise<boolean> {
  try {
    const { customerInfo } = await Purchases.purchasePackage(pkg);
    await synchroniserPlan();
    return aLePlanStandard(customerInfo);
  } catch (e: any) {
    if (e?.userCancelled || e?.code === Purchases.PURCHASES_ERROR_CODE.PURCHASE_CANCELLED_ERROR) return false;
    throw e;
  }
}

/** Restaure les achats du compte store ; retourne true si le plan Standard est actif. */
export async function restaurerAchats(): Promise<boolean> {
  const info = await Purchases.restorePurchases();
  await synchroniserPlan();
  return aLePlanStandard(info);
}
