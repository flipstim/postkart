# Vêtements : enveloppe du corps relâchée puis simulée (contraintes de longueur, gravité, contact avec la peau).
from gens import *
from numba import njit
from scipy.spatial import cKDTree
rng=np.random.default_rng(4)
@njit(cache=True)
def pbd(X,V,w,E,L,kE,B,LB,kB,it,g,cN,cP,cd,PT,pk):
    n=len(X);O=X.copy()
    for i in range(n):
        if w[i]>0:
            for a in range(3):V[i,a]*=.90
            V[i,1]-=g
            for a in range(3):X[i,a]+=V[i,a]
    for _ in range(it):
        for e in range(len(E)):
            i,j=E[e];dx=X[j,0]-X[i,0];dy=X[j,1]-X[i,1];dz=X[j,2]-X[i,2];l=(dx*dx+dy*dy+dz*dz)**.5+1e-9;s=w[i]+w[j]
            if s==0:continue
            k=kE*(l-L[e])/l/s;X[i,0]+=k*w[i]*dx;X[i,1]+=k*w[i]*dy;X[i,2]+=k*w[i]*dz;X[j,0]-=k*w[j]*dx;X[j,1]-=k*w[j]*dy;X[j,2]-=k*w[j]*dz
        for e in range(len(B)):
            i,j=B[e];dx=X[j,0]-X[i,0];dy=X[j,1]-X[i,1];dz=X[j,2]-X[i,2];l=(dx*dx+dy*dy+dz*dz)**.5+1e-9;s=w[i]+w[j]
            if s==0:continue
            k=kB*(l-LB[e])/l/s;X[i,0]+=k*w[i]*dx;X[i,1]+=k*w[i]*dy;X[i,2]+=k*w[i]*dz;X[j,0]-=k*w[j]*dx;X[j,1]-=k*w[j]*dy;X[j,2]-=k*w[j]*dz
        for i in range(n):
            if pk[i]>0:
                for a in range(3):X[i,a]+=(PT[i,a]-X[i,a])*pk[i]
            d=(X[i,0]-cP[i,0])*cN[i,0]+(X[i,1]-cP[i,1])*cN[i,1]+(X[i,2]-cP[i,2])*cN[i,2]
            if d<cd[i]:
                for a in range(3):X[i,a]+=(cd[i]-d)*cN[i,a]
    for i in range(n):
        for a in range(3):V[i,a]=X[i,a]-O[i,a]
def edges(Q):
    Q=np.asarray(Q);E=np.unique(np.sort(np.stack([Q,np.roll(Q,-1,1)],2).reshape(-1,2),1),axis=0);E=E[E[:,0]!=E[:,1]]
    D=np.vstack([Q[:,[0,2]],Q[:,[1,3]]]);D=D[D[:,0]!=D[:,1]];return E,D
def bend(E,n): # voisins alignés à deux arêtes
    N=[[] for _ in range(n)]
    for i,j in E:N[i].append(j);N[j].append(i)
    return np.array([(l[a],l[b]) for l in N for a in range(len(l)) for b in range(a)],np.int64)
def zones(v,q): # coordonnées le long des membres, au repos
    H=lambda b:joint(v,RIG['bones'][b]['head']);o={}
    for nm,(a,b,c) in dict(bras=('upperarm01','lowerarm01','wrist'),jambe=('upperleg01','lowerleg01','foot')).items():
        T=np.full(len(q),-9.)
        for L in('.L','.R'):
            A0,B0,C0=H(a+L),H(b+L),H(c+L);m=q[:,0]>0 if L=='.L' else q[:,0]<=0
            t1=(q-A0)@(B0-A0)/((B0-A0)@(B0-A0));t2=(q-B0)@(C0-B0)/((C0-B0)@(C0-B0));T=np.where(m,np.where(t2>0,1+t2,np.minimum(t1,1)),T)
        o[nm]=T
    return o
