const admin = require('firebase-admin');
const path = require('path');

if (!admin.apps.length) {
  const serviceAccountPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH || path.join(__dirname, '../serviceAccount.json');

  try {
    const serviceAccount = require(serviceAccountPath);
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
      projectId: 'flatapp-student-2026',
    });
  } catch (e) {
    // Mode dev sans service account : utiliser les variables d'env
    admin.initializeApp({
      projectId: 'flatapp-student-2026',
    });
  }
}

const db = admin.firestore();
module.exports = { db, admin };
