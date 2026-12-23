import { LETTERS, PRACTICE_MODES } from '../config/constants.js';
import { escapeHtml, formatTime } from '../utils/formatters.js';
import { renderFiguralAsset } from '../utils/svgFigural.js';
import { renderQuestionGrid } from '../components/questionGrid.js';
import { renderSingleExplanation } from '../features/question-review/reviewRenderer.js';
import { answerQuestion, toggleFlagQuestion } from '../features/examination/examController.js';
import { saveActiveExamState, recordQuestionTime } from '../hooks/useExamState.js';
import { showConfirmModal } from '../components/modal.js';

export function renderExamPage(container, { questions, state, answerMap, timer, onFinish, onAbort }) {
  const isTryout = state.mode === 'tryout';
  const showInstantFeedback = !isTryout && state.practiceMode === PRACTICE_MODES.LEARN;
  state.questionEnteredAt = Date.now();

  function moveTo(nextIdx) {
    const currentQ = questions[state.currentIndex];
    if (currentQ) recordQuestionTime(state, currentQ.id);
    state.currentIndex = nextIdx;
    saveActiveExamState(state);
    draw();
  }

  function draw() {
    const q = questions[state.currentIndex];
    const chosen = state.answers[q.id];
    const isFlagged = Boolean(state.flagged[q.id]);
    const instantAnswer = showInstantFeedback && Number.isInteger(chosen) ? answerMap?.get(q.id) : null;

    container.innerHTML = `
      <section class="exam-topbar">
        <div>
          <span class="pill pill-slate">${isTryout ? 'TRYOUT CAT' : showInstantFeedback ? 'MODE BELAJAR' : 'MODE EVALUASI'}</span>
          <h2>${escapeHtml(state.title)}</h2>
        </div>
        <div class="exam-top-actions">
          <div class="timer-badge" id="exam-timer">${formatTime(timer ? timer.getRemaining() : (state.remainingSeconds ?? state.durationSeconds ?? (isTryout ? 6000 : 600)))}</div>
          <button type="button" class="btn btn-danger" id="btn-finish-exam">Akhiri ${isTryout ? 'Ujian' : 'Latihan'}</button>
        </div>
      </section>

      <div class="exam-layout">
        <section class="question-pane">
          <div class="question-head">
            <span>Soal <strong>${state.currentIndex + 1}</strong> dari ${questions.length}</span>
            <div class="question-badges">
              <span class="pill pill-slate">${escapeHtml(q.subtest)}</span>
              <span class="pill pill-blue">${escapeHtml(q.materi || q.topic || '')}</span>
              ${q.difficulty ? `<span class="pill pill-amber">${escapeHtml(q.difficulty)}</span>` : ''}
            </div>
          </div>

          <p class="question-text">${escapeHtml(q.question)}</p>
          ${renderFiguralAsset(q.figural, `Ilustrasi soal ${q.id}`)}

          <div class="options-list">
            ${q.options
              .map(
                (opt, idx) => `
                <button type="button" class="option-item ${chosen === idx ? 'selected' : ''}" data-opt="${idx}">
                  <span class="opt-letter">${LETTERS[idx]}</span>
                  <span class="opt-text">${escapeHtml(opt)}</span>
                </button>
              `
              )
              .join('')}
          </div>

          ${instantAnswer ? `<div class="instant-feedback">${renderSingleExplanation(q, instantAnswer, chosen)}</div>` : ''}

          <div class="question-actions">
            <button type="button" class="btn btn-secondary" id="btn-prev" ${state.currentIndex === 0 ? 'disabled' : ''}>← Sebelumnya</button>
            <button type="button" class="btn ${isFlagged ? 'btn-warning' : 'btn-secondary'}" id="btn-flag">${isFlagged ? 'Hapus Tanda Ragu' : 'Tandai Ragu-Ragu'}</button>
            <button type="button" class="btn btn-primary" id="btn-next" ${state.currentIndex === questions.length - 1 ? 'disabled' : ''}>Berikutnya →</button>
          </div>
          ${!isTryout ? '<button type="button" class="btn-link" id="btn-abort">Kembali ke daftar latihan</button>' : ''}
        </section>

        <aside class="nav-pane">
          ${renderQuestionGrid({ questions, state })}
        </aside>
      </div>
    `;

    container.querySelectorAll('[data-opt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        answerQuestion(state, q.id, Number(btn.dataset.opt));
        draw();
      });
    });

    container.querySelector('#btn-prev').addEventListener('click', () => {
      if (state.currentIndex > 0) moveTo(state.currentIndex - 1);
    });

    container.querySelector('#btn-next').addEventListener('click', () => {
      if (state.currentIndex < questions.length - 1) moveTo(state.currentIndex + 1);
    });

    container.querySelector('#btn-flag').addEventListener('click', () => {
      toggleFlagQuestion(state, q.id);
      draw();
    });

    container.querySelectorAll('[data-idx]').forEach((btn) => {
      btn.addEventListener('click', () => moveTo(Number(btn.dataset.idx)));
    });

    container.querySelector('#btn-finish-exam').addEventListener('click', () => {
      const blank = questions.filter((item) => !Number.isInteger(state.answers[item.id])).length;
      const msg =
        blank > 0
          ? `Masih ada ${blank} soal yang belum dijawab. Yakin ingin mengakhiri dan melihat hasil evaluasi?`
          : 'Semua soal sudah dijawab. Akhiri sekarang dan tampilkan hasil evaluasi?';
      showConfirmModal({
        title: `Konfirmasi Akhiri ${isTryout ? 'Ujian' : 'Latihan'}`,
        message: msg,
        confirmText: 'Akhiri & Lihat Hasil',
        onConfirm: onFinish
      });
    });

    const abortBtn = container.querySelector('#btn-abort');
    if (abortBtn) {
      abortBtn.addEventListener('click', () => {
        showConfirmModal({
          title: 'Keluar dari Latihan?',
          message: 'Progres sesi ini akan dihapus jika Anda kembali sekarang.',
          confirmText: 'Ya, Keluar',
          onConfirm: onAbort
        });
      });
    }
  }

  draw();
}
