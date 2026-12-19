"""Blender -b --factory-startup --python-exit-code 1 --python tools/pip.py

Pip's landing outfit. Coordinates are metres at the camp's resting scale.
"""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from character_mesh import iris, Canvas, fade, png, material, mats, loft, garment, export, tau, sin, cos, exp, np, rng

white='ffffff'
skin='ffbf92'
hair='6a3823'
neck=(0,.962,0)
zero=(0,0,0)
def portrait(blink=False,focus=False,surprise=False):
    c=Canvas(1024,512,'ffcea7')
    x=(c.u-.5)*tau*.263
    a=np.abs(x)
    y=1.41-.62*c.v
    c.shade(-13*fade((1-y)/.16)-18*fade((y-1.16)/.14))
    c.over(.68*np.exp(-((a-.203)/.047)**2-((y-.987)/.041)**2),'ff765b')
    brow=a-.133
    arch=.36*brow-.013 if focus else .021 if surprise else -.08*brow
    c.oval(brow,y-1.156+.013*(brow/.054)**2-arch,.055,.009,'67381f',.16)
    dx=a-.122
    dy=y-1.057
    if blink:
        c.thread(dx-np.clip(dx,-.044,.044),dy-.009+.018*(np.clip(dx/.044,-1,1)**2),.006,'542d21')
    else:
        iris(c,dx,dy+(.011 if focus else 0),.059,.047 if focus else .064 if surprise else .059,human=True)
    c.oval(x,y-1.011,.03,.017,'e97853',.42)
    c.oval(x+.005,y-1.016,.016,.006,'ffac75',.85)
    c.shade(-23*np.exp(-(x/.03)**2-((y-.991)/.009)**2))
    if focus:
        c.thread(x-np.clip(x,-.034,.034),y-.939-.004*(np.clip(x/.034,-1,1)**2),.006,'733828')
        return c.a
    if surprise:
        c.oval(x,y-.935,.033,.039,'702f26',.12)
        c.oval(x,y-.953+.038,.021,.011,'ed7764',.24)
        return c.a
    lip=y-.957-.014*(x/.075)**2
    mask=fade((1-(x/.075)**2-(lip/.063)**2)*17)*fade((.003-lip)*360)
    c.over(mask,'7a2c25')
    c.over(mask*fade((1-(x/.055)**2-((y-.902)/.026)**2)*14),'ed7764')
    return c.a

def yarn(name,col,count):
    c=Canvas(512,256,col)
    u=c.u*count
    ridge=np.cos(tau*u)
    stitches=np.cos(tau*(c.v*24+np.abs(u*3-np.round(u*3))*.97))
    # Deep rib channels on the turned brim, V stitches above the fold.
    wale=np.abs(u-np.round(u))
    loop=np.cos(tau*(c.v*15+1.32*wale))
    rib=13*ridge-23*fade((wale-.29)*5)
    c.shade((np.where(c.v>.593,rib,11*ridge+12*loop-13*fade((wale-.36)*8)) if name=='Beanie' else 6*ridge+9*loop)
            +5*stitches+rng.normal(0,2,c.u.shape))
    return material(name,png('Pip-'+name,c.a))

def coat():
    c=Canvas(1024,1024,'f97935')
    x=(c.u-.5)*1.48
    y=1-2*c.v
    a=np.abs(x)
    v=np.where(y>0,y,y+1)
    c.shade(3*np.sin(67*x)+rng.normal(0,1.8,x.shape))
    c.shade(-fade((.134-v)*140)*(26+9*np.cos(330*x)))
    for seam in [.14,.392,.653]:
        c.shade(-27*np.exp(-((v-seam)/.01)**2)+8*np.exp(-((v-seam-.036)/.025)**2))
    c.over(fade((.014-a)*560)*fade(y*230),'a73c20')
    c.over(fade((.008-a)*650)*fade(y*230),'743d2b')
    c.shade(45*fade((.007-a)*640)*fade(y*230)*(1+np.cos(y*290)))
    c.over(fade((.017-a)*500)*fade((.071-np.abs(y-.7))*400),'633c2b')
    c.over(fade((.012-a)*500)*fade((.052-np.abs(y-.7))*400),'e6b486')
    c.oval(x,y-.671,.009,.013,'54301f')
    pocket=a-.191+.47*(y-.295)
    c.thread(pocket,y-np.clip(y,.194,.396),.019,'ba4922')
    c.thread(pocket-.001,y-np.clip(y,.198,.392),.014,'ea692e')
    return material('Knit',png('Pip-Puffer',c.a))

