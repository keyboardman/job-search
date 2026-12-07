# Agent veille emploi graphiste / DA

Veille d’offres graphiste et directeur·rice artistique en France — **une fois par jour à 13:00** Europe/Paris, fenêtre **24 h**.

## Qui fait quoi

| Sources | Qui |
|---------|-----|
| Welcome to the Jungle, France Travail, Hellowork, ProfilCulture, JobCulture | Script HTTP dans `npm run veille` |
| LinkedIn Emplois | Alertes Gmail graphiste / DA déposées par l’agent, parsées par le script |
| Indeed | JSearch RapidAPI |
| Apec | APEC API by API.SH |

## Prérequis

- Node.js 20+
- Clé **RapidAPI** (`RAPIDAPI_KEY` dans `.env`) avec abonnements :
  - [JSearch](https://rapidapi.com/letscrape-6bRBa3QguO5/api/jsearch)
  - [APEC API by API.SH](https://rapidapi.com/CaesarRodman/api/apec-api-by-api-sh)
- **Notion** : `NOTION_TOKEN` (secret d’intégration) + `config/notion.json` — voir `docs/notion-sync.md`
- MCP **Gmail** (Cursor) pour l’email highlights (sans pièce jointe)
- Fuseau **Europe/Paris**, run à 13:00

## Fichiers clés

| Chemin | Rôle |
|--------|------|
| `prompts/veille-emploi-graphiste-da.md` | Brief de l’agent Cursor |
| `data/linkedin-alerts.json` | Alertes LinkedIn brutes déposées par l’agent |
| `data/offres-veille.json` | Mémoire du dernier run |
| `config/notion.json` | Id / URL de la base Notion |
| `config/schedule.md` | Automation toutes les 8 h Europe/Paris |
| `src/mail.ts` | Destinataires email |
| `docs/notion-sync.md` | Sync Notion |
| `docs/email-send.md` | Envoi Gmail via MCP |

## Installation

```bash
cp .env.example .env
# renseigner RAPIDAPI_KEY et NOTION_TOKEN
npm install
```

## Lancer une veille

1. (Agent) Déposer les alertes LinkedIn graphiste / DA dans `data/linkedin-alerts.json`.
2. Collecte + sync Notion :

```bash
npm run veille          # 13:00 — HTTP + LinkedIn + JSearch + Apec → Notion → email
npm run veille:dry      # fixtures (+ tentative sync Notion)
npm run jsearch:verify  # test API Indeed
npm run apec:verify     # test APEC API by API.SH
npm test
```

Destination : base Notion (`docs/notion-sync.md`) — email : `docs/email-send.md`.

## Planning

Tous les jours à **13:00 Europe/Paris** : `npm run veille`, fenêtre 24 h, RapidAPI incluse.
