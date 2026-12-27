# Sculpture des pilotes en champs de distance, puis maillage.
# Sorties : ../assets/pilotes.json (léger) et ../assets/hd_<pilote>.json (détaillé).
# Usage : pip install numpy scipy scikit-image fast-simplification
#         python3 src/tools/sculpt.py            tous les pilotes
#         python3 src/tools/sculpt.py merlot     un seul en détaillé (les légers sont toujours refaits)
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
# --- éléments communs
TH=.55;U=A(0,np.cos(TH),np.sin(TH));NF=A(0,-np.sin(TH),np.cos(TH))
def hand(v,W,sd,s=1.,k=.03):
    X=A(sd,0,0);W=A(*W);palm=W+X*.115*s-NF*.055*s;M=np.stack([X,U,NF],1);v.ell(palm,(.085*s,.175*s,.125*s),k,M)
    for j in range(4):
        o=U*((j-1.5)*.088*s);r=(.047,.05,.049,.042)[j]*s;L=(3.5,3.9,3.7,3.1)[j];ph=np.linspace(.1,L,9);pts=[W+o+(np.cos(p)*X+np.sin(p)*NF)*(.108*s)+X*.01*s for p in ph];v.tube(pts,[r*1.08,r,r*.84],.012*s);v.ell(pts[2],r*1.17,.03*s)
    v.tube([palm-NF*.05*s+U*.05*s,W+X*.03*s-NF*.105*s+U*.13*s,W-X*.055*s-NF*.095*s+U*.20*s],[.06*s,.052*s,.04*s],.03*s);return palm-U*.12*s-NF*.05*s+X*.02*s
def folds(P,D,amp,fr,ph=0): # plis de tissu autour d'un point, dans une direction
    P=A(*P);D=A(*D)
    def fn(x,y,z):
        d=np.sqrt((x-P[0])**2+(y-P[1])**2+(z-P[2])**2);t=(x-P[0])*D[0]+(y-P[1])*D[1]+(z-P[2])*D[2];return amp*np.exp(-(d/.42)**2)*np.sin(t*fr+ph+2.4*noise(x,y,z,2.1))
    return fn
def eye(F,v,c,r,iris,lid,open_=.60,wide=1.0,tilt=0,k=.05,**o):
    c=A(*c);v.ell(c,r*1.17,k);sd=np.sign(c[0]);R=rot(0,0,tilt*sd);v.ell(c+A(0,-.02*r,r*.95),(r*.98*wide,r*open_,r*1.0),.022,R,op='s');v.ell(c,r*1.0,0,op='s');F.eyes.append(dict(c=c,r=r,iris=iris,lid=lid,**o))
def arc(v,pts,up=0,lift=0): # polyligne posée sur la surface du visage
    return [A(x,y,v.front(x,y)+lift) for x,y in pts]
