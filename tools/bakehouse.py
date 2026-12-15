"""Blender -b --factory-startup --python-exit-code 1 --python tools/bakehouse.py
An inhabited bakery for the six-home square. +Z faces the street.
"""
import sys
from pathlib import Path
from math import sin, cos, pi
sys.path.insert(0,str(Path(__file__).resolve().parent))
import hazel as h
from hazel import kit, plank, relief, bar, arch, disk, door, oak, cut, shadow, stone

green='305650'
gold='ffb64a'
brick=['ae5134','c56641','97432d','d47b4c']
center=2.13

def hearth():
    # The spring line, arch and ember bed occupy the old left window opening.
    x=-1.31
    if kit.part=='panes':
        arch(x,1.22,.345,.948,.47,.03,'ff862c','glass')
        return
    plank(x,1.35,.105,1.33,2.4,.51,'8b4733','clay',.065)
    for i in range(5):
        plank(x,.21+i*.16,.23,1.36,.15,.4,stone[i],'stone',.026)
    arch(x,1.22,.448,.88,.4,.11,'361e1b','metal')
    for s in (-1,1):
        for i in range(3):
            plank(x+s*.533,.978+i*.13,.43,.207,.124,.27,brick[i],'clay',.018)
    for i in range(11):
        a,b=i*pi/11+.012,(i+1)*pi/11-.012
        relief([(x+r*cos(t),1.22+r*sin(t)) for r,t in
                ((.438,a),(.438,b),(.69 if i==5 else .633,b),(.69 if i==5 else .633,a))],
               .439,.28,brick[i%4] if i!=5 else 'dfac72','clay')
    plank(x,.899,.411,1.43,.12,.714,'716152','stone',.036)
    for i in range(3):
        plank(x,1.908+.187*i,.25,1.313-.166*i,.185,.326,brick[i],'clay',.034)
    for i in range(4):
        disk(x-.236+.15*i,1.036,.505,.071,.128,'63331e','wood',8)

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

def shop():
    # A deep window beneath the low cross gable, with a built-in bread shelf.
    x=center
    if kit.part=='panes':
        plank(x,1.53,2.368,2.17,1.356,.036,'ffc064','glass')
        disk(x,3.015,2.529,.29,.037,'ffda7c','glass')
        return
    plank(x,1.35,1.33,2.59,2.21,2.02,'ebbf7b','clay')
    plank(x,.123,1.412,2.644,.617,2.24,stone[1],'stone',.048)
    for j in range(6):
        plank(x-1.11+j*.444,.217,2.536,.436,.416,.182,stone[j%5],'stone',.053)
        plank(x-1.11+j*.444,.615,2.507,.431,.376,.105,green,'boards',.019)
    relief([(x-1.3,2.23),(x+1.3,2.23),(x,3.77)],1.411,2.16,'f0cd89','clay')
    for s in (-1,1):
        for z in (.38,2.463):
            plank(x+s*1.235,1.4,z,.18,2.136,.23,oak,'wood',.035)
        bar(x+s*1.23,1.904,x+s*.88,2.351,2.62,.107,.16,oak)
        plank(x+s*1.278,1.401,1.421,.15,1.925,2.034,green,'boards')
    for y in (.466,.87,2.31):
        plank(x,y,2.56,2.762,.137,.313,oak,'wood',.025)
    for i in range(-2,3):
        plank(x+i*.49,1.566,2.409,.049,1.355,.087,green)
    for y in (1.39,1.89):
        plank(x,y,2.413,2.258,.048,.095,green)
    for j in range(2):
        plank(x,.955+j*.515,2.61,2.393,.087,.53 if not j else .29,cut,'wood',.017)
        for i in range(5):
            loaf(x+.427*(i-2),1+j*.515,2.682-j*.105,.198)
    disk(x,3.015,2.478,.391,.061,oak)
    for s in (-1,1):
        bar(x,3.3,x+s*.27,2.98,2.56,.04,.05,cut)
        bar(x+s*.954,2.34,x+s*.471,2.845,2.526,.101,.12,oak)
    plank(x,3.01,2.557,.051,.591,.05,oak)
    # A carved wheat sheaf in the fascia, visible from across the square.
    plank(x,2.416,2.749,1.79,.357,.122,green,'boards',.085)
    for s in (-1,1):
        bar(x+s*.09,2.41,x+s*.752,2.41,2.833,.03,.044,gold)
        for i in range(4):
            for d in (-1,1):
                u=x+s*(.176+.129*i)
                bar(u,2.41,u+s*.115,2.41+d*.084,2.844,.056,.04,gold)
    disk(x,2.41,2.834,.092,.057,gold,'brass')

