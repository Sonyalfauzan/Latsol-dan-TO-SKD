"""Soal TIU orisinal sesuai kisi-kisi KepmenPANRB 674/2026. Kunci dihitung program."""
import json, random, itertools, copy, pathlib
R = random.Random(674)
L = 'ABCDE'
def mc(q, right, wrong, why, tip):
    wrong = [w for w in dict.fromkeys(map(str, wrong)) if w != str(right)][:4]
    assert len(wrong) == 4, (q, right, wrong)
    o = wrong + [str(right)]; R.shuffle(o)
    return q, o, o.index(str(right)), why, tip
def near(v, step=1): return [v+step, v-step, v+2*step, v-2*step, v+3*step]
names = 'Ani Bimo Citra Dedi Eka Fajar Gita Hadi Intan Joko Kirana Lutfi Maya Nanda'.split()

def jadwal():
    p = R.sample(names, 5)
    what, slot = R.choice([('piket pelayanan','hari ke-'),('presentasi','urutan ke-'),('duduk berderet dari kiri','kursi ke-'),('wawancara','sesi ke-')])
    sol = R.sample(p, 5)
    pool = []
    for a, b in itertools.permutations(p, 2):
        i, j = sol.index(a), sol.index(b)
        if i < j: pool.append((f'{a} bernomor lebih kecil daripada {b}', lambda s,a=a,b=b: s.index(a) < s.index(b)))
        if j == i+1: pool.append((f'{a} tepat sebelum {b}', lambda s,a=a,b=b: s.index(b) == s.index(a)+1))
    for a in p:
        for k in range(5):
            if sol.index(a) != k: pool.append((f'{a} tidak di {slot}{k+1}', lambda s,a=a,k=k: s[k] != a))
    R.shuffle(pool)
    perms = list(itertools.permutations(p)); used = []
    for c in pool:
        nxt = [s for s in perms if c[1](s)]
        if len(nxt) < len(perms): perms = nxt; used.append(c)
        if len(perms) == 1: break
    for c in used[:]:  # buang syarat yang berlebih
        rest = [x for x in used if x is not c]
        if sum(all(f(s) for _, f in rest) for s in itertools.permutations(p)) == 1: used = rest
    k = R.randrange(5)
    return mc(f"{', '.join(p)} mendapat jadwal {what}, satu orang tiap {slot.split()[0]}. Syarat: {'; '.join(t for t,_ in used)}. Siapa yang berada di {slot}{k+1}?",
      perms[0][k], p, f"Satu-satunya susunan yang memenuhi semua syarat: {', '.join(perms[0])}.", 'Mulai dari syarat "tepat sebelum", gabungkan jadi blok, lalu coret posisi terlarang.')

def tim():
    while True:
        p = R.sample(names, 6); a,b,c,d,e,f = p
        rules = [(f'jika {a} ikut maka {b} ikut', lambda s: a not in s or b in s), (f'{c} dan {d} tidak boleh bersama', lambda s: not {c,d} <= s), (f'minimal salah satu dari {e} atau {f} ikut', lambda s: e in s or f in s)]
        all3 = [set(x) for x in itertools.combinations(p, 3)]
        ok = [s for s in all3 if all(r(s) for _,r in rules)]
        bad = [s for s in all3 if s not in ok]
        fmt = lambda s: ', '.join(x for x in p if x in s)
        right = R.choice(ok)
        return mc(f"Dibentuk tim 3 orang dari {', '.join(p)}. Aturan: {'; '.join(t for t,_ in rules)}. Susunan tim yang diperbolehkan adalah …", fmt(right), [fmt(s) for s in R.sample(bad, 4)], f"{fmt(right)} memenuhi ketiga aturan; pilihan lain melanggar minimal satu.", 'Uji tiap pilihan terhadap satu aturan sekaligus, coret yang melanggar.')

