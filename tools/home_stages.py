"""Pip's cottage, one Blender kit for all seven building steps.
Run Blender -b --factory-startup --python-exit-code 1 --python tools/home_stages.py.

Leon, 2026-12-21: the home looked the same after every upgrade. Each paid step
now changes the outline: cabin, timber house, room behind, left wing, right
wing, a second floor and last a cellar hatch under a golden sun.

Coordinates are the game's own: x right, y up, z towards the door. A colour that
is not a hex value is a name, filled in with the player's paint by
terrain-cottage.js. Occlusion is cast here once, so shade under the eaves costs
nothing on a tablet.
"""
import bpy,bmesh,json,math,random,base64,struct
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree

FRONT=1.45
modules={}
now=None
warp=None
opening=False
rnd=random.Random(7)

def module(name):
    global now,warp
    now=modules[name]={'groups':{},'glow':[]};warp=None
def cut_doorway(bm):
    """A real hole behind the door, so Pip can walk through when it opens."""
    ring=arch(.5,.18,1.36,8)
    near=lambda f:abs(f.calc_center_median().x)<1.7 and f.calc_center_median().y<2.2
    for (x0,y0),(x1,y1) in zip(ring,ring[1:]+ring[:1]):
        if math.hypot(x1-x0,y1-y0)<1e-6:continue
        n=Vector((y1-y0,x0-x1,0)).normalized()
        fs=[f for f in bm.faces if near(f) and any(abs(v.co.x)<.62 and v.co.y<2 or True for v in f.verts)]
        bmesh.ops.bisect_plane(bm,geom=fs+[e for e in {e for f in fs for e in f.edges}]+[v for v in {v for f in fs for v in f.verts}],plane_co=Vector((x0,y0,0)),plane_no=n,dist=1e-5)
    def inside(c):
        return .18<c.y and abs(c.x)<.5 and (c.y<1.36 or (c.x/.5)**2+((c.y-1.36)/.47)**2<1)
    bmesh.ops.delete(bm,geom=[f for f in bm.faces if inside(f.calc_center_median())],context='FACES')
def emit(bm,color,coat,glow=False):
    # Painted planks and timbers stay light. Strong grain turned them muddy.
    if coat=='boards':coat='sandedWood'
    if opening:cut_doorway(bm)
    bmesh.ops.triangulate(bm,faces=bm.faces[:])
    bm.verts.index_update()
    vs=[tuple(warp(*v.co)) if warp else tuple(v.co) for v in bm.verts]
    tris=[[vs[v.index] for v in f.verts] for f in bm.faces]
    if glow:now['glow']+=tris
    else:now['groups'].setdefault((color,coat),[]).extend(tris)
    bm.free()
def solid(points,faces,color,coat,bevel=0,segments=1):
    bm=bmesh.new()
    vs=[bm.verts.new(p) for p in points]
    for f in faces:bm.faces.new([vs[i] for i in f])
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:])
    if bevel:
        bmesh.ops.bevel(bm,geom=bm.edges[:],offset=bevel,segments=segments,affect='EDGES',profile=.5,clamp_overlap=True)
    emit(bm,color,coat)
def extrude(poly,a,b,color,coat='boards',bevel=0,at=lambda u,v,d:(u,v,d)):
    """A flat outline (u,v) pulled from depth a to depth b."""
    n=len(poly)
    solid([at(u,v,a) for u,v in poly]+[at(u,v,b) for u,v in poly],
        [list(range(n)),list(range(n,2*n))]+[[i,(i+1)%n,n+(i+1)%n,n+i] for i in range(n)],color,coat,bevel)
def box(x,y,z,w,h,d,color,coat='boards',bevel=.018,turn=0,at=None):
    c,s=math.cos(turn),math.sin(turn)
    poly=[(x+u*w/2*c-v*h/2*s,y+u*w/2*s+v*h/2*c) for u,v in ((-1,-1),(1,-1),(1,1),(-1,1))]
    extrude(poly,z-d/2,z+d/2,color,coat,0 if min(w,h,d)<.062 else min(bevel,min(w,h,d)*.3),at or (lambda u,v,e:(u,v,e)))
def beam(p,q,w,z,d,color='beam',coat='boards',at=None):
    """A timber between two points on a wall, with a hand-cut edge."""
    dx,dy=q[0]-p[0],q[1]-p[1]
    box((p[0]+q[0])/2,(p[1]+q[1])/2,z,math.hypot(dx,dy),w,d,color,coat,.02,math.atan2(dy,dx),at)
def cylinder(x,y,z,r,h,color,coat,top=None,n=12,axis='y',bevel=0):
    top=r if top is None else top
    def at(a,k,rr):
        u,v,w=rr*math.cos(a),(k-.5)*h,rr*math.sin(a)
        return (x+u,y+v,z+w) if axis=='y' else (x+u,y+w,z+v) if axis=='z' else (x+v,y+u,z+w)
    ps=[at(i*2*math.pi/n,0,r) for i in range(n)]+[at(i*2*math.pi/n,1,top) for i in range(n)]
    solid(ps,[list(range(n)),list(range(n,2*n))]+[[i,(i+1)%n,n+(i+1)%n,n+i] for i in range(n)],color,coat,bevel)
def ball(x,y,z,a,b,c,color,coat,seg=10,rings=6):
    bm=bmesh.new()
    bmesh.ops.create_uvsphere(bm,u_segments=seg,v_segments=rings,radius=1)
    for v in bm.verts:v.co=Vector((x+v.co.x*a,y+v.co.z*b,z-v.co.y*c))
    emit(bm,color,coat)
def sheet(rows,color,coat,flip=False,glow=False):
    """A wall as a grid of points. Neighbouring faces share their shade."""
    bm=bmesh.new()
    grid=[[bm.verts.new(p) for p in row] for row in rows]
    for a,b in zip(grid,grid[1:]):
        for i in range(len(a)-1):
            q=[a[i],a[i+1],b[i+1],b[i]]
            if len({tuple(v.co) for v in q})<4:
                q=[v for k,v in enumerate(q) if tuple(v.co) not in [tuple(o.co) for o in q[:k]]]
            if len(q)>2:bm.faces.new(q[::-1] if flip else q)
    emit(bm,color,coat,glow)
def arch(half,foot,shoulder,n=10):
    """A door outline: straight sides below a round top."""
    return [(-half,foot),(half,foot)]+[(half*math.cos(i*math.pi/n),shoulder+half*.94*math.sin(i*math.pi/n)) for i in range(n+1)]
