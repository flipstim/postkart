// Ressenti : ressorts, secousses, arrêt à l'impact, figures et combos. Tout part d'une grandeur physique (vitesse perdue, charge, glisse).
const RD=Math.random,var1=(a=.1)=>1+(RD()*2-1)*a;
// Ressort amorti, S[2i] position, S[2i+1] vitesse
function rs(S,i,t,K0,C,dt){const n=Math.max(1,Math.ceil(dt/.017)),h=dt/n;i*=2;for(let q=0;q<n;q++){S[i+1]+=((t-S[i])*K0-S[i+1]*C)*h;S[i]+=S[i+1]*h}}
const bruit=(t,s)=>Math.sin(t+s)*.5+Math.sin(t*2.17+s*1.7)*.32+Math.sin(t*4.31+s*2.9)*.18;
const vibre=F=>{if(isT&&F>.2&&navigator.vibrate&&AU.on)try{navigator.vibrate(12+F*45|0)}catch(e){}};
// Indices de k.S : 0 buste tangage, 1 lacet, 2 roulis, 6 caisse hauteur, 7 tangage, 8 roulis, 9 lacet
const neuf=k=>{if(!k.S)k.S=new Float64Array(24);k.S.fill(0);k.ge=k.ge||{t:9,T:1,s:1,p:0,ty:''};k.ge.t=9;if(k.m.os){k.m.os.rd.on=0}Object.assign(k,{g:sol(k.x,k.z),gv:0,sf:0,sr:0,px_:0,rz_:0,cr:0,surf:0,mou:0,pd:0,ax:0,ay:0,px:k.vx||0,pz:k.vz||0,yr:0,jy:0,jv:0,ton:0,trk:0,trT:0,trY:'',drP:0,eA:0,eB:0,rub:0,boP:0,slip:0,saut:0,airT:0,nm:0,nmv:0,nmT:0})};
// --- Temps : arrêt net puis reprise en douceur, avec un délai entre deux arrêts
const TPS={stop:0,ral:0,R:1,cd:0};
function fige(F){if(TPS.cd>0||F<.3)return;TPS.stop=(.025+.075*F)*var1(.15);TPS.ral=TPS.R=.10+.32*F*F;TPS.cd=.9}
function tempo(raw){TPS.cd-=raw;if(TPS.stop>0){TPS.stop-=raw;return .04}if(TPS.ral>0){TPS.ral-=raw;const u=1-cl(TPS.ral/TPS.R,0,1);return .35+.65*u*u}return 1}
// --- Caméra : trauma (secousse) et poussée dirigée
const CAM={S:new Float64Array(24),tr:0,ab:0};
const sec=F=>{CAM.tr=Math.min(1,CAM.tr+F*var1(.12))};
const pousse=(x,y,z)=>{if(reduced)return;CAM.S[11]+=x;CAM.S[13]+=y;CAM.S[15]+=z};
const coupFov=v=>{if(!reduced)CAM.S[17]+=v};
const panDe=(x,z)=>{const dx=x-cam.position.x,dz=z-cam.position.z,e=cam.matrixWorld.elements;return cl((dx*e[0]+dz*e[2])/(Math.hypot(dx,dz)+2),-1,1)};
const pres=k=>k===me?1:k.l!==me.l?0:cl(1-Math.hypot(k.x-me.x,k.z-me.z)/60,0,1);
// --- Choc : dv = vitesse perdue sur la normale (m/s). Son, étincelles, buste, caméra, temps : tout suit la même force.
function choc(k,nx,nz,dv,ty='mur'){const F=cl((dv-4)/36,0,1)*var1(.08),S=k.S,sh=Math.sin(k.h),ch0=Math.cos(k.h),lo=nx*sh+nz*ch0,la=-nx*ch0+nz*sh;// normale dans le repère du kart (avant, droite)
 S[1]-=lo*F*5.5;S[5]+=la*F*7;S[13]+=F*1.6;S[15]-=lo*F*1.7;S[17]+=la*F*2.6;S[19]+=la*F*3;const p=pres(k);if(p<=0)return F;
 const n=2+F*20*p|0,ex=k.x-nx*1.1,ez=k.z-nz*1.1,tx=k.vx*.45,tz=k.vz*.45;for(let i=0;i<n;i++){const v=4+F*14;puff(ex,.5+RD()*.7,ez,tx+nx*v*RD()+(RD()-.5)*v,2+RD()*v*.8,tz+nz*v*RD()+(RD()-.5)*v,i%3||ty==='kart'?'s2':ty==='mur'?'wood':'stone',.10+RD()*.16,.35+F*.35,k.l,22)}
 if(F>.35)couronne(k.x,k.z,k.l,wetAt(k)>.3?'spray':'dust',6+F*10|0,6+F*8,.8);
 if(k===me){AU.choc(F,panDe(ex,ez),ty);sec(.16+.5*F);pousse(nx*F*7,F*2.5,nz*F*7);vibre(F);CAM.ab=Math.max(CAM.ab,F);if(F>.42){fige(F);perdu()}}else if(F*p>.12)AU.choc(F*p*.6,panDe(k.x,k.z),ty);return F}