def induktif_tren():
    what, unit = R.choice([('Pemohon layanan daring di sebuah kantor','orang'),('Arsip yang berhasil didigitalkan','berkas'),('Pengunjung perpustakaan daerah','orang'),('Bibit yang ditanam kelompok tani','batang'),('Aduan warga yang diselesaikan','aduan')])
    a, d = R.randrange(120, 400, 5), R.randrange(12, 46, 3)
    v = [a + i*d + e for i, e in enumerate((0, 1, -1, 0))]
    est = a + 4*d
    return mc(f"{what} dalam empat bulan berturut-turut: {', '.join(map(str, v))} {unit}. Jika pola berlanjut, perkiraan yang paling masuk akal untuk bulan kelima adalah … {unit}.",
      est, [est+d, est-2*d, est+2*d, v[-1]], f"Kenaikan rata-rata sekitar {d} per bulan, sehingga perkiraannya {v[-1]} + {d} = {est}.", 'Cari selisih rata-rata; abaikan fluktuasi kecil.')

CASES = [('pegawai yang mengikuti pelatihan arsip','menemukan dokumen lebih cepat','Pegawai'),('loket yang memakai nomor antrean digital','mendapat lebih sedikit keluhan','Loket'),('siswa yang rutin membaca 20 menit sehari','memperoleh nilai pemahaman lebih tinggi','Siswa'),('sawah yang memakai irigasi tetes','memakai air lebih sedikit','Sawah'),('puskesmas yang mengirim pengingat jadwal','jarang mengalami pasien mangkir','Puskesmas'),('tim yang rapat singkat tiap pagi','lebih jarang terlambat menyelesaikan tugas','Tim'),('rumah yang memilah sampah dari dapur','mengirim lebih sedikit sampah ke TPA','Rumah'),('pengemudi yang cukup tidur','lebih jarang terlibat insiden','Pengemudi')]
def induktif_umum(case):
    who, result, noun = case
    n = R.choice([40, 50, 60, 80]); k = int(n * R.choice([.8, .85, .9]))
    return mc(f"Dari {n} {who} yang diamati, {k} di antaranya {result}. Kelompok pembanding jarang menunjukkan hasil tersebut. Generalisasi yang paling tepat adalah …",
      f"Kemungkinan besar {who} cenderung {result}.",
      [f"Semua {who} pasti {result}.", f"Hanya {who} yang dapat {result}.", f"{noun} yang {result} pasti termasuk kelompok tersebut.", "Tidak ada kesimpulan apa pun yang dapat ditarik dari data tersebut."],
      f"{k} dari {n} menunjukkan kecenderungan, bukan kepastian. Kata 'semua', 'hanya', dan 'pasti' melampaui data.", 'Kesimpulan induktif memakai bahasa peluang: cenderung, kemungkinan besar.')

SETS = [('analis','pegawai tetap','peserta diklat'),('auditor','sarjana','anggota koperasi'),('perawat','tenaga kesehatan','relawan'),('arsiparis','pejabat fungsional','pembicara'),('penyuluh','petugas lapangan','pengendara motor'),('guru','pendidik','penulis'),('pranata komputer','ahli data','mentor'),('bidan','pemegang sertifikat','warga desa')]
def silogisme(i, form):
    A, B, C = SETS[i % len(SETS)]
    if form == 0:
        return mc(f"Semua {A} adalah {B}. Sebagian {C} adalah {A}. Kesimpulan yang pasti benar adalah …", f"Sebagian {C} adalah {B}.", [f"Semua {C} adalah {B}.", f"Semua {B} adalah {A}.", f"Tidak ada {C} yang merupakan {B}.", f"Sebagian {C} bukan {B}."], f"{C} yang merupakan {A} otomatis {B}.", 'Premis "sebagian" hanya menghasilkan kesimpulan "sebagian".')
    if form == 1:
        return mc(f"Semua {A} adalah {B}. Rudi bukan {B}. Kesimpulan yang pasti benar adalah …", f"Rudi bukan {A}.", [f"Rudi adalah {A}.", f"Rudi adalah {C}.", f"Rudi bukan {C}.", f"Sebagian {B} bukan {A}."], 'Modus tollens: jika P maka Q, bukan Q, jadi bukan P.', 'Balik dan negasikan.')
    return mc(f"Tidak ada {B} yang absen. Sebagian {C} adalah {B}. Kesimpulan yang pasti benar adalah …", f"Sebagian {C} tidak absen.", [f"Semua {C} tidak absen.", f"Semua yang tidak absen adalah {B}.", f"Sebagian {C} absen.", f"Tidak ada {C} yang absen."], f"{C} yang termasuk {B} pasti tidak absen.", 'Cari irisan antara kedua premis.')

