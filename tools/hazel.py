"""Generate the forest cottage with Blender -b --factory-startup --python tools/hazel.py."""
import sys
import random
from pathlib import Path
from math import sin, cos, pi
from mathutils import Vector
from mathutils.bvhtree import BVHTree

sys.path.insert(0,str(Path(__file__).resolve().parent))
import rowan as kit
from rowan import plank, bar, disk, bud, relief, arch

oak,shadow,cut='673b27','392321','ad6a3b'
stone=['756758','867869','9d876e','75665f','928679']
kit.oak,kit.dark,kit.honey=oak,shadow,cut
kit.cream='e4bf89'


def sash(x,y,w,h,z,cols,rows):
    if kit.part=='panes':
        plank(x,y,z+.04,w,h,.03,'719292','glass')
        return
    plank(x,y,z-.06,w+.18,h+.18,.17,shadow)
    for s in (-1,1):
        plank(x+s*(w+.084)/2,y,z+.069,.092,h+.14,.158,oak)
        plank(x,y+s*(h+.093)/2,z+.076,w+.19,.096,.18,oak)
        if not kit.far:
            plank(x+s*(w-.038)/2,y,z+.064,.035,h,.048,cut)
            plank(x+s*w*.395,y,z+.064,w*.147,h-.018,.015,'e6b980','cloth')
    for i in range(1,cols):
        plank(x-w/2+w*i/cols,y,z+.09,.038,h,.063,oak)
    for i in range(1,rows):
        plank(x,y-h/2+h*i/rows,z+.091,w,.041,.067,oak)
    plank(x,y-h/2-.117,z+.11,w+.31,.114,.29,cut,'wood',.035)


def bay():
    x=1.255
    if kit.part!='panes':
        plank(x,1.42,.171,1.19,1.59,.435,oak,'boards')
        plank(x,.751,.215,1.32,.49,.5,'907763','stone',.085)
        plank(x,2.218,.238,1.43,.107,.695,shadow)
        for i in range(3):
            plank(x,2.28+.09*i,.5-.19*i,1.48-.065*i,.103,.25,'6a4532','boards')
        if not kit.far:
            for i in range(5):
                plank(x-.48+i*.24,.799,.459,.203,.207,.04,stone[i],'stone',.026)
    sash(x,1.604,1.042,.969,.397,4,3)


def footing(index,w):
    rng=random.Random(310+index)
    n=6 if w<2 else 8
    for j in range(n):
        x=-w+(j+.5)*2*w/n
        plank(x,.11,-.03,2*w/n,.68,.39,stone[j%5],'stone',.05)
    if kit.far: return
    for k in range(2):
        u=-w
        while u<w-.01:
            v=min(w,u+rng.uniform(.31,.59))
            if w-v<.22: v=w
            y=.015+k*.232
            top=y+rng.uniform(.211,.244)
            z=rng.uniform(.202,.249)
            pts=[(u+.045,y),(v-.055,y-.006),(v-.006,y+.043),(v-.018,top-.037),
                 (v-.076,top),(u+.06,top+.011),(u+.009,top-.053),(u,y+.055)]
            relief(pts,z-.059,.133,rng.choice(stone),'stone')
            if rng.random()<.48:
                bud(u+.12,top-.023,z,.116,.044,'576231','moss')
            u=v


def entry():
    if kit.part=='panes':
        arch(0,2.274,.41,2.265,.088,.034,'85968c','glass')
        plank(-.696,2.003,.474,.139,.215,.145,'ffbf55','glass')
        return
    # Solid inner reveal with a shadowed threshold behind the working door.
    plank(0,1.385,-.355,1.1,1.942,.07,'22181a','boards')
    for s in (-1,1):
        plank(s*.552,1.38,.073,.144,1.947,.24,oak,'wood',.033)
        plank(s*.554,.624,.086,.211,.365,.303,stone[2],'stone',.043)
        for i in range(6):
            a,b=i*pi/12,(i+1)*pi/12
            bar(s*.526*cos(a),2.251+.526*sin(a),s*.526*cos(b),2.251+.526*sin(b),.125,.152,.25,oak)
        bar(0,2.25,s*.293,2.552,.124,.036,.042,cut)
    plank(0,2.27,.113,1.078,.075,.149,cut)
    for i in range(3):
        plank(0,.369-i*.149,.306+i*.349,1.48+i*.155,.181,.446,stone[2-i],'stone',.041)
    plank(-.696,2.168,.277,.043,.045,.508,shadow,'metal')
    for s in (-1,1):
        plank(-.696,2.003+s*.13,.474,.207,.052,.21,shadow,'metal',.019)
        plank(-.696+s*.082,2.003,.55,.019,.221,.024,shadow,'metal')
    if not kit.far:
        for i in range(4):
            a=i*pi/2
            relief([(0,2.867),(.037*cos(a+.78),2.867+.037*sin(a+.78)),
                    (.111*cos(a),2.867+.111*sin(a)),(.037*cos(a-.78),2.867+.037*sin(a-.78))],
                   .399,.029,'efa846','brass')


