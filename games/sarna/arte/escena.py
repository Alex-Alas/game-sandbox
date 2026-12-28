from pathlib import Path
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))) 
import geo; from geo import *
OUT=sys.argv[1]; W,H=int(sys.argv[2]),int(sys.argv[3])
names='saco sacoD forro capucha oreja hocico ojo diente cono conoI cinta collar placa pant bota suela puntera cordon venda guante garra correa acero broche mano una nariz boca labio dienteE lengua punho boton cadena suelo casa techo ventana marco poste cable reja sangre tajo cartel pupila'.split()
I={n:i+1 for i,n in enumerate(names)}
sc=init(I); random.seed(7); Z=V((0,0,1))
# ================= SARNA (mira a -y). Deslizada, arma atras, bota al lente
pel=V((-.02,.18,.62)); chs=V((-.04,.02,1.02)); nk=V((.0,-.09,1.25)); hdc=V((.02,-.30,1.46))
# saco enorme, encorvado, con ruedo roto
def rag(t,a): return 1+.05*math.sin(a*3+t*6)+.035*math.sin(a*7+2)+(.16*max(0,.16-t)/.16*math.sin(a*11)**2)
tube('saco',[(-.03,.24,.50),(-.03,.20,.64),(-.04,.12,.84),(-.045,.04,1.04),(-.02,-.03,1.18),(0,-.07,1.26)],[.25,.205,.190,.275,.245,.10],[.21,.175,.165,.205,.185,.10],seg=40,ns=30,fn=rag)
for s in(-1,1): poly('sacoD',[(s*.02-.03,-.155,1.17),(s*.17-.03,-.165,1.10),(s*.10-.035,-.215,.93),(s*.012-.035,-.20,.86)],.012)            # solapas
wv=[V((-.035,-.21+.05*math.sin(t*3),.90-.32*t)) for t in np.linspace(0,1,8)]; tube('cordon',wv,[.006]*8,seg=6,ns=20)                       # cierre
for q in range(4): ball('boton',(-.09,-.205+.02*q,.84-.085*q),.016,seg=10)
# faldones en jirones volando atras
for k,(a,l,w) in enumerate(((-2.7,.55,.13),(-2.2,.72,.15),(-1.1,.66,.14),(-.6,.50,.12),(-1.65,.85,.13))):
    b=V((-.03+math.cos(a)*.24,.24-math.sin(a)*.20,.60)); d=V((math.cos(a)*.55,-math.sin(a)*1.0,.18)).normalized(); s=d.cross(Z).normalized(); P=[]; n=9
    v=[]; f=[]
    for i in range(n): t=i/(n-1); c=b+d*l*t+Z*(-.16*t+.10*math.sin(t*5+k)); ww=w*(1-.35*t); v+= [c-s*ww,c+s*ww]
    v[-2]=v[-2]-d*.16; v.append(v[-1]-s*w*.65-d*.14); f=[(2*i,2*i+1,2*i+3,2*i+2) for i in range(n-1)]; mesh('saco',v,f,False,solid=.02)
# cuello / collar con placa
tube('collar',[V((.0,-.055,1.225)),V((.008,-.10,1.265))],[.135,.135],[.135,.135],seg=24,ns=2,lin=True)
hf,ff,uf=basis((.22,-.92,-.30),Z)          # hacia donde mira
Rh=Matrix((hf,-ff,uf)).transposed()          # local: x der, y atras, z arriba
HK=1.30; L=lambda x,y,z:hdc+(hf*x+ff*(-y)+uf*z)*HK+ff*.05          # y<0 = al frente
# cabeza: craneo + hocico corto y ancho
ball('capucha',L(0,.03,.015),(.225*HK,.200*HK,.205*HK),Rh,28)
tube('hocico',[L(0,-.08,-.085),L(0,-.17,-.105),L(0,-.245,-.110),L(0,-.268,-.110)],[.195,.170,.130,.052],[.110,.096,.075,.029],seg=20,ns=14,front=tuple(uf),exp=2.5)
ball('nariz',L(0,-.262,-.060),(.056,.034,.032),Rh,12)
# ojos: rendijas rabiosas, desparejas
def onhead(x,z,o=.004): 
    y=-.200*math.sqrt(max(0,1-(x/.225)**2-((z-.015)/.205)**2))+.03; return L(x,y-o,z)
