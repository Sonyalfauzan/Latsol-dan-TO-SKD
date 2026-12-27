"""Kunci soal estimasi harus pilihan yang paling dekat dengan hasil eksak."""
import json, re, glob
n = bad = 0
for qf in glob.glob('content/latihan/tiu/estimasi-operasi-hitung/paket-*.json'):
    a = {x['id']: x for x in json.load(open(qf.replace('content/', 'content/answers/')))['answers']}
    for q in json.load(open(qf))['questions']:
        if not q['id'].startswith('LM-'): continue
        t = q['question'].replace(' …', '').replace(' adalah', '')
        t = re.sub(r'^\D+?(?=[\d(])', '', t).replace(',', '.').replace('×', '*').replace('÷', '/').replace('%', '/100')
        true = eval(t.strip()); o = [float(x) for x in q['options']]; n += 1
        bad += min(range(5), key=lambda i: abs(o[i] - true)) != a[q['id']]['answerIndex']
print('estimasi dicek', n, 'kunci tidak terdekat', bad)
raise SystemExit(bad > 0)
