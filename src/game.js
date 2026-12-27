// Boucle de jeu, conduite, adversaires, objets, interface.
const $=i=>document.getElementById(i);
let rnr;try{rnr=new THREE.WebGLRenderer({canvas:$('c'),antialias:false,powerPreference:'high-performance'})}catch(e){$('start').textContent='WebGL indisponible';throw e}
rnr.toneMapping=THREE.NoToneMapping;rnr.shadowMap.enabled=true;rnr.shadowMap.type=THREE.PCFSoftShadowMap;bakeEnv(rnr);scene.traverse(o=>{for(const m of[].concat(o.material||[]))if(m.isMeshStandardMaterial)envMs.add(m)});toy.userData.ei=1.35;riverM.userData.ei=1;const post=new Post(rnr);
const cam=new THREE.PerspectiveCamera(60,1,.7,4200),mcam=new THREE.PerspectiveCamera();
const store={get(k,d){try{return JSON.parse(localStorage.getItem('mk_'+k))??d}catch(e){return d}},set(k,v){try{localStorage.setItem('mk_'+k,JSON.stringify(v))}catch(e){}}};
let dprMax=Math.min(devicePixelRatio||1,HQ?1.5:1.25),rtK=HQ?.62:.45;
function size(){const w=innerWidth,h=innerHeight;rnr.setPixelRatio(dprMax);rnr.setSize(w,h,false);post.size(Math.max(64,w*dprMax|0),Math.max(64,h*dprMax|0));RT.setSize(Math.max(64,w*dprMax*rtK|0),Math.max(64,h*dprMax*rtK|0));cam.aspect=w/h;cam.updateProjectionMatrix()}addEventListener('resize',size);size();
const LEN=TRACK.len;let mode='menu',sel=store.get('sel',0)%PILOTS.length,lvl=store.get('lvl',1)%3,time=0,raceT=0,cycI=0,cycT=0,paused=false,intro=0,cdn=0,endT=0,auto=false;
// --- Particules
const PN=700,pp=new Float32Array(PN*3),pc=new Float32Array(PN*4),ps=new Float32Array(PN),pl=new Float32Array(PN),PD=[...Array(PN)].map(()=>({t:0}));let pi=0;
const pG=new THREE.BufferGeometry();pG.setAttribute('position',new THREE.BufferAttribute(pp,3));pG.setAttribute('c',new THREE.BufferAttribute(pc,4));pG.setAttribute('s',new THREE.BufferAttribute(ps,1));pG.setAttribute('l',new THREE.BufferAttribute(pl,1));
const pM=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{w:{value:0},h:{value:800},L:{value:1}},vertexShader:'attribute vec4 c;attribute float s,l;uniform float w,h;varying vec4 v;void main(){v=c;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=abs(l-w)>.5?vec4(2.,2.,2.,1.):projectionMatrix*p;gl_PointSize=min(90.,s*h/-p.z);}',fragmentShader:'varying vec4 v;uniform float L;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;float s=smoothstep(.5,.0,d);gl_FragColor=vec4(v.rgb*L*(1.1-.35*gl_PointCoord.y),v.a*s*s);}'});
const pts=new THREE.Points(pG,pM);pts.frustumCulled=false;scene.add(pts);
const PC={water:[1.5,1.55,1.6,.75],spray:[1.1,1.15,1.2,.16],dust:[.85,.74,.58,.16],s1:[1.2,5,8,1],s2:[9,4.5,.7,1],s3:[10,1.4,2.2,1],fire:[9,2.6,.4,.8],wood:[.5,.32,.18,1],star:[6,4.6,1.4,1],stone:[.6,.55,.45,.9]};const PA=new Float32Array(700);
function puff(x,y,z,vx,vy,vz,c,s,t,l,g=14){const d=PD[pi];Object.assign(d,{x,y,z,vx,vy,vz,s,t,T:t,g});const q=PC[c];pc[pi*4]=q[0];pc[pi*4+1]=q[1];pc[pi*4+2]=q[2];PA[pi]=q[3];if(c==='dust'||c==='spray')d.gr=c==='dust'?2.6:3.4;else d.gr=0;pl[pi]=l;pi=(pi+1)%PN}
const burst=(k,c,n,v=9)=>{for(let i=0;i<n;i++){const a=Math.random()*TAU,b=Math.random();puff(k.x,k.y+1,k.z,Math.sin(a)*v*b,4+Math.random()*v,Math.cos(a)*v*b,c,c==='water'?.12+Math.random()*.28:.25+Math.random()*.35,.8,k.l)}if(c==='water')for(let i=0;i<n/3;i++){const a=Math.random()*TAU;puff(k.x,k.y+.6,k.z,Math.sin(a)*5,3+Math.random()*4,Math.cos(a)*5,'spray',1.6,.8,k.l,6)}};
function parts(dt){for(let i=0;i<PN;i++){const d=PD[i];if(d.t<=0){ps[i]=0;continue}d.t-=dt;d.vy-=d.g*dt;d.x+=d.vx*dt;d.y=Math.max(.1,d.y+d.vy*dt);d.z+=d.vz*dt;pp[i*3]=d.x;pp[i*3+1]=d.y;pp[i*3+2]=d.z;ps[i]=d.s*(1+d.gr*(1-d.t/d.T));pc[i*4+3]=cl(d.t/d.T*1.6,0,1)*PA[i]}for(const a of['position','c','s','l'])pG.attributes[a].needsUpdate=true}
// --- Karts
const ALL=PILOTS.map((def,i)=>({def,i,m:makeKart(def)}));for(const k of ALL)scene.add(k.m.g);let K=ALL.slice(),me=ALL[sel];
const cowG=sculpt('vache','body',1);
// Modèles détaillés : chargés après l'ouverture du menu, le pilote choisi en premier
A.hd={};const HDq=[],hdDone=new Set();let hdBusy=false;function hdNext(){if(!HQ||hdBusy)return;const id=[PILOTS[sel].id,...PILOTS.map(p=>p.id)].find(i=>!hdDone.has(i));if(!id)return;hdBusy=true;hdDone.add(id);fetch('assets/hd_'+id+'.json').then(r=>r.json()).then(j=>{A.hd[id]=j;HDq.push(id)}).catch(e=>console.warn(id,e)).finally(()=>{hdBusy=false;hdNext()})}
// --- Caisses d'objets, projectiles, flaques
const BOX=[];{const m=new Mix();m.add(G.box(2.3,2.3,2.3),'#d79a55',{g:.2});for(const y of[-.8,0,.8])for(const r of[0,1])m.add(G.box(r?.1:2.42,.5,r?2.42:.1),'#f0c17c',{y,z:r?0:1.18,x:r?1.18:0,g:0}),m.add(G.box(r?.1:2.42,.5,r?2.42:.1),'#f0c17c',{y,z:r?0:-1.18,x:r?-1.18:0,g:0});m.add(G.sph(.55,10),'#e8372c',{y:1.35,x:-.5});m.add(G.sph(.5,10),'#ffbe3d',{y:1.35,x:.5,z:.3});m.add(G.sph(.45,10),'#7fa548',{y:1.35,z:-.6});const g=m.geo();
 for(const f of[.135,.375,.6,.8])for(const o of[-9.4,-4.7,0,4.7,9.4]){const p=TRACK.at(f*LEN,o),e=new THREE.Mesh(g,toy);e.position.set(p.x,2,p.z);scene.add(e);BOX.push({x:p.x,z:p.z,e,t:0})}}
