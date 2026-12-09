import cv2, numpy as np, sys
from PIL import Image
S=6
def reshape(fn, out, mode):
    im=np.array(Image.open(fn).convert('RGBA')); rgb=im[...,:3].astype(int); H,W=rgb.shape[:2]
    inner=np.zeros((H,W),bool); inner[int(8.5*S):int(160*S), int(7.5*S):int(95.7*S)]=True
    black=(rgb.sum(2)<150)&inner
    red=(rgb[...,0]>200)&(rgb[...,1]<90)&(rgb[...,2]<90)&inner
    res=im.copy(); n=0
    for mask,col in ((black,(0,0,0)),(red,(239,29,30))):
        if mode=='apr' and col!=(0,0,0): continue
        m=mask.astype(np.uint8)
        R_=1.45
        k=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(int(2*R_*S)|1,int(2*R_*S)|1))
        er=cv2.erode(m,k)
        opd=cv2.dilate(er,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(int(2*(R_+0.9)*S)|1,int(2*(R_+0.9)*S)|1)))
        keep=black&(opd==0) if col==(0,0,0) else black
        nc,lab,st,cen=cv2.connectedComponentsWithStats(er,8)
        todo=[]
        for i in range(1,nc):
            ys,xs=np.nonzero(lab==i)
            if len(xs)<8: continue
            pts=np.stack([xs,ys],1).astype(float); c=pts.mean(0); u,sv,vt=np.linalg.svd(pts-c,full_matrices=False)
            pr=(pts-c)@vt.T; L=(pr[:,0].max()-pr[:,0].min())/S+2*R_; Wd=(pr[:,1].max()-pr[:,1].min())/S+2*R_
            if not (5.5<L<(13.5 if mode=="jul" else 10.8) and 3<Wd<9.5 and L/Wd<2.6): continue
            todo.append((i,c,vt[0],L,Wd))
        for i,c,ax,L,Wd in todo:
            zone=cv2.dilate((lab==i).astype(np.uint8),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(int(2*(R_+1.0)*S)|1,int(2*(R_+1.0)*S)|1)))>0
            near=(np.abs(rgb-np.array(col)).sum(2)<380) if col!=(0,0,0) else (rgb.sum(2)<600)&(rgb[...,0]-rgb[...,2]<60)
            res[zone&near&~keep&inner]=(255,255,255,255)
        for i,c,ax,L,Wd in todo:
            ang=np.degrees(np.arctan2(ax[1],ax[0])); n+=1
            if mode=='jul':
                a=L*S*0.60; b=Wd*S*0.33   # 길고 뾰족한 잎
                t=np.linspace(-1,1,40); up=np.stack([a*t, b*(1-t*t)],1); dn=np.stack([a*t[::-1], -b*(1-t[::-1]**2)],1)
                poly=np.concatenate([up,dn]); R=np.array([[ax[0],ax[1]],[-ax[1],ax[0]]]); poly=poly@R+c
                cv2.fillPoly(res,[np.round(poly*16).astype(np.int32)],col+(255,),cv2.LINE_AA,4)
            else:
                cv2.ellipse(res,(int(c[0]*16),int(c[1]*16)),(int(L*S*0.5*16),int(min(Wd*S*0.6,L*S*0.38)*16)),ang,0,360,col+(255,),-1,cv2.LINE_AA,4)
    Image.fromarray(res).save(out); print(fn,n)
for fn,out,mode in [('Hwatu_July_Tane','n24','jul'),('Hwatu_July_Tanzaku','n25','jul'),('Hwatu_July_Kasu_1','n26','jul'),('Hwatu_July_Kasu_2','n27','jul'),
                    ('Hwatu_April_Tane','n12','apr'),('Hwatu_April_Tanzaku','n13','apr'),('Hwatu_April_Kasu_1','n14','apr'),('Hwatu_April_Kasu_2','n15','apr')]:
    reshape(fn+'.png',out+'.png',mode)
ims=[Image.open(f'n{i}.png').resize((258,420),Image.LANCZOS) for i in (24,25,26,27,12,13,14,15)]
c=Image.new('RGBA',(258*4,840),(40,120,80,255))
for k,m in enumerate(ims): c.paste(m,((k%4)*258,(k//4)*420),m)
c.save('chk.png')