// Atterrissage : la suspension et la caméra encaissent la vitesse de chute
function atterrit(k,vy,w){const F=cl((vy-2)/15,0,1),S=k.S;S[13]-=vy*.34;S[15]+=(RD()-.5)*F*1.2;S[1]+=vy*.10;if(k.trk){const ok=k.trT>=k.trk;k.trk=0;if(ok){k.bo=Math.max(k.bo,.9);if(k===me)figure('fig',k.trY,260,.8)}else{k.vx*=.74;k.vz*=.74;S[17]+=(RD()<.5?-1:1)*4;S[5]+=(RD()-.5)*9;if(k===me){tip('Figure ratée : lance-la plus tôt');perdu();sec(.35);AU.choc(.5,0,'kart')}}}
 if(F<.12)return;const p=pres(k);if(p>0)couronne(k.x,k.z,k.l,w>.4?'water':'dust',(8+F*26)*p|0,5+F*12,w>.4?.2:.9);if(w>.4&&p>0)burst(k,'water',F*20*p|0,5+F*8);
 if(k===me){AU.choc(F*.8,0,w>.4?'eau':'sol');sec(F*.42);pousse(0,-vy*.32,0);vibre(F*.6);if(k.saut&&k.airT>.45){const f=fwd(k),v=Math.hypot(k.vx,k.vz)||1,net=(k.vx*f.x+k.vz*f.z)/v;if(net>.96)figure('saut',net>.992?'Réception parfaite':'Beau saut',90+k.airT*110,.5)}}k.saut=0}
// --- Figures et combos
const CB={mul:0,pts:0,t:0,T:1,ser:{},der:'',tot:0,n:0,h:0},LBL=[];let dep=0;
const razCombo=()=>{Object.assign(CB,{mul:0,pts:0,t:0,der:'',tot:0,n:0,ser:{}});dep=0;TPS.stop=TPS.ral=TPS.cd=0;CAM.S.fill(0);CAM.tr=CAM.ab=0;CAM.x=null};
const nb=n=>String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g,'\u00a0');
function figure(id,nom,pts,F=.5){if(me.fin||mode!=='race')return;const r=CB.ser[id]||0;CB.ser[id]=r+1;const p=Math.round(pts*.62**r*var1(.04)/5)*5;CB.mul=Math.min(8,CB.mul+(CB.der===id?.5:1));CB.der=id;CB.pts+=p;CB.n++;CB.t=CB.T=Math.max(1.8,3.7-CB.mul*.24);
 const e=cl(CB.mul/8,0,1),G=cl(F*.6+e*.5,0,1);AU.figure(CB.mul,G);coupFov(5+16*G);sec(G*.10);CAM.ab=Math.max(CAM.ab,G*.35);vibre(G*.4);if(RD()<.25+G*.5&&me.y<.3)geste(me,G>.75?'deux':'poing',.7+G*.4);const n=3+G*16|0;for(let i=0;i<n;i++){const a=RD()*TAU,v=3+G*8;puff(me.x,me.y+1.2,me.z,me.vx*.85+Math.sin(a)*v,3+RD()*v,me.vz*.85+Math.cos(a)*v,'or',.09+RD()*.12,.5+G*.3,me.l,16)}
 etiquette(nom,'+'+nb(p),G)}
