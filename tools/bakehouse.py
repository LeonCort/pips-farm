"""Blender -b --factory-startup --python-exit-code 1 --python tools/bakehouse.py
An inhabited bakery for the six-home square. +Z faces the street.
"""
import sys
from pathlib import Path
from math import sin, cos, pi
sys.path.insert(0,str(Path(__file__).resolve().parent))
import hazel as h
from hazel import kit, plank, relief, bar, arch, disk, door, oak, cut, shadow, stone

gold='ffb64a'
brick=['ae5134','c56641','97432d','d47b4c']
center=2.06
kiln=-1.42

def loaf(x,y,z,r):
    # Elliptical crust with raised diagonal flour scores.
    n=8 if kit.far else 12
    rings=[[(x+r*w*cos(i*2*pi/n),y+r*v,z+.68*r*w*sin(i*2*pi/n)) for i in range(n)]
           for w,v in ((.8,0),(1,.31),(.7,.68),(.32,.82))]
    for a,b,col in zip(rings,rings[1:],('a45220','e38c30','ffbc52')):
        kit.solid(a,b,col,'clay')
    if not kit.far:
        for i in (-1,0,1):
            u=x+i*r*.38
            bar(u-r*.11,y+r*.49,u+r*.09,y+r*.77,z+r*.46,r*.105,r*.23,'ffe0a2')

def morning_batch(x,y,z,r,kind):
    if kind=='rye':
        loaf(x,y,z,r)
    elif kind=='braid':
        # Interleaved strands, alternating which one crosses on top.
        for i in range(5):
            u=x+(i-2)*r*.333
            disk(u,y+r*(.37+.072*cos(i*pi)),z+.023*cos(i*pi),r*.344,r*.87,
                 ('ca6222','f9a53b')[i%2],'clay',9)
    else:
        # A swirl of cinnamon in a rolled bun, tipped up in its tray.
        disk(x,y+r*.72,z,r*.753,r*1.08,'e78932','clay')
        if not kit.far:
            for i in range(18):
                def pt(t):
                    a=t*.574
                    return (x+r*(.07+.032*t)*cos(a),y+r*(.72+(.07+.032*t)*sin(a)))
                bar(*pt(i),*pt(i+1),z+r*.565,r*.117,.019,'813716')


def peel(x,z,tilt,length):
    # Rounded beech paddle with a narrow neck, tanned working edge and leather loop.
    def point(u,v):
        return x+u+tilt*v,v-tilt*u
    outline=[(-.114,.012),(.112,.012),(.152,.078),(.152,.324),(.121,.39),
             (.041,.464),(-.041,.464),(-.121,.39),(-.152,.324),(-.152,.078)]
    relief([point(u,v) for u,v in outline],z,.053,'da8740','boards')
    bar(*point(0,.327),*point(0,length),z,.051,.056,'faca7b')
    disk(*point(0,length),z,.043,.061,cut,'wood',9)
    disk(*point(0,length),z+.033,.018,.012,shadow,'metal',8)
    if not kit.far:
        bar(*point(-.106,.054),*point(.106,.054),z+.028,.025,.009,'97502c')


def flour(x,y,z,r):
    # The shoulders tuck in under a tied, flared cloth neck.
    profile=[(.72,0),(.98,.19),(1,.81),(.86,1.43),(.28,1.86),(.23,1.98),(.52,2.27),(.29,2.22)]
    h.lathe(x,y,z,[(r*w,r*v) for w,v in profile],'efcd91','cloth',12)
    h.lathe(x,y,z,[(.32*r,1.83*r),(.31*r,2*r)],'954424','cloth')
    if not kit.far:
        # Mill stamp, two ink stripes and a sheaf.
        for j in (.36,.48):
            h.lathe(x,y,z,[(1.008*r,j*r),(1.009*r,(j+.064)*r)],'ad5232','cloth',12)
        for s in (-1,1):
            for i in range(3):
                v=y+r*(.73+.17*i)
                bar(x,v,x+s*r*.186,v+r*.182,z+r*(.998-.038*i),.024,.033,'9e572a')


