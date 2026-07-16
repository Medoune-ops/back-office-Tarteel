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
const root = document.documentElement;
const themeToggle = document.getElementById('themeToggle');
if (themeToggle) {
  themeToggle.addEventListener('click', () => {
    const current = root.getAttribute('data-theme');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const isDark = current ? current === 'dark' : prefersDark;
    root.setAttribute('data-theme', isDark ? 'light' : 'dark');
  });
}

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
  btn.addEventListener('click', () => {
    const target = document.getElementById(btn.dataset.target);
    if (!target) return;
    target.type = target.type === 'password' ? 'text' : 'password';
  });
});

// ---------- Page de connexion (connexion.html) ----------
const loginForm = document.getElementById('loginForm');
if (loginForm) {
  const loginError = document.getElementById('loginError');
  const loginSubmitBtn = loginForm.querySelector('button[type="submit"]');
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    loginError.hidden = true;
    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;

    loginSubmitBtn.disabled = true;
    try {
      const admin = await adminApi.login(email, password);
      showToast(`Bienvenue, ${admin.displayName}`);
      setTimeout(() => { window.location.href = 'index.html'; }, 500);
    } catch (err) {
      console.error('Échec de connexion:', err.code, err.status, err.message);
      if (err.code === 'NETWORK_ERROR') {
        loginError.textContent = err.message;
      } else if (err.code === 'INVALID_CREDENTIALS') {
        loginError.textContent = 'Email ou mot de passe incorrect. Vérifiez les identifiants transmis par votre administrateur.';
      } else if (err.code === 'ADMIN_ACCOUNT_DISABLED') {
        loginError.textContent = 'Ce compte a été désactivé. Contactez un administrateur.';
      } else {
        loginError.textContent = `Une erreur inattendue est survenue (${err.code || err.message || 'inconnue'}).`;
      }
      loginError.hidden = false;
      loginSubmitBtn.disabled = false;
    }
  });
}

// ---------- Panneau de notifications (cloche topbar) ----------
const notifBtn = document.getElementById('notifBtn');
if (notifBtn) {
  const notifPanel = document.getElementById('notifPanel');
  const notifPing = document.getElementById('notifPing');

  notifBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    notifPanel.classList.toggle('open');
  });

  document.addEventListener('click', (e) => {
    if (notifPanel.classList.contains('open') && !notifPanel.contains(e.target) && e.target !== notifBtn) {
      notifPanel.classList.remove('open');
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
  }

  profileBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    profilePanel.classList.toggle('open');
  });

  document.addEventListener('click', (e) => {
    if (profilePanel.classList.contains('open') && !profilePanel.contains(e.target) && e.target !== profileBtn) {
      profilePanel.classList.remove('open');
    }
  });

  const profileThemeLink = document.getElementById('profileThemeLink');
  if (profileThemeLink && themeToggle) {
    profileThemeLink.addEventListener('click', () => {
      themeToggle.click();
      profilePanel.classList.remove('open');
    });
  }

  const profileLogoutBtn = document.getElementById('profileLogoutBtn');
  if (profileLogoutBtn) {
    profileLogoutBtn.addEventListener('click', () => {
      profilePanel.classList.remove('open');
      adminApi.logout();
    });
  }
}

// ---------- Modale édition du tarif (Vue d'ensemble + Monétisation) ----------
const priceModalOverlay = document.getElementById('priceModalOverlay');
if (priceModalOverlay) {
  function openPriceModal() { priceModalOverlay.classList.add('open'); }

  document.querySelectorAll('.js-edit-price').forEach(btn => {
    btn.addEventListener('click', openPriceModal);
  });
  document.getElementById('priceModalCancel').addEventListener('click', () => priceModalOverlay.classList.remove('open'));
  priceModalOverlay.addEventListener('click', (e) => { if (e.target === priceModalOverlay) priceModalOverlay.classList.remove('open'); });

  document.getElementById('priceModalSave').addEventListener('click', () => {
    const monthly = Number(document.getElementById('priceInputMonthly').value) || 0;
    const annual = Number(document.getElementById('priceInputAnnual').value) || 0;
    const monthlyStr = monthly.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const annualStr = annual.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
    document.querySelectorAll('.js-price-value').forEach(el => { el.textContent = monthlyStr; });
    document.querySelectorAll('.js-annual-value').forEach(el => { el.textContent = annualStr; });
    priceModalOverlay.classList.remove('open');
    showToast('Tarif mis à jour avec succès');
  });
}

