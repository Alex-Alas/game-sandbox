from pathlib import Path
import sys,os,json,random,time; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from est import *; import guion as G
from PIL import ImageDraw,ImageFont,ImageFilter
FD=os.path.dirname(B)+'/f/node_modules/@fontsource/'; FN={k:FD+f'{d}/files/{d}-latin-400-normal.woff2' for k,d in dict(anton='anton',maq='special-elite',slab='alfa-slab-one',fat='abril-fatface',rub='rubik-mono-one',mar='permanent-marker',ult='ultra').items()}
HERO='saco sacoD forro capucha oreja hocico nariz ojo pupila diente cono conoI cinta collar placa pant bota suela puntera cordon venda guante garra correa acero broche botonS lenguaS'.split(); FOTO='boca labio dienteE lengua'.split(); BES='mano una punho cadena grillete botonM'.split()+FOTO
TT={'saco':('#1a1d30','#07080e'),'sacoD':('#07080e','#040508'),'forro':('#050609','#050609'),'capucha':('#0b0c13','#060709'),'oreja':('#14172a','#07080e'),'hocico':('#2c3148','#12141f'),'nariz':('#c3cdd6','#59637a'),'ojo':('#ffffff','#ffffff'),'pupila':('#05060a','#05060a'),'diente':('#fbfaf2','#fbfaf2'),'cono':('#fbfaf2','#c9d0cf'),'conoI':('#fbfaf2','#b7c2c3'),'cinta':('#8b9797','#6d797b'),'collar':('#e01c33','#8c0f22'),'placa':('#f6c927','#b98a12'),'pant':('#141726','#07080c'),'bota':('#0e1018','#06070a'),'suela':('#f4f3ea','#aab4b5'),'puntera':('#dfe4e0','#8b979a'),'cordon':('#e01c33','#a81226'),'venda':('#eeeade','#9ba6a7'),'guante':('#e01c33','#7a0c1d'),'garra':('#fbfaf2','#c9d0cf'),'correa':('#ec2038','#9c1024'),'acero':('#eef3f0','#7d8c90'),'broche':('#ec2038','#9c1024'),'botonS':('#eef3f0','#7d8c90'),'lenguaS':('#f04a5c','#a3142b')}
def bestia(C,D,gol):
    i,n,s=D['id'],D['n'],D['s']; bes=isin(i,*BES); m=i==I['mano']; v=np.clip(.10+.62*s+.20*np.clip(n[...,2],0,1)+.16*np.clip(-n[...,1],0,1),0,1); bo=0; e=~bes
    for k in range(5): e2=dil(e); bo=bo+(e2&~e)*(1-k/5); e=e2
    v=np.clip(v+bo*.55,0,1); a,b,c=('#fbfaf2','#c4142b','#ffffff') if gol else ('#d2de2f','#141b06','#eef59a'); C=pon(C,m,np.where((DT<v*.98+.03)[...,None],hx(a),hx(b))); C=pon(C,m&(v>.93),c); C=pon(C,bes&(i==I['punho']),np.where((DT<s*.62+.10)[...,None],hx('#8ea09c'),hx('#0b1115'))); C=pon(C,i==I['una'],np.where((s>.5)[...,None],hx('#23262b'),hx('#07080b'))); C=pon(C,isin(i,'cadena','grillete','botonM'),np.where((s>.5)[...,None],hx('#dfe6df'),hx('#4b5a5c')))
    o=dil(bes)&~bes&(D['z']>0); return pon(C,o,'#05070a'),bes
