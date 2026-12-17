"""Generate the forest cottage with Blender -b --factory-startup --python tools/hazel.py."""
import sys
import json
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


def sash(x,y,w,h,z,cols,rows,recess=0):
    if kit.part=='panes':
        plank(x,y,z+.04-recess,w,h,.03,'b37647' if recess else '719292','glass')
        return
    plank(x,y,z-.06-recess,w+.18,h+.18,.17,shadow)
    for s in (-1,1):
        plank(x+s*(w+.084)/2,y,z+.069,.092,h+.14,.158,oak)
        plank(x,y+s*(h+.093)/2,z+.076,w+.19,.096,.18,oak)
        if not kit.far:
            plank(x+s*(w-.038)/2,y,z+.064,.035,h,.048,cut)
            # Gather cloth at the lower third, just behind the glazing bars.
            for j in range(3):
                outer=x+s*w*.47
                def fold(t,span):
                    return outer-s*w*span*t,z+.06+.017*(t%2)-recess*.75
                points=[]
                for t,v,span in ((j,.48,.071),(j+1,.48,.071),(j+1,-.15,.027),
                                 (j+1,-.47,.052),(j,-.47,.052),(j,-.15,.027)):
                    u,d=fold(t,span)
                    points.append((u,y+v*h,d))
                kit.solid(points,[(u,v,d-.009) for u,v,d in points],
                          ('bd8051','ffe3a2','eabb78')[j],'cloth')
    if recess:
        for sign in (-1,1):
            plank(x+sign*.325,y,z+.09,.031,h,.059,oak)
        plank(x,1.411,z+.09,w,.041,.067,oak)
        plank(x,y-h/2-.117,z+.11,w+.31,.114,.29,cut,'wood',.035)
        return
    for i in range(1,cols):
        plank(x-w/2+w*i/cols,y,z+.09,.038,h,.063,oak)
    for i in range(1,rows):
        plank(x,y-h/2+h*i/rows,z+.091,w,.041,.067,oak)
    plank(x,y-h/2-.117,z+.11,w+.31,.114,.29,cut,'wood',.035)


# Tag the moving pieces in the finish table. They stay batched with the
# wall in the village. Only the single-house inspector animates the leaves.
pivots={'fixed':[], 'distant':[]}


def shutters(x,y,width,height,z,opening):
    if kit.part=='panes':
        return
    turn,depth=kit.turn,kit.depth
    span=width*.5+.039
    length=span-.006
    for side in (-1,1):
        angle=side*opening*pi/180
        u=x+side*span
        v=depth+z+.206
        px,pz=u*cos(turn)+v*sin(turn),v*cos(turn)-u*sin(turn)
        group=len(pivots[kit.part])
        pivots[kit.part].append((px,pz,-angle))
        # Fixed knuckles on the jamb.
        if not kit.far:
            for k in (-1,1):
                plank(u,y+k*height*.343,z+.173,.047,.155,.087,'30241f','metal',.008)
        start=len(kit.vertices)
        kit.turn=turn+angle
        kit.depth=0
        count=1 if kit.far else 3
        for j in range(count):
            center=-side*(j+.5)*length/count
            plank(center,y,0,length/count-.003,height+.014-.006*(j%2),.049,
                  ('295947','34664e','25523e')[j],'boards',.013)
        for k in (-1,1):
            level=y+k*height*.343
            plank(-side*length*.5,level,-.045,length-.012,.079,.041,'508064','boards',.012)
            plank(-side*length*.31,level,.038,length*.62,.049,.027,'332621','metal',.012)
            if not kit.far:
                for t in (.11,.49):
                    disk(-side*length*t,level,.055,.013,.012,'b2783b','brass',6)
                disk(-side*length*.14,level,-.071,.019,.016,'36261f','metal',6)
        bar(-side*.045,y-height*.304,-side*(length-.045),y+height*.304,
            -.043,.061,.035,'457259')
        for i in range(start,len(kit.vertices)):
            a,b,c=kit.vertices[i]
            kit.vertices[i]=(a+px,b-pz,c)
            tag=kit.coats[kit.finishes[i]]+'@'+str(group)
            if tag not in kit.coats:
                kit.coats.append(tag)
            kit.finishes[i]=kit.coats.index(tag)
        kit.turn,kit.depth=turn,depth


