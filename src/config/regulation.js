export const REGULATION = {
  title: 'KepmenPANRB Nomor 674 Tahun 2026',
  effectiveDate: '20 November 2026',
  verifiedAt: '2026-12-22',
  officialSourceUrls: ['https://jdih.kemenkoinfra.go.id/permenpanrb-no-18-tahun-2026', 'https://kgtk-kepri.kemendikdasmen.go.id/passing-grade-skd-cpns-2026/', 'https://orangdalam.co.id/artikel/passing-grade-skd-cpns-2026-nilai-resmi-terakhir'],
  secondaryRef: 'PermenPANRB Nomor 18 Tahun 2026',
  historicalRef: 'KepmenPANRB Nomor 321 Tahun 2024',
  composition: {
    TWK: 30,
    TIU: 35,
    TKP: 45
  },
  maxScores: {
    TWK: 150,
    TIU: 175,
    TKP: 225,
    TOTAL: 550
  },
  durationMinutes: {
    standard: 100,
    blindDisability: 130
  },
  categories: {
    umum: {
      label: 'Kebutuhan Umum',
      description: 'TWK ≥ 65, TIU ≥ 80, TKP ≥ 166',
      thresholds: { TWK: 65, TIU: 80, TKP: 166, TOTAL: null }
    },
    cumlaude_diaspora: {
      label: 'Cum Laude & Diaspora',
      description: 'Kumulatif ≥ 311 dan TIU ≥ 85',
      thresholds: { TWK: null, TIU: 85, TKP: null, TOTAL: 311 }
    },
    disabilitas_papua: {
      label: 'Disabilitas & Putra/Putri Papua',
      description: 'Kumulatif ≥ 286 dan TIU ≥ 60',
      thresholds: { TWK: null, TIU: 60, TKP: null, TOTAL: 286 }
    }
  }
};
