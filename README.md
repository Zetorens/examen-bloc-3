# Bibliotheque XYZ - Examen Bloc 3

## Prerequis

- Node.js 22 ou version compatible
- npm
- MySQL 8

## Installation

```shell
npm install
cd client
npm install
cd ..
```

Copier `.env.example` vers `.env`, puis renseigner les identifiants MySQL et un secret JWT long et aleatoire. Le fichier `.env` ne doit jamais etre commit.

## Base de donnees

Importer le schema initial :

```shell
mysql -u root -p < ./config/library.sql
```

Puis appliquer la migration des emprunts :

```shell
mysql -u root -p < ./config/migrations/001_create_emprunts.sql
```

La migration cree la table `emprunts` avec des cles etrangeres en `ON DELETE RESTRICT` afin de conserver l'historique.

## Demarrage

Terminal 1 :

```shell
npm run dev
```

Terminal 2 :

```shell
cd client
npm run dev
```

Application : `http://localhost:5173` ou l'URL affichee par Vite.

## Tests et controles

Depuis la racine :

```shell
npm test
node --check app.js
node --check server.js
node --check middleware/auth.js
node --check router/books.js
node --check router/users.js
node --check router/loans.js
npm audit --omit=dev
```

Depuis `client` :

```shell
npm run lint
npm run build
npm audit --omit=dev
```

## Comptes de demonstration

Administrateur :

```text
john@smith.com
azerty
```

Utilisateur :

```text
marc@lord.com
azerty
```

Ces comptes sont fournis uniquement pour les tests locaux. En production, utiliser des mots de passe personnels et un secret JWT aleatoire.

## Fonctionnalites

- Consultation du catalogue et des details des livres.
- Ajout, modification et suppression des livres par un administrateur.
- Emprunt d'un livre disponible par un utilisateur authentifie.
- Date de retour limitee a 30 jours.
- Retour, historique personnel et detection des retards.
- Protection des routes, validation serveur, transactions SQL et gestion centralisee des erreurs.
