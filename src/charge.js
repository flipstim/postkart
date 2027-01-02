// Page de chargement : un kart relie les huit étapes de l'édition Sud-Ouest au rythme du chargement, et timbre chaque ville au passage.
const CHARGE=(()=>{const $=i=>document.getElementById(i),page=$('charge'),carte=$('chcarte'),kart=$('chkart'),fait=$('chfait'),route=$('chroute'),svg=$('chmap'),NS=[...page.querySelectorAll('.et')],calme=matchMedia('(prefers-reduced-motion:reduce)').matches;
 const noms=NS.map(e=>e.dataset.n),traits=['chterre','chgar','chroute','chfait'].map($),pins=[...carte.querySelectorAll('use')].map(e=>[e,+e.getAttribute('y')]);
 let LEN=1,S=[],Y=0;
 // Écran vertical : la carte s'étire en hauteur, les timbres gardent leur forme
 function etirer(y,v){if(y===Y)return;Y=y;for(const e of traits)e.setAttribute('d',(v&&e.dataset.v||e.dataset.d).replace(/(-?[\d.]+) (-?[\d.]+)/g,(_,a,b)=>a+' '+(b*y).toFixed(1)));for(const[e,a]of pins)e.setAttribute('y',a*y);$('chmonts').setAttribute('transform',`translate(0 ${850*(y-1)})`);for(const e of NS){e.firstElementChild.setAttribute('cy',e.dataset.y*y);const t=e.querySelector('.ti');t.setAttribute('transform',`translate(0 ${t.dataset.y*y})`);const g=t.firstElementChild,n=t.lastElementChild;if(!g.d0)g.d0=g.getAttribute('transform');const x=+n.getAttribute('x'),z=y>1.2?1.26:1;g.setAttribute('transform',`translate(${x} 0) scale(${z}) translate(${-x} 0) `+g.d0);n.setAttribute('y',80*z)}
  LEN=route.getTotalLength();fait.style.strokeDasharray=LEN;
  // longueur parcourue à chaque étape : la route les rencontre dans l'ordre
  S=[];let l=0;for(const e of NS){const x=+e.dataset.x,z=e.dataset.y*y;let b=l,m=1e9;for(let q=l;q<=LEN+4;q+=4){const c=route.getPointAtLength(Math.min(q,LEN)),d=(c.x-x)**2+(c.y-z)**2;if(d<m){m=d;b=q}else if(m<60&&d>900)break}S.push(l=Math.min(b,LEN))}}
 let p=0,vu=0,sens=1,fini=false,k=1,ox=0,oy=0;
 function taille(){const r=svg.getBoundingClientRect();if(!r.width)return;const a=r.width/r.height,large=innerWidth/innerHeight>=1.55;let w,h,x,y=0;if(large){h=900;w=h*a;x=1600-w;etirer(1)}else{h=890;w=1100;x=466;if(a>w/h){w=h*a;x-=(w-1100)*.6;etirer(1.0001,1)}else{h=w/a;etirer(Math.min(1.7,h/890),1);y=890*Y-h+0}}
  svg.setAttribute('viewBox',`${x} ${y} ${w} ${h}`);k=r.width/w;ox=r.left-page.getBoundingClientRect().left-x*k;oy=r.top-y*k;svg.style.setProperty('--t',Math.max(24,Math.min(34,13/k))+'px');pose()}
 function pose(){const l=LEN*vu,a=route.getPointAtLength(l),b=route.getPointAtLength(Math.min(LEN,l+3)),dx=b.x-a.x;if(Math.abs(dx)>.6)sens=dx>0?1:-1;const g=Math.max(.58,Math.min(1.15,k*1.25));kart.style.transform=`translate(${(ox+a.x*k).toFixed(1)}px,${(oy+a.y*k).toFixed(1)}px) scale(${g*sens},${g})`;fait.style.strokeDashoffset=LEN-l;NS.forEach((e,i)=>e.classList.toggle('vu',l>=S[i]-2))}
 function voir(){pose();const c=LEN*p;let i=0;while(i<S.length-1&&c>=S[i]-2)i++;$('chou').textContent=p>=1?'Tout est prêt !':'En route vers '+noms[i];$('chpc').textContent=Math.round(p*100)+' %';$('chbar').setAttribute('aria-valuenow',Math.round(p*100))}
 let t0=0;function image(t){if(fini)return;requestAnimationFrame(image);const dt=Math.min(.1,(t-t0)/1000);t0=t;if(p-vu>.0005){vu+=(p-vu)*(1-Math.exp(-7*dt));pose()}}
 addEventListener('resize',taille);taille();voir();if(!calme)requestAnimationFrame(image);
 return{// v de 0 à 1 ; saute : le navigateur va être occupé, on place le kart tout de suite
  avance(v,saute){if(fini)return;p=Math.max(p,Math.min(1,v));if(saute||calme)vu=p;voir()},
  // la destination choisie dans le menu est marquée sur la carte
  vers(i,t='Prochaine course'){const e=page.querySelector(`.et[data-i="${i}"]`);if(e)e.classList.add('but');$('chbut').textContent=e?t+' : '+e.dataset.n:'';$('chbut').hidden=!e},
  erreur(msg){if(fini)return;fini=true;page.setAttribute('role','alert');page.classList.add('arret');$('chou').textContent='Le chargement s’est arrêté';$('chpc').hidden=true;$('chbut').hidden=false;$('chbut').textContent=msg||'Vérifie ta connexion, puis réessaie.';$('chre').hidden=false;kart.classList.add('panne')},
  fin(){if(fini)return;p=vu=1;voir();fini=true;removeEventListener('resize',taille);page.classList.add('fini');setTimeout(()=>page.remove(),700)}}})();
document.getElementById('chre').onclick=()=>location.reload();