// ---------- Modale générique d'édition d'un prix/coût unique (packs de gemmes, coûts en gemmes, achats directs) ----------
const itemPriceModalOverlay = document.getElementById('itemPriceModalOverlay');
if (itemPriceModalOverlay) {
  const itemPriceModalTitle = document.getElementById('itemPriceModalTitle');
  const itemPriceModalLabel = document.getElementById('itemPriceModalLabel');
  const itemPriceInput = document.getElementById('itemPriceInput');
  let currentEditItem = null;

  document.querySelectorAll('.js-edit-item').forEach(btn => {
    btn.addEventListener('click', () => {
      currentEditItem = btn.dataset.item;
      const label = btn.dataset.label;
      const value = btn.dataset.value;
      const unit = btn.dataset.unit;
      itemPriceModalTitle.textContent = `Modifier « ${label} »`;
      itemPriceModalLabel.textContent = unit === '€' ? 'Prix (€)' : 'Coût (gemmes 💎)';
      itemPriceInput.value = value;
      itemPriceInput.step = unit === '€' ? '0.01' : '1';
      itemPriceModalOverlay.classList.add('open');
    });
  });

  document.getElementById('itemPriceModalCancel').addEventListener('click', () => itemPriceModalOverlay.classList.remove('open'));
  itemPriceModalOverlay.addEventListener('click', (e) => { if (e.target === itemPriceModalOverlay) itemPriceModalOverlay.classList.remove('open'); });

  document.getElementById('itemPriceModalSave').addEventListener('click', () => {
    if (!currentEditItem) return;
    const btn = document.querySelector(`.js-edit-item[data-item="${currentEditItem}"]`);
    const valueEl = document.getElementById(`price-${currentEditItem}`);
    const unit = btn.dataset.unit;
    const newValue = Number(itemPriceInput.value) || 0;
    btn.dataset.value = newValue;

    if (unit === '€') {
      valueEl.textContent = newValue.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
    } else {
      valueEl.textContent = `💎 ${newValue.toLocaleString('fr-FR')}`;
    }

    itemPriceModalOverlay.classList.remove('open');
    showToast(`« ${btn.dataset.label} » mis à jour avec succès`);
  });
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

  announceSendBtn.addEventListener('click', () => {
    const title = announceTitleInput.value.trim();
    const message = announceMessageInput.value.trim();
    if (!title || !message) {
      showToast('Ajoutez un titre et un message avant d\'envoyer');
      return;
    }
    const type = typePlaceholders[currentAnnounceType];
    const entry = document.createElement('div');
    entry.className = 'feed-item';
    entry.style.cursor = 'default';
    entry.innerHTML = `
      <span class="feed-icon" style="--fi-bg: ${type.bg}; --fi-color: ${type.color}">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">${type.icon}</svg>
      </span>
      <span class="feed-text"><b>${title}</b><br/>${message}</span>
      <span class="feed-time">à l'instant</span>
    `;
    announceHistory.insertBefore(entry, announceHistory.firstChild);

    showToast(`Notification envoyée à ${audienceLabels[currentAudience]}`);
    announceTitleInput.value = '';
    announceMessageInput.value = '';
    updatePreview();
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
          const label = MODULE_LABEL_BY_ENUM[p.module] || p.module;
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
      <button class="member-pwd-btn js-change-password" data-member-id="${member.id}" data-member="${member.displayName}" title="Modifier le mot de passe">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="10" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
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
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">${iconSvg}</svg>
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
  sw.addEventListener('click', () => {
    sw.classList.toggle('on');
    const label = sw.closest('.toggle-row').querySelector('.toggle-row-title').textContent;
    showToast(`${label} ${sw.classList.contains('on') ? 'activé' : 'désactivé'}`);
  });
});

// ---------- Premium gratuit pour tous (événement type Ramadan) ----------
const eventPremiumSwitch = document.getElementById('eventPremiumSwitch');
if (eventPremiumSwitch) {
  const eventPremiumModalOverlay = document.getElementById('eventPremiumModalOverlay');
  const eventPremiumModalTitle = document.getElementById('eventPremiumModalTitle');
  const eventPremiumModalBody = document.getElementById('eventPremiumModalBody');
  const eventPremiumModalConfirm = document.getElementById('eventPremiumModalConfirm');
  const eventPremiumStatus = document.getElementById('eventPremiumStatus');
  const eventPremiumCard = eventPremiumSwitch.closest('.event-premium-card');

  eventPremiumSwitch.addEventListener('click', () => {
    const willActivate = !eventPremiumSwitch.classList.contains('on');
    if (willActivate) {
      eventPremiumModalTitle.textContent = 'Activer Premium pour tous les utilisateurs ?';
      eventPremiumModalBody.textContent = "Tous les utilisateurs (128 430 comptes, dont 96 322 actuellement gratuits) auront un accès complet aux fonctionnalités Premium sans facturation, jusqu'à désactivation manuelle. Les abonnements payants existants ne sont pas affectés.";
      eventPremiumModalConfirm.textContent = 'Activer';
    } else {
      eventPremiumModalTitle.textContent = 'Désactiver Premium gratuit pour tous ?';
      eventPremiumModalBody.textContent = "Les utilisateurs sans abonnement payant repasseront immédiatement en offre gratuite et perdront l'accès aux fonctionnalités Premium.";
      eventPremiumModalConfirm.textContent = 'Désactiver';
    }
    eventPremiumModalOverlay.classList.add('open');
  });

  document.getElementById('eventPremiumModalCancel').addEventListener('click', () => eventPremiumModalOverlay.classList.remove('open'));
  eventPremiumModalOverlay.addEventListener('click', (e) => { if (e.target === eventPremiumModalOverlay) eventPremiumModalOverlay.classList.remove('open'); });

  eventPremiumModalConfirm.addEventListener('click', () => {
    eventPremiumSwitch.classList.toggle('on');
    const isOn = eventPremiumSwitch.classList.contains('on');
    eventPremiumStatus.textContent = isOn ? 'Activé pour tous' : 'Désactivé';
    eventPremiumCard.classList.toggle('active', isOn);
    eventPremiumModalOverlay.classList.remove('open');
    showToast(isOn ? 'Premium gratuit activé pour tous les utilisateurs' : 'Premium gratuit désactivé pour tous les utilisateurs');
  });
}

// =========================================================
// Page : Vue d'ensemble
// =========================================================

// Toggle de plage temporelle
const rangeLabels = { '7j': '7 derniers jours', '30j': '30 derniers jours', '90j': '90 derniers jours' };
const rangeToggle = document.getElementById('rangeToggle');
if (rangeToggle) {
  rangeToggle.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    rangeToggle.querySelectorAll('button').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('chartRangeLabel').textContent = rangeLabels[btn.dataset.range];
  });
}

