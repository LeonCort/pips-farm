"""Brook resource study. Blender -b --factory-startup --python-exit-code 1 --python tools/grove.py"""
import sys
from pathlib import Path
from math import sin, cos, pi
sys.path.insert(0,str(Path(__file__).parent))
import rowan as r
import bpy
from mathutils import Vector
r.coats.extend(['bark','ore','fruit'])
extras=('oak','fir','outcrop','bramble')
def rgb(hexcode,light):
    return ''.join('%02x'%min(255,round(255*light*(v/255)**(2.2 if r.part in ('oak','fir','outcrop','bramble') else 1.0))) for v in bytes.fromhex(hexcode))
def form(x,y,z,w,h,d,profile,col,coat,n=9,phase=0,flute=0,lean=0):
    pts=[]; faces=[]
    for j,(v,s) in enumerate(profile):
        for i in range(n):
            a=2*pi*i/n+phase
            l=sin(5*a+phase)
            k=s*(1+.08*sin(3*a+phase)+flute*l)
            pts.append((x+w*cos(a)*k+v*lean,y+h*(v+s*(.052*sin(3*a)-flute*l*.31)),z+d*sin(a)*k))
            if j:
                b=(j-1)*n+i;c=(j-1)*n+(i+1)%n
                faces.append((b,c,c+n,b+n))
    faces.extend([tuple(reversed(range(n))),tuple(range(len(pts)-n,len(pts)))])
    r.piece(pts,faces,'ffffff',coat)
    for i,(_,a,_) in enumerate(pts):
        c=rgb(col,.57+.49*max(0,(a-y)/h)+.06*cos(i*2.7))
        r.colors[i-len(pts)]=tuple(v/255 for v in bytes.fromhex(c))+(1,)
def branch(a,b,w,end):
    a=Vector(a);b=Vector(b); axis=(b-a).normalized()
    u=axis.cross(Vector((0,0,1))).normalized();v=axis.cross(u)
    points=[p+s*(u*cos(i*pi/4)+v*sin(i*pi/4)) for p,s in [(a,w),(b,end)] for i in range(8)]
    r.piece(points,[(i,(i+1)%8,(i+1)%8+8,i+8) for i in range(8)]+[tuple(reversed(range(8))),tuple(range(8,16))],'4c230e','bark')
def trunk(h):
    form(0,-.12,0,.24,h,.21,[(0,1.3),(.11,.84),(.37,.58),(.6,.5),(1,.23)],'ac7142','bark',10,0,.12,.08)
    for i in range(6):
        a=i*2.4
        branch((0,.25,0),(.38*cos(a),-.055,.38*sin(a)),.105,.035)
tip=[(0,.27),(.51,1),(1,.19)]
leaf=[(0,.35),(.19,.89),(.53,1),(.85,.68),(1,.25)]
def oak():
    trunk(1.95)
    for i in range(8):
        a=i*2.4;x=.57*cos(a);z=.52*sin(a);y=1.16+.085*i
        branch((.04,y-.49,0),(x,y+.25,z),.094,.04)
        form(x,y,z,.58,.86,.54,leaf,['679d39','479347','8cb943'][i%3],'leaf',11,a,.086)
        for j in range(5):
            t=a+j*.91
            form(x+.45*cos(t),y+.22+.13*sin(t),z+.42*sin(t),.19,.28,.16,tip,'91c540','leaf',5,t,.09)
    form(.04,1.81,0,.72,.93,.7,leaf,'a2c83f','leaf',13,0,.09)
def fir():
    trunk(2.42)
    for j in range(6):
        w=.88-j*.104
        form(0,.42+j*.338,0,w,.91,w,[(0,.47),(.07,1),(.37,.65),(.93,.05)],['216559','267a60','358859','41965b','5ba659','77b756'][j],'leaf',18,j*.8,.18)
        for i in range(6):
            a=i*pi/3+j*.83
            form(.68*w*cos(a),.38+j*.338,.68*w*sin(a),.29*w,.45,.32*w,[(0,.8),(.18,1),(1,.08)],'5ea863','leaf',5,a,.11,-.18*w*cos(a))
def outcrop():
    for i,(x,z,w,h) in enumerate([(-.16,-.13,.53,.88),(.36,.03,.35,.66),(-.42,.25,.32,.49),(.06,.39,.28,.33),(.48,.37,.18,.24)]):
        form(x,-.11,z,w,h+.11,w*.88,[(0,.83),(.25,1),(.79,.82),(.95,.62),(1,.48)],['758595','97a1ae','657584'][i%3],'stone',7,i,.095,-.12)
    for i in range(9):
        x=.07+.14*sin(i*2.4)
        form(x,.38+.045*i,.28,.09,.19,.085,[(0,.76),(.72,1),(1,.24)],['e58542','ffbd67'][i%2],'ore',5,i,0,.055)
def bramble():
    for i in range(7):
        a=i*2.4;x=.39*cos(a);z=.32*sin(a);y=.17+.08*sin(i*3.6)
        branch((0,.01,0),(x,y+.19,z),.038,.017)
        form(x,y-.13,z,.32,.55,.31,leaf,'498741','leaf',7,a,.11)
        for j in range(4):
            t=a+j*2.4
            form(x+.24*cos(t),y+.18+.1*sin(t),z+.24*sin(t),.12,.24,.1,[(0,.12),(.45,1),(1,.06)],'80b649','leaf',4,t,.05,.11*cos(t))
        for j in range(3):
            form(x*1.58+.085*cos(j*2.1),y+.18+.09*sin(j*2.1),z*1.58,.075,.15,.075,tip,'ff4268','fruit',5,j)