def forecourt():
    # Keep the worn centre steps clear. Deliveries stay under the canopy.
    peel(.939,2.991,.108,1.528)
    peel(1.334,3.027,-.085,1.165)
    for x in (2.062,2.832):
        plank(x,.044,2.976,.144,.123,.588,oak)
    for j in range(3):
        plank(2.449,.134,2.772+j*.191,1.133,.075,.183,cut,'boards',.013)
    flour(2.724,.171,2.951,.263)
    flour(2.174,.171,3.01,.22)
    # A three-sided split log bin and cross-stacked kindling beside the firebox.
    x=-2.514
    for j in range(3):
        for s in (-1,1):
            plank(x+s*.311,.113+j*.152,1.891,.064,.138,.755,cut,'boards',.015)
        plank(x,.113+j*.152,1.551,.654,.135,.071,oak)
        for k in range(3-j):
            u=x+(k-(2-j)*.5)*.198
            v=.136+j*.175
            z=1.955+.064*sin(k*7+j*3)
            disk(u,v,z,.108,.65,shadow,'wood',7)
            disk(u,v,z+.33,.09,.019,'cd8445','wood',7)
    for s in (-1,1):
        plank(x+s*.306,.261,2.263,.084,.57,.082,oak)
    # A pictorial chalk menu on the counter post, legible without text.
    plank(.83,1.616,2.721,.485,.662,.093,cut,'boards',.033)
    plank(.83,1.616,2.775,.413,.59,.024,'263733','boards',.018)
    if not kit.far:
        for i in range(3):
            y=1.77-.154*i
            disk(.733,y,2.8,.047,.015,('ffd47b','ef9b53','fff3bb')[i],'clay',10)
            plank(.904,y,2.8,.124-.016*i,.018,.012,'fff1c8','boards')


def vault(x,y,r,width,z,colors,finish):
    for i in range(13):
        a,b=pi*(i+.022)/13,pi*(i+.978)/13
        outer=r+width*(1.16 if i==6 else 1)
        relief([(x+u*cos(t),y+u*sin(t)) for u,t in
                ((r,a),(r,b),(outer,b),(outer,a))],z,.16,colors[i%len(colors)],finish)


def hearth():
    x=kiln
    if kit.part=='panes':
        for i in range(7):
            u=x+(i-3)*.094
            v=1.089+.035*sin(4*i)
            disk(u,v,2.058+.042*cos(i*2),.065,.082,('fa4616','ffab26')[i%2],'glass',7)
            if i in (1,3,4):
                relief([(u-.064,v),(u+.065,v),(u+.049,v+.145),(u-.028,v+.21+.058*i),
                        (u-.018,v+.133)],1.99,.062,'ff8419','glass')
        return
    # A stone log vault supports the brick-lined oven and limewashed dome.
    plank(x,.45,1.87,1.54,1.02,.91,stone[1],'stone',.05)
    for i in range(4):
        for s in (-1,1):
            plank(x+s*.617,.115+i*.228,2.33,.335,.22,.17,stone[(i+s)%5],'stone',.028)
    arch(x,.31,.464,-.03,2.346,.04,'221717','metal')
    vault(x,.31,.46,.148,2.41,stone,'stone')
    for j,n in enumerate((4,3,2)):
        for i in range(n):
            u=x+(i-(n-1)/2)*.215
            y=.105+j*.192
            disk(u,y,2.42,.112,.128,shadow,'wood',8)
            disk(u,y,2.489,.091,.022,('cf8644','a75e31','efaa5a')[(i+j)%3],'wood',8)
    for i in range(3):
        plank(x+(i-1)*.551,.958,1.99,.546,.156,1.16,stone[i],'stone',.034)
    # Open tunnel, with a dark fireback 58 cm behind the brick lip.
    arch(x,1.393,.748,1.02,1.738,.322,'441e19','clay')
    for s in (-1,1):
        plank(x+s*.61,1.207,2.098,.305,.373,.459,'e8bb84','clay')
    for i in range(16):
        a,b=i*pi/16,(i+1)*pi/16
        def wedge(r,R,z,depth,tint):
            relief([(x+d*cos(t),1.393+d*sin(t)) for d,t in
                    ((r,a),(r,b),(R,b),(R,a))],z,depth,tint,'clay')
        wedge(.457,.765,2.097,.457,'edc88c')
        wedge(.44,.466,2.108,.447,('753421','632b21','55251f')[i%3])
    for s in (-1,1):
        for j in range(3):
            plank(x+s*.439,1.098+j*.12,2.108,.034,.116,.45,'743121','clay')
        disk(x+s*.221,1.112,2.19,.079,.232,shadow,'wood',8)
    plank(x,1.045,2.133,.875,.017,.452,'a7471d','clay')
    vault(x,1.393,.456,.175,2.399,brick,'clay')
    for s in (-1,1):
        for i in range(2):
            plank(x+s*.543,1.126+i*.18,2.401,.176,.173,.153,brick[i],'clay',.016)
    for j in range(10):
        y=2.114+j*.222
        w=.93-.022*j
        plank(x,y,1.73,w,.224,.727,stone[j%5],'stone',.026)
        if not kit.far:
            plank(x+(-1)**j*w*.236,y,2.098,w*.462,.203,.075,stone[(j+2)%5],'stone',.036)
    plank(x,4.31,1.73,.936,.18,.912,stone[2],'stone',.032)
    plank(x,4.406,1.73,.593,.018,.58,shadow,'metal')


