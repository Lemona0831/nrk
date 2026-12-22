"""턴제판 마검사 그림: frames/의 도트 자세 스물네 장(왼쪽을 봄, 24색, 만든 사람이 준 그림)을 한 자리에 맞추고
움직임 사이 낱장(목도리 물결, 숨, 칼이 지나간 자리)을 더해 turn/js/21-blade-sheet.js를 만든다.
실행: python tools/blade/make.py [미리 보기 png]   (numpy, Pillow)"""
import base64, glob, json, os, sys
import numpy as np
from PIL import Image,ImageDraw
HERE=os.path.dirname(os.path.abspath(__file__))
PAL=np.array([[41,36,63],[53,65,107],[61,135,150],[64,57,88],[68,87,132],[84,78,104],[94,113,160],[101,63,74],[121,46,78],[127,146,182],[138,194,206],[140,135,166],[151,99,96],[177,68,96],[177,171,196],[208,145,108],[216,212,223],[221,92,112],[232,172,150],[232,210,183],[252,245,246],[253,226,207],[255,253,248]])
rgba=lambda im: np.asarray(im.convert('RGBA')).copy()
W,H,OX,OY=190,150,104,140
O=np.array([41,36,63,255],np.uint8); 
def bb(a): ys,xs=np.where(a[...,3]>0); return a[ys.min():ys.max()+1,xs.min():xs.max()+1]
is_=lambda a,cs: np.any([(a[...,:3]==PAL[c]).all(-1) for c in cs],0)&(a[...,3]>0)
def clean(a):
    # 윤곽 밖에 홀로 남은 바탕 찌꺼기(밝은 칸 1~4개, 투명한 곳에 닿은 것)를 지운다
    m=is_(a,(9,11,14,16,20,22)); A=np.pad(a[...,3]==0,1,constant_values=True); t=A[:-2,1:-1]|A[2:,1:-1]|A[1:-1,:-2]|A[1:-1,2:]; seen=np.zeros_like(m); n=0
    for y,x in zip(*np.where(m)):
        if seen[y,x]: continue
        q=[(y,x)];seen[y,x]=1;p=[]
        while q:
            v,u=q.pop();p.append((v,u))
            for dv in(-1,0,1):
                for du in(-1,0,1):
                    V,U=v+dv,u+du
                    if 0<=V<m.shape[0] and 0<=U<m.shape[1] and m[V,U] and not seen[V,U]: seen[V,U]=1;q.append((V,U))
        if len(p)<=4 and any(t[c] for c in p):
            for c in p: a[c]=0
            n+=len(p)
    return a
def fix(k,a):
    p=lambda c,L: [a.__setitem__((y,x),[*PAL[c],255]) for x,y in L]
    cuff={(2,0):(50,70),(3,1):(50,60),(4,1):(49,69)}.get(k)
    if cuff: # 소매 끝에 비친 칼자루를 소매로 덮는다
        x0,y0=cuff
        for y in range(y0,y0+6):
            for x in range(x0,x0+4):
                if y0<y<y0+5 and a[y,x,3] and is_(a[y:y+1,x:x+1],(0,3,11))[0,0]: p(19 if x>x0 else 18,[(x,y)])
    if k==(7,1): # 맞는 얼굴: 질끈 감은 눈과 다문 입
        q=lambda L:[(x+40,y+33) for x,y in L]
        p(21,q([(x,y) for y in range(19,27) for x in range(16,25) if not(y>25 and x<19) and not (y==19 and x<18)]))
        p(0,q([(17,20),(18,21),(17,22),(24,20),(23,20),(22,21),(23,22),(24,22)])); p(7,q([(18,24),(19,25),(20,24),(21,25)])); p(18,q([(20,26),(23,25)]))
    if k in((5,1),(5,2)): # 잘린 목도리 끝에 술
        for r0 in(50,59):
            a[r0-1:r0+8,92]=0; a[r0+3,90:92]=0; p(0,[(89,r0+3)]); 
            for y in range(r0,r0+7):
                if a[y,91,3]: p(0,[(91,y)])