poly('ojo',[onhead(x,z,.016) for x,z in((-.205,.150),(-.120,.105),(-.030,.030),(-.040,-.002),(-.120,-.006),(-.190,.050))],.004); poly('ojo',[onhead(x,z,.016) for x,z in((.200,.172),(.120,.112),(.032,.030),(.044,-.010),(.128,-.016),(.198,.058))],.004)
for x,z in((-.122,.056),(.126,.058)): poly('pupila',[onhead(x+a*.010,z+b*.020,.030) for a,b in((-1,-1),(1,-1),(1,1),(-1,1))],.003)
# dentadura: zigzag que envuelve el hocico
def muz(a,z,r=1.05): return L(math.sin(a)*.150*r,-.140-math.cos(a)*.122*r,z-.030)
n=13
for i in range(n):
    a0,a1=-1.62+3.24*i/n,-1.62+3.24*(i+1)/n; am=(a0+a1)/2; q=.050*abs(am)**1.6; big=1.5 if i in(3,9) else 1
    poly('diente',[muz(a0,-.066+q),muz(a1,-.066+q),muz(am,-.066-.046*big+q)],.006); 
    if i<n-1: poly('diente',[muz(am+.02,-.122+q,1.0),muz(am+.24,-.122+q,1.0),muz(am+.13,-.082+q,1.0)],.006)
# cono de la verguenza: plastico blanco, borde mordido, cinta
cb,ct=L(0,.16,-.02),L(0,-.045,.02); ax=(ct-cb).normalized(); cs=ax.cross(uf).normalized(); cu=cs.cross(ax); seg=48; bite={6:.10,7:.17,8:.12,30:.07,31:.09}
v=[]; ns=8
for i in range(ns):
    t=i/(ns-1)
    for j in range(seg): a=math.tau*j/seg; tt=t*(1-bite.get(j,0)*2.2); r=.235+.285*tt; v.append(cb.lerp(ct,tt)+cs*math.cos(a)*r+cu*math.sin(a)*r)
F=[(i*seg+j,i*seg+(j+1)%seg,(i+1)*seg+(j+1)%seg,(i+1)*seg+j) for i in range(ns-1) for j in range(seg)]
mesh('conoI',v,F); c=V(cb); mesh('cono',[p+(p-(cb+ax*(p-cb).dot(ax))).normalized()*.012-ax*.004 for p in v],F)
tube('forro',[V(v[(ns-1)*seg+j%seg]) for j in range(seg+1)],[.010]*(seg+1),seg=6,lin=True)
for a in(.9,2.6,3.9):                                              # cinta adhesiva cruzada
    P=[]; 
    for t,da in((.35,-.05),(.95,-.05),(.95,.07),(.35,.07)): r=.235+.285*t-.006; P.append(cb.lerp(ct,t)+cs*math.cos(a+da)*r+cu*math.sin(a+da)*r)
    poly('cinta',P,.004)
# orejas que asoman por encima del cono: una parada con mordida, otra quebrada
def ear(base,mid,tip,w):
    d=(V(tip)-V(base)).normalized(); s=ax.cross(d).normalized(); poly('oreja',[V(base)-s*w,V(base)+s*w,V(mid)+s*w*.95,V(tip),V(mid)-s*w*.72],.03,-ax); poly('sacoD',[V(base)-s*w*.5+ax*.004,V(base)+s*w*.5+ax*.004,V(mid)+s*w*.42+ax*.004,V(tip)*.8+V(mid)*.2+ax*.004],.004,ax)