sel=sys.argv[1:];LOD=1
# ============================================================ MAÏTÉ
def maite():
    F=Fig('maite');c=A(0,4.68,-.18);sk='#eeb491'
    h=V((-.95,3.6,-1.0),(.95,5.5,.8),.0175)
    h.ell(c+A(0,.10,-.04),(.575,.56,.56)).ell(c+A(0,-.20,.05),(.46,.42,.44),.22).ell(c+A(0,-.43,.21),(.17,.13,.15),.16)
    for q in(-1,1):h.ell(c+A(q*.27,-.17,.33),(.17,.15,.13),.14).ell(c+A(q*.2,.27,.42),(.2,.06,.09),.12,rot(0,0,-q*.12))
    h.cap((0,4.35,-.24),(0,3.72,-.36),.185,.21,.12)
    for q in(-1,1):eye(F,h,c+A(q*.205,.045,.385),.148,'#5a7d3c',sk,.57,1.06,.08,lash=1)
    h.cap(c+A(0,.10,.47),c+A(0,-.07,.555),.045,.06,.09).ell(c+A(0,-.095,.565),(.085,.07,.078),.06)
    for q in(-1,1):
        h.ell(c+A(q*.068,-.115,.53),(.045,.04,.045),.03).ell(c+A(q*.04,-.158,.575),(.022,.018,.028),.02,op='s')
        h.ell(c+A(q*.565,.0,-.06),(.05,.135,.095),.05,rot(0,q*.35,0)).ell(c+A(q*.60,.01,-.03),(.03,.085,.055),.03,rot(0,q*.35,0),op='s')
    m=[(-.20,4.405),(-.12,4.355),(0,4.335),(.12,4.355),(.20,4.405)];face=h.copy();ms=spl(arc(face,m),18);h.tube(ms+A(0,0,.012),[.012,.034,.036,.034,.012],.025,op='s')
    for q in(-1,1):h.ell(ms[0 if q<0 else -1]+A(q*.03,.01,.0),(.035,.045,.03),.04)
    F.add(h,sk,'skin',7000,'head',[(c+A(q*.30,-.13,.42),.17,'#e8785f',.62) for q in(-1,1)]+[(c+A(0,-.10,.62),.10,'#e58468',.55),(c+A(0,-.45,.33),.10,'#ee9d80',.3)]+[(c+A(q*.6,0,-.05),.13,'#e07f66',.5) for q in(-1,1)]+[(c+A(x,y,.53),.016,'#a9603c',.75) for x,y in((-.16,-.05),(-.21,-.09),(-.13,-.1),(-.25,-.04),(.16,-.05),(.22,-.08),(.13,-.11),(.26,-.05),(-.18,-.13),(.19,-.13))])
    l=V((-.4,4.1,0),(.4,4.6,.6),.009);up=spl(arc(face,[(-.185,4.40),(-.10,4.378),(-.035,4.388),(0,4.378),(.035,4.388),(.10,4.378),(.185,4.40)]),20)
    l.tube(up+A(0,.006,-.004),[.008,.027,.032,.028,.032,.027,.008]);lo=spl(arc(face,[(-.165,4.385),(-.08,4.327),(0,4.31),(.08,4.327),(.165,4.385)]),18);l.tube(lo+A(0,-.012,-.002),[.008,.030,.040,.030,.008]);F.add(l,'#c4514b','wet',1500,'head')
    d=V((-.35,4.2,.0),(.35,4.5,.6),.012);d.tube(ms+A(0,.002,-.012),[.01,.028,.03,.028,.01]);F.add(d,'#fff6ea','teeth',500,'head')
    b=V((-.5,4.75,0),(.5,5.15,.7),.010)
    for q in(-1,1):
        p=arc(face,[(q*.075,4.915),(q*.19,4.965),(q*.33,4.925)],lift=.012);b.lock(p,.030,.008,3,2.5)
    F.add(b,'#5b2b18','hair',1100,'head')
    # cheveux : calotte à mèches, raie, tresses
    g=V((-.98,3.9,-1.05),(.98,5.45,.62),.0185);g.ell(c+A(0,.12,-.07),(.635,.60,.60)).cut(lambda x,y,z:-(y-(4.86+.25*np.clip(z+.02,0,1)-.75*np.clip(-z,0,.6))),.05)
    g.disp(lambda x,y,z:.020*np.sin(26*np.arctan2(x,z+.35)+5*y)+.012*np.sin(61*np.arctan2(x,z+.35)-7*y))
    for q in(-1,1):
        for i in range(6):
            a=i/5;g.lock([A(q*.02,5.12-.03*i,.40-.05*i),A(q*(.26+.05*a),5.06-.10*a,.40-.16*a),A(q*(.52+.03*a),4.80-.05*a,.12-.2*a),A(q*.60,4.52,-.12-.05*a)],.062,.012,3,1.6,.02,i)
        g.lock([A(q*.50,4.86,.22),A(q*.57,4.62,.24),A(q*.52,4.42,.27),A(q*.56,4.30,.24)],.026,.004,2,2)
    F.add(g,'#8a3f20','hair',8000,'head',shade=lambda W:.72+.55*noise(W[:,0]*3,W[:,1]*.6,W[:,2]*3,4))
    t=V((-1.05,3.0,-.9),(1.05,4.75,.55),.0165)
    for q in(-1,1):
        n=70;u=np.linspace(0,1,n);base=spl([A(q*.60,4.52,-.12),A(q*.69,4.22,-.02),A(q*.62,3.86,.22),A(q*.50,3.55,.33)],n);tp=1-.35*u
        for j in range(3):
            a=u*21+j*2*np.pi/3;P=base+np.stack([np.sin(a)*.082*tp,0*a,np.sin(2*a)*.05*tp],1);t.tube(P,[.083,.07,.055],.004)
        e=base[-1];[t.lock([e,e+A(q*.02*j-.0,-.12,.03+.02*j),e+A(q*(.03*j-.02),-.25,.02)],.034,.004,2,1.5) for j in(-1,0,1)]
    t.disp(lambda x,y,z:.006*np.sin(95*x+40*y)+.006*np.sin(85*z-50*y));F.add(t,'#8a3f20','hair',7000,'head',shade=lambda W:.75+.5*noise(W[:,0]*3,W[:,1],W[:,2]*3,5))
    r=V((-.9,3.35,.0),(.9,3.75,.6),.014)
    for q in(-1,1):
        e=A(q*.50,3.55,.33);r.tor(e,.075,.030,rot(1.35,0,0));[r.ell(e+A(s*.09,.02,.06),(.075,.05,.028),.015,rot(0,0,s*.4)) for s in(-1,1)];r.ell(e+A(0,0,.075),.032)
    F.add(r,'#c3262f','cloth',1500,'head')
    # béret feutré
    k=V((-1.15,4.85,-1.3),(1.15,5.75,.75),.02);R=rot(-.10,0,-.16);kc=c+A(.10,.60,-.12);k.ell(kc,(.90,.235,.83),0,R).ell(kc+A(0,-.12,0),(.66,.16,.63),.14,R).disp(lambda x,y,z:.016*np.sin(9*np.arctan2(x-.1,z+.3)+3*noise(x,y,z,1.4))*np.clip((np.hypot(x-.1,z+.3)-.3)*2,0,1)+.022*(noise(x,y,z,2.2)-.5))
    k.cap(kc+A(.02,.2,0),kc+A(.07,.35,.02),.030,.022,.04);F.add(k,'#233a68','felt',5000,'head',shade=lambda W:.85+.3*noise(*W.T,6))
    w=V((-.85,4.8,-1.0),(.85,5.35,.65),.02);w.tor(kc+A(-.02,-.215,.0),.60,.052,R@rot(np.pi/2,0,0),fl=.62);F.add(w,'#1b1c22','leather',1700,'head')
    # corps
    s=V((-1.05,2.7,-1.15),(1.05,4.15,1.15),.021)
    for q in(-1,1):
        sh,el,wp=A(q*.47,3.80,-.32),A(q*.80,3.42,.08),A(q*.42,3.6,.9)+A(q*.13,-.17,-.12);s.cap(sh,el,.20,.165,.08).cap(el,wp,.165,.115,.07).tor(wp+A(q*.005,.0,-.02),.085,.042,rot(-.3,q*.45,0),.02)
        s.disp(folds(el,(q*.4,-.5,.8),.022,30)).disp(folds(sh+A(q*.05,-.1,.1),(q*.7,-.7,.2),.02,26,1))
    s.ell((0,3.45,-.36),(.44,.52,.36),.08);F.add(s,'#f3ead8','cloth',6000)
    a=V((-.95,2.85,-1.1),(.95,3.0+1.15,.55),.0185);a.ell((0,3.38,-.38),(.56,.60,.47)).ell((0,3.84,-.38),(.48,.17,.38),.1).cut(lambda x,y,z:-(np.abs(x)-.13-.16*np.clip(y-3.4,0,1)+np.where(z<-.1,9,0)),.04)
    for q in(-1,1):a.ell((q*.56,3.76,-.3),(.17,.21,.22),.03,op='s')
    pts=rng.uniform((-.9,2.8,-1.1),(.9,4.1,.5),(1500,3));T=cKDTree(pts)
    def wool(x,y,z):
        X,Y,Z=np.broadcast_arrays(x,y,z);d,_=T.query(np.stack([X.ravel(),Y.ravel(),Z.ravel()],1),workers=-1);return -(np.sqrt(np.clip(1-(d.reshape(X.shape)/.15)**2,0,1))*.105)
    a.disp(wool);F.add(a,'#f4ead6','wool',10000,shade=lambda W:.90+.22*noise(*W.T,7))
    f=V((-.55,3.6,-.85),(.55,4.15,.35),.0165);f.tor((0,3.93,-.33),.25,.085,rot(np.pi/2-.18,0,0)).disp(lambda x,y,z:.018*np.sin(17*np.arctan2(x,z+.33)+14*y));f.ell((.03,3.80,.0),(.10,.085,.075),.04).tube([A(.03,3.8,.02),A(-.06,3.68,.10),A(-.12,3.62,.09)],[.05,.075,.05],.02).tube([A(.05,3.8,.02),A(.13,3.69,.10),A(.18,3.62,.08)],[.05,.075,.05],.02);F.add(f,'#c3262f','cloth',3000)
    m=V((-.75,3.2,.55),(.75,3.95,1.2),.0125)
    for q in(-1,1):
        W=A(q*.42,3.6,.9);wr=hand(m,W,q);m.cap(wr,A(q*.55,3.43,.78),.085,.09,.05)
    F.add(m,sk,'skin',5000,paint=[(A(q*.35,3.6,1.0),.13,'#e58a6e',.4) for q in(-1,1)])
    p=V((-.7,2.75,-.8),(.7,3.35,1.5),.021)
    for q in(-1,1):p.cap((q*.2,3.08,-.35),(q*.27,3.16,.42),.215,.175,.08).cap((q*.27,3.16,.42),(q*.29,2.98,1.0),.17,.12,.05).disp(folds((q*.27,3.16,.42),(0,.3,1),.022,28))
    F.add(p,'#3b5580','knit',3600);o=V((-.6,2.78,.75),(.6,3.3,1.55),.0175)
    for q in(-1,1):o.cap((q*.29,3.02,.92),(q*.29,2.95,1.06),.135,.125,.04).ell((q*.30,2.96,1.22),(.135,.115,.25),.07).disp(lambda x,y,z:.006*np.sin(70*z))
    F.add(o,'#7b4a2a','leather',2400);return F
