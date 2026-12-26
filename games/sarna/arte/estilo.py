import json,numpy as np,exr
from PIL import Image
I=json.load(open('ids.json')); K=json.load(open('kp.json'))
hx=lambda h:np.array([int(h[i:i+2],16) for i in(1,3,5)],float)/255
B4=(np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])+.5)/16
def load(p):
    d=exr.read(p); g=lambda n:next(v for k,v in d.items() if n in k); return dict(id=np.rint(g('Object Index')).astype(int),z=g('Depth'),n=np.dstack([g('Normal.X'),g('Normal.Y'),g('Normal.Z')]),p=np.dstack([g('Position.X'),g('Position.Y'),g('Position.Z')]),l=np.dstack([g('Combined.R'),g('Combined.G'),g('Combined.B')]))
def fbm(w,h,cx,cy,o=4,seed=0):
    g=np.random.default_rng(seed); Y,X=np.mgrid[0:h,0:w]; X=X/w; Y=Y/h; out=0; a=.5; tot=0
    for k in range(o):
        nx,ny=int(cx*2**k),int(cy*2**k); t=g.random((ny+2,nx+2)); x=X*nx; y=Y*ny; xi=x.astype(int); yi=y.astype(int); fx=x-xi; fy=y-yi; fx=fx*fx*(3-2*fx); fy=fy*fy*(3-2*fy)
        out=out+a*((t[yi,xi]*(1-fx)+t[yi,xi+1]*fx)*(1-fy)+(t[yi+1,xi]*(1-fx)+t[yi+1,xi+1]*fx)*fy); tot+=a; a*=.5
    return out/tot
