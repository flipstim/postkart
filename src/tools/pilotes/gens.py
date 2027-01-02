# Qui est qui : morphologie, traits, expression, posture et proportions de chaque pilote humain.
from mh import *
X='expression/units/caucasian/'
sourire=lambda k,o=0:{X+'mouth-corner-puller':k,X+'mouth-parling':o,X+'mouth-upward-retraction':o*.45,X+'mouth-retraction':o*.3,X+'eye-LR-slit':.08*k,X+'eye-LR-opened-up':.75}
P=dict(
 maite=dict(sexe={'female':1},age=.02,muscle=.05,poids=-.1,det={**sourire(.75,.75),'head/head-oval':.5,'cheek/L-cheek-bones-incr':.35,'cheek/L-cheek-volume-incr':.35,'nose/nose-point-up':.55,'nose/nose-scale-horiz-decr':.3,'nose/nose-scale-vert-decr':.25,'eyes/L-eye-scale-incr':.65,'chin/chin-width-decr':.35,'mouth/mouth-upperlip-volume-incr':.35,'mouth/mouth-lowerlip-volume-incr':.35,X+'eyebrows-LR-up':.25}),
 pack=dict(sexe={'male':1},age=.12,muscle=1,poids=.75,det={**sourire(.35,0),X+'eyebrows-LR-down':.35,X+'eye-LR-opened-up':.75,'head/head-square':.7,'neck/neck-scale-horiz-incr':1.,'neck/neck-scale-depth-incr':.8,'nose/nose-hump-incr':.55,'nose/nose-width2-incr':.8,'nose/nose-width1-incr':.6,'nose/nose-trans-in':.35,'nose/nose-volume-incr':.4,'ears/L-ear-shape-round':.8,'ears/L-ear-flap-incr':.6,'forehead/forehead-nubian-incr':.4,'chin/chin-width-incr':.6,'head/head-fat-incr':.25,'eyebrows/eyebrows-trans-forward':.6}),
 bixente=dict(sexe={'male':1},age=.42,muscle=.6,poids=.1,det={**sourire(.45,0),X+'eyebrows-left-up':.45,X+'eyebrows-right-down':.2,'nose/nose-hump-incr':.55,'nose/nose-scale-vert-incr':.45,'nose/nose-scale-depth-incr':.45,'nose/nose-point-down':.15,'chin/chin-prominent-incr':.45,'chin/chin-width-incr':.35,'cheek/L-cheek-bones-incr':.6,'cheek/L-cheek-volume-decr':.3,'head/head-rectangular':.6,'eyebrows/eyebrows-trans-forward':.4,'chin/chin-cleft-incr':.5}),
 merlot=dict(sexe={'male':1},age=.86,muscle=0,poids=.85,det={**sourire(.7,0),'head/head-round':.6,'head/head-fat-incr':.55,'nose/nose-volume-incr':.9,'nose/nose-point-width-incr':.9,'nose/nose-width3-incr':.6,'cheek/L-cheek-volume-incr':.75,'eyes/L-eye-bag-incr':.5,'neck/neck-double-incr':.7,X+'eyebrows-LR-inner-up':.45,'ears/L-ear-scale-incr':.35}),
 festayre=dict(sexe={'male':1},age=.0,muscle=.35,poids=-.1,det={**sourire(.9,1.0),X+'eyebrows-LR-up':.45,'head/head-oval':.3,'chin/chin-prominent-incr':.2,'nose/nose-scale-vert-incr':.15,'nose/nose-greek-incr':.3,'cheek/L-cheek-bones-incr':.3,'eyes/L-eye-scale-incr':.35}),
 oihana=dict(sexe={'female':1},age=.10,muscle=.45,poids=-.25,det={**sourire(.85,.95),'head/head-oval':.35,'head/head-diamond':.35,'cheek/L-cheek-bones-incr':.65,'nose/nose-scale-horiz-decr':.15,'nose/nose-hump-incr':.12,'nose/nose-point-up':.25,'eyes/L-eye-scale-incr':.5,'chin/chin-prominent-incr':.15,'chin/chin-width-decr':.15,'mouth/mouth-scale-horiz-incr':.25,'mouth/mouth-upperlip-volume-incr':.25,'mouth/mouth-lowerlip-volume-incr':.3,X+'eyebrows-LR-up':.25}),
 maylis=dict(sexe={'female':1},age=.05,muscle=.3,poids=-.12,det={**sourire(.95,1.0),'head/head-oval':.2,'head/head-round':.35,'cheek/L-cheek-bones-incr':.45,'cheek/L-cheek-volume-incr':.45,'nose/nose-point-up':.4,'nose/nose-scale-horiz-decr':.25,'nose/nose-scale-vert-decr':.35,'eyes/L-eye-scale-incr':.6,'chin/chin-width-decr':.2,'chin/chin-prominent-incr':.1,'mouth/mouth-scale-horiz-incr':.35,'mouth/mouth-lowerlip-volume-incr':.3,X+'eyebrows-LR-up':.4}),
 stella=dict(sexe={'female':1},age=.12,muscle=.1,poids=.05,det={**sourire(.80,.55),'head/head-oval':.45,'cheek/L-cheek-bones-incr':.40,'cheek/L-cheek-volume-incr':.30,'nose/nose-scale-horiz-decr':.20,'nose/nose-point-up':.20,'nose/nose-scale-vert-decr':.15,'eyes/L-eye-scale-incr':.45,'chin/chin-width-decr':.30,'chin/chin-prominent-incr':.10,'mouth/mouth-upperlip-volume-incr':.30,'mouth/mouth-lowerlip-volume-incr':.35,X+'eyebrows-LR-up':.45}))