def lathe(x,y,z,profile,color,coat,n=9):
    pts=[(x+r*cos(i*2*pi/n),y+h,z+r*sin(i*2*pi/n)) for r,h in profile for i in range(n)]
    last=len(pts)-n
    faces=[tuple(range(n)),tuple(range(last,last+n))[::-1]]
    for j in range(0,last,n):
        for i in range(n):
            a,b=j+i,j+(i+1)%n
            faces.append((a,b,b+n,a+n))
    kit.piece(pts,faces,color,coat)


def pot(x,y,z,r,h,c):
    lathe(x,y,z,[(r*.65,0),(r*.94,h*.76),(r,h*.8),(r,h),(r*.81,h),(r*.79,h*.89)],c,'clay')


def sprig(x,y,z,a,r,h,c):
    # Folded leaf with a central crease and a pointed, drooping tip.
    def pt(t,w,v):
        return (x+r*(t*cos(a)-w*sin(a)),y+v*h,z+r*(t*sin(a)+w*cos(a)))
    pts=[pt(0,0,0),pt(.55,.28,.7),pt(1,0,.84),pt(.55,-.28,.7),pt(.52,0,1)]
    kit.piece(pts,[(i,(i+1)%4,4) for i in range(4)]+[(3,2,1,0)],c,'leaf')


def bay():
    x=1.255
    if kit.part=='panes':
        disk(x+.139,1.808,.244,.045,.054,'ffc454','glass',8)
    else:
        # Leave a real cavity between the glazing bars and warm back wall.
        for sign in (-1,1):
            plank(x+sign*.559,1.61,.192,.094,1.16,.437,oak,'boards')
        plank(x,1.079,.242,1.15,.095,.46,cut)
        plank(x,2.117,.236,1.16,.096,.45,shadow)
        if not kit.far:
            plank(x,1.427,.215,1.09,.043,.31,oak)
            # A blue crock of herbs, a stack of books and three preserve jars.
            pot(x-.155,1.45,.264,.098,.165,'24666a')
            for i in range(7):
                sprig(x-.155,1.60,.264,i*2.4,.15,.13+.12*sin(2*i),'42662e')
            for i,c in enumerate(('5d3728','315552','965039')):
                plank(x+.182+.012*i,1.478+.055*i,.234,.231,.047,.142,c,'boards')
            for u,h in ((-.31,.19),(-.115,.139),(.139,.17)):
                pot(x+u,1.128,.261,.069,h,'a64e23' if u<0 else '526d41')
                plank(x+u,1.13+h,.261,.129,.033,.128,'e8c682','cloth')
            # Suspended conical enamel shade.
            plank(x+.139,1.994,.242,.013,.21,.013,shadow,'metal')
            lathe(x+.139,1.84,.242,[(.117,0),(.043,.082),(.029,.109)],'23534f','metal')
        plank(x,.751,.215,1.32,.49,.5,'907763','stone',.085)
        plank(x,2.218,.238,1.43,.107,.695,shadow)
        for i in range(3):
            plank(x,2.28+.09*i,.5-.19*i,1.48-.065*i,.103,.25,'6a4532','boards')
        if not kit.far:
            for i in range(5):
                plank(x-.48+i*.24,.799,.459,.203,.207,.04,stone[i],'stone',.026)
            for side in (-1,1):
                # Scrolled brackets under the projecting bay canopy.
                kit.turn+=pi/2
                depth=kit.depth
                kit.depth=x+side*.55
                relief([(-depth-.56,2.173),(-depth-.18,2.173),(-depth-.18,1.84),
                        (-depth-.29,1.84),(-depth-.32,1.97),(-depth-.4,2.045),
                        (-depth-.56,2.077)],0,.103,oak)
                kit.turn-=pi/2
                kit.depth=depth
    sash(x,1.604,1.042,.969,.397,4,3,.34)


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
            # Shared uneven mortar line keeps adjacent courses interlocked.
            def joint(x):
                return .243+.028*sin(6*x+index)+.013*sin(11*x)
            lo=lambda x: joint(x)+.004 if k else .006
            hi=lambda x: .486 if k else joint(x)-.004
            top=hi(u)
            z=rng.uniform(.209,.267)
            # Vary corner cuts and pitch each exposed face independently.
            cut=lambda: rng.uniform(.026,.078)
            pts=[(u+cut(),lo(u)),(v-cut(),lo(v)),(v-.004,lo(v)+cut()),(v-.011,hi(v)-cut()),
                 (v-cut(),hi(v)),(u+cut(),top),(u+.007,top-cut()),(u,lo(u)+cut())]
            rim=[(x,t,z-rng.uniform(.022,.049)) for x,t in pts]
            tilt=rng.uniform(-.09,.09)
            front=[(x*.82+(u+v)*.09,t*.72+(lo(x)+hi(x))*.14,z+tilt*(x-(u+v)*.5)) for x,t in pts]
            rings=[(x,t,z-.125) for x,t in pts]+rim+front
            faces=[tuple(range(7,-1,-1)),tuple(range(16,24))]
            for base in (0,8):
                for i in range(8):
                    a,b=base+i,base+(i+1)%8
                    faces.append((a,b,b+8,a+8))
            kit.piece(rings,faces,rng.choice(stone),'stone')
            if rng.random()<.48:
                bud(u+.12,top-.023,z,.116,.044,'576231','moss')
            u=v


