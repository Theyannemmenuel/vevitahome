import { useState, useEffect } from 'react';
import {
  View, Text, FlatList, TextInput, TouchableOpacity, ScrollView,
  StyleSheet, ActivityIndicator, RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AnnonceCard from '../../components/AnnonceCard';
import { getAnnonces, getAnnoncesByIds, filtrerLocalement, FiltresAnnonces } from '../../services/annonces';
import { useFavoris } from '../../hooks/useFavoris';
import { Annonce } from '../../types';
import { Colors } from '../../constants/Colors';

type TypeFiltre = 'Tous' | Annonce['type'];
const TYPES: TypeFiltre[] = ['Tous', 'studio', 'T1', 'T2', 'T3+'];

export default function AnnoncesScreen() {
  const { favoris, isFavori, toggle } = useFavoris();
  const [annonces, setAnnonces] = useState<Annonce[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ville, setVille] = useState('');
  const [budgetMax, setBudgetMax] = useState('');
  const [surfaceMin, setSurfaceMin] = useState('');
  const [typeSelected, setTypeSelected] = useState<TypeFiltre>('Tous');
  const [meubleOnly, setMeubleOnly] = useState(false);
  const [favorisOnly, setFavorisOnly] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  // En mode favoris, recharger quand la liste des favoris change.
  const favorisKey = favorisOnly ? favoris.join(',') : '';

  function buildFiltres(): FiltresAnnonces {
    const filtres: FiltresAnnonces = {};
    const budget = parseInt(budgetMax, 10);
    const surface = parseInt(surfaceMin, 10);
    if (ville.trim()) filtres.ville = ville;
    if (budget > 0) filtres.budget_max = budget;
    if (surface > 0) filtres.surface_min = surface;
    if (typeSelected !== 'Tous') filtres.type = typeSelected;
    if (meubleOnly) filtres.meuble = true;
    return filtres;
  }

  // Toute (re)lecture passe par cet effet ; les handlers passent loading à true avant de déclencher.
  useEffect(() => {
    let cancelled = false;
    const filtres = buildFiltres();
    const charger = favorisOnly
      ? getAnnoncesByIds([...favoris].reverse()).then(a => filtrerLocalement(a, filtres))
      : getAnnonces(filtres);

    charger
      .then(data => {
        if (cancelled) return;
        setAnnonces(data);
        setError(null);
      })
      .catch(e => {
        console.error(e);
        if (!cancelled) setError('Impossible de charger les annonces');
      })
      .finally(() => {
        if (cancelled) return;
        setLoading(false);
        setRefreshing(false);
      });
    return () => { cancelled = true; };
    // ville / budget / surface ne déclenchent la recherche qu'à la validation (reloadKey).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [typeSelected, meubleOnly, favorisOnly, favorisKey, reloadKey]);

  function rechercher() {
    setLoading(true);
    setReloadKey(k => k + 1);
  }

  function onRefresh() {
    setRefreshing(true);
    setReloadKey(k => k + 1);
  }

  function selectType(t: TypeFiltre) {
    if (t === typeSelected) return;
    setLoading(true);
    setTypeSelected(t);
  }

  function toggleMeuble() {
    setLoading(true);
    setMeubleOnly(v => !v);
  }

  function toggleFavorisOnly() {
    setLoading(true);
    setFavorisOnly(v => !v);
  }

  const filtresSaisis = !!(ville.trim() || budgetMax || surfaceMin || typeSelected !== 'Tous' || meubleOnly);

  function renderVide() {
    if (error) {
      return (
        <View style={styles.empty}>
          <Text style={styles.emptyIcon}>⚠️</Text>
          <Text style={styles.emptyText}>{error}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={rechercher}>
            <Text style={styles.retryText}>Réessayer</Text>
          </TouchableOpacity>
        </View>
      );
    }
    if (favorisOnly && favoris.length === 0) {
      return (
        <View style={styles.empty}>
          <Text style={styles.emptyIcon}>🤍</Text>
          <Text style={styles.emptyText}>Aucun favori</Text>
          <Text style={styles.emptySubtext}>Touche le cœur d’une annonce pour la retrouver ici</Text>
        </View>
      );
    }
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyIcon}>🔍</Text>
        <Text style={styles.emptyText}>{filtresSaisis ? 'Aucune annonce ne correspond' : 'Aucune annonce pour le moment'}</Text>
        <Text style={styles.emptySubtext}>
          {filtresSaisis ? 'Essaie d’élargir tes filtres' : 'Le scraping alimentera cette liste automatiquement'}
        </Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Annonces</Text>
        <TextInput
          style={[styles.searchInput, styles.villeInput]}
          placeholder="🏙️ Ville (ex: Paris)"
          placeholderTextColor={Colors.textLight}
          value={ville}
          onChangeText={setVille}
          returnKeyType="search"
          onSubmitEditing={rechercher}
        />
        <View style={styles.searchRow}>
          <TextInput
            style={styles.searchInput}
            placeholder="Budget max (€)"
            placeholderTextColor={Colors.textLight}
            value={budgetMax}
            onChangeText={setBudgetMax}
            keyboardType="numeric"
            returnKeyType="search"
            onSubmitEditing={rechercher}
          />
          <TextInput
            style={styles.searchInput}
            placeholder="Surface min (m²)"
            placeholderTextColor={Colors.textLight}
            value={surfaceMin}
            onChangeText={setSurfaceMin}
            keyboardType="numeric"
            returnKeyType="search"
            onSubmitEditing={rechercher}
          />
          <TouchableOpacity style={styles.searchBtn} onPress={rechercher} accessibilityLabel="Rechercher">
            <Text style={styles.searchBtnText}>OK</Text>
          </TouchableOpacity>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          <Chip label={favorisOnly ? '❤️ Favoris' : '🤍 Favoris'} active={favorisOnly} onPress={toggleFavorisOnly} />
          <Chip label="Meublé" active={meubleOnly} onPress={toggleMeuble} />
          <View style={styles.chipSeparator} />
          {TYPES.map(t => (
            <Chip key={t} label={t} active={typeSelected === t} onPress={() => selectType(t)} />
          ))}
        </ScrollView>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={Colors.primary} style={{ marginTop: 60 }} />
      ) : (
        <FlatList
          data={error ? [] : annonces}
          keyExtractor={a => a.id}
          renderItem={({ item }) => (
            <AnnonceCard annonce={item} isFavori={isFavori(item.id)} onToggleFavori={toggle} />
          )}
          ListEmptyComponent={renderVide}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />}
          contentContainerStyle={styles.listContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        />
      )}
    </SafeAreaView>
  );
}

