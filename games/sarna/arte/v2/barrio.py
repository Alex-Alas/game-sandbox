import sys,os; sys.path.insert(0,os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import geo; from geo import *
NOMBRES='saco sacoD forro capucha oreja hocico nariz ojo pupila diente cono conoI cinta collar placa pant bota suela puntera cordon venda guante garra correa acero broche botonS hueso mano una boca labio dienteE lengua punho botonM cadena grillete suelo calle casa torre techo ventana marco puerta piedra poste cable reja farol cartel huella escombro perro lenguaS'.split()
I={n:i+1 for i,n in enumerate(NOMBRES)}
A={}      # acumulador: una malla por material
def am(k,v,f,smooth=False,**_):
    a=A.setdefault((k,smooth),([],[])); n=len(a[0]); a[0].extend(tuple(map(float,x)) for x in v); a[1].extend(tuple(i+n for i in q) for q in f)
def vuelca():
    for (k,s),(v,f) in A.items():
        o=mesh(k,v,f,s); o.visible_shadow=k not in('farol','cable')
    A.clear()
def tubo(k,P,r,seg=8,ns=0,fr=(0,-1,.01)):
    P=cr(P,ns) if ns else np.array([np.array(p,float) for p in P]); n=len(P); R=np.interp(np.linspace(0,1,n),np.linspace(0,1,len(r)),r) if hasattr(r,'__len__') else [r]*n; T=np.gradient(P,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]+1e-9; v=[]; f0=np.array(fr,float)
    for i in range(n):
        f0=f0-T[i]*f0.dot(T[i]); f0/=np.linalg.norm(f0)+1e-9; s=np.cross(T[i],f0); v+=[P[i]+(s*math.cos(a)+f0*math.sin(a))*R[i] for a in np.linspace(0,math.tau,seg+1)[:-1]]
    am(k,v,[(i*seg+j,i*seg+(j+1)%seg,(i+1)*seg+(j+1)%seg,(i+1)*seg+j) for i in range(n-1) for j in range(seg)]+[tuple(range(seg)),tuple((n-1)*seg+j for j in range(seg))])
def placa(k,S,pts,o0,o1):   # poligono (a,z) pegado a una fachada torcida S(a,z,o)
    m=len(pts); am(k,[S(a,z,o0) for a,z in pts]+[S(a,z,o1) for a,z in pts],[tuple(range(m)),tuple(range(m,2*m))]+[(i,(i+1)%m,m+(i+1)%m,m+i) for i in range(m)])
rec=lambda a0,z0,a1,z1:[(a0,z0),(a1,z0),(a1,z1),(a0,z1)]
def contorno(a,z,w,h,est):
    if est=='red': return [(a+math.cos(t)*w/2,z+math.sin(t)*w/2) for t in np.linspace(0,math.tau,15)[:-1]]
    if est=='arco': return [(a-w/2,z-h/2),(a+w/2,z-h/2)]+[(a+math.cos(t)*w/2,z+h/2-w/2+math.sin(t)*w/2) for t in np.linspace(0,math.pi,9)]
    return [(a-w*.5,z-h/2),(a+w*.5,z-h/2),(a+w*.40,z+h/2),(a-w*.44,z+h/2*1.06)]
def ventana(S,a,z,w,h,est,r):
    if est=='red': h=w
    c=contorno(a,z,w,h,est); placa('marco',S,[(a+(x-a)*1.34,z+(y-z)*(1.34 if est=='red' else 1.20)) for x,y in c],-.05,.11); placa('ventana',S,c,.10,.115); g=.045
    placa('marco',S,rec(a-g,z-h/2,a+g,z+h/2),.11,.16); placa('marco',S,rec(a-w/2,z+h*.02-g,a+w/2,z+h*.02+g),.11,.16)
    if est!='red':
        if h>1.6: placa('marco',S,rec(a-w/2,z+h*.27-g,a+w/2,z+h*.27+g),.11,.16)
        placa('piedra',S,rec(a-w*.74,z-h/2-.20,a+w*.74,z-h/2-.05),-.05,.30)
        if r.random()<.45: s=r.choice((-1,1)); placa('puerta',S,[(a+s*w*.62,z-h/2),(a+s*w*1.12,z-h/2-.10),(a+s*w*1.08,z+h/2-.05),(a+s*w*.62,z+h/2)],.02,.12)
def puerta(S,a,w=1.15,h=2.5,piso=.36):
    arc=lambda k,b:[(a-w/2*k,piso-b),(a+w/2*k,piso-b)]+[(a+math.cos(t)*w/2*k,piso+h-w/2+math.sin(t)*w/2*k) for t in np.linspace(0,math.pi,11)]
    placa('marco',S,arc(1.42,.0),-.05,.16); n=9
    for i in range(n):   # dovelas de piedra alrededor del arco
        t0,t1=math.pi*(i+.10)/n,math.pi*(i+.90)/n; R0,R1=w/2*1.18,w/2*(1.62 if i==n//2 else 1.48); placa('piedra',S,[(a+math.cos(t)*R,piso+h-w/2+math.sin(t)*R) for t,R in((t0,R0),(t0,R1),(t1,R1),(t1,R0))],.10,.27)
    b=piso+h-w/2-.05
    for i in range(4): x0=a-w/2+w*i/4; placa('puerta',S,rec(x0+.015,piso,x0+w/4-.015,b-.06),.14,.19)
    for zz in(.45,1.35): placa('marco',S,rec(a-w/2,piso+zz,a+w*.28,piso+zz+.09),.18,.215)
    placa('ventana',S,[(a+math.cos(t)*w*.42,b+.04+math.sin(t)*w*.42) for t in np.linspace(0,math.pi,9)],.14,.17)
    for t in(.9,1.57,2.24): placa('marco',S,[(a-.02,b+.04),(a+.02,b+.04),(a+.02+math.cos(t)*w*.44,b+.04+math.sin(t)*w*.44),(a-.02+math.cos(t)*w*.44,b+.04+math.sin(t)*w*.44)],.16,.20)
    for i in range(3): e=.75-.22*i; placa('piedra',S,rec(a-w*.62-.12*(2-i),0,a+w*.62+.12*(2-i),piso*(i+1)/3),.0,e)
    placa('farol',S,rec(a+w*.33,piso+1.05,a+w*.40,piso+1.15),.18,.25)
def jaula(o,w,h,d,rot,r,perro=False):
    R=Matrix.Rotation(rot,3,'Z')@Matrix.Rotation(r.uniform(-.05,.05),3,'Y'); q=lambda x,y,z:V(o)+R@V((x,y,z))
    for z in(0,h): 
        for a,b in(((-w/2,-d/2),(w/2,-d/2)),((w/2,-d/2),(w/2,d/2)),((w/2,d/2),(-w/2,d/2)),((-w/2,d/2),(-w/2,-d/2))): tubo('poste',[q(*a,z),q(*b,z)],.035,6)
    n=max(4,int(w/.16))
    for i in range(n+1):
        x=-w/2+w*i/n; bend=.07*r.uniform(-1,1)*(r.random()<.3)
        for y in(-d/2,d/2): tubo('reja',[q(x,y,0),q(x+bend,y-abs(bend)*(1 if y<0 else -1),h/2),q(x,y,h)],.016,5)
    am('poste',[q(sx*w/2,sy*d/2,zz) for zz in(-.03,.03) for sx,sy in((-1,-1),(1,-1),(1,1),(-1,1))],[(0,1,2,3),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)])
    if perro:   # vecino: bulto negro que solo se lee por el contorno
        c=q(r.uniform(-.1,.1)*w,0,0); u=min(w,h)
        for pts,rr in(([(0,.05,0),(0,.04,.30),(.02,0,.52)],[.24,.25,.12]),([(0,0,.46),(0,-.05,.60),(0,-.16,.62),(0,-.26,.57)],[.10,.15,.12,.06]),([(-.09,-.02,.66),(-.13,.0,.86)],[.06,.01]),([(.09,-.02,.66),(.17,-.02,.78),(.22,-.05,.70)],[.06,.05,.01])): tubo('perro',[c+R@(V(p)*u*1.05) for p in pts],[x*u for x in rr],10,7)
def rizo(p,s,k=1.):   # farol de hierro en espiral; p=pie, s=lado hacia el que cuelga
    p=V(p); Q=lambda x,z,y=0:p+V((x*s,y,z))*k
    tubo('poste',[Q(0,0),Q(.0,.28)],[.24,.13],8); tubo('poste',[Q(0,.2),Q(.05,1.3),Q(-.12,2.5),Q(.05,3.35)],[.09,.065,.06,.055],8,24)
    sp=[Q(.05+.62-.62*math.cos(t)*(1-t/11),3.35+.62*math.sin(t)*(1-t/11)) for t in np.linspace(0,3.3,16)]; tubo('poste',sp,[.055,.05,.045],8); 
    ri=[Q(.52-.36*math.cos(t)*(1-t/8.4),3.30+.36*math.sin(t)*(1-t/8.4)) for t in np.linspace(0,7.6,30)]; tubo('poste',ri,[.045,.018],7)
    c=sp[-1]; L=lambda x,z:c+V((x*s,0,z))*k; tubo('poste',[c,L(.02,-.24)],.018,5); tubo('poste',[L(.02,-.22),L(.02,-.30),L(.02,-.46)],[.03,.10,.27],6); tubo('farol',[L(.02,-.46),L(.02,-.98)],[.20,.145],6); tubo('poste',[L(.02,-.98),L(.02,-1.05),L(.02,-1.14)],[.17,.15,.03],6)
    for i in range(6): a=math.tau*i/6+.0; d=lambda r,z:L(.02+math.cos(a)*r,z)+V((0,math.sin(a)*r,0))*k; tubo('poste',[d(.205,-.45),d(.15,-1.0)],.017,4)
    return L(.02,-.7)
class Caja:   # edificio cuadrado: panzon, chueco, con fachada al lente y a la calle
    def __init__(s,x,y,w,d,h,lean=(0,0),panza=.08,bend=0,seed=0): s.p=(x,y,w,d,h); s.l=lean; s.pz=panza; s.b=bend; s.r=random.Random(seed); s.c=1
    def D(s,x,y,z):
        X,Y,w,d,h=s.p; t=z/h; k=1+s.pz*math.sin(max(0,t)*math.pi*1.0)+.05*t; return V((X+x*k+s.l[0]*z+s.b*math.sin(t*math.pi),Y+y*k+s.l[1]*z,z))
    def F(s,cara): 
        X,Y,w,d,h=s.p; return {'fr':lambda a,z,o:s.D(a,-d/2-o,z),'de':lambda a,z,o:s.D(w/2+o,a,z),'iz':lambda a,z,o:s.D(-w/2-o,a,z)}[cara]
    def cuerpo(s,techo=.5,alero=.5):
        X,Y,w,d,h=s.p; n=14; q=[(-w/2,-d/2),(w/2,-d/2),(w/2,d/2),(-w/2,d/2)]; ring=lambda z,o:[s.D(x+(o if x>0 else -o),y+(o if y>0 else -o),z) for x,y in q]
        am('casa',[p for i in range(n+1) for p in ring(h*i/n,0)],[(4*i+j,4*i+(j+1)%4,4*i+4+(j+1)%4,4*i+4+j) for i in range(n) for j in range(4)])
        def aro(k,z0,z1,o): am(k,ring(z0,o)+ring(z1,o),[(0,1,2,3),(4,5,6,7)]+[(j,(j+1)%4,4+(j+1)%4,4+j) for j in range(4)])
        aro('piedra',0,.42,.12); [aro('marco',z,z+.16,.14) for z in np.arange(3.5,h-1,3.4)]; aro('marco',h-.22,h+.02,.26)
        for sx,sy in((-1,-1),(1,-1),(1,1),(-1,1)):
            for i in range(int(h/.75)): z=.42+i*.75; b=.30 if i%2 else .20; am('piedra',[s.D(sx*(w/2+.05)-sx*(b if u else 0),sy*(d/2+.05)-sy*(b if v_ else 0),z+zz) for zz in(0,.55) for u,v_ in((0,0),(1,0),(1,1),(0,1))],[(0,1,2,3),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)])
        e=ring(h,alero); H=h*techo; m=[V(p) for p in ring(h,-min(w,d)*.24)]; c=[p+V((s.l[0]*3,0,H*.42)) for p in m]; tip=s.D(0,0,h)+V((s.l[0]*9+.35*s.r.choice((-1,1)),0,H)); am('techo',e+c+[tip],[(0,1,2,3)]+[(j,(j+1)%4,4+(j+1)%4,4+j) for j in range(4)]+[(4+j,4+(j+1)%4,8) for j in range(4)]); tubo('poste',[tip-V((0,0,.2)),tip+V((.1,0,.7)),tip+V((.32,0,1.0)),tip+V((.42,0,.8))],[.05,.03,.02,.01],6,8)
        if s.r.random()<.8: cx=s.r.choice((-1,1))*w*.30; b=s.D(cx,-d*.1,h); tubo('casa',[b,b+V((.10,0,H*.55)),b+V((-.06,0,H*.62+.5))],[.34,.30,.36],4); tubo('piedra',[b+V((-.06,0,H*.62+.5)),b+V((-.06,0,H*.62+.72))],.44,4)
    def ventanas(s,cara,a0,a1,paso=1.75,z0=4.6,quita=()):
        X,Y,w,d,h=s.p; S=s.F(cara); r=s.r; n=max(1,int((a1-a0)/paso)); f=0; z=z0
        while z<h-1.2:
            for i in range(n):
                if r.random()<.20: continue
                a=a0+(i+.5)*(a1-a0)/n+r.uniform(-.14,.14); e=r.choice(('rect','rect','arco','red')); ventana(S,a,z+r.uniform(-.15,.15),r.uniform(.72,.92),r.uniform(1.45,2.0),e,r)
            z+=r.uniform(2.7,3.1)