def far(a,m):
    # 먼 쪽 다리: 질주 두 장에서 쓴 어두운 바지와 장화 색으로
    for c,d in((5,3),(12,7),(15,12)): a[is_(a,(c,))&m]=[*PAL[d],255]
    return a
def legs(k,a):
    # 착지와 지나가기를 두 벌로: 딛는 다리가 가까운 쪽(A)과 먼 쪽(B). 질주 A · B와 이어진다
    Y,X=np.mgrid[0:a.shape[0],0:a.shape[1]]; low=Y>=82
    if k==(6,0): return far(a.copy(),low&(X>=59)),far(a.copy(),low&(X<59))
    return far(a.copy(),(Y>=88)&((X>=59)|((Y<97)&(X>=55)))),far(a.copy(),(Y>=92)&(X<58)&~((Y<97)&(X>=55)))
P={};UP={}
for f in sorted(glob.glob(HERE+'/frames/*.png')):
    q=os.path.basename(f).split('_'); k=(int(q[0]),int(q[2][0])-1); a=clean(rgba(Image.open(f))); fix(k,a); ys=np.where(a[...,3]>0)[0]; UP[k]=106-(ys.max()+1); P[k]=bb(a)
    if k in((6,0),(6,1)):
        for n,b in zip('AB',legs(k,a)): P[k+(n,)]=bb(b); UP[k+(n,)]=UP[k]
P['idle']=P[(5,0)]; UP['idle']=0
RED=(8,13,17); HAIR=(14,16); BOOT=(7,12,15); SKIN=(18,21)
def headx(a): # 앞머리부터 뒷머리까지 머리칼이 가장 넓은 줄의 가운데
    m=is_(a,(16,)); best=(0,0)
    for y in range(6,a.shape[0]-30):
        x=np.where(m[y])[0]
        if len(x)>14: best=max(best,(len(x),(x.min()+x.max())/2))
    return best[1]
def foot(a):
    m=is_(a,BOOT)[-7:]; x=np.where(m.any(0))[0]; e=x[0]
    for v in x:
        if v-e>3: break
        e=v
    return (x[0]+e)/2
# 자세마다 기준: f 앞발, h 머리. (맞춤, 옮김, 띄움)
AT={'idle':('f',0,0),(1,0):('f',0,0),(1,1):('f',0,0),(1,2):('f',0,0),(2,0):('f',0,0),(2,1):('f',0,0),(2,2):('f',0,0),(3,0):('f',0,0),(3,1):('f',0,0),(3,2):('h',-4,8),
 (4,0):('f',2,0),(4,1):('f',-4,0),(4,2):('f',0,0),(5,0):('f',0,0),(5,1):('h',-4,0),(5,2):('h',-4,0),(6,0):('h',-3,0),(6,1):('h',-3,0),(6,2):('h',2,0),(7,0):('f',0,0),(7,1):('h',4,0),(7,2):('h',0,-8),(8,0):('f',0,0),(8,1):('f',-2,0),(8,2):('f',4,0)}
C={}; HX={}
def drop(a,cells):
    for x,y in cells: a[y,x]=0
for k,a in P.items():
    m,dx,up=AT[k[:2] if len(k)==3 else k]; up+=UP[k]; h=headx(a); x0=round(OX-13-foot(a) if m=='f' else OX-1-h)+dx; c=np.zeros((H,W,4),np.uint8); y0=OY-up-a.shape[0]; w=a.shape[1]
    assert x0>=0 and x0+w<=W and y0>=0,(k,x0,w,y0); c[y0:OY-up,x0:x0+w]=a; C[k]=c; HX[k]=h+x0
def mv(a,dx,dy):
    o=np.zeros_like(a); h,w=a.shape[:2]; o[max(0,dy):h+min(0,dy),max(0,dx):w+min(0,dx)]=a[max(0,-dy):h-max(0,dy),max(0,-dx):w-max(0,dx)]; return o
