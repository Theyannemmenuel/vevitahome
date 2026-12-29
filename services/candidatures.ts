import { collection, query, where, orderBy, getDocs } from 'firebase/firestore';
import { httpsCallable, FunctionsError } from 'firebase/functions';
import { db, functions } from './firebase';
import { Annonce, Candidature } from '../types';

export class QuotaAtteintError extends Error {
  constructor(message: string, public limite: number, public plan: string) {
    super(message);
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
  constructor(message: string) {
    super(message);
    this.name = 'EnvoiEchoueError';
  }
}

const appelerEnvoi = httpsCallable<{ annonceId: string; message: string }, { id: string }>(functions, 'envoyerCandidature');

/**
 * Le serveur (Cloud Function envoyerCandidature) vérifie le quota, envoie l'email au contact de l'annonce
 * et enregistre la candidature : le client ne peut ni contourner le quota ni choisir le destinataire.
 */
export async function envoyerCandidature(annonce: Annonce, message: string): Promise<string> {
  if (!annonce.contact?.email) throw new PasDEmailError(annonce.contact?.url);
  try {
    const { data } = await appelerEnvoi({ annonceId: annonce.id, message });
    return data.id;
  } catch (e) {
    const err = e as FunctionsError;
    const details = (err.details ?? {}) as any;
    if (err.code === 'functions/resource-exhausted') throw new QuotaAtteintError(err.message, details.limite, details.plan);
    if (err.code === 'functions/failed-precondition' && details.raison === 'pas_email') throw new PasDEmailError(details.url ?? undefined);
    if (err.code === 'functions/unavailable') throw new EnvoiEchoueError(err.message);
    throw e;
  }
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