// Filtre utilisateurs (aperçu de la table sur la vue d'ensemble)
const userFilter = document.getElementById('userFilter');
const globalSearch = document.getElementById('globalSearch');

function filterUsersOverview(query) {
  const q = query.trim().toLowerCase();
  const rows = document.querySelectorAll('#usersTable tbody tr');
  let visible = 0;
  rows.forEach(row => {
    const match = row.dataset.name.toLowerCase().includes(q) || row.dataset.email.toLowerCase().includes(q);
    row.classList.toggle('row-hidden', !match);
    if (match) visible++;
  });
  document.getElementById('tableFootLabel').textContent =
    q ? `${visible} résultat(s) sur 128 430 utilisateurs` : `Affichage de 1 à 5 sur 128 430 utilisateurs`;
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

// Actions ligne (voir / offrir / bannir) sur l'aperçu de la table
const usersTable = document.getElementById('usersTable');
if (usersTable) {
  usersTable.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    const row = btn.closest('tr');
    const name = row.dataset.name;
    if (btn.classList.contains('act-view')) {
      window.location.href = `utilisateurs.html?q=${encodeURIComponent(name)}`;
    } else if (btn.classList.contains('act-ban')) {
      const statusEl = row.querySelector('.status-dot');
      statusEl.className = 'status-dot banned';
      statusEl.textContent = 'Banni';
      btn.classList.remove('act-ban');
      btn.classList.add('act-unban');
      btn.title = 'Réactiver';
      btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 12a9 9 0 1 0 2.6-6.3"/><path d="M3 4v5h5"/></svg>';
      showToast(`${name} a été banni`);
    } else if (btn.classList.contains('act-unban')) {
      const statusEl = row.querySelector('.status-dot');
      statusEl.className = 'status-dot active';
      statusEl.textContent = 'Actif';
      btn.classList.remove('act-unban');
      btn.classList.add('act-ban');
      btn.title = 'Bannir';
      btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="m5.5 5.5 13 13"/></svg>';
      showToast(`${name} a été réactivé`);
    }
  });
}