# ============================================================ GROS PACK
def pack():
    F=Fig('pack');c=A(0,4.02,-.16);sk='#dd9c76'
    h=V((-1.1,2.9,-1.1),(1.1,4.95,1.0),.021);h.ell(c+A(0,.12,-.05),(.70,.66,.66)).ell(c+A(0,-.22,.08),(.62,.46,.54),.22).ell(c+A(0,-.50,.26),(.33,.19,.24),.16).cap((0,3.6,-.22),(0,3.05,-.32),.44,.52,.18)
    for q in(-1,1):h.ell(c+A(q*.34,-.13,.42),(.20,.17,.15),.12).ell(c+A(q*.24,.275,.52),(.26,.085,.12),.10,rot(0,0,q*.16)).ell(c+A(q*.52,-.38,.10),(.17,.17,.22),.14)
    for q in(-1,1):eye(F,h,c+A(q*.235,.085,.505),.135,'#4a86b8',sk,.52,1.05,-.10)
    h.tube([c+A(.0,.17,.60),c+A(.045,.06,.68),c+A(-.03,-.05,.74),c+A(-.015,-.12,.77)],[.075,.10,.10,.12],.08)
    for q in(-1,1):h.ell(c+A(q*.115-.01,-.14,.68),(.085,.075,.09),.05).ell(c+A(q*.065-.01,-.205,.74),(.035,.026,.04),.02,op='s').ell(c+A(q*.70,-.02,-.06),(.10,.20,.15),.06,rot(0,q*.3,0)).ell(c+A(q*.76,.04,.0),(.06,.07,.06),.05).ell(c+A(q*.79,-.05,-.02),(.035,.06,.045),.03,op='s')
    face=h.copy();h.ell(c+A(.03,-.375,.60),(.25,.085,.22),.03,rot(0,0,.10),op='s').cap(c+A(-.36,.42,.52),c+A(-.27,.27,.60),.012,.012,.015,op='s')
    F.add(h,sk,'skin',7600,'head',[(c+A(q*.36,-.12,.55),.22,'#cf5f47',.5) for q in(-1,1)]+[(c+A(-.01,-.13,.85),.17,'#cb5440',.6)]+[(c+A(q*.75,0,0),.17,'#cc5f4a',.55) for q in(-1,1)]+[(c+A(0,-.45,.3),.45,'#8d6a56',.40)])
    d=V((-.4,3.35,-.1),(.45,3.95,.75),.016);d.ell(c+A(.03,-.375,.42),(.27,.12,.20));F.add(d,'#4a1512','wet',600,'head')
    t=V((-.35,3.5,.1),(.4,3.8,.75),.011);R=rot(0,0,.10)
    for i in range(6):
        x=(i-2.5)*.078;p=R@A(x,.045,0);zz=.60-1.1*x*x
        if i!=3:t.box(c+A(.03,-.375,0)+p+A(0,0,zz),(.036,.048,.03),.014,rot(0,x*2,.1))
        p=R@A(x*.93,-.058,0);t.box(c+A(.03,-.375,0)+p+A(0,0,zz-.02),(.033,.034,.03),.012,rot(0,x*2,.1))
    F.add(t,'#f5ecd6','teeth',1500,'head')
    # moustache, barbe et sourcils en mèches
    b=V((-1.0,2.95,-.35),(1.0,4.6,1.05),.0185)
    for q in(-1,1):
        for i in range(5):y=i*.028;b.lock([c+A(q*.02,-.225-y*.5,.76-i*.012),c+A(q*(.17+.01*i),-.27-y,.735-i*.02),c+A(q*(.33+.015*i),-.36-y,.62-i*.02),c+A(q*(.42-.02*i),-.29-y*2,.55)],.052,.006,3,1.8,.012,i)
        for i in range(5):b.lock(arc(face,[(q*(.07+.025*i),4.32+.012*(i%2)-.012*i),(q*(.17+.03*i),4.375-.014*i),(q*(.30+.022*i),4.36-.03*i)],lift=.022),.038,.006,3,2,.01,i)
    n=0
    for ring,(ay,ln) in enumerate([(-.50,.30),(-.44,.34),(-.36,.30)]):
        for i in range(13):
            a=(i-6)/6*1.35+ring*.07;d0=A(np.sin(a),0,np.cos(a));p0=c+A(0,ay+.22*abs(np.sin(a))**2,.02);s0=face.side(p0,d0)
            if abs(a)<.55 and ring==2:continue
            tip=s0+A(np.sin(a)*.05,-ln*(1-.35*abs(np.sin(a))),.06*np.cos(a));b.lock([s0-d0*.02,s0+d0*.07+A(0,-ln*.3,0),tip+d0*.05,tip+A(.05*np.sin(n*2.3),-.03,0)],.085,.008,3,2.4,.012,n);n+=1
    F.add(b,'#5d3018','hair',13000,'head',shade=lambda W:.70+.6*noise(W[:,0]*2,W[:,1]*.7,W[:,2]*2,5))
    # casque de mêlée rembourré
    k=V((-1.1,3.35,-1.15),(1.1,5.05,.75),.0195);k.ell(c+A(0,.15,-.08),(.80,.76,.75))
    k.cut(lambda x,y,z:-(y-(4.44-.95*np.clip(-(z-.28),0,.55)-.0*x)),.05)
    for q in(-1,1):k.ell(c+A(q*.74,-.06,-.05),(.13,.31,.27),.08)
    def pads(x,y,z):
        X,Y,Z=np.broadcast_arrays(x,y-4.15,z+.24);th=np.arctan2(X,Z);el=np.arctan2(Y,np.hypot(X,Z));g=np.minimum(abs(np.sin(th*4)),1);e=abs(np.sin(el*4.2+.4));return .055*np.exp(-(np.minimum(g*np.cos(np.clip(el,-1.4,1.4)),e)/.17)**2)*(el<1.35)
    k.disp(pads)
    for q in(-1,1):k.ell(c+A(q*.90,-.03,-.02),(.10,.13,.13),.04,op='s')
    F.add(k,'#20262e','leather',7500,'head')
    j=V((-1.0,3.3,-.6),(1.0,4.2,.6),.016)
    for q in(-1,1):j.tube(spl([c+A(q*.80,-.18,.02),c+A(q*.72,-.50,.12),c+A(q*.42,-.72,.30)],14),.038)
    F.add(j,'#d9a520','cloth',900,'head')
    # maillot cerclé : le même volume, tranché en bandes
    s=V((-1.75,1.25,-1.4),(1.75,3.75,1.25),.0285);s.ell((0,2.25,-.36),(1.02,.92,.82)).ell((0,2.0,-.12),(.93,.62,.80),.2).ell((0,3.02,-.38),(1.02,.44,.62),.25)
    EL=[];WR=[]
    for q in(-1,1):
        sh,el,wp=A(q*.98,3.02,-.34),A(q*1.32,2.38,.18),A(q*.50,2.35,1.15)+A(q*.26,-.20,-.22);EL.append(el);WR.append(wp);s.ell(sh,(.36,.38,.37),.14).cap(sh,A(q*1.24,2.56,.06),.35,.31,.1)
    for q in(-1,1):s.disp(folds((q*.9,2.75,.1),(q*.6,-.7,.3),.035,17)).disp(folds((q*.75,2.0,.45),(q*.3,.9,.2),.03,19)).disp(folds((q*.6,2.2,-1.05),(q*.5,.8,.0),.03,16,2))
    s.disp(lambda x,y,z:.02*np.sin(24*y+4*noise(x,y,z,1.3))*np.exp(-((y-1.72)/.2)**2));full=s
    YS=[1.2,1.62,2.02,2.42,2.82,3.8]
    for i in range(5):
        z=full.copy();lo,hi=YS[i],YS[i+1];q0=max(0,int((lo-.1-z.lo[1])/z.h));q1=min(z.f.shape[1],int((hi+.1-z.lo[1])/z.h)+1);o=object.__new__(V);o.h=z.h;o.lo=z.lo+A(0,q0*z.h,0);o.ax=[z.ax[0],z.ax[1][q0:q1],z.ax[2]];o.f=z.f[:,q0:q1].copy();o.cut(lambda x,y,w:np.maximum(lo-y,y-hi)*(1. if True else 0)+(.012 if i%2 else 0));F.add(o,'#ece2cc' if i%2 else '#a01c27','knit',4200 if i in(1,2,3) else 5200)
    g=V((-.85,2.95,-1.1),(.85,3.65,.55),.018);g.tor((0,3.28,-.30),.52,.085,rot(np.pi/2-.16,0,0),fl=.55).disp(lambda x,y,z:.01*np.sin(30*y));F.add(g,'#ece2cc','cloth',2200)
    u=V((-1.75,1.9,-.3),(1.75,2.95,1.35),.02)
    for q,el,wp in zip((-1,1),EL,WR):
        m0=A(q*1.24,2.56,.06);dirr=(el-m0)/np.linalg.norm(el-m0);u.tor(m0+dirr*.05,.265,.055,rot(1.2,q*.6,0),fl=.7)
    F.add(u,'#ece2cc','cloth',1800)
    a=V((-1.75,1.8,-.2),(1.75,2.85,1.65),.0195)
    for q,el,wp in zip((-1,1),EL,WR):
        a.cap(A(q*1.24,2.56,.06),el,.25,.235,.05);md=el*.6+wp*.4;a.cap(el,wp,.225,.145,.06).ell(md+A(q*.05,.02,-.03),(.23,.20,.27),.10).ell(el+A(q*.05,-.05,-.10),.13,.08);hand(a,A(q*.5,2.35,1.15),q,1.62,.05)
    F.add(a,sk,'skin',8500,paint=[(A(q*.38,2.35,1.3),.2,'#cc6b52',.42) for q in(-1,1)]+[(e,.22,'#c9735b',.4) for e in EL])
    v=V((-1.1,1.8,.6),(1.1,2.5,1.15),.016)
    for q,wp in zip((-1,1),WR):
        for i in range(3):v.tor(wp+A(q*.035*(i-1),-.0*i,-.05*(i-1)-.03),.145,.037,rot(-.25,q*.62,0),.01)
    F.add(v,'#f7f3ea','cloth',1700)
    p=V((-1.05,1.05,-1.0),(1.05,1.95,1.05),.026);[p.cap((q*.42,1.52,-.4),(q*.62,1.62,.45),.42,.36,.12) for q in(-1,1)];p.ell((0,1.5,-.45),(.85,.42,.55),.12);[p.disp(folds((q*.55,1.6,.2),(0,.2,1),.03,19)) for q in(-1,1)];F.add(p,'#f0eadc','cloth',3400)
    o=V((-1.15,1.0,.35),(1.15,2.0,1.95),.0205);[o.cap((q*.62,1.60,.40),(q*.66,1.62,.86),.275,.25,.05).ell((q*.66,1.66,.86),(.24,.22,.22),.08) for q in(-1,1)];F.add(o,sk,'skin',2200)
    e=V((-1.1,1.0,.8),(1.1,1.9,2.1),.0205);[e.cap((q*.66,1.58,.94),(q*.64,1.36,1.55),.255,.17,.05).tor((q*.66,1.58,.95),.215,.055,rot(.38,0,0)) for q in(-1,1)];e.disp(lambda x,y,z:.005*np.sin(80*x));F.add(e,'#a01c27','knit',2600)
    return F