def dots(h,w,per=4): Y,X=np.mgrid[0:h,0:w]; return .5+.25*(np.cos(math_pi*2*(X+Y)/per/1.)+np.cos(math_pi*2*(X-Y)/per/1.))     # trama a 45
math_pi=np.pi
def sh(a,dy,dx): return np.roll(np.roll(a,dy,0),dx,1)
def dil(m): return m|sh(m,1,0)|sh(m,-1,0)|sh(m,0,1)|sh(m,0,-1)
def isin(i,*n): return np.isin(i,[I[x] for x in n])
HERO='saco sacoD forro capucha oreja hocico ojo diente cono conoI cinta collar placa pant bota suela puntera cordon venda guante garra correa acero broche nariz boton pupila'.split()
FOTO='boca labio dienteE lengua'.split(); BESTIA='mano una punho cadena'.split()+FOTO
def mundo(D,seed=0):
    i,z,n,p,l=(D[k] for k in('id','z','n','p','l')); H,W=i.shape; sol=l[...,0]; roja=np.clip(l[...,1]/6,0,1.6); con=l[...,2]; C=np.zeros((H,W,3)); Y,X=np.mgrid[0:H,0:W]; b4=np.tile(B4,(H//4+1,W//4+1))[:H,:W]; dt=dots(H,W)
    hero=isin(i,*HERO)&(z<6.2); bes=isin(i,*BESTIA)|((i==I['boton'])|(i==I['acero']))&(z>=6.2)
    # cielo gris de foto: nubes grandes, claro abajo para recortar siluetas
    nb=fbm(W,H,5,5,6,5); nn=fbm(W,H,9,9,5,12); g=np.clip((nb-.47)*4.2+.62+(nn-.5)*.9,0,1); g=np.floor(g*5+b4*.8)/5; sky=hx('#3b4d50')*(1-g[...,None])+hx('#d5e2da')*g[...,None]; C[:]=sky
    # barrio
    lit=(sol>.55)[...,None]; far=np.clip((z-6)/40,0,1)**.62; far=np.floor(far*8+.3)/8; fogc=hx('#8fa6a2')
    ca=i==I['casa']; u=np.where(abs(n[...,0])>abs(n[...,1]),p[...,1],p[...,0]); fila=np.floor(p[...,2]/.36); ju=((u/.82+.5*(fila%2)+.06*np.sin(fila*7.3))%1); jv=(p[...,2]/.36)%1
    br=(np.minimum(ju,1-ju)*.82<.045)|(np.minimum(jv,1-jv)*.36<.040); rnd=np.modf(np.sin(np.floor(u/.82+.5*(fila%2))*12.9+fila*78.2)*43758.5)[0]%1
    base=np.where(lit,hx('#2f474b'),hx('#0f1b22'))*(.78+.45*rnd[...,None]); base=np.where((br&(z<30))[...,None],hx('#04070b'),base); canto=(jv>.80)&(jv<.90)&~br&(rnd>.45)&(z<22); base=np.where(canto[...,None]&lit,hx('#5f8480'),base); C=np.where(ca[...,None],base,C)
    te=i==I['techo']; esc=(np.floor(p[...,2]/.30)); ev=(p[...,2]/.30)%1; eu=((p[...,0]+p[...,1]*.6)/.42+.5*(esc%2))%1; ee=np.hypot((eu-.5)*2,(ev-1.0)*1.1); C=np.where(te[...,None],np.where((ee>.98)[...,None],hx('#04070b'),np.where(lit,hx('#27393f'),hx('#101a21'))),C)
    C=np.where((i==I['marco'])[...,None],hx('#06090d'),C); ve=i==I['ventana']; C=np.where(ve[...,None],np.where((fbm(W,H,60,40,2,8)>.40)[...,None],hx('#e6f2d8'),hx('#9fbfae')),C)
    for k,c in(('poste','#05080c'),('cable','#05080c'),('reja','#0a0e13')): C=np.where((i==I[k])[...,None],hx(c),C)
    wd=ca|te|(i==I['marco'])|ve|(i==I['poste'])|(i==I['cable']); fk=np.where(ve,far*.55,far)[...,None]; fk=np.where((((i==I['cable'])|(i==I['poste']))&(z<16))[...,None],0,fk); C=np.where(wd[...,None],C*(1-fk)+fogc*fk,C)
    # piso ajedrezado, gastado, que se pierde en la niebla
    su=i==I['suelo']; a=.42; fx=(p[...,0]*np.cos(a)-p[...,1]*np.sin(a))/1.15; fy=(p[...,0]*np.sin(a)+p[...,1]*np.cos(a))/1.15; ck=((np.floor(fx)+np.floor(fy))%2)>0; jx=np.minimum(fx%1,1-fx%1); jy=np.minimum(fy%1,1-fy%1); wr=fbm(W,H,20,26,4,3)
    q=np.where(ck[...,None],hx('#46575a'),hx('#0d1318'))*np.where(sol>.3,1,.34)[...,None]*(.70+.6*wr[...,None]); q=np.where(((np.minimum(jx,jy)<.018)&(z<14))[...,None],hx('#030507'),q); fl=np.clip((z-9)/34,0,1)**.7; fl=(np.floor(fl*8+b4)/8)[...,None]; q=q*(1-fl)+fogc*fl
    ro=(fbm(W,H,9,12,4,14)-.5)*2.6+.42-np.hypot((X/W-.30)*2.6,(Y/H-.90)*4.2)*1.3; q=np.where((su&(ro>0)&(ro*2.2>b4))[...,None],hx('#8e0f22')*np.where(ck,1.12,.72)[...,None],q); C=np.where(su[...,None],q,C)
    # farol rojo: unica luz de color, por escalones
    rr=np.floor(np.clip(roja,0,1)*3+b4*.9)/3; k=(rr*.80)[...,None]*((ca|te|su)&(z<17))[...,None]; C=C*(1-k)+(np.array((.86,.07,.12))*(.20+1.5*C.mean(2,keepdims=True)))*k; C=np.where((i==I['sangre'])[...,None],hx('#ff3a34'),C)
    return C,hero,bes,dict(sol=sol,con=con,dt=dt,b4=b4,X=X,Y=Y)
def bestia(C,D,bes,E):   # color acido plano + trama de puntos cuyo tamano es la sombra
    i,n=D['id'],D['n']; m=bes&(i==I['mano']); v=np.clip(.10+.62*np.clip(E['sol']/1.05,0,1)+.20*np.clip(n[...,2],0,1)+.16*np.clip(-n[...,1],0,1),0,1); borde=0; e=~(bes)
    for k in range(5): e2=dil(e); borde=borde+(e2&~e)*(1-k/5); e=e2
    v=np.clip(v+borde*.55,0,1); C=np.where(m[...,None],np.where((E['dt']<v*.98+.03)[...,None],hx('#d2de2f'),hx('#141b06')),C); C=np.where((m&(v>.93))[...,None],hx('#eef59a'),C)
    pu=bes&(i==I['punho']); C=np.where(pu[...,None],np.where((E['dt']<E['sol']*.62+.10)[...,None],hx('#8ea09c'),hx('#0b1115')),C)
    C=np.where((bes&(i==I['una']))[...,None],np.where((E['sol']>.5)[...,None],hx('#23262b'),hx('#07080b')),C); C=np.where((bes&isin(i,'cadena','acero','boton'))[...,None],np.where((E['sol']>.5)[...,None],hx('#dfe6df'),hx('#4b5a5c')),C)
    return C
def heroe(C,D,hero,E):
    i,n,z=D['id'],D['n'],D['z']; s=E['sol']; T={'pupila':('#05060a','#05060a'),'saco':('#151827','#07080e'),'sacoD':('#07080e','#040508'),'forro':('#050609','#050609'),'capucha':('#0b0c13','#060709'),'oreja':('#12141f','#07080e'),'hocico':('#141724','#090a11'),'nariz':('#fbfaf2','#c9d0cf'),'ojo':('#ffffff','#ffffff'),'diente':('#fbfaf2','#fbfaf2'),'cono':('#fbfaf2','#c9d0cf'),'conoI':('#fbfaf2','#b7c2c3'),'cinta':('#8b9797','#6d797b'),'collar':('#e01c33','#8c0f22'),'placa':('#f6c927','#b98a12'),'pant':('#10121c','#07080c'),'bota':('#0e1018','#06070a'),'suela':('#f4f3ea','#aab4b5'),'puntera':('#dfe4e0','#8b979a'),'cordon':('#e01c33','#a81226'),'venda':('#eeeade','#9ba6a7'),'guante':('#e01c33','#7a0c1d'),'garra':('#fbfaf2','#c9d0cf'),'correa':('#ec2038','#9c1024'),'acero':('#eef3f0','#7d8c90'),'broche':('#ec2038','#9c1024'),'boton':('#eef3f0','#7d8c90')}
    for k,(a,b) in T.items():
        m=hero&(i==I[k]); t=np.clip(s/1.05,0,1)
        if k in('cono','conoI','venda','suela','puntera','cinta'): q=E['dt']<t*1.5+.34-(.0 if k!='conoI' else .10)     # blancos: sombra en trama, no en gris liso
        else: q=t>.42
        C=np.where(m[...,None],np.where(q[...,None],hx(a),hx(b)),C)
    neg=hero&isin(i,'saco','pant','bota','capucha','hocico','oreja','sacoD','forro')
    # LINEA: interior donde cambia la pieza o la profundidad; exterior alrededor de todo. Quebrada y con color que se va de blanco a menta
    W=i.shape[1]; H=i.shape[0]; zz=np.where(z>50,50,z); jump=lambda dy,dx:((zz-sh(zz,dy,dx))<-.055*1)|(((n*sh(n,dy,dx)).sum(2)<.15)&(abs(zz-sh(zz,dy,dx))>.012)); inn=np.zeros_like(hero)
    for dy,dx in((1,0),(-1,0),(0,1),(0,-1)): inn|=hero&sh(hero,dy,dx)&(((i!=sh(i,dy,dx))&(zz<=sh(zz,dy,dx)))|jump(dy,dx))
    corta=fbm(W,H,26,16,3,21); inn&=neg&(corta>.44); out=dil(hero)&~hero; c2=fbm(W,H,18,12,3,33); col=np.where((fbm(W,H,7,5,2,9)>.52)[...,None],hx('#8df0d2'),hx('#fbfcf6'))
    C=np.where(inn[...,None],np.where((corta>.50)[...,None],col,hx('#66718a')),C); C=np.where((out&(c2>.34))[...,None],col,C); o2=dil(dil(hero))&~dil(hero); C=np.where(o2[...,None],hx('#05070a'),C)
    return C
def foto(D,alto=1080):  # boca en alta: sombreado continuo, humedo. Choca con el pixel a proposito
    i,n,p=D['id'],D['n'],D['p']; H,W=i.shape; m=isin(i,*FOTO); s=np.clip(D['l'][...,0]/1.05,0,1); L=np.array((-.45,-.62,.64)); v=np.array((.62,-3.3,.42))-p; v/=np.linalg.norm(v,axis=2,keepdims=True)+1e-6; h=v+L; h/=np.linalg.norm(h,axis=2,keepdims=True); nr=fbm(W,H,160,90,3,4); sp=np.clip((n*h).sum(2)+(nr-.5)*.10,0,1); d=np.clip((n*L).sum(2),0,1)*.7+.3*s; o=np.zeros((H,W,3))
    def put(k,c0,c1,pw,ks): 
        q=(i==I[k])[...,None]; nonlocal o; o=np.where(q,hx(c0)*(1-d[...,None])+hx(c1)*d[...,None]+(sp**pw*ks)[...,None],o)
    put('boca','#120205','#4a0a12',40,.2); put('labio','#4a0711','#b8323a',60,.6); put('lengua','#5c0a18','#d8505a',70,.42); put('dienteE','#6b4a2a','#f0e2bd',60,.9)
    te=(i==I['dienteE']); o=np.where(te[...,None],o*(1-.35*(fbm(W,H,90,50,3,6)>.60)[...,None]*np.array((.3,.6,1))),o); return np.clip(o,0,1),m
def up(a,k=3): return a.repeat(k,0).repeat(k,1)
if __name__=='__main__':
    D=load('e.exr'); C,hero,bes,E=mundo(D); C=bestia(C,D,bes,E); C=heroe(C,D,hero,E); Image.fromarray((np.clip(C,0,1)*255).astype('u1')).resize((1280,720),0).save('m1.png')
