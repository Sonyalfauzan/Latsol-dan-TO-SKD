import { ROUTES, PRACTICE_MODES } from './config/constants.js';
import { loadCloudConfig, getActiveCloudConfig, saveCloudConfig } from './config/cloudConfig.js';
import { formatTime } from './utils/formatters.js';
import { loadContentIndex, loadQuestionPacket, loadAnswerPacket } from './services/contentService.js';
import { getHistory, getSessionById, clearHistory, exportHistoryBackup, importHistoryBackup } from './services/historyService.js';
import {
  listProfiles,
  getActiveProfile,
  loginOrCreateProfile,
  setCloudActiveProfile,
  selectProfile,
  logoutProfile
} from './services/authService.js';
import { createSupabaseClient, getStoredCloudSession } from './services/supabaseClient.js';
import {
  enqueueSessionSync,
  getSyncStatus,
  subscribeSyncStatus,
  syncAllNow,
  pullRemoteProfile
} from './services/cloudSyncService.js';
import { createCountdownTimer } from './hooks/useTimer.js';
import {
  loadActiveExamState,
  saveActiveExamState,
  clearActiveExamState,
  createInitialExamState
} from './hooks/useExamState.js';
import { summarizeHistory } from './features/analytics/analyticsService.js';
import { calculateScore } from './features/scoring/scoreCalculator.js';
import { finalizeExam } from './features/examination/examController.js';
import { renderNavbar } from './components/navbar.js';
import { showToast } from './components/toast.js';
import { renderLoginPage } from './pages/loginPage.js';
import { renderDashboardPage } from './pages/dashboardPage.js';
import { renderTryoutPage } from './pages/tryoutPage.js';
import { materiRingkasHtml } from './components/materiRingkas.js';
import { renderLatihanPage } from './pages/latihanPage.js';
import { renderPlannerPage } from './pages/plannerPage.js';
import { renderDrillPage, renderDrillHistory } from './pages/drillPage.js';
import { drawRefs, encodeRefs, isCustomFile, loadCustomSet } from './features/practice/customSession.js';
import { showConfirmModal } from './components/modal.js';
import { renderCatPage } from './pages/catPage.js';
import { renderExamPage } from './pages/examPage.js';
import { renderResultPage } from './pages/resultPage.js';
import { renderStatistikPage } from './pages/statistikPage.js';

const navbarRoot = document.getElementById('navbar-root');
const pageRoot = document.getElementById('page-root');

let contentIndex = null;
let currentRoute = ROUTES.LOGIN;
let currentTimer = null;
let latestSyncStatus = getSyncStatus();

const THEME_KEY = 'skd_cpns_2026_theme_v32';
let currentTheme = (() => {
  try { return localStorage.getItem(THEME_KEY) || 'light'; } catch { return 'light'; }
})();
function applyTheme(t) {
  currentTheme = t === 'dark' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', currentTheme);
  try { localStorage.setItem(THEME_KEY, currentTheme); } catch {}
}
function toggleTheme() {
  applyTheme(currentTheme === 'dark' ? 'light' : 'dark');
  if (currentRoute !== ROUTES.LOGIN) {
    renderNav(currentRoute === ROUTES.EXAM);
  }
}
applyTheme(currentTheme);

function stopActiveTimer() {
  if (currentTimer) {
    currentTimer.stop();
    currentTimer = null;
  }
}

async function handleLogout() {
  stopActiveTimer();
  const profile = getActiveProfile();
  if (profile?.isCloud) {
    try {
      await createSupabaseClient().signOut();
    } catch {}
  }
  logoutProfile();
  navigate(ROUTES.LOGIN);
}

