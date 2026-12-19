"""Run once per character with Blender -b --factory-startup --python-exit-code 1
--python tools/neighbours.py -- Rabbit (or Duck). Metres, facing Blender -Y.
"""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from character_mesh import Canvas, fade, png, material, mats, loft, garment, export, tau, sin, cos, exp, np

name=sys.argv[-1]
if name not in ('Rabbit','Duck'):
    raise ValueError('Specify Rabbit or Duck after --')
rabbit=name=='Rabbit'
cream='fff1d6'
snow='ffffff'
gold='ffdb51'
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
    c.over(.64*np.exp(-((a-.224)/.056)**2-((y-.832)/.043)**2),'ff8c90' if rabbit else 'f88a41')
    u=a-(.143 if rabbit else .149)
    v=y-(.917 if rabbit else .933)
    c.oval(u,v-.119+.013*(u/.039)**2+.08*u,.039,.006 if rabbit else .009,'bf956d' if rabbit else 'a45f20',.2)
    if blink:
        k=np.clip(u,-.04,.04)
        c.thread(u-k,v-.008+.013*(k/.04)**2,.006,ink)
    else:
        w,h=(.058,.056) if rabbit else (.051,.069)
        c.oval(u,v-.006,w+.005,h+.005,ink if rabbit else 'c58838')
        c.oval(u,v,w,h,'fffdf6')
        c.oval(u+.009,v+.003,w-.009,h-.004 if rabbit else h-.016,'71362d')
        c.oval(u+.009,v-.006,w-.011,h-.011 if rabbit else h-.021,'351d1b')
        c.oval(u+.024,v-.018,.009,.009,'fffefa')
        if rabbit:
            for dy in [.014,.036]:
                k=np.clip((u-.04)/.035,0,1)
                c.thread(u-.04-.035*k,v-dy-.019*k*k,.007*(1-.64*k),ink)
    if rabbit:
        if talk:
            c.oval(x,y-.8,.042,.032,'803338')
            c.oval(x,y-.782,.027,.012,'ff9785')
        k=np.minimum(1,a/.078)
        c.thread(np.maximum(0,a-.078),y-.814+.056*k-.067*k*k,.0045,'703d2d')
        c.thread(x,y-np.clip(y,.814,.851),.004,'703d2d')
        c.oval(x/np.maximum(.016,.03+.36*(y-.86)),y-.86,1,.018,'da7368')
        c.oval(x+.008,y-.866,.01,.004,'ffb6a0')
    return c.a

frames=np.vstack([np.hstack([face(False,t),face(True,t)]) for t in ([False,True] if rabbit else [False])])
mats.update(Portrait=material('Portrait',png(name+'-Face',frames)),Felt=material('Felt'),Trim=material('Trim'))

def apron():
    c=Canvas(1024,512,'dd4854')
    y=(1-c.v-.506)/.488
    a=np.abs(c.u-.5)
    # Embroidered bib, pocket welts, gathered waist and scalloped lace.
    width=.123-.014*fade((y-.4)/.15)
    edge=width+.003*np.cos(y*112)
    bottom=.187+.012*np.cos(a*222)
    mask=fade((edge-a)*900)*fade((y-bottom)*350)*fade((np.maximum(.786-y,a-.07))*600)
    c.shade(-22*np.exp(-((a-edge-.002)/.006)**2)*fade(y*12))
    c.over(mask,'ffe9bc')
    c.shade(mask*(6*np.cos(a*125)-14*np.exp(-((a-width+.009)/.0014)**2)))
    stitch=fade(5*np.cos(a*434))
    for line in [.088,.23,.748]:
        c.over(stitch*fade((.006-np.abs(y-line))*450),'ff9986' if line<.1 else 'cd915c')
    p=a-.071
    rim=np.maximum(np.sqrt((p/.031)**2+(np.minimum(y-.35,0)/.078)**2)-1,(y-.408)*12)
    c.shade(-46*np.exp(-(rim/.085)**2)+10*fade(-rim*6))
    c.over(fade((.026-np.abs(p))*900)*stitch*fade((.006-np.abs(y-.388))*350),'bd835f')
    c.over(fade((.03-np.abs(y-.562))*340),'ffdfac')
    c.shade(-30*np.exp(-((y-.529)/.009)**2))
    c.over(fade((-.81-y)*120),'fff0cf')
    return c.a

