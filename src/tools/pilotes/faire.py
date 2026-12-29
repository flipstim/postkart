# Assemble chaque pilote humain et l'écrit pour le jeu : assets/hd_<pilote>.json, assets/lo_<pilote>.json, assets/peau_<pilote>.webp
import sys,base64,json,time;from chef import *;from skimage.measure import marching_cubes;from scipy.ndimage import map_coordinates,gaussian_filter;import fast_simplification as fs
from sdf import V as Vol
OUT=os.environ.get('SORTIE','/home/claude/kart/assets')+'/'
EX=X
PMI=['soft','skin','cloth','wool','hair','felt','leather','wood','stone','cake','glaze','steel','brass','paint','rubber','teeth','wet','leaf','knit','hoops','denim','ongle','lycra']
class Fig:
    def __init__(s,n):s.face=0;s.n=n;s.c=Corps(n);s.t=Tete(s.c);s.p=[];s.h=[];s.rg=np.random.default_rng(8);s.vis=[]
    def add(s,X,T,col,pm,part='body',tri=None,uv=None,N=None,lo=.14,sens=None):
        T=np.asarray(T);N=normals(X,T) if N is None else N;uv=np.zeros((len(X),2)) if uv is None else uv;C=np.asarray(col) if not isinstance(col,str) else np.tile(hx(col),(len(X),1));s.p.append(dict(X=X,T=T,N=N,C=C,uv=uv,pm=pm,part=part,tri=tri or len(T),lo=lo));return s.p[-1]
    def vol(s,v,col,pm,tri,part='head',loc=True,shade=None,lo=.14):
        f=np.pad(v.f,1,constant_values=.4);P,F,_,_=marching_cubes(f,0);P=P-1
        if len(F)>tri*3:P,F=fs.simplify(P.astype(np.float32),F.astype(np.int32),target_count=int(tri*3),agg=4)
        P=P.astype(float);g=np.stack([map_coordinates(v.f,(P+d).T,order=1,mode='nearest')-map_coordinates(v.f,(P-d).T,order=1,mode='nearest') for d in np.eye(3)*.9],1);N=g/(np.linalg.norm(g,axis=1)[:,None]+1e-9);Wd=v.lo+P*v.h;a,b,c=(Wd[F[:,i]] for i in range(3))
        if (np.cross(b-a,c-a)*N[F[:,0]]).sum()<0:F=F[:,::-1]
        C=np.tile(hx(col),(len(Wd),1));C=np.clip(C*shade(Wd)[:,None],0,1) if shade else C
        if loc:Wd,N=s.t.L(Wd),s.t.ND(N)
        return s.add(Wd,F,C,pm,part,tri,N=N,lo=lo)
    def drap(s,g,col,pm,tri=15000,uvf=None,ep=.022,lo=.12):
        X_,Q_,r_,z_=ourlets_nets(g);X,Q,(r,z)=ourlet(X_,Q_,ep,[r_,z_]);uv=np.stack([r[:,0],r[:,1]],1) if uvf is None else uvf(r,z);s.add(X,tris(Q),col if isinstance(col,str) else col(r,z),pm,'body',tri,uv,lo=lo);s.p[-1]['r']=r
    def meche(s,O,N,w,col,part='head',var=None,lo=.3,loc=True,typ=0): # O,N : mèches × points × 3
        if loc:O,N=s.t.L(O),s.t.ND(N);w=np.asarray(w)*s.t.M[1,1]
        n=len(O);s.h.append(dict(O=O,N=N,w=np.broadcast_to(w,(n,)).astype(float),c=col,part=part,v=s.rg.random(n) if var is None else var,lo=lo,typ=typ))
    def grille(s,lo,hi,h=.03): # volume vide + distance au crâne
        v=Vol(lo,hi,h);G=np.stack(np.meshgrid(*v.ax,indexing='ij'),-1).reshape(-1,3);d,_=s.t.sd(G);v.d=np.clip(d,-.4,.45).reshape(v.f.shape).astype(np.float32);return v
    def ao(s):
        h=.05;X=np.vstack([p['X'] for p in s.p]);N=np.vstack([p['N'] for p in s.p]);lo,hi=X.min(0)-.4,X.max(0)+.4;ax=[np.arange(a,b,h) for a,b in zip(lo,hi)];G=np.stack(np.meshgrid(*ax,indexing='ij'),-1);sh=G.shape[:3];G=G.reshape(-1,3);kd=cKDTree(X);d,i=kd.query(G,distance_upper_bound=.22,workers=-1);ok=np.isfinite(d);O=np.zeros(len(G),np.float32);O[ok]=(np.einsum('ij,ij->i',G[ok]-X[i[ok]],N[i[ok]])<0);O=O.reshape(sh)
        for q in s.h: # la chevelure fait aussi de l'ombre
            if q['typ']==2:continue
            j=((q['O'][:,1:-1].reshape(-1,3)-lo)/h).round().astype(int);O[tuple(np.clip(j,0,np.array(sh)-1).T)]=np.maximum(O[tuple(np.clip(j,0,np.array(sh)-1).T)],.55)
        a=gaussian_filter(O,1.6),gaussian_filter(O,4.5);f=lambda P,N:np.clip(1.16-1.15*map_coordinates(a[0],((P+N*.09-lo)/h).T,order=1,mode='nearest')-.55*map_coordinates(a[1],((P+N*.25-lo)/h).T,order=1,mode='nearest'),.22,1)
        for p in s.p:p['ao']=f(p['X'],p['N'])
        for q in s.h:q['ao']=f(q['O'].reshape(-1,3),q['N'].reshape(-1,3)).reshape(q['O'].shape[:2])
        s.aof=f
    # Squelette simplifié : 12 os, poids repris du point de peau le plus proche
    def squelette(s):
        c=s.c;gr=np.zeros(len(BN),int)
        for i,b in enumerate(BN):
            n_=b[:-2];o=0 if b.endswith('.L') else 1
            gr[i]=2+o*3 if n_.startswith('upperarm') else 3+o*3 if n_.startswith('lowerarm') else 4+o*3 if n_.startswith(('wrist','metacarpal','finger')) else 8+o*2 if n_.startswith('upperleg') else 9+o*2 if n_.startswith(('lowerleg','foot','toe')) else 0 if b.startswith(('root','pelvis','spine05','spine04')) else 1
        w=np.zeros((13380,12));[np.add.at(w.T,g,W[:13380,i]) for i,g in enumerate(gr)];s.wsk=w;s.ksk=cKDTree(c.X[:13380]);s.krp=cKDTree(c.v[:13380]);h=c.p.h;J=dict(pel=(h('upperleg01.L')+h('upperleg01.R'))/2,che=h('spine03'),nk=h('neck02'))
        for q in'LR':J.update({'sh'+q:h('upperarm01.'+q),'el'+q:h('lowerarm01.'+q),'wr'+q:h('wrist.'+q),'hi'+q:h('upperleg01.'+q),'kn'+q:h('lowerleg01.'+q),'an'+q:h('foot.'+q)})
        s.J={k:np.round(v,4).tolist() for k,v in J.items()}
    def poids(s,X,repos=False): # repos : le tissu lit ses poids là où il se trouve bras écartés
        d,i=(s.krp if repos else s.ksk).query(X,k=4);k=1/(d+.01);w=(s.wsk[i]*k[...,None]).sum(1);o=np.argsort(-w,1)[:,:2];a=np.take_along_axis(w,o,1);p=a[:,0]/np.maximum(a.sum(1),1e-9);return np.c_[o,np.round(p*255)].astype('u1')
    def dessus(s,X,N): # accessoire posé sur un vêtement : il suit le tissu orienté comme lui
        L_=[p for p in s.p if 'r' in p];w=s.poids(X)
        if not L_:return w
        Y=np.concatenate([p['X'] for p in L_]);M=np.concatenate([p['N'] for p in L_]);wy=np.concatenate([s.poids(p['r'],True) for p in L_]);_,i=cKDTree(np.c_[Y,M*.35]).query(np.c_[X,N*.35]);d=np.linalg.norm(Y[i]-X,axis=1);ok=(d<.38)&(w[:,0]!=4)&(w[:,0]!=7);return np.where(ok[:,None],wy[i],w)
    def ecrire(s):
        s.squelette()
        t=s.t;s.ao();b64=lambda *a:base64.b64encode(b''.join(x.tobytes() for x in a)).decode();i2=lambda X:np.round(X/6*32767).astype('<i2');i1=lambda X:np.round(np.clip(X,-1,1)*127).astype('i1');u1=lambda X:np.round(np.clip(X,0,1)*255).astype('u1')
        for lod,pre in((0,'hd_'),(1,'lo_')):
            o=dict(pm=PMI,rig=s.J,parts={},hair=[],eyes=s.eyes,bouche=s.bouche,pivot=s.__dict__.get('pivot',round(float(s.c.p.h('neck02')[1]),3)),crane=s.__dict__.get('crane',t.L(A(0,t.yt-.15,t.zc)).round(3).tolist()))
            for nm in('body','head'):
                A_=[[] for _ in range(6)];off=0
                PO=[]
                for p in s.p:
                    if p['part']!=nm:continue
                    X,T=p['X'],p['T'];tg=int(p['tri']*(p['lo'] if lod else 1))
                    if len(T)>tg*1.05:
                        Y,F=fs.simplify(X.astype(np.float32),T.astype(np.int32),target_count=max(tg,60),agg=4);_,i=cKDTree(np.c_[X,p['N']*.07]).query(np.c_[Y,normals(Y.astype(float),F)*.07]);X,T,g=Y.astype(float),F,i
                    else:g=np.arange(len(X))
                    for l,x in zip(A_,(X,p['N'][g],np.c_[p['C'][g],p['ao'][g]],p['uv'][g] if len(X)==len(p['X']) else (lambda q_:(lambda d,j:(p['uv'][j]*(1/(d+1e-4))[...,None]).sum(1)/(1/(d+1e-4)).sum(1)[:,None])(*q_.query(X,k=4)))(cKDTree(p['X'])),np.full(len(X),PMI.index(p['pm']),'u1'),T+off)):l.append(x)
                    off+=len(X)
                    if nm=='body':PO.append(s.poids(p['r'][g],True) if 'r' in p else s.dessus(X,p['N'][g]))
                X,N,C,uv,k,T=[np.concatenate(l) for l in A_];assert len(X)<65536,len(X);print(s.n,pre,nm,len(X),len(T),end=' | ');o['parts'][nm]=dict(n=len(X),i=len(T)*3,**(dict(sk=b64(np.concatenate(PO))) if nm=='body' else {}),d=b64(i2(X),np.round(np.clip(uv,-15.9,15.9)/16*32767).astype('<i2'),i1(np.c_[N,0*N[:,0]]),u1(C),T.astype('<u2'),k))
            # visage : maille d'origine de loin, subdivisée de près, paupières en cible de déformation
            if s.face is None:
                json.dump(o,open(OUT+pre+s.n+'.json','w'),separators=(',',':'));print();continue
            X,Q,u,D=s.face[lod];T=tris(Q);N=normals(X,T);key=np.round(u*1e5).astype(np.int64);k=np.stack([Q.ravel(),*key.reshape(-1,2).T],1);uu,iv=np.unique(k,axis=0,return_inverse=True);vi=uu[:,0];Q2=iv.reshape(-1,4);T2=tris(Q2);ao=s.aof(X,N)
            o['face']=dict(n=len(vi),i=len(T2)*3,d=b64(i2(X[vi]),(uu[:,1:]/1e5*32767).clip(0,32767).astype('<i2'),i2(D[vi]*8),i1(np.c_[N[vi],0*vi]),u1(ao[vi]),*([np.zeros(-len(vi)%2,'u1')]),T2.astype('<u2')));print('visage',len(vi),len(T2),end=' | ')
            for q in s.h:
                n=len(q['O']);i=np.arange(n);w=q['w']
                if lod:i=s.rg.permutation(n)[:int(n*q['lo'])];w=w*(1/q['lo'])**.62
                O=q['O'][i];Nn=q['N'][i];ao=q['ao'][i]
                if lod and O.shape[1]>5:j=np.linspace(0,O.shape[1]-1,5).round().astype(int);O,Nn,ao=O[:,j],Nn[:,j],ao[:,j]
                m=O.shape[1];o['hair'].append(dict(part=q['part'],**(dict(sk=b64(s.poids(O[:,O.shape[1]//2]))) if q['part']=='body' else {}),n=len(i),m=m,c=q['c'],t=q['typ'],w=float(w.max()),d=b64(i2(O),i1(Nn),u1(ao),u1(w/w.max()),u1(q['v'][i]))))
                print('mèches',len(i),end=' ')
            print();json.dump(o,open(OUT+pre+s.n+'.json','w'),separators=(',',':'))
        if s.face is None:return
        cv2.imwrite(OUT+f'peau_{s.n}.webp',s.tex[...,::-1],[cv2.IMWRITE_WEBP_QUALITY,82]);print({f:os.path.getsize(OUT+f)//1000 for f in(f'hd_{s.n}.json',f'lo_{s.n}.json',f'peau_{s.n}.webp')})
    # --- Éléments communs
    def visage(s,o,iris):
        c,t=s.c,s.t;s.tex,U=peau(t,o);v2=c.v+sum(target(EX+f'eye-{q}-closure') for q in('left','right'))*o.get('clos',1.);D=c.p.skin(v2)-c.X;q,(x,d),_=compact(t.q0,c.X,D);x1,q1,(d1,)=subdiv(x,q,[d]);
        # coordonnées de texture subdivisées linéairement, coin par coin, dans le même ordre que les faces
        tr=q[:,2]==q[:,3];ce=np.where(tr[:,None],U[:,:3].mean(1),U.mean(1));L=[]
        for j in range(4):
            m=np.ones(len(q),bool) if j<3 else ~tr;e1=(U[:,j]+U[:,(j+1)%4])/2;e0=(U[:,j]+U[:,j-1])/2
            if j==2:e1=np.where(tr[:,None],(U[:,2]+U[:,0])/2,e1)
            if j==0:e0=np.where(tr[:,None],(U[:,2]+U[:,0])/2,e0)
            L.append(np.stack([U[:,j],e1,ce,e0],1)[m])
        s.face=[(x1,q1,np.concatenate(L),d1),(x,q,U,d)];X=x1;T=tris(q1);k=X[T[:,0],1]>t.L(A(0,-1.25,0))[1]
        s.p.append(dict(X=X,T=T[k],N=normals(X,T),C=np.zeros((len(X),3)),uv=np.zeros((len(X),2)),pm='skin',part='x',tri=1,lo=1)) # participe à l'occlusion seulement
        s.eyes=[dict(c=t.L(e).round(4).tolist(),r=round(float(t.er*t.M[1,1]*o.get('oeil',1.)),4),iris=iris) for e in t.eye];s.bouche=t.L(A(0,t.ym,t.zm)).round(3).tolist();s.o=o
    def cils(s,col,k=1.,n=90):
        c=s.c
        for q in'lr':
            for a,(L,dn) in(('2',(.085*k,1)),('1',(.034*k,-1))):
                f=BF[f'helper-{q}-eyelashes-{a}'][:,0];u=np.unique(f);x=s.t.loc[u];e=s.t.eye[0 if q=='l' else 1];r=np.linalg.norm(x-e,axis=1);inn=x[r<np.percentile(r,34)];inn=inn[np.argsort(inn[:,0])];cl=(c.p.skin(c.v+target(EX+f"eye-{'left' if q=='l' else 'right'}-closure"))-c.X)[u][r<np.median(r)]
                P=spl(np.array([g_.mean(0) for g_ in np.array_split(inn,8)]),n);P=e+(P-e)*1.02;d=P-e;d/=np.linalg.norm(d,axis=1)[:,None];sd=1 if q=='l' else -1;g=np.linspace(-1,1,n);out=d*A(.6,.2,1)+A(0,.35*dn,0)+A(1,0,0)*(g*.75)[:,None];out/=np.linalg.norm(out,axis=1)[:,None];ln=L*(.65+.35*(1-g**2)+.25*np.clip(g*sd,0,1))*s.rg.uniform(.8,1.1,n)
                O=np.stack([P-out*.012]+[P+out*(ln*w)[:,None]+A(0,dn,0)*(ln*w*w*.55)[:,None] for w in(.33,.66,1.)],1);N=np.repeat(d[:,None],4,1);s.meche(O,N,.0075,col,typ=1,lo=.5)
    def sourcils(s,col,n=420,ep=1.,lon=.12,haut=0,w=.0085,var=None):
        t=s.t
        def f(C,T):x=np.abs(C[:,0]);u=(x-.115)/.42;ar=t.ye+.185+haut+.060*np.sin(np.clip(u,0,1)*2.5)-.075*np.clip(u-.6,0,1)*2;return (np.abs(C[:,1]-ar)<(.040-.026*np.clip(u,0,1))*ep)*(u>0)*(u<1)*(C[:,2]>t.zc)
        P,N=t.semis(f,n,s.rg);x=np.abs(P[:,0]);u=np.clip((x-.115)/.42,0,1);sd=np.sign(P[:,0]);D=np.stack([sd*(.45+.8*u),.55-1.05*u,-.1-.3*u],1);O,NN=t.pousse(P,N,lambda c_,n_,k:D,lon*(1-.35*u)*s.rg.uniform(.7,1.1,n),5,.008,.12);s.meche(O,NN,w,col,lo=.4,var=var)
    def dents(s):
        for g,cl,pm in(('helper-upper-teeth','#efe6d6','teeth'),)and((g,cl,pm) for g,cl,pm in(('helper-upper-teeth','#e9dfcd','teeth'),)):q,(x,),_=compact(BF[g][:,0],s.c.p.skin(s.c.v+A(0,-.045,.012)));x,q,_=subdiv(x,q);s.add(x,tris(q),cl,pm,'head',2600 if 't' in pm[:2] else 800,lo=.12)
    def peaunue(s,keep,o,tri=9000):
        c=s.c;v=c.v;z=zones(v,v);wa=W[:,BRAS+[i for i,b in enumerate(BN) if b.startswith(('finger','metacarpal'))]].sum(1);wj=W[:,JAMB+[i for i,b in enumerate(BN) if b.startswith('toe')]].sum(1);Q=BF['body'][:,0];Q=Q[keep(v,z,wa,wj)[Q].all(1)];tip=np.zeros(len(v));ong=np.zeros(len(v))
        for L in('.L','.R'):
            for i in range(1,6):
                b=f'finger{i}-3{L}';T=c.p.T[b];Hh=c.p.H[b];d=np.linalg.norm(v-T,axis=1);tip=np.maximum(tip,np.exp(-(d/.16)**2)*.8);k=c.p.H[f'finger{i}-2{L}'];tip=np.maximum(tip,np.exp(-(np.linalg.norm(v-k,axis=1)/.10)**2)*.5);k2=c.p.H[f'finger{i}-3{L}'];ax=(T-k2)/np.linalg.norm(T-k2);m_=(v-k2)@ax/np.linalg.norm(T-k2);pn=normals(v,tris(BF['body'][:,0]));dos=pn@(lambda u:u/np.linalg.norm(u))(A(.45*(1 if L=='.L' else -1),.9,.1) if i>1 else A(.1*(1 if L=='.L' else -1),.45,.9));ong=np.maximum(ong,sm(.52,.62,m_)*sm(1.12,1.0,m_)*sm(.55,.75,dos)*(d<.35))
        tb=z['bras'];ren=np.where(tb<1.2,sm(.60,.54,tb),sm(1.78,1.71,tb))*(wa>.5)*.030;q,(x,a),_=compact(Q,c.X-c.nb*ren[:,None],np.stack([tip,ong],1));x,q,(a,)=subdiv(x,q,[a]);C=hx(o['peau'])*(1-a[:,:1]*.55)+hx(o.get('rouge','#c85a48'))*a[:,:1]*.55;C=C*(1-a[:,1:]*.75)+hx('#e9bfae')*a[:,1:]*.75;C*=(1+.18*(noise(x[:,0]*3,x[:,1]*3,x[:,2]*3,1.)-.5))[:,None];s.add(x,tris(q),C*.97,'skin','body',tri,lo=.12)
    def chaussures(s,col,semelle,pm='leather',tige=.05,lacets=None,genre='basket',chaussette='#d8d2c4',garde=None):
        c=s.c;v=c.v;H=c.p.H['foot.L'];tw=[i for i,b in enumerate(BN) if b.startswith(('foot.L','toe'))];z1=(v[:13380,2]-H[2])[(W[:13380,tw].sum(1)>.6)&(v[:13380,0]>0)].max()+.10;z0=-.68;bs=-.78
        cx=lambda z:np.interp(z,[z0,z1-.6,z1],[.03,.11,.08]);w=lambda z:np.interp(z,[z0+.36,.35,z1-.72,z1-.42],[.35,.35,.47,.41])
        def bas(v_,e,y0,y1):X,Y,Z=v_.P();q=np.clip(Z,z0+.36,z1-.42);d=np.hypot(X-cx(q),Z-q)-w(q)-e;return np.maximum(d,np.abs(Y-(y0+y1)/2)-(y1-y0)/2)
        lo,hi=(-.62,-.95,z0-.2),(.78,tige+.35,z1+.2);u=Vol(lo,hi,.030);u.ell((.05,-.36,z0+.42),(.35,.42,.40)).ell((.06,-.34,.28),(.36,.44,.62),.15).ell((.11,-.50,z1-.74),(.46,.27,.60),.16).ell((.09,-.54,z1-.40),(.39,.21,.36),.12).cap((.04,-.25,-.10),(.03,tige+.2,-.06),.345,.35,.16)
        u.cut(lambda x,y,z:y-tige-.10*np.clip(z+.1,-1,1)*(tige<.2),.03).cut(lambda x,y,z:bs+.10-y,.02).cap((.03,tige-.12,-.06),(.03,tige+.5,-.05),.30,.31,0,'s')
        if tige>.3:u.disp(lambda x,y,z:.022*np.sin(15*y+5*z)*np.clip((y+.45)*2,0,1)*np.clip(1-(z-.5)*2,0,1))
        if genre!='espadrille':u.disp(lambda x,y,z:-.016*np.exp(-((z-(z1-.60)-.10*np.cos(x*3))/.022)**2)) # couture du bout
        S0=Vol(lo,hi,.030);S0.f=np.minimum(bas(S0,.035,bs-.02,bs+(.20 if genre=='espadrille' else .15)),.45).astype(np.float32)
        if genre=='espadrille':S0.disp(lambda x,y,z:.014*np.sin(26*(z+x)+18*y)+.010*np.sin(48*y))
        P_=[(u,col,pm,1700),(S0,semelle,'wool' if genre=='espadrille' else 'rubber',900)]
        def haut(x,z):y=np.linspace(tige+.3,-.7,120);f_=u.at(np.stack([np.full(120,x),y,np.full(120,z)],1));j=np.argmax(f_<0);return y[j]
        if lacets:
            l=Vol(lo,hi,.022)
            for i in range(5):
                z=.42+i*.13;y=[haut(x,z+.05*sg) for x,sg in((-.17,-1),(.05,0),(.27,1))];l.tube(spl([(-.17,y[0]+.015,z-.05),(.05,y[1]+.03,z),(.27,y[2]+.015,z+.05)],8),.026);l.tube(spl([(.27,y[2]+.015,z-.05),(.05,y[1]+.03,z),(-.17,y[0]+.015,z+.05)],8),.026)
            y=haut(.05,.40)+.05;[l.tor((.05+q*.10,y,.40),.075,.02,rot(.9,0,q*.5),fl=.8) for q in(-1,1)];P_.append((l,lacets,'cloth',900))
        if genre=='crampons':
            l=Vol(lo,hi,.024);[l.cap((cx(z)+q*.24,bs,z),(cx(z)+q*.24,bs-.09,z),.060,.045) for q in(-1,1) for z in(z0+.3,z0+.62,z1-1.05,z1-.70,z1-.40)];P_.append((l,'#b9bec2','steel',500))
        if garde:l=Vol(lo,hi,.026);l.tor((.03,tige-.01,-.06),.335,.055,rot(np.pi/2,0,0));l.disp(lambda x,y,z:.02*(noise(x,y,z,14.)-.5));P_.append((l,garde,'wool',900))
        for q,L_ in((1,'.L'),(-1,'.R')):
            M=c.p.M[BI['foot'+L_]];Hq=c.p.H['foot'+L_]
            for vv,cc,pp,tr in P_:
                p=s.vol(vv,cc,pp,tr,'body',False);X=p['X']*A(q,1,1);N=p['N']*A(q,1,1);p['X']=(X+Hq)@M[:3,:3].T+M[:3,3];N=N@M[:3,:3].T;p['N']=N/np.linalg.norm(N,axis=1)[:,None];p['T']=p['T'] if q>0 else p['T'][:,::-1]
            a=c.p.h('foot'+L_);k=c.p.h('lowerleg01'+L_);d=(k-a)/np.linalg.norm(k-a);e=a+d*1.25*c.s;l=Vol(np.minimum(a,e)-.25,np.maximum(a,e)+.25,.018);l.cap(a-d*.10*c.s,e,.29*c.s,.33*c.s).disp(lambda x,y,z:.003*np.sin(130*y));s.vol(l,chaussette,'knit',420,'body',False)
    def sur(s,g,pts,dos=False): # points donnés au repos (x,y, face avant) → sur le vêtement posé
        zc=s.c.p.H['neck01'][2];k=(g['r'][:,2]<zc) if dos else (g['r'][:,2]>zc);i0=np.where(k)[0];kd=cKDTree(g['r'][i0][:,:2]);_,i=kd.query(np.asarray(pts,float)[:,:2]);i=i0[i];N=normals(g['X'],tris(g['Q']));return g['X'][i],N[i]
    def col(s,g,col,h=(-.10,.34),chute=.32,off=.27,pm='cloth'): # col droit
        b=s.c.anneau(*h,chute,64,5);k=s.c.tissu(None,base=b,off=off,ease=1.0,pas=10,kB=.3,bruit=.004,ep=.03,g=0,pin=lambda q,z,wa,wj:.7+0*wa,sur=());s.drap(k,col,pm,5200,ep=.035)
    def rep(s):v=s.c.p.H;return v['upperleg01.L'][1],v['neck01'][1],v['upperarm01.L'][1]
    def foulard(s,col,off=.13,ease=1.18,h=(-.15,.62),chute=.30,pm='cloth',tri=5200,sur=()):
        g=s.c.tissu(None,base=s.c.anneau(*h,chute),off=off,ease=ease,pas=60,kB=.05,bruit=.035,ep=.05,g=.0014,sur=sur);s.drap(g,col,pm,tri,ep=.03);return g
    def noeud(s,p,col,k=1.,N=None): # nœud et deux pans plats
        p=A(*p);v=Vol(p-A(.4,.75,.3)*k,p+A(.4,.25,.35)*k,.012);v.ell(p,A(.075,.085,.06)*k)
        for q,(a,L) in((-1,(.36,.46)),(1,(.22,.40))):
            d=A(np.sin(a)*q,-np.cos(a),.02)
            for i in range(7):t=(i+1)/7;v.ell(p+d*L*t*k+A(0,0,.035-.02*t)*k,A(.045+.075*t if i<6 else .075,.075,.026)*k,.04,rot(0,.30*np.sin(i*.9+q),q*a))
        v.disp(lambda x,y,z:.007*np.sin(40*x/k+9*y)+.003*np.sin(80*x/k-14*y));s.vol(v,col,'cloth',2400,'body',loc=False)