# ============================================================ CANELÉ
def canele():
    F=Fig('canele');c0='#7f4a28';rad=lambda y:1.17+(y-1.65)/2*(-.30)
    def flu(x,y,z,e=0):
        X,Y,Z=np.broadcast_arrays(x,y,z);th=np.arctan2(X,Z);r=np.hypot(X,Z);R=rad(Y)*(1+.030)+.085*(np.abs(np.cos(6*th+np.pi/2))**.75-.55)+e
        d=np.maximum(r-R,np.abs(Y-2.62)-1.02);q=np.maximum(.16-abs((r-R)-(np.abs(Y-2.62)-1.02)),0)/.16;return (d+q*q*.04)*.85
    b=V((-1.45,1.5,-1.45),(1.45,3.95,1.75),.0265);b.f=np.minimum(flu(*b.P()),.45).astype(np.float32);b.ell((0,3.74,0),(.62,.20,.62),.10,op='s')
    # visage : lisser l'avant puis modeler
    b.ell((0,2.84,.62),(.60,.56,.42),.13)
    for q in(-1,1):b.ell((q*.52,2.52,.86),(.23,.20,.17),.13).ell((q*.30,3.36,.80),(.29,.095,.15),.09,rot(0,0,q*.22))
    for q in(-1,1):eye(F,b,(q*.285,3.02,.90),.225,'#c98a1e',c0,.76,1.0,-.10,k=.07)
    b.ell((0,2.74,1.04),(.115,.10,.10),.08)
    m=[(-.36,2.47),(-.19,2.33),(0,2.29),(.19,2.33),(.36,2.47)];face=b.copy();ms=spl(arc(face,m),20);b.tube(ms+A(0,.02,.0),[.03,.09,.115,.09,.03],.035,op='s')
    pts=rng.uniform((-1.4,1.5,-1.4),(1.4,3.9,1.5),(2400,3));T=cKDTree(pts)
    def pits(x,y,z):
        X,Y,Z=np.broadcast_arrays(x,y,z);d,i=T.query(np.stack([X.ravel(),Y.ravel(),Z.ravel()],1),workers=-1);r=.035+.045*((i*7919%100)/100);return (np.clip(1-(d/r)**2,0,1)*.016).reshape(X.shape)*(np.hypot(X,(Y-2.85))>.62)+.03*(noise(X,Y,Z,3)-.5)
    b.disp(pits)
    def crust(W):
        th=np.arctan2(W[:,0],W[:,2]);rg=np.abs(np.cos(6*th+np.pi/2))**.75;f=np.exp(-((W[:,0]/.75)**2+((W[:,1]-2.8)/.7)**2))*(W[:,2]>.4);return np.clip((.92-.62*rg*(1-f)-.30*np.clip(W[:,1]-3.2,0,1)+.34*f)*(.78+.44*noise(*W.T,3.3)),.22,1.5)
    F.add(b,c0,'cake',15000,'head',[(A(q*.52,2.5,1.0),.22,'#d9774a',.6) for q in(-1,1)],shade=crust)
    d=V((-.55,2.1,.45),(.55,2.65,1.2),.0145);d.tube(ms+A(0,.02,-.13),[.03,.10,.125,.10,.03]);F.add(d,'#3a0f0c','wet',700,'head')
    t=V((-.5,2.1,.5),(.5,2.65,1.25),.0125)
    for i in range(7):
        x=(i-3)*.075;t.box((x,2.405+1.05*x*x*.9-.0,face.front(x,2.40)-.045),(.034,.045,.03),.014,rot(0,x*1.3,x*-.9))
    F.add(t,'#fff7e6','teeth',1200,'head');g=V((-.3,2.1,.5),(.3,2.45,1.2),.013);g.ell((.02,2.265,face.front(0,2.3)-.10),(.14,.055,.11));F.add(g,'#d8655c','wet',400,'head')
    e=V((-.75,3.15,.5),(.75,3.65,1.3),.014)
    for q in(-1,1):e.tube(arc(face,[(q*.10,3.25),(q*.28,3.36),(q*.50,3.41)],lift=.03),[.05,.066,.02])
    F.add(e,'#3a1a0c','cake',1000,'head')
    # nappage de caramel
    k=V((-1.25,2.6,-1.25),(1.25,3.95,1.35),.024);k.f=np.minimum(flu(*k.P(),e=.045),.45).astype(np.float32);k.ell((0,3.77,0),(.56,.17,.56),.10,op='s')
    def drip(x,y,z):
        X,Y,Z=np.broadcast_arrays(x,y,z);th=np.arctan2(X,Z);fr=np.exp(-(th/.75)**2);L=.17+.20*np.clip(np.sin(7*th+1),0,1)**2+.32*np.clip(np.sin(5*th+2.2),0,1)**5;return (3.63-L*(1-.62*fr))-Y
    k.cut(drip,.09);F.add(k,'#b4570f','glaze',6000,'head')
    # lunettes de pilote relevées
    l=V((-1.25,3.2,-1.25),(1.25,3.75,1.45),.02);l.tor((0,3.52,0),1.015,.036,rot(np.pi/2+.10,0,0),fl=.45);F.add(l,'#4a2a18','leather',1700,'head')
    # bras, mains
    a=V((-1.5,1.75,-.35),(1.5,2.75,1.75),.0175)
    for q in(-1,1):
        W=A(q*.40,2.12,1.35);wr=hand(a,W,q,1.2,.04);el=A(q*1.18,2.12,.75);a.cap((q*.98,2.45,.25),el,.17,.14,.06).cap(el,wr,.14,.105,.05)
    a.disp(lambda x,y,z:.014*(noise(x,y,z,9)-.5));F.add(a,'#82492a','cake',6500,shade=lambda W:.85+.4*noise(*W.T,4));return F
