import { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, KeyboardAvoidingView, Platform,
  ActivityIndicator, ScrollView
} from 'react-native';
import { router } from 'expo-router';
import { signUp } from '../../services/auth';
import { Colors } from '../../constants/Colors';

export default function SignupScreen() {
  const [prenom, setPrenom] = useState('');
  const [nom, setNom] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSignup() {
    setError('');
    if (!prenom || !nom || !email || !password) {
      setError('Remplis tous les champs');
      return;
    }
    if (password.length < 6) {
      setError('Mot de passe minimum 6 caractères');
      return;
    }
    setLoading(true);
    try {
      await signUp(email, password, nom, prenom);
      // Firebase connecte automatiquement l'utilisateur après inscription
      // useAuth dans index.tsx redirige vers /(tabs) automatiquement
      router.replace('/(tabs)');
    } catch (e: any) {
      setError(e.message || 'Une erreur est survenue');
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.header}>
          <Text style={styles.logo}>🏠</Text>
          <Text style={styles.title}>Créer un compte</Text>
          <Text style={styles.subtitle}>Rejoins Vevita Home</Text>
        </View>

        <View style={styles.form}>
          {error ? <View style={styles.errorBox}><Text style={styles.errorText}>{error}</Text></View> : null}

          <View style={styles.row}>
            <TextInput
              style={[styles.input, styles.half]}
              placeholder="Prénom"
              placeholderTextColor={Colors.textLight}
              value={prenom}
              onChangeText={setPrenom}
            />
            <TextInput
              style={[styles.input, styles.half]}
              placeholder="Nom"
              placeholderTextColor={Colors.textLight}
              value={nom}
              onChangeText={setNom}
            />
          </View>
          <TextInput
            style={styles.input}
            placeholder="Email étudiant"
            placeholderTextColor={Colors.textLight}
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
          />
          <TextInput
            style={styles.input}
            placeholder="Mot de passe (min. 6 caractères)"
            placeholderTextColor={Colors.textLight}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />

          <TouchableOpacity
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={handleSignup}
            disabled={loading}
          >
            {loading
              ? <ActivityIndicator color={Colors.white} />
              : <Text style={styles.buttonText}>Créer mon compte</Text>
            }
          </TouchableOpacity>

          <TouchableOpacity onPress={() => router.replace('/(auth)/login')}>
            <Text style={styles.link}>Déjà un compte ? <Text style={styles.linkBold}>Se connecter</Text></Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, backgroundColor: Colors.white, justifyContent: 'center', padding: 24 },
  header: { alignItems: 'center', marginBottom: 40 },
  logo: { fontSize: 48, marginBottom: 8 },
  title: { fontSize: 28, fontWeight: '800', color: Colors.text },
  subtitle: { fontSize: 15, color: Colors.textLight, marginTop: 6 },
  form: { gap: 14 },
  errorBox: { backgroundColor: '#FEE2E2', borderRadius: 10, padding: 12 },
  errorText: { color: Colors.error, fontSize: 14, textAlign: 'center' },
  row: { flexDirection: 'row', gap: 12 },
  half: { flex: 1 },
  input: { borderWidth: 1.5, borderColor: Colors.border, borderRadius: 12, padding: 16, fontSize: 16, color: Colors.text, backgroundColor: Colors.background },
  button: { backgroundColor: Colors.primary, borderRadius: 12, padding: 16, alignItems: 'center', marginTop: 8 },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: Colors.white, fontSize: 16, fontWeight: '700' },
  link: { textAlign: 'center', color: Colors.textLight, marginTop: 8 },
  linkBold: { color: Colors.primary, fontWeight: '600' },
});
