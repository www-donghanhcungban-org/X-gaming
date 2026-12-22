"""Generate a stand-alone edition. Pass --full to embed every fallback MP3."""
import base64
import json
from pathlib import Path
import re
import sys

def text(path):
    return Path(path).read_text(encoding='utf8')

def data(path):
    return base64.b64encode(Path(path).read_bytes()).decode()

def inline(match):
    name = match.group(1)
    body = text(name)
    if name == 'sounds.js':
        body = body.replace("offline=location.protocol==='file:'", "offline=true")
        body = body.replace("if(!packs[key])await load('voice/'+key+'.js');", "")
    assert '</script' not in body.lower()
    return '<script>'+body+'</script>'

html = text('index.html')
css = text('island.css')
for image in ['world.webp','friends.webp']:
    css = css.replace('"'+image+'"','"data:image/webp;base64,'+data(image)+'"')
html = re.sub(r'<link rel="stylesheet" href="island.css[^"]*">',lambda _: '<style>'+css+'</style>',html)
html = re.sub(r'<script src="([^"?]+)(?:\\?[^"]*)?"></script>',inline,html)
assert '<script src=' not in html
courses = json.loads(text('words.js').strip()[16:-1])
supplement = json.loads(text('lexicon.js').split('const bonusWords = ')[1].strip()[:-1])
words = [w[0] for _,rows in courses.values() for w in rows]+[w[0] for w in supplement]
game = text('island.js')
island = {i for i,w in enumerate(words) if re.search(r'(?<![A-Za-z])'+re.escape(w)+r'(?![A-Za-z])',game)}
assert len(island)>90
extra = [text('family.js')]
for file in sorted(Path('voice').glob('*.js')):
    if '--full' in sys.argv:
        extra.append(text(file))
    else:
        key = file.stem
        n = 48 if key.startswith('s') else 144
        start = int(key[1:])*n
        if not any(start <= pos < start+n for pos in island):
            continue
        clips = json.loads(text(file).split('=',1)[1].strip()[:-1])
        subset = {i:clip for i,clip in enumerate(clips) if start+i in island}
        extra.append('DHCBVoice.packs.'+key+'='+json.dumps(subset)+';')
assert not any('</script' in piece.lower() for piece in extra)
html = html.replace('</html>', '<script>'+'\n'.join(extra)+'</script>\n</html>')
Path('Dao-Tu-Vung.html').write_text(html+'\n<!-- DHCB curriculum\n'+text('DHCB-LICENSE.txt')+'-->\n',encoding='utf8')
print('Embedded dictionary and',len(island) if '--full' not in sys.argv else 'all', 'word/example pairs')
