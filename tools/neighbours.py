"""Run once per character with Blender -b --factory-startup --python-exit-code 1
--python tools/neighbours.py -- Rabbit (or Duck). Metres, facing Blender -Y.
"""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from character_mesh import point, rgb, surface_mesh, iris, Canvas, fade, png, material, mats, loft, garment, export, tau, sin, cos, exp, np

name=sys.argv[-1]
if name not in ('Rabbit','Duck'):
    raise ValueError('Specify Rabbit or Duck after --')
rabbit=name=='Rabbit'
cream='fff1d7'
snow='ffffff'
gold='ffcc41'
ink='452420'
hip=(0,.285,0)
neck=(0,.685 if rabbit else .677,0)
sides=[(-1,'L'),(1,'R')]

def face(blink,talk):
    c=Canvas(768,256,cream if rabbit else gold)
    y=1.19-.56*c.v
    x=(c.u-.5)*tau*.275
    a=np.abs(x)
    c.shade(-13*fade((.83-y)/.13)+7*fade((y-.9)/.2))
    c.over(.76*np.exp(-((a-.224)/.056)**2-((y-.832)/.043)**2),'ff8c90' if rabbit else 'f88a41')
    u=a-(.143 if rabbit else .153)
    v=y-(.907 if rabbit else .933)
    c.oval(u,v-(.119 if rabbit else .125)+.013*(u/.039)**2+.08*u,.039 if rabbit else .031,.006,'bf956d' if rabbit else 'a45f20',.2)
    if blink:
        k=np.clip(u,-.04,.04)
        c.thread(u-k,v-.008+.013*(k/.04)**2,.006,ink)
    else:
        w,h=(.063,.065) if rabbit else (.06,.071)
        iris(c,u,v,w,h,ink if rabbit else '6b4122')
        if rabbit:
            for dy in [.014,.036]:
                k=np.clip((u-.04)/.035,0,1)
                c.thread(u-.04-.035*k,v-dy-.019*k*k,.0085*(1-.64*k),ink)
    if rabbit:
        # The little tooth stays anchored to the muzzle as the jaw opens.
        opening=.054 if talk else .046
        mouth=fade((1-(x/.046)**2-((y-.811)/opening)**2)*14)*fade((.817-y)*450)
        c.over(mouth,'793431')
        c.over(mouth*fade((.795-y)*115),'f98878')
        c.oval(x,y-.806,.014,.0095,'fff8dc')
        k=np.minimum(1,a/.066)
        c.thread(np.maximum(0,a-.066),y-.818+.041*k-.06*k*k,.0045,'703d2d')
        c.thread(x,y-np.clip(y,.814,.851),.004,'703d2d')
        c.oval(x/np.maximum(.018,.036+.4*(y-.86)),y-.86,1,.0215,'da7368')
        c.oval(x+.008,y-.866,.01,.004,'ffb6a0')
    return c.a

frames=np.vstack([np.hstack([face(False,t),face(True,t)]) for t in ([False,True] if rabbit else [False])])
mats.update(Portrait=material('Portrait',png(name+'-Face',frames)),Felt=material('Felt'),Trim=material('Trim'))

def apron():
    c=Canvas(1024,512,'ac404e')
    y=(1-c.v-.506)/.488
    a=np.abs(c.u-.5)
    # Embroidered bib, pocket welts, gathered waist and scalloped lace.
    width=.142-.014*fade((y-.4)/.15)
    edge=width+.003*np.cos(y*112)
    bottom=.187+.012*np.cos(a*222)
    mask=fade((edge-a)*900)*fade((y-bottom)*350)*fade((np.maximum(.786-y,a-.07))*600)
    c.shade(-22*np.exp(-((a-edge-.002)/.006)**2)*fade(y*12))
    c.over(mask,'efd3a1')
    c.shade(mask*(6*np.cos(a*125)-14*np.exp(-((a-width+.009)/.0014)**2)))
    stitch=fade(5*np.cos(a*434))
    for line in [.088,.23,.748]:
        c.over(stitch*fade((.006-np.abs(y-line))*450),'ff9986' if line<.1 else 'cd915c')
    p=a-.08
    rim=np.maximum(np.sqrt((p/.031)**2+(np.minimum(y-.35,0)/.078)**2)-1,(y-.408)*12)
    c.shade(-65*np.exp(-(rim/.11)**2)+16*fade(-rim*6))
    c.over(fade((.026-np.abs(p))*900)*stitch*fade((.006-np.abs(y-.388))*350),'bd835f')
    c.over(fade((.03-np.abs(y-.562))*340),'ffdfac')
    c.shade(-30*np.exp(-((y-.529)/.009)**2))
    c.over(fade((.027-np.abs(y-bottom-.009))*240)*mask,'fff3d4')
    c.shade(-13*fade((.44-y)*6)*np.cos(92*a))
    c.over(fade((.012-np.abs(y-.064))*500)*stitch,'ffd4a2')
    c.over(fade((-y)*160)*fade((y+.91)*140),'b34450')
    return c.a

