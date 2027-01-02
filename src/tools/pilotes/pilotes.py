from faire import *
HAUT=(.62,.64,.60,.40,.10,-.22,-.10,.18,-.30,-.95,-1.05)
def bas(yh):return dict(exc=lambda s:s.ba<.4,coupe=[('jambe',1.77),('y',yh+.95)],keep=lambda v,z,wa,wj:(v[:,1]<yh+1.0)&(wa<.3)&(z['jambe']<1.93)&(v[:,1]>yh-6.6),pin=lambda q,z,wa,wj:(q[:,1]>yh+.75)*.9+(z['jambe']>1.65)*(wj>.5)*.6)
def torse(yh,yn,sl,yb=-.6):return dict(exc=lambda s:s.bj<.45,coupe=[('bras',sl),('y',yh+yb)],keep=lambda v,z,wa,wj:((v[:,1]>yh+yb)&(wj<.6)&(v[:,1]>yh-3))&~((wa>.5)&(z['bras']>sl)),pin=lambda q,z,wa,wj:(q[:,1]>yn)*.3+((q[:,1]<yh+yb+.45)&(wa<.3))*(.8 if yb>0 else .4))
def court(s,o,n=2600,lon=(.30,.55),sens=None,boucle=None,col='#2c1b12',w=.075,souleve=.35,H=HAUT,colle=.05,lo=.3,m=6): # coupe courte
    t=s.t;P,N=t.semis(lambda C,T:t.cuir(C,H),n,s.rg);k=sm(t.ye,t.yt-.1,P[:,1]);L=(lon[0]+(lon[1]-lon[0])*k)*s.rg.uniform(.75,1.15,n);O,NN=t.pousse(P,N,sens,L,m,colle+.10*k,souleve,.02,boucle,s.rg);s.meche(O,NN,w,col,lo=lo);return P,N
def festayre():
    s=Fig('festayre');c,t=s.c,s.t;yh,yn,ye=s.rep();sk='#d8a586'
    o=dict(peau=sk,rouge='#c4604a',levre='#b06a58',levk=.7,cheveu='#2a1a12',barbe=.20,cbarbe='#5a4438',taches=.18,joues=.42);s.visage(o,'#5b3a1f');s.cils('#1c120d',.85);s.dents();s.sourcils('#2a1a12',970,1.01,0.12,0,.0085)
    dirf=lambda c_,n,k:np.stack([.35*np.sign(c_[:,0]+.12)+.25,np.where(c_[:,1]>t.ye+.75,.35,-.75),np.where(c_[:,2]>.5,.35,-.45)],1);court(s,o,5200,(.22,.60),dirf,(.050,1.6),'#33201a',.052,.42,lo=.2)
    P,N=t.semis(lambda C,T:t.cuir(C)*(C[:,2]>.55)*(C[:,1]>t.ye+.55),420,s.rg);O,NN=t.pousse(P,N,lambda c_,n,k:np.stack([.55+0*c_[:,0],.55-1.3*np.full(len(c_),k),.55+0*c_[:,0]],1),s.rg.uniform(.55,.85,420),7,.10,.6,.1,(.06,1.6),s.rg);s.meche(O,NN,.050,'#3a251c',lo=.45)
    lunettes(s,.80,-.62,'#ece8df','#5a1018')
    ch=c.tissu(**torse(yh,yn,.62,.75),off=lambda q,z,wa,wj:.20-.13*sm(yh+1.5,yh+.7,q[:,1])*(wa<.3),ease=1.085);s.drap(ch,'#ddd8cc','cloth',15000)
    pa=c.tissu(**bas(yh),off=.16,ease=1.08);s.drap(pa,'#d6d0c2','cloth',9000)
    s.peaunue(lambda v,z,wa,wj:(wa>.5)&(z['bras']>.52),o,11000);s.chaussures('#9a1f28','#c9a870','cloth',-.05,genre='espadrille',chaussette='#e0dacd')
    ceinture(s,'#8f1a22',sur=[ch,pa]);s.foulard('#9e1b24',.15,1.2,(-.22,.36),.46,sur=[ch]);dos=c.tissu(lambda v,z,wa,wj:(v[:,2]<c.p.H['neck01'][2]-.05)&(v[:,1]>yn-2.1+np.abs(v[:,0])*1.25)&(v[:,1]<yn+.2)&(np.abs(v[:,0])<1.6),off=.34,ease=1.03,pin=lambda q,z,wa,wj:(q[:,1]>yn-.15)*.8,ep=.05,pas=40,sur=[ch]);s.drap(dos,'#9e1b24','cloth',3000,ep=.02)
    f,_=s.sur(ch,[(0,yn-.55,0)]);s.noeud(f[0]+A(0,.05,.07),'#9e1b24',1.0);return s
def ceinture(s,col,h=(.80,1.50),sur=(),pm='cloth',ep=.055): # enroulée sur la taille, par-dessus les vêtements déjà posés
    yh,yn,_=s.rep();n,m=150,16;q,Q,w=s.c.bande(yh+h[0],yh+h[1],n,m);R=s.c.p.skin(q,w).reshape(m,n,3);G=np.vstack([x['X'] for x in sur]);C=R.mean(1,keepdims=True);d=R-C;r0=np.linalg.norm(d,axis=2);d/=r0[...,None];r=np.zeros((m,n))
    for j in range(m):
        g=G[np.abs(G[:,1]-C[j,0,1])<.45]-C[j,0]
        for i in range(n):t=g@d[j,i];o=np.linalg.norm(g-t[:,None]*d[j,i],axis=1);k=(o<.055)&(t>r0[j,i]*.6)&(t<r0[j,i]*1.42);r[j,i]=t[k].max() if k.any() else r0[j,i]
    r=np.maximum(r,r0)
    for _ in range(2):r=np.maximum(r,np.maximum(np.roll(r,1,1),np.roll(r,-1,1)))
    r=gaussian_filter(r,(2.2,3.),mode=('nearest','wrap'));J,I=np.meshgrid(np.linspace(0,1,m),np.arange(n)*2*np.pi/n,indexing='ij')
    r+=ep*(.55+.45*np.sin(np.pi*J)**.5)+.013*np.sin(J*19+1.6*np.sin(I*2)+.8*np.sin(I*5+1))+.006*np.sin(J*41-2*np.sin(I*3));X=(C+d*r[...,None]).reshape(-1,3);X,Q,_=ourlet(X,Q,.05);s.add(X,tris(Q),col,pm,'body',5600,lo=.14)
def lunettes(s,dy,tilt,col,verre): # relevées sur le front
    t=s.t;e=A(0,t.ye+dy,0);v=t.L;V0=s.grille((-1.0,e[1]-.45,-.3),(1.0,e[1]+.5,1.6),.022);l=Vol((-.7,e[1]-.35,.3),(.7,e[1]+.4,1.6),.022)
    zz=lambda x,y:(lambda f:f[np.argmax(f[:,2]),2])(t.V[(abs(t.V[:,0]-x)<.12)&(abs(t.V[:,1]-y)<.12)&(t.V[:,2]>0)])
    for q in(-1,1):c=A(q*.305,e[1],zz(q*.305,e[1])+.17);R=rot(tilt,q*.20,0);V0.tor(c,.235,.045,R,fl=1);l.ell(c-A(0,0,.005),A(.225,.225,.03),0,R);V0.cap(c+A(q*.24,.0,-.04),A(q*.86,t.ye+.32,.18),.034,.026)
    c=A(0,e[1]+.03,zz(0,e[1])+.20);V0.cap(c-A(.09,0,0),c+A(.09,0,0),.036);s.vol(V0,col,'paint',2400);s.vol(l,verre,'wet',700)
