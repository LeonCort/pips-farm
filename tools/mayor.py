"""Blender -b --factory-startup --python-exit-code 1 --python tools/mayor.py

A single character study. Metres, facing -Y in Blender (+Z in glTF).
The editable subdivision cages and packed illustrations live in build/Mayor.blend.
"""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from character_mesh import Canvas, fade, png, material, mats, loft, garment, export, pi, tau, sin, cos, exp, np, rng, point, bpy, objects, rgb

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
    return c.a
# One atlas and one draw call for the whole knitted garment.
coatfile=png('Mayor-Cardigan',np.vstack((cardigan(),np.tile(cardigan(True),(1,2,1)))))

mats.update({k:material(k,p) for k,p in [('Portrait',facefile),('Knit',coatfile),('Felt',None),('Twill',None)]})
white='ffffff'
fur='bd7545'
crown=(0,.885,0)
face=[(.849,.05,.058),(.874,.181,.17),(.904,.254,.234),(.963,.344,.276),(1.032,.387,.296),
      (1.09,.388,.3),(1.149,.361,.298),(1.207,.336,.292),(1.26,.322,.283),(1.328,.301,.261),
      (1.392,.223,.201),(1.437,.133,.123),(1.454,.054,.052),(1.455,.01,.01)]
def muzzle(x,y,z,t,j):
    # Displace the skin itself. The cheek, nose bridge and lower jaw are
    # continuous surfaces with no intersection at the honey-coloured patch.
    front=max(0,cos(t))
    pad=exp(-((x/.152)**2+((y-1.071)/.121)**2)**1.4)
    bridge=exp(-(x/.072)**2-((y-1.148)/.058)**2)
    socket=exp(-((abs(x)-.137)/.066)**2-((y-1.207)/.059)**2)
    cheek=exp(-((abs(x)-.212)/.108)**2-((y-1.042)/.079)**2)
    z+=.018*min(0,cos(t))*exp(-((y-1.225)/.127)**2)
    z+=front*(.105*pad+.04*bridge-.016*socket+.033*cheek)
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
body=[(.317,.218,.173),(.321,.285,.221),(.336,.313,.245),(.376,.326,.258),
          (.384,.321,.255),(.399,.343,.279),(.455,.361,.299),(.512,.359,.302),
          (.565,.343,.288),(.625,.318,.266),(.702,.283,.236),(.777,.259,.211),
          (.85,.192,.165),(.907,.126,.126),(.946,.081,.093)]
sleeves=[
            (.312,.67,.012,.072,.135,.117,.011,.425,.29),
            (.362,.617,.031,.098,.126,.069,.021,.34,.68),
            (.395,.554,.061,.099,.115,.033,.038,.24,.94),
            (.4,.495,.102,.097,.109,.01,.05,.139,1),
            (.397,.462,.129,.089,.092,.002,.048,.095,1),
            (.397,.455,.135,.103,.101,0,.052,.074,1),
            (.393,.418,.157,.102,.096,-.003,.05,.024,1),
            (.39,.408,.163,.093,.088,-.005,.046,.013,1),
            (.39,.412,.161,.064,.061,-.003,.031,.01,1)]
garment(body,sleeves,(0,.35,0),lambda y:.008+.015*exp(-((y-.5)/.14)**2),lambda y:(y-.317)/.631)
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
    # Flatten the sole, round the instep and scallop the leading edge.
    leg=[(.001,.079,.13,.065,'864826'),(.002,.106,.157,.067,'9a562f'),
         (.019,.119,.162,.067,fur),(.04,.12,.162,.065,fur),(.056,.118,.155,.061,fur),(.071,.113,.144,.053,fur),
         (.081,.102,.107,.026,fur),(.096,.096,.095,.006,fur),(.132,.098,.099,-.005,'aa6235'),
         (.164,.112,.117,0,'743f22'),(.164,.133,.141,0,'415476'),(.188,.134,.141,0,'485e82'),
         (.195,.126,.136,0,'2d3d5e'),(.28,.139,.161,0,'394a68'),(.368,.145,.151,0,'2e3d5a')]
    def foot(x,y,z,t,j):
        toes=exp(-((y-.037)/.026)**2)*max(0,cos(t))**2
        ridge=cos(t*10)
        return x+s*.14*max(0,z),y+.006*ridge*toes if j>1 else y,z+.011*ridge*toes
    loft('Leg.'+side,[(h,w,d,s*(.16-.07*h),z,c) for h,w,d,z,c in leg],(0,0,0),'Twill',foot,n=40)
    origin=(s*.31,.751,0)
    paw=[(.259,.019,.022,.365,.238),(.266,.052,.049,.368,.231),
         (.296,.079,.067,.379,.217),(.333,.082,.074,.386,.2),
         (.362,.077,.068,.39,.188),(.398,.067,.063,.391,.17),
         (.437,.065,.062,.395,.15),(.463,.048,.041,.395,.139)]
    def thumb(x,y,z,t,j):
        # Opposing pad and shallow crease are part of the mitten surface.
        a=t+s*.78
        pad=exp(-(a/.45)**2-((y-.344)/.043)**2)
        crease=exp(-((a-s*.48)/.17)**2-((y-.318)/.036)**2)
        return x-s*.047*pad,y-.028*pad+.36*(z-paw[j][4]),z+.057*pad-.019*crease
    loft('Paw.'+side,[(h,w,d,s*x,z,fur) for h,w,d,x,z in paw],origin,'Felt',thumb,n=32)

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

export('Mayor')