const corkG=(()=>{const m=new Mix();m.add(G.cyl(.5,.62,1.1,12),'#d9a566',{rx:PI/2,z:-.5});m.add(G.sph(.8,12),'#f0c98d',{z:.35,sz:.7});return m.geo()})();
let SHOTS=[],GOO=[];const gooG=(()=>{const m=new Mix();for(let i=0;i<7;i++)m.add(G.sph(1.5,12),'#c8751f',{x:i?Math.sin(i)*1.7:0,z:i?Math.cos(i)*1.7:0,sy:.1,g:0});m.add(G.sph(1,10),'#f3b04c',{x:-.5,y:.08,z:.4,sy:.1,g:0});return m.geo()})();
const pelG=(()=>{const m=new Mix('leather');m.add(G.sph(.55,20),'#f1e9d6',{g:.1});for(const r of[0,PI/2])m.add(G.tor(.552,.02),'#8a5a30',{ry:r,g:0});return m.geo()})();
const wetAt=k=>inBasin(k.x,k.z)?env.wet:0;
function reset(){raceT=0;cycI=0;cycT=0;env.wet=1;env.fog=0;endT=0;tramT=6;for(const s of[...SHOTS,...GOO])scene.remove(s.e);SHOTS=[];GOO=[];for(const b of BOX)b.t=0;
 const ord=[...K.filter(k=>k!==me),me];ord.forEach((k,i)=>{const s=-8-i*5.2,p=TRACK.at(s,(i%2?1:-1)*4.5);Object.assign(k,{x:p.x,z:p.z,y:0,vy:0,vx:0,vz:0,h:p.h,l:0,s:(s+LEN)%LEN,prog:s,d:0,lap:0,best:1e9,lapT:0,dr:0,ch:0,bo:0,sp:0,inv:0,slow:0,stone:0,bl:0,wetT:0,shield:0,it:null,itT:0,ga:.5,pw:.45,pwOn:0,ft:1,fin:0,st:0,lane:(Math.random()*2-1)*6,ai:Math.random()*9,laneT:0,strip:0,rank:7,yaw:0,tilt:0})})}
const fwd=k=>({x:Math.sin(k.h),z:Math.cos(k.h)});
function hit(k,by){if(k.inv>0||k.fin)return false;if(k.shield>0){k.shield=0;k.inv=.8;burst(k,'water',14);return false}k.sp=1.05;k.inv=2.4;k.vx*=.25;k.vz*=.25;k.dr=0;k.ch=0;burst(k,'star',14);if(k===me||by===me)AU.fx('hit');if(by===me&&k!==me)tip('Touché : '+k.def.name);return true}
function flip(k){if(k.sp>0||k.stone>0||k.y>1.5)return;if(k.l){back(k);return}
 if(!inBasin(k.x,k.z)||env.wet<.95||env.fog>.1||k.ga<.3){if(k===me){tip(k.ga<.3?'Dérape pour recharger le reflet':env.fog>.1?'Pas de reflet dans la brume':env.wet<.95?'Le miroir est à sec':"Le reflet s'ouvre seulement sur le miroir");AU.fx('bee')}return}
 burst(k,'water',26,12);k.l=1;k.ft=0;k.dr=0;if(k===me){AU.fx('flip');fl.t=0;fl.d=1}}
function back(k,ej){if(!k.l||k.strip)return;k.l=0;k.ft=0;burst(k,'water',26,12);k.inv=Math.max(k.inv,1);if(ej)k.vx*=.75,k.vz*=.75;if(k===me){AU.fx('unflip');fl.t=0;fl.d=0;if(ej)tip(ej)}}
const fl={t:9,d:0};
const ahead=k=>K.filter(o=>o!==k&&!o.fin&&o.prog>k.prog).sort((a,b)=>a.prog-b.prog)[0];
function useItem(k){const it=k.it;if(!it||k.sp>0||k.stone>0)return;k.it=null;
 if(it==='piment'){k.bo=1.9;burst(k,'fire',12);if(k===me)AU.fx('boost')}
 else if(it==='brebis'){k.shield=14;if(k===me)AU.fx('box')}
 else if(it==='beret'){const t=K.filter(o=>o!==k&&!o.fin).sort((a,b)=>b.prog-a.prog)[0];if(t){if(t.shield>0)t.shield=0;else t.bl=4;if(t===me)tip('Un béret ! Merci '+k.def.name);else if(k===me)tip(t.def.name+' n’y voit plus rien');if(t===me||k===me)AU.fx('bee')}}
 else{const f=fwd(k),e=new THREE.Mesh(corkG,toy);scene.add(e);SHOTS.push({e,by:k,l:k.l,s:k.s+4,d:k.d,t:4});burst(k,'dust',6,4);if(k===me)AU.fx('pop')}}
function power(k){if(k.pw<1||k.sp>0||k.stone>0)return;const id=k.def.id;
 const shot=(geo,mt,o)=>{const e=new THREE.Mesh(geo,mt);e.castShadow=true;scene.add(e);SHOTS.push({e,by:k,l:k.l,s:k.s,d:k.d,h:new Set([k]),...o})};
 if(id==='bixente'){shot(pelG,toy,{kind:'pel',s:k.s+4,v:98,vd:(k.d>0?-1:1)*34,t:4.2,n:2});burst(k,'dust',6,4);if(k===me)AU.fx('pop')}
 else if(id==='merlot'){for(const o of[-1,0,1])shot(barrelG,solid,{kind:'fut',s:k.s-4.5-Math.abs(o)*1.5,d:cl(k.d+o*4.4,-10,10),v:15+Math.random()*4,t:8,n:9});if(k===me)AU.fx('bump')}
 else if(id==='festayre'){shot(cowG,toy,{kind:'vache',s:k.s+7,v:68,t:5.5,n:9,w:Math.random()*6});if(k===me)AU.fx('moo')}
 else if(id==='fanfare'){for(let i=0;i<44;i++){const a=i/44*TAU;puff(k.x+Math.sin(a)*3,1,k.z+Math.cos(a)*3,Math.sin(a)*30,2,Math.cos(a)*30,i%2?'star':'spray',i%2?.35:1.5,.55,k.l,2)}for(const o of K)if(o!==k&&o.l===k.l&&!o.fin){const dx=o.x-k.x,dz=o.z-k.z,D=Math.hypot(dx,dz);if(D<18){if(o.shield>0){o.shield=0;continue}o.vx=o.vx*.55+dx/D*24;o.vz=o.vz*.55+dz/D*24;o.slow=Math.max(o.slow,.9);o.dr=0;if(o===me){tip('Quelle fanfare !');shake=.6}}}if(k===me)shake=.4;if(k===me||(!me.fin&&(me.x-k.x)**2+(me.z-k.z)**2<900))AU.fx('brass')}
 else if(id==='canele'){const f=fwd(k),e=new THREE.Mesh(gooG,toy);e.position.set(k.x-f.x*4.5,.1,k.z-f.z*4.5);scene.add(e);GOO.push({e,x:e.position.x,z:e.position.z,l:k.l,by:k,t:15});if(k===me)AU.fx('splash')}
 else{k.pwOn=id==='pack'?2.8:4.5;if(id==='pack')k.bo=Math.max(k.bo,2.2);if(k===me)AU.fx('boost')}k.pw=0}