def facade(index):
    side=index%2
    w=1.6 if side else 2
    if kit.part!='panes':
        if index: plank(0,1.53,-.115,2*w,2.21,.193,kit.cream,'clay')
        else:
            for s in (-1,1): plank(s*1.251,1.53,-.115,1.499,2.21,.193,kit.cream,'clay')
            plank(0,2.461,-.119,1.02,.37,.19,kit.cream,'clay')
        footing(index,w)
        for s in (-1,1):
            plank(s*(w-.065),1.565,.014,.207,2.171,.233,oak,'wood',.025)
            if index or s<0: bar(s*(w-.05),1.933,s*(w-.61),2.568,.066,.139,.139,oak)
        plank(0,.494,.014,2*w+.21,.13,.286,shadow)
        plank(0,2.594,.023,2*w+.22,.199,.294,oak)
    if index==0 and kit.part=='panes':
        orientation=kit.turn,kit.depth
        dormer()
        kit.turn,kit.depth=orientation
    if side:
        sash(0,1.566,1.226,1.073,.043,4,3)
        if kit.part!='panes':
            for s in (-1,1):
                for i in range(3):
                    plank(s*(.797+i*.134),1.584,.108,.13,1.224,.1,'466358','boards',.019)
                for k in (-1,1): plank(s*.94,1.584+k*.398,.179,.416,.059,.068,oak)
        return
    sash(-1.25,1.544,.789,.968,.032,2,3)
    if index: sash(1.25,1.544,.789,.968,.032,2,3)
    else:
        bay()
        entry()
    sash(0,3.535,.915,.827,.226,3,2)
    if kit.part=='panes': return
    relief([(-2,2.61),(2,2.61),(2,2.79),(1,3.566),(0,4.58),(-1,3.566),(-2,2.79)],.026,.321,kit.cream,'clay')
    for s in (-1,1):
        bar(s*.619,2.843,s*.613,3.93,.245,.154,.193,oak)
        bar(s*.664,2.785,s*1.376,3.241,.232,.137,.157,oak)
        bar(s*.831,2.22,s*.843,2.77,.164,.132,.426,oak)
        bar(s*.857,2.4,s*1.381,2.793,.252,.131,.163,oak)
    plank(0,2.851,.204,3.6,.184,.353,oak)
    if not kit.far:
        for s in (-1,1):
            for x in (.619,1.34):
                disk(s*x,2.848,.389,.036,.033,shadow,'wood',8)
        if not index:
            for j in range(3):
                for i in range(8-j*2):
                    x=-1.945+.07*j+.047*sin(i*1.7)
                    y=2.58-.147*i
                    bud(x,y,.173+.053*j,.103,.119,('365127','587233','6d833b')[(i+j)%3])
            plank(-1.257,.87,.213,.994,.211,.349,oak,'boards',.043)
            for i in range(10):
                x=-1.674+.093*i
                y=1+.069*sin(i*2)
                bud(x,y,.294,.133,.121,'426338')
                bud(x,y+.108,.35,.056,.067,('dda341','e9ce89','b86880')[i%3],'petal')


def door():
    for i in range(7):
        plank(.07+.14*i,0,0,.139,1.788,.112,('953d27','813421','a04b2b')[i%3],'boards',.019)
    for s in (-1,1):
        plank(.19,s*.686,.075,.357,.078,.054,shadow,'metal')
        plank(.03,s*.686,.096,.073,.198,.099,shadow,'metal')
        if not kit.far:
            for i in range(3): disk(.091+i*.109,s*.686,.106,.017,.024,'b98241','brass',6)
    disk(.791,-.061,.077,.092,.055,shadow,'metal',10)
    disk(.791,-.061,.131,.05,.077,'e09745','brass',10)
    for i in range(10):
        a,b=i*pi/5,(i+1)*pi/5
        bar(.791+.074*cos(a),-.13+.078*sin(a),.791+.074*cos(b),-.13+.078*sin(b),.174,.023,.023,shadow)


