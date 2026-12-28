"""من مرشّحي البحث (pool/videos.json) إلى public/data/clips.json. ما نكتب عن المقطع إلا اللي في عنوانه"""
import json,re,sys,collections
R=__file__.rsplit('/tools/',1)[0]+'/'; V=json.load(open(R+'pool/videos.json')); B=json.load(open(R+'public/data/book.json'))
def n(s):
    s=re.sub('[\u064b-\u065f\u0670\u0640\u200e\u200f\u06d6-\u06ed]','',s.lower()); s=re.sub('[أإآٱ]','ا',s); s=s.replace('ى','ي').replace('ة','ه').replace('ی','ي').replace('ک','ك').replace('ؤ','و').replace('ئ','ي'); s=re.sub('[٠-٩]',lambda m:str(ord(m[0])-1632),s); return ' '+re.sub(r'[^\w]+',' ',s).replace('_',' ').strip()+' '
OUT=re.compile(r'عيال ترتيل|تحدي|challenge|كرتون|رقي|نوم|للنوم|sleep|relax|مذاكر|study|الدراسه|سحر|حسد|العين والمس|علاج|راحه نفسيه|تهدئه|اعصاب|اذكار|تفسير|ترجم|translat|شرح|تعلم|تعليم|درس|دوره|الفرق بين|كيف |اغني|موال|نشيد|اناشيد|انشوده|ابتهال|تواشيح|توشيح|موسيق|music|song|دعاء|خطبه|محاضر|بودكاست|اخبار|لقاء|مقابل|برنامج|فيلم|مسلسل|karaoke|reaction|رده فعل|ردت فعل|شاهد رد|المحكم|لجنه التحكيم|معني |قصه |سبب نزول|فضل سوره|خطا|اخطاء|منع|فضيح|وفاه|جنازه|كلمه الشيخ|عزف|عود |كمان|بيانو|مقامات موسيق|جلسه طرب|اذان |الاذان|بث مباشر|\blive\b|sholawat|selawat|nasheed|ambience|rain|مطر|خلفيه سوداء|كروما|بدون حقوق|bersetzung|traduzione|traduction|traducci|terjemah|tafsir|meali|حكم |فتوي|tutorial|lesson|learn')
QURAN=re.compile(r'سوره|سورة|تلاو|قران|القران|ترتيل|تجويد|قارئ|قاري|القاري|quran|qur an|surah|surat|recit|tilawa|tilawat|qari|qoriah|qiraat|تراويح|ايات')
S=[(i+1,n(x[0]).strip()) for i,x in enumerate(B['surahs'])]; ALT={'الاسراء':['بني اسراييل'],'التوبه':['براءه'],'غافر':['المومن'],'فصلت':['حم السجده'],'الانسان':['الدهر'],'الملك':['تبارك'],'يس':['ياسين'],'طه':[],'المسد':['تبت'],'الشرح':['الانشراح'],'النبا':['عم'],'محمد':['القتال']}
EN={'al fatiha':1,'al baqarah':2,'al baqara':2,'ali imran':3,'al imran':3,'an nisa':4,'al kahf':18,'maryam':19,'yusuf':12,'yasin':36,'ya sin':36,'yaseen':36,'ar rahman':55,'arrahman':55,'rahman':55,'al waqiah':56,'al waqia':56,'al mulk':67,'qaf':50,'al qiyamah':75,'al fajr':89,'ad duha':93,'taha':20,'ibrahim':14,'al isra':17,'al hashr':59,'al ahzab':33,'an nur':24,'al furqan':25,'al muminun':23,'fussilat':41,'az zumar':39,'al anbiya':21,'al hajj':22,'an najm':53,'al insan':76}
def surahs(t,raw=''):
    o=[]
    for i,name in S:
        for a in [name,*ALT.get(name,[])]:
            if re.search(rf' (?:ل|ب|و|من)?(?:سوره|سورتي|سورتين) (?:ال )?{a} ',t) or (len(a)>3 and re.search(rf' (?:سورتي|سوره|سور) \w+(?: \w+)? و ?{a} ',t)): o.append(i); break
    if not o:
        for a,i in sorted(EN.items(),key=lambda x:-len(x[0])):
            if re.search(rf' (?:surah|surat|sura|sorat) {a} ',t): o.append(i); break
    if not o:
        for part in re.split(r'[|\-–_•،/]',raw):
            q=n(part).strip(); o+=[i for i,name in S if q==name and i not in o and len(q)>1]
    return o[:6]