# ============================================================ corps et visages communs
def visage(F,c,S,sk,o):
    c=A(*c);E=lambda x,y,z:c+A(x,y,z)*S;h=V(c-A(1.0,1.15,.95)*S,c+A(1.0,.85,1.05)*S,.0185*S**.7);jw,jh=o.get('jaw',(.46,.42))
    h.ell(E(0,.10,-.04),A(.565,.56,.56)*S).ell(E(0,-.20,.05),A(jw,jh,.45)*S,.22*S).ell(E(0,-.44-o.get('chin',0),.22),A(.19,.14,.15)*S,.15*S)
    ch=o.get('cheek',1)
    for q in(-1,1):h.ell(E(q*.28,-.17,.33),A(.17,.15,.13)*S*ch,.14*S).ell(E(q*.21,.265,.42),A(.22,.065,.10)*S,.11*S,rot(0,0,-q*o.get('br',.05)))
    h.cap(E(0,-.33,-.06),E(0,-1.05,-.18),.20*S*o.get('neck',1),.23*S*o.get('neck',1),.12*S);er=o.get('er',.142)*S
    for q in(-1,1):eye(F,h,E(q*.21,.05,.385),er,o['iris'],sk,o.get('open',.56),1.05,o.get('tilt',.03),lash=o.get('lash',0))
    nl,nw=o.get('nose',(1,1));h.cap(E(0,.12,.47),E(0,-.07,.56+.03*nl),.05*S*nw,.068*S*nw,.09*S).ell(E(0,-.10,.565+.045*nl),A(.088*nw,.075*nw,.085*nl)*S,.06*S)
    for q in(-1,1):h.ell(E(q*.072*nw,-.118,.53),A(.05*nw,.044*nw,.05)*S,.03*S).ell(E(q*.042*nw,-.165,.575),A(.022,.018,.028)*S,.02*S,op='s').ell(E(q*.56,0,-.06),A(.055,.14,.10)*S,.05*S,rot(0,q*.35,0)).ell(E(q*.60,.01,-.03),A(.03,.085,.055)*S,.03*S,rot(0,q*.35,0),op='s')
    if o.get('rides'):
        for j in range(3):h.tube(spl([E(-.3,.36+.075*j,.36-.05*j),E(0,.385+.075*j,.50-.06*j),E(.3,.36+.075*j,.36-.05*j)],10),.012*S,.03*S,op='s')
        for q in(-1,1):h.cap(E(q*.15,-.10,.56),E(q*.30,-.33,.44),.014*S,.012*S,.05*S,op='s')
    face=h.copy();mw=o.get('mouth',.21);my=-.31;m=[(c[0]+x*S,c[1]+y*S) for x,y in((-mw,my+.045),(-mw*.55,my-.012),(0,my-.03),(mw*.55,my-.012),(mw,my+.045))];ms=spl(arc(face,m),18);g=o.get('grin',.036)
    if not o.get('nomouth'):
        h.tube(ms+A(0,0,.012*S),A(.3,.9,1,.9,.3)*g*S,.025*S,op='s')
        for q in(-1,1):h.ell(ms[0 if q<0 else -1]+A(q*.03,.01,0)*S,A(.035,.045,.03)*S,.04*S)
    P=[(E(q*.31,-.13,.42),.17*S,o.get('blush','#e8785f'),o.get('bk',.45)) for q in(-1,1)]+[(E(0,-.10,.62),.10*S,o.get('blush','#e58468'),o.get('nk',.45))]+[(E(q*.6,0,-.05),.13*S,o.get('blush','#e07f66'),.4) for q in(-1,1)]+o.get('paint',[])
    F.add(h,sk,'skin',7000,'head',P)
    if not o.get('nomouth'):
        l=V(c-A(.4,.55,-.1)*S,c+A(.4,-.1,.8)*S,.010*S);k=g/.036;x0=c[0]
        up=ms+A(0,(.022*k),.0)*S;lo=ms+A(0,-(.024*k),-.002)*S;l.tube(up,A(.008,.022,.026,.022,.008)*S*o.get('lip',1));l.tube(lo,A(.008,.026,.034,.026,.008)*S*o.get('lip',1));F.add(l,o['lipc'],'wet' if o.get('lash') else 'skin',1500,'head')
        d=V(c-A(.4,.55,.25)*S,c+A(.4,-.1,.75)*S,.013*S);d.tube(ms+A(0,0,-.055-g*1.35)*S,A(.4,1.1,1.25,1.1,.4)*g*S);F.add(d,'#4a1512','wet',500,'head')
        t=V(c-A(.4,.5,.1)*S,c+A(.4,-.15,.75)*S,.0095*S)
        for i in range(8):
            u=(i-3.5)/3.5;x=u*mw*.66;yy=np.interp(x*S+x0,ms[:,0],ms[:,1])+g*S*.42;zz=np.interp(x*S+x0,ms[:,0],ms[:,2]);t.box((x0+x*S,yy,zz-(.022+.030*abs(u)**3)*S),A(mw*.105 if i in(3,4) else mw*.088,g*.70,.024)*S,.010*S,rot(0,u*.5,0))
        F.add(t,'#fbf4e6','teeth',1300,'head')
    b=V(c+A(-.5,.08,.1)*S,c+A(.5,.55,.8)*S,.0115*S);bw=o.get('brow',1)
    for q in(-1,1):b.lock(arc(face,[(c[0]+q*.075*S,c[1]+(.262-o.get('br',.05)*.5)*S),(c[0]+q*.20*S,c[1]+.292*S),(c[0]+q*.35*S,c[1]+.245*S)],lift=.014*S),.032*S*bw,.007*S,4,2.5)
    F.add(b,o['browc'],'hair',1300,'head');return face,E
def corps(F,o):
    # épaules sh, coudes el, volant W, hanches et jambes
    sx,sy,sz=o['sh'];ex,ey,ez=o['el'];wy,wz,R=o['wheel'];k=o.get('k',1);sk=o['skin'];hs=o.get('hs',1.1);slv=o['sleeve'];col=o['shirt'];b=o['torso']
    s=V((-(ex+.6),b[1]-b[4]-.35,sz-.95),(ex+.6,sy+.55,wz+.3),.0225);s.ell((0,b[1],b[2]),(b[3],b[4],b[5])).ell((0,sy+.02,sz),(sx*1.02,.24*k,.30*k),.16)
    if o.get('belly'):s.ell(o['belly'][:3],o['belly'][3],.2)
    WR=[]
    for q in(-1,1):
        sh,el,wp=A(q*sx,sy,sz),A(q*ex,ey,ez),A(q*(R+.135*hs),wy-.17*hs,wz-.12*hs);WR.append(wp);ar=o.get('arm',.19)*k;s.ell(sh,(ar*1.18,ar*1.2,ar*1.2),.1);e2=sh+(el-sh)*slv if slv<1 else el;s.cap(sh,e2,ar*1.1,ar*(1.12 if slv<1 else .92),.08)
        if slv>=1:s.cap(el,wp,ar*.92,ar*.62,.06).tor(wp,ar*.60,.035*k,rot(-.3,q*.45,0),.02).disp(folds(el,(q*.4,-.5,.8),.022,30))
        else:s.tor(e2,ar*1.10,.022,rot(1.2,q*.6,0),.02)
        s.disp(folds(sh+A(q*.05,-.12,.1),(q*.7,-.7,.2),.020,24,1)).disp(folds((q*b[3]*.7,b[1]-.05,b[2]+b[5]*.7),(q*.3,.9,.2),.018,22)).disp(folds((q*b[3]*.55,b[1]-.1,b[2]-b[5]*.8),(q*.5,.8,0),.020,19,2))
    F.add(s,col,o.get('cloth','cloth'),9000)
    m=V((-(ex+.4),wy-.75,min(sz,ez)-.35),(ex+.4,sy+.15,wz+.45),.0165)
    for q,wp in zip((-1,1),WR):
        sh,el=A(q*sx,sy,sz),A(q*ex,ey,ez);wr=hand(m,A(q*R,wy,wz),q,hs,.035)
        if slv<1:ar=o.get('arm',.19)*k*.82;m.cap(sh+(el-sh)*slv*.85,el,ar,ar*.9,.05).cap(el,wr,ar*.92,.098*hs,.06).ell(el*.62+wr*.38,(ar*1.0,ar*.95,ar*1.15),.1)
        else:m.cap(wr,A(q*(R+.13*hs),wy-.17*hs,wz-.12*hs),.085*hs,.09*hs,.05)
    F.add(m,sk,'skin',7000,paint=[(A(q*R*.82,wy,wz+.1),.14,o.get('blush','#e58a6e'),.3) for q in(-1,1)])
    if 'hip' in o:
        hy,hz,kz,fz=o['hip'];p=V((-.95*k,hy-.55,hz-.65),(.95*k,hy+.55,fz+.25),.0235)
        for q in(-1,1):p.cap((q*.21*k,hy,hz),(q*.33*k,hy+.12,kz),.245*k,.19*k,.09).cap((q*.33*k,hy+.12,kz),(q*.34*k,hy-.12,fz),.19*k,.145*k,.05).disp(folds((q*.33*k,hy+.12,kz),(0,.3,1),.024,26)).tor((q*.34*k,hy-.115,fz-.02),.125*k,.03,rot(-.4,0,0),.02)
        p.ell((0,hy+.02,hz-.05),(.48*k,.30*k,.36*k),.12);F.add(p,o['pants'],'cloth',4800);f=V((-.7*k,hy-.45,fz-.25),(.7*k,hy+.25,fz+.65),.0185)
        for q in(-1,1):f.cap((q*.34*k,hy-.12,fz),(q*.34*k,hy-.20,fz+.14),.105*k,.115*k,.04).ell((q*.35*k,hy-.20,fz+.30),(.125*k,.10*k,.25*k),.06)
        F.add(f,o['shoe'],'cloth',1800);u=V((-.7*k,hy-.5,fz-.1),(.7*k,hy,fz+.7),.019)
        for q in(-1,1):u.box((q*.35*k,hy-.295*k-.01,fz+.24),(.125*k,.032,.29*k),.03).disp(lambda x,y,z:.005*np.sin(90*z))
        F.add(u,o.get('sole','#c9a066'),'wood',900)
