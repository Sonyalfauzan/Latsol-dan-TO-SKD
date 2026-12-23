import { PRACTICE_MODES, SUBTEST_LABELS } from '../config/constants.js';
import { getDifficultyBadgeClass } from '../features/practice/practiceController.js';
import { escapeHtml, formatDateTime, formatDuration } from '../utils/formatters.js';
import { getHistory } from '../services/historyService.js';
import { summarizePackageStatuses } from '../services/packageStatusService.js';

export function renderLatihanPage(
  container,
  { index, activeSession = null, onStartPractice, onResumeSession, onOpenSession }
) {
  let activeSubtest = 'TWK';
  const breakdown = index.latihan.breakdown || {};
  const firstSlug = (sub) => Object.keys(breakdown[sub] || {})[0] || '';
  let activeSlug = firstSlug(activeSubtest);
  let selectedMode = PRACTICE_MODES.LEARN;
  let statusFilter = 'all';
  let searchQuery = '';
  let sortBy = 'default';

  function render() {
    const materials = breakdown[activeSubtest] || {};
    const currentMat = materials[activeSlug] || { name: '', items: [] };
    const packets = currentMat.items || [];
    const history = getHistory();
    const { counts, byPackage } = summarizePackageStatuses(
      packets.map((p) => p.packageId),
      { activeSession, history }
    );

    const q = searchQuery.trim().toLowerCase();
    let visible = packets
      .map((pkt, idx) => ({ pkt, idx }))
      .filter(({ pkt, idx }) => {
        const st = byPackage[pkt.packageId];
        if (statusFilter === 'not_started' && (st.attemptCount > 0 || st.isActive)) return false;
        if (statusFilter === 'in_progress' && !st.isActive) return false;
        if (statusFilter === 'completed' && st.attemptCount < 1) return false;
        if (statusFilter === 'retaken' && st.attemptCount <= 1) return false;
        if (q && !`${currentMat.name} paket ${idx + 1} ${pkt.packageId}`.toLowerCase().includes(q)) return false;
        return true;
      });

    if (sortBy === 'score_desc') {
      visible = [...visible].sort(
        (a, b) => (byPackage[b.pkt.packageId].lastScore ?? -1) - (byPackage[a.pkt.packageId].lastScore ?? -1)
      );
    } else if (sortBy === 'attempts_desc') {
      visible = [...visible].sort(
        (a, b) => byPackage[b.pkt.packageId].attemptCount - byPackage[a.pkt.packageId].attemptCount
      );
    } else if (sortBy === 'recent') {
      visible = [...visible].sort(
        (a, b) =>
          new Date(byPackage[b.pkt.packageId].lastDate || 0).getTime() -
          new Date(byPackage[a.pkt.packageId].lastDate || 0).getTime()
      );
    }

    container.innerHTML = `
      <section class="section-header">
        <h1>Latihan per Materi (1.400 Paket / 14.000 Soal)</h1>
        <p>Durasi 10 menit per paket. Setiap paket dapat dikerjakan ulang kapan saja tanpa batas dan seluruh riwayat percobaan serta pembahasannya tetap tersimpan.</p>
      </section>

      <div class="tabs">
        ${['TWK', 'TIU', 'TKP']
          .map(
            (sub) =>
              `<button type="button" class="tab ${activeSubtest === sub ? 'active' : ''}" data-sub="${sub}">${sub} — ${SUBTEST_LABELS[sub]}</button>`
          )
          .join('')}
      </div>

      <section class="status-summary-strip">
        <span class="status-pill-stat status-not-started">○ Belum dikerjakan: <strong>${counts.notStarted} paket</strong></span>
        <span class="status-pill-stat status-in-progress">● Sedang dikerjakan: <strong>${counts.inProgress} paket</strong></span>
        <span class="status-pill-stat status-completed">✓ Sudah dikerjakan: <strong>${counts.completedAny} paket</strong></span>
        <span class="status-pill-stat status-retaken">↻ Dikerjakan berulang kali: <strong>${counts.retaken} paket</strong></span>
      </section>

      <section class="control-bar">
        <label class="field">
          <span>Materi Latihan</span>
          <select id="latihan-materi">
            ${Object.entries(materials)
              .map(
                ([slug, info]) =>
                  `<option value="${slug}" ${slug === activeSlug ? 'selected' : ''}>${escapeHtml(info.name)} (${info.packets} paket)</option>`
              )
              .join('')}
          </select>
        </label>
        <label class="field">
          <span>Mekanisme Pengerjaan</span>
          <select id="latihan-mode">
            <option value="${PRACTICE_MODES.LEARN}" ${selectedMode === PRACTICE_MODES.LEARN ? 'selected' : ''}>Mode Belajar (pembahasan instan)</option>
            <option value="${PRACTICE_MODES.EVAL}" ${selectedMode === PRACTICE_MODES.EVAL ? 'selected' : ''}>Mode Evaluasi (nilai &amp; pembahasan di akhir)</option>
          </select>
        </label>
        <label class="field">
          <span>Cari Paket</span>
          <input id="latihan-search" type="search" value="${escapeHtml(searchQuery)}" placeholder="Nama materi / paket..." />
        </label>
        <label class="field">
          <span>Urutkan</span>
          <select id="latihan-sort">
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
                .map(({ pkt, idx }) => {
                  const st = byPackage[pkt.packageId];
                  const statusSub =
                    st.attemptCount > 0
                      ? `<p class="packet-status-detail">Terakhir: <strong>${st.lastScore}</strong> · Terbaik: <strong>${st.bestScore}</strong> · ${st.attemptCount}× percobaan<br/><small>${escapeHtml(formatDateTime(st.lastDate))}</small></p>`
                      : st.isActive
                      ? `<p class="packet-status-detail">Sesi latihan aktif — lanjutkan progres Anda.</p>`
                      : `<p class="packet-status-detail">Belum pernah dikerjakan.</p>`;

                  return `
                    <article class="packet-card ${st.badgeClass}">
                      <div class="packet-head">
                        <span class="pill ${getDifficultyBadgeClass(pkt.difficulty)}">${escapeHtml(pkt.difficulty)}</span>
                        <span class="status-tag ${st.badgeClass}">${st.icon} ${escapeHtml(st.label)}${st.attemptCount > 1 ? ` · ${st.attemptCount}×` : ''}</span>
                      </div>
                      <h3>${escapeHtml(currentMat.name)} #${idx + 1}</h3>
                      <p class="packet-meta">Paket ${String(idx + 1).padStart(2, '0')} · ${pkt.questionCount} soal · 10 menit</p>
                      ${statusSub}
                      <div class="packet-actions">
                        ${
                          st.isActive
                            ? `<button type="button" class="btn btn-primary btn-block" data-resume="${escapeHtml(pkt.packageId)}">Lanjutkan</button>`
                            : st.attemptCount === 0
                            ? `<button type="button" class="btn btn-primary btn-block" data-idx="${idx}">Mulai</button>`
                            : `<button type="button" class="btn btn-primary" data-idx="${idx}">Kerjakan Ulang</button>
                               <button type="button" class="btn btn-secondary" data-view="${escapeHtml(st.latest.sessionId)}">Lihat Hasil</button>
                               <button type="button" class="btn btn-outline btn-block" data-hist="${escapeHtml(pkt.packageId)}">Riwayat Percobaan (${st.attemptCount})</button>`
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

    container.querySelectorAll('[data-sub]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeSubtest = btn.dataset.sub;
        activeSlug = firstSlug(activeSubtest);
        statusFilter = 'all';
        render();
      });
    });

    container.querySelector('#latihan-materi').addEventListener('change', (e) => {
      activeSlug = e.target.value;
      statusFilter = 'all';
      render();
    });

    container.querySelector('#latihan-mode').addEventListener('change', (e) => {
      selectedMode = e.target.value;
    });

    container.querySelector('#latihan-search').addEventListener('input', (e) => {
      searchQuery = e.target.value;
      render();
    });

    container.querySelector('#latihan-sort').addEventListener('change', (e) => {
      sortBy = e.target.value;
      render();
    });

    container.querySelectorAll('[data-sf]').forEach((btn) => {
      btn.addEventListener('click', () => {
        statusFilter = btn.dataset.sf;
        render();
      });
    });

    container.querySelectorAll('[data-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.idx);
        const pkt = packets[idx];
        if (pkt && onStartPractice) {
          onStartPractice(
            { ...pkt, title: `${currentMat.name} — Paket ${idx + 1}` },
            { practiceMode: selectedMode }
          );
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
        const st = byPackage[pkgId];
        if (!st) return;
        const host = container.querySelector('#attempt-modal-host');
        const chrono = [...st.attempts].reverse();
        host.innerHTML = `
          <div class="modal-backdrop">
            <div class="modal-card modal-wide">
              <h3>Riwayat Percobaan — ${escapeHtml(st.latest?.title || pkgId)}</h3>
              <p class="muted-note">Terbaik: <strong>${st.bestScore}</strong> · Terakhir: <strong>${st.lastScore}</strong> · Rata-rata: <strong>${st.avgScore}</strong> · Total: <strong>${st.attemptCount}×</strong></p>
              <div class="table-wrap">
                <table class="data-table">
                  <thead><tr><th>Percobaan</th><th>Nilai</th><th>Akurasi</th><th>Selisih</th><th>Durasi</th><th>Tanggal</th><th>Aksi</th></tr></thead>
                  <tbody>
                    ${chrono
                      .map((a, i) => {
                        const sc = Number(a.scores?.total ?? a.total ?? 0);
                        const prevSc = i > 0 ? Number(chrono[i - 1].scores?.total ?? chrono[i - 1].total ?? 0) : null;
                        const delta = prevSc === null ? '—' : `${sc - prevSc >= 0 ? '+' : ''}${sc - prevSc}`;
                        const tq = Number(a.totalQuestions ?? a.totalQ ?? 10);
                        const acc = Math.round((Number(a.correct ?? 0) / tq) * 100);
                        return `<tr><td>Percobaan ${i + 1}</td><td><strong>${sc}</strong></td><td>${acc}%</td><td>${delta}</td><td>${escapeHtml(formatDuration(a.durationSeconds ?? a.durSec ?? 0))}</td><td>${escapeHtml(formatDateTime(a.completedAt || a.at))}</td><td><button type="button" class="btn btn-sm btn-secondary" data-open-sid="${escapeHtml(a.sessionId)}">Buka</button></td></tr>`;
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