SURE={'النهاوند':r'(?:ال|ب|بال|لل)?نهاوند','الرست':r'(?:ال|بال|لل)رست|(?:ب)?رست(?= )(?! )','السيكاه':r'(?:ال|بال|ب)?(?:سيكا|سيكاه)','الجهاركاه':r'(?:ال|بال|ب)?(?:جهاركا|جهاركاه|جاركاه)','البيات':r'(?:ال|بال|ب)(?:بيات|بياتي)|بياتي','النوى أثر':r'(?:ال|بال|ب)?(?:نوي اثر|نواثر|نواي اثر)'}
CALL={'الصبا':r'(?:ال)?صبا','الحجاز':r'(?:ال)?حجاز','الكرد':r'(?:ال)?كرد','العجم':r'(?:ال)?عجم','الرست':r'(?:ال)?(?:رست|راست)','النهاوند':r'(?:ال)?نهاوند','البيات':r'(?:ال)?(?:بيات|بياتي)','السيكاه':r'(?:ال)?(?:سيكا|سيكاه)','الجهاركاه':r'(?:ال)?(?:جهاركا|جهاركاه)','النوى أثر':r'(?:ال)?(?:نوي اثر|نواثر)'}
def maqam(t):
    o=[m for m,r in CALL.items() if re.search(rf' (?:ال|ب|بال|من |علي )?(?:مقام|مقامي|بمقام|بمقامي|المقام|مقامات) (?:\w+ (?:و ?|ثم |الي ))?{r} ',t)]
    if re.search('مقام',t): o+=[m for m,r in CALL.items() if m not in o and re.search(rf' (?:و ?|ثم |الي ){r} ',t)]
    o+=[m for m,r in SURE.items() if m not in o and re.search(rf' (?:{r}) ',t)]; return o
P=B['people']; strip=lambda s:re.sub(r' (شيخ|الشيخ|بن|د|دكتور) ',' ',re.sub(r' (شيخ|الشيخ|بن|د|دكتور) ',' ',n(s))).strip()
COMMON={'محمد','احمد','علي','محمود','حسن','حسين','ابراهيم','يوسف','عبدالله','خليل','صالح','سالم'}
def forms(s):
    b=strip(s); o={b}; w=b.split()
    if len(w)>=3 and not (w[0] in COMMON and w[-1] in COMMON): o.add(w[0]+' '+w[-1])
    for a,c in (('عبدال','عبد ال'),('ابو ','ابي ')): o|={x.replace(a,c) for x in list(o)}
    return o
A=[(f,p) for p in P for f in forms(p['n']) if ' ' in f]; A.sort(key=lambda x:-len(x[0])); ID={p['n']:p for p in P}
SOLO={'المنشاوي':'محمد صديق المنشاوي','الحصري':'محمود خليل الحصري','المعيقلي':'ماهر المعيقلي','السديس':'عبدالرحمن السديس','الشريم':'سعود الشريم','العفاسي':'مشاري العفاسي','رفعت':'محمد رفعت','الطبلاوي':'محمد الطبلاوي','اللحيدان':'محمد اللحيدان','القطامي':'ناصر القطامي','القزابري':'عمر القزابري','عبدالباسط':'عبدالباسط عبدالصمد','عبد الباسط':'عبدالباسط عبدالصمد','الحذيفي':'علي بن عبدالرحمن الحذيفي','بليله':'بندر بليلة','الجهني':'عبدالله عواد الجهني','نورين':'نورين محمد صديق'}; assert all(x in ID for x in SOLO.values()),[x for x in SOLO.values() if x not in ID]
LAT={'abdul basit':'عبدالباسط عبدالصمد','abdulbasit':'عبدالباسط عبدالصمد','minshawi':'محمد صديق المنشاوي','muaiqly':'ماهر المعيقلي','sudais':'عبدالرحمن السديس','shuraim':'سعود الشريم','alafasy':'مشاري العفاسي','islam sobhi':'إسلام صبحي','yasser al dosari':'ياسر الدوسري','raad mohammad':'رعد محمد الكردي','noreen':'نورين محمد صديق'}
OTHER=re.compile(r' (محمود (?:صديق )?المنشاوي|صديق المنشاوي الاب|محمود عبدالباسط|ياسر عبدالباسط|ياسر عبد الباسط|طارق عبد الباسط|طارق عبدالباسط) ')
# من يقلّد قارئًا ما نحسبه عليه، ولقب معه اسم أول ثاني هو شخص ثاني
IMIT=re.compile(r' (?:ب|في|ال)?(?:تقليد|محاكاه|محاكاة|حاكي|يحاكي|تحاكي|يقلد|تقلد|مقلد|قلد|يشبه|شبيه|تشبه|(?:علي طريقه|باسلوب|بنبره|بطريقه|خليفه) (?:الشيخ|القاري|المنشاوي|الحصري)) ')
FIRST={strip(x['n']).split()[0] for x in P}|{'عمر','ابراهيم','صالح','سعد','خالد','احمد','محمد','محمود','علي','حسن','حسين','يوسف','مصطفي','عبدالله','عبدالعزيز','عبدالرحمن','فهد','سلطان','طارق','ياسر','هاني','ايمن'}
def alone(u,f,p):
    m=re.search(rf'((?: \w+){{0,3}}) (?:ال)?{f} ',u); w=m[1].split() if m else []; return not w or w[-1] not in FIRST or strip(p['n']).split()[0] in w