function encaisse(){if(!CB.pts)return;const m=Math.max(1,Math.floor(CB.mul)),t=CB.pts*m;CB.tot+=t;if(m>=2){const e=cl(m/8,0,1);me.ga=Math.min(1,me.ga+.05*m);me.pw=Math.min(1,me.pw+.035*m);if(m>=3)me.bo=Math.max(me.bo,.25+.11*m);etiquette(m>=6?'Combo de légende':m>=4?'Combo énorme':'Combo','+'+nb(t),.4+e*.6);AU.banque(m);for(let i=0;i<6+e*26;i++){const a=RD()*TAU;puff(me.x,me.y+.6,me.z,me.vx*.9+Math.sin(a)*(4+e*9),4+RD()*(4+e*7),me.vz*.9+Math.cos(a)*(4+e*9),'or',.10+RD()*.16,.7,me.l,15)}if(m>=5)geste(me,'deux',1.1)}CB.pts=CB.mul=CB.t=0;CB.der='';CB.ser={}}
function perdu(){if(CB.mul>=2){etiquette('Combo perdu','−'+nb(CB.pts*Math.floor(CB.mul)),0,1);AU.perdu()}CB.pts=CB.mul=CB.t=0;CB.der='';CB.ser={}}
// Libellés : le plus récent en haut, les précédents glissent dessous. Quatre éléments réutilisés, angle et arrivée légèrement variés
function etiquette(a,b,G,bad){const box=$('fig');if(!LBL.length)for(let i=0;i<4;i++){const e=document.createElement('div');e.append(document.createElement('b'),document.createElement('span'));box.append(e);LBL.push(e)}const e=LBL.pop();LBL.unshift(e);box.prepend(e);e.firstChild.textContent=a;e.lastChild.textContent=b;e.className=bad?'bad':G>.7?'hot':'';e.style.setProperty('--g',G);if(!e.animate)return;e.getAnimations().forEach(q=>q.cancel());const r=(RD()-.5)*5,x=-24-RD()*18,s=1.12+G*.3,T=1300+G*500;
 e.animate(reduced?[{opacity:0},{opacity:1,offset:.1},{opacity:1,offset:.8},{opacity:0}]:[{opacity:0,transform:`translateX(${x}px) rotate(${r*2}deg) scale(.6)`},{opacity:1,transform:`translateX(4px) rotate(${r}deg) scale(${s})`,offset:.09},{opacity:1,transform:`rotate(${r*.4}deg)`,offset:.2},{opacity:1,transform:`rotate(${r*.4}deg)`,offset:.78},{opacity:0,transform:'translateX(-10px)'}],{duration:T,easing:'ease-out'});
 if(!reduced)for(let i=1;i<4;i++){const q=LBL[i];if(q.getAnimations().length)q.animate([{translate:'0 -30px'},{translate:'0 0'}],{duration:160,easing:'ease-out'})}}
