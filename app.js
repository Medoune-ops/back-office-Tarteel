// =========================================================
// Tarteel — Back Office
// Script unique partagé par toutes les pages.
// Chaque bloc vérifie la présence de ses éléments avant de
// s'exécuter, afin qu'un seul fichier serve toutes les pages.
// =========================================================

// ---------- Garde d'accès : redirige vers la connexion si pas de session ----------
// (api.js est chargé avant ce fichier sur toutes les pages — voir les <script> en fin de <body>.)
const isLoginPage = window.location.pathname.endsWith('connexion.html');
if (!isLoginPage && !adminApi.hasSession()) {
  window.location.href = 'connexion.html';
}

// ---------- Thème clair/sombre ----------
const THEME_STORAGE_KEY = 'tarteel-theme';
const root = document.documentElement;
const ICON_THEME_SUN = '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" aria-hidden="true" focusable="false" viewBox="0 0 24 24"><path fill="currentColor" d="M18 12C18 15.3137 15.3137 18 12 18C8.68629 18 6 15.3137 6 12C6 8.68629 8.68629 6 12 6C15.3137 6 18 8.68629 18 12Z"/><path fill="currentColor" fill-rule="evenodd" d="M12 1.25C12.4142 1.25 12.75 1.58579 12.75 2V3C12.75 3.41421 12.4142 3.75 12 3.75C11.5858 3.75 11.25 3.41421 11.25 3V2C11.25 1.58579 11.5858 1.25 12 1.25ZM1.25 12C1.25 11.5858 1.58579 11.25 2 11.25H3C3.41421 11.25 3.75 11.5858 3.75 12C3.75 12.4142 3.41421 12.75 3 12.75H2C1.58579 12.75 1.25 12.4142 1.25 12ZM20.25 12C20.25 11.5858 20.5858 11.25 21 11.25H22C22.4142 11.25 22.75 11.5858 22.75 12C22.75 12.4142 22.4142 12.75 22 12.75H21C20.5858 12.75 20.25 12.4142 20.25 12ZM12 20.25C12.4142 20.25 12.75 20.5858 12.75 21V22C12.75 22.4142 12.4142 22.75 12 22.75C11.5858 22.75 11.25 22.4142 11.25 22V21C11.25 20.5858 11.5858 20.25 12 20.25Z" clip-rule="evenodd"/><g fill="currentColor" opacity=".5"><path fill="currentColor" d="M4.39936 4.39838C4.69225 4.10549 5.16712 4.10549 5.46002 4.39838L5.85285 4.79122C6.14575 5.08411 6.14575 5.55898 5.85285 5.85188C5.55996 6.14477 5.08509 6.14477 4.79219 5.85188L4.39936 5.45904C4.10646 5.16615 4.10646 4.69127 4.39936 4.39838Z"/><path fill="currentColor" d="M19.6019 4.39864C19.8948 4.69153 19.8948 5.16641 19.6019 5.4593L19.209 5.85214C18.9161 6.14503 18.4413 6.14503 18.1484 5.85214C17.8555 5.55924 17.8555 5.08437 18.1484 4.79148L18.5412 4.39864C18.8341 4.10575 19.309 4.10575 19.6019 4.39864Z"/><path fill="currentColor" d="M18.1484 18.1474C18.4413 17.8545 18.9161 17.8545 19.209 18.1474L19.6019 18.5402C19.8948 18.8331 19.8948 19.308 19.6019 19.6009C19.309 19.8938 18.8341 19.8938 18.5412 19.6009L18.1484 19.2081C17.8555 18.9152 17.8555 18.4403 18.1484 18.1474Z"/><path fill="currentColor" d="M5.85285 18.1477C6.14575 18.4406 6.14575 18.9154 5.85286 19.2083L5.46002 19.6012C5.16712 19.8941 4.69225 19.8941 4.39936 19.6012C4.10646 19.3083 4.10646 18.8334 4.39936 18.5405L4.79219 18.1477C5.08509 17.8548 5.55996 17.8548 5.85285 18.1477Z"/></g></svg>';
const ICON_THEME_MOON = '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" aria-hidden="true" focusable="false" viewBox="0 0 24 24"><path fill="currentColor" fill-rule="evenodd" d="M22 12C22 17.5228 17.5228 22 12 22C10.8358 22 9.71801 21.801 8.67887 21.4353C8.24138 20.3767 8 19.2165 8 18C8 15.7787 8.80467 13.7455 10.1384 12.1757C11.31 13.8814 13.2744 15 15.5 15C17.8615 15 19.9289 13.7406 21.0672 11.8568C21.3065 11.4608 22 11.5373 22 12Z" clip-rule="evenodd" opacity=".5"/><path fill="currentColor" d="M2 12C2 16.3586 4.78852 20.0659 8.67887 21.4353C8.24138 20.3768 8 19.2166 8 18C8 15.7788 8.80467 13.7455 10.1384 12.1758C9.42027 11.1303 9 9.86422 9 8.5C9 6.13845 10.2594 4.07105 12.1432 2.93276C12.5392 2.69347 12.4627 2 12 2C6.47715 2 2 6.47715 2 12Z"/></svg>';

function getPreferredTheme() {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch (_) {}
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function applyTheme(theme, { persist = true, animate = false } = {}) {
  const next = theme === 'light' ? 'light' : 'dark';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (animate && !reduceMotion) {
    root.classList.add('theme-transition');
    window.setTimeout(() => root.classList.remove('theme-transition'), 220);
  }
  root.setAttribute('data-theme', next);
  root.style.colorScheme = next;
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) metaTheme.setAttribute('content', next === 'dark' ? '#0F172A' : '#F7F8FA');
  if (persist) {
    try { localStorage.setItem(THEME_STORAGE_KEY, next); } catch (_) {}
  }
  const toggle = document.getElementById('themeToggle');
  if (toggle) {
    const isDark = next === 'dark';
    toggle.innerHTML = isDark ? ICON_THEME_MOON : ICON_THEME_SUN;
    toggle.setAttribute('aria-pressed', String(isDark));
    toggle.setAttribute('aria-label', isDark ? 'Activer le mode clair' : 'Activer le mode sombre');
    toggle.title = isDark ? 'Activer le mode clair' : 'Activer le mode sombre';
  }
}

applyTheme(getPreferredTheme(), { persist: false });

const themeToggle = document.getElementById('themeToggle');
if (themeToggle) {
  themeToggle.addEventListener('click', () => {
    const current = root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    applyTheme(current === 'dark' ? 'light' : 'dark', { animate: true });
  });
}

// ---------- Sidebar collapsible ----------
const SIDEBAR_COLLAPSED_KEY = 'tarteel-sidebar-collapsed';
const sidebar = document.querySelector('.sidebar');
const sidebarToggle = document.getElementById('sidebarToggle');

function applySidebarCollapsed(collapsed) {
  if (!sidebar) return;
  sidebar.classList.toggle('collapsed', collapsed);
  if (sidebarToggle) {
    sidebarToggle.setAttribute('aria-expanded', String(!collapsed));
    const label = collapsed ? 'Développer la barre latérale' : 'Réduire la barre latérale';
    sidebarToggle.setAttribute('aria-label', label);
    sidebarToggle.title = label;
  }
}

if (sidebar) {
  let sidebarCollapsed = false;
  try { sidebarCollapsed = localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === '1'; } catch (_) {}
  applySidebarCollapsed(sidebarCollapsed);

  if (sidebarToggle) {
    sidebarToggle.addEventListener('click', () => {
      const collapsed = !sidebar.classList.contains('collapsed');
      applySidebarCollapsed(collapsed);
      try { localStorage.setItem(SIDEBAR_COLLAPSED_KEY, collapsed ? '1' : '0'); } catch (_) {}
    });
  }
}

// ---------- Sidebar mobile drawer ----------
const mobileMenuBtn = document.getElementById('mobileMenuBtn');
const sidebarOverlay = document.getElementById('sidebarOverlay');
function setMobileSidebar(open) {
  if (!sidebar) return;
  sidebar.classList.toggle('mobile-open', open);
  if (sidebarOverlay) sidebarOverlay.classList.toggle('open', open);
  if (mobileMenuBtn) {
    mobileMenuBtn.setAttribute('aria-expanded', String(open));
    mobileMenuBtn.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
  }
  document.body.style.overflow = open ? 'hidden' : '';
}
if (mobileMenuBtn && sidebar) {
  mobileMenuBtn.addEventListener('click', () => setMobileSidebar(!sidebar.classList.contains('mobile-open')));
}
if (sidebarOverlay) {
  sidebarOverlay.addEventListener('click', () => setMobileSidebar(false));
}
if (sidebar) {
  sidebar.querySelectorAll('a.nav-item').forEach((a) => {
    a.addEventListener('click', () => {
      if (window.innerWidth <= 860) setMobileSidebar(false);
    });
  });
}
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && sidebar && sidebar.classList.contains('mobile-open')) setMobileSidebar(false);
});
window.addEventListener('resize', () => {
  if (window.innerWidth > 860) setMobileSidebar(false);
});

// ---------- Toast ----------
let toastTimer;
function showToast(message) {
  const toast = document.getElementById('toast');
  const toastMsg = document.getElementById('toastMsg');
  // Certaines pages (ex: connexion.html) n'ont pas de composant toast —
  // on se contente alors de logguer plutôt que de planter l'appelant.
  if (!toast || !toastMsg) {
    console.log('[toast]', message);
    return;
  }
  toastMsg.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2800);
}

// ---------- Afficher / masquer un champ mot de passe ----------
document.querySelectorAll('.password-toggle-btn').forEach(btn => {
  const syncPasswordToggle = (input) => {
    if (!input) return;
    const visible = input.type === 'text';
    btn.setAttribute('aria-pressed', String(visible));
    btn.setAttribute('aria-label', visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe');
    btn.title = visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe';
    btn.classList.toggle('is-visible', visible);
  };
  const target = document.getElementById(btn.dataset.target);
  syncPasswordToggle(target);
  btn.addEventListener('click', () => {
    if (!target) return;
    target.type = target.type === 'password' ? 'text' : 'password';
    syncPasswordToggle(target);
    target.focus({ preventScroll: true });
  });
});

// ---------- Page de connexion (connexion.html) ----------
const loginForm = document.getElementById('loginForm');
if (loginForm) {
  const loginError = document.getElementById('loginError');
  const loginSubmitBtn = loginForm.querySelector('button[type="submit"]');
  const loginEmailInput = document.getElementById('loginEmail');
  const loginPasswordInput = document.getElementById('loginPassword');

  const setLoginLoading = (loading) => {
    if (!loginSubmitBtn) return;
    loginSubmitBtn.disabled = loading;
    loginSubmitBtn.classList.toggle('is-loading', loading);
    loginSubmitBtn.setAttribute('aria-busy', String(loading));
  };

  const showLoginError = (message) => {
    if (!loginError) return;
    const textEl = loginError.querySelector('.login-error-text') || loginError;
    textEl.textContent = message;
    loginError.hidden = false;
  };

  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (loginError) loginError.hidden = true;

    const email = (loginEmailInput?.value || '').trim();
    const password = loginPasswordInput?.value || '';
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

    if (!email || !emailOk) {
      showLoginError('Veuillez saisir une adresse email valide.');
      loginEmailInput?.focus();
      return;
    }
    if (!password) {
      showLoginError('Veuillez saisir votre mot de passe.');
      loginPasswordInput?.focus();
      return;
    }

    setLoginLoading(true);
    try {
      const admin = await adminApi.login(email, password);
      showToast(`Bienvenue, ${admin.displayName}`);
      setTimeout(() => { window.location.href = 'index.html'; }, 500);
    } catch (err) {
      console.error('Échec de connexion:', err.code, err.status, err.message);
      if (err.code === 'NETWORK_ERROR') {
        showLoginError(err.message || 'Impossible de joindre le serveur. Vérifiez votre connexion.');
      } else if (err.code === 'INVALID_CREDENTIALS') {
        showLoginError('Identifiants incorrects. Vérifiez vos informations puis réessayez.');
      } else if (err.code === 'ADMIN_ACCOUNT_DISABLED') {
        showLoginError('Ce compte a été désactivé. Contactez un administrateur.');
      } else {
        showLoginError(`Une erreur est survenue. Veuillez réessayer (${err.code || 'inconnue'}).`);
      }
      setLoginLoading(false);
    }
  });
}

// ---------- Panneau de notifications (cloche topbar) ----------
const notifBtn = document.getElementById('notifBtn');
if (notifBtn) {
  const notifPanel = document.getElementById('notifPanel');
  const notifPing = document.getElementById('notifPing');

  const syncNotif = (open) => {
    notifBtn.setAttribute('aria-expanded', String(open));
    notifPanel.setAttribute('aria-hidden', String(!open));
  };
  syncNotif(notifPanel.classList.contains('open'));

  notifBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const open = !notifPanel.classList.contains('open');
    notifPanel.classList.toggle('open', open);
    syncNotif(open);
  });

  document.addEventListener('click', (e) => {
    if (notifPanel.classList.contains('open') && !notifPanel.contains(e.target) && e.target !== notifBtn) {
      notifPanel.classList.remove('open');
      syncNotif(false);
    }
  });

  document.getElementById('notifClearBtn').addEventListener('click', () => {
    document.querySelectorAll('#notifList .notif-panel-item.unread').forEach(item => item.classList.remove('unread'));
    if (notifPing) notifPing.style.display = 'none';
    showToast('Notifications marquées comme lues');
  });
}

// ---------- Menu déroulant profil (avatar topbar) ----------
const profileBtn = document.getElementById('profileBtn');
if (profileBtn) {
  const profilePanel = document.getElementById('profilePanel');

  // Affiche le vrai admin connecté (nom, initiales, rôle) au lieu des valeurs
  // statiques du HTML — stocké localement par api.js au login/refresh.
  const currentAdmin = adminApi.getCurrentAdmin();
  if (currentAdmin) {
    const initials = currentAdmin.displayName.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
    document.querySelectorAll('.avatar-name, .profile-panel-name').forEach(el => { el.textContent = currentAdmin.displayName; });
    document.querySelectorAll('.avatar-img, .profile-panel-avatar').forEach(el => { el.textContent = initials; });
    const roleEl = document.querySelector('.avatar-role');
    if (roleEl) roleEl.textContent = currentAdmin.isOwner ? 'Admin' : 'Membre';
    const emailEl = document.querySelector('.profile-panel-email');
    if (emailEl) emailEl.textContent = currentAdmin.email;
    const roleBadge = document.querySelector('.profile-panel-role-row .badge');
    if (roleBadge) roleBadge.textContent = currentAdmin.isOwner ? 'Admin' : 'Membre';
    const welcomeEl = document.getElementById('overviewWelcome');
    if (welcomeEl) {
      const firstName = currentAdmin.displayName.split(' ')[0];
      const today = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
      welcomeEl.textContent = `Bienvenue ${firstName} — voici l'activité de Tarteel aujourd'hui, ${today}.`;
    }
  }

  const syncProfile = (open) => {
    profileBtn.setAttribute('aria-expanded', String(open));
    profilePanel.setAttribute('aria-hidden', String(!open));
  };
  syncProfile(profilePanel.classList.contains('open'));

  profileBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const open = !profilePanel.classList.contains('open');
    profilePanel.classList.toggle('open', open);
    syncProfile(open);
  });

  document.addEventListener('click', (e) => {
    if (profilePanel.classList.contains('open') && !profilePanel.contains(e.target) && e.target !== profileBtn) {
      profilePanel.classList.remove('open');
      syncProfile(false);
    }
  });

  const profileThemeLink = document.getElementById('profileThemeLink');
  if (profileThemeLink && themeToggle) {
    profileThemeLink.addEventListener('click', () => {
      themeToggle.click();
      profilePanel.classList.remove('open');
      syncProfile(false);
    });
  }

  const profileLogoutBtn = document.getElementById('profileLogoutBtn');
  if (profileLogoutBtn) {
    profileLogoutBtn.addEventListener('click', () => {
      profilePanel.classList.remove('open');
      syncProfile(false);
      adminApi.logout();
    });
  }
}

// ---------- Tarification réelle (GET/PATCH /backoffice/config) ----------
// Correspondance bouton (data-item) <-> champ backend AppConfig. Le prix
// Premium mensuel/annuel n'a pas de data-item (modale dédiée, voir plus bas).
const PRICING_FIELD_BY_ITEM = {
  familyMonthly: 'premiumFamilyMonthlyPriceEur',
  familyAnnual: 'premiumFamilyYearlyPriceEur',
  pack500: 'gemPack500PriceEur',
  pack3000: 'gemPack3000PriceEur',
  pack7000: 'gemPack7000PriceEur',
  heartsGems: 'gemCostHeartRefill',
  heartsCash: 'heartRefillPriceEur',
  streakFreeze: 'gemCostStreakFreeze',
  doubleXp: 'gemCostDoubleXp',
};

function isGemUnit(unit) {
  return unit === 'gem' || unit === '💎';
}

function formatPricingValue(value, unit) {
  return isGemUnit(unit)
    ? `${ICON_GEM} ${value.toLocaleString('fr-FR')}`
    : value.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
}

/** Recharge tous les affichages de prix (modales fermées) depuis le serveur —
 *  appelé au chargement de la page ET après chaque sauvegarde réussie, pour
 *  ne jamais afficher une valeur locale non confirmée par le backend. */
async function refreshPricingDisplay() {
  const cfg = await adminApi.getAppConfig();
  const p = cfg.pricing;
  if (!p) return;

  const monthlyStr = p.premiumMonthlyPriceEur.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const annualStr = p.premiumYearlyPriceEur.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
  document.querySelectorAll('.js-price-value').forEach(el => { el.textContent = monthlyStr; });
  document.querySelectorAll('.js-annual-value').forEach(el => { el.textContent = annualStr; });

  for (const [item, field] of Object.entries(PRICING_FIELD_BY_ITEM)) {
    const btn = document.querySelector(`.js-edit-item[data-item="${item}"]`);
    const valueEl = document.getElementById(`price-${item}`);
    if (!btn || !valueEl) continue;
    const value = p[field];
    btn.dataset.value = value;
    valueEl.innerHTML = formatPricingValue(value, btn.dataset.unit);
  }
}

// ---------- Modale édition du tarif Premium individuel (Vue d'ensemble + Monétisation) ----------
const priceModalOverlay = document.getElementById('priceModalOverlay');
if (priceModalOverlay) {
  const priceModalSave = document.getElementById('priceModalSave');

  function openPriceModal() { priceModalOverlay.classList.add('open'); }

  document.querySelectorAll('.js-edit-price').forEach(btn => {
    btn.addEventListener('click', openPriceModal);
  });
  document.getElementById('priceModalCancel').addEventListener('click', () => priceModalOverlay.classList.remove('open'));
  priceModalOverlay.addEventListener('click', (e) => { if (e.target === priceModalOverlay) priceModalOverlay.classList.remove('open'); });

  priceModalSave.addEventListener('click', async () => {
    const monthly = Number(document.getElementById('priceInputMonthly').value) || 0;
    const annual = Number(document.getElementById('priceInputAnnual').value) || 0;
    priceModalSave.disabled = true;
    try {
      await adminApi.updateAppConfig({
        premiumMonthlyPriceEur: monthly,
        premiumYearlyPriceEur: annual,
      });
      await refreshPricingDisplay();
      priceModalOverlay.classList.remove('open');
      showToast('Tarif mis à jour avec succès');
    } catch (e) {
      showToast(e?.message || 'Échec de la mise à jour du tarif');
    } finally {
      priceModalSave.disabled = false;
    }
  });
}

