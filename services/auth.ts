import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendEmailVerification,
  sendPasswordResetEmail,
  User,
} from 'firebase/auth';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from './firebase';

export async function signUp(email: string, password: string, nom: string, prenom: string): Promise<User> {
  const { user } = await createUserWithEmailAndPassword(auth, email, password);
  await sendEmailVerification(user);
  await setDoc(doc(db, 'users', user.uid), {
    nom,
    prenom,
    email,
    photo_url: null,
    universite: '',
    annee: '',
    filiere: '',
    revenus_mensuels: 0,
    has_garant: false,
    documents: {},
    lettre_motivation: `Madame, Monsieur,\n\nÉtudiant(e) en ${'{filiere}'} à ${'{universite}'}, je suis à la recherche d'un logement pour la période ${'{duree}'}. Sérieux(se) et responsable, je dispose de revenus réguliers et d'un garant.\n\nJe reste disponible pour tout renseignement complémentaire.\n\nCordialement,\n${'{prenom}'} ${'{nom}'}`,
    subscription: {
      plan: 'free',
      daily_count: 0,
      last_reset: serverTimestamp(),
    },
    created_at: serverTimestamp(),
  });
  return user;
}

export async function signIn(email: string, password: string): Promise<User> {
  const { user } = await signInWithEmailAndPassword(auth, email, password);
  return user;
}

export async function logOut(): Promise<void> {
  await signOut(auth);
}

export async function resetPassword(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email);
}