def maite():
    s=Fig('maite');c,t=s.c,s.t;yh,yn,ye=s.rep();sk='#e6b394'
    o=dict(peau=sk,rouge='#d0604c',levre='#b8605a',levk=.62,cheveu='#6a2f18',taches=.85,joues=.5,cernes=.6,cuirk=.85);s.visage(o,'#4d6b3a');s.cils('#1d100b',1.15,100);s.dents();s.sourcils('#5c2c18',693,0.66,.10,.02,.0085)
    # raie au milieu, cheveux tirés vers deux tresses
    n=3400;P,N=t.semis(lambda C,T:t.cuir(C),n,s.rg);sd=np.where(P[:,0]>=0,1.,-1.);nat=A(.80,-.62,.02)
    def f(c_,n_,k):d=np.stack([sd*nat[0],np.full(n,nat[1]),np.full(n,nat[2])],1)-c_;d/=np.linalg.norm(d,axis=1)[:,None]+1e-6;return d+np.stack([sd*.35,0*sd,0*sd],1)*(1-k)
    L=np.linalg.norm(np.stack([sd*nat[0],np.full(n,nat[1]),np.full(n,nat[2])],1)-P,axis=1)*1.12;O,NN=t.pousse(P,N,f,L,8,.05+.07*s.rg.random(n),.12,0,(.012,1.2),s.rg);s.meche(O,NN,.085,'#7b361b',lo=.3)
    P,N=t.semis(lambda C,T:t.cuir(C)*(C[:,2]>.35)*(np.abs(C[:,0])>.45)*(C[:,1]<t.ye+.6),46,s.rg);q=np.sign(P[:,0]);O,NN=t.pousse(P,N,lambda c_,n_,k:np.stack([q*.10,-1+0*q,.12+0*q],1),s.rg.uniform(.6,1.0,46),8,.07,.4,.1,(.05,1.1),s.rg);s.meche(O,NN,.04,'#8a4020',lo=1.)
    ch=c.tissu(**torse(yh,yn,1.80),off=.20,ease=1.10);s.drap(ch,'#ddd6c6','cloth',12000)
    pa=c.tissu(**bas(yh),off=.10,ease=1.05);s.drap(pa,'#33475f','denim',8000)
    s.peaunue(lambda v,z,wa,wj:(wa>.5)&(z['bras']>1.70),o,9000);s.chaussures('#5b3820','#2a1c14',tige=.42,garde='#ddd0b8',lacets='#2a1c14',chaussette='#b9a98c')
    gi=c.tissu(lambda v,z,wa,wj:(v[:,1]>yh+.1)&(v[:,1]<yn-.15)&(wa<.42)&(wj<.5)&~((np.abs(v[:,0])<.36)&(v[:,2]>c.p.H['neck01'][2]+.2)),off=.44,ease=1.02,ep=.06,pas=40,kB=.3,sur=[ch],niv=2,g=.0004,pin=lambda q,z,wa,wj:(q[:,1]>yn-1.1)*.55);X,Q,_=subdiv(gi['X'],gi['Q']);X,Q,_=ourlet(X,Q,.07);T=tris(Q);N=normals(X,T);pt=X[s.rg.permutation(len(X))[:1500]];d,_=cKDTree(pt).query(X);X=X+N*(.055*np.sqrt(np.clip(1-(d/.085)**2,0,1)))[:,None];s.add(X,T,'#d3c7b0','wool','body',11000,lo=.16);toison(s,X,normals(X,T),T,5200,'#e6dcc8')
    s.foulard('#96202a',.12,1.2,sur=[ch]);f,_=s.sur(ch,[(0,yn-.42,0)]);s.noeud(f[0]+A(0,.03,.06),'#96202a',.85)
    tresses(s,ch,gi,'#7b361b','#96202a');beret(s,'#1d2c4a','#15161b',A(.10,0,-.10),.97,-.26);return s
def toison(s,X,N,T,n,col,L=.075,part='body',w=.030):
    a=np.linalg.norm(np.cross(X[T[:,1]]-X[T[:,0]],X[T[:,2]]-X[T[:,0]]),axis=1);i=s.rg.choice(len(T),n,p=a/a.sum());u=s.rg.random((n,2));u=np.where(u.sum(1,keepdims=True)>1,1-u,u);t=T[i];P=X[t[:,0]]*(1-u.sum(1,keepdims=True))+X[t[:,1]]*u[:,:1]+X[t[:,2]]*u[:,1:];N=N[t].mean(1);N/=np.linalg.norm(N,axis=1)[:,None]+1e-9
    d=s.rg.normal(0,1,(n,3));d-=N*(d*N).sum(1)[:,None];d/=np.linalg.norm(d,axis=1)[:,None];b=np.cross(N,d);r=L*s.rg.uniform(.35,.6,(n,1));O=[P+N*(L*.9*np.sin(q*2.6))+(d*np.sin(q*6.2)+b*(1-np.cos(q*6.2)))*r*(1-.45*q) for q in np.linspace(0,1,12)]
    s.meche(np.stack(O,1),np.repeat((N+d*.4)[:,None],12,1),w,col,part=part,loc=False,lo=.25,typ=2,var=s.rg.uniform(.3,.9,n))
def tresses(s,ch,gi,col,rub,cotes=(-1,1),haut=-.62,av=1.,brin='#8a4322',fond='#74351a'):
    t=s.t;c=s.c;kd=cKDTree(np.vstack([ch['X'],gi['X']]));Nn=np.vstack([normals(ch['X'],tris(ch['Q'])),normals(gi['X'],tris(gi['Q']))]);PX=np.vstack([ch['X'],gi['X']]);u=c.s*1.24
    for q in cotes:
        a=t.L(A(q*.80,haut,.02));P=spl([a,a+A(q*.05,-.30,.02),a+A(q*.02,-.62,.16*av),a+A(-q*.10,-1.05,.38*av),a+A(-q*.14,-1.35,.42*av)],80)
        for _ in range(14): # la tresse repose sur le gilet, sans coude
            d,i=kd.query(P);sd=np.einsum('ij,ij->i',P-PX[i],Nn[i]);pu=np.clip(.24-sd,0,.06)*(d<.5)*(1 if av==1 else np.clip(np.linspace(-.9,2.2,80),0,1))
            for _ in range(8):pu[1:-1]=(pu[:-2]+2*pu[1:-1]+pu[2:])/4
            P=P+np.stack([0*pu,.0*pu,pu],1)
            for _ in range(6):P[1:-1]=(P[:-2]+2*P[1:-1]+P[2:])/4
        if av<1:P[:,2]=np.minimum(P[:,2],np.interp(np.linspace(0,1,80),[0,.35,.6],[P[0,2]+.02,P[0,2]+.20,9]))
        T=np.gradient(P,axis=0);T/=np.linalg.norm(T,axis=1)[:,None];S0=np.cross(T,A(0,0,1));S0/=np.linalg.norm(S0,axis=1)[:,None];F=np.cross(S0,T);w=np.linspace(0,1,80);R=.092*(1-.36*w)
        v=Vol(P.min(0)-.2,P.max(0)+.2,.02)
        for j in range(3):
            ph=w*19+j*2*np.pi/3;Z=P+S0*(np.sin(ph)*R*.86)[:,None]+F*(np.sin(2*ph)*R*.42)[:,None];v.tube(Z[::1],R[::16][[0,-1]]*.62,.004);TT=np.gradient(Z,axis=0);TT/=np.linalg.norm(TT,axis=1)[:,None]
            n=26;k0=s.rg.integers(0,66,n);an=s.rg.uniform(0,6.283,n);B=np.cross(TT,F);B/=np.linalg.norm(B,axis=1)[:,None];C=np.cross(B,TT);O=[];NN=[]
            for m in range(6):k=np.minimum(k0+m*2,79);e=np.cos(an)[:,None]*B[k]+np.sin(an)[:,None]*C[k];O.append(Z[k]+e*(R[k]*(.62+.12*np.sin(m*.62)))[:,None]);NN.append(e)
            s.meche(np.stack(O,1),np.stack(NN,1),.018,brin,loc=False,lo=.3)
        s.vol(v,fond,'hair',7000,loc=False);e=P[-1];n=46;d=np.stack([s.rg.normal(0,.22,n),-np.ones(n),s.rg.normal(.1,.22,n)],1);O=np.stack([e+d*A(1,1,1)*x+np.stack([np.sin(x*9+np.arange(n))*.012,0*d[:,0],0*d[:,0]],1) for x in(-.06,.03,.10,.17,.23)],1);s.meche(O,np.repeat((d*A(1,0,1)+A(0,0,.3))[:,None],5,1),.045,col,loc=False,lo=.6)
        r=Vol(e-.22,e+.22,.013);M=rot(1.35,0,0);r.tor(e+A(0,.05,0),.062,.028,M);[r.ell(e+A(g*.085,.055,.06),A(.075,.05,.026),.015,rot(0,0,g*.4)) for g in(-1,1)];r.ell(e+A(0,.05,.075),.028).cap(e+A(.01,.03,.07),e+A(.05,-.09,.09),.02,.03).cap(e+A(-.01,.03,.07),e+A(-.04,-.08,.09),.02,.03);s.vol(r,rub,'cloth',1300,loc=False)