async function triggerSync({ uploadAllLocal = false, silent = false } = {}) {
  const session = getStoredCloudSession();
  if (!session) {
    if (!silent) showToast('Mode lokal aktif. Masuk dengan Akun Cloud untuk sinkronisasi lintas perangkat.');
    return;
  }
  const res = await syncAllNow({
    profile: getActiveProfile(),
    activeExam: loadActiveExamState(),
    theme: currentTheme,
    uploadAllLocal
  });
  if (!silent) {
    if (res.ok) {
      showToast(`Sinkronisasi berhasil (${res.uploaded} diunggah, ${res.addedFromRemote} baru dari cloud).`);
    } else if (res.reason === 'offline') {
      showToast('Perangkat sedang offline. Perubahan akan disinkronkan saat koneksi kembali.');
    } else if (res.error) {
      showToast(res.error, 'error');
    }
  }
}

function renderNav(locked = false) {
  renderNavbar(
    navbarRoot,
    currentRoute,
    navigate,
    locked,
    currentTheme,
    toggleTheme,
    getActiveProfile(),
    handleLogout,
    latestSyncStatus,
    () => triggerSync({ silent: false })
  );
}

subscribeSyncStatus((status) => {
  latestSyncStatus = status;
  if (currentRoute !== ROUTES.LOGIN) {
    renderNav(currentRoute === ROUTES.EXAM);
  }
});

if (typeof window !== 'undefined') {
  window.addEventListener('online', () => {
    if (getStoredCloudSession()) {
      triggerSync({ silent: true });
    }
  });
}