ear(L(-.18,.10,.24),L(-.30,.10,.50),L(-.36,.12,.84),.10); ear(L(.18,.10,.24),L(.29,.10,.46),L(.27,.10,.62),.10); poly('oreja',[L(.21,.085,.62),L(.32,.085,.54),L(.58,.08,.40),L(.50,.08,.56)],.03,-ax)
# piernas: flacas arriba, pantalon acampanado, botas gigantes
def leg(P,foot,fwd,up,k):
    tube('pant',P,[.092,.062,.056,.060,.105],[.095,.064,.058,.062,.108],seg=22,ns=26,fn=lambda t,a:1+.06*math.sin(t*26)*(t>.45)+(.10*math.sin(a*6)**2 if t>.93 else 0))
    s,f,u=basis(fwd,up); A=lambda x,y,z:V(foot)+(s*x+f*y+u*z)*k
    def slab(id_,prof,z0,z1,r=1): 
        m=len(prof); v=[A(x*r,y*r if y<0 else y*r,z0) for x,y in prof]+[A(x,y,z1) for x,y in prof]; mesh(id_,v,[tuple(range(m)),tuple(range(m,2*m))]+[(i,(i+1)%m,m+(i+1)%m,m+i) for i in range(m)],False)
    pr=[(math.cos(a)*(.098+.036*max(0,math.sin(a))**.6),(.255 if math.sin(a)>0 else .125)*math.sin(a)) for a in np.linspace(0,math.tau,25)[:-1]]
    slab('suela',pr,-.005,.070)
    pad=lambda cx,cy,a,b,rot=0:mesh('forro',[A(cx+math.cos(t)*a*math.cos(rot)-math.sin(t)*b*math.sin(rot),cy+math.cos(t)*a*math.sin(rot)+math.sin(t)*b*math.cos(rot),z) for z in(-.022,.0) for t in np.linspace(0,math.tau,17)[:-1]],[tuple(range(16)),tuple(range(16,32))]+[(q,(q+1)%16,16+(q+1)%16,16+q) for q in range(16)],False)
    pad(0,.085,.062,.046); [pad(x,y,.021,.033,ro) for x,y,ro in((-.082,.130,.35),(-.034,.180,.12),(.034,.180,-.12),(.082,.130,-.35))]; [pad(0,y,.070,.010) for y in(-.085,-.055,-.025,.005)]
    tube('bota',[A(0,-.03,.05),A(0,-.03,.14),A(0,-.035,.25),A(0,-.03,.33)],[.112,.108,.098,.118],[.118,.112,.102,.120],seg=22,ns=12,front=tuple(f))
    ball('bota',A(0,.09,.105),(.110*k,.165*k,.088*k),Matrix((s,f,u)).transposed(),22); ball('puntera',A(0,.165,.100),(.118*k,.098*k,.080*k),Matrix((s,f,u)).transposed(),20)
    for i in range(4): z=.165+.042*i; y=.150-.036*i; tube('cordon',[A(-.062,y-.022,z),A(0,y+.010,z+.010),A(.062,y-.022,z+.018)],[.011*k]*3,seg=6,ns=8)
leg([(.09,.15,.62),(.24,-.16,.70),(.36,-.46,.70),(.48,-.58,.56),(.58,-.74,.42)],(.60,-1.10,.34),(.16,-.30,.94),(.0,.94,.30),1.62)
leg([(-.13,.17,.60),(-.33,-.02,.62),(-.50,-.12,.52),(-.62,.10,.38),(-.70,.28,.27)],(-.755,.36,.040),(-.55,-.80,.0),(0,0,1),1.32)
# brazos
def arm(S,E,Hn): 
    S,E,Hn=map(V,(S,E,Hn)); tube('saco',[S.lerp(E,-.18),S,S.lerp(E,.5),E,E.lerp(Hn,.42)],[.10,.112,.088,.080,.098],seg=20,ns=26,fn=lambda t,a:1+.05*math.sin(t*30+a)); tube('venda',[E.lerp(Hn,.35),E.lerp(Hn,.7),Hn],[.058,.052,.044],seg=16,ns=26,fn=lambda t,a:1+.09*(math.sin(t*40+a*.8)>0),); return (Hn-E).normalized()