def beret(s,col,cuir,dec,k,tilt,tx=-.10):
    t=s.t;yb=t.ye+.60;g=s.grille((-1.5,yb-.3,-1.75),(1.5,t.yt+.75,1.6),.036);R=rot(tx,0,tilt);cc=A(0,t.yt-.23,t.zc-.07)+dec
    g.f=np.minimum(g.f,np.where(1,g.d-.075,0));X,Y,Z=g.P();pl=(Y-(yb+.04+.10*(Z-t.zc)+np.tan(tilt)*X*.35));g.f=np.maximum(g.f,-pl).astype(np.float32);g.ell(cc,A(1.20*k,.27,1.20*k),.10,R);g.ell(cc-A(0,.13,.02),A(1.04*k,.22,1.05*k),.14,R)
    g.disp(lambda x,y,z:.020*np.sin(7*np.arctan2(x-cc[0],z-cc[2])+4*noise(x,y,z,1.1))*np.clip((np.hypot(x-cc[0],z-cc[2])-.45)*2,0,1)+.035*(noise(x,y,z,1.9)-.5)+.012*(noise(x,y,z,5)-.5));tp=cc+R@A(0,.21,0);g.cap(tp,tp+A(.03,.16,.02),.030,.020,.05);s.vol(g,col,'felt',6500,lo=.16)
    b=s.grille((-1.2,yb-.35,-1.5),(1.2,yb+.6,1.5),.026);X,Y,Z=b.P();h=(Y-(yb+.03+.10*(Z-t.zc)+np.tan(tilt)*X*.35));b.f=np.maximum(np.abs(b.d-.085)-.035,np.abs(h)-.085).astype(np.float32);s.vol(b,cuir,'leather',2200);return cc,R
def pack():
    s=Fig('pack');c,t=s.c,s.t;yh,yn,ye=s.rep();ye=t.ye;sk='#d39877'
    o=dict(peau=sk,rouge='#b8503f',levre='#a45a4c',levk=.65,cheveu='#4a2a1a',barbe=.95,cbarbe='#4a2a1a',joues=.6,nez=.5,couperose=.12,cernes=1.1);s.visage(o,'#4a6f8e');s.cils('#1f130d',.6);s.sourcils('#4d2b1a',1432,1.56,.15,-.01,.0085)
    barbe(s,3600,(.24,.50),'#5a3019',.075,.55);moustache(s,900,'#5f331b',(.26,.46),.066)
    jer=c.tissu(**torse(yh,yn,.66,.10),off=lambda q,z,wa,wj:.14+.14*sm(yh+1.2,yh+.3,q[:,1])*(wa<.3),ease=1.05);sy=c.p.H['upperarm01.L'][1];s.drap(jer,'#6b1721','hoops',26000,lambda r,z:(lambda b:np.stack([r[:,0],(1-b)*r[:,1]+b*(sy+.1-np.clip(z[:,0],0,2)*2.6)],1))(sm(.1,1.0,z[:,0])*sm(.1,.8,z[:,2])))
    s.col(jer,'#d8d0be',(.04,.40),pm='knit')
    pa=c.tissu(lambda v,z,wa,wj:(v[:,1]<yh+.75)&(wa<.3)&(z['jambe']<.70)&(v[:,1]>yh-6.6),coupe=[('jambe',.62)],exc=lambda s:s.ba<.4,off=.11,ease=1.04,pin=lambda q,z,wa,wj:(q[:,1]>yh+.75)*.9);s.drap(pa,'#d9d3c6','cloth',6500)
    ba=c.tissu(lambda v,z,wa,wj:(wj>.5)&(z['jambe']>1.22)&(z['jambe']<1.97),coupe=[('jambe',1.2),('jambe',1.95)],off=.10,ease=lambda q,z,wa,wj:1.02+.22*(z['jambe']>1.6),pin=lambda q,z,wa,wj:(z['jambe']<1.3)*.6+(z['jambe']>1.9)*.6,g=.0014,bruit=.03);s.drap(ba,'#6b1721','knit',4200)
    s.peaunue(lambda v,z,wa,wj:((wa>.5)&(z['bras']>.54))|((wj>.5)&(z['jambe']>.52)&(z['jambe']<1.36)),o,13000);s.chaussures('#1d1e21','#d8d4c8',tige=.06,lacets='#ece6d8',genre='crampons',chaussette='#6b1721')
    casque(s);return s
def barbe(s,n,lon,col,w,ondu=.35,bas=.12,haut=0,souleve=.35,var=None):
    t=s.t;P,N=t.semis(lambda C,T:t.barbe(C,haut,bas)*(t.at['levres'][T].mean(1)<.04),n,s.rg);f=sm(t.ym+.3,t.ymen,P[:,1]);L=(lon[0]+(lon[1]-lon[0])*f)*s.rg.uniform(.75,1.15,n);O,NN=t.pousse(P,N,lambda c_,n_,k:np.stack([-.25*np.sign(P[:,0])*np.clip(np.abs(P[:,0])*2,0,1),-1+0*L,.10+.20*f],1),L,6,.02+.09*f,souleve,.05,(.018*ondu/.35,1.3),s.rg);s.meche(O,NN,w,col,lo=.28,var=var(P) if var else None)
def moustache(s,n,col,lon,w,dr=(1.,-.62,.10),fin=None,ep=.06,lo=.3):
    t=s.t;P,N=t.semis(lambda C,T:t.moust(C),n,s.rg);q=np.where(P[:,0]>=0,1.,-1.);x=np.clip(np.abs(P[:,0])/.3,0,1);L=(lon[0]+(lon[1]-lon[0])*(1-x*.6))*s.rg.uniform(.8,1.12,n)
    def f(c_,n_,k):d=np.stack([q*dr[0]*(.45+.55*x),np.full(n,dr[1]),np.full(n,dr[2])],1);return d if fin is None else d*(1-k)+np.stack([q*fin[0],np.full(n,fin[1]),np.full(n,fin[2])],1)*k
    O,NN=t.pousse(P,N,f,L,7,ep*s.rg.uniform(.5,1.2,n),.35,0,(.010,1.),s.rg);s.meche(O,NN,w,col,lo=lo)
