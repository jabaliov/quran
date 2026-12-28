import json,subprocess,random,math,os
C='/Applications/VectorCraft.app/Contents/MacOS/vectorcraft-cli'
class Doc:
    def __init__(s,w,h,bg='#0B1B26'): s.w,s.h=w,h; s.s=[]; s.cmd('file.new',width=w,height=h,units='Pixels'); s.cmd('paint.setStroke',none=True); s.rect(0,0,w,h,bg)
    def cmd(s,i,**p): s.s.append({'command':i,'params':p}); return len(s.s)-1
    def paint(s,n,fill,op=None,blur=None,stroke=None,sw=1,blend=None):
        r=f'${n}.id'
        if fill is None: s.cmd('paint.setFill',none=True,ids=[r],objectOnly=True)
        elif isinstance(fill,str): s.cmd('paint.setFill',color=fill,ids=[r],objectOnly=True)
        else: s.cmd('paint.setFill',gradient=fill,ids=[r],objectOnly=True)
        if stroke: s.cmd('paint.setStroke',color=stroke,ids=[r],objectOnly=True); s.cmd('stroke.set',weight=sw,ids=[r])
        if op is not None or blend: s.cmd('object.setProps',ids=[r],**({'opacity':op} if op is not None else {}),**({'blend':blend} if blend else {}))
        if blur: s.cmd('effect.apply',effect='blur.gaussian',params={'radius':blur},ids=[r])
        return n
    def rect(s,x,y,w,h,f,r=0,**k): return s.paint(s.cmd('shape.rectangle',x=x,y=y,width=w,height=h,**({'radius':r} if r else {})),f,**k)
    def oval(s,cx,cy,rx,ry,f,**k): return s.paint(s.cmd('shape.ellipse',x=cx-rx,y=cy-ry,width=2*rx,height=2*ry),f,**k)
    def path(s,d,f,**k): return s.paint(s.cmd('path.create',d=d),f,**k)
    def text(s,x,y,t,size,color='#EDF5F8',font='IBM Plex Sans Arabic',style='Regular',justify='right'): return s.cmd('text.create',x=x,y=y,text=t,size=size,font=font,style=style,color=color,justify=justify)
    def img(s,p,x,y,w,h): return s.cmd('file.place',path=os.path.abspath(p),link=False,rect=[x,y,w,h])
    def clip(s,ids): return s.cmd('object.clippingMask.make',ids=[f'${i}.id' if isinstance(i,int) else i for i in ids])
    def out(s,name,exports,scale=1,save=True):
        if save: s.cmd('document.save',path=os.path.abspath(name+'.vectorcraft'))
        json.dump(s.s,open(name+'.json','w'),ensure_ascii=False)
        a=[C,'run','--commands',name+'.json']
        for e in exports: a+=['--export',e]
        r=subprocess.run(a+['--scale',str(scale)],capture_output=True,text=True)
        bad=[l for l in (r.stdout+r.stderr).splitlines() if 'error' in l.lower() or 'warning' in l.lower()]
        print(name,r.returncode,bad[:4])
def lin(stops,a=-90): return {'kind':'linear','angle':a,'stops':[{'offset':o,'color':c,**({'opacity':p[0]} if p else {})} for o,c,*p in stops]}
def rad(stops): return {'kind':'radial','stops':[{'offset':o,'color':c,**({'opacity':p[0]} if p else {})} for o,c,*p in stops]}
