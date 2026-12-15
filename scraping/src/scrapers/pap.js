const puppeteer = require('puppeteer');

const VILLES_CODES = {
  'Paris': 'paris-75',
  'Lyon': 'lyon-69',
  'Marseille': 'marseille-13',
  'Toulouse': 'toulouse-31',
  'Bordeaux': 'bordeaux-33',
  'Lille': 'lille-59',
  'Nantes': 'nantes-44',
  'Montpellier': 'montpellier-34',
  'Strasbourg': 'strasbourg-67',
  'Rennes': 'rennes-35',
};

async function scrapePAP({ ville = 'Paris', budget_max = 1200 } = {}) {
  // Match by capitalized key or case-insensitive
  const villeKey = Object.keys(VILLES_CODES).find(k => k.toLowerCase() === ville.toLowerCase()) || ville;
  const villeCode = VILLES_CODES[villeKey] || ville.toLowerCase().replace(/\s+/g, '-');
  const url = `https://www.pap.fr/annonce/locations-appartement-${villeCode}-g439`;

  console.log(`[PAP] Scraping ${ville} → ${url}`);

  const browser = await puppeteer.launch({
    headless: 'new',
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-blink-features=AutomationControlled'],
  });

  const page = await browser.newPage();
  await page.setUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
  await page.setExtraHTTPHeaders({ 'Accept-Language': 'fr-FR,fr;q=0.9' });

  try {
    await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });
    await new Promise(r => setTimeout(r, 2000));

    const title = await page.title();
    if (title.toLowerCase().includes('captcha') || title.toLowerCase().includes('robot')) {
      console.log('[PAP] Bloqué par anti-bot');
      await browser.close();
      return { success: false, reason: 'blocked', annonces: [] };
    }

    const annonces = await page.evaluate(() => {
      const selectors = [
        '.search-list-item-alt',
        '[class*="item-list"]',
        '[class*="search-result"]',
        'article',
      ];

      let cards = [];
      for (const sel of selectors) {
        cards = Array.from(document.querySelectorAll(sel));
        if (cards.length > 2) break;
      }

      return cards.slice(0, 20).map(card => {
        const getText = (selectors) => {
          for (const s of selectors) {
            const el = card.querySelector(s);
            if (el?.textContent?.trim()) return el.textContent.trim();
          }
          return '';
        };

        const lienEl = card.querySelector('a[href*="/annonce/"]') || card.querySelector('a');
        const lien = lienEl ? (lienEl.href.startsWith('http') ? lienEl.href : 'https://www.pap.fr' + lienEl.getAttribute('href')) : '';

        const prixText = getText(['[class*="price"]', '[class*="prix"]', '.price', 'strong']);
        const prix = parseInt(prixText.replace(/[^0-9]/g, '')) || 0;

        const surfaceText = getText(['[class*="surface"]', '[class*="size"]', '[class*="area"]']);
        const surface = parseInt(surfaceText.replace(/[^0-9]/g, '')) || 0;

        const photos = Array.from(card.querySelectorAll('img[src]'))
          .map(img => img.src)
          .filter(src => src && !src.includes('data:') && src.includes('http'));

        return {
          titre: getText(['h2', 'h3', '[class*="title"]', '[class*="titre"]']),
          prix,
          surface,
          ville: document.querySelector('[class*="city"]')?.textContent?.trim() || '',
          description: getText(['[class*="description"]', 'p']).slice(0, 300),
          lien,
          photos: photos.slice(0, 3),
        };
      }).filter(a => a.lien && (a.prix > 0 || a.titre));
    });

    console.log(`[PAP] ${annonces.length} annonces trouvées pour ${ville}`);
    await browser.close();
    return { success: true, annonces, count: annonces.length };

  } catch (err) {
    console.error('[PAP] Erreur:', err.message);
    try { await browser.close(); } catch {}
    return { success: false, reason: err.message, annonces: [] };
  }
}

if (require.main === module) {
  scrapePAP({ ville: 'Paris', budget_max: 1200 })
    .then(result => {
      console.log('\n=== RÉSULTAT FINAL ===');
      console.log(`Succès: ${result.success} | ${result.count ?? 0} annonces`);
      if (result.annonces?.length) {
        console.log('\nExemples:');
        result.annonces.slice(0, 3).forEach((a, i) => console.log(`\n[${i+1}]`, JSON.stringify(a, null, 2)));
      }
    })
    .catch(console.error);
}

module.exports = { scrapePAP };