def dormer():
    # The window faces east, perpendicular to the entrance.
    kit.turn,kit.depth=pi/2,1.88
    x=-.785
    if kit.part!='cap':
        sash(x,3.717,.698,.59,.041,3,2)
        if kit.part!='panes':
            relief([(x-.56,3.023),(x+.56,3.023),(x+.56,4.031),(x,4.499),
                    (x-.56,4.031)],-.635,1.254,kit.cream,'clay')
            for side in (-1,1):
                plank(x+side*.506,3.633,.019,.119,.884,.164,oak)
            plank(x,4.066,.062,1.19,.099,.156,oak)
    for side in (-1,1):
        if kit.part=='panes': break
        if kit.part=='cap':
            bar(x,4.724,x+side*.725,4.117,-.58,.185,1.89,kit.snow)
            continue
        bar(x,4.527,x+side*.72,3.932,-.586,.141,1.855,shadow)
        bar(x,4.568,x+side*.72,3.965,.337,.142,.133,cut)
        for i in range(4):
            a,b=i*.174,(i+1)*.174+.042
            count=1 if kit.far else 5
            for j in range(count):
                d=1.848/count
                bar(x+side*a,4.629-.82*a,x+side*b,4.664-.82*b,
                    .347-(j+.5)*d,.082,d,('83391d','914021','783520')[(i+j)%3])
    kit.turn=kit.depth=0


def roof():
    kit.roof()
    dormer()
    if kit.part=='cap':
        plank(1.256,2.526,1.847,1.497,.176,.73,kit.snow,'snow',.067)
        return
    if kit.far: return
    # Tapered carved verge boards follow the upturned gable.
    for s in (-1,1):
        for i in range(6):
            a,b=i*.43,(i+1)*.43
            bar(s*a,kit.height(a)-.059,s*b,kit.height(b)-.059,2.273,.139,.118,shadow)
            disk(s*(a+.185),kit.height(a+.185)+.04,2.323,.032,.039,shadow,'metal',8)
        for i in range(3):
            x=s*(2.28+.109*i)
            for j in range(14):
                if sin(j*1.1+i*.7)<-.23 or (i==0 and j%2): continue
                z=-1.94+j*.28+i*.065
                bud(x,kit.height(abs(x))+.253+.018*z*z,z,.169,.069+.021*cos(j*i),
                    ('536031','70713a','4c5f2b')[(j+i)%3],'moss')
    for j in range(5):
        for i in range(2):
            plank(1.34+(i-.5)*.303,4+j*.181,-.493,.295,.154,.064,stone[(j+i)%5],'stone',.026)
            kit.turn=pi/2
            plank(.81+(i-.5)*.303,4+j*.181,1.657,.295,.154,.064,stone[(j+2*i)%5],'stone',.026)
            kit.turn=0


def grain_uv(mesh):
    # Flat faces already split at hard edges in the GLB. Use the long
    # edge of each timber face as its fibre axis, including diagonal braces.
    uv=mesh.uv_layers.new(name='Surface')
    coats=mesh.attributes['_COAT'].data
    for face in mesh.polygons:
        kind=kit.coats[int(coats[face.vertices[0]].value)]
        normal=face.normal
        if kind in ('wood','boards'):
            points=[mesh.vertices[i].co for i in face.vertices]
            axis=max((v-points[i-1] for i,v in enumerate(points)),key=lambda a:a.length_squared)
            if axis.z<0:
                axis=-axis
        elif kind=='shingle':
            axis=Vector((1,0,0))
        else:
            axis=Vector((1,0,0)) if abs(normal.x)<.8 else Vector((0,1,0))
        axis=axis-normal*axis.dot(normal)
        if axis.length<.001:
            axis=normal.orthogonal()
        axis.normalize()
        cross=normal.cross(axis)
        scale={'wood':.79,'boards':.88,'stone':1.39,'shingle':1.55,'clay':.92}.get(kind,1)
        offset=face.center.dot(normal)*2.71
        for li in face.loop_indices:
            p=mesh.vertices[mesh.loops[li].vertex_index].co
            uv.data[li].uv=(p.dot(axis)*scale+offset,p.dot(cross)*scale+offset*.53)


def bake(objects):
    for name in ('fixed','distant','leaf'):
        grain_uv(objects[name].data)
    # Local vertex occlusion stays fixed while direct sun moves in the game.
    # Measure each LOD separately. Exclude moving leaf, glass and seasonal snow.
    for name in ('fixed','distant'):
        mesh=objects[name].data
        mesh.update()
        tree=BVHTree.FromPolygons([v.co for v in mesh.vertices],[p.vertices[:] for p in mesh.polygons])
        colors=mesh.color_attributes['Color'].data
        rays=[]
        for i in range(24):
            z=(i+.5)/12-1
            r=(1-z*z)**.5
            rays.append(Vector((r*cos(i*2.39996),r*sin(i*2.39996),z)))
        for v in mesh.vertices:
            origin=v.co+v.normal*.014
            strength=total=0
            for ray in rays:
                weight=ray.dot(v.normal)
                if weight<=0: continue
                total+=weight
                distance=tree.ray_cast(origin,ray,.51)[3]
                if distance is not None: strength+=weight*(1-distance/.51)
            shade=1-.65*strength/max(.01,total)
            c=colors[v.index]
            c.color=tuple(value*shade for value in c.color[:3])+(1,)


kit.export(sys.modules[__name__],'Hazel',bake)