function locate(k){const q=TRACK.near(k.x,k.z);k.strip=0;let s=q.s,d=q.d;if(k.l){const t=(cutA.x-k.x)/(cutA.x-cutB.x),ld=k.z-cutA.z,lim=6+7*cl(1-Math.min(t,1-t)/.17,0,1);if(t>-.06&&t<1.06&&Math.abs(ld)<lim+3&&Math.abs(d)>HALF-1){k.strip=1;s=cutA.s+cl(t,0,1)*(cutB.s-cutA.s);if(Math.abs(ld)>lim){const g=Math.sign(ld);k.z=cutA.z+g*lim;if(k.vz*g>0){k.vz*=-.35;scrape(k)}}d=0}}
 if(!k.strip&&Math.abs(d)>HALF){const g=Math.sign(d),ex=(Math.abs(d)-HALF)*g;k.x-=q.p.rx*ex;k.z-=q.p.rz*ex;const vn=(k.vx*q.p.rx+k.vz*q.p.rz)*g;if(vn>0){k.vx-=q.p.rx*g*vn*1.35;k.vz-=q.p.rz*g*vn*1.35;const f=vn>9?.93:.992;k.vx*=f;k.vz*=f;if(vn>9)scrape(k);
   const w=Math.atan2(q.p.tx,q.p.tz);let e=Math.atan2(Math.sin(w-k.h),Math.cos(w-k.h));if(Math.abs(e)<1.5)k.h+=e*.14}d=g*HALF}
 let ds=s-k.s;ds-=Math.round(ds/LEN)*LEN;k.prog+=ds;k.s=s;k.d=d}
function scrape(k){for(let i=0;i<4;i++)puff(k.x,1,k.z,(Math.random()-.5)*12,5,(Math.random()-.5)*12,'wood',.35,.5,k.l);if(k===me){AU.fx('bump');shake=.35}}
// Taille des karts en course (1,12 = gros plans du menu et de l'introduction)
const KS=.84,HIT=2.85;let shake=0;
function drive(k,I,dt){const D=k.def,cpu=k!==me||auto||k.fin,w=wetAt(k),air=k.y>.05;for(const t of['bo','inv','slow','bl','wetT','shield','pwOn'])k[t]=Math.max(0,k[t]-dt);
 k.pw=Math.min(1,k.pw+dt/D.cd);if(k.itT>0)k.itT-=dt;k.ft=Math.min(1,k.ft+dt/.55);let st=I.st,th=I.th;
 if(k.sp>0){k.sp-=dt;st=0;th=0}if(k.stone>0){k.stone-=dt;st=0;th=0;if(k.stone<=0){burst(k,'stone',22);if(k===me)AU.fx('bump')}}
 // jauge de reflet
 if(k.l){k.ga-=dt/6.5;if(env.fog>.25||env.wet<.7)back(k,'Le reflet se referme !');else if(k.ga<=0){k.ga=0;back(k,k===me?'Retour à la surface':0)}}else if(cpu)k.ga=Math.min(1,k.ga+dt*.07);
 const wantD=I.dr&&!air&&k.sp<=0&&k.stone<=0;let f=fwd(k),vf=k.vx*f.x+k.vz*f.z,rx=-f.z,rz=f.x,vr=k.vx*rx+k.vz*rz;
 if(wantD&&!k.dr&&Math.abs(st)>.25&&vf>17){k.dr=Math.sign(st);k.ch=0;k.vy=3.2;k.y=.06}
 if(k.dr&&(!I.dr||vf<11||k.sp>0||k.stone>0)){const c=k.ch>2.5?3:k.ch>1.45?2:k.ch>.65?1:0;if(c&&vf>11){k.bo=Math.max(k.bo,[0,.7,1.25,2][c]);if(k===me)AU.fx('boost')}k.dr=0;k.ch=0}
 let mx=D.max*(cpu&&!k.fin?LEVELS[lvl].k*(k.rb||1):1)*(k.l?1.05:1)*(w<.2&&inBasin(k.x,k.z)?1.05:1);if(k.fin)mx*=.6;if(k.slow>0)mx*=.45;if(k.bl>0&&cpu)mx*=.86;if(k.wetT>0&&cpu)mx*=.92;const bm=mx*(k.bo>0?1.34:1),ac=D.acc*(k.bo>0?3:1);
 if(!air){if(th>0)vf+=ac*th*Math.max(0,1-vf/bm)*1.5*dt;else if(th<0)vf+=(vf>1?-42:-12*Math.max(0,1+vf/12))*dt;else vf-=vf*.7*dt;if(vf>bm)vf-=(vf-bm)*2.4*dt;if(k.stone>0||k.sp>0)vf-=vf*2.6*dt}
 let yr=st*D.turn*cl(Math.abs(vf)/13,0,1)*(vf<-1?-1:1)*(1-.16*cl(vf/60,0,1));
 if(k.dr){yr=(k.dr*.98+st*.62)*D.turn*1.08;const r=.75+.45*(st*k.dr>0?1:.2);k.ch+=dt*r*(w>.4?1.2:1);if(!k.l)k.ga=Math.min(1,k.ga+dt*.2)}
 if(cpu)yr*=1.45;if(air)yr*=.35;k.h-=yr*dt;
 const gr=(cpu?1.9:1)*L(7.6,3.1,w)*(k.dr?.5:1)*(air?.05:1);const nr=vr*Math.exp(-gr*dt);vf+=(Math.abs(vr)-Math.abs(nr))*.55*Math.sign(vf||1)*(vf<bm?1:0);f={x:Math.sin(k.h),z:Math.cos(k.h)};
 // la vitesse garde sa direction, le cap tourne : c'est la glisse
 const ox=Math.sin(k.h+yr*dt),oz=Math.cos(k.h+yr*dt);k.vx=ox*vf-oz*nr;k.vz=oz*vf+ox*nr;
 k.x+=k.vx*dt;k.z+=k.vz*dt;
 if(air||k.vy>0){k.vy-=30*dt;k.y+=k.vy*dt;if(k.y<=0){k.y=0;if(k.vy<-9){burst(k,w>.4?'water':'dust',20,11);if(k===me){AU.fx('splash');shake=.4}}k.vy=0}}
 locate(k);
 // tremplin
 let rs=k.s-RAMP.s;rs-=Math.round(rs/LEN)*LEN;if(rs>-4.5&&rs<4.5&&Math.abs(k.d-RAMP.o)<RAMP.w&&k.vy<=0){const y=(rs+4.5)/9*2.3;if(k.y<=y+.3){k.y=y;k.vy=0;k.onR=1}}else if(k.onR){k.onR=0;if(rs>=4.5&&vf>18){k.vy=vf*.27;k.bo=Math.max(k.bo,.5)}}
 const stride=D.id==='maite'&&k.pwOn>0;
 for(const h of HAZ)if((h.w===2||h.w===k.l)&&k.y<2){const dx=k.x-h.x,dz=k.z-h.z,q=Math.hypot(dx,dz),R=h.r+1.35;if(q<R&&!stride){const n=Math.max(q,.01);k.x+=dx/n*(R-q);k.z+=dz/n*(R-q);const v=k.vx*dx/n+k.vz*dz/n;if(v<0){k.vx-=dx/n*v*1.4;k.vz-=dz/n*v*1.4;if(v<-12){k.vx*=.7;k.vz*=.7}if(v<-6)scrape(k)}}}
 for(const p of PADS)if((p.w===2||p.w===k.l)&&k.y<1&&(k.x-p.x)**2+(k.z-p.z)**2<22){if(k.bo<.9){k.bo=1.25;if(k===me)AU.fx('boost')}}
 for(const b of BOX)if(b.t<=0&&k.y<3&&(k.x-b.x)**2+(k.z-b.z)**2<9.5){b.t=5;burst({x:b.x,y:1.5,z:b.z,l:k.l},'wood',10,8);if(k===me)AU.fx('box');if(!k.it&&k.itT<=0){const p=k.rank,r=Math.random();k.it=p===1?(r<.5?'brebis':r<.85?'bouchon':'piment'):p>=5?(r<.45?'piment':r<.75?'beret':'bouchon'):(r<.3?'piment':r<.6?'bouchon':r<.8?'beret':'brebis');k.itT=k===me?.9:.6}}
 for(const g of GOO)if(g.l===k.l&&(g.by!==k||g.t<13.5)&&k.y<.5&&!stride&&(k.x-g.x)**2+(k.z-g.z)**2<11&&k.slow<=0){if(k.shield>0)k.shield=0;else{k.slow=1.3;if(k===me)tip('Ça colle !')}g.t=Math.min(g.t,.6)}
 // tram
 if(!k.l&&!stride&&Math.abs(k.z-TRAMZ)<3.9&&Math.abs(k.x-tram.position.x)<TRL+1){if(k.y<6&&hit(k)){k.z+=(k.z>TRAMZ?1:-1)*2.5;k.vx=tramV*.5;k.vz=(k.z>TRAMZ?1:-1)*14;if(k===me)tip('Priorité au tram !')}}
 const sp=Math.hypot(k.vx,k.vz);k.v=vf;
 // gerbes d'eau, étincelles, poussière
 if(!air&&sp>14){const n=k.dr?3:sp>30?1:0;for(let i=0;i<n;i++)if(Math.random()<dt*50){const q=i%2?1:-1,a=k.dr?-k.dr:q,wx=k.x-f.x*1.2+rx*q*1.2,wz=k.z-f.z*1.2+rz*q*1.2;if(w>.3)puff(wx,.3,wz,k.vx*.3+rx*a*(5+Math.random()*7),4+Math.random()*(k.dr?8:4),k.vz*.3+rz*a*(5+Math.random()*7),'water',.10+Math.random()*.2,.75,k.l),puff(wx,.5,wz,k.vx*.35+rx*a*4,2+Math.random()*2.5,k.vz*.35+rz*a*4,'spray',.9+Math.random()*.9,.55,k.l,5);else puff(wx,.4,wz,k.vx*.2+(Math.random()-.5)*4,2+Math.random()*2,k.vz*.2+(Math.random()-.5)*4,'dust',1.1+Math.random()*.8,.75,k.l,.4)}
  if(k.dr&&k.ch>.65&&Math.random()<dt*45){const q=Math.random()<.5?-1:1;puff(k.x-f.x*1.4+rx*q*1.25,.3,k.z-f.z*1.4+rz*q*1.25,k.vx*.5+(Math.random()-.5)*9,5+Math.random()*4,k.vz*.5+(Math.random()-.5)*9,k.ch>2.5?'s3':k.ch>1.45?'s2':'s1',.42,.4,k.l,20)}
  if(k.dr&&w>.4)for(const o of K)if(o!==k&&o.l===k.l&&o.wetT<=0){const dx=o.x-k.x,dz=o.z-k.z,bk=-(dx*f.x+dz*f.z);if(bk>3&&bk<15&&Math.abs(dx*rx+dz*rz)<4)o.wetT=1.5}}
 if(k.bo>0&&Math.random()<dt*50)puff(k.x-f.x*1.8,1,k.z-f.z*1.8,k.vx*.6+(Math.random()-.5)*4,1+Math.random()*2,k.vz*.6+(Math.random()-.5)*4,Math.random()<.6?'fire':'star',.35+Math.random()*.3,.22,k.l,0);
 // tours
 k.lapT+=dt;const lp=Math.floor(k.prog/LEN)+1;if(lp>k.lap){if(k.lap>0&&!k.fin){k.best=Math.min(k.best,k.lapT);if(k===me&&lp<=LAPS){AU.fx('lap');msg(lp===LAPS?'Dernier tour !':'Tour '+lp,1.3)}}k.lap=lp;k.lapT=0;if(lp>LAPS&&!k.fin){k.fin=raceT;if(k===me){endT=2.8;AU.fx('win');msg(['','Victoire !','Deuxième !','Troisième !'][k.rank]||'Arrivée !',2.5)}}}}
