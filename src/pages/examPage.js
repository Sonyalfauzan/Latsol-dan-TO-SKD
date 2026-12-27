import { LETTERS, PRACTICE_MODES } from '../config/constants.js';
import { escapeHtml, formatTime } from '../utils/formatters.js';
import { renderFiguralAsset } from '../utils/svgFigural.js';
import { renderQuestionGrid } from '../components/questionGrid.js';
import { renderSingleExplanation } from '../features/question-review/reviewRenderer.js';
import { answerQuestion, toggleFlagQuestion } from '../features/examination/examController.js';
import { saveActiveExamState, recordQuestionTime } from '../hooks/useExamState.js';
import { showConfirmModal } from '../components/modal.js';

let activeKeyHandler = null;

export function renderExamPage(container, { questions, state, answerMap, timer, onFinish, onAbort }) {
  const isTryout = state.mode === 'tryout';
  const showInstantFeedback = !isTryout && state.practiceMode === PRACTICE_MODES.LEARN;
  state.questionEnteredAt = Date.now();

  let gridOpenMobile = false;

  const perQ = state.timerMode === 'per_question';
  state.locked = state.locked || {};
  let tick = null;
  const frozen = (q) => perQ && showInstantFeedback && Number.isInteger(state.answers[q.id]);
  const destroy = () => { clearInterval(tick); window.removeEventListener('keydown', activeKeyHandler); };

  function advance() {
    state.locked[questions[state.currentIndex].id] = true;
    state.questionDeadline = null;
    if (state.currentIndex < questions.length - 1) return moveTo(state.currentIndex + 1);
    destroy();
    onFinish();
  }

  function startQuestionClock() {
    clearInterval(tick);
    const q = questions[state.currentIndex];
    if (frozen(q)) return;
    if (!state.questionDeadline) state.questionDeadline = Date.now() + state.perQuestionSeconds * 1000;
    const update = () => {
      if (!container.querySelector('.exam-layout')) return destroy();
      const left = Math.max(0, Math.ceil((state.questionDeadline - Date.now()) / 1000));
      const el = container.querySelector('#exam-timer');
      el.textContent = formatTime(left);
      el.classList.toggle('is-danger', left <= 10);
      if (!left) { clearInterval(tick); advance(); }
    };
    tick = setInterval(update, 250);
    update();
  }

  function choose(q, idx) {
    if (frozen(q)) return;
    answerQuestion(state, q.id, idx);
    draw();
  }

  function moveTo(nextIdx) {
    const currentQ = questions[state.currentIndex];
    if (currentQ) recordQuestionTime(state, currentQ.id);
    state.currentIndex = nextIdx;
    saveActiveExamState(state);
    draw();
    const topEl = container.querySelector('.question-pane');
    if (topEl && window.innerWidth <= 900) {
      topEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function handleKeydown(e) {
    if (!container.querySelector('.exam-layout')) {
      window.removeEventListener('keydown', handleKeydown);
      return;
    }
    if (document.querySelector('.modal-backdrop')) return;
    const tag = e.target?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    const q = questions[state.currentIndex];
    if (!q) return;

    const key = e.key.toLowerCase();
    const letterIdx = ['a', 'b', 'c', 'd', 'e'].indexOf(key);
    const numIdx = ['1', '2', '3', '4', '5'].indexOf(key);
    const chosenIdx = letterIdx !== -1 ? letterIdx : numIdx;

    if (chosenIdx !== -1 && chosenIdx < q.options.length) {
      e.preventDefault();
      choose(q, chosenIdx);
      return;
    }
    if (perQ) return;
    if (e.key === 'ArrowRight' && state.currentIndex < questions.length - 1) {
      e.preventDefault();
      moveTo(state.currentIndex + 1);
    } else if (e.key === 'ArrowLeft' && state.currentIndex > 0) {
      e.preventDefault();
      moveTo(state.currentIndex - 1);
    } else if (key === 'r') {
      e.preventDefault();
      toggleFlagQuestion(state, q.id);
      draw();
    }
  }

  window.removeEventListener('keydown', activeKeyHandler);
  activeKeyHandler = handleKeydown;
  window.addEventListener('keydown', handleKeydown);

  function draw() {
    const q = questions[state.currentIndex];
    const chosen = state.answers[q.id];
    const isFlagged = Boolean(state.flagged[q.id]);
    const instantAnswer = showInstantFeedback && Number.isInteger(chosen) ? answerMap?.get(q.id) : null;
    const answeredCount = questions.filter((item) => Number.isInteger(state.answers[item.id])).length;
    const progressPct = Math.round((answeredCount / Math.max(1, questions.length)) * 100);
    const flaggedCount = questions.filter((item) => Boolean(state.flagged[item.id])).length;

    container.innerHTML = `
      <section class="exam-topbar">
        <div class="exam-title-group">
          <div class="exam-meta-row">
            <span class="pill pill-slate">${isTryout ? 'TRYOUT CAT' : showInstantFeedback ? 'MODE BELAJAR' : 'MODE EVALUASI'}</span>
            <span class="exam-progress-text">${answeredCount}/${questions.length} terjawab${flaggedCount ? ` · ${flaggedCount} ragu` : ''}</span>
          </div>
          <h2>${escapeHtml(state.title)}</h2>
        </div>
        <div class="exam-top-actions">
          <div class="timer-badge" id="exam-timer" aria-label="Sisa waktu">${formatTime(timer ? timer.getRemaining() : (state.remainingSeconds ?? state.durationSeconds ?? (isTryout ? 6000 : 600)))}</div>
          <button type="button" class="btn btn-danger" id="btn-finish-exam">Akhiri ${isTryout ? 'Ujian' : 'Latihan'}</button>
        </div>
      </section>

      <div class="exam-progress-bar" role="progressbar" aria-valuenow="${progressPct}" aria-valuemin="0" aria-valuemax="100" aria-label="Progres pengerjaan">
        <div class="exam-progress-fill" style="width:${progressPct}%"></div>
      </div>

      <div class="exam-layout">
        <section class="question-pane">
          <div class="question-head">
            <span class="question-counter">Soal <strong>${state.currentIndex + 1}</strong> <span>dari ${questions.length}</span></span>
            <div class="question-badges">
              <span class="pill pill-slate">${escapeHtml(q.subtest)}</span>
              <span class="pill pill-blue">${escapeHtml(q.materi || q.topic || '')}</span>
              ${q.difficulty ? `<span class="pill pill-amber">${escapeHtml(q.difficulty)}</span>` : ''}
            </div>
          </div>

          <p class="question-text">${escapeHtml(q.question)}</p>
          ${renderFiguralAsset(q.figural, `Ilustrasi soal ${q.id}`)}

          <div class="options-list" role="radiogroup" aria-label="Pilihan jawaban">
            ${q.options
              .map(
                (opt, idx) => `
                <button type="button" class="option-item ${chosen === idx ? 'selected' : ''}" data-opt="${idx}" role="radio" aria-checked="${chosen === idx}">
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
            <button type="button" class="btn ${isFlagged ? 'btn-warning' : 'btn-secondary'}" id="btn-flag">${isFlagged ? 'Hapus Ragu' : 'Ragu-Ragu'}</button>
            <button type="button" class="btn btn-primary" id="btn-next" ${state.currentIndex === questions.length - 1 ? 'disabled' : ''}>Berikutnya →</button>
          </div>

          <div class="exam-footer-row">
            <span class="shortcut-hint">Pintasan keyboard: <kbd>A–E</kbd> pilih · <kbd>←</kbd><kbd>→</kbd> pindah · <kbd>R</kbd> ragu-ragu</span>
            ${!isTryout ? '<button type="button" class="btn-link" id="btn-abort">Kembali ke daftar latihan</button>' : ''}
          </div>
        </section>

        <aside class="nav-pane ${gridOpenMobile ? 'is-open' : ''}">
          <button type="button" class="nav-pane-toggle" id="btn-toggle-grid" aria-expanded="${gridOpenMobile}">
            <span>Daftar Nomor Soal (${answeredCount}/${questions.length})</span>
            <span>${gridOpenMobile ? 'Tutup ▲' : 'Buka ▼'}</span>
          </button>
          <div class="nav-pane-body">
            ${renderQuestionGrid({ questions, state })}
          </div>
        </aside>
      </div>
    `;

    container.querySelectorAll('[data-opt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        choose(q, Number(btn.dataset.opt));
      });
    });

    if (perQ) {
      container.querySelector('#btn-prev').hidden = true;
      container.querySelector('#btn-flag').hidden = true;
      const next = container.querySelector('#btn-next');
      next.disabled = false;
      next.textContent = state.currentIndex === questions.length - 1 ? 'Selesai' : 'Kunci & lanjut';
      next.addEventListener('click', advance);
      startQuestionClock();
    }

    container.querySelector('#btn-prev').addEventListener('click', () => {
      if (state.currentIndex > 0) moveTo(state.currentIndex - 1);
    });

    container.querySelector('#btn-next').addEventListener('click', () => {
      if (!perQ && state.currentIndex < questions.length - 1) moveTo(state.currentIndex + 1);
    });

    container.querySelector('#btn-flag').addEventListener('click', () => {
      toggleFlagQuestion(state, q.id);
      draw();
    });

    const toggleGridBtn = container.querySelector('#btn-toggle-grid');
    if (toggleGridBtn) {
      toggleGridBtn.addEventListener('click', () => {
        gridOpenMobile = !gridOpenMobile;
        draw();
      });
    }

    container.querySelectorAll('[data-idx]').forEach((btn) => {
      btn.disabled = perQ;
      btn.addEventListener('click', () => {
        gridOpenMobile = false;
        moveTo(Number(btn.dataset.idx));
      });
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
        onConfirm: () => {
          window.removeEventListener('keydown', handleKeydown);
          destroy();
          onFinish();
        }
      });
    });

    const abortBtn = container.querySelector('#btn-abort');
    if (abortBtn) {
      abortBtn.addEventListener('click', () => {
        showConfirmModal({
          title: 'Keluar dari Latihan?',
          message: 'Progres sesi ini akan dihapus jika Anda kembali sekarang.',
          confirmText: 'Ya, Keluar',
          onConfirm: () => {
            window.removeEventListener('keydown', handleKeydown);
            onAbort();
          }
        });
      });
    }
  }

  draw();
  return { destroy };
}