def person(t):
    if OTHER.search(t) or IMIT.search(t) or more(t): return None
    u=re.sub(r' (الشيخ|شيخ|القاري|بن|د|دكتور) ',' ',re.sub(r' (الشيخ|شيخ|القاري|بن|د|دكتور) ',' ',t)); hit=[]
    for f,p in A:
        if f' {f} ' in u and p not in hit: hit.append(p)
    if not hit: hit=[ID[x] for x in dict.fromkeys(v for k,v in SOLO.items() if alone(u,k[2:] if k.startswith('ال') else k,ID[v]) and re.search(rf' (?:و)?(?:ال|لل|بال){k[2:]} ' if k.startswith('ال') else rf' (?:ل|و)?{k} ',u))]
    if not hit: hit=[ID[v] for k,v in LAT.items() if f' {k} ' in u.replace(' al ',' al ')]
    return hit[0] if len(hit)==1 else None
# مشاهير ما لهم مصحف كامل في الفهرس: الاسم والبلد
MORE=[('الشحات محمد أنور','مصر',0,'الشحات محمد انور|الشحات انور'),('أنور الشحات أنور','مصر',0,'انور الشحات'),('محمود الشحات أنور','مصر',0,'محمود الشحات'),('راغب مصطفى غلوش','مصر',0,'غلوش'),('كامل يوسف البهتيمي','مصر',0,'البهتيمي'),('عبدالفتاح الشعشاعي','مصر',0,'الشعشاعي'),('محمد عمران','مصر',0,'محمد عمران'),('السيد متولي','مصر',0,'السيد متولي|سيد متولي'),('طه الفشني','مصر',0,'طه الفشني'),('محمود صديق المنشاوي','مصر',0,'محمود (?:صديق )?المنشاوي'),('علي محمود','مصر',0,'الشيخ علي محمود'),('ياسر محمود عبدالخالق الشرقاوي','مصر',0,'ياسر الشرقاوي'),('منة الله رمضان','مصر',1,'منه الله رمضان|mennatallah ?ramadan'),('القارئة عفاف',None,1,'القاريه عفاف|afaf'),('مي محمد',None,1,'القاريه مي محمد|mai mohamed'),('ماريا أولفا','إندونيسيا',1,'maria ulfa?h|ماريا اولف[اه]'),('سمية الديب','تركيا',1,'سميه (?:علي )?الديب|sumeyye e?deb'),('شريفة خاصف','ماليزيا',1,'sharifah khasif|شريفه خاصف'),('يونس شاهمرادي','إيران',0,'شاه ?مرادي|shahmoradi'),('كريم منصوري','إيران',0,'كريم منصوري|karim mansouri'),('حامد شاكرنجاد','إيران',0,'شاكر ?نجاد|shakernejad'),('رافع العامري','العراق',0,'رافع العامري'),('ميثم التمار','العراق',0,'ميثم التمار'),('معمر الزعل','إندونيسيا',0,'muammar za'),('إبراهيم بكير',None,0,'ابراهيم بكير')]
def more(t): return next((m for m in MORE if re.search(rf' (?:{m[3]})',t)),None)
LAND={'مصري':'مصر','سعودي':'السعودية','عراقي':'العراق','مغربي':'المغرب','سوداني':'السودان','يمني':'اليمن','سوري':'سوريا','جزايري':'الجزائر','تونسي':'تونس','ليبي':'ليبيا','كويتي':'الكويت','اردني':'الأردن','فلسطيني':'فلسطين','لبناني':'لبنان','اماراتي':'الإمارات','قطري':'قطر','بحريني':'البحرين','عماني':'عُمان','اندونيسي':'إندونيسيا','ماليزي':'ماليزيا','تركي':'تركيا','ايراني':'إيران','باكستاني':'باكستان','افغاني':'أفغانستان','هندي':'الهند','بنغالي':'بنغلاديش','صومالي':'الصومال','موريتاني':'موريتانيا','سنغالي':'السنغال','نيجيري':'نيجيريا','كردي':None}
CITY={'indonesia':'إندونيسيا','اندونيسيا':'إندونيسيا','malaysia':'ماليزيا','ماليزيا':'ماليزيا','iran':'إيران','ايران':'إيران','pakistan':'باكستان','باكستان':'باكستان','تركيا':'تركيا','turkey':'تركيا','bangladesh':'بنغلاديش','بنغلاديش':'بنغلاديش','المغرب':'المغرب','السودان':'السودان','الجزاير':'الجزائر','العراق':'العراق','اليمن':'اليمن'}
def land(t,p):
    if p and p.get('l'): return p['l']
    for k,v in LAND.items():
        if v and re.search(rf' (?:القاري|القاريه|قاري|قاريه|الشيخ|الشيخه|متسابق|المتسابق|المتسابقه|الطفل|الطفله|الشاب|حافظ|الحافظ)(?: \w+)?(?: \w+)?(?: \w+)? (?:ال)?{k}(?:ه)? ',t): return v
    for k,v in CITY.items():
        if re.search(rf' (?:من|qari|qoriah|qariah|from|القاري|قاري|قاريه)(?: \w+)? {k} ',t): return v