def fist(c,d,n,g=1.0):   # puno que envuelve un mango a lo largo de n
    s=V(d).cross(n).normalized(); R=Matrix((n,d,s)).transposed(); ball('guante',c,(.078*g,.070*g,.066*g),R,16)
    for i in range(4): o=V(c)+n*(-.054+.036*i)*g; tube('guante',[o+d*.045*g-s*.045*g,o+d*.082*g,o+d*.055*g+s*.062*g,o-d*.012*g+s*.066*g],[.024*g]*4,seg=10,ns=12); 
pinA=V((-.10,.50,.86)); pinB=V((-1.72,.10,2.42)); pd=(pinB-pinA).normalized()
hR=pinA.lerp(pinB,.40); d=arm((-.23,.02,1.15),(-.52,.22,1.22),hR+V((.02,.05,-.07))); fist(hR,(V((0,-1,.2))).normalized(),pd,1.12)
hL=V((.66,-.52,.80)); d=arm((.21,-.01,1.15),(.52,-.02,1.03),hL)
s,f,u=basis(d,Z); ball('guante',hL+d*.045,(.066,.075,.050),Matrix((s,f,u)).transposed(),16)
for i in range(5):
    a=(i-2)*.40; dd=(d*math.cos(a)+s*math.sin(a)+u*.10).normalized(); o=hL+d*.06+s*(i-2)*.028; l=.12 if 0<i<4 else .10; p1=o+dd*l*.6+u*.035; p2=p1+(dd*.8-u*.9).normalized()*l*.62; tube('guante',[o,p1,p2],[.026,.023,.017],seg=10,ns=10); tube('garra',[p2-(dd*.8-u*.9).normalized()*.012,p2+(dd*.35-u).normalized()*.062],[.017,.002],seg=8,ns=3,lin=True)
