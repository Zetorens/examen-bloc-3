# Audit sécurité et qualité

## Corrections réalisées

- Secret JWT et identifiants MySQL externalisés dans `.env`.
- Authentification JWT centralisée, cookie `httpOnly`, `SameSite=Lax` et `secure` en production.
- Contrôle du rôle administrateur pour les opérations de gestion des livres et les statistiques.
- Requêtes SQL paramétrées avec pool MySQL.
- Validation serveur des utilisateurs, livres, ISBN et emprunts.
- Transactions et verrous SQL pour éviter les doubles emprunts.
- Gestion d’erreurs centralisée sans exposition des détails SQL.
- En-têtes HTTP de sécurité : `nosniff`, `DENY`, `no-referrer` et `Permissions-Policy`.
- Contrôle de l’origine sur les requêtes qui modifient les données.
- Limitation des tentatives de connexion et d’inscription.
- Secret JWT d’au moins 32 caractères imposé en production.
- Route API inconnue renvoyée en 404.

## Vérification OWASP

| Risque | Vérification |
| --- | --- |
| Contrôle d’accès | Routes d’administration protégées par authentification et rôle. |
| Cryptographie | Mots de passe hachés avec bcrypt et secret JWT hors du code. |
| Injection | Requêtes SQL paramétrées. |
| Conception non sécurisée | Validation serveur et verrouillage transactionnel des emprunts. |
| Mauvaise configuration | CORS configuré par environnement et en-têtes HTTP de sécurité. |
| Authentification | Messages génériques, cookie protégé et limitation des tentatives. |
| Journalisation | Erreurs traitées par un middleware centralisé sans détails sensibles dans la réponse. |

## Code mort retiré

- `client/src/App.css`
- `client/src/assets/react.svg`
- `client/public/vite.svg`

Ces fichiers Vite par défaut n’étaient référencés par aucun import ni aucune page.

## Points restant à traiter en production

- Ajouter une contrainte SQL `UNIQUE` sur l’email après vérification des doublons existants.
- Ajouter un jeton CSRF dédié pour une exposition publique plus exigeante.
- Utiliser HTTPS et un coffre de secrets en production.
- Compléter les tests de concurrence avancés.
- Exécuter régulièrement `npm audit` et mettre à jour les dépendances.
