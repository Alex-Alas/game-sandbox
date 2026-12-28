from pathlib import Path
import sys,os,json,time; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from actores import *; import guion as G
from bpy_extras.object_utils import world_to_camera_view as wc
sal=sys.argv[1]; F=[int(x) for x in sys.argv[2].split(',')]; HI=len(sys.argv)<4
init(I); ciudad(); S=luces(); ajustes(); fijo=set(bpy.data.objects); Path(os.path.dirname(os.path.abspath(__file__))+'/ids.json').write_text(json.dumps(I)); prev=None; cam=None; sc=bpy.context.scene
def nuca(P): T,_=Tw(P); return T(V(P['chs']).lerp(V(P['hd']),.46)+V((0,.06,0)))
for f in F:
    d=f-f%2; d=max(d,G.CORTES[G.toma(f)]); t0=time.time()      # poses en dos, camara en uno
    P=G.sarna(d); P['f']=d
    if d!=prev:
        for o in list(bpy.data.objects):
            if o not in fijo: bpy.data.objects.remove(o,do_unlink=True)
        cam=None
        for m in list(bpy.data.meshes):
            if not m.users: bpy.data.meshes.remove(m)
        a=G.CORTES[G.toma(d)]; ras=[nuca(G.sarna(max(a,d-k*1.6))) if d-k*1.6>=a else nuca(P)+(nuca(P)-nuca(G.sarna(min(d+1,a+1))))*(k*1.6)+V((0,0,-.02*k)) for k in range(1,9)]; sarna(P,ras); Q=G.mano(d); bm=None
        if Q: Q['f']=d; bm=mano(Q)
        if G.toma(d)==5: T0=V((2.05,2.2,.2)); imperdible(T0+V((-.55,-.25,2.35))*.02,T0+V((-.75,-.3,2.25)))
        prev=d
    if cam: bpy.data.objects.remove(cam,do_unlink=True)
    cam=camera(*G.camara(f)); bpy.context.view_layer.update(); r=f'{sal}/{f:03d}'; pinta(r,*S,640,360)
    est=[pinpts(G.sarna(max(G.CORTES[G.toma(d)],d-3+3*k/14))) for k in range(15)]
    pr=lambda p:[wc(sc,cam,V(p)).x*640,(1-wc(sc,cam,V(p)).y)*360,wc(sc,cam,V(p)).z]
    K=dict(m=[list(q) for q in cam.matrix_world.to_3x3()],lens=cam.data.lens,est=[[pr(a),pr(b)] for a,b in est],cab=pr(nuca(P)),boca=pr(bm) if bm else None,pie=pr(Tw(P)[0](P['fl'])),mi=pr(Tw(P)[0](P['hl'])),bb=None)
    if bm and HI:
        co=[pr(bm+V((x,y,z))*1.5) for x in(-.75,.75) for y in(-1.3,.5) for z in(-1.2,1.0)]
        if all(c[2]>.05 for c in co):
            x0,x1=max(0,min(c[0] for c in co)/640),min(1,max(c[0] for c in co)/640); y0,y1=max(0,min(c[1] for c in co)/360),min(1,max(c[1] for c in co)/360)
            if x1-x0>.02 and y1-y0>.02:
                px=[int(x0*640)*3,int(math.ceil(x1*640))*3,int(y0*360)*3,int(math.ceil(y1*360))*3]; pinta(r+'_h',*S,1920,1080,(px[0]/1920+1e-6,px[1]/1920+1e-6,1-px[3]/1080+1e-6,1-px[2]/1080+1e-6)); K['bb']=px
    Path(r+'.json').write_text(json.dumps(K)); print('F',f,round(time.time()-t0,2),flush=True)
