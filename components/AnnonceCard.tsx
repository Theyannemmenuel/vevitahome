import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { Annonce } from '../types';
import { Colors } from '../constants/Colors';

type Props = {
  annonce: Annonce;
  isFavori?: boolean;
  onToggleFavori?: (annonceId: string) => void;
};

export default function AnnonceCard({ annonce, isFavori = false, onToggleFavori }: Props) {
  return (
    <TouchableOpacity style={styles.card} onPress={() => router.push(`/annonce/${annonce.id}`)}>
      {annonce.photos?.[0] && (
        <Image source={{ uri: annonce.photos[0] }} style={styles.photo} />
      )}
      <View style={styles.body}>
        <View style={styles.row}>
          <Text style={styles.prix}>{annonce.prix} €/mois</Text>
          <View style={styles.rowRight}>
            <View style={[styles.badge, annonce.meuble ? styles.badgeMeuble : styles.badgeVide]}>
              <Text style={styles.badgeText}>{annonce.meuble ? 'Meublé' : 'Vide'}</Text>
            </View>
            {onToggleFavori && (
              <TouchableOpacity
                onPress={() => onToggleFavori(annonce.id)}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel={isFavori ? 'Retirer des favoris' : 'Ajouter aux favoris'}
              >
                <Text style={styles.coeur}>{isFavori ? '❤️' : '🤍'}</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
        <Text style={styles.titre} numberOfLines={2}>{annonce.titre}</Text>
        <Text style={styles.meta}>{annonce.surface} m² · {annonce.type} · {annonce.ville}</Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: Colors.white, borderRadius: 16, marginHorizontal: 16, marginBottom: 12, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.07, shadowRadius: 8, elevation: 3 },
  photo: { width: '100%', height: 180, borderTopLeftRadius: 16, borderTopRightRadius: 16, backgroundColor: Colors.border },
  body: { padding: 14, gap: 6 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rowRight: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  prix: { fontSize: 20, fontWeight: '800', color: Colors.primary },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  badgeMeuble: { backgroundColor: Colors.primaryLight },
  badgeVide: { backgroundColor: '#F3F4F6' },
  badgeText: { fontSize: 12, fontWeight: '600', color: Colors.text },
  coeur: { fontSize: 22 },
  titre: { fontSize: 15, fontWeight: '600', color: Colors.text },
  meta: { fontSize: 13, color: Colors.textLight },
});
