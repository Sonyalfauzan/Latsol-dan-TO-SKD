"""Tambahan massal latihan TIU. Memakai pembantu dari generate-tiu-2026.py."""
import pathlib, re
src = pathlib.Path('scripts/generate-tiu-2026.py').read_text()
exec(src.split('# Latihan: paket 51-53')[0])
R.seed(2026)
def rp(x): return f'Rp{x:,}'.replace(',', '.')

def estimasi(n):
    while True:
        a, b, c = R.randrange(2, 99)*10, R.randrange(2, 30)*10, R.choice([4,5,8,10,16,20,25,40,50])
        x, y = a + R.choice([-3,-2,-1,1,2,3]), b + R.choice([-2,-1,1,2])
        if a*b % c == 0: break
    v = a*b//c; s = max(v//8, 5)
    return mc(f'Nilai yang paling mendekati ({x} × {y}) ÷ {c} adalah …' if n % 5 == 0 else f'Taksiran terdekat dari ({x} × {y}) ÷ {c} adalah …', v, near(v, s), f'Bulatkan menjadi ({a} × {b}) ÷ {c} = {v}.', 'Bulatkan ke puluhan terdekat, lalu sederhanakan dengan pembagi.')
def setara(n):
    f = R.choice([2,3,4,5,6,8]); a, b = R.randrange(6, 90)*f, R.randrange(7, 95)
    if n % 2:
        q, right = f'{a} × {b}', f'{a//f} × {b*f}'
        wrong = [f'{a//f} × {b*f+d}' for d in (f, -f, 1)] + [f'{a//f+1} × {b*f}']
        return mc(f'Bentuk yang nilainya sama dengan {q} adalah …', right, wrong, f'{a} dibagi {f} dan {b} dikali {f}, hasil kali tetap.', 'Satu faktor dibagi, faktor lain dikali dengan bilangan yang sama.')
    k = R.randrange(3, 60); m = f*R.randrange(2, 12)
    return mc(f'Bentuk yang nilainya sama dengan {k*m} : {m} adalah …', f'{k*m//f} : {m//f}', [f'{k*m//f} : {m}', f'{k*m} : {m//f}', f'{k*m//f+f} : {m//f}', f'{k*m//f} : {m//f+1}'], f'Kedua bilangan sama-sama dibagi {f}.', 'Pembagian setara bila pembilang dan pembagi diskala sama.')
def hitung(n):
    t = n % 4
    if t == 0: return berhitung()
    if t == 1:
        a, b, c = R.randrange(12, 99), R.randrange(11, 49), R.randrange(100, 900); v = a*b-c
        return mc(f'{a} × {b} − {c} = …', v, near(v, 10), f'{a} × {b} = {a*b}, lalu dikurangi {c}.', 'Kerjakan perkalian dahulu.')
    if t == 2:
        d = R.choice([3,4,5,6,8,9]); k = R.randrange(20, 90); p = R.randrange(1, d); e = R.randrange(11, 80); v = k*p+e
        return mc(f'{p}/{d} dari {k*d}, ditambah {e}, adalah …', v, near(v, p+1), f'{k*d} : {d} × {p} = {k*p}; {k*p} + {e} = {v}.', 'Bagi dahulu, baru kalikan.')
    a, b = R.randrange(21, 99), R.randrange(11, 20); v = a*a - b*b
    return mc(f'{a}² − {b}² = …', v, near(v, 2*b), f'(a−b)(a+b) = {a-b} × {a+b} = {v}.', 'Pakai selisih dua kuadrat.')
def deret_campur(n):
    t = n % 4; a, d = R.randrange(3, 60), R.randrange(2, 13)
    if t == 0: return deret()
    if t == 1:
        r = R.choice([2,3]); s = [a]
        for _ in range(6): s.append(s[-1]*r - d)
        why, gap = f'Polanya dikali {r} lalu dikurangi {d}.', d
    elif t == 2:
        b, e = R.randrange(60, 150), R.randrange(3, 9); s = [x for i in range(4) for x in (a+i*d, b-i*e)][:7]
        why, gap = f'Dua deret berselang: +{d} dan −{e}.', d
    else:
        s = [a, a+d]
        while len(s) < 7: s.append(s[-1]+s[-2])
        why, gap = 'Setiap suku adalah jumlah dua suku sebelumnya.', d
    return mc(f"{', '.join(map(str, s[:6]))}, …", s[6], near(s[6], gap), why, 'Uji selisih, rasio, lalu pola berselang.')
