import { escapeHtml } from './formatters.js';

export function renderFiguralAsset(figural, altText = 'Ilustrasi soal figural') {
  if (!figural || !figural.asset) return '';
  const src = `./${String(figural.asset).replace(/^\.\//, '')}`;
  return `
    <figure class="figural-card">
      <img src="${escapeHtml(src)}" alt="${escapeHtml(altText)}" class="figural-image" loading="lazy" />
    </figure>
  `;
}
