// Boucle de jeu, conduite, adversaires, objets, interface.
const $=i=>document.getElementById(i);
let rnr;try{rnr=new THREE.WebGLRenderer({canvas:$('c'),antialias:false,powerPreference:'high-performance'})}catch(e){CHARGE.erreur('Cet appareil ne peut pas afficher la 3D.');throw e}
rnr.toneMapping=THREE.NoToneMapping;rnr.shadowMap.enabled=true;rnr.shadowMap.type=THREE.PCFSoftShadowMap;bakeEnv(rnr);scene.traverse(o=>{for(const m of[].concat(o.material||[]))if(m.isMeshStandardMaterial)envMs.add(m)});toy.userData.ei=1.35;const post=new Post(rnr);
const cam=new THREE.PerspectiveCamera(60,1,.7,4200),mcam=new THREE.PerspectiveCamera();
const store={get(k,d){try{return JSON.parse(localStorage.getItem('mk_'+k))??d}catch(e){return d}},set(k,v){try{localStorage.setItem('mk_'+k,JSON.stringify(v))}catch(e){}}};
let dprMax=Math.min(devicePixelRatio||1,HQ?1.5:1.25),rtK=HQ?.62:.45;
function size(){const w=innerWidth,h=innerHeight;rnr.setPixelRatio(dprMax);rnr.setSize(w,h,false);post.size(Math.max(64,w*dprMax|0),Math.max(64,h*dprMax|0));RT.setSize(Math.max(64,w*dprMax*rtK|0),Math.max(64,h*dprMax*rtK|0));cam.aspect=w/h;cam.updateProjectionMatrix()}addEventListener('resize',size);size();
const LEN=TRACK.len;let mode='menu',sel=ECR.sel,lvl=store.get('lvl',1)%3,time=0,raceT=0,cycI=0,cycT=0,paused=false,intro=0,cdn=0,endT=0,auto=false;
// --- Karts
const ALL=PILOTS.map((def,i)=>({def,i,m:makeKart(def)}));for(const k of ALL)scene.add(k.m.g);let K=ALL.slice(),me=ALL[sel];
const cowG=sculpt('vache','body',1);
// Modèles détaillés : chargés après l'ouverture du menu, le pilote choisi en premier
A.hd={};const HDq=[],hdDone=new Set();let hdBusy=false;function hdNext(){if(!HQ||hdBusy)return;const id=[PILOTS[sel].id,...PILOTS.map(p=>p.id)].find(i=>!hdDone.has(i));if(!id)return;hdBusy=true;hdDone.add(id);fetch('assets/hd_'+id+'.json').then(r=>r.json()).then(j=>{A.hd[id]=j;HDq.push(id)}).catch(e=>console.warn(id,e)).finally(()=>{hdBusy=false;hdNext()})}
// --- Caisses d'objets, projectiles, flaques
const BOX=[];{const m=new Mix();m.add(G.box(2.3,2.3,2.3),'#d79a55',{g:.2});for(const y of[-.8,0,.8])for(const r of[0,1])m.add(G.box(r?.1:2.42,.5,r?2.42:.1),'#f0c17c',{y,z:r?0:1.18,x:r?1.18:0,g:0}),m.add(G.box(r?.1:2.42,.5,r?2.42:.1),'#f0c17c',{y,z:r?0:-1.18,x:r?-1.18:0,g:0});m.add(G.sph(.55,10),'#e8372c',{y:1.35,x:-.5});m.add(G.sph(.5,10),'#ffbe3d',{y:1.35,x:.5,z:.3});m.add(G.sph(.45,10),'#7fa548',{y:1.35,z:-.6});const g=m.geo();
 for(const f of[.135,.375,.6,.8])for(const o of[-9.4,-4.7,0,4.7,9.4]){const p=TRACK.at(f*LEN,o),e=new THREE.Mesh(g,toy);const y=sol(p.x,p.z);e.position.set(p.x,y+2,p.z);e.scale.setScalar(.78);scene.add(e);BOX.push({x:p.x,z:p.z,y,e,t:0})}}
const corkG=(()=>{const m=new Mix();m.add(G.cyl(.5,.62,1.1,12),'#d9a566',{rx:PI/2,z:-.5});m.add(G.sph(.8,12),'#f0c98d',{z:.35,sz:.7});return m.geo()})();
let SHOTS=[];
const pelG=(()=>{const m=new Mix('leather');m.add(G.sph(.55,20),'#f1e9d6',{g:.1});for(const r of[0,PI/2])m.add(G.tor(.552,.02),'#8a5a30',{ry:r,g:0});return m.geo()})();
const wetAt=k=>mouille(k.x,k.z);
function reset(){raceT=0;cycI=0;cycT=0;env.wet=CIR.eau;env.fog=env.vent=0;endT=0;tramT=6;for(const s of SHOTS)scene.remove(s.e);SHOTS=[];for(const b of BOX)b.t=0;
 const ord=[...K.filter(k=>k!==me),me];ord.forEach((k,i)=>{const s=-7-i*3.9,p=TRACK.at(s,(i%2?1:-1)*3.6);Object.assign(k,{x:p.x,z:p.z,y:0,vy:0,vx:0,vz:0,h:p.h,l:0,s:(s+LEN)%LEN,prog:s,d:0,lap:0,best:1e9,lapT:0,dr:0,ch:0,bo:0,sp:0,inv:0,slow:0,stone:0,bl:0,wetT:0,shield:0,it:null,itT:0,ga:.5,pw:.45,pwOn:0,ft:1,fin:0,st:0,lane:(Math.random()*2-1)*6,ai:Math.random()*9,laneT:0,strip:0,plan:0,rank:PILOTS.length,yaw:0});neuf(k)});razCombo();RG.r=PILOTS.length;RG.w=RG.a=0;RG.tr=0;RG.tg=99}
const fwd=k=>({x:Math.sin(k.h),z:Math.cos(k.h)});
// Passe au-dessus de tout : Maïté sur ses échasses, Maylis sous sa voile
const audessus=k=>k.plan||k.def.id==='maite'&&k.pwOn>0;
// F : force du choc (0–1,2), dx,dz : direction de la poussée
function hit(k,by,F=.7,dx,dz){if(k.inv>0||k.fin)return false;if(k.shield>0){k.shield=0;k.inv=.8;burst(k,'water',14);return false}if(dx===undefined){const f=fwd(k);dx=f.x;dz=f.z}const v0x=k.vx,v0z=k.vz;k.sp=1.05;k.inv=2.4;k.vx*=.25;k.vz*=.25;k.dr=0;k.ch=0;k.trk=0;k.plan=0;k.sens=RD()<.5?-1:1;chute(k,F,dx,dz,v0x,v0z);choc(k,dx,dz,14+26*F,'kart');k.jv=4.5+4.5*F+RD();k.jy=.01;if(F>.95)k.ton=1;burst(k,'star',8+F*12|0,7+F*5);if(k===me||by===me)AU.fx('hit',1,k===me?0:panDe(k.x,k.z));if(k===me){tip(by&&by!==me?'Touché par '+by.def.name:'Aïe !');CAM.ab=1}if(by===me&&k!==me){figure('touche','Touché : '+k.def.name,220+120*F,.7);geste(me,'poing',1)}return true}
function flip(k){if(k.sp>0||k.stone>0||k.y>1.5)return;if(CIR.lim){surf(k);return}if(k.l){back(k);return}
 if(!inBasin(k.x,k.z)||env.wet<.95||env.fog>.1||k.ga<.3){if(k===me){tip(k.ga<.3?'Dérape pour recharger le reflet':env.fog>.1?'Pas de reflet dans la brume':env.wet<.95?'Le miroir est à sec':"Le reflet s'ouvre seulement sur le miroir");AU.fx('bee')}return}
 burst(k,'water',26,12);k.l=1;k.ft=0;k.dr=0;if(k===me){AU.fx('flip');fl.t=0;fl.d=1}}
// Surf de sable : une planche sous les roues, plus rien ne freine hors piste tant que la jauge tient
function surf(k){if(k.surf){if(!k.strip)k.surf=0;return}if(k.ga<.3){if(k===me){tip(CIR.vide||'Dérape pour recharger le surf');AU.fx('bee')}return}k.surf=1;k.bo=Math.max(k.bo,.55);couronne(k.x,k.z,0,'dust',18,10,1.1);if(k===me){AU.fx(CIR.son?CIR.son:CIR.nuit?'brass':CIR.echasses?'pop':'wave',.6);if(!CIR.nuit&&!CIR.son)AU.siffle(.8,0);coupFov(14)}}
function back(k,ej){if(!k.l||k.strip)return;k.l=0;k.ft=0;burst(k,'water',26,12);k.inv=Math.max(k.inv,1);if(ej)k.vx*=.75,k.vz*=.75;if(k===me){AU.fx('unflip');fl.t=0;fl.d=0;if(ej)tip(ej)}}
const fl={t:9,d:0};
const ahead=k=>K.filter(o=>o!==k&&!o.fin&&o.prog>k.prog).sort((a,b)=>a.prog-b.prog)[0];
function useItem(k){const it=k.it;if(!it||k.sp>0||k.stone>0)return;k.it=null;
 if(it==='piment'){k.bo=1.9;burst(k,'fire',12);if(k===me)AU.fx('boost')}
 else if(it==='brebis'){k.shield=14;if(k===me)AU.fx('box')}
 else if(it==='beret'){const t=K.filter(o=>o!==k&&!o.fin).sort((a,b)=>b.prog-a.prog)[0];if(t){if(t.shield>0)t.shield=0;else t.bl=4;if(t===me)tip('Un béret ! Merci '+k.def.name);else if(k===me)tip(t.def.name+' n’y voit plus rien');if(t===me||k===me)AU.fx('bee')}}
 else{const f=fwd(k),e=new THREE.Mesh(corkG,toy);e.scale.setScalar(QS);scene.add(e);SHOTS.push({e,by:k,l:k.l,s:k.s+4,d:k.d,t:4});burst(k,'dust',6,4);if(k===me)AU.fx('pop')}}
