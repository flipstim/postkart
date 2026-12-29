# Tête : repères, masques, peau peinte, cheveux et barbes en mèches.
from habits import *;import cv2
from sdf import V as Vol,noise,spl,rot
def sm(a,b,x):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
class Tete:
    def __init__(s,c):
        s.c=c;v=c.v;M=c.p.M[BI['head']];s.H=joint(v,RIG['bones']['head']['head']);s.M=M;s.L=lambda q:(np.asarray(q)@M[:3,:3].T)+(M[:3,:3]@s.H+M[:3,3]) # local (dm, origine à la base du crâne) → kart
        s.ND=lambda n:(lambda m:m/(np.linalg.norm(m,axis=-1,keepdims=True)+1e-9))(np.asarray(n)@M[:3,:3].T)
        Q=BF['body'];wh=W[:,s.c.p.kids['neck01']].sum(1);top=v[:13380,1].max();k=(v[:,1]>s.H[1]-1.35)&(wh>.40);q=Q[k[Q[:,0]].all(1)];s.q0,s.t0=q[:,0],q[:,1]
        m={};g=lambda *n:sum(np.linalg.norm(target(x),axis=1) for x in n)
        for nm,ts in dict(levres=('mouth/mouth-upperlip-volume-incr','mouth/mouth-lowerlip-volume-incr'),joues=('cheek/l-cheek-volume-incr','cheek/r-cheek-volume-incr'),nez=('nose/nose-point-width-incr','nose/nose-volume-incr'),oreilles=('ears/l-ear-scale-incr','ears/r-ear-scale-incr'),cernes=('eyes/l-eye-bag-incr','eyes/r-eye-bag-incr'),menton=('chin/chin-prominent-incr',)).items():x=g(*ts);m[nm]=x/x.max()
        s.m=m;loc=v-s.H;s.loc=loc;e=[loc[BF[f'helper-{q}-eye'][:,0]].reshape(-1,3) for q in'lr'];s.eye=[(x.max(0)+x.min(0))/2 for x in e];s.er=np.ptp(e[0],0)[:2].max()/2;s.ye=s.eye[0][1];s.yt=loc[:13380,1].max();lv=loc[:13380][m['levres'][:13380]>.5];s.ym=lv[:,1].mean();s.xm=loc[:13380][m['levres'][:13380]>.12][:,0].max();s.zm=lv[:,2].max();s.zc=(loc[:13380][loc[:13380,1]>s.ye][:,2].min()+loc[:13380][loc[:13380,1]>s.ye][:,2].max())/2
        nz=loc[:13380];nz=nz[(abs(nz[:,0])<.1)&(nz[:,1]>s.ym)&(nz[:,1]<s.ye)];s.nez=nz[nz[:,2].argmax()];ch=loc[:13380];ch=ch[(abs(ch[:,0])<.12)&(ch[:,1]<s.ym-.1)&(ch[:,2]>s.zm-.35)&(ch[:,1]>s.ym-1)];s.ymen=ch[:,1].min()
        # maillage détaillé local, pour l'implantation et les contacts
        qq,(lo,iv),_=compact(s.q0,loc,np.arange(len(v))[:,None].astype(float));at=np.stack([m[k][iv[:,0].astype(int)] for k in m],1);a,b,(at,)=subdiv(lo,qq,[at]);s.V=a;s.T=tris(b);s.N=normals(a,s.T);s.at={k:at[:,i] for i,k in enumerate(m)};s.kd=cKDTree(a)
    def az(s,p):return np.degrees(np.arctan2(p[:,0],p[:,2]-s.zc))
    def sd(s,p):d,i=s.kd.query(p);return np.einsum('ij,ij->i',p-s.V[i],s.N[i]),i
    def ligne(s,az,H):return s.ye+(s.yt-s.ye)*np.interp(np.abs(az),[0,22,42,58,70,79,86,96,112,140,180],H)
    def cuir(s,p,H=(.62,.64,.60,.40,.10,-.22,-.10,.18,-.30,-.95,-1.05)):return sm(-.05,.05,p[:,1]-s.ligne(s.az(p),H)) # 1 = cheveux
    def barbe(s,p,lv,haut=0,menton=.12):
        a=np.abs(s.az(p));hi=np.interp(a,[0,14,26,45,62,74,82,90],[s.ym-.17,s.ym-.15,s.ym+.02+haut,s.ym+.10+haut,s.ym+.22+haut,s.ye-.25,s.ye-.10,s.ym-.4]);b=sm(.05,-.05,p[:,1]-hi)*sm(s.ymen-menton-.08,s.ymen-menton+.08,p[:,1]+.35*np.clip(a-40,0,60)/60*0)*sm(92,82,a);return b*(p[:,2]>s.zc-.4)
    def moust(s,p):return sm(.33,.27,np.abs(p[:,0]))*sm(s.ym+.05,s.ym+.09,p[:,1])*sm(s.nez[1]-.05,s.nez[1]-.10,p[:,1])*(p[:,2]>s.zc+.5)
    def semis(s,f,n,rg):
        T=s.T;C=s.V[T].mean(1);ar=np.linalg.norm(np.cross(s.V[T[:,1]]-s.V[T[:,0]],s.V[T[:,2]]-s.V[T[:,0]]),axis=1);w=ar*np.clip(f(C,T),0,1);i=rg.choice(len(T),n,p=w/w.sum());u=rg.random((n,2));u=np.where(u.sum(1,keepdims=True)>1,1-u,u);t=T[i];P=s.V[t[:,0]]*(1-u.sum(1,keepdims=True))+s.V[t[:,1]]*u[:,:1]+s.V[t[:,2]]*u[:,1:];N=s.N[t].mean(1);return P,N/np.linalg.norm(N,axis=1,keepdims=True)
    def pousse(s,P,N,dirf,lon,m=6,colle=.03,souleve=.5,grav=0,boucle=None,rg=None,tours=0,kd=None):
        # chaque mèche part de la peau puis suit une direction de coiffage, sans traverser le crâne
        n=len(P);X=[P-N*.01];lon=np.broadcast_to(lon,(n,));K=(m-1)*3;st=lon/K;d=N*souleve+dirf(P,N,0)*(1-souleve);cur=P.copy();out=[P-N*.012];nn=[N]
        for k in range(1,K+1):
            t=k/K;D=dirf(cur,N,t);d=d*.72+D*.28;d[:,1]-=grav*t;d/=np.linalg.norm(d,axis=1,keepdims=True)+1e-9;cur=cur+d*st[:,None];sd,i=s.sd(cur);e=colle if np.isscalar(colle) else colle;pu=np.maximum(e*min(1,t*2.5)-sd,0);cur=cur+s.N[i]*pu[:,None]
            if k%3==0:out.append(cur.copy());nn.append(s.N[i].copy())
        O=np.stack(out,1);NN=np.stack(nn,1)
        if boucle:
            r,tr=boucle;m2=O.shape[1];T=np.gradient(O,axis=1);T/=np.linalg.norm(T,axis=2,keepdims=True)+1e-9;B=np.cross(T,NN);ph=rg.uniform(0,6.28,(n,1))+np.linspace(0,1,m2)[None]*tr*6.283*rg.uniform(.8,1.2,(n,1));am=(r*rg.uniform(.6,1.3,(n,1))*np.minimum(1,np.linspace(0,1,m2)*3))[...,None];O=O+B*np.sin(ph)[...,None]*am+NN*(np.cos(ph)+.6)[...,None]*am*.8
        return O,NN
