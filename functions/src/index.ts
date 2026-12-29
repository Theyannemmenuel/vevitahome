import { initializeApp } from 'firebase-admin/app';
import { getFirestore, FieldValue, Timestamp } from 'firebase-admin/firestore';
import { setGlobalOptions } from 'firebase-functions';
import { onCall, onRequest, HttpsError } from 'firebase-functions/https';
import { defineSecret } from 'firebase-functions/params';
import * as logger from 'firebase-functions/logger';

initializeApp();
const db = getFirestore();

setGlobalOptions({ region: 'europe-west1', maxInstances: 10 });

/** Clé privée EmailJS (Account → Security). Avec « Use Private Key » activé, le client ne peut plus envoyer seul. */
const EMAILJS_PRIVATE_KEY = defineSecret('EMAILJS_PRIVATE_KEY');
/** Clé secrète RevenueCat (Project settings → API keys → Secret API key, v1). */
const REVENUECAT_SECRET_KEY = defineSecret('REVENUECAT_SECRET_KEY');
/** Valeur exacte de l'en-tête Authorization configurée sur le webhook RevenueCat. */
const REVENUECAT_WEBHOOK_AUTH = defineSecret('REVENUECAT_WEBHOOK_AUTH');

const EMAILJS = { SERVICE_ID: 'service_7qgg03k', TEMPLATE_ID: 'template_t7p01ph', PUBLIC_KEY: 'Eyb-KMCDG6e4yz1pw' };
const ENTITLEMENT_ID = 'standard';

/** Source de vérité des quotas (constants/Config.ts n'en garde qu'une copie pour l'affichage). */
const LIMITES = { free: 2, standard: 10 } as const;
type Plan = keyof typeof LIMITES;

const MESSAGE_MAX = 5000;

/** Jour calendaire en France (AAAA-MM-JJ) : le quota repart à zéro à minuit, heure de Paris. */
function jourParis(d: Date): string {
  return new Intl.DateTimeFormat('fr-CA', { timeZone: 'Europe/Paris' }).format(d);
}

function lirePlan(sub: any): Plan {
  return sub?.plan === 'standard' ? 'standard' : 'free';
}

/** Nombre de candidatures déjà comptées aujourd'hui (0 si le dernier envoi date d'un autre jour). */
function compteDuJour(sub: any, aujourdhui: string): number {
  const last = sub?.last_reset instanceof Timestamp ? sub.last_reset.toDate() : null;
  return last && jourParis(last) === aujourdhui ? sub.daily_count ?? 0 : 0;
}

async function envoyerViaEmailJS(params: Record<string, string>): Promise<void> {
  const res = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      service_id: EMAILJS.SERVICE_ID,
      template_id: EMAILJS.TEMPLATE_ID,
      user_id: EMAILJS.PUBLIC_KEY,
      accessToken: EMAILJS_PRIVATE_KEY.value(),
      template_params: params,
    }),
  });
  if (!res.ok) throw new Error(`EmailJS ${res.status} : ${(await res.text()).slice(0, 300)}`);
}

/**
 * Vérifie le quota, envoie l'email de candidature et l'enregistre.
 * Une place du quota est réservée dans une transaction avant l'envoi (deux envois simultanés ne peuvent pas
 * dépasser la limite), puis rendue si l'email ne part pas.
 */