def heroe(C,D,f):
    i,n,z,s=D['id'],D['n'],D['z'],D['s']; hero=isin(i,*HERO)
    for k,(a,b) in TT.items():
        m=i==I[k]; q=DT<s*1.5+(.34 if k!='conoI' else .24) if k in('cono','conoI','venda','suela','puntera','cinta') else s>.42; C=pon(C,m,np.where(q[...,None],hx(a),hx(b)))
    di=i==I['diente']; C=pon(C,dil(di)&~di&isin(i,'cono','conoI'),'#05060a')
    for k in('nariz','lenguaS'): m=i==I[k]; C=pon(C,dil(m)&~m&hero,'#05060a')
    neg=hero&isin(i,'saco','pant','bota','capucha','hocico','oreja','sacoD','forro'); zz=np.minimum(z,50); inn=np.zeros_like(hero); jp=lambda dy,dx:((zz-sh(zz,dy,dx))<-.055)|(((n*sh(n,dy,dx)).sum(2)<.15)&(abs(zz-sh(zz,dy,dx))>.012))
    for dy,dx in((1,0),(-1,0),(0,1),(0,-1)): inn|=hero&sh(hero,dy,dx)&(((i!=sh(i,dy,dx))&(zz<=sh(zz,dy,dx)))|jp(dy,dx))
    bl=(f//4)*3.7; co=rui(X/40.+bl,Y/40.,1.,1); inn&=neg&(co>.34); out=dil(hero)&~hero; c2=rui(X/60.+bl,Y/60.,1.,2); col=np.where((rui(X/150.,Y/150.+bl,1.,3)>.55)[...,None],hx('#8df0d2'),hx('#fbfcf6')); C=pon(C,inn,np.where((co>.5)[...,None],col,hx('#66718a'))); C=pon(C,out&(c2>.13),col); return pon(C,dil(dil(hero))&~dil(hero),'#05070a'),hero
def foto(D):
    i,n,p=D['id'],D['n'],D['p']; h,w=i.shape; m=isin(i,*FOTO); s=np.clip(D['s'],0,1); L=np.array((-.62,-.58,.60)); L=L/np.linalg.norm(L); vv=D['ojo_']-p; vv/=np.linalg.norm(vv,axis=2,keepdims=True)+1e-6; H_=vv+L; H_/=np.linalg.norm(H_,axis=2,keepdims=True); nr=rui(p[...,0]*2+p[...,1],p[...,2]*2,1.,1); sp=np.clip((n*H_).sum(2)+(nr-.5)*.10,0,1); d=np.clip((n*L).sum(2),0,1)*.7+.3*s; o=np.zeros((h,w,3))
    for k,a,b,pw,ks in(('boca','#120205','#4a0a12',40,.2),('labio','#4a0711','#b8323a',60,.6),('lengua','#5c0a18','#d8505a',70,.42),('dienteE','#6b4a2a','#f0e2bd',60,.7)): q=(i==I[k])[...,None]; o=np.where(q,hx(a)*(1-d[...,None])+hx(b)*d[...,None]+(sp**pw*ks)[...,None],o)
    o=np.where((i==I['dienteE'])[...,None],o*(1-.35*(rui(p[...,0]*3,p[...,2]*3,1.,3)>.60)[...,None]*np.array((.3,.6,1))),o); return np.clip(o,0,1),m
def pmask(pts,w=W,h=H): m=Image.new('L',(w,h)); ImageDraw.Draw(m).polygon([tuple(map(float,p)) for p in pts],fill=255); return np.asarray(m)>0
def grow(m,k):
    for _ in range(k): m=dil(m)
    return m
def luna(C,ip,av,vida,sem):   # media luna que barre de arriba-izquierda hasta el punto de impacto
    c=(ip[0]-128,ip[1]-8); a0,a1=np.radians(-168),np.radians(28); a1=a0+(a1-a0)*av; n=70; A_=np.linspace(a0,a1,n); tt=np.linspace(0,1,n); g=np.sin(np.pi*tt**.60)**.8*46; R0,R1=205,150
    def f(k0,k1): return pmask([(c[0]+np.cos(a)*(R0-w*k0),c[1]+np.sin(a)*(R1-w*k0*.85)) for a,w in zip(A_,g)]+[(c[0]+np.cos(a)*(R0-w*k1),c[1]+np.sin(a)*(R1-w*k1*.85)) for a,w in zip(A_[::-1],g[::-1])])
    th=((np.arctan2((Y-c[1])/R1,(X-c[0])/R0)-a0)%(2*np.pi))/max(.01,a1-a0); er=(rui(X/80.,Y/22.,1.,2)*.45+th)>(.22+vida*1.35); m=f(-.02,1.)&er; C=pon(C,grow(m,2)&er,'#05070a'); C=pon(C,m,'#e01c33'); C=pon(C,f(.10,.56)&er,'#fbfaf2'); return pon(C,f(.64,.72)&er,'#05070a')
def estrella(C,c,r,k,sem,R_=17):   # golpe: estallido grande con rayos que cruzan la pantalla
    g=np.random.default_rng(sem); n=R_; a=np.linspace(0,2*np.pi,2*n+1)[:-1]+g.uniform(-.09,.09,2*n); rr=np.where(np.arange(2*n)%2,.30,1.)*g.uniform(.55,1.35,2*n)*r; f=lambda q:pmask([(c[0]+np.cos(x)*w*q,c[1]+np.sin(x)*w*q*.88) for x,w in zip(a,rr)])
    for _ in range(int(13)):   # astillas de luz
        x=g.uniform(0,6.283); l0=r*g.uniform(.5,1.0)*(1+k*2.2); l1=l0+r*g.uniform(.7,2.4); w=g.uniform(1.2,4.2)*(1-k); d=np.array((np.cos(x),np.sin(x)*.88)); s=np.array((-d[1],d[0])); p0,p1=np.array(c[:2])+d*l0,np.array(c[:2])+d*l1; m=pmask([p0,(p0+p1)/2+s*w,p1,(p0+p1)/2-s*w]); C=pon(C,grow(m,1),'#05070a'); C=pon(C,m,'#fbfaf2')
    for x in(g.uniform(-.35,-.1),g.uniform(.9,1.2)):   # dos rayos largos de lado a lado
        d=np.array((np.cos(x),np.sin(x))); s=np.array((-d[1],d[0])); w=max(.8,(r*.10)*(1-k)); q=np.array(c[:2]); m=pmask([q-d*700,q+s*w,q+d*700,q-s*w]); C=pon(C,grow(m,1),'#e01c33'); C=pon(C,m,'#fbfaf2')
    if k<.75: m=f(1-k*.4); C=pon(C,grow(m,3),'#05070a'); C=pon(C,grow(m,1),'#e01c33'); C=pon(C,m,'#e01c33'); C=pon(C,f((1-k)*.74),'#fbfaf2')
    return C
def gotas(C,c,t,sem,n=46,F=1.):   # gotas con balistica propia: salen rapido, caen
    g=np.random.default_rng(sem)
    for _ in range(n):
        a=g.uniform(-3.3,.2); v=g.uniform(5,26)*F; l=g.uniform(1.4,5.2); vx,vy=np.cos(a)*v*1.35,np.sin(a)*v; k=.90; tt=(1-k**t)/(1-k); x=c[0]+vx*tt; y=c[1]+vy*tt+.42*t*t*.8; dx,dy=vx*k**t,vy*k**t+.67*t
        if not(-20<x<W+20 and -20<y<H+20): continue
        q=np.hypot(dx,dy)+1e-6; d=np.array((dx,dy))/q; s=np.array((-d[1],d[0])); p=np.array((x,y)); L=l*1.2+min(16,q*1.1); m=pmask([p-d*L,p-d*L*.2+s*l*.7,p+d*l*.6+s*l*.75,p+d*l*1.3,p+d*l*.6-s*l*.75,p-d*L*.2-s*l*.7]); C=pon(C,grow(m,1),'#05070a'); C=pon(C,m,'#c4142b')
        if l>3: b=pmask([p+d*l*.6-s*l*.4+np.array(e) for e in((0,0),(1.4,0),(1.4,1.4),(0,1.4))]); C=pon(C,b,'#fbfaf2')
    return C
def polvo(C,c,t,sem,dirx=-1):   # bocanadas mordidas que se achican
    g=np.random.default_rng(sem)
    for _ in range(11):
        a=g.uniform(-.7,.1); v=g.uniform(3,11); r=g.uniform(6,16)*max(0,1-t/15)*min(1,.4+t/4); 
        if r<3.2: continue
        x=c[0]+dirx*np.cos(a)*v*(1-.86**t)/.14; y=c[1]+np.sin(a)*v*(1-.86**t)/.14; d=np.hypot(X-x,(Y-y)*1.15)+(rui(X/30.,Y/30.,1,1)-.5)*r*.8; C=pon(C,d<r+1.6,'#05070a'); C=pon(C,d<r,np.where((np.hypot(X-x+r*.3,Y-y+r*.4)<r*.75)[...,None],hx('#d8e6de'),hx('#6f8a8a')))
    return C
up=lambda a,k=3:a.repeat(k,0).repeat(k,1)
# ===== papel
def roto(n,amp,seed): g=np.random.default_rng(seed); r=np.cumsum(g.normal(0,1,n)); r=r-np.linspace(r[0],r[-1],n); r=r/(abs(r).max()+1e-6); return np.round((r*.7+g.uniform(-1,1,n)*.32)*amp).astype(int)
def papel(w,h,col,seed,amp=1.6):
    g=np.random.default_rng(seed); y,x=np.mgrid[0:h+6,0:w+6]; m=(y>=3+roto(w+6,amp,seed)[x])&(y<h+3+roto(w+6,amp,seed+1)[x])&(x>=3+roto(h+6,amp,seed+2)[y])&(x<w+3+roto(h+6,amp,seed+3)[y]); ar=rui((x+seed*13)/22.,(y+seed*7)/22.,1.,1); gx=2*ar-np.roll(ar,1,1)-np.roll(ar,1,0); c=np.ones((h+6,w+6,3))*hx(col)*(1+np.clip(gx*.8,-.20,.10))[...,None]; e=m&~(sh(m,1,0)&sh(m,-1,0)&sh(m,0,1)&sh(m,0,-1)); c=np.where(e[...,None],hx('#fffdf6') if sum(hx(col))<2.6 else hx('#cfc9bd'),c); a=np.zeros((h+6,w+6,4),np.uint8); a[...,:3]=np.clip(c,0,1)*255; a[...,3]=m*255; return Image.fromarray(a)
capa=None
def pega(im,x,y,rot=0,k=3,sombra=2,esc=1.):
    if rot: im=im.rotate(rot,Image.NEAREST,expand=True)
    if esc!=1: im=im.resize((max(1,int(im.width*esc)),max(1,int(im.height*esc))),Image.NEAREST)
    b=im.resize((im.width*k,im.height*k),Image.NEAREST); px,py=int(round(x*3-b.width/2)),int(round(y*3-b.height/2))
    def al(q,ax,ay):
        x0,y0=max(0,-ax),max(0,-ay)
        if x0<q.width and y0<q.height and ax<1920 and ay<1080: capa.alpha_composite(q.crop((x0,y0,q.width,q.height)),(max(0,ax),max(0,ay)))
    if sombra: s=Image.new('RGBA',b.size,(3,4,8,0)); s.putalpha(b.getchannel('A').point(lambda v:215 if v else 0)); al(s,px+sombra*3,py+sombra*3)
    al(b,px,py)
TIN=[('#f3f0e8','#0a0b10'),('#0a0b10','#f3f0e8'),('#d8d3c6','#15161c'),('#e01c33','#fbfaf2'),('#8df0d2','#0a0b10'),('#f3f0e8','#c4142b')]; _L={}
def letra(ch,h,seed,t=None):
    if (ch,h,seed,t) in _L: return _L[ch,h,seed,t]
    g=random.Random(seed); f0=g.choice(['anton','slab'] if h<18 else ['slab','fat','ult','rub'] if ch.isdigit() else list(FN)); f=ImageFont.truetype(FN[f0],int(h*.92)); bb=f.getbbox(ch); hh=bb[3]-bb[1]; f=ImageFont.truetype(FN[f0],max(6,int(h*.92*h*.74/max(hh,1)))); bb=f.getbbox(ch); w,hh=bb[2]-bb[0],bb[3]-bb[1]; bg,fg=t or g.choice(TIN); p=papel(w+max(4,h//5),h,bg,seed,1.1 if h>16 else .7); m=Image.new('L',p.size); d=ImageDraw.Draw(m); d.fontmode='1'; d.text(((p.width-w)//2-bb[0],(p.height-hh)//2-bb[1]),ch,font=f,fill=255); p.paste(tuple((hx(fg)*255).astype(int))+(255,),mask=m); _L[ch,h,seed,t]=p; return p
def rescate(txt,x,y,h,seed,dy=2,rot=7,sube=0,tint=None,f=None,f0=0,cad=1.,boil=0):   # cada letra cae de golpe: grande → en su lugar
    g=random.Random(seed)
    for i,ch in enumerate(txt):
        if ch==' ': x+=h*.45; continue
        L=letra(ch,int(h*g.uniform(.90,1.12)),seed*37+i,tint[i%len(tint)] if tint else None); w=L.width-6; a,b=g.uniform(-dy,dy),g.uniform(-rot,rot); e=1.; 
        if f is not None:
            t=f-(f0+i*cad)
            if t<0: x+=w-1; continue
            e={0:1.7,1:1.25,2:.92}.get(int(t),1.); 
            if boil: b+=random.Random(seed+i*7+f//4).uniform(-boil,boil)
        pega(L,x+w/2,y+a+sube*i,b,sombra=1,esc=e); x+=w-1
    return x
def _armas():
    A=exr.read(os.path.dirname(B)+'/a.exr'); ai=next(np.rint(v).astype(int) for k,v in A.items() if 'Object Index' in k); al=next(v for k,v in A.items() if 'Combined.R' in k); AI=json.load(open(os.path.dirname(B)+'/idsa.json')); AC=dict(acero=('#f0f3ee','#87959a','#4a565c'),rojo=('#ec2038','#a51127','#6a0a18'),hueso=('#f6efd9','#c2b494','#857657'),negro=('#33363f','#14151b','#0a0a0e'),vidrio=('#d6e6e2','#93a9a9','#5d7173'),liquido=('#dbe53a','#a4ad1c','#6c7410')); o=[]
    for k in range(4):
        x0=max(0,int((k*4+.1)*480/16.2)); i=ai[:,x0:x0+118]; l=np.clip(al[:,x0:x0+118]/1.05,0,1); h,w=i.shape; b=np.tile(B4,(h//4+1,w//4+1))[:h,:w]; c=np.zeros((h,w,3))
        for n,p in AC.items(): p=np.array([hx(q) for q in p]); c=np.where((i==AI[n])[...,None],p[np.clip(2.6-l*2.6+(b-.5)*.8,0,2).astype(int)],c)
        m=i>0; ln=m&((i!=sh(i,1,0))|(i!=sh(i,0,1))); c=np.where(ln[...,None],hx('#0a0b10'),c); q1=dil(m)&~m; q2=dil(q1|m)&~(q1|m); c=np.where(q1[...,None],hx('#0a0b10'),c); c=np.where(q2[...,None],hx('#ffffff'),c); o.append(Image.fromarray((np.dstack([c*(.45 if k==3 else 1),(m|q1|q2)*1.])*255).astype('u1')))
    return o
ARM=_armas()
def manchas(p,seed,n):
    a=np.array(p); g=np.random.default_rng(seed); h,w=a.shape[:2]; y,x=np.mgrid[0:h,0:w]; m=np.zeros((h,w),bool)
    if n: m=(rui((x+seed)/26.,(y+seed)/26.,1.,2)>.84)&(a[...,3]>0)
    for _ in range(n): m|=(np.hypot(x-g.integers(0,w),y-g.integers(0,h))<g.uniform(.8,3.2))&(a[...,3]>0)
    a[m,:3]=(hx('#8e0f22')*255).astype('u1'); return Image.fromarray(a)
PAP=[manchas(papel(112,27,'#f1ede3' if k!=3 else '#1b1a22',60+k*9,2.2),80+k,4 if k!=3 else 0) for k in range(4)]
CI=np.zeros((9,26,4),np.uint8); CI[...,:3]=(200,198,186); CI[...,3]=170; CI[::2,0,3]=0; CI[1::2,-1,3]=0; CI[2,:,:3]=225; CI=Image.fromarray(CI)
def fotito(a,m,borde=6): b=Image.fromarray((m*255).astype('u1')).filter(ImageFilter.MaxFilter(borde*2+1)); b=np.asarray(b.resize((b.width//3,b.height//3),Image.NEAREST).resize(b.size,Image.NEAREST))>0; o=np.zeros(m.shape+(4,)); o[...,:3]=np.where(m[...,None],a,hx('#fbfaf2')); o[...,3]=b|m; return Image.fromarray((np.clip(o,0,1)*255).astype('u1'))
def _colmillo():
    h,w=189,129; y,x=np.mgrid[0:h,0:w]; t=(y-14)/160; cx=62+26*np.clip(t,0,1)**2.2-6*np.sin(np.clip(t,0,1)*3); an=np.where(t<.42,30+9*np.cos(t/.42*3.1),39*np.clip(1-(t-.42)/.60,0,1)**.62); an=np.where((t<0)|(t>1),0,an); u=(x-cx)/np.maximum(an,1e-3); m=(abs(u)<1)&(an>2); nz=np.sqrt(np.clip(1-u*u,0,1)); d=np.clip(-.55*u+.78*nz+.1,0,1); nr=rui(x/60.,y/60.,1.,1); es=np.clip(-.42*u+.90*nz+(nr-.5)*.10,0,1)**38; r=np.clip((.44+.05*np.cos(u*3)-t)/.05,0,1)[...,None]; c=(hx('#4a3217')*(1-d[...,None])+hx('#f4e8c8')*d[...,None])*(1-r)+(hx('#4d0913')*(1-d[...,None])+hx('#d0444c')*d[...,None])*r; c=c*(.80+.35*nr[...,None])+es[...,None]*.7; return fotito(np.clip(c,0,1),m)
COLM=_colmillo()
def _rx(seed,vac):
    h,w=132,108; y,x=np.mgrid[0:h,0:w].astype(float); sg=lambda x0,y0,x1,y1,r0:(lambda t:np.exp(-(np.hypot(x-(x0+(x1-x0)*t),y-(y0+(y1-y0)*t))/(r0*(1-.40*np.sin(np.pi*t))))**4))(np.clip(((x-x0)*(x1-x0)+(y-y0)*(y1-y0))/((x1-x0)**2+(y1-y0)**2),0,1)); a=.26*np.exp(-(np.hypot((x-54)/38,(y-66)/54))**4)
    for i,(b,tp,ang) in enumerate(((36,40,-.30),(48,28,-.09),(61,28,.09),(73,40,.30))):
        q=[(46+5.2*i,96),(b,tp+34),(b+np.sin(ang)*20,tp+14),(b+np.sin(ang)*30,tp-2)]
        for (x0,y0),(x1,y1),r in zip(q,q[1:],(6,5.4,4.2)): a=np.maximum(a,(.86-.10*(i%2))*sg(x0,y0-1.5,x1,y1+2.5,r))
    for x0,y0,r in((46,100,6),(56,103,7),(64,99,6),(52,109,6)): a=np.maximum(a,.8*np.exp(-(np.hypot(x-x0,y-y0)/r)**4))
    a=np.maximum(a,.88*sg(48,115,46,140,7)); a=np.maximum(a,.82*sg(60,113,62,140,6)); a=np.asarray(Image.fromarray((a*255).astype('u1')).filter(ImageFilter.GaussianBlur(1.1)),float)/255; a=a*(.88+.2*rui(x/40.+seed,y/40.,1.,1))*(.28 if vac else 1); c=hx('#050d14')*(1-a[...,None])+hx('#cfeaf0')*a[...,None]; return Image.fromarray((np.pad(np.clip(c*np.array((.80,1,1.06)),0,1),((9,9),(9,9),(0,0)),constant_values=.93)*255).astype('u1')).convert('RGBA').rotate((-2,1.5,-1)[seed],Image.BICUBIC,expand=True)
RXS=[[_rx(i,v) for v in(False,True)] for i in range(3)]
def alto(im,x,y):
    x,y=int(x),int(y); 
    if y>=1080 or x>=1920: return
    s=Image.new('RGBA',im.size,(3,4,8,0)); s.putalpha(im.getchannel('A')); capa.alpha_composite(s,(x+6,y+6)) if y+6<1080 else 0; capa.alpha_composite(im,(x,y))
_m=carga(os.path.dirname(B)+'/v2/mac') if os.path.exists(B+'/mac.exr') else None
def marco(f):
    q=(f//4)%3; top=41+roto(W,3.2,1+q*50)+np.round(np.linspace(-3,3,W)).astype(int); bot=H-27+roto(W,3.0,2+q*50)+np.round(np.linspace(2,-3,W)).astype(int); return top,bot,q
PAL=np.array([hx(c) for c in('#0d0207','#19040c','#2c0711','#470b18','#651223')])
def _duo():
    if _m is None: v=rui(X/80.,Y/80.,1.,1)
    else: _m['ojo_']=np.array((0,-3.,1.)); v=np.asarray(im8(foto(_m)[0]).convert('L'),float)/255; v=np.clip(v/.72,0,1)
    q=np.floor(np.clip(v**.75*1.05+rui(X/120.,Y/120.,1.,2)*.16-.04,0,.99)*4+b4*.9)/4; c=PAL[np.clip((q*4).astype(int),0,4)]; return np.where((DT<.22)[...,None],c*.62,c)
DUO=_duo()
IMP={110:1.,192:1.}      # impactos
def cuadro(f,ruta):
    global capa; r=f'{ruta}/{f:03d}'; D=carga(r); K=json.loads(Path(r+'.json').read_text()); s=G.toma(f); d=max(f-f%2,G.CORTES[s]); R=rayos(K); C=mundo(D,R); f0=None
    hit=[a for a in IMP if 0<=f-a<40 and G.toma(a)==s]; t=f-hit[0] if hit else None; bo=K['boca']; ip=np.array(bo[:2]) if bo else np.array((320.,150.))
    if t is not None and t>=0: ip=ip+np.array((-10,8))
    # cuadros de impacto: el mundo entero se vuelve una sola tinta
    imp=t in(0,1,2,3) or (s==1 and f in(58,59,60,61))
    if imp:
        inv=(t in(0,1)) or f in(58,59); lum=C@np.array((.3,.59,.11)); a,b=('#c4142b','#0a0206') if inv else ('#fbfaf2','#c4142b'); c=ip if t is not None else np.array(K['cab'][:2])+(0,-20); an=np.arctan2(Y-c[1],X-c[0]); ra=np.hypot(X-c[0],Y-c[1]); ry=(np.modf(an/6.2832*44+rui(an*3+9,ra*0,1.,1)*.8+9)[0]<.42)&(ra>70+60*rui(an*5+9,ra*0+f,1.,2)); C=np.where(((lum*1.5>DT*.9)^ry)[...,None],hx(a),hx(b))
    C,bes=bestia(C,D,t is not None and t<5)
    if t is None and f in(108,109,190,191): C=luna(C,ip,(.55 if f%2==0 else .9),0,f)
    if t is not None and t<12: C=luna(C,ip,1.,max(0,(t-3)/9),hit[0])
    if s==3 and 132<=f<152: C=polvo(C,K['pie'][:2],f-132,3,-1) if f<148 else C
    if s==2 and 84<=f<101 and (f-84)//2%2==0: pass
    C,hero=heroe(C,D,d)
    if s==3 and 134<=f<150: C=polvo(C,(K['pie'][0]-20,K['pie'][1]+34),f-134,9,-1)
    if s==2 and 103<=f<115: C=polvo(C,(300,300),f-103,5,-1)
    F=up(C)
    if K['bb'] and os.path.exists(r+'_h.exr'):
        x0,x1,y0,y1=K['bb']; Dh=carga(r+'_h'); Dh['ojo_']=np.array(G.camara(f)[0]); fo,fm=foto(Dh); h_,w_=fm.shape; x1,y1=x0+w_,y0+h_; sub=F[y0:y1,x0:x1]; usa=fm&~up(grow(hero,1))[y0:y1,x0:x1]; bl=np.asarray(im8(fo).filter(ImageFilter.GaussianBlur(1)),float)/255; hue=up(isin(D['id'],*FOTO))[y0:y1,x0:x1]&~fm; sub=np.where(hue[...,None],hx('#1a0306'),sub); F[y0:y1,x0:x1]=np.where(usa[...,None],bl,sub)
    # sangre y estallido por encima de todo, a 640
    if t is not None and t<34:
        N=np.full((H,W,3),-1.); 
        if t>=1: N=gotas(N,ip,t if t>5 else 1+(t-1)*.4,hit[0],70,1.25)
        if t<11: N=estrella(N,ip,(95 if t<6 else 95-10*(t-6))*(1.15 if t in(2,3) else 1),max(0,(t-5)/6),hit[0]+(t//2))
        F=np.where((up(N)[...,:1]>=0),up(N),F)
    if s==1 and 58<=f<64: pass
    # salpicon que tapa el corte al final
    if 200<=f<212:
        k=(f-199)/8. if f<208 else 1-(f-208)/4.5; k=min(k,1.6); g=np.random.default_rng(5); m=np.zeros((H,W),bool)
        for _ in range(34): x,y,q=g.uniform(0,W),g.uniform(0,H),g.uniform(40,130); m|=np.hypot(X-x,Y-y)+(rui(X/50.,Y/50.,1,1)-.5)*q*.5<q*max(0,k*1.25-g.uniform(0,.6))
        F=np.where(up(grow(m,2))[...,None],hx('#05070a'),F); F=np.where(up(m)[...,None],np.where((up(DT)>.72)[...,None],hx('#8e0f22'),hx('#c4142b')),F)
    # ===== marco de papel e interfaz
    top,bot,q=marco(f); pt=0; Ti=max(0,1-(f/8)) if f<8 else 0; top=np.round(top-48*Ti).astype(int); bot=np.round(bot+34*Ti).astype(int); mar=(Y<top)|(Y>bot); bb=((Y>=top)&(Y<top+2+(roto(W,2,5+q)>0)))|((Y<=bot)&(Y>bot-2-(roto(W,2,6+q)>0))); so=((Y>=top)&(Y<top+7))|((Y<=bot)&(Y>bot-7)); F=np.where(up(so&~bb)[...,None],F*.45,F); F=np.where(up(mar)[...,None],up(DUO),F); F=np.where(up(bb)[...,None],hx('#f7f4ee'),F)
    capa=Image.fromarray((np.clip(F,0,1)*255).astype('u1')).convert('RGBA'); e=lambda f0,n=7:G.bk(min(1,max(0,(f-f0)/n)))
    if s>=2 and s<5:
        for k,(x,y,rot) in enumerate(((92,33,3),(240,31,-3),(388,35,2),(533,31,-4))):
            v=e(85+k*2); y=y-70*(1-v); 
            if v<=0: continue
            pega(PAP[k],x,y,rot); pega(ARM[k],x,y-1,rot+(-6 if k%2 else 5),sombra=1); pega(CI,x+(50 if k%2 else -52),y+(9 if k%2 else -8),35 if k%2 else -40,sombra=0); pega(letra(str(k+1),15,200+k,('#0a0b10','#f3f0e8') if k==0 else ('#f3f0e8','#0a0b10')),x-(47 if k%2 else -50),y+13,(5,-7,4,-6)[k],sombra=1)
        v=e(88); dy=330*(1-v); sx=(3 if t is not None and t<6 and f%2 else 0)*3; alto(COLM,690+sx,865+dy); xx=rescate('100' if f<165 else '87',277,314+dy/3,25,71,1,5,tint=[('#f3f0e8','#0a0b10')]) if v>0 else 0
        if v>0: [alto(RXS[i][i==2],int(375*3)+i*122,868+(i%2)*5+dy) for i in range(3)]
        n=0 if f<110 else 1+min(11,(f-110)//2) if f<132 else 13 if f>=136 and f<192 else 12 if f<136 else 14+min(6,(f-192)//2)
        if n: a0=110 if f<136 else 136 if f<192 else 192; b=f-a0; rescate(str(n),30,88,36,5+n%3,2,8,tint=[('#f3f0e8','#0a0b10'),('#0a0b10','#f3f0e8')],f=min(b,3) if b<3 else None); rescate('COMBO',22,118,16,23,1,7,tint=[('#0a0b10','#f3f0e8'),('#e01c33','#fbfaf2'),('#f3f0e8','#c4142b'),('#d8d3c6','#0a0b10')])
        if s==3 and f>=140: x=rescate('MORDIDA',12,214,27,9,2,8,-.8,f=f,f0=140,cad=1,boil=2); x=rescate('AÉREA',26,243,21,31,2,8,-.8,f=f,f0=148,cad=1,boil=2); rescate('+130',x+3,241,16,44,1,8,tint=[('#f6c927','#0a0b10')],f=f,f0=155,cad=0,boil=2)
    if s==5 and f>=216: rescate('SARNA',158,92,80,12,5,7,-2,f=f,f0=216,cad=2,boil=2,tint=[('#f3f0e8','#0a0b10'),('#e01c33','#fbfaf2'),('#0a0b10','#f3f0e8'),('#d2de2f','#0a0b10'),('#f3f0e8','#c4142b')])
    if s==5 and f>=228: rescate('PERRO SUELTO',236,316,22,51,1,6,0,f=f,f0=228,cad=0,boil=2)
    O=np.asarray(capa.convert('RGB'),float)/255; um=up(mar); O[...,0]=np.where(um,O[...,0],np.roll(O[...,0],1 if t is None or t>8 else 5,1)); O[...,2]=np.where(um|(t is None or t>8),O[...,2],np.roll(O[...,2],-5,1)); yv,xv=np.mgrid[0:1080,0:1920]; O*=1-.34*np.clip(np.hypot((xv-960)/1100,(yv-540)/640)-.55,0,1)[...,None]; O+=np.random.default_rng(f//2).normal(0,.012,(540,960)).repeat(2,0).repeat(2,1)[...,None]; return im8(O)
cuadro.est=None
if __name__=='__main__':
    ruta,sal=sys.argv[1:3]
    for f in [int(x) for x in sys.argv[3].split(',')]:
        t=time.time()
        cuadro(f,ruta).save(f'{sal}/{f:03d}.png'); print('C',f,round(time.time()-t,1),flush=True)
