from pathlib import Path

html = Path('index.html').read_text(encoding='utf8')
for name in ['words.js', 'game.js']:
    script = Path(name).read_text(encoding='utf8')
    assert '</script' not in script.lower()
    html = html.replace(f'<script src="{name}"></script>', f'<script>{script}</script>')
license_text = Path('DHCB-LICENSE.txt').read_text(encoding='utf8')
Path('Dao-Tu-Vung.html').write_text(html + '\n<!-- DHCB curriculum\n' + license_text + '-->\n',encoding='utf8')