const pop=(e,s=1.3)=>{if(e.animate&&!reduced)e.animate([{transform:'scale('+s+')'},{transform:'scale(.94)',offset:.55},{transform:'none'}],{duration:260,easing:'ease-out'})};
// Lâcher de dérapage : c = palier atteint, ch = charge exacte
function lache(k,c,ch){if(k!==me||!c)return;const pile=c===3&&ch<2.95;figure('dr'+c,pile?'Au quart de poil':['','Dérapage','Beau dérapage','Dérapage monstre'][c],[0,60,150,300][c]+(pile?160:0),.25+c*.25)}
const boost=(k,F)=>{k.S[1]-=2.2*F;k.S[15]-=1.5*F;if(k!==me)return;coupFov(26*F);sec(.14*F);pousse(-Math.sin(k.h)*3*F,0,-Math.cos(k.h)*3*F);CAM.ab=Math.max(CAM.ab,.45*F);vibre(.35*F);for(let i=0;i<8+14*F;i++)puff(k.x-Math.sin(k.h)*1.3,.6,k.z-Math.cos(k.h)*1.3,k.vx*.4+(RD()-.5)*9,1+RD()*5,k.vz*.4+(RD()-.5)*9,RD()<.6?'fire':'star',.16+RD()*.2,.35,k.l,4)};
// Frôlement : on est passé dans la zone sans toucher
const frole=(o,d,lim,v,nom,pts,id)=>{if(d<lim){o.nm=o.nm<0?-1:1;o.nmv=Math.max(o.nmv||0,v);o.nmd=Math.min(o.nmd||9,d)}else if(d>lim+1){if(o.nm===1&&o.nmv>7){const F=cl(o.nmv/40,.2,1);figure(id,nom,pts*(.6+F)*(1+.5*cl(1-o.nmd/lim,0,1)),F);AU.siffle(F,0)}o.nm=0;o.nmv=0;o.nmd=9}};
const RG={r:0,t:0,w:0,a:0,tr:0,tg:99};
function figures(dt){const k=me,v=k.v||0;if(CB.t>0){CB.t-=dt;if(CB.t<=0)encaisse()}if(k.fin||k.sp>0){k.asp=0;return}
 if(!audessus(k)){
 for(const o of K)if(o!==k)if(o.l===k.l&&!o.fin)frole(o,Math.hypot(o.x-k.x,o.z-k.z)-HIT,1.0,Math.hypot(o.vx-k.vx,o.vz-k.vz),'Frôlement',110,'frole');else o.nm=0;
 for(const h of HAZ)if(h.w===2||h.w===k.l)frole(h,Math.hypot(h.x-k.x,h.z-k.z)-h.r-QR,1.15,v>24?v:0,'Au ras de l’obstacle',120,'obst');
 for(const s of SHOTS)if(s.by!==k&&s.l===k.l)frole(s,Math.hypot(s.e.position.x-k.x,s.e.position.z-k.z)-2.6,1.6,30,'Esquive',180,'esq');
 }
 // tram : passer devant, sans attendre
 if(!k.l&&tramV&&Math.abs(k.z-TRAMZ)<4){const g=audessus(k)?-1:(k.x-tram.position.x)*Math.sign(tramV)-TRL;if(g>0)RG.tg=Math.min(RG.tg,g);RG.tr=1}else if(RG.tr){RG.tr=0;if(RG.tg<30&&k.inv<=0)figure('tram',RG.tg<14?'Devant le tram, de justesse':'Devant le tram',RG.tg<14?520:300,1);RG.tg=99}
 // bord de piste : longer sans toucher
 const b=LIM-Math.abs(k.d);if(b<1.25&&b>.02&&v>30&&!k.rub&&!k.strip&&!k.surf&&k.y<.5){RG.w+=dt*(1.6-b);if(RG.w>.8){RG.w=0;figure('bord','Au ras du bord',70,.35)}}else RG.w=Math.max(0,RG.w-dt*2);
 // aspiration : dans le sillage d'un rival, puis l'élan
 const f=fwd(k);let q=0;if(v>24&&k.y<.5)for(const o of K)if(o!==k&&o.l===k.l&&!o.fin&&o.v>20){const dx=o.x-k.x,dz=o.z-k.z,a=dx*f.x+dz*f.z,l=Math.abs(dx*f.z-dz*f.x);if(a>2.4&&a<15&&l<1.9)q=Math.max(q,(1-a/18)*(1-l/3.2))}k.asp=q>0?(k.asp||0)+dt*(.45+q):Math.max(0,(k.asp||0)-dt*1.6);
 if(q>0&&RD()<dt*50*k.asp){const s=RD()<.5?-1:1;puff(k.x+f.x*5-f.z*s*(1.2+RD()),.5+RD()*1.8,k.z+f.z*5+f.x*s*(1.2+RD()),k.vx*.25,0,k.vz*.25,'air',.05,.35,k.l,0)}if(k.asp>1.25){k.asp=0;k.bo=Math.max(k.bo,.75);figure('asp','Aspiration',130,.5)}
 // dépassement confirmé (la place est gardée un instant)
 if(k.rank<RG.r){RG.t+=dt;if(RG.t>.45){if(raceT>4)figure('dep',k.rank===1?'En tête !':'Dépassement',k.rank===1?220:100,k.rank===1?.8:.4);RG.r=k.rank;RG.t=0}}else{RG.t=0;RG.r=k.rank}
 if(k.strip)RG.a+=dt;else{if(RG.a>.7)figure('rac',CIR.rac||(CIR.lim?'Tout droit dans la pente':'Par l’envers'),340,.8);RG.a=0}}
// Départ canon : la première pression dans la dernière seconde et demie compte
const depart=()=>{if(mode==='race'&&intro<=0&&cdn>0&&cdn<1.5&&!dep)dep=cdn};
function lancer(){if(!dep)return;if(dep<.62){const F=1-dep/.62;me.bo=.55+.9*F;figure('go',F>.7?'Départ canon':'Bon départ',120+200*F,.4+.6*F);store.set('dep',1)}else tip('Trop tôt : accélère juste avant le signal')}
// Actions gardées en mémoire un court instant si elles arrivent trop tôt
const TAMP={f:null,t:0};const agir=(f,ok)=>{if(ok())f();else{TAMP.f=f;TAMP.ok=ok;TAMP.t=.4}};function tampon(dt){if(TAMP.t>0){TAMP.t-=dt;if(TAMP.ok()){TAMP.t=0;TAMP.f()}}}
// --- Physique d'habillage, par kart et par pas : accélérations, suspension, projections
function ressentir(k,dt){const f=fwd(k),i=1/dt,e=1-Math.exp(-13*dt),dx=(k.vx-k.px)*i,dz=(k.vz-k.pz)*i;k.px=k.vx;k.pz=k.vz;k.ax+=(cl(dx*f.x+dz*f.z,-90,90)-k.ax)*e;k.ay+=(cl(-dx*f.z+dz*f.x,-90,90)-k.ay)*e;
 if(k.bo>k.boP+.2)boost(k,cl((k.bo-Math.max(0,k.boP))/1.3,.3,1));k.boP=k.bo;if(k.y>.05)k.airT+=dt;else k.airT=0;if(k.trk)k.trT+=dt;
 if(k.jv||k.jy>0){k.jv-=26*dt;k.jy+=k.jv*dt;if(k.jy<=0){k.jy=0;const v=-k.jv;k.S[13]-=v*.3;if(v>3){k.jv=v*.34;const p=pres(k);if(p>.2){couronne(k.x,k.z,k.l,wetAt(k)>.3?'water':'dust',v*p*1.4|0,v*.7,.3);AU.choc(cl(v/22,0,.6)*p,panDe(k.x,k.z),wetAt(k)>.3?'eau':'sol')}}else k.jv=0}}
 if(k.ton>0)k.ton=Math.max(0,k.ton-dt/.62);chuteStep(k,dt)}
