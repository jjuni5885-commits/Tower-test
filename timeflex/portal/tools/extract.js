// 소스의 한글 문자열(따옴표, 템플릿 조각)을 모은다: node extract.js <src폴더> > lits.json
const fs = require('fs'), path = require('path');
const acorn = require('/home/claude/work/tools/node_modules/acorn');
const walk = require('/home/claude/work/tools/node_modules/acorn-walk');
const SRC = process.argv[2];
const HAN = /[ᄀ-ᇿㄱ-ㆎ가-힣]/;
const out = [];
for (const f of fs.readdirSync(SRC).filter(f => f.endsWith('.js') && !/^i18n/.test(f)).sort()) {
  const code = fs.readFileSync(path.join(SRC, f), 'utf8');
  let ast;
  try { ast = acorn.parse(code, { ecmaVersion: 2022, locations: true, sourceType: 'script' }); } catch (e) { console.error('parse fail', f, e.message); continue; }
  walk.full(ast, n => {
    if (n.type === 'Literal' && typeof n.value === 'string' && HAN.test(n.value)) out.push({ f, l: n.loc.start.line, s: n.value, k: 'lit' });
    if (n.type === 'TemplateElement' && HAN.test(n.value.cooked || '')) out.push({ f, l: n.loc.start.line, s: n.value.cooked, k: 'tpl' });
  });
}
process.stdout.write(JSON.stringify(out));
