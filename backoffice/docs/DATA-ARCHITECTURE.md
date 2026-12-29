# Architecture des données & règles Prisma (Backoffice Tarteel)

> **Statut : document officiel (Phase 2B).**
> Ce document définit les règles d’architecture data entre le backend principal Tarteel (Fastify) et le back-office Next.js.

## 1) Décisions officielles

1. **Fastify (Tarteel principal)** reste l’**unique propriétaire** des migrations Prisma.
2. **Next.js (back-office)** est uniquement **consommateur** du schéma partagé.
3. Les deux backends utilisent le **même schéma Prisma**.
4. En **production**, les deux utilisent la **même base PostgreSQL**.
5. Les environnements **staging** et **test** restent **isolés**.
6. Le back-office utilise **`prisma generate` uniquement**.
7. **Aucune migration** ne doit être exécutée depuis le back-office.

## 2) Architecture des deux backends

### Backend principal — Tarteel (source de vérité)
- Stack : **Fastify + Prisma + PostgreSQL**.
- Repo/répertoire : `/Users/UITS-Administrator/Tarteelback` (ne pas modifier depuis ce chantier backoffice).
- Schéma : `Tarteelback/prisma/schema.prisma`.
- Migrations : `Tarteelback/prisma/migrations/` (historique versionné).
- Démarrage prod : `prisma migrate deploy && node dist/server.js` (applique les migrations au démarrage).
- Responsabilité : logique métier applicative mobile/publique, **évolution du schéma DB**, migrations.

### Backend back-office — Admin (consommateur)
- Stack : **Next.js (App Router, route handlers) + Prisma + PostgreSQL**.
- Répertoire : `backoffice/` (ce repo).
- Schéma : `backoffice/prisma/schema.prisma` (copie synchronisée du schéma Fastify).
- Migrations : **aucun dossier de migrations** dans le backoffice.
- Responsabilité : API d’administration (auth admin, users, contenu, modération, support, config, analytics, notifications) sur les **mêmes données**.

## 3) Responsabilités (séparation claire)

| Domaine | Fastify (main) | Backoffice Next.js |
|---|---|---|
| Schéma Prisma | **Propriétaire** | Copie synchronisée |
| Migrations Prisma | **Crée / applique** (`migrate dev` en dev, `migrate deploy` en prod) | **Interdit** |
| `prisma generate` | Oui | Oui (uniquement) |
| API mobile/publique | Oui | Non |
| API admin backoffice | Non (legacy/ancien contrat) | Oui (nouveau) |
| Données prod | Accès DB prod | Accès DB prod (même DB, usage admin) |

## 4) Partage de la base PostgreSQL

- **Production** : même base PostgreSQL partagée entre Fastify et le backoffice.
- **Staging** : base staging isolée (peut être partagée entre Fastify staging et backoffice staging, mais jamais avec prod).
- **Test/local** : bases locales/jetables isolées.

Conséquence : toute écriture admin du backoffice impacte les mêmes données métier que l’app principale. Les opérations admin doivent rester auditées et prudentes.

## 5) Procédure de synchronisation du `schema.prisma`

Quand le schéma évolue (côté Fastify uniquement) :

1. **Fastify** : modifier `Tarteelback/prisma/schema.prisma`.
2. **Fastify** : créer/appliquer la migration en dev (`prisma migrate dev`) dans le repo Fastify.
3. **Fastify** : valider (tests, revue, déploiement avec `prisma migrate deploy`).
4. **Backoffice** : copier le `schema.prisma` validé depuis Fastify vers `backoffice/prisma/schema.prisma`.
5. **Backoffice** : exécuter `npm run prisma:generate` dans `backoffice/`.
6. **Backoffice** : adapter le code/repositories/services uniquement si le changement de schéma impacte l’admin.
7. **Backoffice** : lancer les tests (`npm test`, puis tests d’intégration sur DB de test).
8. **Commit** : committer la synchro schema + adaptations code backoffice.

Règles :
- Ne jamais “inventer” un modèle/champ côté backoffice sans migration Fastify.
- Ne pas lancer `migrate dev`, `db push`, `migrate reset`, `migrate deploy` depuis le backoffice.
- Un diff de schéma entre les deux repos doit être traité comme incident à corriger.

## 6) Procédure Prisma côté back-office