// =========================================================
// Page : Utilisateurs
// =========================================================

const usersData = [
  { name: 'Awa Diallo', email: 'awa.diallo@gmail.com', initials: 'AD', c1: '#6B4DFF', c2: '#5638CC', xp: '14 220 XP', streak: '62', hearts: 5, gems: 1240, league: 'gold', status: 'premium', activity: 'active' },
  { name: 'Moussa Sow', email: 'moussa.sow92@outlook.com', initials: 'MS', c1: '#F0820C', c2: '#C96A0A', xp: '31 040 XP', streak: '128', hearts: 3, gems: 3820, league: 'diamond', status: 'premium', activity: 'active' },
  { name: 'Fatoumata Ba', email: 'f.ba.pro@yahoo.fr', initials: 'FB', c1: '#F0B252', c2: '#C98A2E', xp: '6 815 XP', streak: '14', hearts: 1, gems: 210, league: 'silver', status: 'free', activity: 'idle' },
  { name: 'Ibrahima Fall', email: 'ibrahima.fall@gmail.com', initials: 'IF', c1: '#6B4DFF', c2: '#5638CC', xp: '58 302 XP', streak: '312', hearts: 5, gems: 7150, league: 'diamond', status: 'premium', activity: 'active' },
  { name: 'Papa Traoré', email: 'papa.traore44@hotmail.com', initials: 'PT', c1: '#8790A3', c2: '#565D70', xp: '1 204 XP', streak: '0', hearts: 0, gems: 0, league: 'bronze', status: 'banned', activity: 'banned' },
  { name: 'Aissatou Diop', email: 'aissatou.diop@gmail.com', initials: 'AD', c1: '#F0820C', c2: '#C96A0A', xp: '22 640 XP', streak: '87', hearts: 4, gems: 2050, league: 'emerald', status: 'premium', activity: 'active' },
  { name: 'Cheikh Ba', email: 'cheikh.ba@gmail.com', initials: 'CB', c1: '#6B4DFF', c2: '#5638CC', xp: '19 502 XP', streak: '198', hearts: 5, gems: 1580, league: 'gold', status: 'free', activity: 'active' },
  { name: 'Khadija Sy', email: 'khadija.sy21@yahoo.fr', initials: 'KS', c1: '#F0B252', c2: '#C98A2E', xp: '27 118 XP', streak: '287', hearts: 4, gems: 4300, league: 'diamond', status: 'premium', activity: 'active' },
  { name: 'Rokhaya Ndour', email: 'rokhaya.ndour@outlook.com', initials: 'RN', c1: '#8790A3', c2: '#565D70', xp: '9 340 XP', streak: '5', hearts: 2, gems: 60, league: 'bronze', status: 'free', activity: 'idle' },
];