function brain(k,dt){k.ai+=dt;k.laneT-=dt;if(k.laneT<=0){k.laneT=2+Math.random()*3;k.lane=(Math.random()*2-1)*6.5}
 const sp=Math.max(8,k.v||0),look=11+sp*.36,p=TRACK.at(k.s+look),apex=cl(p.k*170,-1,1)*5;let o=cl(k.lane*.55+apex,-8.5,8.5);
 for(const h of HAZ)if(h.w===k.l){let ds=h.sv===undefined?(h.q=TRACK.near(h.x,h.z),h.sv=h.q.s):h.sv;ds-=k.s;ds-=Math.round(ds/LEN)*LEN;if(ds>0&&ds<38&&Math.abs(o-h.q.d)<4.6)o=h.q.d+(h.q.d>0?-5.5:5.5)}
 let t=TRACK.at(k.s+look,o),cut=0;if(k.l&&k.ga>.2&&(k.strip||(k.s>cutA.s-30&&k.s<cutA.s+9))){t=k.x>cutB.x+12?{x:k.strip?k.x-24:cutA.x-9,z:cutA.z+(k.strip?0:3)}:TRACK.at(cutB.s+18);cut=!k.strip}
 let e=Math.atan2(t.x-k.x,t.z-k.z)-k.h;e=Math.atan2(Math.sin(e),Math.cos(e));let st=cl(-e*2.6,-1,1);if(k.bl>0||k.wetT>0)st+=Math.sin(k.ai*5)*.35;
 let th=1;const c=Math.abs(TRACK.at(k.s+sp*.5).k);if(sp>30&&Math.abs(e)>.75)th=.1;if(cut&&sp>29)th=-1;
 if(sp<9&&k.sp<=0&&k.stone<=0&&raceT>3){k.stk=(k.stk||0)+dt;if(k.stk>1.3){const c=TRACK.at(k.s);k.h=c.h;k.x=L(k.x,c.x,.5);k.z=L(k.z,c.z,.5);k.stk=0}}else k.stk=0;
 // laisser passer le tram
 if(!k.l){const dz=TRAMZ-k.z,go=Math.cos(k.h)*Math.sign(dz)>.4;if(go&&Math.abs(dz)<30&&Math.abs(dz)>5){const a=Math.abs(dz)/sp,x=tram.position.x+tramV*a;if(Math.abs(x-k.x)<TRL+9)th=sp>8?-1:0}}
 if(k.it&&k.itT<=0&&Math.random()<dt*.45){if(k.it!=='piment'||c<.01)useItem(k)}
 if(k.pw>=1&&Math.random()<dt*.35&&raceT>8){const a=ahead(k);const id=k.def.id,bh=K.some(o=>o!==k&&o.l===k.l&&k.prog-o.prog>3&&k.prog-o.prog<45),nr=K.some(o=>o!==k&&o.l===k.l&&(o.x-k.x)**2+(o.z-k.z)**2<196);if(id==='canele'||id==='merlot'?bh:id==='fanfare'?nr:!a?false:a.l===k.l&&a.prog-k.prog<(id==='bixente'?75:id==='festayre'?95:35))power(k)}
 if(!k.l&&k.ga>.8&&raceT>6&&inBasin(k.x,k.z)&&Math.random()<dt*(k.s>cutA.s-120&&k.s<cutA.s?.5:.12)*(lvl+.6))flip(k);
 if(!me.fin){const g=k.prog-me.prog;k.rb=L(k.rb||1,cl(1-g*.00085,.9,1.09),dt*2)}
 return{st,th,dr:k.v>26&&Math.abs(st)>.8&&(k.i+Math.floor(k.ai/2))%3>0}}
