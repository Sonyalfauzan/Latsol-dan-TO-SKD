import { LETTERS } from '../config/constants.js';
import { escapeHtml as esc, formatTime } from '../utils/formatters.js';
import { renderFiguralAsset } from '../utils/svgFigural.js';
import { answerQuestion } from '../features/examination/examController.js';
import { saveActiveExamState, recordQuestionTime } from '../hooks/useExamState.js';
import { showConfirmModal } from '../components/modal.js';

/** Layar ujian bergaya CAT BKN: jawaban hanya tersimpan lewat "Simpan dan Lanjutkan". */
export function renderCatPage(container, { questions, state, timer, participant, onFinish }) {
  state.questionEnteredAt = Date.now();
  let pending = null; // pilihan yang belum disimpan

  function go(i) {
    recordQuestionTime(state, questions[state.currentIndex].id);
    state.currentIndex = (i + questions.length) % questions.length;
    pending = null;
    saveActiveExamState(state);
    draw();
    container.querySelector('.cat-question').scrollIntoView({ block: 'nearest' });
  }

  function draw() {
    const i = state.currentIndex;
    const q = questions[i];
    const saved = state.answers[q.id];
    const chosen = pending ?? saved;
    const done = questions.filter((x) => Number.isInteger(state.answers[x.id])).length;
    container.innerHTML = `
      <div class="exam-layout cat">
        <header class="cat-bar">
          <div><small>Peserta</small><strong>${esc(participant)}</strong></div>
          <div><small>Jumlah soal</small><strong>${questions.length}</strong></div>
          <div><small>Dijawab</small><strong>${done}</strong></div>
          <div><small>Belum dijawab</small><strong>${questions.length - done}</strong></div>
          <div class="cat-time"><small>Sisa waktu</small><strong class="timer-badge" id="exam-timer">${formatTime(timer ? timer.getRemaining() : state.remainingSeconds)}</strong></div>
          <button type="button" class="btn btn-danger" data-finish>Selesai ujian</button>
        </header>
        <section class="cat-question">
          <h2>Soal nomor ${i + 1} <small>${esc(q.subtest)}</small></h2>
          <p class="question-text">${esc(q.question)}</p>
          ${renderFiguralAsset(q.figural, `Gambar soal nomor ${i + 1}`)}
          <fieldset><legend class="cat-sr">Pilihan jawaban</legend>
            ${q.options.map((o, n) => `<label class="cat-option"><input type="radio" name="cat" value="${n}" ${chosen === n ? 'checked' : ''}><b>${LETTERS[n]}.</b> <span>${esc(o)}</span></label>`).join('')}
          </fieldset>
          <p class="cat-note" role="status">${pending !== null && pending !== saved ? 'Pilihan belum disimpan.' : ''}</p>
          <div class="cat-actions">
            <button type="button" class="btn btn-primary" data-save ${Number.isInteger(chosen) ? '' : 'disabled'}>Simpan dan Lanjutkan</button>
            <button type="button" class="btn btn-secondary" data-skip>Lewatkan soal ini</button>
          </div>
        </section>
        <nav class="cat-grid" aria-label="Nomor soal">
          ${questions.map((x, n) => {
            const ok = Number.isInteger(state.answers[x.id]);
            return `<button type="button" class="${ok ? 'ok' : ''}" data-go="${n}" ${n === i ? 'aria-current="true"' : ''} aria-label="Soal ${n + 1}, ${ok ? 'sudah' : 'belum'} dijawab">${n + 1}</button>`;
          }).join('')}
        </nav>
      </div>`;

    container.querySelectorAll('input[name=cat]').forEach((r) => r.addEventListener('change', () => {
      pending = Number(r.value);
      container.querySelector('[data-save]').disabled = false;
      container.querySelector('.cat-note').textContent = pending !== saved ? 'Pilihan belum disimpan.' : '';
    }));
    container.querySelector('[data-save]').addEventListener('click', () => {
      answerQuestion(state, q.id, pending ?? saved);
      go(i + 1);
    });
    container.querySelector('[data-skip]').addEventListener('click', () => go(i + 1));
    container.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => go(Number(b.dataset.go))));
    container.querySelector('[data-finish]').addEventListener('click', () => {
      const blank = questions.length - done;
      showConfirmModal({
        title: 'Selesai ujian?',
        message: `${blank} soal belum dijawab. Pilihan yang belum disimpan tidak dinilai.`,
        confirmText: 'Ya',
        // dialog kedua dibuka setelah dialog pertama ditutup
        onConfirm: () => setTimeout(() => showConfirmModal({
          title: 'Anda yakin?',
          message: 'Ujian yang sudah diakhiri tidak bisa dilanjutkan.',
          confirmText: 'Akhiri ujian',
          onConfirm: onFinish
        }))
      });
    });
  }

  draw();
  return { destroy() {} };
}
