# Bilan final – Examen Bloc 3

## Architecture

- Backend : Node.js 22.21.0, Express 4.22.3, MySQL 8, mysql2 3.26.0, bcrypt 6.0.0.
- Frontend : React 18.3.1, React Router 7.18.7, Vite 5.4.21.
- Authentification : JWT dans un cookie HTTP-only.
- Base de données : tables `utilisateurs`, `livres` et `emprunts`.
- Branche de travail : `dev`. Aucun commit ni push réalisé.

## Fonctionnalités validées

- Consultation du catalogue et affichage des images.
- Connexion, inscription et déconnexion.
- Redirection selon le rôle : utilisateur vers le catalogue, administrateur vers le tableau de bord.
- Ajout, modification et suppression des livres par un administrateur.
- Emprunt d’un livre disponible par un utilisateur authentifié.
- Date de retour obligatoire, non dépassée et limitée à 30 jours.
- Historique personnel, retour du livre et date de retour effective.
- Remise à disposition du livre après retour.
- Détection des retards dans l’espace personnel.
- Conservation de l’historique et refus de suppression d’un livre lié à un emprunt.

## Corrections principales

- Protection des routes et vérification des rôles.
- Validation serveur des utilisateurs, livres, ISBN, identifiants et dates.
- Statut du livre géré par le serveur lors des emprunts et retours.
- Transactions SQL avec verrouillage du livre puis de l’emprunt.
- Rollback et libération des connexions en cas d’erreur.
- Erreurs API centralisées sans détails SQL sensibles.
- Statistiques accessibles uniquement aux administrateurs.
- En-têtes HTTP de sécurité, contrôle d’origine et limitation des tentatives d’authentification.
- Dépendances et secrets externalisés dans `.env`.
- Suppression des fichiers Vite non utilisés : `client/src/App.css`, `client/src/assets/react.svg` et `client/public/vite.svg`.

## Base de données

La migration est `config/migrations/001_create_emprunts.sql`.

La table `emprunts` contient une clé primaire `id_emprunt`, deux clés étrangères vers `utilisateurs` et `livres`, des index sur l’utilisateur et le livre, ainsi que `ON DELETE RESTRICT`. Aucune suppression en cascade n’est utilisée.

Les emprunts actifs sont identifiés par `date_retour_effective IS NULL`. Les transactions et `SELECT ... FOR UPDATE` empêchent deux emprunts actifs simultanés pour un même livre.

## Routes API principales

- `POST /api/users/register`
- `POST /api/users/login`
- `POST /api/logout`
- `GET /api/session`
- `GET /api/books`
- `GET /api/books/:id`
- `POST /api/books` – administrateur
- `PUT /api/books/:id` – administrateur
- `DELETE /api/books/:id` – administrateur
- `POST /api/loans`
- `GET /api/loans/me`
- `PATCH /api/loans/:id/return`
- `GET /api/statistics` – administrateur

## Résultats réels des vérifications

- `npm test` : 2 tests réussis, 0 échec, 0 ignoré.
- Tests : `authentification, permissions et gestion administrateur des livres` et `emprunt, historique et retour respectent les règles métier`.
- Syntaxe backend avec `node --check` : OK.
- ESLint frontend : OK, aucune erreur ni avertissement.
- Build Vite : OK, 56 modules transformés.
- `npm audit --omit=dev` backend : 0 vulnérabilité. L’audit complet ne signale que 2 vulnérabilités modérées dans l’outil de développement Nodemon.
- `npm audit --omit=dev` frontend : 0 vulnérabilité.
- `git diff --check` : OK.
- Vérification API non destructive : utilisateur refusé pour les statistiques (403), administrateur accepté (200), route inconnue (404), origine externe refusée (403), en-têtes de sécurité présents.
- Vérification MySQL en lecture seule : les statuts des livres correspondent aux emprunts actifs observés.

## Limites restantes

- Les tests de concurrence avancés ne sont pas couverts par un scénario dédié.
- Une contrainte SQL `UNIQUE` sur l’email reste recommandée après vérification des doublons existants.
- Un jeton CSRF dédié reste recommandé pour une exposition publique exigeante.
- HTTPS et un coffre de secrets sont nécessaires en production.
- Les captures d’écran et l’archive ZIP seront préparées manuellement.

## Conclusion

Le projet est prêt pour la livraison de l’examen sur la base des vérifications exécutées ci-dessus. Les limites restantes sont des renforcements de production ou des éléments de soutenance, et non des blocages fonctionnels identifiés.
