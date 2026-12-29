// Pilote articulé : 12 os, bras en cinématique inverse sur le volant, gestes, et chute libre (ragdoll) quand il est éjecté.
const OS=['pel','che','shL','elL','wrL','shR','elR','wrR','hiL','knL','hiR','knR'],PAR=[-1,0,1,2,3,1,5,6,0,8,0,10];
// Points de la chute et os qui les porte
const PTS_RD=['pel','che','nk','hd','shL','shR','elL','elR','wrL','wrR','hiL','hiR','knL','knR','anL','anR'],PT_OS=[0,1,1,1,1,1,2,5,3,6,0,0,8,10,9,11],PT_R=[.24,.24,.16,.24,.14,.14,.09,.09,.08,.08,.16,.16,.1,.1,.09,.09];
// [a, b, mini, maxi] en fraction de la longueur de repos : 1–1 = os rigide, sinon butée d'articulation
const LIENS=[[0,1,1,1],[1,2,1,1],[2,4,1,1],[2,5,1,1],[4,5,1,1],[1,4,1,1],[1,5,1,1],[0,10,1,1],[0,11,1,1],[10,11,1,1],[10,1,1,1],[11,1,1,1],[0,2,.86,1.02],[10,4,.84,1.06],[11,5,.84,1.06],[2,3,1,1],[3,1,.9,1.02],[3,4,.72,1.3],[3,5,.72,1.3],[4,6,1,1],[5,7,1,1],[6,8,1,1],[7,9,1,1],[10,12,1,1],[11,13,1,1],[12,14,1,1],[13,15,1,1],[6,7,.45,9],[12,13,.4,9],[12,1,.6,9],[13,1,.6,9]];
const w_a=new V3(),w_b=new V3(),w_c=new V3(),w_e=new V3(),w_f=new V3(),w_g=new V3(),w_q=new THREE.Quaternion(),w_r=new THREE.Quaternion(),w_m=new THREE.Matrix4(),w_E=new THREE.Euler();
function repere(x,y,o){w_e.copy(x).normalize();w_g.crossVectors(w_e,y).normalize();w_f.crossVectors(w_g,w_e);return o.setFromRotationMatrix(w_m.makeBasis(w_e,w_f,w_g))}
function ossature(J,crane,drv,vol){const V=OS.map(n=>new V3(...J[n])),b=OS.map(()=>new THREE.Bone());
 OS.forEach((n,i)=>{const p=PAR[i];b[i].position.copy(V[i]);if(p>=0){b[i].position.sub(V[p]);b[p].add(b[i])}});b[0].updateMatrixWorld(true);
 const sk=new THREE.Skeleton(b);drv.add(b[0]);const P=PTS_RD.map(n=>n==='hd'?new V3(0,crane[1]-.35,crane[2]):new V3(...J[n])),dir=(a,c)=>V[c].clone().sub(V[a]).normalize();
 const R={b,V,sk,P,pl:P.map((p,i)=>p.clone().sub(V[PT_OS[i]])),q:b.map(()=>new THREE.Quaternion()),c:b.map(()=>new THREE.Quaternion()),cp:new V3(),ch:new THREE.Quaternion(),
  bras:[2,5].map(i=>({i,l1:V[i].distanceTo(V[i+1]),l2:V[i+1].distanceTo(V[i+2]),du:dir(i,i+1),df:dir(i+1,i+2),g:i===2?1:-1,w:V[i+2].clone().sub(vol?vol.position:V[i+2])})),vc:vol?vol.position.clone():null,ax:new V3(0,-Math.sin(.55),Math.cos(.55)),
  jambe:[8,10].map((i,n)=>({i,p:n?11:10,du:dir(i,i+1),df:P[n?15:14].clone().sub(V[i+1]).normalize()})),fp:new THREE.Quaternion(),fc:new THREE.Quaternion(),dt:P[3].clone().sub(P[2]).normalize(),L:LIENS.map(([a,c,lo,hi])=>{const d=P[a].distanceTo(P[c]);return[a,c,d*lo,d*hi]}),
  rd:{on:0,t:0,p:new Float64Array(48),o:new Float64Array(48),pd:.0167}};
 // butées de flexion : coude et genou ne se replient jamais complètement
 for(const[a,m,c,k]of[[4,6,8,.42],[5,7,9,.42],[10,12,14,.45],[11,13,15,.45]]){const l=P[a].distanceTo(P[m])+P[m].distanceTo(P[c]);R.L.push([a,c,l*k,l])}
 repere(w_a.subVectors(P[10],P[11]),w_b.subVectors(P[1],P[0]),R.fp).invert();repere(w_a.subVectors(P[4],P[5]),w_b.subVectors(P[2],P[1]),R.fc).invert();return R}
