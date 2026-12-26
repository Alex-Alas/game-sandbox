import math,numpy as np
A=np.array
QU=dict(root=(0,0,0),yaw=0.,pitch=0.,roll=0.,pel=(0,.15,.52),chs=(0,.0,.92),hd=(0,-.24,1.36),look=(0,-1,-.12),tilt=0.,jaw=.0,ojo=1.,mira=0.,ear=(0,0),fl=(.36,-.02,.04),fl_p=0.,fl_y=28.,fr=(-.36,.05,.04),fr_p=0.,fr_y=-28.,hr=(-.52,-.02,.86),pd=(-.45,.45,.77),hl=(.36,-.42,.22),viento=(0,.1,0),pin=1)
def po(b=QU,**k): d=dict(b); d.update(k); return d
DESLIZ=po(pel=(-.02,.18,.62),chs=(-.04,.02,1.02),hd=(.02,-.30,1.46),look=(.20,-.95,-.20),tilt=.10,jaw=.55,fl=(.62,-1.10,.36),fl_p=70.,fl_y=-14.,fr=(-.76,.36,.04),fr_p=0.,fr_y=-35.,hr=(-.76,.34,1.48),pd=(-.698,-.172,.672),hl=(.66,-.52,.86),viento=(.1,.9,.35))
AIRE=po(pel=(0,.05,.80),chs=(0,-.08,1.20),hd=(0,-.38,1.58),look=(0,-1,-.25),jaw=.9,fl=(.34,.40,.62),fl_p=-50.,fl_y=0.,fr=(-.30,-.35,.42),fr_p=-20.,hr=(-.22,.32,1.85),pd=(.10,.80,.55),hl=(.62,-.25,1.35),viento=(0,.5,-.5))
CORTE=po(AIRE,chs=(.05,-.22,1.10),hd=(.05,-.55,1.36),look=(.15,-1,-.35),hr=(.42,-.66,.95),pd=(.55,-.80,-.10),hl=(.45,.45,1.35),fl=(.38,.62,.72),fr=(-.35,.45,.50),fr_p=-50.,viento=(0,1.2,.3))
CARGA=po(AIRE,pel=(0,.10,.66),chs=(0,.10,1.08),hd=(0,-.10,1.52),look=(0,-1,.10),fl=(.30,-.10,.04),fl_p=0.,fr=(-.34,.35,.04),fr_p=-25.,hr=(-.36,.55,1.55),pd=(-.15,.75,-.40))
RASCA=po(pel=(0,.18,.22),chs=(-.05,.12,.64),hd=(.06,-.02,1.10),look=(-.10,-1,-.05),tilt=.42,jaw=.35,ojo=.75,fl=(.50,-.06,1.12),fl_p=60.,fl_y=55.,fr=(-.52,-.42,.05),fr_p=5.,fr_y=-35.,hr=(-.42,.10,.16),hl=(.12,-.42,.10),pin=0,viento=(0,.6,-.4))
def corre(f,T=8.):
    w=2*math.pi*f/T; c,s=math.cos(w),math.sin(w); ft=lambda c,s:((-.70*c),.10+.48*max(0,s))
    (y1,z1),(y2,z2)=ft(c,s),ft(-c,-s); return po(pel=(0,.05,.74+.07*abs(s)),chs=(.03*s,-.20,1.10+.06*abs(s)),hd=(0,-.55,1.42+.06*abs(s)),look=(0,-1,-.02),jaw=.6,fl=(.17,y1,z1),fl_p=28.*(-s if s<0 else -s*1.7),fl_y=0.,fr=(-.17,y2,z2),fr_p=28.*(s if s>0 else s*1.7)*-1*-1,fr_y=0.,hr=(-.38,.20+.12*s,.95),pd=(-.25,.93,.22+.10*c),hl=(.34,-.35*c-.1,1.02+.10*s),ear=(0,-.10+.10*abs(s)),viento=(0,1.2,.15))