function handleExportBackup() {
  try {
    const json = exportHistoryBackup();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `backup-skd-cpns-2026-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('Backup riwayat berhasil diunduh.');
  } catch (err) {
    showToast(err.message || 'Gagal membuat backup.', 'error');
  }
}

function handleImportBackup(jsonString) {
  try {
    const res = importHistoryBackup(jsonString);
    showToast(`Pemulihan berhasil: ${res.added} sesi baru ditambahkan (total ${res.total} sesi).`);
    if (getStoredCloudSession()) {
      triggerSync({ uploadAllLocal: true, silent: true });
    }
    navigate(currentRoute);
  } catch (err) {
    showToast(err.message || 'Gagal memulihkan backup.', 'error');
  }
}

async function finalizeCloudLogin(session, fallbackName = '') {
  let profile = null;
  try {
    profile = await pullRemoteProfile();
  } catch {}
  const active = setCloudActiveProfile(
    profile || {
      id: session.user.id,
      email: session.user.email,
      name: fallbackName || session.user.user_metadata?.display_name || session.user.email?.split('@')[0] || 'Peserta'
    }
  );
  await syncAllNow({ profile: active, theme: currentTheme, uploadAllLocal: true });
  showToast(`Selamat datang, ${active.name}. Riwayat telah disinkronkan.`);
  navigate(ROUTES.DASHBOARD);
}

async function openHistoricalSession(sessionId) {
  const rec = getSessionById(sessionId);
  if (!rec) {
    showToast('Data sesi tidak ditemukan.', 'error');
    return;
  }
  try {
    pageRoot.innerHTML = '<p class="empty-state">Membuka kembali analisis sesi…</p>';
    let qPacket, aPacket;
    if (isCustomFile(rec.file)) {
      qPacket = aPacket = await loadCustomSet(contentIndex, rec.file);
    } else {
      [qPacket, aPacket] = await Promise.all([loadQuestionPacket(rec.file), loadAnswerPacket(rec.answerFile)]);
    }
    const result = calculateScore({
      questions: qPacket.questions || [],
      answerList: aPacket.answers || [],
      userAnswers: rec.answers || {},
      category: rec.category || 'umum',
      isTryout: rec.mode === 'tryout'
    });
    stopActiveTimer();
    window.scrollTo(0, 0);
        currentRoute = ROUTES.RESULT;
    renderNav(false);
    renderResultPage(pageRoot, {
      title: rec.title || rec.packageId,
      mode: rec.mode,
      result,
      analysis: rec.analysis,
      sessionRecord: rec,
      history: getHistory(),
      onBack: () => navigate(ROUTES.DASHBOARD)
    });
  } catch (err) {
    showToast(err.message || 'Gagal membuka kembali analisis sesi.', 'error');
    navigate(ROUTES.DASHBOARD);
  }
}

function navigate(route) {
  currentRoute = route;
  stopActiveTimer();
  window.scrollTo(0, 0);

  if (route === ROUTES.LOGIN) {
    navbarRoot.innerHTML = '';
    renderLoginPage(pageRoot, {
      profiles: listProfiles(),
      cloudConfig: getActiveCloudConfig(),
      onLogin: (payload) => {
        try {
          loginOrCreateProfile(payload);
          navigate(ROUTES.DASHBOARD);
        } catch (err) {
          showToast(err.message || 'Gagal masuk profil.', 'error');
        }
      },
      onSelectProfile: (pid) => {
        if (selectProfile(pid)) navigate(ROUTES.DASHBOARD);
      },
      onSaveCloudConfig: (cfg) => {
        saveCloudConfig(cfg);
        showToast('Konfigurasi Supabase disimpan.');
        navigate(ROUTES.LOGIN);
      },
      onCloudSignIn: async ({ email, password }) => {
        try {
          if (!email || !password) throw new Error('Email dan password wajib diisi.');
          const session = await createSupabaseClient().signInWithPassword({ email, password });
          await finalizeCloudLogin(session);
        } catch (err) {
          showToast(err.message || 'Gagal masuk akun cloud.', 'error');
        }
      },
      onCloudSignUp: async ({ email, password, name }) => {
        try {
          if (!email || !password) throw new Error('Email dan password wajib diisi.');
          const redirectTo = typeof window !== 'undefined' ? window.location.origin + window.location.pathname : '';
          const res = await createSupabaseClient().signUp({
            email,
            password,
            metadata: name ? { display_name: name } : {},
            emailRedirectTo: redirectTo
          });
          if (res.session) {
            await finalizeCloudLogin(res.session, name);
          } else {
            showToast('Akun dibuat! Cek kotak masuk email Anda untuk verifikasi sebelum masuk.');
          }
        } catch (err) {
          showToast(err.message || 'Gagal mendaftar akun cloud.', 'error');
        }
      },
      onCloudMagicLink: async ({ email }) => {
        try {
          if (!email) throw new Error('Masukkan alamat email terlebih dahulu.');
          const redirectTo = typeof window !== 'undefined' ? window.location.origin + window.location.pathname : '';
          await createSupabaseClient().signInWithMagicLink({ email, emailRedirectTo: redirectTo });
          showToast('Tautan masuk (Magic Link) telah dikirim ke email Anda.');
        } catch (err) {
          showToast(err.message || 'Gagal mengirim Magic Link.', 'error');
        }
      }
    });
    return;
  }

  renderNav(route === ROUTES.EXAM);
  const history = getHistory();

  if (route === ROUTES.DASHBOARD) {
    const activeExam = loadActiveExamState();
    renderDashboardPage(pageRoot, {
      index: contentIndex,
      activeExam,
      history,
      onNavigate: navigate,
      onResumeExam: () => {
        if (activeExam) startSessionFromState(activeExam);
      },
      onOpenSession: openHistoricalSession,
      onExportBackup: handleExportBackup,
      onImportBackup: handleImportBackup
    });
  } else if (route === ROUTES.TRYOUT) {
    renderTryoutPage(pageRoot, {
      index: contentIndex,
      onStartTryout: (pkg, { category, durationMinutes }) => {
        const state = createInitialExamState({
          mode: 'tryout',
          packageMeta: pkg,
          category,
          durationSeconds: durationMinutes * 60
        });
        saveActiveExamState(state);
        startSessionFromState(state);
      }
    });
  } else if (route === ROUTES.LATIHAN) {
    renderLatihanHub();
  } else if (route === ROUTES.PLANNER) {
    renderPlannerPage(pageRoot, {
      history,
      onGoLatihan: () => navigate(ROUTES.LATIHAN)
    });
  } else if (route === ROUTES.STATISTIK) {
    const summary = summarizeHistory(history);
    renderStatistikPage(pageRoot, {
      history,
      summary,
      onOpenSession: openHistoricalSession,
      onExportBackup: handleExportBackup,
      onImportBackup: handleImportBackup,
      onClearHistory: () => {
        clearHistory();
        showToast('Riwayat lokal berhasil dihapus.');
        navigate(ROUTES.STATISTIK);
      }
    });
  }
}

function renderLatihanHub(tab = 'drill') {
  const active = loadActiveExamState();
  pageRoot.innerHTML = `
    <section class="section-header"><h1>Latihan materi</h1><p>Susun sesi sendiri: pilih topik, jumlah soal, dan durasinya.</p></section>
    ${active ? '<section class="resume-banner"><p>Ada sesi yang belum selesai.</p><button type="button" class="btn btn-primary" id="d-resume">Lanjutkan sesi</button></section>' : ''}
    <nav class="d-tabs">${[['drill', 'Buat sesi'], ['history', 'Riwayat'], ['packets', 'Paket materi']]
      .map(([k, l]) => `<button type="button" data-tab="${k}" aria-current="${k === tab}">${l}</button>`).join('')}</nav>
    <div id="latihan-body"></div>`;
  pageRoot.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => renderLatihanHub(b.dataset.tab)));
  pageRoot.querySelector('#d-resume')?.addEventListener('click', () => startSessionFromState(active));
  pageRoot.querySelector('#latihan-body').insertAdjacentHTML('beforebegin', materiRingkasHtml());
    const body = pageRoot.querySelector('#latihan-body');
  if (tab === 'drill') return renderDrillPage(body, { index: contentIndex, onStart: startDrill });
  if (tab === 'history') return renderDrillHistory(body, { history: getHistory(), onOpenSession: openHistoricalSession });
    renderLatihanPage(body, {
      activeSession: loadActiveExamState(),
      onResumeSession: startSessionFromState,
      onOpenSession: openHistoricalSession,
      index: contentIndex,
      onStartPractice: (pkg, { practiceMode }) => {
        const state = createInitialExamState({
          mode: 'latihan',
          practiceMode,
          packageMeta: pkg,
          durationSeconds: 10 * 60
        });
        saveActiveExamState(state);
        startSessionFromState(state);
      }
    });
}

async function startDrill(config) {
  const begin = async () => {
    try {
      const refs = await drawRefs(contentIndex, { ...config, count: config.questionCount }, getHistory());
      if (currentRoute !== ROUTES.LATIHAN) return;
      const state = createInitialExamState({
        mode: 'latihan',
        practiceMode: config.practiceMode,
        packageMeta: { packageId: `CUSTOM-${Date.now()}`, title: `Sesi custom, ${refs.length} soal`, file: encodeRefs(refs), answerFile: 'custom' },
        durationSeconds: config.timerMode === 'per_question' ? refs.length * config.perQuestionSeconds : config.totalMinutes * 60
      });
      Object.assign(state, { timerMode: config.timerMode, perQuestionSeconds: config.perQuestionSeconds, locked: {} });
      saveActiveExamState(state);
      await startSessionFromState(state);
    } catch (err) {
      showToast(err.message || 'Gagal menyiapkan sesi.', 'error');
    }
  };
  if (!loadActiveExamState()) return begin();
  showConfirmModal({ title: 'Ganti sesi aktif?', message: 'Progres sesi yang belum selesai akan hilang.', confirmText: 'Mulai sesi baru', onConfirm: begin });
}

async function startSessionFromState(state) {
  try {
    pageRoot.innerHTML = '<p class="empty-state">Memuat paket soal…</p>';
    const custom = isCustomFile(state.file) ? await loadCustomSet(contentIndex, state.file) : null;
    const qPacket = custom || await loadQuestionPacket(state.file);
    const questions = qPacket.questions || [];

    let answerMap = null;
    if (state.mode === 'latihan' && state.practiceMode === PRACTICE_MODES.LEARN) {
      const aPacket = custom || await loadAnswerPacket(state.answerFile);
      answerMap = new Map((aPacket.answers || []).map((a) => [a.id, a]));
    }

    stopActiveTimer();
    window.scrollTo(0, 0);
    currentRoute = ROUTES.EXAM;
    renderNav(true);

    let finished = false; // cegah riwayat ganda (timer habis saat dialog terbuka)
    const handleFinish = async () => {
      if (finished) return;
      finished = true;
      document.getElementById('modal-root').innerHTML = '';
      stopActiveTimer();
      try {
        const aPacket = custom || await loadAnswerPacket(state.answerFile);
        const { result, analysis, sessionRecord } = finalizeExam({ state, questions, answerList: aPacket.answers || [] });
        if (sessionRecord?.sessionId) {
          enqueueSessionSync(sessionRecord.sessionId);
          triggerSync({ silent: true });
        }
        window.scrollTo(0, 0);
        currentRoute = ROUTES.RESULT;
        renderNav(false);
        renderResultPage(pageRoot, {
          title: state.title,
          mode: state.mode,
          result,
          analysis,
          sessionRecord,
          history: getHistory(),
          onBack: () => navigate(ROUTES.DASHBOARD)
        });
      } catch (err) {
        finished = false;
        showToast(err.message || 'Gagal memuat kunci jawaban.', 'error');
      }
    };

    const initialDuration = state.remainingSeconds ?? state.durationSeconds ?? (state.mode === 'tryout' ? 6000 : 600);
    const perQuestion = state.timerMode === 'per_question';
    if (!perQuestion && initialDuration > 0) {
      state.remainingSeconds = initialDuration;
      currentTimer = createCountdownTimer({
        durationSeconds: initialDuration,
        onTick: (sec) => {
          state.remainingSeconds = sec;
          if (sec % 5 === 0) saveActiveExamState(state);
          const el = document.getElementById('exam-timer');
          if (el) {
            el.textContent = formatTime(sec);
            el.classList.toggle('is-danger', sec <= 60);
          }
        },
        onExpire: () => {
          showToast(state.mode === 'tryout'
            ? 'Waktu ujian habis. Mengakhiri ujian secara otomatis.'
            : 'Waktu latihan habis. Mengakhiri latihan secara otomatis.');
          handleFinish();
        }
      });
      currentTimer.start();
    }

    const view = (state.mode === 'tryout' ? renderCatPage : renderExamPage)(pageRoot, {
      participant: getActiveProfile()?.name || 'Peserta',
      questions,
      state,
      answerMap,
      timer: currentTimer,
      onFinish: handleFinish,
      onAbort: () => {
        stopActiveTimer();
        clearActiveExamState();
        navigate(ROUTES.LATIHAN);
      }
    });
    if (perQuestion) currentTimer = { stop: view.destroy };
  } catch (err) {
    showToast(err.message || 'Gagal memuat paket soal.', 'error');
    navigate(ROUTES.DASHBOARD);
  }
}

async function bootstrap() {
  try {
    pageRoot.innerHTML = '<p class="empty-state">Menyiapkan platform SKD CPNS 2026…</p>';
    await loadCloudConfig();
    contentIndex = await loadContentIndex();

    // Tangani callback tautan ajaib / verifikasi email Supabase di hash URL
    if (typeof window !== 'undefined' && window.location.hash && window.location.hash.includes('access_token=')) {
      try {
        const session = await createSupabaseClient().handleHashCallback(window.location.hash);
        if (session) {
          window.history.replaceState(null, '', window.location.pathname + window.location.search);
          await finalizeCloudLogin(session);
          return;
        }
      } catch (err) {
        showToast(err.message || 'Gagal memproses tautan masuk email.', 'error');
      }
    }

    const activeProfile = getActiveProfile();
    navigate(activeProfile ? ROUTES.DASHBOARD : ROUTES.LOGIN);
    if (activeProfile?.isCloud && getStoredCloudSession()) {
      triggerSync({ silent: true });
    }
  } catch (err) {
    pageRoot.innerHTML = `
      <section class="info-card">
        <h3>Gagal memuat indeks bank soal</h3>
        <p>${String(err.message).replace(/[<&]/g, ' ')}</p>
        <p>Pastikan aplikasi dijalankan melalui server lokal (<code>npm start</code>), bukan dibuka langsung lewat protokol <code>file://</code>.</p>
      </section>
    `;
  }
}

bootstrap();