class Torre:   # torreon redondo con aleros
    def __init__(s,x,y,R,h,lean=0,bend=0,seed=0): s.p=(x,y,R,h); s.l=lean; s.b=bend; s.r=random.Random(seed)
    def rad(s,z): x,y,R,h=s.p; t=z/h; return R*(1.10-.20*math.sin(t*math.pi*.85)+.22*max(0,t-.72)/.28)
    def S(s,a,z,o): x,y,R,h=s.p; t=a/R-math.pi/2; q=s.rad(z)+o; return V((x+s.l*z+s.b*math.sin(z/h*math.pi)+math.cos(t)*q,y+math.sin(t)*q,z))
    def cuerpo(s,techo=.6,ven=True):
        x,y,R,h=s.p; n=16; g=20; L=math.tau*R
        def lat(k,Z,sm=False): am(k,[s.S(L*j/g,z,o) for z,o in Z for j in range(g)],[(i*g+j,i*g+(j+1)%g,(i+1)*g+(j+1)%g,(i+1)*g+j) for i in range(len(Z)-1) for j in range(g)]+[tuple((len(Z)-1)*g+j for j in range(g))],sm)
        lat('torre',[(h*i/n,0) for i in range(n+1)],True); 
        for z in(0.,h*.36,h*.70): lat('piedra' if z==0 else 'marco',[(z,0),(z,.16),(z+.26,.16),(z+.26,0)])
        lat('techo',[(h-.15,0),(h-.25,R*.42),(h+.05,R*.36),(h+h*techo*.30,-R*.30),(h+h*techo*.62,-R*.68),(h+h*techo,-s.rad(h+h*techo)*.985)])
        for i in range(12): a=L*i/12; placa('marco',s.S,[(a-.10,h-.75),(a+.10,h-.75),(a+.12,h-.2),(a-.12,h-.2)],0,R*.26)
        if ven:
            z=2.6
            while z<h-1.6:
                for i in range(-2,3):
                    if s.r.random()<.62: ventana(s.S,(i+.5*(int(z)%2)+s.r.uniform(-.15,.15))*max(1.7,R*.72),z,.62*max(1,R/2.2),1.35*max(1,R/2.2),s.r.choice(('arco','arco','red')),s.r)
                z+=max(2.5,R*1.25)
