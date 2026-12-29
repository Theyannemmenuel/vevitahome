# Cahier des charges – Application de candidature automatique aux logements étudiants

15 décembre 2026 · Version 0.5

> Transcription de `cahier-des-charges-v0.5.pdf`. Seule la section 9 (état d'avancement) a été mise à jour après vérification du code : les écarts avec le PDF sont signalés par « (corrigé) ».

## 1. Synopsis

L'application postule à la place de l'étudiant, depuis sa propre boîte mail, aux logements qui correspondent à ses critères, avec son dossier DossierFacile.

Trouver un logement étudiant, c'est répondre à des dizaines d'annonces, renvoyer les mêmes informations et arriver trop tard, car les bonnes offres partent en quelques heures. Ici, DossierFacile gère le dossier : l'application ne stocke ni ne vérifie aucune pièce. L'étudiant renseigne ses critères et connecte sa boîte mail. Un programme qui tourne en continu récupère les annonces, puis envoie à chaque propriétaire un message type complété avec les informations de l'étudiant et son lien DossierFacile, dans la limite d'un quota quotidien lié à l'offre (4,99 €). Quand une annonce n'affiche pas d'adresse mail, le programme remplit le formulaire de contact du site avec l'adresse mail de l'étudiant. Les réponses arrivent dans la boîte mail de l'étudiant, qui gère ensuite les échanges et les visites seul. L'application ne fait que postuler. À terme, l'offre sera aussi proposée aux propriétaires indépendants.

**Promesse :** *« Ton dossier est prêt, on postule partout à ta place, tout de suite. »*

**Nom de travail :** « Vevita Home » (nom visible sur la première version de l'application, à confirmer).

## 2. Cible

- **Principale :** étudiants (studio, T1, colocation), notamment les primo-arrivants.
- **Secondaire :** alternants, stagiaires, jeunes actifs.
- **À terme :** propriétaires indépendants (dépôt d'annonces sur la plateforme et mise en relation avec les étudiants).
- **Saisonnalité :** pic de juin à septembre, second pic en janvier.
- **Prérequis :** disposer d'un dossier DossierFacile ou accepter d'en créer un.

## 3. Proposition de valeur

- **Vitesse :** candidature envoyée dans les minutes suivant la publication de l'annonce.
- **Zéro saisie répétée :** le dossier reste sur DossierFacile, son lien est joint à chaque candidature.
- **Envoi au nom de l'étudiant :** le propriétaire reçoit un message de l'étudiant lui-même, et la réponse lui revient directement.
- **Message prêt :** un modèle complété avec le nom, la ville, le budget et le lien DossierFacile. L'IA vient en V2.
- **Prix accessible :** 4,99 €, pensé pour un budget étudiant.

## 4. Parcours utilisateur cible

L'étudiant configure son profil de recherche une fois dans l'application, puis le programme postule seul.

1. **Inscription :** création du compte dans l'application.
2. **Lien DossierFacile :** l'étudiant colle le lien de partage de son dossier.
3. **Connexion de la boîte mail :** autorisation d'envoi depuis son adresse (Gmail, Outlook).
4. **Critères de recherche :** ville, budget max, surface min, type de logement, meublé ou non.
5. **Choix du forfait :** l'offre fixe le nombre de candidatures par jour.
6. **Candidatures automatiques :** pour chaque annonce correspondant aux critères, envoi du message type avec le lien DossierFacile, par mail depuis la boîte de l'étudiant, ou via le formulaire de contact du site, dans la limite du quota quotidien.
7. **Suivi du statut :** par annonce, un simple statut (envoyée, en attente, échec d'envoi).
8. **Réponses et visites :** gérées par l'étudiant dans sa boîte mail.
9. **Logement trouvé :** arrêt de la recherche en un clic, fin de l'abonnement.

## 5. Fonctionnalités

### MVP

- Application mobile iOS et Android (+ version web pour les testeurs)
- Compte utilisateur et authentification
- Saisie du lien DossierFacile
- Connexion de la boîte mail de l'étudiant (Gmail, Outlook)
- Saisie des critères (ville, budget, surface, type, meublé)
- Collecte continue des annonces par scraping, mise à jour automatique
- Matching annonce / critères
- Message type à trous
- Envoi par mail depuis la boîte de l'étudiant, ou via le formulaire du site
- Une seule candidature par annonce, quota quotidien selon l'offre, bouton « pause »
- Suivi du statut de chaque annonce
- Abonnement et paiement via les stores

### Ajouts décidés pendant le développement (à valider)

- Favoris sur les annonces (cœur, filtre « Favoris »), synchronisés dans le compte
- Consultation manuelle de la liste d'annonces avec filtres. Elle ne doit pas devenir le cœur du produit : l'application postule, elle ne propose pas d'annonces.
- Plan gratuit avec accès limité aux annonces (idée en discussion, non retenue à ce stade)

### V2

- Personnalisation du message par IA
- Offre pour les propriétaires indépendants
- Offre premium (quota plus élevé, priorité d'envoi)
- Notification à l'étudiant à chaque candidature envoyée
- Détection d'annonces suspectes avant envoi

## 6. Modèle économique

| Offre | Prix | Candidatures / jour | Statut |
|---|---|---|---|
| Gratuite | 0 € | 2 | Implémenté dans l'application |
| Standard | 4,99 € | 10 | Implémenté, abonnement via RevenueCat (non encore actif) |
| Premium (V2) | ~9,99 € | Plus élevé + priorité | Hypothèse |

Décision prise : abonnement vendu via les stores (Apple et Google), géré par RevenueCat. Les commissions de 15 à 30 % (à vérifier) pèsent sur un prix de 4,99 €. Reste à trancher : abonnement mensuel reconduit, ou forfait « Pass logement » de 30 jours sans reconduction, plus adapté à une recherche d'un à deux mois.

Budget de lancement estimé : 300 € maximum (nom de domaine, comptes développeur Apple et Google). Il ne couvre ni les commissions, ni d'éventuels proxies de scraping, ni le conseil juridique.

## 7. Architecture technique

| Brique | Choix actuel (v0.5) | Piste initiale (v0.4) |
|---|---|---|
| Front | Expo / React Native (mobile et web) | Flutter ou React Native |
| Back et base | Firebase (authentification et Firestore) | API Python + PostgreSQL |
| Collecte des annonces | Scraper (site PAP) | Scripts Python en boucle, plusieurs sites |
| Message | Candidature envoyée par email | Modèle à trous, puis LLM en V2 |
| Paiement | RevenueCat (achats intégrés Apple et Google) | Stores ou Stripe |
| Hébergement | Site web sur Netlify, Firebase | Serveur maison puis cloud |

Point à trancher : garder Firebase pour aller vite (règles de sécurité Firestore ou fonctions serveur pour protéger plan et quotas), ou revenir à un back Python + SQL. L'envoi depuis la boîte mail de l'étudiant (OAuth Gmail / Outlook) exige un back qui garde les jetons : à valider avec le choix de l'architecture.

## 8. Risques

- **Scraping et CGU (risque n°1) :** les grandes plateformes interdisent en général le scraping et la candidature automatisée, et bloquent les robots. Piste de sortie : l'offre aux propriétaires indépendants.
- **Sécurité du plan et du quota :** aujourd'hui, un utilisateur technique peut se passer lui-même en Standard. À corriger avant tout lancement.
- **Formulaires de contact :** automatisation fragile (captcha, changements de page), souvent interdite par les CGU.
- **Accès à la boîte mail :** l'autorisation d'envoi Google exige la validation de l'application, à anticiper.
- **Délivrabilité :** envois en série depuis une adresse personnelle, risque de spam. Quota et variantes de modèle limitent ce risque.
- **Envoi automatique sans validation :** plafond strict, une candidature par annonce, bouton « pause », contrôle des critères avant envoi.
- **App Store et Google Play :** application qui envoie des mails à des tiers, contrôle possible lors de la validation ; commissions.
- **RGPD :** données personnelles (mail, jetons, critères), pas de pièces justificatives. Le profil de l'application ne doit pas stocker revenus, garant ou documents. Consentement explicite, jetons chiffrés, suppression à la demande.
- **Identifiants et jetons :** un jeton GitHub a été exposé pendant le développement et doit être révoqué et recréé.
- **Image côté propriétaires et concurrence** (Studapart, alertes existantes) : le différenciant visé est l'action, pas l'alerte.

## 9. État d'avancement (au 15 décembre 2026)

Code sur la branche `feat/filtres-favoris` (non fusionnée dans `main`), version web en ligne. Le code compile (typage, lint, iOS, web), mais **aucune fonctionnalité n'a été testée en vrai dans l'application.**

| Élément du cahier des charges | État | Détail |
|---|---|---|
| Application mobile (Expo) + site web de test | Fait | En ligne (Netlify) |
| Compte utilisateur | Fait | |
| Critères : ville, budget, surface, type, meublé | Fait | Filtres de recherche en place (pas encore utilisés pour une postulation automatique) |
| Quotas Gratuit 2/jour, Standard 10/jour | Fait (sécurisé) | Vérifié et décompté par le serveur (Cloud Function), seulement si l'email part ; remise à zéro à minuit heure de Paris |
| Abonnement Standard (écran, restauration des achats) | Partiel | Codé, inactif : clés RevenueCat et produits des stores à créer |
| Scraping | Partiel | Un seul site (PAP), pas de mise à jour automatique toutes les 2 h ; aucune annonce scrapée n'a d'adresse email |
| Envoi de la candidature par email | Partiel (corrigé) | Envoyé par le serveur via EmailJS (clé privée), depuis l'adresse de l'app, au contact enregistré de l'annonce. Provisoire : nom d'expéditeur = l'étudiant, réponse et copie à l'étudiant |
| Suivi du statut par annonce | Fait (corrigé) | Envoyée / en attente / échec d'envoi |
| Favoris | Fait | Hors cahier des charges initial |
| Postulation automatique à toutes les annonces | À faire | Candidature manuelle, annonce par annonce |
| Lien DossierFacile | Fait (corrigé) | Champ dans le profil, inséré dans chaque message ; revenus / garant / documents retirés du code |
| Connexion de la boîte mail (OAuth) | À faire | |
| Formulaire de contact du site (annonces sans mail) | À faire | Pour l'instant : proposition d'ouvrir l'annonce sur le site |
| Bouton « pause » | À faire | |
| Message type avec variables | Fait (corrigé) | Prénom, nom, filière, université, annonce, ville, prix, lien DossierFacile |
| Plusieurs sites scrapés | À faire | |
| Offre propriétaires indépendants | À faire | V2 |
| Sécurité du plan et du quota | Fait (à déployer) | Règles Firestore : le client ne peut plus écrire son plan, son compteur ni ses candidatures. Plan écrit par le serveur d'après RevenueCat (webhook + synchro après achat). Testé sur l'émulateur ; nécessite le plan Blaze |
| Back Python + SQL, serveur maison | À trancher | Remplacé par Firebase (recommandation : Firebase + Cloud Functions) |

### À faire en priorité

1. ~~Sécuriser le plan et le quota.~~ Fait dans le code : reste à passer le projet Firebase en Blaze, créer les secrets et déployer (`firebase deploy --only functions,firestore:rules`).
2. Révoquer et recréer le jeton GitHub.
3. ~~Remplacer les champs revenus / garant / documents par un champ « lien DossierFacile ».~~ Fait.
4. Connecter la boîte mail de l'étudiant et envoyer depuis celle-ci.
5. Passer de la candidature manuelle à la candidature automatique avec quota et « pause ».
6. Déployer les index Firestore (`firebase deploy --only firestore:indexes`).
7. Configurer RevenueCat (clés et produits), puis tester sur de vrais appareils.
8. Fusionner la branche dans `main` via une pull request.
9. Ajouter des sites sources et la mise à jour automatique des annonces.

## 10. Plan de route indicatif

1. **Maintenant, consolider :** sécurité, DossierFacile, tests réels, fusion dans main.
2. **Cœur du produit :** connexion de la boîte mail, candidature automatique, statuts, pause.
3. **Collecte :** mise à jour toutes les 2 h, plusieurs sites, formulaire de contact.
4. **Bêta fermée :** quelques étudiants dans une ville, abonnement actif.
5. **Publication :** App Store et Google Play.
6. **Ensuite :** IA, offre propriétaires, premium, autres villes.

## 11. Questions ouvertes

- [ ] Garder Firebase ou revenir à Python + SQL ?
- [ ] Nom : « Vevita Home » est-il retenu ?
- [x] L'envoi actuel part-il de la boîte de l'étudiant ou d'une adresse de l'application ? → D'une adresse de l'application (EmailJS), réponses redirigées vers l'étudiant.
- [ ] Quels autres sites scraper après PAP, et comment gérer les CGU ?
- [ ] Favoris et plan gratuit limité : à garder, ou à retirer pour rester sur « l'application postule » ?
- [ ] Offre propriétaires indépendants : dépôt gratuit ou payant, modération, lien avec le quota ?
- [ ] Un seul modèle de message ou plusieurs variantes ?
- [ ] Gmail et Outlook dès le départ, ou Gmail seul ?
- [ ] 4,99 € par mois, ou Pass 30 jours ? Quel quota par jour ?
- [ ] Ville de lancement et répartition des rôles ?
