# Sculpte la vachette du Festayre. Sortie : ../assets/vache.json
# Usage : pip install numpy scipy scikit-image fast-simplification && python3 src/tools/vache.py
import os
import numpy as np, json, base64, sys
from skimage.measure import marching_cubes
from scipy.ndimage import map_coordinates, gaussian_filter
from scipy.spatial import cKDTree
import fast_simplification as fs
A=lambda *x:np.array(x,float)
rng=np.random.default_rng(5)
LAT=rng.random((32,32,32)).astype(np.float32)
def noise(x,y,z,f):
    x,y,z=np.broadcast_arrays(x,y,z);return map_coordinates(LAT,[(x*f)%32,(y*f)%32,(z*f)%32],order=1,mode='grid-wrap')
def rot(rx=0,ry=0,rz=0):
    cx,sx,cy,sy,cz,sz=np.cos(rx),np.sin(rx),np.cos(ry),np.sin(ry),np.cos(rz),np.sin(rz)
    return A([cy,0,sy],[0,1,0],[-sy,0,cy])@A([1,0,0],[0,cx,-sx],[0,sx,cx])@A([cz,-sz,0],[sz,cz,0],[0,0,1])
def spl(P,n=24):
    P=np.array(P,float);Q=np.vstack([2*P[0]-P[1],P,2*P[-1]-P[-2]]);o=[]
    for i in range(n):
        u=i/(n-1)*(len(P)-1);j=min(int(u),len(P)-2);t=u-j;a,b,c,d=Q[j:j+4];o.append(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3))
    return np.array(o)
class V:
    B=.45
    def __init__(s,lo,hi,h=.022):
        s.lo=A(*lo);s.h=h;n=np.ceil((A(*hi)-s.lo)/h).astype(int)+1;s.ax=[(s.lo[i]+np.arange(n[i])*h).astype(np.float32) for i in range(3)];s.f=np.full(n,s.B,np.float32)
    def sl(s,lo,hi,m):
        r=[]
        for i in range(3):
            a=max(0,int((lo[i]-m-s.lo[i])/s.h));b=min(len(s.ax[i]),int((hi[i]+m-s.lo[i])/s.h)+2)
            if b<=a:return None
            r.append(slice(a,b))
        return tuple(r)
    def P(s,q=None):
        q=q or (slice(None),)*3;return s.ax[0][q[0]][:,None,None],s.ax[1][q[1]][None,:,None],s.ax[2][q[2]][None,None,:]
    def put(s,q,d,k,op):
        a=s.f[q]
        if op=='s':d=-d;r=np.maximum(a,d)+((np.maximum(k-abs(a-d),0)/k)**2*k/4 if k else 0)
        else:r=np.minimum(a,d)-((np.maximum(k-abs(a-d),0)/k)**2*k/4 if k else 0)
        s.f[q]=r;return s
    def ell(s,c,r,k=0,R=None,op='u'):
        c=A(*c);r=A(*(r if hasattr(r,'__len__') else (r,)*3));m=r.max() if R is not None else r;q=s.sl(c-m,c+m,k+.1)
        if q is None:return s
        x,y,z=s.P(q);x,y,z=x-c[0],y-c[1],z-c[2]
        if R is not None:x,y,z=(R[0,i]*x+R[1,i]*y+R[2,i]*z for i in range(3))
        k0=np.sqrt((x/r[0])**2+(y/r[1])**2+(z/r[2])**2);k1=np.sqrt((x/r[0]**2)**2+(y/r[1]**2)**2+(z/r[2]**2)**2)+1e-6
        return s.put(q,k0*(k0-1)/k1,k,op)
    def cap(s,a,b,ra,rb=None,k=0,op='u'):
        rb=ra if rb is None else rb;a,b=A(*a),A(*b);m=max(ra,rb);q=s.sl(np.minimum(a,b)-m,np.maximum(a,b)+m,k+.08)
        if q is None:return s
        x,y,z=s.P(q);d=b-a;L=d@d+1e-9;t=np.clip(((x-a[0])*d[0]+(y-a[1])*d[1]+(z-a[2])*d[2])/L,0,1)
        return s.put(q,np.sqrt((x-a[0]-t*d[0])**2+(y-a[1]-t*d[1])**2+(z-a[2]-t*d[2])**2)-(ra+(rb-ra)*t),k,op)
    def tube(s,P,r,k=0,op='u'):
        r=np.interp(np.linspace(0,1,len(P)),np.linspace(0,1,len(r)),r) if hasattr(r,'__len__') else np.full(len(P),r)
        for i in range(len(P)-1):s.cap(P[i],P[i+1],r[i],r[i+1],k,op)
        return s
    def lock(s,P,r0,r1,n=4,tw=2.2,k=0,ph=0): # mèche torsadée
        P=spl(P,16) if len(P)<12 else np.array(P);T=np.gradient(P,axis=0);T/=np.linalg.norm(T,axis=1)[:,None]+1e-9;u=np.cross(T,A(.31,.2,.93));u/=np.linalg.norm(u,axis=1)[:,None]+1e-9;w=np.cross(T,u);t=np.linspace(0,1,len(P));r=r0*(1-t)**.75+r1
        for j in range(n):
            a=ph+j*2*np.pi/n+t*tw;s.tube(P+(u*np.cos(a)[:,None]+w*np.sin(a)[:,None])*(r*.52)[:,None],r*.62,k)
        return s
    def tor(s,c,R,r,M=None,k=0,op='u',fl=1):
        c=A(*c);q=s.sl(c-R-r,c+R+r,k+.08);x,y,z=s.P(q);x,y,z=x-c[0],y-c[1],z-c[2]
        if M is not None:x,y,z=(M[0,i]*x+M[1,i]*y+M[2,i]*z for i in range(3))
        return s.put(q,np.sqrt((np.sqrt(x*x+y*y)-R)**2+(z*fl)**2)-r,k,op)
    def box(s,c,b,r=.02,M=None,k=0,op='u'):
        c=A(*c);b=A(*b)-r;m=np.linalg.norm(b)+r if M is not None else b+r;q=s.sl(c-m,c+m,k+.08);x,y,z=s.P(q);x,y,z=x-c[0],y-c[1],z-c[2]
        if M is not None:x,y,z=(M[0,i]*x+M[1,i]*y+M[2,i]*z for i in range(3))
        g=[abs(v)-b[i] for i,v in enumerate((x,y,z))];return s.put(q,np.sqrt(sum(np.maximum(v,0)**2 for v in g))+np.minimum(np.maximum(np.maximum(g[0],g[1]),g[2]),0)-r,k,op)
    def disp(s,fn):s.f=s.f+fn(*s.P()).astype(np.float32);return s
    def cut(s,fn,k=0): # intersection
        a=s.f;d=np.broadcast_to(fn(*s.P()),a.shape).astype(np.float32);s.f=np.maximum(a,d)+((np.maximum(k-abs(a-d),0)/k)**2*k/4 if k else 0);return s
    def copy(s):
        o=object.__new__(V);o.lo,o.h,o.ax,o.f=s.lo,s.h,s.ax,s.f.copy();return o
    def at(s,p):return map_coordinates(s.f,((np.atleast_2d(p)-s.lo)/s.h).T,order=1,mode='nearest')
    def front(s,x,y,z0=None):
        z=s.ax[2][::-1];f=s.at(np.stack([np.full_like(z,x),np.full_like(z,y),z],1));i=np.argmax(f<0);return float(z[i])
    def side(s,p,dr): # surface depuis l'extérieur
        dr=A(*dr);t=np.linspace(2.4,0,240);q=A(*p)+t[:,None]*dr;i=np.argmax(s.at(q)<0);return q[i]
