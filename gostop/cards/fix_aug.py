import cv2, numpy as np
from PIL import Image
def hill(fn,out,d,geese=None):
    im=np.array(Image.open(fn).convert('RGBA')); H,W=im.shape[:2]
    x0,x1,y0,y1=38,581,43,966
    if geese:  # 기러기를 조금 줄여 위 오른쪽으로 붙임
        yb=520; reg=im[y0+10:yb, x0+10:x1-9].copy(); hmask=np.zeros(reg.shape[:2],bool)
        rgb=reg[...,:3].astype(int); blk=(rgb.sum(2)<120).astype(np.uint8)
        nc,lab=cv2.connectedComponents(blk,8)
        # 언덕(아래쪽에 닿는 검정)은 빼고 기러기만
        for l in set(lab[-1,:])-{0}: hmask|=(lab==l)
        reg[hmask]=(255,255,255,255)
        im[y0+5:yb, x0+5:x0+10]=(255,255,255,255); im[y0+5:yb, x1-9:x1-4]=(255,255,255,255); im[y0+5:y0+10, x0+46:x1-46]=(255,255,255,255)
        h,w=reg.shape[:2]; sm=cv2.resize(reg,(int(w*geese),int(h*geese)),interpolation=cv2.INTER_AREA)
        im[y0+10:yb, x0+10:x1-9][~hmask]=(255,255,255,255)
        im[y0+10:y0+10+sm.shape[0], x1-9-sm.shape[1]:x1-9]=sm
    rgb=im[...,:3].astype(int)
    blk=(rgb.sum(2)<120).astype(np.uint8)
    inner=np.zeros((H,W),np.uint8); inner[y0+6:y1-6, x0+8:x1-8]=1
    nc,lab=cv2.connectedComponents(blk*inner,8)
    hm=np.zeros((H,W),bool)
    for l in set(lab[y1-8, x0+8:x1-8])-{0}: hm|=(lab==l)
    hm[:, x0:x0+9]=hm[:, x0+9:x0+10]; hm[:, x1-9:x1+1]=hm[:, x1-10:x1-9]
    sh=np.zeros_like(hm); sh[:H-d]=hm[d:]; sh[H-d-200:y1]|=hm[H-d-200:y1]
    sh|= (np.cumsum(sh,0)>0)&(np.arange(H)[:,None]<y1)
    white=~((rgb[...,0]>180)&(rgb[...,1]<110))&(np.arange(H)[:,None]>y0)&(np.arange(H)[:,None]<y1+2)&(np.arange(W)[None,:]>x0-4)&(np.arange(W)[None,:]<x1+4)
    im[sh&white]=(0,0,0,255)
    # 안쪽 테두리 선 다시 긋기
    X0,X1,Y0,Y1,r=37.8,581.4,43.2,966.0,42.0; pts=[]
    for cx,cy,a0 in ((X1-r,Y0+r,-90),(X1-r,Y1-r,0),(X0+r,Y1-r,90),(X0+r,Y0+r,180)):
        for a in np.linspace(a0,a0+90,24): pts.append((cx+r*np.cos(np.radians(a)),cy+r*np.sin(np.radians(a))))
    cv2.polylines(im,[np.round(np.array(pts)*16).astype(np.int32)],True,(0,0,0,255),7,cv2.LINE_AA,4)
    Image.fromarray(im).save(out)
hill('Hwatu_August_Kasu_1.png','n30.png',100); hill('Hwatu_August_Kasu_2.png','n31.png',62); hill('Hwatu_August_Tane.png','n29.png',92,geese=0.86)
ims=[Image.open(f).resize((258,420),Image.LANCZOS) for f in ('Hwatu_August_Hikari.png','n29.png','n30.png','n31.png')]
c=Image.new('RGBA',(258*4,420),(40,120,80,255))
for k,m in enumerate(ims): c.paste(m,(k*258,0),m)
c.save('chk8.png')