def sailor():
    c=Canvas(1024,512,'285495')
    y=1-c.v
    c.over(fade((np.cos(tau*(y-.063)*10)-.55)*22),'8ecbf4')
    c.shade(-22*np.exp(-((y-.535)/.011)**2))
    return c.a
mats['Knit']=material('Knit',png(name+'-Outfit',apron() if rabbit else sailor()))

def head(profile):
    def shape(x,y,z,t,j):
        cheek=exp(-((abs(x)-.172)/.081)**2-((y-.839)/.067)**2)
        snout=exp(-(x/.121)**2-((y-.843)/.074)**2)
        nose=exp(-(x/.041)**2-((y-.862)/.026)**2)
        return x,y,z+max(0,cos(t))*(.023*cheek+(.057*snout+.019*nose if rabbit else .006*snout))
    loft(name+'Face',[(y,w,d,0,0,snow) for y,w,d in profile],neck,'Portrait',shape,
         lambda u,j:(u*.5,1-(1.19-profile[j][0])/(1.12 if rabbit else .56)),n=48)

def bunny():
    head([(.664,.037,.04),(.676,.153,.143),(.711,.226,.194),(.775,.28,.227),
          (.818,.29,.232),(.856,.287,.238),(.886,.274,.24),(.943,.256,.242),
          (1.024,.22,.212),(1.095,.148,.158),(1.129,.065,.072),(1.135,.018,.02)])
    for s,k in sides:
        # Revolve each ear back into itself for a recessed rose lining.
        def ear(x,y,z,t,j):
            return s*.151+x-s*.23*z,1.237-z,.008+y-.14*z*z
        loft('Ear.'+k,[(d,w,h,0,0,c) for d,w,h,c in [
            (-.065,.024,.067,cream),(-.047,.082,.193,cream),(-.004,.095,.219,cream),
            (.04,.089,.215,cream),(.061,.067,.181,'fff7dc'),(.051,.055,.164,'f4af97'),
            (.015,.046,.15,'ee9185'),(.009,.013,.072,'ffb49f')]],(s*.11,1.063,0),'Felt',ear,n=32)
        loft('Paw.'+k,[(h,w,d,s*x,z,cream) for h,w,d,x,z in [
            (.333,.012,.017,.302,.084),(.345,.043,.039,.306,.077),(.38,.057,.055,.288,.064),
            (.437,.052,.054,.253,.039),(.507,.054,.054,.216,.019),(.556,.052,.048,.193,.008)]],
            (s*.15,.604,0),'Felt',lambda x,y,z,t,j:(x-s*.013*exp(-((t+s*.89)/.45)**2),y+.005*cos(3*t)*(j<2),z),n=20)
        loft('Foot.'+k,[(h,w,d,s*.087,z,c) for h,w,d,z,c in [
            (.001,.041,.067,.026,'eed9af'),(.006,.057,.087,.033,cream),(.035,.058,.094,.038,cream),
            (.064,.049,.067,.012,cream),(.114,.054,.057,0,cream),(.185,.079,.077,0,cream),
            (.27,.067,.06,0,cream)]],(s*.087,.225,0),'Felt',
            lambda x,y,z,t,j:(x,y,z+.008*cos(10*t)*max(0,cos(t))**2*(j<3)),n=32)
    garment([(.171,.201,.137),(.18,.279,.208),(.205,.277,.211),(.292,.242,.192),
             (.36,.207,.158),(.425,.153,.137),(.441,.171,.144),(.464,.16,.135),
             (.514,.159,.138),(.55,.155,.135),(.6,.15,.13),(.65,.142,.118),
             (.677,.101,.092),(.699,.085,.077),(.713,.049,.044)],
            [(.167,.603,0,.043,.086,.073,0,.407,.34),(.195,.574,.004,.064,.08,.048,0,.293,.8),
             (.206,.548,.008,.062,.074,.035,0,.186,1),(.208,.533,.013,.05,.058,.029,0,.113,1),
             (.21,.526,.014,.061,.071,.032,0,.083,1),(.222,.504,.02,.061,.069,.032,0,.021,1),
             (.221,.503,.02,.04,.045,.02,0,.01,1)],hip,lambda y:0,lambda y:(y-.171)/.542)
    loft('Lace',[(h,w,d,0,0,'fff0cd') for h,w,d in [(.161,.236,.17),(.165,.277,.205),(.199,.26,.194)]],
         hip,'Trim',lambda x,y,z,t,j:(x,y+.006*cos(24*t),z),n=72)
    loft('Collar',[(h,w,d,0,0,'fff2cf') for h,w,d in [(.627,.147,.135),(.63,.159,.145),(.673,.143,.129),(.691,.096,.09)]],
         hip,'Trim',lambda x,y,z,t,j:(x,y+.037*exp(-(t/.23)**2)+.015*(1-cos(t)),z),n=48)
    loft('Tail',[(h,w,w,0,-.191,cream) for h,w in [(.295,.03),(.328,.077),(.392,.089),(.45,.069),(.468,.018)]],
         hip,'Felt',lambda x,y,z,t,j:(x+.006*sin(9*t+j),y+.005*cos(8*t),z),n=24)

