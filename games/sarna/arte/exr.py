from pathlib import Path
import struct,numpy as np
def read(p):   # EXR de lineas sin compresion, una o varias partes
    b=Path(p).read_bytes(); ver=struct.unpack_from('<i',b,4)[0]; multi=bool(ver&0x1000); i=8; parts=[]
    def z(i): j=b.index(0,i); return b[i:j].decode(),j+1
    while b[i]:
        ch=[]; dw=None; nm=''
        while b[i]:
            n,i=z(i); t,i=z(i); s,=struct.unpack_from('<i',b,i); i+=4
            if n=='channels':
                j=i
                while b[j]: c,j=z(j); pt,=struct.unpack_from('<i',b,j); j+=16; ch.append((c,pt))
            if n=='dataWindow': dw=struct.unpack_from('<4i',b,i)
            if n=='name': nm=b[i:i+s].decode()
            if n=='compression': assert b[i]==0,b[i]
            i+=s
        i+=1; parts.append((nm,ch,dw))
        if not multi: break
    if multi: i+=1
    o={}
    for nm,ch,dw in parts:
        w,h=dw[2]-dw[0]+1,dw[3]-dw[1]+1; off=np.frombuffer(b,'<u8',h,i); i+=8*h; out={c:np.empty((h,w),np.float32) for c,_ in ch}
        for y in range(h):
            k=int(off[y])+8+(4 if multi else 0)
            for c,t in ch: out[c][y]=np.frombuffer(b,{0:'<u4',1:'<f2',2:'<f4'}[t],w,k); k+=(2 if t==1 else 4)*w
        for c,v in out.items(): o[c if '.' in c else nm+'.'+c]=v
    return o
