# Carte de la page de chargement : vraies côtes, frontière et fleuves, villes à leurs coordonnées, projection de Mercator.
# Données Natural Earth au 1:10 000 000, domaine public. NATURAL_EARTH : dossier geojson du dépôt nvkelso/natural-earth-vector.
# Écrit le fond de carte et les huit étapes dans index.html, entre <!--carte--> et <!--/carte-->, en gardant les timbres qui s'y trouvent.
import json,math,os,random,re
D=os.environ['NATURAL_EARTH']+'/';PAGE=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','index.html')
K=225 # unités par degré de longitude
merc=lambda la:math.degrees(math.log(math.tan(math.pi/4+math.radians(la)/2)))
Y0=merc(44.841)
xy=lambda lo,la:(780+(lo+1.5)*K,156-(merc(la)-Y0)*K)
X1,X2,Y1,Y2=-1300,2300,-900,2000
# étape : longitude, latitude, puis centre et haut du timbre sur écran large et sur écran vertical
VILLES=dict(bordeaux=(-.5695,44.8412,1100,22,1135,-62),pilat=(-1.2133,44.5893,695,120,640,22),hossegor=(-1.4430,43.6650,655,292,628,226),bayonne=(-1.4748,43.4929,558,452,618,432),landes=(-.7410,44.1480,1112,206,1190,176),toulouse=(1.4440,43.6045,1530,352,1400,590),pic=(.1411,42.9370,1262,694,1130,822),espelette=(-1.4440,43.3410,668,694,660,676))
def geo(f):return [q['geometry']|{'p':q['properties']} for q in json.load(open(D+f))['features'] if q['geometry']]
def simplifie(P,t):
    if len(P)<3:return P
    (ax,ay),(bx,by)=P[0],P[-1];L=math.hypot(bx-ax,by-ay);m=0;k=0
    for i,(x,y) in enumerate(P[1:-1],1):
        d=abs((bx-ax)*(ay-y)-(ax-x)*(by-ay))/L if L>1e-9 else math.hypot(x-ax,y-ay)
        if d>m:m,k=d,i
    return simplifie(P[:k+1],t)[:-1]+simplifie(P[k:],t) if m>t else [P[0],P[-1]]
fmt=lambda P:'M'+'L'.join(f'{x:.0f} {y:.0f}' for x,y in P)
def terre():
    o=[]
    for g in geo('ne_10m_land.geojson'):
        for p in(g['coordinates'] if g['type']=='MultiPolygon' else [g['coordinates']]):
            R=[xy(a,max(-80,min(84,b))) for a,b in p[0]]
            if max(x for x,_ in R)<X1 or min(x for x,_ in R)>X2 or max(y for _,y in R)<Y1 or min(y for _,y in R)>Y2:continue
            C=[]
            for x,y in R: # hors du cadre, les points glissent sur son bord
                q=(min(X2,max(X1,x)),min(Y2,max(Y1,y)))
                if not C or q!=C[-1]:C.append(q)
            h=len(C)//2;S=simplifie(C[:h+1],.9)[:-1]+simplifie(C[h:],.9)
            if max(x for x,_ in S)-min(x for x,_ in S)>9:o.append(fmt(S)+'z')
    return ''.join(o)
def lignes(f,garde,t=.9):
    o=[]
    for g in geo(f):
        if not garde(g['p']):continue
        for l in(g['coordinates'] if g['type']=='MultiLineString' else [g['coordinates']]):
            S=[]
            for p in l:
                q=xy(*p[:2])
                if X1<q[0]<X2 and Y1<q[1]<Y2:S.append(q)
                else:
                    if len(S)>1:o.append(fmt(simplifie(S,t)))
                    S=[]
            if len(S)>1:o.append(fmt(simplifie(S,t)))
    return ''.join(o)