function power(k){if(k.pw<1||k.sp>0||k.stone>0)return;const id=k.def.id;
 const shot=(geo,mt,o)=>{const e=new THREE.Mesh(geo,mt);e.castShadow=true;e.scale.setScalar(QS);scene.add(e);SHOTS.push({e,by:k,l:k.l,s:k.s,d:k.d,h:new Set([k]),...o})};
 if(id==='bixente'){shot(pelG,toy,{kind:'pel',s:k.s+4,v:98*LEVELS[lvl].v,vd:(k.d>0?-1:1)*34,t:4.2,n:2});burst(k,'dust',6,4);if(k===me)AU.fx('pop')}
 else if(id==='merlot'){for(const o of[-1,0,1])shot(barrelG,solid,{kind:'fut',s:k.s-3.4-Math.abs(o)*1.2,d:cl(k.d+o*3.4,-10.8,10.8),v:15+Math.random()*4,t:8,n:9});if(k===me)AU.fx('bump')}
 else if(id==='festayre'){shot(cowG,toy,{kind:'vache',s:k.s+7,v:68*LEVELS[lvl].v,t:5.5,n:9,w:Math.random()*6});if(k===me)AU.fx('moo')}
 else if(id==='oihana'){k.pwOn=3.2;k.bo=Math.max(k.bo,2.6);burst(k,'water',26,12);if(k===me)AU.fx('wave')}
 else if(id==='maylis'){k.pwOn=3;k.plan=1;k.dr=0;k.ch=0;k.trk=0;k.saut=0;k.y=Math.max(k.y,.12);k.vy=Math.max(k.vy,7);k.bo=Math.max(k.bo,.7);couronne(k.x,k.z,k.l,wetAt(k)>.3?'spray':'dust',16,9,1);geste(k,'vol',9);if(k===me){AU.siffle(1,0);AU.fx('boost',.6)}}
 else if(id==='stella'){const L_=K.filter(o=>o!==k&&!o.fin&&o.l===k.l),av=L_.filter(o=>o.prog>k.prog).sort((a,b)=>a.prog-b.prog),c=av.length?av:L_.sort((a,b)=>b.prog-a.prog);c.slice(0,3).forEach((o,i)=>pluie(k,o,1.25+i*.26));geste(k,'poing',1.1);if(k===me)AU.fx('etoiles')}
 else{k.pwOn=id==='pack'?2.8:4.5;if(id==='pack')k.bo=Math.max(k.bo,2.2);if(k===me)AU.fx('boost')}k.pw=0}
// Étoiles filantes : chacune suit sa cible, puis fige son point de chute une demi-seconde avant l'impact ; un écart ou un coup de frein suffit alors pour l'éviter
const FIGE=.5,etoileG=(()=>{const s=new THREE.Shape();for(let i=0;i<10;i++){const a=i*PI/5,r=i%2?.42:1;s[i?'lineTo':'moveTo'](Math.sin(a)*r,Math.cos(a)*r)}s.closePath();return new THREE.ExtrudeGeometry(s,{depth:.3,bevelEnabled:true,bevelSize:.08,bevelThickness:.08,bevelSegments:1}).translate(0,0,-.15)})(),etoileM=new THREE.MeshBasicMaterial({color:new THREE.Color(7,4.6,1.3)}),cibleG=new THREE.RingGeometry(.80,1,40).rotateX(-PI/2),cibleM=new THREE.MeshBasicMaterial({color:new THREE.Color(5,3.2,.8),transparent:true,opacity:.75,depthWrite:false,side:2});
function pluie(k,c,t){const e=new THREE.Group(),a=new THREE.Mesh(etoileG,etoileM),r=new THREE.Mesh(cibleG,cibleM);a.scale.setScalar(1.9*QS);e.add(a,r);scene.add(e);SHOTS.push({e,a,r,c,by:k,l:c.l,s:c.s,d:c.d,kind:'etoile',q:k.h+.5,t,T:t,x:c.x,z:c.z});if(c===me)tip('Étoile filante ! Écarte-toi')}
function etoile(s,dt){const c=s.c;if(s.t>FIGE){s.x=c.x+c.vx*FIGE*.96;s.z=c.z+c.vz*FIGE*.96;s.l=c.l}const u=Math.max(0,s.t),y=u*30,g=sol(s.x,s.z),q=s.q,f=Math.min(1,(s.T-s.t)*4);s.nm=-1;
 s.e.position.set(s.x,g,s.z);s.a.position.set(Math.sin(q)*u*44,y+.6,Math.cos(q)*u*44);s.a.rotation.set(s.t*5,s.t*7,0);s.r.position.y=.34;s.r.scale.setScalar(QS*(3+u*3.4)*f);
 if(s.t>0)for(let i=0;i<5;i++){const w=u+dt*(i+RD())/5;puff(s.x+Math.sin(q)*w*44+(RD()-.5)*.4,w*30+.6+(RD()-.5)*.4,s.z+Math.cos(q)*w*44+(RD()-.5)*.4,(RD()-.5)*1.5,.6,(RD()-.5)*1.5,i%2?'or':'star',.50,.55,s.l,0)}
 if(s.t<=0){scene.remove(s.e);couronne(s.x,s.z,s.l,'or',16,11,.42);couronne(s.x,s.z,s.l,'dust',8,7,.9);const d0=Math.hypot(me.x-s.x,me.z-s.z);if(me.l===s.l&&d0<60)AU.fx('etoile',1-d0/75,panDe(s.x,s.z));let t=0;for(const k of K)if(k!==s.by&&k.l===s.l&&k.y<3&&!audessus(k)&&(k.x-s.x)**2+(k.z-s.z)**2<9*QS*QS&&hit(k,s.by,.7)&&k===c)t=1;if(c===me&&!t&&s.by!==me&&me.sp<=0)figure('esq','Étoile évitée',200,.7)}}
function locate(k){const q=TRACK.near(k.x,k.z);const p0=k.strip;k.strip=0;let s=q.s,d=q.d;if(k.l||k.surf||passe(k,p0)){const ax=k.x-cutA.x,az=k.z-cutA.z,t=(ax*CUX+az*CUZ)/CTL,ld=ax*-CUZ+az*CUX,lim=CIR.couloir?CIR.couloir(Math.min(t,1-t)):6+7*cl(1-Math.min(t,1-t)/.17,0,1);if(t*CTL>-2&&t*CTL<CTL+2&&Math.abs(ld)<lim+3&&Math.abs(d)>LIM-1){k.strip=1;s=cutA.s+cl(t,0,1)*(cutB.s-cutA.s);if(Math.abs(ld)>lim){const G0=Math.sign(ld),e=ld-G0*lim,nx=-CUZ,nz=CUX;k.x-=nx*e;k.z-=nz*e;const v=(k.vx*nx+k.vz*nz)*G0;if(v>0){k.vx-=nx*G0*v*1.35;k.vz-=nz*G0*v*1.35;if(v>5)scrape(k,-nx*G0,-nz*G0,v)}}d=0}}
 k.rub=0;k.rx=q.p.rx;k.rz=q.p.rz;if(!k.strip&&Math.abs(d)>LIM-.05)k.rub=1;if(!k.strip&&Math.abs(d)>LIM){const g=Math.sign(d),ex=(Math.abs(d)-LIM)*g;k.x-=q.p.rx*ex;k.z-=q.p.rz*ex;const vn=(k.vx*q.p.rx+k.vz*q.p.rz)*g;if(vn>0){k.vx-=q.p.rx*g*vn*1.35;k.vz-=q.p.rz*g*vn*1.35;const f=vn>9?.93:.992;k.vx*=f;k.vz*=f;if(vn>9)scrape(k,-q.p.rx*g,-q.p.rz*g,vn);
   const w=Math.atan2(q.p.tx,q.p.tz);let e=Math.atan2(Math.sin(w-k.h),Math.cos(w-k.h));if(Math.abs(e)<1.5)k.h+=e*.14}d=g*LIM}
 let ds=s-k.s;ds-=Math.round(ds/LEN)*LEN;k.prog+=ds;k.s=s;k.d=d;k.mou=CIR.lim&&Math.abs(d)>HALF?cl((Math.abs(d)-HALF)/1.5,0,1):0}
