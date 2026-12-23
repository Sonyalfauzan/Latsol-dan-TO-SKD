import { REGULATION } from '../config/regulation.js';
import { escapeHtml } from '../utils/formatters.js';

export function renderLoginPage(
  container,
  {
    profiles = [],
    cloudConfig = null,
    onLogin,
    onSelectProfile,
    onCloudSignIn,
    onCloudSignUp,
    onCloudMagicLink,
    onSaveCloudConfig
  }
) {
  const isCloudReady = Boolean(cloudConfig?.supabaseUrl && cloudConfig?.supabaseAnonKey);

  container.innerHTML = `
    <section class="login-shell">
      <div class="login-card">
        <div class="login-brand">
          <span class="brand-mark">CAT</span>
          <span class="pill pill-blue">${escapeHtml(REGULATION.title)} · v5.1</span>
        </div>
        <h1>Masuk ke Platform SKD CPNS 2026</h1>
        <p class="muted-note">Gunakan akun <strong>Cloud (Supabase)</strong> untuk menyimpan &amp; menyinkronkan riwayat lintas perangkat, atau lanjutkan dengan profil <strong>Lokal</strong> di perangkat ini. Ini bukan sistem autentikasi resmi BKN.</p>

        <div class="login-tabs" role="tablist" style="display:flex;gap:8px;margin:14px 0;">
          <button type="button" class="btn btn-primary" id="tab-cloud" data-tab="cloud" style="flex:1;">☁️ Akun Cloud</button>
          <button type="button" class="btn btn-secondary" id="tab-local" data-tab="local" style="flex:1;">📴 Profil Lokal</button>
        </div>

        <div id="panel-cloud">
          ${
            isCloudReady
              ? `<p class="muted-note" style="margin:0 0 10px;">Status Cloud: <strong style="color:#16a34a;">Terhubung</strong> (${escapeHtml(cloudConfig.supabaseUrl)})</p>`
              : `<p class="muted-note" style="margin:0 0 10px;">Cloud Supabase belum dikonfigurasi. Isi <em>URL</em> &amp; <em>Anon Key</em> di bawah atau atur melalui file <code>.env</code> server.</p>`
          }

          <form id="cloud-auth-form" class="login-form">
            <label class="field">
              <span>Email</span>
              <input type="email" id="cloud-email" placeholder="nama@email.com" required autocomplete="email" />
            </label>
            <label class="field" id="cloud-password-wrap">
              <span>Password (kosongkan jika pakai Magic Link)</span>
              <input type="password" id="cloud-password" placeholder="Minimal 6 karakter" minlength="6" autocomplete="current-password" />
            </label>
            <label class="field" id="cloud-name-wrap">
              <span>Nama Tampilan (opsional untuk akun baru)</span>
              <input type="text" id="cloud-name" placeholder="Contoh: Raka Pratama" maxlength="60" />
            </label>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
              <button type="button" class="btn btn-primary" id="btn-cloud-signin" ${isCloudReady ? '' : 'disabled'}>Masuk Email</button>
              <button type="button" class="btn btn-secondary" id="btn-cloud-signup" ${isCloudReady ? '' : 'disabled'}>Daftar Akun</button>
            </div>
            <button type="button" class="btn btn-secondary btn-block" id="btn-cloud-magic" ${isCloudReady ? '' : 'disabled'}>✨ Kirim Magic Link ke Email</button>
          </form>

          <details style="margin-top:12px;">
            <summary style="cursor:pointer;font-size:13px;opacity:0.85;">⚙️ Pengaturan Koneksi Supabase (Opsional)</summary>
            <form id="cloud-config-form" class="login-form" style="margin-top:8px;">
              <label class="field">
                <span>Supabase Project URL</span>
                <input type="url" id="cfg-supabase-url" value="${escapeHtml(cloudConfig?.supabaseUrl || '')}" placeholder="https://xxxx.supabase.co" />
              </label>
              <label class="field">
                <span>Supabase Anon Key (publik)</span>
                <input type="text" id="cfg-supabase-key" value="${escapeHtml(cloudConfig?.supabaseAnonKey || '')}" placeholder="eyJhbGciOi..." />
              </label>
              <button type="submit" class="btn btn-secondary btn-block">Simpan Konfigurasi Cloud</button>
            </form>
          </details>
        </div>

        <div id="panel-local" style="display:none;">
          <form id="login-form" class="login-form">
            <label class="field">
              <span>Nama Peserta</span>
              <input type="text" id="login-name" placeholder="Contoh: Raka Pratama" required maxlength="60" />
            </label>
            <label class="field">
              <span>Target Instansi / Formasi (Opsional)</span>
              <input type="text" id="login-agency" placeholder="Contoh: Kemenkeu — Analis Anggaran" maxlength="80" />
            </label>
            <div class="login-row-2">
              <label class="field">
                <span>Kategori Ambang Batas Default</span>
                <select id="login-category">
                  ${Object.entries(REGULATION.categories)
                    .map(([k, v]) => `<option value="${k}">${escapeHtml(v.label)}</option>`)
                    .join('')}
                </select>
              </label>
              <label class="field">
                <span>Target Sesi / Minggu</span>
                <input type="number" id="login-goal" min="1" max="30" value="5" />
              </label>
            </div>
            <button type="submit" class="btn btn-primary btn-block">Masuk Mode Lokal</button>
          </form>

          ${
            profiles.length > 0
              ? `
            <div class="saved-profiles">
              <h4>Profil Lokal Tersimpan di Perangkat Ini</h4>
              <div class="profile-chips">
                ${profiles
                  .map(
                    (p) => `
                    <button type="button" class="profile-chip" data-pid="${escapeHtml(p.id)}">
                      <strong>${escapeHtml(p.name)}</strong>
                      <small>${escapeHtml(p.targetAgency || 'Umum')}</small>
                    </button>
                  `
                  )
                  .join('')}
              </div>
            </div>
          `
              : ''
          }
        </div>
      </div>
    </section>
  `;

  const tabCloud = container.querySelector('#tab-cloud');
  const tabLocal = container.querySelector('#tab-local');
  const panelCloud = container.querySelector('#panel-cloud');
  const panelLocal = container.querySelector('#panel-local');

  function switchTab(mode) {
    const cloudActive = mode === 'cloud';
    panelCloud.style.display = cloudActive ? '' : 'none';
    panelLocal.style.display = cloudActive ? 'none' : '';
    tabCloud.className = cloudActive ? 'btn btn-primary' : 'btn btn-secondary';
    tabLocal.className = cloudActive ? 'btn btn-secondary' : 'btn btn-primary';
  }

  tabCloud.addEventListener('click', () => switchTab('cloud'));
  tabLocal.addEventListener('click', () => switchTab('local'));
  if (!isCloudReady && profiles.length > 0) switchTab('local');

  container.querySelector('#login-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = container.querySelector('#login-name').value;
    const targetAgency = container.querySelector('#login-agency').value;
    const category = container.querySelector('#login-category').value;
    const weeklyGoal = Number(container.querySelector('#login-goal').value) || 5;
    onLogin({ name, targetAgency, category, weeklyGoal });
  });

  container.querySelectorAll('[data-pid]').forEach((btn) => {
    btn.addEventListener('click', () => onSelectProfile(btn.dataset.pid));
  });

  const emailEl = container.querySelector('#cloud-email');
  const passEl = container.querySelector('#cloud-password');
  const nameEl = container.querySelector('#cloud-name');

  const btnSignIn = container.querySelector('#btn-cloud-signin');
  const btnSignUp = container.querySelector('#btn-cloud-signup');
  const btnMagic = container.querySelector('#btn-cloud-magic');

  if (btnSignIn && onCloudSignIn) {
    btnSignIn.addEventListener('click', () => {
      onCloudSignIn({ email: emailEl.value, password: passEl.value });
    });
  }
  if (btnSignUp && onCloudSignUp) {
    btnSignUp.addEventListener('click', () => {
      onCloudSignUp({ email: emailEl.value, password: passEl.value, name: nameEl.value });
    });
  }
  if (btnMagic && onCloudMagicLink) {
    btnMagic.addEventListener('click', () => {
      onCloudMagicLink({ email: emailEl.value });
    });
  }

  const cfgForm = container.querySelector('#cloud-config-form');
  if (cfgForm && onSaveCloudConfig) {
    cfgForm.addEventListener('submit', (e) => {
      e.preventDefault();
      onSaveCloudConfig({
        supabaseUrl: container.querySelector('#cfg-supabase-url').value,
        supabaseAnonKey: container.querySelector('#cfg-supabase-key').value
      });
    });
  }
}
