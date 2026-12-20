"""First Morning creator. Run Blender -b --factory-startup --python tools/morning_hair.py.
Bake each cut as one indexed surface relative to the existing Skull socket.
"""
import json, sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from character_mesh import bpy, root, loft, mats, material, sin, cos, tau, objects
mats['Hair']=material('Hair')
cuts=[]
fitted=[]
def section(rows,n=12,shape=None):
    loft('Lock',[(*r,'ffffff') for r in rows],(0,.962,0),'Hair',shape,n=n,level=1)
def curl(x,y,z,w,h,d):
    section([(y-h*cos(a),w*sin(a),d*sin(a),x,z) for a in [.09,.66,1.3,1.86,2.48,3.05]],10)
def bake(start,cut):
    for o in objects[start:]:
        reduce=o.modifiers.new('Tablet budget','DECIMATE')
        reduce.ratio=.52 if o==objects[start] else (.32 if cut==2 else .24)
    graph=bpy.context.evaluated_depsgraph_get()
    pos=[];idx=[]
    for o in objects[start:]:
        mesh=o.evaluated_get(graph).data
        offset=len(pos)//3
        idx.extend(offset+i for f in mesh.loop_triangles for i in f.vertices)
        for v in mesh.vertices:
            x,z,y=v.co
            pos.extend(round(a*10000) for a in (x,y,-z))
    return [pos,idx]
for cut in range(5):
    start=len(objects)
    def edge(x,y,z,t,j):
        front=min(1,max(0,(cos(t)-.16)*1.6))
        fall=[.16,.33,.2,.17,.22][cut]
        return x,y-(1-front)*fall*max(0,1-j/3)+(.018*sin(5*t)+.024*sin(t))*(j==0),z
    section([(y,w,d,0,0) for y,w,d in [(1.175,.28,.266),(1.205,.293,.277),(1.31,.25,.243),(1.397,.151,.146),(1.413,.022,.021)]],40,edge)
    for s in [-1,1]:
        curl(s*.247,1.142,.092,.043,.115,.064)
        if cut==1:
            section([(y,w,d,s*x,-.018) for y,w,d,x in [(.849,.018,.05,.255),(.88,.067,.145,.239),(1.03,.051,.172,.252),(1.2,.046,.138,.249),(1.29,.025,.07,.217)]])
        if cut==2:
            curl(s*.263,1.33,-.105,.146,.148,.142)
            for i in range(5):
                a=tau*i/5
                curl(s*.263+.069*cos(a),1.33+.069*sin(a),-.044,.079,.081,.099)
    if cut==3:
        for i in range(13):
            a=tau*i/13
            curl(.221*sin(a),1.21+.047*cos(a),.215*cos(a),.098,.114,.098)
        for i in range(7):
            a=tau*i/7
            curl(.135*sin(a),1.347,.13*cos(a),.109,.108,.107)
    elif cut==4:
        curl(0,1.32,-.245,.11,.099,.098)
        section([(.839,.022,.028,.106,-.317),(.93,.089,.092,.041,-.342),(1.147,.134,.112,0,-.349),(1.327,.098,.076,0,-.299),(1.365,.037,.023,0,-.252)])
    if cut!=3:
        for i in range(4):
            x=-.177+i*.113
            section([(1.148+.034*i,.01,.012,x-.034,.26-1.6*x*x),(1.194+.018*i,.081,.05,x,.25-1.55*x*x),(1.285,.092,.065,x+.044,.19-x*x),(1.37,.048,.045,x+.049,.084)])
    cuts.append(bake(start,cut))
    # Four crown profiles. Prints share a fit. Keep the hairline, side
    # locks and nape visible, and gather high styles below the band.
    fits=[]
    for hat in range(4):
        start=len(objects)
        level=[1.208,1.193,1.173,1.184][hat]
        def band(x,y,z,t,j):
            front=max(0,min(1,(cos(t)-.15)*1.6))
            y-=max(0,1-j/3)*(1-front)*[.16,.325,.19,.18,.2][cut]
            return x,y+.012*sin(4*t)*(j==0),z
        section([(y,w,d,0,0) for y,w,d in [(1.167,.279,.269),(1.205,.291,.279),(1.251,.275,.267),(1.302,.237,.229),(1.351,.035,.035)]],36,band)
        for side in (-1,1):
            curl(side*.249,1.131,.089,.043,.107,.063)
            if cut==1:
                section([(y,w,d,side*x,-.018) for y,w,d,x in [(.849,.018,.05,.255),(.88,.067,.145,.239),(1.03,.051,.172,.252),(1.169,.049,.138,.248),(1.236,.023,.067,.225)]])
            if cut==2:
                y=[1.055,1.074,1.047,.995][hat]+(.022*side if hat==2 else 0)
                x=side*[.284,.279,.282,.271][hat]
                curl(x,y,-.149,.127,.123,.123)
                for i in range(5):
                    a=tau*i/5
                    curl(x+.059*cos(a),y+.056*sin(a),-.09,.068,.064,.076)
        if cut==3:
            # Stagger the second tier so curls interlock above the nape.
            for i in range(9):
                a=tau*(i+3.5)/15
                y=[1.142,1.129,1.108,1.056][hat]+.012*cos(5*a)
                curl(.231*sin(a),y,.223*cos(a),.081,.077,.081)
            for i in range(15):
                a=tau*i/15
                y=1.018+.187*max(0,cos(a))**.55+.01*sin(5*a)
                if hat==3:y-=.016*(1-cos(a))
                curl(.242*sin(a),y,.224*cos(a),.077,.072,.077)
        else:
            for i in range(4):
                x=-.167+i*.108
                y=1.144+.011*i
                section([(y,.014,.014,x-.027,.264-1.6*x*x),(y+.032,.068,.035,x,.249-1.65*x*x),(level+.048,.068,.035,x+.026,.196-x*x),(1.29,.033,.031,x+.04,.121)])
        if cut==4:
            # Tie below the crown, then sweep around one shoulder.
            y=[1.108,1.177,1.095,1.04][hat]
            x=[.154,.128,.16,.172][hat]
            curl(x,y,-.237,.088,.072,.08)
            section([(y-.31,.024,.027,.378,-.238),(y-.285,.079,.077,.346,-.26),
                     (y-.198,.128,.105,.316,-.308),(y-.112,.134,.112,x+.135,-.342),
                     (y-.025,.097,.083,x+.054,-.314),(y+.038,.034,.034,x,-.243)])
        fits.append(bake(start,cut))
    fitted.append(fits)
(root/'assets/isle/hair.json').write_text(json.dumps(cuts,separators=(',',':')))
(root/'assets/isle/hat-hair.json').write_text(json.dumps(fitted,separators=(',',':')))