def casque(s): # casque de mêlée : boudins de mousse cousus, oreilles ouvertes
    t=s.t;g=s.grille((-1.35,t.ymen-.1,-1.5),(1.35,t.yt+.35,1.5),.030);X,Y,Z=g.P();az=np.degrees(np.arctan2(X,Z-t.zc));el=np.degrees(np.arctan2(Y-t.ye-.1,np.hypot(X,Z-t.zc)));a=np.abs(az)
    ea=np.minimum(np.abs((az/30+.5)%1-.5)*30,99);eb=np.abs((el/31+.62)%1-.5)*31;pad=np.clip(np.minimum(ea*np.cos(np.radians(np.clip(el,-60,75))),eb)/9,0,1)**.45
    f=g.d-(.075+.085*pad);bord=np.where(a<62,t.ye+.62-(a/62)**4*.25,t.ye+.37-(a-62)/24*1.0);bord=np.where(a>86,t.ye-.55-(np.clip(a-86,0,60)/60)*.25,bord);f=np.maximum(f,(bord-Y)*.6);ore=np.sqrt(((az-np.sign(az)*98)/15)**2+((Y-t.ye+.15)/.26)**2)
    g.f=np.clip(f,-.4,.45).astype(np.float32);g.cut(lambda x,y,z:(1-ore)*.12,.02);s.vol(g,'#1c2026','leather',9000,lo=.14)
def bixente():
    s=Fig('bixente');c,t=s.c,s.t;yh,yn,ye=s.rep();sk='#c08a68'
    o=dict(peau=sk,rouge='#a8513c',levre='#9a5a4a',levk=.6,cheveu='#1a1413',barbe=1.,cbarbe='#2a2220',joues=.35,nez=.35,cernes=1.2,age=.4,cuirk=.8);s.visage(o,'#46301c');s.cils('#15100d',.65);s.sourcils('#191312',1293,1.38,.14,0,.0085)
    gris=lambda P:np.where(np.random.default_rng(3).random(len(P))<.25,.98,.2)*1.
    court(s,o,3600,(.10,.20),lambda c_,n,k:np.stack([0*c_[:,0],-.8+0*c_[:,0],-.55+0*c_[:,0]],1),None,'#241d1a',.040,.2,colle=.02,m=4)
    barbe(s,3000,(.10,.17),'#2a2321',.050,.2,.03,.02,.45);barbe(s,650,(.11,.18),'#a39b92',.040,.2,.03,-.02,.45);moustache(s,620,'#27201e',(.16,.30),.052,ep=.035)
    ch=c.tissu(**torse(yh,yn,.64,.75),off=lambda q,z,wa,wj:.17-.10*sm(yh+1.5,yh+.7,q[:,1])*(wa<.3),ease=1.07);s.drap(ch,'#2f5272','knit',15000);s.col(ch,'#ddd6c8',(-.14,.26))
    pa=c.tissu(**bas(yh),off=.16,ease=1.08);s.drap(pa,'#d8d2c4','cloth',9000);ceinture(s,'#8f1a22',sur=[ch,pa]);s.peaunue(lambda v,z,wa,wj:(wa>.5)&(z['bras']>.52),o,11000);s.chaussures('#e0dbcf','#a8885a','cloth',.04,lacets='#8f1a22')
    beret(s,'#141519','#3a1016',A(-.12,.0,-.08),1.10,.24);return s
def merlot():
    s=Fig('merlot');c,t=s.c,s.t;yh,yn,_=s.rep();sk='#d79a7e'
    o=dict(peau=sk,rouge='#b5473c',levre='#a0564c',levk=.6,cheveu='#cfc7b8',barbe=.30,cbarbe='#cfc6b6',joues=.75,nez=.8,couperose=.35,cernes=1.1,age=1.,cuirk=.35);s.visage(o,'#54728a');s.cils('#8c8072',.5);s.sourcils('#cfc6b6',1201,1.56,.18,.0,.0085)
    P,N=t.semis(lambda C,T:t.cuir(C)*(np.abs(t.az(C))>72)*sm(t.ye+.75,t.ye+.55,C[:,1])*sm(t.ye-.85,t.ye-.60,C[:,1]),1900,s.rg);O,NN=t.pousse(P,N,lambda c_,n_,k:np.stack([.25*np.sign(c_[:,0]),-.75+.5*k+0*c_[:,0],-.75+0*c_[:,0]],1),s.rg.uniform(.26,.44,1900),7,.08,.35,0,(.03,1.4),s.rg);s.meche(O,NN,.080,'#dcd4c4',lo=.35)
    moustache(s,1500,'#ddd5c5',(.42,.62),.056,(1.,-.75,.10),(.9,.10,-.45),.075,.35)
    ch=c.tissu(**torse(yh,yn,1.80,-.3),off=.20,ease=1.09);s.drap(ch,'#5f7280','cloth',15000);s.col(ch,'#d6cfbf',(-.12,.32));pa=c.tissu(lambda v,z,wa,wj:(v[:,1]<yh+1.0)&(wa<.3)&(z['jambe']<.42)&(v[:,1]>yh-6.6),off=.14,ease=1.04);s.drap(pa,'#40382e','cloth',3000)
    s.peaunue(lambda v,z,wa,wj:(wa>.5)&(z['bras']>1.70),o,8000);
    ta=c.tissu(lambda v,z,wa,wj:(v[:,1]>yh-.2)&(v[:,1]<yn-.95)&(wa<.12)&(wj<.6)&(v[:,2]>c.p.H['spine03'][2]+.25)&(np.abs(v[:,0])<1.15),off=.36,ease=1.02,ep=.03,pas=40,kB=.4,sur=[ch],coupe=[('y',yn-1.05)],pin=lambda q,z,wa,wj:(q[:,1]>yn-1.25)*.7);s.drap(ta,'#4e2f1b','leather',7000,ep=.035);nc=normals(ch['X'],tris(ch['Q']));kd=cKDTree(ch['X'])
    for q in(-1,1):
        a0,_=s.sur(ta,[(q*.50,yn-1.10,0)]);a1,_=s.sur(ch,[(q*.60,yn-.70,0),(q*.68,yn-.30,0),(q*.70,yn+.02,0)]);a2,_=s.sur(ch,[(q*.66,yn-.05,0),(q*.55,yn-.6,0),(q*.45,yn-1.3,0),(q*.36,yn-2.1,0),(q*.30,yn-2.9,0)],True);L=spl(np.vstack([a0,a1,a2]),60)
        for _ in range(9):_,i=kd.query(L);L=L+nc[i]*np.clip(.05-np.einsum('ij,ij->i',L-ch['X'][i],nc[i]),0,.2)[:,None];L[1:-1]=(L[:-2]+2*L[1:-1]+L[2:])/4
        for _ in range(12):L[1:-1]=(L[:-2]+2*L[1:-1]+L[2:])/4
        ab=np.r_[0,np.cumsum(np.linalg.norm(np.diff(L,axis=0),axis=1))];L=np.stack([np.interp(np.linspace(0,ab[-1],60),ab,L[:,m]) for m in range(3)],1);_,i=kd.query(L);Nl=nc[i].copy();[Nl.__setitem__(slice(1,-1),(Nl[:-2]+Nl[1:-1]*2+Nl[2:])/4) for _ in range(25)];Nl/=np.linalg.norm(Nl,axis=1)[:,None];TT=np.gradient(L,axis=0);TT/=np.linalg.norm(TT,axis=1)[:,None];S0=np.cross(TT,Nl);S0/=np.linalg.norm(S0,axis=1)[:,None];o=[(-.075,.0),(-.07,.022),(.07,.022),(.075,.0)];X_=np.concatenate([L+S0*u+Nl*(w+.012) for u,w in o]);Q=[[j*60+k,j*60+k+1,(j+1)*60+k+1,(j+1)*60+k] for j in range(3) for k in range(59)];T=tris(np.array(Q));N_=normals(X_,T);T=T if (N_[60:120]*Nl).sum()>0 else T[:,::-1];s.add(X_,T,'#4e2f1b','leather','body',700,lo=.4)
    tastevin(s,ta,ch,yn);casquette(s);rondes(s);return s