H=lambda h:np.array([int(h[i:i+2],16)/255 for i in(1,3,5)])
class Fig:
    def __init__(s,name):s.n=name;s.p=[];s.eyes=[]
    def add(s,v,col,pm,tris,part='body',paint=(),shade=None):
        f=np.pad(v.f,1,constant_values=.4);P,F,_,_=marching_cubes(f,0);P=P-1
        tris=int(tris*LOD)
        if len(F)>tris:P,F=fs.simplify(P.astype(np.float32),F.astype(np.int32),target_count=int(tris),agg=5)
        P=P.astype(float);g=np.stack([map_coordinates(v.f,(P+d).T,order=1,mode='nearest')-map_coordinates(v.f,(P-d).T,order=1,mode='nearest') for d in np.eye(3)*.9],1);N=g/(np.linalg.norm(g,axis=1)[:,None]+1e-9);W=v.lo+P*v.h
        a,b,c=(W[F[:,i]] for i in range(3))
        if (np.cross(b-a,c-a)*N[F[:,0]]).sum()<0:F=F[:,::-1]
        C=np.tile(H(col),(len(W),1))
        for ctr,r,cc,st in paint:
            w=np.exp(-(np.linalg.norm((W-A(*ctr))/r,axis=1))**2)*st;C=C*(1-w[:,None])+H(cc)*w[:,None]
        if shade:C=np.clip(C*shade(W)[:,None],0,1)
        s.p.append(dict(v=W,n=N,f=F,c=C,pm=pm,part=part,vol=v));return s
    def ao(s):
        lo=np.min([p['v'].min(0) for p in s.p],0)-.6;hi=np.max([p['v'].max(0) for p in s.p],0)+.6;h=.045;n=np.ceil((hi-lo)/h).astype(int);O=np.zeros(n,np.float32);ax=[lo[i]+np.arange(n[i])*h for i in range(3)]
        for p in s.p:
            v=p['vol'];q=tuple(slice(max(0,int((v.lo[i]-lo[i])/h)),min(n[i],int((v.ax[i][-1]-lo[i])/h)+1)) for i in range(3));g=np.meshgrid(*[ax[i][q[i]] for i in range(3)],indexing='ij');O[q]=np.maximum(O[q],(v.at(np.stack([x.ravel() for x in g],1)).reshape(g[0].shape)<0))
        for e in s.eyes:
            g=np.meshgrid(*ax,indexing='ij',sparse=True);O[(g[0]-e['c'][0])**2+(g[1]-e['c'][1])**2+(g[2]-e['c'][2])**2<e['r']**2]=1
        a=gaussian_filter(O,1.7),gaussian_filter(O,5)
        for p in s.p:
            sm=lambda G,d:map_coordinates(G,((p['v']+p['n']*d-lo)/h).T,order=1,mode='nearest');p['ao']=np.clip(1.14-1.15*sm(a[0],.085)-.55*sm(a[1],.24),.26,1)
    def out(s):
        s.ao();parts={}
        for nm in sorted({p['part'] for p in s.p}):
            L=[p for p in s.p if p['part']==nm];off=0;F=[]
            for p in L:F.append(p['f']+off);off+=len(p['v'])
            v=np.vstack([p['v'] for p in L]);n=np.vstack([p['n'] for p in L]);c=np.vstack([np.c_[p['c'],p['ao']] for p in L]);k=np.concatenate([np.full(len(p['v']),PMI.index(p['pm'])) for p in L]);f=np.vstack(F);print(s.n,nm,len(v),'sommets',len(f),'triangles')
            assert len(v)<65536;q=6/32767;parts[nm]=dict(n=len(v),i=len(f)*3,d=base64.b64encode((np.round(v/q).astype('<i2').tobytes()+np.round(np.c_[n,np.zeros(len(n))]*127).astype('i1').tobytes()+np.round(np.clip(c,0,1)*255).astype('u1').tobytes()+f.astype('<u2').tobytes()+k.astype('u1').tobytes())).decode())
        return dict(parts=parts,eyes=[{k:(list(map(float,v)) if hasattr(v,'__len__') and not isinstance(v,str) else v) for k,v in e.items()} for e in s.eyes])
