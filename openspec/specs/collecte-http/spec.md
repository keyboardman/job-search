# collecte-http Specification

## Purpose

Collecter sans modèle les sites aujourd’hui parcourus à la main, pour que la veille ne dépense plus de tokens à naviguer ni à rédiger les offres.

## Requirements

### Requirement: Collecte sans modèle
Au run quotidien de 13:00, le système MUST interroger Welcome to the Jungle, France Travail, Hellowork, ProfilCulture et JobCulture par HTTP ou API, sans appel à un modèle de langage. Les offres hors fenêtre de fraîcheur de 24 heures MUST être écartées avant export.

#### Scenario: Run de 13:00
- **WHEN** `npm run veille` s’exécute
- **THEN** les cinq sites sont interrogés par le script et les offres de plus de 24 heures sont absentes du résultat

### Requirement: Échec sans repli modèle
Si une de ces sources échoue, expire ou ne renvoie pas de données exploitables, le système MUST la noter illisible (ou équivalent) et MUST NOT demander au modèle de la parcourir.

#### Scenario: Site en timeout
- **WHEN** Hellowork ne répond pas dans le délai du collecteur
- **THEN** son statut est illisible et aucune offre n’est inventée pour ce site

### Requirement: LinkedIn via alertes e-mail
L’agent MUST récupérer via le MCP Gmail uniquement les alertes emploi LinkedIn graphiste ou directeur·rice artistique des 24 dernières heures, et les enregistrer brutes, sans les résumer. Le script MUST en extraire les offres (intitulé, société si présente, lien, date du message), sans ouvrir LinkedIn, puis appliquer les filtres métier. Les recommandations de profil et les alertes d’autres métiers MUST être ignorées. Une offre déjà identifiée comme LinkedIn dans une autre API MUST rester rattachée à cette source. S’il n’y a aucune alerte graphiste ou DA, le statut MUST l’indiquer et le système MUST NOT inventer d’offre.

#### Scenario: Alerte graphiste reçue
- **WHEN** le fichier d’alertes contient un message d’alerte emploi graphiste ou DA des dernières 24 h avec un lien d’offre qui passe les filtres
- **THEN** l’offre entre dans la fusion avec la source LinkedIn Emplois

#### Scenario: Alerte développeur
- **WHEN** un message LinkedIn concerne un poste de développeur ou une recommandation de profil
- **THEN** aucune de ses offres n’est envoyée à Notion

#### Scenario: Aucune alerte
- **WHEN** le MCP Gmail ne renvoie aucune alerte graphiste ou DA dans les 24 h
- **THEN** LinkedIn Emplois figure avec un compte à zéro et une remarque d’absence d’alerte
