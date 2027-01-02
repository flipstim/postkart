// Contre-la-montre : seul en piste, sans objets ni pouvoirs, contre le fantôme de son meilleur tour. Ici, ce qui est gardé ; fantome.js le rejoue.
// Un fantôme par circuit et par vitesse : t le temps du tour, p le pilote, d dix relevés par seconde de NF nombres entiers
// (x, z et hauteur en décimètres, cap en centièmes de radian, volant en dixièmes, avancée dans le tour en décimètres, drapeaux : 1 reflet, 2 dérapage à droite, 4 à gauche, 8 aile).
const NF=7,CHRONO={actif:!coupeLue&&(()=>{try{return sessionStorage.getItem('mk_ecran')==='chrono'}catch(e){return false}})(),cle:(c,l)=>'mk_'+cleTour(c,l).replace('best','fantome'),
 lire(c,l){try{const o=JSON.parse(localStorage.getItem(this.cle(c,l)));return o&&o.t>0&&o.t<900&&PILOTS.some(p=>p.id===o.p)&&Array.isArray(o.d)&&o.d.length>=NF*3&&o.d.length%NF===0&&o.d.every(Number.isFinite)?o:null}catch(e){return null}},
 garder(c,l,o){try{localStorage.setItem(this.cle(c,l),JSON.stringify(o))}catch(e){}}};
