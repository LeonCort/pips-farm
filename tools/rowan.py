"""Build the Rowan cottage. Run Blender -b --factory-startup --python-exit-code 1 --python tools/rowan.py.
Positions use the Island convention (+Y up, +Z toward the street) until export.
"""
import bpy
import bmesh
import math
import random
from math import sin, cos, pi
from pathlib import Path
from mathutils import Vector

if not bpy.app.background:
    raise RuntimeError("Run in a separate background process")
bpy.ops.wm.read_factory_settings(use_empty=True)
root = Path(__file__).resolve().parents[1]
(root / 'build').mkdir(exist_ok=True)
(root / 'assets/isle').mkdir(parents=True, exist_ok=True)
coats = 'wood boards shingle brass leaf petal glass stone clay metal snow moss cloth'.split()
oak, dark, honey = '8e4727', '562e24', 'd78139'
cream, pale, jade, blue = 'ffdda2', 'ffebb6', '21847e', '175450'
snow = 'edf8ff'
hinge = (-.492, 1.375, 1.66)
turn = depth = 0


def piece(points, faces, color, coat='wood'):
    c, s = cos(turn), sin(turn)
    for x,y,z in points:
        z += depth
        vertices.append((x*c+z*s, x*s-z*c, y))
    start = len(vertices)-len(points)
    polygons.extend(tuple(start+i for i in f) for f in faces)
    colors.extend([tuple(v/255 for v in bytes.fromhex(color))+(1,)]*len(points))
    finishes.extend([coats.index(coat)]*len(points))