// Projections : le débit suit la vitesse, la glisse latérale et l'état du sol
function projections(k,dt,w,f,rx,rz,vr,sp){const p=pres(k);if(p<=.05)return;const sl=Math.abs(vr);const T=QR;k.slip+=(sl-k.slip)*Math.min(1,dt*10);if(k.y<.05&&sp>5){
  k.eA+=(CIR.vol&&k.strip?0:1)*dt*p*(k===me?1:.45)*(CIR.lim&&w<.3&&(!CIR.dur||k.strip||k.surf)?1.5+k.mou*1.2+k.surf*2:1)*(sp*.55+sl*7+(k.ax>12&&sp<22?40:0)+(k===me&&k.pd<-.3?-k.pd*sp*1.6:0));let n=0;while(k.eA>1&&n++<7){k.eA--;const q=RD()<.5?1:-1,a=sl>3?-Math.sign(vr)*-1:q,wx=k.x-f.x*.8*T+rx*q*.8*T,wz=k.z-f.z*.8*T+rz*q*.8*T,j=.35+sp*.012+sl*.05;
   if(w>.3){puff(wx,.25,wz,k.vx*.3+rx*a*(3+RD()*9)*j,(2.5+RD()*6)*j,k.vz*.3+rz*a*(3+RD()*9)*j,'water',.07+RD()*.13,.7,k.l);if(RD()<.6)puff(wx,.4,wz,k.vx*.35+rx*a*4*j,(2+RD()*2.5)*j,k.vz*.35+rz*a*4*j,'spray',(.5+RD()*.6)*(.6+j*.5),.55,k.l,5)}
   else puff(wx,.35,wz,k.vx*.2+(RD()-.5)*4,1.2+RD()*2*j,k.vz*.2+(RD()-.5)*4,'dust',(.6+RD()*.55)*(.6+j*.5),.75,k.l,.4)}
  if(k.dr&&k.ch>.65){const c=k.ch>2.5?3:k.ch>1.45?2:1;k.eB+=dt*p*(22+k.ch*26);n=0;while(k.eB>1&&n++<5){k.eB--;const q=RD()<.5?-1:1;puff(k.x-f.x*.95*T+rx*q*.85*T,.2,k.z-f.z*.95*T+rz*q*.85*T,k.vx*.55+(RD()-.5)*(5+c*3),2+RD()*(3+c*1.6),k.vz*.55+(RD()-.5)*(5+c*3),'s'+c,.10+c*.03+RD()*.05,.3+c*.08,k.l,24)}}
  // frottement contre un bord
  if(k.rub&&sp>10){k.eB+=dt*p*sp*1.7;n=0;const g=Math.sign(k.d);while(k.eB>1&&n++<5){k.eB--;puff(k.x+(k.rx||0)*g*T,.3+RD()*.4,k.z+(k.rz||0)*g*T,k.vx*.6+(RD()-.5)*5,1+RD()*4,k.vz*.6+(RD()-.5)*5,'s2',.09+RD()*.06,.3,k.l,24)}}}
 if(k.bo>0&&RD()<dt*60*p)puff(k.x-f.x*1.25*QR,.65*QR,k.z-f.z*1.25*QR,k.vx*.6+(RD()-.5)*4,1+RD()*2,k.vz*.6+(RD()-.5)*4,RD()<.65?'fire':'star',(.2+RD()*.2)*(.7+Math.min(1,k.bo)*.4),.24,k.l,0)}
