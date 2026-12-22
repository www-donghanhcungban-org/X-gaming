"""Extract literal word records from DHCB's handcrafted curriculum without executing TypeScript."""
import ast, json, re, sys
from pathlib import Path

source = Path(sys.argv[1]).read_text(encoding='utf8')
groups = {}
string = r"""(?:'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*")"""
entry = re.compile(r'\bw\(\s*' + r'\s*,\s*'.join(['('+string+')']*5) + r'\s*,?\s*\)')
for section in re.split(r"^    id: '",source,flags=re.M)[1:]:
    key = section.split("'")[0]
    if key == 'letters':
        continue
    title = re.search(r'titleVi: ('+string+')',section)
    words = []
    for record in entry.findall(section):
        word, pos, vi, en_example, vi_example = map(ast.literal_eval,record)
        words.append([word,vi,en_example,vi_example])
    assert len(words) >= 10 and len(words)==len(re.findall(r'\bw\(',section)), (key,len(words),section.count('w('))
    groups[key] = [ast.literal_eval(title[1]),words]
assert len(groups)>=88
print(len(groups),sum(len(x[1]) for x in groups.values()))
Path('words.js').write_text('const courses = '+json.dumps(groups,ensure_ascii=False,separators=(',',':')).replace(']],"',']],\n"')+';\n',encoding='utf8')
