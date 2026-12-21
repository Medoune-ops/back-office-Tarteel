# Tarteel Back-Office API (Next.js App Router)

Ce dossier contient le **backend back-office reconstruit en Next.js** (route handlers uniquement ; pas de Server Actions : le contrat est une API JSON consommée par le front statique existant et par `api.js`).

## Démarrage

```bash
cp .env.example .env.local
# renseigner DATABASE_URL, JWT_ADMIN_ACCESS_SECRET, ADMIN_ACCESS_TOKEN_TTL
npm install
npm run prisma:generate
npm run dev   # http://localhost:4000
npm test
npm run build
```

Le serveur écoute sur le port **4000** pour rester compatible avec `api.js` du front (`http://localhost:4000` en dev).

## Architecture

```
src/app/backoffice/**/route.ts   Route handlers (contrat HTTP)
src/app/config/route.ts          GET /config (public, mobile)
src/lib/                         env, Prisma, JWT, bcrypt/hash refresh, errors, CORS, rate limit, push Expo
src/modules/admin-auth/          schémas Zod + service auth/team/activity
src/modules/admin-users/         users, grants, pending gifts, bulk grant (concurrence 10)
src/modules/admin-content/       sections/progression
src/modules/admin-monetisation/  KPIs + transactions
src/modules/admin-analytics/     séries + top streaks
src/modules/admin-support/       threads + réponse push
src/modules/admin-config/        AppConfig singleton (publique vs admin)
src/modules/admin-moderation/    reports + resolve + friends toggle
src/modules/admin-notifications/ broadcast + historique
prisma/schema.prisma             schéma complet (à aligner/partager avec le monolithe selon votre process de migration)
```

Chaîne : `route handler -> service -> Prisma`. Les validations Zod sont `.strict()` et centrées dans `*.schemas.ts`. Les erreurs passent par `withApi()` et sont sérialisées `{ error: { code, message, details? } }`.

## Contrat & décisions

- Chemins conservés : `/backoffice/*` et `/config`. Aucun préfixe `/api` ajouté (contrairement à un projet Next « classique ») pour ne pas casser `api.js`.
- Access token : HS256, `iss=tarteel`, `aud=tarteel-backoffice`, claims `{ sub, isOwner }`, TTL `ADMIN_ACCESS_TOKEN_TTL`.
- Refresh token : aléatoire serveur, hash SHA-256 en DB, lié à `deviceId`, rotation dans une transaction.
- Permissions : owner bypass ; `canEdit` implique `canView` (validé par Zod).
- Montants Prisma `Decimal` converts en `number` dans les réponses.
- Dates au format ISO via `.toISOString()`.

### Écarts / notes restantes

1. **`prisma/schema.prisma`** : remplacé par le schéma Fastify source (`/Users/UITS-Administrator/Tarteelback/prisma/schema.prisma`) — c’est la source de vérité.
2. **Rate limit** : global + login/refresh en mémoire (minimum demandé). Pour le multi-instance, brancher Redis (même logique que Fastify).
3. **Auth admin (comme Fastify)** : `authenticateAdmin` fait confiance aux claims JWT (pas de relecture DB) ; un admin désactivé garde un access token valide jusqu’à expiration, mais le refresh est bloqué.
4. **`GET /config` (public)** : auth mobile optionnelle vérifiée via `JWT_ACCESS_SECRET` (`iss=tarteel`, `aud=tarteel-app`, `ev !== false`) pour appliquer `friendsDisabledAt`/bêta ; un token invalide est ignoré (route publique).
5. **Push/broadcast** : best-effort, désactivation des tokens non récupérables, payload `kind=announcement|support_reply|admin_grant`.
6. **Architecture** : modules `route -> service (+schemas/lib)` ; pas de couche repository séparée partout (le contrat/les règles priment).
7. **Tests** : unitaires mockés Prisma (27 tests) — pas d’intégration DB réelle.

## Tests

`npm test` (Vitest) : auth/rotation/guards, grants (cap/ledger/sentinel/revoke paid no-op), support (lecture+marque lu / reply), config patch flat strict + `GET /config` public, moderation resolve. Pas de DB ni réseau requis.
