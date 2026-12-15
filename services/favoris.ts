import { doc, updateDoc, arrayUnion, arrayRemove } from 'firebase/firestore';
import { db } from './firebase';

export async function ajouterFavori(userId: string, annonceId: string): Promise<void> {
  await updateDoc(doc(db, 'users', userId), { favoris: arrayUnion(annonceId) });
}

export async function retirerFavori(userId: string, annonceId: string): Promise<void> {
  await updateDoc(doc(db, 'users', userId), { favoris: arrayRemove(annonceId) });
}