function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <TouchableOpacity
      style={[styles.chip, active && styles.chipActive]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
    >
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { backgroundColor: Colors.white, paddingHorizontal: 16, paddingBottom: 12, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2 },
  title: { fontSize: 26, fontWeight: '800', color: Colors.text, paddingTop: 8, marginBottom: 12 },
  villeInput: { flex: 0, marginBottom: 10 },
  searchRow: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  searchInput: { flex: 1, borderWidth: 1.5, borderColor: Colors.border, borderRadius: 10, padding: 12, fontSize: 14, color: Colors.text, backgroundColor: Colors.background },
  searchBtn: { backgroundColor: Colors.primary, borderRadius: 10, paddingHorizontal: 16, justifyContent: 'center' },
  searchBtnText: { color: Colors.white, fontWeight: '700', fontSize: 14 },
  chips: { gap: 8, alignItems: 'center' },
  chipSeparator: { width: 1, height: 20, backgroundColor: Colors.border, marginHorizontal: 2 },
  chip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, backgroundColor: Colors.background, borderWidth: 1.5, borderColor: Colors.border },
  chipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  chipText: { fontSize: 13, fontWeight: '600', color: Colors.textLight },
  chipTextActive: { color: Colors.white },
  listContent: { paddingVertical: 12, flexGrow: 1 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8, padding: 40 },
  emptyIcon: { fontSize: 48 },
  emptyText: { fontSize: 18, fontWeight: '700', color: Colors.text, textAlign: 'center' },
  emptySubtext: { fontSize: 14, color: Colors.textLight, textAlign: 'center' },
  retryBtn: { marginTop: 8, backgroundColor: Colors.primary, borderRadius: 10, paddingHorizontal: 20, paddingVertical: 10 },
  retryText: { color: Colors.white, fontWeight: '700' },
});
