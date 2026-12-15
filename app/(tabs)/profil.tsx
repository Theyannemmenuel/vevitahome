import { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, TextInput, TouchableOpacity,
  StyleSheet, ActivityIndicator, Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { auth, db } from '../../services/firebase';
import { logOut } from '../../services/auth';
import { uploadProfilePhoto } from '../../services/cloudinary';
import { Colors } from '../../constants/Colors';
import { router } from 'expo-router';
import { useAbonnement } from '../../hooks/useAbonnement';

export default function ProfilScreen() {
  const [profile, setProfile] = useState<any>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const { plan, dailyCount, dailyLimit } = useAbonnement();

  useEffect(() => {
    const uid = auth.currentUser?.uid;
    if (!uid) return;
    getDoc(doc(db, 'users', uid)).then(snap => {
      if (snap.exists()) setProfile(snap.data());
      setLoading(false);
    });
  }, []);

  async function handleSave() {
    const uid = auth.currentUser?.uid;
    if (!uid) return;
    setSaving(true);
    try {
      await updateDoc(doc(db, 'users', uid), {
        prenom: profile.prenom || '',
        nom: profile.nom || '',
        universite: profile.universite || '',
        annee: profile.annee || '',
        filiere: profile.filiere || '',
        lien_dossier_facile: profile.lien_dossier_facile || '',
        lettre_motivation: profile.lettre_motivation || '',
      });
    } catch (e) { console.error(e); }
    finally { setSaving(false); }
  }

  async function handlePickPhoto() {
    const uid = auth.currentUser?.uid;
    if (!uid) return;
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, allowsEditing: true, aspect: [1, 1], quality: 0.8 });
    if (result.canceled) return;
    setUploadingPhoto(true);
    try {
      const { url } = await uploadProfilePhoto(uid, result.assets[0].uri);
      setProfile((p: any) => ({ ...p, photo_url: url }));
      await updateDoc(doc(db, 'users', uid), { photo_url: url });
    } catch (e) { console.error(e); }
    finally { setUploadingPhoto(false); }
  }

  if (loading) return <ActivityIndicator size="large" color={Colors.primary} style={{ flex: 1, marginTop: 60 }} />;

  const fields = [profile.prenom, profile.nom, profile.universite, profile.annee, profile.filiere, profile.lien_dossier_facile];
  const pct = Math.round((fields.filter(Boolean).length / fields.length) * 100);


  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>

        {/* HEADER */}
        <View style={styles.header}>
          <TouchableOpacity onPress={handlePickPhoto} style={styles.photoContainer}>
            {uploadingPhoto
              ? <ActivityIndicator color={Colors.primary} />
              : profile.photo_url
                ? <Image source={{ uri: profile.photo_url }} style={styles.photo} />
                : <View style={styles.photoPlaceholder}><Text style={styles.photoIcon}>👤</Text></View>
            }
            <Text style={styles.photoEdit}>Modifier</Text>
          </TouchableOpacity>
          <Text style={styles.name}>{profile.prenom} {profile.nom}</Text>

          <View style={styles.progressBarBg}>
            <View style={[styles.progressBarFill, { width: `${pct}%` }]} />
          </View>
          <Text style={styles.progressLabel}>Dossier complété à {pct}%</Text>
        </View>

        {/* QUOTA */}
        <View style={styles.quotaCard}>
          <View style={styles.quotaRow}>
            <Text style={styles.quotaLabel}>Candidatures aujourd’hui</Text>
            <Text style={styles.quotaCount}>{dailyCount} / {dailyLimit}</Text>
          </View>
          <View style={styles.quotaBar}>
            <View style={[styles.quotaFill, { width: `${Math.min(100, (dailyCount / dailyLimit) * 100)}%`, backgroundColor: dailyCount >= dailyLimit ? Colors.error : Colors.success }]} />
          </View>
          <TouchableOpacity style={styles.upgradeBtn} onPress={() => router.push('/abonnement')}>
            <Text style={styles.upgradeText}>
              {plan === 'free' ? '⚡ Passer à Standard — 4,99€/mois (10/jour)' : '✅ Plan Standard — gérer mon abonnement'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* INFOS PERSO */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Informations personnelles</Text>
          <View style={styles.row}>
            <TextInput style={[styles.input, styles.half]} placeholder="Prénom" value={profile.prenom || ''} onChangeText={v => setProfile((p: any) => ({ ...p, prenom: v }))} />
            <TextInput style={[styles.input, styles.half]} placeholder="Nom" value={profile.nom || ''} onChangeText={v => setProfile((p: any) => ({ ...p, nom: v }))} />
          </View>
          <TextInput style={styles.input} placeholder="Université / École" value={profile.universite || ''} onChangeText={v => setProfile((p: any) => ({ ...p, universite: v }))} />
          <View style={styles.row}>
            <TextInput style={[styles.input, styles.half]} placeholder="Année (ex: L3)" value={profile.annee || ''} onChangeText={v => setProfile((p: any) => ({ ...p, annee: v }))} />
            <TextInput style={[styles.input, styles.half]} placeholder="Filière" value={profile.filiere || ''} onChangeText={v => setProfile((p: any) => ({ ...p, filiere: v }))} />
          </View>
        </View>

        {/* DOSSIER */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Dossier de location</Text>
          <Text style={styles.sectionHint}>Créez votre dossier sur DossierFacile.fr (gratuit, certifié par l’État) et collez le lien ici.</Text>
          <TextInput
            style={styles.input}
            placeholder="https://locataire.dossierfacile.fr/file/..."
            value={profile.lien_dossier_facile || ''}
            onChangeText={v => setProfile((p: any) => ({ ...p, lien_dossier_facile: v }))}
            autoCapitalize="none"
            keyboardType="url"
          />
        </View>

        {/* LETTRE */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Lettre de motivation (modèle)</Text>
          <Text style={styles.sectionHint}>Variables disponibles : {'{filiere}'}, {'{universite}'}, {'{annonce_titre}'}, {'{annonce_ville}'}, {'{annonce_prix}'}, {'{prenom}'}, {'{nom}'}, {'{lien_dossier}'}</Text>
          <TextInput
            style={[styles.input, styles.lettreInput]}
            multiline
            placeholder="Votre modèle de lettre..."
            value={profile.lettre_motivation || ''}
            onChangeText={v => setProfile((p: any) => ({ ...p, lettre_motivation: v }))}
            textAlignVertical="top"
          />
        </View>

        <TouchableOpacity style={[styles.saveBtn, saving && styles.btnDisabled]} onPress={handleSave} disabled={saving}>
          {saving ? <ActivityIndicator color={Colors.white} /> : <Text style={styles.saveBtnText}>Sauvegarder</Text>}
        </TouchableOpacity>

        <TouchableOpacity style={styles.logoutBtn} onPress={() => logOut()}>
          <Text style={styles.logoutText}>Se déconnecter</Text>
        </TouchableOpacity>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { backgroundColor: Colors.white, alignItems: 'center', padding: 24, gap: 8 },
  photoContainer: { alignItems: 'center', gap: 4 },
  photo: { width: 90, height: 90, borderRadius: 45 },
  photoPlaceholder: { width: 90, height: 90, borderRadius: 45, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  photoIcon: { fontSize: 36 },
  photoEdit: { fontSize: 13, color: Colors.primary, fontWeight: '600' },
  name: { fontSize: 20, fontWeight: '700', color: Colors.text },
  progressBarBg: { width: '70%', height: 8, backgroundColor: Colors.border, borderRadius: 4, overflow: 'hidden' },
  progressBarFill: { height: '100%', backgroundColor: Colors.primary, borderRadius: 4 },
  progressLabel: { fontSize: 13, color: Colors.textLight },
  quotaCard: { margin: 16, backgroundColor: Colors.white, borderRadius: 16, padding: 16, gap: 10 },
  quotaRow: { flexDirection: 'row', justifyContent: 'space-between' },
  quotaLabel: { fontSize: 14, fontWeight: '600', color: Colors.text },
  quotaCount: { fontSize: 14, fontWeight: '800', color: Colors.primary },
  quotaBar: { height: 8, backgroundColor: Colors.border, borderRadius: 4, overflow: 'hidden' },
  quotaFill: { height: '100%', borderRadius: 4 },
  upgradeBtn: { backgroundColor: Colors.primaryLight, borderRadius: 10, padding: 12, alignItems: 'center' },
  upgradeText: { fontSize: 13, color: Colors.primary, fontWeight: '700' },
  section: { backgroundColor: Colors.white, margin: 16, marginTop: 0, borderRadius: 16, padding: 16, gap: 12 },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: Colors.text },
  sectionHint: { fontSize: 13, color: Colors.textLight, lineHeight: 18 },
  row: { flexDirection: 'row', gap: 10 },
  half: { flex: 1 },
  input: { borderWidth: 1.5, borderColor: Colors.border, borderRadius: 10, padding: 14, fontSize: 15, color: Colors.text, backgroundColor: Colors.background },
  lettreInput: { minHeight: 160 },
  saveBtn: { backgroundColor: Colors.primary, borderRadius: 12, padding: 16, alignItems: 'center', margin: 16 },
  btnDisabled: { opacity: 0.6 },
  saveBtnText: { color: Colors.white, fontSize: 16, fontWeight: '700' },
  logoutBtn: { alignItems: 'center', marginBottom: 40 },
  logoutText: { color: Colors.error, fontSize: 15, fontWeight: '600' },
});