E_=lambda t:t*t*(3-2*t); OUT=lambda t:1-(1-t)**3; IN=lambda t:t**3; LIN=lambda t:t; SNAP=lambda t:1-(1-t)**6; HOLD=lambda t:0.
def bk(t): c=1.9; return 1+(c+1)*(t-1)**3+c*(t-1)**2
def mix(a,b,t):
    o={}
    for k in a: x,y=a[k],b.get(k,a[k]); o[k]=[mix({'_':p},{'_':q},t)['_'] for p,q in zip(x,y)] if isinstance(x,list) else tuple(A(x,float)*(1-t)+A(y,float)*t) if isinstance(x,tuple) else (x if k in('pin',) else x*(1-t)+y*t)
    return o
def pista(K,f):   # K: [(cuadro, valor, curva para LLEGAR)]
    if f<=K[0][0]: return K[0][1]
    for (a,va,_),(b,vb,e) in zip(K,K[1:]):
        if f<=b: t=e((f-a)/(b-a)); return mix({'_':va},{'_':vb},t)['_'] if not isinstance(va,dict) else mix(va,vb,t)
    return K[-1][1]
val=lambda f,*K:pista([k if len(k)>2 else (*k,E_) for k in K],f)
MB=dict(root=(3.0,3.0,0.),yaw=0.,pitch=0.,roll=0.,sz=1.5,dedos=[(0,0,0)]*5,boca=.55,len=(.24,-1.10,.05),ax=1.,az=1.)
def mk(**k): d=dict(MB); d['dedos']=list(MB['dedos']); d.update(k); return d
def paso(f,T=20.,k=1.):   # dedos que caminan: dos y dos
    o=[]; 
    for ph in(0,.5,0.05,.55): t=(f/T+ph)%1; o.append((0,-.42*k*math.cos(t*2*math.pi)*.8,.55*k*max(0,math.sin(t*2*math.pi)))) 
    return o+[(.05*math.sin(f*.3),0,.10*math.sin(f*.3))]
CORTES=[0,48,84,132,180,208,240]
toma=lambda f:sum(f>=c for c in CORTES)-1
RUTA=((-2.1,-.4),(.35,4.3)); D3=A(RUTA[1])-A(RUTA[0]); Y3=math.atan2(D3[0],-D3[1])
def sarna(f):
    s=toma(f); g=math.sin
    if s==0: b=po(yaw=math.pi+.12,root=(-.75,1.0,0),pel=(0,.15,.50+.012*g(f*.35)),chs=(0,.02,.90+.02*g(f*.35)),look=(-.05,-1,.05),jaw=0.,hr=(-.55,-.10,.62),pd=(-.35,.25,.88)); k=val(f,(0,0.),(16,0.),(19,1.,bk),(34,1.),(37,0.),(40,1.,bk)); b['ear']=(.0,-.34*(1-k)); b['hd']=(.0,-.24,1.30+.05*k); return b
    if s==1:
        k=val(f,(48,0.),(57,0.),(60,1.,SNAP)); j=val(f,(66,0.),(69,1.,bk),(83,.85)); return po(root=(0,0,0),pel=(0,.15,.55),chs=(0,.02,.96+.012*g(f*.4)),hd=(0,-.24-.04*j,1.30+.10*k),look=(.10*(1-k)+.08*g(f*.12)*k,-1,-.42+.34*k),tilt=.05+.22*k*val(f,(60,0.),(66,1.)),jaw=.95*j,ojo=k,mira=.4,ear=(.10*(1-k)+.05*g(f*.9)*(f>58)*max(0,1-(f-58)/12),-.32*(1-k)),hr=(-.62,-.05,.90),hl=(.60,-.35,.62))
    if s==2:
        r=lambda t:tuple(A(RUTA[0])*(1-t)+A(RUTA[1])*t)
        if f<101: t=(f-84)/22.; b=corre(f-84,7.); b['root']=(*r(t),0.)
        else:
            t=val(f,(101,17/22.),(103,.80),(109,1.12,OUT),(116,1.14,LIN),(131,.90,OUT)); z=val(f,(101,0.),(103,0.),(109,1.55,OUT),(116,1.62,LIN),(122,1.45,OUT),(131,.30,IN)); b=pista([(100,corre(17.,7.),E_),(103,CARGA,OUT),(107,AIRE,OUT),(109,CORTE,SNAP),(116,CORTE,E_),(122,po(AIRE,jaw=.4),E_),(131,DESLIZ,E_)],f); b=dict(b); b['root']=(*r(t),z); b['pitch']=val(f,(100,0.),(107,-.10),(109,.35,SNAP),(116,.40),(130,2*math.pi+.0,E_))
        b['yaw']=Y3; return b
    if s==3:
        y=val(f,(132,3.6),(152,.05,OUT),(179,-.12,LIN)); b=mix(DESLIZ,DESLIZ,0); b['root']=(val(f,(132,-.5),(152,.0,OUT)),y,val(f,(132,.5),(136,0.,IN))); k=max(0,1-(f-132)/22); b['hd']=(.02,-.30,1.46+.012*g(f*.5)); b['jaw']=val(f,(132,.3),(154,.45),(158,.95,bk),(179,.8)); b['ear']=(.04*g(f*1.1)*k,-.18*k); b['viento']=(.1,.25+.9*k,.05+.4*k); b['yaw']=.30*k; b['mira']=.6; q=max(0,min(1,(f-154)/6)); a=g(f*1.05)*q; b['hd']=(.02+.02*g(f*.33)*q,-.30-.02*a,1.46+.028*a); b['chs']=(-.04,.02,1.02+.020*a); b['tilt']=.10+.10*g(f*.30)*q; b['hl']=(.66,-.52+.05*g(f*.6)*q,.86+.05*a); b['ear']=(b['ear'][0]+.05*g(f*.7)*q,b['ear'][1]-.05*a); return b
    if s==4:
        t=val(f,(180,0.),(186,.10),(191,1.,OUT),(199,1.02,LIN),(207,.93)); b=pista([(180,DESLIZ,E_),(186,CARGA,E_),(189,AIRE,OUT),(191,CORTE,SNAP),(207,CORTE,E_)],f); b=dict(b); b['root']=tuple(A((-.95,.55,0.))*(1-t)+A((.75,2.35,1.15))*t); b['yaw']=val(f,(180,0.),(186,2.2)); b['pitch']=val(f,(186,0.),(191,.25,SNAP)); return b
    b=dict(RASCA); w=f*2*math.pi/5.; j=max(0,1-(f-208)/40)*0+1; b['root']=(-1.0,-.15,0.); b['yaw']=.25; b['fl']=(.50+.03*math.cos(w),-.06+.05*math.sin(w),1.12+.10*math.sin(w)*j); b['hd']=(.06+.015*math.sin(w),-.02,1.10+.012*math.cos(w)); b['ojo']=val(f,(208,.75),(230,.75),(232,0.),(235,0.),(237,.9)); b['ear']=(.04*math.sin(w+1),-.05); return b
