#!/bin/sh
# gamekit 준비(클라우드 세션마다 한 번, 1분 안쪽). rembg(AI 배경 지우기)는 필요할 때만: sh gamekit/setup.sh rembg
PWV=$(node -e "console.log(require('playwright/package.json').version)" 2>/dev/null)
pip install -q scipy numpy pillow "playwright${PWV:+==$PWV}" 2>&1 | grep -v -i warning
[ "$1" = rembg ] && pip install -q "rembg[cpu]" 2>&1 | grep -v -i warning
which ffmpeg >/dev/null || echo "ffmpeg 없음: apt-get install -y ffmpeg"
python3 -c "import playwright, scipy; print('gamekit 준비됨')"