const leagueLabels = { bronze: 'Bronze', silver: 'Argent', gold: 'Or', emerald: 'Émeraude', diamond: 'Diamant' };

// Flamme et gemme : mêmes emojis natifs que dans l'app mobile (pas d'icône vectorielle côté app).
const ICON_FLAME = '🔥';
const ICON_GEM = '💎';
// Cœur : dans l'app c'est une vraie icône (Feather "heart", rouge #FF4B4B), pas un emoji — on reproduit ça ici.
const ICON_HEART_FILLED = '<svg class="icon-heart filled" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8Z"/></svg>';
const ICON_HEART_EMPTY = '<svg class="icon-heart empty" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8Z"/></svg>';

function heartsHtml(n) {
  return ICON_HEART_FILLED.repeat(n) + ICON_HEART_EMPTY.repeat(5 - n);
}
function leagueBadge(league) {
  return `<span class="league-badge ${league}">${leagueLabels[league]}</span>`;
}
function statusBadge(status) {
  return status === 'premium'
    ? '<span class="badge premium">★ Premium</span>'
    : '<span class="badge free">Gratuit</span>';
}
function activityDot(activity) {
  if (activity === 'active') return '<span class="status-dot active">Actif</span>';
  if (activity === 'idle') return '<span class="status-dot idle">Inactif 5j</span>';
  return '<span class="status-dot banned">Banni</span>';
}
function actionsHtml(activity) {
  const banBtn = activity === 'banned'
    ? '<button class="danger act-unban" title="Réactiver"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 12a9 9 0 1 0 2.6-6.3"/><path d="M3 4v5h5"/></svg></button>'
    : '<button class="danger act-ban" title="Bannir"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="m5.5 5.5 13 13"/></svg></button>';
  return `<div class="row-actions">
    <button class="act-view" title="Voir la fiche et offrir"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7Z"/><circle cx="12" cy="12" r="3"/></svg></button>
    ${banBtn}
  </div>`;
}

// ---------- Modal Fiche utilisateur : offrir cœurs, gemmes, Premium ----------
const userModalOverlay = document.getElementById('userModalOverlay');
let currentModalUser = null;