// --- Tram : passe toutes les quinze secondes environ, dans la ville seulement
let tramT=6,tramV=0;tram.position.set(3000,0,TRAMZ);
function tramStep(dt){if(!tramV){tramT-=dt;if(tramT<=0){tramV=(Math.random()<.5?-1:1)*46;tram.position.x=-Math.sign(tramV)*430;if(mode==='race'&&!me.l&&Math.abs(me.z-TRAMZ)<90)AU.fx('bell')}}else{tram.position.x+=tramV*dt;if(Math.abs(tram.position.x)>440){tramV=0;tramT=7+Math.random()*6;tram.position.x=3000}}xl.emissiveIntensity=tramV&&Math.abs(tram.position.x)<430&&time%.8<.4?9:0}
// --- Entrées
const key={},touch={st:0,id:null,x0:0,dr:0,gas:1};
const isT=matchMedia('(pointer:coarse)').matches;const setT=v=>document.body.classList.toggle('touch',v);setT(isT);
addEventListener('pointerdown',()=>{if(intro>0&&intro<INTRO-.4)endIntro()});addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey)return;const c=e.code;if(intro>0){e.preventDefault();if(intro<INTRO-.4)endIntro();key[c]=1;return}if(mode==='race'&&/^(Arrow|Space)/.test(c))e.preventDefault();if(e.repeat)return;key[c]=1;
 if(mode==='menu'){if(c==='ArrowLeft'||c==='ArrowRight')pick((sel+(c==='ArrowLeft'?PILOTS.length-1:1))%PILOTS.length)}
 if(mode==='race'){if(c==='Escape'||c==='KeyP')pause(!paused);if(!paused&&cdn<=0&&!me.fin){if(c==='KeyF')flip(me);if(c==='KeyE')useIt();if(c==='KeyR')power(me)}}if(c==='KeyM')snd()});
addEventListener('keyup',e=>{key[e.code]=0});addEventListener('blur',()=>{for(const k in key)key[k]=0;if(mode==='race'&&!me.fin)pause(true)});document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='race'&&!me.fin)pause(true)});
const useIt=()=>{if(me.itT<=0)useItem(me)};
$('c').addEventListener('pointerdown',e=>{if(mode!=='race'||e.pointerType==='mouse')return;setT(true);if(touch.id!==null)return;touch.id=e.pointerId;touch.x0=e.clientX;touch.st=0;try{$('c').setPointerCapture(e.pointerId)}catch(_){}});
$('c').addEventListener('pointermove',e=>{if(e.pointerId!==touch.id)return;let d=e.clientX-touch.x0;if(Math.abs(d)>62)touch.x0=e.clientX-Math.sign(d)*62;touch.st=cl(d/54,-1,1)});
for(const n of['pointerup','pointercancel'])$('c').addEventListener(n,e=>{if(e.pointerId===touch.id){touch.id=null;touch.st=0}});
const press=(id,f)=>$(id).addEventListener('pointerdown',e=>{e.preventDefault();if(mode==='race'&&!paused&&cdn<=0&&!me.fin)f(e)});press('bF',()=>flip(me));press('bI',useIt);press('bP',()=>power(me));press('bD',e=>{touch.dr=1;$('bD').setPointerCapture(e.pointerId)});for(const n of['pointerup','pointercancel','lostpointercapture'])$('bD').addEventListener(n,()=>touch.dr=0);
addEventListener('contextmenu',e=>e.preventDefault());
function input(){const l=key.ArrowLeft||key.KeyA,r=key.ArrowRight||key.KeyD,T=document.body.classList.contains('touch'),st=(r?1:0)-(l?1:0);input.s=L(input.s||0,st,.28);return{st:touch.id!==null?touch.st:Math.abs(input.s)<.02?0:input.s,th:key.ArrowDown||key.KeyS?-1:key.ArrowUp||key.KeyW||T?1:0,dr:key.Space||key.ShiftLeft||key.ShiftRight||touch.dr}}
// --- Pas de simulation
function step(dt){time+=dt;tramStep(dt);
 if(mode==='race'){if(intro>0){intro-=dt;if(intro<=0)endIntro()}else if(cdn>0){const a=Math.ceil(cdn);cdn-=dt;if(cdn<=0){msg('Allez !',.9);tip('Dans le reflet, un raccourci passe devant la fontaine');AU.fx('go')}else if(Math.ceil(cdn)!==a||!step.c){step.c=1;if(cdn<=3){msg(Math.ceil(cdn),.8);AU.fx('count')}}}
  else{raceT+=dt;cycT+=dt;let c=CYCLE[cycI];if(cycT>=c.t){cycT=0;cycI=(cycI+1)%3;c=CYCLE[cycI];if(!me.fin)tip({m:'Le miroir est plein : le reflet est ouvert',f:'La brume monte',d:'Dalle sèche : ça accroche'}[c.id])}
   env.wet+=cl(c.wet-env.wet,-dt*.45,dt*.45);env.fog+=cl(c.fog-env.fog,-dt*.6,dt*.6);
   const P=input();for(const k of K)drive(k,k===me&&!auto&&!k.fin?P:brain(k,dt),dt);
   for(let i=0;i<K.length;i++)for(let j=i+1;j<K.length;j++){const a=K[i],b=K[j];if(a.l!==b.l||Math.abs(a.y-b.y)>2)continue;if((a.def.id==='maite'&&a.pwOn>0)||(b.def.id==='maite'&&b.pwOn>0))continue;const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz)||.01;if(d<HIT){const nx=dx/d,nz=dz/d,m=a.def.mass+b.def.mass,o=HIT-d,A=b.def.mass/m,B=a.def.mass/m;a.x-=nx*o*A;a.z-=nz*o*A;b.x+=nx*o*B;b.z+=nz*o*B;const v=(b.vx-a.vx)*nx+(b.vz-a.vz)*nz;if(v<0){a.vx+=nx*v*A*1.5;a.vz+=nz*v*A*1.5;b.vx-=nx*v*B*1.5;b.vz-=nz*v*B*1.5;if(v<-5&&(a===me||b===me))AU.fx('bump')}
     if(a.def.id==='pack'&&a.pwOn>0)hit(b,a);if(b.def.id==='pack'&&b.pwOn>0)hit(a,b)}}
   for(const s of SHOTS){s.t-=dt;s.s+=(s.v||88)*dt;if(!s.kind){const t=ahead({prog:s.by.prog});if(t&&t.l===s.l){let ds=t.s-s.s;ds-=Math.round(ds/LEN)*LEN;if(ds>-3&&ds<70)s.d+=cl(t.d-s.d,-22*dt,22*dt)}}
    else if(s.kind==='pel'){s.d+=s.vd*dt;if(Math.abs(s.d)>HALF){s.d=Math.sign(s.d)*HALF;s.vd*=-1;const p=TRACK.at(s.s,s.d);for(let i=0;i<5;i++)puff(p.x,1.3,p.z,(Math.random()-.5)*9,4,(Math.random()-.5)*9,'wood',.3,.4,s.l);if(s.l===me.l&&(p.x-me.x)**2+(p.z-me.z)**2<1600)AU.fx('pop')}}
    else if(s.kind==='vache'){s.w+=dt*13;let b=null,bd=1e9;for(const k of K)if(!s.h.has(k)&&k.l===s.l&&!k.fin){let ds=k.s-s.s;ds-=Math.round(ds/LEN)*LEN;if(ds>-2&&ds<bd&&ds<60){bd=ds;b=k}}s.d+=cl((b?b.d:0)-s.d,-11*dt,11*dt)}else s.w=(s.w||0)+dt*s.v/1.2;
    const p=TRACK.at(s.s,s.d),E=s.e;E.position.set(p.x,s.kind==='pel'?1.3+Math.abs(Math.sin(s.t*7))*.8:s.kind==='vache'?Math.abs(Math.sin(s.w))*.55:s.kind?1.22:1.4,p.z);E.rotation.order='YXZ';E.rotation.y=p.h;if(s.kind==='vache')E.rotation.x=Math.sin(s.w)*.16;if(s.kind==='fut'){E.rotation.set(s.w,p.h,PI/2)}if(s.kind==='pel')E.rotation.x=s.t*20;
    const R=s.kind==='vache'?17:s.kind==='fut'?9:11;for(const k of K)if(!s.h?.has(k)&&(s.h||k!==s.by)&&k.l===s.l&&s.t>0&&(k.x-p.x)**2+(k.z-p.z)**2<R&&k.y<3&&!(k.def.id==='maite'&&k.pwOn>0)){hit(k,s.by);if(s.h){s.h.add(k);if(--s.n<=0)s.t=0;if(s.kind==='fut')s.t=Math.min(s.t,.1)}else s.t=0}
    if(Math.random()<dt*30)s.kind==='vache'||s.kind==='fut'?puff(p.x,.5,p.z,(Math.random()-.5)*5,2,(Math.random()-.5)*5,inBasin(p.x,p.z)&&env.wet>.4?'spray':'dust',.8,.6,s.l,2):puff(p.x,1.4,p.z,0,1,0,'star',.4,.35,s.l,0);if(s.t<=0){if(s.kind)for(let i=0;i<8;i++)puff(p.x,1.2,p.z,(Math.random()-.5)*10,5,(Math.random()-.5)*10,s.kind==='fut'?'wood':'dust',.5,.6,s.l);scene.remove(s.e)}}SHOTS=SHOTS.filter(s=>s.t>0);
   for(const g of GOO){g.t-=dt;if(g.t<=0)scene.remove(g.e)}GOO=GOO.filter(g=>g.t>0);
   [...K].sort((a,b)=>(a.fin||1e9)-(b.fin||1e9)||b.prog-a.prog).forEach((k,i)=>k.rank=i+1);
   if(endT>0){endT-=dt;if(endT<=0)finish()}}}
 for(const b of BOX){b.t-=dt;b.e.visible=b.t<=0;b.e.rotation.y=time*1.3+b.x;b.e.position.y=2.1+Math.sin(time*2.4+b.z)*.25}
 for(const s of mist){s.position.x+=s.userData.v*dt;if(s.position.x>BASIN.x)s.position.x=-BASIN.x;s.material.opacity=env.fog*.2;s.visible=env.fog>.02}
 parts(dt)}