# --- Peinture de la peau
from numba import njit
@njit(cache=True)
def raster(uv,at,S):
    o=np.zeros((S,S,at.shape[2]),np.float32);m=np.zeros((S,S),np.uint8)
    for t in range(len(uv)):
        a,b,c=uv[t];de=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
        if abs(de)<1e-9:continue
        x0=max(0,int(min(a[0],b[0],c[0]))-1);x1=min(S-1,int(max(a[0],b[0],c[0]))+2);y0=max(0,int(min(a[1],b[1],c[1]))-1);y1=min(S-1,int(max(a[1],b[1],c[1]))+2)
        for y in range(y0,y1+1):
            for x in range(x0,x1+1):
                u=((b[1]-c[1])*(x+.5-c[0])+(c[0]-b[0])*(y+.5-c[1]))/de;v=((c[1]-a[1])*(x+.5-c[0])+(a[0]-c[0])*(y+.5-c[1]))/de;w=1-u-v
                if u>-.02 and v>-.02 and w>-.02:
                    m[y,x]=1
                    for k in range(at.shape[2]):o[y,x,k]=u*at[t,0,k]+v*at[t,1,k]+w*at[t,2,k]
    return o,m
hx=lambda h:np.array([int(h[i:i+2],16)/255 for i in(1,3,5)])
def deplie(t): # feuille de peau : l'îlot du visage est agrandi, les autres rangés dessous
    from scipy.sparse import coo_matrix;from scipy.sparse.csgraph import connected_components as cc
    q=t.t0;n=q.max()+1;e=np.stack([q,np.roll(q,-1,1)],2).reshape(-1,2);_,l=cc(coo_matrix((np.ones(len(e)),e.T),(n,n)),directed=False);l=l[q[:,0]];uv=BT[q];ids,ct=np.unique(l,return_counts=True);U=np.zeros_like(uv);vis=ids[ct.argmax()];x0=.004
    m=l==vis;g=uv[m];fr=(t.loc[t.q0[m]][...,2]>t.zc+.12)&(t.loc[t.q0[m]][...,1]<t.ye+.75)&(t.loc[t.q0[m]][...,1]>t.ymen-.15)&(abs(t.loc[t.q0[m]][...,0])<.72)
    for a,(p0,p1,h) in enumerate(((.13,.93,.992),(.16,.84,.85))):
        x=g[...,a];l0,l1=np.percentile(x[fr],[.5,99.5]);lo,hi=x.min(),x.max();U[m,:,a]=np.interp(x,[lo,l0,l1,hi],[.004,p0*h,p1*h if hi-l1>1e-3 else h,h])
    for i in ids[np.argsort(-ct)]:
        if i==vis:continue
        m=l==i;g=uv[m];lo=g.reshape(-1,2).min(0);ex=np.ptp(g.reshape(-1,2),0);k=min(.125/ex[1],.24/ex[0]);U[m]=(g-lo)*k+[x0,.866];x0+=ex[0]*k+.012
    print('îlots',ct,'→',round(x0,2));return U
