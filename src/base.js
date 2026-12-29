// Socle commun à tous les circuits : tracé, lumière, ciel, matières, eau du miroir.
// Hauteur du sol et eau : plats à Bordeaux, redéfinis par chaque circuit
let sol=()=>0,mouille=(x,z)=>inBasin(x,z)?env.wet:0,surMonde=()=>{};
// Passage ouvert sans surf ni reflet (la plage de Biarritz à marée basse)
let passe=()=>false;
// Bêtes lâchées sur la piste, que les adversaires contournent : {s, d}
let BETES=[];
// Fond creusé sous l'eau, que la piste ne doit pas combler dans le terrain visible
let creux=()=>1e9;
// Consigne d'un circuit aux adversaires (s'arrêter au passage à niveau) : null ou l'accélérateur voulu
let consigne=()=>null;
const NOISE=`float h1(vec2 p){p=fract(p*vec2(.1031,.1030)+vec2(.11,.37));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.31+p.y*3.17);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}`;
// Les deux lumières partagent la même direction : ombres fixes de la ville × ombres mobiles autour du joueur
{const C=THREE.ShaderChunk,k='lights_fragment_begin',re=/directLight\.color \*= \( directLight\.visible && receiveShadow \) \? getShadow\( directionalShadowMap\[ i \][^;]*;/;if(!re.test(C[k]))console.error('ombres');
 const sh=i=>`getShadow( directionalShadowMap[ ${i} ], directionalLightShadows[ ${i} ].shadowMapSize, directionalLightShadows[ ${i} ].shadowBias, directionalLightShadows[ ${i} ].shadowRadius, vDirectionalShadowCoord[ ${i} ] )`;
 C[k]=C[k].replace(re,`directLight.color *= ( UNROLLED_LOOP_INDEX == 0 && receiveShadow ) ? ${sh(0)} * ${sh(1)} : 1.0;`)}
const scene=new THREE.Scene();scene.fog=new THREE.FogExp2(0xffffff,.0004);
const SUN=new V3(...CIR.sun).normalize(),PAL=CIR.pal;
const light=(size,r,t)=>{const l=new THREE.DirectionalLight(0xffffff,1);l.castShadow=true;l.shadow.mapSize.set(size,size);Object.assign(l.shadow.camera,{left:-r,right:r,top:t,bottom:-t,near:10,far:900});scene.add(l,l.target);return l};
const sun=light(HQ?4096:2048,...CIR.ombre.r);sun.target.position.set(...CIR.ombre.c);sun.position.copy(SUN).multiplyScalar(420).add(sun.target.position);sun.shadow.bias=-.0004;sun.shadow.normalBias=.35;sun.shadow.radius=1.6;sun.shadow.autoUpdate=false;sun.shadow.needsUpdate=true;
const sun2=light(HQ?2048:512,34,34);sun2.intensity=.0001;sun2.shadow.bias=-.0006;sun2.shadow.normalBias=.06;sun2.shadow.radius=2.2;
const only=[new THREE.Group(),new THREE.Group()];scene.add(only[0],only[1]);
// --- Ciel photographié (HDR compressé : v = k·x²/(1-x²))
const tex=(im,o={})=>{const t=new THREE.Texture(im);t.flipY=false;Object.assign(t,o);t.needsUpdate=true;return t};
const skyT=A.sky.map(i=>tex(i,{wrapS:THREE.RepeatWrapping,generateMipmaps:false,minFilter:THREE.LinearFilter}));
const skyF=`uniform sampler2D s;uniform vec3 sd,gnd,fc,warm;uniform float k,su,st,sk,fg,sunOn,sunOnG,bl;varying vec3 d;
 void main(){vec3 v=normalize(d);float el=asin(clamp(v.y,-1.,1.))*57.29578;float az=(atan(v.z,v.x)-atan(sd.z,sd.x))/6.2831853+su;
 vec2 uv=vec2(az,1.-(min(el*st,86.)+2.1094)/92.1094);vec3 x=texture2D(s,vec2(uv.x,clamp(uv.y,.004,.975))).rgb;x=min(x,.985);vec3 c=k*x*x/(1.-x*x)*sk;float sl=dot(c,vec3(.25,.6,.15));c=mix(mix(vec3(sl),c,.62)*vec3(1.10,1.,.90),c,step(.9,1.-sunOnG));
 float lb=dot(c,vec3(.25,.6,.15));if(bl>.5){float e2=smoothstep(0.,48.,el);vec3 az2=mix(vec3(.46,.62,.80),vec3(.085,.215,.52),e2);float nu=smoothstep(.36,.95,lb)*.85;c=mix(az2,vec3(1.05,1.03,1.)*min(lb,1.15)*1.1,nu);}
 float a=max(dot(v,sd),0.),lo=exp(-max(el,0.)*.085);c=mix(c,c*vec3(1.35,1.02,.72)+warm*.22,lo*(.42+.58*pow(a,3.)));c+=warm*(pow(a,24.)*.35+pow(a,220.)*1.6)+sunOn*vec3(1.,.86,.62)*smoothstep(.99935,.9997,a)*60.;
 c=mix(gnd,c,smoothstep(-1.6,.4,el));c=mix(c,fc,fg*(1.-.5*smoothstep(5.,65.,el)));gl_FragColor=vec4(c,1.);}`;
const skyM=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{s:{value:null},sd:{value:SUN},gnd:{value:new V3()},fc:{value:new THREE.Color()},warm:{value:new V3()},k:{value:1},su:{value:0},st:{value:1},sk:{value:1},fg:{value:0},sunOn:{value:1},sunOnG:{value:1},bl:{value:0}},
 vertexShader:'varying vec3 d;void main(){d=position;gl_Position=(projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.)).xyww;}',fragmentShader:skyF});