nom=lambda p:(p.get('name_fr') or p.get('name') or '')
def route(P): # une courbe souple, d'étape en étape
    d=f'M{P[0][0]:.0f} {P[0][1]:.0f}';n=len(P);k=.17
    for i in range(n-1):
        a,b,c,e=P[max(i-1,0)],P[i],P[i+1],P[min(i+2,n-1)];L=math.hypot(c[0]-b[0],c[1]-b[1])
        def t(u,v):l=math.hypot(v[0]-u[0],v[1]-u[1]) or 1;m=min(l*k,L*.38);return((v[0]-u[0])/l*m,(v[1]-u[1])/l*m)
        u,v=t(a,c),t(b,e);d+=f'C{b[0]+u[0]:.0f} {b[1]+u[1]:.0f} {c[0]-v[0]:.0f} {c[1]-v[1]:.0f} {c[0]:.0f} {c[1]:.0f}'
    return d
PTS={i:xy(*v[:2]) for i,v in VILLES.items()};rd=random.Random(5)
def pins(): # la forêt tient dans le triangle landais : pointe du Médoc, Nérac, Hossegor
    A,B,C=xy(-1.10,45.25),xy(.22,44.16),xy(-1.33,43.72);o=[]
    for _ in range(4000):
        u,v=rd.random(),rd.random()
        if u+v>1:u,v=1-u,1-v
        p=(A[0]+(B[0]-A[0])*u+(C[0]-A[0])*v,A[1]+(B[1]-A[1])*u+(C[1]-A[1])*v)
        if any(math.hypot(p[0]-q[0],p[1]-q[1])<27 for q in o) or any(math.hypot(p[0]-q[0],p[1]-q[1])<30 for q in PTS.values()):continue
        o.append(p)
    return ''.join(f'<use href="#chpin" x="{x:.0f}" y="{y:.0f}"/>' for x,y in sorted(o,key=lambda p:p[1]))
def monts(): # sommets de la chaîne, d'ouest en est, à leur place ; taille selon l'altitude
    S=[(-1.635,43.309,.9),(-1.30,43.14,1.0),(-1.006,42.988,2.0),(-.719,42.943,2.5),(-.438,42.843,2.9),(-.147,42.774,3.3),(.141,42.90,2.9),(.40,42.70,3.1),(.657,42.631,3.4),(.87,42.79,2.6),(1.086,42.797,2.8),(1.398,42.667,3.1),(1.70,42.63,2.8),(1.93,42.57,2.9),(2.456,42.519,2.8)];o=[]
    for a,b,h in sorted(S,key=lambda s:-s[1]):
        x,y=xy(a,b);H=22+h*19;w=H*.72;o.append(f'<path d="M{x-w:.0f} {y+H*.45:.0f}L{x:.0f} {y-H*.55:.0f}L{x+w:.0f} {y+H*.45:.0f}z" fill="{"#a9b58e" if h<2.2 else "#98a48a"}"/>')
        if h>2.2:n=.30;o.append(f'<path d="M{x-w*n:.0f} {y-H*(.55-n):.0f}L{x:.0f} {y-H*.55:.0f}L{x+w*n:.0f} {y-H*(.55-n):.0f}l{-w*n*.55:.0f}-5-{w*n*.45:.0f} 7-{w*n*.5:.0f}-7z" fill="#fbf6e8"/>')
    return ''.join(o)