def entry():
    if kit.part=='panes':
        arch(0,2.274,.41,2.265,.088,.034,'85968c','glass')
        plank(-.694,2.27,.474,.139,.215,.145,'ffbf55','glass')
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
        y,z=.369-i*.149,.306+i*.349
        w=.74+i*.0775
        if kit.far:
            plank(0,y,z,2*w,.181,.446,stone[2-i],'stone')
            continue
        # Round the exposed nosing and dip the centre of each worn tread.
        section=[(-.223,-.09),(.191,-.09),(.222,-.063),(.222,.046),(.19,.084),(-.223,.09)]
        pts=[]
        for j,x in enumerate((-w,-w+.046,-.32,.19,w-.052,w)):
            for v,h in section:
                wear=.018 if j in (2,3) else .032 if j in (0,5) else 0
                pts.append((x,y+h-(wear if h>0 else 0),z+v+(.012*sin(j*4+i) if v>0 else 0)))
        faces=[tuple(range(5,-1,-1)),tuple(range(30,36))]
        for j in range(5):
            for k in range(6):
                a,b=j*6+k,j*6+(k+1)%6
                faces.append((a,b,b+6,a+6))
        kit.piece(pts,faces,stone[2-i],'stone')
    plank(-.694,2.435,.277,.043,.045,.508,shadow,'metal')
    for s in (-1,1):
        plank(-.694,2.27+s*.13,.474,.207,.052,.21,shadow,'metal',.019)
        plank(-.694+s*.082,2.27,.55,.019,.221,.024,shadow,'metal')
    if not kit.far:
        # Small contrasting wedges follow the arch around the fanlight.
        for i in range(11):
            a,b=(i+.044)*pi/11,(i+.956)*pi/11
            outer=.609 if i!=5 else .634
            relief([(r*cos(t),2.251+r*sin(t)) for r,t in
                    ((.474,a),(outer,a),(outer,b),(.474,b))],.258,.05,
                    (cut,'91512e','bb7841')[i%3])
        for i in range(4):
            a=i*pi/2
            relief([(0,2.867),(.037*cos(a+.78),2.867+.037*sin(a+.78)),
                    (.111*cos(a),2.867+.111*sin(a)),(.037*cos(a-.78),2.867+.037*sin(a-.78))],
                   .399,.029,'efa846','brass')


