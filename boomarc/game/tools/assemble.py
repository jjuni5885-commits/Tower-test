# 브라우저에서 688x384 칸으로 잘라 저장한 제미나이 그림을 다시 한 장으로 붙인다
# 사용: python3 tools/assemble.py <출력.png> <원본폭> <원본높이> <칸0> <칸1> ... (가로 먼저)
import sys
from PIL import Image
out,W,H=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); tiles=sys.argv[4:]
TW,TH=688,384; cols=(W+TW-1)//TW
im=Image.new('RGB',(W,H))
for i,p in enumerate(tiles):
    t=Image.open(p).convert('RGB'); x=(i%cols)*TW; y=(i//cols)*TH
    im.paste(t.crop((0,0,min(TW,W-x),min(TH,H-y))),(x,y))
im.save(out); print(out,im.size)
