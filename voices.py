"""Import the DHCB dictionary and build static speech packs. No API or account required."""
import argparse
import base64
from concurrent.futures import ProcessPoolExecutor
import json
from pathlib import Path
import re
import unicodedata

# The island supplement is available on first load, without loading the adult dictionary.
extra = """sunflower pear peach spinach hay goose wool cherry cabbage bean wheat radish
broccoli ginger coconut peanut plum shell crab seahorse shrimp octopus starfish owl
hedgehog parrot swan squirrel rooster donkey panda raccoon nest seed pie salad barn
tractor chick melon pepper chili eggplant pea seal penguin basket honey treasure pearl
lighthouse forest bee wolf boat island coral net pond castle sandcastle kite shovel
bucket farmer rainbow goat brush feather duck carrot potato insect watermelon
butterfly dolphin wave rabbit cheese sandwich juice tomato milk bread orange""".split()

def compact(data):
    return json.dumps(data, ensure_ascii=False, separators=(',', ':'))

def build_words(folder):
    source = json.loads(Path('words.js').read_text(encoding='utf8').strip()[16:-1])
    core = [r[:] for _, rows in source.values() for r in rows]
    seen = {r[0].lower() for r in core}
    assert len(seen) == len(core)
    dictionary = {}
    for path in sorted(folder.glob('chunk-*.json')):
        for w in json.loads(path.read_text(encoding='utf8')):
            key = w['word'].lower()
            assert key not in dictionary
            dictionary[key] = [w[k] for k in ('word','vi','ex_en','ex_vi','ipa_en','level')]
    assert len(dictionary) >= 12000
    meta = [dictionary.get(w[0].lower(), [None,None])[-2:] for w in core]
    more = []
    for key in extra:
        if key not in seen and key in dictionary:
            more.append(dictionary[key])
            seen.add(key)
    family = [value for key,value in sorted(dictionary.items()) if key not in seen]
    print(len(dictionary), 'dictionary entries;',len(core),'course,',len(more),'island,',
          len(family),'extended,',len(family)+len(seen),'unique words',flush=True)
    Path('lexicon.js').write_text('const phonetics = '+compact(meta)+';\nconst bonusWords = '+
                                  compact(more)+';\n',encoding='utf8')
    Path('family.js').write_text('const familyWords = '+compact(family)+';\n',encoding='utf8')
    return [r[0] for r in core+more+family], [r[2] for r in core+more]

def phrase(text):
    t = unicodedata.normalize('NFKD',text.replace('’',"'").replace('–',' ')).encode('ascii','ignore').decode()
    if t in ['GDP','DNA','AI','USA','IT','UK','CEO','USB','TV','GPS','PC','CD','DVD','EU']:
        t = ' '.join(t)
    return {'i':'I', 'wifi':'Wi-Fi','a.m.':'A M','p.m.':'P M','Dr.':'Doctor',
            'mr.':'Mister','mrs.':'Missus','ms.':'Miz','dr.':'Doctor'}.get(t,t)

def clip(task):
    text, cache = task
    if cache:
        raw = Path(cache).read_bytes()
        if not raw.startswith((b'ID3',bytes([255]))) or len(raw) < 300:
            raise ValueError(cache)
    else:
        from synth import render
        raw = render(phrase(text))
    return base64.b64encode(raw).decode('ascii')

if __name__ == '__main__':
    args = argparse.ArgumentParser()
    args.add_argument('dictionary',type=Path)
    args.add_argument('--cache',type=Path,help='Optional JSON mapping exact DHCB English text to local MP3 paths cleared for distribution')
    args.add_argument('--jobs',type=int,default=4)
    opt = args.parse_args()
    words, examples = build_words(opt.dictionary)
    cache = json.loads(opt.cache.read_text(encoding='utf8')) if opt.cache else {}
    out = Path('voice')
    out.mkdir(exist_ok=True)
    with ProcessPoolExecutor(opt.jobs) as pool:
        for prefix, items, step in [('w',words,144),('s',examples,48)]:
            for start in range(0,len(items),step):
                group = prefix + str(start//step)
                tasks = [(item,cache.get(item)) for item in items[start:start+step]]
                result = list(pool.map(clip,tasks,chunksize=4))
                js = 'DHCBVoice.packs.'+group+'='+compact(result)+';\n'
                tmp = out/(group+'.tmp')
                tmp.write_text(js)
                tmp.replace(out/(group+'.js'))
                print(group, len(js),flush=True)