BRAS=[BI[b] for b in BN if b[:-2] in('upperarm01','upperarm02','lowerarm01','lowerarm02','wrist')];JAMB=[BI[b] for b in BN if b[:-2] in('upperleg01','upperleg02','lowerleg01','lowerleg02','foot')]
class Corps:
    def __init__(s,n):
        s.n=n;s.p,s.err=asseoir(n);s.v=s.p.v;s.s=s.p.s;s.X=s.p.skin();q,(b,),_=compact(BF['body'][:,0],s.X);wb=W[np.unique(BF['body'][:,0])];b1,q1,(w1,)=subdiv(b,q,[wb]);s.bj=w1[:,JAMB].sum(1);s.ba=w1[:,BRAS].sum(1);s.N=normals(b1,tris(q1));s.b=b1;s.kd=cKDTree(b1)
        s.nb=normals(s.X,tris(BF['body'][:,0]))
    def base(s,keep,src='helper-tights',niv=2,coupe=()):
        Q=BF[src][:,0];v=s.v;z=zones(v,v);wa=W[:,BRAS].sum(1);wj=W[:,JAMB].sum(1);k=keep(v,z,wa,wj);Q=Q[k[Q].all(1)&(v[Q[:,0],1]>s.p.H['foot.L'][1]+(.30 if src=='helper-tights' else -9))];Q,(q,w,ib),u=compact(Q,v,W,np.arange(len(v))[:,None].astype(float))
        # bords francs : les sommets du bord glissent jusqu'à la ligne de coupe
        k=np.sort(np.stack([Q,np.roll(Q,-1,1)],2).reshape(-1,2),1);k=k[k[:,0]!=k[:,1]];ue,ct=np.unique(k,axis=0,return_counts=True);bd=np.zeros(len(q),bool);bd[ue[ct==1].ravel()]=1;z2=zones(v,q);a2=w[:,BRAS].sum(1);j2=w[:,JAMB].sum(1);H=lambda b:joint(v,RIG['bones'][b]['head'])
        for nm,cu in coupe:
            if nm=='y':
                m=bd&(np.abs(q[:,1]-cu)<.75)&(a2<.4)&(z2['jambe']<.6);q[m,1]=cu;continue
            m0=bd&((a2 if nm=='bras' else j2)>.35)&(np.abs(z2[nm]-cu)<.38)
            for L in('.L','.R'):
                a,b=((('upperarm01','lowerarm01') if cu<=1 else ('lowerarm01','wrist')) if nm=='bras' else (('upperleg01','lowerleg01') if cu<=1 else ('lowerleg01','foot')));d=H(b+L)-H(a+L);m=m0&((q[:,0]>0) if L=='.L' else (q[:,0]<=0));q[m]+=d*(cu-z2[nm][m])[:,None]
        for _ in range(niv):q,Q,(w,)=subdiv(q,Q,[w])
        return q,Q,w
    def tissu(s,keep,off=.10,ease=1.05,pas=60,it=12,kB=.12,g=.0008,pin=None,src='helper-tights',niv=2,ep=.02,bruit=.012,exc=None,base=None,sur=(),coupe=()):
        X=None;kd,b,bN=s.kd,s.b,s.N
        if exc is not None:m=exc(s);b,bN=b[m],bN[m];kd=cKDTree(b)
        if sur:b=np.vstack([b]+[x['X'] for x in sur]);bN=np.vstack([bN]+[normals(x['X'],tris(x['Q'])) for x in sur]);kd=cKDTree(b)
        B0=base if base is not None else s.base(keep,src,max(niv-1,0),coupe);q,Q,w=B0
        for lv in(0,1): # d'abord grossier, puis plis fins sur la maille subdivisée
            if lv:X,_,_=subdiv(X,Q);q,Q,(w,)=subdiv(q,Q,[w])
            T=tris(Q);N=normals(q,T);z=zones(s.v,q);wa=w[:,BRAS].sum(1);wj=w[:,JAMB].sum(1);o=off(q,z,wa,wj) if callable(off) else off
            r=q+N*(np.reshape(o,(-1,1)) if np.ndim(o) else o);R=s.p.skin(r,w);X=R.copy() if X is None else X;E,D=edges(Q);E1=E;E=np.vstack([E,D]);es=ease(q,z,wa,wj) if callable(ease) else np.full(len(q),float(ease));wl=np.clip(w[:,s.p.kids['head']].sum(1),0,1)
            L=np.linalg.norm(r[E[:,0]]-r[E[:,1]],axis=1)*s.s*(es[E[:,0]]+es[E[:,1]])/2;B=bend(E1,len(q));LB=np.linalg.norm(r[B[:,0]]-r[B[:,1]],axis=1)*s.s
            pk=np.zeros(len(q)) if pin is None else pin(q,z,wa,wj).astype(float);rg=np.random.default_rng(4+lv);nz=np.sin(X@rg.normal(0,8+8*lv,(3,9))+rg.uniform(0,6,9)).sum(1)/3;X=X+normals(X,T)*(nz*bruit)[:,None]*(1-pk)[:,None];V=np.zeros_like(X);iw=np.ones(len(X));epv=np.full(len(X),float(ep))
            n=pas if lv==0 else pas//2
            for k in range(n):_,i=kd.query(X);pbd(X,V,iw,E,L,.85,B,LB,kB*(1 if lv==0 else .6),it*(2 if lv==0 else 1),g*(1 if k<n*.8 else .3)*(1 if lv==0 else .5),bN[i],b[i],epv,R,pk)
        return dict(X=X,Q=Q,r=r,q=q,w=w,z=z,wa=wa,wj=wj,coupe=coupe)
    def anneau(s,h0,h1,chute=.30,n=56,m=7): # bande autour du cou, qui suit la peau
        v=s.v;nk=W[:,[BI['neck01'],BI['neck02'],BI['neck03'],BI['spine01']]].sum(1);b=np.unique(BF['body'][:,0]);b=b[(nk[b]>.25)&(v[b,1]>s.p.H['neck01'][1]-.6)&(np.linalg.norm(s.N[:1]*0)==0)];a0,a1=s.p.H['neck01'],s.p.H['neck03'];c=lambda y:a0[None]+(a1-a0)[None]*((y-a0[1])/(a1[1]-a0[1]))[:,None]
        C=c(v[b,1]);az=np.arctan2(v[b,0]-C[:,0],v[b,2]-C[:,2]);rr=np.hypot(v[b,0]-C[:,0],v[b,2]-C[:,2]);ok=rr>.25;b,az,rr=b[ok],az[ok],rr[ok];kd=cKDTree(np.stack([np.sin(az)*.6,np.cos(az)*.6,v[b,1]],1));q=[]
        for j in range(m):
            t=np.arange(n)*2*np.pi/n;y=a0[1]+h0+(h1-h0)*j/(m-1)-chute*np.cos(t);d,i=kd.query(np.stack([np.sin(t)*.6,np.cos(t)*.6,y],1),k=4);r=(rr[i]/(d+.02)).sum(1)/(1/(d+.02)).sum(1);r=(np.roll(r,1)+2*r+np.roll(r,-1))/4;cc=c(y);q.append(np.stack([cc[:,0]+np.sin(t)*r,y,cc[:,2]+np.cos(t)*r],1))
        q=np.concatenate(q);Q=[[j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i] for j in range(m-1) for i in range(n)];_,i=cKDTree(v[b]).query(q);w=W[b][i];return q,np.array(Q),w
    def bande(s,y0,y1,n=72,m=6): # bande autour de la taille
        v=s.v;b=np.unique(BF['helper-tights'][:,0]);b=b[(v[b,1]>y0-.5)&(v[b,1]<y1+.5)&(W[b][:,BRAS].sum(1)<.1)];zc=(v[b,2].min()+v[b,2].max())/2;az=np.arctan2(v[b,0],v[b,2]-zc);rr=np.hypot(v[b,0],v[b,2]-zc);kd=cKDTree(np.stack([np.sin(az)*.8,np.cos(az)*.8,v[b,1]],1));q=[]
        for j in range(m):
            t=np.arange(n)*2*np.pi/n;y=np.full(n,y0+(y1-y0)*j/(m-1));d,i=kd.query(np.stack([np.sin(t)*.8,np.cos(t)*.8,y],1),k=6);r=(rr[i]/(d+.05)).sum(1)/(1/(d+.05)).sum(1)
            for _ in range(3):r=(np.roll(r,1)+2*r+np.roll(r,-1))/4
            q.append(np.stack([np.sin(t)*r,y,zc+np.cos(t)*r],1))
        q=np.concatenate(q);Q=np.array([[j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i] for j in range(m-1) for i in range(n)]);d,i=cKDTree(v[b]).query(q,k=6);w=(W[b][i]*(1/(d+.05))[...,None]).sum(1);return q,Q,w/w.sum(1,keepdims=True)