def peau(t,o,S=1024):
    loc=t.loc;U=deplie(t);at=np.concatenate([loc]+[t.m[k][:,None] for k in t.m],1)[t.q0]
    uv=U
    T=np.vstack([np.stack([np.arange(len(uv))*4+j for j in x],1) for x in((0,1,2),(0,2,3))]);uu=U.reshape(-1,2)[T];uu=np.stack([uu[...,0],1-uu[...,1]],-1)*S;R,m=raster(uu,at.reshape(-1,at.shape[2])[T],S);P=R[...,:3].reshape(-1,3).astype(float);K={k:R[...,3+i].ravel() for i,k in enumerate(t.m)}
    n=lambda f,e=0:noise(P[:,0]*f+e,P[:,1]*f+e*1.7,P[:,2]*f,1.);rg=np.random.default_rng(11);mix=lambda C,c,w:C*(1-w[:,None])+hx(c)*w[:,None]
    front=P[:,2]>t.zc;C=np.tile(hx(o['peau']),(len(P),1));C=mix(C,o.get('rouge','#c85a48'),np.clip(K['joues']*o.get('joues',.35)*sm(.1,.8,n(3.1)+.35)+K['nez']*o.get('nez',.28)+K['oreilles']*.38+K['menton']*.12,0,.85));C=mix(C,o.get('jaune','#e2b487'),.25*sm(t.ye+.35,t.ye+.7,P[:,1])*front)
    d=np.min([np.linalg.norm((P-e-A(0,-.10,.1))/A(.30,.16,.6),axis=1) for e in t.eye],0);C=mix(C,o.get('cerne','#8a5560'),.22*np.exp(-d**2*1.6)*o.get('cernes',1)*front)
    d=np.min([np.linalg.norm((P-e)/A(1.35,.95,2.2)/t.er,axis=1) for e in t.eye],0);C=mix(C,'#a34f45',.16*sm(1.1,.8,d)*front)
    C*=(1+.10*(n(2.3)-.5)+.07*(n(7.7,3)-.5)+.05*(n(19,5)-.5)+.07*(n(47,2)-.5))[:,None] # marbrures
    # pores : semis en espace de texture, plus dense sur le nez et les joues
    g=rg.random((S,S)).astype(np.float32);por=cv2.GaussianBlur((g>.965).astype(np.float32),(0,0),.8);por/=por.max();fin=cv2.GaussianBlur(rg.normal(0,1,(S,S)).astype(np.float32),(0,0),1.1);fin/=fin.std();C*=(1-.14*por.ravel()*(.35+.65*np.clip(K['nez']+K['joues'],0,1))*(K['levres']<.3)+.012*fin.ravel())[:,None]
    if o.get('taches'): # taches de rousseur
        k=np.zeros((S,S),np.float32);ij=rg.integers(0,S,(5200,2));Z=(np.exp(-((P[:,1]-t.nez[1]-.10)/.26)**2)*sm(.95,.35,abs(P[:,0]))*front).reshape(S,S)
        for y,x in ij:
            if rg.random()<Z[y,x]*.8:cv2.circle(k,(int(x),int(y)),int(rg.choice([1,1,1,2,2,3])),float(rg.uniform(.35,1)),-1)
        C=mix(C,'#9c5a34',cv2.GaussianBlur(k,(0,0),.8).ravel()*o['taches'])
    if o.get('couperose'):
        a=np.exp(-((n(6)-.5)/.018)**2)*np.clip(K['nez']*1.2+K['joues'],0,1);C=mix(C,'#a5263a',a*o['couperose'])
    if o.get('age'):
        a=sm(.70,.80,n(5,9))*(P[:,1]>t.ye+.1);C=mix(C,'#8d5a3c',a*.35*o['age'])
    if o.get('zinc'): # crème solaire étalée au doigt sur le nez et les pommettes
        yy=t.nez[1]+.115-.10*np.clip(np.abs(P[:,0])-.12,0,1);k=sm(.062,.040,np.abs(P[:,1]-yy)+.030*(n(11)-.5)+.02*(n(31)-.5))*sm(.47,.40,np.abs(P[:,0])+.05*(n(9,4)-.5))*sm(.55,.75,P[:,2]);C=mix(C,o['zinc'],k*(.72+.25*n(40)))
    lv=sm(.10,.26,K['levres'])*sm(t.zm-.55,t.zm-.3,P[:,2]);lv=np.maximum(lv,sm(1,.8,np.hypot(P[:,0]/(t.xm*.92),(P[:,1]-t.ym)/.085))*sm(t.zm-.45,t.zm-.3,P[:,2]));cr=.5+.5*np.sin(P[:,0]*95+9*n(9))*n(30);C=mix(C,o['levre'],lv*o.get('levk',.8));C*=(1-lv*(.07*cr)-(.35*np.exp(-((K['levres']-.42)/.06)**2)*0))[:,None]
    pv=P;cu=t.cuir(pv,o['ligne']) if 'ligne' in o else t.cuir(pv);st=.55+.45*n(60);C=mix(C,o['cheveu'],np.clip(cu*o.get('cuirk',.9)*st*1.25,0,1))
    if o.get('barbe'):bb=np.clip(np.maximum(t.barbe(pv,0,.03),t.moust(pv)),0,1)*(1-lv);dots=cv2.GaussianBlur((rg.random((S,S))>.86).astype(np.float32),(0,0),.7);dots/=dots.max();C=mix(C,o['cbarbe'],np.clip(bb*(o['barbe']*.45+o['barbe']*.9*dots.ravel()),0,.95))
    I=(np.clip(C,0,1)*255).astype(np.uint8).reshape(S,S,3);mm=m.astype(bool)
    for _ in range(12): # marges
        k=cv2.dilate(m,np.ones((3,3),np.uint8));w=cv2.blur(m.astype(np.float32),(3,3));b=cv2.blur((I*m[...,None]).astype(np.float32),(3,3));f=(k>0)&(m==0);I[f]=(b[f]/w[f][:,None]).clip(0,255);m=k
    return I,U
