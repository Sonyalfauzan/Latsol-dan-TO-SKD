import { CUSTOM_LIMITS as L, TIMER_PRESETS, formatMinuteSecond, estimateTotalSeconds, estimateSecondsPerQuestion, validateCustomConfig } from '../services/customPracticeService.js';
import { SUBTEST_LABELS } from '../config/constants.js';
import { SUBS } from '../features/practice/customSession.js';
import { readStorage, writeStorage } from '../utils/storage.js';
import { escapeHtml as esc, formatDateTime } from '../utils/formatters.js';

const KEY = 'skd_cpns_2026_drill_config_v1';
const LEVELS = ['Mudah', 'Menengah', 'Sulit', 'HOTS'];
const DEFAULTS = { questionCount: 10, timerMode: 'total', totalMinutes: 10, perQuestionSeconds: 60, keys: [], difficulties: [], practiceMode: 'eval' };
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, Math.round(Number(v) || lo)));

export function renderDrillPage(el, { index, onStart }) {
  const bd = index.latihan.breakdown;
  const keysOf = (s) => Object.keys(bd[s] || {}).map((slug) => `${s}/${slug}`);
  const all = SUBS.flatMap(keysOf);
  const c = { ...DEFAULTS, ...readStorage(KEY, {}) };
  c.keys = (c.keys || []).filter((k) => all.includes(k));
  let busy = false;

  const stepper = (field, label, hint, step = 1) => `
    <div class="d-row"><label for="d-${field}">${label} <small>${hint}</small></label>
      <div class="d-step">
        <button type="button" data-f="${field}-" data-step="${field}" data-by="${-step}" aria-label="Kurangi ${label}">−</button>
        <input id="d-${field}" data-f="${field}" data-num="${field}" type="number" inputmode="numeric" value="${c[field]}">
        <button type="button" data-f="${field}+" data-step="${field}" data-by="${step}" aria-label="Tambah ${label}">+</button>
      </div></div>`;
  const chip = (attr, val, text, on) => `<button type="button" class="d-chip" data-f="${attr}${val}" data-${attr}="${val}" aria-pressed="${on}">${text}</button>`;
  const choice = (attr, val, title, desc) => `<button type="button" class="d-choice" data-f="${attr}${val}" data-${attr}="${val}" aria-pressed="${c[attr] === val}"><strong>${title}</strong><span>${desc}</span></button>`;
  const limits = { questionCount: [L.minQuestions, L.maxQuestions], totalMinutes: [L.minTotalMinutes, L.maxTotalMinutes], perQuestionSeconds: [L.minPerQuestionSeconds, L.maxPerQuestionSeconds] };

  function draw() {
    const focus = document.activeElement?.dataset?.f;
    const per = c.timerMode === 'per_question';
    const total = formatMinuteSecond(estimateTotalSeconds(c));
    const valid = validateCustomConfig({ ...c, topicMode: 'custom', selectedMateri: c.keys }).valid;
    el.innerHTML = `
    <div class="d-layout"><div>
      <section class="d-card"><h2>Konfigurasi sesi</h2>
        ${stepper('questionCount', 'Jumlah soal', `maks. ${L.maxQuestions}`)}
        <h3>Batas waktu</h3>
        <div class="d-two">
          ${choice('timerMode', 'total', 'Waktu total', 'Satu batas untuk semua soal, bebas pindah nomor')}
          ${choice('timerMode', 'per_question', 'Waktu per soal', 'Tiap soal punya jatah sendiri, hanya bisa maju')}
        </div>
        <div class="d-chips">${per
          ? Object.values(TIMER_PRESETS).map((p) => chip('secs', p.seconds, `${p.label} · ${p.seconds} detik`, c.perQuestionSeconds === p.seconds)).join('')
          : [10, 20, 30, 60].map((m) => chip('mins', m, `${m} menit`, c.totalMinutes === m)).join('')}</div>
        ${per ? stepper('perQuestionSeconds', 'Atur detik', `${L.minPerQuestionSeconds}–${L.maxPerQuestionSeconds}`, 5) : stepper('totalMinutes', 'Atur menit', `maks. ${L.maxTotalMinutes}`)}
        <h3>Pembahasan</h3>
        <div class="d-two">
          ${choice('practiceMode', 'eval', 'Di akhir sesi', 'Seperti ujian, nilai muncul setelah selesai')}
          ${choice('practiceMode', 'learn', 'Langsung', 'Kunci tampil setelah Anda menjawab')}
        </div>
      </section>

      <section class="d-card"><div class="d-row"><h2>Pilih topik</h2>${chip('all', 'x', c.keys.length === all.length ? 'Kosongkan semua' : 'Pilih semua subtes', c.keys.length === all.length)}</div>
        ${SUBS.map((s) => {
          const ks = keysOf(s);
          const n = ks.filter((k) => c.keys.includes(k)).length;
          return `<fieldset class="d-sub"><legend><b class="d-tag d-${s}">${s}</b> ${SUBTEST_LABELS[s]} <small>${n}/${ks.length}</small></legend>
            <div class="d-chips">${chip('group', s, 'Semua', n === ks.length)}
            ${ks.map((k) => chip('key', k, esc(bd[s][k.split('/')[1]].name), c.keys.includes(k))).join('')}</div></fieldset>`;
        }).join('')}
        <h3>Tingkat kesulitan <small>kosong berarti semua</small></h3>
        <div class="d-chips">${LEVELS.map((d) => chip('diff', d, d, c.difficulties.includes(d))).join('')}</div>
      </section>
    </div>

    <aside class="d-card d-summary" aria-live="polite"><h2>Ringkasan sesi</h2>
      <dl>
        <div><dt>Jumlah soal</dt><dd>${c.questionCount}</dd></div>
        <div><dt>Batas waktu</dt><dd>${total}</dd></div>
        <div><dt>Rata-rata</dt><dd>${formatMinuteSecond(estimateSecondsPerQuestion(c))} / soal</dd></div>
        <div><dt>Topik</dt><dd>${c.keys.length} materi</dd></div>
      </dl>
      <button type="button" class="btn btn-primary btn-block" data-f="go" data-go ${valid && !busy ? '' : 'disabled'}>${busy ? 'Menyiapkan soal…' : 'Mulai latihan'}</button>
      ${c.keys.length ? '' : '<p class="d-hint">Pilih minimal satu topik untuk memulai.</p>'}
    </aside></div>`;
    if (focus) el.querySelector(`[data-f="${CSS.escape(focus)}"]`)?.focus({ preventScroll: true });
  }

  const set = (patch) => { Object.assign(c, patch); writeStorage(KEY, c); draw(); };
  const toggle = (list, v) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  el.onchange = (e) => {
    const f = e.target.dataset.num;
    if (f) set({ [f]: clamp(e.target.value, ...limits[f]) });
  };
  el.onclick = async (e) => {
    const b = e.target.closest('button');
    if (!b || busy) return;
    const d = b.dataset;
    if (d.step) set({ [d.step]: clamp(c[d.step] + Number(d.by), ...limits[d.step]) });
    else if (d.timermode) set({ timerMode: d.timermode });
    else if (d.practicemode) set({ practiceMode: d.practicemode });
    else if (d.mins) set({ totalMinutes: Number(d.mins) });
    else if (d.secs) set({ perQuestionSeconds: Number(d.secs) });
    else if (d.key) set({ keys: toggle(c.keys, d.key) });
    else if (d.group) {
      const ks = keysOf(d.group);
      const rest = c.keys.filter((k) => !ks.includes(k));
      set({ keys: ks.every((k) => c.keys.includes(k)) ? rest : [...rest, ...ks] });
    } else if (d.all) set({ keys: c.keys.length === all.length ? [] : [...all] });
    else if (d.diff) set({ difficulties: toggle(c.difficulties, d.diff) });
    else if ('go' in d) {
      busy = true; draw();
      try { await onStart({ ...c }); } finally { busy = false; if (el.querySelector('[data-go]')) draw(); }
    }
  };
  draw();
}

export function renderDrillHistory(el, { history, onOpenSession }) {
  const rows = history.filter((h) => String(h.file || '').startsWith('custom:'));
  el.onchange = null;
  el.innerHTML = rows.length
    ? `<ul class="d-history">${rows.map((h) => `<li><div><strong>${esc(h.title)}</strong><small>${esc(formatDateTime(h.completedAt))}</small></div>
        <span>Skor ${Number(h.total ?? h.scores?.total ?? 0)}</span>
        <button type="button" class="btn btn-secondary" data-sid="${esc(h.sessionId)}">Lihat pembahasan</button></li>`).join('')}</ul>`
    : '<p class="empty-state">Belum ada sesi. Susun sesi pertama Anda di tab Buat sesi.</p>';
  el.onclick = (e) => { const id = e.target.closest('[data-sid]')?.dataset.sid; if (id) onOpenSession(id); };
}
