// Dune du Pilat : l'océan côté -z, la crête, puis la forêt de pins côté +z. Le terrain est une grille de hauteurs que la piste façonne.
const CRETE=x=>32+9*Math.sin(x*.011+1)+4*Math.sin(x*.031),ZB=-146;
// Relief naturel, sans la piste
function naturel(x,z){const zc=CRETE(x),hc=55+5*Math.sin(x*.009+.6)+BR(x*.012,3)*4,bord=ss(900,520,Math.abs(x));let h;
 if(z<ZB){const o=ZB-z;h=2.7-o*.052;if(o>62)h=Math.max(-9,-.5-(o-62)*.055);const q=(z+415+18*Math.sin(x*.008))/(34+10*BR(x*.01,9)),e=ss(430,250,Math.abs(x+40));h+=Math.exp(-q*q)*10.4*e*(.86+.2*BR(x*.018,5));if(z<-690)h=Math.max(h,-9+ss(-690,-760,z)*12+BR(x*.02,z*.02)*1.2)}
 else if(z<zc){const t=(z-ZB)/(zc-ZB);h=2.7+(hc-2.7)*Math.pow(t*t*(3-2*t)*.45+t*.55,1.12)*L(.5,1,bord)}
 else{const u=z-zc,t=ss(0,74,u);h=L(L(2.7,hc,L(.5,1,bord)),14.5,t*.88+cl(u/74,0,1)*.12)}
 const a=ss(ZB-10,ZB+40,z);h+=BR(x*.021,z*.021)*2.6*a+BR(x*.06+7,z*.06)*.8*a;if(z>zc+80)h+=BR(x*.03,z*.03)*1.6;if(z>330)h+=ss(330,800,z)*8+BR(x*.008,z*.008)*7;return h}
