# Design

## Context

`collectAndFilter` fusionne `data/offres-agent.json` (rempli par le modèle) avec JSearch/Apec. `prompts/veille-emploi-graphiste-da.md` ordonne au modèle d’ouvrir six sites et de rédiger chaque offre. `src/run.ts` imprime déjà le résumé et le corps Gmail. Les filtres (`passesFilters`), la dédup et la sync Notion existent.

## Goals / Non-Goals

**Goals:**

- Cinq collecteurs HTTP appelés par le script au run de 13:00, fenêtre 24 h, timeout court, statut illisible sans second essai navigateur.
- Prompt réduit au lancement de `npm run veille` puis à l’envoi du bloc email imprimé.
- LinkedIn lu depuis les alertes Gmail déjà en place, via le MCP Gmail de l’agent, parsé par le script, fenêtre 24 h.

**Non-Goals:**

- SMTP à la place du MCP Gmail.
- OAuth France Travail ou navigation LinkedIn.
- Changer les filtres métier ou Notion.
- Garder des runs à 04:00, 12:00 ou 20:00.

## Decisions

1. **Un module par site** sous `src/sites/` (`welcome-to-the-jungle`, `france-travail`, `hellowork`, `profilculture`, `jobculture`). Chacun expose `collect(): Promise<{ offers: JobOffer[]; status: SourceStatus }>`. `pipeline.ts` les appelle en parallèle avec `Promise.allSettled`, puis `dedupeOffers` + `passesFilters` comme aujourd’hui. Alternative écartée : un seul scrape générique, trop fragile pour cinq HTML différents.

2. **Endpoint public d’abord, HTML ensuite.** À l’implémentation, préférer une recherche JSON déjà exposée par le site (sans clé). Sinon parser la page de résultats (titre, société, lieu, date, URL). Pas de navigateur headless : un timeout (ordre de 15 s) ou un HTML inexploitable → `remark` commençant par `illisible`. Alternative écartée : renvoyer le site au modèle, ce qui annule le gain de tokens.

3. **`offres-agent.json` sort du flux.** `loadAgentOffers` n’est plus appelé par `collectAndFilter` ni par le dry-run. Le fichier peut rester sur disque sans être lu. Les tests qui en dépendent passent par des fixtures des nouveaux collecteurs.

4. **Prompt court et sortie bornée.** Le prompt ne décrit plus les règles métier (elles restent dans le code et les specs). `run.ts` cesse de charger le prompt pour l’afficher. Il imprime un bloc délimité `EMAIL_TO` / `EMAIL_SUBJECT` / `EMAIL_BODY` que le modèle copie dans `send_message`. Avant la commande, le modèle appelle le MCP Gmail déjà configuré et écrit les corps bruts dans `data/linkedin-alerts.json`, sans rédiger les offres.

5. **Un run à 13:00.** `config/schedule.md` et le code de planning (`src/schedule.ts`) ne décrivent plus que 13:00 Europe/Paris. La commande planifiée est `npm run veille` : HTTP + alertes LinkedIn + JSearch + Apec, tous filtrés sur 24 h. `npm run veille:agent` n’est plus au planning.

6. **LinkedIn = alertes via le MCP Gmail, pas le site.** Le MCP Gmail est déjà authentifié pour l’agent Cursor ; `npm run veille` ne peut pas l’appeler, parce que ce n’est pas une librairie du dépôt. L’agent ne garde que les alertes `jobalerts-noreply@linkedin.com` graphiste ou directeur·rice artistique des dernières 24 h, et les enregistre telles quelles dans `data/linkedin-alerts.json`. Il ignore les recommandations de profil (`jobs-noreply`) et les alertes d’autres métiers. Le script en extrait les liens `linkedin.com/jobs` et les libellés, puis applique `passesFilters`. Aucune alerte → statut « aucune alerte ». Fichier absent ou illisible → « illisible ». Pas de second jeton Gmail, pas d’ouverture du site. Les offres LinkedIn déjà présentes via un autre éditeur restent dédupliquées.

## Risks / Trade-offs

- [HTML des sites change ou anti-bot] → statut illisible, fixtures figées en test, pas de repli modèle. Moins d’offres certains jours, beaucoup moins de tokens à chaque run.
- [Dates de publication absentes ou imprécises] → champ `non précisé` et rejet hors fenêtre 24 h si la date n’est pas dans la fenêtre (mieux rater qu’inventer).
- [Alerte LinkedIn au format imprévu] → fixture HTML réelle anonymisée, parseur ajusté ; en échec, statut illisible, pas de repli navigateur. Une offre LinkedIn déjà dans JSearch/Apec garde sa source via `mapPublisherToSource`.

## Migration Plan

1. Ajouter les collecteurs et les brancher avant de retirer la lecture de `offres-agent.json`.
2. Raccourcir le prompt et le planning (`config/schedule.md`, README) dans le même changement.
3. Retour arrière : restaurer l’appel `loadAgentOffers` et l’ancien prompt.

## Open Questions

Aucune qui change le comportement spécifié. Le choix JSON vs HTML de chaque site se tranche à l’implémentation, au premier échantillon réel, sans revenir au modèle si l’échantillon est vide ou bloqué.
