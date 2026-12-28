# exporta.py: modelos + poses clave (sin intermedios) -> v3/web/modelos.json, un modelo por linea
#   python exporta.py [sarna|mano|imperdible]  -> con nombre, exporta solo ese (tres a la vez en paralelo); `python exporta.py junta` los une.
import sys,os,json,base64; B=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[B+'/../v2',B+'/..']
SOLO=sys.argv[1] if len(sys.argv)>1 else ''
if SOLO=='junta': open(B+'/web/modelos.json','w').write('[\n'+',\n'.join(open(B+f'/web/{i}.json').read().strip() for i in('sarna','mano','imperdible'))+'\n]\n'); sys.exit()
src=open(B+'/../v2/actores.py').read()
def ed(a,b):
    global src; assert a in src,a[:70]; src=src.replace(a,b)
# topologia constante entre poses: nada aparece ni desaparece, solo se achica
ed("if 0<i and jw>.12:","if 0<i:"); ed("if jw>.12: bl=","kj=max(.02,min(1,(jw-.05)/.3))\n    if 1: bl=")
ed("[.055,.060,.056,.050,.020],[.016]*5","[a*kj for a in(.055,.060,.056,.050,.020)],[.016*kj]*5")
ed("J(.035,-.28,-.070),J(.085,-.37,-.10),J(.10+.02*math.sin(bl),-.385,-.22),J(.095+.04*math.sin(bl-.8),-.37,-.22-.13*jw)","*[J(.01+(x-.01)*kj,-.12+(y+.12)*kj,-.085+(z+.085)*kj) for x,y,z in((.035,-.28,-.070),(.085,-.37,-.10),(.10+.02*math.sin(bl),-.385,-.22),(.095+.04*math.sin(bl-.8),-.37,-.22-.13*jw))]")
ed("if ab<.15:","if 0:"); ed("top=cz+(ce+.030*0)+sx*(x-cx)*.62+(ab-1)*.05; c.append(eh(x,min(z,top),.014))","top=cz+ce+sx*(x-cx)*.62+(ab-1)*.05; lo=cz-.030+sx*(x-cx)*.25; z=min(z,top); c.append(eh(x,lo+(z-lo)*max(.10,ab),.014))")
ed("pr=.017 if sx<0 else .013;","pr=(.017 if sx<0 else .013)*max(.05,min(1,ab*2-.2));")
ed("if pt>.35 or ft.z>.25: pad","if 1: pad"); ed("if P.get('pin',1): imperdible(hR-pd*.93,hR+pd*1.39)","PIN0=set(geo.col.objects); imperdible(hR-pd*.93,hR+pd*1.39)")
ed("        if o not in ini: o.matrix_world=MT\n    # correa","        if o not in ini: o.matrix_world=MT if P.get('pin',1) or o in PIN0 else MT@Matrix.Translation(hR)@Matrix.Scale(1e-4,4)\n    # correa")
ed("bpy.ops.object.select_all(action='DESELECT')","CRUDO.append(ob); return MT_(P,ini) if 0 else resto(P,ini,ob,bo)\n    bpy.ops.object.select_all(action='DESELECT')")
i=src.index("    rz=.12+.27*bo;"); src=src[:i]+"def resto(P,ini,ob,bo):\n    W=lambda x,y,z:V((x,y,z))\n"+src[i:]
ed("if bo>.25: t=V","if 1: t=V")
CRUDO=[]; exec(compile(src,'actores','exec'))
_t,_b=tube,ball
def tube(k,path,rx,ry=None,seg=20,ns=24,lin=False,**a): return _t(k,path,rx,ry,seg if seg>=30 or lin else max(6,int(seg*.7)),max(4,int(ns*.62)) if not lin else ns,lin=lin,**a)
def ball(k,c,r,rot=None,seg=20): return _b(k,c,r,rot,max(8,int(seg*.75)))
import guion as G; init(I); L=[]
def limpia():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o,do_unlink=True)
    for m in list(bpy.data.meshes): bpy.data.meshes.remove(m)
    CRUDO.clear()