terrain([-246,246],[-196,166],(x,z)=>ss(34,56,z-CRETE(x)+BR(x*.05,z*.05)*13));
// --- Bosses de sable : le vent les pousse en travers de la piste
const MO=[.300,.352,.420,.455,.690,.742].map((f,i)=>({s:f*TRACK.len,d:(i*7.3)%22-11,r:4.6+i%3*.6,h:.95+i%2*.25,v:(i%2?1:-1)*(.8+i%3*.35),x:0,z:0,a:0}));
const moU=MO.map(()=>new THREE.Vector4());const placeMo=()=>MO.forEach((m,i)=>{const p=TRACK.at(m.s,m.d);m.x=p.x;m.z=p.z;m.a=m.h*cl((LIM+2-Math.abs(m.d))/4,0,1);moU[i].set(m.x,m.z,m.r*m.r*.42,m.a)});placeMo();
sol=(x,z)=>{let h=plat(x,z);for(const m of MO){const q=(x-m.x)**2+(z-m.z)**2;if(q<m.r*m.r*3.2)h+=m.a*Math.exp(-q/(m.r*m.r*.42))}return h};
// --- Océan : le niveau monte et descend avec les vagues
const merY=t=>.54+.28*Math.sin(t*.62)+.10*Math.sin(t*1.37+1)+.52*Math.pow(Math.max(0,Math.sin(t*.31+.6)),3);// une grosse vague de temps en temps
mouille=(x,z)=>z>-120?0:cl((uMer.value+.10-plat(x,z))*4,0,1);
// --- Sable
const sandM=new THREE.MeshStandardMaterial({roughness:1});sandM.onBeforeCompile=s=>{Object.assign(s.uniforms,{tC:TC,tN:TN,uT,mo:{value:moU},uV:{value:0},uW:{value:0},vD:{value:new THREE.Vector2(VENT.x,VENT.z).normalize()},uE:uMer});sandM.userData.sh=s;
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 zn;uniform vec4 mo[6];varying vec3 vW,vZ;varying float vB;').replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
 vB=0.;vec2 gm=vec2(0.);for(int i=0;i<6;i++){vec2 d=position.xz-mo[i].xy;float q=dot(d,d);if(q<mo[i].z*7.6){float e=mo[i].w*exp(-q/mo[i].z);vB+=e;gm+=-2.*d/mo[i].z*e;}}objectNormal=normalize(objectNormal/max(objectNormal.y,.2)-vec3(gm.x,0.,gm.y));`)
 .replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.y+=vB;vW=transformed;vZ=zn;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
 ${MAT}varying vec3 vW,vZ;varying float vB;uniform float uT,uV,uE,uW;uniform vec2 vD;float gR,gH;vec3 gE;`)
 .replace('#include <color_fragment>',`vec2 p=vW.xz;float ds=length(vViewPosition),d=abs(vZ.x),pis=1.-smoothstep(${(HALF-1).toFixed(1)},${(HALF+1.5).toFixed(1)},d+(vn(p*.7)-.5)*2.2),rac=(1.-smoothstep(5.,8.5,vZ.y+(vn(p*.5)-.5)*2.))*.7;
 float n1=vn(p*.045),n2=vn(p*.21),n3=vn(p*1.1),n4=vn(p*7.);
 // sable blond, plus roux dans les creux
 vec3 a=mix(vec3(.66,.465,.25),vec3(.90,.70,.425),n1*.55+n2*.45);a*=.90+.13*n3+.10*(n4-.5)*smoothstep(60.,6.,ds)+.16*(h1(floor(p*31.))-.5)*smoothstep(26.,4.,ds);a*=1.+vB*.10;
 // rides du vent : elles s'effacent sous les roues, et avancent quand il souffle
 float ru=dot(p,vec2(.55,.835))*3.3+vn(p*.33)*7.+vn(p*.9)*1.6-uV;float rk=smoothstep(.15,.95,.5+.5*sin(ru))*smoothstep(75.,10.,ds)*(1.-.85*max(pis,rac));gH=rk*.045;a*=.95+.09*rk;
 // piste tassée : ornières et traces de pneus
 float wo=(vn(p*.013)*.7+vn(p*.013+vec2(.31,.17))*.3-.5)*11.,la=(vZ.x+wo)/1.55,lf=abs(fract(la)-.5),or=smoothstep(.26,.10,lf)*smoothstep(.35,.85,vn(vec2(floor(la)*3.7,dot(p,vec2(.021,.017))+floor(la)*.6)));float cr=.5+.5*sin(dot(p,vec2(7.3,6.1)));or*=smoothstep(120.,14.,ds);
 vec3 tas=mix(vec3(.52,.355,.19),vec3(.66,.47,.27),n2);tas*=.92+.16*n3;a=mix(a,tas,max(pis*.80,rac*.55));a*=1.-.15*or*pis*(.75+.25*cr);gH-=or*pis*.030+pis*cr*or*.012;gH+=n3*.05*(1.-.4*pis);
 // sous-bois : aiguilles de pin, fougères, mousse
 float fo=vZ.z*(1.-pis*.82)*(1.-rac);float l0=dot(lc(p/6.,7.),vec3(.333))/.115;vec3 ai=mix(vec3(.17,.088,.040),vec3(.25,.145,.07),n3*.6+n4*.4);ai=mix(ai,vec3(.085,.125,.035)*l0,smoothstep(.46,.68,vn(p*.13+3.)*.6+vn(p*.6)*.4));float lo=smoothstep(170.,330.,p.y);ai=mix(ai,vec3(.055,.085,.030)*(.7+.6*n2),lo);a=mix(a,ai,smoothstep(.25,.75,fo+(n3-.5)*.5));
 a=mix(a,mix(vec3(.40,.27,.15),ai,.45),pis*vZ.z*.75);
 // sable qui file au ras du sol quand le vent se lève
 if(uW>.01){float al=dot(p,vD),ac=dot(p,vec2(-vD.y,vD.x))+vn(p*.05)*5.;float fi=vn(vec2(al*.050-uV*.40,ac*.55))*.6+vn(vec2(al*.11-uV*.95,ac*1.5))*.4;fi=smoothstep(.50,.78,fi)*(1.-vZ.z)*uW;a=mix(a,vec3(.86,.68,.44),fi*.62);gH*=1.-fi*.8;}
 // estran : sable mouillé, liseré d'écume abandonné
 float e=vW.y-uE,we=smoothstep(1.35,.12,e+(n2-.5)*.5)*step(p.y,-120.);a*=mix(vec3(1.),vec3(.40,.38,.38),we);gH*=1.-.8*we;gR=mix(.95,.17,smoothstep(.55,1.,we));gR=mix(gR,.62,we*(1.-smoothstep(.55,1.,we)));
 if(p.y<-690.)a=mix(vec3(.05,.085,.035),a,smoothstep(3.2,1.6,vW.y));
 diffuseColor.rgb=a;gE=vec3(0.);`)
 .replace('#include <roughnessmap_fragment>','float roughnessFactor=gR;')
 .replace('#include <normal_fragment_maps>','{vec3 sx=dFdx(vViewPosition),sy=dFdy(vViewPosition);vec3 r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);vec3 gg=sign(dt)*(dFdx(gH)*r1+dFdy(gH)*r2);float l2=length(gg),ad=abs(dt);if(ad>1e-10&&l2==l2){gg*=min(1.,ad*.7/max(l2,1e-12));normal=normalize(ad*normal+gg*smoothstep(110.,14.,length(vViewPosition)));}}')};