s=open(PAGE).read();T={m[1]:m for m in re.finditer(r'<g class="et" data-i="(\w+)" data-n="([^"]+)".*?<g class="tb">(.*?)</g><g class="ca".*?<text[^>]*>([^<]+)</text>',s,re.S)}
F=['Garonne','la Garonne','Adour','Dordogne','la Dordogne','Lot','Tarn','Gironde','Gironde Estuary']
bas,cz=xy(-1.24,44.665),[(-1.12,45.16,11,26),(-1.13,44.965,8,14),(-1.165,44.49,15,13),(-1.17,44.335,11,11)]
arc='M{:.0f} {:.0f}'.format(*xy(-1.262,44.60))+''.join('L{:.0f} {:.0f}'.format(*xy(*p)) for p in[(-1.20,44.66),(-1.13,44.655),(-1.05,44.66),(-1.00,44.69),(-1.06,44.735),(-1.13,44.745),(-1.19,44.735),(-1.235,44.68),(-1.275,44.62)])+'z'
R=route([PTS[i] for i in VILLES]);o=['<!--carte-->']
o.append('<g fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".16"><path d="'+''.join(f'M{x} {y}q18-14 36 0t36 0 36 0' for x,y in[(-300,130),(60,70),(430,90),(250,330),(-160,420),(470,250),(20,520),(560,-60),(620,-250),(-420,250)])+'"/></g>')
o.append(f'<path d="{terre()}" fill="#f6e8c8" stroke="#fff" stroke-width="8" stroke-linejoin="round" paint-order="stroke"/>')
o.append(f'<g fill="#0f6474"><path d="{arc}" stroke="#0f6474" stroke-width="3" stroke-linejoin="round"/>'+''.join('<ellipse cx="{:.0f}" cy="{:.0f}" rx="{}" ry="{}"/>'.format(*xy(a,b),p,q) for a,b,p,q in cz)+'</g>')
o.append(f'<path d="{lignes("ne_10m_admin_0_boundary_lines_land.geojson",lambda p:True)}" fill="none" stroke="#b08d6a" stroke-width="4" stroke-dasharray="2 10" stroke-linecap="round"/>')
g1=lignes('ne_10m_rivers_lake_centerlines.geojson',lambda p:nom(p) in('Garonne','Gironde','la Garonne'));g2=lignes('ne_10m_rivers_lake_centerlines.geojson',lambda p:nom(p) in F and 'aronne' not in nom(p) and 'ironde' not in nom(p))+lignes('ne_10m_rivers_europe.geojson',lambda p:nom(p) in F)
o.append(f'<g fill="none" stroke="#0f6474" stroke-linecap="round" stroke-linejoin="round"><path d="{g2}" stroke-width="4" opacity=".38"/><path d="{g1}" stroke-width="9" opacity=".55"/></g>')
o.append(pins()+monts());L=lambda t,a,b,r=0:'<text class="lieu" transform="translate({:.0f} {:.0f}) rotate({})">{}</text>'.format(*xy(a,b),r,t)
o.append(L('Garonne',.72,44.235,31)+L('Espagne',-2.95,42.80)+L('Adour',-.60,43.60))
o.append(f'<path id="chroute" d="{R}"/><path id="chfait" d="{R}"/>')
for i,v in VILLES.items():
    x,y=PTS[i];m=T[i];o.append(f'<g class="et" data-i="{i}" data-n="{m[2]}" data-x="{x:.0f}" data-y="{y:.0f}" data-l="{v[2]} {v[3]}" data-p="{v[4]} {v[5]}"><path class="fil{" mer" if x<850 and i!="espelette" else ""}"/><circle cx="{x:.0f}" cy="{y:.0f}" r="10" class="pt"/><g class="ti"><g transform="scale(1.2) translate(-45 -8)"><g class="tb">{m[3]}</g><g class="ca" fill="none" stroke="#8e1f3c" stroke-width="3"><circle cx="66" cy="76" r="17"/><circle cx="66" cy="76" r="11"/></g></g></g><text y="132">{m[4]}</text></g></g>')
o.append('<!--/carte-->');i=s.index('<!--carte-->') if '<!--carte-->' in s else s.index('<g id="chcarte">')+16;j=s.index('<!--/carte-->')+13 if '<!--/carte-->' in s else s.index('</g></svg>\n<div id="chkart">')
open(PAGE,'w').write(s[:i]+'\n'.join(o)+s[j:]);print({k:(round(x),round(y)) for k,(x,y) in PTS.items()},len('\n'.join(o))//1000,'ko')
