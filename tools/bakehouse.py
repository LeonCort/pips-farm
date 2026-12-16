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

def vault(x,y,r,width,z,colors,finish):
    for i in range(13):
        a,b=pi*(i+.022)/13,pi*(i+.978)/13
        outer=r+width*(1.16 if i==6 else 1)
        relief([(x+u*cos(t),y+u*sin(t)) for u,t in
                ((r,a),(r,b),(outer,b),(outer,a))],z,.16,colors[i%len(colors)],finish)


def hearth():
    x=kiln
    if kit.part=='panes':
        for i in range(5):
            disk(x+(i-2)*.12,1.14,2.38,.064,.03,'ff7022','glass',7)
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
    arch(x,1.43,.767,1.02,1.94,.76,'edbd82','clay')
    arch(x,1.393,.46,1.037,2.339,.041,'2d1919','metal')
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
                loaf(u,y+.047,z+.079,.923/count)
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


kit.export(sys.modules[__name__],'Bakehouse',h.bake)
