# يبني public/data/book.json من فهرس mp3quran.net وويكي بيانات. python3 -I tools/book.py <مجلد المصادر>
import json,re,sys,os,urllib.request,urllib.parse
from collections import defaultdict
Q=sys.argv[1]+'/'; J=lambda f:json.load(open(Q+f))
def norm(s):
    s=re.sub(r'[\u064b-\u065f\u0640]','',s); s=re.sub('[أإآ]','ا',s).replace('ة','ه').replace('ى','ي'); s=re.sub(r'\b(الشيخ|شيخ|القارئ|بن|د\.?)\b',' ',s); s=re.sub(r'\bعبد ال','عبدال',s); return ' '.join(s.split())
sp=J('sp.json')
if not os.path.exists(Q+'lands.json'):
    ids=sorted({x['land']['value'].split('/')[-1] for x in sp if 'land' in x}); L={}
    for i in range(0,len(ids),45):
        u='https://www.wikidata.org/w/api.php?'+urllib.parse.urlencode(dict(action='wbgetentities',ids='|'.join(ids[i:i+45]),props='labels',languages='ar',format='json'))
        for k,v in json.load(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'quran-catalog/1.0'}),timeout=30))['entities'].items(): L[k]=v.get('labels',{}).get('ar',{}).get('value','')
    json.dump(L,open(Q+'lands.json','w'),ensure_ascii=False)
L=J('lands.json'); by=defaultdict(list)
for x in sp:
    n=x.get('ar',{}).get('value')
    if n: by[norm(n)].append(x)
MOD={'المملكة العربية السعودية':'السعودية','مملكة مصر':'مصر','المملكة المصرية':'مصر','السلطنة المصرية':'مصر','الدولة العثمانية':None,'الخديوية المصرية':'مصر'}
def about(n):
    r=by.get(norm(n)) or []
    if len({x['p']['value'] for x in r})!=1: return None,None,None
    lands={MOD.get(l,l) for l in (L.get(x['land']['value'].split('/')[-1]) for x in r if 'land' in x) if l}-{None}
    g=any(x.get('g',{}).get('value','').endswith('Q6581072') for x in r); return (sorted(lands)[0] if len(lands)==1 else None),g,next((x['img']['value'] for x in r if 'img' in x),None)
R=J('reciters.json')['reciters']; T={x['folder_url']:x['id'] for x in J('ayat_timing_reads.json')}; S=J('suwar.json')['suwar']; C=json.load(open('public/data/text/counts.json'))['hafs']
hand=json.load(open('tools/people.json')) if os.path.exists('tools/people.json') else {}
ways=[]; people=[]; miss=[]
def way(name):
    kind='مجود' if 'المجود' in name else 'معلم' if 'المعلم' in name else 'مميز' if 'مميزة' in name else 'مرتل'; p=[x.strip() for x in re.split(r'\s*-\s*',re.sub(r'\s+',' ',name)) if x.strip()]
    w=p[0].replace('برواية ',''); w=re.sub(r'^قراءة يعقوب الحضرمي.*','رويس وروح عن يعقوب',w); extra=[]
    m=re.match(r'(.+?) (من طريق .+)$',w)
    if m: w=m[1]; extra.append(m[2])
    for x in p[1:]:
        if x not in('مرتل','المصحف المجود','المصحف المعلم','تلاوة مميزة'): extra.append(x)
    return w,kind,'، '.join(extra)
for a in R:
    land,g,img=about(a['name']); h=hand.get(a['name'],{}); land=h.get('land') or land; t=[]
    for m in a['moshaf']:
        w,k,note=way(m['name']); 
        if w not in ways: ways.append(w)
        has=sorted(map(int,m['surah_list'].split(','))); row=[m['id'],ways.index(w),k,m['server'],0 if len(has)==114 else has,T.get(m['server'],0)]; t.append(row+([note] if note else []))
    o={'id':a['id'],'n':re.sub('^(شيخ|القارئ) ','',a['name']).strip(),'t':t}
    if land: o['l']=land
    else: miss.append(a['name'])
    if g or h.get('woman'): o['w']=1
    people.append(o)
TOP=json.load(open('tools/order.json')); IDS={a['name']:a['id'] for a in R}; assert not [n for n in TOP if n not in IDS],[n for n in TOP if n not in IDS]; RK={IDS[n]:i for i,n in enumerate(TOP)}; people.sort(key=lambda p:(RK.get(p['id'],999),p['n'])); ID={a['name']:a['id'] for a in R}; bad=[n for n in list(hand)+[x for v in json.load(open('tools/mosques.json')).values() for x in v] if n not in ID]; assert not bad,bad
MO=[[k,[ID[n] for n in v]] for k,v in json.load(open('tools/mosques.json')).items()]
json.dump({'mosques':MO,'surahs':[[s['name'].strip(),C[i],s['makkia']] for i,s in enumerate(S)],'ways':ways,'people':people},open('public/data/book.json','w'),ensure_ascii=False,separators=(',',':'))
print('people',len(people),'land',len(people)-len(miss),'women',[p['n'] for p in people if p.get('w')]); print(ways); print(os.path.getsize('public/data/book.json')//1024,'KB'); print(sorted({p.get('l') for p in people if p.get('l')})); print('بدون بلد',len(miss))
