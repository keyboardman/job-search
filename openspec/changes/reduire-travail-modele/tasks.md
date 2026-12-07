# Tasks

## 1. Collecteurs HTTP

- [x] 1.1 Ajouter `src/sites/` avec un collecteur par site (WTTJ, France Travail, Hellowork, ProfilCulture, JobCulture) : requête bornée dans le temps, mapping vers `JobOffer`, fenêtre 24 h, statut `illisible` sans offre inventée. Vérifier par un test unitaire par site sur fixture (HTML ou JSON) : offre dans les 24 h retenue, offre plus vieille écartée, réponse vide → statut illisible.
- [x] 1.2 Ajouter un parseur `data/linkedin-alerts.json` (corps bruts déposés par le MCP Gmail) : liens d’offres des dernières 24 h, statut « aucune alerte » si la liste est vide, « illisible » si le fichier est absent ou inexploitable. Vérifier avec une fixture HTML d’alerte (lien retenu, message hors fenêtre écarté) sans appel réseau.
- [x] 1.3 Brancher les collecteurs HTTP, LinkedIn, Indeed et Apec dans `collectAndFilter` (et le dry-run) via `Promise.allSettled`. Retirer `loadAgentOffers` du flux. Vérifier `npm test` : fusion sur 24 h, LinkedIn issu de la fixture mail.

## 2. Prompt et sortie email

- [x] 2.1 Réécrire `prompts/veille-emploi-graphiste-da.md` : à 13:00, déposer les alertes LinkedIn brutes via le MCP Gmail, lancer `npm run veille`, envoyer le bloc imprimé. Vérifier que le fichier ne cite plus les six sites à ouvrir ni les créneaux 04:00 / 12:00 / 20:00.
- [x] 2.2 Dans `src/run.ts`, ne plus charger le prompt pour l’afficher ; imprimer `EMAIL_TO`, `EMAIL_SUBJECT`, `EMAIL_BODY`. Aligner `src/schedule.ts`, `README.md`, `config/schedule.md` et `docs/email-send.md` sur un seul run à 13:00 Europe/Paris, fenêtre 24 h, RapidAPI incluse. Vérifier `npm run veille:dry` : le bloc email est présent et le log ne mentionne plus un parcours modèle des sites.

## 3. Intégration

- [x] 3.1 Lancer `npm test` et `npm run veille:dry` et confirmer zéro échec, avec LinkedIn alimenté par la fixture d’alerte (ou « aucune alerte » si la fixture du dry-run est vide).
