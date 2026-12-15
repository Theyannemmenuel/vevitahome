require('dotenv').config();
const { scrapePAP } = require('./scrapers/pap');
const { saveAnnonces } = require('./store');

const VILLES = (process.env.VILLES || 'Paris,Lyon,Marseille').split(',');

async function run() {
  console.log('Vevita Home — Scraping service\n');
  let total = 0;

  for (const ville of VILLES) {
    console.log(`\n[Scraping] ${ville}...`);
    const result = await scrapePAP({ ville: ville.trim(), budget_max: parseInt(process.env.BUDGET_MAX || '1200') });

    if (!result.success || !result.annonces?.length) {
      console.log(`[Skip] ${ville}: ${result.reason || 'aucune annonce'}`);
      continue;
    }

    const saved = await saveAnnonces(result.annonces, ville.trim());
    console.log(`[OK] ${ville}: ${saved} annonces sauvegardées`);
    total += saved;

    // Délai anti-détection
    await new Promise(r => setTimeout(r, 2000 + Math.random() * 3000));
  }

  console.log(`\nTotal : ${total} annonces sauvegardées`);
}

run().catch(console.error);