INV={v:k for k,v in I.items()}
def lee(obs):   # vertices por parte; las caras planas llevan vertices propios
    bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); P,T,ID_=[],[],[]; n=0
    for o in obs:
        e=o.evaluated_get(dg); me=e.to_mesh(); me.calc_loop_triangles(); co=np.array([tuple(o.matrix_world@v.co) for v in me.vertices]); li=np.array([l.vertex_index for l in me.loops]); sm=me.polygons[0].use_smooth if len(me.polygons) else True
        t=np.array([(x.vertices if sm else x.loops)[:] for x in me.loop_triangles]).reshape(-1,3); p=co if sm else co[li]; P.append(p); T.append(t+n); ID_+= [INV[o.pass_index]]*len(p); n+=len(p); e.to_mesh_clear()
    return np.vstack(P),np.vstack(T),ID_
BASE={}
def malla_mano(Q):   # una sola piel: se funde una vez en reposo y despues sigue a los tubos crudos
    pts=lambda ob:np.array([tuple(v.co) for o in ob for v in o.data.vertices])
    if not BASE:
        from mathutils.kdtree import KDTree
        limpia(); mano(mk0); ob=CRUDO[0]; r0=pts(ob); bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in ob]; bpy.context.view_layer.objects.active=ob[0]; bpy.ops.object.join(); o=bpy.context.object; o.matrix_world=Matrix.Identity(4)
        r=o.modifiers.new('r','REMESH'); r.mode='VOXEL'; r.voxel_size=.062; m=o.modifiers.new('s','SMOOTH'); m.iterations=5; m.factor=.6; bpy.context.view_layer.update(); me=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); me.calc_loop_triangles(); v=np.array([tuple(x.co) for x in me.vertices]); t=np.array([x.vertices[:] for x in me.loop_triangles]); kd=KDTree(len(r0)); [kd.insert(p,i) for i,p in enumerate(r0)]; kd.balance(); ix=[];w=[]
        for p in v: q=kd.find_n(p,14); ix.append([a[1] for a in q]); w.append([1/(a[2]+.03)**2 for a in q])
        w=np.array(w); BASE.update(v=v,t=t,r0=r0,ix=np.array(ix),w=w/w.sum(1)[:,None])
    limpia(); mano(Q); ob=CRUDO[0]; d=pts(ob)-BASE['r0']; v=BASE['v']+(d[BASE['ix']]*BASE['w'][...,None]).sum(1); rz=.12+.27*Q['boca']; dd=((v[:,0]-.02)/.50)**2+((v[:,2]-1.02)/(rz+.02))**2; m=(dd<1)&(v[:,1]<0); v[m,1]+=.42*np.sqrt(1-dd[m]); M=np.array(ob[0].matrix_world); piel=v@M[:3,:3].T+M[:3,3]
    P,T,N=lee([o for o in geo.col.objects if o not in ob]); Z=np.vstack([piel,P]); Z[:,2]+=max(0,-Z[:,2].min()); return Z,np.vstack([BASE['t'],T+len(piel)]),['mano']*len(piel)+N
def malla_sarna(P,prev):
    limpia(); P=dict(P); P.setdefault('f',0); T,_=Tw(P); n=T(V(P['chs']).lerp(V(P['hd']),.46)+V((0,.06,0))); g=V(P.get('est',(.10,.22,-.10))); sarna(P,[n+g*k for k in range(1,9)]); p,t,N=lee(list(geo.col.objects)); p[:,2]-=p[:,2].min() if P.get('suelo') else 0; return p,t,N