const scrape=(k,nx,nz,v)=>choc(k,nx,nz,v,'mur');
// Taille des karts en course (1,12 dans le menu). QS : tout ce qui se règle dessus (contacts, caméra, projectiles, gerbes)
const KS=.46,QS=KS/.84,QR=KS/.56,HIT=2.85*QS;
function drive(k,I,dt){const V=LEVELS[lvl].v,D=k.def,cpu=k!==me||auto||k.fin,w=wetAt(k),air=k.y>.05;for(const t of['bo','inv','slow','bl','wetT','shield','pwOn'])k[t]=Math.max(0,k[t]-dt);vague(k,dt);
 k.pw=Math.min(1,k.pw+dt/D.cd);if(k.itT>0)k.itT-=dt;k.ft=Math.min(1,k.ft+dt/.55);let st=I.st,th=I.th;
 // pédales : les légers répondent tout de suite, les lourds montent en régime plus lentement
 if(!cpu){if(k.pd*th<0)k.pd=0;const c=th<0?13:th>0?11/D.mass:12;k.pd+=(th-k.pd)*(1-Math.exp(-c*dt));if(Math.abs(k.pd)<.02)k.pd=0;th=k.pd;if(th<-.3)k.bo=Math.max(0,k.bo-dt*4)}else k.pd=th;
 if(k.sp>0){k.sp-=dt;st=0;th=0}if(k.stone>0){k.stone-=dt;st=0;th=0;if(k.stone<=0){burst(k,'stone',22);if(k===me)AU.fx('bump')}}
 // jauge de reflet
 if(k.l){k.ga-=dt/6.5;if(env.fog>.25||env.wet<.7)back(k,'Le reflet se referme !');else if(k.ga<=0){k.ga=0;back(k,k===me?'Retour à la surface':0)}}else if(k.surf){k.ga=Math.max(0,k.ga-dt/6);if(k.ga<=0&&!k.strip){k.surf=0;if(k===me)tip(CIR.fin||'Fin de la glisse')}}else if(cpu)k.ga=Math.min(1,k.ga+dt*.07);
 const vl=k.plan;const wantD=I.dr&&!air&&k.sp<=0&&k.stone<=0;let f=fwd(k),vf=k.vx*f.x+k.vz*f.z,rx=-f.z,rz=f.x,vr=k.vx*rx+k.vz*rz;
 if(wantD&&!k.dr&&Math.abs(st)>.25&&vf>17){k.dr=Math.sign(st);k.ch=0;k.vy=3.2*V+k.gv;k.y=.06;k.S[17]+=k.dr*1.6;if(k===me)AU.fx('bump',.35)}
 if(k.dr&&(!I.dr||vf<11||k.sp>0||k.stone>0)){const c=k.ch>2.5?3:k.ch>1.45?2:k.ch>.65?1:0;if(c&&vf>11){k.bo=Math.max(k.bo,[0,.7,1.25,2][c]);if(k===me)AU.fx('boost',.5+c*.17);lache(k,c,k.ch)}k.dr=0;k.ch=0}
 let mx=V*D.max*(cpu&&!k.fin?LEVELS[lvl].k*(k.rb||1)*(k!==me&&D.id===CHEZ[CIRC]?1.02:1):1)*(k.l?1.05:1)*(w<.2&&inBasin(k.x,k.z)?1.05:1);if(k.fin)mx*=.6;if(k.slow>0)mx*=.45;if(k.bl>0&&cpu)mx*=.86;if(k.wetT>0&&cpu)mx*=.92;mx*=(1-cl(k.sf,-.42,.42)*(air?0:k.sf<0?.30:.42))*(k.surf?1.06:1-.42*k.mou*(cpu?.5:1));const bm=mx*(k.bo>0?1.34:1),ac=V*D.acc*(k.bo>0?3:1);
 if(!air||vl){if(th>0)vf+=ac*th*Math.max(0,1-vf/bm)*1.5*dt;else if(th<0)vf+=(vf>1?-(cpu?42:D.fr):-12*Math.max(0,1+vf/12))*-th*dt;else vf-=vf*(cpu?.7:.62/Math.sqrt(D.mass))*dt;if(vf>bm)vf-=(vf-bm)*(k.mou&&!k.surf?4:2.4)*dt;vf-=k.sf*13*dt;if(k.stone>0||k.sp>0)vf-=vf*2.6*dt}
 let yr=st*D.turn*cl(Math.abs(vf)/13,0,1)*(vf<-1?-1:1)*(1-.16*cl(vf/60,0,1));
 if(k.dr){yr=(k.dr*.98+st*.62)*D.turn*1.08;const r=.75+.45*(st*k.dr>0?1:.2),c0=k.ch;k.ch+=dt*r*(w>.4?1.2:1);if(k===me)for(let i=1;i<4;i++){const q=[0,.65,1.45,2.5][i];if(c0<q&&k.ch>=q){AU.palier(i);sec(.05*i);coupFov(-3*i);vibre(.12*i+.1);for(let n=0;n<6+i*5;n++)puff(k.x-f.x*.95+rx*(n%2?1:-1)*.85,.25,k.z-f.z*.95+rz*(n%2?1:-1)*.85,k.vx*.5+(RD()-.5)*12,3+RD()*6,k.vz*.5+(RD()-.5)*12,'s'+i,.14+i*.03,.4,k.l,22)}}if(!k.l)k.ga=Math.min(1,k.ga+dt*.2)}
 if(cpu)yr*=1.45;if(air&&!vl)yr*=.35;
 // lever le pied ou freiner resserre la trajectoire
 if(!cpu&&!k.dr)yr*=1+(th<0?-.26*th:.10*(1-th));
 // inertie de lacet : les lourds mettent un peu plus de temps à pivoter
 if(!cpu){k.yr=L(k.yr,yr,1-Math.exp(-24/Math.sqrt(D.mass)*dt));yr=k.yr}k.h-=yr*dt;
 // adhérence : le freinage charge l'avant et resserre, l'accélération allège et élargit
 const gr=(cpu?1.9:1)*L(CIR.lim?6.4:7.6,3.1,w)*(k.dr?.5:1)*(air?(vl?.55:.05):1)*(cpu?1:1-cl(k.ax*.0028,-.12,.10));const nr=(vr-(air?0:k.sr*9*dt))*Math.exp(-gr*dt);vf+=(Math.abs(vr)-Math.abs(nr))*.55*Math.sign(vf||1)*(vf<bm?1:0);f={x:Math.sin(k.h),z:Math.cos(k.h)};
 // la vitesse garde sa direction, le cap tourne : c'est la glisse
 const ox=Math.sin(k.h+yr*dt),oz=Math.cos(k.h+yr*dt);k.vx=ox*vf-oz*nr;k.vz=oz*vf+ox*nr;
 k.x+=k.vx*dt;k.z+=k.vz*dt;
 locate(k); const g1=sol(k.x,k.z),dg=CIR.lim?g1-k.g:0,gv0=k.gv;k.g=g1;
 if(CIR.lim){const e=1.4,a=(sol(k.x+e,k.z)-sol(k.x-e,k.z))/(2*e),b=(sol(k.x,k.z+e)-sol(k.x,k.z-e))/(2*e);k.sf=a*f.x+b*f.z;k.sr=a*-f.z+b*f.x;const gv=a*k.vx+b*k.vz;
  // crête : le sol descend plus vite que le kart ne tombe, il décolle avec l'élan qu'il avait
  if(k.y<=0&&k.vy<=0&&gv0-38*V*V*dt>gv+1.1*V&&vf>16){k.vy=gv0;k.y=Math.max(.004,(gv0-gv)*dt);k.cr=1}k.gv=gv;
  if(k.cr&&k.y>.6&&!k.saut&&!vl){k.saut=1;k.S[15]-=1;if(k===me){coupFov(12);AU.siffle(.7,0);if(RD()<.6)geste(k,RD()<.5?'poing':'deux',.8)}}}
 // la pesanteur suit le carré de la vitesse choisie : un saut garde le même dessin, seulement plus lent ou plus vif
 // vol : le thermique porte jusqu'à 3,4 m, puis la voile redescend en planant ; légère, Maylis reste aussi plus longtemps en l'air après un saut
 if(k.y>0||k.vy>0||air){if(vl&&k.pwOn>0)k.vy+=((3.4+Math.sin(time*2.3+k.i)*.25-k.y)*13-(k.vy-k.gv)*5.5)*dt;else k.vy-=(vl?(k.vy-k.gv>-4.2?14:0):(D.id==='maylis'&&k.saut?23:30)*V*V)*dt;k.y+=k.vy*dt-dg;if(k.y<=0){if(vl){k.plan=0;k.ge.t=9;k.bo=Math.max(k.bo,1.1);if(k===me)figure('vol','Atterrissage de pro',160,.5)}k.y=0;const ch1=(k.gv-k.vy)/V;k.vy=0;k.cr=0;if(ch1>2.5)atterrit(k,ch1,w)}}
 // tremplin
 let rs=k.s-RAMP.s;rs-=Math.round(rs/LEN)*LEN;if(rs>-4.5&&rs<4.5&&Math.abs(k.d-RAMP.o)<RAMP.w&&k.vy<=0){const y=(rs+4.5)/9*2.3;if(k.y<=y+.3){k.y=y;k.vy=0;k.onR=1}}else if(k.onR){k.onR=0;if(rs>=4.5&&vf>18){k.vy=vf*.27+k.gv;k.bo=Math.max(k.bo,.5);k.saut=1;k.S[15]-=1.6;if(k===me){coupFov(14);AU.siffle(.8,0);geste(k,RD()<.5?'poing':'deux',.8)}}}
 // figure en l'air : elle doit être finie avant de toucher le sol
 if(I.dr&&!k.drP&&k.saut&&k.y>.5&&!k.trk){k.trk=.52;k.trT=0;k.trY=['Vrille','Tonneau','Salto'][RD()*3|0];if(k===me){AU.siffle(.6,0);geste(k,'deux',.55)}}k.drP=I.dr;
 const stride=audessus(k);
 for(const h of HAZ)if((h.w===2||h.w===k.l)&&k.y<2&&!(CIR.echasses&&k.surf)){const dx=k.x-h.x,dz=k.z-h.z,q=Math.hypot(dx,dz),R=h.r+QR;if(q<R&&!stride){const n=Math.max(q,.01);k.x+=dx/n*(R-q);k.z+=dz/n*(R-q);const v=k.vx*dx/n+k.vz*dz/n;if(v<0){k.vx-=dx/n*v*1.4;k.vz-=dz/n*v*1.4;if(v<-12){k.vx*=.7;k.vz*=.7}if(v<-6)scrape(k,dx/n,dz/n,-v)}h.nm=k===me?-1:h.nm}}
 for(const p of PADS)if((p.w===2||p.w===k.l)&&k.y<1&&(k.x-p.x)**2+(k.z-p.z)**2<22){if(k.bo<.9){k.bo=1.25;if(k===me)AU.fx('boost')}}
 for(const b of BOX)if(b.t<=0&&k.y<3&&(k.x-b.x)**2+(k.z-b.z)**2<6.2){b.t=5;burst({x:b.x,y:1.5,z:b.z,l:k.l},'wood',10,8);if(k===me){AU.fx('box');coupFov(8);sec(.08)}if(!k.it&&k.itT<=0){const p=k.rank,r=Math.random();k.it=p===1?(r<.5?'brebis':r<.85?'bouchon':'piment'):p>=5?(r<.45?'piment':r<.75?'beret':'bouchon'):(r<.3?'piment':r<.6?'bouchon':r<.8?'beret':'brebis');k.itT=k===me?.9:.6}}
 // tram
 if(!k.l&&!stride&&Math.abs(k.z-TRAMZ)<3.2&&Math.abs(k.x-tram.position.x)<TRL+1){if(k.y<6&&hit(k,null,1.2,Math.sign(tramV||1),k.z>TRAMZ?.5:-.5)){k.z+=(k.z>TRAMZ?1:-1)*2.5;k.vx=tramV*.5;k.vz=(k.z>TRAMZ?1:-1)*14;if(k===me)tip('Priorité au tram !')}}
 const sp=Math.hypot(k.vx,k.vz);k.v=vf;
 if(!air&&sp>14){
  if(k.dr&&w>.4)for(const o of K)if(o!==k&&o.l===k.l&&o.wetT<=0){const dx=o.x-k.x,dz=o.z-k.z,bk=-(dx*f.x+dz*f.z);if(bk>3&&bk<15&&Math.abs(dx*rx+dz*rz)<4)o.wetT=1.5}}
 k.vr=nr;projections(k,dt,w,f,rx,rz,nr,sp);ressentir(k,dt);
 // tours
 k.lapT+=dt;const lp=Math.floor(k.prog/LEN)+1;if(lp>k.lap){if(k.lap>0&&!k.fin){k.best=Math.min(k.best,k.lapT);if(k===me&&lp<=LAPS){AU.fx('lap');coupFov(16);if(k.rank<=3)geste(k,'poing',1.1);msg(lp===LAPS?'Dernier tour !':'Tour '+lp,1.3)}}k.lap=lp;k.lapT=0;if(lp>LAPS&&!k.fin){k.fin=raceT;geste(k,k.rank<=3?'deux':'poing',2.4);if(k===me){encaisse();endT=2.8;AU.fx('win');for(let i=0;i<70;i++)puff(k.x+(RD()-.5)*9,3+RD()*4,k.z+(RD()-.5)*9,(RD()-.5)*9+k.vx*.4,5+RD()*8,(RD()-.5)*9+k.vz*.4,i%2?'or':'star',.12+RD()*.16,1.6,k.l,9);msg(['','Victoire !','Deuxième !','Troisième !'][k.rank]||'Arrivée !',2.5)}}}}