def boucles(g,c,S,n,amp,mask,r=(.09,.13),seed=1,sq=(1,1,1)): # chevelure bouclée
    R=np.random.default_rng(seed)
    for i in range(n):
        y=1-(i+.5)/n*1.75;a=i*2.39996;rr=np.sqrt(max(0,1-y*y));d=A(np.sin(a)*rr,y,np.cos(a)*rr)
        if not mask(d):continue
        p=c+d*A(*sq)*amp*S;t=np.cross(d,A(0,1,.2));t/=np.linalg.norm(t)+1e-9;b=np.cross(d,t);q=R.uniform(*r)*S;w=np.linspace(0,7.5,14)+R.uniform(0,6);sp=np.linspace(1,.25,14)[:,None];P=p+(t*np.cos(w)[:,None]+b*np.sin(w)[:,None])*q*sp+d*np.linspace(0,.09,14)[:,None]*S;g.tube(P,[q*.52,q*.45,q*.3])
# ============================================================ FESTAYRE
def festayre():
    F=Fig('festayre');c=A(0,3.98,-.30);S=1.04;sk='#dfa27c'
    face,E=visage(F,c,S,sk,dict(iris='#6b4423',jaw=(.47,.43),chin=.03,nose=(1.15,1.05),grin=.062,mouth=.25,lipc='#bb6350',lip=.85,browc='#2c1a12',brow=1.0,br=-.05,open=.57,bk=.5,neck=1.05,paint=[(c+A(0,-.42,.30),.36,'#a87d66',.28)]))
    g=V(c+A(-.95,-.45,-1.0),c+A(.95,1.0,.75),.019);g.ell(E(0,.14,-.09),A(.60,.57,.58)*S).cut(lambda x,y,z:-(y-(c[1]+.34-1.0*np.clip(-(z-c[2]-.18),0,.62))),.05);boucles(g,E(0,.13,-.08),S,120,.60,lambda d:d[1]>.28-.75*np.clip(.35-d[2],0,1.1) and not(d[2]>.62 and d[1]<.62),(.075,.115),3)
    for x in(-.28,-.12,.05,.22):g.lock([E(x,.52,.42),E(x+.05,.60,.56),E(x+.11,.50,.63),E(x+.09,.42,.60)],.075,.008,3,2.4,.01,x*9)
    F.add(g,'#3a2116','hair',11000,'head',shade=lambda W:.7+.6*noise(*W.T,4))
    # lunettes de soleil blanches sur le front
    k=V(c+A(-.75,.30,-.25),c+A(.75,.85,.95),.0135);l=V(c+A(-.6,.30,.3),c+A(.6,.85,.95),.0155)
    for q in(-1,1):R=rot(-.62,q*.22,0);k.tor(E(q*.225,.56,.62),.165*S,.035*S,R);l.ell(E(q*.225,.56,.615),A(.16,.16,.035)*S,0,R);k.cap(E(q*.39,.57,.55),E(q*.62,.36,.05),.03,.024)
    k.cap(E(-.08,.58,.65),E(.08,.58,.65),.03);F.add(k,'#f6f3ec','paint',2600,'head');F.add(l,'#7d1522','wet',700,'head')
    corps(F,dict(sh=(.56,3.12,-.42),el=(.98,2.55,.10),wheel=(2.42,1.05,.42),torso=(0,2.55,-.42,.58,.66,.42),skin=sk,shirt='#f4f0e6',sleeve=.62,arm=.205,k=1.05,hs=1.22,hip=(1.88,-.42,.62,1.32),pants='#f1ede2',shoe='#b3202b'))
    # ceinture nouée et grand foulard triangulaire
    n=V((-.85,1.85,-1.1),(1.0,2.35,.25),.0175);n.tor((0,2.08,-.42),.535,.10,rot(np.pi/2,0,0),fl=.75).disp(lambda x,y,z:.012*np.sin(55*y+3*noise(x,y,z,2)));n.ell((.52,2.08,-.16),(.10,.10,.08),.03);F.add(n,'#b3202b','cloth',3200)
    n=V((.35,1.35,-.3),(.95,2.15,.25),.015);n.tube(spl([A(.54,2.06,-.12),A(.62,1.86,.0),A(.60,1.62,-.02)],10),[.05,.075,.09]).tube(spl([A(.56,2.06,-.14),A(.70,1.88,-.08),A(.74,1.70,-.10)],10),[.05,.07,.085]);n.disp(lambda x,y,z:.010*np.sin(48*x+20*z));F.add(n,'#b3202b','cloth',1200)
    f=V((-1.0,2.35,-1.15),(1.0,3.65,.35),.019);f.tor((0,3.33,-.38),.30,.095,rot(np.pi/2-.2,0,0)).disp(lambda x,y,z:.018*np.sin(17*np.arctan2(x,z+.38)+14*y));tor=V((-1.0,2.35,-1.15),(1.0,3.65,.35),.019);tor.ell((0,2.55,-.42),(.58,.66,.42)).ell((0,3.14,-.42),(.60,.27,.33),.2);sh=tor.copy();X,Y,Z=sh.P();sh.f=np.abs(tor.f-.045)-.022;sh.cut(lambda x,y,z:np.maximum(np.maximum(z+.42,y-3.32),(np.abs(x)*1.0+(2.52-y)*.92)*.72),.03);sh.disp(lambda x,y,z:.014*np.sin(22*x+7*y));f.f=np.minimum(f.f,sh.f)
    f.ell((0,3.16,-.0),(.085,.075,.07),.03).tube([A(-.02,3.15,.02),A(-.10,3.02,.06),A(-.14,2.90,.05)],[.045,.075,.055],.02).tube([A(.02,3.15,.02),A(.09,3.0,.06),A(.15,2.88,.04)],[.045,.075,.055],.02);F.add(f,'#c11f2c','cloth',6500);return F
