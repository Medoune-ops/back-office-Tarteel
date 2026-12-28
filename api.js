// =========================================================
// Tarteel — Back Office
// Client API pour le module d'authentification back-office
// (POST /backoffice/auth/*). Centralise l'URL de base, le
// stockage des tokens et le rafraîchissement automatique.
// =========================================================

// Résolution de l'URL du backend backoffice.
// Priorité :
// 1) window.TARTEEL_BACKOFFICE_API_URL (config explicite, ex: backend Vercel)
//    - espaces supprimés, slashs finaux supprimés
//    - URL absolue HTTP/HTTPS uniquement
// 2) Local/dev (localhost ou file://) => http://localhost:4000
// 3) Fallback same-origin ("") uniquement si aucune config explicite valide
function normalizeConfiguredApiBaseUrl(rawValue) {
  if (typeof rawValue !== "string") return { configured: false, validUrl: "" };
  const trimmed = rawValue.trim();
  if (!trimmed) return { configured: false, validUrl: "" };

  const withoutTrailingSlashes = trimmed.replace(/\/+$/, "");
  try {
    const parsed = new URL(withoutTrailingSlashes);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return { configured: true, validUrl: "", reason: "protocol_not_allowed" };
    }
    // Keep normalized origin + path (without trailing slash) for reverse-proxy subpaths.
    const normalized = `${parsed.origin}${parsed.pathname.replace(/\/+$/, "")}${parsed.search}${parsed.hash}`;
    return { configured: true, validUrl: normalized.replace(/\/+$/, "") };
  } catch {
    return { configured: true, validUrl: "", reason: "invalid_url" };
  }
}

function resolveApiBaseUrl() {
  const rawWindowValue =
    typeof window !== "undefined" ? window.TARTEEL_BACKOFFICE_API_URL : undefined;
  const configured = normalizeConfiguredApiBaseUrl(rawWindowValue);

  if (configured.validUrl) return configured.validUrl;

  if (configured.configured) {
    console.warn(
      "[Tarteel Backoffice] window.TARTEEL_BACKOFFICE_API_URL est invalide. " +
        "Utilisez une URL absolue http(s) (ex: https://votre-backoffice.vercel.app). " +
        "La configuration explicite est ignorée."
    );
  }

  if (location.hostname === "localhost" || location.protocol === "file:") {
    return "http://localhost:4000";
  }

  // Déploiement séparé : définir window.TARTEEL_BACKOFFICE_API_URL dans config.js
  // avec l'URL du backend Vercel. Fallback same-origin uniquement en absence de
  // configuration explicite valide.
  return "";
}

const API_BASE_URL = resolveApiBaseUrl();

const TOKEN_STORAGE_KEY = 'tarteelAdminTokens';

// Nettoyage ponctuel : avant ce changement, la session vivait en localStorage
// (persistait entre fermetures de navigateur). On l'efface une fois pour ne
// laisser traîner aucun vieux token — le nouveau code ne lit/écrit plus que
// sessionStorage (voir plus bas) désormais.
localStorage.removeItem(TOKEN_STORAGE_KEY);
localStorage.removeItem('tarteelAdminProfile');

function getDeviceId() {
  let id = localStorage.getItem('tarteelAdminDeviceId');
  if (!id) {
    // crypto.randomUUID() exige un contexte sécurisé (HTTPS/localhost) ; sur
    // une page ouverte en file://, il peut être indisponible. On retombe sur
    // un identifiant aléatoire équivalent qui ne dépend pas du contexte.
    const randomPart = (typeof crypto !== 'undefined' && crypto.randomUUID)
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    id = 'web-' + randomPart;
    localStorage.setItem('tarteelAdminDeviceId', id);
  }
  return id;
}

// La session (tokens + profil admin) vit en sessionStorage, PAS localStorage :
// contrairement à localStorage, sessionStorage est vidé automatiquement à la
// fermeture de l'onglet/navigateur — l'admin doit se reconnecter à chaque
// nouvelle session de navigation, même si le refresh token (14j) serait
// encore valide côté serveur. deviceId reste en localStorage (doit rester
// stable pour identifier l'installation d'un login à l'autre).
function getStoredTokens() {
  try {
    return JSON.parse(sessionStorage.getItem(TOKEN_STORAGE_KEY) || 'null');
  } catch {
    return null;
  }
}

function storeTokens(tokens) {
  sessionStorage.setItem(TOKEN_STORAGE_KEY, JSON.stringify(tokens));
}

function clearTokens() {
  sessionStorage.removeItem(TOKEN_STORAGE_KEY);
}

function getCurrentAdmin() {
  try {
    return JSON.parse(sessionStorage.getItem('tarteelAdminProfile') || 'null');
  } catch {
    return null;
  }
}

function storeCurrentAdmin(admin) {
  sessionStorage.setItem('tarteelAdminProfile', JSON.stringify(admin));
}

/** Redirige vers la page de connexion, sauf si on y est déjà. */
function redirectToLogin() {
  clearTokens();
  sessionStorage.removeItem('tarteelAdminProfile');
  if (!window.location.pathname.endsWith('connexion.html')) {
    window.location.href = 'connexion.html';
  }
}

