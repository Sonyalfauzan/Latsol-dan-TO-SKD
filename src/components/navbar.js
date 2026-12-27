import { ROUTES } from '../config/constants.js';
import { escapeHtml } from '../utils/formatters.js';

const ICONS = {
  dashboard: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/></svg>',
  tryout: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>',
  latihan: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
  planner: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
  statistik: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>',
  sun: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>',
  moon: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>',
  cloud: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/></svg>',
  user: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>'
};

function formatSyncState(syncStatus) {
  if (!syncStatus) return null;
  const pending = syncStatus.pendingCount || 0;
  switch (syncStatus.status) {
    case 'syncing':
      return { text: 'Sinkron…', dot: 'syncing' };
    case 'synced':
      return { text: pending > 0 ? `Antrean ${pending}` : 'Cloud', dot: pending > 0 ? 'warn' : 'ok' };
    case 'offline':
      return { text: pending > 0 ? `Offline (${pending})` : 'Offline', dot: 'muted' };
    case 'error':
      return { text: 'Gagal Sync', dot: 'err' };
    default:
      return { text: pending > 0 ? `Lokal (${pending})` : 'Lokal', dot: 'muted' };
  }
}

export function renderNavbar(
  container,
  activeRoute,
  onNavigate,
  isExamLocked = false,
  theme = 'light',
  onToggleTheme = null,
  profile = null,
  onLogout = null,
  syncStatus = null,
  onManualSync = null
) {
  const items = [
    { id: ROUTES.DASHBOARD, label: 'Beranda', shortLabel: 'Beranda', icon: ICONS.dashboard },
    { id: ROUTES.TRYOUT, label: 'Tryout SKD', shortLabel: 'Tryout', icon: ICONS.tryout },
    { id: ROUTES.LATIHAN, label: 'Latihan Materi', shortLabel: 'Latihan', icon: ICONS.latihan },
    { id: ROUTES.PLANNER, label: 'Planner', shortLabel: 'Planner', icon: ICONS.planner },
    { id: ROUTES.STATISTIK, label: 'Laporan', shortLabel: 'Laporan', icon: ICONS.statistik }
  ];

  const sync = formatSyncState(syncStatus);
  const firstName = profile ? profile.name.split(' ')[0] : '';

  container.innerHTML = `
    <nav class="navbar" aria-label="Navigasi utama">
      <div class="navbar-inner">
        <button class="brand" data-nav="${ROUTES.DASHBOARD}" type="button" ${isExamLocked ? 'disabled' : ''}>
          <span class="brand-mark">CAT</span>
          <span class="brand-copy">
            <span class="brand-text">SKD CPNS 2026</span>
            <span class="brand-sub">Simulasi Mandiri</span>
          </span>
        </button>

        <div class="nav-links nav-links-desktop">
          ${items
            .map(
              (item) => `
              <button
                type="button"
                class="nav-link ${activeRoute === item.id ? 'active' : ''}"
                data-nav="${item.id}"
                aria-current="${activeRoute === item.id ? 'page' : 'false'}"
                ${isExamLocked && item.id !== activeRoute ? 'disabled' : ''}
              >
                <span class="nav-icon">${item.icon}</span>
                <span>${item.label}</span>
              </button>
            `
            )
            .join('')}
        </div>

        <div class="nav-actions">
          ${
            sync
              ? `<button type="button" class="nav-chip nav-sync" id="btn-sync-status" title="Status sinkronisasi cloud (klik untuk sinkron manual)">
                  <span class="sync-dot sync-${sync.dot}" aria-hidden="true"></span>
                  <span class="nav-chip-label">${escapeHtml(sync.text)}</span>
                </button>`
              : ''
          }
          <button type="button" class="nav-chip nav-icon-only" id="btn-theme-toggle" title="${theme === 'dark' ? 'Ganti ke tema terang' : 'Ganti ke tema gelap'}" aria-label="Ganti tema">
            ${theme === 'dark' ? ICONS.sun : ICONS.moon}
          </button>
          ${
            profile
              ? `<button type="button" class="nav-chip nav-profile" id="btn-logout" title="Ganti profil / keluar akun" ${isExamLocked ? 'disabled' : ''}>
                  ${profile.isCloud ? ICONS.cloud : ICONS.user}
                  <span class="nav-chip-label">${escapeHtml(firstName)}</span>
                </button>`
              : ''
          }
        </div>
      </div>
    </nav>

    <nav class="mobile-bottom-nav" aria-label="Navigasi seluler">
      ${items
        .map(
          (item) => `
          <button
            type="button"
            class="mobile-nav-item ${activeRoute === item.id ? 'active' : ''}"
            data-nav="${item.id}"
            aria-current="${activeRoute === item.id ? 'page' : 'false'}"
            ${isExamLocked && item.id !== activeRoute ? 'disabled' : ''}
          >
            <span class="mobile-nav-icon">${item.icon}</span>
            <span class="mobile-nav-label">${item.shortLabel}</span>
          </button>
        `
        )
        .join('')}
    </nav>
  `;

  container.querySelectorAll('[data-nav]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.disabled) return;
      onNavigate(btn.dataset.nav);
    });
  });

  const sBtn = container.querySelector('#btn-sync-status');
  if (sBtn && onManualSync) sBtn.addEventListener('click', onManualSync);

  const tBtn = container.querySelector('#btn-theme-toggle');
  if (tBtn && onToggleTheme) tBtn.addEventListener('click', onToggleTheme);

  const lBtn = container.querySelector('#btn-logout');
  if (lBtn && onLogout) lBtn.addEventListener('click', () => !lBtn.disabled && onLogout());
}