mk0=G.mk(root=(0,0,0),f=0); po=G.po; mix=G.mix
def ov(a,b,k): return mix(a,b,1+k)          # se pasa de la pose final: el salto trabado queda con fuerza
c=lambda f:dict(G.corre(f,12.),f=f,est=(.02*math.sin(f),.30,-.02+.03*math.cos(f)))
QU=G.QU; Gd=lambda k,**a:po(QU,pel=(0,.15,.52-.05*k),chs=(0,.0,.92-.07*k),hd=(0,-.24-.05*k,1.36-.09*k),ear=(0,-.10*k),f=k*3,**a)
BA=po(QU,pel=(0,.22,.44),chs=(.05,.20,.80),hd=(.05,.04,1.22),look=(.1,-1,.12),jaw=.1,hr=(-.55,.42,1.05),pd=(-.25,.80,.45),hl=(.30,-.55,.80),ear=(0,-.25),f=2)
AI=dict(G.AIRE,root=(0,0,.75),f=4,est=(.05,.10,-.24)); CO=dict(G.CORTE,root=(0,-.25,.62),pitch=.18,f=7,est=(.03,.24,.15)); GO=dict(G.CORTE,root=(0,-.35,.0),pel=(0,.10,.48),chs=(.05,-.20,.84),hd=(.06,-.52,1.14),fl=(.42,-.40,.04),fl_p=0.,fr=(-.40,.62,.10),fr_p=-40.,hr=(.40,-.62,.62),pd=(.45,-.86,-.22),jaw=1.,f=9,est=(.04,.18,.02))
MI=lambda j,**a:po(QU,jaw=j,**a)
def ras(k): b=dict(G.RASCA); w=k*math.tau/4; b['fl']=(.50+.03*math.cos(w),-.06+.05*math.sin(w),1.12+.11*math.sin(w)); b['hd']=(.06+.03*math.sin(w),-.02,1.10+.02*math.cos(w)); b['ear']=(.08*math.sin(w+1),-.05); b['f']=k; return b
# --- poses del juego. Tajos: la cadera tuerce (yaw) y el imperdible llega tarde; cada contacto se pasa de largo.
A1=po(QU,yaw=-.85,pel=(0,.12,.46),chs=(-.04,.08,.84),hd=(.02,-.20,1.24),look=(.45,-1,-.05),hr=(-.66,.20,1.08),pd=(-.72,.62,.30),hl=(.52,-.50,.92),fl=(.40,-.30,.04),fr=(-.38,.42,.04),ear=(0,-.22),jaw=.05,f=1,est=(.06,.20,-.02))
C1=po(QU,yaw=.75,pel=(0,-.02,.48),chs=(.02,-.22,.86),hd=(.02,-.58,1.20),look=(-.35,-1,-.12),hr=(.02,-.82,.98),pd=(.62,-.78,.02),hl=(.56,.30,1.10),fl=(.30,-.62,.04),fr=(-.40,.74,.08),fr_p=-34.,ear=(.06,-.05),jaw=.75,f=3,est=(-.04,.30,.05))
S1=po(C1,yaw=1.25,hr=(.42,-.56,.92),pd=(.93,.30,.06),hd=(.0,-.50,1.18),jaw=.4,f=4)
A2=po(QU,yaw=1.05,pel=(0,.08,.42),chs=(.05,-.06,.76),hd=(.0,-.38,1.10),look=(-.45,-1,.02),hr=(.40,-.48,.66),pd=(.88,.36,-.18),hl=(.58,.10,.60),fl=(.42,.30,.04),fr=(-.34,-.40,.04),ear=(-.05,-.20),jaw=.05,f=5)
C2=po(QU,yaw=-.80,pel=(0,-.02,.56),chs=(-.03,-.20,.98),hd=(-.02,-.52,1.36),look=(.35,-1,.02),hr=(-.34,-.78,1.28),pd=(-.66,-.62,.42),hl=(.60,.22,.70),fl=(.38,.70,.10),fl_p=-34.,fr=(-.28,-.60,.04),ear=(-.06,-.08),jaw=.8,f=7,est=(.06,.30,-.10))
S2=po(C2,yaw=-1.30,hr=(-.70,-.18,1.46),pd=(-.62,.42,.66),jaw=.45,f=8)
DA=po(QU,pel=(0,.30,.50),chs=(0,-.26,.62),hd=(0,-.80,.80),look=(0,-1,.12),fl=(.24,1.02,.16),fl_p=-55.,fl_y=0.,fr=(-.24,1.20,.26),fr_p=-60.,fr_y=0.,hl=(.34,-1.00,.10),hr=(-.40,.30,.62),pd=(-.12,.97,.20),ear=(0,-.40),jaw=.1,viento=(0,1.4,.1),f=2,est=(.02,.34,.0))
DB=po(DA,pel=(0,.10,.58),chs=(0,-.30,.72),hd=(0,-.82,.96),fl=(.24,-.30,.06),fl_p=0.,fr=(-.24,-.10,.10),fr_p=0.,hl=(.36,-.55,.22),f=4)
def pren(y,ro,p): return po(AI,root=(0,0,.55),yaw=y,roll=ro,pitch=p,chs=(0,-.14,1.16),hd=(0,-.52,1.40),look=(0,-1,-.10),jaw=.16,ojo=.45,hr=(-.42,-.40,1.30),pd=(-.40,.85,.20),hl=(.40,-.62,1.22),fl=(.34+ro,.62,.50),fl_p=-50.,fr=(-.30+ro,.74,.30),fr_p=-40.,ear=(-ro*.6,-.16),f=3+y*4,est=(-y*.4,.30,-.14))
DU=po(QU,pitch=-.42,yaw=.35,root=(0,.10,.10),chs=(.05,.12,.94),hd=(.06,.06,1.36),look=(.2,-1,.35),jaw=.85,ojo=.12,hl=(.72,-.30,1.40),hr=(-.80,.10,1.20),pd=(-.75,-.10,.65),fl=(.40,-.58,.30),fl_p=40.,ear=(.12,.05),f=2)
DV=po(DU,pitch=-.22,yaw=.15,hd=(.06,-.10,1.30),jaw=.4,ojo=.3,ear=(-.05,-.20),f=4)
K1=po(QU,suelo=1,pel=(0,.22,.24),chs=(.04,.02,.62),hd=(.08,-.26,.98),look=(.1,-1,-.7),tilt=.25,jaw=.5,ojo=.2,fl=(.40,.30,.06),fl_p=-70.,fr=(-.36,.42,.06),fr_p=-70.,hr=(-.62,-.10,.20),pd=(-.75,.60,.10),hl=(.44,-.46,.12),ear=(.1,-.45),f=2)
K2=po(K1,pitch=1.32,root=(0,0,-.3),pel=(0,.05,.62),chs=(.02,.02,1.02),hd=(.04,-.12,1.44),look=(.5,-.6,.2),fl=(.30,.0,.02),fl_p=-60.,fr=(-.30,.12,.05),fr_p=-60.,hr=(-.70,.10,1.20),pd=(-.9,.1,.30),hl=(.62,-.10,1.50),ojo=.0,jaw=.35,f=3)
AU=lambda k:po(QU,pel=(0,.16,.54),chs=(0,.10,.96),hd=(0,-.08,1.42+.03*k),look=(0,-.62,.95),jaw=.55+.35*k,ojo=.1,hr=(-.62,.16,1.02+.05*k),pd=(-.28,.40,.88),hl=(.62,.10,1.05),ear=(.04*k,-.42),f=k*3)
SA=dict(id='sarna',nombre='SARNA',alto=1.0,clips=[
 ('Guardia',[(Gd(0),9,'arriba'),(Gd(1),7,'abajo'),(Gd(.75,tilt=.16),2,'rebote')]),
 ('Correr',[(c(k*2),2,n) for k,n in enumerate(('zancada','apoyo','impulso','zancada','apoyo','impulso'))]),
 ('Tajo aéreo',[(Gd(1),4,'listo'),(BA,8,'anticipación'),(AI,3,'vuelo'),(ov(AI,CO,.12),1,'se pasa'),(CO,8,'contacto'),(GO,2,'cae'),(ov(CO,GO,.10),2,'se pasa'),(GO,7,'sostiene')]),
 ('Mordida',[(Gd(.4),5,'listo'),(MI(0.,look=(.1,-1,.10),hd=(0,-.10,1.40),ear=(0,-.30),ojo=.35,f=2),6,'traga aire'),(MI(1.,hd=(.02,-.50,1.24),chs=(0,-.14,.88),look=(.1,-1,-.10),tilt=.22,ear=(0,.06),f=4),6,'abre'),(MI(0.,hd=(.02,-.58,1.20),chs=(0,-.16,.86),look=(.1,-1,-.18),tilt=.10,ojo=.5,f=5),3,'cierra'),(MI(.45,hd=(.02,-.40,1.28),chs=(0,-.08,.88),tilt=-.10,f=7),6,'masca')]),
 ('Rascarse',[(ras(k),2,n) for k,n in enumerate(('medio','arriba','medio','abajo'))]),
 ('Tajo 1',[(A1,3,'carga'),(ov(A1,C1,.06),2,'contacto'),(S1,3,'se pasa')]),('Tajo 2',[(A2,3,'carga'),(ov(A2,C2,.06),2,'contacto'),(S2,3,'se pasa')]),('Dash',[(DA,3,'estirada'),(DB,3,'encogida')]),
 ('Prendida',[(pren(0,0,0),3,'muerde'),(pren(.42,.30,-.1),3,'jala'),(pren(-.42,-.30,-.1),3,'jala 2')]),('Duele',[(DU,3,'golpe'),(DV,3,'aguanta')]),('Cae',[(DU,3,'golpe'),(K1,6,'rodillas'),(K2,9,'al piso')]),('Aulla',[(AU(0),3,'toma aire'),(AU(1),6,'aulla'),(AU(.6),3,'aulla 2')])])