const sky=new THREE.Mesh(new THREE.SphereGeometry(10,48,32),skyM);sky.frustumCulled=false;sky.renderOrder=-5;scene.add(sky);
function setSky(w){const p=PAL[w],u=skyM.uniforms;u.s.value=skyT[p.ciel??w];u.gnd.value.set(...p.gnd);u.warm.value.set(...p.warm);u.k.value=p.k;u.su.value=p.su;u.st.value=p.st;u.sk.value=p.sk;u.bl.value=p.bleu||0;u.sunOn.value=u.sunOnG.value=p.bleu?1:p.ciel?0:1-w}
let ENV=[null,null];function bakeEnv(r){const g=new THREE.PMREMGenerator(r),es=new THREE.Scene(),m=new THREE.Mesh(sky.geometry,skyM);es.add(m);const vs=skyM.vertexShader;skyM.vertexShader='varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';skyM.needsUpdate=true;
 for(const w of[0,1]){setSky(w);skyM.uniforms.fg.value=0;skyM.uniforms.sunOn.value=0;ENV[w]=g.fromScene(es,0,.1,50).texture}skyM.vertexShader=vs;skyM.needsUpdate=true}
// --- Matières photo : 16 couches couleur, 16 couches relief + rugosité
function arr(im){const z=HQ?512:256,c=document.createElement('canvas');c.width=c.height=z;const x=c.getContext('2d',{willReadFrequently:true}),D=new Uint8Array(z*z*4*16);for(let i=0;i<16;i++){x.clearRect(0,0,z,z);x.drawImage(im,(i%2)*512,(i>>1)*512,512,512,0,0,z,z);D.set(x.getImageData(0,0,z,z).data,i*z*z*4)}
 const t=new THREE.DataArrayTexture(D,z,z,16);t.format=THREE.RGBAFormat;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=HQ?8:2;t.needsUpdate=true;return t}
const TC={value:arr(A.c)},TN={value:arr(A.n)},uNight={value:0},uT={value:0};
const MAT=`uniform mediump sampler2DArray tC,tN;${NOISE}
 vec3 lc(vec2 u,float l){vec3 c=texture(tC,vec3(u,l)).rgb;return c*c*(c*.305+.695);}vec3 ln(vec2 u,float l){return texture(tN,vec3(u,l)).rgb;}`;
