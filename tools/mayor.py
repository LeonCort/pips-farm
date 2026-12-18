"""Blender -b --factory-startup --python-exit-code 1 --python tools/mayor.py

A single character study. Metres, facing -Y in Blender (+Z in glTF).
The editable subdivision cages and packed illustrations live in build/Mayor.blend.
"""
import bpy
import numpy as np
from math import sin, cos, pi, exp, sqrt
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import zlib, struct

if not bpy.app.background:
    raise RuntimeError('Use a fresh background process')
bpy.ops.wm.read_factory_settings(use_empty=True)
root=Path(__file__).resolve().parents[1]
out=root/'build'
out.mkdir(exist_ok=True)
tau=2*pi
rng=np.random.default_rng(42)

def rgb(h):
    return np.array(list(bytes.fromhex(h)),dtype=np.float32)
def fade(x):
    v=np.clip(x,0,1)
    return v*v*(3-2*v)
def png(name,pixels):
    h,w,_=pixels.shape
    def chunk(tag,data):
        return struct.pack('>I',len(data))+tag+data+struct.pack('>I',zlib.crc32(tag+data))
    raw=b''.join(b'\0'+row.tobytes() for row in np.clip(pixels,0,255).astype('uint8'))
    path=out/(name+'.png')
    path.write_bytes(b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',w,h,8,2,0,0,0))+chunk(b'IDAT',zlib.compress(raw,9))+chunk(b'IEND',b''))
    return path

class Canvas:
    def __init__(self,w,h,color):
        self.u,self.v=np.meshgrid((np.arange(w,dtype='f')+.5)/w,(np.arange(h,dtype='f')+.5)/h)
        self.a=np.broadcast_to(rgb(color),(h,w,3)).copy()
    def over(self,mask,col):
        self.a+=(rgb(col)-self.a)*mask[:,:,None]
    def shade(self,delta):
        self.a+=delta[:,:,None]
    def oval(self,x,y,w,h,col,edge=.04):
        self.over(fade((1-(x/w)**2-(y/h)**2)/edge+.45),col)
    def thread(self,x,y,r,col):
        self.over(fade((r-np.hypot(x,y))/.002+.5),col)

def portrait(blink,speak):
    c=Canvas(1024,512,'bf794a')
    # The UV seam is behind the ears. Paint in arc length across the cheeks.
    x=(c.u-.5)*tau*.337
    a=np.abs(x)
    y=.67*(1-c.v)-.04
    c.shade(6*fade(y/.48)-17*fade((.17-y)/.13))
    c.shade(3*np.cos(8*x)*np.exp(-((y-.4)/.19)**2))
    c.over(.58*np.exp(-((a-.253)/.061)**2-((y-.207)/.055)**2),'ff9482')
    c.oval(x,y-.175,.166,.137,'ffda96',.085)
    c.shade(7*np.exp(-(x/.131)**2-((y-.204)/.081)**2))
    # Shallow arcs with rounded ends keep brows soft when seen from above.
    u=a-.143
    v=y-.431+.012*(u/.05)**2+.08*u
    c.oval(u,v,.055,.015,'6a3826',.18)
    ex=a-.151
    ey=y-.316
    if blink:
        c.thread(ex-np.clip(ex,-.035,.035),ey-.009+.014*(np.clip(ex/.035,-1,1)**2),.006,'43241e')
    else:
        c.oval(ex,ey-.003,.047,.055,'703624',.1)
        c.oval(ex,ey+.002,.046,.054,'fff9e9',.09)
        c.oval(ex+.007,ey+.004,.036,.047,'603420',.1)
        c.oval(ex+.007,ey-.003,.034,.039,'311c20',.1)
        c.oval(ex+.017,ey-.015,.008,.008,'fffef4',.24)
        c.oval(ex-.008,ey+.025,.004,.004,'bb7840',.32)
    if speak:
        c.oval(x,y-.128,.048,.035,'54232a')
        c.oval(x,y-.106,.03,.012,'ef8174')
    # Smile is two cubic-like sweeps, following the rounded muzzle.
    s=np.minimum(a/.095,1)
    lip=.152-.063*s+.093*s*s
    c.thread(np.maximum(0,a-.095),y-lip,.0046,'542b20')
    c.thread(x,y-np.clip(y,.15,.23),.0042,'542b20')
    # Ink nose with a soft bounce of skylight along the top.
    w=.066+.36*(y-.239)
    c.oval(x/np.maximum(.024,w),y-.239,1,.04,'452825',.08)
    c.over(.34*np.exp(-((x+.014)/.036)**2-((y-.254)/.009)**2),'e9b18f')
    return c.a

faces=np.concatenate([np.concatenate([portrait(b,m) for b in (False,True)],axis=1) for m in (False,True)],axis=0)
# Identical grain in each expression prevents texture shimmer during speech.
grain=rng.normal(0,1.9,(512,1024))
faces+=np.tile(grain,(2,2))[:,:,None]
facefile=png('Mayor-Expressions',faces)

def cardigan(sleeve=False):
    c=Canvas(512 if sleeve else 1024,512,'278162')
    x=(c.u-.5)*( .52 if sleeve else 2.03)
    a=np.abs(x)
    y=1-c.v
    # Alternating strands and ribbed hems.
    k=x*42
    stitch=np.cos(tau*(y*23+np.abs(k-np.round(k))*.92))
    rib=np.cos(tau*k)
    c.shade(np.where(y<.135,7*rib-7,8*stitch+5*rib)+8*y)
    c.shade(-13*np.exp(-((y-.14)/.009)**2))
    if not sleeve:
        c.shade(-25*np.exp(-((x+.008)/.012)**2))
        c.shade(-14*fade((y-.76)/.19))
        # Two curved pocket welts, including the recessed lower seam.
        d=np.maximum(np.abs(a-.262)-.083,np.abs(y-.322)-.121)
        c.shade(-21*np.exp(-(d/.008)**2)*fade((.45-y)/.04))
        c.shade((8+6*rib)*(np.abs(a-.262)<.088)*((y>.405)&(y<.459)))
        c.shade(-30.*((a-.262)**2<.088**2)*np.exp(-((y-.4)/.009)**2))
        c.over(fade((y-.715-a*1.15)*210),'fff5da')
        for cy in [.195,.362,.529]:
            dy=(y-cy)*.55
            for sign in (-1,1):
                c.thread(np.maximum(0,a-.084),dy+sign*.007,.005,'edc187')
            c.oval(a-.097,dy,.021,.024,'613629')
            c.oval(a-.098,dy-.003,.018,.019,'995632')
            c.oval(x-.49*dy,dy+.004,.014,.036,'572d21')
            c.oval(x-.49*dy,dy,.012,.034,'df9951')
            c.oval(x-.49*dy+.004,dy-.004,.003,.026,'ffe6a1')
        bx=x+.163
        by=(y-.548)*.54
        for r,col in [(.05,'62351f'),(.046,'ffc24c'),(.038,'cc7b1c')]:
            c.oval(bx,by,r,r,col)
        c.over(fade((.026+.004*np.cos(8*np.arctan2(by,bx))-np.hypot(bx,by))/.002),'ffe794')
    return png('Mayor-Sleeves' if sleeve else 'Mayor-Cardigan',c.a)
coatfile=cardigan()
armfile=cardigan(True)

def material(name,path=None):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    nodes=m.node_tree.nodes
    surface=nodes.get('Principled BSDF')
    surface.inputs['Roughness'].default_value=1
    # Active vertex colours are exported as COLOR_0; Blender also shows the bake.
    attr=nodes.new('ShaderNodeVertexColor')
    attr.layer_name='Pigment'
    attr.location=(-720,40)
    color=attr.outputs['Color']
    if path:
        tex=nodes.new('ShaderNodeTexImage')
        tex.image=bpy.data.images.load(str(path))
        tex.image.pack()
        tex.image.filepath='//'+path.name
        tex.location=(-740,410)
        mix=nodes.new('ShaderNodeMixRGB')
        mix.blend_type='MULTIPLY'
        mix.inputs[0].default_value=1
        mix.location=(-340,270)
        m.node_tree.links.new(tex.outputs['Color'],mix.inputs[1])
        m.node_tree.links.new(color,mix.inputs[2])
        color=mix.outputs[0]
    m.node_tree.links.new(color,surface.inputs['Base Color'])
    return m

mats={k:material(k,p) for k,p in [('Portrait',facefile),('Knit',coatfile),('Sleeves',armfile),('Felt',None),('Twill',None)]}
objects=[]
def point(x,y,z):
    return Vector((x,-z,y))

# All sections of a piece share edge loops, including the mitten and cuff,
# shorts and feet. UVs split only at the centre back of each piece.
def loft(name,profile,origin,mat,sculpt=None,uv=None,n=32,level=1):
    verts=[];colors=[];faces=[];coords=[]
    for j,(h,w,d,cx,cz,pigment) in enumerate(profile):
        for i in range(n):
            angle=tau*(i/n-.5)
            x,y,z=cx+w*sin(angle),h,cz+d*cos(angle)
            if sculpt:
                x,y,z=sculpt(x,y,z,angle,j)
            verts.append(point(x,y,z)-point(*origin))
            colors.append(tuple((rgb(pigment)/255)**2.2)+(1,))
        if j==0:continue
        for i in range(n):
            a=(j-1)*n+i;b=(j-1)*n+(i+1)%n
            faces.append((a,b,b+n,a+n))
            coords.append([uv(k/n,l) if uv else (k/n,l/(len(profile)-1)) for k,l in [(i,j-1),(i+1,j-1),(i+1,j),(i,j)]])
    faces.extend([tuple(reversed(range(n))),tuple(range(len(verts)-n,len(verts)))])
    for j in (0,len(profile)-1):
        coords.append([(uv(.5,j) if uv else (.5,.5))]*n)
    data=bpy.data.meshes.new(name)
    data.from_pydata(verts,[],faces)
    data.update()
    layer=data.uv_layers.new(name='Illustration')
    for poly,quad in zip(data.polygons,coords):
        poly.use_smooth=True
        for idx,st in zip(poly.loop_indices,quad):
            layer.data[idx].uv=st
    attr=data.color_attributes.new(name='Pigment',type='FLOAT_COLOR',domain='POINT')
    for v,col in zip(attr.data,colors):v.color=col
    o=bpy.data.objects.new(name,data)
    bpy.context.collection.objects.link(o)
    o.location=point(*origin)
    o.data.materials.append(mats[mat])
    sub=o.modifiers.new('Silhouette','SUBSURF')
    sub.levels=sub.render_levels=level
    sub.uv_smooth='PRESERVE_BOUNDARIES'
    objects.append(o)
    return o

white='ffffff'
fur='bd7545'
crown=(0,.885,0)
face=[(.849,.05,.058),(.874,.181,.17),(.918,.276,.24),(.978,.343,.278),(1.046,.37,.294),
      (1.104,.372,.296),(1.167,.351,.298),(1.243,.335,.288),(1.328,.301,.261),
      (1.392,.223,.201),(1.437,.133,.123),(1.454,.054,.052),(1.455,.01,.01)]
def muzzle(x,y,z,t,j):
    # Displace the skin itself. The cheek, nose bridge and lower jaw are
    # continuous surfaces with no intersection at the honey-coloured patch.
    front=max(0,cos(t))
    pad=exp(-((x/.152)**2+((y-1.071)/.121)**2)**1.4)
    bridge=exp(-(x/.072)**2-((y-1.148)/.058)**2)
    socket=exp(-((abs(x)-.137)/.066)**2-((y-1.207)/.059)**2)
    z+=front*(.108*pad+.039*bridge-.016*socket)
    return x,y,z
loft('Head',[(h,w,d,0,0,white) for h,w,d in face],crown,'Portrait',muzzle,
     lambda u,j:(u*.5,.5+(.04+face[j][0]-.885)/1.34),n=48,level=2)

for s,side in [(-1,'L'),(1,'R')]:
    # Turned-back rim and a recessed warm inner ear on one continuous shell.
    rings=[(-.069,.016,fur),(-.051,.092,fur),(-.012,.12,fur),(.038,.113,fur),
           (.068,.088,'d38d55'),(.07,.073,'b16437'),(.041,.062,'925334'),(.032,.046,'f2aa66'),(.029,.008,'ffcc83')]
    def ear(x,y,z,t,j):
        return s*.259+x+s*.25*y,1.396-z,.012+y-s*.24*x
    loft('Ear.'+side,[(d,r,r,0,0,c) for d,r,c in rings],crown,'Felt',ear,n=24)
    def tuft(x,y,z,t,j):
        return x+.69*(y-1.43),y,z
    loft('Lock.'+side,[(1.408,.047,.049,s*.035,.024,fur),(1.448,.047,.036,s*.035,.035,'c27a44'),
        (1.481-s*.011,.024,.021,s*.035,.029,'cd8852'),(1.495-s*.011,.004,.004,s*.035,.02,'dd995b')],crown,'Felt',tuft,n=12)
coat=[(.317,.223,.171),(.324,.307,.234),(.346,.332,.253),(.393,.334,.255),(.406,.321,.248),
      (.423,.338,.26),(.51,.341,.268),(.68,.313,.248),(.796,.278,.219),(.865,.211,.174),(.922,.121,.133),(.948,.09,.094)]
loft('Jacket',[(y,w,d,0,.009,white) for y,w,d in coat],(0,.35,0),'Knit',
     uv=lambda u,j:(u,.012+.976*(coat[j][0]-.317)/.631),n=36)
collar=[(.775,.187,.171,'185641'),(.782,.246,.213,'247358'),(.816,.26,.227,'338961'),
        (.871,.238,.214,'45976a'),(.904,.18,.165,'2f815a'),(.9,.123,.123,'1a6248')]
def fold(x,y,z,t,j):
    v=max(0,cos(t))**6
    return x,y-.088*v+.029*(1-cos(t)),z+.055*v
loft('Shawl',[(h,w,d,0,0,c) for h,w,d,c in collar],(0,.35,0),'Felt',fold,n=40)
loft('Breeches',[(.182,.09,.099,0,-.013,'1e2643'),(.211,.241,.179,0,-.02,'2a3957'),
    (.316,.315,.227,0,-.01,'3d4e6b'),(.401,.281,.209,0,0,'425171'),(.443,.171,.16,0,0,'293552')],(0,0,0),'Twill')
loft('Tail',[(.281,.026,.035,0,-.274,fur),(.311,.077,.081,0,-.258,fur),
    (.375,.075,.069,0,-.254,fur),(.408,.013,.024,0,-.269,'d48e53')],(0,0,0),'Felt',n=16)
for s,side in [(-1,'L'),(1,'R')]:
    leg=[(.002,.066,.122,.043,'864826'),(.008,.102,.136,.045,'9a562f'),(.05,.109,.154,.059,fur),
         (.086,.1,.132,.032,fur),(.143,.104,.104,0,'995630'),(.164,.113,.124,0,'743f22'),
         (.164,.133,.141,0,'415476'),(.188,.134,.141,0,'485e82'),(.195,.126,.136,0,'2d3d5e'),
         (.28,.139,.161,0,'394a68'),(.368,.145,.151,0,'2e3d5a')]
    loft('Leg.'+side,[(h,w,d,s*(.155-.055*h),z,c) for h,w,d,z,c in leg],(0,0,0),'Twill',n=24)
    origin=(s*.31,.751,0)
    sleeve=[(.436,.088,.097,.428,.035),(.444,.103,.11,.428,.034),(.49,.106,.114,.409,.026),
            (.508,.1,.107,.401,.022),(.52,.111,.114,.39,.021),(.627,.113,.113,.349,.013),
            (.74,.103,.114,.282,.003),(.793,.079,.086,.243,0),(.815,.034,.044,.226,0)]
    # Bake the relaxed stance into the editable mesh and its contact shadows.
    def relaxed(x,y,z):
        dx=x-origin[0]+s*(.035+.018*min(1,max(0,(.59-y)/.17)))
        dy=y-origin[1]
        angle=-s*.33
        return origin[0]+dx*cos(angle)-dy*sin(angle),origin[1]+dy*cos(angle)+dx*sin(angle),z
    def sleeveShape(x,y,z,t,j):
        # Bring the shoulder out over the rib cage and curve the forearm forward.
        elbow=max(0,.61-y)
        return relaxed(x+s*.014*min(1,(y-.436)/.24),y+s*(x-s*sleeve[j][3])*.4,z+.48*elbow)
    loft('Sleeve.'+side,[(h,w,d,s*x,z,white) for h,w,d,x,z in sleeve],origin,'Sleeves',sleeveShape,
        lambda u,j:(u,.015+.97*(sleeve[j][0]-.436)/.379),n=24)
    paw=[(.301,.023,.032,.462),(.322,.061,.06,.465),(.367,.085,.079,.454),(.411,.082,.08,.439),(.479,.077,.075,.418),(.494,.041,.045,.411)]
    def thumb(x,y,z,t,j):
        pad=exp(-((t+s*.89)/.51)**2-((y-.375)/.048)**2)
        return relaxed(x-s*.045*pad,y-.015*pad,z+.041*pad+.48*(.61-y))
    loft('Paw.'+side,[(h,w,d,s*x,.047,fur) for h,w,d,x in paw],origin,'Felt',thumb,n=24)

# One pair of curved wire frames. Clear openings keep the painted eyes legible.
def spectacles():
    wire=bpy.data.curves.new('Spectacles','CURVE')
    wire.dimensions='3D'
    wire.bevel_depth=.007
    wire.bevel_resolution=1
    wire.use_fill_caps=True
    def stroke(points,loop=False):
        spline=wire.splines.new('POLY')
        spline.points.add(len(points)-1)
        for v,xyz in zip(spline.points,points):
            v.co=(*(point(*xyz)-point(*crown)),1)
        spline.use_cyclic_u=loop
    for side in (-1,1):
        rim=[]
        for i in range(48):
            t=tau*i/48
            x=.148+.076*cos(t)
            rim.append((side*x,1.193+.076*sin(t),.37-.52*x-.027*sin(t)))
        stroke(rim,True)
        stroke([(side*(.224+.12*sin(t*pi/2)+.028*sin(pi*t)-.055*t**6),1.193+.117*t**3,.254-.29*t) for t in (i/20 for i in range(21))])
    stroke([(.072*t,1.193+.016*(1-t*t),.333+.021*(1-t*t)) for t in (i/10 for i in range(-10,11))])
    obj=bpy.data.objects.new('Spectacles',wire)
    bpy.context.collection.objects.link(obj)
    obj.location=point(*crown)
    bpy.context.view_layer.objects.active=obj
    obj.select_set(True)
    bpy.ops.object.convert(target='MESH')
    obj.select_set(False)
    obj.data.materials.append(mats['Felt'])
    attr=obj.data.color_attributes.new(name='Pigment',type='FLOAT_COLOR',domain='POINT')
    for v in attr.data:v.color=tuple((rgb('532e20')/255)**2.2)+(1,)
    for f in obj.data.polygons:f.use_smooth=True
    obj.data.uv_layers.new(name='Illustration')
    objects.append(obj)
spectacles()

# Bake short-range ambient occlusion into the subdivision cages.
graph=bpy.context.evaluated_depsgraph_get()
verts=[];polys=[];surfaces=[]
for o in objects:
    mesh=o.evaluated_get(graph).data
    points=[o.matrix_world@v.co for v in mesh.vertices]
    faces=[tuple(f.vertices) for f in mesh.polygons]
    surfaces.append(BVHTree.FromPolygons(points,faces))
    polys.extend([tuple(i+len(verts) for i in f) for f in faces])
    verts.extend(points)
scene=BVHTree.FromPolygons(verts,polys)
samples=40
for o,surface in zip(objects,surfaces):
    o.data.color_attributes.active_color_index=0
    for v,p in zip(o.data.vertices,o.data.color_attributes['Pigment'].data):
        pos,n,_,_=surface.find_nearest(o.matrix_world@v.co)
        a=n.orthogonal().normalized()
        b=n.cross(a)
        shadow=0
        for i in range(samples):
            t=i*2.399963
            u=(i+.5)/samples
            ray=n*sqrt(1-u)+(a*cos(t)+b*sin(t))*sqrt(u)
            d=scene.ray_cast(pos+n*.002,ray,.155)[3]
            if d is not None:shadow+=(1-d/.155)**2
        strength=.76
        if o.name=='Jacket' and pos.y<-.12 and pos.z>.709:
            strength=.18
        p.color=tuple(c*(1-strength*shadow/samples) for c in p.color[:3])+(1,)
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            space=area.spaces.active
            space.overlay.show_overlays=False
            space.shading.type='MATERIAL'
            space.region_3d.view_location=(0,0,.76)
            space.region_3d.view_distance=2.8
            space.region_3d.view_rotation=Vector((.22,1,-.12)).to_track_quat('-Z','Y')
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Mayor.blend'),compress=True,relative_remap=False)
# glTF automatically multiplies baseColorTexture by COLOR_0.
for m in mats.values():
    tree=m.node_tree
    base=tree.nodes.get('Principled BSDF').inputs['Base Color']
    tree.links.remove(base.links[0])
    base.default_value=(1,1,1,1)
    for node in tree.nodes:
        if node.type=='TEX_IMAGE':tree.links.new(node.outputs['Color'],base)
bpy.ops.export_scene.gltf(filepath=str(root/'assets/isle/mayor.glb'),export_format='GLB',
    export_apply=True,export_yup=True,export_vertex_color='ACTIVE',export_materials='EXPORT')