def facade(i):
    if i in (2,3):
        h.facade(i)
        return
    if i==1:
        if kit.part!='panes':
            plank(0,1.54,-.115,3.2,2.25,.192,kit.cream,'clay')
            h.footing(1,1.6)
            plank(0,2.6,.02,3.36,.192,.28,oak)
        h.sash(.87,1.49,.89,.954,.034,3,2)
        return
    h.entry()
    hearth()
    h.sash(0,3.524,1.04,.874,.18,3,2)
    if kit.part!='panes':
        h.footing(0,2)
        for s in (-1,1):
            plank(s*1.25,1.54,-.125,1.51,2.28,.2,kit.cream,'clay')
            bar(s*.72,2.794,s*.72,3.859,.198,.151,.22,oak)
            bar(s*.75,2.82,s*1.34,3.27,.181,.144,.19,oak)
        plank(0,2.55,-.11,1.04,.534,.183,kit.cream,'clay')
        relief([(-2,2.61),(2,2.61),(2,2.79),(1,3.566),(0,h.sweep(0)),(-1,3.566),(-2,2.79)],.026,.321,kit.cream,'clay')
        h.hewn(0,2.826,.202,3.78,.19,.298)
    kit.depth=0
    shop()

def roof():
    kit.roof(h.sweep,h.shake)
    x=center
    frost=kit.part=='cap'
    if not frost:
        h.flue()
        # A second brick stack rises from the oven through the street slope.
        plank(-1.32,3.58,1.34,.765,2.38,.677,'9b472e','clay',.043)
        for j in range(7):
            plank(-1.32,3.83+j*.16,1.34,.784,.149,.702,brick[j%4],'clay',.027)
        plank(-1.32,4.92,1.34,.979,.195,.897,'774834','stone',.042)
        for s in (-1,1):
            h.lathe(-1.32+s*.213,5,1.34,[(.174,0),(.129,.332),(.183,.35),(.182,.456),(.112,.456),(.11,.361)],'ae583a','clay')
    else:
        plank(-1.32,5.044,1.34,1,.129,.905,kit.snow,'snow',.05)
    for s in (-1,1):
        def height(t): return 3.779-1.177*t+.187*t*t
        for i in range(5):
            a,b=i*.312,(i+1)*.312
            if frost:
                bar(x+s*a,height(a)+.221,x+s*b,height(b)+.221,1.485,.143,2.905,kit.snow)
                continue
            bar(x+s*a,height(a),x+s*b,height(b),1.482,.143,2.887,shadow)
            bar(x+s*a,height(a),x+s*b,height(b),2.953,.206,.158,oak)
            bar(x+s*a,height(a)+.052,x+s*b,height(b)+.052,3.045,.054,.04,cut)
            for j in range(7):
                z=.255+j*.408
                face=[(x+s*u,height(u)+.117+.15*(u-a),z+v) for u,v in
                      ((a-.042,-.205),(a-.042,.205),(b,.205),(b+.04,0),(b,-.205))]
                kit.solid(face,[(u,y-.091,v) for u,y,v in face],('e76932','d75624','f18a3f')[(i+2*j)%3],'shingle')
    if not frost:
        for j in range(7): disk(x,3.921,.247+j*.424,.128,.448,'ac4926','clay',10)

kit.export(sys.modules[__name__],'Bakehouse',h.bake)