// La série : la vague rejette sur les côtés tout ce qui se trouve devant elle
function vague(k,dt){if(k.def.id!=='oihana'||k.pwOn<=0)return;const f=fwd(k),rx=-f.z,rz=f.x;for(const o of K){if(o===k||o.l!==k.l||o.fin)continue;const dx=o.x-k.x,dz=o.z-k.z,a=dx*f.x+dz*f.z,b=dx*rx+dz*rz;if(a<-1.5||a>11||Math.abs(b)>4.6)continue;if(o.shield>0){o.shield=0;o.inv=Math.max(o.inv,1);continue}if(o.inv>0)continue;const g=b>=0?1:-1;o.vx+=rx*g*95*dt;o.vz+=rz*g*95*dt;o.dr=0;if(o.slow<.4){o.slow=.9;burst(o,'water',10);if(o===me)tip('Emporté par la vague !')}}
 for(const g of[-1,1])if(Math.random()<dt*40)puff(k.x+f.x*2+rx*g*1.75,.8,k.z+f.z*2+rz*g*1.75,k.vx*.5+rx*g*(6+Math.random()*8),5+Math.random()*4,k.vz*.5+rz*g*(6+Math.random()*8),'water',.14+Math.random()*.22,.7,k.l)}
function brain(k,dt){k.ai+=dt;k.laneT-=dt;if(k.laneT<=0){k.laneT=2+Math.random()*3;k.lane=(Math.random()*2-1)*8.5}
 const sp=Math.max(8,k.v||0),look=11+sp*.36,p=TRACK.at(k.s+look),apex=cl(p.k*170,-1,1)*5;let o=cl(k.lane*.6+apex,-10,10);
 for(const h of HAZ)if(h.w===2||h.w===k.l){let ds=h.sv===undefined?(h.q=TRACK.near(h.x,h.z),h.sv=h.q.s):h.sv;ds-=k.s;ds-=Math.round(ds/LEN)*LEN;if(ds>0&&ds<38&&Math.abs(o-h.q.d)<3.8)o=h.q.d+(h.q.d>0?-4.6:4.6)}
 for(const b of BETES){let ds=b.s-k.s;ds-=Math.round(ds/LEN)*LEN;if(ds>0&&ds<44&&Math.abs(o-b.d)<3.4)o=b.d+(b.d>0?-4.8:4.8)}
 let t=TRACK.at(k.s+look,o),cut=0;if((k.strip||(k.l||k.surf)&&k.ga>.2||passe(k,0)&&(k.ai+k.lap*3.7)%9<5)&&(k.strip||(k.s>cutA.s-30&&k.s<cutA.s+(CIR.entree||9)))){const u=((k.x-cutA.x)*CUX+(k.z-cutA.z)*CUZ);t=u<CTL-12?{x:cutA.x+CUX*(k.strip?u+24:Math.max(9,CIR.entree?u+22:9)),z:cutA.z+CUZ*(k.strip?u+24:Math.max(9,CIR.entree?u+22:9))}:TRACK.at(cutB.s+18);cut=!k.strip}
 let e=Math.atan2(t.x-k.x,t.z-k.z)-k.h;e=Math.atan2(Math.sin(e),Math.cos(e));let st=cl(-e*2.6,-1,1);if(k.bl>0||k.wetT>0)st+=Math.sin(k.ai*5)*.35;
 let th=1;const c=Math.abs(TRACK.at(k.s+sp*.5).k);if(sp>30&&Math.abs(e)>.75)th=.1;if(cut&&sp>29)th=-1;
 if(sp<9&&k.sp<=0&&k.stone<=0&&raceT>3){k.stk=(k.stk||0)+dt;if(k.stk>1.3){const c=TRACK.at(k.s);k.h=c.h;k.x=L(k.x,c.x,.5);k.z=L(k.z,c.z,.5);k.stk=0}}else k.stk=0;
 // laisser passer le tram
 if(!k.l){const dz=TRAMZ-k.z,go=Math.cos(k.h)*Math.sign(dz)>.4;if(go&&Math.abs(dz)<30&&Math.abs(dz)>5){const a=Math.abs(dz)/sp,x=tram.position.x+tramV*a;if(Math.abs(x-k.x)<TRL+9)th=sp>8?-1:0}}
{const a=consigne(k,sp);if(a!==null)th=a}
 if(k.it&&k.itT<=0&&Math.random()<dt*.45){if(k.it!=='piment'||c<.01)useItem(k)}
 if(k.pw>=1&&Math.random()<dt*.35&&raceT>8){const a=ahead(k);const id=k.def.id,bh=K.some(o=>o!==k&&o.l===k.l&&k.prog-o.prog>3&&k.prog-o.prog<45);if(id==='merlot'?bh:!a?false:a.l===k.l&&a.prog-k.prog<(id==='bixente'?75:id==='festayre'||id==='stella'?95:35))power(k)}
 const da=(k.s-cutA.s+LEN*1.5)%LEN-LEN/2;if(!k.l&&k.ga>.8&&raceT>6&&(CIR.lim?!k.surf&&da>-95&&da<-14&&!passe(k,0):inBasin(k.x,k.z))&&Math.random()<dt*(da>-120&&da<0?CIR.entree?.9:.5:.12)*(lvl+.6))flip(k);
 if(!me.fin){const g=k.prog-me.prog;k.rb=L(k.rb||1,cl(1-g*.00085,.9,1.09),dt*2)}
 return{st,th,dr:k.v>26&&Math.abs(st)>.8&&(k.i+Math.floor(k.ai/2))%3>0}}
// --- Tram : passe toutes les quinze secondes environ, dans la ville seulement
let tramT=6,tramV=0;tram.position.set(3000,0,TRAMZ);
function tramStep(dt){if(CIRC!=='bordeaux')return;if(!tramV){tramT-=dt;if(tramT<=0){tramV=(Math.random()<.5?-1:1)*46;tram.position.x=-Math.sign(tramV)*430;if(mode==='race'&&!me.l&&Math.abs(me.z-TRAMZ)<90)AU.fx('bell')}}else{tram.position.x+=tramV*dt;if(Math.abs(tram.position.x)>440){tramV=0;tramT=7+Math.random()*6;tram.position.x=3000}}xl.emissiveIntensity=tramV&&Math.abs(tram.position.x)<430&&time%.8<.4?9:0}
// --- Entrées
const key={},touch={st:0,id:null,x0:0,dr:0,gas:0,br:0,lat:0,rel:-9,auto:store.get('gaz',0)};
const isT=matchMedia('(pointer:coarse)').matches;const setT=v=>document.body.classList.toggle('touch',v);setT(isT);
addEventListener('pointerdown',()=>{if(intro>0&&intro<INTRO-.4)endIntro()});addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey)return;const c=e.code;if(intro>0){e.preventDefault();if(intro<INTRO-.4)endIntro();key[c]=1;return}if(mode==='race'&&/^(Arrow|Space)/.test(c))e.preventDefault();if(e.repeat)return;key[c]=1;
 if(mode==='race'){if(c==='Escape'||c==='KeyP')pause(!paused);if(!paused&&cdn<=0&&!me.fin){if(c==='KeyF')reflet();if(c==='KeyE')useIt();if(c==='KeyR')pouvoir()}if(!paused&&/^(ArrowUp|KeyW|KeyZ|Space)$/.test(c))depart()}if(c==='KeyM')snd()});