def tastevin(s,ta,ch,yn):
    v=Vol((-.6,s.c.p.h('spine02')[1]-.6,-.6),(.6,s.c.p.h('neck02')[1]+.4,1.2),.0135);yt_=yn-1.15;pts=[(-.52,yn-.12),(-.42,yn-.5),(-.24,yn-.85),(0,yt_),(.24,yn-.85),(.42,yn-.5),(.52,yn-.12)];P,N=s.sur(ch,pts);P=P+N*.035;f,n=s.sur(ta,[(0,yt_-.1,0)]);P[3]=f[0]+n[0]*.06+A(0,.12,0);L=spl(P,46);[v.ell(x,.019) for x in L];c=f[0]+n[0]*.05-A(0,.06,0);R=rot(-.25,0,0);v.ell(c,A(.125,.125,.04),0,R).ell(c+R@A(0,0,.045),A(.10,.10,.035),.01,R,op='s');[v.ell(c+R@A(.07*np.sin(i),.07*np.cos(i),.015),.017) for i in np.arange(0,6.2,.9)];s.vol(v,'#c9cdd0','steel',2600,'body',loc=False)
def casquette(s):
    t=s.t;yb=t.ye+.56;g=s.grille((-1.35,yb-.35,-1.5),(1.35,t.yt+.5,1.7),.032);X,Y,Z=g.P();g.f=np.maximum(g.d-.07,-(Y-(yb+.06*(Z-t.zc)))).astype(np.float32);R=rot(.16,0,0);cc=A(0,t.yt-.22,t.zc+.10);g.ell(cc,A(.98,.30,1.12),.14,R).ell(cc+A(0,-.16,.45),A(.72,.17,.55),.12,R)
    g.disp(lambda x,y,z:.012*np.minimum(1,np.abs(np.sin(4*np.arctan2(x,z-t.zc)))*7)*(y>yb+.35)+.030*(noise(x,y,z,2.2)-.5)+.010*(noise(x,y,z,6)-.5)).ell(cc+A(0,.32,-.06),A(.06,.035,.06));tw=lambda W:.78+.30*(((W[:,0]*7%1<.10)|(W[:,2]*7%1<.10))*.6+.4*noise(W[:,0]*20,W[:,1]*20,W[:,2]*20,1.));s.vol(g,'#6b5d49','felt',7000,shade=tw,lo=.15)
    v=s.grille((-1.,yb-.35,.2),(1.,yb+.45,1.95),.024);X,Y,Z=v.P();b=np.zeros_like(v.f)+.45;v.f=b.astype(np.float32);zf=t.V[(abs(t.V[:,0])<.1)&(abs(t.V[:,1]-yb)<.1)][:,2].max();v.ell(A(0,yb+.10,zf+.10),A(.74,.055,.46),0,rot(.30,0,0)).cut(lambda x,y,z:.04-v.d,.02);s.vol(v,'#5c4f3d','felt',1500)
def rondes(s,r=.215,ep=.015,col='#b08d3e',pm='brass'):
    t=s.t;v=Vol((-1.0,t.ye-.45,-.2),(1.0,t.ye+.45,1.5),.015);z=t.eye[0][2]+.30;ex=t.eye[0][0]
    for q in(-1,1):v.tor(A(q*(ex+.02),t.ye-.03,z),r,ep,rot(.06,q*.10,0));v.cap(A(q*(ex+.02+r),t.ye+.02,z-.04),A(q*.80,t.ye+.05,.25),ep*.93)
    v.tube(spl([A(-(ex+.02-r)-.01,t.ye+.0,z+.01),A(0,t.ye+.05,z+.05),A(ex+.02-r+.01,t.ye+.0,z+.01)],8),ep*.93);s.vol(v,col,pm,2600)
def longs(s,n,col,lon,w,surf,ecart=.0,lo=.3,g=1.,haut=9): # cheveux longs, rejetés en arrière, qui retombent sur les épaules
    t=s.t;P,N=t.semis(lambda C,T:t.cuir(C)*(C[:,1]<t.ye+haut),n,s.rg);sd=np.where(P[:,0]>=.10,1.,-1.)*sm(-.75,.25,P[:,2]-t.zc);fr=np.clip(P[:,2]-t.zc,0,1);h=sm(t.ye+.2,t.yt-.1,P[:,1])
    def f(c_,n_,k):b=min(1,k*2.6);return np.stack([sd*(.75*(1-b)+.10),.20*h*(1-b)-1.05*b-.25*(1-h)*(1-b),-(.95*fr+.45)*(1-b)-.10],1)
    L=lon*(.62+.38*h)*s.rg.uniform(.82,1.08,n);O,NN=t.pousse(P,N,f,L,13,.06+.10*s.rg.random(n)*h,.10,.02,(.040*g,2.0),s.rg);ok=~((O[:,3:,2]>t.zc-.12)&(O[:,3:,1]<t.ye-.62)&(np.abs(O[:,3:,0])<.66)).any(1);O,NN=O[ok],NN[ok];O=t.L(O);NN=t.ND(NN);X=np.vstack([x['X'] for x in surf]);Nn=np.vstack([normals(x['X'],tris(x['Q'])) for x in surf]);kd=cKDTree(X);sh=O.shape;Q=O.reshape(-1,3)
    for _ in range(3):d,j=kd.query(Q);sd_=np.einsum('ij,ij->i',Q-X[j],Nn[j]);Q=Q+Nn[j]*np.where(d<.45,np.clip(.035+.05*s.rg.random(len(Q))-sd_,0,.2),0)[:,None]
    O=Q.reshape(sh)
    for _ in range(2):O[:,1:-1]=(O[:,:-2]+2*O[:,1:-1]+O[:,2:])/4
    s.meche(O,NN,w*t.M[1,1],col,loc=False,lo=lo)