const mean=[.174,.0175,.317,.255,.306,.608,.262,.115,.594,.66,.487,.666,.114,.021,.99,.5];
// --- Matière des objets modélisés
// Lumière qui diffuse dans la peau (rouge plus loin que le vert et le bleu), et reflets en bandes des cheveux
const LPARS=THREE.ShaderChunk.lights_physical_pars_fragment;const lpars=(irr,post='')=>{const a='vec3 irradiance = dotNL * directLight.color;';if(!LPARS.includes(a))console.error('éclairage peau');const b='reflectedLight.directSpecular += irradiance *';if(!LPARS.includes(b))console.error('reflets peau');return LPARS.replace(a,irr+post).replace(b,'reflectedLight.directSpecular += dotNL * directLight.color *')};
const SSS=`vec3 irradiance=dotNL*directLight.color;if(gSk>.0){float nl=dot(geometryNormal,directLight.direction);vec3 w=vec3(.42,.17,.10)*gSk,q=clamp((nl+w)/(1.+w),0.,1.);irradiance=mix(irradiance,q*q*(3.-2.*q)*vec3(.98,.94,.92)*directLight.color,.85);}`;
function objMat(o={}){const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,...o});m.onBeforeCompile=s=>{s.uniforms.uN=uNight;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 pm;varying vec4 vP;varying vec3 vO;varying float vTy;').replace('#include <begin_vertex>','#include <begin_vertex>\nvP=pm;vO=position;vTy=uv.y;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
 ${NOISE}varying vec4 vP;varying vec3 vO;varying float vTy;uniform float uN;float ff(float k){return smoothstep(1.4,.3,k*max(length(dFdx(vO)),length(dFdy(vO))));}
 vec3 gS;float gH,gSk=0.;float n3(vec3 p){return (vn(p.xy+p.z*1.7)+vn(p.yz+p.x*1.3)+vn(p.zx+p.y*1.9))/3.;}`)
 .replace('#include <lights_physical_pars_fragment>',lpars(SSS)).replace('#include <color_fragment>',`#include <color_fragment>
 float kd=floor(vP.z+.5),rg=vP.x;gH=0.;gS=vec3(0.);float fz=pow(1.-clamp(dot(normalize(vNormal),normalize(vViewPosition)),0.,1.),2.5);float nz=n3(vO*2.3);
 if(kd==1.||kd==15.){vec3 q=kd==1.?vO:vO.xzy;float g=vn(vec2(q.x*9.+q.y*9.,q.z*1.1))*.6+vn(vec2(q.x*31.+q.y*27.,q.z*2.3))*.4;diffuseColor.rgb*=.55+.75*g;rg=.62+.3*g;gH=g*.03;}
 else if(kd==2.){float k=ff(400.);vec3 q=vO*400.;vec3 an=abs(normalize(cross(dFdx(vO),dFdy(vO))+1e-9));float a=an.y>an.x&&an.y>an.z?sin(q.x)*sin(q.z):an.x>an.z?sin(q.z)*sin(q.y):sin(q.x)*sin(q.y);a=.5+.5*a*k;float b=n3(vO*4.);diffuseColor.rgb*=.88+.07*a+.12*(b-.5)+.10*(n3(vO*23.)-.5);gH=a*.0004*k;rg=.86;gS=diffuseColor.rgb*fz*.10;}
 else if(kd==16.){float h=fract(vTy*.92+.18),e=fwidth(vTy)*1.2;float s=smoothstep(.5-e,.5+e,h)*(1.-smoothstep(1.-e,1.,h));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.68,.58),s);float k=ff(260.),y=vO.y*260.;float a=.5+.5*sin((vO.x+vO.z*.8)*260.+1.2*abs(sin(y*.5)))*k;diffuseColor.rgb*=.78+.24*a+.14*n3(vO*5.);diffuseColor.rgb*=1.-.30*smoothstep(.56,.70,n3(vO*2.1+3.))*smoothstep(.35,.6,n3(vO*9.));gH=a*.0006*k;rg=.9;gS=diffuseColor.rgb*fz*.10;}
 else if(kd==18.){float y=vTy,e=fwidth(y)*.8+.004;vec3 co=vec3(.52,.085,.045),go=vec3(.66,.36,.05);diffuseColor.rgb=mix(go,diffuseColor.rgb,smoothstep(1.42-e,1.42+e,y));diffuseColor.rgb=mix(co,diffuseColor.rgb,smoothstep(1.27-e,1.27+e,y));diffuseColor.rgb*=.90+.14*n3(vO*5.);rg=.52+.12*n3(vO*40.);gH=(n3(vO*150.)-.5)*.0006*ff(150.);gS=diffuseColor.rgb*fz*.08;}
 else if(kd==17.){float k=ff(300.),a=.5+.5*sin((vO.x+vO.z)*300.+vO.y*300.)*k,b=n3(vO*3.);diffuseColor.rgb*=.72+.36*a+.30*smoothstep(.45,.7,b);gH=a*.0005*k;rg=.88;gS=diffuseColor.rgb*fz*.08;}
 else if(kd==3.){float a=n3(vO*1.7),b=n3(vO*11.),c=n3(vO*31.);diffuseColor.rgb*=.74+.26*a+.12*b+.14*(c-.5)*ff(31.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.33))),.22);gH=(b*.012+c*.008)*ff(24.)+a*.006;rg=.85+.12*b;}
 else if(kd==4.){float a=n3(vO*5.),b=n3(vO*46.),c=n3(vO*17.);diffuseColor.rgb*=.80+.34*a+.16*(b-.5)*ff(46.);rg=.30+.26*a+.14*b;gH=((b-.5)*.0016*ff(46.)+(c-.5)*.004*ff(17.));gS=diffuseColor.rgb*vec3(1.1,.6,.3)*fz*.05;gSk=.7;}
 else if(kd==5.){float a=atan(vO.y-.62,mod(vO.z+8.,1.));diffuseColor.rgb*=.7+.5*nz;gH=n3(vO*9.)*.02;}
 else if(kd==8.){float a=n3(vO*60.),b=n3(vO*5.);diffuseColor.rgb*=.95+.10*b;rg=.46+.14*a-.06*b;gH=(a-.5)*.0010*ff(60.);gSk=1.;}
 else if(kd==20.){float l=dot(diffuseColor.rgb,vec3(.3,.6,.1)),lv=smoothstep(.40,.26,diffuseColor.g/max(diffuseColor.r,.001))*smoothstep(.05,.2,diffuseColor.r),b=n3(vO*4.);gH=l*.006*smoothstep(14.,5.,length(vViewPosition));rg=.47+.14*(n3(vO*70.)-.5)-.09*b-.12*lv;gSk=1.;}
 else if(kd==9.){float a=n3(vO*15.),b=n3(vO*38.);diffuseColor.rgb*=.88+.24*a+.12*b*ff(38.);gH=(a*.016+b*.006)*ff(20.);rg=1.;gS=diffuseColor.rgb*(fz*.42);}
 else if(kd==10.){float a=vn(vec2(atan(vO.x,vO.z+.3)*46.,vO.y*3.))*.5+vn(vec2(vO.x*70.+vO.z*50.,vO.y*7.))*.5;a=mix(.5,a,ff(26.));diffuseColor.rgb*=.62+.76*a;gH=(a-.5)*.012;rg=.36+.25*(1.-a);gS=diffuseColor.rgb*fz*.25;}
 else if(kd==11.){float a=n3(vO*42.),b=n3(vO*6.);diffuseColor.rgb*=.84+.2*b+.14*a*ff(42.);gH=a*.006*ff(42.);rg=1.;gS=(diffuseColor.rgb+.02)*fz*.5;}
 else if(kd==12.){float a=n3(vO*26.),b=n3(vO*3.);diffuseColor.rgb*=.78+.34*b+.12*a;gH=smoothstep(.35,.6,a)*.0018*ff(26.);rg=.38+.2*b+.12*a;}
 else if(kd==13.){float a=n3(vO*2.);diffuseColor.rgb*=.8+.4*a;rg=.07+.05*n3(vO*9.);gS=diffuseColor.rgb*vec3(1.3,.75,.3)*(.16*(1.-fz)+.1);}
 else if(kd==14.){float k=ff(110.),y=vO.y*44.,x=(vO.x+vO.z*.8)*44.;float a=.5+.5*sin(x+1.2*abs(sin(y*.5)))*(.7+.3*sin(y));a=mix(.5,a,k);diffuseColor.rgb*=.74+.34*a+.14*n3(vO*5.);gH=a*.006*k;rg=.92;gS=diffuseColor.rgb*fz*.22;}
 else if(kd==7.){float a=atan(vO.z,vO.x)*18./6.28318,f=fract(a),id=floor(a);float g=vn(vec2(a*5.,vO.y*.8+id*7.))*.6+vn(vec2(a*17.,vO.y*1.7+id*3.))*.4;diffuseColor.rgb*=(.62+.42*g+.22*h1(vec2(id,3.)))*mix(.3,1.,smoothstep(0.,.07,f)*smoothstep(0.,.07,1.-f));gH=g*.03;rg=.55+.3*g;}
 else{rg=clamp(rg+(nz-.5)*(vP.y>.5?.28:.14),.04,1.);if(vP.y>.5)diffuseColor.rgb*=.82+.3*n3(vO*3.7);}
 float oc=clamp(vP.w,.02,1.);diffuseColor.rgb*=(kd==8.||kd==20.)?pow(vec3(oc),vec3(.45,.85,.95)):vec3(mix(.42,1.,oc));gS*=oc*(1.-.72*uN);`)
 .replace('#include <roughnessmap_fragment>','float roughnessFactor=rg;').replace('#include <metalnessmap_fragment>','float metalnessFactor=vP.y;')
 .replace('#include <normal_fragment_maps>',`{vec3 sx=dFdx(vViewPosition),sy=dFdy(vViewPosition);vec3 r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);float fd=smoothstep(70.,12.,length(vViewPosition));vec3 gg=sign(dt)*(dFdx(gH)*r1+dFdy(gH)*r2);float gl2=length(gg),ad=abs(dt);if(ad>1e-10&&gl2==gl2){gg*=min(1.,ad*.8/max(gl2,1e-12));normal=normalize(ad*normal+gg*fd);}}`)
 .replace('#include <emissivemap_fragment>','if(floor(vP.z+.5)==6.)totalEmissiveRadiance+=diffuseColor.rgb*(.03+2.8*uN);totalEmissiveRadiance+=gS;')};return m}
const solid=objMat(),toy=objMat({envMapIntensity:1.25});
// Halos de lampes
const dot=canvasTex(128,128,(x)=>{const g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#fff');g.addColorStop(.12,'rgba(255,255,255,.55)');g.addColorStop(.4,'rgba(255,255,255,.12)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128)});
SEG=HQ?.62:.4;const barrelG=(()=>{const m=new Mix('stave');const pr=[];for(let i=0;i<=8;i++){const y=-1+i/4;pr.push([.84+.27*(1-y*y),y*1.32])}m.add(G.lathe([[.8,-1.32],...pr,[.8,1.32]],HQ?20:14),'#a98c69',{g:.16});m.add(G.cyl(.82,.82,.08,22),'#8f7452',{y:1.22,g:0,m:'lid'});for(const[y,r]of[[-1.2,.9],[-.92,.99],[-.45,1.1],[.45,1.1],[.92,.99],[1.2,.9]])m.add(G.cyl(r,r,.15,22),'#8d9296',{y,g:0});m.add(G.cyl(.14,.14,.1,10),'#5a1730',{x:1.1,rz:PI/2,g:0,m:'soft'});return m.geo()})();SEG=1;
const board=(map,o={})=>new THREE.MeshStandardMaterial({map,roughness:.38,side:THREE.DoubleSide,...o});
const chevT=canvasTex(256,96,(x,w,h)=>{x.fillStyle='#7c1a33';x.fillRect(0,0,w,h);x.strokeStyle='#f3e9d2';x.lineWidth=18;for(let i=0;i<4;i++){x.beginPath();x.moveTo(24+i*60,14);x.lineTo(52+i*60,48);x.lineTo(24+i*60,82);x.stroke()}});
// --- Eau du miroir : granit sombre, film d'eau, et l'autre monde dans le reflet
const RT=new THREE.WebGLRenderTarget(512,512,{type:THREE.HalfFloatType,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});
const texMat=new THREE.Matrix4(),waterM=new THREE.ShaderMaterial({uniforms:{tC:TC,tN:TN,r:{value:RT.texture},m:{value:texMat},t:uT,wet:{value:1},fc:{value:new THREE.Color()},fd:{value:.001},night:uNight,sd:{value:SUN},sc:{value:new V3()},amb:{value:new V3()},k:{value:[0,1,2,3,4,5,6,7].map(()=>new THREE.Vector3())},s1:{value:null},s2:{value:null},m1:{value:sun.shadow.matrix},m2:{value:sun2.shadow.matrix}},
 vertexShader:'uniform mat4 m;varying vec4 u;varying vec3 w;varying float dp;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;u=m*p;vec4 v=viewMatrix*p;dp=-v.z;gl_Position=projectionMatrix*v;}',
 fragmentShader:`uniform sampler2D r;uniform float t,wet,fd,night;uniform vec3 fc,sd,sc,amb;uniform vec3 k[8];varying vec4 u;varying vec3 w;varying float dp;${MAT}
 uniform sampler2D s1,s2;uniform mat4 m1,m2;