// Orientations « absolues » (repère du siège) → rotations locales des os
function poser(R){for(let i=0;i<12;i++){const p=PAR[i];if(p<0)R.b[i].quaternion.copy(R.q[i]);else R.b[i].quaternion.copy(R.q[p]).invert().multiply(R.q[i])}}
// Gestes : poing levé, lancer, bras en l'air. T en secondes.
function geste(k,ty,T=.9,s){const g=k.ge;g.ty=ty;g.t=0;g.T=T*(.9+Math.random()*.2);g.s=s||(Math.random()<.5?1:-1);g.p=Math.random()*6}
const gestes=(k,B,o)=>{const g=k.ge;if(g.t>=g.T||!(g.ty==='deux'||g.ty==='vol'||g.s===B.g))return 0;const u=g.t/g.T,L0=B.l1+B.l2;let w=Math.min(1,u*5,(1-u)*4);w=w*w*(3-2*w);
 if(g.ty==='vol'){o.set(B.g*.36*L0,(.80+(k.st||0)*B.g*.22)*L0,.10*L0)}else if(g.ty==='lancer'){const a=-.7+2.5*u*u*(3-2*u);o.set(B.g*.32*L0,Math.cos(a)*.92*L0,Math.sin(a)*.92*L0)}else{const s=Math.sin(g.t*15+g.p)*.10;o.set(B.g*(.34+s*.7)*L0,(.86+s*.8)*L0,.16*L0)}return w};
function anime(k,dt){const m=k.m,R=m.os;if(!R)return;const S=k.S,rd=R.rd;k.ge.t+=dt;if(rd.on===1){chutePose(k);return}
 const st=k.st||0,v=Math.max(0,k.v||0),q=R.q,air=k.y>.4,f=cl(v/50,0,1.2);
 // buste : il plonge dans le virage, recule à l'accélération, plonge au freinage, encaisse les chocs
 rs(S,0,.02+.07*f-Math.tanh((k.ax||0)/45)*.17+(air?-.10:0)+(v<4?Math.sin(time*1.7+k.i)*.012:0),95,12,dt);rs(S,1,-st*.13-(k.dr||0)*.10,80,13,dt);rs(S,2,(st*.17+(k.dr||0)*.13)*(.35+.65*Math.min(1,f*1.4)),88,11,dt);
 S[0]=cl(S[0],-.42,.5);S[4]=cl(S[4],-.5,.5);w_E.set(S[0],S[2],S[4],'YXZ');q[0].identity();q[1].setFromEuler(w_E);
 const an=m.vol?m.vol.spin.rotation.z:0;w_r.setFromAxisAngle(R.ax,an);
 for(const B of R.bras){const i=B.i,l=B.l1+B.l2;w_c.copy(R.V[i]).sub(R.V[1]).applyQuaternion(q[1]).add(R.V[1]);// épaule
  if(R.vc)w_a.copy(B.w).applyQuaternion(w_r).add(R.vc);else w_a.copy(R.V[i+2]);const w=gestes(k,B,w_b);if(w>0)w_a.lerp(w_b.applyQuaternion(q[1]).add(w_c),w);
  w_a.sub(w_c);const D=Math.min(w_a.length(),l*.998);w_a.normalize();w_b.copy(B.du).applyQuaternion(q[1]);w_b.addScaledVector(w_a,-w_b.dot(w_a));if(w_b.lengthSq()<1e-5)w_b.set(B.g,-.3,0);w_b.normalize();
  const A0=(B.l1*B.l1-B.l2*B.l2+D*D)/(2*D),h=Math.sqrt(Math.max(0,B.l1*B.l1-A0*A0));w_e.copy(w_a).multiplyScalar(A0).addScaledVector(w_b,h);// coude, relatif à l'épaule
  w_f.copy(w_a).multiplyScalar(D).sub(w_e).normalize();w_e.normalize();w_g.copy(B.du).applyQuaternion(q[1]);q[i].setFromUnitVectors(w_g,w_e).multiply(q[1]);w_g.copy(B.df).applyQuaternion(q[i]);q[i+1].setFromUnitVectors(w_g,w_f).multiply(q[i]);
  q[i+2].copy(w_r);if(w>0)q[i+2].slerp(q[i+1],w)}
 for(const j of[8,9,10,11])q[j].identity();poser(R);R.b[0].position.copy(R.V[0]);R.b[0].position.y+=cl(S[12]*-.12,-.05,.08);
 // la tête reste à l'horizontale et suit la route
 const h=m.hd.rotation;h.x-=S[0]*.75;h.z-=S[4]*.6;h.y-=S[2]*.5;
 if(rd.on===2){rd.t+=dt;const u=cl(rd.t/.4,0,1),e=u*u*(3-2*u);for(let i=0;i<12;i++){w_q.copy(R.b[i].quaternion);R.b[i].quaternion.copy(R.c[i]).slerp(w_q,e)}w_a.copy(R.b[0].position);R.b[0].position.copy(R.cp).lerp(w_a,e);R.b[0].position.y+=Math.sin(u*PI)*1.6;w_q.copy(m.hd.quaternion);m.hd.quaternion.copy(R.ch).slerp(w_q,e);if(u>=1)rd.on=0}}