// ---------- Modale générique d'édition d'un prix/coût unique (packs de gemmes, coûts en gemmes, achats directs) ----------
const itemPriceModalOverlay = document.getElementById('itemPriceModalOverlay');
if (itemPriceModalOverlay) {
  const itemPriceModalTitle = document.getElementById('itemPriceModalTitle');
  const itemPriceModalLabel = document.getElementById('itemPriceModalLabel');
  const itemPriceInput = document.getElementById('itemPriceInput');
  const itemPriceModalSave = document.getElementById('itemPriceModalSave');
  let currentEditItem = null;

  document.querySelectorAll('.js-edit-item').forEach(btn => {
    btn.addEventListener('click', () => {
      currentEditItem = btn.dataset.item;
      const label = btn.dataset.label;
      const value = btn.dataset.value;
      const unit = btn.dataset.unit;
      const gem = isGemUnit(unit);
      itemPriceModalTitle.textContent = `Modifier « ${label} »`;
      itemPriceModalLabel.innerHTML = gem ? `Coût (${ICON_GEM} gemmes)` : 'Prix (€)';
      itemPriceInput.value = value;
      itemPriceInput.step = gem ? '1' : '0.01';
      itemPriceModalOverlay.classList.add('open');
    });
  });

  document.getElementById('itemPriceModalCancel').addEventListener('click', () => itemPriceModalOverlay.classList.remove('open'));
  itemPriceModalOverlay.addEventListener('click', (e) => { if (e.target === itemPriceModalOverlay) itemPriceModalOverlay.classList.remove('open'); });

  itemPriceModalSave.addEventListener('click', async () => {
    if (!currentEditItem) return;
    const field = PRICING_FIELD_BY_ITEM[currentEditItem];
    const btn = document.querySelector(`.js-edit-item[data-item="${currentEditItem}"]`);
    if (!field || !btn) return;
    const newValue = Number(itemPriceInput.value) || 0;

    itemPriceModalSave.disabled = true;
    try {
      await adminApi.updateAppConfig({ [field]: newValue });
      await refreshPricingDisplay();
      itemPriceModalOverlay.classList.remove('open');
      showToast(`« ${btn.dataset.label} » mis à jour avec succès`);
    } catch (e) {
      showToast(e?.message || 'Échec de la mise à jour');
    } finally {
      itemPriceModalSave.disabled = false;
    }
  });
}

// Charge les VRAIS prix au chargement de la page Monétisation (remplace les
// valeurs figées codées dans le HTML tant que le fetch n'a pas répondu).
if (priceModalOverlay || itemPriceModalOverlay) {
  refreshPricingDisplay().catch(() => { /* garde les valeurs HTML par défaut si hors-ligne */ });
}

// ---------- Compositeur d'annonces (Paramètres) — distinct des rappels automatiques ----------
const announceSendBtn = document.getElementById('announceSendBtn');
if (announceSendBtn) {
  const announceTitleInput = document.getElementById('announceTitle');
  const announceMessageInput = document.getElementById('announceMessage');
  const announceCharCount = document.getElementById('announceCharCount');
  const previewTitle = document.getElementById('previewTitle');
  const previewMessage = document.getElementById('previewMessage');
  const announceAudience = document.getElementById('announceAudience');
  const announceTypeBtns = document.querySelectorAll('.announce-type-btn');
  const announceHistory = document.getElementById('announceHistory');

  const typePlaceholders = {
    feature: { title: 'Nouvelle fonctionnalité disponible !', icon: '<path d="M12 2 3 7v6c0 5 4 8.5 9 9 5-.5 9-4 9-9V7Z"/><path d="m9 12 2 2 4-4"/>', bg: 'var(--accent-dim)', color: 'var(--accent)' },
    maintenance: { title: 'Maintenance prévue', icon: '<circle cx="12" cy="12" r="3"/><path d="M19.4 13a1.65 1.65 0 0 0 .33 1.82"/>', bg: '#F0B25222', color: 'var(--amber)' },
    incident: { title: 'Incident en cours', icon: '<path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/>', bg: '#F0616B22', color: 'var(--red)' },
    info: { title: 'Information', icon: '<circle cx="12" cy="12" r="9"/><path d="M12 16v-4M12 8h.01"/>', bg: 'var(--secondary-dim)', color: 'var(--secondary)' },
  };
  let currentAnnounceType = 'feature';

  function updatePreview() {
    previewTitle.textContent = 'Tarteel';
    previewMessage.textContent = announceMessageInput.value.trim() || 'Votre message apparaîtra ici…';
    announceCharCount.textContent = announceMessageInput.value.length;
  }

  announceMessageInput.addEventListener('input', updatePreview);
  announceTitleInput.addEventListener('input', updatePreview);
  updatePreview();

  announceTypeBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      announceTypeBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentAnnounceType = btn.dataset.type;
      if (!announceTitleInput.value.trim()) {
        announceTitleInput.placeholder = `Ex : ${typePlaceholders[currentAnnounceType].title}`;
      }
    });
  });

  let currentAudience = 'all';
  const audienceLabels = { all: 'tous les utilisateurs', premium: 'les abonnés Premium', free: 'les utilisateurs gratuits' };
  if (announceAudience) {
    announceAudience.addEventListener('click', (e) => {
      const btn = e.target.closest('button');
      if (!btn) return;
      announceAudience.querySelectorAll('button').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentAudience = btn.dataset.audience;
      announceSendBtn.lastChild.textContent = ` Envoyer à ${audienceLabels[currentAudience]}`;
    });
  }

  function renderHistoryEntry(item) {
    const type = typePlaceholders[item.type] || typePlaceholders.info;
    const emptyState = announceHistory.querySelector('.feed-item[data-empty-state]');
    if (emptyState) emptyState.remove();
    const entry = document.createElement('div');
    entry.className = 'feed-item';
    entry.style.cursor = 'default';
    const detail = `${item.sent}/${item.targeted} envoyés${item.disabled ? `, ${item.disabled} token(s) invalide(s)` : ''} — ${item.sentBy}`;
    entry.innerHTML = `
      <span class="feed-icon" style="--fi-bg: ${type.bg}; --fi-color: ${type.color}">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">${type.icon}</svg>
      </span>
      <span class="feed-text"><b>${item.title}</b><br/>${item.message}<br/><small>${detail}</small></span>
      <span class="feed-time">${new Date(item.sentAt).toLocaleString('fr-FR')}</span>
    `;
    announceHistory.appendChild(entry);
  }

  async function loadAnnounceHistory() {
    try {
      const items = await adminApi.listAnnouncements();
      announceHistory.innerHTML = '';
      if (!items.length) {
        announceHistory.innerHTML = '<div class="feed-item" data-empty-state style="cursor:default"><span class="feed-text">Aucune annonce envoyée pour l\'instant.</span></div>';
        return;
      }
      items.forEach(renderHistoryEntry);
    } catch (e) {
      // Historique non bloquant : le composeur reste utilisable hors-ligne.
    }
  }
  loadAnnounceHistory();

  announceSendBtn.addEventListener('click', async () => {
    const title = announceTitleInput.value.trim();
    const message = announceMessageInput.value.trim();
    if (!title || !message) {
      showToast('Ajoutez un titre et un message avant d\'envoyer');
      return;
    }
    announceSendBtn.disabled = true;
    try {
      const result = await adminApi.sendAnnouncement({
        type: currentAnnounceType,
        title,
        message,
        audience: currentAudience,
      });
      showToast(`Notification envoyée à ${result.sent}/${result.targeted} appareil(s) (${audienceLabels[currentAudience]})`);
      announceTitleInput.value = '';
      announceMessageInput.value = '';
      updatePreview();
      await loadAnnounceHistory();
    } catch (e) {
      showToast(e?.message || 'Échec de l\'envoi de la notification');
    } finally {
      announceSendBtn.disabled = false;
    }
  });
}

// ---------- Équipe : correspondance libellé FR -> valeur d'enum AdminModule (API) ----------
const MODULE_ENUM_BY_LABEL = {
  "Vue d'ensemble": 'overview',
  'Utilisateurs': 'users',
  'Contenu': 'content',
  'Monétisation': 'monetization',
  'Analytique': 'analytics',
  'Annonces push': 'push_announcements',
  'Modération': 'moderation',
  'Paramètres — équipe': 'team',
};
const MODULE_LABEL_BY_ENUM = Object.fromEntries(
  Object.entries(MODULE_ENUM_BY_LABEL).map(([label, value]) => [value, label]),
);

const memberColors = ['#6B4DFF,#5638CC', '#F0B252,#C98A2E', '#F0820C,#C96A0A', '#1FA873,#177a52'];

/** Construit la ligne HTML d'un membre (utilisée au chargement de la liste et après invitation). */
function renderMemberRow(member, colorIndex) {
  const initials = member.displayName.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
  const colors = memberColors[colorIndex % memberColors.length];

  const permsHtml = member.isOwner
    ? '<span class="perm-cell full">Accès total — tous les modules</span>'
    : (member.permissions || [])
        .map(p => {
          let label = MODULE_LABEL_BY_ENUM[p.module] || p.module;
          // Le module 'users' couvre aussi Support et Cadeaux côté backend
          // (pas de module dédié) — on le précise pour ne pas induire en erreur.
          if (p.module === 'users') label += ' (+ Support, Cadeaux)';
          if (p.canEdit) return `<span class="perm-cell full">${label} — modifier</span>`;
          if (p.canView) return `<span class="perm-cell partial">${label} — voir</span>`;
          return '';
        })
        .filter(Boolean)
        .join('');

  const item = document.createElement('div');
  item.className = 'feed-item member-row';
  item.style.cursor = 'default';
  item.dataset.memberId = member.id;
  item.dataset.memberName = member.displayName;
  item.innerHTML = `
    <span class="leader-avatar" style="width:32px; height:32px; border-radius:9px; background:linear-gradient(135deg,${colors}); color:#fff;">${initials}</span>
    <span class="feed-text">
      <b>${member.displayName}</b><br/><span style="color:var(--text-3)">${member.email}</span>
      <div class="member-perms">${permsHtml}</div>
    </span>
    <div class="member-row-actions">
      <span class="badge ${member.isOwner ? 'premium' : 'free'}">${member.isOwner ? 'Admin' : 'Membre'}</span>
      <button class="member-pwd-btn js-change-password" data-member-id="${member.id}" data-member="${member.displayName}" title="Modifier le mot de passe" aria-label="Modifier le mot de passe de ${member.displayName}">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="11" width="18" height="10" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
      </button>
    </div>
  `;
  return item;
}

// ---------- Liste de l'équipe : chargée depuis l'API au lieu du HTML statique ----------
const teamMembersList = document.getElementById('teamMembersList');
if (teamMembersList) {
  adminApi.listTeam()
    .then(members => {
      teamMembersList.innerHTML = '';
      members.forEach((member, i) => {
        const row = renderMemberRow(member, i);
        teamMembersList.appendChild(row);
        bindChangePasswordButton(row.querySelector('.js-change-password'));
      });
    })
    .catch(err => showToast(err.message || "Impossible de charger l'équipe"));
}

// ---------- Invitation de membres avec permissions personnalisées (Paramètres) ----------
const inviteModalOverlay = document.getElementById('inviteModalOverlay');
if (inviteModalOverlay) {
  const inviteMemberBtn = document.getElementById('inviteMemberBtn');
  const inviteName = document.getElementById('inviteName');
  const inviteEmail = document.getElementById('inviteEmail');
  const invitePassword = document.getElementById('invitePassword');
  const inviteSaveBtn = document.getElementById('inviteModalSave');
  let memberColorIndex = teamMembersList ? teamMembersList.children.length : 0;

  function resetInviteForm() {
    inviteName.value = '';
    inviteEmail.value = '';
    invitePassword.value = '';
    inviteModalOverlay.querySelectorAll('.perm-grid-row').forEach(row => {
      const view = row.querySelector('.perm-view');
      const edit = row.querySelector('.perm-edit');
      if (!view.disabled) view.checked = false;
      if (!edit.disabled) edit.checked = false;
    });
    // Vue d'ensemble reste toujours visible par défaut
    const overviewRow = inviteModalOverlay.querySelector('.perm-grid-row[data-module="Vue d\'ensemble"]');
    if (overviewRow) overviewRow.querySelector('.perm-view').checked = true;
  }

  inviteMemberBtn.addEventListener('click', () => {
    resetInviteForm();
    inviteModalOverlay.classList.add('open');
  });
  document.getElementById('inviteModalCancel').addEventListener('click', () => inviteModalOverlay.classList.remove('open'));
  inviteModalOverlay.addEventListener('click', (e) => { if (e.target === inviteModalOverlay) inviteModalOverlay.classList.remove('open'); });

  // Cocher "Modifier" coche automatiquement "Voir" (on ne peut pas modifier sans voir)
  inviteModalOverlay.querySelectorAll('.perm-edit').forEach(editBox => {
    editBox.addEventListener('change', () => {
      if (editBox.checked) {
        const row = editBox.closest('.perm-grid-row');
        row.querySelector('.perm-view').checked = true;
      }
    });
  });
  // Décocher "Voir" décoche automatiquement "Modifier"
  inviteModalOverlay.querySelectorAll('.perm-view').forEach(viewBox => {
    viewBox.addEventListener('change', () => {
      if (!viewBox.checked) {
        const row = viewBox.closest('.perm-grid-row');
        const editBox = row.querySelector('.perm-edit');
        if (!editBox.disabled) editBox.checked = false;
      }
    });
  });

  inviteSaveBtn.addEventListener('click', async () => {
    const name = inviteName.value.trim();
    const email = inviteEmail.value.trim();
    const password = invitePassword.value;
    if (!name || !email) {
      showToast('Renseignez un nom et un email avant d\'inviter');
      return;
    }
    if (!password || password.length < 8) {
      showToast('Le mot de passe doit contenir au moins 8 caractères');
      return;
    }

    const permissions = [];
    inviteModalOverlay.querySelectorAll('.perm-grid-row').forEach(row => {
      const label = row.dataset.module;
      const module = MODULE_ENUM_BY_LABEL[label];
      const canView = row.querySelector('.perm-view').checked;
      const canEdit = row.querySelector('.perm-edit').checked;
      if (canView || canEdit) permissions.push({ module, canView: canView || canEdit, canEdit });
    });

    if (permissions.length === 0) {
      showToast('Cochez au moins un module avant d\'inviter');
      return;
    }

    inviteSaveBtn.disabled = true;
    try {
      // Le compte est créé immédiatement côté serveur, avec l'email et le mot de passe choisis.
      const member = await adminApi.invite(email, password, name, permissions);
      member.permissions = permissions.map(p => ({ module: p.module, canView: p.canView, canEdit: p.canEdit }));

      if (teamMembersList) {
        const row = renderMemberRow(member, memberColorIndex++);
        teamMembersList.appendChild(row);
        bindChangePasswordButton(row.querySelector('.js-change-password'));
      }

      inviteModalOverlay.classList.remove('open');

      // Le lien d'invitation renvoie simplement vers la page de connexion : la personne
      // s'y connecte avec l'email et le mot de passe que l'Admin vient de définir.
      const inviteLink = `${window.location.origin}${window.location.pathname.replace(/[^/]*$/, '')}connexion.html`;
      openInviteLinkModal(name, inviteLink);
    } catch (err) {
      showToast(err.code === 'ADMIN_EMAIL_TAKEN' ? 'Cet email est déjà utilisé' : (err.message || "Échec de l'invitation"));
    } finally {
      inviteSaveBtn.disabled = false;
    }
  });
}

// ---------- Modal "lien d'invitation" affiché après création d'un membre ----------
const inviteLinkModalOverlay = document.getElementById('inviteLinkModalOverlay');
function openInviteLinkModal(name, link) {
  if (!inviteLinkModalOverlay) {
    showToast(`${name} a été invité — transmettez-lui ses identifiants`);
    return;
  }
  document.getElementById('inviteLinkModalText').textContent =
    `${name} a été créé. Transmettez-lui ce lien ainsi que l'email et le mot de passe que vous avez définis — il pourra se connecter directement.`;
  document.getElementById('inviteLinkInput').value = link;
  inviteLinkModalOverlay.classList.add('open');
}
if (inviteLinkModalOverlay) {
  document.getElementById('inviteLinkModalClose').addEventListener('click', () => inviteLinkModalOverlay.classList.remove('open'));
  inviteLinkModalOverlay.addEventListener('click', (e) => { if (e.target === inviteLinkModalOverlay) inviteLinkModalOverlay.classList.remove('open'); });
  document.getElementById('inviteLinkCopyBtn').addEventListener('click', () => {
    const input = document.getElementById('inviteLinkInput');
    input.select();
    navigator.clipboard?.writeText(input.value).then(() => showToast('Lien copié dans le presse-papiers'));
  });
}

// ---------- Modal "modifier le mot de passe" (Admin uniquement, pour n'importe quel membre) ----------
const passwordModalOverlay = document.getElementById('passwordModalOverlay');
let currentPasswordMemberId = null;
let currentPasswordMemberName = null;
if (passwordModalOverlay) {
  const newPasswordInput = document.getElementById('newPasswordInput');
  const passwordSaveBtn = document.getElementById('passwordModalSave');
  document.getElementById('passwordModalCancel').addEventListener('click', () => passwordModalOverlay.classList.remove('open'));
  passwordModalOverlay.addEventListener('click', (e) => { if (e.target === passwordModalOverlay) passwordModalOverlay.classList.remove('open'); });

  passwordSaveBtn.addEventListener('click', async () => {
    const newPassword = newPasswordInput.value;
    if (!newPassword || newPassword.length < 8) {
      showToast('Le mot de passe doit contenir au moins 8 caractères');
      return;
    }
    if (!currentPasswordMemberId) return;

    passwordSaveBtn.disabled = true;
    try {
      await adminApi.setMemberPassword(currentPasswordMemberId, newPassword);
      passwordModalOverlay.classList.remove('open');
      newPasswordInput.value = '';
      showToast(`Mot de passe de ${currentPasswordMemberName} mis à jour`);
    } catch (err) {
      showToast(err.message || 'Échec de la mise à jour du mot de passe');
    } finally {
      passwordSaveBtn.disabled = false;
    }
  });
}

function bindChangePasswordButton(btn) {
  if (!btn || !passwordModalOverlay) return;
  btn.addEventListener('click', () => {
    currentPasswordMemberId = btn.dataset.memberId;
    currentPasswordMemberName = btn.dataset.member;
    document.getElementById('passwordModalTitle').textContent = `Modifier le mot de passe de ${currentPasswordMemberName}`;
    document.getElementById('newPasswordInput').value = '';
    passwordModalOverlay.classList.add('open');
  });
}

// ---------- Modal "changer MON mot de passe" (n'importe quel membre, pour lui-même) ----------
const ownPasswordModalOverlay = document.getElementById('ownPasswordModalOverlay');
if (ownPasswordModalOverlay) {
  const currentInput = document.getElementById('ownCurrentPasswordInput');
  const newInput = document.getElementById('ownNewPasswordInput');
  const saveBtn = document.getElementById('ownPasswordModalSave');

  function openOwnPasswordModal() {
    currentInput.value = '';
    newInput.value = '';
    ownPasswordModalOverlay.classList.add('open');
  }

  const openLink = document.getElementById('profileChangePasswordLink');
  if (openLink) openLink.addEventListener('click', (e) => { e.preventDefault(); openOwnPasswordModal(); });
  if (location.hash === '#account-security') openOwnPasswordModal();

  document.getElementById('ownPasswordModalCancel').addEventListener('click', () => ownPasswordModalOverlay.classList.remove('open'));
  ownPasswordModalOverlay.addEventListener('click', (e) => { if (e.target === ownPasswordModalOverlay) ownPasswordModalOverlay.classList.remove('open'); });

  saveBtn.addEventListener('click', async () => {
    const currentPassword = currentInput.value;
    const newPassword = newInput.value;
    if (!currentPassword) {
      showToast('Saisissez votre mot de passe actuel');
      return;
    }
    if (!newPassword || newPassword.length < 8) {
      showToast('Le nouveau mot de passe doit contenir au moins 8 caractères');
      return;
    }
    saveBtn.disabled = true;
    try {
      await adminApi.changeOwnPassword(currentPassword, newPassword);
      ownPasswordModalOverlay.classList.remove('open');
      showToast('Mot de passe mis à jour');
    } catch (err) {
      showToast(err.message || 'Échec de la mise à jour du mot de passe');
    } finally {
      saveBtn.disabled = false;
    }
  });
}