def trousers():
    c=Canvas(512,512,'3f6085')
    y=.48*(1-c.v)
    x=(c.u-.5)*.57
    a=np.abs(x)
    c.shade(5*np.cos(tau*c.u*2)+3*np.sin(c.u*200+c.v*394))
    c.shade(-13*fade((y-.31)/.08)-14*fade((.216-y)/.038))
    c.shade(-18*np.exp(-((a-.142)/.003)**2))
    c.shade(19*np.exp(-((a-.15)/.002)**2)*fade(4*np.sin(y*480)))
    c.over(fade((.181-y)*560),'8ca8c6')
    c.shade(28*np.exp(-((y-.176)/.004)**2)-25*np.exp(-((y-.139)/.006)**2))
    c.over(fade((.132-y)*640),'383637')
    c.shade(-18*np.exp(-((y-.029)/.004)**2)+10*np.exp(-((y-.061)/.016)**2))
    c.over(fade((.023-y)*650),'70594a')
    for h in [.078,.098,.117]:
        c.thread(x-np.clip(x,-.034,.034),y-h+.11*x,.006,'30251d')
        c.thread(x-np.clip(x,-.034,.034),y-h+.11*x-.002,.0035,'c5a27c')
    return material('Boots',png('Pip-Denim',c.a))

mats.update(Boots=trousers(),Portrait=material('Portrait',png('Pip-Smile',np.vstack([np.hstack([portrait(),portrait(True)]),np.hstack([portrait(focus=True),portrait(surprise=True)])]))),
    Knit=coat(),Beanie=yarn('Beanie','cc902f',28),Scarf=yarn('Scarf','207a7e',34),
    Skin=material('Skin'),Hair=material('Hair'),Denim=material('Denim'))

face=[(.829,.042,.049),(.842,.133,.137),(.873,.203,.19),(.927,.253,.225),
      (.978,.269,.243),(1.004,.27,.25),(1.018,.27,.25),(1.043,.268,.248),
      (1.078,.264,.245),(1.148,.259,.241),(1.218,.241,.228),(1.295,.184,.174),(1.356,.08,.096),(1.367,.01,.01)]
def sculpt(x,y,z,t,j):
    nose=exp(-(x/.03)**2-((y-1.012)/.021)**2)
    cheek=exp(-((abs(x)-.162)/.071)**2-((y-.978)/.062)**2)
    socket=exp(-((abs(x)-.116)/.058)**2-((y-1.061)/.058)**2)
    return x,y,z+max(0,cos(t))*(.049*nose+.013*cheek-.008*socket)
loft('Face',[(y,w,d,0,.006,white) for y,w,d in face],neck,'Portrait',sculpt,
     lambda u,j:(u*.5,.5+(face[j][0]-.79)/1.24),n=64)
for s,key in [(-1,'L'),(1,'R')]:
    def ear(x,y,z,t,j):
        return s*.261+x+s*.34*y,1.028-z,.016+y-s*.33*x
    rings=[(-.044,.019,skin),(-.029,.056,skin),(.007,.071,skin),(.036,.054,skin),(.041,.043,'ffcb9c'),(.018,.031,'ea9169'),(.021,.009,'ffac83')]
    loft('Ear.'+key,[(d,r,r,0,0,c) for d,r,c in rings],neck,'Skin',ear,n=16)

