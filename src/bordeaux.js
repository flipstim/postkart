// Décor : place de la Bourse et miroir d'eau. Monuments en mètres réels, à l'échelle M. Monde 0 = ville au matin, 1 = reflet au crépuscule.
const M=1.9,FZ=-78*S;
// Matière des monuments : une couleur de palette + une matière + l'usure
const KIND={stone:[.86,0,10,1],light:[.8,0,10,2],dark:[.9,0,10,1],joint:[.95,0,10,0],base:[.9,0,11,1],slate:[.5,0,13,3],slate2:[.5,0,13,3],zinc:[.42,.55,10,0],glass:[.07,0,-1,4],frame:[.55,0,-1,0],wood:[.6,0,-1,0],iron:[.45,.7,-1,0],bronze:[.5,.55,10,0],gold:[.25,1,-1,0],brick:[.9,0,11,1],brick2:[.9,0,11,1],water:[.08,0,-1,0],deep:[.95,0,-1,0]};
const pcol=[],pmat=[];A.j.pal.forEach((c,i)=>{pcol.push(new V3(...c));const q=KIND[A.j.names[i]]||[.7,0,-1,0];pmat.push(new THREE.Vector4(...q))});
{const tp=A.j.tramPal;for(let i=tp;i<pcol.length;i++){const c=pcol[i],l=(c.x+c.y+c.z)/3;pmat[i].set(l<.09?.06:l<.2?.35:.2,0,-1,l<.09?6:l>.85&&c.x>c.z*1.1?7:c.x>c.y*2.2?7:5)}
 // livrée : gris clair nacré, soubassement sombre
}
function cityMat(q){const m=new THREE.MeshStandardMaterial({roughness:1});m.onBeforeCompile=s=>{Object.assign(s.uniforms,{tC:TC,tN:TN,uN:uNight,pc:{value:pcol},pk:{value:pmat},uQ:{value:q}});
 s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
 attribute float ci;uniform vec3 pc[${pcol.length}];uniform vec4 pk[${pcol.length}];uniform float uQ;varying vec3 vL,vNl;flat varying vec3 vC;flat varying vec4 vK;flat varying float vS;`).replace('#include <begin_vertex>',`#include <begin_vertex>
 int I=int(ci+.5);vC=pc[I];vK=pk[I];vL=position*uQ;vNl=normal;
 #ifdef USE_INSTANCING
 vS=fract(instanceMatrix[3].x*.0137);
 #else
 vS=.5;
 #endif
 `);
 s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
 ${MAT}uniform float uN;uniform mat3 normalMatrix;varying vec3 vL,vNl;flat varying vec3 vC;flat varying vec4 vK;flat varying float vS;vec3 gN;float gR,gM;vec3 gE;`)
 .replace('#include <color_fragment>',`vec3 nl=normalize(vNl);vec2 tg=abs(nl.y)>.95?vec2(1,0):normalize(vec2(-nl.z,nl.x));vec2 uv=abs(nl.y)>.95?vL.xz:vec2(dot(vL.xz,tg),vL.y/sqrt(max(1.-nl.y*nl.y,.02)));
 vec3 al=vC;gR=vK.x;gM=vK.y;gE=vec3(0);gN=vec3(0,0,1);float kd=vK.w,ds=length(vViewPosition);
 if(vK.z>=0.){float sc=kd>2.5&&kd<3.5?2.6:2.2;vec3 t=lc(uv/sc,vK.z);float lu=dot(t,vec3(.333))/(vK.z>12.5?.021:vK.z>10.5?.666:.487);al*=mix(1.,lu,kd==3.?.75:.8);vec3 n=ln(uv/sc,vK.z);gN.xy=(n.xy-.5)*(kd==3.?1.8:1.5);gR=clamp(gR*(.72+.5*n.z),.04,1.);}
 if(kd>.5&&kd<2.5){al=mix(vec3(dot(al,vec3(.33,.5,.17))),al,.78)*vec3(1.07,.985,.93);gE=uN*al*vec3(1.,.60,.27)*(1.5*exp(-max(vL.y,0.)*.20)+.62*exp(-abs(vL.y-7.)*.32)+.20)*(.75+.5*vn(vec2(uv.x*.25,1.)));}
 if(kd>.5&&kd<2.5&&abs(nl.y)<.6){float big=vn(uv*.13+vS*9.)*.6+vn(uv*.5)*.4;al*=mix(vec3(.80,.77,.74),vec3(1.08,1.06,1.03),big);
  if(kd<1.5){float ry=floor(uv.y/.42);vec2 b=vec2(uv.x/.92+.5*mod(ry,2.),uv.y/.42),f=fract(b);float hb=h1(floor(b)+3.);al*=.90+.2*hb;vec2 e=fwidth(b)+.012;float j=min(smoothstep(0.,e.x,f.x)*smoothstep(0.,e.x,1.-f.x),smoothstep(0.,e.y,f.y)*smoothstep(0.,e.y,1.-f.y));al*=mix(1.,mix(.66,1.,j),smoothstep(160.,30.,ds));gN.xy+=(hb-.5)*.05;}
  float lk=1.-dot(lc(vec2(uv.x/3.1,uv.y/5.3),14.),vec3(.333));al*=1.-.55*clamp(lk*2.6,0.,1.);al*=mix(vec3(1),vec3(.56,.53,.49),smoothstep(2.4,-.2,uv.y+vn(uv*1.7)*1.2)*.75);al*=1.-.22*smoothstep(15.2,18.2,uv.y)*vn(vec2(uv.x*2.3,uv.y*.35));}
 if(kd==3.){al*=.85+.4*vn(uv*.35+vS*5.);al=mix(al,al*vec3(1.05,1.1,.85),vn(uv*.9)*.4);al=mix(vec3(dot(al,vec3(.333))),al,.45)*vec3(1.0,1.02,1.08)*1.05;}
 if(kd==4.){vec2 cw=floor(vec2(uv.x/3.95,uv.y/5.1)+vec2(.5,0.));float r=h1(cw+floor(vS*99.)+nl.xz*7.),on=step(.38,r);vec2 q=fract(vec2(uv.x/3.95,uv.y/5.1)+vec2(.5,0.));vec3 wc=mix(vec3(1.,.55,.22),vec3(1.,.78,.5),h1(cw+5.));gE=uN*on*wc*(1.1+1.7*r)*(.45+.75*smoothstep(1.,.2,q.y))*(.8+.35*vn(uv*2.3));al=mix(vec3(.018,.022,.026),vec3(.20,.17,.13),step(.55,r)*smoothstep(.2,.9,vn(uv*vec2(3.,.4)))*.55);gN.xy=(vec2(vn(uv*.8+r*40.),vn(uv*.8+9.))-.5)*.05;}
 if(kd==5.){al*=1.06;gR*=.8+.5*vn(uv*3.);gN.xy=(vec2(vn(uv*1.1),vn(uv*1.1+7.))-.5)*.012;}
 if(kd==6.){gE=vec3(1.,.93,.8)*.05*step(2.,vL.y);al=mix(al,vec3(.03),.5);}
 if(kd==7.)gE=al*5.;
 diffuseColor.rgb=al;`)
 .replace('#include <roughnessmap_fragment>','float roughnessFactor=gR;').replace('#include <metalnessmap_fragment>','float metalnessFactor=gM;')
 .replace('#include <normal_fragment_maps>',`{vec3 T=vec3(tg.x,0.,tg.y);vec3 B=cross(nl,T);if(abs(nl.y)<=.95&&B.y<0.)B=-B;float fd=smoothstep(260.,20.,ds);normal=normalize(normal+normalize(normalMatrix*T)*gN.x*fd+normalize(normalMatrix*B)*gN.y*fd);}`)
 .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=gE;')};return m}
function cityGeo(k){const g=A.j.geo[k],b=new THREE.BufferGeometry(),n=g.n;b.setAttribute('position',new THREE.BufferAttribute(new Int16Array(A.b,g.off,n*3),3));b.setAttribute('normal',new THREE.BufferAttribute(new Int8Array(A.b,g.off+n*6,n*3),3,true));b.setAttribute('ci',new THREE.BufferAttribute(new Uint8Array(A.b,g.off+n*9,n),1));b.computeBoundingSphere();return b}
const cm={},city=(k,sh)=>{const p=A.j.place[k],e=new THREE.Mesh(cityGeo(k),cityMat(A.j.geo[k].q));e.scale.setScalar(A.j.geo[k].q*M);e.position.set(p.x*M,0,p.z*M+FZ);e.rotation.y=p.ry;e.castShadow=!!sh;e.receiveShadow=true;scene.add(e);return cm[k]=e};
city('place-bourse',1);city('trois-graces',1);for(const k of['pont-de-pierre','porte-cailhau','fleche-saint-michel','grosse-cloche','porte-bourgogne'])city(k);cm['pont-de-pierre'].position.y=-1;
// Immeubles des quais, le long de la courbe du port de la Lune
const bank=x=>x<-250?.00022*(x+250)**2:0,front=x=>FZ+20+bank(x);
{const L0=[[],[],[]],wd=[15.8,23.7,19.8],d=new THREE.Object3D(),put=(x,z,ry,t,sy,b=0)=>{d.position.set(x,b,z);d.rotation.set(0,ry,0);d.scale.set(M,M*sy,M);d.updateMatrix();L0[t].push(d.matrix.clone())};
 const cail=A.j.place['porte-cailhau'].x*M,bou=A.j.place['porte-bourgogne'].x*M;
 for(const q of[-1,1])for(let r=0;r<(HQ?3:2);r++){let x=q*(r?(q<0?250:250):234);const lim=q<0?-1500:1250;while(q*x<q*lim){const t=(rnd()*3)|0,w=wd[t]*M,c=x+q*w/2;const a=(front(c+4)-front(c-4))/8;if(!(r===0&&(Math.abs(c-cail)<34||Math.abs(c-bou)<34)))put(c,front(c)-r*62-(r?rnd()*10:0),PI-Math.atan(a),t,.86+rnd()*.24+(r?rnd()*.12:0));x+=q*(w+(rnd()<.14?13:.2))}}
 for(let i=0;i<30;i++)put(-560+i*46+rnd()*14,-360-rnd()*190,PI,(rnd()*3)|0,.95+rnd()*.35);
 for(let i=0;i<46;i++){const x=-900+i*46+rnd()*18,z=1010+.0003*x*x;put(x,z+rnd()*50,0,(rnd()*3)|0,.6+rnd()*.3)}
 L0.forEach((a,i)=>{const g=A.j.geo['row'+i],m=new THREE.InstancedMesh(cityGeo('row'+i),cityMat(g.q),a.length),s=new THREE.Matrix4().makeScale(g.q,g.q,g.q);a.forEach((x,j)=>m.setMatrixAt(j,x.multiply(s)));m.receiveShadow=true;m.castShadow=true;m.frustumCulled=false;scene.add(m)})}
// --- Sol peint par zones : place pavée, quai, voie du tram, dalles, jardins
const TR=[TRAMZ,TRAMZ-8.4],groundM=new THREE.MeshStandardMaterial({roughness:1,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:2});
groundM.onBeforeCompile=s=>{Object.assign(s.uniforms,{tC:TC,tN:TN,uN:uNight});s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>','#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
 ${MAT}varying vec3 vW;vec3 gN;float gR,gM;uniform float uN;vec3 gE;
 void L(inout vec3 a,inout vec3 n,vec2 u,float l,float sc,vec3 t,float mn,float w){if(w<.004)return;vec3 c=lc(u/sc,l);float m=dot(c,vec3(.333))/mn;a=mix(a,t*mix(1.,m,.9),w);n=mix(n,ln(u/sc,l),w);}
 float bd(float x,float a,float b,float e){return smoothstep(a-e,a+e,x)*(1.-smoothstep(b-e,b+e,x));}`)
 .replace('#include <color_fragment>',`vec2 p=vW.xz;float ds=length(vViewPosition),e=.04+ds*.0016;vec3 a=vec3(.4),n=vec3(.5);float z=p.y,ax=abs(p.x);
 float big=vn(p*.021)*.5+vn(p*.083)*.3+vn(p*.31)*.2;
 L(a,n,p,5.,11.,vec3(.47,.42,.35),.608,1.);
 float pl=bd(z,-420.,-63.,e);L(a,n,p.yx,2.,6.4,vec3(.36,.335,.30),.317,pl);
 vec2 gd=abs(fract(p/27.2+.5)-.5)*27.2;float bn=pl*max(1.-smoothstep(.85-e,.85+e,gd.x),1.-smoothstep(.85-e,.85+e,gd.y));float fr=length(p-vec2(0.,${FZ.toFixed(1)}));bn=max(bn,pl*bd(fr,14.2,17.5,e));bn=max(bn,pl*bd(fr,31.,32.4,e));L(a,n,p,5.,5.3,vec3(.56,.50,.41),.608,bn);
 float rd=bd(z,-62.,-46.,e);L(a,n,p,0.,7.,vec3(.105,.103,.10),.174,rd);a=mix(a,vec3(.6,.59,.55),rd*bd(z,-54.14,-53.86,e*.6)*step(.45,fract(p.x/11.))*.8*smoothstep(.2,.6,vn(p*2.)));
 a=mix(a,vec3(.50,.47,.41)*(.8+.3*vn(p*vec2(.6,3.))),max(bd(z,-63.2,-62.,e*.6),bd(z,-46.,-44.8,e*.6)));
 float tr=bd(z,${(TR[1]-4.4).toFixed(1)},${(TR[0]+4.4).toFixed(1)},e);L(a,n,p,3.,5.6,vec3(.27,.255,.235),.255,tr);gM=0.;
 float rl=0.,gr=0.;for(int i=0;i<2;i++){float c=i==0?${TR[0].toFixed(2)}:${TR[1].toFixed(2)};float q=abs(abs(z-c)-1.36);rl=max(rl,1.-smoothstep(.07,.07+e*.5,q));gr=max(gr,1.-smoothstep(.2,.2+e*.5,abs(abs(z-c)-1.2)));float ap=1.-smoothstep(.2,.2+e*.5,abs(z-c));a=mix(a,mix(vec3(.33,.33,.32),vec3(.13),step(.86,fract(p.x/15.))),ap);}
 float gz=bd(z,8.,118.,.3)*smoothstep(${(BASIN.x+14).toFixed(1)},${(BASIN.x+14.8).toFixed(1)},ax);L(a,n,p,7.,7.,vec3(.10,.15,.035)*(.7+.7*big),.115,gz);
 a*=.72+.55*big;gR=clamp(.5+.55*n.z,.3,1.);if(gz>.5)gR=.95;
 a=mix(a,vec3(.02),gr*.8);a=mix(a,vec3(.55,.56,.57),rl);gR=mix(gR,.22,rl);gM=rl;
 // bords mouillés du miroir, traces de roues
 vec2 bq=vec2(ax-${BASIN.x.toFixed(1)},max(-z,z-${BASIN.z1.toFixed(1)}));float bd0=max(bq.x,bq.y);float wt=smoothstep(9.,0.,bd0+vn(p*.35)*11.-3.)*(1.-gz);a*=1.-.5*wt;gR=mix(gR,.12,wt*.85);
 gN=vec3((n.xy-.5)*(1.-.7*wt)*(1.-rl),0.);diffuseColor.rgb=a;
 {float d1=length(vec2(mod(p.x+15.5,31.)-15.5,z+66.)),d2=length(vec2(ax-86.,mod(z+84.+13.5,27.)-13.5))+step(z,-180.)*99.+step(-70.,z)*99.;float d3=length(vec2(mod(p.x-14.4+24.,48.)-24.,z-136.));float q=1./(1.+d1*d1*.03)+1./(1.+d2*d2*.03)+.8/(1.+d3*d3*.02);float fc0=smoothstep(26.,0.,abs(ax-108.))*step(z,-110.)+smoothstep(-190.,-220.,z);gE=uN*a*vec3(1.,.58,.25)*(q*1.25+fc0*.35);}`)
 .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=gE;')
 .replace('#include <roughnessmap_fragment>','float roughnessFactor=gR;').replace('#include <metalnessmap_fragment>','float metalnessFactor=gM;')
 .replace('#include <normal_fragment_maps>','normal=normalize(normal+(viewMatrix*vec4(gN.x,0.,gN.y,0.)).xyz*1.5*smoothstep(170.,15.,ds));')};
{const sh=new THREE.Shape();sh.moveTo(1700,900);sh.lineTo(-1900,900);const bz=x=>-(BASIN.z1+30+bank(x));sh.lineTo(-1900,bz(-1900));for(let x=-1800;x<=-250;x+=50)sh.lineTo(x,bz(x));sh.lineTo(1700,bz(0));const g=new THREE.Mesh(new THREE.ShapeGeometry(sh),groundM);g.rotation.x=-PI/2;g.receiveShadow=true;scene.add(g);
 // mur de quai et parapet
 const w=[];for(let x=-1900;x<1700;x+=50){const a=[x,-bz(x)],b=[x+50,-bz(x+50)];w.push(a[0],-6,a[1],b[0],-6,b[1],b[0],0,b[1],a[0],-6,a[1],b[0],0,b[1],a[0],0,a[1])}const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(w,3));q.computeVertexNormals();scene.add(new THREE.Mesh(q,new THREE.MeshStandardMaterial({color:0x8f8268,roughness:.9,side:THREE.DoubleSide})))}
// --- Garonne : brune, ridée par le vent
const riverM=new THREE.MeshStandardMaterial({roughness:.24});riverM.onBeforeCompile=s=>{s.uniforms.uT=uT;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>','#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\n${NOISE}varying vec3 vW;uniform float uT;float wv(vec2 p){return vn(p*.16+uT*.35)*.55+vn(p*vec2(.5,.38)-uT*.6)*.3+vn(p*1.3+uT*1.1)*.15;}`).replace('#include <normal_fragment_maps>',`{vec2 p=vW.xz;float d=length(vViewPosition),k=2.4*exp(-d*.004)+.12;float h=wv(p);vec2 g=vec2(wv(p+vec2(.4,0.))-h,wv(p+vec2(0.,.4))-h)*k;normal=normalize(normal+(viewMatrix*vec4(-g.x,0.,-g.y,0.)).xyz);}`)};
const river=new THREE.Mesh(new THREE.PlaneGeometry(5200,3000),riverM);river.rotation.x=-PI/2;river.position.set(-200,-3.6,1500);scene.add(river);
{const g=new THREE.Mesh(new THREE.PlaneGeometry(4200,1200),new THREE.MeshStandardMaterial({color:0x4d5a34,roughness:1}));g.rotation.x=-PI/2;g.position.set(-200,-1,1600);scene.add(g)}
// --- Mobilier
const st=new Mix('stone'),mt=new Mix('steel'),lamps=[];
st.add(G.box(1500,1,1.6),'#cdbd9b',{x:500,y:.5,z:BASIN.z1+29,g:0});
for(const[x,z,w,d]of[[0,BASIN.z1+1,BASIN.x*2+4,2],[-BASIN.x-1,BASIN.z1/2,2,BASIN.z1],[BASIN.x+1,BASIN.z1/2,2,BASIN.z1],[0,-1,BASIN.x*2+4,2]])st.add(G.box(w,.12,d),'#b9ad97',{x,y:.05,z,g:0});
const lamp=(x,z)=>{mt.add(G.cyl(.34,.42,1.6,10),'#22272b',{x,y:.8,z});mt.add(G.cyl(.11,.2,9,8),'#22272b',{x,y:5.6,z});for(const y of[1.7,5,8.6])mt.add(G.tor(.2,.07),'#22272b',{x,y,z,rx:PI/2,g:0});mt.add(G.frus(.72,1.5,.72,1.55),'#ffe9bd',{x,y:11,z,g:0,m:'glow'});mt.add(G.cone(.95,.8,4),'#22272b',{x,y:12.15,z,ry:PI/4});mt.add(G.sph(.16,8),'#22272b',{x,y:12.7,z});for(const q of[-1,1])for(const r of[-1,1])mt.add(G.cyl(.05,.05,1.6,4),'#22272b',{x:x+q*.45,y:11,z:z+r*.45,rz:-q*.13,rx:r*.13});lamps.push(x,11,z)};
const mast=(x,z)=>{mt.add(G.cyl(.16,.3,19,10),'#5d6468',{x,y:9.5,z});mt.add(G.box(3.4,.16,.5),'#5d6468',{x:x+1.5,y:18.8,z});mt.add(G.box(1.5,.08,.42),'#fff4dc',{x:x+2.4,y:18.7,z,g:0,m:'glow'});lamps.push(x+2.4,18.4,z)};
for(let i=-9;i<=9;i++){const x=i*31;if([1,2,3].includes(Math.abs(i))&&Math.abs(x)>35&&Math.abs(x)<84)continue;lamp(x,-66)}for(let i=-9;i<=9;i++)mast(i*48+12,BASIN.z1+17);for(const q of[-1,1])for(let i=0;i<4;i++)lamp(q*86,-84-i*27);
for(let i=0;i<74;i++){const x=-370+i*10;if(Math.abs(Math.abs(x)-34.5*S)<26)continue;mt.add(G.cyl(.16,.2,1.9,8),'#30363a',{x,y:.95,z:-44.4});mt.add(G.sph(.2,8),'#30363a',{x,y:1.95,z:-44.4})}
for(let i=0;i<14;i++){const x=-330+i*50;for(const q of[-1,1])mt.add(G.box(.16,.8,1),'#30363a',{x:x+q*2,y:.4,z:BASIN.z1+13});for(let j=0;j<4;j++)st.add(G.box(5,.13,.24),'#a5713f',{x,y:.9,z:BASIN.z1+12.6+j*.29,m:'wood'});for(let j=0;j<2;j++)st.add(G.box(5,.3,.1),'#a5713f',{x,y:1.35+j*.42,z:BASIN.z1+13.8+j*.1,m:'wood'})}
for(const q of[st,mt]){const e=q.mesh(solid);e.castShadow=e.receiveShadow=true;scene.add(e)}
// --- Platanes et tilleuls : vraies branches, rameaux photographiés
const leafT=tex(A.leaves,{colorSpace:THREE.SRGBColorSpace,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,anisotropy:4}),barkT=tex(A.bark,{colorSpace:THREE.SRGBColorSpace,wrapT:THREE.RepeatWrapping,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});
{const leafM=new THREE.MeshStandardMaterial({map:leafT,alphaTest:.42,side:THREE.DoubleSide,roughness:.62,vertexColors:true});leafM.onBeforeCompile=s=>{s.uniforms.uT=uT;s.uniforms.uN=uNight;s.uniforms.sd={value:SUN};s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uT;').replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.xz+=sin(uT*1.6+position.yx*.7+position.z)*.10;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 sd;uniform float uN;').replace('#include <emissivemap_fragment>','{vec3 v=normalize(vViewPosition);vec3 l=normalize((viewMatrix*vec4(sd,0.)).xyz);totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.2,1.25,.5)*(1.-uN*.9)*(.16+1.5*pow(max(dot(-v,l),0.),3.));}').replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')};
 const barkM=new THREE.MeshStandardMaterial({map:barkT,roughness:.9});
 const make=(H,R,F,bk,cells)=>{const wood=[],P=[],N=[],U=[],C=[],q=new THREE.Quaternion(),cy=F+(H-F)*.52;const seg=(a,b,r0,r1)=>{const v=b.clone().sub(a),l=v.length(),g=new THREE.CylinderGeometry(r1,r0,l,7,1,true);const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,(bk+u.getX(i)*.96+.02)/4,u.getY(i)*l/7);g.applyQuaternion(q.setFromUnitVectors(new V3(0,1,0),v.normalize()));g.translate((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);wood.push(g.toNonIndexed())};
  const top=new V3(.2,F,0);seg(new V3(0,-.2,0),top,.62*H/16,.42*H/16);for(let i=0;i<7;i++){const a=i*2.4,e=.5+rnd()*.7,l=(H-F)*(.45+rnd()*.25),b=top.clone().add(new V3(Math.cos(a)*Math.cos(e)*l,Math.sin(e)*l,Math.sin(a)*Math.cos(e)*l));seg(top,b,.26,.12);for(let j=0;j<2;j++)seg(b,b.clone().add(new V3((rnd()-.5)*4,1+rnd()*3,(rnd()-.5)*4)),.11,.04)}
  const n=HQ?430:230,c=new V3(),r=new V3(),u=new V3(),w=new V3();for(let i=0;i<n;i++){const a=rnd()*TAU,z=rnd()*2-1,k=Math.pow(rnd(),.36),s=Math.sqrt(1-z*z),lump=.82+.25*Math.sin(a*3+z*4);c.set(Math.cos(a)*s*R*k*lump,cy+z*(H-F)*.56*k*lump,Math.sin(a)*s*R*k*lump);const o=new V3(c.x/R,(c.y-cy)/(H-F)*1.7+.25,c.z/R).normalize(),sz=(HQ?2:2.7)*(.8+rnd()*.6);r.set(rnd()-.5,rnd()-.5,rnd()-.5).normalize();u.copy(o).addScaledVector(r,.9).normalize();w.crossVectors(u,r).normalize().multiplyScalar(sz/2);u.multiplyScalar(sz/2);const cl0=cells[(rnd()*cells.length)|0],sh=.42+.62*k*(.75+.25*z);
   for(const[x,y]of[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){P.push(c.x+w.x*x+u.x*y,c.y+w.y*x+u.y*y,c.z+w.z*x+u.z*y);N.push(o.x,o.y,o.z);U.push((cl0+(x+1)/2*.98+.01)/4,(1-(y+1)/2)*.25);C.push(sh,sh*1.02,sh*.9)}}
  const g=new THREE.BufferGeometry(),f=(a,k)=>new THREE.Float32BufferAttribute(a,k);g.setAttribute('position',f(P,3));g.setAttribute('normal',f(N,3));g.setAttribute('uv',f(U,2));g.setAttribute('color',f(C,3));
  const wp=[],wn=[],wu=[];for(const x of wood){wp.push(...x.attributes.position.array);wn.push(...x.attributes.normal.array);wu.push(...x.attributes.uv.array)}const t=new THREE.BufferGeometry();t.setAttribute('position',f(wp,3));t.setAttribute('normal',f(wn,3));t.setAttribute('uv',f(wu,2));return[t,g]};
 const kinds=[make(27,10,7.5,0,[0,1]),make(22,7.5,6,1,[2,3])],pos=[[],[]];
 for(let i=0;i<16;i++)for(const q of[-1,1])pos[0].push([q*(BASIN.x+26+i*24),i%2?-14:16+rnd()*4]);for(let i=0;i<12;i++)for(const q of[-1,1])pos[1].push([q*(BASIN.x+30+i*22),52+(i%3)*24]);for(let i=0;i<14;i++)pos[1].push([-880-i*28,BASIN.z1-30+bank(-880-i*28)]);for(let i=0;i<60;i++){const x=-1000+i*32+rnd()*18;pos[i%2].push([x,965+.0003*x*x])}
 kinds.forEach((k,i)=>k.forEach((g,j)=>{const m=new THREE.InstancedMesh(g,j?leafM:barkM,pos[i].length),d=new THREE.Object3D();pos[i].forEach((p,n)=>{d.position.set(p[0],0,p[1]);d.rotation.y=n*2.1;d.scale.setScalar(.86+((n*37)%10)*.03);d.updateMatrix();m.setMatrixAt(n,d.matrix)});m.castShadow=true;m.receiveShadow=!j;m.frustumCulled=false;if(j)m.customDepthMaterial=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:leafT,alphaTest:.42});scene.add(m)}))}
{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(lamps,3));only[1].add(new THREE.Points(g,new THREE.PointsMaterial({map:dot,size:17,color:new THREE.Color(1.5,.8,.34),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false})))}
// --- Bordures en barriques
function barrels(list,parent){const im=new THREE.InstancedMesh(barrelG,solid,list.length),d=new THREE.Object3D(),c=new THREE.Color();list.forEach((p,i)=>{d.position.set(p[0],1.3*.7,p[1]);d.scale.setScalar(.7);d.rotation.set((rnd()-.5)*.05,rnd()*6,(rnd()-.5)*.07);d.updateMatrix();im.setMatrixAt(i,d.matrix);const v=.72+rnd()*.42;im.setColorAt(i,c.setRGB(v,v*.97,v*.93))});im.castShadow=im.receiveShadow=true;im.frustumCulled=false;parent.add(im);return im}
{const a=[],b=[],c=[];for(let s=0;s<TRACK.len;s+=3.8)for(const q of[-1,1]){const p=TRACK.at(s,q*(HALF+1.7));if(Math.abs(p.z-TRAMZ)<4.2)continue;const gate=q<0&&(Math.hypot(p.x-cutA.x,p.z-cutA.z)<22&&Math.abs(p.z-cutA.z)<14||Math.hypot(p.x-cutB.x,p.z-cutB.z)<22&&Math.abs(p.z-cutB.z)<14);(gate?b:a).push([p.x,p.z])}
 for(let x=cutB.x+24;x<cutA.x-22;x+=5.4)for(const q of[-1,1])c.push([x,cutA.z+q*8.5]);barrels(a,scene);barrels(b,only[0]);barrels(c,only[1])}
