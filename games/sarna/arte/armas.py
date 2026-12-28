from pathlib import Path
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import geo; from geo import *
I={n:i+1 for i,n in enumerate('acero rojo hueso negro vidrio liquido'.split())}; sc=init(I); X=V((1,0,0))
def at(k): return V((k*4,0,0))
o=at(0); p=lambda x,z,y=0:o+V((x,y,z))
tube('acero',[p(-1.4,-.12),p(0,-.16),p(1.1,-.12)],[.05]*3,seg=10); tube('acero',[p(-1.4,-.12)]+[p(-1.52+.16*math.cos(a),.02+.14*math.sin(a)) for a in np.linspace(-1.6,-6.2,20)]+[p(-.6,.24),p(.5,.40),p(1.15,.52)],[.045]*23+[.004],seg=8,ns=80); poly('rojo',[p(x,z,-.1) for x,z in((.95,-.30),(1.25,-.36),(1.62,-.22),(1.66,.12),(1.40,.30),(1.08,.22))],.2,V((0,1,0)))
o=at(1); tube('hueso',[p(-1.2,-.05),p(0,.0),p(1.2,.05)],[.17,.12,.17],seg=16); [ball('hueso',p(sx*1.32,sz*.16+sx*.05),.20) for sx in(-1,1) for sz in(-1,1)]; [tube('negro',[p(x,-.16,-.02),p(x+.05,.16,-.02)],[.145]*2,seg=14,lin=True) for x in(-.9,-.72,-.54)]; [tube('acero',[p(x,.05,0),p(x+.10,.44*sg,0)],[.085,.012],seg=6,lin=True) for x,sg in((.35,1),(.85,1),(.10,-1),(.62,-1))]
o=at(2); 
for sg in(1,-1): poly('acero',[p(-.15,-.07*sg,.03*sg),p(.1,.09*sg,.03*sg),p(1.65,.32*sg,.03*sg),p(1.55,.16*sg,.03*sg)],.05,V((0,1,0))); c=p(-1.05,-.26*sg); tube('rojo',[p(-.1,.0,.03*sg),p(-.45,-.06*sg),p(-.72,-.14*sg)],[.07]*3,seg=8); tube('rojo',[c+V((math.cos(a)*.36,0,math.sin(a)*.20)) for a in np.linspace(0,math.tau,25)],[.07]*25,seg=8,lin=True)
ball('negro',p(0,0,-.08),.07)
o=at(3); tube('vidrio',[p(-.7,0),p(.6,0)],[.22,.22],seg=20,lin=True); tube('liquido',[p(-.1,0,-.05),p(.55,0,-.05)],[.20,.20],seg=20,lin=True); tube('acero',[p(.6,0),p(.75,0),p(.78,0),p(1.7,0)],[.14,.08,.025,.008],seg=10,lin=True); tube('acero',[p(-1.35,0),p(-.7,0)],[.05]*2,seg=8,lin=True); tube('negro',[p(-1.42,0),p(-1.35,0)],[.22]*2,seg=14,lin=True); tube('negro',[p(-.75,0),p(-.68,0)],[.30]*2,seg=14,lin=True); [tube('negro',[p(x,.10,-.22),p(x,.20,-.22)],[.012]*2,seg=4,lin=True) for x in(-.5,-.3,-.1,.1,.3)]
light('SUN',e=3.2,dir=(.4,.7,-.75),c=(1,1,1)); camera((6,-10,0),(6,0,0),50,0,ortho=16.2); setup(480,44*1,sys.argv[1]); bpy.ops.render.render(write_still=True)
import json; Path(os.path.dirname(sys.argv[1])+'/idsa.json').write_text(json.dumps(I))
