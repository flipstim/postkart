# Petits volumes sculptés en champs de distance : coiffes, accessoires.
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
