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

/**
 * Envoi via EmailJS, depuis l'adresse de l'app (solution provisoire avant l'envoi depuis la boîte de l'étudiant).
 * Le modèle EmailJS doit utiliser : From Name = {{from_name}}, Reply To = {{reply_to}}, CC = {{reply_to}},
 * pour que la réponse du propriétaire arrive directement chez l'étudiant, qui reçoit aussi une copie.
 */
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
      from_name: `${params.from_prenom} ${params.from_nom}`.trim() || params.from_email,
      reply_to: params.from_email,
      annonce_titre: params.annonce_titre,
      annonce_ville: params.annonce_ville,
      annonce_prix: params.annonce_prix,
      message: params.message,
      lien_dossier: params.lien_dossier || 'Non renseigné',
    },
    PUBLIC_KEY
  );
}