nappe(sandM);ocean(-120);
const PINS=[[.497,4.5],[.545,-5],[.592,3.5]];
// --- Pins maritimes : long fût écailleux, houppier en touffes d'aiguilles
{const{nT,bM,fM,make}=pinsMaritimes();
 const pres=[],loin=[];const libre=(x,z)=>{const[,d,d2]=mk(x,z);return Math.abs(d)>LIM+3.5&&d2>12};
 for(let i=0,n=0;i<4000&&n<(HQ?330:200);i++){const x=(rnd()*2-1)*290,z=84+rnd()*110;if(z-CRETE(x)<44+rnd()*16||!libre(x,z))continue;if(pres.some(p=>(p[0]-x)**2+(p[1]-z)**2<20))continue;pres.push([x,z]);n++}
 for(let i=0;i<(HQ?1500:700);i++){const u=Math.pow(rnd(),1.6),x=(rnd()*2-1)*(300+u*900),z=188+u*820;loin.push([x,z])}for(let i=0;i<260;i++){const q=rnd()<.5?-1:1;loin.push([q*(300+rnd()*560),84+rnd()*130])}
 const met=(list,k,ombre,s0)=>k.forEach((g,j)=>{const m=new THREE.InstancedMesh(g,j?fM:bM,list.length),d=new THREE.Object3D(),c=new THREE.Color();list.forEach((p,n)=>{d.position.set(p[0],plat(p[0],p[1])-.3,p[1]);d.rotation.set((rnd()-.5)*.09,n*2.1,(rnd()-.5)*.09);d.scale.setScalar(s0*(.78+rnd()*.46));d.updateMatrix();m.setMatrixAt(n,d.matrix);const v=.8+rnd()*.35;m.setColorAt(n,c.setRGB(v,v,v*.95))});m.frustumCulled=false;m.castShadow=ombre;m.receiveShadow=ombre&&!j;if(j&&ombre)m.customDepthMaterial=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:nT,alphaTest:.34});scene.add(m)});
 const mi=pres.length>>1;for(const[f,o]of PINS){const p=TRACK.at(f*TRACK.len,o);pres.unshift([p.x,p.z])}met(pres.slice(0,mi),make(25,HQ?250:120,HQ?2.5:3.3,8),true,1);met(pres.slice(mi),make(21,HQ?220:110,HQ?2.4:3.2,8),true,1);met(loin,make(24,HQ?46:30,5.4,4),false,1);
 // fougères et jeunes pousses du sous-bois
 const g=fougere();
 const l=[];for(let i=0;i<3000&&l.length<(HQ?420:160);i++){const x=(rnd()*2-1)*280,z=80+rnd()*100;if(z-CRETE(x)<42||!libre(x,z))continue;l.push([x,z])}const m=new THREE.InstancedMesh(g,fM,l.length),d=new THREE.Object3D();l.forEach((p,n)=>{d.position.set(p[0],plat(p[0],p[1])-.1,p[1]);d.rotation.y=n;d.scale.setScalar(.7+rnd()*.9);d.updateMatrix();m.setMatrixAt(n,d.matrix)});m.frustumCulled=false;m.receiveShadow=true;scene.add(m)}
