import { escapeHtml, formatDateId, formatTime } from '../utils/formatters.js';
import { computeLongitudinalInsights } from '../features/analytics/analyticsService.js';
import { renderScoreDistributionSvg, renderSubtestTimeSvg } from '../components/charts.js';
import { showConfirmModal } from '../components/modal.js';

export function renderStatistikPage(container, { history = [], summary, onOpenSession, onClearHistory, onExportBackup, onImportBackup }) {
  const insights = computeLongitudinalInsights(history);

  container.innerHTML = `
    <section class="section-header result-head-row">
      <div>
        <h1>Laporan Perkembangan &amp; Analisis Longitudinal</h1>
        <p>Sebaran nilai, analisa waktu pengerjaan per subtes, dan riwayat lengkap setiap percobaan.</p>
      </div>
      <div class="backup-actions no-print">
        <button type="button" class="btn btn-primary btn-sm" id="btn-print-report">Cetak / PDF</button>
        <button type="button" class="btn btn-secondary btn-sm" id="btn-stat-export">Backup JSON</button>
        <label class="btn btn-secondary btn-sm" for="input-stat-import" style="cursor:pointer">Pulihkan JSON</label>
        <input type="file" id="input-stat-import" accept="application/json" hidden />
        ${history.length > 0 ? '<button type="button" class="btn btn-secondary btn-sm" id="btn-reset-history">Reset</button>' : ''}
      </div>
    </section>

    <section class="score-grid">
      <div class="score-card"><span>Total Sesi</span><strong>${summary.totalAttempts}</strong><small>Tryout: ${summary.tryoutCount} · Latihan: ${summary.practiceCount}</small></div>
      <div class="score-card"><span>Rata-rata 5 Tryout Terakhir</span><strong>${insights.avgLast5}</strong><small>Tertinggi: ${insights.highest} · Terendah: ${insights.lowest}</small></div>
      <div class="score-card"><span>Konsistensi PG (3 Terakhir)</span><strong>${insights.consistentPass ? 'Konsisten' : 'Belum'}</strong><small>Total lolos PG: ${summary.passedCount}×</small></div>
      <div class="score-card"><span>Tren Kecepatan</span><strong style="font-size:15px">${escapeHtml(insights.speedTrend)}</strong><small>${escapeHtml(insights.trendLabel)}</small></div>
    </section>

    <section class="analysis-grid">
      <div class="info-card">
        <h3>Sebaran Nilai Tryout</h3>
        <p class="muted-note">Distribusi skor total SKD dari seluruh sesi tryout yang tersimpan.</p>
        ${renderScoreDistributionSvg(history)}
      </div>
      <div class="info-card">
        <h3>Analisa Waktu Pengerjaan per Subtes</h3>
        <p class="muted-note">Rata-rata detik per soal lintas sesi berdasarkan rekaman navigasi aktual.</p>
        ${renderSubtestTimeSvg(history)}
      </div>
    </section>

    <section class="info-card">
      <h3>Ringkasan Wawasan Lintas Sesi</h3>
      <ul class="gap-list">
        <li><span>Tren nilai keseluruhan</span><strong>${escapeHtml(insights.trendLabel)}</strong></li>
        <li><span>Tren kecepatan pengerjaan</span><strong>${escapeHtml(insights.speedTrend)}</strong></li>
        <li><span>Pola kesalahan paling sering muncul</span><strong>${insights.topRecurringError ? `${escapeHtml(insights.topRecurringError[0])} (${insights.topRecurringError[1]}×)` : 'Belum cukup data'}</strong></li>
        <li><span>Konsistensi melewati ambang batas</span><strong>${insights.consistentPass ? 'Ya (3 tryout terakhir lolos PG)' : 'Belum konsisten (butuh minimal 3 tryout lolos beruntun)'}</strong></li>
      </ul>
    </section>

    <section class="info-card">
      <h3>Seluruh Riwayat Sesi</h3>
      ${
        history.length === 0
          ? '<p class="empty-state">Belum ada sesi tryout atau latihan yang selesai.</p>'
          : `
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr><th>Waktu</th><th>Mode</th><th>Paket</th><th>Durasi</th><th>Skor</th><th>Status</th><th class="no-print">Aksi</th></tr>
              </thead>
              <tbody>
                ${history
                  .map(
                    (row) => `
                    <tr>
                      <td>${escapeHtml(formatDateId(row.completedAt))}</td>
                      <td>${row.mode === 'tryout' ? 'Tryout CAT' : 'Latihan'}</td>
                      <td>${escapeHtml(row.title || row.packageId)}</td>
                      <td>${row.totalDurationSec ? formatTime(row.totalDurationSec) : '—'}</td>
                      <td><strong>${row.total}</strong> / ${row.maxTotal || 550}</td>
                      <td>${row.passed === true ? '<span class="pill pill-green">Lolos PG</span>' : row.passed === false ? '<span class="pill pill-red">Belum PG</span>' : '<span class="pill pill-slate">Selesai</span>'}</td>
                      <td class="no-print"><button type="button" class="pill-btn" data-open-sid="${escapeHtml(row.sessionId)}">Buka Analisis</button></td>
                    </tr>
                  `
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        `
      }
    </section>
  `;

  container.querySelector('#btn-print-report').addEventListener('click', () => window.print());
  container.querySelectorAll('[data-open-sid]').forEach((btn) => {
    btn.addEventListener('click', () => onOpenSession && onOpenSession(btn.dataset.openSid));
  });
  const exp = container.querySelector('#btn-stat-export');
  if (exp) exp.addEventListener('click', onExportBackup);
  const imp = container.querySelector('#input-stat-import');
  if (imp) {
    imp.addEventListener('change', (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      const r = new FileReader();
      r.onload = () => onImportBackup(String(r.result || ''));
      r.readAsText(f);
    });
  }
  const resetBtn = container.querySelector('#btn-reset-history');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      showConfirmModal({
        title: 'Hapus Semua Riwayat?',
        message: 'Tindakan ini menghapus seluruh catatan skor tryout dan latihan di browser ini.',
        confirmText: 'Ya, Hapus',
        onConfirm: onClearHistory
      });
    });
  }
}