addEventListener('keyup',e=>{key[e.code]=0});addEventListener('blur',()=>{for(const k in key)key[k]=0;lacher();if(mode==='race'&&!me.fin)pause(true)});document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='race'&&!me.fin)pause(true)});
const libre=()=>me.sp<=0&&me.stone<=0,useIt=()=>agir(()=>{if(me.it)geste(me,'lancer',.55);useItem(me)},()=>me.itT<=0&&libre()),reflet=()=>agir(()=>flip(me),()=>libre()&&me.y<=1.5),pouvoir=()=>agir(()=>{if(me.pw>=1)geste(me,'deux',.8);power(me)},()=>libre()&&(me.pw>=1||me.pw<.97));
$('c').addEventListener('pointerdown',e=>{if(mode!=='race'||e.pointerType==='mouse')return;setT(true);if(touch.id!==null)return;touch.id=e.pointerId;touch.x0=e.clientX;touch.st=0;try{$('c').setPointerCapture(e.pointerId)}catch(_){}});
$('c').addEventListener('pointermove',e=>{if(e.pointerId!==touch.id)return;let d=e.clientX-touch.x0;if(Math.abs(d)>62)touch.x0=e.clientX-Math.sign(d)*62;touch.st=cl(d/54,-1,1)});
for(const n of['pointerup','pointercancel'])$('c').addEventListener(n,e=>{if(e.pointerId===touch.id){touch.id=null;touch.st=0}});
const press=(id,f)=>$(id).addEventListener('pointerdown',e=>{e.preventDefault();if(mode==='race'&&!paused&&cdn<=0&&!me.fin)f(e)});press('bF',()=>reflet());press('bI',()=>useIt());press('bP',()=>pouvoir());
// Pédales : un même pouce peut glisser de l'une à l'autre. Déraper garde les gaz ; toucher un autre bouton aussi, un court instant.
const PED={bG:'gas',bB:'br',bD:'dr'},PTR=new Map(),pedales=()=>{const g=touch.gas||touch.dr;touch.gas=touch.br=touch.dr=0;for(const v of PTR.values())touch[PED[v]]=1;if(g&&!touch.gas&&!touch.dr)touch.rel=time;for(const i in PED)$(i).classList.toggle('on',!!touch[PED[i]])},lacher=()=>{PTR.clear();pedales();touch.lat=0;touch.rel=-9};
for(const i in PED){const b=$(i);b.addEventListener('pointerdown',e=>{e.preventDefault();if(mode!=='race'||paused||me.fin)return;b.setPointerCapture(e.pointerId);PTR.set(e.pointerId,i);pedales();if(i!=='bB')depart()});
 b.addEventListener('pointermove',e=>{if(!PTR.has(e.pointerId))return;let q=null,m=1.12;for(const j in PED){const r=$(j).getBoundingClientRect();if(!r.width)continue;const d=Math.hypot(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2)/(r.width/2);if(d<m){m=d;q=j}}if(q&&q!==PTR.get(e.pointerId)){PTR.set(e.pointerId,q);pedales()}});
 for(const n of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(n,e=>{if(PTR.delete(e.pointerId))pedales()})}
for(const i of['bF','bI','bP'])$(i).addEventListener('pointerdown',()=>{if(touch.gas||touch.dr||time-touch.rel<.45)touch.lat=time+.55});
addEventListener('contextmenu',e=>e.preventDefault());
function input(){const l=key.ArrowLeft||key.KeyA,r=key.ArrowRight||key.KeyD,T=document.body.classList.contains('touch'),st=(r?1:0)-(l?1:0);{const q=input.s||0,v=st===0?30:st*q<0?44:24;input.s=L(q,st,1-Math.exp(-v*(input.dt??.0167)))}return{st:touch.id!==null?touch.st:Math.abs(input.s)<.02?0:input.s,th:key.ArrowDown||key.KeyS||touch.br?-1:key.ArrowUp||key.KeyW||touch.gas||touch.dr||touch.lat>time||T&&touch.auto?1:0,dr:key.Space||key.ShiftLeft||key.ShiftRight||touch.dr}}
// --- Pas de simulation
function step(dt){time+=dt;tramStep(dt);
 if(mode==='race'){if(intro>0){intro-=dt;if(intro<=0)endIntro()}else if(cdn>0){const a=Math.ceil(cdn);cdn-=dt;if(cdn<=0){msg('Allez !',.9);tip(CIR.astuce);AU.fx('go');lancer()}else if(Math.ceil(cdn)!==a||!step.c){step.c=1;if(cdn<=3){msg(Math.ceil(cdn),.8);AU.fx('count');sec(.06);if(Math.ceil(cdn)===3&&!store.get('dep',0))tip((document.body.classList.contains('touch')&&touch.auto?'Touche Déraper':'Accélère')+' juste avant le signal pour un départ canon')}}}
  else{raceT+=dt;cycT+=dt;let c=CYCLE[cycI];if(cycT>=c.t){cycT=0;cycI=(cycI+1)%CYCLE.length;c=CYCLE[cycI];if(!me.fin)tip(c.d)}
   env.wet+=cl(c.wet-env.wet,-dt*.45,dt*.45);env.fog+=cl(c.fog-env.fog,-dt*.6,dt*.6);env.vent+=cl(c.vent-env.vent,-dt*.5,dt*.5);if(CIR.lim)souffle(dt);
   input.dt=dt;const P=input();for(const k of K)drive(k,k===me&&!auto&&!k.fin?P:brain(k,dt),dt);
   for(let i=0;i<K.length;i++)for(let j=i+1;j<K.length;j++){const a=K[i],b=K[j];if(a.l!==b.l||Math.abs(a.y-b.y)>2)continue;if(audessus(a)||audessus(b))continue;const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz)||.01;if(d<HIT){const nx=dx/d,nz=dz/d,m=a.def.mass+b.def.mass,o=HIT-d,A=b.def.mass/m,B=a.def.mass/m;a.x-=nx*o*A;a.z-=nz*o*A;b.x+=nx*o*B;b.z+=nz*o*B;const v=(b.vx-a.vx)*nx+(b.vz-a.vz)*nz;if(v<0){a.vx+=nx*v*A*1.5;a.vz+=nz*v*A*1.5;b.vx-=nx*v*B*1.5;b.vz-=nz*v*B*1.5;if(v<-2.5){const w=-v*1.5;choc(a,-nx,-nz,w*A*2,'kart');choc(b,nx,nz,w*B*2,'kart')}if(a===me)b.nm=-1;else if(b===me)a.nm=-1}
     if(a.def.id==='pack'&&a.pwOn>0)hit(b,a,.9,nx,nz);if(b.def.id==='pack'&&b.pwOn>0)hit(a,b,.9,-nx,-nz)}}
   for(const s of SHOTS){s.t-=dt;if(s.kind==='etoile'){etoile(s,dt);continue}s.s+=(s.v||88*LEVELS[lvl].v)*dt;if(!s.kind){const t=ahead({prog:s.by.prog});if(t&&t.l===s.l){let ds=t.s-s.s;ds-=Math.round(ds/LEN)*LEN;if(ds>-3&&ds<70)s.d+=cl(t.d-s.d,-22*dt,22*dt)}}
    else if(s.kind==='pel'){s.d+=s.vd*dt;if(Math.abs(s.d)>HALF){s.d=Math.sign(s.d)*HALF;s.vd*=-1;const p=TRACK.at(s.s,s.d);for(let i=0;i<5;i++)puff(p.x,1.3,p.z,(Math.random()-.5)*9,4,(Math.random()-.5)*9,'wood',.3,.4,s.l);if(s.l===me.l&&(p.x-me.x)**2+(p.z-me.z)**2<1600)AU.fx('pop')}}
    else if(s.kind==='vache'){s.w+=dt*13;let b=null,bd=1e9;for(const k of K)if(!s.h.has(k)&&k.l===s.l&&!k.fin){let ds=k.s-s.s;ds-=Math.round(ds/LEN)*LEN;if(ds>-2&&ds<bd&&ds<60){bd=ds;b=k}}s.d+=cl((b?b.d:0)-s.d,-11*dt,11*dt)}else s.w=(s.w||0)+dt*s.v/(1.2*QS);
    const p=TRACK.at(s.s,s.d),E=s.e;E.position.set(p.x,(s.kind==='pel'?1.3+Math.abs(Math.sin(s.t*7))*.8:s.kind==='vache'?Math.abs(Math.sin(s.w))*.55:s.kind?1.22:1.4)*QS+sol(p.x,p.z),p.z);E.rotation.order='YXZ';E.rotation.y=p.h;if(s.kind==='vache')E.rotation.x=Math.sin(s.w)*.16;if(s.kind==='fut'){E.rotation.set(s.w,p.h,PI/2)}if(s.kind==='pel')E.rotation.x=s.t*20;
    const R=s.kind==='vache'?9.5:s.kind==='fut'?5.4:6.5;for(const k of K)if(!s.h?.has(k)&&(s.h||k!==s.by)&&k.l===s.l&&s.t>0&&(k.x-p.x)**2+(k.z-p.z)**2<R&&k.y<3&&!audessus(k)){s.nm=-1;hit(k,s.by,s.kind==='vache'?1.1:s.kind==='fut'?.75:s.kind==='pel'?.6:.45,(s.kind==='fut'?-1:1)*Math.sin(p.h),(s.kind==='fut'?-1:1)*Math.cos(p.h));if(s.h){s.h.add(k);if(--s.n<=0)s.t=0;if(s.kind==='fut')s.t=Math.min(s.t,.1)}else s.t=0}
    if(Math.random()<dt*30)s.kind==='vache'||s.kind==='fut'?puff(p.x,.5,p.z,(Math.random()-.5)*5,2,(Math.random()-.5)*5,inBasin(p.x,p.z)&&env.wet>.4?'spray':'dust',.8,.6,s.l,2):puff(p.x,1.4,p.z,0,1,0,'star',.4,.35,s.l,0);if(s.t<=0){if(s.kind)for(let i=0;i<8;i++)puff(p.x,1.2,p.z,(Math.random()-.5)*10,5,(Math.random()-.5)*10,s.kind==='fut'?'wood':'dust',.5,.6,s.l);scene.remove(s.e)}}SHOTS=SHOTS.filter(s=>s.t>0);

   [...K].sort((a,b)=>(a.fin||1e9)-(b.fin||1e9)||b.prog-a.prog).forEach((k,i)=>k.rank=i+1);
   figures(dt);tampon(dt);
   if(endT>0){endT-=dt;if(endT<=0)finish()}}}
 for(const b of BOX){b.t-=dt;b.e.visible=b.t<=0;b.e.rotation.y=time*1.3+b.x;b.e.position.y=b.y+1.6+Math.sin(time*2.4+b.z)*.25}
 for(const s of mist){s.position.x+=s.userData.v*dt;if(s.position.x>BASIN.x)s.position.x=-BASIN.x;s.material.opacity=env.fog*.2;s.visible=env.fog>.02}
 if(CIR.lim)vivre(dt);parts(dt)}
// --- Pose des modèles
function pose(k,dt){const m=k.m,g=m.g;g.position.set(k.x,k.g+k.y+(k.flo||0),k.z);if(CIR.lim){const vol0=k.y>.25,a=1-Math.exp(-(vol0?5:16)*dt);if(mode!=='race'){const e=1.4,f=fwd(k),A0=(sol(k.x+e,k.z)-sol(k.x-e,k.z))/(2*e),B0=(sol(k.x,k.z+e)-sol(k.x,k.z-e))/(2*e);k.sf=A0*f.x+B0*f.z;k.sr=A0*-f.z+B0*f.x}k.px_=L(k.px_,vol0?-Math.atan2(k.vy,Math.max(18,k.v||0))*.65:-Math.atan(k.sf),a);k.rz_=L(k.rz_,vol0?0:-Math.atan(k.sr),a);g.rotation.order='YXZ';g.rotation.x=k.px_;g.rotation.z=k.rz_}g.rotation.y=k.h;const sl=k.dr?k.dr*.34:0;const S=k.S,v=Math.max(0,k.v||0),q=Math.min(1,v/50),tou=k.y<.05?1:0,sec0=(1-wetAt(k)*.6)*tou;
 // suspension : tangage et roulis viennent des accélérations mesurées, les pavés ajoutent leur bruit
 rs(S,6,bruit(time*31+k.i*9,k.i)*.028*q*sec0+(tou?0:.10),210,15,dt);rs(S,7,-Math.tanh((k.ax||0)/42)*.10+bruit(time*23,k.i+4)*.007*q*sec0-(tou?0:cl(k.vy*.016,-.24,.26)),150,13,dt);rs(S,8,-Math.tanh((k.ay||0)/60)*.085+bruit(time*19,k.i+8)*.007*q*sec0,150,12,dt);rs(S,9,-sl,120,14,dt);S[12]=cl(S[12],-.30,.6);S[14]=cl(S[14],-.4,.4);S[16]=cl(S[16],-.4,.4);
 const f=k.ft<1?Math.sin(k.ft*PI):0,tu=k.trk?cl(k.trT/k.trk,0,1):0,tr=tu*tu*(3-2*tu)*TAU,sens=k.sens||1;
 m.body.rotation.set(S[14]+(k.trY==='Salto'?-tr:0),S[18]+(k.sp>0?k.sp*12*sens:0)+(k.trY==='Vrille'?tr:0),S[16]+(k.ft<1?(1-k.ft)*TAU:0)+(k.trY==='Tonneau'?tr*sens:0)+(k.ton>0?(1-k.ton)*TAU*sens:0));m.body.position.y=f*2.6+S[12]+Math.sin(time*31+k.i)*.012*(v>3?1:.4)+(k.jy||0)/KS+(k.trY==='Salto'||k.trY==='Tonneau'?Math.sin(tu*PI)*.8:0)+(k.ton>0?Math.sin(k.ton*PI)*1.2:0);
 face(k,dt,time);anime(k,dt);const st=k.def.id==='maite'&&k.pwOn>0;const z=mode==='race'?KS:1.12;if(g.scale.x!==z)g.scale.setScalar(z);g.scale.y=L(g.scale.y,st?z*1.9:z,.12);
 k.wr=(k.wr||0)+(k.v||0)*dt/(.65*QS);m.wh.forEach(([p,w],i)=>{if(i<2)p.rotation.y=-(k.st||0)*.42;w.rotation.x=k.wr;p.position.y=p.userData.r-cl(S[12]-p.position.z*S[14]+p.position.x*S[16],-.20,.24)});if(m.aile){const w=k.plan?1:0;k.av=L(k.av||0,w,1-Math.exp(-(w?7:4.5)*dt));m.aile.visible=k.av>.03;if(m.aile.visible){const u=k.av,p=Math.sin(time*7+k.i)*.02;m.aile.scale.set(.25+.75*u,.45+.55*u,.35+.65*u);m.aile.rotation.set(-(1-u)*1.25-cl(k.vy*.012,-.12,.12)+p,0,-(k.st||0)*-.20+Math.sin(time*2.1)*.03)}m.body.rotation.z+=k.av*(k.st||0)*.16;const M_=m.body.userData.manche;if(M_){const v=cl((k.v||0)/45,0,1);M_.rotation.set(-(1-v)*1.15+Math.sin(time*(6+v*9))*.07,Math.sin(time*(4.3+v*7))*.12+(k.st||0)*.35,0)}}if(m.wave){const w=k.def.id==='oihana'&&k.pwOn>0?1:0;k.wv=L(k.wv||0,w,.10);m.wave.visible=k.wv>.02;m.wave.scale.set(.6+.4*k.wv,k.wv*(1+.05*Math.sin(time*9)),.7+.3*k.wv);m.body.position.y+=k.wv*1.12;m.body.rotation.x-=k.wv*.10}m.ber.visible=k.bl>0;m.sheep.visible=k.shield>0;if(k.shield>0){const a=time*3;m.sheep.position.set(Math.sin(a)*3.7,.2+Math.abs(Math.sin(time*7))*.7,Math.cos(a)*3.7);m.sheep.rotation.y=a+PI/2}m.sh.position.y=.14-k.y/KS;m.sh.visible=k.y<6;if(m.planche){const u=k.surf?1:0;k.su=L(k.su||0,u,1-Math.exp(-14*dt));m.planche.visible=k.su>.05;m.planche.scale.setScalar(.4+.6*k.su);m.planche.rotation.z=Math.sin(time*5+k.i)*.03-(k.st||0)*.10;m.body.position.y+=k.su*.30}}