def over(t,b): return np.where(t[...,3:]>0,t,b)
def scarf(a,sel):
    r=is_(a,RED)&sel; p=np.pad(r,1); near=np.zeros_like(r)
    for dy in(-1,0,1):
        for dx in(-1,0,1): near|=p[1+dy:H+1+dy,1+dx:W+1+dx]
    return r|(near&(a[...,:3]==O[:3]).all(-1)&(a[...,3]>0)&sel)
def flow(k,ph,A=1.6,a=None):
    # 옆으로 날리는 목도리: 끝으로 갈수록 크게 물결친다
    a=(C[k] if a is None else a); X=np.arange(W)-HX[k]; d=1 if is_(a,RED)[:,int(HX[k])+22:].sum()>is_(a,RED)[:,:int(HX[k])-22].sum() else -1
    sel=np.broadcast_to(X*d>19,(H,W)); m=scarf(a,sel); lay=np.where(m[...,None],a,0); b=np.where(m[...,None],0,a); o=np.zeros_like(a)
    for x in range(W):
        t=X[x]*d-19
        if t>0: s=int(round(A*min(1,t/16)*np.sin(ph-t*.16))); o[:,x]=np.roll(lay[:,x],s,0)
    return over(o,b)
def hang(k,ph,y0,A=1.1,a=None):
    # 늘어진 목도리: 아래로 갈수록 옆으로 흔들린다
    a=(C[k] if a is None else a); Y,X=np.mgrid[0:H,0:W]; sel=(Y>y0)&(X>HX[k]+8); m=scarf(a,sel); lay=np.where(m[...,None],a,0); b=np.where(m[...,None],0,a); o=np.zeros_like(a)
    for y in range(y0,H):
        s=int(round(A*min(1,(y-y0)/18)*np.sin(ph-(y-y0)*.09))); o[y]=np.roll(lay[y],s,0)
    r=over(o,b); q=m&(r[...,3]==0); L=np.pad(b[...,3]>0,1)[1:-1,:-2]; r[q&L]=O; return r
def sink(a,y,n=1): # y줄에서 n칸 눌러 숨을 쉰다
    o=a.copy(); o[n:y+n]=a[:y]; o[:n]=0; return o
S1,S2,S3=[np.array(c,np.uint8) for c in((255,253,248,255),(190,204,255,255),(104,112,214,255))]
def smear(c,R0,R1,a0,a1,th=17,sq=1.0):
    # 칼끝이 지나간 자리: a0에서 a1로 갈수록 두꺼워지는 초승달
    Y,X=np.mgrid[0:H,0:W]; dx=X-c[0]; dy=(Y-c[1])/sq; r=np.hypot(dx,dy); an=np.degrees(np.arctan2(dy,dx)); t=((an-a0)*np.sign(a1-a0))%360/abs(a1-a0); R=R0+(R1-R0)*t; q=(R-r)/np.maximum(th*np.sin(np.clip(t,0,1)*np.pi*.62)**1.0,.01); o=np.zeros((H,W,4),np.uint8); ok=(t<=1)&(q>=0)&(q<1)
    o[ok]=S3; o[ok&(q<.62)]=S2; o[ok&(q<.34)]=S1; return o