WOMAN=re.compile(r' (?:القاريه|قاريه|قاريات|الشيخه|المتسابقه|متسابقه|الطفله|طفله|فتاه|الفتاه|بنت|بنات|امراه|نسايي|نسايه|الحافظه|الدكتوره|الاستاذه|المقريه|qoriah|qariah|qaria|female|girl|woman|women) ')
MOS=[('المسجد الحرام',r'الحرم المكي|المسجد الحرام|مكه المكرمه|masjid al haram|makkah|الحرم الشريف'),('المسجد النبوي',r'المسجد النبوي|الحرم النبوي|الحرم المدني|المدينه المنوره|masjid nabawi|madinah'),('المسجد الأقصى',r'المسجد الاقصي|الاقصي المبارك|al aqsa'),('مسجد قباء',r'قباء'),('مسجد الحسن الثاني',r'الحسن الثاني'),('الجامع الأزهر',r'الجامع الازهر|جامع الازهر'),('مسجد الحسين',r'مسجد الحسين|المسجد الحسيني'),('مسجد السيدة زينب',r'مسجد السيده زينب|السيده زينب'),('المسجد الأموي',r'المسجد الاموي|الجامع الاموي'),('جامع الشيخ زايد',r'(?:جامع|مسجد) الشيخ زايد'),('آيا صوفيا',r'ايا صوفيا|hagia sophia|ayasofya'),('مسجد الاستقلال',r'istiqlal|مسجد الاستقلال')]
known=[m[0] for m in B['mosques']]; MOS=[(next((k for k in known if n(k)==n(a)),a),r) for a,r in MOS]
COMP=[('جائزة دبي الدولية للقرآن الكريم',r'جايزه دبي|dubai (?:international )?(?:holy )?quran'),('مسابقة الملك عبدالعزيز الدولية',r'(?:مسابقه|جايزه) الملك عبد ?العزيز'),('مسابقة الملك سلمان',r'(?:مسابقه|جايزه) الملك سلمان'),('عطر الكلام',r'عطر الكلام|otr elkalam|otr alkalam'),('مسابقة كتارا لتلاوة القرآن',r'كتارا|katara'),('مسابقة ماليزيا الدولية للقرآن',r'مسابقه ماليزيا|mthqa|tilawah al quran|musabaqah|(?:malaysia|kuala lumpur).*(?:competition|quran)'),('مسابقة بورسعيد الدولية',r'مسابقه بورسعيد|بورسعيد الدوليه'),('مسابقة الجزائر الدولية',r'مسابقه الجزاير|جايزه الجزاير'),('مسابقة مصر العالمية',r'مسابقه مصر|المسابقه العالميه'),('مسابقة تركيا الدولية',r'مسابقه تركيا|مسابقه اسطنبول'),('مسابقة إيران الدولية',r'مسابقه ايران'),('مسابقة الكويت الدولية',r'(?:مسابقه|جايزه) الكويت'),('مسابقة تونس الدولية',r'مسابقه تونس'),('مسابقات أخرى',r'مسابق(?:ه|ات) (?:\w+ )*(?:القران|قران|دوليه|الدوليه|العالميه)|quran (?:recitation )?competition')]
RARE=re.compile(r'نادر|نوادر|تسجيل قديم|من الاربعينات|من الخمسينات|من الستينات|من السبعينات|\b19[2-8]\d\b|لاول مره تنشر|الاربعينيات|الخمسينيات|الستينيات|السبعينيات')
out=[];why=collections.Counter()
for i,x in V.items():
    t=n(x['t']); s=x['s'] or 0
    if OUT.search(t): why['مستبعد']+=1; continue
    if not 25<=s<=5400: why['المدة']+=1; continue
    su=surahs(t,x['t']); p=person(t); q=maqam(t); mr=None if p or IMIT.search(t) else more(t); w=bool(p and p.get('w') or mr and mr[2]) or bool(WOMAN.search(re.sub(' al qaria?h? ',' ',t) if 'القارعه' in t or 'al qari' in t else t)) and not p and not (mr and not mr[2]); mo=next((a for a,r in MOS if re.search(r,t)),None); co=next((a for a,r in COMP if re.search(r,t)),None); ra=bool(RARE.search(t)); tw='تراويح' in t or 'taraweeh' in t
    if not (QURAN.search(t) or su): why['ما هو تلاوة']+=1; continue
    if not (su or p or mr or q or w or mo or co): why['بدون تصنيف']+=1; continue
    if (x['v'] or 0)<(80 if q or w or mo or co else 3000): why['مشاهدات قليلة']+=1; continue
    o={'id':i,'t':x['t'][:140],'s':s,'v':x['v'] or 0,'c':x['c'].strip()[:50]}
    if p: o['who']=p['id']; o['name']=p['n']
    if mr: o['name']=mr[0]
    if su: o['surah']=su
    if q and len(q)<=4: o['maqam']=q
    l=(mr and mr[1]) or land(t,p)
    if l: o['land']=l
    if w: o['woman']=1
    if mo: o['mosque']=mo
    if co: o['comp']=co
    if ra: o['rare']=1
    if tw and mo in ('المسجد الحرام','المسجد النبوي'):
        y=re.search(r'\b(1[34]\d\d)\b',t); o['tar']=y[1] if y else '؟'
    out.append(o)
