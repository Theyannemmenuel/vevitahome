const { db } = require('./firebase-admin');

async function saveAnnonces(annonces, villeDefault = '') {
  if (!annonces || !annonces.length) return 0;

  let batch = db.batch();
  let count = 0;

  for (const annonce of annonces) {
    const id = 'pap_' + Buffer.from(annonce.lien).toString('base64').slice(0, 20).replace(/[^a-z0-9]/gi, '');
    const ref = db.collection('annonces').doc(id);

    batch.set(ref, {
      id,
      source: 'pap',
      titre: annonce.titre || 'Annonce PAP',
      ville: annonce.ville || villeDefault,
      prix: annonce.prix || 0,
      surface: annonce.surface || 0,
      type: detectType(annonce.titre),
      meuble: /meublé|meuble/i.test(annonce.titre + ' ' + annonce.description),
      description: annonce.description || '',
      photos: annonce.photos || [],
      contact: { type: 'form', url: annonce.lien },
      scraped_at: new Date(),
      actif: true,
    }, { merge: true });

    count++;
    if (count % 450 === 0) {
      // Un batch déjà commité ne peut pas être réutilisé : on en ouvre un nouveau.
      await batch.commit();
      batch = db.batch();
    }
  }

  if (count % 450 !== 0) await batch.commit();
  return count;
}

function detectType(titre = '') {
  const t = titre.toLowerCase();
  if (/studio|studette/.test(t)) return 'studio';
  if (/\bt2\b|f2|2\s*pi[eè]ces?/.test(t)) return 'T2';
  if (/\bt3\b|f3|3\s*pi[eè]ces?/.test(t)) return 'T3+';
  if (/\bt1\b|f1|1\s*pi[eè]ce/.test(t)) return 'T1';
  return 'studio';
}

module.exports = { saveAnnonces };
