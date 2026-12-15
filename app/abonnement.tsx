import { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator, Alert, Platform,
} from 'react-native';
import { router } from 'expo-router';
import type { PurchasesPackage } from 'react-native-purchases';
import {
  abonnementDisponible, getOffreStandard, acheterStandard, restaurerAchats,
} from '../services/abonnement';
import { useAbonnement } from '../hooks/useAbonnement';
import { useAuth } from '../hooks/useAuth';
import { Colors } from '../constants/Colors';
import { Config } from '../constants/Config';

const PRIX_PAR_DEFAUT = '4,99 €';

export default function AbonnementScreen() {
  const { user } = useAuth();
  const { plan } = useAbonnement();
  const [pkg, setPkg] = useState<PurchasesPackage | null>(null);
  const [chargementOffre, setChargementOffre] = useState(abonnementDisponible);
  const [enCours, setEnCours] = useState<'achat' | 'restauration' | null>(null);

  useEffect(() => {
    if (!abonnementDisponible) return;
    getOffreStandard()
      .then(setPkg)
      .catch(e => console.warn('getOffreStandard', e))
      .finally(() => setChargementOffre(false));
  }, []);

  async function handleAcheter() {
    if (!user || !pkg) return;
    setEnCours('achat');
    try {
      const actif = await acheterStandard(user.uid, pkg);
      if (actif) {
        Alert.alert('Bienvenue en Standard 🎉', `Tu as maintenant ${Config.STANDARD_DAILY_LIMIT} candidatures par jour.`);
        router.back();
      }
    } catch (e: any) {
      console.error(e);
      Alert.alert('Achat impossible', e?.message || 'Une erreur est survenue, réessaie plus tard.');
    } finally {
      setEnCours(null);
    }
  }

  async function handleRestaurer() {
    if (!user) return;
    setEnCours('restauration');
    try {
      const actif = await restaurerAchats(user.uid);
      Alert.alert(
        actif ? 'Achats restaurés ✅' : 'Aucun abonnement trouvé',
        actif ? 'Ton plan Standard est de nouveau actif.' : 'Aucun abonnement actif n’est associé à ce compte store.'
      );
      if (actif) router.back();
    } catch (e: any) {
      console.error(e);
      Alert.alert('Restauration impossible', e?.message || 'Une erreur est survenue, réessaie plus tard.');
    } finally {
      setEnCours(null);
    }
  }

  const prix = pkg?.product.priceString ?? PRIX_PAR_DEFAUT;

  function renderAction() {
    if (plan === 'standard') {
      return (
        <View style={styles.infoBox}>
          <Text style={styles.infoText}>✅ Ton plan Standard est actif. Tu peux le gérer ou le résilier depuis les réglages de ton store.</Text>
        </View>
      );
    }
    if (!abonnementDisponible) {
      return (
        <View style={styles.infoBox}>
          <Text style={styles.infoText}>
            {Platform.OS === 'web'
              ? 'L’abonnement se prend depuis l’application mobile (iOS ou Android).'
              : 'L’abonnement n’est pas encore disponible. Réessaie bientôt !'}
          </Text>
        </View>
      );
    }
    return (
      <>
        <TouchableOpacity
          style={[styles.cta, (!pkg || !!enCours) && styles.ctaDisabled]}
          onPress={handleAcheter}
          disabled={!pkg || !!enCours}
        >
          {enCours === 'achat' || chargementOffre
            ? <ActivityIndicator color={Colors.white} />
            : <Text style={styles.ctaText}>{pkg ? `S’abonner — ${prix}/mois` : 'Offre indisponible'}</Text>}
        </TouchableOpacity>
        <TouchableOpacity style={styles.restore} onPress={handleRestaurer} disabled={!!enCours}>
          {enCours === 'restauration'
            ? <ActivityIndicator color={Colors.primary} />
            : <Text style={styles.restoreText}>Restaurer mes achats</Text>}
        </TouchableOpacity>
        <Text style={styles.legal}>
          Abonnement mensuel renouvelé automatiquement. Résiliable à tout moment depuis les réglages de ton compte App Store ou Google Play.
        </Text>
      </>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Postule plus, trouve plus vite 🚀</Text>
      <Text style={styles.subtitle}>Passe au plan Standard pour multiplier tes candidatures.</Text>

      <View style={styles.plans}>
        <View style={[styles.plan, plan === 'free' && styles.planCurrent]}>
          <Text style={styles.planName}>Gratuit</Text>
          <Text style={styles.planPrice}>0 €</Text>
          <Text style={styles.planFeature}>• {Config.FREE_DAILY_LIMIT} candidatures / jour</Text>
          <Text style={styles.planFeature}>• Accès aux annonces</Text>
          {plan === 'free' && <Text style={styles.badge}>Plan actuel</Text>}
        </View>
        <View style={[styles.plan, styles.planStandard, plan === 'standard' && styles.planCurrent]}>
          <Text style={[styles.planName, styles.planNameStandard]}>Standard</Text>
          <Text style={[styles.planPrice, styles.planNameStandard]}>{prix}<Text style={styles.planPer}> /mois</Text></Text>
          <Text style={styles.planFeature}>• {Config.STANDARD_DAILY_LIMIT} candidatures / jour</Text>
          <Text style={styles.planFeature}>• Accès complet aux annonces</Text>
          {plan === 'standard' && <Text style={styles.badge}>Plan actuel</Text>}
        </View>
      </View>

      {renderAction()}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 20, gap: 16 },
  title: { fontSize: 24, fontWeight: '800', color: Colors.text },
  subtitle: { fontSize: 15, color: Colors.textLight },
  plans: { flexDirection: 'row', gap: 12 },
  plan: { flex: 1, backgroundColor: Colors.white, borderRadius: 16, padding: 16, gap: 6, borderWidth: 2, borderColor: Colors.border },
  planStandard: { backgroundColor: Colors.primaryLight },
  planCurrent: { borderColor: Colors.primary },
  planName: { fontSize: 16, fontWeight: '700', color: Colors.text },
  planNameStandard: { color: Colors.primary },
  planPrice: { fontSize: 22, fontWeight: '800', color: Colors.text, marginBottom: 6 },
  planPer: { fontSize: 13, fontWeight: '600' },
  planFeature: { fontSize: 13, color: Colors.text },
  badge: { marginTop: 8, alignSelf: 'flex-start', fontSize: 11, fontWeight: '700', color: Colors.white, backgroundColor: Colors.primary, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10, overflow: 'hidden' },
  cta: { backgroundColor: Colors.primary, borderRadius: 14, padding: 18, alignItems: 'center' },
  ctaDisabled: { opacity: 0.5 },
  ctaText: { color: Colors.white, fontSize: 17, fontWeight: '800' },
  restore: { alignItems: 'center', padding: 8 },
  restoreText: { color: Colors.primary, fontSize: 15, fontWeight: '600' },
  legal: { fontSize: 12, color: Colors.textLight, textAlign: 'center', lineHeight: 18 },
  infoBox: { backgroundColor: Colors.white, borderRadius: 14, padding: 16, borderWidth: 1, borderColor: Colors.border },
  infoText: { fontSize: 14, color: Colors.text, lineHeight: 20, textAlign: 'center' },
});
