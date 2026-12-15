import { useState, useEffect, useCallback } from 'react';
import { Alert } from 'react-native';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../services/firebase';
import { ajouterFavori, retirerFavori } from '../services/favoris';
import { useAuth } from './useAuth';

/**
 * Favoris de l'utilisateur connecté, synchronisés en temps réel avec users/{uid}.favoris.
 * Firestore applique les écritures locales immédiatement : pas besoin d'état optimiste.
 */
export function useFavoris() {
  const { user } = useAuth();
  const [favorisUid, setFavorisUid] = useState<{ uid: string; ids: string[] } | null>(null);

  useEffect(() => {
    if (!user) return;
    const uid = user.uid;
    return onSnapshot(
      doc(db, 'users', uid),
      snap => setFavorisUid({ uid, ids: (snap.data()?.favoris as string[] | undefined) ?? [] }),
      e => console.error('useFavoris', e)
    );
  }, [user]);

  // Ignore les favoris d'un ancien utilisateur après déconnexion / changement de compte.
  const favoris = user && favorisUid?.uid === user.uid ? favorisUid.ids : [];

  const toggle = useCallback(async (annonceId: string) => {
    if (!user) {
      Alert.alert('Connexion requise', 'Connecte-toi pour enregistrer des favoris.');
      return;
    }
    try {
      if (favoris.includes(annonceId)) await retirerFavori(user.uid, annonceId);
      else await ajouterFavori(user.uid, annonceId);
    } catch (e) {
      console.error(e);
      Alert.alert('Erreur', 'Impossible de mettre à jour tes favoris, réessaie plus tard.');
    }
  }, [user, favoris]);

  const isFavori = useCallback((annonceId: string) => favoris.includes(annonceId), [favoris]);

  return { favoris, isFavori, toggle };
}
