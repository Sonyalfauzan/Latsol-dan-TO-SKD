# Jalankan dari folder proyek: python3 scripts/audit-mutu.py
import json,glob,re,collections as C
W=[]
S=C.defaultdict(C.Counter); sk=C.defaultdict(C.Counter); ex=C.defaultdict(C.Counter)
for f in glob.glob('content/tryout/*.json')+glob.glob('content/latihan/*/*/*.json'):
    q=json.load(open(f)); a=json.load(open(f.replace('content/','content/answers/')))
    a=a.get('answers',a)
    if isinstance(a,list): a={x.get('id') or x.get('questionId'):x for x in a}
    for x in q['questions']:
        k=a.get(x['id']); g=('TO' if 'tryout' in f else 'LAT')+'-'+(x.get('subtest') or f.split('/')[2].upper())
        if not k: S[g]['nokey']+=1; continue
        S[g]['n']+=1
        o=[t if isinstance(t,str) else json.dumps(t) for t in x['options']]
        L=[len(t) for t in o]
        sc=k.get('scores')
        if sc: i=sc.index(5) if isinstance(sc,list) else 'ABCDE'.index(max(sc,key=sc.get))
        else:
            c=k.get('answerIndex',k.get('correct',k.get('answer',k.get('key',k.get('correctAnswer')))))
            i=c if isinstance(c,int) else 'ABCDE'.index(c)
        if L[i]==max(L): S[g]['key_longest']+=1
        if L[i]>1.3*sorted(L)[-2] or (L[i]==max(L) and L[i]-sorted(L)[-2]>25): S[g]['key_obviously_longest']+=1
        if L[i]-sorted(L)[-2]>25: W.append((x['id'],L[i]-sorted(L)[-2]))
        sk[g][re.sub(r'\d+','#',x['question'])]+=1
        e=json.dumps({kk:v for kk,v in k.items() if kk not in('id','questionId','scores','correct','answer','answerIndex','answerLetter')},ensure_ascii=False)
        for s in re.split(r'(?<=[.!?])\s+|",\s*"',e):
            if len(s)>40: ex[g][s[:110]]+=1
for g in sorted(S): print(g, 'kunci=opsi terpanjang: %d%%'%(100*S[g]['key_longest']/S[g]['n']))
W.sort(key=lambda t:-t[1])
open('docs/soal-perlu-ditulis-ulang.csv','w').write('id,selisih_karakter\n'+''.join(f'{i},{d}\n' for i,d in W))
print(len(W),'soal ditandai')
