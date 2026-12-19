# Blender sculpt for Leon's golden puppy. Run from repo root with blender -b -P tools/puppy.py
import bpy,bmesh,json
from math import *
bpy.ops.wm.read_factory_settings(use_empty=True)
data=[]
gold='ce803e';milk='fff0cf';brown='873c21'
def sculpt(name,part,color,rows,n=12,finish='fur',warp=None):
    # Cross sections from chin to crown. Draw into the subdivided cage in rig space.
    v=[];f=[]
    for y,x,z,w,d in rows:
        k=len(v)
        for i in range(n):
            a=tau*i/n
            v.append((x+w*sin(a),y,z+d*cos(a)))
            j=k+(i+1)%n
            if k:f.append((k+i-n,j-n,j,k+i))
    f.extend([tuple(reversed(range(n))),tuple(range(k,k+n))])
    m=bpy.data.meshes.new(name);m.from_pydata(v,[],f)
    o=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(o)
    bpy.context.view_layer.objects.active=o
    sub=o.modifiers.new('Smooth','SUBSURF');sub.levels=1
    bpy.ops.object.modifier_apply(modifier=sub.name)
    m=o.data
    for p in m.vertices:
        if warp:p.co=warp(*p.co)
    bm=bmesh.new();bm.from_mesh(m);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(m);bm.free()
    dec=o.modifiers.new('Game mesh','DECIMATE')
    dec.ratio=.71 if name=='Mask' else .51 if name in ('Fold','Saddle','Plume') else .36
    bpy.ops.object.modifier_apply(modifier=dec.name)
    m=o.data
    # Keep the original mask for comparison. Add local loops to carry the
    # brow, stop and nose curve without changing the painted x/y coordinates.
    if name=='Mask':
        global previousMask
        m.calc_loop_triangles()
        previousMask=[[round(a*2) for p in m.vertices for a in p.co],[i for t in m.loop_triangles for i in t.vertices]]
        bm=bmesh.new();bm.from_mesh(m)
        edges=[e for e in bm.edges if e.calc_length()>20 and all(v.co.z>60 and abs(v.co.x)<132 for v in e.verts)]
        bmesh.ops.subdivide_edges(bm,edges=edges,cuts=1,use_grid_fill=True)
        nose_edges=[e for e in bm.edges if e.calc_length()>9 and all(v.co.z>170 and abs(v.co.x)<49 and -60<v.co.y<28 for v in e.verts)]
        bmesh.ops.subdivide_edges(bm,edges=nose_edges,cuts=1,use_grid_fill=True)
        bm.to_mesh(m);bm.free()
        for p in m.vertices:
            x,y,z=p.co
            if z<=0:continue
            # The dome ends above the eye. A separate shallow lobe supports the nose.
            dome=52*exp(-((y-97)/57)**2)
            stop=-11*exp(-((y-19)/22)**2)
            nose=30*exp(-((y+11)/21)**2)*exp(-(x/39)**2)-15*exp(-((y+37)/20)**2)
            chin=52*exp(-((y+128)/41)**2)
            cheek=12*exp(-((abs(x)-86)/42)**2-((y-47)/57)**2)
            p.co.z+=((dome+stop+nose+chin)*exp(-(x/85)**2)+cheek)*min(1,z/110)
        bm=bmesh.new();bm.from_mesh(m)
        for _ in range(2):
            bmesh.ops.smooth_vert(bm,verts=[v for v in bm.verts if v.co.z>92],factor=.48,use_axis_x=False,use_axis_y=False,use_axis_z=True)
        bm.to_mesh(m);bm.free()
        # Blend the eye sockets into a smooth cheek plane under the painted lids.
        for p in m.vertices:
            x,y,z=p.co
            if z<60:continue
            socket=exp(-((abs(x)-86)/46)**4-((y-24)/54)**4)
            p.co.z+=.77*socket*(181-.0038*x*x-.14*y-z)
        # Round the small nose pad across the lip without shifting its painted outline.
        for p in m.vertices:
            x,y,z=p.co
            if z<180:continue
            blend=exp(-(x/29)**4-((y+20)/24)**4)
            pad=239-.036*(y+21)**2-.018*x*x
            p.co.z+=blend*(pad-z)
    m.calc_loop_triangles()
    mat=bpy.data.materials.new(name);mat.diffuse_color=tuple((a/255)**2.2 for a in bytes.fromhex(color))+(1,)
    m.materials.append(mat)
    for p in m.polygons:p.use_smooth=True
    data.append([part,finish,color,name,[round(a*2) for p in m.vertices for a in p.co],[i for t in m.loop_triangles for i in t.vertices]])
    o.location={'head':(0,600,300),'body':(0,0,0),'tail':(0,460,-280),'front':(100,300,170),'hind':(100,300,-200)}[part]
    if part in ('front','hind'):
        l=o.copy();l.location.x=-100;bpy.context.collection.objects.link(l)
