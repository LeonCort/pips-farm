"""Rig a camp character before saving its editable Blender file and GLB.
The rest axes are parallel so the local axes match the game after Y-up export.
Pose tables use degrees, +Y up, +Z forward. One loop ends on its first key.
"""
import bpy
from math import radians
from mathutils import Vector, Euler, Quaternion

def rig(name,objects):
    pip,mayor,rabbit,duck=[name==k for k in ('Pip','Mayor','Rabbit','Duck')]
    meshes={o.name:o for o in objects}
    bpy.ops.object.armature_add(enter_editmode=True)
    obj=bpy.context.object
    obj.name=name+'Rig'
    obj.show_in_front=True
    obj.data.display_type='STICK'
    bones=obj.data.edit_bones
    bones.remove(bones[0])
    def bone(key,parent,pos):
        b=bones.new(key)
        b.head=pos
        b.tail=b.head+Vector((0,.06,0))
        if parent:b.parent=bones[parent]
    hip=.64*.74 if pip else meshes['Jacket'].location.z
    neck=meshes['Face' if pip else 'Head' if mayor else name+'Face'].location
    bone('Hips',None,(0,0,hip))
    bone('Spine','Hips',(0,0,hip))
    bone('Skull','Spine',neck)
    if duck:bone('Beak','Skull',meshes['Jaw'].location)
    if pip:bone('Scarf','Spine',meshes['ScarfEnd'].location)
    segments={}
    for s,k in [(-1,'.L'),(1,'.R')]:
        shoulder=Vector((s*.211,0,1.042*.74)) if pip else meshes[('Wing' if duck else 'Paw')+k].location
        elbow=shoulder+Vector((s*(0 if pip else .064),0,-(.192*.74 if pip else .18 if mayor else .135)))
        hand=meshes['Hand'+k].location if pip else elbow+Vector((s*.043,-.043,-(.144 if mayor else .091)))
        thigh=Vector((s*.144,0,.29)) if mayor else meshes[('Leg' if pip else 'Foot')+k].location
        ankle=Vector((thigh.x,0,.126*.74 if pip else .052))
        knee=thigh.lerp(ankle,.5)
        segments[k]=shoulder,elbow,hand,thigh,knee,ankle
        for keys,parent,points in [('Arm Forearm Wrist','Spine',(shoulder,elbow,hand)),('Thigh Shin Ankle','Hips',(thigh,knee,ankle))]:
            for key,point in zip(keys.split(),points):
                bone(key+k,parent,point)
                parent=key+k
        if rabbit:bone('Lop'+k,'Skull',meshes['Ear'+k].location)
    bpy.ops.object.mode_set(mode='OBJECT')
    def ramp(x):
        x=max(0,min(1,x))
        return x*x*(3-2*x)
    # Display each joint along its actual limb in Pose Mode. These unlinked
    # wire controls stay in the .blend and never become game geometry.
    for b in obj.pose.bones:
        child=next((c for c in b.children if c.name!='Scarf' and
                    (b.name!='Spine' or c.name=='Skull')),None)
        tip=child.head-b.head if child else Vector((0,0,0))
        if b.name=='Skull':tip=Vector((0,0,.33))
        if b.name.startswith('Lop'):tip=Vector((.075 if b.name.endswith('.R') else -.075,0,.38))
        if b.name.startswith('Ankle'):tip=Vector((0,-.12,-.036))
        if tip.length<.01:tip=Vector((0,-.075,0))
        a=tip.orthogonal().normalized()*.022
        c=tip.cross(a).normalized()*.022
        shape=bpy.data.meshes.new(b.name+' control')
        shape.from_pydata([Vector((0,0,0)),tip]+[tip*.26+r for r in (a,c,-a,-c)],
                           [(i,j) for i in [0,1] for j in range(2,6)],[])
        b.custom_shape=bpy.data.objects.new(shape.name,shape)
        b.use_custom_shape_bone_size=False
    for o in objects:
        key=o.name
        target='Skull'
        if key in ['Jeans','Breeches','Tail']:target='Hips'
        if key in ['Wrap','Shawl','Rosette','Collar','Lace','Bib','Neck','Belly','Knot'] or key.startswith('Tie.'):target='Spine'
        if key.startswith(('Scarf','Tassel')):target='Scarf'
        if key=='Daisy':target='Wrist.R'
        if rabbit and key.startswith('Ear.'):target='Lop'+key[-2:]
        if key in ['Jaw','Smile']:target='Beak'
        def assign(i,joint,w):
            if w<=0:return
            g=o.vertex_groups.get(joint) or o.vertex_groups.new(name=joint)
            g.add([i],w,'REPLACE')
        for v in o.data.vertices:
            p=o.matrix_world@v.co
            k=('.L' if p.x<0 else '.R') if key=='Jacket' else key[-2:]
            i=v.index
            if key=='Jacket' or key.startswith(('Paw.','Hand.','Wing.')):
                a,e,h=segments[k][:3]
                flex=o.data.attributes['_sleeve'].data[i].value if key=='Jacket' else 1
                bend=ramp(.5+(e.z-p.z)/.086)
                wrist=1 if pip and key.startswith('Hand.') else 0 if pip else ramp(.5+(h.z-p.z)/.065)
                if rabbit and key.startswith('Paw.'):
                    wrist=ramp((.15-abs(p.x))/.075)
                    bend=max(bend,wrist)
                assign(i,'Spine',1-flex)
                assign(i,'Arm'+k,flex*(1-bend))
                assign(i,'Forearm'+k,flex*(bend-wrist))
                assign(i,'Wrist'+k,flex*wrist)
            elif key.startswith(('Foot.','Leg.')):
                thigh,knee,ankle=segments[k][3:]
                b=ramp(.5+(knee.z-p.z)/(.09 if pip else .051))
                c=ramp(.78+(ankle.z-p.z)/(.05 if pip else .03))
                assign(i,'Thigh'+k,1-b)
                assign(i,'Shin'+k,b-c)
                assign(i,'Ankle'+k,c)
            else:assign(i,target,1)
        o.parent=obj
        o.modifiers.new('Pose','ARMATURE').object=obj
    actions(obj,name)
    return obj