export const envoyerCandidature = onCall({ secrets: [EMAILJS_PRIVATE_KEY] }, async req => {
  const uid = req.auth?.uid;
  if (!uid) throw new HttpsError('unauthenticated', 'Connecte-toi pour postuler.');

  const { annonceId, message } = (req.data ?? {}) as { annonceId?: unknown; message?: unknown };
  if (typeof annonceId !== 'string' || !annonceId) throw new HttpsError('invalid-argument', 'Annonce manquante.');
  if (typeof message !== 'string' || !message.trim()) throw new HttpsError('invalid-argument', 'Le message est vide.');
  if (message.length > MESSAGE_MAX) throw new HttpsError('invalid-argument', `Le message dépasse ${MESSAGE_MAX} caractères.`);

  const userRef = db.doc(`users/${uid}`);
  const [annonceSnap, userSnap] = await Promise.all([db.doc(`annonces/${annonceId}`).get(), userRef.get()]);
  if (!annonceSnap.exists) throw new HttpsError('not-found', 'Annonce introuvable.');
  if (!userSnap.exists) throw new HttpsError('failed-precondition', 'Profil introuvable.');

  const annonce = annonceSnap.data()!;
  const profil = userSnap.data()!;
  // L'adresse vient de la base, jamais du client : impossible d'écrire à n'importe qui.
  const destinataire: string | undefined = annonce.contact?.email;
  if (!destinataire) {
    throw new HttpsError('failed-precondition', 'Cette annonce ne donne pas d’adresse email.', {
      raison: 'pas_email',
      url: annonce.contact?.url ?? null,
    });
  }

  // Réserver une place du quota
  const aujourdhui = jourParis(new Date());
  await db.runTransaction(async tx => {
    const sub = (await tx.get(userRef)).data()?.subscription ?? {};
    const plan = lirePlan(sub);
    const limite = LIMITES[plan];
    const fait = compteDuJour(sub, aujourdhui);
    if (fait >= limite) {
      throw new HttpsError(
        'resource-exhausted',
        `Quota atteint : ${limite} candidatures/jour sur ton plan ${plan === 'standard' ? 'Standard' : 'Gratuit'}. Reviens demain${plan === 'standard' ? '' : ' ou passe au plan Standard'}.`,
        { limite, plan }
      );
    }
    tx.update(userRef, {
      'subscription.daily_count': fait + 1,
      'subscription.last_reset': FieldValue.serverTimestamp(),
    });
  });

  const emailEtudiant = req.auth?.token.email ?? profil.email ?? '';
  const prenom = String(profil.prenom ?? '');
  const nom = String(profil.nom ?? '');
  const base = {
    user_id: uid,
    annonce_id: annonceId,
    annonce_titre: annonce.titre ?? '',
    destinataire,
    message_envoye: message,
    date: FieldValue.serverTimestamp(),
  };

  try {
    await envoyerViaEmailJS({
      to_email: destinataire,
      to_name: 'Propriétaire',
      from_prenom: prenom,
      from_nom: nom,
      from_email: emailEtudiant,
      from_name: `${prenom} ${nom}`.trim() || emailEtudiant,
      reply_to: emailEtudiant,
      annonce_titre: String(annonce.titre ?? ''),
      annonce_ville: String(annonce.ville ?? ''),
      annonce_prix: String(annonce.prix ?? ''),
      message,
      lien_dossier: profil.lien_dossier_facile || 'Non renseigné',
    });
  } catch (e) {
    logger.error('envoi EmailJS', { uid, annonceId, erreur: String(e) });
    // Rendre la place réservée (sauf si on a changé de jour entre-temps)
    await db
      .runTransaction(async tx => {
        const sub = (await tx.get(userRef)).data()?.subscription ?? {};
        const fait = compteDuJour(sub, aujourdhui);
        if (fait > 0) tx.update(userRef, { 'subscription.daily_count': fait - 1 });
      })
      .catch(err => logger.error('remboursement quota', err));
    await db
      .collection('candidatures')
      .add({ ...base, statut: 'erreur', erreur: String(e).slice(0, 500) })
      .catch(err => logger.error('historique erreur', err));
    throw new HttpsError('unavailable', 'L’email n’a pas pu être envoyé. Aucune candidature n’a été décomptée, réessaie plus tard.');
  }

  const ref = await db.collection('candidatures').add({ ...base, statut: 'envoyé' });
  return { id: ref.id };
});

/** Lit chez RevenueCat si l'utilisateur a le plan Standard, et l'écrit dans Firestore. */
async function synchroniserDepuisRevenueCat(uid: string): Promise<Plan> {
  const res = await fetch(`https://api.revenuecat.com/v1/subscribers/${encodeURIComponent(uid)}`, {
    headers: { Authorization: `Bearer ${REVENUECAT_SECRET_KEY.value()}` },
  });
  if (!res.ok) throw new Error(`RevenueCat ${res.status} : ${(await res.text()).slice(0, 300)}`);
  const body: any = await res.json();
  const ent = body?.subscriber?.entitlements?.[ENTITLEMENT_ID];
  const actif = !!ent && (ent.expires_date == null || new Date(ent.expires_date).getTime() > Date.now());
  const plan: Plan = actif ? 'standard' : 'free';
  await db.doc(`users/${uid}`).update({ 'subscription.plan': plan });
  return plan;
}

/** Appelée par l'app après un achat ou une restauration pour mettre le plan à jour tout de suite. */
export const synchroniserPlan = onCall({ secrets: [REVENUECAT_SECRET_KEY] }, async req => {
  const uid = req.auth?.uid;
  if (!uid) throw new HttpsError('unauthenticated', 'Connecte-toi.');
  try {
    return { plan: await synchroniserDepuisRevenueCat(uid) };
  } catch (e) {
    logger.error('synchroniserPlan', { uid, erreur: String(e) });
    throw new HttpsError('unavailable', 'Impossible de vérifier ton abonnement, réessaie plus tard.');
  }
});

/** Webhook RevenueCat (achat, renouvellement, expiration, transfert…) : resynchronise les comptes concernés. */
export const revenuecatWebhook = onRequest({ secrets: [REVENUECAT_SECRET_KEY, REVENUECAT_WEBHOOK_AUTH] }, async (req, res) => {
  if (req.method !== 'POST') {
    res.status(405).send('Method Not Allowed');
    return;
  }
  if (req.get('Authorization') !== REVENUECAT_WEBHOOK_AUTH.value()) {
    res.status(401).send('Unauthorized');
    return;
  }

  const event = req.body?.event ?? {};
  const ids = new Set<string>(
    [event.app_user_id, event.original_app_user_id, ...(event.aliases ?? []), ...(event.transferred_from ?? []), ...(event.transferred_to ?? [])]
      .filter((id): id is string => typeof id === 'string' && id.length > 0 && !id.startsWith('$RCAnonymousID'))
  );

  try {
    for (const id of ids) {
      if ((await db.doc(`users/${id}`).get()).exists) await synchroniserDepuisRevenueCat(id);
    }
    res.status(200).send('ok');
  } catch (e) {
    logger.error('revenuecatWebhook', { type: event.type, erreur: String(e) });
    res.status(500).send('error'); // RevenueCat réessaiera
  }
});
