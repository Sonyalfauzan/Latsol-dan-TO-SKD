"""Ganti soal analogi verbal (di luar kisi-kisi 674/2026) dengan penalaran induktif."""
import pathlib, json
exec(pathlib.Path('scripts/generate-tiu-2026.py').read_text().split('# Latihan: paket 51-53')[0])
R.seed(80)
def proporsi():
    apa, sifat = R.choice([('berkas permohonan','lengkap'),('bibit cabai','tumbuh'),('pengunjung','memakai layanan daring'),('paket kiriman','tiba tepat waktu'),('pegawai','memakai transportasi umum'),('lampu hasil produksi','lolos uji')])
    n = R.choice([20,40,50,80]); pct = R.choice([60,70,80,90]) if n != 50 else R.choice([60,70,84,90]); k = n*pct//100; N = n*R.randrange(6,40)
    v = N*k//n
    return mc(f'Dari sampel acak {n} {apa}, sebanyak {k} {sifat}. Jika sampel mewakili seluruh {N} {apa}, perkiraan jumlah yang {sifat} adalah …', v, near(v, max(N//20, 3)), f'Proporsi sampel {k}/{n} diterapkan ke {N}: {v}.', 'Generalisasi proporsi sampel ke populasi.')
n_total = 0
C = pathlib.Path('content')
for qf in sorted(C.glob('latihan/tiu/penalaran-induktif/*.json')):
    af = pathlib.Path(str(qf).replace('content/', 'content/answers/'))
    qd, ad = json.loads(qf.read_text()), json.loads(af.read_text())
    ans = {a['id']: i for i, a in enumerate(ad['answers'])}; changed = False
    for i, q in enumerate(qd['questions']):
        if 'Analogi' not in q.get('topic', ''): continue
        item = induktif_tren() if n_total % 2 else proporsi()
        new_q, new_a = record(q['id'] + '-R', q.get('number', i+1), 'Penalaran Induktif', item, q['difficulty'])
        ad['answers'][ans[q['id']]] = new_a; qd['questions'][i] = new_q; changed = True; n_total += 1
    if changed:
        for p, d in ((qf, qd), (af, ad)): p.write_text(json.dumps(d, ensure_ascii=False, indent=2) + '\n')
print('diganti', n_total)
