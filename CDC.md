# Cahier des Charges — FlatApp (nom provisoire)
> Version 1.0 — Décembre 2026 — 2 fondateurs

---

## 1. Contexte & Objectif

Application mobile permettant aux étudiants de postuler automatiquement à des offres de logement.
L'étudiant crée son dossier une fois, l'app postule à sa place sur les annonces en ligne.

**Problème résolu :** trouver un logement étudiant est épuisant — des dizaines d'annonces, des formulaires répétitifs, une concurrence féroce.
**Solution :** dossier centralisé + candidature en 1 tap, avec quota journalier selon abonnement.

---

## 2. Utilisateurs cibles

| Segment | Description |
|---|---|
| **V1** | Étudiants 18–28 ans cherchant un logement en ville universitaire |
| **V3** | Propriétaires indépendants souhaitant déposer et diffuser leurs annonces |

---

## 3. Fonctionnalités MVP (V1)

### 3.1 Authentification
- Inscription / connexion email + mot de passe (Firebase Auth)
- Vérification email obligatoire
- Réinitialisation mot de passe

### 3.2 Profil étudiant (Dossier numérique)
- Infos personnelles : nom, prénom, photo, date de naissance, nationalité
- Situation académique : université, année, filière
- Situation financière : revenus mensuels nets, garant (oui/non + infos garant si oui)
- Upload de documents : justificatif de scolarité, pièce d'identité, justificatif de revenus/garant
- Lettre de motivation : modèle à trous personnalisable (nom, situation, logement souhaité, durée)
- Complétion du profil affichée en % (incite à tout remplir)

### 3.3 Annonces
- Scraping d'une source principale : **PAP.fr** (à valider techniquement en S1)
- Filtres : ville, budget max (€/mois), surface min (m²), type (studio / T1 / T2 / T3+), meublé
- Vue liste (carte + infos essentielles) + vue détail
- Favoris (sauvegardés dans le profil)
- Rafraîchissement manuel + auto toutes les 2h

### 3.4 Candidature
- Bouton "Postuler" sur chaque annonce
- Remplissage automatique du formulaire de contact du site source avec les infos du profil
- Fallback : envoi email si adresse disponible dans l'annonce
- Message de candidature : modèle à trous (personnalisable avant envoi)
- Confirmation avant envoi (l'étudiant voit ce qui sera envoyé)
- Quota journalier selon abonnement (voir § 4)
- Historique des candidatures : date, annonce, statut (envoyé / erreur)

### 3.5 Abonnement
- **Plan gratuit** : 2 candidatures/jour, accès aux annonces limité
- **Plan Standard 4,99€/mois** : 10 candidatures/jour, accès complet aux annonces
- Gestion abonnement : RevenueCat (iOS + Android)
- Restauration d'achat

---

## 4. Architecture technique

### Mobile
- **React Native + Expo SDK 54**
- **TypeScript** (strict)
- **React Navigation** : Tab navigator (Annonces, Mes candidatures, Profil) + Stack
- Expo Document Picker (upload docs)
- Expo Image Picker (photo profil)
- Expo SecureStore (token auth)

### Backend (Firebase)
- **Firebase Auth** : email/password
- **Cloud Firestore** : profils étudiants, annonces sauvegardées, historique candidatures
- **Firebase Storage** : documents étudiants (PDF, images)
- **Cloud Functions** : trigger scraping, logique quota, envoi candidatures

### Service Scraping (séparé)
- Node.js + Puppeteer (ou Python + Playwright)
- Hébergé sur **Railway** (free tier → paid si charge)
- Source V1 : PAP.fr
- Anti-détection : délais aléatoires, rotation User-Agent
- Résultats stockés dans Firestore collection `annonces`
- Fréquence : toutes les 2h

### Envoi candidatures
- Cloud Function qui ouvre le formulaire de contact du site tiers via Puppeteer
- Remplit les champs avec les données du profil étudiant
- Retourne statut (succès / erreur) + met à jour l'historique

---

## 5. Schéma Firestore

```
users/{uid}
  ├── profile: { nom, prenom, email, photo_url, universite, annee, filiere, ... }
  ├── documents: { cni_url, scolarite_url, revenus_url, garant_url }
  ├── lettre_motivation: { template, variables }
  └── subscription: { plan, start_date, end_date, daily_count, last_reset }

annonces/{id}
  ├── source: "pap"
  ├── titre, ville, prix, surface, type, meuble
  ├── description, photos: []
  ├── contact: { type: "form"|"email", url, email? }
  └── scraped_at, actif

candidatures/{id}
  ├── user_id, annonce_id
  ├── statut: "envoyé"|"erreur"|"en_attente"
  ├── message_envoye
  └── date
```

---

## 6. Modèle économique

| Poste | Coût |
|---|---|
| Apple Developer Account | 99€/an |
| Google Play Console | 25€ (une fois) |
| Domaine | ~15€/an |
| Hosting Railway (scraping) | 0–5€/mois |
| Firebase Spark (gratuit jusqu'à ~10k users) | 0€ |
| **Total démarrage** | ~140€ |

**Revenue par abonné (net après commission store 30%) :**
4,99€ × 70% = **~3,50€/mois**

**Break-even** : ~40 abonnés actifs

---

## 7. Plan de route (12 semaines)

| Semaine | Jalon |
|---|---|
| **S1** | Test faisabilité scraping PAP — bloquant pour la suite |
| **S2** | Scaffold app + Auth + Navigation de base |
| **S3–S4** | Profil étudiant : formulaires + upload documents |
| **S5–S6** | Scraping PAP + affichage annonces + filtres |
| **S7–S8** | Flow candidature : formulaire auto + modèle lettre |
| **S9** | Abonnement RevenueCat + quota journalier |
| **S10** | Tests bout-en-bout + corrections bugs |
| **S11–S12** | Préparation stores + soumission |

---

## 8. Risques & mitigations

| Risque | Niveau | Mitigation |
|---|---|---|
| Anti-scraping PAP (Cloudflare) | Élevé | Test S1. Si bloqué → Leboncoin ou logique URL-import |
| Blocage compte utilisateur sur site tiers | Moyen | Avertissement in-app, infrastructure propre |
| Validation App Store (automatisation tiers) | Moyen | Ne pas mentionner le scraping, flow transparent |
| Budget dépassé | Faible | Firebase gratuit + Railway free tier couvrent le MVP |
| CGU / légal scraping | Élevé | Consulter un juriste avant lancement public |

---

## 9. Hors scope V1

- IA pour personnalisation des messages (→ V2)
- Annonces déposées par propriétaires indépendants (→ V3)
- Notifications push
- Chat avec propriétaire
- Algorithme de matching IA
- Web app

---

## 10. Questions ouvertes

- [ ] Nom définitif de l'app
- [ ] Ville(s) de lancement en priorité
- [ ] PAP.fr scrape-t-il proprement en S1 ? (sinon : Leboncoin, SeLoger, URL-import)
- [ ] Dépôt annonces propriétaires V3 : gratuit ou payant ?
- [ ] Modération des annonces propriétaires V3 ?