Commandes autorisées (safe) :
```bash
cd backoffice
npm run prisma:generate
```

Commandes interdites sur base partagée/staging/prod (et à éviter par défaut) :
```bash
npm run prisma:migrate      # prisma migrate dev (DANGEREUX)
npx prisma db push           # peut modifier la DB
npx prisma migrate reset     # destructif
npx prisma migrate deploy    # réservé au propriétaire de migration (Fastify)
```

Commandes de diagnostic lecture seule (avec précaution sur la cible) :
```bash
npx prisma migrate status
npx prisma migrate diff --from-url "$DATABASE_URL" --to-schema-datamodel prisma/schema.prisma --script
```
> Ces commandes ne doivent pas être lancées contre une base non confirmée.

## 7) Environnements (local / staging / production)

| Environnement | DB | Usage | Migrations | Backoffice |
|---|---|---|---|---|
| Local dev | Postgres local Docker (jetable) | dev/test manuel | Fastify uniquement (si travail schéma) | `generate` seulement ; pointer vers DB locale |
| Test CI/local | Postgres jetable (docker-compose test) | tests intégration | Appliquées/préparées côté test contrôlé | Ne pas toucher staging/prod |
| Staging | PostgreSQL staging isolé | validation pré-prod | Fastify uniquement | Même DB que Fastify staging, `generate` seulement |
| Production | PostgreSQL prod partagé | réel | Fastify uniquement (`migrate deploy`) | Même DB que Fastify prod, `generate` seulement |

Règles :
- Toujours confirmer la cible `DATABASE_URL` avant toute commande.
- Pas de credentials prod dans les environnements de test.
- Pas de tests d’écriture sur staging/prod.

## 8) Sécurité et sauvegarde

- **Secrets** : jamais dans Git, jamais dans le chat. Utiliser `.env.local` local / variables d’environnement plateforme.
- **Rotation** : tout secret exposé doit être régénéré (ex. `JWT_ADMIN_ACCESS_SECRET`).
- **Sauvegarde** : backup validé avant toute intervention sur base staging/prod (même lecture de diagnostic sensible).
- **Principe du moindre privilège** : idéalement credentials DB distincts par service/environnement.
- **Audit** : conserver les logs d’activité admin (`AdminActivityLog`) pour les actions sensibles.
- **Accès admin** : JWT admin isolé du JWT mobile ; révocation refresh en logout/reset password.

## 9) Risques connus (data/Prisma)

- **Dérive de schéma** : si la copie backoffice diverge du main. Mitigation : synchro systématique depuis Fastify.
- **Dérive versions Prisma** : main et backoffice n’utilisent pas exactement la même version (voir section 10).
- **Exécution accidentelle de migration côté backoffice** : mitigée par le garde-fou `scripts/guard-prisma-migrate.mjs` (section 11). Cela réduit le risque, sans garantir une protection contre toute commande Prisma lancée manuellement hors scripts npm.
- **Concurrence d’écritures** Fastify/Backoffice sur la même DB : nécessite invariants côté service et tests.
- **Pool de connexions** : deux services (x instances) = plus de connexions PostgreSQL.
- **Double comptage RequestCount** : les deux backends incrémentent la même table (section 12).

## 10) Versions Prisma (constat) et alignement proposé

### Constat (lecture seule)
- **Tarteelback (main)** : `@prisma/client` `^6.2.1`, `prisma` `^6.2.1`.
- **Backoffice** : `@prisma/client` `^6.19.3`, `prisma` `^6.19.3`.

### Compatibilité
- Même majeur (**v6**) : compatible en principe.
- Écart de minor/patch : risque de différences de comportement client/génération, et de non-reproductibilité.

### Alignement proposé (non appliqué)
- **Option recommandée** : aligner le backoffice sur la version utilisée/validée par le main (`6.2.1`) ou aligner les deux sur une version v6 commune explicitement validée.
- Politique : une seule version Prisma cible pour main + backoffice, mise à jour coordonnée.
- Action future (après validation) : mettre à jour `package.json` + lockfile backoffice, regénérer client, lancer tests. **Aucune modification de dépendances faite en Phase 2B.**

## 11) Garde-fous Prisma (scripts backoffice)

### État initial (Phase 2B — constat historique)
- `backoffice/package.json` exposait `prisma:migrate` = `prisma migrate dev` (risqué sur base partagée).
- Un garde-fou bloquant avait été proposé, sans application immédiate à ce stade.

