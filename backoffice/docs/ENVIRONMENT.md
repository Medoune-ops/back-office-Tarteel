# Environnement (dev / staging) — Backoffice Next.js

Ce document liste les variables nécessaires pour faire tourner `backoffice/` (API Next.js) en local et en staging.
**Aucune valeur secrète ne doit être commise dans Git.**

## Fichiers
- `backoffice/.env.example` : modèle (sans secrets).
- `backoffice/.env.local` : valeurs locales/staging sur ta machine (ignoré par Git).
- `backoffice/.env` : fichier local existant éventuel (ignoré par Git). Éviter de multiplier les fichiers ; préférer `.env.local`.

## Variables

### Obligatoires
| Variable | Dev local | Staging | Notes |
|---|---|---|---|
| `DATABASE_URL` | URL Postgres local (Docker) | URL Postgres staging managée | Confirmer explicitement que la cible est staging/test (jamais prod pour les tests). |
| `JWT_ADMIN_ACCESS_SECRET` | Secret local long/aléatoire | Secret staging long/aléatoire | **>= 32 chars**, différent du secret JWT mobile. À renouveler si exposé. |
| `ADMIN_ACCESS_TOKEN_TTL` | `15m` (ou valeur choisie) | `15m` (ou valeur choisie) | Durée du token d'accès admin. |

### Recommandées
| Variable | Dev local | Staging | Notes |
|---|---|---|---|
| `ADMIN_REFRESH_TOKEN_TTL_DAYS` | `14` | `14` (ou politique choisie) | Durée de vie du refresh token. |
| `CORS_ORIGINS` | `http://localhost:3000,http://localhost:5500,http://127.0.0.1:5500,null` | Domaines front backoffice staging exacts | Liste CSV explicite. `*` interdit en production. Le code accepte aussi `BACKOFFICE_CORS_ORIGINS` (alias). |
| `NODE_ENV` | `development` (ou non défini) | `production` | Active les contrôles stricts de prod dans `src/lib/env.ts`. |

### Obligatoire en production (rate limiting)
| Variable | Dev local | Staging/Production | Notes |
|---|---|---|---|
| `REDIS_URL` | Optionnel | **Obligatoire en production** (`NODE_ENV=production`) | URL Redis partagée (`redis://` ou `rediss://`) pour le rate limiting multi-instance. En dev, peut rester absent (fallback mémoire local). Ne jamais committer d’identifiants réels. |

### Optionnelles
| Variable | Quand la fournir | Notes |
|---|---|---|
| `JWT_ACCESS_SECRET` | Si `GET /config` doit valider un token mobile | Secret JWT mobile (staging). Ne pas mettre le secret admin. |
| `EXPO_PUSH_URL` | Notifications push Expo | Laisser vide pour désactiver l'envoi. |
| `PAYMENTS_ENABLED` | Fallback config | La DB est source de vérité si config présente. |
| `EMAIL_VERIFICATION_ENABLED` | Fallback config | La DB est source de vérité si config présente. |
| `FRIENDS_ENABLED` | Fallback config | La DB est source de vérité si config présente. |

## Où trouver les valeurs (sans les coller dans le chat)
- `DATABASE_URL` staging : dashboard de la DB managée staging ou variables d'env du service backend staging.
- `CORS_ORIGINS` : URLs réelles du front backoffice staging (et localhost si besoin).
- `JWT_ACCESS_SECRET` : variable d'env du backend/app mobile staging.
- `REDIS_URL` : dashboard du fournisseur Redis managé/partagé (obligatoire en production pour le rate limiting multi-instance).

## Rotation des secrets (préparation)

### `JWT_ADMIN_ACCESS_SECRET` (compromis/exposé)
Action recommandée : **rotation**.
1. Générer un nouveau secret aléatoire (>= 32 chars).
2. Mettre à jour la variable dans l'environnement cible (local/staging) **uniquement après validation explicite**.
3. Redémarrer le service.
4. Forcer la reconnexion : les access tokens existants expirent naturellement; révoquer les refresh tokens/sessions admin si nécessaire.
5. Vérifier login/refresh/logout.

