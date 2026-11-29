# 캡처 때 섞인 제미나이 반짝이 표식과 마우스 화살표를 옆 조각으로 덮는다
import sys
import numpy as np
from PIL import Image, ImageFilter
def patch(a, x0, y0, w, h, dx):
    src = a[y0:y0+h, x0-dx:x0-dx+w].copy()
    # 가장자리를 부드럽게 섞는다
    m = np.zeros((h, w), np.float32); m[3:-3, 3:-3] = 1
    m = np.asarray(Image.fromarray((m*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(3))).astype(np.float32)[..., None] / 255
    a[y0:y0+h, x0:x0+w] = (a[y0:y0+h, x0:x0+w]*(1-m) + src*m).astype(np.uint8)
for p in sys.argv[1:]:
    a = np.asarray(Image.open(p).convert('RGB')).copy()
    patch(a, 1222, 612, 70, 70, 80)
    if 'citadel' not in p:
        for (x, y) in [(388, 356), (1076, 356), (388, 730), (1076, 730)]:
            patch(a, x, y, 40, min(38, 768 - y), 44)
    Image.fromarray(a).save(p); print('cleaned', p)
