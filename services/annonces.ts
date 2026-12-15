import {
  collection,
  query,
  where,
  orderBy,
  limit,
  getDocs,
  doc,
  getDoc,
  documentId,
  QueryConstraint,
} from 'firebase/firestore';
import { db } from './firebase';
import { Annonce } from '../types';

export type FiltresAnnonces = {
  ville?: string;
  budget_max?: number;
  surface_min?: number;
  type?: Annonce['type'];
  meuble?: boolean;
};

// Nombre d'annonces récentes lues avant le filtrage local (ville / budget / surface).
const FENETRE_LECTURE = 100;
// Firestore limite les requêtes `in` à 30 valeurs.
const TAILLE_LOT_IN = 30;

function normaliser(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

/** Filtres qui ne peuvent pas être faits côté Firestore (recherche partielle sur la ville, plusieurs plages). */
export function filtrerLocalement(annonces: Annonce[], filtres: FiltresAnnonces): Annonce[] {
  const ville = filtres.ville ? normaliser(filtres.ville) : '';
  return annonces.filter(a =>
    (!ville || normaliser(a.ville || '').includes(ville)) &&
    (!filtres.budget_max || a.prix <= filtres.budget_max) &&
    (!filtres.surface_min || a.surface >= filtres.surface_min) &&
    (!filtres.type || a.type === filtres.type) &&
    (!filtres.meuble || a.meuble)
  );
}

export async function getAnnonces(filtres: FiltresAnnonces = {}, limitCount = 50): Promise<Annonce[]> {
  // Égalités filtrées côté serveur (index composites dans firestore.indexes.json).
  const constraints: QueryConstraint[] = [where('actif', '==', true)];
  if (filtres.type) constraints.push(where('type', '==', filtres.type));
  if (filtres.meuble) constraints.push(where('meuble', '==', true));
  constraints.push(orderBy('scraped_at', 'desc'), limit(FENETRE_LECTURE));

  const snap = await getDocs(query(collection(db, 'annonces'), ...constraints));
  const annonces = snap.docs.map(d => ({ ...d.data(), id: d.id } as Annonce));
  return filtrerLocalement(annonces, filtres).slice(0, limitCount);
}

export async function getAnnonce(id: string): Promise<Annonce | null> {
  const snap = await getDoc(doc(db, 'annonces', id));
  if (!snap.exists()) return null;
  return { ...snap.data(), id: snap.id } as Annonce;
}

/** Charge des annonces par id, dans l'ordre des ids fournis. */
export async function getAnnoncesByIds(ids: string[]): Promise<Annonce[]> {
  if (!ids.length) return [];
  const lots: string[][] = [];
  for (let i = 0; i < ids.length; i += TAILLE_LOT_IN) lots.push(ids.slice(i, i + TAILLE_LOT_IN));

  const snaps = await Promise.all(
    lots.map(lot => getDocs(query(collection(db, 'annonces'), where(documentId(), 'in', lot))))
  );
  const parId = new Map<string, Annonce>();
  snaps.forEach(s => s.docs.forEach(d => parId.set(d.id, { ...d.data(), id: d.id } as Annonce)));
  return ids.map(id => parId.get(id)).filter((a): a is Annonce => !!a);
}
