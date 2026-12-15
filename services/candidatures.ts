import {
  collection,
  addDoc,
  query,
  where,
  orderBy,
  getDocs,
  doc,
  getDoc,
  updateDoc,
  increment,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import { db } from './firebase';
import { Candidature } from '../types';
import { Config } from '../constants/Config';

export class QuotaAtteintError extends Error {
  constructor(public limite: number, public plan: string) {
    super(`Quota atteint : ${limite} candidatures/jour sur ton plan ${plan === 'standard' ? 'Standard' : 'Gratuit'}. Reviens demain${plan === 'standard' ? '' : ' ou passe au plan Standard'}.`);
    this.name = 'QuotaAtteintError';
  }
}

export async function envoyerCandidature(
  userId: string,
  annonceId: string,
  message: string
): Promise<string> {
  // Vérifier le quota
  const userRef = doc(db, 'users', userId);
  const userSnap = await getDoc(userRef);
  const userData = userSnap.data();
  const sub = userData?.subscription || {};
  const plan = sub.plan || 'free';
  const limit = plan === 'standard' ? Config.STANDARD_DAILY_LIMIT : Config.FREE_DAILY_LIMIT;

  // Reset si nouveau jour
  const lastReset = sub.last_reset?.toDate?.() || new Date(0);
  const now = new Date();
  const isNewDay = lastReset.toDateString() !== now.toDateString();

  if (isNewDay) {
    await updateDoc(userRef, {
      'subscription.daily_count': 0,
      'subscription.last_reset': serverTimestamp(),
    });
  } else if ((sub.daily_count || 0) >= limit) {
    throw new QuotaAtteintError(limit, plan);
  }

  const ref = await addDoc(collection(db, 'candidatures'), {
    user_id: userId,
    annonce_id: annonceId,
    statut: 'envoyée',
    message_envoye: message,
    date: serverTimestamp(),
  });

  await updateDoc(userRef, {
    'subscription.daily_count': increment(1),
    'subscription.last_reset': isNewDay ? serverTimestamp() : sub.last_reset,
  });

  return ref.id;
}

export async function getMesCandidatures(userId: string): Promise<Candidature[]> {
  const q = query(
    collection(db, 'candidatures'),
    where('user_id', '==', userId),
    orderBy('date', 'desc')
  );
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() } as Candidature));
}