/**
 * Appelle POST /backoffice/auth/refresh avec le refresh token stocké.
 * Retourne les nouveaux tokens, ou null si le refresh a échoué (session à refaire).
 */
async function refreshSession() {
  const tokens = getStoredTokens();
  if (!tokens?.refreshToken) return null;
  try {
    const res = await fetch(`${API_BASE_URL}/backoffice/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: tokens.refreshToken, deviceId: getDeviceId() }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const newTokens = { accessToken: data.accessToken, refreshToken: data.refreshToken };
    storeTokens(newTokens);
    storeCurrentAdmin(data.admin);
    return newTokens;
  } catch {
    return null;
  }
}

/**
 * Appelle l'API back-office. Ajoute automatiquement le token d'accès, et
 * tente UN rafraîchissement silencieux si la réponse est 401 (token expiré).
 * Lève une erreur avec `.code` (le code d'erreur renvoyé par l'API) en cas
 * d'échec, pour que les appelants puissent afficher un message ciblé.
 */
async function apiFetch(path, options = {}) {
  const tokens = getStoredTokens();
  // Ne pose Content-Type: application/json que s'il y a vraiment un corps —
  // sinon Fastify rejette la requête en 400 ("Body cannot be empty when
  // content-type is set to 'application/json'"), ce qui cassait silencieusement
  // tous les POST sans payload (ex: marquer un message support comme lu).
  const headers = {
    ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    ...(options.headers || {}),
  };
  if (tokens?.accessToken) headers.Authorization = `Bearer ${tokens.accessToken}`;

  let res;
  try {
    res = await fetch(`${API_BASE_URL}${path}`, { ...options, headers });
  } catch (networkErr) {
    const err = new Error('Impossible de joindre le serveur Tarteel. Vérifiez votre connexion.');
    err.code = 'NETWORK_ERROR';
    throw err;
  }

  if (res.status === 401 && tokens?.refreshToken && !options._retried) {
    const refreshed = await refreshSession();
    if (refreshed) {
      return apiFetch(path, { ...options, _retried: true });
    }
    redirectToLogin();
    const err = new Error('Session expirée, reconnectez-vous.');
    err.code = 'SESSION_EXPIRED';
    throw err;
  }

  const body = res.status === 204 ? null : await res.json().catch(() => null);

  if (!res.ok) {
    const err = new Error(body?.error?.message || 'Une erreur est survenue');
    err.code = body?.error?.code || 'UNKNOWN';
    err.status = res.status;
    throw err;
  }

  return body;
}

const adminApi = {
  async login(email, password) {
    const data = await apiFetch('/backoffice/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password, deviceId: getDeviceId() }),
    });
    storeTokens({ accessToken: data.accessToken, refreshToken: data.refreshToken });
    storeCurrentAdmin(data.admin);
    return data.admin;
  },

  async logout() {
    const tokens = getStoredTokens();
    try {
      await apiFetch('/backoffice/auth/logout', {
        method: 'POST',
        body: JSON.stringify({ refreshToken: tokens?.refreshToken }),
      });
    } catch {
      // On efface la session locale même si l'appel réseau échoue.
    }
    redirectToLogin();
  },

  changeOwnPassword(currentPassword, newPassword) {
    return apiFetch('/backoffice/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  },

  listTeam() {
    return apiFetch('/backoffice/auth/team').then((d) => d.members);
  },

  invite(email, password, displayName, permissions) {
    return apiFetch('/backoffice/auth/team/invite', {
      method: 'POST',
      body: JSON.stringify({ email, password, displayName, permissions }),
    });
  },

  setMemberPassword(memberId, newPassword) {
    return apiFetch(`/backoffice/auth/team/${memberId}/password`, {
      method: 'PATCH',
      body: JSON.stringify({ newPassword }),
    });
  },

  listActivity(memberId) {
    const qs = memberId && memberId !== 'all' ? `?memberId=${encodeURIComponent(memberId)}` : '';
    return apiFetch(`/backoffice/auth/activity-log${qs}`).then((d) => d.logs);
  },

  // ---------- Utilisateurs (GET /backoffice/users/*) ----------

  listUsers({ q = '', status = 'all', page = 1, pageSize = 20 } = {}) {
    const params = new URLSearchParams({ status, page: String(page), pageSize: String(pageSize) });
    if (q) params.set('q', q);
    return apiFetch(`/backoffice/users?${params.toString()}`);
  },

  banUser(userId, reason) {
    return apiFetch(`/backoffice/users/${userId}/ban`, {
      method: 'POST',
      body: JSON.stringify(reason ? { reason } : {}),
    });
  },

  unbanUser(userId) {
    return apiFetch(`/backoffice/users/${userId}/unban`, { method: 'POST' });
  },

  grantHearts(userId, amount) {
    return apiFetch(`/backoffice/users/${userId}/grant-hearts`, {
      method: 'POST',
      body: JSON.stringify({ amount }),
    });
  },

  grantGems(userId, amount) {
    return apiFetch(`/backoffice/users/${userId}/grant-gems`, {
      method: 'POST',
      body: JSON.stringify({ amount }),
    });
  },

  grantPremium(userId, durationDays) {
    return apiFetch(`/backoffice/users/${userId}/grant-premium`, {
      method: 'POST',
      body: JSON.stringify({ durationDays }),
    });
  },

  /** No-op côté serveur si l'utilisateur a réellement payé son Premium (jamais retiré aux vrais abonnés). */
  revokeGrantedPremium(userId) {
    return apiFetch(`/backoffice/users/${userId}/revoke-granted-premium`, { method: 'POST' });
  },

  // ---------- Contenu (GET /backoffice/content/*) — utilisé par la Vue d'ensemble ----------

  listContentSections() {
    return apiFetch('/backoffice/content');
  },

  getContentSummary() {
    return apiFetch('/backoffice/content/summary');
  },

  // ---------- Monétisation (GET /backoffice/monetisation/*) ----------

  getMonetisationSummary() {
    return apiFetch('/backoffice/monetisation/summary');
  },

  listTransactions({ type = 'all', page = 1, pageSize = 20 } = {}) {
    const params = new URLSearchParams({ type, page: String(page), pageSize: String(pageSize) });
    return apiFetch(`/backoffice/monetisation/transactions?${params.toString()}`);
  },

  // ---------- Réglages produit globaux (GET/PATCH /backoffice/config) ----------

  getAppConfig() {
    return apiFetch('/backoffice/config');
  },

  updateAppConfig(patch) {
    return apiFetch('/backoffice/config', { method: 'PATCH', body: JSON.stringify(patch) });
  },

  // ---------- Analytique (GET /backoffice/analytics/*) ----------

  getAnalyticsSummary() {
    return apiFetch('/backoffice/analytics/summary');
  },

  getSignupsTimeseries(days = 30) {
    return apiFetch(`/backoffice/analytics/signups-timeseries?days=${days}`).then((d) => d.series);
  },

  getRequestsTimeseries(days = 30) {
    return apiFetch(`/backoffice/analytics/requests-timeseries?days=${days}`).then((d) => d.series);
  },

  getRequestsMonthly(months = 12) {
    return apiFetch(`/backoffice/analytics/requests-monthly?months=${months}`).then((d) => d.series);
  },

  getTopStreaks(limit = 5) {
    return apiFetch(`/backoffice/analytics/top-streaks?limit=${limit}`).then((d) => d.users);
  },

  // ---------- Support (GET/POST /backoffice/support/*) ----------
  // Conversation continue avec chaque utilisateur (boîte de réception).

  listSupportThreads({ q = '', status = 'all', page = 1, pageSize = 50 } = {}) {
    const params = new URLSearchParams({ status, page: String(page), pageSize: String(pageSize) });
    if (q) params.set('q', q);
    return apiFetch(`/backoffice/support/messages?${params.toString()}`);
  },

  getSupportSummary() {
    return apiFetch('/backoffice/support/summary');
  },

  getSupportThread(userId) {
    return apiFetch(`/backoffice/support/messages/${userId}/thread`).then((d) => d.messages);
  },

  replySupportThread(userId, message) {
    return apiFetch(`/backoffice/support/messages/${userId}/reply`, {
      method: 'POST',
      body: JSON.stringify({ message }),
    });
  },

  // ---------- Modération (GET/POST /backoffice/moderation/*) ----------
  // Signalements des fonctions entre amis. Permission « moderation ».

  listReports({ status = 'open', cursor = null, limit = 30 } = {}) {
    const params = new URLSearchParams({ status, limit: String(limit) });
    if (cursor) params.set('cursor', cursor);
    return apiFetch(`/backoffice/moderation/reports?${params.toString()}`);
  },

  getModerationSummary() {
    return apiFetch('/backoffice/moderation/summary');
  },

  /** action : 'dismiss' (classer) | 'disable_friends' (couper les amis) | 'ban' (bannir). */
  resolveReport(reportId, action, note) {
    return apiFetch(`/backoffice/moderation/reports/${reportId}/resolve`, {
      method: 'POST',
      body: JSON.stringify(note ? { action, note } : { action }),
    });
  },

  setFriendsAccess(userId, enabled) {
    return apiFetch(`/backoffice/moderation/users/${userId}/${enabled ? 'friends-enable' : 'friends-disable'}`, {
      method: 'POST',
      body: JSON.stringify({}),
    });
  },

  // ---------- Annonces (POST /backoffice/notifications/broadcast, GET .../history) ----------

  sendAnnouncement({ type, title, message, audience }) {
    return apiFetch('/backoffice/notifications/broadcast', {
      method: 'POST',
      body: JSON.stringify({ type, title, message, audience }),
    });
  },

  listAnnouncements(limit = 30) {
    return apiFetch(`/backoffice/notifications/history?limit=${limit}`);
  },

  /** true si un access token est présent localement (ne garantit pas qu'il est encore valide). */
  hasSession() {
    return Boolean(getStoredTokens()?.accessToken);
  },

  /** Profil (nom, email, isOwner) du dernier login/refresh réussi, ou null. */
  getCurrentAdmin,
};