# Assise dans le kart : hanche, pieds, volant (centre, rayon), échelle ; tête et mains légèrement agrandies pour rester lisibles en course.
S=dict( # siege : hauteur du coussin ; foot : cheville ; ouv : ouverture des genoux (0 = vers le haut, 1 = sur le côté)
 maite=dict(s=.300,siege=3.05,z=-.56,foot=(.36,3.12,.78),ouv=1.9,vol=(3.92,.92,.42),lean=.15,head=1.24,main=1.12),
 pack=dict(s=.385,siege=1.29,z=-.62,foot=(.54,1.44,1.52),ouv=1.35,vol=(2.78,1.15,.5),lean=.12,head=1.16,main=1.08),
 bixente=dict(s=.332,siege=1.52,z=-.60,foot=(.35,1.28,1.26),ouv=.9,vol=(2.76,1.08,.44),lean=.12,head=1.24,main=1.10),
 merlot=dict(s=.345,siege=1.42,z=-.62,foot=(.34,.98,1.45),ouv=.25,vol=(2.86,.98,.42),lean=.12,head=1.24,main=1.08),
 festayre=dict(s=.325,siege=1.51,z=-.58,foot=(.44,1.60,1.05),ouv=1.4,vol=(2.78,1.05,.42),lean=.12,head=1.24,main=1.10),
 oihana=dict(s=.320,siege=1.52,z=-.62,foot=(.44,1.60,1.42),ouv=1.6,vol=(2.80,1.04,.41),lean=.12,head=1.24,main=1.10),
 maylis=dict(s=.318,siege=1.44,z=-.66,foot=(.36,1.50,1.50),ouv=.9,vol=(2.74,1.02,.40),lean=.05,head=1.24,main=1.10),
 stella=dict(s=.318,siege=1.46,z=-.62,foot=(.40,1.52,1.34),ouv=1.1,vol=(2.76,1.04,.41),lean=.10,head=1.24,main=1.10))