// --- Caméra
const cp=new V3(0,20,120),ct=new V3(),cu=new V3();let ch=0,fov=60;
let focus=20,dofW=0;
// dt : temps du jeu (ralenti compris), raw : temps réel pour les secousses
function camera(dt,raw=dt){CAM.ab=Math.max(0,CAM.ab-raw*1.9);let fv=60;dofW=0;const por=cam.aspect<1;if(mode==='menu'){const p=ALL[sel],gy=sol(p.x,p.z),wide=innerWidth>720,sh=innerHeight<500;const t=time*.09,q=new V3(p.x+Math.sin(t)*1.6+(wide?-2:0),5+gy,p.z+(por?17:10.4));cp.lerp(q,1-Math.exp(-4*dt));ct.lerp(new V3(p.x+(wide?-2.9:0),gy+(wide?MY[p.def.id]:por?MY[p.def.id]-5.3:.1),p.z),1-Math.exp(-5*dt));cam.up.set(0,1,0);cam.position.copy(cp);cam.lookAt(ct);fv=por?64:46;dofW=.6;focus=cp.distanceTo(new V3(p.x,gy+MY[p.def.id]+.4,p.z))-.9}
 else if(intro>0){const t=INTRO-intro,e=x=>x*x*(3-2*x);cam.up.set(0,1,0);let p,q;
  if(t<5.4)[p,q,fv,focus,dofW]=FILM(t,por,e);
  else{const u=(t-5.4)/3,b=K.reduce((a,k)=>[a[0]+k.x/K.length,a[1]+k.z/K.length],[0,0]);const a=L(.55,-.5,e(u)),h=me.h;const f=[Math.sin(h+a),Math.cos(h+a)];const hy=HY[me.def.id]*KS/1.12;p=[me.x+f[0]*L(6.4,4.0,u),me.g+L(.9,hy*.92,u),me.z+f[1]*L(6.4,4.0,u)];q=[me.x,me.g+L(hy*.72,hy*.9,u),me.z];fv=por?60:40;focus=L(6,3.6,u);dofW=1}
  cam.position.set(...p);cam.lookAt(...q);fov=fv;view=0;$('cine').dataset.s=t<3?1:t<5.4?2:3}
 else{const k=me;if(k.fin){const a=time*.5;cp.lerp(new V3(k.x+Math.sin(a)*7,k.g+3.2,k.z+Math.cos(a)*7),1-Math.exp(-3*dt));ct.set(k.x,k.g+1.4,k.z);if(CIR.lim)cp.y=Math.max(cp.y,sol(cp.x,cp.z)+1);cam.up.set(0,1,0);cam.position.copy(cp);cam.lookAt(ct);dofW=.8;focus=cp.distanceTo(ct)}
  else{const v=Math.max(0,k.v||0),q=cl(v/60,0,1.15),q2=q*q,C=CAM.S,bo=k.bo>0?1:0,R0=reduced?0:1;let e=k.h-k.dr*.12-ch;e=Math.atan2(Math.sin(e),Math.cos(e));ch+=e*(1-Math.exp(-(k.dr?4.6:6.5+q*1.5)*dt));fl.t+=raw;
   // recul à l'accélération, plongée au freinage, décalage vers l'extérieur en dérapage
   rs(C,0,q2*1.05+cl((k.ax||0)*.022,-.9,.8)+bo*.55,46,11,dt);rs(C,1,R0*(-(k.dr||0)*.85-(k.st||0)*.35*q),30,10,dt);rs(C,2,-q2*.38+(k.y>.4?.35:0),40,11,dt);rs(C,3,R0*-((k.dr||0)*.030+(k.st||0)*.020*q),44,11,dt);for(const i of[5,6,7])rs(C,i,0,230,17,dt);rs(C,8,0,95,14,dt);
   const D=(por?9.2:7.9)+C[0],H=(por?4.75:3.9)+C[4],sx=Math.sin(ch),cz=Math.cos(ch),T=.62,u=cl(fl.t/T,0,1),dip=u<1?Math.sin(u*PI):0;
   // secousse : bruit continu, au carré du trauma, plus le grain de la route et le souffle de la vitesse
   CAM.tr=Math.max(0,CAM.tr-raw*1.35);const tw=(CAM.w=(CAM.w||0)+raw),am=R0*(CAM.tr*CAM.tr*.62),fin=R0*(k.y<.05?q2*(.010+.012*(1-wetAt(k)))+(k.rub?.022*q:0)+bo*.014:0),A0=am+fin,sX=bruit(tw*27,1)*A0,sY=bruit(tw*31,5)*A0,sR=bruit(tw*23,9)*(am*.075+fin*.05);
   cam.position.set(k.x-sx*D-cz*(C[2]+sX)+C[10]*.12,Math.max(.8,k.y*.6+H-dip*2+sY+C[12]*.10),k.z-cz*D+sx*(C[2]+sX)+C[14]*.12);const la=7+q*2.2,li=-C[2]*.75;let ly=0;
   // relief : la caméra suit la hauteur du kart en douceur, regarde où mène la pente et ne passe jamais sous le sable
   if(CIR.lim){const Y=k.g+k.y*.6;if(CAM.g===null)CAM.g=Y,CAM.lg=k.g;CAM.g=L(CAM.g,Y,1-Math.exp(-11*dt));CAM.lg=L(CAM.lg,L(k.g+k.y*.9,sol(k.x+sx*15,k.z+cz*15),.45),1-Math.exp(-9*dt));cam.position.y+=CAM.g-k.y*.6;const m=sol(cam.position.x,cam.position.z)+3.1;if(cam.position.y<m)cam.position.y=m;ly=CAM.lg-k.y*.7}
   ct.set(k.x+sx*la-cz*li,ly+k.y*.7+1.45-dip*.8+C[12]*.05+sY*.4,k.z+cz*la+sx*li);
   // roulis : on passe sous la surface, puis l'autre monde se remet à l'endroit
   const ez=u*u*(3-2*u),ro=u<1?(ez<.5?ez*PI:ez*PI-PI):0;cam.up.set(0,1,0);cam.lookAt(ct);cam.rotateZ(ro+C[6]+sR);view=u<.5&&fl.t<9?1-fl.d:k.l;$('splash').style.opacity=u<1?Math.pow(dip,5)*.85:0;
   // champ de vision : s'ouvre avec la vitesse, prend un coup à chaque poussée
   fv=(por?76:63)+(reduced?.4:1)*Math.pow(cl((v-20)/42,0,1.15),1.4)*14;fov=L(fov,fv,1-Math.exp(-5*dt));const F=cl(fov+C[16],40,por?98:90);if(Math.abs(cam.fov-F)>.02){cam.fov=F;cam.updateProjectionMatrix()}cam.updateMatrixWorld();return}}
 fov=L(fov,fv,1-Math.exp(-5*dt));if(Math.abs(cam.fov-fov)>.02){cam.fov=fov;cam.updateProjectionMatrix()}cam.updateMatrixWorld()}
