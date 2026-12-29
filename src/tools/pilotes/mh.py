# Corps humain : maillage, morphologie et pose, à partir des données CC0 de MakeHuman.
import numpy as np, json, os, functools
D=os.environ['MAKEHUMAN']+'/' # dossier makehuman/data du dépôt makehumancommunity/makehuman
A=lambda *x:np.array(x,float)
def load():
    v,vt,fs,g=[],[],{},None
    for l in open(D+'3dobjs/base.obj'):
        t=l.split()
        if not t:continue
        if t[0]=='v':v.append([float(x) for x in t[1:4]])
        elif t[0]=='vt':vt.append([float(x) for x in t[1:3]])
        elif t[0]=='g':g=t[1]
        elif t[0]=='f':q=[x.split('/') for x in t[1:]];q=q if len(q)==4 else q+[q[-1]];fs.setdefault(g,[]).append([[int(x[0])-1 for x in q],[int(x[1])-1 for x in q]])
    return A(*v),A(*vt),{k:np.array(f) for k,f in fs.items()}
BV,BT,BF=load()
@functools.lru_cache(None)
def target(n):
    d=np.zeros_like(BV)
    for l in open(D+'targets/'+n+'.target'):
        t=l.split()
        if len(t)==4 and t[0][0]!='#':d[int(t[0])]=[float(x) for x in t[1:]]
    return d
RIG=json.load(open(D+'rigs/default.mhskel'));BN=list(RIG['bones']);BI={b:i for i,b in enumerate(BN)};PAR=[BI.get(RIG['bones'][b]['parent'],-1) for b in BN]
ORD=[];[ORD.append(i) for _ in range(40) for i in range(len(BN)) if i not in ORD and (PAR[i]<0 or PAR[i] in ORD)]
W=np.zeros((len(BV),len(BN)),np.float32)
for b,l in json.load(open(D+'rigs/default_weights.mhw'))['weights'].items():
    for i,w in l:W[i,BI[b]]=w
W/=np.maximum(W.sum(1,keepdims=True),1e-6)
def sides(d): # « mirror » : applique une cible l-/r- des deux côtés
    o={}
    for k,x in d.items():
        if '/L-' in k:o[k.replace('/L-','/l-')]=x;o[k.replace('/L-','/r-')]=x
        elif '-LR-' in k:o[k.replace('-LR-','-left-')]=x;o[k.replace('-LR-','-right-')]=x
        else:o[k]=x
    return o
def morph(sexe,age,muscle,poids,race,det,eth={'caucasian':1}):
    v=BV.copy() # âge : 0 jeune → 1 vieux ; muscle, poids : -1..1
    for s,ws in sexe.items():
        for a,wa in(('young',1-age),('old',age)):
            for r,wr in eth.items():v+=ws*wa*wr*target(f'macrodetails/{r}-{s}-{a}')
            mu={'averagemuscle':1-abs(muscle),'maxmuscle' if muscle>0 else 'minmuscle':abs(muscle)};po={'averageweight':1-abs(poids),'maxweight' if poids>0 else 'minweight':abs(poids)}
            for m,wm in mu.items():
                for p,wp in po.items():
                    k=ws*wa*wm*wp
                    if k>0:v+=k*target(f'macrodetails/universal-{s}-{a}-{m}-{p}')
    for k,x in sides(det).items():v+=x*target(k)
    return v
def joint(v,n):return v[RIG['joints'][n]].mean(0)
def rod(a,t): # rotation d'axe a
    a=a/np.linalg.norm(a);K=A([0,-a[2],a[1]],[a[2],0,-a[0]],[-a[1],a[0],0]);return np.eye(3)+np.sin(t)*K+(1-np.cos(t))*K@K
def swing(a,b):
    a=a/np.linalg.norm(a);b=b/np.linalg.norm(b);c=np.cross(a,b);s=np.linalg.norm(c);return np.eye(3) if s<1e-8 else rod(c,np.arctan2(s,a@b))
def frame(f,t):f=f/np.linalg.norm(f);t=t-f*(t@f);t/=np.linalg.norm(t);return np.stack([f,t,np.cross(f,t)],1)
class Pose:
    def __init__(s,v):
        s.v=v;s.M=np.tile(np.eye(4),(len(BN),1,1));s.H={b:joint(v,RIG['bones'][b]['head']) for b in BN};s.T={b:joint(v,RIG['bones'][b]['tail']) for b in BN}
        s.kids={b:[c for c in range(len(BN)) if s._under(c,BI[b])] for b in BN}
    def _under(s,c,b):
        while c>=0:
            if c==b:return True
            c=PAR[c]
        return False
    def h(s,b):return (s.M[BI[b]]@np.append(s.H[b],1))[:3]
    def t(s,b):return (s.M[BI[b]]@np.append(s.T[b],1))[:3]
    def x(s,b,R,c=None,tr=(0,0,0)): # transforme l'os b et ses enfants autour de c
        c=s.h(b) if c is None else c;m=np.eye(4);m[:3,:3]=R;m[:3,3]=c-R@c+A(*tr);s.M[s.kids[b]]=m@s.M[s.kids[b]]
    def skin(s,v=None,w=None):
        v=s.v if v is None else v;w=W if w is None else w;m=np.einsum('vb,bij->vij',w,s.M);return np.einsum('vij,vj->vi',m[:,:3,:3],v)+m[:,:3,3]
