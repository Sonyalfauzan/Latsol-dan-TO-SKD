import { REGULATION } from '../config/regulation.js';
import { escapeHtml, formatDateTime, formatDuration } from '../utils/formatters.js';
import { getHistory } from '../services/historyService.js';
import { summarizePackageStatuses } from '../services/packageStatusService.js';

export function renderTryoutPage(
  container,
  { index, activeSession = null, onStartTryout, onResumeSession, onOpenSession }
) {
  const items = index.tryout.items || [];
  let selectedCategory = 'umum';
  let selectedDuration = REGULATION.durationMinutes.standard;
  let statusFilter = 'all';
  let searchQuery = '';
  let sortBy = 'default';

  function render() {
    const history = getHistory();
    const { counts, byPackage } = summarizePackageStatuses(
      items.map((i) => i.packageId),
      { activeSession, history }
    );

    const q = searchQuery.trim().toLowerCase();
    let visible = items.filter((item) => {
      const st = byPackage[item.packageId];
      if (statusFilter === 'not_started' && (st.attemptCount > 0 || st.isActive)) return false;
      if (statusFilter === 'in_progress' && !st.isActive) return false;
      if (statusFilter === 'completed' && st.attemptCount < 1) return false;
      if (statusFilter === 'retaken' && st.attemptCount <= 1) return false;
      if (q && !`${item.title} ${item.packageId}`.toLowerCase().includes(q)) return false;
      return true;
    });

    if (sortBy === 'score_desc') {
      visible = [...visible].sort(
        (a, b) => (byPackage[b.packageId].lastScore ?? -1) - (byPackage[a.packageId].lastScore ?? -1)
      );
    } else if (sortBy === 'attempts_desc') {
      visible = [...visible].sort(
        (a, b) => byPackage[b.packageId].attemptCount - byPackage[a.packageId].attemptCount
      );
    } else if (sortBy === 'recent') {
      visible = [...visible].sort(
        (a, b) =>
          new Date(byPackage[b.packageId].lastDate || 0).getTime() -
          new Date(byPackage[a.packageId].lastDate || 0).getTime()
      );
    }

    container.innerHTML = `
      <section class="section-header">
        <h1>Tryout Simulasi CAT SKD (50 Paket)</h1>
        <p>Setiap pengerjaan ulang selalu memulai simulasi baru (timer reset, jawaban kosong) tanpa mengubah nilai dan riwayat percobaan sebelumnya. Kunci jawaban disembunyikan selama ujian.</p>
      </section>

      <section class="status-summary-strip">
        <span class="status-pill-stat status-not-started">○ Belum dikerjakan: <strong>${counts.notStarted} paket</strong></span>
        <span class="status-pill-stat status-in-progress">● Sedang dikerjakan: <strong>${counts.inProgress} paket</strong></span>
        <span class="status-pill-stat status-completed">✓ Sudah dikerjakan: <strong>${counts.completedAny} paket</strong></span>
        <span class="status-pill-stat status-retaken">↻ Dikerjakan berulang kali: <strong>${counts.retaken} paket</strong></span>
        <span class="status-pill-stat">Total percobaan: <strong>${counts.totalAttempts}×</strong></span>
      </section>

      <section class="control-bar">
        <label class="field">
          <span>Kategori Formasi (Ambang Batas)</span>
          <select id="tryout-category">
            ${Object.entries(REGULATION.categories)
              .map(
                ([key, cat]) =>
                  `<option value="${key}" ${key === selectedCategory ? 'selected' : ''}>${escapeHtml(cat.label)} (${escapeHtml(cat.description)})</option>`
              )
              .join('')}
          </select>
        </label>
        <label class="field">
          <span>Alokasi Waktu</span>
          <select id="tryout-duration">
            <option value="100" ${selectedDuration === 100 ? 'selected' : ''}>100 menit (Standar)</option>
            <option value="130" ${selectedDuration === 130 ? 'selected' : ''}>130 menit (Disabilitas Sensorik Netra)</option>
          </select>
        </label>
        <label class="field">
          <span>Cari Paket</span>
          <input id="tryout-search" type="search" value="${escapeHtml(searchQuery)}" placeholder="Nama atau kode TO..." />
        </label>
        <label class="field">
          <span>Urutkan</span>
          <select id="tryout-sort">
            <option value="default" ${sortBy === 'default' ? 'selected' : ''}>Urutan Paket</option>
            <option value="recent" ${sortBy === 'recent' ? 'selected' : ''}>Terakhir Dikerjakan</option>
            <option value="score_desc" ${sortBy === 'score_desc' ? 'selected' : ''}>Nilai Tertinggi</option>
            <option value="attempts_desc" ${sortBy === 'attempts_desc' ? 'selected' : ''}>Paling Sering Diulang</option>
          </select>
        </label>
      </section>

      <div class="filter-pills" style="margin-bottom:14px">
        ${[
          ['all', `Semua (${counts.totalPackages})`],
          ['not_started', `Belum Dikerjakan (${counts.notStarted})`],
          ['in_progress', `Sedang Dikerjakan (${counts.inProgress})`],
          ['completed', `Sudah Dikerjakan (${counts.completedAny})`],
          ['retaken', `Dikerjakan Ulang (${counts.retaken})`]
        ]
          .map(
            ([k, l]) =>
              `<button type="button" class="pill-btn ${statusFilter === k ? 'active' : ''}" data-sf="${k}">${l}</button>`
          )
          .join('')}
      </div>

      <section class="packet-grid">
        ${
          visible.length
            ? visible
                .map((item) => {
                  const st = byPackage[item.packageId];
                  const statusSub =
                    st.attemptCount > 0
                      ? `<p class="packet-status-detail">Terakhir: <strong>${st.lastScore}</strong> · Terbaik: <strong>${st.bestScore}</strong> · ${st.attemptCount}× percobaan<br/><small>${escapeHtml(formatDateTime(st.lastDate))}</small></p>`
                      : st.isActive
                      ? `<p class="packet-status-detail">Sesi aktif tersimpan — lanjutkan dari soal terakhir.</p>`
                      : `<p class="packet-status-detail">Belum pernah dikerjakan.</p>`;

                  return `
                    <article class="packet-card ${st.badgeClass}">
                      <div class="packet-head">
                        <span class="pill pill-slate">${escapeHtml(item.packageId)}</span>
                        <span class="status-tag ${st.badgeClass}">${st.icon} ${escapeHtml(st.label)}${st.attemptCount > 1 ? ` · ${st.attemptCount}×` : ''}</span>
                      </div>
                      <h3>${escapeHtml(item.title)}</h3>
                      <p class="packet-meta">${item.totalQuestions} Soal · TWK ${item.composition.TWK} · TIU ${item.composition.TIU} · TKP ${item.composition.TKP}</p>
                      ${statusSub}
                      <div class="packet-actions">
                        ${
                          st.isActive
                            ? `<button type="button" class="btn btn-primary btn-block" data-resume="${escapeHtml(item.packageId)}">Lanjutkan</button>`
                            : st.attemptCount === 0
                            ? `<button type="button" class="btn btn-primary btn-block" data-pkg="${escapeHtml(item.packageId)}">Mulai</button>`
                            : `<button type="button" class="btn btn-primary" data-pkg="${escapeHtml(item.packageId)}">Kerjakan Ulang</button>
                               <button type="button" class="btn btn-secondary" data-view="${escapeHtml(st.latest.sessionId)}">Lihat Hasil</button>
                               <button type="button" class="btn btn-outline btn-block" data-hist="${escapeHtml(item.packageId)}">Riwayat Percobaan (${st.attemptCount})</button>`
                        }
                      </div>
                    </article>
                  `;
                })
                .join('')
            : '<p class="empty-state">Tidak ada paket yang cocok dengan filter ini.</p>'
        }
      </section>
      <div id="attempt-modal-host"></div>
    `;

    container.querySelector('#tryout-category').addEventListener('change', (e) => {
      selectedCategory = e.target.value;
    });
    container.querySelector('#tryout-duration').addEventListener('change', (e) => {
      selectedDuration = Number(e.target.value) || 100;
    });
    container.querySelector('#tryout-search').addEventListener('input', (e) => {
      searchQuery = e.target.value;
      render();
    });
    container.querySelector('#tryout-sort').addEventListener('change', (e) => {
      sortBy = e.target.value;
      render();
    });
    container.querySelectorAll('[data-sf]').forEach((btn) => {
      btn.addEventListener('click', () => {
        statusFilter = btn.dataset.sf;
        render();
      });
    });
    container.querySelectorAll('[data-pkg]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pkg = items.find((i) => i.packageId === btn.dataset.pkg);
        if (pkg && onStartTryout) {
          onStartTryout(pkg, { category: selectedCategory, durationMinutes: selectedDuration });
        }
      });
    });
    container.querySelectorAll('[data-resume]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (onResumeSession) onResumeSession(activeSession);
      });
    });
    container.querySelectorAll('[data-view]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (onOpenSession) onOpenSession(btn.dataset.view);
      });
    });
    container.querySelectorAll('[data-hist]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pkgId = btn.dataset.hist;
        const pkg = items.find((i) => i.packageId === pkgId);
        const st = byPackage[pkgId];
        if (!pkg || !st) return;
        const host = container.querySelector('#attempt-modal-host');
        const chrono = [...st.attempts].reverse();
        host.innerHTML = `
          <div class="modal-backdrop">
            <div class="modal-card modal-wide">
              <h3>Riwayat Percobaan — ${escapeHtml(pkg.title)}</h3>
              <p class="muted-note">Terbaik: <strong>${st.bestScore}</strong> · Terakhir: <strong>${st.lastScore}</strong> · Rata-rata: <strong>${st.avgScore}</strong> · Total: <strong>${st.attemptCount}×</strong></p>
              <div class="table-wrap">
                <table class="data-table">
                  <thead><tr><th>Percobaan</th><th>Nilai</th><th>Selisih</th><th>Durasi</th><th>Tanggal</th><th>Aksi</th></tr></thead>
                  <tbody>
                    ${chrono
                      .map((a, idx) => {
                        const sc = Number(a.scores?.total ?? a.total ?? 0);
                        const prevSc = idx > 0 ? Number(chrono[idx - 1].scores?.total ?? chrono[idx - 1].total ?? 0) : null;
                        const delta = prevSc === null ? '—' : `${sc - prevSc >= 0 ? '+' : ''}${sc - prevSc}`;
                        return `<tr><td>Percobaan ${idx + 1}</td><td><strong>${sc}</strong></td><td>${delta}</td><td>${escapeHtml(formatDuration(a.durationSeconds ?? a.durSec ?? 0))}</td><td>${escapeHtml(formatDateTime(a.completedAt || a.at))}</td><td><button type="button" class="btn btn-sm btn-secondary" data-open-sid="${escapeHtml(a.sessionId)}">Buka</button></td></tr>`;
                      })
                      .join('')}
                  </tbody>
                </table>
              </div>
              <div class="modal-actions">
                <button type="button" class="btn btn-secondary" id="close-hist-modal">Tutup</button>
              </div>
            </div>
          </div>
        `;
        host.querySelector('#close-hist-modal').addEventListener('click', () => {
          host.innerHTML = '';
        });
        host.querySelectorAll('[data-open-sid]').forEach((b) => {
          b.addEventListener('click', () => {
            host.innerHTML = '';
            if (onOpenSession) onOpenSession(b.dataset.openSid);
          });
        });
      });
    });
  }

  render();
}
