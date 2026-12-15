# FlatApp — Service Scraping

Service Node.js de scraping d'annonces logement étudiant.

## Test de faisabilité

```bash
cd scraping
npm install
npm run test:pap
```

## Sources supportées
- V1 : PAP.fr
- V2 (si PAP bloqué) : Leboncoin, SeLoger

## Architecture
- Puppeteer pour le rendu JS
- Cheerio pour le parsing HTML
- Résultats stockés dans Firestore collection `annonces`
- Fréquence : toutes les 2h via Cloud Scheduler