def sailor():
    c=Canvas(1024,512,'2a5089')
    y=1-c.v
    c.over(fade((np.cos(tau*(y-.063)*10)-.55)*22),'9cc4e4')
    # The armholes flow into the downy shoulder caps, outside the navy vest.
    c.over(fade((.504-y)*700),'ffcf42')
    c.shade(-22*np.exp(-((y-.535)/.011)**2)+3*np.cos(c.u*540)*np.sin(y*320))
    return c.a
mats['Knit']=material('Knit',png(name+'-Outfit',apron() if rabbit else sailor()))

def head(profile):
    def shape(x,y,z,t,j):
        cheek=exp(-((abs(x)-.172)/.081)**2-((y-.839)/.067)**2)
        snout=exp(-(x/.121)**2-((y-.843)/.074)**2)
        nose=exp(-(x/.041)**2-((y-.862)/.026)**2)
        socket=exp(-((abs(x)-.137)/.055)**2-((y-.927)/.054)**2)
        return x,y,z+max(0,cos(t))*(.03*cheek-.011*socket+(.056*snout+.02*nose if rabbit else .016*snout))
    loft(name+'Face',[(y,w,d,0,0,snow) for y,w,d in profile],neck,'Portrait',shape,
         lambda u,j:(u*.5,1-(1.19-profile[j][0])/(1.12 if rabbit else .56)),n=48)

def daisy():
    # One wrist-bound mesh keeps the flower with the quiet paw during greetings.
    verts,faces,colors=[],[],[]
    def blade(cx,cy,cz,angle,length,width,depth,pigment):
        start=len(verts)
        for j,radius in enumerate((.16,.94,1,.16)):
            h=length*(j/3-.5)
            for k in range(8):
                t=tau*k/8
                x=width*radius*sin(t)
                verts.append(point(cx+x*cos(angle)+h*sin(angle),cy+h*cos(angle)-x*sin(angle),cz+depth*radius*cos(t)))
                colors.append(tuple((rgb(pigment)/255)**2.2)+(1,))
                if j:
                    a=start+8*(j-1)
                    b=a+(k+1)%8
                    faces.append((a+k,b,b+8,a+k+8))
        faces.extend([tuple(reversed(range(start,start+8))),tuple(range(start+24,start+32))])
    blade(.016,.443,.244,.24,.254,.008,.008,'518438')
    for s in (-1,1):
        blade(.023+s*.031,.497,.245,s*1.04,.086,.016,.009,'719f38')
    for i in range(10):
        t=tau*i/10
        blade(.046+.039*sin(t),.559+.039*cos(t),.251,t,.066,.0185,.01,'fff9e4')
    blade(.046,.559,.265,0,.052,.027,.02,'f4b52e')
    surface_mesh('Daisy',(0,0,0),'Trim',verts,faces,[[(0,0)]*len(f) for f in faces],colors,1)