> Note : ne pas modifier les environnements actifs sans validation explicite. Ne jamais écrire le secret dans Git.

### `DATABASE_URL`
- Traiter comme secret (contient des identifiants).
- Rotation côté fournisseur DB, puis mise à jour de l'env cible.

### `JWT_ACCESS_SECRET` / `REDIS_URL`
- Rotation selon le fournisseur/service source.
- Mettre à jour uniquement l'env concerné.

## Vérifications de sécurité déjà présentes dans le code
- `backoffice/src/lib/env.ts` valide les variables au démarrage.
- En production : refuse un secret admin placeholder, refuse `JWT_ADMIN_ACCESS_SECRET` identique aux secrets mobile, exige `REDIS_URL` explicitement (Redis partagé pour rate limiting multi-instance), refuse `CORS_ORIGINS=*` / CORS invalide.
- `REDIS_URL` (si fourni) doit être une URL valide `redis://` ou `rediss://`.
- `backoffice/src/lib/jwt.ts` signe/vérifie les JWT admin avec `iss/aud` dédiés.
- `backoffice/src/lib/admin-auth.ts` applique l'authentification et les permissions.
- `backoffice/src/lib/crypto.ts` hash mot de passe (argon2id) et refresh token (SHA-256).

## Rappel opérationnel
- Ne pas lancer `prisma migrate dev`, `prisma db push`, `prisma migrate reset` sur une base réelle.
- Tester d'abord les endpoints de lecture après connexion à une nouvelle base.

## Déploiement Vercel (direct)

- Le backend `backoffice/` est prévu pour un déploiement **direct sur Vercel** (sans proxy intermédiaire prévu devant Vercel).
- Ne pas placer de proxy/CDN intermédiaire non maîtrisé devant Vercel sans valider son comportement sur les en-têtes de forwarding (`X-Forwarded-For`) et les headers de sécurité. Un proxy mal configuré peut casser l’identification IP, la CORS ou la détection HTTPS.

## Adresse IP client (rate limiting)

- Source utilisée : en-tête `x-forwarded-for`.
- Sur un déploiement direct Vercel, Vercel fournit/écrase `x-forwarded-for` avant de transmettre la requête à la Function ; la valeur la plus à gauche correspond à l’IP cliente d’origine.
- `backoffice/src/lib/rate-limit.ts` (`clientIp()`) extrait la première valeur, la valide strictement comme adresse IPv4/IPv6 (valeurs malformées rejetées), puis utilise une valeur de repli sûre constante (`unknown`) si aucune IP valide n’est disponible.
- Les identifiants IP arbitraires/non valides ne sont jamais utilisés comme clé de rate limit.
- Si l’architecture change (proxy devant Vercel), la stratégie IP doit être revue avant mise en production.

## CORS et requêtes OPTIONS

- Les routes API métier utilisent `withApi()` (`backoffice/src/lib/http.ts`) qui applique la CORS allow-list (`CORS_ORIGINS`) et les headers de sécurité.
- Les requêtes `OPTIONS` (préflight CORS) sont gérées par `optionsCors()` et répondent `204` avec les en-têtes CORS nécessaires (`Allow-Origin` selon allow-list, `Allow-Methods`, `Allow-Headers`, `Max-Age`).
- Les préflights `OPTIONS` **ne passent pas** par le rate limiting global `withApi()` : ce sont des requêtes de négociation CORS envoyées par le navigateur, généralement légitimes et volumineuses en trafic normal. La protection applicative des actions sensibles reste assurée par le rate limiting global/spécifique sur les requêtes API réelles (GET/POST/PATCH) et par l’authentification/autorisation.

## Sondes techniques `/health` et `/ready`

