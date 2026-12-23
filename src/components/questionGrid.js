export function renderQuestionGrid({ questions, state, onJump }) {
  const answeredCount = questions.filter((q) => Number.isInteger(state.answers[q.id])).length;
  const flaggedCount = questions.filter((q) => state.flagged[q.id]).length;
  const blankCount = questions.length - answeredCount;

  const buttons = questions
    .map((q, idx) => {
      const isCurrent = idx === state.currentIndex;
      const isAnswered = Number.isInteger(state.answers[q.id]);
      const isFlagged = Boolean(state.flagged[q.id]);
      const classes = ['q-num'];
      if (isCurrent) classes.push('current');
      if (isFlagged) classes.push('flagged');
      else if (isAnswered) classes.push('answered');
      return `<button type="button" class="${classes.join(' ')}" data-idx="${idx}" aria-label="Soal nomor ${idx + 1}">${idx + 1}</button>`;
    })
    .join('');

  return `
    <div class="grid-panel">
      <div class="grid-summary">
        <span class="dot-label"><i class="dot dot-green"></i> Dijawab: <strong>${answeredCount}</strong></span>
        <span class="dot-label"><i class="dot dot-amber"></i> Ditandai: <strong>${flaggedCount}</strong></span>
        <span class="dot-label"><i class="dot dot-gray"></i> Kosong: <strong>${blankCount}</strong></span>
      </div>
      <div class="q-grid">${buttons}</div>
    </div>
  `;
}