LUZ=[]
def ciudad():
    r=random.Random(5)
    # calle de adoquin hundida entre dos veredas ajedrezadas con cordon
    xs=lambda y:(-3.3+.35*math.sin(y*.16),4.0+.45*math.sin(y*.13+1)); Y=np.linspace(-8,60,60); g=[(*xs(y),y) for y in Y]; n=len(g)
    am('calle',[(a,y,0) for a,b,y in g]+[(b,y,0) for a,b,y in g],[(i,n+i,n+i+1,i+1) for i in range(n-1)])
    for s,e in((0,-60),(1,60)):
        am('suelo',[(q[s],q[2],.17) for q in g]+[(e,q[2],.17) for q in g],[(i,n+i,n+i+1,i+1) for i in range(n-1)])
        d=-.24 if s==0 else .24; m=[]; 
        for q in g: m+=[(q[s],q[2],0),(q[s],q[2],.23),(q[s]+d,q[2],.23),(q[s]+d,q[2],.1)]
        am('piedra',m,[(4*i+j,4*i+j+1,4*i+5+j,4*i+4+j) for i in range(n-1) for j in range(3)])
    # izquierda
    a=Caja(-7.7,5.2,5.0,6.4,10.5,(.055,-.01),.07,-.2,1); a.cuerpo(.42,.6); a.ventanas('de',-3.0,3.0,1.8); a.ventanas('fr',-2.2,2.2); puerta(a.F('de'),.9); ventana(a.F('de'),-1.5,2.0,.95,1.5,'rect',r); ventana(a.F('fr'),1.0,2.0,1.0,1.5,'arco',r); [ventana(a.F('de'),q,3.35,.55,.55,'red',r) for q in(2.45,)]
    b=Torre(-5.7,12.2,2.3,11.5,.02,.25,2); b.cuerpo(.6)
    c=Caja(-6.9,18.6,5.0,6.5,9.0,(.07,0),.10,.3,3); c.cuerpo(.7,.5); c.ventanas('de',-3,3); c.ventanas('fr',-2.2,2.2); puerta(c.F('de'),-1)
    # derecha
    d=Caja(8.7,6.0,5.4,6.0,9.6,(-.06,-.01),.08,.2,4); d.cuerpo(.5,.6); d.ventanas('iz',-2.8,2.8,1.8); d.ventanas('fr',-2.4,2.4); puerta(d.F('iz'),-.9); ventana(d.F('iz'),1.6,2.0,1.0,1.5,'arco',r); ventana(d.F('fr'),-.9,2.0,1.1,1.5,'rect',r)
    e=Caja(8.6,13.6,5.0,6.6,12.5,(-.05,0),.06,-.3,5); e.cuerpo(.4,.5); e.ventanas('iz',-3,3); e.ventanas('fr',-2.2,2.2); puerta(e.F('iz'),1)
    f=Torre(7.4,21.5,2.8,12.5,-.03,-.4,6); f.cuerpo(.7)
    # fondo por capas: puente con arcos, torres y agujas en la niebla
    P=lambda x,z,o:V((x,29+o*-1,z)); 
    for k in range(-4,5):
        x0=k*4.4; pts=[(x0-2.2,0),(x0-1.45,0)]+[(x0+math.cos(t)*1.45,3.4+math.sin(t)*1.45) for t in np.linspace(math.pi,0,10)]+[(x0+1.45,0),(x0+2.2,0),(x0+2.2,6.2),(x0-2.2,6.2)]; m=len(pts)
        for i in range(2,11): am('casa',[P(*pts[i],0),P(*pts[i+1],0),P(pts[i+1][0],6.2,0),P(pts[i][0],6.2,0)],[(0,1,2,3)])
        for q in((pts[0],pts[1]),(pts[-4],pts[-3])): am('casa',[P(q[0][0],0,0),P(q[1][0],0,0),P(q[1][0],6.2,0),P(q[0][0],6.2,0)],[(0,1,2,3)])
        placa('marco',P,rec(x0-2.2,6.0,x0+2.2,6.4),0,.4)
        for i in range(6): placa('marco',P,rec(x0-2.2+i*.73,6.4,x0-2.05+i*.73,7.1),0,.1)
    placa('marco',P,rec(-20,7.05,20,7.2),0,.15)
    for x,y,R,h,l,q in((-3.2,37,1.7,13,.03,.8),(2.6,41,2.3,17,-.03,.8),(-11,40,3,20,.03,.6),(9.5,38,2.6,17,.02,.8),(-6.5,54,3,23,.02,.9),(6.4,57,3.2,27,-.03,.7),(16,52,4,28,0,.6),(-18,56,4,29,0,.7),(.0,70,3.6,27,.02,1.0)): Torre(x,y,R,h,l,.4,int(h)).cuerpo(q,R<3)
    # vida de calle: faroles en espiral, perrera apilada, cartel, buzon, cables
    LUZ[:]=[rizo((-3.75,3.4,.17),1,.92),rizo((4.75,10.2,.17),-1,1.0),rizo((-3.7,16.5,.17),1,1.0)]
    jaula((6.55,1.75,.17),1.35,1.05,.95,-.25,r,True); jaula((6.70,1.85,1.25),1.05,.85,.85,-.05,r,True); jaula((5.45,9.6,.17),1.1,1.0,.9,.2,r,False); jaula((-4.85,8.2,.17),1.3,1.1,1.,.3,r,True); jaula((-4.75,8.3,1.30),.95,.8,.8,.12,r,True)
    S=b.S; pz=V((-3.15,10.4,4.3)); tubo('poste',[pz+V((-1.3,.6,.55)),pz+V((-.5,.2,.75)),pz+V((.65,0,.60))],[.06,.045,.03],6,10); [tubo('poste',[pz+V((x,.05,.66)),pz+V((x+.02,0,.40))],.014,4) for x in(-.42,.42)]
    C=lambda x,z,o:pz+V((x,-o,z-.15+x*.10)); placa('cartel',C,[(-.75,.18),(-.62,-.52),(-.05,-.62),(.60,-.50),(.74,.20),(.62,.52),(-.60,.55)],-.05,.05); placa('huella',C,[(math.cos(t)*.22-.0,-.20+math.sin(t)*.17) for t in np.linspace(0,math.tau,13)[:-1]],.05,.07); [placa('huella',C,[(x+math.cos(t)*.075,z+math.sin(t)*.11) for t in np.linspace(0,math.tau,11)[:-1]],.05,.07) for x,z in((-.27,.05),(-.10,.19),(.10,.19),(.27,.05))]
    for p,q,h in(((-5.2,5,9.6),(6.2,8,9.),1.6),((-4.4,11,10.5),(6.3,13,11),1.9),((-4.6,17,9),(5.6,20,11),1.4),((-5.2,3.4,7.2),(6,5.,7.6),1.0)): p,q=V(p),V(q); tubo('cable',[p.lerp(q,t)-V((0,0,h*math.sin(t*math.pi))) for t in np.linspace(0,1,22)],.02,5)
    for i in range(34): x=r.choice((r.uniform(-3.2,-2.4),r.uniform(3.0,3.9),r.uniform(-3,3.8))); y=r.uniform(-1,16); k=r.uniform(.04,.13); R=Matrix.Rotation(r.uniform(0,6),3,V((r.random(),r.random(),1)).normalized()); am('escombro',[V((x,y,k*.6))+R@V((sx*k,sy*k*r.uniform(.6,1),sz*k*.6)) for sz in(-1,1) for sx,sy in((-1,-1),(1,-1),(1,1),(-1,1))],[(0,1,2,3),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)])
    vuelca()
