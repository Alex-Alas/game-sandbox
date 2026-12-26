import sys,os,json,numpy as np; B=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,os.path.dirname(B))
import exr
from PIL import Image
I=json.load(open(B+'/ids.json')); hx=lambda h:np.array([int(h[i:i+2],16) for i in(1,3,5)],float)/255
W,H=640,360; Y,X=np.mgrid[0:H,0:W]
B4=(np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])+.5)/16; b4=np.tile(B4,(H//4,W//4)); dots=lambda h=H,w=W:(lambda y,x:.5+.25*(np.cos(np.pi/2*(x+y))+np.cos(np.pi/2*(x-y))))(*np.mgrid[0:h,0:w]); DT=dots()
def _t(seed,n=512,o=6,b=4):
    g=np.random.default_rng(seed); out=0; tot=0; a=.5; q=np.arange(n)/n
    for k in range(o):
        m=b*2**k; t=g.random((m,m)); x=q*m; i=x.astype(int); f=x-i; f=f*f*(3-2*f); j=(i+1)%m; r=t[:,i]*(1-f)+t[:,j]*f; out=out+a*(r[i]*(1-f)[:,None]+r[j]*f[:,None]); tot+=a; a*=.55
    out/=tot; r=out.ravel().argsort().argsort().reshape(n,n)/(n*n); return r     # ecualizado: 0..1 uniforme
TX=[_t(s) for s in range(4)]
def rui(u,v,e=1.,k=0): return TX[k][np.floor(v/e*64).astype(np.int64)%512,np.floor(u/e*64).astype(np.int64)%512]    # ~8 e por vuelta
def hsh(a,b): return np.modf(np.abs(np.sin(a*12.9898+b*78.233)*43758.5453))[0]
def carga(r):
    d=exr.read(r+'.exr'); g=lambda n,q=d:next(v for k,v in q.items() if n in k); o=dict(id=np.rint(g('Object Index')).astype(int),z=g('Depth'),n=np.dstack([g('Normal.X'),g('Normal.Y'),g('Normal.Z')]),p=np.dstack([g('Position.X'),g('Position.Y'),g('Position.Z')]),s=np.clip(g('Combined.R'),0,1.2))
    if os.path.exists(r+'_f.exr'): o['f']=np.clip(g('Combined.R',exr.read(r+'_f.exr')),0,9)
    return o
sh=lambda a,dy,dx:np.roll(np.roll(a,dy,0),dx,1); dil=lambda m:m|sh(m,1,0)|sh(m,-1,0)|sh(m,0,1)|sh(m,0,-1); isin=lambda i,*n:np.isin(i,[I[x] for x in n])
pon=lambda C,m,c:np.where(m[...,None],hx(c) if isinstance(c,str) else c,C)
def adoquin(u,v):   # piedras tipo Voronoi: distancia al borde e id
    cu,cv=np.floor(u),np.floor(v); d1=np.full(u.shape,9.); d2=d1.copy(); iid=np.zeros(u.shape)
    for a in(-1,0,1):
        for b in(-1,0,1):
            x,y=cu+a,cv+b; h1,h2=hsh(x,y),hsh(y+7.3,x+3.1); d=np.hypot(x+.18+.64*h1-u,y+.18+.64*h2-v); m=d<d1; d2=np.where(m,d1,np.minimum(d2,d)); iid=np.where(m,h1,iid); d1=np.where(m,d,d1)
    return d2-d1,iid
def cielo(R):   # R: direccion del rayo por pixel; nubes pegadas al cielo, no a la pantalla
    e=np.clip(R[...,2],.02,1); u=R[...,0]/(e+.35)*1.6; v=np.hypot(R[...,1],0)/(e+.35)*1.6; a=rui(u,v,1.6,0); b=rui(u+3,v+1,.55,1); g=(a*.72+b*.34); g=np.floor(np.clip((g-.30)*2.6,0,1)*5+b4*.85)/5; bd=np.clip(1-e*1.4,0,1)
    g=np.where(R[...,2]<.13,.8,g); C=hx('#2f4448')*(1-g[...,None])+hx('#dbe8df')*g[...,None]; return C*(.86+.14*bd[...,None])
def mundo(D,R):
    i,z,n,p=D['id'],D['z'],D['n'],D['p']; s=D['s']>.5; x,y,h=p[...,0],p[...,1],p[...,2]; C=cielo(R); F=hx('#86a29f'); nz=n[...,2]
    lados=s[...,None]; far=np.clip((z-7)/42,0,1)**.58; far=np.floor(far*9+b4*.35)/9
    # luz roja: tres escalones con trama en el paso, como mancha de tinta
    lr=D['f']; q=np.clip(lr*.62-.012,0,1)**.62; roj=np.floor(q*4+b4*.95-.35)/4; roj=np.clip(roj,0,1)
    def tinte(c,k=1.): v=c.mean(-1,keepdims=True); r=np.clip(roj*k,0,1)[...,None]; return c*(1-r)+(hx('#f0283a')*(.16+2.3*v)+hx('#2a0308'))*r
    # ladrillo
    m=isin(i,'casa','torre'); u=np.where(i==I['torre'],np.arctan2(n[...,1],n[...,0])*2.3,np.where(abs(n[...,0])>abs(n[...,1]),y,x)); fi=np.floor(h/.27); uu=u/.62+.5*(fi%2)+.07*np.sin(fi*7.3); jx=uu%1; jy=(h/.27)%1; r=hsh(np.floor(uu),fi)
    gr=(np.minimum(jx,1-jx)*.62<.032)|(np.minimum(jy,1-jy)*.27<.030); lej=z>24
    c=np.where(lados,hx('#2c454b'),hx('#0f1c25'))*(.62+.62*r[...,None])*(.80+.4*rui(u,h,1.5,2)[...,None]); alto=(jy>.70)&(jy<.92)&(r>.35)&~gr&(z<20); c=np.where((alto&s)[...,None],c*1.9+.02,c); c=np.where((alto&~s)[...,None],c*1.45,c)
    pel=rui(u+h*.3,h,2.2,3)>.80; c=np.where((pel&(z<24))[...,None],c*.55,c); c=np.where((gr&~lej)[...,None],hx('#04070c'),c); C=pon(C,m,tinte(c))
    # tejas de escama
    m=i==I['techo']; fi=np.floor(h/.24); ev=(h/.24)%1; eu=((np.where(abs(n[...,0])>abs(n[...,1]),y,x)+0*h)/.34+.5*(fi%2)); r=hsh(np.floor(eu),fi); ee=np.hypot((eu%1-.5)*2,(ev-1)*1.15); c=np.where(lados,hx('#2d4650'),hx('#101c27'))*(.6+.75*r[...,None]); c=np.where((ee>.96)[...,None]&(z<26)[...,None],hx('#04070c'),c); c=np.where((nz<-.3)[...,None],hx('#05080d'),c); C=pon(C,m,tinte(c,.8))
    # madera, piedra, hierro
    m=i==I['marco']; C=pon(C,m,tinte(np.where((s&(nz<.6))[...,None],hx('#131c24'),hx('#070b11')),.8)); 
    m=i==I['puerta']; v=rui(y*2.2+x*2.2,h*.25,.5,1); C=pon(C,m,tinte(np.where((v>.72)[...,None],hx('#07090f'),np.where(lados,hx('#3a2a33'),hx('#1a141d')))))
    m=i==I['piedra']; v=rui(x+y,h+y*.4,.9,2); c=np.where(lados,hx('#5d7a7c'),hx('#22333b'))*(.72+.5*v[...,None]); c=np.where((v<.12)[...,None],hx('#0a1118'),c); C=pon(C,m,tinte(c))
    for k,a,b in(('poste','#111a21','#06090e'),('reja','#6d8787','#2a3a40'),('cable','#05080c','#05080c'),('escombro','#3a5054','#0c141a')): C=pon(C,i==I[k],tinte(np.where(lados,hx(a),hx(b)),.9))
    m=i==I['perro']; C=pon(C,m,'#05070b'); bo=dil(~m)&m; C=pon(C,bo&(rui(X/9.,Y/9.,1,1)>.30),'#b9f2df')
    m=i==I['cartel']; C=pon(C,m,tinte(np.where((rui(x*2,h*2,1.,3)>.22)[...,None],hx('#d9d2bd'),hx('#8b8a7c')))); C=pon(C,i==I['huella'],'#b3142a')
    m=i==I['ventana']; v=rui(x*1.4+y*1.4,h*1.4,.9,2); k=np.where(y>9,0,1); C=pon(C,m,np.where((v>.62)[...,None],hx('#f4f7d6'),np.where((v>.18)[...,None],hx('#c9e3b4'),hx('#86b29c')))); hal=m
    m=i==I['farol']; C=pon(C,m,np.where((rui(x*5,h*5,1,1)>.5)[...,None],hx('#ffd9a0'),hx('#ff5a3c')))
    # vereda en damero, calle de adoquin
    m=i==I['suelo']; a=.30; fx=(x*np.cos(a)-y*np.sin(a))/1.0; fy=(x*np.sin(a)+y*np.cos(a))/1.0; ck=((np.floor(fx)+np.floor(fy))%2)>0; w=rui(x,y,1.3,2); c=np.where(ck[...,None],hx('#516a69'),hx('#121c24'))*(.62+.55*w[...,None])*np.where(s,1,.45)[...,None]; j=np.minimum(np.minimum(fx%1,1-fx%1),np.minimum(fy%1,1-fy%1))<.016; c=np.where((j&(z<16))[...,None],hx('#04070c'),c); C=pon(C,m,tinte(c))
    m=i==I['calle']; bd,iid=adoquin(x/.86,y/.70); w=rui(x,y,1.1,1); c=hx('#41595c')*(.42+.75*iid[...,None])*(.70+.45*w[...,None])*np.where(s,1,.42)[...,None]; c=np.where(((bd>.10)&(bd<.19)&s)[...,None],c*1.45,c); c=np.where((bd<.085)[...,None],hx('#04070c'),c); C=pon(C,m,tinte(c))
    wd=(z<1e3)&(i>=I['suelo'])&~isin(i,'perro'); pl=isin(i,'suelo','calle'); ff=np.where(pl,np.floor(np.clip((z-10)/38,0,1)**.7*9+b4)/9,far); ff=np.where(isin(i,'ventana','farol'),far*.45,ff); C=np.where(wd[...,None],C*(1-ff[...,None])+F*ff[...,None],C)
    C=np.where((hal&(z<30))[...,None],np.maximum(C,hx('#a9cfae')),C)
    # tinta entre volumenes: solo cerca
    zz=np.minimum(z,90); ed=np.zeros_like(m); 
    for dy,dx in((1,0),(-1,0),(0,1),(0,-1)): ed|=(zz-sh(zz,dy,dx))>.10*zz+.15
    return pon(C,ed&wd&(z<34)&~hal,C*.42)
def rayos(cam):   # direccion por pixel a partir de la matriz de camara guardada
    M=np.array(cam['m']); f=cam['lens']/36; d=np.dstack([((X+.5)/W-.5)/f,-((Y+.5)/H-.5)*H/W/f,-np.ones((H,W))]); d/=np.linalg.norm(d,axis=2,keepdims=True); return d@M.T
im8=lambda a:Image.fromarray((np.clip(a,0,1)*255).astype('u1'))
