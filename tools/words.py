"""فهرس البحث بكلمة من آية: public/data/words.json من الرسم الإملائي في pool/src/hafs.json (quran-ws/quran-text). للبحث فقط وما ينعرض كمصحف"""
import json,re
R=__file__.rsplit('/tools/',1)[0]+'/'; d=json.load(open(R+'pool/src/hafs.json')); r=d['rasm_imlai']
f=lambda s:' '.join(re.sub('[^\u0621-\u063a\u0641-\u064a ]','',re.sub('[\u064b-\u065f\u0670\u0640]','',s).replace('ٱ','ا').replace('أ','ا').replace('إ','ا').replace('آ','ا').replace('ة','ه').replace('ى','ي')).split())
w=[' '.join(x) if isinstance(x,list) else (x or '') for x in r]; st=d['ayah_starts']+[len(w)]
json.dump([[f(' '.join(w[st[s['first_ayah']+i]:st[s['first_ayah']+i+1]])) for i in range(s['ayah_count'])] for s in d['surahs']],open(R+'public/data/words.json','w'),ensure_ascii=False,separators=(',',':'))