def tabel(n):
    a, d, k = R.randrange(2, 40), R.randrange(2, 15), R.randrange(2, 8)
    kind = n % 3
    if kind == 0: rows = [[a+i*k, a+i*k+d, 2*(a+i*k)+d] for i in range(3)]; rule = 'kolom 3 = kolom 1 + kolom 2'
    elif kind == 1: rows = [[a+i, k+i, (a+i)*(k+i)] for i in range(3)]; rule = 'kolom 3 = kolom 1 × kolom 2'
    else: rows = [[a+i*d+j*k for j in range(3)] for i in range(3)]; rule = f'ke kanan +{k}, ke bawah +{d}'
    v = rows[2][2]; t = [list(map(str, r)) for r in rows]; t[2][2] = '?'
    body = ' ; '.join(f"Baris {i+1}: {' | '.join(r)}" for i, r in enumerate(t))
    return mc(f'Lengkapi tabel berikut. {body}. Nilai ? adalah …', v, near(v, k), f'Aturannya {rule}, sehingga ? = {v}.', 'Cek hubungan antarkolom, baru antarbaris.')
def soal_cerita(n):
    t = n % 4
    if t == 0:
        v1, v2, h = R.randrange(40, 71, 5), R.randrange(45, 81, 5), R.randrange(2, 6); s = (v1+v2)*h
        return mc(f'Jarak dua kota {s} km. Dua mobil berangkat bersamaan dari masing-masing kota dan saling mendekat dengan kecepatan {v1} km/jam dan {v2} km/jam. Mereka bertemu setelah … jam.', h, near(h), f'{s} : ({v1}+{v2}) = {h}.', 'Saling mendekat: kecepatan dijumlahkan.')
    if t == 1:
        m, p = R.randrange(40, 400, 5)*1000, R.choice([10,15,20,25,30]); v = m*(100+p)//100
        return mc(f'Modal sebuah barang {rp(m)}. Agar untung {p}%, harga jualnya …', rp(v), [rp(v+d) for d in (5000, -5000, 10000, -10000)], f'{rp(m)} × {100+p}% = {rp(v)}.', 'Harga jual = modal × (1 + untung).')
    if t == 2:
        w, d, k = R.randrange(4, 16), R.randrange(6, 25), R.choice([2,3]); 
        return mc(f'{w*k} pekerja menyelesaikan proyek dalam {d} hari. Jika hanya {w} pekerja dengan kecepatan sama, waktu yang diperlukan … hari.', d*k, near(d*k, 2), f'{w*k} × {d} : {w} = {d*k}.', 'Perbandingan berbalik nilai.')
    x, y, m = R.randrange(2, 8), R.randrange(8, 14), R.randrange(4, 30); tot = (x+y)*m
    return mc(f'Perbandingan uang Adi dan Beni {x} : {y}. Jumlah uang mereka {rp(tot*1000)}. Uang Beni …', rp(y*m*1000), [rp(x*m*1000), rp((y*m+m)*1000), rp((y*m-m)*1000), rp(tot*500+1000), rp(y*m*1000+2000), rp(y*m*1000-2000)], f'Satu bagian = {rp(m*1000)}; Beni {y} bagian.', 'Cari nilai satu bagian.')