# ============================================================ MERLOT
def merlot():
    F=Fig('merlot');c=A(0,4.18,-.42);S=1.12;sk='#dc9576'
    face,E=visage(F,c,S,sk,dict(iris='#5c7f9c',jaw=(.54,.45),chin=-.02,cheek=1.25,nose=(1.7,1.55),nomouth=1,lipc='#a8503f',browc='#ddd6c8',brow=1.6,br=-.10,open=.47,tilt=-.05,neck=1.25,bk=.75,nk=.95,blush='#c9483c',rides=1,er=.13))
    m=V(c+A(-1.15,-1.0,-.1),c+A(1.15,.1,1.15),.0175)
    for q in(-1,1):
        for i in range(7):y=i*.030;m.lock([E(q*.02,-.215-y*.55,.66-.012*i),E(q*(.19+.01*i),-.27-y*1.0,.64-.02*i),E(q*(.40+.012*i),-.33-y*.8,.46-.02*i),E(q*(.60-.01*i),-.20-y*.7,.36-.01*i),E(q*(.66-.03*i),-.04-y,.36)],.058,.006,3,1.8,.012,i)
    F.add(m,'#e9e2d3','hair',9000,'head',shade=lambda W:.78+.4*noise(W[:,0]*3,W[:,1],W[:,2]*3,5))
    g=V(c+A(-.95,-.65,-1.0),c+A(.95,.45,.35),.019)
    for i in range(30):
        a=1.25+(i/29)*3.78;d=A(np.sin(a),0,np.cos(a));p=E(0,.12,-.05)+d*.60*S;g.lock([p+A(0,.12,0),p+d*.10+A(0,-.08,0),p+d*.07+A(0,-.34-.05*np.sin(i*3),0),p+d*.17+A(0,-.44,0)],.082,.008,3,2,.012,i)
    F.add(g,'#e4dccb','hair',7500,'head',shade=lambda W:.75+.45*noise(W[:,0]*3,W[:,1],W[:,2]*3,5))
    # casquette de tweed
    k=V(c+A(-1.0,.15,-1.05),c+A(1.0,1.0,1.15),.0195);R=rot(.10,0,0);k.ell(E(0,.42,-.06),A(.70,.32,.74)*S,0,R).ell(E(0,.33,.05),A(.68,.20,.70)*S,.1,R).cut(lambda x,y,z:-(y-(c[1]+.27-.12*(z-c[2]))),.04).disp(lambda x,y,z:.010*np.minimum(1,np.abs(np.sin(4*np.arctan2(x,z-c[2])))*6)+.014*(noise(x,y,z,3)-.5));k.ell(E(0,.75,-.08),.05);F.add(k,'#6d5a42','felt',4200,'head',shade=lambda W:.72+.5*(((W[:,0]*9%1<.12)|(W[:,2]*9%1<.12))*.55+.35))
    v=V(c+A(-.7,.12,.3),c+A(.7,.5,1.2),.0155);v.ell(E(0,.29,.62),A(.52,.05,.36)*S,0,rot(.24,0,0)).cut(lambda x,y,z:-(z-c[2]-.55),.02);F.add(v,'#5b4a35','felt',1200,'head')
    # lunettes rondes
    w=V(c+A(-.75,-.25,-.15),c+A(.75,.35,1.0),.0095)
    for q in(-1,1):w.tor(E(q*.225,.03,.60),.175*S,.014*S,rot(.05,q*.12,0));w.cap(E(q*.40,.05,.57),E(q*.60,.06,.0),.013)
    w.tube(spl([E(-.05,.05,.62),E(0,.075,.66),E(.05,.05,.62)],7),.013);F.add(w,'#c9a24a','brass',2600,'head')
    corps(F,dict(sh=(.74,3.22,-.52),el=(1.16,2.66,.02),wheel=(2.72,.98,.42),torso=(0,2.62,-.50,.84,.78,.66),belly=(0,2.50,-.22,(.72,.60,.62)),skin=sk,shirt='#5d7488',sleeve=1,arm=.24,k=1.1,hs=1.35,blush='#c9604c'))
    a=V((-1.0,1.9,-.6),(1.0,3.55,.75),.0205);a.ell((0,2.62,-.50),(.84,.78,.66)).ell((0,2.50,-.22),(.72,.60,.62),.2);a.f=np.abs(a.f-.045)-.022;a.cut(lambda x,y,z:np.maximum(np.maximum(-(z+.12),np.abs(x)-(.30+.30*np.clip(3.05-y,0,1))),y-3.12),.02)
    for q in(-1,1):a.tube(spl([A(q*.28,3.08,.02),A(q*.33,3.38,-.22),A(q*.30,3.46,-.5)],12),.045)
    F.add(a,'#7a4a28','leather',4200);t=V((-.35,2.6,.15),(.35,3.35,.65),.0125)
    u=spl([A(-.27,3.36,-.02),A(-.16,3.08,.36),A(0,2.94,.46),A(.16,3.08,.36),A(.27,3.36,-.02)],26);[t.ell(p,.021) for p in u];t.ell((0,2.83,.50),(.13,.13,.045),0,rot(.12,0,0)).ell((0,2.83,.545),(.105,.105,.035),.01,rot(.12,0,0),op='s');[t.ell((.07*np.sin(i),2.83+.07*np.cos(i),.515),.018) for i in np.arange(0,6.2,.9)];F.add(t,'#d4d8da','steel',2600)
    s=V((-.6,3.2,-.95),(.6,3.65,.15),.018);s.tor((0,3.42,-.46),.36,.075,rot(np.pi/2-.2,0,0),fl=.6);F.add(s,'#e9e2d2','cloth',1800);return F
# ============================================================ FANFARE
def fanfare():
    F=Fig('fanfare');c=A(0,3.86,-.28);S=1.02;sk='#a56b48'
    face,E=visage(F,c,S,sk,dict(iris='#4a2c18',jaw=(.44,.40),nose=(.95,1.2),grin=.045,mouth=.21,lipc='#a8433f',lip=1.35,browc='#21130c',brow=.85,br=-.03,open=.60,er=.152,lash=1,bk=.45,blush='#c4553f',cheek=1.05))
    g=V(c+A(-1.2,-.75,-1.3),c+A(1.2,1.05,.6),.0215);g.ell(E(0,.14,-.12),A(.66,.62,.62)*S).cut(lambda x,y,z:-(y-(c[1]+.33-1.2*np.clip(-(z-c[2]-.15),0,.8))),.05);boucles(g,E(0,.10,-.20),S,210,.80,lambda d:d[1]>.40-1.5*np.clip(.42-d[2],0,1.0) and not(d[2]>.55 and d[1]<.7),(.085,.135),8,(1.06,.90,.98))
    F.add(g,'#2b1912','hair',17000,'head',shade=lambda W:.65+.75*noise(*W.T,3.5))
    b=V(c+A(-.85,.15,-.75),c+A(.85,.75,.7),.017);b.tor(E(0,.33,-.05),.60*S,.055,rot(np.pi/2-.42,0,0),fl=.5).disp(lambda x,y,z:.006*np.sin(50*x));F.add(b,'#c11f2c','cloth',2200,'head')
    r=V(c+A(-.85,-.55,-.25),c+A(.85,0,.2),.012)
    for q in(-1,1):r.tor(E(q*.60,-.27,-.02),.085,.016,rot(0,q*1.2,0))
    F.add(r,'#e0b04a','brass',900,'head')
    corps(F,dict(sh=(.52,3.04,-.42),el=(.90,2.50,.12),wheel=(2.36,1.02,.40),torso=(0,2.50,-.42,.52,.64,.39),skin=sk,shirt='#a01c2b',sleeve=1,arm=.19,k=.98,hs=1.08,hip=(1.86,-.42,.58,1.22),pants='#1e2a4a',shoe='#2a1c16',sole='#15110f',blush='#c4705a'))
    # brandebourgs dorés, épaulettes, foulard
    d=V((-.6,1.95,-.3),(.6,3.15,.25),.0125);t=V((-1.0,1.8,-1.0),(1.0,3.4,.4),.022);t.ell((0,2.50,-.42),(.52,.64,.39)).ell((0,3.06,-.42),(.53,.24,.30),.16)
    for i in range(5):
        y=2.86-i*.19;w=.27-.02*i;P=arc(t,[(-w,y),(-w*.5,y+.02),(0,y),(w*.5,y+.02),(w,y)],lift=.018);d.lock(P,.026,.014,2,14)
        for q in(-1,1):z=t.front(q*w,y)+.03;d.ell((q*w,y,z),(.036,.036,.022));d.ell((q*.07,y,t.front(q*.07,y)+.03),.030)
    F.add(d,'#d9a441','brass',4500);e=V((-.95,2.85,-.8),(.95,3.42,.0),.016)
    for q in(-1,1):
        e.ell((q*.60,3.20,-.42),(.20,.045,.20),0,rot(0,0,-q*.30))
        for i in range(16):a=i/16*6.283;p=A(q*.60+np.sin(a)*.18,3.17-q*np.sin(a)*q*.055,-.42+np.cos(a)*.18);e.cap(p,p+A(np.sin(a)*.03,-.13,np.cos(a)*.03),.021,.016)
    F.add(e,'#d9a441','brass',4200);f=V((-.55,2.95,-.9),(.55,3.5,.25),.0165);f.tor((0,3.24,-.36),.26,.08,rot(np.pi/2-.2,0,0)).disp(lambda x,y,z:.016*np.sin(17*np.arctan2(x,z+.36)+14*y));F.add(f,'#f3ede0','cloth',2400);return F
