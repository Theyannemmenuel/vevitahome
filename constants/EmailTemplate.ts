export const MODELE_CANDIDATURE = `Madame, Monsieur,

Étudiant(e) en {filiere} à {universite}, je suis à la recherche d'un logement pour la rentrée prochaine et votre annonce pour {annonce_titre} ({annonce_prix}€/mois) à {annonce_ville} m'intéresse vivement.

Sérieux(se) et responsable, je dispose d'un dossier complet disponible sur DossierFacile : {lien_dossier}

Je reste disponible pour toute visite à votre convenance.

Cordialement,
{prenom} {nom}
{email}`;

export function remplirModele(modele: string, variables: Record<string, string>): string {
  return Object.entries(variables).reduce(
    (text, [key, value]) => text.replace(new RegExp(`\\{${key}\\}`, 'g'), value || ''),
    modele
  );
}
