from pathlib import Path

html = Path('index.html').read_text(encoding='utf8')
for name in ['words.js', 'voice.js', 'landscapes.js', 'game.js', 'sounds.js', 'island.js']:
    script = Path(name).read_text(encoding='utf8')
    if name == 'voice.js':
        script += ''.join(Path(f'audio/{i}.js').read_text() for i in range(15))
    assert '</script' not in script.lower()
    html = html.replace(f'<script src="{name}"></script>', f'<script>{script}</script>')
license_text = Path('DHCB-LICENSE.txt').read_text(encoding='utf8')
Path('Dao-Tu-Vung.html').write_text(html + '\n<!-- DHCB curriculum\n' + license_text + '-->\n',encoding='utf8')
