# Bank

Application de suivi de budget : transactions, catégories, groupes de dépenses partagés, projets d'épargne, import CSV et statistiques.

- **client/** : React 19 + Vite + Tailwind (déployé sur Vercel)
- **server/** : Express 5 + Prisma + PostgreSQL (déployé sur Render)

## Lancer en local

### Serveur

```bash
cd server
npm install
npx prisma generate
npx prisma migrate dev   # crée / met à jour la base locale
npm run dev
```

Variables d'environnement (`server/.env`) :

| Variable       | Rôle                                                   |
| -------------- | ------------------------------------------------------ |
| `DATABASE_URL` | URL de connexion PostgreSQL                            |
| `JWT_SECRET`   | Secret de signature des tokens (long et aléatoire)     |
| `ORIGIN`       | URL du client autorisée par CORS                       |
| `SERVER_URL`   | URL publique du serveur (utilisée par le ping régulier)|
| `PORT`         | Port d'écoute (3000 par défaut)                        |

### Client

```bash
cd client
npm install
npm run dev
```

Variable d'environnement (`client/.env`) : `VITE_API_URL` (par défaut `http://localhost:3000/api`).

## Tests

```bash
cd server
npm test
```

## Architecture du serveur

```
server/src/
  routes/        définition des routes et middlewares associés
  controllers/   logique des endpoints
  middleware/    auth (JWT), validation (zod), rate limiting
  validators/    schémas zod des entrées
  utils/         accès partagé (groupes/projets), catégorie par défaut, IBAN...
  config/db.js   client Prisma
```
