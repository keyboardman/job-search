# Proposal

## Why

Trois runs par jour demandent au modèle Cursor de lire un long prompt, d’ouvrir six sites et de rédiger chaque offre. C’est le poste principal de tokens, alors que le pipeline Node fusionne, filtre, déduplique, synchronise Notion et produit déjà le résumé et le corps d’email.

## What Changes

- **BREAKING** : une seule veille par jour, à **13:00 Europe/Paris**, via `npm run veille`. Les créneaux 04:00, 12:00 et 20:00 et la commande `veille:agent` sortent du planning.
- **BREAKING** : fenêtre de fraîcheur **24 h** pour toutes les sources (HTTP, Indeed, Apec). Une fenêtre de 8 h raterait tout ce qui paraît entre deux jours.
- Le modèle ne parcourt plus les sites. La collecte passe dans le script (HTTP / API, sans LLM), RapidAPI comprise à chaque run de 13 h.
- Le prompt se réduit à : déposer les alertes LinkedIn via le MCP Gmail, lancer `npm run veille`, puis envoyer tel quel l’email déjà imprimé.
- **BREAKING** : LinkedIn Emplois n’est plus ouvert dans un navigateur. L’agent récupère les alertes déjà créées via le MCP Gmail configuré, les dépose brutes, et le script en extrait les offres (fenêtre 24 h). Sans alerte, la source est notée « aucune alerte ».
- Les filtres métier et la sync Notion restent inchangés.

## Capabilities

### New Capabilities

- `collecte-http`: collecte déterministe (sans modèle) de Welcome to the Jungle, France Travail, Hellowork, ProfilCulture, JobCulture, et des alertes e-mail LinkedIn, avec statut de source en cas d’échec.

### Modified Capabilities

- `agent-runtime`: un run par jour à 13:00 ; le modèle exécute `npm run veille` et envoie le mail pré-rédigé.
- `veille-offres`: les offres des cinq sites viennent du collecteur HTTP, LinkedIn des alertes e-mail. Plus de `data/offres-agent.json` produit par le modèle.

## Impact

- `prompts/veille-emploi-graphiste-da.md` (raccourci), `src/pipeline.ts`, `src/run.ts`, nouveaux clients sous `src/`, `src/sources.ts`, `README.md`, `config/schedule.md`.
- `data/offres-agent.json` n’est plus la voie normale de collecte (fichier ignoré ou retiré du flux).
- Hypothèse : pas d’envoi SMTP ni de second jeton Gmail. Lecture des alertes et envoi du mail passent par le MCP Gmail déjà authentifié dans Cursor. Le script ne fait qu’analyser le fichier déposé.
- Un site sans endpoint public fiable est noté « illisible » plutôt que renvoyé au modèle.
