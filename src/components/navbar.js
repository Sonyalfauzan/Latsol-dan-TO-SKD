import { ROUTES } from '../config/constants.js';
import { escapeHtml } from '../utils/formatters.js';

function formatSyncBadge(syncStatus) {
  if (!syncStatus) return '';
  const pending = syncStatus.pendingCount || 0;
  switch (syncStatus.status) {
    case 'syncing':
      return '🔄 Sinkron…';
    case 'synced':
      return pending > 0 ? `⏳ Antrean ${pending}` : '☁️ Tersinkron';
    case 'offline':
      return pending > 0 ? `📴 Offline (${pending})` : '📴 Offline';
    case 'error':
      return '⚠️ Gagal Sync';
    default:
      return pending > 0 ? `⏳ Lokal (${pending})` : '📴 Lokal';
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
    { id: ROUTES.DASHBOARD, label: 'Dashboard' },
    { id: ROUTES.TRYOUT, label: 'Tryout SKD' },
    { id: ROUTES.LATIHAN, label: 'Latihan Materi' },
    { id: ROUTES.PLANNER, label: 'Planner' },
    { id: ROUTES.STATISTIK, label: 'Laporan' }
  ];

  const badgeText = formatSyncBadge(syncStatus);

  container.innerHTML = `
    <nav class="navbar">
      <div class="navbar-inner">
        <button class="brand" data-nav="${ROUTES.DASHBOARD}" type="button" ${isExamLocked ? 'disabled' : ''}>
          <span class="brand-mark">CAT</span>
          <span class="brand-text">SKD CPNS 2026</span>
        </button>
        <div class="nav-right">
          <div class="nav-links">
            ${items
              .map(
                (item) => `
                <button
                  type="button"
                  class="nav-link ${activeRoute === item.id ? 'active' : ''}"
                  data-nav="${item.id}"
                  ${isExamLocked && item.id !== activeRoute ? 'disabled' : ''}
                >
                  ${item.label}
                </button>
              `
              )
              .join('')}
          </div>
          ${
            badgeText
              ? `<button type="button" class="theme-toggle" id="btn-sync-status" title="Status sinkronisasi cloud (klik untuk sinkron manual)">${escapeHtml(badgeText)}</button>`
              : ''
          }
          <button type="button" class="theme-toggle" id="btn-theme-toggle" title="Ganti tema terang/gelap">
            ${theme === 'dark' ? '☀️ Terang' : '🌙 Gelap'}
          </button>
          ${
            profile
              ? `<button type="button" class="theme-toggle" id="btn-logout" title="Ganti profil / keluar akun" ${isExamLocked ? 'disabled' : ''}>${profile.isCloud ? '☁️' : '👤'} ${escapeHtml(profile.name.split(' ')[0])}</button>`
              : ''
          }
        </div>
      </div>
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
