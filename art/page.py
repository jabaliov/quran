# صور صفحة التعريف، كلها بـ VectorCraft
import sys,os,re,glob; sys.path[:0]=['gh','qart']; from vc import *
import uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
Q=os.path.expanduser('~/Documents/ClaudeProjects/quran/'); N=Q+'node_modules/@fontsource'
def ttf(src,out,w=None):
    if not os.path.exists(out):
        f=TTFont(src); f.flavor=None
        if w: f=instantiateVariableFont(f,{'wght':w})
        f.save(out)
    return out
one=lambda p:glob.glob(p)[0]
FILES={'K':ttf(one(N+'-variable/kufam/files/kufam-arabic-wght-normal.woff2'),'qart/ka.ttf',650),'Kl':ttf(one(N+'-variable/kufam/files/kufam-latin-wght-normal.woff2'),'qart/kl.ttf',650),'A':ttf(one(N+'/almarai/files/almarai-arabic-400-normal.woff2'),'qart/aa.ttf'),'H':Q+'public/fonts/UthmanicHafs-v-3.0.ttf'}
L={}
def font(k):
    if k not in L: f=TTFont(FILES[k]); L[k]=(hb.Font(hb.Face(hb.Blob.from_file_path(FILES[k]))),f.getGlyphSet(),f.getGlyphOrder(),f['head'].unitsPerEm)
    return L[k]
def shape(t,size,k):
    x=0; parts=[]; seq=[(t,0)] if k=='H' else [(m[0],bool(re.match('[A-Za-z0-9]',m[0]))) for m in re.finditer(r'[A-Za-z0-9][A-Za-z0-9 .]*[A-Za-z0-9]|[A-Za-z0-9]|[^A-Za-z0-9]+',t)][::-1]
    for s,ltr in seq:
        F,G,O,u=font('Kl' if ltr else k); b=hb.Buffer(); b.add_str(s); b.guess_segment_properties(); b.direction='ltr' if ltr else 'rtl'
        if not ltr: b.script='Arab'
        hb.shape(F,b); z=size/u*(.92 if ltr and k=='A' else 1)
        for i,p in zip(b.glyph_infos,b.glyph_positions):
            assert i.codepoint,(s,k); parts.append((G[O[i.codepoint]],G,(z,0,0,-z,x+p.x_offset*z,-p.y_offset*z))); x+=p.x_advance*z
    return parts,x
def txt(d,x,y,t,size,c='#F3ECDC',k='A',a='r'):
    parts,w=shape(t,size,k); dx=x-w if a=='r' else x-w/2 if a=='c' else x; o=''
    for g,G,(p,q,r,s,e,f) in parts:
        n=SVGPathPen(G,lambda v:f'{v:.2f}'); g.draw(TransformPen(n,(p,q,r,s,e+dx,f+y))); o+=n.getCommands()
    d.path(o,c); return w
def tv(d,x,y,w,shot):
    h=w*9/16; b=w*.009; d.rect(x-b,y-b,w+2*b,h+2.4*b,'#04060F',r=b*1.2); d.img(shot,x,y,w,h)
    d.path(f'M{x+w*.3} {y+h+b*1.4} L{x+w*.27} {y+h+w*.045} L{x+w*.285} {y+h+w*.045} L{x+w*.325} {y+h+b*1.4} Z','#04060F'); d.path(f'M{x+w*.7} {y+h+b*1.4} L{x+w*.73} {y+h+w*.045} L{x+w*.715} {y+h+w*.045} L{x+w*.675} {y+h+b*1.4} Z','#04060F')
def phone(d,x,y,w,shot):
    h=w*2280/1080; b=w*.035; d.rect(x-b,y-b,w+2*b,h+2*b,'#04060F',r=w*.13); i=d.img(shot,x,y,w,h); m=d.rect(x,y,w,h,'#FFFFFF',r=w*.1); d.clip([f'${i}.ids.0',m])
INK='#121B3D'; GOLD='#E2C58B'; SOFT='#B3BBD6'; S='qart/s_'
d=Doc(1600,800,INK); d.oval(500,430,620,620,rad([(0,'#3A4A92',.55),(1,'#3A4A92',0)])); tv(d,70,190,800,S+'read.png'); phone(d,800,330,190,S+'phone.png')
txt(d,1530,225,'وَرَتِّلِ ٱلۡقُرۡءَانَ',112,GOLD,'H'); txt(d,1530,425,'تَرۡتِيلًا',112,GOLD,'H'); txt(d,1530,560,'247 قارئًا، و15 رواية',46,'#F3ECDC','K'); txt(d,1530,630,'على الشاشة والجوال والتابلت والكمبيوتر',30,SOFT); d.out('qart/hero',['qart/hero.png'],1)
d=Doc(1600,760,'#0B1129'); txt(d,1530,170,'اختر السورة،',72,GOLD,'K'); txt(d,1530,270,'وبدّل القارئ',72,GOLD,'K'); txt(d,1530,370,'بضغطة وحدة تسمع',32); txt(d,1530,420,'السورة نفسها بصوت ثاني',32); txt(d,1530,490,'والآية تنوّر وقت تلاوتها',32,SOFT); tv(d,70,110,920,S+'surah.png'); d.out('qart/next',['qart/next.png'],1)
d=Doc(1600,760,'#05070F'); txt(d,1530,190,'شاشتك هادئة',72,GOLD,'K'); txt(d,1530,290,'والتلاوة شغالة',72,GOLD,'K'); txt(d,1530,395,'صور هادئة، أو صور من جوالك،',32); txt(d,1530,445,'أو شاشة سوداء تمامًا',32); txt(d,1530,515,'وما تنطفي ما دام الصوت شغال',32,SOFT); tv(d,70,110,920,'qart/s_pics.png'); d.out('qart/quiet',['qart/quiet.png'],1)
d=Doc(1600,560,INK); txt(d,800,120,'على شاشتك بثلاث خطوات',60,GOLD,'K','c')
for x,n,a,b in [(1300,'1','نزّل تطبيق','Downloader'),(800,'2','اكتب فيه الرقم','5316095'),(300,'3','اضغط','Install')]:
    d.rect(x-215,190,430,290,'#1F2B58',r=14); txt(d,x,255,n,34,SOFT,'K','c'); txt(d,x,325,a,34,'#F3ECDC','A','c'); txt(d,x,415,b,70 if n=='2' else 50,GOLD,'K','c')
d.out('qart/install',['qart/install.png'],1)
