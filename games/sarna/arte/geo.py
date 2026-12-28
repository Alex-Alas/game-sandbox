import bpy,math,random,numpy as np
from mathutils import Vector as V, Matrix, Quaternion
col=None; ID={}
def init(ids):
    global col,ID; bpy.ops.wm.read_factory_settings(use_empty=True); col=bpy.context.scene.collection; ID=ids; return bpy.context.scene
_m=bpy.data.materials.new; M={}
def mat():
    if 'd' not in M: m=bpy.data.materials.new('d'); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); b=nt.nodes.new('ShaderNodeBsdfDiffuse'); b.inputs[0].default_value=(1,1,1,1); nt.links.new(b.outputs[0],nt.nodes.new('ShaderNodeOutputMaterial').inputs[0]); M['d']=m
    return M['d']
def cr(P,n):
    P=[np.array(p,float) for p in P]; P=[2*P[0]-P[1]]+P+[2*P[-1]-P[-2]]; o=[]; m=len(P)-3
    for q in np.linspace(0,m-1e-9,n):
        i=int(q); t=q-i; a,b,c,d=P[i:i+4]; o.append(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3))
    return np.array(o)
def mesh(k,v,f,smooth=True,sub=0,solid=0,name=None):
    me=bpy.data.meshes.new(name or k); me.from_pydata([tuple(map(float,x)) for x in v],[],[tuple(x) for x in f]); me.materials.append(mat()); me.polygons.foreach_set('use_smooth',[smooth]*len(me.polygons)); o=bpy.data.objects.new(name or k,me); o.pass_index=ID[k]; col.objects.link(o)
    import bmesh; b=bmesh.new(); b.from_mesh(me); bmesh.ops.recalc_face_normals(b,faces=b.faces); b.to_mesh(me); b.free()
    if solid: d=o.modifiers.new('s','SOLIDIFY'); d.thickness=solid; d.offset=0
    if sub: d=o.modifiers.new('u','SUBSURF'); d.levels=d.render_levels=sub
    return o
def tube(k,path,rx,ry=None,seg=20,ns=24,front=(0,-1,0),exp=2.,fn=None,smooth=True,lin=False):
    ry=ry or rx; P=cr(path,ns) if not lin else np.array([np.array(p,float) for p in path]); ns=len(P); sm=(lambda r:cr([(a,0,0) for a in r],ns)[:,0]) if not lin else np.array
    RX,RY=np.maximum(sm(rx),1e-4),np.maximum(sm(ry),1e-4); T=np.gradient(P,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]; v=[]; fr=np.array(front,float)
    for i in range(ns):
        fr=fr-T[i]*fr.dot(T[i]); fr/=np.linalg.norm(fr)+1e-9; s=np.cross(T[i],fr)
        for j in range(seg):
            a=2*math.pi*j/seg; c,q=math.cos(a),math.sin(a); e=2/exp; x=abs(c)**e*math.copysign(1,c); y=abs(q)**e*math.copysign(1,q); g=fn(i/(ns-1),a) if fn else 1; v.append(P[i]+s*x*RX[i]*g+fr*y*RY[i]*g)
    f=[(i*seg+j,i*seg+(j+1)%seg,(i+1)*seg+(j+1)%seg,(i+1)*seg+j) for i in range(ns-1) for j in range(seg)]+[tuple(range(seg)),tuple((ns-1)*seg+j for j in range(seg))]
    return mesh(k,v,f,smooth)
def ball(k,c,r,rot=None,seg=20):
    r=(r,)*3 if not hasattr(r,'__len__') else r; R=rot or Matrix.Identity(3); v=[]; n=seg//2
    for i in range(n+1):
        for j in range(seg): p=math.pi*i/n; a=math.tau*j/seg; v.append(V(c)+R@V((math.sin(p)*math.cos(a)*r[0],math.sin(p)*math.sin(a)*r[1],math.cos(p)*r[2])))
    return mesh(k,v,[(i*seg+j,i*seg+(j+1)%seg,(i+1)*seg+(j+1)%seg,(i+1)*seg+j) for i in range(n) for j in range(seg)])
def poly(k,pts,thick=.01,n=None):   # placa: poligono con grosor
    pts=[V(p) for p in pts]; nn=n or (pts[1]-pts[0]).cross(pts[2]-pts[0]).normalized(); m=len(pts); v=pts+[p+nn*thick for p in pts]
    return mesh(k,v,[tuple(range(m)),tuple(range(m,2*m))]+[(i,(i+1)%m,m+(i+1)%m,m+i) for i in range(m)],False)
def basis(fwd,up): f=V(fwd).normalized(); s=f.cross(V(up)).normalized(); u=s.cross(f); return s,f,u     # derecha, frente, arriba
def light(kind,**k):
    l=bpy.data.lights.new('l',kind); l.energy=k['e']; l.color=k.get('c',(1,1,1))
    if kind=='SUN': l.angle=0
    else: l.shadow_soft_size=0
    o=bpy.data.objects.new('l',l); o.location=k.get('loc',(0,0,0)); 
    if 'dir' in k: o.rotation_euler=V(k['dir']).to_track_quat('-Z','Y').to_euler()
    col.objects.link(o); return o
def camera(loc,to,lens,roll=0,ortho=None):
    cd=bpy.data.cameras.new('c'); c=bpy.data.objects.new('c',cd); col.objects.link(c); bpy.context.scene.camera=c; c.location=loc; c.rotation_mode='QUATERNION'; c.rotation_quaternion=(V(to)-V(loc)).to_track_quat('-Z','Y')@Quaternion((0,0,1),math.radians(roll)); cd.lens=lens
    if ortho: cd.type='ORTHO'; cd.ortho_scale=ortho
    return c
def setup(w,h,path):
    s=bpy.context.scene; s.render.engine='CYCLES'; c=s.cycles; c.samples=48; c.use_denoising=False; c.max_bounces=0; c.pixel_filter_type='BOX'; c.filter_width=.01; c.use_adaptive_sampling=False
    s.render.resolution_x=w; s.render.resolution_y=h; s.render.film_transparent=True; s.view_settings.view_transform='Raw'; v=s.view_layers[0]; v.use_pass_object_index=v.use_pass_normal=v.use_pass_z=v.use_pass_position=True
    i=s.render.image_settings; i.media_type='MULTI_LAYER_IMAGE'; i.file_format='OPEN_EXR_MULTILAYER'; i.color_depth='32'; i.exr_codec='NONE'; s.render.filepath=path