def hewn(x,y,z,w,h,d,vertical=False):
    # Chamfer only the four long edges. The end grain is buried in the joints.
    if kit.far:
        plank(x,y,z,w,h,d,oak)
        return
    a,b=(w if vertical else h)*.5,d*.5
    r=.033
    section=[(-a+r,-b),(a-r,-b),(a,-b+r),(a,b-r),(a-r,b),(-a+r,b),(-a,b-r),(-a,-b+r)]
    def end(t):
        return [(x+u,y+t*h,z+v) if vertical else (x+t*w,y+u,z+v) for u,v in section]
    kit.solid(end(.5),end(-.5),oak)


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
            hewn(s*(w-.065),1.565,.014,.207,2.171,.233,True)
            if index or s<0: bar(s*(w-.05),1.933,s*(w-.61),2.568,.066,.139,.139,oak)
        plank(0,.494,.014,2*w+.21,.13,.286,shadow)
        hewn(0,2.594,.023,2*w+.22,.199,.294)
    if index==0 and kit.part=='panes':
        orientation=kit.turn,kit.depth
        dormer()
        kit.turn,kit.depth=orientation
    if side:
        sash(0,1.566,1.126,1.073,.043,4,3)
        shutters(0,1.566,1.126,1.073,.043,161 if index==1 else 149)
        return
    sash(-1.25,1.544,.655,.968,.032,2,3)
    shutters(-1.25,1.544,.655,.968,.032,126)
    if index: sash(1.25,1.544,.789,.968,.032,2,3)
    else:
        bay()
        entry()
    sash(0,3.535,.915,.827,.226,3,2)
    if kit.part=='panes': return
    relief([(-2,2.61),(2,2.61),(2,2.79),(1,3.566),(0,sweep(0)),(-1,3.566),(-2,2.79)],.026,.321,kit.cream,'clay')
    for s in (-1,1):
        bar(s*.619,2.843,s*.613,3.93,.245,.154,.193,oak)
        bar(s*.664,2.785,s*1.376,3.241,.232,.137,.157,oak)
        bar(s*.831,2.22,s*.843,2.77,.164,.132,.426,oak)
        bar(s*.857,2.4,s*1.381,2.793,.252,.131,.163,oak)
    hewn(0,2.851,.204,3.6,.184,.353)
    if not kit.far:
        for s in (-1,1):
            for x in (.619,1.34):
                disk(s*x,2.848,.389,.036,.033,shadow,'wood',8)
        if not index:
            for j in range(3):
                for i in range(8-j*2):
                    x=-1.945+.07*j+.047*sin(i*1.7)
                    y=2.58-.147*i
                    z=.18+.054*j
                    a=.086*cos(i*2.7+j)
                    w=.072+.026*sin(i+j)
                    leaf=[(x,y+.055,z),(x-w,y+.023,z+.026),(x-w*.72,y-.062,z+.053),
                          (x+a,y-.151,z+.093),(x+w*.82,y-.069,z+.036),(x+w,y+.01,z+.021)]
                    kit.solid(leaf,[(u,v,t-.013) for u,v,t in leaf],
                              ('305024','567031','73893c')[(i+j)%3],'leaf')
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


def sweep(x):
    # Steep crown easing into a shallow skirt above the existing wall plate.
    return 4.876-1.6*x+.28*x*x


def shake(points,tint,side,row,col):
    # A shallow crowned face with a worn leading edge. Keep both lip
    # segments vertical and the same overlap as the distant course.
    phase=13*row+37*col+side
    top=[]
    for i,(x,y,z) in enumerate(points):
        wear=.009*sin(phase+i*1.7) if i in (2,3,4,5,6) else 0
        top.append((x,y+wear,z))
    centre=tuple(sum(v)/len(top) for v in zip(*top))
    x,y,z=centre
    bottom=[(u,v-.125,t) for u,v,t in top]
    n=len(top)
    faces=[tuple(range(2*n-1,n-1,-1))]
    for i in range(n):
        j=(i+1)%n
        faces.extend([(i,j,2*n),(j,i,n+i,n+j)])
    kit.piece(top+bottom+[(x,y+.027+.012*cos(phase),z)],faces,tint,'shingle')
    # Baked stain collects underneath the overlapping course.
    for i in range(2*n+1):
        tone=.70 if i<2 else .57 if n<=i<2*n else 1
        k=len(kit.colors)-2*n-1+i
        kit.colors[k]=tuple(c*tone for c in kit.colors[k][:3])+(1,)


