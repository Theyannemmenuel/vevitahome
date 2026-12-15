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
import { Annonce, Candidature } from '../types';
import { envoyerEmailCandidature } from './email';
import { Config } from '../constants/Config';

export class QuotaAtteintError extends Error {
  constructor(public limite: number, public plan: string) {
    super(`Quota atteint : ${limite} candidatures/jour sur ton plan ${plan === 'standard' ? 'Standard' : 'Gratuit'}. Reviens demain${plan === 'standard' ? '' : ' ou passe au plan Standard'}.`);
    this.name = 'QuotaAtteintError';
  }
}

/** L'annonce n'a pas d'adresse email : l'envoi via le formulaire du site n'est pas encore géré. */
export class PasDEmailError extends Error {
  constructor(public urlAnnonce?: string) {
    super('Cette annonce ne donne pas d’adresse email : la candidature automatique n’est pas encore possible.');
    this.name = 'PasDEmailError';
  }
}

/** L'email n'est pas parti ; la candidature est enregistrée avec le statut « erreur », sans consommer de quota. */
export class EnvoiEchoueError extends Error {
  constructor(public cause: unknown) {
    super('L’email n’a pas pu être envoyé. Aucune candidature n’a été décomptée, réessaie plus tard.');
    this.name = 'EnvoiEchoueError';
  }
}

export type Expediteur = { prenom: string; nom: string; email: string; lien_dossier?: string };

function decrireErreur(e: any): string {
  return String(e?.text || e?.message || e).slice(0, 500);
}

export async function envoyerCandidature(
  userId: string,
  annonce: Annonce,
  message: string,
  expediteur: Expediteur
): Promise<string> {
  const destinataire = annonce.contact?.email;
  if (!destinataire) throw new PasDEmailError(annonce.contact?.url);

  // Vérifier le quota (sans le consommer : seul un envoi réussi compte)
  const userRef = doc(db, 'users', userId);
  const userSnap = await getDoc(userRef);
  const sub = userSnap.data()?.subscription || {};
  const plan = sub.plan || 'free';
  const limit = plan === 'standard' ? Config.STANDARD_DAILY_LIMIT : Config.FREE_DAILY_LIMIT;

  const lastReset = sub.last_reset?.toDate?.() || new Date(0);
  const isNewDay = lastReset.toDateString() !== new Date().toDateString();
  if (isNewDay) {
    await updateDoc(userRef, {
      'subscription.daily_count': 0,
      'subscription.last_reset': serverTimestamp(),
    });
  } else if ((sub.daily_count || 0) >= limit) {
    throw new QuotaAtteintError(limit, plan);
  }

  const base = {
    user_id: userId,
    annonce_id: annonce.id,
    annonce_titre: annonce.titre,
    destinataire,
    message_envoye: message,
    date: serverTimestamp(),
  };

  try {
    await envoyerEmailCandidature({
      to_email: destinataire,
      to_name: 'Propriétaire',
      from_prenom: expediteur.prenom,
      from_nom: expediteur.nom,
      from_email: expediteur.email,
      annonce_titre: annonce.titre,
      annonce_ville: annonce.ville,
      annonce_prix: String(annonce.prix),
      message,
      lien_dossier: expediteur.lien_dossier,
    });
  } catch (e) {
    console.error('envoyerEmailCandidature', e);
    await addDoc(collection(db, 'candidatures'), { ...base, statut: 'erreur', erreur: decrireErreur(e) })
      .catch(err => console.error('historique erreur', err));
    throw new EnvoiEchoueError(e);
  }

  const ref = await addDoc(collection(db, 'candidatures'), { ...base, statut: 'envoyé' });
  await updateDoc(userRef, { 'subscription.daily_count': increment(1) });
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