// ---------- Journal d'activité de l'équipe (Paramètres) ----------
const activityLogFilter = document.getElementById('activityLogFilter');
const activityLogList = document.getElementById('activityLogList');

// Icône + libellé français par code d'action renvoyé par l'API.
const ACTIVITY_ACTION_META = {
  login: { icon: 'login', text: (m) => `<b>${m}</b> s'est connecté(e)` },
  logout: { icon: 'logout', text: (m) => `<b>${m}</b> s'est déconnecté(e)` },
  'team.member_invited': { icon: 'action', text: (m, log) => `<b>${m}</b> a invité ${log.metadata?.email || 'un membre'}` },
  'team.password_reset': { icon: 'danger', text: (m, log) => `<b>${m}</b> a réinitialisé le mot de passe de ${log.metadata?.targetEmail || 'un membre'}` },
  'team.permissions_updated': { icon: 'action', text: (m) => `<b>${m}</b> a modifié des permissions d'équipe` },
  'account.password_changed': { icon: 'action', text: (m) => `<b>${m}</b> a changé son mot de passe` },
};

function formatActivityTime(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) + ', ' +
    d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}

function renderActivityLogs(logs) {
  if (!activityLogList) return;
  if (logs.length === 0) {
    activityLogList.innerHTML = '<div class="activity-log-row" style="color:var(--text-3); font-size:12.5px;">Aucune activité pour le moment.</div>';
    return;
  }
  activityLogList.innerHTML = logs.map(log => {
    const meta = ACTIVITY_ACTION_META[log.action] || { icon: 'action', text: (m) => `<b>${m}</b> — ${log.action}` };
    const memberName = log.adminUser?.displayName || 'Un membre';
    const iconSvg = {
      login: '<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><path d="M10 17l5-5-5-5"/><path d="M15 12H3"/>',
      logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/>',
      action: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
      danger: '<circle cx="12" cy="12" r="9"/><path d="m5.5 5.5 13 13"/>',
    }[meta.icon];
    return `
      <div class="activity-log-row" data-member="${memberName}">
        <span class="activity-log-icon ${meta.icon}">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">${iconSvg}</svg>
        </span>
        <div class="activity-log-info">
          <div class="activity-log-text">${meta.text(memberName, log)}</div>
          ${log.ipAddress ? `<div class="activity-log-meta">Depuis ${log.ipAddress}</div>` : ''}
        </div>
        <span class="activity-log-time">${formatActivityTime(log.createdAt)}</span>
      </div>
    `;
  }).join('');
}

if (activityLogList) {
  adminApi.listActivity('all')
    .then(logs => {
      renderActivityLogs(logs);
      // Construit le filtre par membre à partir des logs réellement présents.
      const names = [...new Set(logs.map(l => l.adminUser?.displayName).filter(Boolean))];
      if (activityLogFilter && names.length > 1) {
        names.forEach(name => {
          const btn = document.createElement('button');
          btn.dataset.member = name;
          btn.textContent = name;
          activityLogFilter.appendChild(btn);
        });
      }
    })
    .catch(err => {
      activityLogList.innerHTML = `<div class="activity-log-row" style="color:var(--text-3); font-size:12.5px;">${err.message || 'Impossible de charger le journal.'}</div>`;
    });
}

if (activityLogFilter) {
  activityLogFilter.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    activityLogFilter.querySelectorAll('button').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const member = btn.dataset.member;
    document.querySelectorAll('#activityLogList .activity-log-row').forEach(row => {
      row.hidden = member !== 'all' && row.dataset.member !== member;
    });
  });
}

// ---------- Interrupteurs génériques (Monétisation / Paramètres) ----------
document.querySelectorAll('.switch').forEach(sw => {
  if (sw.id === 'eventPremiumSwitch') return; // géré séparément avec confirmation
  if (sw.id === 'paymentsEnabledSwitch') return; // réel, branché sur /backoffice/config (voir plus bas)
  if (sw.id === 'emailVerificationEnabledSwitch') return; // réel, branché sur /backoffice/config (voir plus bas)
  // Réels, branchés sur /backoffice/config (voir « Fonctions entre amis » plus bas). Sans cette
  // exclusion, ce gestionnaire basculait l'interrupteur AVANT le vrai : celui-ci lisait l'état
  // déjà inversé et envoyait la valeur contraire (friendsEnabled: false au lieu de true).
  if (sw.id === 'friendsEnabledSwitch' || sw.id === 'challengeRewardsSwitch') return;
  sw.addEventListener('click', () => {
    sw.classList.toggle('on');
    const isOn = sw.classList.contains('on');
    sw.setAttribute('aria-pressed', String(isOn));
    const label = sw.closest('.toggle-row').querySelector('.toggle-row-title').textContent;
    showToast(`${label} ${isOn ? 'activé' : 'désactivé'}`);
  });
});

// ---------- Paiements visibles dans l'app (réel, GET/PATCH /backoffice/config) ----------
const paymentsEnabledSwitch = document.getElementById('paymentsEnabledSwitch');
if (paymentsEnabledSwitch) {
  const sub = document.getElementById('paymentsToggleSub');
  const applyState = (enabled) => {
    paymentsEnabledSwitch.classList.toggle('on', enabled);
    paymentsEnabledSwitch.setAttribute('aria-pressed', String(enabled));
    if (sub) {
      sub.textContent = enabled
        ? 'Visibles — les utilisateurs voient les offres Premium, gemmes, etc.'
        : 'Masqués — aucun bouton de paiement visible dans l\'app (ex: revue store en cours)';
    }
  };

  adminApi.getAppConfig()
    .then((cfg) => {
      applyState(cfg.paymentsEnabled);
      paymentsEnabledSwitch.disabled = false;
    })
    .catch(() => {
      if (sub) sub.textContent = 'Impossible de charger ce réglage';
    });

  paymentsEnabledSwitch.addEventListener('click', async () => {
    const next = !paymentsEnabledSwitch.classList.contains('on');
    paymentsEnabledSwitch.disabled = true;
    try {
      const cfg = await adminApi.updateAppConfig({ paymentsEnabled: next });
      applyState(cfg.paymentsEnabled);
      showToast(`Paiements ${cfg.paymentsEnabled ? 'réactivés' : 'masqués'} dans l'app`);
    } catch (e) {
      showToast(e?.message || 'Échec de la mise à jour');
    } finally {
      paymentsEnabledSwitch.disabled = false;
    }
  });
}

// ---------- Vérification d'email à l'inscription (réel, GET/PATCH /backoffice/config) ----------
// ON : un code à 4 chiffres est envoyé par email à l'inscription, le compte
// n'a pas de session tant qu'il n'est pas confirmé. OFF : comportement
// d'avant la fonctionnalité, compte utilisable immédiatement. L'état est figé
// PAR COMPTE au moment de l'inscription — changer ce switch n'affecte jamais
// rétroactivement un compte déjà créé, ni pour le bloquer ni pour le débloquer.
const emailVerificationEnabledSwitch = document.getElementById('emailVerificationEnabledSwitch');
if (emailVerificationEnabledSwitch) {
  const sub = document.getElementById('emailVerificationToggleSub');
  const applyState = (enabled) => {
    emailVerificationEnabledSwitch.classList.toggle('on', enabled);
    emailVerificationEnabledSwitch.setAttribute('aria-pressed', String(enabled));
    if (sub) {
      sub.textContent = enabled
        ? 'Activé — un code de confirmation est envoyé par email à chaque inscription'
        : 'Désactivé — les comptes sont créés et utilisables directement, sans vérification';
    }
  };

  adminApi.getAppConfig()
    .then((cfg) => {
      applyState(cfg.emailVerificationEnabled);
      emailVerificationEnabledSwitch.disabled = false;
    })
    .catch(() => {
      if (sub) sub.textContent = 'Impossible de charger ce réglage';
    });

  emailVerificationEnabledSwitch.addEventListener('click', async () => {
    const next = !emailVerificationEnabledSwitch.classList.contains('on');
    emailVerificationEnabledSwitch.disabled = true;
    try {
      const cfg = await adminApi.updateAppConfig({ emailVerificationEnabled: next });
      applyState(cfg.emailVerificationEnabled);
      showToast(`Vérification d'email ${cfg.emailVerificationEnabled ? 'activée' : 'désactivée'}`);
    } catch (e) {
      showToast(e?.message || 'Échec de la mise à jour');
    } finally {
      emailVerificationEnabledSwitch.disabled = false;
    }
  });
}

// ---------- Premium gratuit pour tous (événement type Ramadan, page Cadeaux) ----------
// Réel, branché sur AppConfig.globalPremiumPromoActive (GET/PATCH /backoffice/config) :
// contrairement à l'ancien mécanisme (bulk-grant individuel figé au moment du
// clic), c'est un INTERRUPTEUR persistant — réévalué à chaque connexion d'un
// utilisateur (voir me.service.ts::syncUserState côté backend). Ça veut dire
// qu'un compte créé PENDANT que c'est actif a aussi Premium automatiquement,
// et que la désactivation coupe TOUT LE MONDE instantanément (sauf les vrais
// abonnés payants, jamais touchés) — sans boucle sur chaque utilisateur ici.
const eventPremiumSwitch = document.getElementById('eventPremiumSwitch');
if (eventPremiumSwitch) {
  const eventPremiumModalOverlay = document.getElementById('eventPremiumModalOverlay');
  const eventPremiumModalTitle = document.getElementById('eventPremiumModalTitle');
  const eventPremiumModalBody = document.getElementById('eventPremiumModalBody');
  const eventPremiumModalConfirm = document.getElementById('eventPremiumModalConfirm');
  const eventPremiumStatus = document.getElementById('eventPremiumStatus');
  const eventPremiumCard = eventPremiumSwitch.closest('.event-premium-card');
  const fmt = new Intl.NumberFormat('fr-FR');

  const applyState = (active) => {
    eventPremiumSwitch.classList.toggle('on', active);
    eventPremiumSwitch.setAttribute('aria-pressed', String(active));
    eventPremiumStatus.textContent = active ? 'Activé pour tous' : 'Désactivé';
    eventPremiumCard.classList.toggle('active', active);
  };

  adminApi.getAppConfig()
    .then((cfg) => {
      applyState(cfg.globalPremiumPromoActive);
      eventPremiumSwitch.disabled = false;
    })
    .catch(() => {
      eventPremiumStatus.textContent = 'Impossible de charger ce réglage';
    });

  eventPremiumSwitch.addEventListener('click', async () => {
    const willActivate = !eventPremiumSwitch.classList.contains('on');
    if (willActivate) {
      eventPremiumModalTitle.textContent = 'Activer Premium pour tous les utilisateurs ?';
      eventPremiumModalBody.textContent = 'Chargement des chiffres réels…';
      eventPremiumModalConfirm.textContent = 'Activer';
      eventPremiumModalOverlay.classList.add('open');
      try {
        const { pagination } = await adminApi.listUsers({ status: 'free', page: 1, pageSize: 1 });
        eventPremiumModalBody.textContent = `${fmt.format(pagination.total)} utilisateur(s) actuellement gratuit(s) auront un accès Premium complet sans facturation, y compris les NOUVEAUX inscrits tant que c'est actif, jusqu'à désactivation manuelle. Les abonnements payants existants ne sont pas affectés.`;
      } catch {
        eventPremiumModalBody.textContent = "Les utilisateurs actuellement gratuits auront un accès Premium complet sans facturation, y compris les nouveaux inscrits tant que c'est actif, jusqu'à désactivation manuelle. Les abonnements payants existants ne sont pas affectés.";
      }
      return;
    }
    eventPremiumModalTitle.textContent = 'Désactiver Premium gratuit pour tous ?';
    eventPremiumModalBody.textContent = "Tous les utilisateurs qui avaient Premium via ce geste le perdront instantanément. Les abonnés ayant réellement payé ne sont jamais touchés.";
    eventPremiumModalConfirm.textContent = 'Désactiver';
    eventPremiumModalOverlay.classList.add('open');
  });

  document.getElementById('eventPremiumModalCancel').addEventListener('click', () => eventPremiumModalOverlay.classList.remove('open'));
  eventPremiumModalOverlay.addEventListener('click', (e) => { if (e.target === eventPremiumModalOverlay) eventPremiumModalOverlay.classList.remove('open'); });

  eventPremiumModalConfirm.addEventListener('click', async () => {
    const willActivate = !eventPremiumSwitch.classList.contains('on');
    eventPremiumModalConfirm.disabled = true;
    const originalLabel = eventPremiumModalConfirm.textContent;
    eventPremiumModalConfirm.textContent = 'En cours…';
    try {
      const cfg = await adminApi.updateAppConfig({ globalPremiumPromoActive: willActivate });
      applyState(cfg.globalPremiumPromoActive);
      showToast(cfg.globalPremiumPromoActive ? 'Premium gratuit activé pour tous' : 'Premium gratuit désactivé pour tous');
      eventPremiumModalOverlay.classList.remove('open');
    } catch (err) {
      showToast(err.message || "Échec de l'opération");
    } finally {
      eventPremiumModalConfirm.disabled = false;
      eventPremiumModalConfirm.textContent = originalLabel;
    }
  });
}

// =========================================================
// Page : Vue d'ensemble — connectée aux vrais endpoints
// backoffice/analytics, /content, /monetisation, /users
// =========================================================

const overviewSignupsChart = document.getElementById('overviewSignupsChart');
const rangeLabels = { '7j': '7 derniers jours', '30j': '30 derniers jours', '90j': '90 derniers jours' };
const rangeDays = { '7j': 7, '30j': 30, '90j': 90 };
const rangeToggle = document.getElementById('rangeToggle');

function renderOverviewSignupsChart(series) {
  renderKpiSparkline('kpiOverviewSignupsChart', series.map((d) => d.count || 0));
  if (!overviewSignupsChart) return;
  renderAreaChart(overviewSignupsChart, (series || []).map((d) => ({
    label: new Date(d.date).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' }),
    count: d.count,
  })), 'inscription', { color: 'var(--chart-1)', color2: 'var(--chart-2)' });
}

async function loadOverviewSignupsChart(rangeKey) {
  if (!overviewSignupsChart) return;
  try {
    const series = await adminApi.getSignupsTimeseries(rangeDays[rangeKey] || 30);
    renderOverviewSignupsChart(series);
  } catch {
    overviewSignupsChart.innerHTML = '<div class="content-meta">Erreur de chargement.</div>';
  }
}

if (rangeToggle) {
  rangeToggle.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    rangeToggle.querySelectorAll('button').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('chartRangeLabel').textContent = rangeLabels[btn.dataset.range];
    loadOverviewSignupsChart(btn.dataset.range);
  });
}

// Filtre utilisateurs (aperçu de la table sur la vue d'ensemble)
const userFilter = document.getElementById('userFilter');
const globalSearch = document.getElementById('globalSearch');

function filterUsersOverview(query) {
  const q = query.trim().toLowerCase();
  const rows = document.querySelectorAll('#usersTable tbody tr[data-user-id]');
  let visible = 0;
  rows.forEach(row => {
    const match = (row.dataset.name || '').toLowerCase().includes(q) || (row.dataset.email || '').toLowerCase().includes(q);
    row.classList.toggle('row-hidden', !match);
    if (match) visible++;
  });
  const footLabel = document.getElementById('tableFootLabel');
  if (footLabel) {
    footLabel.textContent = q
      ? `${visible} résultat(s) parmi les ${rows.length} derniers inscrits`
      : `Affichage des ${rows.length} derniers inscrits · voir la page Utilisateurs pour la liste complète`;
  }
}

if (userFilter) {
  userFilter.addEventListener('input', () => filterUsersOverview(userFilter.value));
}
if (globalSearch) {
  globalSearch.addEventListener('input', () => {
    if (userFilter) userFilter.value = globalSearch.value;
    filterUsersOverview(globalSearch.value);
  });
}

// Actions ligne (voir / bannir) sur l'aperçu de la table — mêmes helpers que la page Utilisateurs
const overviewUsersBody = document.getElementById('overviewUsersBody');
let overviewUsersById = new Map();

function renderOverviewUsersRows(users) {
  if (!overviewUsersBody) return;
  overviewUsersById = new Map(users.map(u => [u.id, u]));
  if (users.length === 0) {
    overviewUsersBody.innerHTML = '<tr class="table-empty-row"><td colspan="7"><div class="table-empty-state"><span class="table-empty-icon">◎</span><span>Aucun utilisateur trouvé.</span></div></td></tr>';
    return;
  }
  overviewUsersBody.innerHTML = users.map(u => {
    const colors = avatarColorsFor(u.id).split(',');
    return `
    <tr class="user-row" data-user-id="${u.id}" data-name="${u.displayName}" data-email="${u.email}" data-premium="${u.isPremium ? '1' : '0'}" data-banned="${u.isBanned ? '1' : '0'}">
      <td>
        <div class="u-cell">
          <span class="u-avatar" style="--u-c1:${colors[0]}; --u-c2:${colors[1]}"><span class="u-avatar-text">${u.avatarInitials}</span></span>
          <div class="u-ident">
            <div class="u-name" title="${u.displayName}">${u.displayName}</div>
            <div class="u-email" title="${u.email}">${u.email}</div>
          </div>
        </div>
      </td>
      <td><span class="xp-val" title="${u.xp.toLocaleString('fr-FR')} XP"><span class="xp-val-num">${u.xp.toLocaleString('fr-FR')}</span><span class="xp-val-unit">XP</span></span></td>
      <td><span class="streak-val">${ICON_FLAME} <span class="streak-val-num">${u.streak}</span></span></td>
      <td><span class="hearts-val">${heartsHtml(u.hearts)}</span></td>
      <td>${statusBadge(u.isPremium)}</td>
      <td>${activityDot(u.isBanned)}</td>
      <td class="td-actions">${actionsHtml(u.isBanned)}</td>
    </tr>
  `;}).join('');
}

if (overviewUsersBody) {
  overviewUsersBody.addEventListener('click', async (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    const row = btn.closest('tr');
    const userId = row.dataset.userId;
    const user = overviewUsersById.get(userId);
    if (btn.classList.contains('act-view')) {
      window.location.href = `utilisateurs.html?q=${encodeURIComponent(row.dataset.name)}`;
    } else if (btn.classList.contains('act-ban')) {
      try {
        await adminApi.banUser(userId);
        showToast(`${user.displayName} a été banni`);
        loadOverviewUsers();
      } catch (err) {
        showToast(err.message || 'Échec du bannissement');
      }
    } else if (btn.classList.contains('act-unban')) {
      try {
        await adminApi.unbanUser(userId);
        showToast(`${user.displayName} a été réactivé`);
        loadOverviewUsers();
      } catch (err) {
        showToast(err.message || 'Échec de la réactivation');
      }
    }
  });
}

