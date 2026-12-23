import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const CONTENT_DIR = path.join(ROOT, 'content');

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function buildIndex() {
  const tryoutDir = path.join(CONTENT_DIR, 'tryout');
  const tryoutFiles = fs
    .readdirSync(tryoutDir)
    .filter((name) => name.endsWith('.json'))
    .sort();

  const tryoutPackages = tryoutFiles.map((name) => {
    const filePath = path.join(tryoutDir, name);
    const data = readJson(filePath);
    return {
      packageId: data.packageId,
      title: data.title,
      file: `content/tryout/${name}`,
      answerFile: `content/answers/tryout/${name}`,
      durationMinutes: data.durationMinutes,
      totalQuestions: data.questions.length,
      composition: data.composition
    };
  });

  const latihanBreakdown = {};
  let totalLatihanPackets = 0;
  let totalLatihanQuestions = 0;
  let totalMaterials = 0;

  for (const subtest of ['twk', 'tiu', 'tkp']) {
    const subDir = path.join(CONTENT_DIR, 'latihan', subtest);
    const upper = subtest.toUpperCase();
    latihanBreakdown[upper] = {};
    const slugs = fs
      .readdirSync(subDir, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name)
      .sort();

    for (const slug of slugs) {
      totalMaterials += 1;
      const matDir = path.join(subDir, slug);
      const packetFiles = fs
        .readdirSync(matDir)
        .filter((f) => f.endsWith('.json'))
        .sort();

      let name = slug;
      let qCount = 0;
      const packets = packetFiles.map((file) => {
        const data = readJson(path.join(matDir, file));
        name = data.materi || name;
        qCount += data.questions.length;
        return {
          packageId: data.packageId,
          difficulty: data.difficulty,
          file: `content/latihan/${subtest}/${slug}/${file}`,
          answerFile: `content/answers/latihan/${subtest}/${slug}/${file}`,
          questionCount: data.questions.length
        };
      });

      totalLatihanPackets += packets.length;
      totalLatihanQuestions += qCount;
      latihanBreakdown[upper][slug] = {
        name,
        packets: packets.length,
        questions: qCount,
        items: packets
      };
    }
  }

  const figuralDir = path.join(CONTENT_DIR, 'assets', 'figural');
  const figuralAssets = fs.existsSync(figuralDir)
    ? fs.readdirSync(figuralDir).filter((f) => f.endsWith('.svg')).length
    : 0;

  const index = {
    regulasi: 'KepmenPANRB Nomor 674 Tahun 2026 (20 November 2026)',
    generatedAt: new Date().toISOString(),
    totals: {
      tryoutPackets: tryoutPackages.length,
      tryoutQuestions: tryoutPackages.reduce((acc, p) => acc + p.totalQuestions, 0),
      latihanMaterials: totalMaterials,
      latihanPackets: totalLatihanPackets,
      latihanQuestions: totalLatihanQuestions,
      grandTotalQuestions:
        tryoutPackages.reduce((acc, p) => acc + p.totalQuestions, 0) + totalLatihanQuestions,
      figuralSvgAssets: figuralAssets
    },
    tryout: {
      packets: tryoutPackages.length,
      questionsPerPacket: tryoutPackages[0]?.totalQuestions || 0,
      totalQuestions: tryoutPackages.reduce((acc, p) => acc + p.totalQuestions, 0),
      items: tryoutPackages
    },
    latihan: {
      materials: totalMaterials,
      packetsPerMaterial: totalMaterials ? totalLatihanPackets / totalMaterials : 0,
      totalPackets: totalLatihanPackets,
      totalQuestions: totalLatihanQuestions,
      breakdown: latihanBreakdown
    }
  };

  const outPath = path.join(CONTENT_DIR, 'index.json');
  fs.writeFileSync(outPath, JSON.stringify(index, null, 2), 'utf8');
  console.log(`Manifes diperbarui: ${path.relative(ROOT, outPath)}`);
  console.log(`Total Tryout : ${index.totals.tryoutPackets} paket (${index.totals.tryoutQuestions} soal)`);
  console.log(`Total Latihan: ${index.totals.latihanPackets} paket (${index.totals.latihanQuestions} soal)`);
  console.log(`Aset Figural : ${index.totals.figuralSvgAssets} SVG`);
}

buildIndex();