def flue():
    # Open, flared terracotta pot with a dark inner throat.
    rings=[(.205,4.918),(.232,4.992),(.173,5.17),(.217,5.202),
           (.215,5.274),(.141,5.274),(.128,5.192),(.126,4.96)]
    for j,((r,y),(q,h)) in enumerate(zip(rings,rings[1:])):
        pts=[(1.34+radius*cos(i*pi/6),level,-.81+radius*sin(i*pi/6))
             for radius,level in ((r,y),(q,h)) for i in range(12)]
        faces=[(i,i+12,(i+1)%12+12,(i+1)%12) for i in range(12)]
        # Open strips have no automatic outward normal correction.
        kit.piece(pts,faces,('693a2d','a95133','763725','a65b3b','643427','371f1b','231917')[j],'clay')


def roof():
    kit.roof(sweep,shake)
    if kit.part!='cap': flue()
    dormer()
    if kit.part=='cap':
        plank(1.256,2.526,1.847,1.497,.176,.73,kit.snow,'snow',.067)
        return
    if kit.far: return
    # Carved gable pendant, inset brass petal and turned ridge end.
    disk(0,5.197,2.403,.085,.046,shadow,'wood',12)
    disk(0,5.197,2.436,.048,.045,'df9945','brass',10)
    relief([(-.115,4.907),(-.084,4.62),(0,4.496),(.084,4.62),(.115,4.907)],
           2.287,.138,oak)
    relief([(0,4.827),(-.049,4.699),(0,4.591),(.049,4.699)],2.364,.022,'db9343','brass')
    # Tapered carved verge boards follow the upturned gable.
    for s in (-1,1):
        for i in range(6):
            a,b=i*.43,(i+1)*.43
            bar(s*a,sweep(a)-.059,s*b,sweep(b)-.059,2.273,.139,.118,shadow)
            disk(s*(a+.185),sweep(a+.185)+.04,2.323,.032,.039,shadow,'metal',8)
        # Moss follows scattered shingle noses. Keep clear gaps between
        # colonies so that the eave does not read as a row of green stones.
        rng=random.Random(741+s)
        for centre in (-1.71,-.99,.64,1.56):
            for j in range(7):
                z=centre+rng.uniform(-.27,.27)
                row=6 if j<2 else 7
                x=.319*row+.37-rng.uniform(.034,.12)
                w=rng.uniform(.048,.146)
                r=rng.uniform(.055,.105)
                def point(u,v,lift):
                    return (s*u,sweep(u)+.182+.26*(u-row*.319+.056)+.018*v*v+lift,v)
                edge=[point(x+r*cos(t*pi/4),z+w*sin(t*pi/4),rng.uniform(-.028,.018)) for t in range(8)]
                crest=point(x,z,rng.uniform(.043,.081))
                kit.piece(edge+[crest,point(x,z,-.064)],
                          [(i,(i+1)%8,k) for k in (8,9) for i in range(8)],
                          rng.choice(('50602e','72803a','465329','8a913e')),'moss')
    for j in range(5):
        for i in range(2):
            plank(1.34+(i-.5)*.303,4+j*.181,-.493,.295,.154,.064,stone[(j+i)%5],'stone',.026)
            kit.turn=pi/2
            plank(.81+(i-.5)*.303,4+j*.181,1.657,.295,.154,.064,stone[(j+2*i)%5],'stone',.026)
            kit.turn=0


# Removable frontage in metres. Only the first market lot wears it.
extras=('garden','blooms','bedSnow')


def bedSnow():
    for sign in (-1,1):
        plank(sign*1.65,.192,2.51,1.39,.148,.91,kit.snow,'snow',.067)
    for x,z,r,h,_ in containers:
        lathe(x,h-.087,z,[(r*.88,0),(r*.83,.051),(r*.53,.082)],kit.snow,'snow')