// --- Chute : points de Verlet reliés par des os rigides et des butées d'articulation
function chute(k,F,nx,nz,vx,vz){const R=k.m.os;if(!R||mode!=='race')return;if(k!==me&&((k.x-cam.position.x)**2+(k.z-cam.position.z)**2>6400||k.l!==me.l))return;const rd=R.rd,g=k.m.g;g.updateMatrixWorld(true);rd.on=1;rd.t=0;rd.pd=1/60;rd.s=g.scale.x;
 const up=6.2+3.6*F+Math.random()*1.6,w=5+5*F+Math.random()*3,hx=vx*.5+nx*(3+6*F),hz=vz*.5+nz*(3+6*F),hl=Math.hypot(hx,hz)||1,ux=hx/hl,uz=hz/hl,tw=(Math.random()-.5)*7;let cy=0,cx=0,cz=0;
 for(let i=0;i<16;i++){w_a.copy(R.pl[i]).applyMatrix4(R.b[PT_OS[i]].matrixWorld);rd.p.set([w_a.x,w_a.y,w_a.z],i*3);if(i===1){cx=w_a.x;cy=w_a.y;cz=w_a.z}}
 // culbute autour de l'axe horizontal perpendiculaire à la trajectoire, plus une vrille
 for(let i=0;i<16;i++){const j=i*3,x=rd.p[j]-cx,y=rd.p[j+1]-cy,z=rd.p[j+2]-cz,al=x*ux+z*uz,q=i>5?1+(Math.random()-.5)*.8:1,wx=hx+(ux*y*w+z*tw)*q,wy=up-al*w*q,wz=hz+(uz*y*w-x*tw)*q;rd.o[j]=rd.p[j]-wx*rd.pd;rd.o[j+1]=rd.p[j+1]-wy*rd.pd;rd.o[j+2]=rd.p[j+2]-wz*rd.pd}}
