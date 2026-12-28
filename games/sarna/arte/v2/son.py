import numpy as np,wave
R=48000; N=R*10; g=np.random.default_rng(2); O=np.zeros((N,2)); F=lambda f:int(f/24*R); tt=lambda d:np.arange(int(d*R))/R
def lp(x,a): # paso bajo de un polo por FFT
    X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/R); return np.fft.irfft(X/(1+1j*f/a),len(x))
hp=lambda x,a:x-lp(x,a); bp=lambda x,a,b:hp(lp(x,b),a)
def put(x,i,v=1.,p=0.):
    i=int(i); x=x[:max(0,N-i)]; O[i:i+len(x),0]+=x*v*(1-max(0,p)); O[i:i+len(x),1]+=x*v*(1+min(0,p))
ns=lambda d:g.normal(0,1,int(d*R)); sat=lambda x,k:np.tanh(x*k)
def kick(): t=tt(.32); return sat(np.sin(2*np.pi*(48*t+9*(1-np.exp(-t*34))))*np.exp(-t*10)+.3*np.exp(-t*300),2.2)
def snare(): t=tt(.24); return sat(bp(ns(.24),900,8500)*np.exp(-t*17)*.8+np.sin(2*np.pi*190*t)*np.exp(-t*22),1.8)
def hat(o=0): d=.20 if o else .05; t=tt(d); return hp(ns(d),7500)*np.exp(-t*(16 if o else 75))*.5
def gt(m,d,mut=0):   # guitarra: quinta con cuerda pulsada, valvula y gabinete
    t=tt(d); x=0
    for q,a in((0,1),(7,.8),(12,.55)):
        for det in(-.004,.005): f=440*2**((m+q-69)/12)*(1+det); x=x+a*(2*((f*t+g.random())%1)-1)
    x=x*np.exp(-t*(16 if mut else 1.6)); x=sat(x,5.5); x=bp(x,95,3600)*.55; x[-600:]*=np.linspace(1,0,600); x[:60]*=np.linspace(0,1,60); return x