// Panneaux de virage et arche de départ
{const g=new THREE.PlaneGeometry(9,3.4),m=board(chevT),m2=board(chevT.clone());m2.map.needsUpdate=true;m2.map.wrapS=THREE.RepeatWrapping;m2.map.repeat.x=-1;const po=new Mix('steel');
 for(let s=0;s<TRACK.len;s+=15){const p=TRACK.at(s);if(Math.abs(p.k)<.018)continue;const o=p.k>0?-1:1,q=TRACK.at(s+6,o*(HALF+4.6));if(Math.abs(q.z-TRAMZ)<8||Math.abs(q.z-TR[1])<7)continue;const e=new THREE.Mesh(g,p.k>0?m:m2);e.position.set(q.x,4.6,q.z);e.rotation.y=q.h+PI;e.castShadow=true;scene.add(e);for(const r of[-3,3])po.add(G.cyl(.12,.12,4.6,8),'#8d9296',{x:q.x+Math.cos(q.h)*r,y:2.3,z:q.z-Math.sin(q.h)*r})}
 {const e=po.mesh(solid);e.castShadow=true;scene.add(e)}
}
arche();
// --- Obstacles, tremplin, turbos : w = monde (2 = les deux)
const RAMP={s:TRACK.near(66*S,56*S).s-6,o:0,w:6.5};
{const m=[new Mix('stone'),new Mix('stone')],leaves=[];
 const hz=(f,o,w)=>{const p=TRACK.at(f*TRACK.len,o);HAZ.push({...p,w,r:1.9});const X=p.x,Z=p.z;if(!w){m[0].add(G.frus(2.9,2.1,2.9,1.18),'#a5713f',{x:X,y:1.05,z:Z,m:'wood'});for(const q of[-1,1])for(const r of[-1,1])m[0].add(G.box(.3,2.3,.3),'#8d9296',{x:X+q*1.5,y:1.1,z:Z+r*1.5});m[0].add(G.cyl(.14,.18,1.8,7),'#5b3a20',{x:X,y:2.7,z:Z});for(let i=0;i<26;i++){const a=i*2.4,y=rnd(),r=1.5*Math.sqrt(1-(y*2-1)**2);m[0].add(G.ico(.42+rnd()*.2,0),i%3?'#4c6a28':'#6a8838',{x:X+Math.cos(a)*r,y:3+y*2.4,z:Z+Math.sin(a)*r,ry:a,rx:a*2,m:'leaf',g:.5})}for(let i=0;i<9;i++)m[0].add(G.sph(.27,8),'#f08a24',{x:X+Math.sin(i*2.4)*1.65,y:3.5+Math.cos(i*3)*.95,z:Z+Math.cos(i*2.4)*1.65,m:'skin'})}
  else{const h=p.h+PI,sx=Math.sin(h),cz=Math.cos(h);m[1].add(G.sph(2.1,26),'#cdb98c',{x:X,y:1.6,z:Z,sy:1.2});m[1].add(G.cone(.5,1.5,9),'#cdb98c',{x:X+sx*2.1,y:1.8,z:Z+cz*2.1,ry:h,rx:.35});for(const q of[-1,1])m[1].add(G.sph(.42,12),'#ff9b4a',{x:X+sx*1.75+cz*q*.8,y:2.5,z:Z+cz*1.75-sx*q*.8,g:0,m:'glow'});m[1].add(G.sph(.6,12),'#2c2417',{x:X+sx*1.75,y:.8,z:Z+cz*1.75,g:0});for(let i=0;i<11;i++){const a=(i-5)*.42;m[1].add(G.sph(.5,10),'#bda878',{x:X+cz*Math.sin(a)*1.9+sx*.7,y:2+Math.cos(a)*2,z:Z-sx*Math.sin(a)*1.9+cz*.7})}}};
 hz(.045,-5,0);hz(.235,5,0);hz(.27,-4,0);hz(.47,6,0);hz(.72,-5,0);hz(.86,4,0);hz(.93,-4,0);
 hz(.06,5,1);hz(.2,-6,1);hz(.44,-4,1);hz(.75,5,1);hz(.9,0,1);
 m.forEach((q,i)=>{const e=q.mesh(solid);e.castShadow=!i;e.receiveShadow=true;only[i].add(e)});
const pd=(f,o,w)=>{const p=TRACK.at(f*TRACK.len,o);pad(p.x,p.z,p.h,w)};
 pd(.3,4,0);pd(.665,-3,2);pd(.02,0,1);pd(.17,4,1);pd(.835,-4,1);pad(20,cutA.z,-PI/2,1);
}
tremplin(RAMP);
// --- Tram : rame de sept caisses, 44 m, sans caténaire (alimentation par le sol)
const TRL=22*M,tram=new THREE.Group();{const g=A.j.geo.tram,e=new THREE.Mesh(cityGeo('tram'),cityMat(g.q));e.scale.setScalar(g.q*M);e.rotation.y=PI/2;e.castShadow=e.receiveShadow=true;tram.add(e);
 const led=canvasTex(512,64,(x)=>{x.fillStyle='#050505';x.fillRect(0,0,512,64);x.fillStyle='#ffa22e';x.font="700 50px 'Barlow Condensed','Arial Narrow',sans-serif";x.textBaseline='middle';x.fillText('C   QUINCONCES',24,35);x.globalCompositeOperation='destination-in';for(let i=0;i<512;i+=4)for(let j=0;j<64;j+=4){}});
 const lm=new THREE.MeshBasicMaterial({map:led,color:new THREE.Color(3,3,3)});for(const q of[-1,1]){const a=new THREE.Mesh(new THREE.PlaneGeometry(1.7,.2),lm);a.scale.setScalar(M);a.rotation.set(0,q*PI/2,0);a.position.set(q*(22-.86)*M,2.535*M,0);tram.add(a);for(const k of[-1,1])for(const xx of[-13,2,14]){const b=new THREE.Mesh(new THREE.PlaneGeometry(1.7,.2),lm);b.scale.setScalar(M);b.position.set(xx*M,2.56*M,k*1.2*M);b.rotation.y=k>0?0:PI;tram.add(b)}}
 const hl=new THREE.SpriteMaterial({map:dot,color:new THREE.Color(5,4.6,3.8),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});for(const q of[-1,1])for(const k of[-1,1]){const s=new THREE.Sprite(hl);s.scale.set(4.2,4.2,1);s.position.set(q*21.95*M,.7*M,k*.82*M);tram.add(s)}only[0].add(tram)}
