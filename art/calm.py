import sys,os,random,math; sys.path.insert(0,'gh'); from vc import *
W,H=1920,1080
def curve(p):
    d=f'M{p[0][0]:.1f} {p[0][1]:.1f}'
    for i in range(len(p)-1):
        a,b=p[i],p[i+1]; z=p[max(0,i-1)]; n=p[min(len(p)-1,i+2)]
        d+=f' C{a[0]+(b[0]-z[0])/6:.1f} {a[1]+(b[1]-z[1])/6:.1f} {b[0]-(n[0]-a[0])/6:.1f} {b[1]-(n[1]-a[1])/6:.1f} {b[0]:.1f} {b[1]:.1f}'
    return d
def hill(d,y,amp,step,fill,seed,**k):
    r=random.Random(seed); p=[(-60,y)]; x=-60
    while x<W+60: x+=step*r.uniform(.7,1.3); p.append((x,y+r.uniform(-amp,amp)))
    d.path(curve(p)+f' L{W+80} {H+20} L-80 {H+20} Z',fill,**k)
def stars(d,n,ymax,seed):
    r=random.Random(seed)
    for _ in range(n):
        s=r.choice([.8,1,1.2,1.7]); d.oval(r.uniform(0,W),r.uniform(0,ymax)*r.uniform(.4,1),s,s,'#F6EBD2',op=r.uniform(25,85))
def moon(d,x,y,r,sky):
    d.oval(x,y,r*7,r*7,rad([(0,'#F2DFB4',.26),(.35,'#F2DFB4',.07),(1,'#F2DFB4',0)])); d.oval(x,y,r,r,'#F5E8C8')
def full(d,stops,a=-90): d.rect(0,0,W,H,lin(stops,a))
def minaret(d,x,base,h,w,c):
    t=base-h
    d.rect(x-w/2,t+h*.34,w,h*.66,c); d.rect(x-w*.8,t+h*.33,w*1.6,h*.022,c); d.rect(x-w*.36,t+h*.16,w*.72,h*.18,c); d.rect(x-w*.58,t+h*.155,w*1.16,h*.016,c); d.rect(x-w*.22,t+h*.08,w*.44,h*.08,c)
    d.path(f'M{x-w*.26} {t+h*.085} C{x-w*.3} {t+h*.05} {x-w*.05} {t+h*.04} {x} {t} C{x+w*.05} {t+h*.04} {x+w*.3} {t+h*.05} {x+w*.26} {t+h*.085} Z',c)
def dome(d,x,base,r,c): d.path(f'M{x-r} {base} C{x-r*1.12} {base-r*.75} {x-r*.35} {base-r*1.05} {x} {base-r*1.42} C{x+r*.35} {base-r*1.05} {x+r*1.12} {base-r*.75} {x+r} {base} Z',c)
def save(d,n): d.out(f'qart/{n}',[f'qart/{n}.png'],1)
which=sys.argv[1:]
if '1' in which: # كثبان وقت الغروب
    d=Doc(W,H); full(d,[(0,'#1A2350'),(.45,'#6B4A6B'),(.72,'#D08A5C'),(1,'#F0C27F')]); d.oval(1320,640,620,620,rad([(0,'#FFE3A6',.6),(.5,'#FFC77A',.18),(1,'#FFC77A',0)])); d.oval(1320,640,56,56,'#FFF0CC')
    for y,a,s,c1,c2,k in [(690,26,420,'#A9654E','#8A4E48',3),(770,40,520,'#8A4A42','#5C3040',5),(880,54,640,'#5A2E3B','#331D33',8),(1000,44,760,'#2F1A30','#150E20',11)]: hill(d,y,a,s,lin([(0,c1),(1,c2)]),k)
    save(d,1)
if '2' in which: # سماء ونجوم فوق الجبال
    d=Doc(W,H); full(d,[(0,'#050A1E'),(.6,'#13235A'),(1,'#33508A')]); stars(d,190,800,4); moon(d,480,250,46,'')
    for y,a,s,c1,c2,k in [(760,70,190,'#24407A','#1A2F60',2),(860,80,240,'#152650','#0F1B3C',6),(980,50,320,'#0A1229','#050917',9)]: hill(d,y,a,s,lin([(0,c1),(1,c2)]),k)
    save(d,2)
