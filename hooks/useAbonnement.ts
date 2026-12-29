import { useState, useEffect } from 'react';
import { doc, onSnapshot, Timestamp } from 'firebase/firestore';
import { db } from '../services/firebase';
import { connecterAbonnement, deconnecterAbonnement } from '../services/abonnement';
import { Config } from '../constants/Config';
import { useAuth } from './useAuth';

type Plan = 'free' | 'standard';
type Etat = { uid: string; plan: Plan; dailyCount: number; lastReset: Date | null };

function jourParis(d: Date): string {
  return new Intl.DateTimeFormat('fr-CA', { timeZone: 'Europe/Paris' }).format(d);
}

/** Plan et quota du jour de l'utilisateur connecté, en temps réel. */
export function useAbonnement() {
  const { user } = useAuth();
  const [etat, setEtat] = useState<Etat | null>(null);

  useEffect(() => {
    if (!user) return;
    const uid = user.uid;
    return onSnapshot(doc(db, 'users', uid), snap => {
      const sub = snap.data()?.subscription ?? {};
      const lastReset = sub.last_reset instanceof Timestamp ? sub.last_reset.toDate() : null;
      setEtat({ uid, plan: sub.plan === 'standard' ? 'standard' : 'free', dailyCount: sub.daily_count ?? 0, lastReset });
    });
  }, [user]);

  const courant = user && etat?.uid === user.uid ? etat : null;
  const plan: Plan = courant?.plan ?? 'free';
  // Le compteur n'est remis à zéro qu'à la candidature suivante : on l'affiche à 0 si on a changé de jour
  // (jour de Paris, comme le serveur).
  const memeJour = !!courant?.lastReset && jourParis(courant.lastReset) === jourParis(new Date());
  const dailyCount = memeJour ? courant!.dailyCount : 0;
  const dailyLimit = plan === 'standard' ? Config.STANDARD_DAILY_LIMIT : Config.FREE_DAILY_LIMIT;

  return { plan, dailyCount, dailyLimit, loading: !!user && !courant };
}

/** À monter une seule fois (layout racine) : relie RevenueCat au compte Firebase connecté. */
export function useAbonnementSync() {
  const { user, loading } = useAuth();
  const uid = user?.uid;

  useEffect(() => {
    if (loading) return;
    if (uid) connecterAbonnement(uid).catch(e => console.warn('connecterAbonnement', e));
    else deconnecterAbonnement();
  }, [uid, loading]);
}