const xl=new THREE.MeshStandardMaterial({color:0x2a0803,emissive:0xff2a10,emissiveIntensity:0});{const m=new Mix('steel');for(const q of[-1,1])for(const r of[-1,1]){const x=q*34.5*S+r*(HALF+4);m.add(G.cyl(.17,.22,6,8),'#3a4246',{x,y:3,z:TRAMZ+6.5});m.add(G.box(1.5,2.6,.35),'#15181a',{x,y:5.6,z:TRAMZ+6.4,m:'paint'});for(const y of[6.2,5]){const e=new THREE.Mesh(G.cyl(.42,.42,.2,16),xl);e.rotation.x=PI/2;e.position.set(x,y,TRAMZ+6.6);only[0].add(e)}}const e=m.mesh(solid);e.castShadow=true;only[0].add(e)}
const water=new THREE.Mesh(new THREE.PlaneGeometry(BASIN.x*2,BASIN.z1),waterM);water.rotation.x=-PI/2;water.position.set(0,.045,BASIN.z1/2);scene.add(water);
// Brume : buses au ras du sol
const mist=[];for(let i=0;i<46;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:dot,transparent:true,depthWrite:false,opacity:0,fog:false}));s.position.set((rnd()*2-1)*BASIN.x,1.5+rnd()*3.5,rnd()*BASIN.z1);s.scale.set(50+rnd()*50,9+rnd()*9,1);s.userData.v=2+rnd()*4;mist.push(s);scene.add(s)}
// Plans d'ouverture
const FILM=(t,por,e)=>{if(t<3){const u=t/3;return[[L(150,60,u),L(46,25,e(u)),L(150,118,u)],[L(-6,-4,u),L(8,14,u),-120],por?62:38,190,.25]}const u=(t-3)/2.4;return[[L(-26,-13,u),1.5,L(26,21,u)],[L(-8,6,u),4.6,-34],por?66:44,58,.5]};
surMonde=(w,p)=>riverM.color.setRGB(...p.riv,THREE.LinearSRGBColorSpace);riverM.userData.ei=1;