function refreshUserModal() {
  if (!userModalOverlay || !currentModalUser) return;
  const u = currentModalUser;
  document.getElementById('userModalInitials').textContent = u.initials;
  document.getElementById('userModalInitials').style.background = `linear-gradient(135deg, ${u.c1}, ${u.c2})`;
  document.getElementById('userModalName').textContent = u.name;
  document.getElementById('userModalEmail').textContent = u.email;
  document.getElementById('userModalHearts').innerHTML = heartsHtml(u.hearts);
  document.getElementById('userModalGems').textContent = `${ICON_GEM} ${u.gems.toLocaleString('fr-FR')}`;
  document.getElementById('userModalStreak').textContent = `${ICON_FLAME} ${u.streak}`;
  document.getElementById('userModalStatus').innerHTML = statusBadge(u.status);

  const premiumInfo = document.getElementById('userModalPremiumInfo');
  if (u.status === 'premium') {
    premiumInfo.textContent = u.premiumUntil ? `Premium actif jusqu'au ${u.premiumUntil}` : 'Premium actif (abonnement payant)';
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

  document.getElementById('grantHeartsBtn').addEventListener('click', () => {
    const amount = Math.max(1, Math.min(5, Number(document.getElementById('grantHeartsInput').value) || 1));
    currentModalUser.hearts = Math.min(5, currentModalUser.hearts + amount);
    refreshUserModal();
    renderUsersTableFull(document.getElementById('userFilterFull') ? document.getElementById('userFilterFull').value : '', currentStatusFilter);
    showToast(`${amount} cœur(s) offert(s) à ${currentModalUser.name}`);
  });

  document.getElementById('grantGemsBtn').addEventListener('click', () => {
    const amount = Math.max(1, Number(document.getElementById('grantGemsInput').value) || 0);
    currentModalUser.gems += amount;
    refreshUserModal();
    renderUsersTableFull(document.getElementById('userFilterFull') ? document.getElementById('userFilterFull').value : '', currentStatusFilter);
    showToast(`${amount.toLocaleString('fr-FR')} gemmes offertes à ${currentModalUser.name}`);
  });

  document.getElementById('grantPremiumBtn').addEventListener('click', () => {
    const durationValue = document.getElementById('grantPremiumDuration').value;
    const durationLabels = { '7': '7 jours', '30': '1 mois', '90': '3 mois', '365': '1 an', 'lifetime': 'à vie' };
    currentModalUser.status = 'premium';
    if (durationValue !== 'lifetime') {
      const until = new Date();
      until.setDate(until.getDate() + Number(durationValue));
      currentModalUser.premiumUntil = until.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
    } else {
      currentModalUser.premiumUntil = null;
    }
    refreshUserModal();
    renderUsersTableFull(document.getElementById('userFilterFull') ? document.getElementById('userFilterFull').value : '', currentStatusFilter);
    showToast(`Premium offert à ${currentModalUser.name} (${durationLabels[durationValue]})`);
  });
}

function renderUsersTableFull(filterQuery, statusFilter) {
  const tbody = document.getElementById('usersTableFullBody');
  if (!tbody) return;
  const q = (filterQuery || '').trim().toLowerCase();
  const sf = statusFilter || 'all';
  const rows = usersData.filter(u => {
    const matchesQuery = u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
    const matchesStatus = sf === 'all' || (sf === 'banned' ? u.activity === 'banned' : u.status === sf && u.activity !== 'banned');
    return matchesQuery && matchesStatus;
  });
  tbody.innerHTML = rows.map(u => `
    <tr data-name="${u.name}" data-email="${u.email}">
      <td>
        <div class="u-cell">
          <span class="u-avatar" style="--u-c1:${u.c1}; --u-c2:${u.c2}">${u.initials}</span>
          <div>
            <div class="u-name">${u.name}</div>
            <div class="u-email">${u.email}</div>
          </div>
        </div>
      </td>
      <td><span class="xp-val">${u.xp}</span></td>
      <td><span class="streak-val">${ICON_FLAME} ${u.streak}</span></td>
      <td><span class="hearts-val">${heartsHtml(u.hearts)}</span></td>
      <td><span class="gem-val">${ICON_GEM} ${u.gems.toLocaleString('fr-FR')}</span></td>
      <td>${leagueBadge(u.league)}</td>
      <td>${statusBadge(u.status)}</td>
      <td>${activityDot(u.activity)}</td>
      <td>${actionsHtml(u.activity)}</td>
    </tr>
  `).join('');
  const footLabel = document.getElementById('tableFootLabelFull');
  if (footLabel) {
    footLabel.textContent = (q || sf !== 'all')
      ? `${rows.length} résultat(s) sur 128 430 utilisateurs`
      : `Affichage de 1 à ${rows.length} sur 128 430 utilisateurs`;
  }
}

const userFilterFull = document.getElementById('userFilterFull');
const userStatusFilter = document.getElementById('userStatusFilter');
let currentStatusFilter = 'all';

if (userFilterFull) {
  userFilterFull.addEventListener('input', () => renderUsersTableFull(userFilterFull.value, currentStatusFilter));
}
if (userStatusFilter) {
  userStatusFilter.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    userStatusFilter.querySelectorAll('button').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentStatusFilter = btn.dataset.status;
    renderUsersTableFull(userFilterFull ? userFilterFull.value : '', currentStatusFilter);
  });
}