def bunny():
    daisy()
    head([(.664,.037,.04),(.676,.153,.143),(.711,.226,.194),(.775,.28,.227),
          (.818,.29,.232),(.856,.287,.238),(.886,.274,.24),(.943,.277,.252),
          (1.024,.247,.228),(1.095,.173,.172),(1.129,.065,.072),(1.135,.018,.02)])
    for s,k in sides:
        # Revolve each ear back into itself for a recessed rose lining.
        def ear(x,y,z,t,j):
            return s*.151+x-s*.24*z,1.246-z,.008+y-.14*z*z
        loft('Ear.'+k,[(d,w,h,0,0,c) for d,w,h,c in [
            (-.065,.027,.064,cream),(-.047,.091,.183,cream),(-.004,.106,.208,cream),
            (.04,.1,.204,cream),(.061,.082,.174,'fff7dc'),(.051,.071,.161,'f8bdab'),
            (.015,.053,.142,'f3a097'),(.009,.015,.068,'ffbcab')]],(s*.11,1.063,0),'Felt',ear,n=32)
        # Rotate each section across the curved forearm so the clasp stays
        # plump as the wrist turns inward, even when seen from the side.
        arm=[(.432,.019,.004,.224,1.56,0),(.433,.05,.016,.224,1.54,.06),
             (.435,.06,.062,.22,1.48,.24),(.439,.062,.129,.19,1.41,.57),
             (.451,.069,.19,.133,1.16,1.09),(.477,.065,.215,.081,.65,1.39),
             (.512,.058,.215,.036,.16,1.02),(.556,.048,.193,.008,0,.47)]
        def clasp(x,y,z,t,j):
            h,r,cx,cz,turn,bend=arm[j]
            u=x*cos(turn)+s*z*sin(turn)*sin(bend)
            return s*cx+u,h-s*x*sin(turn)+z*cos(turn)*sin(bend),cz+z*cos(bend)
        loft('Paw.'+k,[(h,r,r,0,0,cream) for h,r,*_ in arm],(s*.15,.604,0),'Felt',clasp,n=20)
        loft('Foot.'+k,[(h,w,d,s*.087,z,c) for h,w,d,z,c in [
            (.001,.041,.067,.026,'eed9af'),(.006,.057,.087,.033,cream),(.035,.058,.094,.038,cream),
            (.064,.049,.067,.012,cream),(.114,.054,.057,0,cream),(.185,.079,.077,0,cream),
            (.27,.067,.06,0,cream)]],(s*.087,.225,0),'Felt',
            lambda x,y,z,t,j:(x,y,z+.008*cos(10*t)*max(0,cos(t))**2*(j<3)),n=32)
    def gathers(x,y,z,t):
        fullness=fade((.43-y)/.25)
        ripple=fullness*(.012*cos(12*t)+.004*cos(18*t))
        return x+ripple*sin(t),y+.006*fullness*sin(7*t),z+ripple*cos(t)
    garment([(.171,.201,.137),(.18,.279,.208),(.205,.277,.211),(.292,.242,.192),
             (.36,.207,.158),(.425,.153,.137),(.441,.171,.144),(.464,.16,.135),
             (.514,.159,.138),(.55,.155,.135),(.6,.15,.13),(.65,.142,.118),
             (.677,.101,.092),(.699,.085,.077),(.713,.049,.044)],
            [(.167,.603,0,.043,.086,.073,0,.407,.34),(.195,.574,.004,.064,.08,.048,0,.293,.8),
             (.206,.548,.008,.062,.074,.035,0,.186,1),(.208,.533,.013,.05,.058,.029,0,.113,1),
             (.21,.526,.014,.061,.071,.032,0,.083,1),(.222,.504,.02,.061,.069,.032,0,.021,1),
             (.221,.503,.02,.04,.045,.02,0,.01,1)],hip,lambda y:0,lambda y:(y-.171)/.542,gathers)
    loft('Lace',[(h,w,d,0,0,'fff0cd') for h,w,d in [(.161,.236,.17),(.165,.29,.221),(.199,.26,.194)]],
         hip,'Trim',lambda x,y,z,t,j:(x,y+.016*cos(24*t),z),n=72)
    loft('Collar',[(h,w,d,0,0,'fff2cf') for h,w,d in [(.627,.147,.135),(.63,.159,.145),(.673,.143,.129),(.691,.096,.09)]],
         hip,'Trim',lambda x,y,z,t,j:(x,y+.037*exp(-(t/.23)**2)+.015*(1-cos(t)),z),n=48)
    loft('Tail',[(h,w,w,-.085,-.2,cream) for h,w in [(.285,.034),(.322,.087),(.392,.102),(.458,.078),(.468,.018)]],
         hip,'Felt',lambda x,y,z,t,j:(x+.006*sin(9*t+j),y+.005*cos(8*t),z),n=24)

