export function getDifficultyLabel(packetIndex) {
  if (packetIndex <= 4) return 'Mudah';
  if (packetIndex <= 9) return 'Menengah';
  if (packetIndex <= 15) return 'Sulit';
  return 'HOTS';
}

export function getDifficultyBadgeClass(difficulty) {
  const norm = String(difficulty || '').toLowerCase();
  if (norm.includes('mudah')) return 'pill-green';
  if (norm.includes('menengah')) return 'pill-blue';
  if (norm.includes('sulit')) return 'pill-amber';
  return 'pill-red';
}