def garden():
    # Honey-coloured pickets against the dark soil of two small beds.
    for sign in (-1,1):
        cx=sign*1.65
        plank(cx,.045,2.51,1.36,.205,.91,'503123','boards',.088)
        for t in (-1,1):
            plank(cx+t*.685,.093,2.51,.091,.322,1.04,oak)
        if sign>0:
            for j in range(5):
                plank(.981+(j+.5)*.28,.116,3+.025*cos(j),.283,.351+.085*cos(2*j),.203,
                      stone[(j+3)%5],'stone',.073)
            continue
        plank(cx,.081,2.976,1.42,.295,.088,cut)
        for j in range(8):
            x=cx+(j-3.5)*.181
            y=.44+.04*sin(j*2.4)+(.144 if j in (0,7) else 0)
            relief([(x-.061,-.055),(x+.061,-.055),(x+.061,y),(x,y+.073),(x-.061,y)],
                   3.04,.074,('ad713d','cd8b48','b37840')[j%3])
        plank(cx,.264,3.095,1.49,.081,.075,'88512b')
    # A cluster of thrown pots beside the side wall.
    for x,z,r,h,c in containers:
        pot(x,-.072,z,r,h,c)
    for i in range(3):
        x=.08+.156*i+.086*cos(4*i)
        z=3.12+i*.399
        edge=[(x+.406*cos(j*pi/4),.036,z+.204*sin(j*pi/4)) for j in range(8)]
        kit.solid(edge,[(u,-.065,v) for u,_,v in edge],stone[2+i],'stone')


containers=[(2.42,1.57,.304,.535,'b34b2b'),(2.51,1.07,.222,.388,'376868'),
            (2.27,.62,.173,.298,'cc763c')]


def blooms():
    rng=random.Random(606)
    leaves=('18371c','38591e','485928','153920','4a712f')
    def clump(x,y,z,r,h):
        for i in range(9):
            sprig(x,y,z,i*2.4,r*rng.uniform(.65,1.18),h*rng.uniform(.61,1.18),rng.choice(leaves))
    def flower(x,y,z,r,c):
        # Star of petals angled upwards towards the game camera.
        for i in range(8):
            a=i*pi/4
            def pt(t,w):
                u,v=r*(t*cos(a)-w*sin(a)),r*(t*sin(a)+w*cos(a))
                return (x+u,y+.89*v,z-.46*v)
            kit.piece([pt(.09,0),pt(.67,-.28),pt(1,0),pt(.67,.28),(x+r*.54*cos(a),y+r*.48*sin(a)+.018,z-r*.25*sin(a)+.029)],
                      [(j,(j+1)%4,4) for j in range(4)]+[(3,2,1,0)],c,'petal')
        bud(x,y+.012,z+.025,r*.34,r*.34,'69351b' if r>.14 else 'ffb32d','petal')
    for x,z,r,h,_ in containers:
        clump(x,h-.16,z,r*1.38,h*.76)
        for i in range(4):
            flower(x+.16*cos(i*2.4),h+.12+.085*sin(i),z+.146*sin(i*2.4),.082,'ef8569')
    for sign in (-1,1):
        for j in range(9):
            x=sign*(1.111+j*.135)
            z=2.57+.239*cos(j*2)
            clump(x,.135,z,.326,.536)
            for i in range(2):
                flower(x+.092*i,.55+rng.random()*.225,z+.14*i,.084+rng.random()*.048,
                       rng.choice(('f97125','ffd884','de4220') if sign<0 else ('7947ca','fff1c8','cb285f')))
    for x,h in ((-2.13,1.64),(-1.83,1.31),(-1.46,1.095)):
        bar(x,.13,x+.096,h,2.374,.041,.046,'515c28')
        for i in range(5):
            sprig(x+.049,.42+i*(h-.52)/5,2.374,i*2.56,.248,.18,'57712c')
        flower(x+.096,h,2.405,.213,'ffb119')