def band(inner,outer,a,b,color,coat='boards',at=lambda u,v,d:(u,v,d)):
    """The frame between two outlines with the same number of points, open below."""
    n=len(inner)
    ps=[at(u,v,d) for line in (inner,outer) for d in (a,b) for u,v in line]
    fs=[]
    for i in range(n-1):
        j=i+1
        fs+=[[i,j,n+j,n+i],[2*n+i,3*n+i,3*n+j,2*n+j],[n+i,n+j,3*n+j,3*n+i],[i,2*n+i,2*n+j,j]]
    fs+=[[0,n,3*n,2*n],[n-1,3*n-1,4*n-1,2*n-1]]
    solid(ps,fs,color,coat,.016)

class Roof:
    """A gently swayed roof: steep at the ridge, kicked out at the eaves.
    u runs across the ridge and v along it."""
    def __init__(s,half,eave,ridge,over=.27,sway=.085):
        s.half,s.eave,s.ridge,s.over,s.sway=half,eave,ridge,over,sway
        s.reach=half+over
        s.slope=(ridge-eave)/half
    def y(s,u):
        t=min(1.3,abs(u)/s.half)
        return s.ridge-(s.ridge-s.eave)*t-s.sway*math.sin(math.pi*min(1,t))+max(0,t-.86)*.34*(s.ridge-s.eave)
    def across(s,y):
        """Half the wall width that still fits under the roof at height y."""
        if y<=s.y(s.half):return s.half
        lo,hi=0,s.half
        for _ in range(30):
            mid=(lo+hi)/2
            lo,hi=(mid,hi) if s.y(mid)>y else (lo,mid)
        return lo
    def tiles(s,v0,v1,at,rows,width,back=False,simple=False,caps=True,sag=.045):
        """at(u,y,v) places a point. Each tile is a rounded tongue of clay."""
        pitch=[i/rows*s.reach for i in range(rows+1)]
        mid,span=(v0+v1)/2,(v1-v0)/2
        dip=lambda v:-sag*(1-min(1,abs((v-mid)/span))**2)
        for side in (-1,1):
            flat=simple or back and side<0
            # The boards beneath close every gap between the tiles.
            n=6
            line=[s.reach*i/n for i in range(n+1)]
            for a,b in zip(line,line[1:]):
                ps=[at(side*u,s.y(u)+dy+dip(v)*.6,v) for v in (v0+.03,v1-.03) for u,dy in ((a,-.05),(b,-.05),(b,.02),(a,.02))]
                solid(ps,[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],'umber','shingle')
            for r in range(rows):
                u0,u1=pitch[r],pitch[r+1]+.055
                y0,y1=s.y(u0),s.y(u1)
                if r==rows-1:u1+=.02
                L=math.hypot(u1-u0,y1-y0);tu,ty=(u1-u0)/L,(y1-y0)/L;nu,ny=-ty,tu
                cols=max(1,round((v1-v0)/(width*(6 if flat else 1))));w=(v1-v0)/cols
                for c in range(-1,cols):
                    a=v0+(c+(.5 if r%2 else 1))*w;b=a+w
                    a,b=max(a,v0),min(b,v1)
                    if b-a<.05:continue
                    # Rounded lower lip, high middle and a small random lift.
                    lift=.028+rnd.uniform(-.006,.012);g=.009;thick=.05
                    m=(a+b)/2;h=(b-a)/2-g;cut=min(.075,h*.6)
                    if flat:outline=[(0,-h),(L,-h),(L,h),(0,h)]
                    else:outline=[(0,-h),(L-cut,-h),(L-cut*.25,-h+cut*.62),(L,0),(L-cut*.25,h-cut*.62),(L-cut,h),(0,h)]
                    skew=rnd.uniform(-.012,.012)
                    def p(l,q,e):
                        e+=.018*(1-(q/h)**2)*(0 if flat else 1)+lift*l/L
                        v=m+q
                        return at(side*(u0+tu*(l+skew)+nu*e),y0+ty*(l+skew)+ny*e+dip(v),v)
                    k=len(outline)
                    tone='roof'+str(rnd.choice([0,0,1,1,1,2,2,3]))
                    solid([p(l,q,.0) for l,q in outline]+[p(l,q,thick) for l,q in outline],
                        [list(range(k)),list(range(k,2*k))]+[[i,(i+1)%k,k+(i+1)%k,k+i] for i in range(k)],tone,'clay',0)
        if caps:s.caps(v0,v1,at,sag)
    def caps(s,v0,v1,at,sag=0):
        mid,span=(v0+v1)/2,(v1-v0)/2
        dip=lambda v:-sag*(1-min(1,abs((v-mid)/span))**2)
        # Half-round caps lie over the ridge, each one lapping the next.
        n=max(3,round((v1-v0)/.3));w=(v1-v0+.06)/n
        for i in range(n):
            v=v0-.03+(i+.5)*w;big=.012 if i%2 else 0
            poly=[((.108+big)*math.cos(a*math.pi/5),(.092+big)*math.sin(a*math.pi/5)) for a in range(6)]
            poly=[(.118+big,-.06)]+poly+[(-.135-big,-.06)]
            solid([at(u,s.ridge+.045+q+dip(v),v+e*(w/2+.012)) for e in (-1,1) for u,q in poly],
                [list(range(8)),list(range(8,16))]+[[j,(j+1)%8,8+(j+1)%8,8+j] for j in range(8)],'ridge','clay')
    def verge(s,v,at,depth=.12,color='beam',high=.15,n=9):
        """The curved board that finishes a gable end."""
        us=[s.reach*i/n for i in range(n+1)]
        for side in (-1,1):
            lower=[(side*u,s.y(u)-high) for u in us];upper=[(side*u,s.y(u)+.015) for u in us]
            poly=lower+upper[::-1]
            k=len(poly);m=n+1
            ps=[at(u,y,v+e) for e in (-depth/2,depth/2) for u,y in poly]
            fs=[[i,i+1,k-2-i,k-1-i] for i in range(n)]
            solid(ps,fs+[[k+j for j in f] for f in fs]+[[i,(i+1)%k,k+(i+1)%k,k+i] for i in range(k)],color,'boards')

IVORY='#fff0cd'
SKY,SHEEN='#7fb3c8','#b9dfe6'
def bricks(x,y,z,n,at=None,span=.2):
    """Where the plaster has worn away. Always beside a timber."""
    for i in range(n):
        r=i//2
        box(x+(i%2-.5)*span+(r%2)*.06,y+r*.108,z,span-.022,.09,.034,rnd.choice(['#e0a27e','#d6926e','#ecb892']),'stone',.014,rnd.uniform(-.02,.02),at)
