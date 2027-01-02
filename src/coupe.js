// Coupes : quatre courses d'affilée, même pilote, même vitesse, des points à chaque arrivée.
// L'état vit dans la session : recharger la page, ce que fait chaque changement de décor, reprend la coupe à la course en cours.
// État : c la coupe, ph la phase (pilote, grille, fini), i la course à courir, p le pilote, l la vitesse, res les arrivées passées, du premier au dernier.
const COUPE=(()=>{let e=coupeLue;const ids=PILOTS.map(p=>p.id),
  garder=()=>{try{e?sessionStorage.setItem('mk_coupe',JSON.stringify(e)):sessionStorage.removeItem('mk_coupe');return true}catch(x){return false}},
  lire=k=>{try{return JSON.parse(localStorage.getItem(k))}catch(x){return null}},
  cle=(c,l)=>'mk_coupe_'+COUPES[c].id+['_eco','','_express'][l];
 // À égalité de points, la dernière arrivée départage
 const classement=()=>{const r=e?e.res:[],der=r.at(-1);return ids.map((id,j)=>({id,pts:r.reduce((a,o)=>a+(BAREME[o.indexOf(id)]||0),0),plus:der?BAREME[der.indexOf(id)]:0,d:der?der.indexOf(id):j})).sort((a,b)=>b.pts-a.pts||a.d-b.d)};
 return{classement,
  possible:(()=>{try{sessionStorage.setItem('mk_essai','1');sessionStorage.removeItem('mk_essai');return true}catch(x){return false}})(),
  get phase(){return e?e.ph:''},get enCours(){return !!e&&e.ph!=='pilote'},get num(){return e.i},get def(){return e&&COUPES[e.c]},get c(){return e?e.c:0},get pilote(){return e?e.p:''},get vitesse(){return e&&e.ph!=='pilote'?e.l:null},get res(){return e?e.res:[]},
  get place(){return classement().findIndex(o=>o.id===e.p)+1},
  meilleur:(c,l)=>lire(cle(c,l)),
  // Coupe choisie au menu : reste à prendre un pilote et une vitesse
  preparer(c){e={c,ph:'pilote',i:0,p:'',l:1,res:[]};return garder()},
  commencer(p,l){Object.assign(e,{ph:'grille',p,l,i:0,res:[]});garder()},
  // Arrivée d'une course ; rend les points, dans l'ordre d'arrivée
  arrivee(ordre){if(!e||e.ph!=='grille')return;e.res.push(ordre);if(e.res.length<COUPES[e.c].c.length)e.i++;else{e.ph='fini';const t=classement(),n={place:t.findIndex(o=>o.id===e.p)+1,pts:t.find(o=>o.id===e.p).pts},a=lire(cle(e.c,e.l));e.rec=!a||n.place<a.place||n.place===a.place&&n.pts>a.pts;if(e.rec)try{localStorage.setItem(cle(e.c,e.l),JSON.stringify(n))}catch(x){}}garder()},
  get record(){return !!(e&&e.rec)},
  rejouer(){Object.assign(e,{ph:'grille',i:0,res:[],rec:false});garder()},
  arreter(){e=null;garder()}}})();