// --- Ganivelles : les clôtures de châtaignier qui retiennent le sable. Bouées côté mer.
{const g=new Mix('woodv'),n=HQ?11:7,W=3.7;for(let i=0;i<n;i++){const x=(i-(n-1)/2)*W/n,h=1.55+rnd()*.35;g.add(new THREE.CylinderGeometry(.045,.06,h,4,1,true),i%3?'#9c8566':'#b09a78',{x,y:h/2-.15,rz:(rnd()-.5)*.10,rx:(rnd()-.5)*.08,g:.3})}for(const y of[.45,1.12])g.add(G.box(W,.035,.035),'#6b747a',{y,g:0,m:'iron'});g.add(new THREE.CylinderGeometry(.09,.11,2.1,6),'#7d6446',{x:-W/2,y:.85,g:.3});
 const fe=[],bo=[];for(let s=0;s<TRACK.len;s+=W*.97)for(const q of[-1,1]){const a=TRACK.at(s,q*(LIM+1.3)),b=TRACK.at(s+W*.97,q*(LIM+1.3));const[,d,d2]=mk(a.x,a.z);if(Math.abs(d)<LIM+.6||d2<11)continue;if(a.z<-186||(q<0&&a.z<-176&&sol(a.x,a.z)<1.3)){if((s/W/.97|0)%4===0)bo.push([a.x,a.z]);continue}fe.push([a,b])}
 for(let i=2;i<25;i++)for(const q of[-1,1]){const r=RAC[i],r2=RAC[i+1]||r,f=u=>({x:u.x-CUZ*q*9.4,z:u.z+CUX*q*9.4}),a=f(r),b=f(r2);if(Math.abs(mk(a.x,a.z)[1])<LIM+1||Math.abs(mk(b.x,b.z)[1])<LIM+1)continue;fe.push([a,b])}
 const m=new THREE.InstancedMesh(g.geo(),solid,fe.length),d=new THREE.Object3D();d.rotation.order='YXZ';fe.forEach(([a,b],i)=>{const x=(a.x+b.x)/2,z=(a.z+b.z)/2,ya=plat(a.x,a.z),yb=plat(b.x,b.z),dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz);d.position.set(x,(ya+yb)/2-.05,z);d.rotation.set((rnd()-.5)*.14,Math.atan2(-dz,dx),Math.atan2(yb-ya,l));d.scale.set(l/W,1,1);d.updateMatrix();m.setMatrixAt(i,d.matrix)});m.castShadow=m.receiveShadow=true;m.frustumCulled=false;scene.add(m);
 const bg=new Mix('paint');bg.add(G.sph(.62,14),'#e8622c',{y:.35,sy:1.15});bg.add(G.cyl(.64,.64,.16,16),'#f3ecdd',{y:.38,g:0});bg.add(G.cyl(.05,.05,1.3,6),'#30363a',{y:1.4,g:0});bg.add(G.box(.55,.34,.03),'#f0b22e',{x:.28,y:1.85,g:0,m:'cloth'});const bm=new THREE.InstancedMesh(bg.geo(),solid,bo.length);bm.frustumCulled=false;bm.castShadow=true;scene.add(bm);bm.userData.l=bo;merM.userData.b=bm}
