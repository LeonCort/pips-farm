"""Blender mesh, texture, seam and occlusion utilities for the island cast."""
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

def iris(c,x,y,w,h,ink='49251f',human=False):
    # Painted lid, shaded sclera, one catchlight and a softer brown iris for Pip.
    # All expressions use the same local coordinates on the curved face atlas.
    c.oval(x,y-.004,w+.005,h+.005,ink,.095)
    c.oval(x,y,w,h,'fff9ec',.085)
    c.shade(-28*fade((y/h-.44)*2)*fade((1-(x/w)**2-(y/h)**2)*12))
    u=(x+.1*w)/w
    v=y/h
    r=(u/.82)**2+(v/.945)**2
    c.over(fade((1-r)*12),'42231f')
    c.over(fade((.82-r)*10)*fade((.86-v)*.85),'7a5442' if human else '78432d')
    c.oval(u,v-.035,.43 if human else .61,.58 if human else .76,'30211f',.16)
    c.oval(u+.25,v-.38,.185,.165,'fffcef',.22)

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

mats={}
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
    return surface_mesh(name,origin,mat,verts,faces,coords,colors,level)

def surface_mesh(name,origin,mat,verts,faces,coords,colors,level):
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

def garment(body,sleeves,origin,depth,uv_height,tailor=None):
    # Open a six-by-four quad window in either side. Each cuff grows
    # directly from its twenty boundary vertices, with no hidden caps.
    verts=[];faces=[];coords=[];weights=[]
    n=36
    def add(x,y,z,weight):
        verts.append(point(x,y,z)-point(*origin))
        weights.append(weight)
        return len(verts)-1
    grid={}
    for j,(y,w,d) in enumerate(body):
        for i in range(n):
            if 8<j<12 and min(abs(i-9),abs(i-27))<3:continue
            t=tau*(i/n-.5)
            p=(w*sin(t),y,d*cos(t)+depth(y))
            grid[i,j]=add(*(tailor(*p,t) if tailor else p),0)
            if j and not(8<j<=12 and (6<=i<12 or 24<=i<30)):
                faces.append(tuple((k%n,h) for k,h in [(i,j-1),(i+1,j-1),(i+1,j),(i,j)]))
                coords.append([(k/n,.506+.488*uv_height(body[h][0])) for k,h in [(i,j-1),(i+1,j-1),(i+1,j),(i,j)]])
    faces=[tuple(grid[k] for k in f) for f in faces]
    for j,order in [(0,reversed(range(n))),(len(body)-1,range(n))]:
        faces.append(tuple(grid[i,j] for i in order))
        coords.append([(.5,.52 if not j else .98)]*n)
    for side,center in [(-1,9),(1,27)]:
        path=[(i,8) for i in range(3)]+[(3,j) for j in range(8,12)]+[(i,12) for i in range(3,-3,-1)]+[(-3,j) for j in range(12,8,-1)]+[(i,8) for i in range(-3,0)]
        last=[grid[center-side*i,j] for i,j in path]
        # Roll down the deltoid, bow around the elbow and turn the cuff
        # forward. The cross sections tilt with the changing arm direction.
        lastV=.49
        for x,y,z,w,d,rise,tilt,v,blend in sleeves:
            ring=[]
            for i in range(20):
                a=tau*i/20
                ring.append(add(side*(x-w*cos(a)),y-rise*cos(a)+tilt*sin(a),z+d*sin(a),blend))
            for i in range(20):
                k=(i+1)%20
                f=(ring[i],ring[k],last[k],last[i])
                uv=[(.5*u/20,h) for u,h in [(i,v),(i+1,v),(i+1,lastV),(i,lastV)]]
                faces.append(f if side>0 else f[::-1])
                coords.append(uv if side>0 else uv[::-1])
            last,lastV=ring,v
        faces.append(tuple(last[::-1] if side>0 else last))
        coords.append([(.25,.01)]*20)
    # A closed orientable cage, including the two underarms.
    edges=[(a,b) for f in faces for a,b in zip(f,f[1:]+f[:1])]
    unique=set(edges)
    assert len(unique)==len(edges) and all((b,a) in unique for a,b in edges)
    jacket=surface_mesh('Jacket',origin,'Knit',verts,faces,coords,[(1,1,1,1)]*len(verts),1)
    flex=jacket.data.attributes.new('_sleeve','FLOAT','POINT')
    for item,value in zip(flex.data,weights):item.value=value

def export(name):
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
            # Leave some sky fill on the duck under the wide straw brim.
            strength=.34 if name=='Duck' and o.name in ('DuckFace','Neck','Bib') else .76
            if name=='Mayor' and o.name=='Jacket' and pos.y<-.12 and pos.z>.709:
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
    from camp_rig import rig
    rig(name,objects)
    bpy.ops.wm.save_as_mainfile(filepath=str(out/(name+'.blend')),compress=True,relative_remap=False)
    # glTF automatically multiplies baseColorTexture by COLOR_0.
    for m in mats.values():
        tree=m.node_tree
        base=tree.nodes.get('Principled BSDF').inputs['Base Color']
        tree.links.remove(base.links[0])
        base.default_value=(1,1,1,1)
        for node in tree.nodes:
            if node.type=='TEX_IMAGE':tree.links.new(node.outputs['Color'],base)
    bpy.ops.export_scene.gltf(filepath=str(root/'assets/isle'/(name.lower()+'.glb')),export_format='GLB',
        export_animation_mode="ACTIONS",export_attributes=False,export_apply=True,export_yup=True,export_vertex_color='ACTIVE',export_materials='EXPORT')
