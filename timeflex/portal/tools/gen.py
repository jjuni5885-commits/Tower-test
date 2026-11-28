# en_*.tsv → i18n_tf_en.js (타임플렉스 영어 사전). ID 줄은 miss0.json 순번과 앞 글자를 대조
import json, re, sys, subprocess
M = json.load(open('miss0.json'))['miss']
rows, bad, seen = [], [], {}
HAN = re.compile(r'[ᄀ-ᇿㄱ-ㆎ가-힣]')
for fn in sys.argv[2:]:
    for n, line in enumerate(open(fn, encoding='utf8'), 1):
        line = line.rstrip('\n')
        if not line.strip(): continue
        p = line.split('\t')
        if len(p) != 3: bad.append('%s:%d 칸 수 %d' % (fn, n, len(p))); continue
        a, b, en = p
        if a in ('K', 'O'): ko = b
        else:
            i = int(a); ko = M[i]['s'].strip()
            if not ko.startswith(b.rstrip() if b.strip() else b): 
                if not ko.startswith(b): bad.append('%s:%d ID %d 앞글자 다름: %r vs %r' % (fn, n, i, b, ko[:6])); continue
        if HAN.search(en): bad.append('%s:%d 영어에 한글: %s' % (fn, n, en))
        if '·' in en: bad.append('%s:%d 가운데 점' % (fn, n))
        ph = lambda x: sorted(re.findall(r'\{(\d|s|t)\}', x))
        if ph(ko) != ph(en): bad.append('%s:%d 자리표시 다름: %s / %s' % (fn, n, ko, en))
        if ko in seen and seen[ko] != en: bad.append('%s:%d 같은 원문 다른 번역: %s' % (fn, n, ko))
        seen[ko] = en; rows.append([ko, en, a == 'O'])
# 이미 사전에 있는 원문은 뺌
js = r"""
const fs=require('fs'),vm=require('vm');const c={};vm.createContext(c);let s='';
['i18n_data.js','i18n_v13_ui.js','i18n_v13_maps.js','i18n_v20.js'].forEach(f=>s+=fs.readFileSync(process.argv[1]+'/'+f,'utf8')+'\n');
vm.runInContext(s+';this.K=I18N_ROWS.map(r=>r[0]);',c);console.log(JSON.stringify(c.K));"""
K = set(json.loads(subprocess.run(['node', '-e', js, sys.argv[1]], capture_output=True, text=True).stdout))
uniq, dup = [], 0
done = set()
for ko, en, ov in rows:
    if (ko in K and not ov) or ko in done: dup += 1; continue
    done.add(ko); uniq.append([ko, en])
out = '// ===== i18n_tf_en.js : 타임플렉스 포털판 영어 사전 (한국어 원문 → 영어) =====\n// 다른 언어 칸은 비워 둠(포털판은 한국어와 영어만). 만든 곳: work/scan/gen.py\nI18N_ROWS.push.apply(I18N_ROWS, [\n' + ',\n'.join('  ' + json.dumps(r, ensure_ascii=False) for r in uniq) + '\n]);\n'
open(sys.argv[1] + '/i18n_tf_en.js', 'w', encoding='utf8').write(out)
print('rows', len(rows), 'written', len(uniq), 'skipped(existing/dup)', dup)
print('\n'.join(bad) if bad else 'no errors')