def trancher(T,s,*A_): # coupe nette d'un maillage le long de s=0, garde s<0
    s=np.where(np.abs(s)<1e-6,-1e-6,s);n=len(s);k=s[T]<0;c=k.sum(1);out=[T[c==3]];E={};new=[];pt=lambda a,b:E.setdefault((min(a,b),max(a,b)),n+len(E))
    for t in T[(c==1)|(c==2)]:
        m=s[t]<0;j=int(np.argmax(m)) if m.sum()==1 else int(np.argmin(m));a,b,d=t[j],t[(j+1)%3],t[(j+2)%3];p,q=pt(a,b),pt(a,d)
        new+= [[a,p,q]] if m.sum()==1 else [[p,b,d],[p,d,q]]
    if not E:return T,A_
    e=np.array(list(E));t=(s[e[:,0]]/(s[e[:,0]]-s[e[:,1]]))[:,None];T=np.vstack(out+[np.array(new,int)]);A_=[np.concatenate([a,a[e[:,0]]*(1-t)+a[e[:,1]]*t]) for a in A_];u,iv=np.unique(T,return_inverse=True);return iv.reshape(-1,3),[a[u] for a in A_]
def ourlets_nets(g): # retaille chaque bord un peu en deçà de la limite simulée
    X,r,zz=g['X'],g['r'],np.stack([g['z']['bras'],g['z']['jambe'],g['wa'],g['wj']],1);T=tris(g['Q'])
    for nm,cu in g['coupe']:
        a=zz[:,0] if nm=='bras' else zz[:,1] if nm=='jambe' else r[:,1];ok=(zz[:,2]>.45) if nm=='bras' else (zz[:,3]>.45) if nm=='jambe' else (zz[:,2]<.35)
        if ok.sum()<10:continue
        sg=1 if np.median(a[ok])<cu else -1;s=np.where(ok,sg*(a-cu)+(.07 if nm!='y' else .06),-1.)
        T,(X,r,zz)=trancher(T,s,X,r,zz)
    return X,np.c_[T,T[:,2]],r,zz
