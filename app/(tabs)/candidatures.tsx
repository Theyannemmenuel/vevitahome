import { useState, useEffect } from 'react';
import { View, Text, FlatList, StyleSheet, ActivityIndicator, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getMesCandidatures } from '../../services/candidatures';
import { auth } from '../../services/firebase';
import { Candidature } from '../../types';
import { Colors } from '../../constants/Colors';
import { router } from 'expo-router';

const STATUT_COLOR = {
  'envoyé': Colors.success,
  'en_attente': Colors.warning,
  'erreur': Colors.error,
};

const STATUT_LABEL = {
  'envoyé': '✅ Envoyée',
  'en_attente': '⏳ En attente',
  'erreur': '❌ Erreur',
};

export default function CandidaturesScreen() {
  const [candidatures, setCandidatures] = useState<Candidature[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const uid = auth.currentUser?.uid;
    if (!uid) return;
    getMesCandidatures(uid)
      .then(setCandidatures)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <ActivityIndicator size="large" color={Colors.primary} style={{ flex: 1, marginTop: 60 }} />;

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.title}>Mes candidatures</Text>
      {candidatures.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyIcon}>📋</Text>
          <Text style={styles.emptyText}>Aucune candidature</Text>
          <Text style={styles.emptySubtext}>Postule à des annonces depuis l'onglet Annonces</Text>
          <TouchableOpacity style={styles.ctaBtn} onPress={() => router.push('/(tabs)')}>
            <Text style={styles.ctaText}>Voir les annonces</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={candidatures}
          keyExtractor={c => c.id}
          renderItem={({ item }) => (
            <TouchableOpacity style={styles.card} onPress={() => router.push(`/annonce/${item.annonce_id}`)}>
              <View style={styles.cardHeader}>
                <Text style={styles.annonceId} numberOfLines={1}>Annonce #{item.annonce_id.slice(0, 8)}</Text>
                <View style={[styles.statut, { backgroundColor: STATUT_COLOR[item.statut] + '20' }]}>
                  <Text style={[styles.statutText, { color: STATUT_COLOR[item.statut] }]}>
                    {STATUT_LABEL[item.statut]}
                  </Text>
                </View>
              </View>
              <Text style={styles.date}>
                {item.date ? new Date((item.date as any).seconds * 1000).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : '—'}
              </Text>
            </TouchableOpacity>
          )}
          contentContainerStyle={{ padding: 16, gap: 10 }}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  title: { fontSize: 26, fontWeight: '800', color: Colors.text, padding: 16 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, padding: 40 },
  emptyIcon: { fontSize: 48 },
  emptyText: { fontSize: 18, fontWeight: '700', color: Colors.text },
  emptySubtext: { fontSize: 14, color: Colors.textLight, textAlign: 'center' },
  ctaBtn: { backgroundColor: Colors.primary, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 10, marginTop: 8 },
  ctaText: { color: Colors.white, fontWeight: '700' },
  card: { backgroundColor: Colors.white, borderRadius: 14, padding: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 6, elevation: 2 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  annonceId: { fontSize: 15, fontWeight: '600', color: Colors.text, flex: 1 },
  statut: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  statutText: { fontSize: 12, fontWeight: '700' },
  date: { fontSize: 13, color: Colors.textLight },
});