def mano(f):
    s=toma(f); g=math.sin
    if s==0: r=val(f,(0,0.),(32,0.),(37,1.,bk),(47,.9)); return mk(root=(1.15,val(f,(0,14.5),(34,8.4,LIN),(47,7.9)),.05*abs(g(f*.31))),roll=.06*g(f*.31)*(1-r),pitch=-.10*r,dedos=paso(f) if f<34 else [mix({'_':p},{'_':(x*.35,-.2,z)},r)['_'] for p,x,z in zip(paso(34),(-1,-.5,.5,1,1),(0,.0,0,0,.5))],boca=.30+.10*g(f*.3)+.95*r,len=(.24+.25*g(f*.2),-.95-.35*r,.30+.45*r),sz=1.55)
    if s==1: return None
    if s==2:
        h=val(f,(84,0.),(100,0.),(106,1.,E_),(109,1.),(111,-1.,SNAP),(116,-1.05),(131,-.5)); hit=f>=110; return mk(root=(1.5,8.1+(.9 if hit else 0)*val(f,(110,0.),(116,.25,LIN),(124,1.,OUT)),0.),yaw=.12,pitch=.16*h if not hit else -.38*val(f,(110,0.),(112,1.,SNAP),(131,.7)),dedos=[(x*.4*abs(h),-.45*max(0,h),max(0,h)*.75+(.55 if hit else 0)*k) for x,k in zip((-1,-.4,.4,1,1),(0,.6,.2,.9,.5))],boca=val(f,(84,.5),(104,1.1),(109,1.25),(111,.35,SNAP),(120,.9),(131,.7)),len=(.24,-1.2,.55) if not hit else (-.55,-1.05,.95),sz=1.55,ax=val(f,(109,1.),(111,1.16,SNAP),(118,1.)),az=val(f,(109,1.),(111,.84,SNAP),(118,1.)))
    if s==3: r=val(f,(132,0.),(158,0.),(164,1.,bk),(179,.8)); return mk(root=(val(f,(132,3.3),(150,3.0)),val(f,(132,5.2),(152,3.05,OUT)),.04*abs(g(f*.35))),pitch=val(f,(132,-.35),(148,0.))-.10*r,roll=.05*g(f*.25),dedos=[mix({'_':p},{'_':(x*.3,-.15,z)},max(r,val(f,(132,0.),(150,1.))))['_'] for p,x,z in zip(paso(f,16.),(-1,-.4,.4,1,.8),(0,0,0,.1,.25*r))],boca=.75+.45*r+.05*g(f*.8)*r,len=(.24+.15*g(f*.22),-1.10-.15*r,.05+.55*r+.06*g(f*.5)),sz=1.5)
    if s==4:
        h=val(f,(180,0.),(187,-.5),(191,1.,IN),(192,1.),(194,-.6,SNAP),(199,-.7),(207,-1.6,IN)); d=f>=192; return mk(root=(val(f,(180,3.0),(191,2.35)),val(f,(180,3.05),(187,3.9),(191,3.55,IN),(207,4.6)),max(0,h)*.35),yaw=.38,pitch=.30*h,dedos=[(x*.5,-.7*max(0,h),z*abs(h)) for x,z in zip((-1,-.5,.5,1,1),(.7,.9,.8,.7,.3))],boca=val(f,(180,.9),(187,.7),(191,1.55,OUT),(192,1.5),(194,.6,SNAP),(207,1.1)),len=(.2,-1.35,.9) if not d else (.7,-.9,1.5),sz=1.5,ax=val(f,(191,1.),(193,1.2,SNAP),(200,1.)),az=val(f,(191,1.),(193,.8,SNAP),(200,1.)))
    tw=.10*math.exp(-(f-208)/10)*g(f*1.6); return mk(root=(1.75,2.5,.62),pitch=-math.pi/2+.12,yaw=-.45,dedos=[(x,-.05,.25+tw*k) for x,k in zip((.55,.30,-.30,-.65,-.4),(1,-1,1,-1,1))],boca=.62,len=(-.75,-.55,1.05),sz=1.32)