# IMPERDIBLE GIGANTE: broche rojo, resorte, alambre abierto y punta
side=pd.cross(V((0,-1,.1))).normalized(); 
q=lambda t,o=0,y=0:pinA+(pinB-pinA)*t+side*o+V((0,-1,0))*y
tube('acero',[q(.02),q(.5),q(1.0)],[.028]*3,seg=10,ns=12)
tube('acero',[q(.02)]+[q(.02)+pd*(-.085+.085*math.cos(a))+side*(.085*math.sin(a))+V((0,-1,0))*.012*a for a in np.linspace(0,math.tau*1.4,22)][1:]+[q(.10,.16,.05),q(.45,.40,.05),q(.93,.66,.05)],[.026]*24+[.004],seg=8,ns=90)
hp=[(-.11,-.12),(.0,-.145),(.13,-.10),(.17,.06),(.12,.24),(.0,.27),(-.10,.20)]; poly('broche',[q(1.0)+pd*a+side*b+V((0,-1,0))*-.045 for a,b in hp],.10,V((0,-1,0))); poly('acero',[q(1.0)+pd*a*.5+side*(b*.5+.03)+V((0,-1,0))*.058 for a,b in hp],.004,V((0,-1,0)))
# correa rota: latigo rojo desde el collar
cl=[(.09,-.10,1.20),(.30,.10,1.22),(.58,.35,1.42),(.92,.45,1.40),(1.10,.40,1.10),(1.36,.25,1.02),(1.60,.10,1.24)]; tube('correa',cl,[.020]*7,[.034]*7,seg=8,ns=60)
for a in(-.5,0,.5): tube('correa',[cl[-1],V(cl[-1])+V((.10,-.02,.10+a*.12))],[.010,.002],seg=6,ns=3,lin=True)
tube('placa',[V((.02,-.262,1.02)),V((.02,-.274,1.02))],[.055,.055],seg=18,lin=True,front=(0,0,1))
# ================= LA MANO del perrero: camina con los dedos, boca en la palma
def hand(C,sz):
    C=V(C); P=lambda x,y,z:C+V((x,y,z))*sz; before=set(geo.col.objects)
    tube('mano',[P(.02,.30,2.25),P(0,.18,1.80),P(0,.05,1.35),P(0,0,.95),P(0,-.02,.62)],[.36,.37,.62,.70,.50],[.30,.33,.44,.46,.36],seg=30,ns=26)
    F=[([(-.50,-.05,.95),(-.98,-.20,1.32),(-1.42,-.50,.92),(-1.50,-.72,.10)],.20),([(-.33,-.10,.70),(-.62,-.62,.98),(-.80,-1.10,.62),(-.78,-1.25,.02)],.185),([(.36,-.10,.70),(.66,-.55,1.02),(.92,-1.00,.66),(.95,-1.18,.02)],.185),([(.50,0,.90),(1.02,-.12,1.30),(1.42,-.45,.90),(1.55,-.62,.06)],.175),([(.42,.1,1.30),(.98,.10,1.72),(1.40,-.18,1.98),(1.46,-.55,1.82)],.20)]
    for p,r in F: tube('mano',[P(*x) for x in p],[r*1.12*sz,r*1.08*sz,r*.98*sz,r*.66*sz],seg=18,ns=26,fn=lambda t,a:1+.13*math.exp(-((t-.34)/.06)**2)+.11*math.exp(-((t-.68)/.05)**2)); p2,p3=V(p[2]),V(p[3]); d=(p3-p2).normalized(); n=V((0,-1,.25)); s=d.cross(n).normalized(); n=s.cross(d)*-1 if s.cross(d).y>0 else s.cross(d); e=P(*p3); w=r*.52*sz; poly('una',[e-d*.20*sz-s*w*.8+n*r*.60*sz,e-d*.20*sz+s*w*.8+n*r*.60*sz,e+s*w+n*r*.62*sz,e+d*.24*sz+n*r*.30*sz,e-s*w+n*r*.62*sz],.05*sz,n)
    ob=[o for o in geo.col.objects if o not in before and o.pass_index==I['mano']]; bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in ob]; bpy.context.view_layer.objects.active=ob[0]; bpy.ops.object.join(); o=bpy.context.object; r=o.modifiers.new('r','REMESH'); r.mode='VOXEL'; r.voxel_size=.040*sz; r.use_smooth_shade=True; m=o.modifiers.new('s','SMOOTH'); m.iterations=5; m.factor=.6
    # boca
    m0=lambda a,rx,rz,y:P(math.cos(a)*rx+.02,-.40+y-.05*math.cos(a*2),1.05+math.sin(a)*rz-.05*math.cos(a)); K=np.linspace(0,math.tau,41)
    mesh('boca',[P(.02,-.33,1.05)]+[m0(a,.47,.36,-.045) for a in K[:-1]],[(0,1+i,1+(i+1)%40) for i in range(40)],False); tube('labio',[m0(a,.50,.39,-.03) for a in K],[.058*sz]*41,seg=10,lin=True)
    for up in(1,-1):
        for i in range(8):
            a=(math.pi*(.93-.86*(i+.5)/8))*up; w=.055 if i in(3,4) else .046; b=m0(a,.45,.34,-.10); l=(.20 if i not in(1,6) else .30)*random.uniform(.85,1.1); poly('dienteE',[b+V((-w,0,.02*up))*sz,b+V((w,0,.02*up))*sz,b+V((w*.72,-.02,-l*up))*sz,b+V((random.uniform(-.3,.3)*w,-.02,-l*up*1.12))*sz,b+V((-w*.72,-.02,-l*up*.95))*sz],.05*sz,V((0,-1,0)))
    tube('lengua',[P(.0,-.30,.92),P(.06,-.62,.84),P(.16,-.86,.60),P(.10,-.98,.28),P(.24,-1.10,.05)],[.17*sz,.17*sz,.15*sz,.12*sz,.02*sz],[.06*sz]*4+[.02*sz],seg=14,ns=26)
    # puno de camisa rasgado y grillete
    tube('punho',[P(.02,.24,1.86),P(.03,.30,2.12),P(.04,.38,2.55)],[.47*sz,.50*sz,.58*sz],[.42*sz,.45*sz,.52*sz],seg=40,ns=10,fn=lambda t,a:1+.05*math.sin(a*5)+(.10*math.sin(a*9)**2 if t>.85 else 0)); [ball('boton',P(-.18+.0*i,-.19-.02*i,2.0+.20*i),.050*sz,seg=12) for i in range(2)]
    tube('acero',[P(.02,.17,1.70),P(.02,.19,1.80)],[.455*sz]*2,[.42*sz]*2,seg=30,lin=True)
    pr=V((0,0,0)); 
    for i in range(11): c=P(-.44-.13*i,-.05+.05*i,1.70-.13*i+.012*i*i); r=.085*sz; dd=V((-.7,.2,-.6)).normalized(); s=dd.cross(V((0,-1,0)) if i%2 else V((0,0,1))).normalized(); tube('cadena',[c+dd*math.cos(a)*r+s*math.sin(a)*r*.6 for a in np.linspace(0,math.tau,15)],[.020*sz]*15,seg=6,lin=True)