async function loadOverviewUsers() {
  if (!overviewUsersBody) return;
  try {
    const { users, pagination } = await adminApi.listUsers({ page: 1, pageSize: 5 });
    renderOverviewUsersRows(users);
    const totalLabel = document.getElementById('overviewUsersTotalLabel');
    if (totalLabel) totalLabel.textContent = `${pagination.total.toLocaleString('fr-FR')} comptes au total`;
    const footLabel = document.getElementById('tableFootLabel');
    if (footLabel) footLabel.textContent = `Affichage des ${users.length} derniers inscrits · voir la page Utilisateurs pour la liste complète`;
  } catch (err) {
    overviewUsersBody.innerHTML = `<tr class="table-empty-row"><td colspan="7"><div class="table-empty-state is-error"><span class="table-empty-icon">⚠</span><span>${err.message || 'Impossible de charger les utilisateurs.'}</span></div></td></tr>`;
  }
}

function renderOverviewFeed(users) {
  const feedList = document.getElementById('feedList');
  if (!feedList) return;
  if (users.length === 0) {
    feedList.innerHTML = '<div class="feed-item"><span class="feed-text">Aucune inscription récente.</span></div>';
    return;
  }
  feedList.innerHTML = users.map((u) => {
    const date = new Date(u.createdAt);
    const time = date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    return `
    <div class="feed-item">
      <span class="feed-icon" style="--fi-bg: var(--accent-dim); --fi-color: var(--accent)">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6M22 11h-6"/></svg>
      </span>
      <span class="feed-text"><b>${u.displayName}</b> s'est inscrit</span>
      <span class="feed-time">${time}</span>
    </div>`;
  }).join('');
}

function renderOverviewLeaderboard(users) {
  const leaderList = document.getElementById('leaderList');
  const sub = document.getElementById('leaderListSub');
  if (!leaderList) return;
  if (sub) sub.textContent = `Top ${users.length} utilisateurs par série`;
  if (users.length === 0) {
    leaderList.innerHTML = '<div class="leader-item"><span class="leader-name">Aucune série en cours.</span></div>';
    return;
  }
  leaderList.innerHTML = users.map((u, i) => `
    <div class="leader-item">
      <span class="leader-rank">${i + 1}</span>
      <span class="leader-avatar">${u.avatarInitials}</span>
      <span class="leader-name">${u.displayName}</span>
      ${leagueBadge(u.leagueTier ? { tier: u.leagueTier } : null)}
      <span class="leader-streak">${ICON_FLAME} ${u.streak}</span>
    </div>
  `).join('');
}

function renderOverviewDonut(activePremium, totalUsers) {
  const free = Math.max(0, totalUsers - activePremium);
  const premiumPct = totalUsers > 0 ? Math.round((activePremium / totalUsers) * 100) : 0;
  const freePct = 100 - premiumPct;
  const circumference = 477.5;
  const arc = document.getElementById('donutPremiumArc');
  if (arc) arc.setAttribute('stroke-dasharray', `${(premiumPct / 100) * circumference} ${circumference}`);
  const freeArc = document.getElementById('donutFreeArc');
  if (freeArc) {
    // Démarre là où l'arc Premium se termine (tous deux partent du même point
    // en haut avec rotate(-90) — sans ce décalage supplémentaire les deux arcs
    // se superposeraient au lieu de se compléter bout à bout).
    freeArc.setAttribute('stroke-dasharray', `${(freePct / 100) * circumference} ${circumference}`);
    freeArc.setAttribute('transform', `rotate(${-90 + (premiumPct / 100) * 360} 100 100)`);
  }
  const freePctText = document.getElementById('donutFreePct');
  if (freePctText) freePctText.textContent = `${freePct}%`;
  const freePctLabel = document.getElementById('donutFreePctLabel');
  if (freePctLabel) freePctLabel.textContent = `${freePct}%`;
  const premiumPctLabel = document.getElementById('donutPremiumPctLabel');
  if (premiumPctLabel) premiumPctLabel.textContent = `${premiumPct}%`;
  const freeCount = document.getElementById('donutFreeCount');
  if (freeCount) freeCount.textContent = free.toLocaleString('fr-FR');
  const premiumCount = document.getElementById('donutPremiumCount');
  if (premiumCount) premiumCount.textContent = activePremium.toLocaleString('fr-FR');
}

function animateKpiValue(el, target, { formatter = (v) => String(Math.round(v)), duration = 900 } = {}) {
  if (!el) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const from = Number(el.dataset.kpiValue || 0);
  el.dataset.kpiValue = String(target);
  if (reduce || !Number.isFinite(from) || !Number.isFinite(target)) {
    el.textContent = formatter(target);
    return;
  }
  const start = performance.now();
  const tick = (now) => {
    const p = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - p, 3);
    const val = from + (target - from) * eased;
    el.textContent = formatter(p === 1 ? target : val);
    if (p < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

function setKpiDelta(id, delta, { suffix = '%', invert = false } = {}) {
  const el = document.getElementById(id);
  if (!el) return;
  if (delta === null || delta === undefined || Number.isNaN(delta)) { el.textContent = ''; el.className = 'kpi-delta'; return; }
  const flat = Math.abs(delta) < 0.05;
  const up = delta > 0;
  const good = invert ? !up : up;
  el.className = `kpi-delta ${flat ? '' : good ? 'up' : 'down'}`.trim();
  const arrow = flat ? '→' : up ? '↑' : '↓';
  const value = Math.abs(delta);
  const formatted = Number.isInteger(value) ? String(value) : value.toFixed(1);
  el.textContent = `${arrow} ${formatted}${suffix}`;
}

function setKpiProgress(id, pct) {
  const el = document.getElementById(id);
  if (!el) return;
  const safe = Math.max(0, Math.min(100, Number(pct) || 0));
  el.style.width = `${safe}%`;
}

function renderKpiSparkline(id, points = []) {
  const el = document.getElementById(id);
  if (!el) return;
  if (!points.length) { el.innerHTML = ''; return; }
  const w = 320, h = 72, pad = 6;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = max - min || 1;
  const coords = points.map((p, i) => {
    const x = (i / Math.max(1, points.length - 1)) * w;
    const y = h - pad - ((p - min) / span) * (h - pad * 2);
    return [x, y];
  });
  const line = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c[0].toFixed(2)} ${c[1].toFixed(2)}`).join(' ');
  const area = `${line} L ${w} ${h} L 0 ${h} Z`;
  const last = coords[coords.length - 1];
  el.innerHTML = `
    <svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="${id}-g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="currentColor" stop-opacity="0.28"/>
          <stop offset="100%" stop-color="currentColor" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <path d="${area}" fill="url(#${id}-g)" stroke="none"></path>
      <path d="${line}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"></path>
      <circle cx="${last[0].toFixed(2)}" cy="${last[1].toFixed(2)}" r="4" fill="currentColor"></circle>
    </svg>`;
}

async function refreshOverviewPage() {
  const fmt = new Intl.NumberFormat('fr-FR');
  try {
    const [analytics, monetisation, content, topStreaks] = await Promise.all([
      adminApi.getAnalyticsSummary(),
      adminApi.getMonetisationSummary(),
      adminApi.getContentSummary(),
      adminApi.getTopStreaks(5),
    ]);

    animateKpiValue(document.getElementById('kpiOverviewUsers'), analytics.totalUsers, { formatter: (v) => fmt.format(Math.round(v)) });
    setKpiDelta('kpiOverviewUsersDelta', analytics.signups7d > 0 ? analytics.signups7d : null, { suffix: ' 7j' });
    setKpiProgress('kpiOverviewUsersProgress', analytics.totalUsers ? (analytics.dau / analytics.totalUsers) * 100 : 0);
    const kpiUsersSub = document.getElementById('kpiOverviewUsersSub');
    if (kpiUsersSub) kpiUsersSub.textContent = `${fmt.format(analytics.dau)} actifs aujourd’hui · ${analytics.totalUsers ? Math.round((analytics.dau / analytics.totalUsers) * 100) : 0}% DAU`;

    const weeklyAvg = analytics.signups30d / 4.2857;
    const signupsDelta = weeklyAvg > 0 ? ((analytics.signups7d - weeklyAvg) / weeklyAvg) * 100 : null;
    animateKpiValue(document.getElementById('kpiOverviewSignups'), analytics.signups7d, { formatter: (v) => fmt.format(Math.round(v)) });
    setKpiDelta('kpiOverviewSignupsDelta', signupsDelta, { suffix: '%' });
    setKpiProgress('kpiOverviewSignupsProgress', analytics.signups30d ? (analytics.signups7d / analytics.signups30d) * 100 : 0);
    const kpiSignupsSub = document.getElementById('kpiOverviewSignupsSub');
    if (kpiSignupsSub) kpiSignupsSub.textContent = `${fmt.format(analytics.signups30d)} sur 30 jours`;

    animateKpiValue(document.getElementById('kpiOverviewLessons'), content.lessonCount, { formatter: (v) => fmt.format(Math.round(v)) });
    setKpiDelta('kpiOverviewLessonsDelta', content.avgCompletionPct, { suffix: '% compl.' });
    setKpiProgress('kpiOverviewLessonsProgress', content.avgCompletionPct);
    const kpiLessonsSub = document.getElementById('kpiOverviewLessonsSub');
    if (kpiLessonsSub) kpiLessonsSub.textContent = `${content.avgCompletionPct}% de complétion moyenne`;

    animateKpiValue(document.getElementById('kpiOverviewConversion'), monetisation.premiumConversionPct, { formatter: (v) => `${Math.round(v)}%` });
    setKpiDelta('kpiOverviewConversionDelta', monetisation.premiumConversionPct, { suffix: '%' });
    setKpiProgress('kpiOverviewConversionProgress', monetisation.premiumConversionPct);
    const kpiConversionSub = document.getElementById('kpiOverviewConversionSub');
    if (kpiConversionSub) kpiConversionSub.textContent = `${fmt.format(monetisation.activePremiumUsers)} abonnés actifs`;

    const overviewActivePremium = document.getElementById('overviewActivePremium');
    if (overviewActivePremium) overviewActivePremium.textContent = fmt.format(monetisation.activePremiumUsers);

    renderOverviewDonut(monetisation.activePremiumUsers, analytics.totalUsers);
    renderOverviewLeaderboard(topStreaks);
  } catch (err) {
    showToast(err.message || 'Erreur de chargement de la vue d\'ensemble');
  }

  loadOverviewSignupsChart('30j');

  try {
    const { users } = await adminApi.listUsers({ page: 1, pageSize: 5 });
    renderOverviewFeed(users);
  } catch {
    // Le flux "dernières inscriptions" reste vide si l'appel échoue ; les KPI ci-dessus l'ont déjà signalé.
  }

  loadOverviewUsers();
}

// =========================================================
// Page : Utilisateurs — connectée à GET/POST /backoffice/users/*
// =========================================================

const leagueTierToKey = { 1: 'bronze', 2: 'silver', 3: 'gold', 4: 'emerald', 5: 'diamond' };
const leagueLabels = { bronze: 'Bronze', silver: 'Argent', gold: 'Or', emerald: 'Émeraude', diamond: 'Diamant' };
const userAvatarColors = ['#6B4DFF,#5638CC', '#F0820C,#C96A0A', '#F0B252,#C98A2E', '#8790A3,#565D70', '#1FA873,#177a52'];

// Icônes métier (Solar bold-duotone / outline) — cohérentes avec le reste du dashboard.
const ICON_FLAME = '<svg class="icon-inline icon-flame" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M20 15.0002C20 19.2547 17.3819 21.1216 15.3588 21.7512C15.2746 21.7774 15.196 21.7793 15.126 21.7627C14.8373 21.6942 14.6942 21.3101 14.9019 21.0116C15.7823 19.7464 16.8 17.8161 16.8 16.0002C16.8 14.0496 15.1559 11.7467 13.8721 10.3263C13.5786 10.0016 13.0667 10.2164 13.0507 10.6539C12.9976 12.1031 12.7689 14.042 11.7828 15.5616C11.6241 15.8062 11.2872 15.8264 11.1063 15.5977C10.7982 15.208 10.4901 14.7267 10.182 14.3464C10.016 14.1416 9.71604 14.1388 9.52461 14.32C8.77825 15.0267 7.73333 16.1288 7.73333 17.5002C7.73333 18.4301 8.0936 19.405 8.50007 20.1893C8.70225 20.5795 8.39657 21.0415 8.01803 20.9595C7.97791 20.9508 7.93697 20.936 7.89573 20.9144C6.11307 19.9789 4 18.0838 4 15.0002C4 11.8538 8.31029 7.49503 9.95605 3.37712C10.2157 2.72733 11.0161 2.42199 11.5727 2.84603C14.9439 5.41409 20 10.3783 20 15.0002Z"/><path fill="currentColor" d="M7.7334 17.5004C7.7334 18.4303 8.09366 19.4052 8.50013 20.1896C8.70231 20.5797 8.39664 21.0417 8.0181 20.9597C8.5 21.5 11.6763 21.9175 15.1261 21.7629C14.8374 21.6944 14.6943 21.3103 14.902 21.0119C15.7824 19.7466 16.8001 17.8163 16.8001 16.0004C16.8001 14.0498 15.156 11.7469 13.8722 10.3265C13.5787 10.0018 13.0667 10.2167 13.0507 10.6541C12.9977 12.1033 12.769 14.0422 11.7829 15.5618C11.6242 15.8064 11.2872 15.8266 11.1064 15.5979C10.7983 15.2083 10.4901 14.7269 10.182 14.3466C10.0161 14.1418 9.71611 14.139 9.52467 14.3202C8.77832 15.0269 7.7334 16.129 7.7334 17.5004Z" opacity=".5"/></svg>';
const ICON_GEM = '<svg class="icon-inline icon-gem" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><g fill="currentColor" fill-rule="evenodd" clip-rule="evenodd"><path fill="currentColor" d="M6.02473 4.2682C6.48453 3.6704 6.71453 3.3715 7.09173 3.1857C7.46883 3 7.84603 3 8.60023 3H15.4002C16.1544 3 16.5316 3 16.9087 3.1857C17.2859 3.3715 17.5159 3.6704 17.9757 4.2682L21.0247 8.2318C21.4842 8.8292 21.7145 9.1286 21.7073 9.4943C21.7002 9.86 21.4588 10.1497 20.9759 10.7292L13.4086 19.8099C12.7447 20.6066 12.4127 21.005 12.0002 21.005C11.5877 21.005 11.2557 20.6066 10.5918 19.8099L3.02453 10.7292C2.54163 10.1497 2.30023 9.86 2.29313 9.4943C2.28593 9.1286 2.51583 8.8298 2.97523 8.2324L6.02473 4.2682Z" opacity=".5"/><path fill="currentColor" d="M15.5627 3L16.6242 8.72266H21.3918C21.6056 9.02643 21.7121 9.24451 21.7072 9.49414C21.7025 9.73511 21.5961 9.94302 21.3859 10.2227H16.5343L13.0695 20.2109C12.6175 20.7395 12.3361 21.0049 12.0002 21.0049C11.6639 21.0048 11.3827 20.7386 10.9298 20.209L7.46598 10.2227H2.61539C2.40507 9.9429 2.29781 9.73518 2.29313 9.49414C2.28826 9.24445 2.39475 9.02638 2.60856 8.72266H7.37614L8.43668 3H9.94938C9.94933 3.04508 9.94617 3.0908 9.93766 3.13672L8.90153 8.72266H15.0978L14.0627 3.13672C14.0541 3.0908 14.051 3.04508 14.0509 3H15.5627ZM12.0002 18.7139L14.9445 10.2227H9.05485L12.0002 18.7139Z"/></g></svg>';
// Cœurs : cœur plein/vide (Solar) avec les couleurs métier existantes.
const ICON_HEART_FILLED = '<svg class="icon-heart filled" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M2 9.1371C2 14 6.01943 16.5914 8.96173 18.9109C10 19.7294 11 20.5 12 20.5C13 20.5 14 19.7294 15.0383 18.9109C17.9806 16.5914 22 14 22 9.1371C22 4.27416 16.4998 0.825464 12 5.50063C7.50016 0.825464 2 4.27416 2 9.1371Z"/></svg>';
const ICON_HEART_EMPTY = '<svg class="icon-heart empty" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" fill-rule="evenodd" d="M5.62436 4.4242C3.96537 5.18252 2.75 6.98623 2.75 9.1371C2.75 11.3345 3.64922 13.0282 4.93829 14.4798C6.00072 15.6761 7.28684 16.6676 8.54113 17.6346C8.83904 17.8643 9.13515 18.0926 9.42605 18.3219C9.95208 18.7366 10.4213 19.1005 10.8736 19.3648C11.3261 19.6293 11.6904 19.75 12 19.75C12.3096 19.75 12.6739 19.6293 13.1264 19.3648C13.5787 19.1005 14.0479 18.7366 14.574 18.3219C14.8649 18.0926 15.161 17.8643 15.4589 17.6346C16.7132 16.6676 17.9993 15.6761 19.0617 14.4798C20.3508 13.0282 21.25 11.3345 21.25 9.1371C21.25 6.98623 20.0346 5.18252 18.3756 4.4242C16.7639 3.68748 14.5983 3.88258 12.5404 6.02074C12.399 6.16763 12.2039 6.25064 12 6.25064C11.7961 6.25064 11.601 6.16763 11.4596 6.02074C9.40166 3.88258 7.23607 3.68748 5.62436 4.4242ZM12 4.45882C9.68795 2.39024 7.09896 2.10087 5.00076 3.05996C2.78471 4.07293 1.25 6.42503 1.25 9.1371C1.25 11.8026 2.3605 13.8361 3.81672 15.4758C4.98287 16.7889 6.41022 17.888 7.67083 18.8586C7.95659 19.0786 8.23378 19.292 8.49742 19.4999C9.00965 19.9037 9.55954 20.3343 10.1168 20.6599C10.6739 20.9854 11.3096 21.25 12 21.25C12.6904 21.25 13.3261 20.9854 13.8832 20.6599C14.4405 20.3343 14.9903 19.9037 15.5026 19.4999C15.7662 19.292 16.0434 19.0786 16.3292 18.8586C17.5898 17.888 19.0171 16.7889 20.1833 15.4758C21.6395 13.8361 22.75 11.8026 22.75 9.1371C22.75 6.42503 21.2153 4.07293 18.9992 3.05996C16.901 2.10087 14.3121 2.39024 12 4.45882Z" clip-rule="evenodd"/></svg>';

/** Les cœurs individuels sont décoratifs (aria-hidden) ; le compte réel est porté par aria-label sur l'élément englobant via role="img". */
function heartsHtml(n) {
  return `<span role="img" aria-label="${n} cœur${n > 1 ? 's' : ''} sur 5">${ICON_HEART_FILLED.repeat(n)}${ICON_HEART_EMPTY.repeat(5 - n)}</span>`;
}
function leagueBadge(league) {
  if (!league) return '<span class="league-badge bronze">Sans ligue</span>';
  const key = leagueTierToKey[league.tier] || 'bronze';
  return `<span class="league-badge ${key}">${leagueLabels[key]}</span>`;
}
function statusBadge(isPremium) {
  return isPremium
    ? '<span class="badge premium"><span class="badge-label">Premium</span></span>'
    : '<span class="badge free"><span class="badge-label">Gratuit</span></span>';
}
function activityDot(isBanned) {
  return isBanned
    ? '<span class="status-dot banned"><span class="status-dot-label">Banni</span></span>'
    : '<span class="status-dot active"><span class="status-dot-label">Actif</span></span>';
}
function actionsHtml(isBanned) {
  const banBtn = isBanned
    ? '<button type="button" class="danger act-unban" title="Réactiver" aria-label="Réactiver cet utilisateur"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 12a9 9 0 1 0 2.6-6.3"/><path d="M3 4v5h5"/></svg></button>'
    : '<button type="button" class="danger act-ban" title="Bannir" aria-label="Bannir cet utilisateur"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m5.5 5.5 13 13"/></svg></button>';
  return `<div class="row-actions">
    <button type="button" class="act-view" title="Voir la fiche" aria-label="Voir la fiche et offrir un cadeau"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7Z"/><circle cx="12" cy="12" r="3"/></svg></button>
    ${banBtn}
  </div>`;
}
function avatarColorsFor(userId) {
  let hash = 0;
  for (let i = 0; i < userId.length; i++) hash = (hash * 31 + userId.charCodeAt(i)) >>> 0;
  return userAvatarColors[hash % userAvatarColors.length];
}

// ---------- Modal Fiche utilisateur : offrir cœurs, gemmes, Premium ----------
const userModalOverlay = document.getElementById('userModalOverlay');
let currentModalUser = null;

function refreshUserModal() {
  if (!userModalOverlay || !currentModalUser) return;
  const u = currentModalUser;
  const colors = avatarColorsFor(u.id);
  document.getElementById('userModalInitials').textContent = u.avatarInitials;
  document.getElementById('userModalInitials').style.background = `linear-gradient(135deg, ${colors})`;
  document.getElementById('userModalName').textContent = u.displayName;
  document.getElementById('userModalEmail').textContent = u.email;
  document.getElementById('userModalHearts').innerHTML = heartsHtml(u.hearts);
  document.getElementById('userModalGems').textContent = `${ICON_GEM} ${u.gems.toLocaleString('fr-FR')}`;
  document.getElementById('userModalStreak').textContent = `${ICON_FLAME} ${u.streak}`;
  document.getElementById('userModalStatus').innerHTML = statusBadge(u.isPremium);

  const premiumInfo = document.getElementById('userModalPremiumInfo');
  if (u.isPremium) {
    premiumInfo.textContent = u.premiumUntil
      ? `Premium actif jusqu'au ${new Date(u.premiumUntil).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}`
      : 'Premium actif (à vie)';
  } else {
    premiumInfo.textContent = 'Compte gratuit — aucun accès Premium actif';
  }
}

