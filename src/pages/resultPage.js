import { LETTERS } from '../config/constants.js';
import {
  buildRecommendations,
  buildSessionAnalysis,
  compareWithPreviousTryouts,
  evaluateReadiness
} from '../features/analytics/analyticsService.js';
import { renderReviewList } from '../features/question-review/reviewRenderer.js';
import { renderPassingGradeBars } from '../components/charts.js';
import { escapeHtml, formatTime } from '../utils/formatters.js';

export function renderResultPage(container, { title, mode = 'tryout', result, analysis: precomputedAnalysis, sessionRecord, history = [], onBack }) {
  const isTryout = mode === 'tryout';
  const pg = result.passingGrade;
  const recommendations = buildRecommendations(result);
  const analysis = precomputedAnalysis || buildSessionAnalysis(result, sessionRecord?.questionTimes || {}, sessionRecord?.totalDurationSec || 0);
  const timeA = analysis.timeAnalysis || { totalDurationSec: 0, avgSec: 0, subtestAvg: {}, fastWrong: [], slowWrong: [] };
  const comparison = isTryout && sessionRecord ? compareWithPreviousTryouts(sessionRecord, history) : null;
  const readiness = isTryout ? evaluateReadiness(history, null) : null;
  let activeFilter = 'all';

  function draw() {
    const errorEntries = Object.entries(analysis.errorBuckets || {}).sort((a, b) => b[1] - a[1]);

    container.innerHTML = `
      <section class="section-header">
        <div class="result-head-row">
          <div>
            <span class="pill pill-blue">${isTryout ? 'LAPORAN TRYOUT CAT' : 'ANALISIS SESI LATIHAN'}</span>
            <h1>${escapeHtml(title)}</h1>
            <p>Akurasi optimal: <strong>${result.accuracyPercent}%</strong> · Benar/Maks: ${result.totalCorrect} · Salah/&lt;5: ${result.totalWrong} · Kosong: ${result.totalBlank} · Durasi: <strong>${formatTime(timeA.totalDurationSec)}</strong> (${timeA.avgSec} dtk/soal)</p>
          </div>
          ${
            pg
              ? `<span class="status-badge ${pg.passed ? 'pass' : 'fail'}">${pg.passed ? 'MEMENUHI AMBANG BATAS' : 'BELUM MEMENUHI AMBANG BATAS'}</span>`
              : `<span class="status-badge neutral">SELESAI LATIHAN</span>`
          }
        </div>
      </section>

      <section class="score-grid">
        <div class="score-card">
          <span>Skor Total</span>
          <strong>${result.scores.total} / ${result.maxTotal}</strong>
          ${pg ? `<small>Kategori: ${escapeHtml(pg.categoryLabel)}</small>` : '<small>Mode latihan tanpa batas waktu</small>'}
        </div>
        ${['TWK', 'TIU', 'TKP']
          .map((sub) => {
            const b = result.breakdown[sub];
            if (!b.total) return '';
            const threshold = pg?.thresholds?.[sub];
            const ok = pg?.subtestStatus?.[sub];
            return `
              <div class="score-card">
                <span>${sub}</span>
                <strong>${b.score} / ${b.maxScore}</strong>
                <small>
                  Benar ${b.correct} · Salah ${b.wrong} · Kosong ${b.blank}
                  ${threshold !== null && threshold !== undefined ? `<br />PG ${threshold} (${ok ? 'Memenuhi' : 'Belum'})` : ''}
                </small>
              </div>
            `;
          })
          .join('')}
      </section>

      ${
        isTryout && analysis.gapLines?.length
          ? `
        <section class="info-card">
          <h3>Perbandingan Nilai terhadap Passing Grade</h3>
          ${renderPassingGradeBars(analysis.gapLines)}
          <p class="muted-note" style="margin-top:10px">Catatan penting: Melewati passing grade tidak otomatis menjamin kelulusan seleksi CPNS, karena pemeringkatan lanjut SKB mengikuti kuota 3× kebutuhan jabatan (PermenPANRB Nomor 18 Tahun 2026).</p>
        </section>
      `
          : ''
      }

      <section class="info-card analysis-panel">
        <h3>Analisis Hasil Pengerjaan</h3>
        <p class="analysis-summary">${escapeHtml(analysis.summaryText)}</p>

        <div class="analysis-grid">
          <div class="analysis-block">
            <h4>Capaian per Subtes</h4>
            ${analysis.subtestBars
              .map(
                (bar) => `
                <div class="bar-row">
                  <div class="bar-label">
                    <strong>${bar.subtest}</strong>
                    <span>${bar.score}/${bar.maxScore} (${bar.pct}%) — ${escapeHtml(bar.level)}</span>
                  </div>
                  <div class="bar-track">
                    <div class="bar-fill ${bar.pct >= 80 ? 'good' : bar.pct >= 60 ? 'mid' : 'low'}" style="width:${bar.pct}%"></div>
                  </div>
                </div>
              `
              )
              .join('')}
          </div>

          <div class="analysis-block">
            <h4>Evaluasi Waktu Pengerjaan</h4>
            <ul class="gap-list">
              <li><span>Total Waktu</span><strong>${formatTime(timeA.totalDurationSec)}</strong></li>
              <li><span>Rata-rata per Soal</span><strong>${timeA.avgSec} dtk</strong></li>
              ${timeA.fastest ? `<li><span>Soal Tercepat</span><span>No. ${timeA.fastest.index} (${timeA.fastest.sec} dtk)</span></li>` : ''}
              ${timeA.slowest ? `<li><span>Soal Terlama</span><span>No. ${timeA.slowest.index} (${timeA.slowest.sec} dtk)</span></li>` : ''}
              ${timeA.slowestMateri ? `<li><span>Materi Paling Menyita Waktu</span><span>${escapeHtml(timeA.slowestMateri.materi)}</span></li>` : ''}
              <li><span>Cepat &amp; Salah</span><span class="pill ${timeA.fastWrong.length ? 'pill-amber' : 'pill-slate'}">${timeA.fastWrong.length} soal</span></li>
              <li><span>Lama &amp; Salah</span><span class="pill ${timeA.slowWrong.length ? 'pill-red' : 'pill-slate'}">${timeA.slowWrong.length} soal</span></li>
            </ul>
          </div>
        </div>

        ${
          analysis.tkpCount > 0
            ? `
          <div class="tkp-dist">
            <h4>Distribusi Bobot Jawaban TKP (${analysis.tkpCount} soal)</h4>
            <div class="dist-chips">
              ${[5, 4, 3, 2, 1, 0]
                .map((pt) => `<span class="dist-chip"><strong>${pt === 0 ? 'Kosong' : `Poin ${pt}`}</strong>: ${analysis.tkpDist[pt]} soal</span>`)
                .join('')}
            </div>
          </div>
        `
            : ''
        }

        <div class="sw-grid">
          <div class="sw-box sw-good">
            <h4>Materi Terkuat</h4>
            ${analysis.strongest.length ? `<ul>${analysis.strongest.map((t) => `<li>${escapeHtml(t.materi)} (${t.pct}%)</li>`).join('')}</ul>` : '<p class="empty-state">Belum ada materi dengan capaian ≥ 70%.</p>'}
          </div>
          <div class="sw-box sw-warn">
            <h4>Materi Paling Perlu Ditingkatkan</h4>
            ${analysis.weakest.length ? `<ul>${analysis.weakest.map((t) => `<li>${escapeHtml(t.materi)} (${t.pct}%)</li>`).join('')}</ul>` : '<p class="empty-state">Seluruh materi sudah mencapai ≥ 80%.</p>'}
          </div>
        </div>
      </section>

      <section class="info-card">
        <h3>Dugaan Pola Kesalahan (Perlu Diverifikasi)</h3>
        <p class="muted-note">Pengelompokan ini disusun dari jenis materi dan durasi pengerjaan, bukan kesimpulan pasti penyebab kesalahan.</p>
        ${
          errorEntries.length
            ? `<ul class="gap-list">${errorEntries.map(([label, cnt]) => `<li><span>${escapeHtml(label)}</span><span class="pill pill-amber">${cnt} soal</span></li>`).join('')}</ul>`
            : '<p class="empty-state">Tidak ada jawaban salah pada sesi ini.</p>'
        }
      </section>

      ${
        isTryout && (comparison || readiness)
          ? `
        <section class="analysis-grid">
          ${
            comparison
              ? `
            <div class="info-card">
              <h3>Perbandingan dengan Tryout Sebelumnya</h3>
              <ul class="gap-list">
                <li><span>Tryout Sebelumnya</span><span>${escapeHtml(comparison.previousTitle)} (${comparison.previousTotal})</span></li>
                <li><span>Perubahan Total</span><strong class="${comparison.deltaTotal >= 0 ? 'txt-green' : 'txt-red'}">${comparison.deltaTotal >= 0 ? `+${comparison.deltaTotal}` : comparison.deltaTotal} poin</strong></li>
                <li><span>Perubahan TWK / TIU / TKP</span><span>${comparison.deltaTWK >= 0 ? '+' : ''}${comparison.deltaTWK} / ${comparison.deltaTIU >= 0 ? '+' : ''}${comparison.deltaTIU} / ${comparison.deltaTKP >= 0 ? '+' : ''}${comparison.deltaTKP}</span></li>
                <li><span>Skor Terbaik / Rata-rata</span><span>${comparison.bestTotal} / ${comparison.avgTotal}</span></li>
              </ul>
            </div>
          `
              : ''
          }
          ${
            readiness
              ? `
            <div class="info-card">
              <h3>Indikator Kesiapan Akademis</h3>
              <p><strong>${escapeHtml(readiness.level)}</strong> — Kepercayaan: ${escapeHtml(readiness.confidence)}</p>
              <p class="muted-note">${escapeHtml(readiness.basis)}</p>
            </div>
          `
              : ''
          }
        </section>
      `
          : ''
      }

      ${
        isTryout && analysis.studyPlan?.length
          ? `
        <section class="info-card">
          <h3>Rencana Perbaikan 5 Hari</h3>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Hari</th><th>Fokus Materi</th><th>Langkah Latihan</th></tr></thead>
              <tbody>
                ${analysis.studyPlan
                  .map(
                    (step) => `<tr><td><strong>${escapeHtml(step.day)}</strong></td><td>${escapeHtml(step.focus)}</td><td>${escapeHtml(step.action)}</td></tr>`
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        </section>
      `
          : ''
      }

      <section class="info-card">
        <h3>Rekomendasi Materi Prioritas</h3>
        <ul class="rec-list">
          ${recommendations
            .map(
              (r) => `
              <li>
                <span class="pill ${r.priority === 'Prioritas Tinggi' ? 'pill-red' : r.priority === 'Perlu Penguatan' ? 'pill-amber' : 'pill-green'}">${escapeHtml(r.priority)}</span>
                <strong>${escapeHtml(r.materi)}</strong> (${escapeHtml(r.subtest)} · ${r.scorePct}%) — ${escapeHtml(r.advice)}
              </li>
            `
            )
            .join('')}
        </ul>
      </section>

      <section class="info-card">
        <h3>Tabel Ringkasan Jawaban</h3>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr><th>No</th><th>Subtes</th><th>Materi</th><th>Jawaban</th><th>Kunci</th><th>Status</th><th>Waktu</th><th>Kesulitan</th></tr>
            </thead>
            <tbody>
              ${result.details
                .map((d, idx) => {
                  const ansLetter = d.chosenIndex === null ? '—' : LETTERS[d.chosenIndex];
                  const keyLetter = d.question.subtest === 'TKP'
                    ? (d.answer?.bestLetter || LETTERS[d.answer?.bestIndex])
                    : (d.answer?.answerLetter || LETTERS[d.answer?.answerIndex]);
                  const qSec = Number(sessionRecord?.questionTimes?.[d.question.id] || 0);
                  return `
                    <tr>
                      <td>${idx + 1}</td>
                      <td>${escapeHtml(d.question.subtest)}</td>
                      <td>${escapeHtml(d.question.materi || '')}</td>
                      <td>${ansLetter}</td>
                      <td>${keyLetter || '—'}</td>
                      <td>${d.chosenIndex === null ? '<span class="pill pill-slate">Kosong</span>' : d.isCorrect ? '<span class="pill pill-green">Optimal</span>' : `<span class="pill pill-red">${d.question.subtest === 'TKP' ? `Bobot ${d.earned}` : 'Salah'}</span>`}</td>
                      <td>${qSec > 0 ? `${qSec} dtk` : '—'}</td>
                      <td>${escapeHtml(d.question.difficulty || '')}</td>
                    </tr>
                  `;
                })
                .join('')}
            </tbody>
          </table>
        </div>
      </section>

      <section class="review-section">
        <div class="review-toolbar">
          <h3>Pembahasan Lengkap Soal</h3>
          <div class="filter-pills">
            ${[
              ['all', 'Semua'],
              ['correct', 'Benar / Poin 5'],
              ['wrong', 'Salah / < 5'],
              ['blank', 'Kosong'],
              ['TWK', 'TWK'],
              ['TIU', 'TIU'],
              ['TKP', 'TKP']
            ]
              .map(([key, label]) => `<button type="button" class="pill-btn ${activeFilter === key ? 'active' : ''}" data-filter="${key}">${label}</button>`)
              .join('')}
          </div>
        </div>
        <div id="review-list">${renderReviewList(result.details, activeFilter)}</div>
      </section>

      <div class="footer-cta">
        <button type="button" class="btn btn-primary" id="btn-back-home">Kembali ke Dashboard</button>
      </div>
    `;

    container.querySelectorAll('[data-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeFilter = btn.dataset.filter;
        draw();
      });
    });

    container.querySelector('#btn-back-home').addEventListener('click', onBack);
  }

  draw();
}