# Spring and woodland use the same height range as the live trees.
# Vertex colours here are in the engine's working palette.
def spray(x,y,z,a,length,width,lift,col):
    points=[]
    for u,v,h in [(0,0,0),(.46,-1,.1),(.48,0,.24),(.46,1,.1),(1,0,0),(.5,0,-.12)]:
        points.append((x+length*u*cos(a)-width*v*sin(a),y+lift*u+length*h,z+length*u*sin(a)+width*v*cos(a)))
    r.piece(points,[(i,j,2) for i,j in [(0,1),(1,4),(4,3),(3,0)]]+
            [(j,i,5) for i,j in [(0,1),(1,4),(4,3),(3,0)]],col,'leaf')

def canopy(wild):
    trunk(1.81)
    for i in range(10 if wild else 7):
        a=i*2.4+.55
        radius=(.64-.025*i if wild else .48-.028*i)
        x=radius*cos(a)+(.12 if wild else 0);z=radius*sin(a)
        y=1.02+.11*i+.11*sin(4*a)
        branch((.04,.61+.07*i,0),(x,y+.23,z),.083,.035)
        w=(.39+.07*sin(a*3)) if wild else .51
        form(x,y,z,w,.59 if wild else .78,w*.93,leaf,
             (['589e53','72b751','91c549','a3cf58'] if wild else ['79b858','96c850','b9d952'])[i%3 if i<6 else -1],'leaf',9,a,.09)
        for j in range(12 if wild else 6):
            t=a+j*2.4
            spray(x+w*.68*cos(t),y+.21+.12*sin(2*t+i),z+w*.68*sin(t),t,
                  .22+.05*cos(j),.105,.13*sin(3*t),['66ad47','90c74e','afd857'][j%3])
    form(.09,1.87,0,.5,.61,.45,leaf,'badc5f','leaf',10,.4,.06)
def pine(wild):
    trunk(2.21)
    for j in range(6):
        w=.73-.093*j
        y=.47+.305*j
        shade=(['358471','429769','58a960','81c365'] if wild else ['459882','56ac87','6cc17e','98d674'])[min(3,j//2+int(j==5))]
        form(0,y,0,w*.78,.78,w*.78,[(0,.36),(.13,1),(.49,.65),(1,.06)],shade,'leaf',11,j,.13)
        for i in range(9):
            a=i*2*pi/9+j*.81
            l=w*(1+.14*sin(3*a+j))
            h=y+.24+.06*cos(4*a)
            spray(0,h,0,a,l,w*.36,-l*.37,shade)
            if wild:
                for s in [-1,0,1]:
                    spray(l*.49*cos(a),h-.05,l*.49*sin(a),a+s*.39,l*.61,w*.17,-.37*l,
                          ['65b574','78c677','519e6a'][s+1])
def mineral(wild):
    for i,(x,z,w,h) in enumerate([(-.14,-.07,.42,.67),(.29,.06,.31,.44),(-.32,.22,.24,.31),(.06,.32,.23,.21),(.49,.23,.125,.14)]):
        form(x,-.09,z,w,h+.09,w*.91,[(0,.86),(.26,1),(.74,.87),(.94,.69),(1,.43)],
             ['adb3bb','98a4b3','bbc2c3'][i%3],'stone',7,i,.07,-.075)
    for i in range(11 if wild else 6):
        a=i*2.4
        x=.045+.115*sin(a);y=.26+.032*i;z=.245-.014*i
        form(x,y,z,.076,.16+.07*cos(a),.089,[(0,.81),(.78,1),(1,.38)],['fd8a3c','ffca67','da622c'][i%3],'ore',5,i,0,.069)
    if wild:
        for i in range(13):
            a=i*2.4
            form(-.26+.18*cos(a),.52+.08*sin(4*a),-.09+.23*sin(a),.12,.1,.11,tip,'93bc56','moss',6,a)
def fruiting(wild):
    for i in range(6):
        a=i*2.4;x=.265*cos(a);z=.23*sin(a);y=.13+.067*sin(i*3.6)
        branch((0,0,0),(x,y+.18,z),.027,.014)
        form(x,y-.11,z,.24,.44,.235,leaf,['548f43','68ae4a','79ba43'][i%3],'leaf',7,a,.08)
        for j in range(11 if wild else 6):
            t=a+j*2.4
            spray(x+.12*cos(t),y+.16+.095*sin(t*3),z+.12*sin(t),t,.20,.09,.07+.08*cos(t*4),['9cd34a','70b64c','acd95a'][j%3])
        for j in range(3 if wild else 2):
            form(x*1.83+.073*cos(j*2.1),y+.19+.079*sin(j*2.1),z*1.98,.067,.135,.067,tip,['ff3150','fa1741','cf153a'][j],'fruit',7,j)
def oakB(): canopy(False)
def firB(): pine(False)
def outcropB(): mineral(False)
def brambleB(): fruiting(False)
def oakC(): canopy(True)
def firC(): pine(True)
def outcropC(): mineral(True)
def brambleC(): fruiting(True)
extras=tuple(k+s for s in ('','B','C') for k in extras)
for key in extras:
    o=r.emit(key,sys.modules[__name__])
    for p in o.data.polygons: p.use_smooth=not key.startswith('outcrop')
bpy.ops.export_scene.gltf(filepath=str(r.root/'assets/isle/grove.glb'),export_format='GLB',export_yup=True,export_extras=True,export_attributes=True,export_vertex_color='ACTIVE',export_active_vertex_color_when_no_material=True)
for i,o in enumerate(bpy.context.scene.objects): o.location.xy=((i%4-1.5)*3,(i//4-1)*3)
bpy.ops.wm.save_as_mainfile(filepath=str(r.root/'build/Grove.blend'),compress=True)
