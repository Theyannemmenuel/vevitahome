export type Annonce = {
  id: string;
  source: string;
  titre: string;
  ville: string;
  prix: number;
  surface: number;
  type: 'studio' | 'T1' | 'T2' | 'T3+';
  meuble: boolean;
  description: string;
  photos: string[];
  contact: { type: 'form' | 'email'; url: string; email?: string };
  scraped_at: Date;
  actif: boolean;
};

export type Candidature = {
  id: string;
  user_id: string;
  annonce_id: string;
  statut: 'envoyé' | 'erreur' | 'en_attente';
  annonce_titre?: string;
  destinataire?: string;
  erreur?: string;
  message_envoye: string;
  date: Date;
};

export type UserProfile = {
  uid: string;
  nom: string;
  prenom: string;
  email: string;
  photo_url?: string;
  universite: string;
  annee: string;
  filiere: string;
  revenus_mensuels: number;
  has_garant: boolean;
  garant?: { nom: string; revenus: number };
  documents: {
    cni_url?: string;
    scolarite_url?: string;
    revenus_url?: string;
    garant_url?: string;
  };
  lettre_motivation: string;
  favoris?: string[]; // ids d'annonces
  subscription: {
    plan: 'free' | 'standard';
    daily_count: number;
    last_reset: Date;
  };
};
