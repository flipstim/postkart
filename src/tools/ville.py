# Convertit les monuments, les immeubles de quai et le tram de « Bordeaux à vélo » vers ../assets/ville.json.
# Usage : pip install playwright && playwright install chromium
#         python3 src/tools/ville.py <dossier contenant index.html et assets/index-*.js de Bordeaux à vélo>
# Le bundle est minifié : les noms ci-dessous (xN, oM, _M, yF…) valent pour assets/index-DvUWrCj5.js
# et sont à retrouver si le projet est reconstruit.
import base64,glob,http.server,json,os,sys,tempfile,shutil,threading
from playwright.sync_api import sync_playwright
src=os.path.abspath(sys.argv[1]);tmp=tempfile.mkdtemp();shutil.copy(os.path.join(src,'index.html'),tmp);os.makedirs(tmp+'/assets')
bundle=glob.glob(os.path.join(src,'assets','index-*.js'))[0];code=open(bundle,encoding='utf8').read()
open(os.path.join(tmp,'assets',os.path.basename(bundle)),'w',encoding='utf8').write("globalThis.__bk=()=>({xN,oM,_M,yF,hF,T:h3,sM,hM,D:$,xO});\n"+code)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
    def __init__(s,*a,**k):super().__init__(*a,directory=tmp,**k)
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),Q);threading.Thread(target=srv.serve_forever,daemon=True).start()
JS="""()=>{const B=__bk(),T=B.T,out={pal:[],geo:{},place:{}},pi=new Map(),bufs=[];let off=0;
const c=new T.Color();const idx=(r,g,b)=>{const k=[r,g,b].map(v=>v.toFixed(4)).join();if(!pi.has(k)){pi.set(k,out.pal.length);out.pal.push([+r.toFixed(4),+g.toFixed(4),+b.toFixed(4)])}return pi.get(k)};
const put=(name,g)=>{if(g.index)g=g.toNonIndexed();const P=g.attributes.position,N=g.attributes.normal,C=g.attributes.color,n=P.count;let m=0;for(let i=0;i<n*3;i++)m=Math.max(m,Math.abs(P.array[i]));const q=m/32767;const nb=n*10,ab=new ArrayBuffer(Math.ceil(nb/4)*4),p=new Int16Array(ab,0,n*3),nn=new Int8Array(ab,n*6,n*3),cc=new Uint8Array(ab,n*9,n);
 for(let i=0;i<n*3;i++){p[i]=Math.round(P.array[i]/q);nn[i]=Math.round(N.array[i]*127)}for(let i=0;i<n;i++)cc[i]=idx(C.getX(i),C.getY(i),C.getZ(i));out.geo[name]={n,q,off};off+=ab.byteLength;bufs.push(new Uint8Array(ab))};
const names={};for(const k in B.D){c.set(B.D[k]);names[idx(c.r,c.g,c.b)]=k}
const X=l=>(l+.5701)*79064.0236,Z=a=>(44.8414-a)*111128.6459,D=Math.PI/180,b0=B.xN[0],hb=b0.heading*D;
for(const m of B.xN){if(/theatre|berland/.test(m.id))continue;put(m.id,m.build(T));const dx=X(m.lon)-X(b0.lon),dz=Z(m.lat)-Z(b0.lat),a=hb;
 // repère local de la Bourse (rotation inverse de ry=-h), puis demi-tour
 const lx=dx*Math.cos(a)+dz*Math.sin(a),lz=-dx*Math.sin(a)+dz*Math.cos(a);out.place[m.id]={x:-lx,z:-lz,ry:-(m.heading*D)+hb+Math.PI}}
[[15.8,13,23.6,3.6],[23.7,14,25,4.4],[19.8,15,22.4,4]].forEach(([w,d,r,i],k)=>{const t=B.oM(T,40+k);const f=[[w/2,0],[-w/2,0],[-w/2,d],[w/2,d]];B._M(t,[[...f[0],'A'],[...f[1],'B'],[...f[2],'B'],[...f[3],'B']],f,{ridge:r,inset:i});for(const q of[-1,1])t.box5(B.D.stone,q*(w/2-.5),r-3,d*.55,.9,5.6,2.2);put('row'+k,t.done())});
// rame complète, reprise de l'assemblage d'origine
const t=['v',1.45],n=['m',.12],r=['d',1.35],i=['p',.22],y=B.yF;const a=y(T,B.hF[0],[['m',.1],['v',.9],n,r,n,['v',1.5],i],{nose:!0,bogie:!0,roof:[[1.55,2.6]]}),o=y(T,B.hF[1],[i,t,n,r,n,t,n,['v',.9],i],{roof:[[-1.2,2.8],[1.7,2]]}),s=y(T,B.hF[2],[i,['v',1.35],n,['v',1.35],i],{bogie:!0,roof:[[0,2.3]]}),cc=y(T,B.hF[3],[i,t,n,r,n,['v',1.6],n,r,n,t,i],{roof:[[-2.1,3.2],[2.1,3.2]]}),l=e=>e.clone().rotateY(Math.PI);
let d=-22;const K=B.xO(T),all=[a,o,s,cc,s,l(o),l(a)],P=[],Nn=[],Cc=[];all.forEach((g,j)=>{const z=d+B.hF[j]/2;d+=B.hF[j];g=(g.index?g.toNonIndexed():g.clone()).translate(0,0,z);P.push(...g.attributes.position.array);Nn.push(...g.attributes.normal.array);Cc.push(...g.attributes.color.array)});const G=new T.BufferGeometry();const F=(q)=>new T.Float32BufferAttribute(q,3);G.setAttribute('position',F(P));G.setAttribute('normal',F(Nn));G.setAttribute('color',F(Cc));const before=out.pal.length;put('tram',G);out.tramPal=before;
out.names=names;let S=new Uint8Array(off),k=0;for(const x of bufs){S.set(x,k);k+=x.length}let str='';for(let i=0;i<S.length;i+=32768)str+=String.fromCharCode(...S.subarray(i,i+32768));return{j:out,b:btoa(str)}}"""
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);g=b.new_page()
    g.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html',wait_until='commit');g.wait_for_function('globalThis.__bk',polling=200);g.wait_for_timeout(1500);r=g.evaluate(JS);b.close()
j=r['j'];j['b']=r['b'];out=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','assets','ville.json')
json.dump(j,open(out,'w'),separators=(',',':'));print(out,os.path.getsize(out)//1000,'ko')