ROLE = 'analis auditor perawat arsiparis penyuluh guru bidan peneliti pustakawan surveyor penerjemah apoteker'.split()
TRAIT = 'teliti disiplin komunikatif bersertifikat terlatih jujur sigap kreatif'.split()
GROUP = ['anggota tim A','peserta diklat','relawan','anggota koperasi','panitia seleksi','pembicara','penulis','mentor']
def silog(n):
    A, B, C = R.choice(ROLE), R.choice(TRAIT), R.choice(GROUP); t = n % 3
    if t == 0: return mc(f'Semua {A} {B}. Sebagian {C} adalah {A}. Kesimpulan yang pasti benar …', f'Sebagian {C} {B}.', [f'Semua {C} {B}.', f'Semua yang {B} adalah {A}.', f'Tidak ada {C} yang {B}.', f'Sebagian {C} tidak {B}.'], f'{C} yang merupakan {A} pasti {B}.', 'Irisan menghasilkan "sebagian".')
    name = R.choice(names)
    if t == 1: return mc(f'Setiap {A} {B}. {name} tidak {B}. Kesimpulan yang pasti benar …', f'{name} bukan {A}.', [f'{name} adalah {A}.', f'{name} termasuk {C}.', f'{name} bukan bagian dari {C}.', f'Semua yang {B} adalah {A}.'], f'Semua {A} pasti {B}; karena {name} tidak {B}, ia bukan {A}.', 'Negasi akibat meniadakan sebab.')
    D = R.choice([g for g in GROUP if g != C])
    return mc(f'Semua {C} adalah {A}. Tidak ada {A} yang juga {D}. Kesimpulan yang pasti benar …', f'Tidak ada {C} yang juga {D}.', [f'Sebagian {C} adalah {D}.', f'Semua {A} adalah {C}.', f'Semua {D} adalah {C}.', f'Sebagian {D} adalah {A}.'], f'{C} berada di dalam {A} yang terpisah dari {D}.', 'Gambar diagram Venn.')
# (klaim, penguat, pelemah)
ARG = [('Jam layanan malam akan memangkas antrean siang di kantor pelayanan.','Banyak pengantre siang menyatakan hanya sempat datang siang karena layanan tutup sore.','Hampir semua pengantre siang menyatakan tidak bisa datang pada malam hari.'),
('Pelatihan mengetik akan mempercepat penyelesaian surat di dinas.','Keterlambatan surat terbukti paling banyak terjadi pada tahap pengetikan.','Keterlambatan surat hampir seluruhnya terjadi saat menunggu tanda tangan.'),
('Jalur sepeda baru akan mengurangi kemacetan di pusat kota.','Survei menunjukkan banyak pengendara jarak dekat mau bersepeda bila jalurnya aman.','Sebagian besar kendaraan di pusat kota hanya melintas dari luar kota.'),
('Pengingat lewat pesan akan menurunkan pasien yang mangkir di puskesmas.','Sebagian besar pasien mangkir mengaku lupa jadwal.','Sebagian besar pasien mangkir tidak datang karena tidak ada kendaraan.'),
('Digitalisasi arsip akan mempercepat pencarian dokumen.','Arsip digital akan diberi indeks sehingga dapat dicari dengan kata kunci.','Arsip hanya akan dipindai tanpa nama berkas atau indeks.'),
('Subsidi pupuk organik akan menaikkan panen di desa itu.','Uji di lahan desa menunjukkan tanahnya kekurangan bahan organik.','Panen rendah di desa itu disebabkan pasokan air yang tidak cukup.'),
('Menambah lampu jalan akan menurunkan pencurian kendaraan.','Sebagian besar pencurian terjadi di ruas yang gelap.','Sebagian besar pencurian terjadi siang hari di parkiran.'),
('Perpustakaan buka hari Minggu akan menaikkan jumlah pengunjung.','Banyak warga menyatakan hanya luang pada hari Minggu.','Perpustakaan lain di kota yang sama sepi setiap hari Minggu.'),
('Kantin sehat akan mengurangi izin sakit pegawai.','Sebagian besar izin sakit berkaitan dengan gangguan pencernaan akibat jajanan sekitar kantor.','Sebagian besar pegawai membawa bekal dan tidak makan di kantin.'),
('Aplikasi aduan akan mempercepat perbaikan jalan rusak.','Selama ini perbaikan tertunda karena petugas terlambat mengetahui lokasi kerusakan.','Selama ini perbaikan tertunda karena anggaran belum tersedia.')]
def argumen(n):
    claim, pro, con = ARG[(n-1) % 10]; strong = n <= 10
    right, other = (pro, con) if strong else (con, pro)
    return mc(f'"{claim}" Pernyataan yang paling {"MEMPERKUAT" if strong else "MEMPERLEMAH"} argumen tersebut adalah …', right, [other, 'Rencana itu sudah diberitakan di media setempat.', 'Sejumlah pejabat menghadiri rapat pembahasan rencana itu.', 'Pelaksanaan rencana itu memerlukan penyusunan petunjuk teknis.'], f'Pernyataan itu {"mendukung" if strong else "memutus"} hubungan sebab-akibat yang diandaikan argumen.', 'Cari asumsi penghubung antara tindakan dan hasil.')

