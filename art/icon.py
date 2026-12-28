import sys,os,math; sys.path.insert(0,'gh'); from vc import *
import uharfbuzz as hb,glob
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
P=[p for p in glob.glob(os.path.expanduser('~/Documents/ClaudeProjects/quran/node_modules/@fontsource-variable/kufam/files/*arabic*wght-normal.woff2'))][0]
f=TTFont(P); f.flavor=None; f=instantiateVariableFont(f,{'wght':700}); f.save('qart/k.ttf'); f=TTFont('qart/k.ttf'); F=hb.Font(hb.Face(hb.Blob.from_file_path('qart/k.ttf'))); G=f.getGlyphSet(); O=f.getGlyphOrder()
def word(t,cx,cy,w):
    b=hb.Buffer(); b.add_str(t); b.guess_segment_properties(); hb.shape(F,b); L=[(O[i.codepoint],p) for i,p in zip(b.glyph_infos,b.glyph_positions)]
    def run(k,x,y):
        d='';B=BoundsPen(G)
        for n,p in L:
            T=(k,0,0,-k,x+p.x_offset*k,y-p.y_offset*k); s=SVGPathPen(G,lambda v:f'{v:.1f}'); G[n].draw(TransformPen(s,T)); d+=s.getCommands(); G[n].draw(TransformPen(B,T)); x+=p.x_advance*k
        return d,B.bounds
    _,b1=run(1,0,0); k=w/(b1[2]-b1[0]); return run(k,cx-(b1[0]+b1[2])/2*k,cy-(b1[1]+b1[3])/2*k)[0]
# علامة نهاية الآية: وردة من ثمان بتلات، والاسم داخلها
def rose(cx,cy,R,n=8,dip=.86):
    d=''
    for i in range(n):
        a=2*math.pi*i/n-math.pi/2-math.pi/n; b=a+2*math.pi/n; m=(a+b)/2
        p=lambda t,r:(cx+r*math.cos(t),cy+r*math.sin(t)); x0,y0=p(a,R*dip); x1,y1=p(b,R*dip); c0=p(a+(m-a)*.45,R*1.09); c1=p(b-(b-m)*.45,R*1.09)
        d+=(f'M{x0:.2f} {y0:.2f} ' if i==0 else '')+f'C{c0[0]:.2f} {c0[1]:.2f} {c1[0]:.2f} {c1[1]:.2f} {x1:.2f} {y1:.2f} '
    return d+'Z'
def mark(d,cx,cy,R):
    d.path(rose(cx,cy,R),lin([(0,'#F0DBAE'),(1,'#CFA961')])); d.path(rose(cx,cy,R*.9),'#121B3D'); d.path(rose(cx,cy,R*.845),'#E2C58B'); d.path(rose(cx,cy,R*.825),'#18234F'); d.path(word('قرآن',cx,cy,R*1.16),'#F0DBAE')
d=Doc(512,512,'#121B3D'); mark(d,256,256,214); d.out('qart/icon',['qart/icon.png'],1)
d=Doc(512,512,'#121B3D'); mark(d,256,256,168); d.out('qart/mask',['qart/mask.png'],1)
d=Doc(640,360,'#121B3D'); mark(d,320,180,150); d.out('qart/banner',['qart/banner.png'],1)