### État actuel (implémenté)
- `backoffice/package.json` :
  - `prisma:generate` → `prisma generate` (autorisé ; usage normal backoffice).
  - `prisma:migrate` → `node scripts/guard-prisma-migrate.mjs` (bloqué par défaut).
  - `prisma:migrate:local-only` → `node scripts/guard-prisma-migrate.mjs --allow-local` (chemin local explicite uniquement).
- `backoffice/scripts/guard-prisma-migrate.mjs` :
  - bloque les migrations par défaut (sans `--allow-local`) ;
  - exige `ALLOW_BACKOFFICE_MIGRATE_DEV=1` pour l’usage local explicitement autorisé ;
  - exige une `DATABASE_URL` valide ;
  - refuse les cibles non locales (hôtes autorisés uniquement : `localhost`, `127.0.0.1`) ;
  - refuse les protocoles inattendus (attendus : `postgresql:` / `postgres:`) ;
  - n’affiche pas l’URL complète ;
  - ne lance `prisma migrate dev` qu’après validation des contrôles.
- Pas de script `prisma:deploy` / `db push` / `migrate reset` ajouté côté backoffice.

### Règle de responsabilité
- **Fastify (Tarteel principal)** reste le propriétaire des migrations Prisma partagées.
- Le **backoffice** reste principalement consommateur du schéma Prisma (`schema.prisma` synchronisé + `prisma generate`).

### Limite explicite
- Ce garde-fou réduit le risque d’exécution accidentelle via les scripts npm du backoffice.
- **Ce n’est pas une garantie absolue** contre toute commande Prisma exécutée manuellement hors scripts npm (ex. commande `npx prisma ...` lancée directement). Les règles d’environnement/process restent obligatoires.

## 12) RequestCount — double comptage (constat + stratégie)

### Constat
- **Fastify** incrémente `RequestCount` (plugin `requestCounter`).
- **Backoffice Next.js** incrémente aussi `RequestCount` via `withApi()` (`bumpRequestCount()` sur les routes API backoffice).
- Les deux écrivent dans la **même table** `RequestCount` (`day`, `count`).

Impact : la métrique agrège les requêtes des deux services. Ce n’est pas une corruption de données, mais le KPI devient ambigu (impossible de distinguer trafic app vs trafic admin).

### Stratégies proposées (à choisir)
- **Option A (recommandée, simple)** : garder `RequestCount` comme compteur **global** mais le renommer conceptuellement en “total API requests” dans les dashboards ; ajouter un compteur séparé par service.
- **Option B** : ajouter une dimension `service` (ex. `fastify` / `backoffice`) avec clé unique `(day, service)` et adapter les lectures/écritures. Nécessite une migration schéma (**Fastify owner**).
- **Option C** : ne compter que Fastify (trafic produit) et désactiver l’incrément côté backoffice, ou compter backoffice dans une table/log séparé.

Recommandation : **Option B** pour une observabilité propre, planifiée comme migration Fastify puis synchro schema backoffice.

## 13) Rate Limiting — politique et état actuel

### Historique (Phase 2D.2a — politique cible)
- Objectif : protéger le backoffice contre les abus (bruteforce login, spam d’actions admin, surcharge) de façon fiable en déploiement multi-instance.
- Politique définie : Redis partagé obligatoire en staging/production ; fallback mémoire local autorisé en développement ; fail-closed privilégié pour les actions sensibles.