def grain_uv(mesh):
    # Flat faces already split at hard edges in the GLB. Use the long
    # edge of each timber face as its fibre axis, including diagonal braces.
    uv=mesh.uv_layers.new(name='Surface')
    coats=mesh.attributes['_COAT'].data
    for face in mesh.polygons:
        kind=kit.coats[int(coats[face.vertices[0]].value)].split('@')[0]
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
            if kind=='shingle':
                # Same downhill fibres across the triangles of a crowned
                # shake. Include height so the exposed lips have grain too.
                uv.data[li].uv=((abs(p.x)-.54*p.z)*1.23,p.y*1.41)
            else:
                uv.data[li].uv=(p.dot(axis)*scale+offset,p.dot(cross)*scale+offset*.53)


def ramp(a,b,t):
    v=max(0,min(1,(t-a)/(b-a)))
    return v*v*(3-2*v)


def patina(kind,p,normal,occlusion):
    # Blender coordinates, metres. Large stains survive mipmapping. The
    # tile supplies fine relief and the game still drives rain and sunlight.
    x,y,h=p
    patch=.5+.26*sin(4.3*x+3*y+.8*h)+.16*cos(7*y-2*x)+.08*sin(11*x+9*h)
    up=max(0,normal.z)
    if kind=='shingle':
        damp=ramp(1.48,2.52,abs(x))*(.22+.78*patch)
        # Coppery high courses fade towards lichen at the drip edge.
        sun=ramp(2.94,4.93,h)
        return (.91+.09*sun-.58*damp,.76+.19*sun+.08*damp,.64+.19*sun+.15*damp)
    if kind=='stone':
        tread=y< -1.84 and abs(x)<.89 and h<.49
        wear=(1-ramp(.14,.81,abs(x)))*up if tread else 0
        wet=(1-ramp(.025,.54,h))*(.61+.39*patch)*(1-wear)
        return (.91-.56*wet+.25*wear,.89-.38*wet+.27*wear,.84-.52*wet+.26*wear)
    if kind=='clay':
        if h>4.9 and abs(x-1.34)<.29 and abs(y-.81)<.29:
            soot=ramp(5.08,5.27,h)
            return (1-.76*soot,1-.7*soot,1-.61*soot)
        dust=(1-ramp(.4,1.48,h))*(.4+.6*patch)
        return (1-.24*dust,.98-.36*dust,.88-.34*dust)
    if kind in ('wood','boards'):
        # Reveal honey-coloured cut edges and darken damp end grain.
        dry=up*(1-occlusion)*(.35+.65*patch)
        wet=(1-ramp(.39,1.03,h))*(.2+.22*patch)
        return (.94+.35*dry-wet,.83+.49*dry-.67*wet,.74+.6*dry-.52*wet)
    return (1,1,1)


def bake(objects):
    for name in ('fixed','distant','leaf')+extras:
        if name not in objects: continue
        grain_uv(objects[name].data)
    for key,axes in pivots.items():
        objects[key]['shutters']=json.dumps(axes)
    # Local vertex occlusion stays fixed while direct sun moves in the game.
    # Measure each LOD separately. Exclude moving leaf, glass and seasonal snow.
    for name in ('fixed','distant','garden','blooms'):
        if name not in objects: continue
        mesh=objects[name].data
        mesh.update()
        tree=BVHTree.FromPolygons([v.co for v in mesh.vertices],[p.vertices[:] for p in mesh.polygons])
        colors=mesh.color_attributes['Color'].data
        coats=mesh.attributes['_COAT'].data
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
            occlusion=strength/max(.01,total)
            shade=1-.69*occlusion
            kind=kit.coats[int(coats[v.index].value)].split('@')[0]
            stain=patina(kind,v.co,v.normal,occlusion)
            if name in ('garden','blooms'):
                # Ground contact below the foliage and warm, sunlit tips.
                shade*=.47+.4*ramp(.04,.97,v.co.z)
            c=colors[v.index]
            c.color=tuple(min(1,value*shade*tint) for value,tint in zip(c.color[:3],stain))+(1,)


if __name__=='__main__':
    kit.export(sys.modules[__name__],'Hazel',bake)