# ============================================================ BIXENTE
def bixente():
    F=Fig('bixente');c=A(0,4.02,-.34);S=1.07;sk='#cf9069'
    face,E=visage(F,c,S,sk,dict(iris='#3f2a18',jaw=(.50,.45),chin=.06,nose=(1.45,1.15),grin=.034,mouth=.22,lipc='#a65a45',lip=.8,browc='#1d1512',brow=1.45,br=.10,open=.50,tilt=-.04,neck=1.2,rides=1,bk=.4))
    b=V(c+A(-.75,-1.0,-.2),c+A(.75,.1,1.0),.0165);n=0 # barbe courte poivre et sel
    for j in range(5):
        for i in range(17):
            a=(i-8)/8*1.45;d0=A(np.sin(a),0,np.cos(a));y=-.34-.075*j+.30*abs(np.sin(a))**2.2
            if j<2 and abs(a)<.55:continue
            s0=face.side(E(0,y,.02),d0);b.lock([s0-d0*.015,s0+d0*.035+A(0,-.04,0),s0+d0*.03+A(0,-.12,0)],.050,.006,2,1.5,.01,n);n+=1
    for q in(-1,1):b.lock([E(q*.02,-.215,.625),E(q*.15,-.245,.60),E(q*.27,-.33,.50)],.045,.006,3,2,.01)
    F.add(b,'#33292a','hair',9000,'head',shade=lambda W:.7+1.5*np.clip(noise(*W.T,5)-.45,0,1)+.8*np.exp(-((W[:,0]/.14)**2+((W[:,1]-c[1]+.6)/.14)**2)))
    g=V(c+A(-.85,-.45,-.95),c+A(.85,.65,.45),.019);g.ell(E(0,.12,-.08),A(.595,.57,.58)*S).cut(lambda x,y,z:-(y-(c[1]+.30-.95*np.clip(-(z-c[2]-.12),0,.6))),.03).disp(lambda x,y,z:.012*np.sin(40*np.arctan2(x,z-c[2]+.2)+6*y)+.012*(noise(x,y,z,8)-.5));F.add(g,'#221a19','hair',3600,'head')
    k=V(c+A(-1.35,.15,-1.4),c+A(1.35,1.1,1.1),.0225);R=rot(-.05,0,.16);kc=E(-.08,.60,-.06);k.ell(kc,A(1.06,.20,1.0)*S,0,R).ell(kc+A(.02,-.12,0),A(.68,.15,.65)*S,.12,R).disp(lambda x,y,z:.016*np.sin(8*np.arctan2(x,z-c[2])+3*noise(x,y,z,1.2))*np.clip((np.hypot(x,z-c[2])-.4)*2,0,1)+.02*(noise(x,y,z,2)-.5)).cap(kc+A(0,.17,0),kc+A(-.04,.31,.02),.030,.022,.04);F.add(k,'#17181d','felt',5500,'head');kk=k
    w=V(c+A(-.85,.1,-.95),c+A(.85,.65,.8),.02);w.tor(kc+A(.03,-.20,.0),.62*S,.05,R@rot(np.pi/2,0,0),fl=.62);F.add(w,'#7d1522','leather',1700,'head')
    # broderie de champion : guirlande de feuilles et boutons
    z=V(c+A(-1.3,.4,-1.3),c+A(1.3,1.1,1.1),.0155)
    for i in range(22):
        a=i/22*6.283;d=A(np.sin(a),0,np.cos(a));p=kc+R@(d*.72*S);ys=np.linspace(1.1,.4,90);f=kk.at(np.stack([np.full(90,p[0]),c[1]+ys,np.full(90,p[2])],1));y=c[1]+ys[np.argmax(f<0)];u=A(p[0],y+.006,p[2]);z.ell(u,(.030,.018,.085),0,rot(0,a+1.57+(.5 if i%2 else -.5),0)@rot(0,0,0))
        if i%2==0:z.ell(u+d*.10+A(0,-.015,0),.026)
    F.add(z,'#d9a441','brass',4200,'head')
    corps(F,dict(sh=(.66,3.12,-.46),el=(1.10,2.52,.08),wheel=(2.42,1.08,.44),torso=(0,2.52,-.46,.68,.70,.48),skin=sk,shirt='#1d5a9c',cloth='knit',sleeve=.60,arm=.235,k=1.08,hs=1.32,hip=(1.84,-.45,.62,1.30),pants='#f1ede2',shoe='#f1ede2',sole='#c9a066'))
    p=V((-.6,2.7,-1.0),(.6,3.55,.3),.0165);p.tor((0,3.32,-.40),.32,.085,rot(np.pi/2-.2,0,0),fl=.55);[p.ell((q*.13,3.20,-.06),(.13,.045,.10),.04,rot(.5,0,q*.7)) for q in(-1,1)];F.add(p,'#f1ede2','cloth',2400)
    n=V((-.9,1.8,-1.15),(1.05,2.3,.25),.0175);n.tor((0,2.03,-.46),.60,.10,rot(np.pi/2,0,0),fl=.75).disp(lambda x,y,z:.012*np.sin(55*y+3*noise(x,y,z,2)));F.add(n,'#b3202b','cloth',3000)
    v=V((-1.0,1.9,.4),(1.0,2.6,1.3),.015)
    for q in(-1,1):
        for i in range(3):v.tor(A(q*(.44+.178+.03*(i-1)),2.42-.225,1.08-.158-.04*(i-1)-.03),.128,.032,rot(-.25,q*.62,0),.01)
    F.add(v,'#f7f3ea','cloth',1700);return F
def vache(): # la vachette landaise du Festayre
    F=Fig('vache');b=V((-1.1,.0,-2.1),(1.1,3.2,2.5),.034);b.ell((0,1.55,-.2),(.58,.62,1.15)).ell((0,1.72,.62),(.52,.60,.62),.25).ell((0,1.62,-1.1),(.52,.55,.50),.2).cap((0,2.0,.9),(0,2.05,1.45),.34,.26,.2).ell((0,2.0,1.68),(.27,.27,.34),.12).ell((0,1.82,1.98),(.20,.17,.24),.12)
    for q in(-1,1):
        b.cap((q*.32,1.25,.72),(q*.34,.75,1.0),.20,.13,.1).cap((q*.34,.75,1.0),(q*.34,.22,.82),.12,.085,.05).cap((q*.32,1.35,-1.05),(q*.36,.80,-1.38),.25,.14,.1).cap((q*.36,.80,-1.38),(q*.36,.22,-1.18),.12,.085,.05).ell((q*.36,2.10,1.45),(.20,.08,.10),.05,rot(0,0,q*.3))
    b.tube(spl([A(0,1.95,-1.5),A(0,2.1,-1.8),A(.15,1.7,-2.0),A(.1,1.25,-1.9)],14),[.06,.04,.035]).disp(lambda x,y,z:.02*(noise(x,y,z,5)-.5));F.add(b,'#5a3420','felt',9000,'body',[((0,1.75,2.15),.22,'#d9b8a0',.8)],shade=lambda W:.7+.6*noise(*W.T,1.5))
    h=V((-1.1,1.9,1.0),(1.1,3.1,2.2),.02);[h.tube(spl([A(q*.18,2.22,1.55),A(q*.55,2.32,1.55),A(q*.82,2.60,1.68),A(q*.80,2.92,1.82)],14),[.085,.07,.045,.015]) for q in(-1,1)];[h.ell((q*o,.12,z),(.10,.12,.13)) for q in(-1,1) for o,z in((.34,.84),)];F.add(h,'#e9dcc0','teeth',2400)
    e=V((-.4,1.6,1.4),(.4,2.3,2.3),.016);[e.ell((q*.24,2.06,1.80),.055).ell((q*.08,1.84,2.20),(.035,.03,.03)) for q in(-1,1)];F.add(e,'#0d0a09','wet',600);r=V((-.45,1.6,.8),(.45,2.55,1.5),.02);r.tor((0,2.02,1.16),.335,.06,rot(.3,0,0));F.add(r,'#c11f2c','cloth',1400);return F
import os
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
NOMS=['maite','pack','canele','bixente','merlot','fanfare','festayre']
rng=np.random.default_rng(5)
for n in sel if sys.argv[1:] else NOMS:
    LOD=1;f=globals()[n]().out();json.dump(dict(**f,pm=PMI),open(f'assets/hd_{n}.json','w'),separators=(',',':'))
LOD=.24;rng=np.random.default_rng(5);O={n:globals()[n]().out() for n in NOMS+['vache']};O['pm']=PMI;json.dump(O,open('assets/pilotes.json','w'),separators=(',',':'))
print({f:os.path.getsize('assets/'+f) for f in os.listdir('assets') if 'hd_' in f or 'pil' in f})
