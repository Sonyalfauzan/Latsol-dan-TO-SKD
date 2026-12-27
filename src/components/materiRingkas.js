const MATERI = {
  'TWK (30 soal, ambang 65)': [
    ['Nasionalisme', 'Sumpah Pemuda 28 Oktober 1928. Utamakan persatuan di atas kepentingan suku atau golongan tanpa menghapus keragaman.'],
    ['Integritas', '9 nilai antikorupsi: jujur, peduli, mandiri, disiplin, tanggung jawab, kerja keras, sederhana, berani, adil. Tolak gratifikasi, laporkan lewat jalur resmi.'],
    ['Bela Negara', 'UUD 1945 Pasal 27 ayat (3) dan Pasal 30. Nilai dasar: cinta tanah air, sadar berbangsa dan bernegara, setia pada Pancasila, rela berkorban, kemampuan awal bela negara.'],
    ['Empat Konsensus', 'Pancasila, UUD 1945, NKRI, Bhinneka Tunggal Ika. BPUPKI sidang pertama 29 Mei–1 Juni 1945; PPKI mengesahkan UUD 18 Agustus 1945; amandemen 4 kali (1999–2002).'],
    ['Bahasa Indonesia', 'Gagasan utama ada di kalimat utama. Simpulan harus mencakup seluruh paragraf, tidak menambah informasi. Kalimat efektif: tidak mubazir, subjek dan predikat jelas.']
  ],
  'TIU (35 soal, ambang 80)': [
    ['Silogisme', 'Semua A adalah B + x adalah A → x adalah B. Semua A adalah B + x bukan B → x bukan A. Dua premis "sebagian" tidak menghasilkan simpulan pasti.'],
    ['Analitis & Induktif', 'Tulis urutan atau tabel; isi yang pasti dulu. Induktif: cari pola yang berlaku pada semua contoh, jangan melampaui data.'],
    ['Deret', 'Cek selisih, selisih bertingkat, rasio, lalu dua deret berselang-seling.'],
    ['Hitung & Cerita', 'Persen: a% dari b = b% dari a. Kecepatan = jarak/waktu. Kerja bersama: 1/t = 1/a + 1/b. Untung% dihitung dari harga beli.'],
    ['Kecukupan Data & Perbandingan', 'Uji pernyataan (1) sendiri, (2) sendiri, baru gabungan. Untuk variabel, coba nilai negatif, nol, dan pecahan.'],
    ['Figural', 'Periksa satu per satu: rotasi, pencerminan, jumlah elemen, arsiran, posisi.']
  ],
  'TKP (45 soal, ambang 166)': [
    ['Cara menilai', 'Semua opsi bernilai 1–5. Cari tindakan yang proaktif, sesuai wewenang dan prosedur, serta menyelesaikan akar masalah.'],
    ['Pelayanan Publik', 'Kata kunci: ramah, cekatan, tanpa pamrih, perbaikan, sesuai tugas. Dengarkan, beri solusi atau arahkan sampai tuntas, adil bagi semua, beri perhatian pada kelompok rentan.'],
    ['Jejaring Kerja', 'Kata kunci: kolaborasi internal-eksternal, peran aktif, tujuan organisasi. Bangun komunikasi dua arah, sepakati peran, bagikan informasi yang relevan.'],
    ['Sosial Budaya', 'Kata kunci: hubungan positif, keragaman, harmonis, terintegrasi. Hormati perbedaan, klarifikasi prasangka, cari kesepakatan inklusif.'],
    ['Teknologi Informasi', 'Kata kunci: adaptasi, penerimaan, bijak, mempermudah tugas, etis. Mau belajar, manfaatkan aplikasi resmi, lindungi data dan kata sandi, verifikasi informasi.'],
    ['Profesionalisme', 'Kata kunci: keahlian, akuntabilitas, integritas, komitmen, kontribusi. Tuntaskan tugas sesuai standar, kelola prioritas, akui dan perbaiki kesalahan.'],
    ['Antiradikalisme', 'Kata kunci: bijak, tolak kekerasan, tolak pemaksaan, terima perbedaan. Tolak ajakan intoleran, dialog bila aman, laporkan indikasi serius ke pihak berwenang.']
  ]
};

export function materiRingkasHtml() {
  return `<section class="card" style="margin-bottom:1rem"><h2>Rangkuman Materi</h2>${Object.entries(MATERI)
    .map(([sub, items]) => `<details><summary><strong>${sub}</strong></summary>${items
      .map(([t, isi]) => `<p><strong>${t}.</strong> ${isi}</p>`).join('')}</details>`)
    .join('')}</section>`;
}
