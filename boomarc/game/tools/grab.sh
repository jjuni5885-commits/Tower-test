#!/bin/bash
# 마지막으로 저장된 칸 4장을 붙여 assets/raw/<이름>.png로 (같은 밀리초 파일이 있어 순서는 이음매로 다시 맞춤)
D=/root/.claude/projects/-home-user/0fdbd09c-26a0-5f6a-b783-da7618e5c4fc/tool-results
F=$(for f in $D/mcp-claude-in-chrome-blob-*.png; do echo "$(stat -c %.9Y "$f") $f"; done | sort -n | tail -${2:-4} | cut -d' ' -f2)
python3 "$(dirname $0)/assemble.py" assets/raw/$1.png ${3:-1376} ${4:-768} $F
python3 "$(dirname $0)/fixorder.py" assets/raw/$1.png