def ik(p,b0,b1,tip,T,pole): # deux os
    a=p.h(b0);e=p.h(b1);w=p.h(tip);l1=np.linalg.norm(e-a);l2=np.linalg.norm(w-e);d=T-a;D0=np.linalg.norm(d);D1=min(D0,(l1+l2)*.985);u=d/D0;x=(l1*l1-l2*l2+D1*D1)/(2*D1);h=np.sqrt(max(l1*l1-x*x,0));q=pole-u*(pole@u);q/=np.linalg.norm(q);E=a+u*x+q*h
    p.x(b0,swing(e-a,E-a));e=p.h(b1);w=p.h(tip);p.x(b1,swing(w-e,a+u*D1-e));return D0-D1
# --- Subdivision de Catmull-Clark, avec attributs portés par les sommets
def subdiv(V,Q,attrs=(),smooth=True):
    n=len(V);Q=np.asarray(Q);tri=Q[:,2]==Q[:,3];E=np.sort(np.stack([Q,np.roll(Q,-1,1)],2).reshape(-1,2),1);deg=E[:,0]==E[:,1];ue,inv=np.unique(E,axis=0,return_inverse=True);inv=inv.ravel();ne=len(ue);nf=len(Q);eid=inv.reshape(-1,4)
    out=[]
    for k,X in enumerate([V]+list(attrs)):
        X=np.asarray(X,float);fp=np.where(tri[:,None],X[Q[:,:3]].mean(1),X[Q].mean(1));em=(X[ue[:,0]]+X[ue[:,1]])/2
        cnt=np.bincount(inv,minlength=ne);bd=cnt==1
        fs=np.zeros((ne,X.shape[1]));np.add.at(fs,inv,np.repeat(fp,4,0));ep=np.where((cnt==2)[:,None],(em*2+fs)/4,em) if (k==0 and smooth) else em
        if k==0 and smooth:
            val=np.zeros(n);np.add.at(val,ue.ravel(),1.);F=np.zeros_like(X);fc=np.zeros(n);
            for j in range(4):
                m=np.ones(nf,bool) if j<3 else ~tri;np.add.at(F,Q[m,j],fp[m]);np.add.at(fc,Q[m,j],1.)
            F/=np.maximum(fc,1)[:,None];R=np.zeros_like(X);np.add.at(R,ue[:,0],em);np.add.at(R,ue[:,1],em);R/=np.maximum(val,1)[:,None];N=np.maximum(val,3)[:,None];vp=(F+2*R+(N-3)*X)/N
            B=np.zeros(n,bool);be=ue[bd&(ue[:,0]!=ue[:,1])];B[be.ravel()]=1;S0=np.zeros_like(X);np.add.at(S0,be[:,0],X[be[:,1]]);np.add.at(S0,be[:,1],X[be[:,0]]);vp[B]=.75*X[B]+.125*S0[B]
        else:vp=X
        out.append(np.vstack([vp,ep,fp]))
    f=np.arange(nf)+n+ne;QQ=[]
    for j in range(4):
        m=np.ones(nf,bool) if j<3 else ~tri;a=Q[:,j];e1=n+eid[:,j];e0=n+eid[:,j-1]
        if j==0:e0=np.where(tri,n+eid[:,2],e0)
        QQ.append(np.stack([a,e1,f,e0],1)[m])
    QQ=np.vstack(QQ);return out[0],QQ,out[1:]
def tris(Q):Q=np.asarray(Q);t=np.vstack([Q[:,[0,1,2]],Q[:,[0,2,3]]]);return t[(t[:,0]!=t[:,1])&(t[:,1]!=t[:,2])&(t[:,0]!=t[:,2])]
def normals(V,T):
    n=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]);o=np.zeros_like(V)
    for j in range(3):np.add.at(o,T[:,j],n)
    return o/(np.linalg.norm(o,axis=1)[:,None]+1e-12)
def compact(Q,*X):
    u,i=np.unique(Q,return_inverse=True);return i.reshape(np.shape(Q)),[x[u] for x in X],u