hand((3.0,3.0,0),1.50)
# ================= barrio de la perrera: todo chueco
mesh('suelo',[(-60,-6,0),(60,-6,0),(60,90,0),(-60,90,0)],[(0,1,2,3)],False)
def tower(x,y,w,d,h,lean,bend,roof,seed):
    r=random.Random(seed); n=10; v=[]; R=[]
    for i in range(n+1):
        t=i/n; z=h*t; cx=x+lean*h*t+bend*math.sin(t*math.pi); k=1-.16*math.sin(t*math.pi*.9)+.10*t; R.append((cx,z,k))
        for sx,sy in((-1,-1),(1,-1),(1,1),(-1,1)): v.append((cx+sx*w*k/2,y+sy*d*k/2,z))
    mesh('casa',v,[(4*i+j,4*i+(j+1)%4,4*i+4+(j+1)%4,4*i+4+j) for i in range(n) for j in range(4)]+[(0,1,2,3)],False)
    cx,z,k=R[-1]; ov=1.28; b=[(cx+sx*w*k*ov/2,y+sy*d*k*ov/2,z-.05) for sx,sy in((-1,-1),(1,-1),(1,1),(-1,1))]; c=[(cx+sx*w*k*ov/2*.55+lean*2,y+sy*d*.3,z+h*roof*.45) for sx,sy in((-1,-1),(1,-1),(1,1),(-1,1))]; mesh('techo',b+c+[(cx+lean*7+w*.10*r.choice((-1,1)),y,z+h*roof)],[(0,1,2,3)]+[(j,(j+1)%4,4+(j+1)%4,4+j) for j in range(4)]+[(4+j,4+(j+1)%4,8) for j in range(4)],False)
    nw=max(1,int(w/1.15)); fl=int(h/1.9)
    for a in range(1,fl):
        for bb in range(nw):
            if r.random()<.36: continue
            t=(a+.25)/fl; i=t*n; j=int(i); g=i-j; c0=R[j][0]*(1-g)+R[min(j+1,n)][0]*g; kk=R[j][2]; X=c0+((bb+.5)/nw-.5)*w*kk*.86; Zc=h*t; ww,hh=.27*r.uniform(.8,1.2),.50*r.uniform(.8,1.3); sk=r.uniform(-.16,.16); yy=y-d*kk/2*1.0-.03
            pts=[(X-ww,yy,Zc-hh+sk),(X+ww,yy,Zc-hh-sk*.4),(X+ww*.82+sk*.5,yy,Zc+hh),(X-ww*.82+sk*.5,yy,Zc+hh+sk*.6)]; poly('marco',[V(p)*1+ (V(p)-V((X,yy,Zc)))*.26 for p in pts],.05,V((0,-1,0))); poly('ventana',[V(p)+V((0,-.055,0)) for p in pts],.01,V((0,-1,0)))
            poly('marco',[(X-.03,yy-.07,Zc-hh),(X+.03,yy-.07,Zc-hh),(X+.03+sk*.5,yy-.07,Zc+hh),(X-.03+sk*.5,yy-.07,Zc+hh)],.01,V((0,-1,0))); poly('marco',[(X-ww,yy-.07,Zc-.03),(X+ww,yy-.07,Zc-.03),(X+ww,yy-.07,Zc+.03),(X-ww,yy-.07,Zc+.03)],.01,V((0,-1,0)))