let view=0;
function layer(w,mir){applyWorld(w);for(const k of K)k.m.setLod(!mir&&(k===me||mode!=='race'||intro>0||(k.x-cam.position.x)**2+(k.z-cam.position.z)**2<200)?0:1);pM.uniforms.w.value=w;for(const k of K)k.m.g.visible=k.l===w&&!(!mir&&k!==me&&mode==='race'&&intro<=0&&!me.fin&&(k.x-cam.position.x)**2+(k.z-cam.position.z)**2<12)&&!(k.inv>0&&k.sp<=0&&mode==='race'&&!k.fin&&time*12%2<.7&&k.stone<=0&&!(k.m.os&&k.m.os.rd.on));for(const s of SHOTS)s.e.visible=s.l===w;}
const _d=new V3(),_u=new V3(),BI=new THREE.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);
// Flou de mouvement : on projette chaque point là où il était à l'image précédente ; l'obturateur s'ouvre avec la vitesse
const VP=new THREE.Matrix4(),VP0=new THREE.Matrix4(),IV=new THREE.Matrix4(),KP=[...Array(8)].map(()=>new THREE.Vector4()),FL={m:new THREE.Matrix4(),iv:IV,kp:KP,s:0};let vuT=0,vuV=-1;
function file(){VP.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);const ok=HQ&&!reduced&&mode==='race'&&intro<=0&&!me.fin&&vuV===view&&fl.t>.62&&vuT>0;FL.s=0;if(ok){const v=Math.max(0,me.v||0),ob=.0035+.0085*cl(v/55,0,1.1)**2+(me.bo>0?.004:0)+.004*CAM.tr;FL.s=Math.min(1.2,ob/Math.max(.004,vuT));IV.copy(VP).invert();FL.m.multiplyMatrices(VP0,IV);K.forEach((k,i)=>KP[i].set(k.x,k.g+k.y+.75,k.z,k.l===view?(k.def.id==='maite'?1.95:1.5)*QR:0));KP[0].w=me.l===view?(me.def.id==='maite'?2:1.55)*QR:0}VP0.copy(VP);vuV=view;vuT=0;return FL}
const _s=new V3(),_v=new V3();function draw(){const w=mode==='menu'?0:view,u=waterM.uniforms;if(!sun.shadow.map||!sun2.shadow.map){layer(0);water.visible=false;if(CIR.lim)me.m.g.updateMatrixWorld(true);const ks=new Set();for(const k of K)k.m.g.traverse(o=>ks.add(o));tram.traverse(o=>ks.add(o));for(const k of K)k.m.g.visible=false;tram.visible=false;rnr.setRenderTarget(RT);rnr.render(scene,cam);scene.traverse(o=>{if(!ks.has(o))o.castShadow=false});tram.visible=true;water.visible=true}u.s1.value=sun.shadow.map.texture;u.s2.value=sun2.shadow.map.texture;uT.value=time;pM.uniforms.L.value=w?.5:CIR.nuit?.8:1.5;sun2.target.position.set(me.x,me.g||0,me.z);sun2.position.copy(SUN).multiplyScalar(300).add(sun2.target.position);u.wet.value=env.wet;K.forEach((k,i)=>u.k.value[i].set(k.x,k.z,k.y<.5&&inBasin(k.x,k.z)?env.wet*(k.l===w?1:.55)*cl(.12+(k.v||0)/45+(k.dr?.4:0),0,1.3):0));pM.uniforms.h.value=innerHeight*dprMax*.9;pM.uniforms.cv.value.set((me.vx||0)*.75,0,(me.vz||0)*.75);envoi();
 if(env.wet>.04){ // reflet : l'autre monde, vu en miroir
  cam.getWorldDirection(_d);mcam.position.set(cam.position.x,-cam.position.y,cam.position.z);_u.set(0,1,0).applyQuaternion(cam.quaternion);mcam.up.set(_u.x,-_u.y,_u.z);mcam.lookAt(cam.position.x+_d.x,-cam.position.y-_d.y,cam.position.z+_d.z);mcam.projectionMatrix.copy(cam.projectionMatrix);mcam.projectionMatrixInverse.copy(cam.projectionMatrixInverse);mcam.updateMatrixWorld();
  texMat.copy(BI).multiply(mcam.projectionMatrix).multiply(mcam.matrixWorldInverse.copy(mcam.matrixWorld).invert());layer(1-w,1);
  if(mode==='menu')for(const k of K)k.m.g.visible=k.i>=sel;water.visible=false;const mv=mist.map(s=>s.visible);mist.forEach(s=>s.visible=false);rnr.setRenderTarget(RT);rnr.clear();rnr.render(scene,mcam);water.visible=true;mist.forEach((s,i)=>s.visible=mv[i])}
 layer(w);if(mode==='menu')for(const k of K)k.m.g.visible=k.i>=sel;rnr.setRenderTarget(post.main);rnr.render(scene,cam);
 _v.copy(SUN).multiplyScalar(1000).add(cam.position);cam.getWorldDirection(_d);const f=_d.dot(SUN);_s.copy(_v).project(cam);const on=f>0?cl(1.6-Math.max(Math.abs(_s.x),Math.abs(_s.y)),0,1):0;
 post.run({cam,t:time,exp:PAL[w].exp,th:w||CIR.nuit?1.1:1.9,sun:_s.set(_s.x*.5+.5,_s.y*.5+.5,on*(w?.25:.5)*(1-.6*env.fog)),speed:mode==='race'&&intro<=0&&!me.fin&&!reduced?cl((me.bo>0?.75:0)+((me.v||0)-46)/70,0,1):0,dof:dofW*(HQ?1:.7),focus,wet:mode==='race'&&!me.fin?cl(me.wetT*1.2,0,1):0,ab:mode==='race'&&!reduced&&!me.fin?CAM.ab:0,mb:file()})}
// --- Interface
let mT,tT;function msg(t,d){$('msg').textContent=t;$('msg').classList.add('on');clearTimeout(mT);mT=setTimeout(()=>$('msg').classList.remove('on'),d*1000)}
function tip(t){$('tip').textContent=t;$('tip').classList.add('on');clearTimeout(tT);tT=setTimeout(()=>$('tip').classList.remove('on'),2100)}
const fmt=t=>(t/60|0)+':'+(t%60<10?'0':'')+(t%60).toFixed(2).replace('.',',');
const mx=$('map').getContext('2d'),MPB=(()=>{if(CIRC==='bordeaux')return[.54,120,146];let a=1e9,b=-1e9,c=1e9,d=-1e9;for(const p of TRACK.P){a=Math.min(a,p.x);b=Math.max(b,p.x);c=Math.min(c,p.z);d=Math.max(d,p.z)}const s=204/Math.max(b-a,d-c);return[s,120-(a+b)/2*s,120-(c+d)/2*s]})(),mp=(x,z)=>[MPB[1]+x*MPB[0],MPB[2]+z*MPB[0]];const mapB=document.createElement('canvas');mapB.width=mapB.height=240;{const x=mapB.getContext('2d');x.lineJoin='round';const path=()=>{x.beginPath();TRACK.P.forEach((p,i)=>x[i?'lineTo':'moveTo'](...mp(p.x,p.z)));x.closePath()};x.fillStyle='rgba(15,111,124,.55)';if(CIRC==='bordeaux'){const a=mp(-BASIN.x,0);x.fillRect(a[0],a[1],BASIN.x*1.08,BASIN.z1*.54)}else{const a=mp(0,CIR.mer||-183)[1],b=CIR.mer?a-6:26;if(b>0&&a>0)x.fillRect(6,a-b,228,b);for(const[a0,b0,a1,b1]of CIR.eaux||[]){const u=mp(a0,b0),v=mp(a1,b1),X=Math.max(6,u[0]),Y=Math.max(6,u[1]);x.fillRect(X,Y,Math.min(234,v[0])-X,Math.min(234,v[1])-Y)}if(CIR.lac){const[u,v,U,V]=CIR.lac,q=mp(u,v);x.beginPath();x.ellipse(q[0],q[1],U*MPB[0],V*MPB[0],0,0,TAU);x.fill()}if(CIR.echasses){const q=mp(cutA.x-60*CUX,cutA.z-60*CUZ),e=mp(cutB.x+60*CUX,cutB.z+60*CUZ);x.strokeStyle='rgba(255,233,194,.75)';x.lineWidth=3;x.setLineDash([7,5]);x.beginPath();x.moveTo(...q);x.lineTo(...e);x.stroke();x.setLineDash([])}if(CIR.riv){const q=mp(-CIR.riv,0)[0],e=mp(CIR.riv,0)[0];x.fillRect(q,a,e-q,234-a)}}path();x.strokeStyle='rgba(18,40,50,.8)';x.lineWidth=20;x.stroke();path();x.strokeStyle='#ffe9c2';x.lineWidth=11;x.stroke();const s=mp(TRACK.P[0].x,TRACK.P[0].z);x.fillStyle='#8e1f3c';x.fillRect(s[0]-2,s[1]-8,5,16)}
const last={};const set=(k,v,f)=>{if(last[k]!==v){last[k]=v;f(v)}};
function hud(){const k=me;set('r',k.rank,r=>{pop($('pos'),1.25);$('pos').innerHTML=r+'<small>'+(r===1?'er':'e')+'</small>'});set('l',cl(k.lap,1,LAPS)+fmt(raceT).slice(0,-1),()=>$('lap').innerHTML='Tour '+cl(k.lap,1,LAPS)+'/'+LAPS+'<br>'+fmt(k.fin||raceT));
 const c=CYCLE[cycI];set('c',c.id,()=>{$('cyc').className=c.id;$('cyc').firstElementChild.textContent=c.n});$('cyc').lastElementChild.firstElementChild.style.transform='scaleX('+(1-cycT/c.t)+')';
 const roll=k.itT>0&&k.it,it=roll?Object.keys(ICON)[time*14%4|0]:k.it;set('i',it||'',v=>{$('bI').innerHTML=(v?ICON[v]:'Objet')+'<kbd>E</kbd>'});set('io',!!k.it&&!roll,v=>{$('bI').classList.toggle('ok',v);if(v)tip(ITEMN[k.it])});
 $('bP').style.setProperty('--p',k.pw);$('bP').classList.toggle('ok',k.pw>=1);$('bF').style.setProperty('--p',k.ga);$('bF').classList.toggle('ok',k.l===1||(k.surf||k.ga>=.3&&(CIR.lim||env.wet>.95&&env.fog<.1&&inBasin(k.x,k.z))));
 set('fl',k.l,v=>$('bF').firstChild.textContent=CIR.jauge[v?1:0]);const cg=k.dr?cl(k.ch/2.5,0,1):0;$('bD').style.setProperty('--p',cg);$('bD').style.setProperty('--rc',k.ch>2.5?'#ff5a73':k.ch>1.45?'#ffbe3d':'#7fe3e6');
 {const m=Math.floor(CB.mul),on=CB.pts>0;set('cb',on,v=>$('combo').classList.toggle('on',v));if(on){set('cm',m,v=>{const e=$('combo').firstElementChild;e.textContent='×'+Math.max(1,v);$('combo').style.setProperty('--k',cl((v-1)/7,0,1));pop(e,1.2+.08*v)});set('cp',CB.pts,v=>$('combo').children[1].textContent=nb(v)+' pts');$('combo').lastElementChild.firstElementChild.style.transform='scaleX('+cl(CB.t/CB.T,0,1)+')'}else last.cm=0}
 // vitesse et pédale : doré à l'accélération, rouge au freinage
 {const v=Math.max(0,Math.round(Math.abs(k.v||0)*2.1)),e=$('vit'),p=k.pd||0;set('v',v,()=>{e.firstElementChild.textContent=v;e.lastElementChild.firstElementChild.style.transform='scaleX('+cl(Math.abs(k.v)/k.def.max/LEVELS[lvl].v/1.34,0,1)+')'});set('pe',p<-.1?'fr':p>.1?'ac':'',c=>e.className=c)}
 if(raceT>2.2&&!last.av&&!auto){last.av=1;if((k.v||0)<3)tip(document.body.classList.contains('touch')?'Maintiens Accélérer pour rouler':'Maintiens la flèche du haut pour rouler')}
 $('beret').classList.toggle('on',k.bl>0&&!k.fin);$('stick').lastElementChild.style.transform='translateX('+(touch.st*32)+'px)';
 mx.clearRect(0,0,240,240);mx.drawImage(mapB,0,0);if(tramV){const a=mp(tram.position.x,TRAMZ);if(a[0]>0&&a[0]<240){mx.fillStyle='#fff';mx.fillRect(a[0]-22,a[1]-3,44,6)}}for(const o of[...K.filter(o=>o!==k),k]){const a=mp(o.x,o.z);mx.beginPath();mx.arc(a[0],a[1],o===k?10:8,0,TAU);mx.fillStyle=o.l===k.l?o.def.col:'#12303a';mx.fill();mx.lineWidth=o===k?4:3;mx.strokeStyle=o.l===k.l?'#fff':o.def.col;mx.stroke()}}
