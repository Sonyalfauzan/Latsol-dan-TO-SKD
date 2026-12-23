import { escapeHtml, formatDateId } from '../utils/formatters.js';

export function renderTrendChartSvg(points = []) {
  if (!points.length) {
    return '<div class="chart-empty">Belum ada riwayat tryout untuk menampilkan grafik perkembangan nilai.</div>';
  }

  const W = 780;
  const H = 260;
  const padL = 44;
  const padR = 20;
  const padT = 18;
  const padB = 34;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const maxVal = 550;

  const xFor = (i) => (points.length === 1 ? padL + plotW / 2 : padL + (i / (points.length - 1)) * plotW);
  const yFor = (val) => padT + plotH - (Math.max(0, Math.min(maxVal, val)) / maxVal) * plotH;

  const linePath = (key) =>
    points
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xFor(i).toFixed(1)} ${yFor(p[key]).toFixed(1)}`)
      .join(' ');

  const refLine = (val, label, color) => {
    const y = yFor(val).toFixed(1);
    return `
      <line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="${color}" stroke-width="1" stroke-dasharray="4,4" opacity="0.7" />
      <text x="${W - padR - 2}" y="${Number(y) - 3}" text-anchor="end" font-size="9" fill="${color}">${label}</text>
    `;
  };

  const gridLines = [0, 100, 200, 300, 400, 500, 550]
    .map((v) => {
      const y = yFor(v).toFixed(1);
      return `
        <line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="#e2e8f0" stroke-width="1" />
        <text x="${padL - 6}" y="${Number(y) + 3}" text-anchor="end" font-size="10" fill="#64748b">${v}</text>
      `;
    })
    .join('');

  const xLabels = points
    .map((p, i) => {
      if (points.length > 12 && i % Math.ceil(points.length / 8) !== 0 && i !== points.length - 1) return '';
      return `<text x="${xFor(i).toFixed(1)}" y="${H - 12}" text-anchor="middle" font-size="10" fill="#64748b">${escapeHtml(p.label)}</text>`;
    })
    .join('');

  const dots = points
    .map((p, i) => {
      const x = xFor(i).toFixed(1);
      const y = yFor(p.total).toFixed(1);
      const tip = `${p.label} (${formatDateId(p.date)}) — Total ${p.total} | TWK ${p.TWK} | TIU ${p.TIU} | TKP ${p.TKP}`;
      return `<circle class="trend-dot" cx="${x}" cy="${y}" r="5" fill="${p.passed ? '#16a34a' : '#1d4ed8'}" stroke="#fff" stroke-width="1.5" data-tip="${escapeHtml(tip)}" data-session="${escapeHtml(p.sessionId || '')}"><title>${escapeHtml(tip)}</title></circle>`;
    })
    .join('');

  return `
    <div class="chart-wrap">
      <div class="chart-legend">
        <span><i class="lg lg-total"></i> Total SKD</span>
        <span><i class="lg lg-twk"></i> TWK</span>
        <span><i class="lg lg-tiu"></i> TIU</span>
        <span><i class="lg lg-tkp"></i> TKP</span>
      </div>
      <svg viewBox="0 0 ${W} ${H}" class="trend-svg" role="img" aria-label="Grafik perkembangan nilai SKD">
        ${gridLines}
        ${refLine(65, 'PG TWK 65', '#64748b')}
        ${refLine(80, 'PG TIU 80', '#0284c7')}
        ${refLine(166, 'PG TKP 166', '#d97706')}
        ${refLine(311, 'Acuan 311', '#16a34a')}
        <path d="${linePath('TWK')}" fill="none" stroke="#64748b" stroke-width="2" />
        <path d="${linePath('TIU')}" fill="none" stroke="#0284c7" stroke-width="2" />
        <path d="${linePath('TKP')}" fill="none" stroke="#d97706" stroke-width="2" />
        <path d="${linePath('total')}" fill="none" stroke="#1d4ed8" stroke-width="2.6" />
        ${dots}
        ${xLabels}
      </svg>
      <div class="chart-tooltip-bar" id="trend-tooltip">Arahkan atau klik titik tryout untuk melihat rincian nilai.</div>
    </div>
  `;
}

export function renderMasteryHeatmap(allMastery = []) {
  return `
    <div class="heatmap-grid">
      ${allMastery
        .map((m) => {
          const trendIcon = m.trend === 'up' ? '↗' : m.trend === 'down' ? '↘' : m.trend === 'stable' ? '→' : '•';
          return `
            <div class="heat-cell heat-${m.categoryKey}" title="${escapeHtml(`${m.subtest} — ${m.materi}: ${m.pct}% (${m.count} soal, ${m.confidence})`)}">
              <div class="heat-top">
                <span class="heat-sub">${escapeHtml(m.subtest)}</span>
                <span class="heat-trend">${trendIcon}</span>
              </div>
              <div class="heat-name">${escapeHtml(m.materi)}</div>
              <div class="heat-val">${m.count > 0 ? `${m.pct}%` : '—'} <small>(${m.count})</small></div>
            </div>
          `;
        })
        .join('')}
    </div>
  `;
}

export function renderPassingGradeBars(gapLines = []) {
  if (!gapLines.length) return '';
  return `
    <div class="pg-bars">
      ${gapLines
        .map((g) => {
          const maxRef = g.label === 'TWK' ? 150 : g.label === 'TIU' ? 175 : g.label === 'TKP' ? 225 : 550;
          const scorePct = Math.min(100, Math.round((g.score / maxRef) * 100));
          const targetPct = Math.min(100, Math.round((g.target / maxRef) * 100));
          return `
            <div class="pg-bar-row">
              <div class="bar-label">
                <strong>${escapeHtml(g.label)}</strong>
                <span>${g.score} / ${maxRef} · PG ${g.target} (<b class="${g.ok ? 'txt-green' : 'txt-red'}">${g.diff >= 0 ? `+${g.diff}` : g.diff}</b>)</span>
              </div>
              <div class="pg-track">
                <div class="pg-fill ${g.ok ? 'good' : 'low'}" style="width:${scorePct}%"></div>
                <div class="pg-marker" style="left:${targetPct}%" title="Ambang Batas ${g.target}"></div>
              </div>
              ${g.needed > 0 ? `<small class="txt-red">Perlu tambahan minimal +${g.needed} poin untuk melewati ambang batas.</small>` : ''}
            </div>
          `;
        })
        .join('')}
    </div>
  `;
}

export function renderScoreDistributionSvg(history = []) {
  const tryouts = history.filter((s) => s.mode === 'tryout');
  if (!tryouts.length) {
    return '<div class="chart-empty">Belum ada data tryout untuk menampilkan sebaran nilai.</div>';
  }
  const bins = [
    { label: '<250', min: 0, max: 249, count: 0, color: '#dc2626' },
    { label: '250–310', min: 250, max: 310, count: 0, color: '#f59e0b' },
    { label: '311–370', min: 311, max: 370, count: 0, color: '#0284c7' },
    { label: '371–430', min: 371, max: 430, count: 0, color: '#4f46e5' },
    { label: '>430', min: 431, max: 550, count: 0, color: '#16a34a' }
  ];
  for (const t of tryouts) {
    const sc = Number(t.total || 0);
    const b = bins.find((x) => sc >= x.min && sc <= x.max);
    if (b) b.count += 1;
  }
  const maxC = Math.max(1, ...bins.map((b) => b.count));
  const W = 520, H = 190, pL = 34, pB = 30, pT = 20, plotW = W - pL - 20, plotH = H - pT - pB;
  const barW = plotW / bins.length - 16;

  return `
    <svg viewBox="0 0 ${W} ${H}" class="trend-svg" role="img" aria-label="Sebaran nilai tryout">
      ${bins
        .map((b, i) => {
          const x = pL + i * (plotW / bins.length) + 8;
          const h = (b.count / maxC) * plotH;
          const y = pT + plotH - h;
          return `
            <rect x="${x}" y="${y}" width="${barW}" height="${Math.max(2, h)}" rx="6" fill="${b.color}" opacity="${b.count ? 0.9 : 0.2}" />
            <text x="${x + barW / 2}" y="${y - 5}" text-anchor="middle" font-size="11" font-weight="700" fill="currentColor">${b.count}</text>
            <text x="${x + barW / 2}" y="${H - 10}" text-anchor="middle" font-size="10" fill="#64748b">${b.label}</text>
          `;
        })
        .join('')}
    </svg>
  `;
}

export function renderSubtestTimeSvg(history = []) {
  const agg = { TWK: { sec: 0, cnt: 0 }, TIU: { sec: 0, cnt: 0 }, TKP: { sec: 0, cnt: 0 } };
  for (const s of history) {
    const subAvg = s.analysis?.timeAnalysis?.subtestAvg || {};
    for (const sub of ['TWK', 'TIU', 'TKP']) {
      if (Number(subAvg[sub] || 0) > 0) {
        agg[sub].sec += Number(subAvg[sub]);
        agg[sub].cnt += 1;
      }
    }
  }
  const rows = [
    { sub: 'TWK', val: agg.TWK.cnt ? Math.round(agg.TWK.sec / agg.TWK.cnt) : 0, color: '#4f46e5' },
    { sub: 'TIU', val: agg.TIU.cnt ? Math.round(agg.TIU.sec / agg.TIU.cnt) : 0, color: '#0284c7' },
    { sub: 'TKP', val: agg.TKP.cnt ? Math.round(agg.TKP.sec / agg.TKP.cnt) : 0, color: '#d97706' }
  ];
  if (rows.every((r) => r.val === 0)) {
    return '<div class="chart-empty">Belum ada rekaman waktu per soal lintas sesi.</div>';
  }
  const maxV = Math.max(60, ...rows.map((r) => r.val));
  return `
    <div class="pg-bars">
      ${rows
        .map((r) => `
          <div class="pg-bar-row">
            <div class="bar-label"><strong>${r.sub}</strong><span>${r.val > 0 ? `${r.val} dtk/soal` : 'Belum ada data'}</span></div>
            <div class="bar-track"><div class="bar-fill" style="width:${Math.round((r.val / maxV) * 100)}%;background:${r.color}"></div></div>
          </div>
        `)
        .join('')}
    </div>
  `;
}