T=[(-7.6,5.2,3.4,3,8.6,.05,-.15,.42,1),(-8.2,12,6.4,3,8.6,.03,.1,.55,2),(11.4,8.5,3.4,3,10.5,-.05,.2,.45,3),(-3.0,18,3.0,3,7.4,.07,.5,.75,5),(1.6,22,3.2,3,8.6,-.08,-.6,.6,6),(-9.5,20,4,4,15,.05,.8,.5,7),(9.5,20,4,4,13,-.06,-.8,.55,8),(5.6,30,4,4,13,.05,1,.7,9),(-4.6,32,5,4,16,.05,1,.6,10),(17,28,6,4,22,-.04,-1,.4,11),(.6,44,6,4,17,-.04,1,.8,12),(-15,38,7,4,26,.04,-1,.5,13),(11,46,7,4,22,.03,-1,.5,14)]
for t in T: tower(*t)
for x,y,z,rr in((-5.95,3.62,6.0,.42),(9.75,6.9,6.6,.45)):
    P=[(x+math.cos(a)*rr,y,z+math.sin(a)*rr) for a in np.linspace(0,math.tau,17)[:-1]]; poly('marco',[(x+(p[0]-x)*1.3,y,z+(p[2]-z)*1.3) for p in P],.06,V((0,-1,0))); poly('ventana',[(p[0],y-.06,p[2]) for p in P],.01,V((0,-1,0))); poly('marco',[(x-.035,y-.08,z-rr),(x+.035,y-.08,z-rr),(x+.035,y-.08,z+rr),(x-.035,y-.08,z+rr)],.01,V((0,-1,0))); poly('marco',[(x-rr,y-.08,z-.035),(x+rr,y-.08,z-.035),(x+rr,y-.08,z+.035),(x-rr,y-.08,z+.035)],.01,V((0,-1,0)))
# rejas de perrera caidas y postes con cables
def fence(x,y,w,h,rot,tilt):
    R=Matrix.Rotation(rot,3,'Z')@Matrix.Rotation(tilt,3,'X'); P=lambda a,b:V((x,y,0))+R@V((a,0,b))
    for a in(0,w): tube('reja',[P(a,0),P(a,h)],[.035]*2,seg=8,lin=True)
    for b in(.05,h): tube('reja',[P(0,b),P(w*.5,b-.10),P(w,b)],[.028]*3,seg=8,ns=8)
    m=int(w/.24)
    for i in range(-int(h/.24),m):
        for s in(1,-1):
            pts=[]
            for z in(0,h): a=(i*.24+z*1.0) if s==1 else (w-(i*.24)-z*1.0); pts.append((a,z))
            (a0,z0),(a1,z1)=pts; f0=lambda a:0<=a<=w
            n=[(a0+(a1-a0)*t,h*t) for t in np.linspace(0,1,20) if f0(a0+(a1-a0)*t)]; 
            if len(n)>1: tube('reja',[P(*n[0]),P(*n[-1])],[.0085]*2,seg=4,lin=True)
