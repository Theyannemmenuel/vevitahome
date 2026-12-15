import { useState, useEffect } from 'react';
import {
  View, Text, FlatList, TextInput, TouchableOpacity,
  StyleSheet, ActivityIndicator, RefreshControl
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AnnonceCard from '../../components/AnnonceCard';
import { getAnnonces, FiltresAnnonces } from '../../services/annonces';
import { Annonce } from '../../types';
import { Colors } from '../../constants/Colors';

const TYPES = ['Tous', 'studio', 'T1', 'T2', 'T3+'];

export default function AnnoncesScreen() {
  const [annonces, setAnnonces] = useState<Annonce[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [ville, setVille] = useState('');
  const [budgetMax, setBudgetMax] = useState('');
  const [surfaceMin, setSurfaceMin] = useState('');
  const [typeSelected, setTypeSelected] = useState('Tous');

  function buildFiltres(type: string): FiltresAnnonces {
    const filtres: FiltresAnnonces = {};
    if (ville) filtres.ville = ville;
    if (budgetMax) filtres.budget_max = parseInt(budgetMax);
    if (surfaceMin) filtres.surface_min = parseInt(surfaceMin);
    if (type !== 'Tous') filtres.type = type;
    return filtres;
  }

  async function fetchAnnonces() {
    const data = await getAnnonces(buildFiltres(typeSelected));
    setAnnonces(data);
  }

  function selectType(t: string) {
    if (t === typeSelected) return;
    setLoading(true);
    setTypeSelected(t);
  }

  // Recharge uniquement au changement de type ; ville/budget/surface se valident via onSubmitEditing.
  useEffect(() => {
    getAnnonces(buildFiltres(typeSelected))
      .then(setAnnonces)
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [typeSelected]);

  async function onRefresh() {
    setRefreshing(true);
    await fetchAnnonces();
    setRefreshing(false);
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Annonces</Text>
        <View style={styles.searchRow}>
          <TextInput style={styles.searchInput} placeholder="🏙️ Ville (ex: Paris)" placeholderTextColor={Colors.textLight} value={ville} onChangeText={setVille} onSubmitEditing={() => { setLoading(true); fetchAnnonces().finally(() => setLoading(false)); }} />
          <TextInput style={[styles.searchInput, styles.budgetInput]} placeholder="Budget max" placeholderTextColor={Colors.textLight} value={budgetMax} onChangeText={setBudgetMax} keyboardType="numeric" onSubmitEditing={() => { setLoading(true); fetchAnnonces().finally(() => setLoading(false)); }} />
          <TextInput
            style={[styles.searchInput, styles.budgetInput]}
            placeholder="Surface min"
            placeholderTextColor={Colors.textLight}
            value={surfaceMin}
            onChangeText={setSurfaceMin}
            keyboardType="numeric"
            onSubmitEditing={() => { setLoading(true); fetchAnnonces().finally(() => setLoading(false)); }}
          />
        </View>
        <View style={styles.types}>
          {TYPES.map(t => (
            <TouchableOpacity key={t} style={[styles.typeBtn, typeSelected === t && styles.typeBtnActive]} onPress={() => selectType(t)}>
              <Text style={[styles.typeBtnText, typeSelected === t && styles.typeBtnTextActive]}>{t}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={Colors.primary} style={{ marginTop: 60 }} />
      ) : annonces.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyIcon}>🔍</Text>
          <Text style={styles.emptyText}>Aucune annonce pour le moment</Text>
          <Text style={styles.emptySubtext}>Le scraping alimentera cette liste automatiquement</Text>
        </View>
      ) : (
        <FlatList
          data={annonces}
          keyExtractor={a => a.id}
          renderItem={({ item }) => <AnnonceCard annonce={item} />}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />}
          contentContainerStyle={{ paddingVertical: 12 }}
          showsVerticalScrollIndicator={false}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { backgroundColor: Colors.white, paddingHorizontal: 16, paddingBottom: 12, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2 },
  title: { fontSize: 26, fontWeight: '800', color: Colors.text, paddingTop: 8, marginBottom: 12 },
  searchRow: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  searchInput: { flex: 1, borderWidth: 1.5, borderColor: Colors.border, borderRadius: 10, padding: 12, fontSize: 14, color: Colors.text, backgroundColor: Colors.background },
  budgetInput: { flex: 0, width: 120 },
  types: { flexDirection: 'row', gap: 8 },
  typeBtn: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, backgroundColor: Colors.background, borderWidth: 1.5, borderColor: Colors.border },
  typeBtnActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  typeBtnText: { fontSize: 13, fontWeight: '600', color: Colors.textLight },
  typeBtnTextActive: { color: Colors.white },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8, padding: 40 },
  emptyIcon: { fontSize: 48 },
  emptyText: { fontSize: 18, fontWeight: '700', color: Colors.text },
  emptySubtext: { fontSize: 14, color: Colors.textLight, textAlign: 'center' },
});