def oihana():
    s=Fig('oihana');c,t=s.c,s.t;yh,yn,_=s.rep();sk='#cf9c7a'
    o=dict(peau=sk,rouge='#bb553c',levre='#b0605a',levk=.55,cheveu='#7a5530',taches=.55,joues=.42,nez=.35,cernes=.5,cuirk=.8,zinc='#e9efe9');s.visage(o,'#2f7480');s.cils('#2a1a10',1.0,90);s.dents();s.sourcils('#7a5a35',640,.74,.11,.015,.0085)
    H=lambda q:q[:,1]
    T_=torse(yh,yn,.66,.75);ly=c.tissu(**T_,off=lambda q,z,wa,wj:.085+.055*sm(.2,.6,wa),ease=1.03,kB=.2,bruit=.003,ep=.02);s.drap(ly,'#ddd3bf','lycra',24000,lambda r,z:np.stack([r[:,0],(yn-r[:,1])*sm(.55,.30,z[:,2])],1),ep=.024)
    d=bas(yh);d['coupe']=[('jambe',1.74),('y',yh+.95)];d['keep']=lambda v,z,wa,wj:(v[:,1]<yh+1.0)&(wa<.3)&(z['jambe']<1.80)&(v[:,1]>yh-6.6);pa=c.tissu(**d,off=.045,ease=1.012);s.drap(pa,'#16191d','soft',11000)
    fy=c.p.H['foot.L'][1];s.peaunue(lambda v,z,wa,wj:((wa>.5)&(z['bras']>.38))|((wj>.5)&(v[:,1]<fy+1.75)),o,19000)
    # haut de combinaison rabattu, manches nouées
    ceinture(s,'#191c21',(.72,1.42),[ly,pa],'soft',.055);f_,n_=s.sur(ly,[(0,yh+1.15,0)]);f_=f_+n_*.12;s.noeud(f_[0]+n_[0]*.03,'#1b1f24',1.45)
    longs(s,3600,'#a87c48',2.05,.050,[ly]);longs(s,1300,'#d8b577',2.0,.036,[ly],lo=.35,g=1.3)
    P,N=t.semis(lambda C,T:t.cuir(C)*(C[:,2]>.45),60,s.rg);q=np.where(P[:,0]>=.1,1.,-1.);O,NN=t.pousse(P,N,lambda c_,n_,k:np.stack([q*(.7-.5*k),.15-1.1*np.full(60,k),.1+0*q],1),s.rg.uniform(.7,1.15,60),10,.07,.5,.05,(.05,1.7),s.rg);s.meche(O,NN,.022,'#d9b97e',lo=1.)
    # cordon et coquillage, leash à la cheville
    v=Vol((-.45,c.p.h('spine02')[1]-.5,-.7),(.45,c.p.h('neck02')[1]+.3,.8),.0085);A0,Nn=s.sur(ly,[(-.52,yn-.05),(-.40,yn-.34),(-.20,yn-.60),(0,yn-.70),(.20,yn-.60),(.40,yn-.34),(.52,yn-.05)]);A0=A0+Nn*.02;[v.ell(x,.0095) for x in spl(A0,130)];k0=A0[3]+Nn[3]*.02-A(0,.05,0);v.ell(k0,A(.055,.07,.028));s.vol(v,'#e6dccb','teeth',1100,'body',loc=False)
    F=c.p.h('foot.L')+A(0,.10,-.02);l=Vol(F-.35,F+.35,.014);l.tor(F,.112,.022,rot(1.35,0,0),fl=.45);s.vol(l,'#c8553d','cloth',900,'body',loc=False);return s
def sangle(s,g,pts,col,l=.07,ep=.02,pm='cloth'): # ruban posé sur un vêtement ; pts : [(x,y,dos?)]
    N0=normals(g['X'],tris(g['Q']));kd=cKDTree(g['X']);L=np.vstack([s.sur(g,[(x,y,0)],d)[0] for x,y,d in pts]);L=spl(L,60)
    for _ in range(12):_,i=kd.query(L);L=L+N0[i]*np.clip(.035-np.einsum('ij,ij->i',L-g['X'][i],N0[i]),0,.2)[:,None];L[1:-1]=(L[:-2]+2*L[1:-1]+L[2:])/4
    ab=np.r_[0,np.cumsum(np.linalg.norm(np.diff(L,axis=0),axis=1))];L=np.stack([np.interp(np.linspace(0,ab[-1],60),ab,L[:,m]) for m in range(3)],1);_,i=kd.query(L);Nl=N0[i].copy()
    for _ in range(20):Nl[1:-1]=(Nl[:-2]+2*Nl[1:-1]+Nl[2:])/4
    Nl/=np.linalg.norm(Nl,axis=1)[:,None];TT=np.gradient(L,axis=0);TT/=np.linalg.norm(TT,axis=1)[:,None];S0=np.cross(TT,Nl);S0/=np.linalg.norm(S0,axis=1)[:,None];X_=np.concatenate([L+S0*u+Nl*(w+.012) for u,w in((-l-.004,-.01),(-l,ep),(l,ep),(l+.004,-.01))]);T=tris(np.array([[j*60+k,j*60+k+1,(j+1)*60+k+1,(j+1)*60+k] for j in range(3) for k in range(59)]));N_=normals(X_,T);T=T if (N_[60:120]*Nl).sum()>0 else T[:,::-1];s.add(X_,T,col,pm,'body',700,lo=.4);return L,Nl
def maylis():
    s=Fig('maylis');c,t=s.c,s.t;yh,yn,_=s.rep();sk='#dda384'
    o=dict(peau=sk,rouge='#cf5f48',levre='#bd665c',levk=.55,cheveu='#b98d50',taches=.7,joues=.6,nez=.45,cernes=.45,cuirk=.8);s.visage(o,'#4a7f9a');s.cils('#2a1b12',1.1,100);s.dents();s.sourcils('#8d683a',680,.76,.11,.03,.0085)
    # cheveux blonds sous le casque, tresse sur l'épaule gauche
    n=2600;P,N=t.semis(lambda C,T:t.cuir(C)*(C[:,1]<t.ye+.85),n,s.rg);nat=A(.78,-.62,.0)
    def f(c_,n_,k):d=nat[None]-c_;d[:,0]+=np.where(c_[:,0]<.2,-.9*(1-k),0);d[:,2]-=np.where(c_[:,0]<.4,1.1*(1-k),0);d/=np.linalg.norm(d,axis=1)[:,None]+1e-6;return d
    O,NN=t.pousse(P,N,f,np.linalg.norm(nat-P,axis=1)*1.1,9,.03+.03*s.rg.random(n),.08,0,(.012,1.2),s.rg);s.meche(O,NN,.075,'#c39a5a',lo=.3)
    P,N=t.semis(lambda C,T:t.cuir(C)*(C[:,2]>.40)*(np.abs(C[:,0])>.35)*(C[:,1]<t.ye+.75),70,s.rg);q=np.sign(P[:,0]);O,NN=t.pousse(P,N,lambda c_,n_,k:np.stack([q*(.35-.3*k),-1+0*q,.12+0*q],1),s.rg.uniform(.55,1.0,70),8,.06,.4,.1,(.05,1.3),s.rg);s.meche(O,NN,.036,'#d8b271',lo=1.)
    # combinaison de vol en deux tons, une pièce sur l'autre à la taille
    ch=c.tissu(**torse(yh,yn,1.93,-.15),off=.15,ease=1.06);s.drap(ch,'#17818a','soft',18000);s.col(ch,'#d9582c',(-.12,.40),pm='soft')
    pa=c.tissu(**bas(yh),off=.14,ease=1.07);s.drap(pa,'#d9582c','soft',11000)
    # manches rapportées orange, poignets serrés
    av=c.tissu(lambda v,z,wa,wj:(wa>.5)&(z['bras']>.95)&(z['bras']<2.05),coupe=[('bras',1.05),('bras',1.95)],off=.19,ease=1.03,kB=.3,sur=[ch],pin=lambda q,z,wa,wj:.35+0*wa,bruit=.004);s.drap(av,'#d9582c','soft',6000)
    for k0,k1,cc,of in((1.84,1.97,'#23282d',.205),):
        b=c.tissu(lambda v,z,wa,wj:(wa>.5)&(z['bras']>k0-.14)&(z['bras']<k1+.14),coupe=[('bras',k0),('bras',k1)],off=of,ease=1.0,kB=.3,g=0,pas=10,pin=lambda q,z,wa,wj:.9+0*wa,bruit=0);s.drap(b,cc,'soft',2600)
    # mitaines : la paume et le dos gantés, le bout des doigts nu
    s.peaunue(lambda v,z,wa,wj:(wa>.5)&(z['bras']>1.74),o,9500);m=s.p[-1];_,i=cKDTree(c.X[:13380]).query(m['X']);d=W[:13380,[BI[b] for b in BN if b.startswith('finger') and b[8] in'23']].sum(1)[i];g=sm(.62,.42,d)[:,None];m['C']=m['C']*(1-g)+hx('#23282d')*g;m['X']=m['X']+m['N']*g*.014
    s.chaussures('#4b4f52','#d9582c',tige=.40,lacets='#d9582c',garde='#23282d',chaussette='#22272c')
    # sellette : bretelles, ventrale, poitrine
    for q in(-1,1):sangle(s,ch,[(q*.42,yn-2.9,False),(q*.46,yn-2.1,False),(q*.52,yn-1.2,False),(q*.60,yn-.5,False),(q*.66,yn-.05,False),(q*.60,yn-.45,True),(q*.48,yn-1.3,True),(q*.36,yn-2.4,True)],'#1c2024',.085)
    L,Nl=sangle(s,ch,[(-.52,yn-1.25,False),(-.2,yn-1.30,False),(.2,yn-1.30,False),(.52,yn-1.25,False)],'#1c2024',.06);ceinture(s,'#1c2024',(.95,1.35),[ch,pa],'cloth',.05)
    v=Vol(L.min(0)-.25,L.max(0)+.25,.012);b=L[30]+Nl[30]*.05;v.ell(b,A(.11,.075,.03),.02).ell(b+Nl[30]*.03,A(.06,.04,.02),.01);s.vol(v,'#c9cdd0','steel',900,'body',loc=False)
    tresses(s,ch,ch,'#cda565','#17818a',(1,),-.34,.35,'#dcb878','#b98c4c')
    casque_vol(s);return s