fence(-3.9,2.6,2.6,1.7,.35,-.18); fence(5.2,2.2,2.0,1.4,-.75,.5)
for x,y,h,l in((-2.7,6.2,6.0,.10),(4.6,9,8,-.10),(-1.6,20,9,.06)):
    tube('poste',[(x,y,0),(x+l*h*.4,y,h*.5),(x+l*h*1.3,y,h)],[.11,.085,.06],seg=8,ns=10); tube('poste',[(x+l*h*1.2-.9,y,h*.92),(x+l*h*1.2+.9,y,h*.94)],[.05]*2,seg=6,lin=True)
for a,b in(((-1.92,6.2,5.5),(3.6,9,7.4)),((-1.2,6.2,5.6),(4.4,9,7.5)),((-1.9,6.2,5.5),(-9,4,8.5)),((3.8,9,7.4),(9,5,9.5))): a,b=V(a),V(b); tube('cable',[a.lerp(b,t)-Z*1.1*math.sin(t*math.pi) for t in np.linspace(0,1,7)],[.016]*7,seg=5,ns=30)
# farol torcido (unica luz roja del barrio)
tube('poste',[(-3.10,2.7,0),(-3.05,2.7,1.5),(-3.30,2.7,2.7),(-2.90,2.6,3.30),(-2.47,2.5,3.02),(-2.65,2.5,2.72),(-2.77,2.5,2.90)],[.085,.065,.055,.05,.042,.034,.02],seg=10,ns=50); tube('poste',[(-2.45,2.5,3.0),(-2.45,2.5,2.72)],[.012]*2,seg=5,lin=True); tube('poste',[(-2.45,2.5,2.76),(-2.45,2.5,2.62)],[.04,.17],seg=6,lin=True); tube('sangre',[(-2.45,2.5,2.62),(-2.45,2.5,2.32)],[.125,.095],seg=6,lin=True); tube('poste',[(-2.45,2.5,2.32),(-2.45,2.5,2.27)],[.13,.10],seg=6,lin=True)
# escombros: placas que saltan por el deslizon
for i in range(26):
    a=random.uniform(0,math.tau); r=random.uniform(.8,2.6); s=random.uniform(.05,.20); c=V((math.cos(a)*r,.5+math.sin(a)*r*.8,random.uniform(0,.5)**1.5)); R=Matrix.Rotation(random.uniform(0,6),3,V((random.random(),random.random(),random.random())).normalized()); poly('reja' if i%4 else 'broche',[c+R@V((x*s,y*s*random.uniform(.5,1),0)) for x,y in((-1,-1),(1,-.8),(.8,1),(-.9,.7))],s*.3)
# ================= luz: sol duro de costado, farol rojo, contra
light('SUN',e=3.2,dir=(.75,.55,-.62),c=(1,0,0)); light('POINT',e=1500,loc=(-2.5,1.9,2.3),c=(0,1,0)); light('SUN',e=3.2,dir=(-.35,-.8,-.30),c=(0,0,1))
CAM=camera((.62,-3.30,.42),(.80,0,1.26),19,-8)

if 'macro' in sys.argv: camera((3.0,.95,1.62),(3.0,2.9,1.60),30,3)
setup(W,H,OUT); from bpy_extras.object_utils import world_to_camera_view as wc; import json
bpy.context.view_layer.update(); KP={k:[wc(sc,CAM,V(p)).x,1-wc(sc,CAM,V(p)).y] for k,p in dict(pinA=pinA,pinB=pinB,cab=hdc,botaL=(.545,-1.3,.2),manoI=hL,boca=(3.05,2.8,1.7),farol=(-1.1,2.5,2.5)).items()}; Path(os.path.dirname(OUT)+'/kp.json').write_text(json.dumps(KP)); 
bpy.ops.render.render(write_still=True); print('polis',sum(len(o.data.polygons) for o in bpy.data.objects if o.type=='MESH'),bpy.context.view_layer.name)
import json; Path(os.path.dirname(OUT)+'/ids.json').write_text(json.dumps(I))
