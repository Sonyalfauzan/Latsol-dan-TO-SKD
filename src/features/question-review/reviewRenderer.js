import { LETTERS } from '../../config/constants.js';
import { escapeHtml } from '../../utils/formatters.js';
import { renderFiguralAsset } from '../../utils/svgFigural.js';

export function renderSingleExplanation(question, answer, chosenIndex = null) {
  if (!answer) return '';
  const isTkp = question.subtest === 'TKP';
  const correctLetter = isTkp ? answer.bestLetter || LETTERS[answer.bestIndex] : answer.answerLetter || LETTERS[answer.answerIndex];
  const optionNotes = Array.isArray(answer.optionExplanations) ? answer.optionExplanations : [];

  const optionsHtml = question.options
    .map((opt, idx) => {
      const letter = LETTERS[idx];
      const isChosen = chosenIndex === idx;
      const isBest = isTkp ? idx === answer.bestIndex : idx === answer.answerIndex;
      const scoreBadge = isTkp && Array.isArray(answer.scores) ? `<span class="badge-score">Bobot ${answer.scores[idx]}</span>` : '';
      const cls = isBest ? 'review-opt correct' : isChosen ? 'review-opt wrong' : 'review-opt';
      return `
        <li class="${cls}">
          <div class="review-opt-head">
            <strong>${letter}.</strong> ${escapeHtml(opt)} ${scoreBadge}
            ${isBest ? '<span class="pill pill-green">Paling Tepat</span>' : ''}
            ${isChosen && !isBest ? '<span class="pill pill-red">Pilihan Anda</span>' : ''}
            ${isChosen && isBest ? '<span class="pill pill-blue">Pilihan Anda</span>' : ''}
          </div>
          ${optionNotes[idx] ? `<p class="review-opt-note">${escapeHtml(optionNotes[idx])}</p>` : ''}
        </li>
      `;
    })
    .join('');

  return `
    <article class="review-card">
      <div class="review-meta">
        <span class="pill pill-slate">${escapeHtml(question.subtest)}</span>
        <span class="pill pill-blue">${escapeHtml(question.materi || question.topic || '')}</span>
        <span class="pill pill-amber">${escapeHtml(question.difficulty || '')}</span>
        <span class="review-key">Kunci: <strong>${escapeHtml(correctLetter)}</strong></span>
      </div>
      <p class="review-question">${escapeHtml(question.question)}</p>
      ${renderFiguralAsset(question.figural, `Ilustrasi ${question.id}`)}
      <ul class="review-options">${optionsHtml}</ul>
      <div class="explanation-box">
        <h4>Pembahasan</h4>
        <p>${escapeHtml(answer.explanation || '')}</p>
        ${answer.tip ? `<p class="tip-line"><strong>Tips Strategi:</strong> ${escapeHtml(answer.tip)}</p>` : ''}
      </div>
    </article>
  `;
}

export function renderReviewList(details, filter = 'all') {
  const filtered = details.filter((d) => {
    if (filter === 'correct') return d.isCorrect;
    if (filter === 'wrong') return d.chosenIndex !== null && !d.isCorrect;
    if (filter === 'blank') return d.chosenIndex === null;
    if (filter === 'TWK' || filter === 'TIU' || filter === 'TKP') return d.question.subtest === filter;
    return true;
  });

  if (!filtered.length) {
    return '<p class="empty-state">Tidak ada soal pada filter ini.</p>';
  }
  return filtered
    .map((d) => renderSingleExplanation(d.question, d.answer, d.chosenIndex))
    .join('');
}