def mallard():
    head([(.668,.033,.031),(.676,.143,.135),(.718,.219,.194),(.786,.271,.234),
          (.862,.29,.248),(.933,.284,.25),(1.016,.259,.237),(1.089,.207,.192),
          (1.137,.131,.126),(1.155,.032,.031)])
    # Transverse sections grow from the cheeks to a gently upturned rim.
    def bill(x,y,z,t,j):
        return x,.802-z+.046*exp(-(x/.112)**2)+.014*((y-.312)/.08)**2,y
    loft('Bill',[(z,w,d,0,0,c) for z,w,d,c in [
        (.19,.128,.045,'df6921'),(.231,.173,.06,'ff9520'),(.265,.157,.037,'ffa22b'),
        (.328,.141,.032,'ff991d'),(.376,.105,.021,'ffa128'),(.398,.073,.016,'ffb63c'),
        (.403,.023,.006,'f8891c')]],neck,'Felt',bill,n=32)
    hinge=(0,.796,.213)
    def lower(x,y,z,t,j):
        return x,.783-z-.056*(y-.213)/.141+.018*(x/.13)**2,y
    loft('Jaw',[(z,w,d,0,0,c) for z,w,d,c in [
        (.191,.094,.035,'b6491c'),(.235,.151,.041,'ea701b'),(.281,.134,.028,'ff891e'),
        (.339,.104,.019,'ff9627'),(.364,.052,.015,'ff9c27'),(.368,.013,.004,'ffb240')]],hinge,'Felt',lower,n=28)
    loft('Smile',[(z,w,d,0,0,c) for z,w,d,c in [
        (.225,.132,.029,'712819'),(.29,.133,.052,'762816'),(.332,.096,.039,'943323'),
        (.341,.069,.012,'b84c29'),(.343,.032,.005,'95331c')]],hinge,'Felt',
        lambda x,y,z,t,j:(x,.794-z+.008*(x/.13)**2,y),n=24)
    for s,k in sides:
        loft('Nostril.'+k,[(h,w,d,s*.048,.284,'c4611f') for h,w,d in [
            (.857,.004,.006),(.865,.008,.013),(.869,.006,.008)]],neck,'Felt',n=10)
        loft('Foot.'+k,[(h,w,d,s*x,z,c) for h,w,d,x,z,c in [
            (.001,.071,.089,.129,.054,'d9651b'),(.009,.121,.143,.133,.067,'f47b16'),
            (.021,.126,.14,.133,.065,'ff981e'),(.049,.078,.084,.127,.022,'ff9c23'),
            (.068,.032,.041,.12,0,'fa8819'),(.102,.028,.029,.119,0,'ef7619'),
            (.195,.034,.036,.12,0,'df6614'),(.226,.06,.062,.12,0,'fb9021')]],
            (s*.119,.194,0),'Felt',lambda x,y,z,t,j:(x+s*.14*z,y,z+.04*cos(8*t)*max(0,cos(t))*(j<3)),n=32)
        # One tapered fan, with scallops along the outer flight feathers.
        def feather(x,y,z,t,j):
            # Three tapering primaries on one softly folded wing.
            amount=max(0,1-j/5)
            fan=1.7*cos(2*tau*(z-.05)/.089)*amount**2
            return x+s*.009*fan,y-.019*fan+.18*(z-.017)+.24*s*(x-s*.318)*(1-amount),z
        loft('Wing.'+k,[(h,w,d,s*x,z,c) for h,w,d,x,z,c in [
            (.312,.026,.116,.356,.051,'eea02b'),(.343,.051,.137,.347,.047,'ffbc30'),
            (.398,.074,.145,.32,.04,'ffcf45'),(.469,.076,.128,.288,.024,'ffdb5c'),
            (.538,.077,.102,.235,.01,'ffd34c'),(.586,.063,.083,.194,0,'ffcc3e'),
            (.606,.039,.049,.188,0,'efac26')]],
            (s*.173,.608,0),'Felt',feather,n=32)
        loft('Tie.'+k,[(h,w,d,s*x,z,c) for h,w,d,x,z,c in [
            (.418,.004,.006,.083,.231,'c52b36'),(.467,.038,.024,.07,.232,'ef3e3b'),
            (.527,.033,.02,.045,.221,'ec393d'),(.563,.013,.013,.017,.202,'ba1d32'),
            (.57,.009,.009,.006,.199,'ad1833')]],hip,'Trim',n=12)
    garment([(.297,.182,.171),(.304,.255,.226),(.321,.272,.234),(.341,.266,.231),
             (.376,.259,.221),(.401,.25,.216),(.424,.24,.209),(.454,.23,.198),
             (.484,.222,.187),(.538,.209,.179),(.596,.188,.161),(.644,.166,.144),
             (.678,.123,.114),(.698,.096,.092),(.71,.056,.064)],
            [(.166,.562,0,.019,.06,.044,0,.393,.47),(.192,.544,0,.022,.059,.028,0,.22,.85),
             (.213,.526,0,.042,.079,.031,0,.068,1),(.222,.52,0,.038,.076,.028,0,.021,1),
             (.223,.52,0,.03,.063,.026,0,.01,1)],hip,lambda y:0,lambda y:(y-.297)/.413)
    def tail(x,y,z,t,j):
        lift=max(0,-cos(t))**7*min(1,j/3) if j<=4 else 0
        return x,y+.085*lift,z-.137*lift
    loft('Belly',[(h,w,d,0,-.021,c) for h,w,d,c in [
        (.148,.039,.037,'ffdc66'),(.158,.13,.12,'ffe993'),(.194,.211,.18,'ffdf78'),
        (.256,.258,.224,'ffcf49'),(.302,.26,.226,gold),(.408,.203,.18,gold)]],
        hip,'Felt',tail,n=40)
    loft('Neck',[(h,w,d,0,.005,gold) for h,w,d in [
        (.602,.146,.142),(.638,.166,.16),(.69,.17,.16),(.722,.196,.178),(.76,.2,.18)]],hip,'Felt')
    loft('Bib',[(h,w,d,0,0,c) for h,w,d,c in [
        (.59,.207,.2,'ffefce'),(.598,.221,.214,'fff7e2'),(.609,.223,.215,'235392'),
        (.617,.222,.212,'235392'),(.627,.214,.203,snow),(.683,.171,.166,snow),(.7,.13,.125,'dedfeb')]],
        hip,'Trim',lambda x,y,z,t,j:(x,y-.047*exp(-(t/.42)**2),z+.012*cos(t)),n=48)
    loft('Knot',[(h,w,w*.6,0,.213,c) for h,w,c in [(.534,.019,'ba2236'),(.551,.043,'ee3641'),(.581,.03,'f74c42'),(.585,.014,'f65b49')]],hip,'Trim',n=16)
    c=Canvas(512,256,'c18a48')
    c.shade(17*np.cos(tau*26*c.v)+11*np.sin(tau*(c.u*77+.38*np.sin(c.v*tau*26))))
    c.over(fade((.098-np.abs(c.v-.369))*220),'ba3834')
    mats['Straw']=material('Straw',png('Duck-Straw',c.a))
    hat=[(1.088,.139,.012),(1.067,.282,.12),(1.068,.357,.194),(1.08,.369,.232),
         (1.092,.363,.262),(1.098,.223,.475),(1.108,.215,.53),(1.169,.21,.73),
         (1.221,.199,.88),(1.242,.169,.915),(1.247,.044,.985)]
    loft('Boater',[(y,w,w*.94,0,-.018,snow) for y,w,v in hat],neck,'Straw',
         lambda x,y,z,t,j:(x,y-.014+.192*z-.14*x-.038*(j in (2,3,4))*(.7+.3*cos(3*t)),z),lambda u,j:(u,hat[j][2]),n=48)
    for i in range(2):
        loft('Tuft'+str(i),[(h-.021*i,w,d,x-.025*i,.233,'ffce32') for h,w,d,x in [
            (1.043,.007,.006,-.058),(1.068,.034,.02,-.024),(1.086,.036,.02,.004),
            (1.101,.017,.013,.018)]],neck,'Felt',n=12)

if rabbit:bunny()
else:mallard()
export(name)
