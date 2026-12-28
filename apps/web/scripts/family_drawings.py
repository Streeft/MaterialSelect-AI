"""Draws the five family pictures (D-323): `python scripts/family_drawings.py` writes lib/familyDrawings.ts.

Deterministic and original geometry, so the pictures carry the repository's own licence.
"""
import math, random
from pathlib import Path
W,H=320,180
def clip(poly,px,py,nx,ny):
    out=[]
    for i,(x,y) in enumerate(poly):
        x2,y2=poly[(i+1)%len(poly)]
        a=(x-px)*nx+(y-py)*ny; b=(x2-px)*nx+(y2-py)*ny
        if a<=0: out.append((x,y))
        if a*b<0:
            t=a/(a-b); out.append((x+t*(x2-x),y+t*(y2-y)))
    return out
def vor(pts):
    cells=[]
    for i,(x,y) in enumerate(pts):
        c=[(0,0),(W,0),(W,H),(0,H)]
        for j,(u,v) in enumerate(pts):
            if i!=j and c: c=clip(c,(x+u)/2,(y+v)/2,u-x,v-y)
        cells.append(c)
    return cells
def spread(n,seed,it=3):
    r=random.Random(seed); p=[(r.uniform(0,W),r.uniform(0,H)) for _ in range(n)]
    for _ in range(it):
        p=[(sum(a for a,_ in c)/len(c),sum(b for _,b in c)/len(c)) for c in vor(p)]
    return p
f=lambda v:('%.1f'%v).rstrip('0').rstrip('.')
P=lambda c:'M'+'L'.join(f(x)+' '+f(y) for x,y in c)+'Z'
def shrink(c,k):
    cx=sum(x for x,_ in c)/len(c); cy=sum(y for _,y in c)/len(c)
    out=[]
    for x,y in c:
        d=math.hypot(x-cx,y-cy) or 1; out.append((x+(cx-x)*k/d,y+(cy-y)*k/d))
    return out
def hatch(c,ang,step):
    nx,ny=math.cos(ang),math.sin(ang); ds=[x*nx+y*ny for x,y in c]; s=[]; d=math.ceil(min(ds)/step)*step
    while d<max(ds):
        hit=[]
        for i,(x,y) in enumerate(c):
            x2,y2=c[(i+1)%len(c)]; a=x*nx+y*ny-d; b=x2*nx+y2*ny-d
            if a*b<0: t=a/(a-b); hit.append((x+t*(x2-x),y+t*(y2-y)))
        if len(hit)==2: s.append('M%s %sL%s %s'%tuple(f(v) for h in hit for v in h))
        d+=step
    return ''.join(s)
def smooth(p):
    s='M%s %s'%(f(p[0][0]),f(p[0][1]))
    for i in range(1,len(p)-1):
        s+='Q%s %s %s %s'%(f(p[i][0]),f(p[i][1]),f((p[i][0]+p[i+1][0])/2),f((p[i][1]+p[i+1][1])/2))
    return s
def circ(x,y,r): return 'M%s %sa%s %s 0 1 0 %s 0a%s %s 0 1 0 -%s 0'%(f(x-r),f(y),f(r),f(r),f(2*r),f(r),f(r),f(2*r))
R=random.Random(7)
m=vor(spread(20,3))
metais=[('fill',''.join(P(c) for c in m)),('soft',''.join(P(c) for i,c in enumerate(m) if i%3==0)),('fine',''.join(hatch(shrink(c,4),R.uniform(0,math.pi),6) for c in m)),('line',''.join(P(c) for c in m))]
cp=spread(70,11,2); cc=vor(cp)
# a crack: shortest walk along cell edges from top to bottom, near the middle
import heapq
k=lambda q:(round(q[0],1),round(q[1],1)); g={}
for c in cc:
    for i in range(len(c)):
        a,b=k(c[i]),k(c[(i+1)%len(c)])
        if a!=b: g.setdefault(a,set()).add(b); g.setdefault(b,set()).add(a)
src=min((q for q in g if q[1]==0),key=lambda q:abs(q[0]-190)); D={src:0};prev={};h=[(0,src)]
while h:
    d,a=heapq.heappop(h)
    if d>D[a]: continue
    for b in g[a]:
        if b[0] in(0,W): continue
        e=d+math.dist(a,b)
        if e<D.get(b,1e9): D[b]=e;prev[b]=a;heapq.heappush(h,(e,b))
