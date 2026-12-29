// Petits outils : couleurs, fusion de géométries colorées, tracé.
const V3=THREE.Vector3, L=(a,b,t)=>a+(b-a)*t, cl=(x,a,b)=>Math.max(a,Math.min(b,x)), PI=Math.PI, TAU=PI*2;
const col=h=>new THREE.Color(h);
// Matières des objets : rugosité, métal, motif (1 bois, 2 tissu, 3 pierre, 4 caramel, 5 gomme, 6 lumineux, 7 douelles)
const PM={paint:[.24,0,0],soft:[.62,0,0],cloth:[.95,0,2],skin:[.5,0,0],wood:[.6,0,1],steel:[.3,1,0],copper:[.22,1,0],brass:[.28,1,0],stone:[.88,0,3],cake:[.33,0,4],rubber:[.86,0,5],glow:[.10,0,6],stave:[.68,0,7],leaf:[.8,0,0],glass:[.05,0,0],lid:[.98,0,0],skin2:[.44,0,8],wool:[1,0,9],hair:[.42,0,10],felt:[.95,0,11],leather:[.45,0,12],glaze:[.09,0,13],knit:[.9,0,14],teeth:[.16,0,0],wet:[.14,0,0],woodv:[.6,0,15],chrome:[.12,1,0],iron:[.5,.85,0],tyre:[.9,0,5],hoops:[.92,0,16],denim:[.9,0,17],ongle:[.35,0,8],lycra:[.5,0,18]};
const AUTO={'#c9ced0':'steel','#6b747a':'steel','#8d9296':'steel','#ffbe3d':'brass','#262b30':'rubber','#b47a42':'wood','#8a5a30':'wood','#d8a05c':'wood','#5b3a20':'wood','#fffaf0':'cloth','#fff4df':'cloth','#1c1a1a':'glass','#fffdf5':'paint','#fff3c4':'glow','#d9773a':'copper','#f0a066':'copper','#f2b98f':'skin','#e6a67d':'skin','#e59a75':'skin','#d88a63':'skin','#ee8f7c':'skin','#a43f3a':'skin','#d9bf8e':'stone','#c3a671':'stone','#a98d59':'brass','#7a3b22':'soft','#f27a70':'skin'};
let _seed=7;const rnd=()=>(_seed=(_seed*16807)%2147483647)/2147483647;
let SEG=1;const sg=(n,m=5)=>Math.max(m,Math.round(n*SEG));
const G={box:(x,y,z)=>new THREE.BoxGeometry(x,y,z),
 // boîte à arêtes arrondies
 rb(w,h,d,r=.05,k=2){if(SEG<1){if(Math.max(w,h,d)<.25)return new THREE.BoxGeometry(w,h,d);k=1}const n=2*k+1,g=new THREE.BoxGeometry(1,1,1,n,n,n),p=g.attributes.position,N=g.attributes.normal,H=[w/2-r,h/2-r,d/2-r],v=new THREE.Vector3();for(let i=0;i<p.count;i++){const c=[0,1,2].map(a=>{const u=p.getComponent(i,a)*n,s=Math.sign(u);return[s,Math.max(0,(Math.abs(u)-.5)/k)]});v.set(c[0][0]*c[0][1],c[1][0]*c[1][1],c[2][0]*c[2][1]).normalize();N.setXYZ(i,v.x,v.y,v.z);p.setXYZ(i,c[0][0]*H[0]+v.x*r,c[1][0]*H[1]+v.y*r,c[2][0]*H[2]+v.z*r)}return g},
 tube:(P,r,n=10,s=24,c=false)=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map(p=>new THREE.Vector3(...p)),c),sg(s,4),r,sg(n,4),c),
 spring(r,t,h,n){const P=[];for(let i=0;i<=n*10;i++){const a=i/10*Math.PI*2;P.push([Math.cos(a)*r,h*i/(n*10)-h/2,Math.sin(a)*r])}return G.tube(P,t,5,n*12)},cyl:(a,b,h,n=20)=>new THREE.CylinderGeometry(a,b,h,sg(n)),sph:(r,n=14)=>new THREE.SphereGeometry(r,n=sg(n*1.5,6),Math.max(6,n*.7|0)),
 cone:(r,h,n=12)=>new THREE.ConeGeometry(r,h,n),tor:(r,t,a=TAU)=>new THREE.TorusGeometry(r,t,sg(10,4),sg(36,10),a),ico:(r,d=1)=>new THREE.IcosahedronGeometry(r,d),
 lathe:(p,n=14)=>new THREE.LatheGeometry(p.map(q=>new THREE.Vector2(q[0],q[1])),sg(n)),
 frus(w,h,d,k,k2=k){const g=new THREE.BoxGeometry(w,h,d).toNonIndexed(),p=g.attributes.position;for(let i=0;i<p.count;i++)if(p.getY(i)>0){p.setX(i,p.getX(i)*k);p.setZ(i,p.getZ(i)*k2)}g.computeVertexNormals();return g},
 prism(w,h,d){const s=new THREE.Shape();s.moveTo(-w/2,0);s.lineTo(w/2,0);s.lineTo(0,h);return new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:false}).translate(0,0,-d/2)}};