// --- Pose des modèles
function pose(k,dt){const m=k.m,g=m.g;g.position.set(k.x,k.y,k.z);g.rotation.y=k.h;const sl=k.dr?k.dr*.34:0;k.yaw=L(k.yaw,-sl,1-Math.exp(-9*dt));const wantT=(k.st||0)*.06+(k.dr||0)*.05;k.tilt=L(k.tilt,wantT,1-Math.exp(-8*dt));
 const f=k.ft<1?Math.sin(k.ft*PI):0;m.body.rotation.set(-(k.bo>0?.07:0)-(k.y>.3?cl(k.vy*.014,-.2,.25):0),k.yaw+(k.sp>0?k.sp*12:0),k.tilt+(k.ft<1?(1-k.ft)*TAU:0));m.body.position.y=f*2.6+Math.sin(time*31+k.i)*.02*(k.v>3?1:.3);
 face(k,dt,time);m.drv.rotation.z=k.tilt*1.4;m.drv.position.y=Math.sin(time*(k.v>3?15:3)+k.i*2)*.035;const st=k.def.id==='maite'&&k.pwOn>0;const z=mode==='race'&&intro<=0?KS:1.12;if(g.scale.x!==z)g.scale.setScalar(z);g.scale.y=L(g.scale.y,st?z*1.9:z,.12);
 k.wr=(k.wr||0)+(k.v||0)*dt/.65;m.wh.forEach(([p,w],i)=>{if(i<2)p.rotation.y=-(k.st||0)*.42;w.rotation.x=k.wr});m.ber.visible=k.bl>0;m.sheep.visible=k.shield>0;if(k.shield>0){const a=time*3;m.sheep.position.set(Math.sin(a)*3.7,.2+Math.abs(Math.sin(time*7))*.7,Math.cos(a)*3.7);m.sheep.rotation.y=a+PI/2}m.sh.position.y=.14-k.y;m.sh.visible=true}
// --- Caméra
const cp=new V3(0,20,120),ct=new V3(),cu=new V3();let ch=0,fov=60;
let focus=20,dofW=0;function camera(dt){let fv=60;dofW=0;const por=cam.aspect<1;if(mode==='menu'){const p=ALL[sel],wide=innerWidth>720,sh=innerHeight<500;const t=time*.09,q=new V3(p.x+Math.sin(t)*1.6+(wide?-2:0),5,p.z+(por?19:12.2));cp.lerp(q,1-Math.exp(-4*dt));ct.lerp(new V3(p.x+(wide?-2.9:0),wide?MY[p.def.id]:por?MY[p.def.id]-5.3:.1,p.z),1-Math.exp(-5*dt));cam.up.set(0,1,0);cam.position.copy(cp);cam.lookAt(ct);fv=por?64:46;dofW=.6;focus=cp.distanceTo(new V3(p.x,MY[p.def.id]+.4,p.z))-.9}
 else if(intro>0){const t=INTRO-intro,e=x=>x*x*(3-2*x);cam.up.set(0,1,0);let p,q;
  if(t<3){const u=t/3;p=[L(150,60,u),L(46,25,e(u)),L(150,118,u)];q=[L(-6,-4,u),L(8,14,u),-120];fv=por?62:38;focus=190;dofW=.25}
  else if(t<5.4){const u=(t-3)/2.4;p=[L(-26,-13,u),1.5,L(26,21,u)];q=[L(-8,6,u),4.6,-34];fv=por?66:44;focus=58;dofW=.5}
  else{const u=(t-5.4)/3,b=K.reduce((a,k)=>[a[0]+k.x/K.length,a[1]+k.z/K.length],[0,0]);const a=L(.55,-.5,e(u)),h=me.h;const f=[Math.sin(h+a),Math.cos(h+a)];const hy=HY[me.def.id];p=[me.x+f[0]*L(11.5,7.4,u),L(1.6,hy*.92,u),me.z+f[1]*L(11.5,7.4,u)];q=[me.x,L(hy*.72,hy*.9,u),me.z];fv=por?60:40;focus=L(11,6.6,u);dofW=1}
  cam.position.set(...p);cam.lookAt(...q);fov=fv;view=0;$('cine').dataset.s=t<3?1:t<5.4?2:3}
 else{const k=me;if(k.fin){const a=time*.5;cp.lerp(new V3(k.x+Math.sin(a)*11,5,k.z+Math.cos(a)*11),1-Math.exp(-3*dt));ct.set(k.x,2.2,k.z);cam.up.set(0,1,0);cam.position.copy(cp);cam.lookAt(ct);dofW=.8;focus=cp.distanceTo(ct)}
  else{let e=k.h-k.dr*.12-ch;e=Math.atan2(Math.sin(e),Math.cos(e));ch+=e*(1-Math.exp(-(k.dr?4.2:6.5)*dt));const D=por?11.4:9.9,H=por?5.9:4.9,sx=Math.sin(ch),cz=Math.cos(ch);fl.t+=dt;
   const T=.62,u=cl(fl.t/T,0,1),dip=u<1?Math.sin(u*PI):0;shake=Math.max(0,shake-dt);const s=shake*.5;
   cam.position.set(k.x-sx*D+(Math.random()-.5)*s,k.y*.6+H-dip*2.6+(Math.random()-.5)*s,k.z-cz*D);ct.set(k.x+sx*7,k.y*.7+2-dip*.8,k.z+cz*7);
   // roulis : on passe sous la surface, puis l'autre monde se remet à l'endroit
   const ez=u*u*(3-2*u),ro=u<1?(ez<.5?ez*PI:ez*PI-PI):0;cam.up.set(0,1,0);cam.lookAt(ct);cam.rotateZ(ro);view=u<.5&&fl.t<9?1-fl.d:k.l;$('splash').style.opacity=u<1?Math.pow(dip,5)*.85:0;
   fv=(por?76:63)+cl((k.v||0)-34,0,34)*.42}}
 fov=L(fov,fv,1-Math.exp(-5*dt));if(Math.abs(cam.fov-fov)>.02){cam.fov=fov;cam.updateProjectionMatrix()}cam.updateMatrixWorld()}