PMI=['soft','skin','cloth','wool','hair','felt','leather','wood','stone','cake','glaze','steel','brass','paint','rubber','teeth','wet','leaf','knit']
LOD=.24
def vache(): # la vachette landaise du Festayre
    F=Fig('vache');b=V((-1.1,.0,-2.1),(1.1,3.2,2.5),.034);b.ell((0,1.55,-.2),(.58,.62,1.15)).ell((0,1.72,.62),(.52,.60,.62),.25).ell((0,1.62,-1.1),(.52,.55,.50),.2).cap((0,2.0,.9),(0,2.05,1.45),.34,.26,.2).ell((0,2.0,1.68),(.27,.27,.34),.12).ell((0,1.82,1.98),(.20,.17,.24),.12)
    for q in(-1,1):
        b.cap((q*.32,1.25,.72),(q*.34,.75,1.0),.20,.13,.1).cap((q*.34,.75,1.0),(q*.34,.22,.82),.12,.085,.05).cap((q*.32,1.35,-1.05),(q*.36,.80,-1.38),.25,.14,.1).cap((q*.36,.80,-1.38),(q*.36,.22,-1.18),.12,.085,.05).ell((q*.36,2.10,1.45),(.20,.08,.10),.05,rot(0,0,q*.3))
    b.tube(spl([A(0,1.95,-1.5),A(0,2.1,-1.8),A(.15,1.7,-2.0),A(.1,1.25,-1.9)],14),[.06,.04,.035]).disp(lambda x,y,z:.02*(noise(x,y,z,5)-.5));F.add(b,'#5a3420','felt',9000,'body',[((0,1.75,2.15),.22,'#d9b8a0',.8)],shade=lambda W:.7+.6*noise(*W.T,1.5))
    h=V((-1.1,1.9,1.0),(1.1,3.1,2.2),.02);[h.tube(spl([A(q*.18,2.22,1.55),A(q*.55,2.32,1.55),A(q*.82,2.60,1.68),A(q*.80,2.92,1.82)],14),[.085,.07,.045,.015]) for q in(-1,1)];[h.ell((q*o,.12,z),(.10,.12,.13)) for q in(-1,1) for o,z in((.34,.84),)];F.add(h,'#e9dcc0','teeth',2400)
    e=V((-.4,1.6,1.4),(.4,2.3,2.3),.016);[e.ell((q*.24,2.06,1.80),.055).ell((q*.08,1.84,2.20),(.035,.03,.03)) for q in(-1,1)];F.add(e,'#0d0a09','wet',600);r=V((-.45,1.6,.8),(.45,2.55,1.5),.02);r.tor((0,2.02,1.16),.335,.06,rot(.3,0,0));F.add(r,'#c11f2c','cloth',1400);return F
out=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','assets','vache.json')
json.dump(dict(vache=vache().out(),pm=PMI),open(out,'w'),separators=(',',':'));print(os.path.getsize(out)//1000,'ko')
