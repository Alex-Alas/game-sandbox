from barrio import *
np_=lambda *a:np.array(a,float)
def ik(A,B,l1,l2,h):   # articulacion intermedia; si no llega, se estira (caricatura)
    A,B,h=map(V,(A,B,h)); d=B-A; L=d.length; m=max(1,L/((l1+l2)*.995)); l1*=m; l2*=m; u=d.normalized(); a=(l1*l1-l2*l2+L*L)/(2*L); q=math.sqrt(max(0,l1*l1-a*a)); n=(h-u*h.dot(u)).normalized(); return A+u*a+n*q
def M3(yaw=0,pitch=0,roll=0): return Matrix.Rotation(yaw,3,'Z')@Matrix.Rotation(pitch,3,'X')@Matrix.Rotation(roll,3,'Y')
def Tw(P): # local -> mundo, girando alrededor de la cadera
    R=M3(P['yaw'],P['pitch'],P['roll']); c=V((0,0,.8)); r=V(P['root']); return (lambda p:r+R@(V(p)-c)+c),R
def pinpts(P): T,R=Tw(P); h=V(P['hr']); d=V(P['pd']).normalized(); return T(h-d*.93),T(h+d*1.39)
def sarna(P,rastro):   # rastro: posiciones pasadas del collar (mundo), para la correa
    ini=set(geo.col.objects); Z=V((0,0,1)); pel,chs,hd=V(P['pel']),V(P['chs']),V(P['hd']); nk=chs.lerp(hd,.46)+V((0,.06,0)); u=(nk-chs).normalized(); s=V((1,0,0)); s=(s-u*s.dot(u)).normalized(); f=u.cross(s); B=lambda x,y,z:chs+s*x+f*y+u*z     # f: al frente (-y)
    def rag(t,a): return 1+.05*math.sin(a*3+t*6)+.035*math.sin(a*7+2)+(.16*max(0,.16-t)/.16*math.sin(a*11)**2)
    tube('saco',[pel+V((0,.05,-.13)),pel+V((0,.02,.02)),pel.lerp(chs,.5),chs+u*.02,nk-u*.075,nk],[.25,.205,.190,.275,.245,.10],[.21,.175,.165,.205,.185,.10],seg=36,ns=26,fn=rag)
    for q in(-1,1): poly('sacoD',[B(q*.02,-.185,.15),B(q*.17,-.180,.08),B(q*.10,-.232,-.09),B(q*.012,-.215,-.16)],.012)
    tube('cordon',[B(0,-.226+.03*math.sin(t*3),-.12-.26*t) for t in np.linspace(0,1,6)],[.007]*6,seg=6,ns=14)
    for q in range(4): ball('botonS',B(-.09,-.215+.016*q,-.18-.075*q),.017,seg=10)
    w=V(P['viento'])
    for k,(a,l,ww) in enumerate(((-2.7,.55,.13),(-2.2,.72,.15),(-1.1,.66,.14),(-.6,.50,.12),(-1.65,.85,.13))):
        b=pel+V((math.cos(a)*.24,-math.sin(a)*.20,-.02)); d=(V((math.cos(a)*.55,-math.sin(a)*1.0,.05))+w).normalized(); q=d.cross(Z).normalized(); v=[]; n=8
        for i in range(n): t=i/(n-1); c=b+d*l*t+Z*(-.20*t*t+.09*math.sin(t*5+k+P['f']*.5)*t); e=ww*(1-.35*t); v+=[c-q*e,c+q*e]
        v[-2]=v[-2]-d*.16; mesh('saco',v,[(2*i,2*i+1,2*i+3,2*i+2) for i in range(n-1)],False,solid=.02)
    tube('collar',[nk-u*.03,nk+u*.03],[.140]*2,[.140]*2,seg=22,ns=2,lin=True)
    # ---- cabeza
    HK=1.30; hf,ff,uf=basis(P['look'],V((math.sin(P['tilt']),0,math.cos(P['tilt'])))); Rh=Matrix((hf,-ff,uf)).transposed(); L=lambda x,y,z:hd+(hf*x+ff*(-y)+uf*z)*HK+ff*.05
    ball('capucha',L(0,.03,.015),(.225*HK,.200*HK,.205*HK),Rh,28)
    jw=P['jaw']; ja=math.radians(4+34*jw); hz=(-.02,-.075); J=lambda x,y,z:(lambda dy,dz:L(x,hz[0]+dy*math.cos(ja)-dz*math.sin(ja)*-1*-1,hz[1]+dy*math.sin(ja)+dz*math.cos(ja)))(y-hz[0],z-hz[1])   # mandibula: gira en la bisagra
    tube('hocico',[L(0,-.08,-.020),L(0,-.19,-.045),L(0,-.33,-.060),L(0,-.40,-.058)],[.185,.150,.118,.055],[.105,.088,.070,.040],seg=20,ns=16,front=tuple(uf),exp=2.6)
    tube('hocico',[J(0,-.08,-.110),J(0,-.20,-.125),J(0,-.31,-.125),J(0,-.36,-.120)],[.165,.130,.092,.040],[.050,.045,.038,.022],seg=18,ns=14,front=tuple(uf),exp=2.6)
    tube('forro',[L(0,-.05,-.09),L(0,-.20,-.10)],[.14,.10],[.05+.10*jw,.03+.05*jw],seg=14,lin=True,front=tuple(uf))
    ball('nariz',L(0,-.405,-.030),(.064,.042,.044),Rh,14); [tube('forro',[L(sx*.022,-.435,-.036),L(sx*.034,-.440,-.028)],[.011,.008],seg=6,lin=True) for sx in(-1,1)]
    def borde(t,F,z,r=1.): x=(.142-.030*0)*math.sin(t)*r; y=-.150-.225*math.cos(t)**.8 if math.cos(t)>0 else -.15; return F(x*(1.0),y*r if r<1 else y,z)
    n=12
    for i in range(n):
        a,b=[-1.45+2.9*(i+j)/n for j in(0,1)]; m=(a+b)/2; big=1.75 if i in(3,8) else 1; poly('diente',[borde(a,L,-.098),borde(b,L,-.098),borde(m,L,-.098-.040*big)],.008)
        if 0<i and jw>.12: poly('diente',[borde(a-.10,J,-.110),borde(a+.10,J,-.110),borde(a,J,-.110+.036*(1.5 if i in(4,8) else 1))],.008)
    if jw>.12: bl=P['f']*.6; tube('lenguaS',[J(.01,-.12,-.085),J(.035,-.28,-.070),J(.085,-.37,-.10),J(.10+.02*math.sin(bl),-.385,-.22),J(.095+.04*math.sin(bl-.8),-.37,-.22-.13*jw)],[.055,.060,.056,.050,.020],[.016]*5,seg=12,ns=16,front=tuple(uf))
    # ojos desparejos: uno pelado y redondo, el otro entrecerrado. ab: 0 cerrado .. 1 abierto
    eh=lambda x,z,o:L(x,-.200*math.sqrt(max(0,1-(x/.225)**2-((z-.015)/.205)**2))+.03-o,z); ab=P['ojo']
    for sx,r,ce in((-1,.066,.030),(1,.054,-.016)):
        cx,cz=sx*.098,.078
        if ab<.15: tube('ojo',[eh(cx+sx*-.05,cz-.012,.012),eh(cx,cz-.022,.012),eh(cx+sx*.05,cz+.004,.012)],[.006]*3,seg=6,ns=6); continue
        c=[]; 
        for t in np.linspace(0,math.tau,21)[:-1]: x=cx+math.cos(t)*r*1.12; z=cz+math.sin(t)*r*1.05; top=cz+(ce+.030*0)+sx*(x-cx)*.62+(ab-1)*.05; c.append(eh(x,min(z,top),.014))
        poly('ojo',c,.006); pr=.017 if sx<0 else .013; px=cx+P['mira']*.022; poly('pupila',[eh(px+math.cos(t)*pr,cz-.018+math.sin(t)*pr*1.25,.030) for t in np.linspace(0,math.tau,11)[:-1]],.006)
        poly('sacoD',[eh(x,cz+ce+sx*(x-cx)*.62+(ab-1)*.05+dz,.026) for x,dz in((cx-.085,-.006),(cx+.085,-.006),(cx+.085,.026),(cx-.085,.026))],.008)
    # cono
    cb,ct=L(0,.16,-.02),L(0,-.045,.02); ax=(ct-cb).normalized(); cs=ax.cross(uf).normalized(); cu=cs.cross(ax); seg=48; bite={6:.10,7:.17,8:.12,30:.07,31:.09}; v=[]; ns=8
    for i in range(ns):
        t=i/(ns-1)
        for j in range(seg): a=math.tau*j/seg; tt=t*(1-bite.get(j,0)*2.2); r=.235+.285*tt; v.append(cb.lerp(ct,tt)+cs*math.cos(a)*r+cu*math.sin(a)*r)
    F=[(i*seg+j,i*seg+(j+1)%seg,(i+1)*seg+(j+1)%seg,(i+1)*seg+j) for i in range(ns-1) for j in range(seg)]; mesh('conoI',v,F); mesh('cono',[p+(p-(cb+ax*(p-cb).dot(ax))).normalized()*.012-ax*.004 for p in v],F); tube('forro',[V(v[(ns-1)*seg+j%seg]) for j in range(seg+1)],[.010]*(seg+1),seg=6,lin=True)
    for a in(.9,2.6,3.9): poly('cinta',[cb.lerp(ct,t)+cs*math.cos(a+da)*(.235+.285*t-.006)+cu*math.sin(a+da)*(.235+.285*t-.006) for t,da in((.35,-.05),(.95,-.05),(.95,.07),(.35,.07))],.004)
    def ear(base,mid,tip,w_): d=(tip-base).normalized(); q=ax.cross(d).normalized(); poly('oreja',[base-q*w_,base+q*w_,mid+q*w_*.95,tip,mid-q*w_*.72],.03,-ax); poly('sacoD',[base-q*w_*.5+ax*.004,base+q*w_*.5+ax*.004,mid+q*w_*.42+ax*.004,tip*.8+mid*.2+ax*.004],.004,ax)
    e=P['ear']; ex,ez=e[0],e[1]; ear(L(-.18,.10,.24),L(-.30+ex*.4,.10,.50+ez*.3),L(-.36+ex,.12,.84+ez),.10); ear(L(.18,.10,.24),L(.29+ex*.4,.10,.46+ez*.3),L(.27+ex*.7,.10,.62+ez*.4),.10); poly('oreja',[L(.21+ex*.7,.085,.62+ez*.4),L(.32+ex*.7,.085,.54+ez*.4),L(.58+ex*1.3,.08,.40+ez),L(.50+ex*1.3,.08,.56+ez)],.03,-ax)
    # ---- piernas
    for sd,ft,pt,yw,k in((1,P['fl'],P['fl_p'],P['fl_y'],1.55),(-1,P['fr'],P['fr_p'],P['fr_y'],1.40)):
        pt,yw=math.radians(pt),math.radians(yw); fw=Matrix.Rotation(yw,3,'Z')@V((0,-math.cos(pt),math.sin(pt))); up=Matrix.Rotation(yw,3,'Z')@V((0,math.sin(pt),math.cos(pt))); q,fo,uu=basis(fw,up); ft=V(ft); A_=lambda x,y,z,q=q,fo=fo,uu=uu,ft=ft,k=k:ft+(q*x+fo*y+uu*z)*k
        hip=pel+V((sd*.12,.02,-.04)); an=A_(0,-.03,.29); kn=ik(hip,an,.44,.44,fw*.8+V((sd*.45,-.7,.35))); tube('pant',[hip,hip.lerp(kn,.6),kn,kn.lerp(an,.55),an],[.095,.064,.058,.062,.108],[.098,.066,.060,.064,.110],seg=20,ns=24,fn=lambda t,a:1+.06*math.sin(t*26)*(t>.45)+(.10*math.sin(a*6)**2 if t>.93 else 0))
        pr=[(math.cos(a)*(.098+.036*max(0,math.sin(a))**.6),(.255 if math.sin(a)>0 else .125)*math.sin(a)) for a in np.linspace(0,math.tau,25)[:-1]]; m=len(pr); mesh('suela',[A_(x,y,-.005) for x,y in pr]+[A_(x,y,.07) for x,y in pr],[tuple(range(m)),tuple(range(m,2*m))]+[(i,(i+1)%m,m+(i+1)%m,m+i) for i in range(m)],False)
        def pad(cx,cy,a,b,ro=0): mesh('forro',[A_(cx+math.cos(t)*a*math.cos(ro)-math.sin(t)*b*math.sin(ro),cy+math.cos(t)*a*math.sin(ro)+math.sin(t)*b*math.cos(ro),z) for z in(-.022,.0) for t in np.linspace(0,math.tau,17)[:-1]],[tuple(range(16)),tuple(range(16,32))]+[(g,(g+1)%16,16+(g+1)%16,16+g) for g in range(16)],False)
        if pt>.35 or ft.z>.25: pad(0,.085,.062,.046); [pad(x,y,.021,.033,ro) for x,y,ro in((-.082,.130,.35),(-.034,.180,.12),(.034,.180,-.12),(.082,.130,-.35))]; [pad(0,y,.070,.010) for y in(-.085,-.055,-.025,.005)]
        tube('bota',[A_(0,-.03,.05),A_(0,-.03,.14),A_(0,-.035,.25),A_(0,-.03,.33)],[.112*k/1.0*.9,.108*k*.9,.098*k*.9,.112*k*.9],seg=20,ns=10,front=tuple(fo)); Rf=Matrix((q,fo,uu)).transposed(); ball('bota',A_(0,.09,.105),(.110*k,.165*k,.088*k),Rf,20); ball('puntera',A_(0,.165,.100),(.118*k,.098*k,.080*k),Rf,18)
        for i in range(4): z=.165+.042*i; y=.150-.036*i; tube('cordon',[A_(-.062,y-.022,z),A_(0,y+.010,z+.010),A_(.062,y-.022,z+.018)],[.011*k]*3,seg=6,ns=6)
    # ---- brazos e imperdible
    pd=V(P['pd']).normalized(); hR,hL=V(P['hr']),V(P['hl'])
    def arm(sd,Hn): S=chs+s*sd*.205+u*.13; E=ik(S,Hn,.36,.36,V((sd*.7,.7,-.45))); tube('saco',[S.lerp(E,-.18),S,S.lerp(E,.5),E,E.lerp(Hn,.42)],[.10,.112,.088,.080,.098],seg=18,ns=22,fn=lambda t,a:1+.05*math.sin(t*30+a)); tube('venda',[E.lerp(Hn,.35),E.lerp(Hn,.7),Hn],[.058,.052,.044],seg=14,ns=22,fn=lambda t,a:1+.09*(math.sin(t*40+a*.8)>0)); return (Hn-E).normalized()
    d=arm(-1,hR); g=1.12; dn=V((0,-1,.2)); dn=(dn-pd*dn.dot(pd)).normalized(); s2=dn.cross(pd).normalized(); ball('guante',hR,(.078*g,.070*g,.066*g),Matrix((pd,dn,s2)).transposed(),16)
    for i in range(4): o=hR+pd*(-.054+.036*i)*g; tube('guante',[o+dn*.045*g-s2*.045*g,o+dn*.082*g,o+dn*.055*g+s2*.062*g,o-dn*.012*g+s2*.066*g],[.024*g]*4,seg=10,ns=10)
    d=arm(1,hL); q,fo,uu=basis(d,Z if abs(d.z)<.9 else V((0,-1,0))); ball('guante',hL+d*.045,(.066,.075,.050),Matrix((q,fo,uu)).transposed(),16)
    for i in range(5):
        a=(i-2)*.40; dd=(d*math.cos(a)+q*math.sin(a)+uu*.10).normalized(); o=hL+d*.06+q*(i-2)*.028; l=.12 if 0<i<4 else .10; p1=o+dd*l*.6+uu*.035; p2=p1+(dd*.8-uu*.9).normalized()*l*.62; tube('guante',[o,p1,p2],[.026,.023,.017],seg=8,ns=8); tube('garra',[p2-(dd*.8-uu*.9).normalized()*.012,p2+(dd*.35-uu).normalized()*.062],[.017,.002],seg=6,ns=3,lin=True)
    if P.get('pin',1): imperdible(hR-pd*.93,hR+pd*1.39)
    T,R=Tw(P); MT=Matrix.Translation(T((0,0,0)))@R.to_4x4()
    for o in geo.col.objects:
        if o not in ini: o.matrix_world=MT
    # correa: sigue el rastro del collar, con caida y sin atravesar el piso
    a=T(nk+V((.10,.04,-.02))); pts=[a]; 
    for i,q in enumerate(rastro): t=(i+1)/len(rastro); q=V(q)+R@V((.10+.30*t,.18+.25*t,0)); q.z=max(.05,q.z-.75*t*t+.07*math.sin(i*1.7+P['f']*.45)*t*2); dd=q-pts[-1]; L_=min(.30,max(.20,dd.length)); pts.append(pts[-1]+(dd.normalized() if dd.length>1e-3 else V((.7,.5,-.5)).normalized())*L_)
    tube('correa',pts,[.020]*len(pts),[.034]*len(pts),seg=8,ns=46); dd=(pts[-1]-pts[-2]).normalized(); [tube('correa',[pts[-1],pts[-1]+dd*.12+V((0,0,k*.05))],[.010,.002],seg=6,ns=3,lin=True) for k in(-1,0,1)]