def canopy():
    # Narrow sewn stripes follow a sprung profile and roll over the rail.
    for i in range(9):
        x=center+(i-4)*.303
        tint='ffdf98' if i%2 else 'e96732'
        curve=[(2.567,2.54),(2.39,2.736),(2.28,2.99),(2.246,3.239)]
        shape=[(x-.152,y,z) for y,z in curve]+[(x-.152,y-.038,z) for y,z in reversed(curve)]
        kit.solid(shape,[(u+.304,y,z) for u,y,z in shape],tint,'cloth')
        relief([(x-.151,2.25),(x+.151,2.25)]+
               [(x+.151*cos(a*pi/8),2.167-.128*sin(a*pi/8)) for a in range(9)],
               3.226,.044,tint,'cloth')
        if not kit.far:
            for j in range(8):
                def hem(t):
                    return x+.144*cos(t*pi/8),2.167-.118*sin(t*pi/8)
                bar(*hem(j),*hem(j+1),3.251,.014,.012,'f8c983')
    plank(center,2.221,3.18,2.81,.058,.067,oak)


def shop():
    x=center
    if kit.part=='panes':
        plank(x,1.478,1.699,2.28,1.252,.032,'b35421','glass')
        return
    plank(x,.379,2.058,2.652,.96,1.022,stone[1],'stone',.04)
    for i in range(9):
        plank(x+(i-4)*.283,.573,2.585,.278,.51,.099,oak,'boards',.013)
    for s in (-1,1):
        plank(x+s*1.231,1.547,2.049,.202,2.02,1.069,kit.cream,'clay')
        plank(x+s*1.229,1.49,2.556,.208,2.429,.228,oak,'wood',.024)
        bar(x+s*1.215,2.742,x+s*.613,3.27,2.544,.104,.143,oak)
    plank(x,2.668,2.546,2.809,.238,.243,oak,'wood',.035)
    for j in range(3):
        y=.875+j*.411
        z=2.536 if j==0 else 2.01
        plank(x,y,z,2.707 if not j else 2.287,.092,.68 if not j else .543,cut,'wood',.018)
        count=(5,4,5)[j]
        for i in range(count):
            u=x+(i-(count-1)/2)*2.086/count
            if j==0 and i in (0,4):
                h.lathe(u,y+.045,z,[(.143,0),(.21,.156),(.224,.164),(.21,.189)],'ca8042','wood')
                for k in range(3):
                    a=u+(k-1)*.087
                    bar(a,y+.188,a+(k-1)*.081,y+.526-.06*k,z,.111,.094,'ffae47')
            else:
                morning_batch(u,y+.047,z+.079,.923/count,
                              (('bun','bun','braid','rye','bun'),('rye','braid','braid','rye'),
                               ('bun','rye','rye','rye','bun'))[j][i])
    # Raised wheat carving and a bread medallion centered on the shop gable.
    for s in (-1,1):
        bar(x+s*.18,2.68,x+s*.93,2.68,2.681,.022,.03,gold)
        for i in range(4):
            u=x+s*(.293+.141*i)
            for d in (-1,1):
                bar(u,2.68,u+s*.129,2.68+d*.087,2.693,.049,.023,gold)
    disk(x,3.198,2.635,.427,.167,oak,'wood',24)
    disk(x,3.198,2.733,.365,.039,gold,'brass',24)
    disk(x,3.198,2.764,.332,.041,'813620','boards',24)
    arch(x,3.174,.166,3.08,2.797,.064,'ffb13e','clay')
    for s in (-1,1):
        disk(x+s*.136,3.191,2.796,.108,.059,gold,'clay')
        bar(x+s*.069,3.234,x+s*.069-.033,3.309,2.843,.028,.027,'fff1be')
    canopy()
    forecourt()


