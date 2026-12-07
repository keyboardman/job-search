# Planning — une fois par jour à 13:00 Europe/Paris

Un run. Fenêtre **24 h** pour toutes les sources. RapidAPI (Indeed + Apec) est incluse.

## Automation Cursor

Cron `0 13 * * *`, fuseau Europe/Paris.

| Champ | Valeur |
|-------|--------|
| Nom | Veille emploi graphiste-DA |
| Déclencheur | Tous les jours à **13:00** Europe/Paris |
| Instructions | Suivre `prompts/veille-emploi-graphiste-da.md` : déposer les alertes LinkedIn graphiste/DA, `npm run veille`, envoyer le bloc email imprimé |
| Outils | MCP Gmail ; Notion API ; secrets `RAPIDAPI_KEY` et `NOTION_TOKEN` |

## Cron de secours

```cron
0 13 * * * cd /chemin/vers/job-search && TZ=Europe/Paris /usr/bin/npm run veille >> /tmp/veille-emploi.log 2>&1
```

Le cron ne dépose pas les alertes LinkedIn : ce dépôt se fait par l’agent avant la commande.

## Vérification

`npm run veille:dry` imprime `EMAIL_TO`, `EMAIL_SUBJECT` et `EMAIL_BODY`.