def dab(x,y,z,w,h):return exp(-((x/w)**2+(y/h)**2))*max(0,min(1,z/80))
def face(x,y,z):
    a=abs(x)
    z+=87*dab(x,y+47,z,78,59)+21*dab(a-84,y+50,z,48,44)+19*dab(a-80,y-20,z,51,54)
    return x*1.085,y*1.07+7,z*1.04-20
sculpt('Mask','head',gold,[(-154,0,39,39,58),(-134,0,22,121,120),(-83,0,6,175,154),(-40,0,1,190,166),(25,0,0,181,164),(100,0,-6,161,148),(151,0,-6,114,106),(174,0,0,48,49)],24,warp=face)
sculpt('Saddle','body',gold,[(194,0,38,64,140),(217,0,0,125,236),(280,0,-7,195,324),(374,0,-12,210,354),(449,0,-11,181,328),(497,0,-16,130,287),(530,0,-36,77,234),(539,0,-51,22,121)],18,warp=lambda x,y,z:(x*(1-.16*exp(-((z+46)/91)**2)),y+max(0,(y-400)/140)*(7*exp(-((z+150)/100)**2)-11*exp(-((z-72)/99)**2)),z*.92))
for part,s in [('front',1),('hind',-1)]:
    sculpt('Socks',part,gold,[(-301,0,21,49,65),(-296,0,22,63,82),(-265,0,27,64,85),(-237,0,3,53,55),(-193,0,12*s,50,53),(-143,0,26*s,58,65),(-75,0,11*s,83,94 if s>0 else 116),(20,0,-13*s,81,101),(85,0,-18*s,47,63),(111,0,-20*s,14,18)],12,warp=lambda x,y,z:(x,y,z-9*dab(abs(x)-21,y+274,z,6,27)))
sculpt('Plume','tail',gold,[(-49,0,12,22,39),(-16,0,-32,45,97),(23,0,-81,54,118),(62,0,-152,50,74),(120,0,-181,44,55),(188,0,-176,34,41),(262,0,-132,14,19)],warp=lambda x,y,z:(1.24*x,1.14*y,1.15*z+21))
for s in [-1,1]:
    sculpt('Fold','head',brown,[(y,s*x,z,w,d) for y,x,z,w,d in [(-94,209,46,9,13),(-72,201,45,36,51),(-4,208,34,59,86),(46,205,20,60,92),(96,169,11,45,78),(132,143,9,40,61),(153,127,5,27,42),(160,120,5,10,14)]],warp=lambda x,y,z:(1.065*x+s*7*sin(z/23+y/51),1.06*y+6,z-18))
def detail(name,col,x,y,z,w,h,d,finish='glaze',bend=0):
    sculpt(name,'head',col,[(y+h*t,x,z,w*r,d*r) for t,r in [(-1,.29),(-.64,.89),(0,1.08),(.67,.89),(1,.27)]],10,finish,lambda a,b,c:(a,b+bend*((a-x)/w)**2,c))
# The collar encircles the ruff. Both follow the head when the puppy sniffs.
sculpt('Ruff','head',milk,[(-319,0,-108,71,107),(-255,0,-78,119,145),(-184,0,-45,148,171),(-140,0,-44,148,169),(-86,0,-30,129,130)],16,warp=lambda x,y,z:(x,y-.39*z+9*cos(x/14)*max(0,min(1,(-y-190)/100)),z+14*max(0,-z/220)))
sculpt('Ribbon','head','d52b33',[(-173,0,-43,139,155),(-169,0,-43,166,181),(-125,0,-43,165,182),(-120,0,-43,140,151)],20,'cloth',lambda x,y,z:(x,y-.49*z+8*max(0,-z/220),z+18*max(0,-z/220)))
detail('Medal','ffbd42',0,-244,133,28,30,10,'brass')
detail('Loop','ffcd55',0,-226,133,9,14,10,'brass')
bpy.ops.wm.save_as_mainfile(filepath=bpy.path.abspath('//build/puppy.blend') if bpy.data.filepath else __import__('os').path.abspath('build/puppy.blend'))
open('src/isle/puppy-data.js','w').write('// Generated by tools/puppy.py. Half millimetres in local rig space.\nconst puppyData='+json.dumps(data,separators=(',',':'))+';\nconst puppyPreviousMask='+json.dumps(previousMask,separators=(',',':'))+';\n')