# The back hairline curves under the cap, clearing both ears.
def hairline(x,y,z,t,j):
    fringe=fade((cos(t)-.05)/.75)
    return x,y+(.30*fringe+.01*cos(13*t))*max(0,1-j/5),z
loft('Hair',[(y,w,d,0,-.018,hair) for y,w,d in [
    (.852,.17,.181),(.895,.251,.225),(.985,.286,.259),(1.107,.285,.26),
    (1.22,.263,.236),(1.304,.185,.165),(1.33,.034,.032)]],neck,'Hair',hairline,n=48)
for i,(x,tip,base,w) in enumerate([(-.24,.993,-.234,.032),(-.208,1.117,-.14,.046),(.019,1.167,-.107,.072),(.128,1.174,.015,.063),(.219,1.115,.12,.051),(.244,1.001,.235,.034)]):
    locks=[]
    for f,r in [(0,.05),(.22,.62),(.53,1),(.83,.94),(1,.42)]:
        cx=x+(base-x)*f
        locks.append((tip+(1.285-tip)*f,w*r,.041*r,cx,(.275**2-cx**2)**.5-.058*f,'5a301f' if f==0 else '75402a'))
    loft('Fringe'+str(i),locks,neck,'Hair',n=12)

hat=[(1.154,.282,.289),(1.154,.311,.304),(1.186,.323,.318),(1.262,.315,.312),
     (1.276,.311,.303),(1.279,.28,.278),(1.299,.288,.284),(1.361,.237,.231),
     (1.416,.161,.159),(1.441,.086,.092),(1.452,.022,.027)]
def slope(x,y,z,t,j):
    rib=.006*cos(28*t)*min(1,j/2)*max(0,1-(j-4)*.5)
    return x+rib*sin(t),y+.23*z+.009*sin(t),z+rib*cos(t)
loft('Beanie',[(y,w,d,0,-.025,white) for y,w,d in hat],neck,'Beanie',slope,
     lambda u,j:(u,.012+.975*(hat[j][0]-1.158)/.294),n=96)
def fluff(x,y,z,t,j):
    noise=.017*sin(11*t+j*2)+.015*cos(17*t-j)
    return x+noise*sin(t),y+.012*cos(9*t+j),z+noise*cos(t)
loft('Pompom',[(1.485-.087*cos(i*tau/20),.085*sin(i*tau/20),.086*sin(i*tau/20),-.008,-.069,'efb039' if i%2 else 'ffd364') for i in range(1,10)],neck,'Hair',fluff,n=40)

# Quilted channels follow the taper of the down jacket. Both armholes
# continue into the sleeve mesh and the knitted cuffs close over the hands.
body=[(.412,.171,.124),(.417,.219,.163),(.459,.226,.173),(.466,.218,.167),
      (.476,.252,.197),(.534,.249,.194),(.559,.206,.158),(.569,.241,.189),
      (.631,.242,.19),(.65,.197,.15),(.667,.221,.173),(.748,.21,.156),
      (.825,.146,.119),(.868,.118,.098),(.88,.054,.06)]
sleeves=[
    (.226,.718,0,.05,.101,.091,0,.45,.47),
    (.26,.694,0,.067,.095,.044,0,.382,.84),
    (.252,.67,0,.057,.073,.019,0,.342,1),
    (.254,.657,0,.077,.089,.014,0,.316,1),
    (.259,.611,0,.078,.084,.013,0,.232,1),
    (.261,.591,0,.059,.068,.009,0,.206,1),
    (.262,.582,0,.081,.084,.007,0,.19,1),
    (.264,.531,0,.078,.08,.005,0,.097,1),
    (.264,.522,0,.064,.067,.004,0,.079,1),
    (.265,.519,0,.069,.068,.003,0,.068,1),
    (.265,.489,0,.067,.065,0,0,.015,1),
    (.265,.487,0,.049,.048,0,0,.011,1)]
