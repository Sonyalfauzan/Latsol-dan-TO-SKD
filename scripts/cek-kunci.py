# Jalankan dari folder proyek: python3 scripts/cek-kunci.py
import json,glob,re,collections as C
from fractions import Fraction as F
def num(s):
    s=str(s).replace('Rp','').strip()
    m=re.match(r'-?\d{1,3}(\.\d{3})+(,\d+)?|-?\d+(,\d+)?',s)
    return F(m[0].replace('.','').replace(',','.')) if m else None
N=r'(\d[\d.]*(?:,\d+)?)'
def ev(e):
    e=re.sub(r'\d[\d.]*(,\d+)?',lambda m:'F("%s")'%m[0].rstrip('.').replace('.','').replace(',','.'),e)
    e=e.replace('²','**2').replace('×','*').replace('÷','/').replace(':','/').replace('−','-').replace('–','-').replace('%','/100')
    return eval(e,{'F':F,'__builtins__':{}})
EX=r'[\d.,()²×÷:+\-−% ]+'
def deret(t):
    d=[b-a for a,b in zip(t,t[1:])];out=set()
    if len(set(d))==1: out.add(t[-1]+d[0])
    dd=[b-a for a,b in zip(d,d[1:])]
    if len(dd)>=3 and len(set(dd))==1: out.add(t[-1]+d[-1]+dd[0])
    if 0 not in t and len({b/a for a,b in zip(t,t[1:])})==1: out.add(t[-1]*t[1]/t[0])
    if len(d)>=4 and len(set(d[0::2]))==1 and len(set(d[1::2]))==1: out.add(t[-1]+d[len(d)%2])
    if len(t)>=6:
        a,b=t[len(t)%2::2],t[1-len(t)%2::2]
        x=[q-p for p,q in zip(a,a[1:])];y=[q-p for p,q in zip(b,b[1:])]
        if len(a)>=3 and len(b)>=3 and len(set(x))==1 and len(set(y))==1: out.add(a[-1]+x[0])
    return out.pop() if len(out)==1 else None
def solve(q):
    q=re.sub(r'\((?:kode |soal)?[A-Z][A-Z0-9-]{4,}\)|\((?:soal|data \d+|kode)\)','',q)
    q=re.sub(r'\s+',' ',q).strip()
    m=re.search(r'P = (%s?)(?: dan |, )Q = (%s?)\s*[.,]'%(EX,EX),q)
    if m and 'R =' not in q:
        p,r=ev(m[1]),ev(m[2]);return ('cmp',p,r)
    m=re.match(r'(?:Hasil dari|Nilai dari|Berapakah hasil dari)?\s*(%s?)\s*(?:adalah|=)\s*(?:…|\.\.\.)\s*\.?$'%EX,q)
    if m and re.search(r'[×÷+−²-]',m[1]): return ('val',ev(m[1]))
    m=re.search(r'melaju.*?%s km/jam selama %s jam.*(Jarak)'%(N,N),q)
    if m and q.count('km/jam')==1 and 'menit' not in q: return ('val',num(m[1])*num(m[2]))
    m=re.search(r'oleh %s (?:orang|pekerja) dalam %s hari\. Jika dikerjakan (?:oleh )?%s (?:orang|pekerja)'%(N,N,N),q)
    if m: return ('val',num(m[1])*num(m[2])/num(m[3]))
    m=re.search(r'Rp%s.{0,40}?disko?n(?: sebesar)? %s%%'%(N,N),q)
    if m and q.count('%')==1: return ('val',num(m[1])*(100-num(m[2]))/100)
    m=re.search(r'berbanding (\d+) ?: ?(\d+) dengan jumlah %s\. Nilai bilangan (kedua|pertama)'%N,q)
    if m: a,b=F(m[1]),F(m[2]);return ('val',num(m[3])*(b if m[4]=='kedua' else a)/(a+b))
    m=re.match(r'Estimasi terdekat dari (%s?) adalah'%EX,q)
    if m: return ('near',ev(m[1]))
    m=re.match(r'(?:Angka lanjutan dari deret )?((?:-?\d+, ){4,}-?\d+), …',q)
    if m:
        v=deret([F(x) for x in m[1].split(', ')])
        if v is not None: return ('seq',v)
def ok(s,o,i):
    if s[0]=='cmp':
        p,r=s[1],s[2];k=o[i].replace(' ','')
        true={'P>Q':p>r,'P<Q':p<r,'P=Q':p==r,'2P=Q':2*p==r}.get(k)
        return bool(true)
    if s[0]=='near':
        v=[num(x) for x in o];return abs(v[i]-s[1])==min(abs(x-s[1]) for x in v)
    return num(o[i])==s[1]
n=C.Counter();bad=[]
for f in glob.glob('content/tryout/*.json')+glob.glob('content/latihan/tiu/*/*.json'):
    a={x['id']:x for x in json.load(open(f.replace('content/','content/answers/')))['answers']}
    for x in json.load(open(f))['questions']:
        k=a[x['id']]
        if 'answerIndex' not in k or x.get('subtest','TIU')!='TIU': continue
        try:
            s=solve(x['question'])
            if not s or 'Pernyataan' in str(x['options']): continue
            good=ok(s,x['options'],k['answerIndex'])
        except Exception: n['gagal dibaca']+=1;continue
        n[s[0]]+=1
        if not good: bad.append((x['id'],s,x['question'],x['options'],k['answerIndex'],f))
print('diperiksa:',dict(n),'tidak cocok:',len(bad))
if __name__=='__main__':
    c=C.Counter()
    for b in bad:
        c[b[1][0]]+=1
        if c[b[1][0]]<=4: print(b[0],b[2][:110],b[3],'kunci',b[4],'hitung',[str(v) for v in b[1][1:]])
    print(c)