arche();
// Panneaux de virage
{const g=new THREE.PlaneGeometry(9,3.4),m=board(chevT),m2=board(chevT.clone());m2.map.needsUpdate=true;m2.map.wrapS=THREE.RepeatWrapping;m2.map.repeat.x=-1;const po=new Mix('wood');for(let s=0;s<TRACK.len;s+=15){const p=TRACK.at(s);if(Math.abs(p.k)<.018)continue;const o=p.k>0?-1:1,q=TRACK.at(s+6,o*(LIM+3.6)),[,d,d2]=mk(q.x,q.z);if(d2<14||Math.abs(d)<LIM+2)continue;const y=plat(q.x,q.z),e=new THREE.Mesh(g,p.k>0?m:m2);e.position.set(q.x,y+3.7,q.z);e.rotation.y=q.h+PI;e.castShadow=true;scene.add(e);for(const r of[-3,3]){const x=q.x+Math.cos(q.h)*r,z=q.z-Math.sin(q.h)*r;po.add(G.cyl(.15,.17,5.4,8),'#7d6446',{x,y:plat(x,z)+1.9,z})}}const e=po.mesh(solid);e.castShadow=true;scene.add(e)}
// --- Mobilier
const st=new Mix('wood'),tis=new Mix('cloth'),bt=new Mix('stone');
// l'escalier de la dune, côté forêt
{const x0=-62,zc=CRETE(x0);for(let z=zc+3;z<zc+82;z+=.95){const y=plat(x0,z);if(Math.abs(mk(x0,z)[1])<LIM+3)break;st.add(G.box(3.4,.14,.72),'#b39468',{x:x0,y:y+.32,z});if(Math.round(z/.95)%4===0)for(const q of[-1,1]){st.add(G.cyl(.09,.09,2,6),'#8a6f4c',{x:x0+q*1.8,y:y+1.05,z});st.add(G.box(.10,.12,4.2),'#a5865c',{x:x0+q*1.8,y:y+1.75-.2,z:z+1.6,rx:Math.atan((y-plat(x0,z+3.8))/3.8)})}}}
// parasols, serviettes, planches sur la plage haute
{const C=['#e8682c','#17818a','#c22f3a','#f0b22e','#1d5a9c','#f3ecdd'];for(let i=0;i<30;i++){const x=-215+i*14.4+rnd()*6,z=-141+rnd()*11;if(Math.abs(mk(x,z)[1])<LIM+4)continue;const y=plat(x,z),a=C[i%6],b=C[(i+5)%6==i%6?0:5];st.add(G.cyl(.05,.05,3.4,6),'#d8cdb8',{x,y:y+1.6,z,rz:.12});for(let k=0;k<8;k++){const g=new THREE.ConeGeometry(1.75,.62,3,1,true,k/8*TAU,TAU/8);tis.add(g,k%2?a:b,{x:x-.36,y:y+3.25,z,rz:.12,g:0})}for(let k=0;k<2;k++)tis.add(G.rb(1.1,.05,2.3,.02),C[(i+k*2+1)%6],{x:x+1.8+k*1.6,y:plat(x+1.8+k*1.6,z+.6)+.05,z:z+.6,ry:.2+rnd()*.5,g:0});if(i%3===0){const xx=x-2.4,yy=plat(xx,z);tis.add(G.sph(1,16),C[(i+2)%6],{x:xx,y:yy+1.7,z:z+1,sx:.34,sy:1.95,sz:.06,rz:.12,ry:.5,g:.1,m:'paint'})}if(i%4===1){tis.add(G.sph(.34,14),'#f3ecdd',{x:x+3.2,y:plat(x+3.2,z-1)+.32,z:z-1,m:'paint'})}}}
// poste de secours
{const x=40,z=-136,y=plat(x,z);for(const q of[-1,1])for(const r of[-1,1])st.add(G.cyl(.16,.18,4.6,8),'#8a6f4c',{x:x+q*1.9,y:y+1.9,z:z+r*1.6});st.add(G.box(5,.25,4.4),'#b39468',{x,y:y+4.1,z});st.add(G.box(3.6,2.5,3),'#f3ecdd',{x,y:y+5.5,z:z+.3,m:'paint',g:.1});st.add(G.box(2.6,1.0,.1),'#1c1a1a',{x,y:y+5.8,z:z-1.25,g:0});st.add(G.frus(4.8,1.1,4.4,.25),'#c22f3a',{x,y:y+7.3,z:z+.2,m:'paint'});for(let i=0;i<9;i++)st.add(G.box(1.1,.1,.35),'#b39468',{x:x+2.9+i*.30,y:y+3.9-i*.47,z,g:0});st.add(G.cyl(.06,.08,6,6),'#d5dade',{x:x-2.3,y:y+7,z:z-1.8,m:'steel'});tis.add(G.box(1.9,1.1,.04),'#2f8f4e',{x:x-1.3,y:y+9.3,z:z-1.8,g:0})}
// deux barques et une pinasse au mouillage, cabanes tchanquées sur leurs pilotis
const flot=[];{const coque=(L0,c1,c2)=>{const m=new Mix('paint'),g=new THREE.SphereGeometry(1,26,14,0,TAU,PI/2,PI/2),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i);p.setXYZ(i,x*L0,Math.max(y,-.55)*1.0+Math.pow(Math.abs(x),3)*.75,p.getZ(i)*1.25*(1-.25*x*x))}g.computeVertexNormals();m.add(g,c1,{g:.1});m.add(G.box(L0*1.5,.08,1.9),c2,{y:-.12,g:0,m:'wood'});for(const x of[-.5,0,.5])m.add(G.box(.45,.1,2.1),'#c9a877',{x:x*L0,y:.14,g:0,m:'wood'});return m};
 for(const[x,z,r,L0,a,b]of[[-120,-232,.5,5,'#1d5a9c','#f3ecdd'],[110,-240,-.7,5.6,'#17818a','#f3ecdd'],[20,-262,2.2,7.4,'#e8682c','#f3ecdd'],[-210,-262,1.1,5,'#c22f3a','#f3ecdd'],[215,-250,.2,6,'#f0b22e','#f3ecdd']]){const m=coque(L0,a,b);if(L0>7){m.add(G.box(2.4,1.3,1.5),'#f3ecdd',{x:-1.4,y:.8,g:.1});m.add(G.box(2.8,.12,1.9),'#1d5a9c',{x:-1.4,y:1.5,g:0})}const e=m.mesh(solid);e.material=solid.clone();e.material.onBeforeCompile=solid.onBeforeCompile;e.material.side=THREE.DoubleSide;e.position.set(x,0,z);e.rotation.y=r;scene.add(e);flot.push([e,x*.1])}
 for(const[x,z,r]of[[205,-318,.5],[262,-300,-.4]]){const y=0,c=Math.cos(r),s=Math.sin(r),P=(a,b)=>({x:x+a*c+b*s,z:z-a*s+b*c});for(const a of[-4,0,4])for(const b of[-3.2,3.2]){const p=P(a,b);st.add(G.cyl(.22,.26,13,8),'#4a3d31',{...p,y:y+1})}st.add(G.box(12.5,.4,10),'#a5865c',{x,y:y+7.2,z,ry:r});st.add(G.box(8.6,4,6.4),x<230?'#f3ecdd':'#8c5a3a',{x,y:y+9.4,z,ry:r,m:'wood',g:.15});st.add(G.prism(8.4,2.7,10.6),'#a8432f',{x,y:y+11.4,z,ry:r+PI/2,m:'stone'});for(const a of[-2.6,0,2.6]){const p=P(a,-3.24);st.add(G.box(1.1,1.7,.1),'#2f6f8f',{...p,y:y+9.6,ry:r,g:0,m:'paint'})}for(const a of[-6,-3,0,3,6])for(const b of[-4.9,4.9]){const p=P(a,b);st.add(G.box(.12,1.3,.12),'#f3ecdd',{...p,y:y+8,ry:r,g:0})}for(const b of[-4.9,4.9]){const p=P(0,b);st.add(G.box(12.4,.12,.12),'#f3ecdd',{...p,y:y+8.6,ry:r,g:0})}}
 // phare du Cap Ferret, de l'autre côté des passes
 {const x=-330,z=-770,y=plat(x,z);bt.add(G.cyl(3.0,4.4,48,20),'#f1ece0',{x,y:y+24,z,g:.05});bt.add(G.cyl(3.4,3.4,9,20),'#c22f3a',{x,y:y+50,z,g:0,m:'paint'});bt.add(G.cyl(4.2,4.2,.8,20),'#30363a',{x,y:y+54.6,z,g:0});bt.add(G.cyl(2.2,2.2,4,14),'#fff3c4',{x,y:y+57,z,g:0});bt.add(G.cone(2.8,3,14),'#c22f3a',{x,y:y+60.4,z,m:'paint'})}}