function openUserModal(u) {
  if (!userModalOverlay) return;
  currentModalUser = u;
  refreshUserModal();
  document.getElementById('grantHeartsInput').value = 1;
  document.getElementById('grantGemsInput').value = 100;
  document.getElementById('grantPremiumDuration').value = '7';
  userModalOverlay.classList.add('open');
}

if (userModalOverlay) {
  document.getElementById('userModalClose').addEventListener('click', () => userModalOverlay.classList.remove('open'));
  userModalOverlay.addEventListener('click', (e) => { if (e.target === userModalOverlay) userModalOverlay.classList.remove('open'); });

  const grantHeartsBtn = document.getElementById('grantHeartsBtn');
  grantHeartsBtn.addEventListener('click', async () => {
    const amount = Math.max(1, Math.min(5, Number(document.getElementById('grantHeartsInput').value) || 1));
    grantHeartsBtn.disabled = true;
    try {
      const updated = await adminApi.grantHearts(currentModalUser.id, amount);
      currentModalUser = updated;
      refreshUserModal();
      refreshUsersTable();
      showToast(`${amount} cœur(s) offert(s) à ${currentModalUser.displayName}`);
    } catch (err) {
      showToast(err.message || "Échec de l'octroi de cœurs");
    } finally {
      grantHeartsBtn.disabled = false;
    }
  });

  const grantGemsBtn = document.getElementById('grantGemsBtn');
  grantGemsBtn.addEventListener('click', async () => {
    const amount = Math.max(1, Number(document.getElementById('grantGemsInput').value) || 0);
    grantGemsBtn.disabled = true;
    try {
      const updated = await adminApi.grantGems(currentModalUser.id, amount);
      currentModalUser = updated;
      refreshUserModal();
      refreshUsersTable();
      showToast(`${amount.toLocaleString('fr-FR')} gemmes offertes à ${currentModalUser.displayName}`);
    } catch (err) {
      showToast(err.message || "Échec de l'octroi de gemmes");
    } finally {
      grantGemsBtn.disabled = false;
    }
  });

  const grantPremiumBtn = document.getElementById('grantPremiumBtn');
  grantPremiumBtn.addEventListener('click', async () => {
    const durationValue = document.getElementById('grantPremiumDuration').value;
    const durationLabels = { '7': '7 jours', '30': '1 mois', '90': '3 mois', '365': '1 an', 'lifetime': 'à vie' };
    const durationDays = durationValue === 'lifetime' ? 'lifetime' : Number(durationValue);
    grantPremiumBtn.disabled = true;
    try {
      const updated = await adminApi.grantPremium(currentModalUser.id, durationDays);
      currentModalUser = updated;
      refreshUserModal();
      refreshUsersTable();
      refreshUsersKpis();
      showToast(`Premium offert à ${currentModalUser.displayName} (${durationLabels[durationValue]})`);
    } catch (err) {
      showToast(err.message || "Échec de l'octroi Premium");
    } finally {
      grantPremiumBtn.disabled = false;
    }
  });
}

const userFilterFull = document.getElementById('userFilterFull');
const userStatusFilter = document.getElementById('userStatusFilter');
const usersTableFullBody = document.getElementById('usersTableFullBody');
const usersLoadMoreBtn = document.getElementById('usersLoadMoreBtn');
const USERS_PAGE_SIZE = 50;
let currentStatusFilter = 'all';
let usersById = new Map();
let usersCurrentPage = 1;
let usersTotalPages = 1;
let usersTotalCount = 0;

function userRowHtml(u) {
  const colors = avatarColorsFor(u.id).split(',');
  const c1 = colors[0];
  const c2 = colors[1];
  return `
    <tr class="user-row" data-user-id="${u.id}" data-premium="${u.isPremium ? '1' : '0'}" data-banned="${u.isBanned ? '1' : '0'}">
      <td>
        <div class="u-cell">
          <span class="u-avatar" style="--u-c1:${c1}; --u-c2:${c2}"><span class="u-avatar-text">${u.avatarInitials}</span></span>
          <div class="u-ident">
            <div class="u-name" title="${u.displayName}">${u.displayName}</div>
            <div class="u-email" title="${u.email}">${u.email}</div>
          </div>
        </div>
      </td>
      <td><span class="xp-val" title="${u.xp.toLocaleString('fr-FR')} XP"><span class="xp-val-num">${u.xp.toLocaleString('fr-FR')}</span><span class="xp-val-unit">XP</span></span></td>
      <td><span class="streak-val" title="Série de ${u.streak} jour${u.streak > 1 ? 's' : ''}">${ICON_FLAME} <span class="streak-val-num">${u.streak}</span></span></td>
      <td><span class="hearts-val">${heartsHtml(u.hearts)}</span></td>
      <td><span class="gem-val" title="${u.gems.toLocaleString('fr-FR')} gemmes">${ICON_GEM} <span class="gem-val-num">${u.gems.toLocaleString('fr-FR')}</span></span></td>
      <td>${leagueBadge(u.league)}</td>
      <td>${statusBadge(u.isPremium)}</td>
      <td>${activityDot(u.isBanned)}</td>
      <td class="td-actions">${actionsHtml(u.isBanned)}</td>
    </tr>
  `;
}

function updateUsersFoot() {
  const footLabel = document.getElementById('tableFootLabelFull');
  const shown = usersById.size;
  if (footLabel) {
    footLabel.textContent = usersTotalCount > 0
      ? `Affichage de ${shown.toLocaleString('fr-FR')} sur ${usersTotalCount.toLocaleString('fr-FR')} utilisateurs`
      : 'Aucun utilisateur.';
  }
  if (usersLoadMoreBtn) {
    usersLoadMoreBtn.style.display = usersCurrentPage < usersTotalPages ? '' : 'none';
  }
}

function renderUsersRows(users, total, { append = false } = {}) {
  const tbody = document.getElementById('usersTableFullBody');
  if (!tbody) return;
  if (append) {
    users.forEach(u => usersById.set(u.id, u));
    tbody.insertAdjacentHTML('beforeend', users.map(userRowHtml).join(''));
  } else {
    usersById = new Map(users.map(u => [u.id, u]));
    tbody.innerHTML = users.length
      ? users.map(userRowHtml).join('')
      : '<tr class="table-empty-row"><td colspan="9"><div class="table-empty-state"><span class="table-empty-icon">◎</span><span>Aucun utilisateur ne correspond à ce filtre.</span></div></td></tr>';
  }
  usersTotalCount = total;
  updateUsersFoot();
}

async function refreshUsersTable() {
  if (!usersTableFullBody) return;
  const q = userFilterFull ? userFilterFull.value.trim() : '';
  usersCurrentPage = 1;
  try {
    const { users, pagination } = await adminApi.listUsers({ q, status: currentStatusFilter, page: 1, pageSize: USERS_PAGE_SIZE });
    usersTotalPages = pagination.totalPages;
    renderUsersRows(users, pagination.total);
  } catch (err) {
    usersTableFullBody.innerHTML = `<tr class="table-empty-row"><td colspan="9"><div class="table-empty-state is-error"><span class="table-empty-icon">⚠</span><span>${err.message || 'Impossible de charger les utilisateurs.'}</span></div></td></tr>`;
    if (usersLoadMoreBtn) usersLoadMoreBtn.style.display = 'none';
  }
}

async function loadMoreUsers() {
  if (!usersLoadMoreBtn || usersCurrentPage >= usersTotalPages) return;
  const q = userFilterFull ? userFilterFull.value.trim() : '';
  const nextPage = usersCurrentPage + 1;
  usersLoadMoreBtn.disabled = true;
  usersLoadMoreBtn.textContent = 'Chargement…';
  try {
    const { users, pagination } = await adminApi.listUsers({ q, status: currentStatusFilter, page: nextPage, pageSize: USERS_PAGE_SIZE });
    usersCurrentPage = nextPage;
    usersTotalPages = pagination.totalPages;
    renderUsersRows(users, pagination.total, { append: true });
  } catch (err) {
    showToast(err.message || 'Impossible de charger la suite de la liste.');
  } finally {
    usersLoadMoreBtn.disabled = false;
    usersLoadMoreBtn.textContent = 'Afficher plus';
  }
}

if (usersLoadMoreBtn) {
  usersLoadMoreBtn.addEventListener('click', loadMoreUsers);
}

async function refreshUsersKpis() {
  const kpiTotal = document.getElementById('kpiUsersTotal');
  if (!kpiTotal) return;
  const fmt = new Intl.NumberFormat('fr-FR');
  try {
    const [analytics, premiumPage, bannedPage] = await Promise.all([
      adminApi.getAnalyticsSummary(),
      adminApi.listUsers({ status: 'premium', page: 1, pageSize: 1 }),
      adminApi.listUsers({ status: 'banned', page: 1, pageSize: 1 }),
    ]);
    kpiTotal.textContent = fmt.format(analytics.totalUsers);
    document.getElementById('kpiUsersPremium').textContent = fmt.format(premiumPage.pagination.total);
    document.getElementById('kpiUsersActive').textContent = fmt.format(analytics.dau);
    document.getElementById('kpiUsersBanned').textContent = fmt.format(bannedPage.pagination.total);
    const sub = document.getElementById('usersPageSub');
    if (sub) sub.textContent = `${fmt.format(analytics.totalUsers)} comptes enregistrés · ${fmt.format(premiumPage.pagination.total)} abonnés Premium`;
  } catch {
    const sub = document.getElementById('usersPageSub');
    if (sub) sub.textContent = 'Impossible de charger les statistiques.';
  }
}

let usersSearchDebounce;
if (userFilterFull) {
  userFilterFull.addEventListener('input', () => {
    clearTimeout(usersSearchDebounce);
    usersSearchDebounce = setTimeout(refreshUsersTable, 300);
  });
}
if (userStatusFilter) {
  userStatusFilter.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    userStatusFilter.querySelectorAll('button').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentStatusFilter = btn.dataset.status;
    refreshUsersTable();
  });
}

if (usersTableFullBody) {
  usersTableFullBody.addEventListener('click', async (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    const row = btn.closest('tr');
    const userId = row.dataset.userId;
    const u = usersById.get(userId);
    if (!u) return;

    if (btn.classList.contains('act-view')) {
      openUserModal(u);
    } else if (btn.classList.contains('act-ban')) {
      try {
        await adminApi.banUser(userId);
        refreshUsersTable();
        refreshUsersKpis();
        showToast(`${u.displayName} a été banni`);
      } catch (err) {
        showToast(err.message || 'Échec du bannissement');
      }
    } else if (btn.classList.contains('act-unban')) {
      try {
        await adminApi.unbanUser(userId);
        refreshUsersTable();
        refreshUsersKpis();
        showToast(`${u.displayName} a été réactivé`);
      } catch (err) {
        showToast(err.message || 'Échec de la réactivation');
      }
    }
  });
}

if (usersTableFullBody) {
  const urlParams = new URLSearchParams(window.location.search);
  const initialQuery = urlParams.get('q') || '';
  if (initialQuery && userFilterFull) userFilterFull.value = initialQuery;
  refreshUsersTable();
  refreshUsersKpis();
}

// =========================================================
// Page : Cadeaux — cadeau individuel (via la fiche utilisateur,
// modal partagée avec la page Utilisateurs) + cadeau groupé
// (segment ou sélection manuelle) sur POST /backoffice/gifts/bulk-grant
// =========================================================

const giftUsersBody = document.getElementById('giftUsersBody');

