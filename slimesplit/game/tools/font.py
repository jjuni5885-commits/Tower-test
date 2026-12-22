# 제목, 단추용 글꼴(Black Han Sans, SIL OFL 1.1)을 게임에 나오는 글자만 잘라 src/render/font_data.ts로
# 쓰는 법: python3 tools/font.py <BlackHanSans-Regular.ttf>   (pip install fonttools brotli)
# 새 한글 문구를 i18n.ts에 넣었으면 다시 돌린다. 없는 글자는 기기 글꼴로 나온다(깨지지는 않음)
import sys, io, base64, re
from fontTools.ttLib import TTFont
from fontTools import subset
text = open('src/core/i18n.ts', encoding='utf8').read()
chars = set(ch for ch in text if 0xAC00 <= ord(ch) <= 0xD7A3) | set(chr(c) for c in range(32, 127)) | set('★·▶')
o = subset.Options(); o.flavor = 'woff2'; o.layout_features = []; o.hinting = False; o.desubroutinize = True
ft = TTFont(sys.argv[1]); s = subset.Subsetter(o); s.populate(text=''.join(sorted(chars))); s.subset(ft)
ft.flavor = 'woff2'; b = io.BytesIO(); ft.save(b)
open('src/render/font_data.ts', 'w').write("// tools/font.py가 만든 파일. Black Han Sans (c) 2015 The Black Han Sans Project Authors, SIL Open Font License 1.1\nexport const FONT = 'data:font/woff2;base64," + base64.b64encode(b.getvalue()).decode() + "';\n")
print('chars', len(chars), 'bytes', len(b.getvalue()))
