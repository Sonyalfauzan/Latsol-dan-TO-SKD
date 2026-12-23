let cachedIndex = null;

async function fetchJson(relativePath) {
  const normalized = `./${String(relativePath).replace(/^\.\//, '')}`;
  const response = await fetch(normalized);
  if (!response.ok) {
    throw new Error(`Gagal memuat ${normalized} (HTTP ${response.status})`);
  }
  return response.json();
}

export async function loadContentIndex() {
  if (!cachedIndex) {
    cachedIndex = await fetchJson('content/index.json');
  }
  return cachedIndex;
}

export async function loadQuestionPacket(filePath) {
  return fetchJson(filePath);
}

export async function loadAnswerPacket(answerFilePath) {
  return fetchJson(answerFilePath);
}