class Mix{constructor(m='soft'){this.d=m;this.q=[];this.p=[];this.n=[];this.u=[];this.c=[]}
 // o : x,y,z position, rx,ry,rz rotation, s ou sx,sy,sz échelle, g dégradé bas/haut
 add(geo,hex,o={}){const g=geo.index?geo.toNonIndexed():geo.clone(),s=o.s||1;g.computeBoundingBox();const b=g.boundingBox,y0=b.min.y,h=(b.max.y-y0)||1,P0=g.attributes.position,c=col(hex),gr=(o.g===undefined?.24:o.g)*.8;
  for(let i=0;i<P0.count;i++){const k=1-gr+gr*1.25*(P0.getY(i)-y0)/h;this.c.push(c.r*k,c.g*k,c.b*k);const w=PM[o.m||AUTO[hex]||this.d];this.q.push(w[0],w[1],w[2])}
  g.applyMatrix4(new THREE.Matrix4().compose(new V3(o.x||0,o.y||0,o.z||0),new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx||0,o.ry||0,o.rz||0,'YXZ')),new V3(s*(o.sx||1),s*(o.sy||1),s*(o.sz||1))));
  const P=g.attributes.position.array,N=g.attributes.normal.array,U=g.attributes.uv?g.attributes.uv.array:null;
  for(let i=0;i<P.length;i++){this.p.push(P[i]);this.n.push(N[i])}for(let i=0;i<P.length/3*2;i++)this.u.push(U?U[i]:0);return this}
 geo(){const g=new THREE.BufferGeometry(),f=(a,n)=>new THREE.Float32BufferAttribute(a,n);g.setAttribute('position',f(this.p,3));g.setAttribute('normal',f(this.n,3));g.setAttribute('uv',f(this.u,2));g.setAttribute('color',f(this.c,3));g.setAttribute('pm',f(this.q,3));this.p=this.n=this.u=this.c=this.q=null;return g}
 mesh(m){return new THREE.Mesh(this.geo(),m)}}
function canvasTex(w,h,draw,srgb=true){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t}
// Tracé échantillonné : position, tangente, droite, courbure
const TRACK=(()=>{const cv=new THREE.CatmullRomCurve3(PTS.map(p=>new V3(p[0]*S,0,p[1]*S)),true,'centripetal');cv.arcLengthDivisions=1200;const N=640,len=cv.getLength(),P=[];
 for(let i=0;i<N;i++){const p=cv.getPointAt(i/N),t=cv.getTangentAt(i/N);P.push({x:p.x,z:p.z,tx:t.x,tz:t.z,rx:-t.z,rz:t.x,k:0})}
 for(let i=0;i<N;i++){const a=P[(i+N-4)%N],b=P[(i+4)%N];P[i].k=(a.tx*b.tz-a.tz*b.tx)/(8*len/N)}
 const at=(s,o=0)=>{s=((s%len)+len)%len;const f=s/len*N,i=f|0,a=P[i%N],b=P[(i+1)%N],t=f-i;return{x:L(a.x,b.x,t)+a.rx*o,z:L(a.z,b.z,t)+a.rz*o,h:Math.atan2(a.tx,a.tz),k:a.k}};
 const near=(x,z)=>{let m=1e9,j=0;for(let i=0;i<N;i++){const p=P[i],d=(p.x-x)**2+(p.z-z)**2;if(d<m){m=d;j=i}}const p=P[j],ex=x-p.x,ez=z-p.z;return{i:j,s:j/N*len+ex*p.tx+ez*p.tz,d:ex*p.rx+ez*p.rz,p}};
 return{N,len,P,at,near}})();
const cutA={x:CUT[0][0]*S,z:CUT[0][1]*S},cutB={x:CUT[1][0]*S,z:CUT[1][1]*S};cutA.s=TRACK.near(cutA.x,cutA.z).s;cutB.s=TRACK.near(cutB.x,cutB.z).s;
// Raccourci : du point A au point B, en ligne droite
const CTL=Math.hypot(cutB.x-cutA.x,cutB.z-cutA.z),CUX=(cutB.x-cutA.x)/CTL,CUZ=(cutB.z-cutA.z)/CTL;
const inBasin=(x,z)=>CIRC==='bordeaux'&&Math.abs(x)<BASIN.x&&z>BASIN.z0&&z<BASIN.z1;