def banding3():
    while True:
        x = R.randrange(20, 80, 4)*5; y = x*R.choice([75, 80, 120, 125])//100; z = (x+y)//2 + R.choice([-30, -20, 20, 30, 45])
        if len({x, y, z}) == 3: break
    pc = round(y*100/x); v = dict(P=x, Q=y, R=z)
    order = lambda t: ' > '.join(t)
    right = order(sorted('PQR', key=lambda k: -v[k]))
    return mc(f"Nilai P = {x}. Nilai Q adalah {pc}% dari P. Nilai R = {'rata-rata P dan Q ' + ('ditambah' if z >= (x+y)//2 else 'dikurangi') + ' ' + str(abs(z-(x+y)//2))}. Hubungan yang benar adalah …", right, [order(t) for t in R.sample(list(itertools.permutations('PQR')), 6)], f"P = {x}, Q = {y}, R = {z}.", 'Hitung ketiga nilai dulu, baru urutkan.')

def berhitung():
    a, b, c = R.choice([12.5, 25, 37.5, 62.5, 75]), R.randrange(16, 97, 8), R.randrange(15, 96, 5)
    v = a*b/100 + .2*c
    return mc(f"Nilai dari {str(a).replace('.', ',')}% × {b} + 1/5 × {c} adalah …", f'{v:g}', [f'{w:g}' for w in near(v, 2)], f'Hitung per bagian: {a*b/100:g} + {.2*c:g} = {v:g}.', '12,5% = 1/8 dan 37,5% = 3/8.')
def deret():
    a, d, e = R.randrange(3, 20), R.randrange(3, 8), R.randrange(2, 5)
    s = [a]; 
    for i in range(6): s.append(s[-1] + d + i*e)
    return mc(f"{', '.join(map(str, s[:6]))}, …", s[6], near(s[6], e), f'Selisihnya bertambah {e} setiap langkah, mulai dari {d}.', 'Periksa selisih tingkat kedua.')
