import { REGULATION } from '../config/regulation.js';
import { ROUTES } from '../config/constants.js';
import { escapeHtml, formatDateId, formatTime } from '../utils/formatters.js';
import {
  computeDashboardMetrics,
  computeTryoutTrend,
  evaluateReadiness,
  computeGamification
} from '../features/analytics/analyticsService.js';
import { renderTrendChartSvg, renderMasteryHeatmap } from '../components/charts.js';

export function renderDashboardPage(container, { index, activeExam, history, onNavigate, onResumeExam, onOpenSession, onExportBackup, onImportBackup }) {
  let trendRange = 'all';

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

    const kpiCards = [
      ['Sesi Latihan', k.practiceSessions, '📘', ''],
      ['Sesi Tryout', k.tryoutSessions, '🧭', ''],
      ['Total Soal Dikerjakan', k.totalQuestions, '📝', ''],
      ['Jawaban Benar / Poin 5', k.totalCorrect, '✅', 'txt-green'],
      ['Jawaban Salah / < 5', k.totalWrong, '❌', 'txt-red'],
      ['Tidak Dijawab', k.totalBlank, '⏳', ''],
      ['Rata-rata Tryout', k.avgTryout, '📊', ''],
      ['Tryout Tertinggi', k.bestTryout, '🏆', ''],
      ['Tryout Terakhir', k.latestTryout, '🎯', ''],
      [`Cakupan ${k.totalMaterialsCount} Materi`, `${k.completionPct}%`, '🗂️', '', `${k.coveredCount}/${k.totalMaterialsCount} materi`]
    ];

    container.innerHTML = `
      <section class="hero hero-edutech">
        <div class="hero-copy">
          <span class="pill pill-blue">${escapeHtml(REGULATION.title)} · v8.0</span>
          <h1>Dashboard Performa SKD CPNS 2026</h1>
          <p>Seluruh angka, grafik, streak, badge, heatmap, dan rekomendasi dihitung langsung dari data pengerjaan aktual Anda (${totals.grandTotalQuestions.toLocaleString('id-ID')} soal tersedia: ${totals.tryoutPackets} tryout &amp; ${totals.latihanPackets} paket latihan).</p>
          <div class="hero-actions">
            <button type="button" class="btn btn-primary" data-go="${ROUTES.TRYOUT}">Mulai Tryout SKD</button>
            <button type="button" class="btn btn-secondary" data-go="${ROUTES.LATIHAN}">Pilih Latihan Materi</button>
            <button type="button" class="btn btn-secondary" data-go="${ROUTES.STATISTIK}">Analisis Longitudinal</button>
          </div>
        </div>
        <div class="readiness-box readiness-${readiness.key}">
          <span class="readiness-label">Indikator Kesiapan</span>
          <strong>${escapeHtml(readiness.level)}</strong>
          <small>Kepercayaan: ${escapeHtml(readiness.confidence)}</small>
          <p>${escapeHtml(readiness.basis)}</p>
        </div>
      </section>

      <section class="gamify-strip">
        <div class="gamify-card">
          <h4>Streak Harian</h4>
          <div class="streak-val">🔥 ${gamify.streakDays} hari</div>
          <small class="muted-note">Selesaikan minimal 1 sesi/hari untuk menjaga konsistensi.</small>
        </div>
        <div class="gamify-card">
          <h4>Target Mingguan (${gamify.weeklyCompleted}/${gamify.weeklyGoalSessions} sesi)</h4>
          <div class="bar-track" style="height:12px;margin:8px 0">
            <div class="bar-fill ${gamify.weeklyPct >= 100 ? 'good' : gamify.weeklyPct >= 50 ? 'mid' : 'low'}" style="width:${gamify.weeklyPct}%"></div>
          </div>
          <small class="muted-note">${gamify.weeklyPct}% tercapai dalam 7 hari terakhir.</small>
        </div>
        <div class="gamify-card">
          <h4>Badge Pencapaian (${gamify.unlockedCount}/${gamify.totalBadges})</h4>
          <div class="badge-shelf">
            ${gamify.badges
              .map(
                (b) => `<span class="ach-badge ${b.unlocked ? 'unlocked' : ''}" title="${escapeHtml(b.desc)}">${b.icon} ${escapeHtml(b.title)}</span>`
              )
              .join('')}
          </div>
        </div>
      </section>

      ${
        activeExam
          ? `
        <section class="resume-banner">
          <div>
            <h3>Sesi belum selesai terdeteksi</h3>
            <p>${escapeHtml(activeExam.title)} — ${Object.keys(activeExam.answers || {}).length} jawaban tersimpan.</p>
          </div>
          <button type="button" class="btn btn-primary" id="btn-resume-exam">Lanjutkan Sesi</button>
        </section>
      `
          : ''
      }

      <section class="kpi-grid">
        ${kpiCards
          .map(
            ([label, val, icon, cls, sub]) => `
            <div class="kpi-card">
              <div class="kpi-head"><span>${label}</span><span class="kpi-icon">${icon}</span></div>
              <strong class="${cls}">${val}</strong>
              ${sub ? `<small>${sub}</small>` : ''}
            </div>
          `
          )
          .join('')}
      </section>

      <section class="info-card">
        <div class="review-toolbar">
          <div>
            <h3 style="margin:0">Grafik Perkembangan Nilai Tryout SKD</h3>
            <small class="muted-note">Garis putus-putus menampilkan ambang batas umum TWK 65, TIU 80, TKP 166, dan acuan kumulatif 311.</small>
          </div>
          <div class="filter-pills">
            ${[
              ['7', '7 Sesi'],
              ['15', '15 Sesi'],
              ['30', '30 Sesi'],
              ['all', 'Semua']
            ]
              .map(([val, label]) => `<button type="button" class="pill-btn ${trendRange === val ? 'active' : ''}" data-range="${val}">${label}</button>`)
              .join('')}
          </div>
        </div>
        ${renderTrendChartSvg(trendPoints)}
      </section>

      <section class="info-card">
        <h3>Peta Kekuatan &amp; Kelemahan (${k.totalMaterialsCount} Materi)</h3>
        <p class="muted-note">Kategorisasi: Sangat Baik (≥85%), Baik (70–84%), Cukup (55–69%), Perlu Ditingkatkan (40–54%), Lemah (&lt;40%), minimal 10 soal untuk tingkat kepercayaan data memadai.</p>
        ${renderMasteryHeatmap(metrics.allMastery)}
        <div class="sw-grid" style="margin-top:14px">
          <div class="sw-box sw-good">
            <h4>Tertinggi &amp; Meningkat</h4>
            <ul>
              ${metrics.heatmap.highest.length ? metrics.heatmap.highest.map((m) => `<li><strong>${escapeHtml(m.materi)}</strong> (${m.subtest}): ${m.pct}%</li>`).join('') : '<li>Belum ada data cukup.</li>'}
              ${metrics.heatmap.improving.length ? `<li>Meningkat: ${metrics.heatmap.improving.map((m) => escapeHtml(m.materi)).join(', ')}</li>` : ''}
            </ul>
          </div>
          <div class="sw-box sw-warn">
            <h4>Prioritas Belajar &amp; Menurun</h4>
            <ul>
              ${metrics.heatmap.priority.length ? metrics.heatmap.priority.map((m) => `<li><strong>${escapeHtml(m.materi)}</strong> (${m.subtest}): ${m.pct}%</li>`).join('') : '<li>Tidak ada materi di bawah 70%.</li>'}
              ${metrics.heatmap.declining.length ? `<li>Menurun: ${metrics.heatmap.declining.map((m) => escapeHtml(m.materi)).join(', ')}</li>` : ''}
              ${metrics.heatmap.untouched.length ? `<li>Belum dikerjakan: ${metrics.heatmap.untouched.length} materi</li>` : ''}
            </ul>
          </div>
        </div>
      </section>

      <section class="card-grid cols-3">
        ${['TWK', 'TIU', 'TKP']
          .map(
            (sub) => `
            <article class="info-card subtest-card-${sub}">
              <h3>Penguasaan ${sub}</h3>
              <div class="mastery-list">
                ${metrics.masteryBySubtest[sub]
                  .map(
                    (m) => `
                    <div class="mastery-row">
                      <div class="bar-label">
                        <span>${escapeHtml(m.materi)}</span>
                        <strong>${m.count > 0 ? `${m.pct}%` : '—'}</strong>
                      </div>
                      <div class="bar-track"><div class="bar-fill ${m.categoryKey === 'excellent' || m.categoryKey === 'good' ? 'good' : m.categoryKey === 'fair' ? 'mid' : m.categoryKey === 'none' ? 'none' : 'low'}" style="width:${m.count > 0 ? m.pct : 0}%"></div></div>
                      <small class="muted-note">${escapeHtml(m.category)} · ${escapeHtml(m.confidence)}</small>
                    </div>
                  `
                  )
                  .join('')}
              </div>
            </article>
          `
          )
          .join('')}
      </section>

      <section class="info-card">
        <h3>Rekomendasi Belajar Otomatis</h3>
        <ul class="rec-list">
          ${metrics.recommendations
            .map(
              (r) => `
              <li>
                <span class="pill ${r.type === 'priority' ? 'pill-red' : r.type === 'warn' ? 'pill-amber' : r.type === 'good' ? 'pill-green' : 'pill-blue'}">${r.type === 'priority' ? 'Prioritas' : r.type === 'warn' ? 'Perhatian' : r.type === 'good' ? 'Pertahankan' : 'Saran'}</span>
                ${escapeHtml(r.text)}
              </li>
            `
            )
            .join('')}
        </ul>
      </section>

      <section class="info-card">
        <div class="review-toolbar">
          <h3 style="margin:0">Aktivitas Terbaru</h3>
          <div class="backup-actions">
            <button type="button" class="btn btn-secondary btn-sm" id="btn-export-backup">Backup JSON</button>
            <label class="btn btn-secondary btn-sm" for="input-import-backup" style="cursor:pointer">Pulihkan JSON</label>
            <input type="file" id="input-import-backup" accept="application/json" hidden />
          </div>
        </div>
        ${
          metrics.recent.length === 0
            ? '<p class="empty-state">Belum ada aktivitas pengerjaan. Mulai latihan atau tryout untuk mencatat progres pertama Anda.</p>'
            : `
            <div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr><th>Paket</th><th>Jenis</th><th>Tanggal</th><th>Durasi</th><th>Skor</th><th>Status</th><th>Aksi</th></tr>
                </thead>
                <tbody>
                  ${metrics.recent
                    .map(
                      (row) => `
                      <tr>
                        <td><strong>${escapeHtml(row.title || row.packageId)}</strong></td>
                        <td>${row.mode === 'tryout' ? 'Tryout' : 'Latihan'}</td>
                        <td>${escapeHtml(formatDateId(row.completedAt))}</td>
                        <td>${row.totalDurationSec ? formatTime(row.totalDurationSec) : '—'}</td>
                        <td><strong>${row.total}</strong> / ${row.maxTotal || 550}</td>
                        <td>${row.passed === true ? '<span class="pill pill-green">Lolos PG</span>' : row.passed === false ? '<span class="pill pill-red">Belum PG</span>' : '<span class="pill pill-slate">Selesai</span>'}</td>
                        <td><button type="button" class="pill-btn" data-open-session="${escapeHtml(row.sessionId)}">Buka Analisis</button></td>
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

    container.querySelectorAll('[data-go]').forEach((btn) => {
      btn.addEventListener('click', () => onNavigate(btn.dataset.go));
    });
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