# ---------- Tingkat kesulitan: 0 Mudah, 1 Menengah, 2 Sulit, 3 HOTS ----------
NAMA = ['Mudah', 'Menengah', 'Sulit', 'HOTS']
def angka(q, v, step, why, tip): return mc(q, v, near(v, max(step, 1)), why, tip)
def estimasi_lv(n, l):
    if l == 1: return estimasi(n)
    while True:
        a, b, c = R.randrange(2, 90)*10, R.randrange(2, 30)*10, R.choice([4,5,8,10,20,25,40,50])
        if a*b % c == 0: break
    v = a*b//c; x, y = a+R.choice([-1,1]), b+R.choice([-1,1])
    if l == 0: return angka(f'Perkirakan hasil ({x} × {y}) ÷ {c} …', v, v//3, f'({a} × {b}) ÷ {c} = {v}.', 'Bulatkan ke puluhan terdekat.')
    if l == 2: return angka(f'Taksiran paling dekat dari ({a+R.choice([-4,4])} × {b+R.choice([-3,3])}) ÷ {c},{R.randrange(1,3)} …', v, v//12, f'Bulatkan menjadi ({a} × {b}) ÷ {c} = {v}.', 'Pilihan berdekatan: perhatikan arah pembulatan.')
    p = R.choice([20,25,40,50,60,75]); w = R.randrange(3, 40)*200; u = p*w//100
    return angka(f'Taksiran dari {p-R.choice([.2,.1])}'.replace('.', ',') + f'% × {w+R.choice([-3,4])} + ({x} × {y}) ÷ {c} …', u+v, (u+v)//15, f'{p}% × {w} = {u}; ({a} × {b}) ÷ {c} = {v}; jumlahnya {u+v}.', 'Taksir tiap suku secara terpisah.')
def setara_lv(n, l):
    if l == 1: return setara(n)
    if l == 0:
        a, b = R.randrange(2, 30)*2, R.randrange(3, 60)
        return mc(f'Bentuk yang nilainya sama dengan {a} × {b} adalah …', f'{a//2} × {b*2}', [f'{a//2} × {b}', f'{a} × {b*2}', f'{a//2} × {b*2+2}', f'{a//2+1} × {b*2}'], 'Satu faktor dibagi 2, faktor lain dikali 2.', 'Bagi dua dan kali dua.')
    f, g = R.choice([(2,3),(3,4),(4,5),(2,7),(5,6)]); a, b, c = R.randrange(4, 30)*f, R.randrange(3, 25)*g, R.randrange(3, 40)
    if l == 2: return mc(f'Bentuk yang nilainya sama dengan {a} × {b} × {c} adalah …', f'{a//f} × {b//g} × {c*f*g}', [f'{a//f} × {b//g} × {c*f}', f'{a//f} × {b} × {c*g}', f'{a//f} × {b//g} × {c*f*g+f}', f'{a} × {b//g} × {c*f}'], f'Dua faktor dibagi {f} dan {g}, faktor ketiga dikali {f*g}.', 'Jaga hasil kali seluruhnya.')
    a, b = R.randrange(4, 40)*f*g, R.randrange(3, 30); x = a*b//(f*g)
    return angka(f'Jika {a} × {b} = {f*g} × n + {f*g*R.randrange(2,9)}, nilai n adalah …' if False else f'Diketahui {a} × {b} = {f*g} × n. Nilai n + {c} adalah …', x+c, f, f'n = {a} × {b} : {f*g} = {x}, lalu ditambah {c}.', 'Sederhanakan sebelum mengalikan.')
def hitung_lv(n, l):
    if l == 1: return hitung(n)
    a, b, c = R.randrange(12, 90), R.randrange(3, 10), R.randrange(11, 99)
    if l == 0: return angka(f'{a} × {b} + {c} = …', a*b+c, b, f'Perkalian dahulu: {a*b} + {c} = {a*b+c}.', 'Kali dahulu, baru tambah.')
    k = R.randrange(3, 30)*8
    if l == 2:
        v = k*3//8 + a*b - c
        return angka(f'37,5% × {k} + {a} × {b} − {c} = …', v, 8, f'{k*3//8} + {a*b} − {c} = {v}.', '37,5% = 3/8.')
    m = R.randrange(11, 40); v = (m*m - b*b)//(m-b) * 5 + k//4
    return angka(f'({m}² − {b}²) : ({m} − {b}) × 5 + 25% × {k} = …', v, 5, f'({m}+{b}) × 5 + {k//4} = {v}.', 'a² − b² = (a−b)(a+b).')
def deret_lv(n, l):
    a, d, e = R.randrange(2, 90), R.randrange(2, 15), R.randrange(2, 7)
    if l == 0: s = [a+i*d for i in range(7)]; return angka(f"{', '.join(map(str, s[:6]))}, …", s[6], d, f'Selisih tetap {d}.', 'Cek selisih.')
    if l == 1: return deret()
    if l == 2: return deret_campur(R.choice([1,2,3]))
    r = R.choice([2,3]); x = [a]; y = [d*10]
    for i in range(5): x.append(x[-1]*r+1); y.append(y[-1]+e*(i+1))
    s = [v for pair in zip(x, y) for v in pair]
    return angka(f"{', '.join(map(str, s[:8]))}, …", s[8], e, f'Dua deret berselang: suku ganjil ×{r} lalu +1; suku genap bertambah {e}, {2*e}, {3*e}.', 'Pisahkan suku ganjil dan genap.')
def tabel_lv(n, l):
    if l == 1: return tabel(n)
    k = R.randrange(2, 9)
    if l == 0: rows = [[x, y, x+y] for x, y in (R.sample(range(3, 90), 2) for _ in range(3))]; rule = 'kolom 3 = kolom 1 + kolom 2'
    elif l == 2: rows = [[x, y, x*y-k] for x, y in (R.sample(range(4, 25), 2) for _ in range(3))]; rule = f'kolom 3 = kolom 1 × kolom 2 − {k}'
    else: rows = [[x, y, x*x+y*k] for x, y in (R.sample(range(3, 19), 2) for _ in range(3))]; rule = f'kolom 3 = (kolom 1)² + {k} × kolom 2'
    v = rows[2][2]; body = ' ; '.join(f"Baris {i+1}: {r[0]} | {r[1]} | {r[2] if i < 2 or l < 0 else '?'}" for i, r in enumerate(rows))
    if l == 3: body = f'{body}. Pola memakai kuadrat kolom 1'
    return angka(f'Lengkapi tabel berikut. {body}. Nilai ? adalah …', v, k, f'Aturannya {rule}, sehingga ? = {v}.', 'Uji aturan pada baris 1 dan 2.')
def cerita_lv(n, l):
    if l == 1: return soal_cerita(n)
    v, t = R.randrange(30, 91, 5), R.randrange(2, 9)
    if l == 0: return angka(f'Sebuah mobil melaju {v} km/jam selama {t} jam. Jarak yang ditempuh … km.', v*t, v, f'{v} × {t} = {v*t} km.', 'Jarak = kecepatan × waktu.')
    if l == 2:
        w, d = R.randrange(4, 15), R.randrange(3, 9); h = R.randrange(2, 7); total = d + 2*h
        return angka(f'{2*w} pekerja direncanakan menyelesaikan proyek dalam {total} hari. Setelah {d} hari, separuh pekerja berhenti. Total waktu proyek menjadi … hari.', d+4*h, h, f'Sisa kerja {2*w}×{2*h} dikerjakan {w} orang selama {4*h} hari; total {d+4*h}.', 'Hitung sisa pekerjaan dalam orang-hari.')
    v2, lag = v + R.randrange(10, 31, 5), R.randrange(1, 3); meet = R.randrange(2, 7); jarak = v*(meet+lag) + v2*meet
    return angka(f'Jarak kota A dan B {jarak} km. Andi berangkat dari A dengan {v} km/jam. {lag} jam kemudian Budi berangkat dari B menuju A dengan {v2} km/jam. Berapa jam setelah Budi berangkat mereka bertemu?', meet, 1, f'Sisa jarak {jarak - v*lag} km dibagi {v+v2} = {meet} jam.', 'Kurangi dulu jarak yang sudah ditempuh sendirian.')
def banding_lv(n, l):
    if l == 1: return banding3()
    while True:
        x = R.randrange(10, 90)*20; p, q = R.choice([80,90,110,120]), R.choice([80,90,110,125])
        if l == 0: y, z = R.sample(range(200, 1800, 10), 2); t = f'P = {x}, Q = {y}, R = {z}.'
        elif l == 2: y = x*p//100; z = y*q//100; t = f'P = {x}. Q = {p}% dari P. R = {q}% dari Q.'
        else:
            y = x*p//100; z = (x+y)*q//200; t = f'P = {x}. Q = {p}% dari P. R = {q}% dari rata-rata P dan Q.'
        if len({x, y, z}) == 3: break
    val = dict(P=x, Q=y, R=z); right = ' > '.join(sorted('PQR', key=lambda k: -val[k]))
    return mc(f'{t} (data {n}) Urutan yang benar adalah …' if l == 0 else f'{t} Urutan yang benar adalah …', right, [' > '.join(o) for o in itertools.permutations('PQR')], f'P = {x}, Q = {y}, R = {z}.', 'Hitung semua nilai, lalu urutkan.')
def silog_lv(n, l):
    A, C = R.choice(ROLE), R.choice(GROUP); B, D = R.sample(TRAIT, 2); nm = R.choice(names)
    if l == 1: return silog(n)
    if l == 0: return mc(f'Semua {A} {B}. {nm} adalah {A}. Kesimpulan yang benar …', f'{nm} {B}.', [f'{nm} tidak {B}.', f'{nm} {D}.', f'Semua yang {B} adalah {A}.', f'{nm} bukan {A}.'], f'{nm} termasuk {A}, sehingga {B}.', 'Modus ponens.')
    if l == 2: return mc(f'Semua {A} {B}. Semua yang {B} {D}. Sebagian {C} adalah {A}. Kesimpulan yang pasti benar …', f'Sebagian {C} {D}.', [f'Semua {C} {D}.', f'Semua yang {D} adalah {A}.', f'Sebagian {C} tidak {D}.', f'Tidak ada {C} yang {B}.'], f'Irisan {C} dan {A} mewarisi sifat {B}, lalu {D}.', 'Sambungkan premis berantai.')
    return mc(f'{nm} adalah {A} atau bagian dari {C}. Jika {nm} bagian dari {C}, maka ia {B}. Jika {nm} {B}, maka ia {D}. Ternyata {nm} tidak {D}. Kesimpulan yang pasti benar …', f'{nm} adalah {A}.', [f'{nm} bagian dari {C}.', f'{nm} {B}.', f'{nm} bukan {A}.', f'{nm} {B} tetapi bukan {A}.'], f'Tidak {D} berarti tidak {B}, berarti bukan bagian dari {C}; maka {nm} {A}.', 'Telusuri dari fakta, pakai modus tollens.')
def jadwal_lv(n, l):
    size = 4 + l; p = R.sample(names, size); sol = R.sample(p, size)
    pool = []
    for a, b in itertools.permutations(p, 2):
        i, j = sol.index(a), sol.index(b)
        if i < j: pool.append((f'{a} bernomor lebih kecil daripada {b}', lambda s, a=a, b=b: s.index(a) < s.index(b)))
        if j == i+1: pool.append((f'{a} tepat sebelum {b}', lambda s, a=a, b=b: s.index(b) == s.index(a)+1))
    pool += [(f'{a} tidak di nomor {k+1}', lambda s, a=a, k=k: s[k] != a) for a in p for k in range(size) if sol[k] != a]
    R.shuffle(pool); every = list(itertools.permutations(p)); perms = every; used = []
    for c in pool:
        nxt = [s for s in perms if c[1](s)]
        if len(nxt) < len(perms): perms = nxt; used.append(c)
        if len(perms) == 1: break
    for c in used[:]:
        rest = [x for x in used if x is not c]
        if sum(all(g(s) for _, g in rest) for s in every) == 1: used = rest
    k = R.randrange(size); others = p + ['Tidak dapat ditentukan']
    return mc(f"{', '.join(p)} mengisi antrean nomor 1–{size}. Syarat: {'; '.join(t for t, _ in used)}. Siapa di nomor {k+1}?", sol[k], R.sample([o for o in others if o != sol[k]], 4), f"Susunan tunggal: {', '.join(sol)}.", 'Gabungkan syarat "tepat sebelum" menjadi blok.')

def pas(item):
    """True bila kunci adalah pilihan terdekat ke hasil eksak, dengan jarak yang jelas."""
    t = item[0].replace(' …', '').replace(' adalah', '')
    t = re.sub(r'^\D+?(?=[\d(])', '', t).replace(',', '.').replace('×', '*').replace('÷', '/').replace('%', '/100')
    d = sorted((abs(float(o) - eval(t)), i) for i, o in enumerate(item[1]))
    return d[0][1] == item[2] and d[0][0] < 0.8 * d[1][0]
def estimasi_aman(n, l):
    while True:
        item = estimasi_lv(n, l)
        if pas(item): return item

# (materi, pembuat(nomor, level), paket awal, jumlah paket)
PLAN = [('Estimasi Hasil Operasi Hitung', estimasi_aman, 51, 20), ('Perbandingan Operasi', setara_lv, 51, 20), ('Berhitung', hitung_lv, 51, 20), ('Deret Angka', deret_lv, 51, 20), ('Deret Tabel', tabel_lv, 51, 20), ('Soal Cerita', cerita_lv, 51, 20), ('Perbandingan Kuantitatif', banding_lv, 54, 20), ('Silogisme', silog_lv, 51, 12), ('Penalaran Analitis', lambda n, l: argumen(n), 54, 2), ('Penalaran Analitis', jadwal_lv, 56, 12)]
slug = {load(f'latihan/tiu/{d.name}/paket-01.json')['questions'][0]['materi']: d.name for d in (C/'latihan/tiu').iterdir()}
# teks soal yang sudah ada di bank tidak boleh terulang
for f in list(C.glob('tryout/*.json')) + list(C.glob('latihan/*/*/*.json')):
    p = int(f.stem.split('-')[-1])
    if not any(f.parent.name == slug[m] and s <= p < s+c for m, _, s, c in PLAN):
        seen.update(q['question'] for q in json.loads(f.read_text())['questions'])
total = 0
for materi, fn, start, count in PLAN:
    arg = materi == 'Penalaran Analitis' and start == 54
    s = slug[materi]; qb, ab = load(f'latihan/tiu/{s}/paket-01.json'), load(f'answers/latihan/tiu/{s}/paket-01.json')
    for k in range(count):
        p = start + k; qd, ad = copy.deepcopy(qb), copy.deepcopy(ab)
        for d in (qd, ad):
            if 'packageId' in d: d['packageId'] = d['packageId'].replace('01', str(p))
            if 'title' in d: d['title'] = f'{materi} — Paket {p}'
            for key in ('packetNumber', 'packet'):
                if key in d: d[key] = p
        lv = 1 if arg else k*4//count
        qd['difficulty'] = NAMA[lv]
        pairs = []
        for n in range(1, 11):
            num = k*10+n
            for attempt in range(500):
                item = fn(num, lv)
                if item[0] not in seen: break
            else: raise SystemExit(f'variasi habis: {materi} paket {p}')
            seen.add(item[0]); pairs.append(record(f'LM-{s}-{p}-{n:02d}', n, materi, item, NAMA[lv]))
        qd['questions'], ad['answers'] = [a for a, _ in pairs], [b for _, b in pairs]
        save(f'latihan/tiu/{s}/paket-{p}.json', qd); save(f'answers/latihan/tiu/{s}/paket-{p}.json', ad); total += 10
print('soal latihan baru:', total)
