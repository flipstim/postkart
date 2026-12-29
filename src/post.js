// Chaîne d'image : HDR + MSAA → occlusion → halo → rayons → flou d'objectif / de vitesse → ACES, étalonnage, grain.
class Post{constructor(r){this.r=r;this.cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);this.q=new THREE.Mesh(new THREE.PlaneGeometry(2,2));this.q.frustumCulled=false;this.sc=new THREE.Scene();this.sc.add(this.q);
  const vs='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',M=(u,f)=>new THREE.ShaderMaterial({uniforms:u,vertexShader:vs,fragmentShader:'varying vec2 v;'+f,depthTest:false,depthWrite:false}),V=x=>({value:x}),v2=()=>V(new THREE.Vector2());
  const T=(o={})=>new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,depthBuffer:false,...o});
  this.main=T({depthBuffer:true,samples:HQ?4:2});this.main.depthTexture=new THREE.DepthTexture(4,4,THREE.UnsignedIntType);this.ao=T({type:THREE.UnsignedByteType});this.ray=T();this.N=HQ?6:5;this.mip=[...Array(this.N)].map(()=>T());
  const D='uniform highp sampler2D z;uniform vec4 pj;float lz(vec2 u){return pj.w/(texture2D(z,u).r*2.-1.+pj.z);}'; // distance linéaire
  this.pj=V(new THREE.Vector4());
  this.mAO=M({z:V(this.main.depthTexture),pj:this.pj,px:v2()},D+`uniform vec2 px;vec3 P(vec2 u){u=(floor(u/px)+.5)*px;float d=lz(u);return vec3((u*2.-1.)*d/pj.xy,-d);}
   void main(){vec2 v0=(floor(v/px-.25)+.5)*px;float d=lz(v0);if(d>240.){gl_FragColor=vec4(1);return;}vec3 p=P(v0);vec3 dx=P(v0+vec2(px.x,0.))-p,dx2=p-P(v0-vec2(px.x,0.)),dy=P(v0+vec2(0.,px.y))-p,dy2=p-P(v0-vec2(0.,px.y));vec3 n=normalize(cross(abs(dx.z)<abs(dx2.z)?dx:dx2,abs(dy.z)<abs(dy2.z)?dy:dy2));
   float an=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))*6.283,o=0.;float R=2.6;for(int i=0;i<12;i++){float a=an+float(i)*2.4,r=R*sqrt((float(i)+.5)/12.);vec2 s=vec2(cos(a),sin(a))*r*pj.xy*.5/d;s=clamp(s,-.12,.12);vec3 w=P(v0+s)-p;float l=length(w)+.001;o+=max(dot(n,w)/l-.06,0.)*smoothstep(R*1.6,R*.4,l);}
   gl_FragColor=vec4(clamp(1.-o/12.*2.1,0.,1.));}`);
  this.mDn=M({s:V(null),px:v2(),th:V(0)},`uniform sampler2D s;uniform vec2 px;uniform float th;vec3 t(vec2 o){vec3 c=min(texture2D(s,v+o*px).rgb,vec3(60.));return th>0.?c/(1.+max(c.r,max(c.g,c.b))*.03):c;}
   void main(){vec3 c=t(vec2(0.))*.25+(t(vec2(1.,1.))+t(vec2(-1.,1.))+t(vec2(1.,-1.))+t(vec2(-1.,-1.)))*.125+(t(vec2(2.,0.))+t(vec2(-2.,0.))+t(vec2(0.,2.))+t(vec2(0.,-2.)))*.0625;if(th>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(th*.55,th*1.7,l);}gl_FragColor=vec4(c,1.);}`);
  this.mUp=M({s:V(null),px:v2()},`uniform sampler2D s;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int i=-1;i<2;i++)for(int j=-1;j<2;j++)c+=texture2D(s,v+vec2(float(i),float(j))*px).rgb*(i==0?2.:1.)*(j==0?2.:1.);gl_FragColor=vec4(c/16.*.82,1.);}`);this.mUp.blending=THREE.AdditiveBlending;this.mUp.transparent=true;
  this.mRay=M({z:V(this.main.depthTexture),s:V(this.main.texture),sp:V(new V3())},`uniform highp sampler2D z;uniform sampler2D s;uniform vec3 sp;void main(){vec2 d=(sp.xy-v)/26.;vec2 u=v+d*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.067,.0058))));vec3 c=vec3(0.);float w=1.;for(int i=0;i<26;i++){vec2 q=clamp(u,.002,.998);float k=step(.99999,texture2D(z,q).r);vec3 x=min(texture2D(s,q).rgb,vec3(7.));float e=max(1.-length((q-sp.xy)*vec2(1.7,1.))*1.5,0.);c+=x*k*w*e*e;w*=.955;u+=d;}gl_FragColor=vec4(c/26.*sp.z,1.);}`);
  this.mC=((u,f)=>new THREE.ShaderMaterial({uniforms:u,vertexShader:vs.replace(/\bv\b/g,'vUv0'),fragmentShader:'varying vec2 vUv0;'+f,depthTest:false,depthWrite:false}))({s:V(this.main.texture),b:V(this.mip[0].texture),st:V(this.mip[Math.min(3,this.N-1)].texture),a:V(this.ao.texture),r:V(this.ray.texture),z:V(this.main.depthTexture),pj:this.pj,px:v2(),apx:v2(),e:V(1),sp:V(0),dof:V(0),fo:V(20),t:V(0),hq:V(HQ?1:0),ni:V(0),wt:V(0),ab:V(0),mb:V(0),rp:V(new THREE.Matrix4()),iv:V(new THREE.Matrix4()),kp:V([...Array(8)].map(()=>new THREE.Vector4()))},D+`uniform sampler2D s,b,st,a,r;uniform vec2 px,apx;uniform float e,sp,dof,fo,t,hq,ni,wt,ab,mb;uniform mat4 rp,iv;uniform vec4 kp[8];
   vec3 mw(vec2 u,float z0){vec4 w=iv*vec4(vec3(u,z0)*2.-1.,1.);return w.xyz/w.w;}
   float pk(vec3 w,vec4 k){vec3 q=w-k.xyz;q.y*=.62;return k.w<=0.||w.y<k.y-.65?1.:smoothstep(k.w*.82,k.w*1.15,length(q));}
   float coc(float d){return clamp((d-fo)/d*1.25,-1.,1.)*dof;}
   vec3 smp(vec2 u){vec3 c=min(texture2D(s,u).rgb,vec3(40.));return c;}
   float hh(vec2 q){return fract(sin(dot(q,vec2(41.3,289.1)))*9731.7);}
   vec3 drop(vec2 u,float n,float sd){vec2 g=u*vec2(px.y/px.x,1.)*n;g.y+=t*.22*(.4+hh(vec2(floor(g.x),sd)));vec2 i=floor(g),f=fract(g)-.5;float h=hh(i+sd);vec2 o=(vec2(hh(i+sd+3.),hh(i+sd+7.))-.5)*.5;vec2 e=f-o;e.y*=e.y>0.?.62:1.;float R=.10+.20*hh(i+sd+11.),d=length(e)/R;float k=step(h,.42*wt)*smoothstep(1.,.86,d);return vec3(-e/R*d*.075*k,k*(1.-d*.55));}
   void main(){vec2 v0=vUv0,v=v0;float rim=0.;if(wt>.01){vec3 a1=drop(v0,5.,1.),a2=drop(v0,11.,5.);v+=a1.xy+a2.xy*.6;rim=a1.z+a2.z;}
   vec2 c0=v-.5;float r2=dot(v0-.5,v0-.5);vec3 c;vec2 u=v;
   if(mb>.01){float z0=texture2D(z,v).r;vec4 h=rp*vec4(vec3(v,z0)*2.-1.,1.);vec2 q=(v-(h.xy/h.w*.5+.5))*mb;float l=length(q);q*=min(1.,.05/max(l,1e-5));vec3 W=mw(v,z0);for(int i=0;i<8;i++)q*=pk(W,kp[i]);
    float n=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.067,.0058)))),w=0.;c=vec3(0.);if(length(q)<.0008)c=smp(v);else{for(int i=0;i<10;i++){vec2 o=v+q*((float(i)+n)/10.-.5);float a=max(pk(mw(o,texture2D(z,o).r),kp[0]),.001);c+=smp(o)*a;w+=a;}c/=w;}}
   else if(sp>.01){c=vec3(0.);float k=sp*smoothstep(.02,.30,r2)*.11,n=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.067,.0058))));for(int i=0;i<9;i++)c+=smp(v-c0*k*(float(i)+n)/9.);c/=9.;}
   else if(dof>.01){float d=lz(v),R=abs(coc(d));c=smp(v);float w=1.,n0=6.283*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.067,.0058))));for(int i=1;i<44;i++){float fi=float(i),q=sqrt(fi/44.),an=fi*2.39996+n0;vec2 o=vec2(cos(an),sin(an))*q*px*17.;float d2=lz(v+o),R2=abs(coc(d2));float k=smoothstep(q-.12,q+.06,d2<d?R2:min(R,R2));vec3 x=smp(v+o);k*=1.+min(dot(x,vec3(.333)),6.)*.5;c+=x*k;w+=k;}c/=w;}
   else{vec2 ca=c0*r2*.0035;c=vec3(smp(v+ca).r,smp(v).g,smp(v-ca).b);}
   if(ab>.01){vec2 ca=c0*r2*.020*ab;c.r=mix(c.r,smp(v-ca).r,.75);c.b=mix(c.b,smp(v+ca).b,.75);}
   if(hq>.5){float o=(texture2D(a,v+apx*vec2(.8,.8)).r+texture2D(a,v+apx*vec2(-.8,.8)).r+texture2D(a,v+apx*vec2(.8,-.8)).r+texture2D(a,v+apx*vec2(-.8,-.8)).r+texture2D(a,v+apx*vec2(2.4,0.)).r+texture2D(a,v-apx*vec2(2.4,0.)).r+texture2D(a,v+apx*vec2(0.,2.4)).r+texture2D(a,v-apx*vec2(0.,2.4)).r)/8.;c*=mix(1.,o,.82*exp(-dot(c,vec3(.333))*.35));}
   vec3 bl=texture2D(b,v).rgb;vec3 an=vec3(0.);for(int i=-6;i<7;i++)an+=texture2D(st,v+vec2(float(i)*.035,0.)).rgb*exp(-abs(float(i))*.35);
   c+=bl*.115+an*vec3(.35,.5,1.)*.006+texture2D(r,v).rgb*vec3(1.,.82,.58);
   c*=e*(1.-r2*.62);c*=1.+rim*.22;
   c=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.432951)+.238081);c=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c;c=clamp(c,0.,1.);
   float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.12);c*=mix(vec3(.90,.99,1.10),vec3(1.05,1.005,.94),smoothstep(.02,.6,l));c=mix(c,c*c*(3.-2.*c),.18);
   c=mix(12.92*c,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,c));
   float g=fract(sin(dot(gl_FragCoord.xy+fract(t)*91.7,vec2(12.9898,78.233)))*43758.5453)-.5;c+=g*.026*(1.-.6*l);gl_FragColor=vec4(c,1.);}`);
 }
 size(w,h){this.main.setSize(w,h);this.ao.setSize(w>>1,h>>1);this.ray.setSize(w>>2,h>>2);let a=w,b=h;for(const m of this.mip){a=Math.max(2,a>>1);b=Math.max(2,b>>1);m.setSize(a,b);m.w=a;m.h=b}this.mAO.uniforms.px.value.set(1/w,1/h);this.mC.uniforms.px.value.set(1/w,1/h).multiplyScalar(h/900);this.mC.uniforms.apx.value.set(2/w,2/h);this.w=w;this.h=h}
 go(m,t){this.q.material=m;this.r.setRenderTarget(t);this.r.render(this.sc,this.cam)}
 run(o){const e=o.cam.projectionMatrix.elements,U=this.mC.uniforms;this.pj.value.set(e[0],e[5],e[10],-e[14]);// d = -e14 / (ndc + e10)
  this.pj.value.w=e[14];const r=this.r,sh=r.shadowMap.enabled;r.shadowMap.enabled=false;const ac=r.autoClear;if(HQ)this.go(this.mAO,this.ao);
  const d=this.mDn.uniforms;for(let i=0;i<this.N;i++){d.s.value=i?this.mip[i-1].texture:this.main.texture;d.px.value.set(1/(i?this.mip[i-1].w:this.w),1/(i?this.mip[i-1].h:this.h));d.th.value=i?0:o.th;this.go(this.mDn,this.mip[i])}
  r.autoClear=false;for(let i=this.N-1;i>0;i--){this.mUp.uniforms.s.value=this.mip[i].texture;this.mUp.uniforms.px.value.set(1/this.mip[i].w,1/this.mip[i].h);this.go(this.mUp,this.mip[i-1])}r.autoClear=true;
  this.mRay.uniforms.sp.value.copy(o.sun);if(o.sun.z>.001)this.go(this.mRay,this.ray);else{r.setRenderTarget(this.ray);r.setClearColor(0,1);r.clear()}
  U.e.value=o.exp;U.sp.value=o.speed;U.dof.value=o.dof;U.fo.value=o.focus;U.t.value=o.t;U.wt.value=o.wet;U.ab.value=o.ab||0;const mb=o.mb&&o.dof<.01?o.mb.s:0;U.mb.value=mb;if(mb){U.rp.value.copy(o.mb.m);U.iv.value.copy(o.mb.iv);U.kp.value=o.mb.kp}this.go(this.mC,null);r.autoClear=ac;r.shadowMap.enabled=sh}}