if (giftUsersBody) {
  const giftUserFilter = document.getElementById('giftUserFilter');
  const giftUserStatusFilter = document.getElementById('giftUserStatusFilter');
  const giftTargetMode = document.getElementById('giftTargetMode');
  const giftSegmentRow = document.getElementById('giftSegmentRow');
  const giftSelectionRow = document.getElementById('giftSelectionRow');
  const giftSegmentToggle = document.getElementById('giftSegmentToggle');
  const giftSegmentCount = document.getElementById('giftSegmentCount');
  const giftSelectionCount = document.getElementById('giftSelectionCount');
  const giftKindToggle = document.getElementById('giftKindToggle');
  const giftSelectAllHeader = document.getElementById('giftSelectAllHeader');
  const giftSelectAllCheckbox = document.getElementById('giftSelectAllCheckbox');
  const giftBulkSendBtn = document.getElementById('giftBulkSendBtn');
  const giftBulkModalOverlay = document.getElementById('giftBulkModalOverlay');
  const giftBulkModalBody = document.getElementById('giftBulkModalBody');
  const giftBulkModalCancel = document.getElementById('giftBulkModalCancel');
  const giftBulkModalConfirm = document.getElementById('giftBulkModalConfirm');

  const giftUsersLoadMoreBtn = document.getElementById('giftUsersLoadMoreBtn');
  const GIFT_USERS_PAGE_SIZE = 50;

  let targetMode = 'segment'; // 'segment' | 'selection'
  let currentSegment = 'all';
  let currentKind = 'hearts';
  let currentGiftStatusFilter = 'all';
  const selectedUserIds = new Set();
  let giftUsersById = new Map();
  let giftUsersCurrentPage = 1;
  let giftUsersTotalPages = 1;
  let giftUsersTotalCount = 0;

  // ---------- Mode de ciblage ----------
  giftTargetMode.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    giftTargetMode.querySelectorAll('button').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    targetMode = btn.dataset.mode;
    const isSelection = targetMode === 'selection';
    giftSegmentRow.style.display = isSelection ? 'none' : '';
    giftSelectionRow.style.display = isSelection ? '' : 'none';
    giftSelectAllHeader.style.display = isSelection ? '' : 'none';
    renderGiftUsersRows();
  });

  // ---------- Segment ----------
  giftSegmentToggle.addEventListener('click', async (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    giftSegmentToggle.querySelectorAll('button').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentSegment = btn.dataset.segment;
    giftSegmentCount.textContent = 'Calcul en cours…';
    try {
      const { pagination } = await adminApi.listUsers({ status: currentSegment, page: 1, pageSize: 1 });
      giftSegmentCount.textContent = `${pagination.total.toLocaleString('fr-FR')} utilisateur(s) concerné(s)`;
    } catch {
      giftSegmentCount.textContent = 'Impossible de calculer le nombre concerné.';
    }
  });
  giftSegmentToggle.querySelector('[data-segment="all"]').click();

  // ---------- Type de cadeau ----------
  giftKindToggle.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    giftKindToggle.querySelectorAll('button').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentKind = btn.dataset.kind;
    document.getElementById('giftAmountRowHearts').style.display = currentKind === 'hearts' ? '' : 'none';
    document.getElementById('giftAmountRowGems').style.display = currentKind === 'gems' ? '' : 'none';
    document.getElementById('giftAmountRowPremium').style.display = currentKind === 'premium' ? '' : 'none';
  });

  // ---------- Table utilisateurs (sélection manuelle + accès fiche individuelle) ----------
  function updateSelectionCount() {
    giftSelectionCount.textContent = `${selectedUserIds.size} utilisateur(s) sélectionné(s)`;
  }

  function renderGiftUsersRows() {
    const rows = Array.from(giftUsersById.values());
    const showCheckbox = targetMode === 'selection';
    if (rows.length === 0) {
      giftUsersBody.innerHTML = '<tr class="table-empty-row"><td colspan="6"><div class="table-empty-state"><span class="table-empty-icon">◎</span><span>Aucun utilisateur trouvé.</span></div></td></tr>';
      return;
    }
    giftUsersBody.innerHTML = rows.map(u => {
      const colors = avatarColorsFor(u.id).split(',');
      return `
      <tr class="user-row" data-user-id="${u.id}" data-premium="${u.isPremium ? '1' : '0'}" data-banned="${u.isBanned ? '1' : '0'}">
        ${showCheckbox ? `<td><span class="perm-checkbox"><input type="checkbox" class="gift-row-checkbox" data-user-id="${u.id}" ${selectedUserIds.has(u.id) ? 'checked' : ''} /></span></td>` : ''}
        <td>
          <button type="button" class="u-cell u-cell-btn" data-open-fiche="${u.id}" aria-label="Voir la fiche et offrir un cadeau à ${u.displayName}">
            <span class="u-avatar" style="--u-c1:${colors[0]}; --u-c2:${colors[1]}"><span class="u-avatar-text">${u.avatarInitials}</span></span>
            <div class="u-ident">
              <div class="u-name" title="${u.displayName}">${u.displayName}</div>
              <div class="u-email" title="${u.email}">${u.email}</div>
            </div>
          </button>
        </td>
        <td><span class="streak-val">${ICON_FLAME} <span class="streak-val-num">${u.streak}</span></span></td>
        <td><span class="hearts-val">${heartsHtml(u.hearts)}</span></td>
        <td><span class="gem-val">${ICON_GEM} <span class="gem-val-num">${u.gems.toLocaleString('fr-FR')}</span></span></td>
        <td>${statusBadge(u.isPremium)}</td>
      </tr>
    `;}).join('');

    if (!showCheckbox) {
      giftUsersBody.querySelectorAll('[data-open-fiche]').forEach(el => {
        el.addEventListener('click', () => {
          const u = giftUsersById.get(el.getAttribute('data-open-fiche'));
          if (u) openUserModal(u);
        });
      });
    } else {
      giftUsersBody.querySelectorAll('.gift-row-checkbox').forEach(cb => {
        cb.addEventListener('change', () => {
          const id = cb.getAttribute('data-user-id');
          if (cb.checked) selectedUserIds.add(id); else selectedUserIds.delete(id);
          updateSelectionCount();
        });
      });
    }
  }

  giftSelectAllCheckbox.addEventListener('change', () => {
    if (giftSelectAllCheckbox.checked) {
      giftUsersById.forEach((_, id) => selectedUserIds.add(id));
    } else {
      giftUsersById.forEach((_, id) => selectedUserIds.delete(id));
    }
    updateSelectionCount();
    renderGiftUsersRows();
  });

  function updateGiftUsersFoot() {
    const foot = document.getElementById('giftUsersFootLabel');
    if (foot) {
      foot.textContent = giftUsersById.size > 0
        ? `Affichage de ${giftUsersById.size.toLocaleString('fr-FR')} utilisateur(s) sur ${giftUsersTotalCount.toLocaleString('fr-FR')}`
        : 'Aucun utilisateur.';
    }
    if (giftUsersLoadMoreBtn) {
      giftUsersLoadMoreBtn.style.display = giftUsersCurrentPage < giftUsersTotalPages ? '' : 'none';
    }
  }

  async function refreshGiftUsersTable() {
    const q = giftUserFilter.value.trim();
    giftUsersCurrentPage = 1;
    try {
      const { users, pagination } = await adminApi.listUsers({ q, status: currentGiftStatusFilter, page: 1, pageSize: GIFT_USERS_PAGE_SIZE });
      giftUsersById = new Map(users.map(u => [u.id, u]));
      giftUsersTotalPages = pagination.totalPages;
      giftUsersTotalCount = pagination.total;
      renderGiftUsersRows();
      const sub = document.getElementById('giftUsersSub');
      if (sub) sub.textContent = `${pagination.total.toLocaleString('fr-FR')} comptes au total — cliquez un utilisateur pour un cadeau individuel`;
      updateGiftUsersFoot();
    } catch (err) {
      giftUsersBody.innerHTML = `<tr class="table-empty-row"><td colspan="6"><div class="table-empty-state is-error"><span class="table-empty-icon">⚠</span><span>${err.message || 'Impossible de charger les utilisateurs.'}</span></div></td></tr>`;
      if (giftUsersLoadMoreBtn) giftUsersLoadMoreBtn.style.display = 'none';
    }
  }

  async function loadMoreGiftUsers() {
    if (!giftUsersLoadMoreBtn || giftUsersCurrentPage >= giftUsersTotalPages) return;
    const q = giftUserFilter.value.trim();
    const nextPage = giftUsersCurrentPage + 1;
    giftUsersLoadMoreBtn.disabled = true;
    giftUsersLoadMoreBtn.textContent = 'Chargement…';
    try {
      const { users, pagination } = await adminApi.listUsers({ q, status: currentGiftStatusFilter, page: nextPage, pageSize: GIFT_USERS_PAGE_SIZE });
      users.forEach(u => giftUsersById.set(u.id, u));
      giftUsersCurrentPage = nextPage;
      giftUsersTotalPages = pagination.totalPages;
      giftUsersTotalCount = pagination.total;
      renderGiftUsersRows();
      updateGiftUsersFoot();
    } catch (err) {
      showToast(err.message || 'Impossible de charger la suite de la liste.');
    } finally {
      giftUsersLoadMoreBtn.disabled = false;
      giftUsersLoadMoreBtn.textContent = 'Afficher plus';
    }
  }

  if (giftUsersLoadMoreBtn) {
    giftUsersLoadMoreBtn.addEventListener('click', loadMoreGiftUsers);
  }

  let giftSearchDebounce;
  giftUserFilter.addEventListener('input', () => {
    clearTimeout(giftSearchDebounce);
    giftSearchDebounce = setTimeout(refreshGiftUsersTable, 300);
  });
  giftUserStatusFilter.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    giftUserStatusFilter.querySelectorAll('button').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentGiftStatusFilter = btn.dataset.status;
    refreshGiftUsersTable();
  });

  refreshGiftUsersTable();

  // ---------- Envoi du cadeau groupé ----------
  function describeTarget() {
    if (targetMode === 'segment') {
      const labels = { all: 'tous les utilisateurs', premium: 'les utilisateurs Premium', free: 'les utilisateurs gratuits', banned: 'les utilisateurs bannis' };
      return labels[currentSegment];
    }
    return `${selectedUserIds.size} utilisateur(s) sélectionné(s)`;
  }

  function describeGift() {
    if (currentKind === 'hearts') {
      const n = Math.max(1, Math.min(5, Number(document.getElementById('giftAmountHearts').value) || 1));
      return { summary: `${n} cœur(s)`, payload: { kind: 'hearts', amount: n } };
    }
    if (currentKind === 'gems') {
      const n = Math.max(1, Number(document.getElementById('giftAmountGems').value) || 0);
      return { summary: `${n.toLocaleString('fr-FR')} gemmes`, payload: { kind: 'gems', amount: n } };
    }
    const durationValue = document.getElementById('giftAmountPremium').value;
    const durationLabels = { '7': '7 jours', '30': '1 mois', '90': '3 mois', '365': '1 an', 'lifetime': 'à vie' };
    const durationDays = durationValue === 'lifetime' ? 'lifetime' : Number(durationValue);
    return { summary: `Premium (${durationLabels[durationValue]})`, payload: { kind: 'premium', durationDays } };
  }

  giftBulkSendBtn.addEventListener('click', () => {
    if (targetMode === 'selection' && selectedUserIds.size === 0) {
      showToast('Sélectionnez au moins un utilisateur');
      return;
    }
    const { summary } = describeGift();
    giftBulkModalBody.textContent = `Offrir ${summary} à ${describeTarget()} ? Cette action est immédiate et ne peut pas être annulée automatiquement.`;
    giftBulkModalOverlay.classList.add('open');
  });

  giftBulkModalCancel.addEventListener('click', () => giftBulkModalOverlay.classList.remove('open'));
  giftBulkModalOverlay.addEventListener('click', (e) => { if (e.target === giftBulkModalOverlay) giftBulkModalOverlay.classList.remove('open'); });

  /** Résout la cible en une vraie liste d'ids : tous les ids d'un segment (paginé), ou la sélection manuelle. */
  async function resolveTargetUserIds() {
    if (targetMode === 'selection') return Array.from(selectedUserIds);

    const ids = [];
    let page = 1;
    const pageSize = 100;
    // On repart des vraies données serveur (pas de la table affichée, limitée à 50
    // lignes) pour que le segment couvre bien TOUS les utilisateurs concernés.
    while (true) {
      const { users, pagination } = await adminApi.listUsers({ status: currentSegment, page, pageSize });
      users.forEach(u => ids.push(u.id));
      if (page >= pagination.totalPages) break;
      page++;
    }
    return ids;
  }

  /** Applique un seul cadeau à un utilisateur, via les mêmes endpoints que la fiche individuelle. */
  async function grantOne(userId, payload) {
    if (payload.kind === 'hearts') return adminApi.grantHearts(userId, payload.amount);
    if (payload.kind === 'gems') return adminApi.grantGems(userId, payload.amount);
    return adminApi.grantPremium(userId, payload.durationDays);
  }

  /** Exécute `fn` sur `items` avec au plus `limit` appels en vol simultanément. */
  async function runBounded(items, limit, fn) {
    let succeeded = 0;
    let failed = 0;
    let cursor = 0;
    async function worker() {
      while (cursor < items.length) {
        const item = items[cursor];
        cursor++;
        if (item === undefined) continue;
        try {
          await fn(item);
          succeeded++;
        } catch {
          failed++;
        }
      }
    }
    await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
    return { succeeded, failed };
  }

  giftBulkModalConfirm.addEventListener('click', async () => {
    const { payload } = describeGift();

    giftBulkModalConfirm.disabled = true;
    giftBulkModalConfirm.textContent = 'Envoi en cours…';
    try {
      const userIds = await resolveTargetUserIds();
      if (userIds.length === 0) {
        showToast('Aucun utilisateur concerné');
        return;
      }
      const { succeeded, failed } = await runBounded(userIds, 5, (id) => grantOne(id, payload));
      giftBulkModalOverlay.classList.remove('open');
      showToast(`Cadeau envoyé : ${succeeded}/${userIds.length} utilisateur(s) mis à jour${failed > 0 ? ` (${failed} échec(s))` : ''}`);
      refreshGiftUsersTable();
    } catch (err) {
      showToast(err.message || "Échec de l'envoi du cadeau groupé");
    } finally {
      giftBulkModalConfirm.disabled = false;
      giftBulkModalConfirm.textContent = 'Envoyer';
    }
  });
}

// =========================================================
// Page : Monétisation
// =========================================================
// Les interrupteurs de fonctionnalités et la modale de tarif sont déjà
// gérés plus haut de façon générique (classes .switch et .js-edit-price).

const kpiMrr = document.getElementById('kpiMrr');
const kpiArpu = document.getElementById('kpiArpu');
const kpiExpiringSoon = document.getElementById('kpiExpiringSoon');
const kpiActivePremium = document.getElementById('kpiActivePremium');
const kpiConversionSub = document.getElementById('kpiConversionSub');
const statActivePremium = document.getElementById('statActivePremium');
const statActiveHouseholds = document.getElementById('statActiveHouseholds');

function formatEur(n) {
  return new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n) + ' €';
}

async function refreshMonetisationPage() {
  try {
    const summary = await adminApi.getMonetisationSummary();
    if (kpiMrr) kpiMrr.textContent = formatEur(summary.mrrEstimate);
    if (kpiArpu) kpiArpu.textContent = formatEur(summary.arpu);
    if (kpiExpiringSoon) kpiExpiringSoon.textContent = new Intl.NumberFormat('fr-FR').format(summary.expiringSoonCount);
    if (kpiActivePremium) kpiActivePremium.textContent = new Intl.NumberFormat('fr-FR').format(summary.activePremiumUsers);
    if (kpiConversionSub) kpiConversionSub.textContent = `${summary.premiumConversionPct}% des comptes`;
    if (statActivePremium) statActivePremium.textContent = new Intl.NumberFormat('fr-FR').format(summary.activePremiumUsers);
    if (statActiveHouseholds) statActiveHouseholds.textContent = new Intl.NumberFormat('fr-FR').format(summary.activeHouseholds);
  } catch (e) {
    showToast(e.message || 'Erreur de chargement des KPIs monétisation');
  }
}

if (document.getElementById('page-monetization')) {
  refreshMonetisationPage();
}

// =========================================================
// Page : Analytique
// =========================================================

const kpiTotalUsers = document.getElementById('kpiTotalUsers');
const kpiSignups = document.getElementById('kpiSignups');
const kpiAvgStreak = document.getElementById('kpiAvgStreak');
const kpiDau = document.getElementById('kpiDau');
const kpiWau = document.getElementById('kpiWau');
const kpiRetention = document.getElementById('kpiRetention');
const signupsChart = document.getElementById('signupsChart');
const requestsDailyChart = document.getElementById('requestsDailyChart');
const requestsMonthlyChart = document.getElementById('requestsMonthlyChart');
const engagementRadarChart = document.getElementById('engagementRadarChart');
const analyticsGaugeGrid = document.getElementById('analyticsGaugeGrid');
const kpiRequestsToday = document.getElementById('kpiRequestsToday');
const kpiRequestsMonth = document.getElementById('kpiRequestsMonth');

/**
 * Graphique en barres futuriste (SVG) : `series` = [{ label: string, count: number }]
 */
let __chartId = 0;
function renderBarChart(container, series, unitLabel, opts = {}) {
  if (!container) return;
  if (!series || series.length === 0) {
    container.innerHTML = '<div class="chart-empty">Aucune donnée pour le moment.</div>';
    return;
  }

  const uid = `chart-${++__chartId}`;
  const color = opts.color || 'var(--chart-1)';
  const color2 = opts.color2 || 'var(--chart-2)';
  const W = 1000;
  const H = 360;
  const pad = { top: 18, right: 18, bottom: 42, left: 52 };
  const innerW = W - pad.left - pad.right;
  const innerH = H - pad.top - pad.bottom;
  const maxVal = Math.max(1, ...series.map((d) => Number(d.count) || 0));
  const tickCount = 4;
  const tickStep = Math.ceil(maxVal / tickCount / 1) * 1 || 1;
  const niceMax = Math.max(tickStep * tickCount, maxVal);
  const ticks = Array.from({ length: tickCount + 1 }, (_, i) => i * (niceMax / tickCount));
  const barGap = series.length > 20 ? 0.22 : 0.28;
  const barW = (innerW / series.length) * (1 - barGap);
  const fmt = new Intl.NumberFormat('fr-FR');

  const yFor = (v) => pad.top + innerH - (v / niceMax) * innerH;

  const grid = ticks.map((t) => {
    const y = yFor(t).toFixed(2);
    return `<g>
      <line x1="${pad.left}" y1="${y}" x2="${W - pad.right}" y2="${y}" stroke="var(--panel-border-strong)" stroke-opacity="0.45" stroke-dasharray="4 6" />
      <text x="${pad.left - 10}" y="${y}" text-anchor="end" dominant-baseline="middle" fill="var(--text-3)" font-size="11" font-family="var(--font-body)">${fmt.format(Math.round(t))}</text>
    </g>`;
  }).join('');

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const bars = series.map((d, i) => {
    const val = Number(d.count) || 0;
    const x = pad.left + i * (innerW / series.length) + ((innerW / series.length) - barW) / 2;
    const y = yFor(val);
    const h = Math.max(0, pad.top + innerH - y);
    const labelEvery = series.length > 24 ? 5 : series.length > 12 ? 3 : 1;
    const showLabel = i % labelEvery === 0 || i === series.length - 1;
    const safeLabel = String(d.label ?? '');
    const anim = reduceMotion ? '' : `
        <animate attributeName="height" from="0" to="${h.toFixed(2)}" dur="0.7s" fill="freeze" calcMode="spline" keySplines="0.2 0.8 0.2 1" keyTimes="0;1" />
        <animate attributeName="y" from="${pad.top + innerH}" to="${y.toFixed(2)}" dur="0.7s" fill="freeze" calcMode="spline" keySplines="0.2 0.8 0.2 1" keyTimes="0;1" />`;
    return `<g class="chart-bar-group" data-index="${i}">
      <rect x="${x.toFixed(2)}" y="${pad.top}" width="${barW.toFixed(2)}" height="${innerH}" fill="transparent" />
      <rect class="chart-bar" x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${barW.toFixed(2)}" height="${h.toFixed(2)}" rx="6" fill="url(#${uid}-grad)" filter="url(#${uid}-glow)" opacity="0.96">${anim}
      </rect>
      <rect class="chart-hit" x="${(pad.left + i * (innerW / series.length)).toFixed(2)}" y="${pad.top}" width="${(innerW / series.length).toFixed(2)}" height="${innerH + pad.bottom}" fill="transparent" data-label="${safeLabel.replace(/"/g, '&quot;')}" data-value="${val}" />
      ${showLabel ? `<text x="${(x + barW / 2).toFixed(2)}" y="${H - 14}" text-anchor="middle" fill="var(--text-3)" font-size="11" font-family="var(--font-body)">${safeLabel}</text>` : ''}
    </g>`;
  }).join('');

  container.innerHTML = `
    <div class="chart-tooltip" id="${uid}-tooltip" aria-hidden="true">
      <div class="chart-tooltip-label"></div>
      <div class="chart-tooltip-value"></div>
    </div>
    <svg class="chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Graphique en barres">
      <defs>
        <linearGradient id="${uid}-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${color}" stop-opacity="0.98" />
          <stop offset="100%" stop-color="${color2}" stop-opacity="0.72" />
        </linearGradient>
        <filter id="${uid}-glow" x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow dx="0" dy="0" stdDeviation="4" flood-color="${color}" flood-opacity="0.35" />
        </filter>
      </defs>
      ${grid}
      ${bars}
    </svg>`;

  const tooltip = container.querySelector(`#${uid}-tooltip`);
  const labelEl = tooltip?.querySelector('.chart-tooltip-label');
  const valueEl = tooltip?.querySelector('.chart-tooltip-value');
  const svg = container.querySelector('svg');
  if (!tooltip || !labelEl || !valueEl || !svg) return;

  const show = (hit, evt) => {
    const label = hit.getAttribute('data-label') || '';
    const value = Number(hit.getAttribute('data-value') || 0);
    labelEl.textContent = label;
    valueEl.innerHTML = `${fmt.format(value)}<span>${unitLabel}${value > 1 ? 's' : ''}</span>`;
    const rect = container.getBoundingClientRect();
    const x = evt.clientX - rect.left;
    const y = evt.clientY - rect.top;
    tooltip.style.left = `${x}px`;
    tooltip.style.top = `${y}px`;
    tooltip.classList.add('visible');
  };
  const hide = () => tooltip.classList.remove('visible');

  container.querySelectorAll('.chart-hit').forEach((hit) => {
    hit.addEventListener('mousemove', (evt) => show(hit, evt));
    hit.addEventListener('mouseenter', (evt) => show(hit, evt));
    hit.addEventListener('mouseleave', hide);
  });
  container.addEventListener('mouseleave', hide);
}

function renderAreaChart(container, series, unitLabel, opts = {}) {
  if (!container) return;
  if (!series || series.length === 0) {
    container.innerHTML = '<div class="chart-empty">Aucune donnée pour le moment.</div>';
    return;
  }
  const uid = `chart-${++__chartId}`;
  const color = opts.color || 'var(--chart-1)';
  const color2 = opts.color2 || color;
  const W = 1000, H = 360;
  const pad = { top: 20, right: 20, bottom: 42, left: 52 };
  const innerW = W - pad.left - pad.right;
  const innerH = H - pad.top - pad.bottom;
  const vals = series.map((d) => Number(d.count) || 0);
  const maxVal = Math.max(1, ...vals);
  const tickCount = 4;
  const niceMax = Math.max(1, Math.ceil(maxVal / tickCount) * tickCount);
  const yFor = (v) => pad.top + innerH - (v / niceMax) * innerH;
  const xFor = (i) => pad.left + (i / Math.max(1, series.length - 1)) * innerW;
  const fmt = new Intl.NumberFormat('fr-FR');
  const pts = vals.map((v, i) => [xFor(i), yFor(v)]);
  const line = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p[0].toFixed(2)} ${p[1].toFixed(2)}`).join(' ');
  const area = `${line} L ${pts[pts.length - 1][0].toFixed(2)} ${(pad.top + innerH).toFixed(2)} L ${pts[0][0].toFixed(2)} ${(pad.top + innerH).toFixed(2)} Z`;
  const ticks = Array.from({ length: tickCount + 1 }, (_, i) => (niceMax / tickCount) * i);
  const grid = ticks.map((t) => {
    const y = yFor(t).toFixed(2);
    return `<g><line x1="${pad.left}" y1="${y}" x2="${W - pad.right}" y2="${y}" stroke="var(--panel-border-strong)" stroke-opacity=".45" stroke-dasharray="4 6"/><text x="${pad.left - 10}" y="${y}" text-anchor="end" dominant-baseline="middle" fill="var(--text-3)" font-size="11" font-family="var(--font-body)">${fmt.format(Math.round(t))}</text></g>`;
  }).join('');
  const labelEvery = series.length > 24 ? 5 : series.length > 12 ? 3 : 1;
  const labels = series.map((d, i) => (i % labelEvery === 0 || i === series.length - 1) ? `<text x="${xFor(i).toFixed(2)}" y="${H - 14}" text-anchor="middle" fill="var(--text-3)" font-size="11" font-family="var(--font-body)">${String(d.label ?? '')}</text>` : '').join('');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const anim = reduceMotion ? '' : `<animate attributeName="stroke-dashoffset" from="2000" to="0" dur="0.9s" fill="freeze" />`;
  container.innerHTML = `
    <div class="chart-tooltip" id="${uid}-tooltip" aria-hidden="true"><div class="chart-tooltip-label"></div><div class="chart-tooltip-value"></div></div>
    <svg class="chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Graphique en aire">
      <defs>
        <linearGradient id="${uid}-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${color}" stop-opacity="0.38" />
          <stop offset="100%" stop-color="${color}" stop-opacity="0" />
        </linearGradient>
        <filter id="${uid}-glow"><feDropShadow dx="0" dy="0" stdDeviation="4" flood-color="${color}" flood-opacity="0.45"/></filter>
      </defs>
      ${grid}
      <path d="${area}" fill="url(#${uid}-grad)" />
      <path d="${line}" fill="none" stroke="${color}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" filter="url(#${uid}-glow)" stroke-dasharray="2000" stroke-dashoffset="${reduceMotion ? 0 : 2000}">${anim}</path>
      ${pts.map((p, i) => `<g><circle cx="${p[0].toFixed(2)}" cy="${p[1].toFixed(2)}" r="4.5" fill="var(--panel-solid)" stroke="${color}" stroke-width="2.5"/><rect class="chart-hit" x="${(xFor(i) - innerW / series.length / 2).toFixed(2)}" y="${pad.top}" width="${(innerW / series.length).toFixed(2)}" height="${innerH + pad.bottom}" fill="transparent" data-label="${String(series[i].label ?? '').replace(/"/g, '&quot;')}" data-value="${vals[i]}"/></g>`).join('')}
      ${labels}
    </svg>`;
  const tooltip = container.querySelector(`#${uid}-tooltip`);
  const labelEl = tooltip?.querySelector('.chart-tooltip-label');
  const valueEl = tooltip?.querySelector('.chart-tooltip-value');
  if (!tooltip || !labelEl || !valueEl) return;
  const show = (hit, evt) => { labelEl.textContent = hit.getAttribute('data-label') || ''; const v = Number(hit.getAttribute('data-value') || 0); valueEl.innerHTML = `${fmt.format(v)}<span>${unitLabel}${v > 1 ? 's' : ''}</span>`; const r = container.getBoundingClientRect(); tooltip.style.left = `${evt.clientX - r.left}px`; tooltip.style.top = `${evt.clientY - r.top}px`; tooltip.classList.add('visible'); };
  const hide = () => tooltip.classList.remove('visible');
  container.querySelectorAll('.chart-hit').forEach((hit) => { hit.addEventListener('mousemove', (e) => show(hit, e)); hit.addEventListener('mouseenter', (e) => show(hit, e)); hit.addEventListener('mouseleave', hide); });
  container.addEventListener('mouseleave', hide);
}