def imperdible(A0,B0):
    A0,B0=V(A0),V(B0); pd=(B0-A0).normalized(); side=pd.cross(V((0,-1,.1))); side=(side if side.length>.05 else pd.cross(V((0,0,1)))).normalized(); no=side.cross(pd).normalized(); no=-no if no.y>0 else no; L=(B0-A0).length; q=lambda t,o=0,y=0:A0+(B0-A0)*t+side*o+no*y
    tube('acero',[q(.02),q(.5),q(1.0)],[.028]*3,seg=10,ns=8); tube('acero',[q(.02)]+[q(.02)+pd*(-.085+.085*math.cos(a))+side*(.085*math.sin(a))+no*.012*a for a in np.linspace(0,math.tau*1.4,22)][1:]+[q(.10,.16,.05),q(.45,.40,.05),q(.93,.66,.05)],[.026]*24+[.004],seg=8,ns=80)
    hp=[(-.11,-.12),(.0,-.145),(.13,-.10),(.17,.06),(.12,.24),(.0,.27),(-.10,.20)]; poly('broche',[q(1.0)+pd*a+side*b-no*.045 for a,b in hp],.10,no); poly('acero',[q(1.0)+pd*a*.5+side*(b*.5+.03)+no*.058 for a,b in hp],.004,no)