# نفس العنوان من قناتين: يبقى الأكثر مشاهدة
out.sort(key=lambda o:-o['v']); seen=set(); keep=[]
for o in out:
    k=(n(o['t']),)
    if k in seen: why['مكرر']+=1; continue
    seen.add(k); keep.append(o)
dead=set(json.load(open(R+'pool/dead.json'))) if '--all' not in sys.argv and __import__('os').path.exists(R+'pool/dead.json') else set(); keep=[o for o in keep if o['id'] not in dead]
json.dump(keep,open(R+'public/data/clips.json','w'),ensure_ascii=False,separators=(',',':'))
C=lambda f:collections.Counter(y for o in keep for y in (f(o) or [])); print(len(V),'->',len(keep),dict(why)); print('مقامات',{m:(k,len({s for o in keep if m in o.get('maqam',[]) for s in o.get('surah',[])})) for m,k in C(lambda o:o.get('maqam')).items()}); print('سور',len(C(lambda o:o.get('surah')))); print('نساء',sum('woman' in o for o in keep),'نوادر',sum('rare' in o for o in keep),'تراويح',sum('tar' in o for o in keep)); print(C(lambda o:[o['mosque']] if 'mosque' in o else [])); print(C(lambda o:[o['comp']] if 'comp' in o else [])); print(C(lambda o:[o['land']] if 'land' in o else []).most_common(20))
