import {
  collection,
  query,
  where,
  orderBy,
  limit,
  getDocs,
  doc,
  getDoc,
} from 'firebase/firestore';
import { db } from './firebase';
import { Annonce } from '../types';

export type FiltresAnnonces = {
  ville?: string;
  budget_max?: number;
  surface_min?: number;
  type?: string;
};

export async function getAnnonces(filtres: FiltresAnnonces = {}, limitCount = 20): Promise<Annonce[]> {
  let q = query(
    collection(db, 'annonces'),
    where('actif', '==', true),
    orderBy('scraped_at', 'desc'),
    limit(limitCount)
  );
  const snap = await getDocs(q);
  let annonces = snap.docs.map(d => ({ id: d.id, ...d.data() } as Annonce));

  if (filtres.ville) annonces = annonces.filter(a => a.ville.toLowerCase().includes(filtres.ville!.toLowerCase()));
  if (filtres.budget_max) annonces = annonces.filter(a => a.prix <= filtres.budget_max!);
  if (filtres.surface_min) annonces = annonces.filter(a => a.surface >= filtres.surface_min!);
  if (filtres.type) annonces = annonces.filter(a => a.type === filtres.type);

  return annonces;
}

export async function getAnnonce(id: string): Promise<Annonce | null> {
  const snap = await getDoc(doc(db, 'annonces', id));
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() } as Annonce;
}