### État actuel implémenté (2D.2b → 2D.2d.1)
- **Moteur centralisé** : `backoffice/src/lib/rate-limit.ts`.
- **Redis partagé obligatoire en production** : `REDIS_URL` requis quand `NODE_ENV=production` (validation `src/lib/env.ts`), URL `redis://` ou `rediss://`.
- **Mémoire locale autorisée hors production** : fallback mémoire uniquement en non-production (compteur borné en mémoire process).
- **Fail-closed en production** si Redis est absent ou indisponible : les requêtes soumises au rate limit renvoient `503` (pas de fallback mémoire silencieux en prod). En cas d’erreur Redis runtime, la requête courante échoue en `503` sans rejouer une incrémentation incertaine ; le client Redis est invalidé pour permettre une nouvelle tentative sur les requêtes suivantes.
- **Limitation globale** : appliquée dans `src/lib/http.ts` (`withApi()`), par IP (`global:{ip}`), fenêtre fixe 300 req/min.
- **Limites spécifiques sur routes administratives sensibles** : presets centralisés (`ADMIN_RATE_LIMITS`) appliqués après authentification/autorisation pour les actions admin (par `adminUserId`), et par IP pour login/refresh/logout (pré-auth/routes ouvertes selon le cas).
- **Opérations Redis atomiques via Lua** : `EVAL` atomique pour incrément + TTL initial + lecture TTL (fenêtre fixe), évitant la séquence non atomique INCR/PEXPIRE.
- **Middleware Edge allégé** : `src/middleware.ts` applique uniquement des en-têtes de sécurité (pas de compteur mémoire/rate limit en edge).
- **`/health` et `/ready` hors limite globale** : routes non enveloppées par `withApi()` (monitoring/disponibilité).
- **`OPTIONS` hors limite globale** : préflights CORS gérés par `optionsCors()` (hors `withApi()`) pour préserver le comportement CORS.

### Limites restantes / points de vigilance
- **Fenêtres fixes** (pas de sliding window) : possibilité de bursts aux bornes de fenêtre.
- **Dépendance à la configuration proxy/hébergement pour la confiance IP** : `clientIp()` utilise la première IP de `X-Forwarded-For` (adapté au déploiement direct Vercel) et valide IPv4/IPv6 ; un proxy intermédiaire non maîtrisé peut fausser l’identification si l’architecture change.
- **Compteurs mémoire non partagés en développement** : le fallback mémoire est local au process (non distribué), acceptable uniquement hors production.
- **`/ready` interroge PostgreSQL à chaque appel** (`SELECT 1`) : sonde utile mais non rate-limitée ; à protéger au niveau infra si exposition publique.

## 14) Observabilité — état actuel (Phase 2D.2e)

### Objectif
Rendre les incidents API (erreurs serveur, rate limiting, indisponibilité Redis) diagnostiquables dans les logs Vercel, sans exposer de données sensibles.

### État implémenté
- **Logger structuré** : `backoffice/src/lib/logger.ts` (JSON une ligne, `info|warn|error`, `timestamp` ISO 8601, `event`, champs allowlistés).
- **Request ID** : généré/validé dans `withApi()` (`backoffice/src/lib/http.ts`) avant le rate limit global.
  - `x-request-id` entrant accepté uniquement si `[A-Za-z0-9._:-]{1,128}` ; sinon UUID serveur.
  - `X-Request-Id` renvoyé sur réponses succès et erreurs `withApi()`.
- **Journalisation requêtes API (`withApi()`)** : un événement `api.request` par requête (fin de requête), avec `requestId`, `method`, `route`, `status`, `durationMs`.
- **Rate limiting / Redis** (`rate-limit.ts`) :
  - `rate_limit.blocked` (warn) en dépassement de limite (429).
  - `rate_limit.redis_unavailable` (error) quand Redis est indisponible/échoue/missing en prod (503 fail-closed).
- **Erreurs serveur** (`errors.ts`) :
  - `http.error` (error) pour AppError 5xx non rate-limit, erreurs Prisma mappées 5xx, exceptions non gérées.
  - les 429/503 rate-limit ne sont pas reloggés dans `errors.ts` pour éviter doublon avec `rate-limit.ts`.

### Données exclues (par conception)
- Pas de headers/body/cookies/Authorization/tokens/mots de passe.
- Pas de `DATABASE_URL`/`REDIS_URL`, pas de clés Redis, pas d’IP/données personnelles inutiles.
- Pas d’objets Prisma bruts ni stack traces brutes ; messages d’erreur contrôlés/génériques.

### Limites actuelles
- `/health` et `/ready` ne passent pas par `withApi()` : pas d’`api.request` ni `X-Request-Id` applicatif.
- Préflights `OPTIONS` (`optionsCors()`) hors `withApi()` : pas d’`api.request`.
- Les événements `rate_limit.*` et `http.error` ne portent pas `requestId` (corrélation via `api.request`).
- 4xx ordinaires non loggées en détail (uniquement via `api.request`).
- Aucun système externe d’alerting/traces ; validation réalisée par audit statique + TypeScript uniquement (pas de test Redis/production dans cette phase).