D0=[(0,0,0)]*5; md=lambda f,**a:G.mk(root=(0,0,0),f=f,**a)
def and_(k): f=k*20/6; return md(f,dedos=G.paso(f),roll=.08*math.sin(k*math.pi/3),boca=.35+.12*(k%2),len=(.24+.2*math.sin(k),-.95,.25))
def dm(x,y,z): return [(a*x,y,b*z) for a,b in zip((-1,-.5,.5,1,1),(.7,.9,.8,.7,.4))]
PU=[(1.02,.05,.92),(.46,.50,.86),(-.52,.46,.86),(-1.08,.05,.90),(-.95,-.25,-.62)]
puno=lambda az,ro=0:md(1,dedos=PU,boca=.0,az=az,ax=2-az,roll=ro,len=(.1,-.7,.8))
TR=lambda ro,az,b,l:md(4+ro*9,pitch=.30,roll=ro,az=az,ax=1.06,boca=b,dedos=dm(.30,-.25,.0),len=(l,-1.25,.35))
def em(k): f=k*5; return md(f,pitch=.24,dedos=G.paso(f,20.,1.75),boca=1.15,az=.90+.08*(k%2),ax=1.06,roll=.10*(1 if k%2 else -1),len=(.6*(1 if k%2 else -1),-.8,1.1))
AP=[(0,.1,0),(.36,-1.0,.98),(0,.2,0),(0,.1,0),(-.5,-.2,-.2)]
MUE=lambda k,**a:G.mk(root=(0,0,.62),pitch=-math.pi/2+.12,f=9,dedos=[(x*k,-.05,.25*k) for x in(.55,.30,-.30,-.65,-.4)],boca=.62,len=(-.75,-.55,1.05),**a)
MA=dict(id='mano',nombre='La Mano',alto=1.6,clips=[
 ('Acecho',[(and_(k),3,n) for k,n in enumerate(('paso A','cruce','apoyo A','paso B','cruce','apoyo B'))]),
 ('Rugido',[(md(0,boca=.5),5,'listo'),(md(3,boca=.12,pitch=.14,dedos=dm(-.12,.10,0),len=(.1,-.7,.8),az=.93,ax=1.05),7,'se encoge'),(md(5,boca=1.45,pitch=-.24,dedos=dm(.42,-.30,.40),len=(.5,-1.55,1.0),az=1.07),2,'se pasa'),(md(6,boca=1.30,pitch=-.16,dedos=dm(.32,-.22,.26),len=(.35,-1.45,.55)),4,'ruge'),(md(8,boca=1.22,pitch=-.14,dedos=dm(.30,-.20,.30),len=(-.25,-1.40,.65)),4,'ruge 2')]),
 ('Manotazo',[(md(0,boca=.5),4,'listo'),(md(2,pitch=-.34,boca=.9,dedos=dm(.2,-.15,1.0),len=(.2,-1.1,.6)),9,'anticipación'),(md(4,pitch=.38,boca=.25,dedos=dm(.45,-.35,-.02),az=.80,ax=1.18,len=(.3,-1.0,.2)),7,'aplasta'),(md(6,pitch=.16,boca=.6,dedos=dm(.2,-.1,.05),az=1.06),4,'rebote')]),
 ('Golpeada',[(md(0,boca=.5),4,'listo'),(md(3,pitch=-.46,roll=.16,boca=1.3,dedos=dm(.3,-.6,.8),ax=1.14,az=.88,len=(-.6,-1.1,1.2)),8,'impacto'),(md(6,pitch=-.22,roll=-.08,boca=.8,dedos=dm(.1,-.2,.2),len=(.4,-1.1,.3)),4,'tambalea')]),
 ('Barrido',[(md(1,yaw=-.7,pitch=.12,roll=-.16,boca=.2,az=.82,ax=1.1,dedos=dm(.05,.35,.12),len=(.1,-.7,.8)),6,'se enrosca'),(md(3,yaw=.15,pitch=.10,roll=.18,boca=1.1,az=.80,ax=1.20,dedos=[(-.6,-.1,.55),(-.5,-.5,.45),(.5,-.6,.30),(.7,-.3,.30),(.8,0,-.3)],len=(-1.0,-1.0,.7)),3,'barre'),(md(6,yaw=.75,pitch=.06,roll=.10,boca=.8,az=.90,ax=1.1,dedos=dm(.35,-.2,.10),len=(-.8,-1.0,.4)),4,'se pasa')]),
 ('Embestida',[(md(0,pitch=-.26,boca=.25,az=.86,ax=1.08,dedos=dm(.05,.45,.05),len=(.1,-.7,.8)),6,'se echa atrás'),(em(0),2,'galope 1'),(em(1),2,'galope 2'),(em(2),2,'galope 3'),(em(3),2,'galope 4')]),
 ('Trabada',[(TR(0,.80,.4,.3),3,'clavada'),(TR(.16,1.10,1.15,.5),3,'jala'),(TR(-.14,.90,.6,-.4),3,'jala 2'),(TR(-.10,1.12,1.2,-.6),3,'jala 3')]),
 ('Puño',[(puno(1.),4,'guardia'),(puno(.90,.06),4,'aprieta'),(puno(1.16,-.05),2,'salto')]),
 ('Dispara',[(md(0,pitch=-.10,boca=.2,dedos=AP),6,'apunta'),(md(2,pitch=-.38,boca=1.,az=1.06,dedos=[(0,.1,0),(.30,-.30,1.40),(0,.2,0),(0,.1,0),(0,0,.2)],len=(.2,-1.1,.8)),4,'retroceso')]),
 ('Muere',[(MUE(-1.6),4,'patas arriba'),(MUE(-.3,ax=.97,az=.94),4,'se encoge'),(MUE(1.25,ax=.9,az=.84),4,'tiesa')])])