#include <packing>

 float shd(sampler2D s,mat4 mt,float px){vec4 q=mt*vec4(w,1.);vec3 c=q.xyz/q.w;if(c.x<0.||c.y<0.||c.x>1.||c.y>1.||c.z>1.)return 1.;float o=0.;for(int i=0;i<4;i++){vec2 d=vec2(float(i&1)-.5,float(i>>1)-.5)*px*2.;o+=step(c.z-.0009,unpackRGBAToDepth(texture2D(s,c.xy+d)));}return o*.25;}
 void main(){vec2 p=w.xz;float sh=shd(s1,m1,1./SZ1)*shd(s2,m2,1./SZ2);vec3 V=normalize(cameraPosition-w);vec2 g=vec2(vn(p*.55+t*.7)-.5,vn(p*.55+9.-t*.6)-.5)*.011+vec2(vn(p*2.1-t*1.3)-.5,vn(p*2.1+4.+t*1.2)-.5)*.006;float cr=0.;
 for(int i=0;i<8;i++){if(k[i].z<.01)continue;vec2 e=p-k[i].xy;float d=length(e)+.01;float a=sin(d*2.8-t*13.)*exp(-d*.21)*k[i].z;g+=e/d*a*.024;cr+=max(a-.25,0.)*.5;}
 vec2 q=p/9.4;vec2 id=floor(p/vec2(4.7,2.35)+vec2(.5*mod(floor(p.y/2.35),2.),0.)),f=fract(p/vec2(4.7,2.35)+vec2(.5*mod(floor(p.y/2.35),2.),0.));float e=.004+dp*.0007;float j=smoothstep(0.,e+.012,min(f.x,1.-f.x))*smoothstep(0.,e*2.+.02,min(f.y,1.-f.y));
 vec3 gt=lc(q,0.);vec3 al=vec3(.135,.138,.142)*(.45+.55*dot(gt,vec3(.333))/.174)*(.82+.34*h1(id));al*=mix(.42,1.,j);al*=.75+.45*vn(p*.06);
 float pn=vn(p*.075)*.62+vn(p*.33)*.28+vn(p*1.3)*.1;float lw=smoothstep(0.,.2,wet*1.24-pn);float damp=max(lw,.35*smoothstep(0.,.5,wet+.35-pn*.5));
 float fr=pow(1.-max(V.y,0.),4.);float F=clamp(.10+1.05*fr,0.,.96);
 vec3 rf=texture2D(r,u.xy/u.w+g*clamp(20./dp,.12,1.)).rgb;vec3 dif=al*mix(1.,.5,damp)*(amb*mix(.75,1.,sh)+sc*max(sd.y,0.)*.31*sh);
 vec3 N=normalize(vec3(-g.x*3.2,1.,-g.y*3.2)),H=normalize(V+sd);float gl=pow(max(dot(N,H),0.),900.)*2.2*sh+pow(max(dot(N,H),0.),120.)*.06*sh;
 vec3 c=mix(dif+amb*damp*.05,rf*vec3(.94,.96,.97),lw*F)*mix(.8,1.,sh)+sc*gl*max(lw,.12)*.55;c+=cr*lw*(amb*.5+sc*.12);
 float fo=1.-exp(-fd*fd*dp*dp);gl_FragColor=vec4(mix(c,fc,fo),1.);}`});
waterM.fragmentShader=waterM.fragmentShader.replace('SZ1',(HQ?4096:2048)+'.').replace('SZ2',(HQ?1024:512)+'.');waterM.onBeforeRender=()=>{};
const env={wet:CIR.eau,fog:0,vent:0},_f=new THREE.Color(),_m=new THREE.Color();
function applyWorld(w){const p=PAL[w],u=skyM.uniforms;setSky(w);_f.setRGB(...p.fog,THREE.LinearSRGBColorSpace);_m.setRGB(...p.mist,THREE.LinearSRGBColorSpace);u.fg.value=env.fog*.96;u.fc.value.copy(_m);
 sun.color.setRGB(...p.dir,THREE.LinearSRGBColorSpace);sun.intensity=p.di*(1-.72*env.fog);scene.environment=ENV[w];uNight.value=CIR.nuit||w;toy.envMapIntensity=1.25;scene.fog.color.copy(_f).lerp(_m,env.fog);scene.fog.density=L(p.fd||.00042,.019,env.fog);
 const ei=p.env*(1+env.fog*.5);for(const m of envMs)m.envMapIntensity=ei*(m.userData.ei||1);surMonde(w,p);
 const q=waterM.uniforms;q.fc.value.copy(scene.fog.color);q.fd.value=scene.fog.density;q.sc.value.set(...p.dir).multiplyScalar(sun.intensity);q.amb.value.set(...(w?[.22,.22,.32]:[.55,.62,.74]));only[0].visible=!w;only[1].visible=!!w;for(const s of mist)s.material.color.copy(_m)}
const envMs=new Set();
// --- Pièces communes aux circuits : arche de départ, turbos, tremplin
function arche(){const a=TRACK.at(0),gr=new THREE.Group(),mx=new Mix('steel');for(const q of[-1,1]){for(const i of[-1,1])for(const j of[-1,1])mx.add(G.cyl(.16,.16,13.6,8),'#8d9296',{x:q*16.6+i*.7,y:6.8,z:j*.7});for(let y=.6;y<13;y+=1.5)for(const j of[-1,1]){mx.add(G.cyl(.07,.07,2,5),'#8d9296',{x:q*16.6,y:y+.7,z:j*.7,rz:.75});mx.add(G.cyl(.07,.07,2,5),'#8d9296',{x:q*16.6+j*.7,y:y+.7,z:0,rx:.75})}mx.add(G.box(3,.5,3),'#c9bda6',{x:q*16.6,y:.25,m:'stone'})}for(const y of[9,13.4])for(const j of[-1,1])mx.add(G.cyl(.14,.14,33,8),'#8d9296',{y,z:j*.7,rz:PI/2});const f=mx.mesh(solid);f.castShadow=true;gr.add(f);
 const t=canvasTex(1024,128,(x,w,h)=>{x.fillStyle='#f6ecd6';x.fillRect(0,0,w,h);x.save();x.beginPath();x.rect(0,0,w,h);x.rect(20,20,w-40,h-40);x.clip('evenodd');for(let i=-4;i<40;i++){x.fillStyle=i%2?'#a01c2b':'#1e3a6a';x.beginPath();x.moveTo(i*30,h);x.lineTo(i*30+17,h);x.lineTo(i*30+17+h*.6,0);x.lineTo(i*30+h*.6,0);x.fill()}x.restore();x.fillStyle='#7d1a33';x.font="84px 'Lilita One','Arial Black',sans-serif";x.textAlign='center';x.textBaseline='middle';x.fillText('POSTKART',w/2,h/2+5);for(const q of[130,w-130]){x.strokeStyle='#1e3a6a';x.lineWidth=3;for(let j=0;j<4;j++){x.beginPath();for(let k=0;k<=60;k++)x.lineTo(q-78+k*2.6,44+j*14+Math.sin(k*.42)*4);x.stroke()}x.beginPath();x.arc(q,64,30,0,TAU);x.fillStyle='#f6ecd6';x.fill();x.stroke();x.fillStyle='#1e3a6a';x.font="700 24px 'Barlow Condensed',sans-serif";x.fillText('N° '+CIR.n,q,66)}});
 for(const r of[0,PI]){const b=new THREE.Mesh(new THREE.PlaneGeometry(31,4),board(t,{side:THREE.FrontSide,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.45}));b.position.set(0,11.2,r?-.85:.85);b.rotation.y=r;b.castShadow=!r;gr.add(b)}
 const chk=canvasTex(256,32,(x)=>{for(let i=0;i<32;i++)for(let j=0;j<4;j++){x.fillStyle=(i+j)%2?'#e9e6de':'#1f2326';x.fillRect(i*8,j*8,8,8)}});const l=new THREE.Mesh(new THREE.PlaneGeometry(HALF*2+3,3),new THREE.MeshStandardMaterial({map:chk,roughness:.4,transparent:true,opacity:.82}));l.rotation.x=-PI/2;l.position.y=.09;gr.add(l);gr.position.set(a.x,sol(a.x,a.z),a.z);gr.rotation.y=a.h;scene.add(gr)}
const HAZ=[],PADS=[],padM=[];
const padT=canvasTex(64,128,(x)=>{x.clearRect(0,0,64,128);x.strokeStyle='#ffffff';x.lineWidth=12;x.lineJoin='round';for(let i=0;i<3;i++){x.globalAlpha=1-.25*i;x.beginPath();x.moveTo(6,46+i*40);x.lineTo(32,18+i*40);x.lineTo(58,46+i*40);x.stroke()}x.globalAlpha=1;x.lineWidth=3;x.strokeRect(2,2,60,124)});
const pm=new THREE.MeshBasicMaterial({map:padT,transparent:true,color:new THREE.Color(5,1.5,.25),depthWrite:false}),pb=new THREE.MeshStandardMaterial({color:0x15181a,roughness:.3});
const pad=(x,z,h,w)=>{PADS.push({x,z,w});for(const[mm,y,k]of[[pb,.1,1.06],[pm,.13,1]]){const e=new THREE.Mesh(new THREE.PlaneGeometry(6*k,10*k),mm);const g=sol(x,z),pe=Math.atan((sol(x+Math.sin(h)*4,z+Math.cos(h)*4)-sol(x-Math.sin(h)*4,z-Math.cos(h)*4))/8);e.rotation.set(-PI/2+pe,h+PI,0,'YXZ');e.position.set(x,g+y,z);e.renderOrder=1;(w===2?scene:only[w]).add(e)}};padM.push(pm);
function tremplin(RAMP){const p=TRACK.at(RAMP.s),r=new Mix('wood');const w=new THREE.Shape();w.moveTo(0,0);w.lineTo(9,0);w.lineTo(9,2.3);const g=new THREE.ExtrudeGeometry(w,{depth:RAMP.w*2,bevelEnabled:false}).translate(-4.5,0,-RAMP.w).rotateY(-PI/2);r.add(g,'#8a5a30',{});for(let i=0;i<13;i++)r.add(G.box(1,.12,9.25),i%2?'#b98a58':'#a87b4a',{x:(i-6),y:1.24,rx:-.25,g:0,m:'wood'});for(const q of[-1,1])r.add(G.box(.5,.3,9.3),'#8d9296',{x:q*(RAMP.w-.2),y:1.28,rx:-.25,g:0});const e=r.mesh(solid);e.position.set(p.x,sol(p.x,p.z),p.z);e.rotation.y=p.h;e.castShadow=e.receiveShadow=true;scene.add(e)}
