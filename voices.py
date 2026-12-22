"""Build local English audio for island discoveries with FFmpeg's Flite filter."""
import base64, json, subprocess, re
from pathlib import Path

words = 'rabbit bird monkey elephant horse cow chicken pig apple mango banana strawberry carrot pumpkin corn tomato tree water fish flower cat dog leaf mushroom grape lemon'.split()
data = json.loads(Path('words.js').read_text(encoding='utf8').strip()[16:-1])
rows = {r[0]:r for k in ('animals','nature','food','fruits-veggies') for r in data[k][1]}
sounds = {}
for word in words:
    phrase = re.sub(r'[^A-Za-z .,?!]', '',rows[word][2])
    print(word,phrase)
    mp3 = subprocess.check_output(['ffmpeg','-loglevel','error','-f','lavfi','-i',
        f"flite=text='{word}. {phrase}':voice=slt",'-ar','16000','-b:a','24k','-f','mp3','-'])
    sounds[word] = base64.b64encode(mp3).decode()
Path('sounds.js').write_text('const islandVoices = '+json.dumps(sounds)+';\n')