function renderEngagementRadar(summary) {
  if (!engagementRadarChart) return;
  if (!summary) { engagementRadarChart.innerHTML = '<div class="chart-empty">Aucune donnée.</div>'; return; }
  const dauRate = summary.totalUsers ? (summary.dau / summary.totalUsers) * 100 : 0;
  const wauRate = summary.totalUsers ? (summary.wau / summary.totalUsers) * 100 : 0;
  const growth = summary.signups30d ? Math.min(100, (summary.signups7d / (summary.signups30d / 4.2857 || 1)) * 50) : 0;
  const streakScore = Math.min(100, (Number(summary.avgStreak) || 0) * 10);
  const metrics = [
    { label: 'Rétention 30j', value: Math.min(100, Number(summary.retention30dPct) || 0), color: 'var(--chart-1)' },
    { label: 'DAU', value: Math.min(100, dauRate), color: 'var(--chart-2)' },
    { label: 'WAU', value: Math.min(100, wauRate), color: 'var(--chart-3)' },
    { label: 'Série moy.', value: streakScore, color: 'var(--chart-4)' },
    { label: 'Croissance 7j', value: Math.min(100, growth), color: 'var(--chart-5)' },
  ];
  const size = 360, cx = size / 2, cy = size / 2 + 8, r = 110, levels = 4;
  const angleFor = (i) => -Math.PI / 2 + (i * (Math.PI * 2 / metrics.length));
  const point = (i, pct) => { const a = angleFor(i); const rr = r * (pct / 100); return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]; };
  const rings = Array.from({ length: levels }, (_, li) => {
    const pct = ((li + 1) / levels) * 100;
    const pts = metrics.map((_, i) => point(i, pct).map(n => n.toFixed(2)).join(',')).join(' ');
    return `<polygon points="${pts}" fill="none" stroke="var(--panel-border-strong)" stroke-opacity="0.5" />`;
  }).join('');
  const axes = metrics.map((m, i) => {
    const [x2, y2] = point(i, 100);
    const [lx, ly] = point(i, 118);
    const anchor = Math.abs(lx - cx) < 10 ? 'middle' : lx > cx ? 'start' : 'end';
    return `<line x1="${cx}" y1="${cy}" x2="${x2.toFixed(2)}" y2="${y2.toFixed(2)}" stroke="var(--panel-border-strong)" stroke-opacity="0.45"/>
      <text x="${lx.toFixed(2)}" y="${ly.toFixed(2)}" text-anchor="${anchor}" dominant-baseline="middle" fill="var(--text-3)" font-size="11" font-family="var(--font-body)">${m.label}</text>`;
  }).join('');
  const valuePts = metrics.map((m, i) => point(i, m.value).map(n => n.toFixed(2)).join(',')).join(' ');
  const dots = metrics.map((m, i) => { const [x, y] = point(i, m.value); return `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="4.5" fill="${m.color}" stroke="var(--panel-solid)" stroke-width="2"><title>${m.label}: ${m.value.toFixed(1)}%</title></circle>`; }).join('');
  engagementRadarChart.innerHTML = `<svg class="chart-svg" viewBox="0 0 ${size} ${size}" role="img" aria-label="Radar d'engagement">
    <defs><linearGradient id="radar-fill" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="var(--chart-1)" stop-opacity="0.35"/><stop offset="100%" stop-color="var(--chart-2)" stop-opacity="0.2"/></linearGradient></defs>
    ${rings}${axes}
    <polygon points="${valuePts}" fill="url(#radar-fill)" stroke="var(--chart-1)" stroke-width="2.5" stroke-linejoin="round" />
    ${dots}
  </svg>`;
}

function renderAnalyticsGauges(summary) {
  if (!analyticsGaugeGrid) return;
  if (!summary) { analyticsGaugeGrid.innerHTML = '<div class="chart-empty">Aucune donnée.</div>'; return; }
  const dauRate = summary.totalUsers ? (summary.dau / summary.totalUsers) * 100 : 0;
  const wauRate = summary.totalUsers ? (summary.wau / summary.totalUsers) * 100 : 0;
  const gauges = [
    { label: 'Rétention 30j', value: Math.min(100, Number(summary.retention30dPct) || 0), color: 'var(--chart-1)' },
    { label: 'Taux DAU', value: Math.min(100, dauRate), color: 'var(--chart-2)' },
    { label: 'Taux WAU', value: Math.min(100, wauRate), color: 'var(--chart-3)' },
    { label: 'Moy. série / 30j', value: Math.min(100, ((Number(summary.avgStreak) || 0) / 30) * 100), color: 'var(--chart-4)' },
  ];
  analyticsGaugeGrid.innerHTML = gauges.map((g, idx) => {
    const r = 52, c = 2 * Math.PI * r, arc = c * 0.75;
    const offset = arc - (arc * g.value / 100);
    const uid = `gauge-${idx}`;
    return `<div class="gauge-card" style="--chart-color:${g.color}">
      <svg class="gauge-svg" viewBox="0 0 140 120" role="img" aria-label="${g.label}: ${g.value.toFixed(1)}%">
        <defs><linearGradient id="${uid}" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stop-color="${g.color}" stop-opacity="0.65"/><stop offset="100%" stop-color="${g.color}" stop-opacity="1"/></linearGradient></defs>
        <g transform="translate(70,70) rotate(135)">
          <circle r="${r}" fill="none" stroke="var(--panel-border-strong)" stroke-width="10" stroke-dasharray="${arc} ${c}" stroke-linecap="round" />
          <circle r="${r}" fill="none" stroke="url(#${uid})" stroke-width="10" stroke-dasharray="${arc} ${c}" stroke-dashoffset="${offset}" stroke-linecap="round" style="transition: stroke-dashoffset .8s ease" />
        </g>
        <text x="70" y="74" text-anchor="middle" font-family="var(--font-display)" font-size="20" font-weight="700" fill="var(--text-1)">${g.value.toFixed(0)}%</text>
      </svg>
      <div class="gauge-label">${g.label}</div>
    </div>`;
  }).join('');
}

function renderSignupsChart(series) {
  renderAreaChart(signupsChart, series.map((d) => ({
    label: new Date(d.date).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' }),
    count: d.count,
  })), 'inscription', { color: 'var(--chart-1)', color2: 'var(--chart-2)' });
}

function renderRequestsDailyChart(series) {
  renderBarChart(requestsDailyChart, series.map((d) => ({
    label: new Date(d.date).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' }),
    count: d.count,
  })), 'requête', { color: 'var(--chart-2)', color2: 'var(--chart-5)' });
}

function renderRequestsMonthlyChart(series) {
  renderAreaChart(requestsMonthlyChart, series.map((d) => ({
    label: new Date(`${d.month}-01`).toLocaleDateString('fr-FR', { month: 'short', year: 'numeric' }),
    count: d.count,
  })), 'requête', { color: 'var(--chart-3)', color2: 'var(--chart-1)' });
}

async function refreshAnalyticsPage() {
  try {
    const [summary, signupsSeries, requestsDaily, requestsMonthly] = await Promise.all([
      adminApi.getAnalyticsSummary(),
      adminApi.getSignupsTimeseries(30),
      adminApi.getRequestsTimeseries(30),
      adminApi.getRequestsMonthly(12),
    ]);
    const fmt = new Intl.NumberFormat('fr-FR');
    if (kpiTotalUsers) kpiTotalUsers.textContent = fmt.format(summary.totalUsers);
    if (kpiSignups) kpiSignups.innerHTML = `${fmt.format(summary.signups7d)}<span> / ${fmt.format(summary.signups30d)}</span>`;
    if (kpiAvgStreak) kpiAvgStreak.innerHTML = `${summary.avgStreak}<span> jours</span>`;
    if (kpiDau) kpiDau.textContent = fmt.format(summary.dau);
    if (kpiWau) kpiWau.textContent = fmt.format(summary.wau);
    if (kpiRetention) kpiRetention.innerHTML = `${summary.retention30dPct}<span>%</span>`;
    // Dernier point de chaque série = aujourd'hui / mois en cours (les deux
    // endpoints renvoient déjà la période courante en dernière position).
    if (kpiRequestsToday) kpiRequestsToday.textContent = fmt.format(requestsDaily.at(-1)?.count ?? 0);
    if (kpiRequestsMonth) kpiRequestsMonth.textContent = fmt.format(requestsMonthly.at(-1)?.count ?? 0);
    renderSignupsChart(signupsSeries);
    renderRequestsDailyChart(requestsDaily);
    renderRequestsMonthlyChart(requestsMonthly);
    renderEngagementRadar(summary);
    renderAnalyticsGauges(summary);
  } catch (e) {
    if (signupsChart) signupsChart.innerHTML = `<div class="content-meta">Erreur de chargement : ${e.message || e}</div>`;
  }
}

if (signupsChart) {
  refreshAnalyticsPage();
}

// =========================================================
// Page : Support — messages envoyés depuis l'app (GET/POST /backoffice/support/*)
// =========================================================

const supportTableBody = document.getElementById('supportTableBody');

if (supportTableBody) {
  const supportFilter = document.getElementById('supportFilter');
  const supportStatusFilter = document.getElementById('supportStatusFilter');
  const supportModalOverlay = document.getElementById('supportModalOverlay');
  const supportModalClose = document.getElementById('supportModalClose');
  const supportThreadList = document.getElementById('supportThreadList');
  const supportReplyInput = document.getElementById('supportReplyInput');
  const supportReplySendBtn = document.getElementById('supportReplySendBtn');

  const supportLoadMoreBtn = document.getElementById('supportLoadMoreBtn');
  const SUPPORT_PAGE_SIZE = 50;

  let currentSupportStatusFilter = 'all';
  let supportThreadsByUser = new Map();
  let currentSupportUserId = null;
  let supportCurrentPage = 1;
  let supportTotalPages = 1;
  let supportTotalCount = 0;

  function formatSupportDate(iso) {
    return new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  function truncate(text, max) {
    return text.length > max ? `${text.slice(0, max)}…` : text;
  }

  function renderSupportRows() {
    const threads = Array.from(supportThreadsByUser.values());
    if (threads.length === 0) {
      supportTableBody.innerHTML = '<tr class="table-empty-row"><td colspan="5"><div class="table-empty-state"><span class="table-empty-icon">◎</span><span>Aucune conversation pour le moment.</span></div></td></tr>';
      return;
    }
    supportTableBody.innerHTML = threads.map(t => {
      const colors = avatarColorsFor(t.userId).split(',');
      return `
      <tr class="user-row ${t.unread ? 'is-unread' : ''}" data-user-id="${t.userId}" style="cursor:pointer;">
        <td>
          <div class="u-cell">
            <span class="u-avatar" style="--u-c1:${colors[0]}; --u-c2:${colors[1]}"><span class="u-avatar-text">${t.avatarInitials || '?'}</span></span>
            <div class="u-ident">
              <div class="u-name" title="${t.displayName || 'Utilisateur'}">${t.displayName || 'Utilisateur'}</div>
              <div class="u-email" title="${t.email || ''}">${t.email || ''}</div>
            </div>
          </div>
        </td>
        <td><div class="support-msg-preview">${t.lastMessageFromAdmin ? '<span class="support-msg-you">Vous</span>' : ''}<span class="support-msg-text">${truncate(t.lastMessage, 80)}</span></div></td>
        <td><span class="feed-time">${formatSupportDate(t.lastMessageAt)}</span></td>
        <td>${t.unread ? `<span class="status-dot idle"><span class="status-dot-label">${t.unread} non lu${t.unread > 1 ? 's' : ''}</span></span>` : '<span class="status-dot active"><span class="status-dot-label">Lu</span></span>'}</td>
        <td class="td-actions">
          <div class="row-actions">
            <button type="button" class="act-view" title="Voir la conversation" aria-label="Voir la conversation avec ${t.displayName || 'cet utilisateur'}" data-open-thread="${t.userId}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7Z"/><circle cx="12" cy="12" r="3"/></svg></button>
          </div>
        </td>
      </tr>
    `;}).join('');

    supportTableBody.querySelectorAll('[data-open-thread]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        openSupportModal(supportThreadsByUser.get(btn.getAttribute('data-open-thread')));
      });
    });
    supportTableBody.querySelectorAll('tr[data-user-id]').forEach(row => {
      row.addEventListener('click', () => openSupportModal(supportThreadsByUser.get(row.getAttribute('data-user-id'))));
    });
  }

  function renderThreadMessages(messages) {
    if (!supportThreadList) return;
    supportThreadList.innerHTML = messages.map(m => `
      <div class="support-bubble-row ${m.fromAdmin ? 'from-admin' : 'from-user'}">
        <div class="support-bubble ${m.fromAdmin ? 'from-admin' : 'from-user'}">${m.message.replace(/</g, '&lt;')}</div>
        <div class="support-bubble-time">${formatSupportDate(m.createdAt)}</div>
      </div>
    `).join('');
    supportThreadList.scrollTop = supportThreadList.scrollHeight;
  }

  async function openSupportModal(t) {
    if (!t || !supportModalOverlay) return;
    currentSupportUserId = t.userId;
    const colors = avatarColorsFor(t.userId);
    document.getElementById('supportModalInitials').textContent = t.avatarInitials || '?';
    document.getElementById('supportModalInitials').style.background = `linear-gradient(135deg, ${colors})`;
    document.getElementById('supportModalName').textContent = t.displayName || 'Utilisateur';
    document.getElementById('supportModalEmail').textContent = t.email || '';
    if (supportReplyInput) supportReplyInput.value = '';
    supportModalOverlay.classList.add('open');

    if (supportThreadList) supportThreadList.innerHTML = '<div style="text-align:center; color:var(--text-3); font-size:12.5px; padding:20px;">Chargement…</div>';
    try {
      const messages = await adminApi.getSupportThread(t.userId);
      renderThreadMessages(messages);
      refreshSupportPage(); // le compteur "non lu" de la ligne vient d'être remis à zéro côté serveur
    } catch (err) {
      if (supportThreadList) supportThreadList.innerHTML = `<div style="text-align:center; color:var(--text-3); font-size:12.5px; padding:20px;">${err.message || 'Impossible de charger la conversation.'}</div>`;
    }
  }

  if (supportModalClose) {
    supportModalClose.addEventListener('click', () => supportModalOverlay.classList.remove('open'));
    supportModalOverlay.addEventListener('click', (e) => { if (e.target === supportModalOverlay) supportModalOverlay.classList.remove('open'); });
  }

  if (supportReplySendBtn) {
    supportReplySendBtn.addEventListener('click', async () => {
      const message = supportReplyInput ? supportReplyInput.value.trim() : '';
      if (!message || !currentSupportUserId) return;
      supportReplySendBtn.disabled = true;
      try {
        await adminApi.replySupportThread(currentSupportUserId, message);
        supportReplyInput.value = '';
        const messages = await adminApi.getSupportThread(currentSupportUserId);
        renderThreadMessages(messages);
        showToast('Réponse envoyée');
        refreshSupportPage();
      } catch (err) {
        showToast(err.message || 'Échec de l\'envoi de la réponse');
      } finally {
        supportReplySendBtn.disabled = false;
      }
    });
  }

  function updateSupportFoot() {
    const fmt = new Intl.NumberFormat('fr-FR');
    const foot = document.getElementById('supportTableFootLabel');
    if (foot) {
      foot.textContent = supportThreadsByUser.size > 0
        ? `Affichage de ${fmt.format(supportThreadsByUser.size)} sur ${fmt.format(supportTotalCount)} conversation(s)`
        : 'Aucune conversation.';
    }
    if (supportLoadMoreBtn) {
      supportLoadMoreBtn.style.display = supportCurrentPage < supportTotalPages ? '' : 'none';
    }
  }

  async function refreshSupportPage() {
    const fmt = new Intl.NumberFormat('fr-FR');
    const q = supportFilter ? supportFilter.value.trim() : '';
    supportCurrentPage = 1;
    try {
      const [{ threads, pagination }, summary] = await Promise.all([
        adminApi.listSupportThreads({ q, status: currentSupportStatusFilter, page: 1, pageSize: SUPPORT_PAGE_SIZE }),
        adminApi.getSupportSummary(),
      ]);
      supportThreadsByUser = new Map(threads.map(t => [t.userId, t]));
      supportTotalPages = pagination.totalPages;
      supportTotalCount = pagination.total;
      renderSupportRows();
      const sub = document.getElementById('supportListSub');
      if (sub) sub.textContent = `${fmt.format(pagination.total)} conversation(s) au total`;
      updateSupportFoot();
      const kpiUnread = document.getElementById('kpiSupportUnread');
      if (kpiUnread) kpiUnread.textContent = fmt.format(summary.unread);
      const kpiTotal = document.getElementById('kpiSupportTotal');
      if (kpiTotal) kpiTotal.textContent = fmt.format(summary.total);
      const kpiToday = document.getElementById('kpiSupportToday');
      if (kpiToday) kpiToday.textContent = fmt.format(summary.last24h);
    } catch (err) {
      supportTableBody.innerHTML = `<tr class="table-empty-row"><td colspan="5"><div class="table-empty-state is-error"><span class="table-empty-icon">⚠</span><span>${err.message || 'Impossible de charger les conversations.'}</span></div></td></tr>`;
      const sub = document.getElementById('supportListSub');
      if (sub) sub.textContent = 'Erreur de chargement.';
      if (supportLoadMoreBtn) supportLoadMoreBtn.style.display = 'none';
    }
  }

  async function loadMoreSupport() {
    if (!supportLoadMoreBtn || supportCurrentPage >= supportTotalPages) return;
    const q = supportFilter ? supportFilter.value.trim() : '';
    const nextPage = supportCurrentPage + 1;
    supportLoadMoreBtn.disabled = true;
    supportLoadMoreBtn.textContent = 'Chargement…';
    try {
      const { threads, pagination } = await adminApi.listSupportThreads({ q, status: currentSupportStatusFilter, page: nextPage, pageSize: SUPPORT_PAGE_SIZE });
      threads.forEach(t => supportThreadsByUser.set(t.userId, t));
      supportCurrentPage = nextPage;
      supportTotalPages = pagination.totalPages;
      supportTotalCount = pagination.total;
      renderSupportRows();
      updateSupportFoot();
    } catch (err) {
      showToast(err.message || 'Impossible de charger la suite de la liste.');
    } finally {
      supportLoadMoreBtn.disabled = false;
      supportLoadMoreBtn.textContent = 'Afficher plus';
    }
  }

  if (supportLoadMoreBtn) {
    supportLoadMoreBtn.addEventListener('click', loadMoreSupport);
  }

  let supportSearchDebounce;
  if (supportFilter) {
    supportFilter.addEventListener('input', () => {
      clearTimeout(supportSearchDebounce);
      supportSearchDebounce = setTimeout(refreshSupportPage, 300);
    });
  }
  if (supportStatusFilter) {
    supportStatusFilter.addEventListener('click', (e) => {
      const btn = e.target.closest('button');
      if (!btn) return;
      supportStatusFilter.querySelectorAll('button').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentSupportStatusFilter = btn.dataset.status;
      refreshSupportPage();
    });
  }

  refreshSupportPage();
}