def facade(i):
    if i:
        if i==1:
            kit.depth=3.36
        if i==2:
            if kit.part!='panes':
                plank(-.68,1.366,-.092,5.36,2.75,.189,kit.cream,'clay')
                plank(-.68,.176,0,5.42,.453,.245,stone[0],'stone')
                for x in (-3.29,-.65,1.923):
                    plank(x,1.527,.036,.159,2.322,.162,oak)
            for x in (-1.94,.622):
                h.sash(x,1.49,1.16,1.21,.05,3,2)
        else:
            if kit.part!='panes':
                relief([(-1.6,.184),(1.6,.184),(1.6,2.814),(0,3.794),(-1.6,2.814)],
                       -.091,.18,kit.cream,'clay')
                plank(0,.141,0,3.24,.553,.226,stone[2],'stone')
                for x in (-1.518,1.518):
                    plank(x,1.618,.032,.165,2.462,.185,oak)
                plank(0,2.696,.031,3.29,.168,.184,oak)
                plank(0,3.171,.034,.146,1.005,.183,oak)
            h.sash(0,1.54,1.24,1.25,.04,3,2)
        return
    h.entry()
    kit.depth=0
    if kit.part!='panes':
        plank(.68,1.394,1.458,5.36,2.782,.26,kit.cream,'clay')
        plank(.68,.162,1.534,5.394,.46,.19,stone[1],'stone')
        plank(.68,2.772,1.609,5.431,.14,.164,oak)
        relief([(center-1.33,2.43),(center+1.33,2.43),(center+1.33,2.78),
                (center,4.018),(center-1.33,2.78)],1.82,1.41,kit.cream,'clay')
    hearth()
    shop()


def pitch(mid,start,end,span,rise,drop,rows,cols):
    frost=kit.part=='cap'
    def y(t):
        return rise-drop*t+.22*t*t
    for s in (-1,1):
        for i in range(rows):
            a,b=i/rows,(i+1)/rows
            u,v=mid+s*a*span,mid+s*b*span
            if frost:
                bar(u,y(a)+.21,v,y(b)+.21,(start+end)/2,.161,end-start,kit.snow)
                continue
            bar(u,y(a),v,y(b),(start+end)/2,.16,end-start,shadow)
            for z in (start,end):
                bar(u,y(a)+.027,v,y(b)+.027,z,.236,.158,oak)
                bar(u,y(a)+.085,v,y(b)+.085,z+(.084 if z==end else -.084),.051,.023,cut)
            if kit.far:
                bar(u,y(a)+.13,v,y(b)+.13,(start+end)/2,.12,end-start,'d15c2b')
                continue
            for j in range(cols):
                z=start+(j+.5)*(end-start)/cols
                w=(end-start)/cols*.502
                face=[(mid+s*t*span,y(t)+lift,z+d) for t,d,lift in
                      ((a-.019,-w,.109),(a-.019,w,.109),(b,w,.173),
                       (b+.016,w*.76,.176),(b+.019,-w*.82,.176),(b,-w,.173))]
                kit.solid(face,[(x,h-.096,v) for x,h,v in face],
                          ('e56a32','d65529','f08846','d95f2d','ef7633')[(i*3+j*2+i*j)%5],'shingle')
    if not frost:
        step=(end-start)/cols
        for j in range(cols):
            disk(mid,rise+.155,start+(j+.5)*step,.139,step+.028,'af4825','clay',10)


def roof():
    # Long transverse ridge with one crossing gable above the serving bay.
    kit.turn=pi/2
    pitch(0,-2.324,3.586,1.938,3.784,1.33,6,14)
    kit.turn=0
    pitch(center,-.09,2.788,1.519,4.047,1.567,5,7)
    if kit.part=='cap':
        plank(kiln,4.438,1.73,.972,.144,.952,kit.snow,'snow',.041)
        plank(center,2.318,3.104,2.738,.109,.336,kit.snow,'snow',.034)


def bake(objects):
    h.bake(objects)
    # Local soot and flour dust share the cottage finish and wet response.
    for key in ('fixed','distant'):
        mesh=objects[key].data
        colors=mesh.color_attributes['Color'].data
        coats=mesh.attributes['_COAT'].data
        for v in mesh.vertices:
            x,z,y=v.co
            kind=kit.coats[int(coats[v.index].value)]
            factor=1
            if kind=='clay' and x<-.74 and z<-2.18 and y>1.3:
                factor=1-.55*(1-h.ramp(.45,.756,((x-kiln)**2+(y-1.393)**2)**.5))
            elif kind=='stone' and abs(x-kiln)<.54 and y>3.77:
                factor=1-.49*h.ramp(3.77,4.42,y)
            elif kind=='clay' and x>1 and z<-1.78 and .87<y<2.1:
                factor=1.58
            elif kind=='cloth' and y<.39:
                factor=.58+.42*h.ramp(.05,.39,y)
            c=colors[v.index]
            c.color=tuple(min(1,u*factor) for u in c.color[:3])+(1,)


kit.export(sys.modules[__name__],'Bakehouse',bake)