def ourlet(X,Q,e=.022,attrs=()): # bord épais replié vers l'intérieur
    T=tris(Q);N=normals(X,T);E=np.stack([Q,np.roll(Q,-1,1)],2).reshape(-1,2);E=E[E[:,0]!=E[:,1]];k=np.sort(E,1);u,i,c=np.unique(k,axis=0,return_inverse=True,return_counts=True);b=E[c[i.ravel()]==1];vs=np.unique(b);nx=np.full(len(X),-1);nx[vs]=np.arange(len(vs))
    n=len(X);m=len(vs);X=X.copy();bo0,bo1=nx[b[:,0]],nx[b[:,1]]
    def lisse(Y,k,f=.5): # moyenne le long du bord seulement
        ct=np.bincount(np.r_[bo0,bo1],minlength=m)[:,None]
        for _ in range(k):s_=np.zeros_like(Y);np.add.at(s_,bo0,Y[bo1]);np.add.at(s_,bo1,Y[bo0]);Y=Y*(1-f)+s_/ct*f
        return Y
    if m:X[vs]=lisse(X[vs],3);N[vs]=lisse(N[vs],10);N[vs]/=np.linalg.norm(N[vs],axis=1)[:,None]+1e-9
    rg=[X[vs]+N[vs]*e*.5,X[vs]-N[vs]*e*.6,None]
    # direction vers l'intérieur du vêtement : moyenne des voisins
    c0=np.zeros((n,3));cc=np.zeros(n)
    for a,bb in(k.T,k.T[::-1]):np.add.at(c0,a,X[bb]);np.add.at(cc,a,1)
    d=(c0/np.maximum(cc,1)[:,None])[vs]-X[vs];d/=np.linalg.norm(d,axis=1)[:,None]+1e-9;d=lisse(d,12) if m else d;d/=np.linalg.norm(d,axis=1)[:,None]+1e-9;rg[2]=X[vs]-N[vs]*e*1.2+d*e*2.2
    Y=np.vstack([X]+rg);a,bq=nx[b[:,0]],nx[b[:,1]];ids=[b.T,(n+a,n+bq),(n+m+a,n+m+bq),(n+2*m+a,n+2*m+bq)];q=[np.asarray(Q)]
    for (p0,p1),(r0,r1) in zip(ids,ids[1:]):q.append(np.stack([p1,p0,r0,r1],1))
    return Y,np.vstack(q),[np.vstack([z]+[z[vs]]*3) for z in attrs]