// =========================================================
// Page : Paramètres
// =========================================================
// Les interrupteurs de préférences sont déjà gérés plus haut de façon
// générique (classe .switch).

const pushNotifCountDaily = document.getElementById('pushNotifCountDaily');
if (pushNotifCountDaily) {
  adminApi.getAnalyticsSummary()
    .then((summary) => {
      const fmt = new Intl.NumberFormat('fr-FR');
      pushNotifCountDaily.textContent = `${fmt.format(summary.totalUsers)} utilisateurs concernés`;
      const streakEl = document.getElementById('pushNotifCountStreak');
      if (streakEl) streakEl.textContent = `${fmt.format(summary.totalUsers)} utilisateurs concernés`;
    })
    .catch(() => {
      pushNotifCountDaily.textContent = 'Indisponible';
      const streakEl = document.getElementById('pushNotifCountStreak');
      if (streakEl) streakEl.textContent = 'Indisponible';
    });
}

// Déclenché ici (fin de script) pour que tous les helpers (ICON_FLAME,
// leagueBadge, etc., définis plus haut dans le fichier) soient déjà
// initialisés au moment de l'appel.
if (document.getElementById('page-overview')) {
  refreshOverviewPage();
}


// =========================================================
// Page : Modération — signalements des fonctions entre amis
// (GET/POST /backoffice/moderation/*, permission « moderation »)
// =========================================================
const moderationTableBody = document.getElementById('moderationTableBody');
if (moderationTableBody) {
  const statusFilter = document.getElementById('moderationStatusFilter');
  const loadMoreBtn = document.getElementById('moderationLoadMoreBtn');
  const footLabel = document.getElementById('moderationTableFootLabel');
  const listSub = document.getElementById('moderationListSub');
  const esc = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const REASON_LABEL = { spam: 'Spam', harassment: 'Harcèlement', inappropriate: 'Contenu inapproprié', other: 'Autre' };
  const KIND_LABEL = { user: 'Profil', message: 'Message', achievement: 'Réussite' };
  const STATUS_LABEL = { open: 'À traiter', reviewed: 'Classé', actioned: 'Sanctionné' };

  let currentStatus = 'open';
  let items = [];
  let nextCursor = null;

  const formatDate = (iso) =>
    new Date(iso).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

  const who = (u) => {
    if (!u) return '—';
    const initials = (u.avatarInitials || (u.displayName || '?').split(/\s+/).map(p => p[0]).join('').slice(0,2).toUpperCase());
    const id = u.id || u.userId || u.displayName || 'x';
    const colors = avatarColorsFor(String(id)).split(',');
    return `<div class="u-cell"><span class="u-avatar" style="--u-c1:${colors[0]}; --u-c2:${colors[1]}"><span class="u-avatar-text">${esc(initials)}</span></span><div class="u-ident"><div class="u-name" title="${esc(u.displayName || '')}">${esc(u.displayName || 'Utilisateur')}</div><div class="u-email" title="${esc(u.email || '')}">${esc(u.email || '')}</div></div></div>`;
  };

  /** Résumé lisible de l'objet signalé (le texte libre n'existe que dans le mot d'un message). */
  function describeTarget(r) {
    const t = r.target;
    if (r.targetKind === 'message' && t) {
      const note = t.note ? `« ${esc(t.note)} »` : '<span class="feed-time">sans mot</span>';
      return `${KIND_LABEL.message} (${esc(t.kind)}) — ${note}`;
    }
    if (r.targetKind === 'achievement' && t) return `${KIND_LABEL.achievement} — ${esc(t.type)}`;
    return KIND_LABEL[r.targetKind] || esc(r.targetKind);
  }

  function badges(r) {
    const u = r.targetUser || {};
    const out = [];
    if (u.bannedAt) out.push('<span class="badge" style="background:#e5484d22;color:#e5484d">Banni</span>');
    if (u.friendsDisabledAt) out.push('<span class="badge" style="background:#F0B25233;color:var(--amber)">Amis coupés</span>');
    if (r.reportsAgainstTarget > 1) out.push(`<span class="badge">${r.reportsAgainstTarget} signalements</span>`);
    return out.join(' ');
  }

  function render() {
    if (items.length === 0) {
      moderationTableBody.innerHTML = '<tr class="table-empty-row"><td colspan="6"><div class="table-empty-state"><span class="table-empty-icon">◎</span><span>Aucun signalement dans cette vue.</span></div></td></tr>';
    } else {
      moderationTableBody.innerHTML = items.map((r) => {
        const u = r.targetUser || {};
        const actions = r.status === 'open'
          ? `<div class="row-actions" style="justify-content:flex-end;gap:6px;flex-wrap:wrap;"><button type="button" class="btn-secondary" data-act="dismiss" data-id="${esc(r.id)}" style="padding:6px 10px;font-size:11.5px;">Classer</button>
             <button type="button" class="btn-secondary" data-act="disable_friends" data-id="${esc(r.id)}" style="padding:6px 10px;font-size:11.5px;">Couper amis</button>
             <button type="button" class="btn-edit" data-act="ban" data-id="${esc(r.id)}" style="padding:6px 10px;font-size:11.5px;background:linear-gradient(135deg,#ef4444,#dc2626);box-shadow:0 4px 14px rgba(239,68,68,.2);">Bannir</button></div>`
          : (u.friendsDisabledAt && !u.bannedAt
            ? `<div class="row-actions" style="justify-content:flex-end;"><button type="button" class="btn-secondary" data-restore="${esc(u.id)}" style="padding:6px 10px;font-size:11.5px;">Rétablir les amis</button></div>`
            : `<span class="status-dot ${r.status === 'actioned' ? 'banned' : 'active'}"><span class="status-dot-label">${STATUS_LABEL[r.status] || esc(r.status)}</span></span>`);
        return `
          <tr class="user-row">
            <td>${who(u)}<div style="margin-top:6px;display:flex;gap:6px;flex-wrap:wrap;">${badges(r)}</div></td>
            <td><div style="font-weight:600;font-size:12.5px;">${REASON_LABEL[r.reason] || esc(r.reason)}</div>${r.details ? `<div class="feed-time" style="margin-top:4px;">${esc(r.details)}</div>` : ''}</td>
            <td><div style="font-size:12.5px;color:var(--text-2);">${describeTarget(r)}</div></td>
            <td>${who(r.reporter)}</td>
            <td><span class="feed-time" style="font-family:var(--font-mono);font-size:11px;">${formatDate(r.createdAt)}</span></td>
            <td class="td-actions">${actions}</td>
          </tr>`;
      }).join('');
    }
    footLabel.textContent = `${items.length} signalement${items.length > 1 ? 's' : ''} affiché${items.length > 1 ? 's' : ''}`;
    loadMoreBtn.style.display = nextCursor ? '' : 'none';
  }

  async function loadSummary() {
    try {
      const s = await adminApi.getModerationSummary();
      document.getElementById('kpiModerationOpen').textContent = s.open;
      document.getElementById('kpiModerationToday').textContent = s.last24h;
    } catch (e) {
      console.error('Résumé modération', e);
    }
  }

  async function load(reset) {
    if (reset) { items = []; nextCursor = null; }
    try {
      const page = await adminApi.listReports({ status: currentStatus, cursor: reset ? null : nextCursor });
      items = items.concat(page.items);
      nextCursor = page.nextCursor;
      listSub.textContent = STATUS_LABEL[currentStatus];
      render();
    } catch (e) {
      listSub.textContent = e?.code === 'FORBIDDEN'
        ? 'Accès refusé — il faut la permission « Modération »'
        : 'Impossible de charger les signalements';
      moderationTableBody.innerHTML = '';
    }
  }

  const CONFIRM = {
    dismiss: 'Classer ce signalement sans suite ?',
    disable_friends: 'Couper l\'accès aux fonctions entre amis pour ce compte ? (L\'apprentissage n\'est pas touché.) Tous ses signalements ouverts seront marqués comme traités.',
    ban: 'Bannir ce compte ? Ses sessions sont révoquées immédiatement. Tous ses signalements ouverts seront marqués comme traités.',
  };

  moderationTableBody.addEventListener('click', async (e) => {
    const restore = e.target.closest('[data-restore]');
    if (restore) {
      if (!confirm('Rétablir l\'accès aux fonctions entre amis pour ce compte ?')) return;
      restore.disabled = true;
      try {
        await adminApi.setFriendsAccess(restore.getAttribute('data-restore'), true);
        showToast('Accès aux fonctions entre amis rétabli');
        await load(true);
      } catch (err) {
        showToast(err?.message || 'Échec');
        restore.disabled = false;
      }
      return;
    }
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    const action = btn.getAttribute('data-act');
    if (!confirm(CONFIRM[action])) return;
    btn.disabled = true;
    try {
      await adminApi.resolveReport(btn.getAttribute('data-id'), action);
      showToast({ dismiss: 'Signalement classé', disable_friends: 'Fonctions entre amis coupées', ban: 'Compte banni' }[action]);
      await Promise.all([load(true), loadSummary()]);
    } catch (err) {
      showToast(err?.message || 'Échec');
      btn.disabled = false;
    }
  });

  statusFilter.querySelectorAll('button').forEach((b) => {
    b.addEventListener('click', () => {
      statusFilter.querySelectorAll('button').forEach((x) => x.classList.remove('active'));
      b.classList.add('active');
      currentStatus = b.getAttribute('data-status');
      load(true);
    });
  });
  loadMoreBtn.addEventListener('click', () => load(false));

  loadSummary();
  load(true);
}

// =========================================================
// Monétisation → « Fonctions entre amis » (GET/PATCH /backoffice/config, champ `friends`)
// =========================================================
const friendsEnabledSwitch = document.getElementById('friendsEnabledSwitch');
if (friendsEnabledSwitch) {
  const rewardsSwitch = document.getElementById('challengeRewardsSwitch');
  const form = document.getElementById('friendsLimitsForm');
  const saveBtn = document.getElementById('friendsLimitsSaveBtn');
  const NUMBER_FIELDS = ['challengeWinGems', 'challengeCompleteGems', 'challengeRewardedPerWeek', 'messagesPerDayFree', 'messagesPerDayPremium'];

  const apply = (friends) => {
    friendsEnabledSwitch.classList.toggle('on', friends.friendsEnabled);
    friendsEnabledSwitch.setAttribute('aria-pressed', String(friends.friendsEnabled));
    const beta = friends.friendsBetaUserIds || [];
    document.getElementById('friendsEnabledSub').textContent = !friends.friendsEnabled
      ? 'Désactivées — aucune trace dans l\'app'
      : (beta.length ? `Activées pour ${beta.length} compte${beta.length > 1 ? 's' : ''} bêta seulement` : 'Activées pour tout le monde');
    rewardsSwitch.classList.toggle('on', friends.challengeRewardsEnabled);
    rewardsSwitch.setAttribute('aria-pressed', String(friends.challengeRewardsEnabled));
    document.getElementById('challengeRewardsSub').textContent = friends.challengeRewardsEnabled
      ? 'Versées en fin de défi (gagnant et objectif atteint)'
      : 'Suspendues — aucun défi ne rapporte de gemmes';
    NUMBER_FIELDS.forEach((f) => { form.elements[f].value = friends[f]; });
    form.elements.friendsBetaUserIds.value = beta.join('\n');
  };

  const enableAll = (on) => { friendsEnabledSwitch.disabled = !on; rewardsSwitch.disabled = !on; saveBtn.disabled = !on; };

  adminApi.getAppConfig()
    .then((cfg) => {
      if (!cfg.friends) throw new Error('Réglages amis absents (backend à mettre à jour)');
      apply(cfg.friends);
      enableAll(true);
    })
    .catch((e) => { document.getElementById('friendsEnabledSub').textContent = e?.message || 'Impossible de charger ces réglages'; });

  async function patch(body, okMessage) {
    enableAll(false);
    try {
      const cfg = await adminApi.updateAppConfig(body);
      apply(cfg.friends);
      showToast(okMessage);
    } catch (e) {
      showToast(e?.message || 'Échec de la mise à jour');
    } finally {
      enableAll(true);
    }
  }

  friendsEnabledSwitch.addEventListener('click', () => {
    const next = !friendsEnabledSwitch.classList.contains('on');
    if (next && !confirm('Activer les fonctions entre amis dans l\'app ?')) return;
    patch({ friendsEnabled: next }, `Fonctions entre amis ${next ? 'activées' : 'désactivées'}`);
  });
  rewardsSwitch.addEventListener('click', () => {
    const next = !rewardsSwitch.classList.contains('on');
    patch({ challengeRewardsEnabled: next }, `Gemmes des défis ${next ? 'réactivées' : 'suspendues'}`);
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const body = {};
    NUMBER_FIELDS.forEach((f) => { body[f] = Number(form.elements[f].value); });
    body.friendsBetaUserIds = form.elements.friendsBetaUserIds.value.split(/[\s,]+/).map((s) => s.trim()).filter(Boolean);
    patch(body, 'Réglages des fonctions entre amis enregistrés');
  });
}

// ---------- Analytics 12 (adaptation statique) : classement horizontal triable ----------
(function initAnalyticsRanking() {
  const list = document.getElementById('analyticsRankingList');
  const panel = document.getElementById('analyticsRankingPanel');
  const sub = document.getElementById('analyticsRankingSub');
  if (!list || !panel) return;

  let data = [];
  let sortBy = 'value';

  function getSorted() {
    const items = data.map((d, i) => ({ ...d, id: i }));
    if (sortBy === 'name') items.sort((a, b) => a.name.localeCompare(b.name, 'fr', { sensitivity: 'base' }));
    else items.sort((a, b) => b.value - a.value || a.name.localeCompare(b.name, 'fr', { sensitivity: 'base' }));
    return items;
  }

  function render() {
    if (!data.length) {
      list.innerHTML = '<div class="content-meta" style="padding:8px 0;">Aucune donnée de classement disponible.</div>';
      return;
    }
    const items = getSorted();
    const max = Math.max(1, ...items.map((i) => i.value));
    list.innerHTML = items.map((item, index) => {
      const pct = (item.value / max) * 100;
      const valueLabel = `${item.value.toLocaleString('fr-FR')} jour${item.value > 1 ? 's' : ''}`;
      return `
        <div class="ranking-item">
          <div class="ranking-label">
            <span class="ranking-rank">${index + 1}</span>
            <span class="ranking-name" title="${item.name}">${item.name}</span>
          </div>
          <div class="ranking-bar-wrap" role="img" aria-label="${item.name}: ${valueLabel} de série">
            <div class="ranking-bar" style="width:0%" data-width="${pct.toFixed(2)}%"></div>
          </div>
          <div class="ranking-value">${valueLabel}</div>
        </div>`;
    }).join('');

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const bars = list.querySelectorAll('.ranking-bar');
    if (reduce) {
      bars.forEach((bar) => { bar.style.width = bar.dataset.width; });
      return;
    }
    requestAnimationFrame(() => {
      bars.forEach((bar) => { bar.style.width = bar.dataset.width; });
    });
  }

  panel.querySelectorAll('.ranking-sort-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      sortBy = btn.dataset.sort === 'name' ? 'name' : 'value';
      panel.querySelectorAll('.ranking-sort-btn').forEach((b) => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      render();
    });
  });

  list.innerHTML = '<div class="content-meta" style="padding:8px 0;">Chargement…</div>';
  adminApi.getTopStreaks(8)
    .then((users) => {
      data = (users || []).map((u) => ({ name: u.displayName || 'Utilisateur', value: Number(u.streak) || 0 }));
      if (sub) sub.textContent = `Top ${data.length} apprenants par jours de série — triable`;
      render();
    })
    .catch((e) => {
      if (sub) sub.textContent = 'Classement indisponible';
      list.innerHTML = `<div class="content-meta" style="padding:8px 0;">Erreur de chargement : ${e?.message || e}</div>`;
    });
})();

// ---------- Cadeau groupé: aperçu UI (sans toucher la logique d'envoi) ----------
(function syncGiftSummary() {
  const byId = (id) => document.getElementById(id);
  const targetMode = byId('giftTargetMode');
  const segmentToggle = byId('giftSegmentToggle');
  const kindToggle = byId('giftKindToggle');
  const hearts = byId('giftAmountHearts');
  const gems = byId('giftAmountGems');
  const premium = byId('giftAmountPremium');
  const outTarget = byId('giftSummaryTarget');
  const outSegment = byId('giftSummarySegment');
  const outKind = byId('giftSummaryKind');
  const outAmount = byId('giftSummaryAmount');
  if (!targetMode || !outTarget) return;

  const activeText = (root) => root?.querySelector('button.active')?.textContent?.trim() || '—';
  const premiumLabel = () => {
    const v = premium?.value;
    const map = { '7': '7 jours', '30': '1 mois', '90': '3 mois', '365': '1 an', 'lifetime': 'À vie' };
    return map[v] || v || '—';
  };
  const update = () => {
    outTarget.textContent = activeText(targetMode);
    outSegment.textContent = activeText(segmentToggle);
    outKind.textContent = activeText(kindToggle);
    const kind = kindToggle?.querySelector('button.active')?.dataset?.kind;
    if (kind === 'gems') outAmount.textContent = `${gems?.value || 0} gemme(s)`;
    else if (kind === 'premium') outAmount.textContent = premiumLabel();
    else outAmount.textContent = `${hearts?.value || 0} cœur(s)`;
  };

  document.addEventListener('click', (e) => {
    if (e.target.closest('#giftTargetMode, #giftSegmentToggle, #giftKindToggle')) {
      setTimeout(update, 0);
    }
  });
  [hearts, gems, premium].forEach((el) => el?.addEventListener('input', update));
  [hearts, gems, premium].forEach((el) => el?.addEventListener('change', update));
  update();
})();
