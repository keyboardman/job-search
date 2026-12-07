# Spec Delta

## MODIFIED Requirements

### Requirement: Sources obligatoires
Au run quotidien de 13:00, le système MUST consulter : Welcome to the Jungle, Indeed, France Travail, Hellowork, Apec, ProfilCulture, JobCulture, et les alertes e-mail LinkedIn Emplois, sur les 24 dernières heures. LinkedIn MUST NOT être ouvert dans un navigateur ni par le modèle. Le système MUST NOT inventer une offre, une date ou un détail. Si une info manque, le système MUST écrire « non précisé ».

#### Scenario: Source illisible
- **WHEN** une source HTTP échoue ou expire
- **THEN** la source est notée comme illisible et aucune offre n’est inventée pour la remplacer

#### Scenario: Source lente
- **WHEN** une source dépasse son délai
- **THEN** le système la note illisible et poursuit les autres sources, sans revenir la parcourir avec un modèle