def camara(f):
    s=toma(f); g=math.sin; T=lambda *K:val(f,*K); sh=lambda a,f0,d=6:a*max(0,1-(f-f0)/d)*(f>=f0)
    if s==0: q=sh(.05,35,13); return (.62-.10*f/47+q*g(f*2.9),-1.75+.45*f/47,.62+q*g(f*3.7)),(.30,8,1.95),21,-5
    if s==1: z=T((48,0.),(57,.10,LIN),(60,1.,SNAP),(83,1.15,LIN)); q=sh(.03,58,8)+sh(.02,67,6); return (.42+q*g(f*3.1),-2.45+.72*z,1.02+q*g(f*4.3)),(.05,-.2,1.33),30,4+4*z
    if s==2: t=T((84,0.),(106,.75),(110,.86,OUT),(116,.84),(131,.42)); q=sh(.10,110,10); return (-.9+.9*t+q*g(f*3.3),-3.1+2.9*t,.55+.35*t+q*g(f*4.1)),(-.7+1.6*t,2.5+4*t,1.15+.85*t),20,-9+5*t
    if s==3: t=T((132,0.),(152,1.,OUT)); q=sh(.06,136,8)+sh(.035,160,12); return (.62+q*g(f*3.1),-3.05-.25*t+.55*max(0,f-152)/27,.42+q*g(f*4.4)),(.80-.10*max(0,f-152)/27,0,1.26),19,-8+4*max(0,f-152)/27
    if s==4: q=sh(.14,192,12); t=T((180,0.),(191,1.)); return (.55-.35*t+q*g(f*3.3),-3.2+.35*t,.50+q*g(f*4.1)),(1.0+.2*t,1.5,1.45+.15*t),19,-8+15*t
    t=(f-208)/31; return (.25,-3.7+.25*t,.60),(.22,1.5,1.72),21,3-2*t
