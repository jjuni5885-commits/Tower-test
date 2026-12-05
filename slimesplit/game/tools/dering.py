# v1 시트에서 흰 마디 호를 지운다(마디는 코드로 정확히 그림). 결과: art_raw/v1_*_clean.png
import sys
from PIL import Image
import numpy as np

def blobs(al):
    cols = al.any(axis=0); runs=[]; inside=False; s=0
    for x,v in enumerate(cols):
        if v and not inside: inside, s = True, x
        if not v and inside:
            inside=False
            if x-s>20: runs.append((s,x))
    res=[]
    for x0,x1 in runs:
        ys=np.where(al[:,x0:x1].any(axis=1))[0]; res.append((x0,ys[0],x1,ys[-1]+1))
    return res

def fill(a, mask, it=400):
    a=a.copy(); known=~mask
    for _ in range(it):
        if known.all(): break
        acc=np.zeros_like(a); cnt=np.zeros(mask.shape)
        for dy,dx in ((1,0),(-1,0),(0,1),(0,-1),(1,1),(-1,-1),(1,-1),(-1,1)):
            sh=np.roll(np.roll(a,dy,0),dx,1); k=np.roll(np.roll(known,dy,0),dx,1)
            acc+=sh*k[...,None]; cnt+=k
        new=(~known)&(cnt>0)
        a[new]=acc[new]/cnt[new][:,None]; known=known|new
    return a

for side,path in enumerate(sys.argv[1:3]):
    im=np.asarray(Image.open(path).convert('RGB')).astype(np.float32)
    r,g,b=im[...,0],im[...,1],im[...,2]
    al=~((r>200)&(b>200)&(g<90))
    out=im.copy()
    for (x0,y0,x1,y1) in blobs(al):
        w=x1-x0; h=y1-y0
        sub=im[y0:y1,x0:x1]; R,G,B=sub[...,0],sub[...,1],sub[...,2]
        if side==0: core=(R<120)&(G>200)&(B>220)
        else: core=(R>240)&(G>130)&(G<235)&(B<110)&(np.abs(np.mgrid[0:h,0:w][0]-h*0.47)<h*0.2)
        yy,xx=np.mgrid[0:h,0:w]
        cen=core&(np.abs(xx-w/2)<w*0.2)
        cy,cx=(yy[cen].min()+yy[cen].max())/2,(xx[cen].min()+xx[cen].max())/2
        d=np.hypot(xx-cx,yy-cy)
        mn=np.minimum(np.minimum(R,G),B); mx=np.maximum(np.maximum(R,G),B)
        white=(mn>165)&(mx-mn<90)
        m=white&(d>w*0.1)&(d<w*(0.33 if side==0 else 0.36))
        # 1px 넓히기
        m2=m.copy()
        for dy,dx in ((1,0),(-1,0),(0,1),(0,-1),(1,1),(-1,-1),(1,-1),(-1,1)): m2|=np.roll(np.roll(m,dy,0),dx,1)
        m2&=(d<w*0.39)
        out[y0:y1,x0:x1]=fill(sub,m2)
        print(side,(x0,y0,w,h),'core',round(cx/w,3),round(cy/h,3),'masked',int(m2.sum()))
    Image.fromarray(out.astype(np.uint8)).save(path.replace('.png','_clean.png'))
