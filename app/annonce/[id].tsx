import { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, Image, TouchableOpacity,
  StyleSheet, ActivityIndicator, Dimensions,
  Modal, TextInput, KeyboardAvoidingView, Platform, Alert, Linking,
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { doc, getDoc } from 'firebase/firestore';
import { getAnnonce } from '../../services/annonces';
import { envoyerCandidature, QuotaAtteintError, PasDEmailError } from '../../services/candidatures';
import { auth, db } from '../../services/firebase';
import { MODELE_CANDIDATURE, remplirModele } from '../../constants/EmailTemplate';
import { Annonce } from '../../types';
import { Colors } from '../../constants/Colors';
import { useFavoris } from '../../hooks/useFavoris';

const { width } = Dimensions.get('window');

export default function AnnonceDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [annonce, setAnnonce] = useState<Annonce | null>(null);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [userProfile, setUserProfile] = useState<any>(null);
  const { isFavori, toggle } = useFavoris();

  useEffect(() => {
    const uid = auth.currentUser?.uid;
    Promise.all([
      getAnnonce(id as string),
      uid ? getDoc(doc(db, 'users', uid)).then(s => s.data()) : null,
    ]).then(([a, profile]) => {
      setAnnonce(a);
      setUserProfile(profile);
      if (a && profile) {
        const msg = remplirModele(profile.lettre_motivation || MODELE_CANDIDATURE, {
          filiere: profile.filiere || 'ma filière',
          universite: profile.universite || 'mon université',
          annonce_titre: a.titre,
          annonce_prix: String(a.prix),
          annonce_ville: a.ville,
          lien_dossier: profile.lien_dossier_facile || 'Non renseigné',
          prenom: profile.prenom || '',
          nom: profile.nom || '',
          email: auth.currentUser?.email || '',
          duree: 'la rentrée prochaine', // ancien modèle créé à l'inscription
        });
        setMessage(msg);
      }
      setLoading(false);
    });
  }, [id]);

  async function handleEnvoyer() {
    if (!annonce || !auth.currentUser || !userProfile) return;
    setSending(true);
    try {
      // Vérifie le quota, envoie l'email puis enregistre la candidature (quota décompté seulement si l'email part)
      await envoyerCandidature(auth.currentUser.uid, annonce, message, {
        prenom: userProfile.prenom || '',
        nom: userProfile.nom || '',
        email: auth.currentUser.email || '',
        lien_dossier: userProfile.lien_dossier_facile || '',
      });
      setSent(true);
      setModalVisible(false);
    } catch (e: any) {
      console.error(e);
      if (e instanceof PasDEmailError) {
        setModalVisible(false);
        alerterSansEmail();
      } else if (e instanceof QuotaAtteintError && e.plan !== 'standard') {
        Alert.alert('Quota atteint', e.message, [
          { text: 'Plus tard', style: 'cancel' },
          { text: 'Voir l’abonnement', onPress: () => { setModalVisible(false); router.push('/abonnement'); } },
        ]);
      } else {
        Alert.alert('Envoi impossible', e?.message || 'Une erreur est survenue, réessaie plus tard.');
      }
    } finally {
      setSending(false);
    }
  }

  function alerterSansEmail() {
    const url = annonce?.contact?.url;
    Alert.alert(
      'Envoi automatique indisponible',
      'Cette annonce ne donne pas d’adresse email. L’envoi via le formulaire du site arrive bientôt : en attendant, tu peux postuler directement sur le site.',
      url
        ? [{ text: 'Fermer', style: 'cancel' }, { text: 'Ouvrir l’annonce', onPress: () => Linking.openURL(url) }]
        : [{ text: 'OK' }]
    );
  }

  function handlePostuler() {
    if (!annonce?.contact?.email) alerterSansEmail();
    else setModalVisible(true);
  }

  if (loading) return <ActivityIndicator size="large" color={Colors.primary} style={{ flex: 1, marginTop: 60 }} />;
  if (!annonce) return <View style={styles.container}><Text>Annonce introuvable</Text></View>;

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {annonce.photos?.[0]
          ? <Image source={{ uri: annonce.photos[0] }} style={styles.photo} />
          : <View style={[styles.photo, styles.photoPlaceholder]}><Text style={styles.photoIcon}>🏠</Text></View>
        }
        <View style={styles.content}>
          <View style={styles.priceRow}>
            <Text style={styles.prix}>{annonce.prix} €/mois</Text>
            <View style={styles.priceRight}>
              <Text style={styles.surface}>{annonce.surface} m²</Text>
              <TouchableOpacity
                onPress={() => toggle(annonce.id)}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel={isFavori(annonce.id) ? 'Retirer des favoris' : 'Ajouter aux favoris'}
              >
                <Text style={styles.coeur}>{isFavori(annonce.id) ? '❤️' : '🤍'}</Text>
              </TouchableOpacity>
            </View>
          </View>
          <Text style={styles.titre}>{annonce.titre}</Text>
          <Text style={styles.ville}>📍 {annonce.ville}</Text>
          <View style={styles.tags}>
            <View style={styles.tag}><Text style={styles.tagText}>{annonce.type}</Text></View>
            <View style={styles.tag}><Text style={styles.tagText}>{annonce.meuble ? 'Meublé' : 'Non meublé'}</Text></View>
            <View style={[styles.tag, styles.sourceTag]}><Text style={[styles.tagText, styles.sourceText]}>{annonce.source.toUpperCase()}</Text></View>
          </View>
          <Text style={styles.sectionTitle}>Description</Text>
          <Text style={styles.description}>{annonce.description || 'Pas de description disponible.'}</Text>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        {sent ? (
          <View style={styles.sentBadge}>
            <Text style={styles.sentText}>✅ Candidature envoyée !</Text>
          </View>
        ) : (
          <TouchableOpacity style={styles.postulerBtn} onPress={handlePostuler}>
            <Text style={styles.postulerText}>Postuler en 1 tap 🚀</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* MODAL MESSAGE */}
      <Modal visible={modalVisible} animationType="slide" presentationStyle="pageSheet">
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setModalVisible(false)}>
              <Text style={styles.modalCancel}>Annuler</Text>
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Votre message</Text>
            <TouchableOpacity onPress={handleEnvoyer} disabled={sending}>
              {sending
                ? <ActivityIndicator color={Colors.primary} />
                : <Text style={styles.modalSend}>Envoyer</Text>
              }
            </TouchableOpacity>
          </View>
          <View style={styles.modalAnnonceInfo}>
            <Text style={styles.modalAnnonceTitre} numberOfLines={1}>{annonce.titre}</Text>
            <Text style={styles.modalAnnoncePrix}>{annonce.prix} €/mois · {annonce.ville}</Text>
          </View>
          <ScrollView style={styles.modalBody}>
            <TextInput
              style={styles.messageInput}
              multiline
              value={message}
              onChangeText={setMessage}
              placeholder="Votre message de candidature..."
              textAlignVertical="top"
            />
          </ScrollView>
          <View style={styles.modalHint}>
            <Text style={styles.hintText}>💡 Vérifiez votre message avant d’envoyer. Il sera transmis au propriétaire.</Text>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.white },
  photo: { width, height: 260, backgroundColor: Colors.border },
  photoPlaceholder: { alignItems: 'center', justifyContent: 'center' },
  photoIcon: { fontSize: 64 },
  content: { padding: 20, gap: 10 },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  prix: { fontSize: 28, fontWeight: '800', color: Colors.primary },
  priceRight: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  coeur: { fontSize: 26 },
  surface: { fontSize: 18, fontWeight: '600', color: Colors.textLight },
  titre: { fontSize: 18, fontWeight: '700', color: Colors.text },
  ville: { fontSize: 15, color: Colors.textLight },
  tags: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  tag: { backgroundColor: Colors.primaryLight, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
  sourceTag: { backgroundColor: '#F3F4F6' },
  tagText: { fontSize: 13, fontWeight: '600', color: Colors.primary },
  sourceText: { color: Colors.textLight },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: Colors.text, marginTop: 8 },
  description: { fontSize: 15, color: Colors.textLight, lineHeight: 22 },
  footer: { padding: 16, backgroundColor: Colors.white, borderTopWidth: 1, borderTopColor: Colors.border },
  postulerBtn: { backgroundColor: Colors.primary, borderRadius: 14, padding: 18, alignItems: 'center' },
  postulerText: { color: Colors.white, fontSize: 17, fontWeight: '800' },
  sentBadge: { backgroundColor: '#D1FAE5', borderRadius: 14, padding: 18, alignItems: 'center' },
  sentText: { color: Colors.success, fontSize: 16, fontWeight: '700' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: Colors.border },
  modalCancel: { fontSize: 16, color: Colors.textLight },
  modalTitle: { fontSize: 17, fontWeight: '700', color: Colors.text },
  modalSend: { fontSize: 16, color: Colors.primary, fontWeight: '700' },
  modalAnnonceInfo: { padding: 16, backgroundColor: Colors.background, borderBottomWidth: 1, borderBottomColor: Colors.border },
  modalAnnonceTitre: { fontSize: 15, fontWeight: '600', color: Colors.text },
  modalAnnoncePrix: { fontSize: 13, color: Colors.textLight, marginTop: 2 },
  modalBody: { flex: 1, padding: 16 },
  messageInput: { fontSize: 15, color: Colors.text, lineHeight: 24, minHeight: 300 },
  modalHint: { padding: 16, backgroundColor: '#FFF9C4' },
  hintText: { fontSize: 13, color: '#92400E' },
});