FB=[([(-.50,-.05,.95),(-.98,-.20,1.32),(-1.42,-.50,.92),(-1.50,-.72,.10)],.20),([(-.33,-.10,.70),(-.62,-.62,.98),(-.80,-1.10,.62),(-.78,-1.25,.02)],.185),([(.36,-.10,.70),(.66,-.55,1.02),(.92,-1.00,.66),(.95,-1.18,.02)],.185),([(.50,0,.90),(1.02,-.12,1.30),(1.42,-.45,.90),(1.55,-.62,.06)],.175),([(.42,.1,1.30),(.98,.10,1.72),(1.40,-.18,1.98),(1.46,-.55,1.82)],.20)]
def mano(P):   # P: root yaw pitch roll sz, dedos (5 desplazamientos de la punta), boca 0..1.5, len (punta de la lengua)
    ini=set(geo.col.objects); W=lambda x,y,z:V((x,y,z)); bo=P['boca']; lat=P.get('alto',0)
    tube('mano',[W(.02,.30,2.25),W(0,.18,1.80),W(0,.05,1.35),W(0,0,.95),W(0,-.02,.62)],[.36,.37,.62,.70,.50],[.30,.33,.44,.46,.36],seg=30,ns=24)
    for (p,r),d in zip(FB,P['dedos']):
        d=np.array(d,float); p=[np.array(p[0]),np.array(p[1])+d*.30,np.array(p[2])+d*.80,np.array(p[3])+d]; tube('mano',p,[r*1.12,r*1.08,r*.98,r*.66],seg=16,ns=24,fn=lambda t,a:1+.13*math.exp(-((t-.34)/.06)**2)+.11*math.exp(-((t-.68)/.05)**2)); p2,p3=V(p[2]),V(p[3]); q=(p3-p2).normalized(); n=V((0,-1,.25)); s=q.cross(n).normalized(); n=s.cross(q)*-1 if s.cross(q).y>0 else s.cross(q); w=r*.52; poly('una',[p3-q*.20-s*w*.8+n*r*.60,p3-q*.20+s*w*.8+n*r*.60,p3+s*w+n*r*.62,p3+q*.24+n*r*.30,p3-s*w+n*r*.62],.05,n)
    ob=[o for o in geo.col.objects if o not in ini and o.pass_index==I['mano']]; bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in ob]; bpy.context.view_layer.objects.active=ob[0]; bpy.ops.object.join(); o=bpy.context.object; r=o.modifiers.new('r','REMESH'); r.mode='VOXEL'; r.voxel_size=.042; r.use_smooth_shade=True; m=o.modifiers.new('s','SMOOTH'); m.iterations=5; m.factor=.6
    rz=.12+.27*bo; rx=.50-.05*bo; m0=lambda a,k,y:W(math.cos(a)*rx*k+.02,-.40+y-.05*math.cos(a*2),1.02+math.sin(a)*rz*k-.05*math.cos(a)); K=np.linspace(0,math.tau,41)
    mesh('boca',[W(.02,-.33,1.02)]+[m0(a,.94,-.045) for a in K[:-1]],[(0,1+i,1+(i+1)%40) for i in range(40)],False); tube('labio',[m0(a,1,-.03) for a in K],[.058]*41,seg=10,lin=True); rr=random.Random(7)
    for up in(1,-1):
        for i in range(8):
            a=(math.pi*(.93-.86*(i+.5)/8))*up; w=.055 if i in(3,4) else .046; b=m0(a,.90,-.10); l=(.20 if i not in(1,6) else .30)*rr.uniform(.85,1.1)*min(1,.45+.6*bo); jj=rr.uniform(-.3,.3); poly('dienteE',[b+W(-w,0,.02*up),b+W(w,0,.02*up),b+W(w*.72,-.02,-l*up),b+W(jj*w,-.02,-l*up*1.12),b+W(-w*.72,-.02,-l*up*.95)],.05,V((0,-1,0)))
    if bo>.25: t=V(P['len']); a=W(0,-.30,.92); b=W(.04,-.62,.88); tube('lengua',[a,b,b.lerp(t,.35)+W(.05,-.10,.03),b.lerp(t,.72)+W(-.07,-.05,.0),t],[.17,.17,.15,.12,.02],[.06]*4+[.02],seg=14,ns=26)
    tube('punho',[W(.02,.24,1.86),W(.03,.30,2.12),W(.04,.38,2.55)],[.47,.50,.58],[.42,.45,.52],seg=40,ns=10,fn=lambda t,a:1+.05*math.sin(a*5)+(.10*math.sin(a*9)**2 if t>.85 else 0)); [ball('botonM',W(-.18,-.19-.02*i,2.0+.20*i),.050,seg=12) for i in range(2)]; tube('grillete',[W(.02,.17,1.70),W(.02,.19,1.80)],[.455]*2,[.42]*2,seg=30,lin=True)
    for i in range(11):
        c=W(-.44-.13*i,-.05+.05*i+.05*math.sin(i*.8+P['f']*.4),1.70-.13*i+.012*i*i); r=.085; dd=V((-.7,.2,-.6)).normalized(); s=dd.cross(V((0,-1,0)) if i%2 else V((0,0,1))).normalized(); tube('cadena',[c+dd*math.cos(a)*r+s*math.sin(a)*r*.6 for a in np.linspace(0,math.tau,13)],[.020]*13,seg=6,lin=True)
    MT=Matrix.Translation(V(P['root']))@M3(P['yaw'],P['pitch'],P['roll']).to_4x4()@Matrix.Diagonal((P['sz']*P.get('ax',1),P['sz']*P.get('ax',1),P['sz']*P.get('az',1),1))
    for o in geo.col.objects:
        if o not in ini: o.matrix_world=MT
    return MT@V((.02,-.45,1.02))