def casque_vol(s): # coque ouverte, oreilles couvertes, visière courte, jugulaire, lunettes relevées
    t=s.t;g=s.grille((-1.45,t.ymen-.2,-1.65),(1.45,t.yt+.45,1.7),.028);X,Y,Z=g.P();az=np.degrees(np.arctan2(X,Z-t.zc));a=np.abs(az)
    bord=np.where(a<58,t.ye+.60-(a/58)**4*.10,t.ye+.50-(np.clip(a-58,0,26)/26)**.8*1.15);bord=np.where(a>84,t.ye-.65-(np.clip(a-84,0,60)/60)*.22,bord);el=np.degrees(np.arctan2(Y-t.ye-.1,np.hypot(X,Z-t.zc)))
    f=np.abs(g.d-.135)-.055;f=np.maximum(f,(bord-Y)*.7);g.f=np.clip(f,-.4,.45).astype(np.float32);sauve=g.f.copy()
    for q in(-1,1):g.f=np.maximum(g.f,(.10-np.sqrt(((X-q*.38)/1.0)**2+((np.clip(Z-t.zc,-.42,.42)-(Z-t.zc)))**2)-np.where(Y>t.yt-.35,0,1))*1.).astype(np.float32) # deux longues ouïes
    s.vol(g,'#17818a','paint',12000,lo=.14)
    i=s.grille((-1.4,t.ymen-.2,-1.6),(1.4,t.yt+.4,1.6),.032);i.f=np.clip(np.maximum(np.abs(i.d-.075)-.03,(np.interp(a.ravel(),[0,1],[0,1]).reshape(a.shape)*0+.0)+0*i.d-1),-.4,.45).astype(np.float32) if False else np.clip(i.d*0+.4,-.4,.45);X2,Y2,Z2=i.P();a2=np.abs(np.degrees(np.arctan2(X2,Z2-t.zc)));b2=np.where(a2<58,t.ye+.57-(a2/58)**4*.10,t.ye+.47-(np.clip(a2-58,0,26)/26)**.8*1.15);b2=np.where(a2>84,t.ye-.69-(np.clip(a2-84,0,60)/60)*.22,b2);i.f=np.clip(np.maximum(np.abs(i.d-.075)-.03,(b2-Y2)*.7),-.4,.45).astype(np.float32);s.vol(i,'#1c2024','felt',2600)
    # bande claire et filet orange
    for x0,l,col,e in((0,.13,'#e6e0d2',.012),(.21,.035,'#d9582c',.012),(-.21,.035,'#d9582c',.012)):
        k=s.grille((-.4,t.ye,-1.65),(.4,t.yt+.45,1.7),.024);X3,Y3,Z3=k.P();b3=np.where(Z3>t.zc,t.ye+.62,t.ye-.2);k.f=np.clip(np.maximum(np.maximum(np.abs(k.d-.19-e/2)-e,np.abs(X3-x0)-l),(b3-Y3)*.7),-.4,.45).astype(np.float32);s.vol(k,col,'paint',1500,lo=.2)
    v=s.grille((-1.,t.ye+.3,.2),(1.,t.ye+1.1,2.),.024);zf=t.V[(abs(t.V[:,0])<.1)&(abs(t.V[:,1]-t.ye-.6)<.1)][:,2].max();v.f=(np.zeros_like(v.f)+.45).astype(np.float32);v.ell(A(0,t.ye+.70,zf+.14),A(.70,.05,.34),0,rot(.20,0,0)).cut(lambda x,y,z:.10-v.d,.02);s.vol(v,'#1c2024','paint',1300)
    # jugulaire
    j=Vol((-1.1,t.ymen-.45,-.6),(1.1,t.ye+.1,1.3),.020)
    for q in(-1,1):
        for z0 in(-.05,.32):j.tube(spl([A(q*.93,t.ye-.55,z0),A(q*.80,t.ye-.85,.22),A(q*.50,t.ymen-.10,.30),A(0,t.ymen-.17,.36)],24),.030)
    s.vol(j,'#1c2024','cloth',1100)
    # lunettes de soleil relevées sur la coque
    e=t.ye+1.0;zz=t.V[(abs(t.V[:,0])<.35)&(abs(t.V[:,1]-e)<.12)][:,2].max()+.22;V0=Vol((-1.25,e-.4,-.2),(1.25,e+.4,1.9),.022);l=Vol((-.8,e-.35,.3),(.8,e+.35,1.9),.022)
    for q in(-1,1):c_=A(q*.31,e,zz);R=rot(-.55,q*.32,0);V0.ell(c_,A(.30,.215,.05),0,R);l.ell(c_+R@A(0,0,.03),A(.265,.18,.035),0,R);
    V0.cap(A(-.10,e+.03,zz+.03),A(.10,e+.03,zz+.03),.036);s.vol(V0,'#e6e0d2','paint',2000);s.vol(l,'#3a2410','wet',900)
    k=s.grille((-1.45,t.ye+.2,-1.65),(1.45,t.yt+.45,1.7),.026);X4,Y4,Z4=k.P();k.f=np.clip(np.maximum(np.abs(k.d-.215)-.022,np.abs(Y4-(e-.05-.24*(1.-Z4+t.zc)*.5))-.055),-.4,.45).astype(np.float32);s.vol(k,'#23282d','cloth',2200)
    # oreillettes
    d_=Vol((-1.4,t.ye-.7,-.8),(1.4,t.ye+.5,.8),.022);b_=Vol((-1.4,t.ye-.7,-.8),(1.4,t.ye+.5,.8),.022)
    for q in(-1,1):
        x=t.V[(abs(t.V[:,1]-t.ye+.12)<.2)&(abs(t.V[:,2]-t.zc)<.3)][:,0];x=q*abs(x).max();cq=A(x*1.0+q*.10,t.ye-.12,t.zc+.02);d_.ell(cq,A(.13,.36,.34),.03,rot(0,q*.12,0));b_.ell(cq+A(q*.10,0,0),A(.05,.17,.17),0,rot(0,q*.12,0))
    s.vol(d_,'#17818a','paint',2200);s.vol(b_,'#d9582c','paint',900)