def bajo(m,d): t=tt(d); f=440*2**((m-69)/12); x=sat(np.sin(2*np.pi*f*t)+.5*(2*((f*t)%1)-1),2.4)*np.exp(-t*3); x[-400:]*=np.linspace(1,0,400); return lp(x,900)*.6
def whoosh(d,a,b): t=tt(d); n=ns(d); e=np.sin(np.pi*(t/d))**2; k=(t/d); return (bp(n,a,a*3)*(1-k)+bp(n,b,b*3)*k)*e
def golpe(): t=tt(1.5); return sat(np.sin(2*np.pi*(34*t+16*(1-np.exp(-t*15))))*np.exp(-t*2.6)*1.5+lp(ns(1.5),2600)*np.exp(-t*8)*1.1+hp(ns(1.5),2500)*np.exp(-t*26),2)
def metal(): t=tt(1.1); return sum(np.sin(2*np.pi*f*t+g.random()*6)*np.exp(-t*k) for f,k in((1870,5),(2790,7),(4130,9),(5320,12),(977,6)))*.3
def rugido(d,b=62): t=tt(d); v=b*(1+.18*np.sin(2*np.pi*5.3*t)+.10*np.interp(t,np.linspace(0,d,20),g.normal(0,1,20))); s=2*((np.cumsum(v)/R)%1)-1; x=sat(s*1.2+lp(ns(d),900)*.8,3); return (bp(x,180,520)+.7*bp(x,800,1700))*np.sin(np.pi*np.clip(t/d,0,1)**.5)**.7
def papel(): t=tt(.13); return bp(ns(.13),1200,7000)*np.exp(-t*34)*1.2+np.sin(2*np.pi*120*t)*np.exp(-t*45)
def grun(d): t=tt(d); s=2*((np.cumsum(84*(1+.10*np.sin(2*np.pi*27*t)))/R)%1)-1; return bp(sat(s,2)*(.6+.4*np.sign(np.sin(2*np.pi*27*t))),200,1500)*np.sin(np.pi*t/d)**.6
# escena 1-2: tension; 84 (3.5 s): entra la banda a 192 pulsos
amb=lp(ns(4.2),240)*.9; put(amb*np.linspace(.4,1,len(amb)),0,.5); t=tt(3.4); put(sat(np.sin(2*np.pi*41.2*t)+.5*np.sin(2*np.pi*41.9*t),1.5)*np.linspace(.2,1,len(t)),0,.28)
for i,f in enumerate(range(0,36,5)): put(golpe()[:int(.4*R)]*np.exp(-tt(.4)*9),F(f),.22+.03*i,.2*(-1)**i)
put(rugido(.75),F(34),.75); put(metal()[:9000]*.3,F(3),.15,-.5)
put(whoosh(.35,500,3000),F(52),.6); put(golpe()*.6,F(58),.8); put(metal(),F(58),.35); put(grun(.95),F(60),.55); [put(snare(),F(74+i*1.25),.22+.06*i) for i in range(8)]
b=60/192; t0=3.5; riff=[40,40,43,40,46,45,43,38]; k=0; fin=8.62
paro=lambda q:any(F(a)<=q*R<F(a+z) for a,z in((110,5),(192,6)))      # la musica se corta con el golpe
while t0+k*b/2<fin:
    q=t0+k*b/2; i=int(q*R)
    if not paro(q):
        put(hat(k%4==2),i,.30,.3)
        if k%4==0 or k%16 in(6,11): put(kick(),i,.80)
        if k%4==2: put(snare(),i,.62)
        m=riff[(k//2)%8]; d=b/2*(.95); put(gt(m,d,k%2),i,.30,-.55); put(gt(m,d,k%2),i+300,.30,.55); put(bajo(m-12,d),i,.55)
    k+=1
for f in range(84,102,4): put(papel()*.6,F(f+1),.35,-.3)
put(whoosh(.32,700,4200),F(101),.9,-.3); put(whoosh(.22,1500,6000),F(107),1.1)
for f in(110,192): put(golpe(),F(f),1.25); put(metal(),F(f),.6,.2); put(rugido(.7,85),F(f+5),.6,.3)
put(whoosh(.45,2500,500),F(117),.6); put(bp(ns(.8),600,4200)*np.exp(-tt(.8)*3.5),F(132),.55,-.3); [put(papel(),F(140+i),.55,-.4) for i in range(12)]; put(papel(),F(155),.9,-.2); put(rugido(.8,70),F(158),.7,.4); put(whoosh(.3,600,4500),F(185),.9)
put(lp(ns(.6),1500)*np.sin(np.pi*tt(.6)/.6),F(200),.6)
for i,f in enumerate((216,218,220,222,224)): put(papel(),F(f),1.); put(kick(),F(f),.75); put(gt(40+(0,0,3,5,7)[i],.09),F(f),.35)
a=gt(40,.95); put(a,F(226),.42,-.4); put(gt(40,.95),F(226)+400,.42,.4); put(golpe()*.7,F(226),.6); put(papel(),F(228),.8)
for i in range(14): put(bp(ns(.05),1800,6000)*np.exp(-tt(.05)*60),F(208+i*2.5),.32,-.3)   # rascarse
ir=np.exp(-tt(.9)*6)[:,None]*g.normal(0,1,(int(.9*R),2)); n=2**20; W=np.fft.irfft(np.fft.rfft(O,n,axis=0)*np.fft.rfft(ir,n,axis=0),n,axis=0)[:N]; O=O+W/np.abs(W).max()*.22
O=np.tanh(O*1.15); O/=np.abs(O).max()/.92; O[-2400:]*=np.linspace(1,0,2400)[:,None]
w=wave.open('v2/a.wav','wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(R); w.writeframes((O*32767).astype('<i2').tobytes()); print('rms',np.sqrt((O**2).mean()),[round(float(np.sqrt((O[int(i*R/2):int((i+1)*R/2)]**2).mean())),2) for i in range(20)])
