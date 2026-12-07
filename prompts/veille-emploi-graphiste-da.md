# Veille d'offres — une fois par jour à 13:00 Europe/Paris

Tout le contenu produit est en français. Fenêtre : 24 heures. Postes : graphiste et directeur·rice artistique uniquement.

## Sources

Le script les interroge. Ne pas ouvrir ces sites dans un navigateur.

- Welcome to the Jungle
- France Travail
- Hellowork
- ProfilCulture
- JobCulture
- Indeed et Apec (RapidAPI, dans `npm run veille`)
- LinkedIn Emplois : alertes e-mail seulement (pas le site)

## À faire

1. Via le MCP Gmail, chercher les messages `from:jobalerts-noreply@linkedin.com` des dernières 24 h dont l’alerte est **graphiste** ou **directeur·rice artistique**. Ignorer les recommandations de profil et les autres métiers.
2. Écrire les messages bruts (date, sujet, corps) dans `data/linkedin-alerts.json`, sans les résumer :

```json
{ "messages": [{ "date": "AAAA-MM-JJTHH:MM:SSZ", "subject": "", "body": "" }] }
```

S’il n’y a aucune alerte, écrire `{ "messages": [] }`.
3. Lancer `npm run veille` (les cinq sites, Indeed, Apec, et le fichier LinkedIn).
4. Envoyer l’email Gmail avec exactement les lignes `EMAIL_TO`, `EMAIL_SUBJECT` et `EMAIL_BODY` imprimées par le script. Ne pas reformuler. Pas de pièce jointe.

Ne pas rédiger les annonces.
