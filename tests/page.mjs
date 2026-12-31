// Sert src/ et ouvre le jeu dans un navigateur sans écran, boucle d'affichage arrêtée : les tests avancent l'horloge.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..','src');
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webp':'image/webp','.woff2':'font/woff2','.svg':'image/svg+xml'};
export async function ouvrir({w=900,h=500,cinema=false,tactile=false,circuit='bordeaux',avant}={}){
  const srv=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));
    if(!f.startsWith(root)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
  await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));const base=`http://127.0.0.1:${srv.address().port}`;
  const nav=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const ctx=await nav.newContext({viewport:{width:w,height:h},hasTouch:tactile,isMobile:tactile}),page=await ctx.newPage(),erreurs=[];page.setDefaultTimeout(240000);
  page.on('pageerror',e=>erreurs.push(String(e)));page.on('console',m=>{if(m.type()==='error')erreurs.push(m.text().slice(0,400))});
  page.on('request',q=>{if(!/^(data|blob):/.test(q.url())&&!q.url().startsWith(base))erreurs.push('requête externe : '+q.url())});
  page.on('response',r=>{if(r.status()>=400)erreurs.push(r.status()+' '+r.url())});
  await page.addInitScript(hq=>{window.requestAnimationFrame=()=>0;localStorage.setItem('mk_hq',hq)},cinema?'1':'0');
  if(avant)await avant(page);
  await page.goto(base+'/#'+circuit);await charge(page);
  return{page,erreurs,fermer:async()=>{await nav.close();srv.close()}}}
// la page de chargement s'efface quand tout est prêt
export const charge=page=>page.waitForFunction(()=>{const c=document.getElementById('charge');return window.MK&&(!c||c.classList.contains('fini'))},null,{polling:200});
export function bilan(nom,ko){if(ko.length){console.log(`${nom} : ${ko.length} anomalie(s)`);for(const k of ko)console.log('  -',k);process.exitCode=1}else console.log(`${nom} : ok`)}
