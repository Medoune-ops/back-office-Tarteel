# Checklist parité contrat (Fastify -> Next.js)

Source Fastify : `/Users/UITS-Administrator/Tarteelback/src/routes.ts` + `modules/admin*/*.routes.ts` + `modules/adminConfig/publicConfig.routes.ts`.

## Public
- [x] `GET /config` (publicConfig.routes.ts) — public, optionnel auth mobile, champs publics seulement.

## /backoffice/auth
- [x] `POST /backoffice/auth/login` (public, rate limit)
- [x] `POST /backoffice/auth/refresh` (public, rate limit)
- [x] `POST /backoffice/auth/logout` (open route, body optionnel)
- [x] `POST /backoffice/auth/change-password` (admin auth)
- [x] `GET /backoffice/auth/team` (admin auth)
- [x] `POST /backoffice/auth/team/invite` (owner)
- [x] `PATCH /backoffice/auth/team/:id/password` (owner)
- [x] `PATCH /backoffice/auth/team/:id/permissions` (owner)
- [x] `GET /backoffice/auth/activity-log?memberId` (owner)

## /backoffice/users (module users)
- [x] `GET /backoffice/users` (view)
- [x] `POST /backoffice/users/:id/ban` (edit)
- [x] `POST /backoffice/users/:id/unban` (edit)
- [x] `POST /backoffice/users/:id/grant-hearts` (edit)
- [x] `POST /backoffice/users/:id/grant-gems` (edit)
- [x] `POST /backoffice/users/:id/grant-premium` (edit)
- [x] `POST /backoffice/users/:id/revoke-granted-premium` (edit)

## /backoffice/content (module content)
- [x] `GET /backoffice/content` (view)
- [x] `GET /backoffice/content/summary` (view)
- [x] `PATCH /backoffice/content/:id/published` (edit)

## /backoffice/monetisation (module monetization)
- [x] `GET /backoffice/monetisation/summary` (view)
- [x] `GET /backoffice/monetisation/transactions` (view)

## /backoffice/analytics (module analytics)
- [x] `GET /backoffice/analytics/summary` (view)
- [x] `GET /backoffice/analytics/signups-timeseries` (view)
- [x] `GET /backoffice/analytics/requests-timeseries` (view)
- [x] `GET /backoffice/analytics/requests-monthly` (view)
- [x] `GET /backoffice/analytics/top-streaks` (view)

## /backoffice/gifts (module users, edit)
- [x] `POST /backoffice/gifts/bulk-grant`

## /backoffice/support (module users)
- [x] `GET /backoffice/support/messages` (view)
- [x] `GET /backoffice/support/summary` (view)
- [x] `GET /backoffice/support/messages/:userId/thread` (view, side-effect read)
- [x] `POST /backoffice/support/messages/:userId/reply` (edit)

## /backoffice/config (module monetization)
- [x] `GET /backoffice/config` (view)
- [x] `PATCH /backoffice/config` (edit)

## /backoffice/moderation (module moderation)
- [x] `GET /backoffice/moderation/reports` (view)
- [x] `GET /backoffice/moderation/summary` (view)
- [x] `POST /backoffice/moderation/reports/:id/resolve` (edit)
- [x] `POST /backoffice/moderation/users/:userId/friends-disable` (edit)
- [x] `POST /backoffice/moderation/users/:userId/friends-enable` (edit)

## /backoffice/notifications (module push_announcements)
- [x] `POST /backoffice/notifications/broadcast` (edit)
- [x] `GET /backoffice/notifications/history` (view)

## Infra / DoD
- [x] Erreurs `{error:{code,message,details?}}`
- [x] Zod `.strict()`
- [x] JWT admin isolé (iss/aud/claims)
- [x] Refresh hashé + rotation
- [x] Guards owner/permission + canEdit=>canView
- [x] RequestCount journalier UTC (wrapper)
- [x] Rate limit global + login/refresh (mémoire; Redis-ready si `REDIS_URL` + paquet `redis`)
- [x] Repo layer (tous modules back-office)
- [ ] Tests d’intégration Postgres réel
- [ ] Smoke test front backoffice réel
- [ ] Rate limit Redis réellement branché en environnement cible (dépendance/env)