def cerita(kind):
    if kind == 0:
        a, b, h = R.choice([(6,12,4),(10,15,6),(12,24,8),(20,30,12),(9,18,6)])
        return mc(f"Rina menyelesaikan rekap dalam {a} jam, Sandi dalam {b} jam. Jika bekerja bersama, rekap selesai dalam … jam.", h, near(h), f'1/{a} + 1/{b} = 1/{h}.', 'Waktu bersama = (a×b)/(a+b).')
    if kind == 1:
        n, m, up = R.choice([(9,72,1),(14,66,1),(11,80,1),(19,70,1)])
        new = m + up*(n+1)
        return mc(f"Rata-rata nilai {n} peserta adalah {m}. Setelah satu peserta susulan digabung, rata-rata menjadi {m+up}. Nilai peserta susulan itu …", new, near(new, up+2), f'{n+1}×{m+up} − {n}×{m} = {new}.', 'Selisih total sebelum dan sesudah.')
    harga = R.randrange(200, 500, 20)*1000; bayar = harga*80//100*90//100
    f = lambda x: f'Rp{x:,}'.replace(',', '.')
    return mc(f"Sebuah tas seharga {f(harga)} didiskon 20%, lalu didiskon lagi 10% dari harga setelah diskon pertama. Harga akhirnya …", f(bayar), [f(harga*70//100), f(harga*75//100), f(harga*80//100), f(harga*68//100)], '0,8 × 0,9 = 0,72 dari harga awal.', 'Diskon bertingkat dikalikan, bukan dijumlahkan.')

seen = set()
def fresh(fn):
    while True:
        r = fn()
        if r[0] not in seen: seen.add(r[0]); return r
def record(qid, n, materi, item, diff):
    q, o, i, why, tip = item
    return ({'id': qid, 'number': n, 'subtest': 'TIU', 'materi': materi, 'topic': f'TIU 2026 — {materi}', 'difficulty': diff, 'question': q, 'options': o},
            {'id': qid, 'answerIndex': i, 'answerLetter': L[i], 'explanation': why, 'optionExplanations': [('Benar. ' + why) if k == i else 'Tidak sesuai dengan data atau syarat soal.' for k in range(5)], 'tip': tip, 'fastTrick': tip})
C = pathlib.Path('content'); load = lambda p: json.loads((C/p).read_text())
def save(p, d): (C/p).write_text(json.dumps(d, ensure_ascii=False, indent=2) + '\n')

# Latihan: paket 51-53
slugs = {d.name: load(f'latihan/tiu/{d.name}/paket-01.json')['questions'][0]['materi'] for d in (C/'latihan/tiu').iterdir()}
slug = {v: k for k, v in slugs.items()}
plan = {'Penalaran Analitis': lambda p, n: (tim if n % 3 == 2 else jadwal)(),
        'Penalaran Induktif': lambda p, n: induktif_tren() if n % 2 else induktif_umum(CASES[((p-51)*5 + n//2) % 8]),
        'Perbandingan Kuantitatif': lambda p, n: banding3()}
for materi, fn in plan.items():
    s = slug[materi]
    for p in (51, 52, 53):
        qd, ad = load(f'latihan/tiu/{s}/paket-01.json'), load(f'answers/latihan/tiu/{s}/paket-01.json')
        pid = lambda x: x.replace('01', str(p)) if isinstance(x, str) else x
        for d in (qd, ad):
            if 'packageId' in d: d['packageId'] = pid(d['packageId'])
            if 'title' in d: d['title'] = f'{materi} — Paket {p} (Kisi-kisi 2026)'; d['difficulty'] = 'Menengah'
            for k in ('packetNumber', 'packet'):
                if k in d: d[k] = p
        qd['difficulty'] = 'Menengah'
        pairs = [record(f'L26-{s}-{p}-{n:02d}', n, materi, fresh(lambda: fn(p, n)), 'Menengah') for n in range(1, 11)]
        qd['questions'], ad['answers'] = [a for a, _ in pairs], [b for _, b in pairs]
        save(f'latihan/tiu/{s}/paket-{p}.json', qd); save(f'answers/latihan/tiu/{s}/paket-{p}.json', ad)

# Tryout 51: TWK, TKP, dan figural disalin dari paket lama; 29 soal TIU baru
new = [('Silogisme', lambda i=i: silogisme(i+3, i % 3)) for i in range(4)] + [('Penalaran Induktif', induktif_tren)]*3 + [('Penalaran Induktif', lambda i=i: induktif_umum(CASES[6+i])) for i in range(2)] + [('Penalaran Analitis', jadwal)]*4 + [('Penalaran Analitis', tim)]*2 + [('Berhitung', berhitung)]*3 + [('Deret Angka', deret)]*4 + [('Perbandingan Kuantitatif', banding3)]*4 + [('Soal Cerita', lambda i=i: cerita(i)) for i in range(3)]
src = {k: (load(f'tryout/tryout-{k}.json'), {a['id']: a for a in load(f'answers/tryout/tryout-{k}.json')['answers']}) for k in ('01', '02', '03')}
qs, ans = [], []
def reuse(k, q):
    qid = f"TO51-{len(qs)+1:03d}"
    qs.append({**q, 'id': qid, 'number': len(qs)+1, 'reusedFrom': q['id']}); ans.append({**src[k][1][q['id']], 'id': qid})
for q in src['01'][0]['questions']:
    if q['subtest'] == 'TWK': reuse('01', q)
for materi, fn in new:
    a, b = record(f'TO51-{len(qs)+1:03d}', len(qs)+1, materi, fresh(fn), 'Menengah'); qs.append(a); ans.append(b)
for q in [q for q in src['03'][0]['questions'] if 'Figural' in q['materi'] or 'Matriks' in q['materi']][:6]: reuse('03', q)
for q in src['02'][0]['questions']:
    if q['subtest'] == 'TKP': reuse('02', q)
qd, ad = copy.deepcopy(src['01'][0]), load('answers/tryout/tryout-01.json')
for d in (qd, ad):
    d['packageId'] = 'TRYOUT-51'
    if 'title' in d: d['title'] = 'Tryout SKD CPNS 2026 #51 (TIU kisi-kisi baru)'
qd['questions'], ad['answers'] = qs, ans
save('tryout/tryout-51.json', qd); save('answers/tryout/tryout-51.json', ad)
print(len(qs), 'soal TO;', 90, 'soal latihan')