end=min((q for q in D if q[1]>120 and q[1]<140),key=lambda q:D[q]); path=[end]
while path[-1] in prev: path.append(prev[path[-1]])
crack='M'+'L'.join(f(x)+' '+f(y) for x,y in path)
pores=''.join(circ(*cp[i],R.uniform(2.5,4.5)) for i in (4,13,22,37,51,60))
ceram=[('fill',''.join(P(c) for c in cc)),('soft',''.join(P(c) for i,c in enumerate(cc) if i%4==0)),('line',''.join(P(c) for c in cc)),('hole',pores),('strong',crack)]
def chain(r,x,y,a,n,step,turn):
    p=[(x,y)]
    for _ in range(n):
        a+=r.gauss(0,turn); nx,ny=x+step*math.cos(a),y+step*math.sin(a)
        if not(6<nx<W-6): a=math.pi-a
        if not(6<ny<H-6): a=-a
        x+=step*math.cos(a);y+=step*math.sin(a);p.append((x,y))
    return p
r=random.Random(5); ch=[chain(r,r.uniform(20,300),r.uniform(20,160),r.uniform(0,6.28),46,13,.55) for _ in range(9)]
poli=[('fill',P([(0,0),(W,0),(W,H),(0,H)])),('line',''.join(smooth(c) for c in ch[:-1])),('strong',smooth(ch[-1]))]
r=random.Random(9); ec=[]
for i in range(8):
    y0=12+i*22; ph=r.uniform(0,6.28); ec.append([(x,y0+13*math.sin(x/17+ph)+r.uniform(-2,2)) for x in range(-6,W+10,8)])
nodes=[]
for a,b in zip(ec,ec[1:]):
    near=sorted(((math.dist(p,q),((p[0]+q[0])/2,(p[1]+q[1])/2)) for p in a for q in b if 8<p[0]<W-8),key=lambda t:t[0]); got=[]
    for d,q in near:
        if d<15 and all(math.dist(q,o)>45 for o in got): got.append(q)
        if len(got)==3: break
    nodes+=got
elas=[('fill',P([(0,0),(W,0),(W,H),(0,H)])),('line',''.join(smooth(c) for c in ec)),('dot',''.join(circ(x,y,4.2) for x,y in nodes))]
dots=[]
for row in range(5):
    for col in range(-1,20): 
        x=10+col*17+(row%2)*8.5+R.uniform(-1.2,1.2); y=11+row*15.5+R.uniform(-1.2,1.2)
        if 7<x<W-7: dots.append((x,y))
bars=''.join('M0 %sH320V%sH0Z'%(f(97+i*14),f(97+i*14+8)) for i in range(6))
comp=[('fill',P([(0,0),(W,0),(W,H),(0,H)])),('dot',''.join(circ(x,y,5.6) for x,y in dots)),('soft2',bars),('line','M0 90H320')]
out={'metais':metais,'ceramicas':ceram,'polimeros':poli,'elastomeros':elas,'compositos':comp}
CL={'fill':'surface','soft':'tint','soft2':'fibre','fine':'fine','line':'line','hole':'hole','strong':'strong','dot':'fibre'}
if __name__=='__main__':
    s='''/**
 * The five family drawings (D-323), as path data in a 320 by 180 box: how each family is built
 * inside, at a glance. Drawn for this project by a deterministic script and covered by the
 * repository's licence. They carry no value, scale or dimension.
 */
export type DrawingRole = "surface" | "tint" | "fine" | "line" | "hole" | "strong" | "fibre";

export const FAMILY_DRAWINGS = {
'''
    for n,l in out.items():
        s+='  %s: [\n'%n+''.join('    ["%s", "%s"],\n'%(CL[a],d) for a,d in l)+'  ],\n'
    s+='} as const satisfies Record<string, readonly (readonly [DrawingRole, string])[]>;\n\nexport type DrawnFamily = keyof typeof FAMILY_DRAWINGS;\n'
    open(Path(__file__).resolve().parents[1]/'lib/familyDrawings.ts','w',encoding='utf-8',newline='\n').write(s); print(len(s),{n:sum(len(d) for _,d in l) for n,l in out.items()})
