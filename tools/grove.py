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
    return ''.join('%02x'%min(255,round(255*light*(v/255)**2.2)) for v in bytes.fromhex(hexcode))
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
for key in extras:
    o=r.emit(key,sys.modules[__name__])
    for p in o.data.polygons: p.use_smooth=key!='outcrop'
bpy.ops.export_scene.gltf(filepath=str(r.root/'assets/isle/grove.glb'),export_format='GLB',export_yup=True,export_extras=True,export_attributes=True,export_vertex_color='ACTIVE',export_active_vertex_color_when_no_material=True)
for i,o in enumerate(bpy.context.scene.objects): o.location.x=(i-1.5)*3
bpy.ops.wm.save_as_mainfile(filepath=str(r.root/'build/Grove.blend'),compress=True)
