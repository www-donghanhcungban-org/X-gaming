"""Rebuild English word clips for the complete DHCB foundation set."""
import base64, json, re, subprocess
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
courses=json.loads(Path('words.js').read_text(encoding='utf8').strip()[16:-1])
words=[row[0] for _,rows in courses.values() for row in rows]
assert len(words)==len(set(words))
def record(word):
    assert re.fullmatch('[a-zA-Z -]+',word),word
    audio=subprocess.check_output(['ffmpeg','-nostdin','-loglevel','error','-f','lavfi','-i',
        f"flite=text='{word}':voice=slt",'-af','silenceremove=start_periods=1:start_threshold=-55dB:start_silence=0.08,apad=pad_dur=0.1','-ar','16000','-b:a','24k','-f','mp3','-'])
    assert len(audio)>700,word
    return base64.b64encode(audio).decode()
Path('audio').mkdir(exist_ok=True)
with ThreadPoolExecutor(5) as pool:
    for start in range(0,len(words),100):
        group=words[start:start+100]
        entries=dict(zip(group,pool.map(record,group)))
        Path(f'audio/{start//100}.js').write_text('Object.assign(voiceBank,'+json.dumps(entries)+');\n')
        print(start,len(entries),flush=True)