if '3' in which: # بحر تحت القمر
    d=Doc(W,H); full(d,[(0,'#071021'),(.56,'#1D4460'),(1,'#1D4460')]); stars(d,90,480,7); moon(d,960,300,58,''); d.rect(0,610,W,470,lin([(0,'#1B4A62'),(.3,'#0E2B40'),(1,'#050F1B')]))
    r=random.Random(5)
    for i in range(150):
        t=r.random()**1.5; y=614+t*450; w=(14+t*120)*r.uniform(.5,1.3); x=960+r.gauss(0,18+t*120); d.oval(x,y,w,1+t*2.6,'#F4E3B8',op=r.uniform(12,60)*(1-t*.55))
    for i in range(70):
        t=r.random(); y=620+t*450; d.oval(r.uniform(0,W),y,30+t*170,.8+t*1.4,'#7FB6C9',op=r.uniform(5,16))
    save(d,3)
if '4' in which: # الكعبة ليلًا
    d=Doc(W,H); full(d,[(0,'#060A1C'),(.6,'#18235A'),(1,'#4A4470')]); stars(d,120,560,12); d.oval(960,760,760,760,rad([(0,'#F0CF8A',.5),(.5,'#E2B567',.15),(1,'#E2B567',0)]))
    for x,h in [(170,560),(330,500),(1590,500),(1750,560)]: minaret(d,x,800,h,38,'#0D1230')
    d.rect(0,730,W,120,'#0D1230')
    for i in range(33):
        x=i*60; d.path(f'M{x+12} 850 L{x+12} 792 C{x+12} 768 {x+30} 762 {x+30} 754 C{x+30} 762 {x+48} 768 {x+48} 792 L{x+48} 850 Z','#E9C27A',op=62)
    d.rect(0,848,W,240,lin([(0,'#D9BC8C'),(.35,'#8A7A82'),(1,'#1D1D3C')]))
    d.oval(960,872,360,26,'#0A0D20',op=40)
    d.path('M1150 520 L880 500 L880 880 L1150 862 Z','#0B0B10'); d.path('M880 500 L750 524 L750 858 L880 880 Z','#17161C')
    d.path('M1150 597 L880 583 L880 625 L1150 636 Z','#D8AE55'); d.path('M880 583 L750 600 L750 638 L880 625 Z','#B58C3C')
    d.path('M916 694 L974 697 L974 812 L916 815 Z','#D8AE55'); d.path('M923 702 L967 704 L967 805 L923 807 Z','#B9913F'); save(d,4)
if '5' in which: # مسجد وقت الفجر
    d=Doc(W,H); full(d,[(0,'#16264F'),(.5,'#4F6A91'),(.8,'#D9A98A'),(1,'#F2D3A6')]); d.oval(960,900,900,900,rad([(0,'#FFE7BE',.65),(.5,'#FFD29A',.18),(1,'#FFD29A',0)])); stars(d,30,260,3)
    c='#3A4468'
    for x,h in [(420,430),(1500,430)]: minaret(d,x,960,h+80,28,c)
    c='#1B2446'; minaret(d,640,930,640,40,c); minaret(d,1280,930,640,40,c); d.rect(560,790,800,300,c); dome(d,960,795,190,c); dome(d,750,800,80,c); dome(d,1170,800,80,c); d.rect(957,488,6,46,c)
    for x in (700,790,880,1040,1130,1220): d.path(f'M{x-20} 950 L{x-20} 878 C{x-20} 852 {x} 848 {x} 836 C{x} 848 {x+20} 852 {x+20} 878 L{x+20} 950 Z','#F4CF8E',op=80)
    d.path('M926 950 L926 860 C926 822 960 816 960 796 C960 816 994 822 994 860 L994 950 Z','#F8DCA4'); hill(d,950,12,500,'#0E1530',21); save(d,5)
if '6' in which: # جبال خضراء وضباب
    d=Doc(W,H); full(d,[(0,'#8FB3B5'),(.55,'#DDE0C8'),(1,'#F1E6C8')]); d.oval(600,430,640,640,rad([(0,'#FFF6D8',.8),(.4,'#FFF0C4',.25),(1,'#FFF0C4',0)]))
    for i,(y,a,s,c) in enumerate([(520,60,260,'#A5C0B4'),(620,66,300,'#7FA598'),(730,70,340,'#57857A'),(850,70,380,'#33625A'),(980,50,460,'#173F3B')]):
        hill(d,y,a,s,lin([(0,c),(1,'#DDE0C8' if i<3 else '#0D2A29')]),30+i)
    save(d,6)