- `GET /health` : sonde légère de vivacité. **Aucune base de données, aucun Redis** ; réponse JSON simple (`status: ok`) avec horodatage. Utilisée pour vérifier que le process répond.
- `GET /ready` : sonde de disponibilité applicative. Vérifie **PostgreSQL** via une requête minimale (`SELECT 1`) ; retourne `200` (`status: ok`, `database: up`) si OK, ou `503` (`status: error`, `database: down`) si la base est indisponible. Aucun détail interne/connexion n’est exposé.
- `GET /ready` ne vérifie pas Redis pour le moment : cela évite de coupler la sonde de readiness DB à Redis et de rendre les diagnostics moins précis (Redis reste néanmoins obligatoire en production pour le rate limiting).
- `/health` et `/ready` **ne passent pas** par le rate limiting global `withApi()` pour ne pas bloquer les sondes de plateforme/monitoring et éviter des faux positifs de disponibilité. Elles restent couvertes par les headers de sécurité du middleware.
- Observabilité actuelle : ces routes ne produisent pas de log applicatif structuré `api.request` (elles ne passent pas par `withApi()`) et n’ajoutent pas de `X-Request-Id` applicatif.

## Observabilité (logs Vercel)

### Format des logs
- Logs applicatifs **JSON une ligne** (compatible Vercel Logs) émis via `console.*`.
- Champs communs : `level` (`info`/`warn`/`error`), `timestamp` (ISO 8601), `event`, puis champs contextuels autorisés.

### Corrélation requête
- Pour les routes API enveloppées par `withApi()` : un `requestId` est résolu au début de la requête (avant rate limit global).
- Header entrant `x-request-id` accepté uniquement s’il correspond à `[A-Za-z0-9._:-]{1,128}` ; sinon un UUID serveur est généré.
- Le header de réponse `X-Request-Id` est ajouté sur les réponses réussies et sur les erreurs gérées par `withApi()` (incluant 429/503).

### Événements actuels
- `api.request` (fin de requête `withApi()`, 1 événement par requête) :
  - `info` si status < 400, `warn` si 4xx, `error` si 5xx
  - champs : `requestId`, `method`, `route`, `status`, `durationMs`
- `rate_limit.blocked` (rate limit dépassé) :
  - niveau `warn`
  - champs sûrs : `kind`, `code`, `limit`, `remaining`, `retryAfter`
- `rate_limit.redis_unavailable` (Redis indisponible/échec en contexte rate limit) :
  - niveau `error`
  - champs sûrs : `kind`, `reason` (`unavailable` / `command_failed` / `missing_redis`), `code`
- `http.error` (erreurs serveur applicatives) :
  - niveau `error`
  - champs sûrs : `code`, `status`, `errorName`, `errorMessage` contrôlé/générique
  - utilisé pour AppError 5xx non rate-limit, erreurs Prisma mappées 5xx, et exceptions non gérées

### Données volontairement exclues des logs
- Aucune URL/secret (`DATABASE_URL`, `REDIS_URL`, secrets JWT).
- Aucun header complet, `Authorization`, cookie, token JWT/refresh, mot de passe, body de requête.
- Aucune clé Redis, aucun objet Redis/Prisma brut, aucune stack brute en production, aucune IP/donnée personnelle inutile.

### Comportement rate limiting / Redis (observabilité)
- Dépassement de limite : 429 renvoyé, événement `rate_limit.blocked`, puis fin de requête `api.request`.
- Redis indisponible/erreur (rate limit) : 503 fail-closed, événement `rate_limit.redis_unavailable`, puis fin de requête `api.request`.
- La corrélation se fait via `api.request` (requestId) ; les événements rate-limit/erreur n’incluent pas le requestId (pas de propagation de contexte dans ces modules).

### Limites actuelles
- `/health` et `/ready` hors `withApi()` : pas de `api.request` ni `X-Request-Id` applicatif.
- Préflights `OPTIONS` (`optionsCors()`) hors `withApi()` : pas de log `api.request`.
- Pas de logs pour les 4xx ordinaires en dehors de `api.request`.
- Pas de métriques/traces distribuées externes ; logs natifs Vercel uniquement.
- Aucun test de charge/Redis/production réalisé dans cette phase documentaire.