// --- Obstacles : blockhaus basculés sur la plage, pins au milieu du chemin forestier
const RAMP={s:TRACK.near(118*S,-206*S).s,o:0,w:6.5};
{const hz=(f,o,r)=>{const p=TRACK.at(f*TRACK.len,o);HAZ.push({...p,w:2,r});return p};
 for(const[f,o,ry,rx,rz]of[[.030,-6.5,.5,.16,.20],[.955,7,-.8,-.12,-.24]]){const p=hz(f,o,2.7),y=plat(p.x,p.z);bt.add(G.rb(6.2,3.4,4.8,.35,2),'#9a9484',{x:p.x,y:y+.9,z:p.z,ry,rx,rz,g:.4});bt.add(G.rb(6.6,.7,5.2,.2,2),'#8b8576',{x:p.x+Math.sin(rz)*-1.6,y:y+2.5,z:p.z,ry,rx,rz,g:.2});bt.add(G.box(2.4,.55,.4),'#1c1a18',{x:p.x+Math.sin(ry)*2.45,y:y+1.35,z:p.z+Math.cos(ry)*2.45,ry,rx,rz,g:0})}
 for(const[f,o]of PINS){const p=hz(f,o,1.5),y=plat(p.x,p.z);for(let j=0;j<2;j++)for(let i=0;i<9;i++){const a=(i+j*.5)/9*TAU;bt.add(G.tor(.40,.17),i%2?'#c22f3a':'#f3ecdd',{x:p.x+Math.cos(a)*1.12,y:y+.45+j*.62,z:p.z+Math.sin(a)*1.12,ry:-a+PI/2,g:0,m:'rubber'})}}
 const pd=(f,o)=>{const p=TRACK.at(f*TRACK.len,o);pad(p.x,p.z,p.h,2)};pd(.012,4);pd(.335,-4);pd(.565,-3);pd(.655,3);pd(.80,-3);{const r=RAC[9];pad(r.x,r.z,Math.atan2(CUX,CUZ),2)}
 // drapeaux à l'entrée du raccourci
 for(const q of[-1,1])for(const i of[1,3]){const r=RAC[i],x=r.x-CUZ*q*9.4,z=r.z+CUX*q*9.4,y=plat(x,z);st.add(G.cyl(.07,.09,6,6),'#d8cdb8',{x,y:y+2.8,z,m:'steel'});tis.add(new THREE.BoxGeometry(1.1,3.4,.05),q>0?'#17818a':'#e8682c',{x:x+.55,y:y+4,z,g:0})}
}
tremplin(RAMP);
for(const m of[st,tis,bt]){const e=m.mesh(solid);e.castShadow=e.receiveShadow=true;scene.add(e)}
// Éléments propres à Bordeaux, absents ici
const TRL=0,tram=new THREE.Group(),xl=new THREE.MeshStandardMaterial(),water=new THREE.Object3D(),mist=[];
// --- Menu et plans d'ouverture
const MENU={x:-70,z:-128};
const FILM=(t,por,e)=>{if(t<3){const u=t/3;return[[L(-150,-40,u),L(26,40,e(u)),L(-300,-262,u)],[L(-20,20,u),L(20,26,u),10],por?66:44,240,.2]}const u=(t-3)/2.4,x=L(-118,-96,u),z=CRETE(x)-2;return[[x,plat(x,z)+2.6,z],[L(60,110,u),plat(60,20)+L(6,12,u),L(-30,10,u)],por?70:50,90,.35]};
surMonde=()=>{};
// --- Vent : il pousse les karts, déplace les bosses et soulève le sable
const VENT={x:.42,z:.907};let raf=0;
function souffle(dt){const v=env.vent;if(v<.02)return;raf+=dt;const g=v*(.65+.35*Math.sin(raf*1.7)+.25*Math.sin(raf*3.9+1));
 for(const k of K){const ab=ss(70,100,k.z-CRETE(k.x)+20)*.9;const a=g*11*(1-ab)/Math.sqrt(k.def.mass)*(k.y>.3?1.5:1);k.vx+=VENT.x*a*dt;k.vz+=VENT.z*a*dt}
 for(const m of MO){m.d+=m.v*dt*v*3.2;if(m.d>LIM+2)m.d=-LIM-2;else if(m.d<-LIM-2)m.d=LIM+2}placeMo();if(sandM.userData.sh)sandM.userData.sh.uniforms.uV.value+=dt*v*2.6;
 if(me.z-CRETE(me.x)<60)for(let n=dt*(HQ?170:80)*v+RD();n>1;n--){const a=RD()*TAU,r=4+RD()*34,x=me.x+me.vx*.5+Math.cos(a)*r,z=me.z+me.vz*.5+Math.sin(a)*r,s=17+RD()*16;puff(x,.1+Math.pow(RD(),2)*2.6,z,VENT.x*s,(RD()-.4)*1.2,VENT.z*s,'sable',.05+RD()*.09,.9,0,0)}}
