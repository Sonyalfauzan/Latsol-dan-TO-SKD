import { readStorage, writeStorage } from '../utils/storage.js';
import { escapeHtml } from '../utils/formatters.js';
import { computeDashboardMetrics, generateStudyPlan5Days } from '../features/analytics/analyticsService.js';

const PLANNER_KEY = 'skd_cpns_2026_planner_v33';

function loadTasks() {
  const list = readStorage(PLANNER_KEY, []);
  return Array.isArray(list) ? list : [];
}

function saveTasks(list) {
  writeStorage(PLANNER_KEY, list);
}

export function renderPlannerPage(container, { history = [], onGoLatihan }) {
  function draw() {
    const tasks = loadTasks();
    const metrics = computeDashboardMetrics(history);
    const autoPlan = generateStudyPlan5Days(metrics.heatmap.priority.length ? metrics.heatmap.priority : metrics.allMastery.filter((m) => m.count === 0).slice(0, 3));
    const doneCount = tasks.filter((t) => t.done).length;
    const pct = tasks.length ? Math.round((doneCount / tasks.length) * 100) : 0;

    container.innerHTML = `
      <section class="section-header result-head-row">
        <div>
          <h1>Study Planner Belajar SKD</h1>
          <p>Kelola jadwal harian Anda secara mandiri atau buat tugas otomatis dari materi yang masih lemah.</p>
        </div>
        <button type="button" class="btn btn-primary" id="btn-gen-plan">Impor Rencana 5 Hari Otomatis</button>
      </section>

      <section class="info-card">
        <div class="bar-label">
          <strong>Progres Target Planner</strong>
          <span>${doneCount}/${tasks.length} tugas selesai (${pct}%)</span>
        </div>
        <div class="bar-track" style="height:12px">
          <div class="bar-fill ${pct >= 80 ? 'good' : pct >= 40 ? 'mid' : 'low'}" style="width:${pct}%"></div>
        </div>
      </section>

      <section class="info-card">
        <h3>Tambah Tugas Belajar Baru</h3>
        <form id="planner-form" class="planner-form">
          <input type="text" id="p-title" placeholder="Contoh: Latihan 2 paket TIU Deret Angka" required maxlength="120" />
          <input type="date" id="p-date" />
          <select id="p-sub">
            <option value="TWK">TWK</option>
            <option value="TIU" selected>TIU</option>
            <option value="TKP">TKP</option>
            <option value="TRYOUT">Tryout</option>
          </select>
          <button type="submit" class="btn btn-primary">Tambah</button>
        </form>
      </section>

      <section class="info-card">
        <div class="review-toolbar">
          <h3 style="margin:0">Daftar Tugas (${tasks.length})</h3>
          <button type="button" class="btn btn-secondary btn-sm" id="btn-go-lat">Buka Latihan Materi</button>
        </div>
        ${
          tasks.length === 0
            ? '<p class="empty-state">Planner masih kosong. Tambahkan tugas baru atau klik "Impor Rencana 5 Hari Otomatis".</p>'
            : `
            <ul class="planner-list">
              ${tasks
                .map(
                  (t) => `
                  <li class="planner-item ${t.done ? 'done' : ''}">
                    <label class="planner-check">
                      <input type="checkbox" data-toggle="${escapeHtml(t.id)}" ${t.done ? 'checked' : ''} />
                      <div>
                        <strong>${escapeHtml(t.title)}</strong>
                        <small>${escapeHtml(t.subtest || 'UMUM')}${t.dueDate ? ` · Target: ${escapeHtml(t.dueDate)}` : ''}</small>
                      </div>
                    </label>
                    <button type="button" class="pill-btn" data-del="${escapeHtml(t.id)}">Hapus</button>
                  </li>
                `
                )
                .join('')}
            </ul>
          `
        }
      </section>

      <section class="info-card">
        <h3>Rekomendasi 5 Hari dari Data Saat Ini</h3>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Hari</th><th>Fokus</th><th>Langkah Latihan</th></tr></thead>
            <tbody>
              ${autoPlan.map((p) => `<tr><td><strong>${escapeHtml(p.day)}</strong></td><td>${escapeHtml(p.focus)}</td><td>${escapeHtml(p.action)}</td></tr>`).join('')}
            </tbody>
          </table>
        </div>
      </section>
    `;

    container.querySelector('#planner-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const title = container.querySelector('#p-title').value.trim();
      const dueDate = container.querySelector('#p-date').value;
      const subtest = container.querySelector('#p-sub').value;
      if (!title) return;
      const next = loadTasks();
      next.unshift({ id: `PLN-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`, title, dueDate, subtest, done: false });
      saveTasks(next);
      draw();
    });

    container.querySelector('#btn-gen-plan').addEventListener('click', () => {
      const next = loadTasks();
      const base = new Date();
      autoPlan.forEach((step, idx) => {
        const d = new Date(base.getTime() + idx * 86400000).toISOString().slice(0, 10);
        next.push({
          id: `PLN-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 4)}`,
          title: `${step.day}: ${step.focus}`,
          dueDate: d,
          subtest: step.focus.startsWith('TWK') ? 'TWK' : step.focus.startsWith('TIU') ? 'TIU' : step.focus.startsWith('TKP') ? 'TKP' : 'TRYOUT',
          done: false
        });
      });
      saveTasks(next);
      draw();
    });

    container.querySelectorAll('[data-toggle]').forEach((cb) => {
      cb.addEventListener('change', () => {
        const next = loadTasks().map((t) => (t.id === cb.dataset.toggle ? { ...t, done: cb.checked } : t));
        saveTasks(next);
        draw();
      });
    });

    container.querySelectorAll('[data-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = loadTasks().filter((t) => t.id !== btn.dataset.del);
        saveTasks(next);
        draw();
      });
    });

    container.querySelector('#btn-go-lat').addEventListener('click', onGoLatihan);
  }

  draw();
}
