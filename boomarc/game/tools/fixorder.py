# 칸 4장이 뒤섞여 붙은 배경을 이음매가 가장 매끄러운 순서로 다시 맞춘다
import sys, itertools
import numpy as np
from PIL import Image
for p in sys.argv[1:]:
    a=np.asarray(Image.open(p).convert('RGB')).astype(np.int32)
    T=[a[0:384,0:688],a[0:384,688:1376],a[384:768,0:688],a[384:768,688:1376]]
    def cost(o):
        t=[T[i] for i in o]
        c=np.abs(t[0][:,-1]-t[1][:,0]).mean()+np.abs(t[2][:,-1]-t[3][:,0]).mean()
        c+=np.abs(t[0][-1]-t[2][0]).mean()+np.abs(t[1][-1]-t[3][0]).mean()
        return c
    best=min(itertools.permutations(range(4)),key=cost)
    print(p,best,round(cost(best),1),'was',round(cost((0,1,2,3)),1))
    if best!=(0,1,2,3):
        t=[T[i] for i in best]
        out=np.vstack([np.hstack([t[0],t[1]]),np.hstack([t[2],t[3]])]).astype(np.uint8)
        Image.fromarray(out).save(p)