// --- Vie du décor : vagues, barques, parapentes, mouettes
let ailes=null;const _dm=new THREE.Matrix4();
function vivre(dt){if(sandM.userData.sh)sandM.userData.sh.uniforms.uW.value=env.vent;uMer.value=merY(time);merM.userData.e.position.y=uMer.value;const b=merM.userData.b;b.userData.l.forEach((p,i)=>{const y=Math.max(uMer.value-.25,plat(p[0],p[1])-.15)+Math.sin(time*1.6+i)*.06;b.setMatrixAt(i,_dm.makeTranslation(p[0],y,p[1]))});b.instanceMatrix.needsUpdate=true;
 for(const[e,q]of flot){e.position.y=uMer.value+.35+Math.sin(time*1.1+q)*.12;e.rotation.z=Math.sin(time*.9+q)*.05;e.rotation.x=Math.sin(time*1.3+q)*.06}
 if(!ailes){ailes=[];planches();ailes.m=mouettes()
  const pil=new Mix('cloth');pil.add(G.sph(.5,12),'#e8682c',{y:2.2,sy:1.4});pil.add(G.sph(.34,12),'#f3ecdd',{y:3.05,m:'paint'});pil.add(G.rb(.8,.6,1.5,.2),'#23282d',{y:1.6,z:.3});const pg=pil.geo();for(let i=0;i<(HQ?6:4);i++){const o=new THREE.Group();const a=new THREE.Mesh(aileG,aileM);o.add(a,new THREE.Mesh(pg,toy));o.scale.setScalar(1.5);scene.add(o);ailes.push({o,p:rnd()*TAU,v:.045+rnd()*.03,r:70+rnd()*90,y:70+i*6+rnd()*6,x:-130+i*52})}}
 for(const a of ailes){const t=time*a.v*TAU*.4+a.p,x=a.x+Math.sin(t)*a.r,z=CRETE(a.x)-18+Math.sin(t*2)*24,vx=Math.cos(t)*a.r,vz=Math.cos(t*2)*48;a.o.position.set(x,a.y+Math.sin(time*.4+a.p)*4,z);a.o.rotation.set(0,Math.atan2(vx,vz),Math.sin(t*1.5)*-.22)}
 volMouettes(ailes.m,-60,-205)}
