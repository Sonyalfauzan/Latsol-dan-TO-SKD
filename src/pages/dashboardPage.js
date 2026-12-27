import { REGULATION } from '../config/regulation.js';
import { ROUTES } from '../config/constants.js';
import { escapeHtml, formatDateId, formatTime } from '../utils/formatters.js';
import {
  computeDashboardMetrics,
  computeTryoutTrend,
  evaluateReadiness,
  computeGamification
} from '../features/analytics/analyticsService.js';
import { renderTrendChartSvg } from '../components/charts.js';

export function renderDashboardPage(container, { index, activeExam, history, onNavigate, onResumeExam, onOpenSession, onExportBackup, onImportBackup }) {
  let trendRange = 'all';
  let subtest = 'TWK';

  function draw() {
    const metrics = computeDashboardMetrics(history);
    const readiness = evaluateReadiness(history, metrics);
    const gamify = computeGamification(history, 5);
    const trendPoints = computeTryoutTrend(history, trendRange);
    const k = metrics.kpis;
    const totals = index.totals || {
      tryoutPackets: index.tryout.packets,
      latihanPackets: index.latihan.totalPackets,
      grandTotalQuestions: index.tryout.totalQuestions + index.latihan.totalQuestions,
      figuralSvgAssets: 600
    };

    const latest = history.find((s) => s.mode === 'tryout');
    const category = REGULATION.categories[latest?.category] || REGULATION.categories.umum;
    const targets = ['TWK', 'TIU', 'TKP'].map((sub) => [sub, category.thresholds[sub], REGULATION.maxScores[sub]]);
    const gauges = targets.map(([sub, pg, max]) => {
      const v = Number(latest?.scores?.[sub]) || 0;
      const note = pg === null ? 'Dinilai lewat total kumulatif' : !latest ? `Ambang ${pg}` : v >= pg ? `Lewat ${v - pg} poin` : `Kurang ${pg - v} poin`;
      return `
        <div class="gauge ${!latest || pg === null ? '' : v >= pg ? 'ok' : 'under'}">
          <div class="gauge-head"><span>${sub}</span><strong>${latest ? v : '—'}<small> / ${max}</small></strong></div>
          <div class="gauge-track"><i style="width:${Math.min(100, (v / max) * 100)}%"></i>${pg === null ? '' : `<b style="left:${(pg / max) * 100}%"></b>`}</div>
          <small>${note}</small>
        </div>`;
    }).join('');

    const stats = [
      ['Sesi latihan', k.practiceSessions],
      ['Sesi tryout', k.tryoutSessions],
      ['Soal dikerjakan', k.totalQuestions.toLocaleString('id-ID')],
      ['Benar / poin 5', k.totalCorrect.toLocaleString('id-ID')],
      ['Salah / di bawah 5', k.totalWrong.toLocaleString('id-ID')],
      ['Tidak dijawab', k.totalBlank.toLocaleString('id-ID')],
      ['Rata-rata tryout', k.tryoutSessions ? k.avgTryout : '—'],
      ['Tryout tertinggi', k.tryoutSessions ? k.bestTryout : '—']
    ];

    const recType = { priority: ['pill-red', 'Prioritas'], warn: ['pill-amber', 'Perhatian'], good: ['pill-green', 'Pertahankan'], info: ['pill-blue', 'Saran'] };
    const barClass = { excellent: 'good', good: 'good', fair: 'mid', none: 'none' };

    container.innerHTML = `
      <div class="dash">
        <header class="dash-head">
          <div>
            <h1>Beranda</h1>
            <p>${totals.grandTotalQuestions.toLocaleString('id-ID')} soal dalam ${totals.tryoutPackets} paket tryout dan ${totals.latihanPackets.toLocaleString('id-ID')} paket latihan.</p>
          </div>
          <div class="dash-actions">
            <button type="button" class="btn btn-primary" data-go="${ROUTES.TRYOUT}">Mulai tryout</button>
            <button type="button" class="btn btn-secondary" data-go="${ROUTES.LATIHAN}">Latihan materi</button>
          </div>
        </header>

        ${activeExam ? `
          <section class="resume-banner">
            <div>
              <h3>Lanjutkan sesi yang belum selesai</h3>
              <p>${escapeHtml(activeExam.title)}: ${Object.keys(activeExam.answers || {}).length} jawaban tersimpan.</p>
            </div>
            <button type="button" class="btn btn-primary" id="btn-resume-exam">Lanjutkan sesi</button>
          </section>` : ''}

        <section class="pg-panel" aria-label="Nilai terhadap ambang batas">
          <div class="pg-summary">
            <h2>${latest ? 'Tryout terakhir' : 'Belum ada tryout'}</h2>
            <div class="pg-total">${latest ? k.latestTryout : '—'}<small> / 550</small></div>
            <p><strong>${escapeHtml(readiness.level)}</strong>${latest ? `, kepercayaan ${escapeHtml(readiness.confidence.toLowerCase())}` : ''}</p>
            <p>${escapeHtml(category.label)}: ${escapeHtml(category.description)}</p>
            <details><summary>Cara menghitung kesiapan</summary><p>${escapeHtml(readiness.basis)}</p></details>
          </div>
          <div class="gauges">${gauges}</div>
        </section>

        <dl class="stat-strip">
          ${stats.map(([label, val]) => `<div><dt>${label}</dt><dd>${val}</dd></div>`).join('')}
        </dl>

        <div class="dash-cols">
          <div class="dash-main">
            <section class="info-card">
              <div class="card-head">
                <h2>Penguasaan materi</h2>
                <div class="filter-pills">
                  ${['TWK', 'TIU', 'TKP'].map((s) => `<button type="button" class="pill-btn ${subtest === s ? 'active' : ''}" aria-pressed="${subtest === s}" data-sub="${s}">${s}</button>`).join('')}
                </div>
              </div>
              <p class="muted-note">${k.coveredCount} dari ${k.totalMaterialsCount} materi sudah dikerjakan.</p>
              <ul class="mat-list">
                ${[...metrics.masteryBySubtest[subtest]]
                  .sort((a, b) => (b.count > 0) - (a.count > 0) || a.pct - b.pct)
                  .map((m) => `
                    <li class="${m.count ? '' : 'untouched'}">
                      <span>${escapeHtml(m.materi)}</span>
                      <div class="bar-track"><div class="bar-fill ${barClass[m.categoryKey] || 'low'}" style="width:${m.count ? m.pct : 0}%"></div></div>
                      <strong>${m.count ? `${m.pct}%` : '—'}</strong>
                      <small>${m.count ? `${escapeHtml(m.category)}, ${m.count} soal` : 'Belum dikerjakan'}</small>
                    </li>`)
                  .join('')}
              </ul>
            </section>

            <section class="info-card">
              <div class="card-head">
                <h2>Perkembangan nilai tryout</h2>
                ${k.tryoutSessions > 1 ? `<div class="filter-pills">${[['7', '7'], ['15', '15'], ['30', '30'], ['all', 'Semua']]
                  .map(([val, label]) => `<button type="button" class="pill-btn ${trendRange === val ? 'active' : ''}" aria-pressed="${trendRange === val}" data-range="${val}">${label}</button>`).join('')}</div>` : ''}
              </div>
              ${renderTrendChartSvg(trendPoints)}
            </section>
          </div>

          <aside class="dash-side">
            <section class="info-card">
              <h2>Langkah berikutnya</h2>
              <ul class="rec-list">
                ${metrics.recommendations.map((r) => `<li><span class="pill ${(recType[r.type] || recType.info)[0]}">${(recType[r.type] || recType.info)[1]}</span> ${escapeHtml(r.text)}</li>`).join('')}
              </ul>
            </section>
            <section class="info-card">
              <h2>Kebiasaan belajar</h2>
              <p>Streak ${gamify.streakDays} hari. Minggu ini ${gamify.weeklyCompleted} dari ${gamify.weeklyGoalSessions} sesi.</p>
              <div class="bar-track"><div class="bar-fill good" style="width:${gamify.weeklyPct}%"></div></div>
              <details>
                <summary>Badge (${gamify.unlockedCount}/${gamify.totalBadges})</summary>
                <div class="badge-shelf">
                  ${gamify.badges.map((b) => `<span class="ach-badge ${b.unlocked ? 'unlocked' : ''}" title="${escapeHtml(b.desc)}">${b.icon} ${escapeHtml(b.title)}</span>`).join('')}
                </div>
              </details>
            </section>
          </aside>
        </div>

        <section class="info-card">
          <div class="card-head">
            <h2>Aktivitas terbaru</h2>
            <div class="backup-actions">
              <button type="button" class="btn btn-secondary btn-sm" id="btn-export-backup">Cadangkan data</button>
              <button type="button" class="btn btn-secondary btn-sm" id="btn-import-backup">Pulihkan data</button>
              <input type="file" id="input-import-backup" accept="application/json" hidden />
            </div>
          </div>
          ${metrics.recent.length === 0
            ? '<p class="empty-state">Belum ada riwayat. Hasil latihan dan tryout Anda akan muncul di sini.</p>'
            : `
              <div class="table-wrap">
                <table class="data-table">
                  <thead><tr><th>Paket</th><th>Jenis</th><th>Tanggal</th><th>Durasi</th><th>Skor</th><th>Status</th><th>Aksi</th></tr></thead>
                  <tbody>
                    ${metrics.recent.map((row) => `
                      <tr>
                        <td><strong>${escapeHtml(row.title || row.packageId)}</strong></td>
                        <td>${row.mode === 'tryout' ? 'Tryout' : 'Latihan'}</td>
                        <td>${escapeHtml(formatDateId(row.completedAt))}</td>
                        <td>${row.totalDurationSec ? formatTime(row.totalDurationSec) : '—'}</td>
                        <td><strong>${escapeHtml(row.total)}</strong>${row.maxTotal ? ` / ${escapeHtml(row.maxTotal)}` : ''}</td>
                        <td>${row.passed === true ? '<span class="pill pill-green">Lolos PG</span>' : row.passed === false ? '<span class="pill pill-red">Belum PG</span>' : '<span class="pill pill-slate">Selesai</span>'}</td>
                        <td><button type="button" class="pill-btn" data-open-session="${escapeHtml(row.sessionId)}">Lihat analisis</button></td>
                      </tr>`).join('')}
                  </tbody>
                </table>
              </div>`}
        </section>
      </div>
    `;

    container.querySelectorAll('[data-go]').forEach((btn) => {
      btn.addEventListener('click', () => onNavigate(btn.dataset.go));
    });
    container.querySelectorAll('[data-sub]').forEach((btn) => {
      btn.addEventListener('click', () => {
        subtest = btn.dataset.sub;
        draw();
        container.querySelector(`[data-sub="${subtest}"]`)?.focus();
      });
    });
    container.querySelector('#btn-import-backup')?.addEventListener('click', () => container.querySelector('#input-import-backup').click());
    container.querySelectorAll('[data-range]').forEach((btn) => {
      btn.addEventListener('click', () => {
        trendRange = btn.dataset.range;
        draw();
      });
    });
    container.querySelectorAll('.trend-dot').forEach((dot) => {
      const tipEl = container.querySelector('#trend-tooltip');
      dot.addEventListener('mouseenter', () => {
        if (tipEl) tipEl.textContent = dot.getAttribute('data-tip') || '';
      });
      dot.addEventListener('click', () => {
        const sid = dot.getAttribute('data-session');
        if (sid && onOpenSession) onOpenSession(sid);
      });
    });
    container.querySelectorAll('[data-open-session]').forEach((btn) => {
      btn.addEventListener('click', () => onOpenSession && onOpenSession(btn.dataset.openSession));
    });
    const resumeBtn = container.querySelector('#btn-resume-exam');
    if (resumeBtn) resumeBtn.addEventListener('click', onResumeExam);

    const exportBtn = container.querySelector('#btn-export-backup');
    if (exportBtn) exportBtn.addEventListener('click', onExportBackup);

    const importInput = container.querySelector('#input-import-backup');
    if (importInput) {
      importInput.addEventListener('change', (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => onImportBackup(String(reader.result || ''));
        reader.readAsText(file);
      });
    }
  }

  draw();
}