def window(x,y,z,w,h,at=lambda u,v,d:(u,v,d),frame='beam',sill=True,cross=True):
    glass=[(x-w/2,y-h/2),(x+w/2,y-h/2),(x+w/2,y+h/2),(x-w/2,y+h/2)]
    # Sky by day. The warm light belongs to the evening.
    extrude(glass,z,z+.03,SKY,'glass',0,at)
    extrude([(x-w/2,y),(x+w/2,y+h*.2),(x+w/2,y+h/2),(x-w/2,y+h/2)],z+.028,z+.036,SHEEN,'glass',0,at)
    pane([(u,v) for u,v in glass],z+.042,at)
    e=.085
    for s in (-1,1):
        box(x+s*(w/2+e/2-.01),y,z+.045,e,h+e*2,.12,frame,bevel=.02,at=at)
        box(x,y+s*(h/2+e/2-.01),z+.045,w,e,.11,frame,bevel=.02,at=at)
    if cross:
        box(x,y,z+.05,.034,h,.035,IVORY,bevel=.008,at=at);box(x,y,z+.05,w,.034,.035,IVORY,bevel=.008,at=at)
    if sill:box(x,y-h/2-.095,z+.075,w+.27,.065,.2,frame,bevel=.018,at=at)
def pane(outline,z,at=lambda u,v,d:(u,v,d)):
    """What lights up after dark. The game draws it in front of the glass."""
    bm=bmesh.new();f=bm.faces.new([bm.verts.new(at(u,v,z)) for u,v in outline])
    emit(bm,'','',True)