const show=o=>{if(o[0]==='menu')ECR.aller('pilote');else ECR.quitter();for(const i of['menu','hud','end','pause','cine'])$(i).hidden=!o.includes(i)};
function lineup(){mode='menu';K=ALL.slice();show(['menu']);env.wet=CIR.eau;env.fog=env.vent=0;view=0;K.forEach((k,i)=>Object.assign(k,{x:CIR.lim?MENU.x+i*7.5:-34+i*7.5,z:CIR.lim?MENU.z:58,y:0,vy:0,h:.42,l:0,v:0,dr:0,st:0,bo:0,sp:0,ft:1,yaw:0,y0:0,pwOn:0,bl:0,shield:0,stone:0,inv:0,plan:0,vx:0,vz:0}));K.forEach(neuf);for(const s of SHOTS)scene.remove(s.e);SHOTS=[];{const a=ALL[sel];cp.set(a.x,a.g+6,a.z+22);ct.set(a.x,a.g+1.5,a.z)}pick(sel)}
function pick(i){sel=i;me=ALL[i];store.set('sel',i);ECR.fiche(i);AU.fx('pop');if(me.ge)geste(me,RD()<.6?'poing':'deux',1.1)}
const lv=()=>$('lvl').innerHTML=LEVELS.map((l,j)=>`<button aria-pressed="${j===lvl}" data-i="${j}">${l.n}</button>`).join('');lv();$('lvl').onclick=e=>{const b=e.target.closest('button');if(b){lvl=+b.dataset.i;store.set('lvl',lvl);lv()}};
const HELP=isT?'Glisse le pouce gauche pour tourner. À droite, Accélérer et Frein : lever le pied ou freiner aide à tourner. Glisse d’Accélérer vers Déraper dans les virages, puis relâche pour le turbo. En l’air, touche Déraper pour une figure. Enchaîne les figures : le combo rapporte tant que tu ne tapes rien.':'Flèche haut ou Z pour accélérer, bas ou S pour freiner puis reculer, gauche et droite pour tourner. Lever le pied ou freiner aide à prendre les virages. Espace maintenu pour déraper, relâche pour le turbo. En l’air, Espace lance une figure. Enchaîne les figures sans rien taper : le combo grimpe. '+CIR.aide+' E : objet. R : pouvoir. Échap : pause.';$('help').textContent=HELP;$('keys').textContent=isT?'Pouce gauche : tourner. À droite : Accélérer, Frein et Déraper. Relâche Déraper pour le turbo ; en l’air, il lance une figure.':HELP;
function start(){AU.init();me=ALL[sel];{const o=ALL.filter(k=>k!==me);for(let i=o.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[o[i],o[j]]=[o[j],o[i]]}K=[me,...o];for(const k of ALL)k.m.g.visible=false}reset();lacher();mode='race';paused=false;cdn=3.4;intro=reduced?0:INTRO;step.c=0;ch=me.h;fl.t=9;view=0;CAM.g=null;for(const k in last)delete last[k];show(intro>0?['cine']:['hud']);document.body.classList.toggle('film',intro>0);{const b=$('cine').querySelector('.b');b.firstChild.textContent=me.def.full;b.lastChild.textContent=me.def.pow}if(intro>0&&CIRC==='bordeaux'){tramV=46;tram.position.x=-190}$('msg').classList.remove('on');document.activeElement&&document.activeElement.blur()}
function finish(){$('end').querySelector('h2').textContent=['','Victoire !','Deuxième place','Troisième place','Quatrième place','Cinquième place','Sixième place','Septième place','Huitième place'][me.rank];$('end').querySelector('ol').innerHTML=[...K].sort((a,b)=>a.rank-b.rank).map(k=>`<li class="${k===me?'me':''}"><span>${k.rank}</span><span>${k.def.full}</span><span>${k.fin?fmt(k.fin):'en piste'}</span></li>`).join('');
 const BEST=cleTour(CIRC,lvl),o=store.get(BEST,null),nw=!o||me.best<o;if(nw)store.set(BEST,me.best);$('end').querySelector('p').textContent=`Meilleur tour en ${LEVELS[lvl].n} : ${fmt(me.best)}`+(nw?' (record battu)':` (record : ${fmt(o)})`);{const b=store.get('style',0);if(CB.tot>b)store.set('style',CB.tot);$('end').querySelector('p').textContent+=`\nStyle : ${nb(CB.tot)}`+(CB.tot>b&&CB.tot?' (record battu)':b?` (record : ${nb(b)})`:'')}show(['end']);}
const INTRO=8.4,reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;function endIntro(){intro=0;fov=63;ch=me.h;cp.set(0,9,0);document.body.classList.remove('film');show(['hud'])}
function pause(p){if(mode!=='race'||me.fin||intro>0)return;paused=p;if(p)lacher();show(p?['hud','pause']:['hud'])}
function snd(){AU.set(!AU.on);$('bSnd').querySelector('.w').setAttribute('d',AU.on?'M17 9q2 3 0 6':'M17 9l5 6M22 9l-5 6')}
$('start').onclick=start;$('again').onclick=start;$('back').onclick=lineup;$('autre').onclick=()=>{lineup();ECR.aller('course')};$('quit').onclick=()=>{paused=false;lineup()};$('resume').onclick=()=>pause(false);$('bPause').onclick=()=>pause(!paused);$('bSnd').onclick=()=>{snd();$('bSnd').blur()};
let lt=0,slow=0,nF=0;function frame(t){requestAnimationFrame(frame);if(MK.hold||ECR.ecran==='course'){lt=t;return}const raw=Math.min(.1,(t-lt)/1000||.016);lt=t;tick(raw);
 // si l'appareil peine, on baisse la définition
 if(mode==='race'&&!paused){nF++;slow+=raw;if(nF===90){if(slow/90>.026&&dprMax>.6){PQ=Math.max(.4,PQ*.75);dprMax=Math.max(.6,dprMax*.8);rtK=Math.max(.36,rtK*.85);size()}nF=0;slow=0}}}
function tick(raw,render=true){let g=raw;if(!paused){g=raw*(mode==='race'&&intro<=0?tempo(raw):1);const n=Math.max(1,Math.ceil(g/.0168)),d=g/n;for(let i=0;i<n;i++){const st=mode==='race'&&cdn<=0&&me&&!me.fin&&!auto?(input.dt=0,input().st):0;if(mode==='race')me.st=st;step(d)}for(const k of K)pose(k,g)}
 if(mode==='menu'&&HDq.length&&time>.3)ALL.find(k=>k.def.id===HDq[0]).m.upgrade(HDq.shift());if(!paused)camera(g,raw);vuT+=raw;if(render)draw();if(mode==='race'&&intro<=0)hud();ecoute(raw)}
// Ce que le son doit savoir de la course, une fois par image
const OR={riv:[{p:0,v:0,pan:0,dop:1},{p:0,v:0,pan:0,dop:1}]};
function ecoute(raw){const k=me,o=OR,race=mode==='race'&&intro<=0;if(!AU.ctx)return;o.run=race&&!paused&&!k.fin;o.pause=race&&paused;o.fin=race&&!!k.fin;o.cdn=cdn>0;o.v=Math.abs(k.v||0);const P=race&&!paused&&!auto?(input.dt=0,input()):null;o.load=P?(P.th>0?1:.15):.8;if(k.sp>0)o.load=0;o.slip=o.cdn?0:k.dr?Math.max(7,k.slip):Math.max(k.slip,!o.fin&&k.pd<-.3&&k.v>9?-k.pd*(4+k.v*.12):0);o.wet=wetAt(k);o.sable=CIR.lim>0&&(!CIR.dur||!!k.strip)&&!CIR.vol;o.surf=k.surf;o.rafale=CIR.lim?env.vent*(.75+.25*Math.sin(time*1.9)):0;o.under=k.l===1;o.air=k.y>.15||!!(CIR.vol&&k.strip);o.rub=k.rub&&o.v>8;o.bo=k.bo>0;o.asp=k.asp||0;o.mul=CB.mul;o.last=race&&k.lap===LAPS&&!k.fin;
 let a=null,b=null,da=1600,db=1600;if(o.run)for(const q of K)if(q!==k&&q.l===k.l){const d=(q.x-k.x)**2+(q.z-k.z)**2;if(d<da){b=a;db=da;a=q;da=d}else if(d<db){b=q;db=d}}
 for(let i=0;i<2;i++){const q=i?b:a,e=o.riv[i];if(!q){e.p=0;continue}const d=Math.sqrt(i?db:da)||1,vr=((q.vx-k.vx)*(q.x-k.x)+(q.vz-k.vz)*(q.z-k.z))/d;e.p=(1-d/40)**2;e.v=Math.max(0,q.v||0);e.pan=panDe(q.x,q.z);e.dop=cl(1-vr/190,.82,1.2)*(1+(q.i-3)*.02)}
 o.tram=!k.l&&tramV?cl(1-Math.hypot(tram.position.x-k.x,TRAMZ-k.z)/110,0,1)**1.5:0;
 // tension : vitesse, rival proche, place, combo, dernier tour
 o.int=cl(.10+.34*cl(o.v/50,0,1)+.16*(a?1-Math.sqrt(da)/40:0)+(k.rank===1?.10:k.rank<4?.06:0)+.05*Math.min(6,CB.mul)+(o.last?.16:0)+(o.bo?.12:0),0,1);AU.frame(o,raw)}
const MK=window.MK={hold:false,tick,get K(){return K},ALL,hdDone,HDq,env,get me(){return me},get raceT(){return raceT},set auto(v){auto=v},CB,CAM,TPS,sol,figure,chute,choc,start,pick,flip,power,useItem,back};
{const f=()=>{$('bA').textContent='Gaz : '+(touch.auto?'automatiques':'manuels');document.body.classList.toggle('agaz',!!touch.auto)};f();$('bA').onclick=()=>{touch.auto=touch.auto?0:1;store.set('gaz',touch.auto);f()}}
$('bQ').textContent='Image : '+(HQ?'cinéma':'fluide');$('bQ').onclick=()=>{store.set('hq',HQ?0:1);ECR.reprendre();location.reload()};
sel=ECR.sel;lineup();hdNext();requestAnimationFrame(frame);