SOL=(.62,.58,-.60)
def luces(): 
    s=light('SUN',e=math.pi,dir=SOL); return s,[light('POINT',e=e,loc=l+V((0,-.02,0))) for l,e in zip(LUZ,(1000,1100,1100))]
def ajustes():
    s=bpy.context.scene; setup(640,360,''); s.cycles.samples=1; s.render.use_persistent_data=True; s.render.threads_mode='FIXED'; s.render.threads=int(os.environ.get('HILOS','2'))
def pinta(ruta,sol,far,w,h,border=None):   # dos pasadas de 1 muestra: sin azar de luces, sin ruido
    s=bpy.context.scene; s.render.resolution_x,s.render.resolution_y=w,h; s.render.use_border=bool(border); s.render.use_crop_to_border=bool(border)
    if border: s.render.border_min_x,s.render.border_max_x,s.render.border_min_y,s.render.border_max_y=border
    sol.hide_render=False
    for f in far: f.hide_render=True
    s.render.filepath=ruta+'.exr'; bpy.ops.render.render(write_still=True)
    if not border:
        sol.hide_render=True
        for f in far: f.hide_render=False
        s.render.filepath=ruta+'_f.exr'; bpy.ops.render.render(write_still=True); sol.hide_render=False
if __name__=='__main__':
    import json,time; init(I); ciudad(); S=luces(); ajustes(); json.dump(I,open('v2/ids.json','w')); t=time.time()
    for n,c in enumerate((((.62,-3.3,.42),(.6,0,1.5),19,-7),((-1.2,-3.0,.5),(.6,8,3.2),22,5),((2.6,-1.0,1.0),(-3.6,9,2.6),26,-4))): 
        camera(*c); pinta(f'{os.getcwd()}/v2/b{n}',*S,640,360)
    print('OK',time.time()-t,sum(len(o.data.polygons) for o in bpy.data.objects if o.type=='MESH'))