def door(z):
    """The frame, a warm hall behind it and two worn stone steps. The leaf is
    a separate module, hung on the right, because it opens."""
    foot,top=.3,1.36
    inner,outer=arch(.47,foot,top,12)[1:],arch(.615,foot,top,12)[1:]
    band(inner+[(-.47,foot)],outer+[(-.615,foot)],z-.06,z+.15,'jamb')
    # The hall narrows towards a lit far wall. It is only seen when the door opens.
    ring=arch(.5,foot,top,8);far=[(u*.94,foot+(v-foot)*1.3) for u,v in ring]
    n=len(ring);deep=z-1.12
    for i in range(1,n):
        j=(i+1)%n
        sheet([[(*ring[i],z-.05),(*far[i],deep)],[(*ring[j],z-.05),(*far[j],deep)]],'hall','sandedWood')
    solid([(-.5,foot,z-.05),(.5,foot,z-.05),(.47,foot,deep),(-.47,foot,deep),(-.5,foot-.05,z-.05),(.5,foot-.05,z-.05),(.47,foot-.05,deep),(-.47,foot-.05,deep)],
        [[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],'#b9743f','sandedWood')
    extrude(far,deep-.03,deep,'halllight','sandedWood')
    box(0,foot+.015,z-.5,.5,.02,.66,'door','cloth',0)
    pane([(u*.98,v) for u,v in far],deep+.012)
    for y,d,w in ((.225,.27,1.3),(.09,.52,1.52)):
        box(0,y,z+.1+d/2,w,.15 if y>.1 else .18,d+.1,'#b9a793' if y>.1 else '#a8978a','stone',.04)
def leaf():
    """The round-topped plank door itself. x is measured from its hinge."""
    global warp
    module('leaf');z=0;foot,top=.3,1.36
    warp=lambda x,y,d:(x-.46,y,d)
    extrude(arch(.452,foot+.012,top,10),z-.012,z+.004,'door2','boards')
    edges=[-.45+i*.18 for i in range(6)]
    up=lambda u:top+.94*math.sqrt(max(0,.455**2-u*u))
    for a,b in zip(edges,edges[1:]):
        a,b=a+.006,b-.006
        extrude([(a,foot+.02),(b,foot+.02),(b,up(b)),((a+b)/2,up((a+b)/2)),(a,up(a))],z,z+.075,'door','boards',.012)
    for y in (.56,1.0):box(0,y,z+.09,.84,.1,.035,'door2',bevel=.014)
    # An arched light with four panes.
    light=arch(.215,1.17,1.42,8)
    extrude(light,z+.07,z+.088,SKY,'glass');pane(light,z+.094)
    rim=arch(.27,1.115,1.42,8)
    band(light[1:]+[light[0]],rim[1:]+[rim[0]],z+.05,z+.125,'door2')
    box(0,1.143,z+.09,.54,.06,.07,'door2',bevel=.014)
    box(0,1.395,z+.105,.03,.47,.03,'door2',bevel=.006);box(0,1.4,z+.105,.42,.03,.03,'door2',bevel=.006)
    ball(-.33,.93,z+.15,.052,.052,.05,'#ffce58','brass');cylinder(-.33,.93,z+.09,.04,.06,'#dba13c','brass',axis='z',n=10)
    for y in (.56,1.0):box(.3,y,z+.112,.22,.045,.018,'#4a4148','metal',.006)
    warp=None
def lantern(x,y,z):
    box(x,y+.2,z+.03,.07,.16,.05,'#4a3b3a','metal');box(x,y+.255,z+.1,.034,.034,.19,'#4a3b3a','metal',.008)
    cylinder(x,y+.2,z+.17,.022,.07,'#4a3b3a','metal',n=8)
    cylinder(x,y+.13,z+.17,.125,.085,'#4a3b3a','metal',.03,n=6)
    cylinder(x,y,z+.17,.062,.19,'#ffcf7c','glass',.088,n=6)
    for i in range(6):
        a=i*math.pi/3
        solid([(x+r*math.cos(a+o),y+k,z+.17+r*math.sin(a+o)) for k,r in ((-.095,.066),(.095,.094)) for o in (-.1,.1)]+
              [(x+(r-.02)*math.cos(a+o),y+k,z+.17+(r-.02)*math.sin(a+o)) for k,r in ((-.095,.066),(.095,.094)) for o in (-.1,.1)],
              [[0,1,3,2],[4,5,7,6],[0,1,5,4],[2,3,7,6],[0,2,6,4],[1,3,7,5]],'#4a3b3a','metal')
    pane([(x-.03,y-.09),(x+.03,y-.09),(x+.042,y+.09),(x-.042,y+.09)],z+.262)
    cylinder(x,y-.115,z+.17,.05,.045,'#4a3b3a','metal',.078,n=6)
def footing(x0,x1,z0,z1,h=.26):
    """A plinth of separate stones around the outside."""
    box((x0+x1)/2,h/2-.03,(z0+z1)/2,x1-x0-.05,h,z1-z0-.05,'#8d7a70','stone',0)
    # The walking camera always looks north. Only the front earns single stones.
    for z in (z1,):
        n=max(2,round((x1-x0)/.42));w=(x1-x0+.08)/n
        for i in range(n):box(x0-.04+(i+.5)*w,h/2-.02+rnd.uniform(0,.02),z,w-.02,h+.02,.12,rnd.choice(['#a08d80','#8f7f78','#b19e8d']),'stone',.035)
    for x in (x0,x1):
        n=max(2,round((z1-z0)/.42));w=(z1-z0)/n
        for i in range(n):box(x,h/2-.02+rnd.uniform(0,.02),z0+(i+.5)*w,.12,h+.02,w-.02,rnd.choice(['#a08d80','#8f7f78','#b19e8d']),'stone',0)
def gable(roof,at,foot,coat='plaster',color='wall',flip=False,cols=8):
    ys=[foot+(roof.y(roof.half)-foot)*i/4 for i in range(5)]
    top=roof.y(0)-.03
    ys+=[ys[-1]+(top-ys[-1])*(i+1)/5 for i in range(5)]
    sheet([[at((2*i/cols-1)*roof.across(y+.04),y) for i in range(cols+1)] for y in ys],color,coat,flip)
def side_wall(x,z0,z1,y0,y1,flip,n=5):
    sheet([[(x,y0+(y1-y0)*j/4,z0+(z1-z0)*i/n) for i in range(n+1)] for j in range(5)],'wall','plaster',flip)
CORE=lambda u,y,v:(u,y,v)
EAST=lambda x:(lambda u,v,d:(x+d,v,-u))
WEST=lambda x:(lambda u,v,d:(x-d,v,u))
def lean(eave,amount=.1):
    """The walls of the main house widen a little towards the roof."""
    def f(x,y,z):
        if y>=eave:return x,y,z
        k=min(1,max(0,(abs(x)-.62)/.5));k=k*k*(3-2*k)
        return x-math.copysign(amount*k*(1-max(0,y)/eave),x),y,z
    return f

def cabin():
    """One. Pale planks, a thin roof and a crooked stovepipe."""
    global warp,opening
    W,E,back=1.13,1.5,-.45
    module('cabin');r=Roof(W,E,2.58,over=.24)
    warp=lean(E)
    footing(-W+.02,W-.02,back,FRONT-.03)
    y=.22
    i=0
    while y<r.y(0)-.12:
        # Uneven planks, each a little proud of the one above.
        h=.215 if i%3 else .19
        a,b=r.across(y+.03),r.across(min(r.y(0)-.05,y+h+.03))
        joint=[-.31,.4,-.62,.1][i%4]
        for l,q in ((-1,joint),(joint,1)):
            pts=[]
            for u,v,k in ((l,y,a),(q,y,a),(q,y+h,b),(l,y+h,b)):
                pts.append((u*k+(.005 if u==joint and l==joint else -.005 if u==joint else 0),v))
            z=FRONT-.02+rnd.uniform(-.004,.004)
            opening=y<1.9
            solid([(u,v,z-.06) for u,v in pts]+[(u,v,z+(.026 if v==y else .004)) for u,v in pts],
                [[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],['#f5dcae','#ead0a0','#f5dcae','#fbe8c4'][(i*2+(l==joint))%4],'boards',0 if opening else .01)
            opening=False
        for s in (-1,1):
            if y+h<E+.1:box(s*W,y+h/2,(back+FRONT)/2,.07,h-.012,FRONT-back-.04,['#f5dcae','#ead0a0','#f5dcae','#fbe8c4'][i%4],'boards',.012)
        y+=h;i+=1
    # A board behind the planks closes the joints.
    opening=True
    gable(r,lambda u,y:(u,y,FRONT-.045),.2,'boards','#b98a55')
    opening=False
    gable(r,lambda u,y:(u,y,back),.2,'boards','#ead0a0',True,4)
    for s in (-1,1):
        box(s*(W-.005),E/2+.08,FRONT+.005,.12,E-.1,.13,'beam')
        box(s*(W-.005),E/2+.08,back,.12,E-.1,.12,'beam')
    side(W,back,E,.45)
    door(FRONT)
    warp=None
    r.tiles(back-.18,FRONT+.24,CORE,5,.34)
    r.verge(FRONT+.2,CORE,.09,high=.12);r.verge(back-.14,CORE,.08,high=.1)
    # Tin pipe with a hat, tipped a few degrees.
    x,z=.62,.35
    warp=lambda a,b,c:(a+(b-1.9)*.045,b,c)
    cylinder(x,2.13,z,.17,.1,'#4c4a50','metal',.13)
    cylinder(x,2.5,z,.095,.75,'#5d5b61','metal',n=12)
    for y in (2.35,2.72):cylinder(x,y,z,.11,.04,'#77747a','metal')
    cylinder(x,2.96,z,.2,.12,'#4c4a50','metal',.045)
    cylinder(x,2.885,z,.2,.03,'#77747a','metal')
    warp=None
def side(W,back,E,at_z,w=.5,h=.52,y=.98):
    window(-at_z,y,.035,w,h,at=EAST(W));window(at_z,y,.035,w,h,at=WEST(-W))
def chimney(x,z,top,foot):
    y,i=foot,0
    while y<top:
        for s in (-1,1):
            j=.05 if i%2 else -.05
            box(x+s*.115+j*.5,y+.075,z+.1,.215-s*j,.138,.2,rnd.choice(['#a99a92','#96867f','#b7a597','#8c7b76']),'stone',.026)
            box(x+s*.115-j*.5,y+.075,z-.1,.215+s*j,.138,.2,rnd.choice(['#a99a92','#96867f','#b7a597','#8c7b76']),'stone',.026)
        y+=.15;i+=1
    box(x,y+.045,z,.62,.1,.58,'#766660','stone',.03)
    for s in (-1,1):cylinder(x+s*.13,y+.17,z,.085,.17,'#c96f4a','clay',.07,n=10)
def timber(name,W,E,R,upstairs):
    """Two to five, and again a floor taller at six."""
    global warp,opening
    back=-.85
    module(name);r=Roof(W,E,R)
    warp=lean(E,.11)
    footing(-W+.02,W-.02,back,FRONT-.03)
    opening=True
    gable(r,lambda u,y:(u,y,FRONT),.2)
    opening=False
    gable(r,lambda u,y:(u,y,back),.2,flip=True,cols=4)
    side_wall(W,FRONT,back,.2,E+.05,False);side_wall(-W,back,FRONT,.2,E+.05,False)
    z=FRONT+.03
    for s in (-1,1):
        box(s*(W-.03),E/2+.1,FRONT-.01,.17,E-.12,.17,'beam',bevel=.028)
        box(s*(W-.03),E/2+.1,back,.15,E-.12,.15,'beam',bevel=.025)
        beam((s*.62,.62),(s*(W-.06),.62),.11,z,.09)
        box(s*W,.62,(FRONT+back)/2,.1,.11,FRONT-back,'beam');box(s*W,E-.03,(FRONT+back)/2,.13,.14,FRONT-back,'beam')
        bricks(s*(W-.31),.74,FRONT,5);bricks(s*.79,E-.33 if not upstairs else 1.5,FRONT,3)
        bricks(s*.28 if upstairs else s*.62,R-.86 if upstairs else E+.24,FRONT,2)
        beam((s*.02,.31),(s*(W-.1),.31),.09,FRONT+.01,.07)
    tie=1.86 if upstairs else E+.12
    k=r.across(tie+.05)
    beam((-k+.02,tie),(k-.02,tie),.23 if upstairs else .16,z+.015,.2 if upstairs else .13)
    if upstairs:
        # The upper floor rests on a deep beam and the ends of its joists.
        for i in (-2,-1,1,2):box(i*.45,tie-.15,FRONT+.07,.12,.12,.2,'jamb')
    if not upstairs:
        # A rising sun of timbers in the gable.
        hub=(0,tie+.04)
        for i in range(-2,3):
            a=math.pi/2+i*math.radians(33)
            d=1.3
            while d>.1 and (hub[1]+d*math.sin(a)>r.y(hub[0]+d*math.cos(a))-.1):d-=.01
            beam((hub[0]+.17*math.cos(a),hub[1]+.17*math.sin(a)),(d*math.cos(a),hub[1]+d*math.sin(a)),.1 if i else .12,z,.085)
        fan=[(.23*math.cos(i*math.pi/10),hub[1]+.23*math.sin(i*math.pi/10)) for i in range(11)]
        extrude(fan,FRONT,FRONT+.1,'beam',bevel=.02)
        extrude([(u*.62,hub[1]+(v-hub[1])*.62) for u,v in fan],FRONT+.1,FRONT+.125,'#ffcf66','satinEnamel')
    else:
        window(0,2.35,FRONT,.62,.56)
        for s in (-1,1):
            box(s*.53,2.36,FRONT+.05,.2,.66,.05,'door',bevel=.016)
            for y in (2.16,2.56):box(s*.53,y,FRONT+.08,.17,.05,.03,'door2',bevel=.01)
            beam((s*.7,tie+.05),(s*.98,tie+.42),.1,z,.085)
        top=2.79;q=r.across(top+.05)
        beam((-q,top),(q,top),.12,z,.09)
        beam((0,top),(0,r.y(0)-.12),.12,z,.085)
        for s in (-1,1):beam((s*.04,top+.05),(s*.27,r.y(.27)-.1),.085,z-.005,.08)
        box(0,2.03,FRONT+.2,.86,.13,.2,'roof1','boards',.022);box(0,2.1,FRONT+.2,.9,.035,.23,IVORY,'boards',.01)
    side(W,back,E,.62)
    for s in (-1,1):
        wall=EAST(W) if s>0 else WEST(-W)
        beam((s*.2,.68),(s*.72,E-.08),.09,.0,.08,at=wall)
    door(FRONT)
    warp=None
    r.tiles(back-.2,FRONT+.28,CORE,7 if upstairs else 6,.31)
    r.verge(FRONT+.24,CORE,.12);r.verge(back-.16,CORE,.1)
    # A turned acorn hangs from the peak and stops the two boards.
    box(0,R-.1,FRONT+.29,.15,.3,.06,'beam');ball(0,R-.27,FRONT+.29,.06,.07,.05,'beam','boards')
    x,cz=.8,-.02
    chimney(x,cz,R+.12 if not upstairs else R-.02,r.y(1.15)-.1)
def annex():
    """Three. A lower room across the back, its shoulders seen on both sides.
    This is the right half. A wing later swallows the half on its side."""
    module('rear')
    H,E,R,zc,half=2.0,1.36,2.24,-.64,.68
    r=Roof(half,E,R,over=.2,sway=.05)
    z0,z1=zc-half,zc+half
    at=lambda u,y,v:(v,y,zc+u)
    footing(.6,H,z0,z1)
    for s in (1,):
        xs=[s*(1.1+(H-1.1)*i/3) for i in range(4)][::s]
        sheet([[(x,.2+(E-.17)*j/3,z1) for x in xs] for j in range(4)],'wall','plaster')
        wall=EAST(H) if s>0 else WEST(-H)
        gable(r,lambda u,y:(s*H,y,zc-s*u),.2,cols=4)
        for z in (z0,z1):box(s*(H-.02),.76,z,.15,1.24,.15,'beam',bevel=.025)
        box(s*1.6,.62,z1+.02,.8,.09,.08,'beam');box(s*1.6,E-.02,z1+.02,.84,.13,.1,'beam')
        box(s*H,.62,zc,.08,.09,2*half,'beam');box(s*H,E,zc,.09,.12,2*half,'beam')
        beam((-zc*s-.0,E+.05),(-zc*s,R-.12),.1,.01,.07,at=wall)
        window(-zc*s,.98,.02,.4,.42,at=wall)
        # A round light looks past the main house towards the path.
        cylinder(s*1.68,1.02,z1+.025,.205,.03,SKY,'glass',axis='z',n=16)
        pane([(s*1.68+.2*math.cos(i*math.pi/8),1.02+.2*math.sin(i*math.pi/8)) for i in range(16)],z1+.046)
        o=[(s*1.68+.2*math.cos(i*math.pi/8),1.02+.2*math.sin(i*math.pi/8)) for i in range(17)]
        q=[(s*1.68+.285*math.cos(i*math.pi/8),1.02+.285*math.sin(i*math.pi/8)) for i in range(17)]
        for a in range(0,16,4):band(o[a:a+5],q[a:a+5],z1,z1+.1,'beam')
        box(s*1.68,1.02,z1+.055,.03,.4,.03,IVORY,bevel=.006);box(s*1.68,1.02,z1+.055,.4,.03,.03,IVORY,bevel=.006)
    sheet([[(H-(H-.6)*i/3,.2+(E-.17)*j/3,z0) for i in range(4)] for j in range(4)],'wall','plaster')
    for y in (.62,E-.02):box((H+.6)/2,y,z0-.02,H-.6,.1,.08,'beam')
    r.tiles(1.05,H+.18,at,4,.3,back=True,caps=False);r.caps(.95,H+.18,at)
    r.verge(H+.14,at,.1,high=.12)
def wing():
    """Four and five. Built to the right here, mirrored for the left."""
    module('wing')
    X,inner,E,R,front,back=2.32,1.1,1.5,2.52,1.0,-1.29
    zc,half=(front+back)/2,(front-back)/2
    r=Roof(half,E,R,over=.22,sway=.07)
    at=lambda u,y,v:(v,y,zc+u)
    footing(inner,X,back,front)
    sheet([[(inner+(X-inner)*i/5,.2+(E-.16)*j/4,front) for i in range(6)] for j in range(5)],'wall','plaster')
    sheet([[(X-(X-inner)*i/3,.2+(E-.16)*j/3,back) for i in range(4)] for j in range(4)],'wall','plaster')
    gable(r,lambda u,y:(X,y,zc-u),.2,cols=6)
    for z in (front,back):box(X-.02,.84,z,.17,1.34,.17,'beam',bevel=.028)
    m=(inner+X)/2
    box(m,E-.03,front+.02,X-inner,.15,.12,'beam');box(m,E-.03,back-.02,X-inner,.14,.1,'beam')
    box(m,.4,front+.02,X-inner,.1,.09,'beam')
    bricks(1.42,.5,front,3);bricks(2.08,1.27,front,2)
    window(1.79,.98,front,.46,.56,sill=False)
    for s in (-1,1):
        x=1.79+s*.4
        box(x,.98,front+.045,.165,.64,.05,'door',bevel=.016)
        for y in (.79,1.17):box(x,y,front+.075,.135,.05,.028,'door2',bevel=.01)
    box(1.79,.585,front+.155,.78,.16,.22,'roof1','boards',.022);box(1.79,.672,front+.155,.82,.035,.25,IVORY,'boards',.01)
    e=EAST(X)
    box(X,.4,zc,.08,.1,2*half,'beam');box(X,E,zc,.1,.14,2*half,'beam')
    beam((-zc,E+.06),(-zc,R-.14),.12,.02,.08,at=e)
    for s in (-1,1):
        beam((-zc+s*.06,E+.12),(-zc+s*.5,E+.4),.09,.015,.075,at=e)
        beam((-zc+s*(half-.12),.48),(-zc+s*.52,E-.1),.09,.015,.075,at=e)
    window(-zc,.98,.02,.5,.52,at=e)
    r.tiles(inner,X+.2,at,6,.28)
    r.verge(X+.17,at,.12)
    lantern(.86,1.3,FRONT)
def bed():
    """One to five. A planted border keeps the place where a wing will stand."""
    module('bed')
    x0,x1,z0,z1=1.38,2.32,.62,1.3
    box((x0+x1)/2,.05,(z0+z1)/2,x1-x0,.12,z1-z0,'#6b4630','stone',.03)
    n=5
    for i in range(n):
        w=(x1-x0+.1)/n
        for z in (z0,z1):box(x0-.05+(i+.5)*w,.075,z,w-.018,.17,.13,rnd.choice(['#b19e8d','#a08d80','#c2b09c']),'stone',.04)
    for x in (x0,x1):
        for i in range(2):box(x,.075,z0+(i+.5)*(z1-z0)/2,.13,.17,(z1-z0)/2-.02,rnd.choice(['#b19e8d','#a08d80','#c2b09c']),'stone',.04)
    # One round shrub: a dark heart under a coat of overlapping leaves.
    cx,cz=1.85,.95
    lobes=[(0,.36,0,.33),(-.24,.27,.05,.23),(.25,.28,.03,.24),(.03,.3,.16,.22)]
    for x,y,z,s in lobes:ball(cx+x,y,cz+z,s*.93,s*.9,s*.85,'#3f7a3d','leaf',8,5)
    bm_points=[]
    for x,y,z,s in lobes:
        for i in range(26):
            h=1-1.35*(i+.5)/26;a=i*2.39996
            q=math.sqrt(max(0,1-h*h));nrm=Vector((q*math.cos(a),h,q*math.sin(a)))
            p=Vector((cx+x,y,cz+z))+Vector((nrm.x*s,nrm.y*s*.96,nrm.z*s*.92))
            if nrm.z<-.35 and nrm.y<.6:continue
            if any((p-Vector((cx+u,v,cz+w))).length<t*.93 for u,v,w,t in lobes if (u,v,w)!=(x,y,z)):continue
            bm_points.append((p,nrm,a))
    for p,nrm,a in bm_points:
        up=Vector((0,1,0)) if abs(nrm.y)<.9 else Vector((1,0,0))
        side_=nrm.cross(up).normalized();rise=side_.cross(nrm).normalized()
        d=(rise*math.cos(a*3)*.35+rise*.8+side_*math.sin(a*3)*.6).normalized();w=nrm.cross(d)
        l=.098+.02*math.sin(a*7)
        tip=p+d*l+nrm*.05;tail=p-d*l*.7-nrm*.01
        pts=[tail,p+w*l*.62+nrm*.012,tip,p-w*l*.62+nrm*.012,p+nrm*.04]
        bm=bmesh.new();vs=[bm.verts.new(q) for q in pts]
        for i in range(4):
            f=bm.faces.new([vs[i],vs[(i+1)%4],vs[4]])
            f.normal_update()
            if f.normal.dot(nrm)<0:f.normal_flip()
        emit(bm,rnd.choice(['#6fae45','#5c9c41','#86bf52','#5c9c41']),'leaf')
def cellar():
    """Seven. An open cellar stair in pale stone below the right window, two
    half-moon lights in the foundation and a golden sun in the gable. The stair
    stands on the side without the mailbox, or nobody would find it."""
    module('hatch')
    x,z0,z1=1.7,1.0,1.66
    PALE=['#e9dcc4','#dccbb0','#f1e6d0']
    slope=lambda z:.52-(z-z0)*.56
    for s in (-1,1):
        n=3
        for i in range(n):
            a,b=z0+(z1-z0)*i/n+.006,z0+(z1-z0)*(i+1)/n-.006
            extrude([(a,0),(b,0),(b,slope(b)),(a,slope(a))],x+s*.45-.075,x+s*.45+.075,PALE[(i+(s>0))%3],'stone',.022,lambda u,v,d:(d,v,u))
    for i in (-1,0,1):box(x+i*.25,.08,z1+.03,.24,.19,.13,PALE[i%3],'stone',.03)
    # Lit steps lead down. The deepest wall is the brightest.
    extrude([(x-.38,.0),(x+.38,.0),(x+.38,.5),(x-.38,.5)],z0+.0,z0+.02,'#ffc861','glass')
    for i in range(3):
        z=z1-.1-i*.17;y=.15-i*.045
        box(x,y,z-.02,.75,.05,.17,['#c79a66','#dfae6c','#f4c06f'][i],'stone',.012)
    pane([(x-.37,.06),(x+.37,.06),(x+.37,.44),(x-.37,.44)],z0+.03)
    pane([(x-.37,.44),(x+.37,.44),(x+.3,.46),(x-.3,.46)],z0+.03)
    # Both leaves stand open, leaning outwards on their hinges.
    a=math.atan(.56);L=(z1-z0)/math.cos(a)
    for s in (-1,1):
        t=math.radians(66)
        def fold(u,v,d,s=s):
            w=z0+v*math.cos(a);y=slope(w)+.02
            return (x+s*(.47+u*math.cos(t)+d*math.sin(t)),y+u*math.sin(t)-d*math.cos(t),w)
        for i in range(2):box(.09+i*.17,L/2,.0,.16,L-.03,.05,'door','boards',.012,at=fold)
        for v in (.14,L-.14):
            for e in (-1,1):box(.17,v,e*.032,.32,.06,.018,'#4a4148','metal',.005,at=fold)
        ball(x+s*(.47+.3*math.cos(t)-.05),slope(z0+.33)+.3,z0+.36,.045,.045,.045,'#ffce58','brass')
    # Half-moon lights either side of the front door, set in the same stone.
    for s in (-1,1):
        cx=s*1.02;y=.07
        moon=[(cx+.2*math.cos(i*math.pi/10),y+.2*math.sin(i*math.pi/10)) for i in range(11)]
        extrude(moon,FRONT+.04,FRONT+.11,'#ffc574','glass');pane(moon,FRONT+.116)
        for i in range(5):
            p,q=i*math.pi/5+.03,(i+1)*math.pi/5-.03
            ring=[(cx+r*math.cos(t),y+r*math.sin(t)) for r,ts in ((.2,(p,(p+q)/2,q)),(.31,(q,(p+q)/2,p))) for t in ts]
            extrude(ring,FRONT+.02,FRONT+.16,PALE[i%3],'stone',.012)
        for u in (-.07,.07):box(cx+u,y+.09,FRONT+.125,.022,.19,.02,'#4a4148','metal',.004)
    y,z=3.1,FRONT+.36
    cylinder(0,y,z-.1,.03,.2,'#dba13c','satinEnamel',axis='z',n=8)
    cylinder(0,y,z,.135,.07,'#ffce58','satinEnamel',axis='z',n=18,bevel=.015)
    cylinder(0,y,z,.08,.1,'#ffe08a','satinEnamel',axis='z',n=14)
    for i in range(12):
        t=i*math.pi/6;l=.29 if i%2==0 else .23
        c,s=math.cos(t),math.sin(t)
        pts=[(.14*c-.032*s,.14*s+.032*c),(.14*c+.032*s,.14*s-.032*c),(l*c,l*s)]
        extrude([(u,y+v) for u,v in pts],z-.02,z+.02,'#ffc23f','satinEnamel')

def hall():
    """The mayor's workshop on the square, from the same kit as the cottage. A
    deep porch roof carries the fair's banners, and the wall stands well back."""
    module('hall')
    W,E,R,z,back=2.28,1.96,3.08,1.14,-1.34
    r=Roof(W,E,R,over=.3,sway=.06)
    TEAL=['#4eab94','#58b89f','#48a18b','#5dc0a5']
    LIP='#fff0c4';CREAM='#ffe4ab'
    # Upright boards, each a little proud of the next. They stop above the door.
    n=18
    for i in range(n):
        a,b=-W+.04+i*(2*W-.08)/n+.005,-W+.04+(i+1)*(2*W-.08)/n-.005
        foot=1.9 if abs(a+b)/2<.8 else .12
        proud=rnd.uniform(0,.022)
        extrude([(a,foot),(b,foot),(b,r.y(b)-.05),(a,r.y(a)-.05)],z-.05,z+proud,TEAL[(i*3+i//4)%4],'boards',.012)
    for s in (-1,1):
        for i in range(8):
            h=(E-.1)/8
            box(s*W,.12+(i+.5)*h,(z+back)/2,.08,h-.014,z-back-.06,TEAL[(i*3+(s>0))%4],'boards',.012)
        # A plinth of river stones, broken by the doorway.
        for i in range(4):
            w=(W-.8)/4
            box(s*(.84+(i+.5)*w),.08,z+.03,w-.02,.2+rnd.uniform(0,.03),.17,rnd.choice(['#a99a92','#96867f','#b7a597','#c2b09c']),'stone',.04)
        box(s*(W-.01),E/2+.03,z+.02,.19,E-.1,.19,CREAM,bevel=.03)
        box(s*(W-.01),E/2+.03,back,.17,E-.1,.17,CREAM,bevel=0)
        # The doorway is a portal of its own, a hand deeper than the wall.
        box(s*.81,.97,1.33,.2,1.94,.36,LIP,bevel=.03)
        box(s*.81,.1,1.36,.27,.2,.42,CREAM,bevel=.03);box(s*.81,1.8,1.36,.27,.09,.42,CREAM,bevel=.025)
        # Curved knees hold the porch roof: from the corner posts and the portal.
        for x in (s*(W-.03),):
            k=lambda u,v,d,x=x:(x+d,v,u)
            pts=[(z+.08,1.42),(z+.17,1.62),(z+.33,1.80),(z+.55,1.92)]
            for p,q in zip(pts,pts[1:]):beam(p,q,.11,0,.12,CREAM,at=k)
        lantern(s*1.24,1.36,z+.01)
    gable(r,lambda u,y:(u,y,back-.03),.0,'boards',TEAL[2],True,4)
    gable(r,lambda u,y:(u,y,back+.02),.0,'boards','#184b47',cols=4)
    box(0,2.0,1.35,1.98,.2,.42,LIP,bevel=.035);box(0,2.13,1.37,2.1,.07,.5,CREAM,bevel=.02)
    # The open truss: a tie beam, two struts and the medal of the island.
    f=1.66
    box(0,2.03,f,2*W+.34,.16,.15,CREAM,bevel=.03)
    for s in (-1,1):
        beam((s*1.42,2.1),(s*.62,2.62),.11,f,.1,CREAM)
        for x in (.45,1.2,2.0):cylinder(s*x,2.03,f+.08,.028,.03,'#dba13c','brass',axis='z',n=8)
    cylinder(0,2.52,f+.0,.335,.12,LIP,'satinEnamel',axis='z',n=24,bevel=.025)
    cylinder(0,2.52,f+.07,.262,.05,'#e9a92f','satinEnamel',axis='z',n=24,bevel=.012)
    cylinder(0,2.52,f+.1,.215,.03,'#ffcf59','satinEnamel',axis='z',n=24)
    # A leaf in relief, like the one on every coin.
    leaf_=[(0,-.15),(.07,-.075),(.1,.01),(.07,.09),(0,.165),(-.07,.09),(-.1,.01),(-.07,-.075)]
    c,s_=math.cos(-.5),math.sin(-.5)
    extrude([(u*c-v*s_,2.52+u*s_+v*c) for u,v in leaf_],f+.11,f+.135,'#c97a1c','satinEnamel',.008)
    beam((-.15*-s_*-1,2.52-.15*c),(.13*-s_,2.52+.13*c),.016,f+.139,.014,'#ffdf86','brass')
    r.tiles(back-.16,f+.07,CORE,7,.36)
    r.verge(f+.05,CORE,.13,LIP,high=.17);r.verge(back-.12,CORE,.1,CREAM)
    # A bell on the ridge calls everyone to the market.
    x,b=0,.35
    box(x,R+.12,b,.46,.14,.46,CREAM,bevel=.02)
    for s in (-1,1):
        for t in (-1,1):box(x+s*.16,R+.34,b+t*.16,.055,.36,.055,LIP,bevel=0)
    cylinder(x,R+.35,b,.13,.17,'#e9a92f','brass',.06,n=12);cylinder(x,R+.262,b,.15,.025,'#ffcf59','brass',n=12);ball(x,R+.24,b,.035,.035,.035,'#8a5a22','brass',6,4)
    e=.31;y=R+.51;top=(x,y+.27,b)
    solid([(x-e,y,b-e),(x+e,y,b-e),(x+e,y,b+e),(x-e,y,b+e),top],[[0,1,2,3],[0,1,4],[1,2,4],[2,3,4],[3,0,4]],'roof1','shingle',.018)
    ball(x,y+.3,b,.045,.05,.045,'#ffcf59','brass',8,5)

cabin()
timber('house',1.32,1.62,2.96,False)
timber('tall',1.32,1.93,3.28,True)
annex();wing();bed();cellar();leaf()
rnd=random.Random(11)
hall()

# ---- hidden faces, occlusion and export ----
def mirror(tris):return [[(-x,y,z) for x,y,z in t[::-1]] for t in tris]
def every(name):return [t for g in modules[name]['groups'].values() for t in g]
def tree(tris):
    vs=[Vector(p) for t in tris for p in t]
    return BVHTree.FromPolygons(vs,[(i,i+1,i+2) for i in range(0,len(vs),3)])
def dirs(n):
    out=[]
    for i in range(n):
        u=(i+.5)/n;r=math.sqrt(u);a=i*2.39996
        out.append((r*math.cos(a),r*math.sin(a),math.sqrt(1-u)))
    return out
RAYS=dirs(36)
ground=[[(-9,0,9),(9,0,9),(9,0,-9)],[(-9,0,9),(9,0,-9),(-9,0,-9)]]
beside={'cabin':[],'house':[],'tall':[],'rear':['house'],'wing':['house'],'bed':['cabin','house'],'hatch':['wing','tall'],'leaf':[],'hall':[]}
stats={}
packed={}
for name,m in modules.items():
    around=ground[:]
    for o in beside[name]:around+=mirror(every(o[:-1])) if o.endswith('*') else every(o)
    own=tree(every(name)+ground);all_=tree(every(name)+around)
    parts=[];count=before=0
    for (color,coat),tris in sorted(m['groups'].items()):
        index={};verts=[];ids=[];shade=[]
        for t in tris:
            before+=1
            a,b,c=(Vector(p) for p in t)
            n=(b-a).cross(c-a)
            if n.length<1e-7:continue
            n.normalize()
            tx=n.orthogonal().normalized();ty=n.cross(tx)
            mid=(a+b+c)/3
            hidden=True;dark=0;total=0
            # Large faces need more looks, or a timber in front hides them all.
            spots=[mid,a.lerp(mid,.12),b.lerp(mid,.12),c.lerp(mid,.12)]
            steps=min(8,int(max((b-a).length,(c-b).length,(a-c).length)/.07))
            spots+=[a+(b-a)*(i+.4)/steps+(c-a)*(j+.4)/steps for i in range(steps) for j in range(steps-i)] if steps>1 else []
            for spot,p in enumerate(spots):
                if spot>3 and not hidden:break
                o=p+n*.004
                for x,y,z in RAYS:
                    d=tx*x+ty*y+n*z
                    hit,hn,_,dist=all_.ray_cast(o,d,.85)
                    inside=hit is not None and hn.dot(d)>0
                    total+=spot<4
                    if spot<4 and hit is not None:dark+=1 if inside else (1-dist/.85)**.8
                    if hidden:
                        hit,hn,_,dist=own.ray_cast(o,d,50)
                        if hit is None or hn.dot(d)<0 and dist>.45:hidden=False
            # Nothing in the game ever looks up from below the ground.
            if hidden or max(p[1] for p in t)<.004:continue
            light=1-dark/total
            shade.append(max(0,min(255,round(light*255))))
            for p in t:
                k=tuple(round(v*1000) for v in p)
                if k not in index:index[k]=len(verts);verts.append(k)
                ids.append(index[k])
        if not ids:continue
        count+=len(ids)//3
        b64=lambda raw:base64.b64encode(raw).decode()
        assert len(verts)<65536
        parts.append([color,coat,b64(struct.pack('<%dh'%(len(verts)*3),*[v for p in verts for v in p])),
            b64(struct.pack('<%dH'%len(ids),*ids)),b64(bytes(shade))])
    glow=[round(v*1000) for t in m['glow'] for p in t for v in p]
    packed[name]=[parts,glow];stats[name]=(before,count,len(parts))
print('triangles built, kept, paints:',stats)
out=Path(__file__).resolve().parents[1]/'src/isle/terrain-cottage-models.js'
out.write_text('// Pip\'s cottage, step by step. Generated by tools/home_stages.py in Blender.\n'
    '// Each part: paint, finish, points in millimetres, corners and occlusion.\nconst hmStageModels='+json.dumps(packed,separators=(',',':'))+';\n')
print(out,out.stat().st_size)