TH=.55;UP=A(0,np.cos(TH),np.sin(TH));NF=A(0,-np.sin(TH),np.cos(TH))
def asseoir(n,v=None):
    p=P[n];o=S[n]
    if v is None:v=morph(p['sexe'],p['age'],p['muscle'],p['poids'],0,p['det'],p.get('eth',{'caucasian':1}))
    p=Pose(v);s=o['s'];hc=(p.H['upperleg01.L']+p.H['upperleg01.R'])/2;p.M[:]=np.eye(4)*1.;p.M[:,:3,:3]*=s;fes=v[:13380][(np.abs(v[:13380,1]-hc[1])<2)&(v[:13380,2]<hc[2]+.2)&(W[:13380,[BI['pelvis.L'],BI['pelvis.R'],BI['root'],BI['upperleg01.L'],BI['upperleg01.R']]].sum(1)>.6)&(np.abs(v[:13380,0])<1.3)];bas_=hc[1]-1.02;p.M[:,:3,3]=A(0,o['siege']+(hc[1]-bas_)*s,o['z'])-hc*s;RX=lambda t:rod(A(1,0,0),t)
    for b,k in(('spine05',.35),('spine04',.35),('spine03',.3),('spine02',.2),('spine01',.2)):p.x(b,RX(o['lean']*k*1.3))
    p.x('root',RX(-.10));k=o['lean']-.02
    for b in('neck01','neck02','head'):p.x(b,RX(-k/3))
    p.x('head',np.eye(3)*o['head'])
    y,z,R=o['vol'];err=0
    for q,L in((1,'.L'),(-1,'.R')):
        # épaules vers l'avant, bras tendus vers le volant, main refermée sur la jante
        p.x('clavicle'+L,rod(A(0,1,0),-q*.16)@rod(A(0,0,1),q*.0));h='wrist'+L;ms=o['main'];p.x(h,np.eye(3)*ms);G0=A(q*R,y,z)
        k1=p.h('finger3-1'+L);w=p.h(h);t0=p.h('finger2-1'+L)-p.h('finger5-1'+L);Lp=np.linalg.norm(k1-w);f=NF*.93+UP*.10+A(-q*.30,0,0);t=UP;F1=frame(f,t);n_=A(-q,0,0)-F1[:,0]*(-q*F1[0,0]);n_/=np.linalg.norm(n_);u=s*ms
        # largeur de paume : la jante passe dans le pli des doigts
        Wt=G0-F1[:,0]*(Lp*.98)-n_*(.235*u)-F1[:,1]*(.05*u);err=max(err,ik(p,'upperarm01'+L,'lowerarm01'+L,h,Wt,A(q*1.,-.50,-.25)))
        Rh=F1@frame(p.h('finger3-1'+L)-p.h(h),p.h('finger2-1'+L)-p.h('finger5-1'+L)).T
        ax=p.h(h)-p.h('lowerarm01'+L);ax/=np.linalg.norm(ax);tw=2*np.arctan2(A(Rh[2,1]-Rh[1,2],Rh[0,2]-Rh[2,0],Rh[1,0]-Rh[0,1])@ax/2,1+(np.trace(Rh)-1)/2);tw=(tw+np.pi)%(2*np.pi)-np.pi
        p.x('lowerarm01'+L,rod(ax,tw*.25));p.x('lowerarm02'+L,rod(ax,tw*.45));Rh=F1@frame(p.h('finger3-1'+L)-p.h(h),p.h('finger2-1'+L)-p.h('finger5-1'+L)).T;p.x(h,Rh)
        for i in(2,3,4,5):
            for j,a in((1,1.02),(2,1.35),(3,.75)):
                b=f'finger{i}-{j}{L}';d=p.t(b)-p.h(b);ax=np.cross(d,n_);p.x(b,rod(ax,a))
        for j,a in((1,.42),(2,.35),(3,.30)):
            b=f'finger1-{j}{L}';p.x(b,rod(np.cross(p.t(b)-p.h(b),n_*.8+NF*.5),a))
        fx,fy,fz=o['foot'];err=max(err,ik(p,'upperleg01'+L,'lowerleg01'+L,'foot'+L,A(q*fx,fy,fz),A(q*o['ouv'],1,.1)));d=p.t('foot'+L)-p.h('foot'+L);p.x('foot'+L,swing(d,A(q*.12,.30,.9)))
    p.o=o;p.s=s;return p,err
def contact(p): # distance mini entre bras+mains et jambes (négatif = traversée)
    from scipy.spatial import cKDTree
    X=p.skin()[:13380];T=tris(BF['body'][:,0]);N=normals(np.vstack([X,np.zeros((len(BV)-13380,3))]),T)[:13380];wj=W[:13380,[BI[b] for b in BN if b[:-2] in('upperleg01','upperleg02','lowerleg01','lowerleg02')]].sum(1)>.6;wa=W[:13380,[BI[b] for b in BN if b.startswith(('lowerarm','wrist','finger','metacarpal'))]].sum(1)>.6
    a=X[wa];L=X[wj];n=N[wj];d,i=cKDTree(L).query(a);s=np.einsum('ij,ij->i',a-L[i],n[i]);d=np.where((s<0)&(d<.35),-d,d);return d.min()
if __name__=='__main__':
    for n in S:p,e=asseoir(n);print(n,'contact',round(float(contact(p)),3),'manque',round(float(e),3),'genou',p.h('lowerleg01.L').round(2),'main',p.h('wrist.L').round(2),'coude',p.h('lowerarm01.L').round(2),'hanche',p.h('upperleg01.L').round(2),'haut',p.skin()[:13380,1].max().round(2))