def stella(): # astronome : bonnet à pompon, grosses lunettes, doudoune bleu nuit
    s=Fig('stella');c,t=s.c,s.t;yh,yn,_=s.rep();sk='#dba98a'
    o=dict(peau=sk,rouge='#c9604c',levre='#b45a58',levk=.62,cheveu='#241713',joues=.55,nez=.40,cernes=.5,cuirk=.85);s.visage(o,'#54351f');s.cils('#140d0a',1.15,100);s.dents();s.sourcils('#281915',693,.72,.10,.03,.0085)
    ch=c.tissu(**torse(yh,yn,1.86,-.42),off=lambda q,z,wa,wj:.20+.075*np.abs(np.sin(np.where(wa>.5,z['bras']*7.5,(q[:,1]-yh)*4.6)))**.6,ease=1.07,kB=.3)
    # boudins de la doudoune : bandes horizontales sur le buste, anneaux sur les manches
    r=ch['r'];H1=c.p.H['upperarm01.L'];H2=c.p.H['wrist.L'];ax=(H2-H1)/np.linalg.norm(H2-H1);q=np.abs(r[:,0]);br=(np.stack([q,r[:,1],r[:,2]],1)-H1)@ax;m=sm(-.05,.45,br)*(r[:,1]>yh+1.6);f=lambda u:np.abs(np.sin(u))**.45-.55
    ch['X']=ch['X']+normals(ch['X'],tris(ch['Q']))*(.10*((1-m)*f((r[:,1]-yh)*4.9)+m*f(br*4.9+.4)))[:,None];s.drap(ch,'#26356b','soft',30000)
    s.col(ch,'#26356b',(-.14,.46),.32,.34,pm='soft')
    pa=c.tissu(**bas(yh),off=.12,ease=1.05);s.drap(pa,'#2d3036','denim',8000)
    for k0,k1 in((1.80,1.93),):
        b=c.tissu(lambda v,z,wa,wj:(wa>.5)&(z['bras']>k0-.14)&(z['bras']<k1+.14),coupe=[('bras',k0),('bras',k1)],off=.235,ease=1.0,kB=.3,g=0,pas=10,pin=lambda q,z,wa,wj:.9+0*wa,bruit=0);s.drap(b,'#d9a233','knit',2600)
    # mitaines moutarde, bout des doigts nu pour régler l'oculaire
    s.peaunue(lambda v,z,wa,wj:(wa>.5)&(z['bras']>1.72),o,9500);m=s.p[-1];_,i=cKDTree(c.X[:13380]).query(m['X']);d=W[:13380,[BI[b] for b in BN if b.startswith('finger') and b[8] in'23']].sum(1)[i];g=sm(.62,.42,d)[:,None];m['C']=m['C']*(1-g)+hx('#d9a233')*g;m['X']=m['X']+m['N']*g*.016
    s.chaussures('#6b4428','#ded6c6',tige=.42,lacets='#d9a233',garde='#d8ccb4',chaussette='#d9a233')
    s.foulard('#d9a233',.24,1.20,(-.16,.50),.36,pm='knit',sur=[ch])
    # cheveux bruns aux épaules, mèches devant les oreilles
    longs(s,3200,'#2c1c16',1.55,.052,[ch],haut=.80);longs(s,800,'#4a2e20',1.5,.034,[ch],lo=.35,g=1.2,haut=.80)
    P,N=t.semis(lambda C,T:t.cuir(C)*(C[:,2]>.30)*(np.abs(C[:,0])>.30)*(C[:,1]<t.ye+.85),150,s.rg);q=np.sign(P[:,0]);O,NN=t.pousse(P,N,lambda c_,n_,k:np.stack([q*(.55-.45*k),-1+0*q,.10+0*q],1),s.rg.uniform(.8,1.25,150),9,.06,.3,.08,(.03,1.3),s.rg);s.meche(O,NN,.040,'#35211a',lo=.8)
    rondes(s,.262,.030,'#16181d','paint');bonnet(s);return s
def bonnet(s,laine='#26356b',revers='#d9a233',pompon='#efe6d4'):
    t=s.t;yb=t.ye+.66;g=s.grille((-1.35,yb-.5,-1.6),(1.35,t.yt+.75,1.6),.028);X,Y,Z=g.P();r=.10+.20*sm(t.yt-.35,t.yt+.25,Y);g.f=np.clip(np.maximum(g.d-r,-(Y-(yb+.28*(Z-t.zc)))*.8),-.4,.45).astype(np.float32)
    az=lambda x,z:np.arctan2(x,z-t.zc);g.disp(lambda x,y,z:.022*np.abs(np.sin(19*az(x,z)))*np.clip((t.yt+.25-y)*2,0,1)+.02*(noise(x,y,z,2.2)-.5));s.vol(g,laine,'knit',7000,lo=.16)
    b=s.grille((-1.35,yb-.55,-1.6),(1.35,yb+.95,1.6),.026);X,Y,Z=b.P();h=Y-(yb+.10+.28*(Z-t.zc));b.f=np.clip(np.maximum(np.abs(b.d-.145)-.062,np.abs(h)-.185),-.4,.45).astype(np.float32);b.disp(lambda x,y,z:.020*np.abs(np.sin(21*az(x,z)))+.012*(noise(x,y,z,3)-.5));s.vol(b,revers,'knit',5200,lo=.16)
    p=A(0,t.yt+.50,t.zc-.06);v=Vol(p-.5,p+.5,.03);v.ell(p,A(.27,.25,.27)).disp(lambda x,y,z:.05*(noise(x,y,z,6.)-.5));q=s.vol(v,pompon,'wool',1500);n=3000;i=s.rg.integers(0,len(q['X']),n);P,N=q['X'][i],q['N'][i]+s.rg.normal(0,.22,(n,3));N/=np.linalg.norm(N,axis=1)[:,None];L=s.rg.uniform(.07,.115,n)[:,None];s.meche(np.stack([P-N*.03]+[P+N*L*u+s.rg.normal(0,.008,(n,3))*u for u in(.35,.7,1.)],1),np.repeat(N[:,None],4,1),.030,'#f6eedd',loc=False,lo=.35)
    # étoile cousue sur le revers
    zf=t.V[(abs(t.V[:,0])<.12)&(abs(t.V[:,1]-yb-.35)<.12)&(t.V[:,2]>0)][:,2].max()+.22;e=A(0,yb+.10+.28*(zf-t.zc),zf);v=Vol(e-.26,e+.26,.012)
    for i in range(5):a=i*2*np.pi/5;v.cap(e,e+A(np.sin(a)*.125,np.cos(a)*.125,-.005),.058,.012,.01)
    s.vol(v,'#f4ecd8','felt',900)
if __name__=='__main__':
    for n in sys.argv[1:]:t0=time.time();globals()[n]().ecrire();print(n,round(time.time()-t0,1),'s')
