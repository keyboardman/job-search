# agent-runtime Specification

## Purpose

Définit le runtime de l’agent : fichier prompt versionné, planification toutes les 8 h (04:00 / 12:00 / 20:00), collecte via JSearch à 04:00 uniquement (sans scraping direct des sites bloquants), et résumé de fin de run.

## Requirements

### Requirement: Fichier prompt versionné
Le dépôt MUST contenir un fichier dédié stockant le prompt opérationnel de la veille. Ce prompt MUST limiter le modèle à déposer les alertes LinkedIn via le MCP Gmail, lancer `npm run veille`, et envoyer l’email déjà produit par le script. Il MUST NOT lui demander de naviguer sur les sites d’offres ni de rédiger les annonces.

#### Scenario: Prompt présent au démarrage
- **WHEN** le run modèle démarre
- **THEN** il charge le prompt court, dépose les alertes LinkedIn brutes, puis exécute `npm run veille`, sans ouvrir les sites d’offres

### Requirement: Planification toutes les 8 h
Le système MUST se déclencher une fois par jour à 13:00 Europe/Paris, et MUST NOT se déclencher à 04:00, 12:00 ou 20:00.

#### Scenario: Déclenchement 13:00
- **WHEN** il est 13:00 Europe/Paris
- **THEN** `npm run veille` est lancé (collecteurs HTTP + RapidAPI, fenêtre 24 h), sans parcours des sites par le modèle

#### Scenario: Hors 13:00
- **WHEN** il est 04:00, 12:00 ou 20:00 Europe/Paris
- **THEN** aucune veille planifiée ne démarre

### Requirement: Collecte hybride Cursor + JSearch
Le script du run de 13:00 MUST collecter Welcome to the Jungle, France Travail, Hellowork, ProfilCulture et JobCulture (fenêtre **24 h**), sans fichier d’offres rédigé par le modèle. LinkedIn Emplois MUST être alimenté par les alertes e-mail, sans parcours par le modèle. Le même run MUST collecter Indeed via JSearch (`country=fr`, `date_posted=today` ou équivalent, fenêtre **24 h**) et Apec via APEC API by API.SH sur RapidAPI (fenêtre **24 h**). Le run MUST fusionner les jeux d’offres avant export.

#### Scenario: Collecte Indeed via JSearch
- **WHEN** `npm run veille` s’exécute
- **THEN** les appels ciblent Indeed avec `country=fr` et un filtre de date récente (~24 h)

#### Scenario: Sources ex-modèle via le script
- **WHEN** `npm run veille` s’exécute
- **THEN** les cinq sites sont collectés par le script sur 24 h et fusionnés sans `offres-agent.json`

#### Scenario: Apec via APEC API by API.SH
- **WHEN** `npm run veille` s’exécute avec une clé RapidAPI valide abonnée à APEC API by API.SH
- **THEN** le système interroge `/apec/v1/search` (fenêtre 24 h) et fusionne les offres retenues

#### Scenario: Run quotidien complet
- **WHEN** le run de 13:00 s’exécute
- **THEN** Indeed, Apec et les cinq sites HTTP sont interrogés dans la même commande

### Requirement: Envoi email sans rédaction
Après le script, le seul travail du modèle MUST être d’envoyer via Gmail le sujet et le corps déjà imprimés, sans les reformuler et sans pièce jointe.

#### Scenario: Mail pré-rédigé
- **WHEN** le script a imprimé le sujet et le corps
- **THEN** le message envoyé reprend ces textes tels quels

### Requirement: Résumé de fin de run
En fin de run, le système MUST résumer en français le nombre d’offres retenues, les 2–3 nouveautés les plus intéressantes, le lien vers le fichier Drive, et la confirmation d’envoi email (destinataires). S’il n’y a aucune offre, le système MUST le dire et lister les sources consultées.

#### Scenario: Run avec offres
- **WHEN** au moins une offre est retenue
- **THEN** le résumé indique le total, jusqu’à trois nouveautés intéressantes, et le lien Drive

#### Scenario: Run sans offre
- **WHEN** aucune offre n’est retenue
- **THEN** le résumé indique l’absence d’offres et liste les sources consultées
