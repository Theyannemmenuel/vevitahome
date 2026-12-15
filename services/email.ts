import emailjs from '@emailjs/browser';

const SERVICE_ID = 'service_7qgg03k';
const TEMPLATE_ID = 'template_t7p01ph';
const PUBLIC_KEY = 'Eyb-KMCDG6e4yz1pw';

export type CandidatureEmailParams = {
  to_email: string;
  to_name: string;
  from_prenom: string;
  from_nom: string;
  from_email: string;
  annonce_titre: string;
  annonce_ville: string;
  annonce_prix: string;
  message: string;
  lien_dossier?: string;
};

export async function envoyerEmailCandidature(params: CandidatureEmailParams): Promise<void> {
  await emailjs.send(
    SERVICE_ID,
    TEMPLATE_ID,
    {
      to_email: params.to_email,
      to_name: params.to_name || 'Propriétaire',
      from_prenom: params.from_prenom,
      from_nom: params.from_nom,
      from_email: params.from_email,
      annonce_titre: params.annonce_titre,
      annonce_ville: params.annonce_ville,
      annonce_prix: params.annonce_prix,
      message: params.message,
      lien_dossier: params.lien_dossier || 'Non renseigné',
    },
    PUBLIC_KEY
  );
}