def solid(front, back, color, coat='wood'):
    n = len(front)
    sides = [(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
    piece(front+back, [tuple(range(n)),tuple(reversed(range(n,2*n)))]+sides, color, coat)


def relief(outline, z, d, color, coat='wood'):
    solid([(x,y,z+d/2) for x,y in outline],[(x,y,z-d/2) for x,y in outline],color,coat)


def plank(x,y,z,w,h,d,color,coat='wood',r=0):
    a,b=w/2,h/2
    pts=[(-a,-b),(a,-b),(a,b),(-a,b)]
    if r and not far:
        r=min(r,a*.9,b*.9)
        pts=[(-a+r,-b),(a-r,-b),(a,-b+r),(a,b-r),(a-r,b),(-a+r,b),(-a,b-r),(-a,-b+r)]
    relief([(x+u,y+v) for u,v in pts],z,d,color,coat)


def bar(x,y,u,v,z,w,d,color):
    L=math.hypot(u-x,v-y)
    a,b=(v-y)*w/(2*L),(x-u)*w/(2*L)
    relief([(x+a,y+b),(u+a,v+b),(u-a,v-b),(x-a,y-b)],z,d,color)


def disk(x,y,z,r,d,col,k='wood',n=16):
    if far: n=max(6,n//2)
    relief([(x+r*cos(i*2*pi/n),y+r*sin(i*2*pi/n)) for i in range(n)],z,d,col,k)


def bud(x,y,z,w,h,color,k='leaf'):
    n=4 if far else 6
    ring=[(x+w*sin(i*2*pi/n),y+.025*cos(i*pi),z+w*.8*cos(i*2*pi/n)) for i in range(n)]
    piece(ring+[(x,y+h,z),(x,y-h,z)],[(i,(i+1)%n,j) for i in range(n) for j in (n,n+1)],color,k)


def arch(x,y,r,bottom,z,d,color,k='wood'):
    n=6 if far else 12
    pts=[(x-r,bottom),(x+r,bottom)]
    pts.extend((x+r*cos(pi*i/n),y+r*sin(pi*i/n)) for i in range(n+1))
    relief(pts,z,d,color,k)


def window(x,side):
    y=1.69
    if part=='panes':
        arch(x,y,.392,1.05,.139,.035,'75bcc5','glass')
        return
    arch(x,y,.515,.94,.045,.15,dark)
    arch(x,y,.462,1,.088,.102,honey)
    # Leave an opening for the recessed glass.
    for sign in (-1,1):
        u=x+sign*.555
        plank(u,1.48,.13,.155,.98,.14,jade,'boards',.04)
        for t in (-1,1):
            plank(u,1.48+t*.31,.213,.164,.063,.045,blue)
        if not far:
            plank(x+sign*.305,1.49,.158,.095,.73,.027,'f5ba66','cloth')
    plank(x,1.54,.18,.049,1.02,.06,pale)
    plank(x,1.65,.18,.81,.053,.06,pale)
    plank(x,1.06,.165,1.08,.105,.28,oak)
    plank(x,.89,.257,1.07,.23,.36,'a84327','clay',.065)
    plank(x,.995,.258,1.15,.082,.405,'eb8541','clay')
    for i in range(7):
        a=x-.49+i*.163
        b=1.058+.054*sin(i*1.9)
        bud(a,b,.362,.154,.106,('3a7644','689333','387552')[i%3])
        if i%2 or not far:
            bud(a,b+.084,.465,.083,.086,('ff6463','ffbf24','fff1c1')[i%3],'petal')
            if not far: disk(a,b+.084,.531,.031,.023,'ffcd30','petal',6)
    if side:
        for sign in (-1,1):
            for i in range(3):
                plank(x+sign*(.738+i*.122),1.53,.1,.118,1.14,.135,jade,'boards',.05)
            for t in (-1,1):
                plank(x+sign*.86,1.53+t*.39,.18,.4,.07,.07,blue)


def facade(index):
    side=index%2
    w=1.6 if side else 2
    if part!='panes':
        # The front door opens into a real recess.
        if index:
            plank(0,1.51,-.115,2*w,2.14,.192,cream,'clay')
        else:
            for s in (-1,1): plank(s*1.256,1.51,-.115,1.488,2.14,.192,cream,'clay')
            plank(0,2.43,-.116,1.05,.28,.19,cream,'clay')
        for s in (-1,1):
            plank(s*(w-.065),1.51,0,.183,2.15,.19,oak)
            bar(s*(w-.05),1.94,s*(w-.67),2.57,.05,.13,.125,oak)
        plank(0,2.535,0,2*w+.2,.19,.228,dark)
        plank(0,2.61,.045,2*w+.22,.062,.23,honey)
        plank(0,.485,-.015,2*w+.18,.115,.26,oak)
        n=6 if side else 8
        for j in range(n):
            x=-w+(j+.5)*2*w/n
            plank(x,.122,-.04,2*w/n-.009,.676,.366,('997f6b','b49579','827470','a49485')[j%4],'stone',.064)
            if j%3!=1 and not far: bud(x,.08,.134,.21,.091,'779139','moss')
    if side:
        window(0,True)
        return
    for s in (-1,1): window(s*1.255,False)
    if part=='panes':
        disk(0,3.396,.157,.381,.043,'74b8be','glass',24)
        return
    relief([(-2,2.57),(2,2.57),(2,2.77),(0,4.59),(-2,2.77)],-.086,.15,cream,'clay')
    for s in (-1,1):
        bar(s*.61,2.65,s*.61,3.96,.03,.127,.144,oak)
        bar(s*.61,2.65,s*1.48,3.16,.03,.112,.14,oak)
        bar(s*.61,3.56,s*.12,4.26,.04,.113,.13,oak)
    disk(0,3.396,.061,.531,.176,dark,'wood',24)
    disk(0,3.396,.139,.47,.066,honey,'wood',24)
    for s in (-1,1): bar(-.278,3.396+s*.278,.278,3.396-s*.278,.2,.05,.055,pale)
    disk(0,3.396,.24,.086,.055,'ffc343','brass',10)
    plank(0,2.85,.158,1.08,.098,.34,oak)
    if index: return
    for s in (-1,1):
        plank(s*.547,1.384,.078,.115,1.92,.201,dark)
        bar(s*.535,2.27,s*.732,2.552,.236,.09,.38,honey)
    for j in range(3):
        plank(0,.372-j*.15,.327+j*.348,1.33+.18*j,.175,.42,'b99f84','stone',.056)
    # Little copper porch with an upturned lip.
    for s in (-1,1):
        bar(0,2.79,s*.82,2.458,.406,.133,.955,blue)
        bar(0,2.79,s*.82,2.458,.914,.099,.098,honey)
    disk(0,2.794,.994,.104,.115,'ffc85d','brass',10)


def door():
    for i in range(7):
        plank(.071+.14*i,0,0,.138,1.786,.107,('19776e','248f7c','218478')[i%3],'boards',.026)
    for s in (-1,1):
        plank(.49,s*.688,.063,.956,.097,.056,blue)
        plank(.17,s*.688,.105,.313,.068,.046,'4d3936','metal')
        plank(.021,s*.688,.096,.073,.207,.086,'523a30','metal')
    disk(.49,.298,.061,.23,.059,'f4af45','brass')
    disk(.49,.298,.105,.169,.04,'327083','glass')
    for s in (-1,1): bar(.38,.298+s*.108,.6,.298-s*.108,.145,.028,.03,pale)
    disk(.84,-.093,.091,.092,.097,'ffc244','brass',10)
    if not far:
        for s in (-1,1): disk(.287,s*.688,.14,.026,.014,'f6bd5d','brass',8)


def height(x):
    return 4.586-1.144*x+.12*x*x


def roof(height=height,carve=None):
    global turn,depth
    frost=part=='cap'
    for s in (-1,1):
        for i in range(6):
            a,b=i*.43,i*.43+.43
            if frost:
                bar(s*a,height(a)+.371,s*b,height(b)+.371,0,.18,4.55,snow)
                continue
            bar(s*a,height(a),s*b,height(b),0,.153,4.39,dark)
            for z in (-2.223,2.223):
                bar(s*a,height(a)+.064,s*b,height(b)+.064,z,.26,.174,oak)
                bar(s*a,height(a)+.133,s*b,height(b)+.133,z*1.044,.074,.061,honey)
        if frost: continue
        plank(s*2.503,height(2.5)-.085,0,.177,.17,4.517,dark)
        for z in (-1.71,-.86,0,.86,1.71):
            bar(s*1.968,2.338,s*2.48,2.59,z,.129,.15,oak)
        # Overlapping fish-scale courses, narrower alternating half tiles at the verges.
        for i in range(8):
            for j in range(11):
                left=max(0,j-(i%2)*.5)
                right=min(10,j+1-(i%2)*.5)
                if left==right: continue
                z=(left+right-10)*.222
                w=(right-left)*.222-.004
                a=i*.319-.056
                b=a+.426
                def point(x,v,dy=0):
                    return (s*x,height(x)+.182+.26*(x-a)+.018*(z+v)**2+dy,z+v)
                pts=[point(a,-w),point(a,w),point(b-.065,w)]
                if not far: pts.extend([point(b-.009,.63*w),point(b,0),point(b-.009,-.63*w)])
                else: pts.append(point(b,0))
                pts.append(point(b-.065,-w))
                tint=random.choice(['bb512a','dc682f','d05a27','ed7f36','d97430','dd622c'])
                # Each course lifts .26 * .319 m above the one below it.
                # Extend past that step even at the curved ends of the tiles.
                bottom=[(x,y-.103,t) for x,y,t in pts]
                if carve and not far:
                    carve(pts,tint,s,i,j)
                elif far and i<7 and left>0 and right<10:
                    # Keep both exposed lip faces. Omit only the concealed
                    # underside, back and sides. Mirror winding on the left.
                    faces=[(0,1,2,3,4),(3,2,5,6),(4,3,6,7)]
                    if s<0: faces=[f[::-1] for f in faces]
                    piece(pts+bottom[2:],faces,tint,'shingle')
                else:
                    solid(pts,bottom,tint,'shingle')
    if frost:
        plank(1.34,4.998,-.81,.813,.16,.805,snow,'snow',.067)
        for s in (-1,1):
            bar(0,2.884,s*.83,2.558,.452,.114,.969,snow)
        return
    for i in range(-5,6):
        z=i*.415
        disk(0,height(0)+.23+.018*z*z,z,.177,.425,'ae4b29','clay',10)
    for z in (-2.31,2.31):
        disk(0,height(0)+.321,z,.117,.146,'ffc95b','brass',10)
    plank(1.34,4.111,-.81,.575,1.45,.579,'ad573b','clay')
    for j in range(5):
        plank(1.34,4+j*.181,-.81,.61,.163,.611,('bc5a41','c06948')[j%2],'clay',.032)
    plank(1.34,4.832,-.81,.775,.188,.77,dark,'stone',.052)
    plank(1.34,4.932,-.81,.472,.022,.469,'312227','stone')


def emit(name,design):
    global vertices,polygons,colors,finishes,turn,depth,part,far
    vertices,polygons,colors,finishes=[],[],[],[]
    random.seed(117)
    part=name
    far=part=='distant'
    turn=depth=0
    if part in ('fixed','distant','panes'):
        for i in range(4):
            turn,depth=i*pi/2,1.6 if i%2==0 else 2
            design.facade(i)
        turn=depth=0
    if part in ('fixed','distant','cap'): design.roof()
    if name in getattr(design,'extras',()): getattr(design,name)()
    if part in ('leaf','distant'):
        n=len(vertices)
        design.door()
        if far:
            x,y,z=hinge
            vertices[n:]=[(u+x,v-z,w+y) for u,v,w in vertices[n:]]
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(vertices,[],polygons)
    mesh.update()
    bm=bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm,faces=[f for f in bm.faces if all(len(e.link_faces)==2 for e in f.edges)])
    bm.to_mesh(mesh)
    bm.free()
    col=mesh.color_attributes.new('Color','FLOAT_COLOR','POINT')
    for c,v in zip(col.data,colors): c.color=v
    coat=mesh.attributes.new('_COAT','FLOAT','POINT')
    coat.data.foreach_set('value',finishes if part!='cap' else [coats.index('snow')]*len(vertices))
    obj=bpy.data.objects.new(name,mesh)
    bpy.context.scene.collection.objects.link(obj)
    if name=='leaf': obj.location=(hinge[0],-hinge[2],hinge[1])
    obj['finishes']=','.join(coats)
    mesh.calc_loop_triangles()
    print(name,len(mesh.loop_triangles),'triangles')
    return obj


def export(design, title, bake=None):
    objects={k:emit(k,design) for k in ('fixed','panes','leaf','distant','cap')+getattr(design,'extras',())}
    if bake:
        bake(objects)
    target=root/'assets/isle'/(title.lower()+'.glb')
    bpy.ops.export_scene.gltf(filepath=str(target),export_format='GLB',export_yup=True,export_extras=True,
                              export_attributes=True,export_vertex_color='ACTIVE',
                              export_active_vertex_color_when_no_material=True)
    for k in ('distant','cap'):
        objects[k].hide_set(True)
        objects[k].hide_render=True
    for area in bpy.context.screen.areas:
        if area.type=='VIEW_3D':
            space=area.spaces.active
            space.shading.color_type='VERTEX'
            space.overlay.show_overlays=False
            space.region_3d.view_location=(0,0,2.4)
            space.region_3d.view_distance=10
            space.region_3d.view_rotation=Vector((-.5,1,-.38)).to_track_quat('-Z','Y')
    bpy.ops.wm.save_as_mainfile(filepath=str(root/'build'/(title+'.blend')),compress=True)
    print(target.stat().st_size,'bytes')


if __name__ == '__main__':
    import sys
    export(sys.modules[__name__], 'Rowan')