def tip(a,fn): ys,xs=np.where(a[...,3]>0); i=fn(xs,ys); return xs[i],ys[i]
F={}
# 대기: 원본 도트 그대로, 숨과 목도리만
WA=OY-22; F['idle']=[sink(hang('idle',2*np.pi*i/8,OY-42),WA,1 if 3<=i<=6 else 0) for i in range(8)]
F['run']=[flow((6,0,'A'),0),flow((6,1,'A'),1),flow((5,1),2.1),flow((6,0,'B'),3.1),flow((6,1,'B'),4.2),flow((5,2),5.2)]
F['crouch']=[mv(C[(3,0)],2,0)]
F['dash']=[flow((5,1+i//2),2*np.pi*i/4,2) for i in range(4)]
F['skid']=[flow((6,2),i*1.8) for i in range(3)]
# 내려 베기
def ar(c,a,fn): x,y=tip(a,fn); return float(np.hypot(x-c[0],y-c[1])),float(np.degrees(np.arctan2(y-c[1],x-c[0])))
LF=lambda xs,ys:xs.argmin(); TP=lambda xs,ys:ys.argmin(); RT=lambda xs,ys:xs.argmax()
sh=(OX-6,OY-40); t12=ar(sh,C[(1,1)],RT); t13=ar(sh,C[(1,2)],TP); t20=ar(sh,C[(2,0)],LF); t21=ar(sh,C[(2,1)],LF); fl=lambda t:-(360-t[1]) if t[1]>0 else t[1]
F['slashW']=[C[(1,0)],mv(flow((1,1),0),2,0),mv(flow((1,1),1.5),3,0),mv(flow((1,1),3),3,0)]
F['slashS']=[over(C[(1,2)],smear(sh,t12[0],t13[0],t12[1],t13[1],20)),mv(over(smear(sh,t13[0],t20[0],t13[1],fl(t20),26),flow((2,0),0,2)),-3,0)]
F['slashH']=[mv(over(smear(sh,t20[0]+2,t21[0],fl(t20)+50,fl(t21),22),flow((2,1),0,2)),-4,0),mv(over(smear(sh,t20[0],t21[0],fl(t20)-8,fl(t21),9),flow((2,1),1.2,2)),-4,0)]
F['slashA']=[mv(flow((2,1),2.4+i*1.3,1.8),-4,0) for i in range(4)]+[C[(2,2)]]
# 올려 베기
r0=ar(sh,C[(3,1)],LF); s2=(OX-6,OY-52); r1=ar(s2,C[(3,1)],LF); r2=ar(s2,C[(3,2)],TP); a1=r1[1]%360; a2=r2[1]%360
F['riseW']=[C[(3,0)],mv(C[(3,0)],1,0)]
F['riseS']=[mv(over(smear((sh[0],sh[1]-2),50,r0[0],40,r0[1]%360,24),C[(3,1)]),-2,0)]
F['riseH']=[over(C[(3,2)],smear(s2,r1[0],r2[0],a1,a2,26)),mv(over(C[(3,2)],smear(s2,r2[0],r2[0],a1+45,a2,10)),0,-2)]
F['riseA']=[mv(C[(3,2)],0,-3),mv(C[(3,2)],0,-2),mv(C[(3,2)],0,1),mv(C[(3,2)],0,5),sink(C[(4,2)],OY-20,2),C[(4,2)]]
# 꿰뚫기
def lance(a,L,k):
    o=np.zeros((H,W,4),np.uint8); x,y=tip(a,lambda xs,ys:xs.argmin()); 
    for i,(dy,l,s,c) in enumerate(((0,L,0,S1),(-1,L-6,4,S1),(1,L-6,4,S1),(-2,L-12,14,S2),(2,L-12,14,S2),(-4,L-22,24,S3),(4,L-22,24,S3),(-9,18,40,S2),(8,22,34,S3))):
        x0=max(0,x-12+s-k); o[y+dy,x0:min(W,x0+max(0,l))]=c
    return over(o,a) if k==0 else over(a,o)
t0=mv(flow((4,1),0,2),-6,0); t1=mv(flow((4,1),1.4,2),-6,0)
F['thrustW']=[C[(4,0)],mv(hang((4,0),1,OY-50),3,0),mv(hang((4,0),2.4,OY-50),4,0)]
F['thrustH']=[lance(t0,74,0),lance(t1,48,6)]
F['thrustA']=[mv(flow((4,1),2.8+i*1.3,1.8),-6,0) for i in range(3)]+[C[(4,2)]]
F['hop']=[mv(flow((7,2),i*1.3),0,d) for i,d in enumerate((0,-5,-7,-5,0))]
F['land']=[sink(C[(2,2)],OY-9,2),sink(C[(2,2)],OY-9,1)]
F['guard']=[flow((7,0),2*np.pi*i/4,1.3) for i in range(4)]
F['hurt']=[mv(flow((7,1),i*1.6),4-i,0) for i in range(3)]
F['cast']=[flow((8,0),2*np.pi*i/4,1.5) for i in range(4)]
F['down']=[flow((7,1),0),sink(C[(8,1)],OY-14,2),C[(8,1)]]
F['win']=[sink(hang((8,2),2*np.pi*i/4,OY-48),OY-24,1 if i in(1,2) else 0) for i in range(4)]
# 낱장마다 보이는 시간(ms). loop는 되풀이, 아니면 마지막 장에서 멈춘다
D={'idle':[150]*8,'run':[75,75,100]*2,'crouch':[140],'dash':[55]*4,'skid':[90]*3,'hop':[70]*5,'land':[70,90],'guard':[130]*4,'hurt':[90]*3,'cast':[110]*4,'down':[160,120,999],'win':[180]*4,
 'slash':[70,60,50,50,30,40,45,45,80,90,100,140,999],'rise':[90,90,35,45,45,60,70,50,40,70,999],'thrust':[80,80,110,45,45,80,90,140,999]}
SEQ={'slash':['slashW','slashS','slashH','slashA'],'rise':['riseW','riseS','riseH','riseA'],'thrust':['thrustW','thrustH','thrustA']}
LOOP=['idle','run','dash','guard','cast','win']; clips={}; fr=[]
for n,d in D.items():
    L=sum((F[q] for q in SEQ.get(n,[n])),[]); assert len(L)==len(d),(n,len(L),len(d)); clips[n]={'at':len(fr),'ms':d}; 
    if n in LOOP: clips[n]['loop']=1
    fr+=L
# 낱장마다 그림이 있는 네모와 (색 번호, 길이) 줄임으로 적는다. 색 0은 빈 칸
cols=sorted({tuple(c) for f in fr for c in f[f[...,3]>0][:,:3].tolist()}); no={c:i+1 for i,c in enumerate(cols)}; out=bytearray(); assert len(cols)<256
for f in fr:
    ys,xs=np.where(f[...,3]>0); x0,y0,x1,y1=xs.min(),ys.min(),xs.max()+1,ys.max()+1; out+=bytes([x0,y0,x1-x0,y1-y0])
    v=[no[tuple(c[:3])] if c[3] else 0 for c in f[y0:y1,x0:x1].reshape(-1,4).tolist()]; i=0
    while i<len(v):
        n=1
        while i+n<len(v) and n<255 and v[i+n]==v[i]: n+=1
        out+=bytes([v[i],n]); i+=n
J={'w':W,'h':H,'ox':OX,'oy':OY,'n':len(fr),'pal':['#%02x%02x%02x'%c for c in cols],'clips':clips}
open(os.path.join(HERE,'../../turn/js/21-blade-sheet.js'),'w').write("/* 마검사 그림. tools/blade/make.py가 만든다: 손으로 고치지 않는다 */\n'use strict';\nconst BLADE_SHEET = "+json.dumps(J,separators=(',',':'))+";\nBLADE_SHEET.data = '"+base64.b64encode(out).decode()+"';\n")
print(len(fr),'장',len(cols),'색',len(out),'바이트',{n:(c['at'],len(c['ms'])) for n,c in clips.items()})
if len(sys.argv)>1:
    CO=10; T=Image.new('RGB',(CO*W,-(-len(fr)//CO)*H),(70,66,96)); d=ImageDraw.Draw(T)
    for i,f in enumerate(fr): g=Image.fromarray(f); T.paste(g,(i%CO*W,i//CO*H),g)
    for n,c in clips.items(): d.text((c['at']%CO*W+4,c['at']//CO*H+3),n,fill=(255,255,0))
    T.save(sys.argv[1])