let view=0;
function layer(w,mir){applyWorld(w);for(const k of K)k.m.setLod(!mir&&(k===me||mode!=='race'||intro>0||(k.x-cam.position.x)**2+(k.z-cam.position.z)**2<520)?0:1);pM.uniforms.w.value=w;for(const k of K)k.m.g.visible=k.l===w&&!(!mir&&k!==me&&mode==='race'&&intro<=0&&!me.fin&&(k.x-cam.position.x)**2+(k.z-cam.position.z)**2<30)&&!(k.inv>0&&k.sp<=0&&mode==='race'&&!k.fin&&time*12%2<.7&&k.stone<=0);for(const s of SHOTS)s.e.visible=s.l===w;for(const g of GOO)g.e.visible=g.l===w}
const _d=new V3(),_u=new V3(),BI=new THREE.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);
const _s=new V3(),_v=new V3();function draw(){const w=mode==='menu'?0:view,u=waterM.uniforms;if(!sun.shadow.map||!sun2.shadow.map){layer(0);water.visible=false;const ks=new Set();for(const k of K)k.m.g.traverse(o=>ks.add(o));tram.traverse(o=>ks.add(o));for(const k of K)k.m.g.visible=false;tram.visible=false;rnr.setRenderTarget(RT);rnr.render(scene,cam);scene.traverse(o=>{if(!ks.has(o))o.castShadow=false});tram.visible=true;water.visible=true}u.s1.value=sun.shadow.map.texture;u.s2.value=sun2.shadow.map.texture;uT.value=time;pM.uniforms.L.value=w?.5:1.5;sun2.target.position.set(me.x,0,me.z);sun2.position.copy(SUN).multiplyScalar(300).add(sun2.target.position);u.wet.value=env.wet;K.forEach((k,i)=>u.k.value[i].set(k.x,k.z,k.y<.5&&inBasin(k.x,k.z)?env.wet*(k.l===w?1:.55)*cl(.12+(k.v||0)/45+(k.dr?.4:0),0,1.3):0));pM.uniforms.h.value=innerHeight*dprMax*.9;
 if(env.wet>.04){ // reflet : l'autre monde, vu en miroir
  cam.getWorldDirection(_d);mcam.position.set(cam.position.x,-cam.position.y,cam.position.z);_u.set(0,1,0).applyQuaternion(cam.quaternion);mcam.up.set(_u.x,-_u.y,_u.z);mcam.lookAt(cam.position.x+_d.x,-cam.position.y-_d.y,cam.position.z+_d.z);mcam.projectionMatrix.copy(cam.projectionMatrix);mcam.projectionMatrixInverse.copy(cam.projectionMatrixInverse);mcam.updateMatrixWorld();
  texMat.copy(BI).multiply(mcam.projectionMatrix).multiply(mcam.matrixWorldInverse.copy(mcam.matrixWorld).invert());layer(1-w,1);
  if(mode==='menu')for(const k of K)k.m.g.visible=k.i>=sel;water.visible=false;const mv=mist.map(s=>s.visible);mist.forEach(s=>s.visible=false);rnr.setRenderTarget(RT);rnr.clear();rnr.render(scene,mcam);water.visible=true;mist.forEach((s,i)=>s.visible=mv[i])}
 layer(w);if(mode==='menu')for(const k of K)k.m.g.visible=k.i>=sel;rnr.setRenderTarget(post.main);rnr.render(scene,cam);
 _v.copy(SUN).multiplyScalar(1000).add(cam.position);cam.getWorldDirection(_d);const f=_d.dot(SUN);_s.copy(_v).project(cam);const on=f>0?cl(1.6-Math.max(Math.abs(_s.x),Math.abs(_s.y)),0,1):0;
 post.run({cam,t:time,exp:PAL[w].exp,th:w?1.1:1.9,sun:_s.set(_s.x*.5+.5,_s.y*.5+.5,on*(w?.25:.5)*(1-.6*env.fog)),speed:mode==='race'&&intro<=0&&!me.fin&&!reduced?cl((me.bo>0?.75:0)+((me.v||0)-46)/70,0,1):0,dof:dofW*(HQ?1:.7),focus,wet:mode==='race'&&!me.fin?cl(me.wetT*1.2,0,1):0})}
// --- Interface
let mT,tT;function msg(t,d){$('msg').textContent=t;$('msg').classList.add('on');clearTimeout(mT);mT=setTimeout(()=>$('msg').classList.remove('on'),d*1000)}
function tip(t){$('tip').textContent=t;$('tip').classList.add('on');clearTimeout(tT);tT=setTimeout(()=>$('tip').classList.remove('on'),2100)}
const fmt=t=>(t/60|0)+':'+(t%60<10?'0':'')+(t%60).toFixed(2).replace('.',',');
const mx=$('map').getContext('2d'),mp=(x,z)=>[120+x*.54,146+z*.54];const mapB=document.createElement('canvas');mapB.width=mapB.height=240;{const x=mapB.getContext('2d');x.lineJoin='round';const path=()=>{x.beginPath();TRACK.P.forEach((p,i)=>x[i?'lineTo':'moveTo'](...mp(p.x,p.z)));x.closePath()};const a=mp(-BASIN.x,0);x.fillStyle='rgba(15,111,124,.55)';x.fillRect(a[0],a[1],BASIN.x*1.08,BASIN.z1*.54);path();x.strokeStyle='rgba(18,40,50,.8)';x.lineWidth=20;x.stroke();path();x.strokeStyle='#ffe9c2';x.lineWidth=11;x.stroke();const s=mp(TRACK.P[0].x,TRACK.P[0].z);x.fillStyle='#8e1f3c';x.fillRect(s[0]-2,s[1]-8,5,16)}
const last={};const set=(k,v,f)=>{if(last[k]!==v){last[k]=v;f(v)}};
function hud(){const k=me;set('r',k.rank,r=>$('pos').innerHTML=r+'<small>'+(r===1?'er':'e')+'</small>');set('l',cl(k.lap,1,LAPS)+fmt(raceT).slice(0,-1),()=>$('lap').innerHTML='Tour '+cl(k.lap,1,LAPS)+'/'+LAPS+'<br>'+fmt(k.fin||raceT));
 const c=CYCLE[cycI];set('c',c.id,()=>{$('cyc').className=c.id;$('cyc').firstElementChild.textContent=c.n});$('cyc').lastElementChild.firstElementChild.style.transform='scaleX('+(1-cycT/c.t)+')';
 const roll=k.itT>0&&k.it,it=roll?Object.keys(ICON)[time*14%4|0]:k.it;set('i',it||'',v=>{$('bI').innerHTML=(v?ICON[v]:'Objet')+'<kbd>E</kbd>'});set('io',!!k.it&&!roll,v=>{$('bI').classList.toggle('ok',v);if(v)tip(ITEMN[k.it])});
 $('bP').style.setProperty('--p',k.pw);$('bP').classList.toggle('ok',k.pw>=1);$('bF').style.setProperty('--p',k.ga);$('bF').classList.toggle('ok',k.l===1||(k.ga>=.3&&env.wet>.95&&env.fog<.1&&inBasin(k.x,k.z)));
 set('fl',k.l,v=>$('bF').firstChild.textContent=v?'Surface':'Reflet');const cg=k.dr?cl(k.ch/2.5,0,1):0;$('bD').style.setProperty('--p',cg);$('bD').style.setProperty('--rc',k.ch>2.5?'#ff5a73':k.ch>1.45?'#ffbe3d':'#7fe3e6');
 $('beret').classList.toggle('on',k.bl>0&&!k.fin);$('stick').lastElementChild.style.transform='translateX('+(touch.st*32)+'px)';
 mx.clearRect(0,0,240,240);mx.drawImage(mapB,0,0);if(tramV){const a=mp(tram.position.x,TRAMZ);if(a[0]>0&&a[0]<240){mx.fillStyle='#fff';mx.fillRect(a[0]-22,a[1]-3,44,6)}}for(const o of[...K.filter(o=>o!==k),k]){const a=mp(o.x,o.z);mx.beginPath();mx.arc(a[0],a[1],o===k?10:8,0,TAU);mx.fillStyle=o.l===k.l?o.def.col:'#12303a';mx.fill();mx.lineWidth=o===k?4:3;mx.strokeStyle=o.l===k.l?'#fff':o.def.col;mx.stroke()}}