const usersTableFullBody = document.getElementById('usersTableFullBody');
if (usersTableFullBody) {
  usersTableFullBody.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    const row = btn.closest('tr');
    const name = row.dataset.name;
    if (btn.classList.contains('act-view')) {
      const u = usersData.find(u => u.name === name);
      if (u) openUserModal(u);
    } else if (btn.classList.contains('act-ban')) {
      const u = usersData.find(u => u.name === name);
      if (u) u.activity = 'banned';
      renderUsersTableFull(userFilterFull ? userFilterFull.value : '', currentStatusFilter);
      showToast(`${name} a été banni`);
    } else if (btn.classList.contains('act-unban')) {
      const u = usersData.find(u => u.name === name);
      if (u) u.activity = 'active';
      renderUsersTableFull(userFilterFull ? userFilterFull.value : '', currentStatusFilter);
      showToast(`${name} a été réactivé`);
    }
  });
}

if (usersTableFullBody) {
  const urlParams = new URLSearchParams(window.location.search);
  const initialQuery = urlParams.get('q') || '';
  if (initialQuery && userFilterFull) userFilterFull.value = initialQuery;
  renderUsersTableFull(initialQuery, 'all');
}

// =========================================================
// Page : Contenu
// =========================================================

const contentData = [
  { name: 'An-Nas — الناس', meta: 'Hizb 60 · 6 leçons · 1 240 apprenants actifs', pct: 96, status: 'published' },
  { name: 'Al-Falaq — الفلق', meta: 'Hizb 60 · 5 leçons · 1 198 apprenants actifs', pct: 94, status: 'published' },
  { name: 'Al-Ikhlas — الإخلاص', meta: 'Hizb 60 · 4 leçons · 2 105 apprenants actifs', pct: 88, status: 'published' },
  { name: 'Al-Masad — المسد', meta: 'Hizb 60 · 5 leçons · 1 876 apprenants actifs', pct: 82, status: 'published' },
  { name: 'An-Nasr — النصر', meta: 'Hizb 60 · 4 leçons · 1 540 apprenants actifs', pct: 79, status: 'published' },
  { name: 'Al-Fatiha — الفاتحة', meta: 'Hizb 1 · 7 leçons · 980 apprenants actifs', pct: 71, status: 'published' },
  { name: 'Al-Kahf — الكهف', meta: 'Hizb 15-16 · 18 leçons · 540 apprenants actifs', pct: 54, status: 'published' },
  { name: 'Ya-Sin — يس', meta: 'Hizb 45 · 12 leçons · 0 apprenant actif', pct: 0, status: 'draft' },
];

const contentList = document.getElementById('contentList');
if (contentList) {
  contentList.innerHTML = contentData.map((c, i) => `
    <div class="content-item">
      <span class="content-rank">${i + 1}</span>
      <div style="min-width:140px;">
        <div class="content-name">${c.name}</div>
        <div class="content-meta">${c.meta}</div>
      </div>
      <div class="content-bar-wrap">
        <div class="content-bar"><div class="content-bar-fill" style="width:${c.pct}%"></div></div>
        <span class="content-pct">${c.pct}%</span>
      </div>
      <span class="content-status ${c.status}">${c.status === 'published' ? 'Publié' : 'Brouillon'}</span>
    </div>
  `).join('');
}

// =========================================================
// Page : Monétisation
// =========================================================
// Les interrupteurs de fonctionnalités et la modale de tarif sont déjà
// gérés plus haut de façon générique (classes .switch et .js-edit-price).

// =========================================================
// Page : Analytique
// =========================================================
// Aucune interaction dynamique pour l'instant : les graphiques et barres
// de rétention sont statiques (données de démonstration en dur dans le HTML).

// =========================================================
// Page : Paramètres
// =========================================================
// Les interrupteurs de préférences sont déjà gérés plus haut de façon
// générique (classe .switch).