def mallard():
    head([(.673,.033,.031),(.681,.167,.153),(.725,.247,.211),(.794,.289,.241),
          (.862,.286,.245),(.933,.26,.24),(1.016,.246,.228),(1.089,.204,.188),
          (1.137,.131,.126),(1.155,.032,.031)])
    # Transverse sections grow from the cheeks to a gently upturned rim.
    def bill(x,y,z,t,j):
        return x,.802-z+.037*exp(-(x/.112)**2)+.014*((y-.312)/.08)**2,y
    loft('Bill',[(z,w,d,0,0,c) for z,w,d,c in [
        (.19,.128,.045,'df6921'),(.231,.169,.052,'ff9520'),(.265,.157,.037,'ffa22b'),
        (.328,.134,.023,'ff991d'),(.376,.105,.021,'ffa128'),(.398,.073,.016,'ffb63c'),
        (.403,.023,.006,'f8891c')]],neck,'Felt',bill,n=32)
    hinge=(0,.796,.213)
    def lower(x,y,z,t,j):
        return x,.791-z-.041*(y-.213)/.141+.018*(x/.13)**2,y
    loft('Jaw',[(z,w,d,0,0,c) for z,w,d,c in [
        (.191,.094,.035,'b6491c'),(.235,.151,.041,'ea701b'),(.281,.134,.028,'ff891e'),
        (.339,.104,.019,'ff9627'),(.364,.052,.015,'ff9c27'),(.368,.013,.004,'ffb240')]],hinge,'Felt',lower,n=28)
    loft('Smile',[(z,w,d,0,0,c) for z,w,d,c in [
        (.225,.132,.029,'712819'),(.29,.133,.037,'742315'),(.332,.096,.025,'923319'),
        (.341,.069,.012,'b84c29'),(.343,.032,.005,'95331c')]],hinge,'Felt',
        lambda x,y,z,t,j:(x,.794-z+.008*(x/.13)**2,y),n=24)
    for s,k in sides:
        loft('Nostril.'+k,[(h,w,d,s*.048,.284,'9c4718') for h,w,d in [
            (.857,.004,.006),(.865,.008,.013),(.869,.006,.008)]],neck,'Felt',n=10)
        loft('Foot.'+k,[(h,w,d,s*x,z,c) for h,w,d,x,z,c in [
            (.001,.071,.089,.129,.054,'d9651b'),(.009,.106,.134,.139,.067,'f47b16'),
            (.026,.112,.13,.14,.065,'ff981e'),(.049,.078,.084,.127,.022,'ff9c23'),
            (.068,.032,.041,.12,0,'fa8819'),(.102,.028,.029,.119,0,'ef7619'),
            (.195,.034,.036,.12,0,'df6614'),(.226,.06,.062,.12,0,'fb9021')]],
            (s*.119,.194,0),'Felt',lambda x,y,z,t,j:(x+s*.21*z,y,z+.024*cos(7*t)*max(0,cos(t))*(j<3)),n=32)
        # One tapered fan, with scallops along the outer flight feathers.
        def feather(x,y,z,t,j):
            amount=max(0,1-j/4)
            return x+s*.008*cos(6*t)*amount,y-.018*cos(6*t)*amount+.16*(z-.017)+.31*s*(x-s*.318)*(1-amount),z
        loft('Wing.'+k,[(h,w,d,s*x,z,c) for h,w,d,x,z,c in [
            (.344,.014,.057,.393,.021,'f7b429'),(.38,.041,.096,.367,.02,'ffcb39'),
            (.435,.057,.103,.324,.016,'ffcf45'),(.512,.053,.085,.275,.008,'ffdc59'),
            (.566,.043,.062,.243,.001,'ffd34c'),(.583,.026,.041,.22,0,'eba624')]],
            (s*.173,.608,0),'Felt',feather,n=32)
        loft('Tie.'+k,[(h,w,d,s*x,z,c) for h,w,d,x,z,c in [
            (.444,.003,.004,.083,.226,'c52b36'),(.478,.029,.015,.07,.224,'ef3e3b'),
            (.527,.026,.016,.045,.216,'ec393d'),(.563,.013,.013,.017,.202,'ba1d32'),
            (.57,.009,.009,.006,.199,'ad1833')]],hip,'Trim',n=12)
    garment([(.297,.182,.171),(.304,.255,.226),(.321,.272,.234),(.341,.266,.231),
             (.376,.259,.221),(.401,.25,.216),(.424,.24,.209),(.454,.23,.198),
             (.484,.222,.187),(.538,.209,.179),(.596,.188,.161),(.644,.166,.144),
             (.678,.123,.114),(.698,.096,.092),(.71,.056,.064)],
            [(.211,.582,0,.049,.118,.082,0,.393,.47),(.25,.55,0,.07,.117,.05,0,.22,.85),
             (.267,.528,0,.076,.114,.044,0,.068,1),(.272,.52,0,.076,.112,.044,0,.021,1),
             (.272,.52,0,.049,.079,.03,0,.01,1)],hip,lambda y:0,lambda y:(y-.297)/.413)
    def tail(x,y,z,t,j):
        lift=max(0,-cos(t))**7*min(1,j/3) if j<=4 else 0
        return x,y+.085*lift,z-.137*lift
    loft('Belly',[(h,w,d,0,-.021,c) for h,w,d,c in [
        (.148,.039,.037,'ffdc66'),(.158,.13,.12,'ffe993'),(.194,.211,.18,'ffdf78'),
        (.256,.258,.224,'ffcf49'),(.302,.26,.226,gold),(.408,.203,.18,gold)]],
        hip,'Felt',tail,n=40)
    loft('Neck',[(h,w,d,0,.005,gold) for h,w,d in [
        (.602,.146,.142),(.638,.159,.155),(.695,.137,.138),(.743,.124,.116)]],hip,'Felt')
    loft('Bib',[(h,w,d,0,0,c) for h,w,d,c in [
        (.59,.207,.2,'ffefce'),(.598,.221,.214,'fff7e2'),(.609,.223,.215,'235392'),
        (.617,.222,.212,'235392'),(.625,.212,.2,snow),(.686,.141,.146,snow),(.704,.096,.094,'dedfeb')]],
        hip,'Trim',lambda x,y,z,t,j:(x,y-.047*exp(-(t/.42)**2),z+.012*cos(t)),n=48)
    loft('Knot',[(h,w,w*.6,0,.213,c) for h,w,c in [(.534,.019,'ba2236'),(.551,.036,'ee3641'),(.581,.03,'f74c42'),(.585,.014,'f65b49')]],hip,'Trim',n=16)
    c=Canvas(512,256,'ecb957')
    c.shade(12*np.cos(tau*26*c.v)+6*np.sin(tau*(c.u*77+.38*np.sin(c.v*tau*26))))
    c.over(fade((.098-np.abs(c.v-.369))*220),'e44236')
    mats['Straw']=material('Straw',png('Duck-Straw',c.a))
    hat=[(1.088,.139,.012),(1.067,.282,.12),(1.068,.357,.194),(1.08,.369,.232),
         (1.092,.363,.262),(1.098,.223,.475),(1.108,.215,.53),(1.169,.21,.73),
         (1.221,.199,.88),(1.242,.169,.915),(1.247,.044,.985)]
    loft('Boater',[(y,w,w*.94,0,-.018,snow) for y,w,v in hat],neck,'Straw',
         lambda x,y,z,t,j:(x,y+.225*z-.046*x,z),lambda u,j:(u,hat[j][2]),n=48)
    for i in range(2):
        loft('Tuft'+str(i),[(h-.021*i,w,d,x-.025*i,.221,'ffce32') for h,w,d,x in [
            (1.048,.006,.005,-.055),(1.077,.043,.023,-.023),(1.109,.047,.022,.007),
            (1.146,.017,.013,.018)]],neck,'Felt',n=12)

if rabbit:bunny()
else:mallard()
export(name)
