// =========================================================
// Tarteel — Back Office
// Script unique partagé par toutes les pages.
// Chaque bloc vérifie la présence de ses éléments avant de
// s'exécuter, afin qu'un seul fichier serve toutes les pages.
// =========================================================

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
  document.getElementById('toastMsg').textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2800);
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
      showToast('Déconnexion simulée — session de démonstration');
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

// ---------- Invitation de membres avec permissions personnalisées (Paramètres) ----------
const inviteModalOverlay = document.getElementById('inviteModalOverlay');
if (inviteModalOverlay) {
  const inviteMemberBtn = document.getElementById('inviteMemberBtn');
  const inviteName = document.getElementById('inviteName');
  const inviteEmail = document.getElementById('inviteEmail');
  const teamMembersList = document.getElementById('teamMembersList');
  const memberColors = ['#6B4DFF,#5638CC', '#F0B252,#C98A2E', '#F0820C,#C96A0A', '#1FA873,#177a52'];
  let memberColorIndex = 0;

  function resetInviteForm() {
    inviteName.value = '';
    inviteEmail.value = '';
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

  document.getElementById('inviteModalSave').addEventListener('click', () => {
    const name = inviteName.value.trim();
    const email = inviteEmail.value.trim();
    if (!name || !email) {
      showToast('Renseignez un nom et un email avant d\'inviter');
      return;
    }

    const perms = [];
    inviteModalOverlay.querySelectorAll('.perm-grid-row').forEach(row => {
      const moduleName = row.dataset.module;
      const view = row.querySelector('.perm-view').checked;
      const edit = row.querySelector('.perm-edit').checked;
      if (edit) perms.push({ moduleName, label: `${moduleName} — modifier`, level: 'full' });
      else if (view) perms.push({ moduleName, label: `${moduleName} — voir`, level: 'partial' });
    });

    if (perms.length === 0) {
      showToast('Cochez au moins un module avant d\'inviter');
      return;
    }

    const initials = name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
    const colors = memberColors[memberColorIndex % memberColors.length];
    memberColorIndex++;

    const permsHtml = perms.map(p => `<span class="perm-cell ${p.level}">${p.label}</span>`).join('');
    const item = document.createElement('div');
    item.className = 'feed-item';
    item.style.cursor = 'default';
    item.innerHTML = `
      <span class="leader-avatar" style="width:32px; height:32px; border-radius:9px; background:linear-gradient(135deg,${colors}); color:#fff;">${initials}</span>
      <span class="feed-text">
        <b>${name}</b><br/><span style="color:var(--text-3)">${email}</span>
        <div class="member-perms">${permsHtml}</div>
      </span>
      <span class="badge free" style="margin-left:auto; flex-shrink:0;">Invité</span>
    `;
    teamMembersList.appendChild(item);

    inviteModalOverlay.classList.remove('open');
    showToast(`${name} a été invité avec des permissions personnalisées`);
  });
}

// ---------- Interrupteurs génériques (Monétisation / Paramètres) ----------
document.querySelectorAll('.switch').forEach(sw => {
  sw.addEventListener('click', () => {
    sw.classList.toggle('on');
    const label = sw.closest('.toggle-row').querySelector('.toggle-row-title').textContent;
    showToast(`${label} ${sw.classList.contains('on') ? 'activé' : 'désactivé'}`);
  });
});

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
      showToast(`Fiche de ${name} ouverte`);
    } else if (btn.classList.contains('act-gift')) {
      showToast(`Premium offert à ${name}`);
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
    <button class="act-view" title="Voir"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7Z"/><circle cx="12" cy="12" r="3"/></svg></button>
    <button class="gift act-gift" title="Offrir Premium"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M19 12v6a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-6"/><path d="M12 8c-1.5-4-6-4-6-1.5S9 8 12 8Zm0 0c1.5-4 6-4 6-1.5S15 8 12 8Z"/></svg></button>
    ${banBtn}
  </div>`;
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
      showToast(`Fiche de ${name} ouverte`);
    } else if (btn.classList.contains('act-gift')) {
      showToast(`Premium offert à ${name}`);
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
  renderUsersTableFull('', 'all');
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