const show=o=>{for(const i of['menu','hud','end','pause','cine'])$(i).hidden=!o.includes(i)};
function lineup(){mode='menu';K=ALL.slice();show(['menu']);env.wet=1;env.fog=0;view=0;K.forEach((k,i)=>Object.assign(k,{x:-34+i*7.5,z:58,y:0,vy:0,h:.42,l:0,v:0,dr:0,st:0,bo:0,sp:0,ft:1,yaw:0,tilt:0,pwOn:0,bl:0,shield:0,stone:0,inv:0}));for(const s of[...SHOTS,...GOO])scene.remove(s.e);SHOTS=[];GOO=[];cp.set(ALL[sel].x,6,80);ct.set(ALL[sel].x,1.5,58);pick(sel)}
function pick(i){sel=i;me=ALL[i];store.set('sel',i);const d=PILOTS[i];$('tabs').innerHTML=PILOTS.map((p,j)=>`<button aria-pressed="${j===i}" data-i="${j}">${p.name}</button>`).join('')+'<button data-i="-1">Au hasard</button>';$('who').firstElementChild.textContent=d.full;$('who').lastElementChild.innerHTML=`${d.txt} <b>${d.pow} :</b> ${d.ptxt}`;
 $('stats').innerHTML=['Vitesse','Départ','Maniabilité','Poids'].map((n,j)=>`<div class="st"><span>${n}</span><i style="--v:${d.st[j]}%"></i></div>`).join('');AU.fx('pop')}
$('tabs').onclick=e=>{const b=e.target.closest('button');if(b){let i=+b.dataset.i;if(i<0)do i=Math.random()*PILOTS.length|0;while(i===sel);pick(i)}};
const lv=()=>$('lvl').innerHTML=LEVELS.map((l,j)=>`<button aria-pressed="${j===lvl}" data-i="${j}">${l.n}</button>`).join('');lv();$('lvl').onclick=e=>{const b=e.target.closest('button');if(b){lvl=+b.dataset.i;store.set('lvl',lvl);lv()}};
const HELP=isT?'Glisse le pouce à gauche pour tourner. Maintiens Déraper dans les virages, puis relâche pour le turbo. Le dérapage recharge le reflet.':'Flèches ou ZQSD pour rouler. Espace maintenu pour déraper, relâche pour le turbo. F : reflet. E : objet. R : pouvoir. Échap : pause.';$('keys').textContent=$('help').textContent=HELP;
function start(){AU.init();me=ALL[sel];{const o=ALL.filter(k=>k!==me);for(let i=o.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[o[i],o[j]]=[o[j],o[i]]}K=[me,...o];for(const k of ALL)k.m.g.visible=false}reset();mode='race';paused=false;cdn=3.4;intro=reduced?0:INTRO;step.c=0;ch=me.h;fl.t=9;view=0;for(const k in last)delete last[k];show(intro>0?['cine']:['hud']);document.body.classList.toggle('film',intro>0);{const b=$('cine').querySelector('.b');b.firstChild.textContent=me.def.full;b.lastChild.textContent=me.def.pow}if(intro>0){tramV=46;tram.position.x=-190}$('msg').classList.remove('on');document.activeElement&&document.activeElement.blur()}
function finish(){$('end').querySelector('h2').textContent=['','Victoire !','Deuxième place','Troisième place','Quatrième place','Cinquième place','Sixième place','Septième place'][me.rank];$('end').querySelector('ol').innerHTML=[...K].sort((a,b)=>a.rank-b.rank).map(k=>`<li class="${k===me?'me':''}"><span>${k.rank}</span><span>${k.def.full}</span><span>${k.fin?fmt(k.fin):'en piste'}</span></li>`).join('');
 const o=store.get('best',null),nw=!o||me.best<o;if(nw)store.set('best',me.best);$('end').querySelector('p').textContent=`Meilleur tour : ${fmt(me.best)}`+(nw?' (record battu)':` (record : ${fmt(o)})`);show(['end']);AU.fast=false}
const INTRO=8.4,reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;function endIntro(){intro=0;fov=63;ch=me.h;cp.set(0,9,0);document.body.classList.remove('film');show(['hud'])}
function pause(p){if(mode!=='race'||me.fin||intro>0)return;paused=p;show(p?['hud','pause']:['hud'])}
function snd(){AU.set(!AU.on);$('bSnd').querySelector('.w').setAttribute('d',AU.on?'M17 9q2 3 0 6':'M17 9l5 6M22 9l-5 6')}
$('start').onclick=start;$('again').onclick=start;$('back').onclick=lineup;$('quit').onclick=()=>{paused=false;lineup()};$('resume').onclick=()=>pause(false);$('bPause').onclick=()=>pause(!paused);$('bSnd').onclick=()=>{snd();$('bSnd').blur()};
let lt=0,slow=0,nF=0;function frame(t){requestAnimationFrame(frame);if(MK.hold)return;const raw=Math.min(.1,(t-lt)/1000||.016);lt=t;tick(raw);
 // si l'appareil peine, on baisse la définition
 if(mode==='race'&&!paused){nF++;slow+=raw;if(nF===90){if(slow/90>.026&&dprMax>.6){dprMax=Math.max(.6,dprMax*.8);rtK=Math.max(.36,rtK*.85);size()}nF=0;slow=0}}}
function tick(raw,render=true){if(!paused){const n=Math.max(1,Math.ceil(raw/.0168)),d=raw/n;for(let i=0;i<n;i++){const st=mode==='race'&&cdn<=0&&me&&!me.fin&&!auto?input().st:0;if(mode==='race')me.st=st;step(d)}for(const k of K)pose(k,raw)}
 if(mode==='menu'&&HDq.length&&time>.3)ALL.find(k=>k.def.id===HDq[0]).m.upgrade(HDq.shift());if(!paused)camera(raw);if(render)draw();if(mode==='race'&&intro<=0)hud();AU.fast=me.lap===LAPS;AU.frame(mode==='race'&&!paused&&!$('hud').hidden,Math.abs(me.v||0),!!me.dr,me.x!==undefined?wetAt(me):0,me.l===1)}
const MK=window.MK={hold:false,tick,get K(){return K},ALL,hdDone,HDq,env,get me(){return me},get raceT(){return raceT},set auto(v){auto=v},start,pick,flip,power,useItem,back};
$('bQ').textContent='Image : '+(HQ?'cinéma':'fluide');$('bQ').onclick=()=>{store.set('hq',HQ?0:1);location.reload()};
lineup();$('start').disabled=false;$('start').textContent='Courir';hdNext();requestAnimationFrame(frame);
