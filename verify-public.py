"""Test the static MP3s with the project's own HTTP client identification."""
import hashlib
from urllib.request import Request, urlopen
from urllib.error import HTTPError
from pathlib import Path
import re

base=re.search(r"const base = '([^']+)'", Path('sounds.js').read_text())[1]
headers={'User-Agent':'DHCB-X-gaming/1.0 (+https://github.com/www-donghanhcungban-org/X-gaming)'}
for word in ('water','apple','ice%2520cream','zucchini'):
    digests=set()
    for suffix in ('female','female2','male','male2'):
        key=word+'-'+suffix+'.mp3'
        try:
            with urlopen(Request(base+key, headers=headers), timeout=10) as response:
                data=response.read(150000)
                print('MP3 status',key,response.status,response.headers.get_content_type(),len(data),flush=True)
                if data.startswith((b'ID3',b'\xff')): digests.add(hashlib.sha256(data).digest())
        except HTTPError as e:
            print('MP3 status',key,e.code,flush=True)
            if e.code==403: raise
    print('MP3 status',word,len(digests),'different recordings',flush=True)
