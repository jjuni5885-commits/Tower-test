# 2월 피: 굵은 매화 줄기를 실제 화투처럼 가는 가지로
import cv2, numpy as np
from PIL import Image
from skimage.morphology import skeletonize
for fn,out in (('Hwatu_February_Kasu_1','n6'),('Hwatu_February_Kasu_2','n7')):
    im=np.array(Image.open(fn+'.png').convert('RGBA')); rgb=im[...,:3].astype(int); H,W=rgb.shape[:2]
    inner=np.zeros((H,W),bool); inner[int(8.0*6):int(160.3*6), int(7.2*6):int(96*6)]=True
    B=((rgb.sum(2)<200)&inner).astype(np.uint8)
    D=cv2.distanceTransform(B,cv2.DIST_L2,5)
    thick=(D>11).astype(np.uint8)                  # 줄기 같은 굵은 곳만
    nc,lab,st,_=cv2.connectedComponentsWithStats(thick,8)
    zone=np.zeros((H,W),np.uint8)
    for i in range(1,nc):
        if st[i,cv2.CC_STAT_AREA]>200: zone|=(lab==i).astype(np.uint8)
    # 굵은 곳 근처의 검정 덩어리(줄기 전체)
    zone=cv2.dilate(zone,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(25,25)))&B
    sk=skeletonize(B>0).astype(np.uint8)
    keep=cv2.dilate(sk,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(19,19)))&B
    col=((rgb[...,0]>150)&(rgb[...,1]<120))|((rgb[...,0]>200)&(rgb[...,1]>180)&(rgb[...,2]<120))
    keep|=cv2.dilate(col.astype(np.uint8),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(15,15)))&B   # 꽃 테두리는 지키기
    rem=(zone>0)&(keep==0)
    # 잘려 떨어진 작은 점은 같이 지움
    nb,lb,sb,_=cv2.connectedComponentsWithStats(((B>0)&~rem).astype(np.uint8),8)
    for i in range(1,nb):
        if sb[i,cv2.CC_STAT_AREA]<400 and (zone[lb==i]>0).mean()>0.2: rem|=(lb==i)
    res=im.copy(); res[rem]=(255,255,255,255)
    # 지운 자리 둘레에 남은 회색 테두리도 지움(빨강, 노랑 꽃은 그대로)
    near=cv2.dilate(rem.astype(np.uint8),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(9,9)))>0
    mx=rgb.max(2); mn=rgb.min(2); gray=(mx-mn<40)&(B==0)
    res[near&gray]=(255,255,255,255)
    Image.fromarray(res).save(out+'.png')
ims=[Image.open(f).resize((258,420),Image.LANCZOS) for f in ('Hwatu_February_Kasu_1.png','n6.png','Hwatu_February_Kasu_2.png','n7.png')]
c=Image.new('RGBA',(258*4,420),(40,120,80,255))
for k,m in enumerate(ims): c.paste(m,(k*258,0),m)
c.save('chkfeb.png')