function chuteStep(k,dt){const R=k.m.os,rd=R&&R.rd;if(!rd||rd.on!==1||dt<=0)return;const p=rd.p,o=rd.o,s=rd.s,r=dt/rd.pd,a=.995,gy=26*dt*dt;rd.pd=dt;rd.t+=dt;
 for(let j=0;j<48;j+=3){const x=p[j],y=p[j+1],z=p[j+2];p[j]+=(x-o[j])*r*a;p[j+1]+=(y-o[j+1])*r*a-gy;p[j+2]+=(z-o[j+2])*r*a;o[j]=x;o[j+1]=y;o[j+2]=z}
 // il ne s'éloigne jamais trop du kart
 {const x=k.x-p[0],z=k.z-p[2],d=Math.hypot(x,z);if(d>3.4){const f=(d-3.4)/d*Math.min(1,dt*9);for(let j=0;j<48;j+=3){p[j]+=x*f;p[j+2]+=z*f}}}
 for(let n=0;n<7;n++){for(const[A0,B,lo,hi]of R.L){const i=A0*3,j=B*3,x=p[j]-p[i],y=p[j+1]-p[i+1],z=p[j+2]-p[i+2],d=Math.sqrt(x*x+y*y+z*z)||1e-6,t=d<lo*s?lo*s:d>hi*s?hi*s:d;if(t===d)continue;const f=(d-t)/d*.5;p[i]+=x*f;p[i+1]+=y*f;p[i+2]+=z*f;p[j]-=x*f;p[j+1]-=y*f;p[j+2]-=z*f}
  for(let i=0;i<16;i++){const j=i*3,m=PT_R[i]*s+.03+(CIR.lim?sol(p[j],p[j+2]):0);if(p[j+1]<m){const vy=p[j+1]-o[j+1];p[j+1]=m;if(n===6){if(vy<-.05&&!rd.pl){rd.pl=.12;const F=cl(-vy/dt/14,0,1),w=wetAt(k)>.3;for(let q=0;q<3+F*8;q++)puff(p[j],.15,p[j+2],(Math.random()-.5)*6*F,2+Math.random()*5*F,(Math.random()-.5)*6*F,w?'water':'dust',w?.12:.5,.5,k.l);if(k===me)AU.choc(F*.5,0,w?'eau':'corps')}o[j+1]=m+vy*.32;o[j]=p[j]-(p[j]-o[j])*.72;o[j+2]=p[j+2]-(p[j+2]-o[j+2])*.72}}
   if(rd.t>.22){const x=p[j]-k.x,y=p[j+1]-.5-k.g,z=p[j+2]-k.z,d=Math.sqrt(x*x+y*y*1.6+z*z);if(d<.95*QR&&d>.01){const f=(.95*QR-d)/d;p[j]+=x*f;p[j+1]+=Math.abs(y)*f;p[j+2]+=z*f}}}}
 rd.pl=Math.max(0,(rd.pl||0)-dt);
 if(rd.t>.98&&k.sp<=.08){chutePose(k);for(let i=0;i<12;i++)R.c[i].copy(R.b[i].quaternion);R.cp.copy(R.b[0].position);R.ch.copy(k.m.hd.quaternion);rd.on=2;rd.t=0}}
const pt=(rd,i,v)=>v.set(rd.p[i*3],rd.p[i*3+1],rd.p[i*3+2]),seg=(rd,a,b,v)=>v.set(rd.p[b*3]-rd.p[a*3],rd.p[b*3+1]-rd.p[a*3+1],rd.p[b*3+2]-rd.p[a*3+2]);
const w_i=new THREE.Quaternion();
function chutePose(k){const m=k.m,R=m.os,rd=R.rd,q=R.q;m.drv.updateWorldMatrix(true,false);m.drv.getWorldQuaternion(w_i).invert();
 const vis=(i,par,d,a,b)=>{w_a.copy(d).applyQuaternion(q[par]);seg(rd,a,b,w_b).normalize();q[i].setFromUnitVectors(w_a,w_b).multiply(q[par])};
 repere(seg(rd,11,10,w_a),seg(rd,0,1,w_b),q[0]).multiply(R.fp);repere(seg(rd,5,4,w_a),seg(rd,1,2,w_b),q[1]).multiply(R.fc);
 R.bras.forEach((B,n)=>{vis(B.i,1,B.du,4+n,6+n);vis(B.i+1,B.i,B.df,6+n,8+n);q[B.i+2].copy(q[B.i+1])});R.jambe.forEach((B,n)=>{vis(B.i,0,B.du,10+n,12+n);vis(B.i+1,B.i,B.df,12+n,14+n)});
 w_a.copy(R.dt);w_b.copy(seg(rd,2,3,w_b)).normalize().applyQuaternion(w_q.copy(q[1]).invert());m.hd.quaternion.setFromUnitVectors(w_a,w_b);
 for(const x of q)x.premultiply(w_i);poser(R);R.b[0].position.copy(m.drv.worldToLocal(pt(rd,0,w_a)))}