def actions(obj,name):
    scene=bpy.context.scene
    scene.render.fps=30
    obj.animation_data_create()
    def clip(title,length,tracks):
        action=bpy.data.actions.new(title)
        action.use_fake_user=True
        obj.animation_data.action=action
        for b in obj.pose.bones:
            b.rotation_quaternion=(1,0,0,0)
            b.location=(0,0,0)
            if b.name not in tracks:b.keyframe_insert("rotation_quaternion",frame=0,group=b.name)
        for key,keys in tracks.items():
            b=obj.pose.bones[key]
            for f,pose in keys:
                if key=='Hips':
                    x,y,z=pose
                    b.location=(x,-z,y)
                    b.keyframe_insert('location',frame=f,group=key)
                else:
                    q=Euler(tuple(map(radians,pose)),'XYZ').to_quaternion()
                    b.rotation_quaternion=Quaternion((q.w,q.x,-q.z,q.y))
                    b.keyframe_insert('rotation_quaternion',frame=f,group=key)
        action.use_frame_range=True
        action.frame_start=0
        action.frame_end=length
        obj.animation_data.action=None
    def loop(*poses):
        return list(poses)+[(duration,poses[0][1])]
    duck=name=='Duck'
    bunny=name=='Rabbit'
    bear=name=='Mayor'
    duration={'Pip':100,'Rabbit':86,'Duck':78,'Mayor':124}[name]
    d=duration
    idle={
      'Spine':loop((0,(1,0,-1)),(d*.32,(-1,3,1.6)),(d*.54,(0,3,1.4)),(d*.88,(2,-2,-1.3))),
      'Skull':loop((0,(-3,0,1)),(d*.25,(-5,5,3)),(d*.48,(-4,6,2)),(d*.61,(0,-6,-3)),(d*.79,(-1,-6,-2))),
      'Arm.L':loop((0,(-3,0,0)),(d*.44,(-7,0,-3)),(d*.86,(-2,0,1))),
      'Arm.R':loop((0,(-4,0,0)),(d*.38,(-2,0,2)),(d*.75,(-6,0,1)))}
    if bunny:
        for side in ('L','R'):
            idle['Arm.'+side]=loop((0,(-2,0,0)),(d*.5,(-5,0,0)))
        idle['Lop.L']=loop((0,(0,0,0)),(41,(0,0,1)),(45,(7,0,13)),(49,(-3,0,-4)),(56,(0,0,0)))
    clip('Idle',d,idle)
    duration=38 if bear else 27 if duck else 32
    d=duration
    talk={
      'Skull':loop((0,(-2,0,0)),(5,(-8,-3,3)),(9,(5,2,-2)),(14,(-2,1,-1)),(d-6,(1,0,1))),
      'Spine':loop((0,(1,0,0)),(5,(-2,4,2)),(11,(4,-5,-3)),(d-5,(2,-2,-1))),
      'Arm.L':loop((0,(-5,0,0)),(4,(3,0,2)),(10,(-37,0,-41 if duck else -14)),(15,(-31,0,-23 if duck else -10)),(d-3,(-9,0,-4))),
      'Forearm.L':loop((0,(0,0,0)),(6,(-8,0,0)),(12,(-26,0,0)),(d-5,(-13,0,0)))}
    clip('Talk',d,talk)
    if not bear:
        for running in ([False,True] if name=='Pip' else [False]):
            duration=16 if running else 24
            d=duration
            tracks={}
            height=.049 if running else .03 if bunny else .014
            roll=6 if duck else 2
            tracks['Hips']=loop((0,(0,0,0)),(d/8,(0,-.013,0)),(3*d/8,(0,height,0)),(d/2,(0,0,0)),(5*d/8,(0,-.013,0)),(7*d/8,(0,height,0)))
            tracks['Spine']=loop((0,(0,5,0)),(d/4,(2,0,roll)),(d/2,(0,-5,0)),(3*d/4,(2,0,-roll)))
            tracks['Skull']=loop(*[(i*d/8,(v,0,0)) for i,v in enumerate([-3,1,3,-4,-3,1,3,-4])])
            def pair(values,side):
                offset=0 if side==1 else 4
                return loop(*[(i*d/8,(values[(i+offset)%8],0,0)) for i in range(8)])
            for s,k in [(1,'.R'),(-1,'.L')]:
                tracks['Thigh'+k]=pair([-44,-28,-5,27,42,16,-25,-54] if running else [-24,-15,0,16,24,7,-20,-33],s)
                tracks['Shin'+k]=pair([8,31,42,35,52,94,77,34] if running else [5,14,9,4,11,39,47,19],s)
                tracks['Ankle'+k]=pair([30,-3,-37,-43,-51,-53,-31,10] if running else [17,1,-9,-18,-22,-19,-32,7],s)
                tracks['Arm'+k]=pair([62,73,71,66,59,53,52,55] if running else [19,22,10,-8,-21,-23,-14,5],s)
                tracks['Forearm'+k]=pair([-12,-8,-7,-9,-13,-17,-19,-16] if running else [-6,-5,-9,-12,-15,-17,-14,-8],s)
                if bunny:tracks['Lop'+k]=pair([3,-6,-9,-1,5,-4,-7,0],s)
            if bunny or duck:
                # The short legs need a low stance and early toe-off. Keep
                # the supporting foot level through the passing pose.
                bob=.012 if bunny else .005
                tracks['Hips']=loop(*[(i*d/8,(0,y,0)) for i,y in enumerate(
                    [-.012,-.003,0,bob,-.012,-.003,0,bob])])
                for s,k in [(1,'.R'),(-1,'.L')]:
                    tracks['Ankle'+k]=pair([19,1,-9,-18,-22,-19,-32,7],s)
                    if bunny:
                        # Keep the stem between both paws through the walk cycle.
                        tracks['Arm'+k]=pair([-3,-4,-5,-4,-3,-4,-5,-4],s)
                        tracks['Forearm'+k]=pair([0]*8,s)
                    if duck:
                        tracks['Arm'+k]=pair([9,13,6,-6,-12,-14,-8,3],s)
                        tracks['Forearm'+k]=pair([-3,-4,-6,-8,-10,-9,-6,-4],s)
            clip('Run' if running else 'Walk',d,tracks)
    obj.animation_data.action=bpy.data.actions['Idle']
    scene.frame_start=0
    scene.frame_end=int(obj.animation_data.action.frame_end)
    scene.frame_set(0)