def alf(a): limpia(); q=V((math.sin(a)*.1,0,1)); imperdible(V((0,0,.12)),V((0,0,.12))+q*2.32); return lee(list(geo.col.objects))
AL=dict(id='imperdible',nombre='Imperdible',alto=1.25,clips=[('Quieto',[(0.,12,'pose')])])
b64=lambda a:base64.b64encode(a.tobytes()).decode()
for M,fn in((SA,lambda P:malla_sarna(P,None)),(MA,malla_mano),(AL,alf)):
    if SOLO and M['id']!=SOLO: continue
    T0=N0=None; poses=[]; clips=[]; pr=[]
    for nom,ks in M['clips']:
        q=[]
        for P,h,n in ks:
            p,t,N=fn(P); 
            if T0 is None: T0,N0=t,N
            assert N==N0 and len(t)==len(T0),(M['id'],nom,n,len(N),len(N0),len(t),len(T0)); assert np.isfinite(p).all(); p=p[:,[0,2,1]]*np.array((1,1,-1)); poses.append(b64(np.rint(np.clip(p,-7.9,7.9)*4096).astype('<i2'))); q.append([len(poses)-1,h,n])
        clips.append(dict(nombre=nom,claves=q))
    pn=sorted(set(N0)); L.append(dict(id=M['id'],nombre=M['nombre'],alto=M['alto'],partes=pn,vp=b64(np.array([pn.index(x) for x in N0],'u1')),tri=b64(T0.astype('<u2')),clips=clips,poses=poses)); assert len(N0)<65536; print(M['id'],'verts',len(N0),'tris',len(T0),'poses',len(poses),flush=True)
open(B+f"/web/{SOLO or 'modelos'}.json",'w').write(json.dumps(L[0],ensure_ascii=False,separators=(',',':')) if SOLO else '[\n'+',\n'.join(json.dumps(x,ensure_ascii=False,separators=(',',':')) for x in L)+'\n]\n')