# Flare sleeves from shoulder to wrist. Move the wrist pivot with the new palm for carried items.
sleeves=[(x+.057*fade((.73-y)/.235),y,z,w,d,rise+.016,tilt,v,blend)
         for x,y,z,w,d,rise,tilt,v,blend in sleeves]
def quilt(x,y,z,t):
    crease=exp(-(t/.095)**2)
    return x,y+.008*sin(3*t)*sin(26*y),z-.019*crease
garment(body,sleeves,zero,lambda y:.006,lambda y:(y-.412)/.468,quilt)

scarf=[(.763,.143,.136),(.775,.22,.186),(.811,.224,.198),(.827,.194,.173),
       (.839,.216,.184),(.888,.207,.177),(.901,.161,.136),(.9,.105,.093)]
def drape(x,y,z,t,j):
    return x,y-.042*max(0,cos(t))**3+.014*sin(t+j*.45),z
loft('Wrap',[(y,w,d,0,.008,white) for y,w,d in scarf],zero,'Scarf',drape,n=36)
def tab(x,y,z,t,j):
    return x+.15*(.75-y),y+.12*(x-.094),z-.37*(x-.094)
loft('ScarfEnd',[(y,w,d,.094,z,white) for y,w,d,z in [
    (.552,.055,.013,.21),(.562,.071,.02,.211),(.674,.068,.022,.18),
    (.779,.063,.021,.167),(.801,.041,.013,.144)]],(.094,.783,.161),'Scarf',tab,n=20)
for i in range(6):
    x=.072+.021*i
    loft('Tassel'+str(i),[(y+.12*(x-.12),w,w,x,.21-.37*(x-.12),'218887') for y,w in [
        (.505,.006),(.513,.01),(.568,.01)]],(.094,.783,.161),'Hair',n=8)

loft('Jeans',[(h,w,d,0,-.008,c) for h,w,d,c in [
    (.373,.081,.066,'20334f'),(.384,.177,.121,'2a4262'),(.426,.213,.141,'3d5e81'),(.49,.188,.128,'294161')]],zero,'Denim')
for s,key in [(-1,'L'),(1,'R')]:
    def fingers(x,y,z,t,j):
        a=t+s*.94
        pad=exp(-(a/.49)**2-((y-.466)/.03)**2)
        return x+s*.057-s*.063*pad,y-.052*pad+.004*cos(9*t)*max(0,1-j/3),z+.042*pad-.014*exp(-((a-s*.47)/.21)**2-((y-.425)/.029)**2)
    loft('Hand.'+key,[(y,w,d,s*x,.003,skin) for y,w,d,x in [
        (.377,.017,.024,.287),(.387,.043,.044,.286),(.429,.055,.057,.279),
        (.464,.048,.054,.266),(.488,.037,.043,.265),(.513,.041,.045,.265)]],
        (s*.268,.692*.74,0),'Skin',fingers,n=28)
    # Continuous boot sole, instep, folded denim cuff and taper into the hip.
    leg=[(.001,.076,.125,.043),(.004,.103,.155,.05),
        (.021,.104,.158,.05),(.025,.092,.146,.05),
        (.04,.099,.151,.049),(.074,.096,.142,.043),
        (.09,.082,.097,.012),(.122,.074,.08,.003),
        (.131,.079,.084,0),(.131,.091,.098,0),
        (.142,.096,.1,0),(.177,.096,.1,0),
        (.182,.092,.098,0),(.183,.084,.089,0),
        (.24,.086,.093,0),(.304,.094,.103,0),
        (.396,.104,.123,0),(.473,.092,.089,0)]
    loft('Leg.'+key,[(h,w,d,s*.106,z,white) for h,w,d,z in leg],(s*.106,.64*.74,0),'Boots',
         uv=lambda u,j:(u,.002+leg[j][0]/.48),n=24)
export('Pip')
