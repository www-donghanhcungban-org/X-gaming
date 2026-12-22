"""Browser contract tests. The test host emulates DHCB, using no account or TTS."""
import argparse
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

args=argparse.ArgumentParser()
args.add_argument('--chromium')
args.add_argument('--pages',action='store_true')
args=args.parse_args()
origin='https://www-donghanhcungban-org.github.io'
host='https://www.donghanhcungban.org'
base=origin+'/X-gaming/'
fake="""<!doctype html><button>Game</button>
<script>
const log=[], origin='https://www-donghanhcungban-org.github.io';
let child, port, voices;
document.querySelector('button').onclick=()=>child=open(origin+'/X-gaming/?dhcb=1#truyen/vn-cay-khe');
onmessage=e=>{
  if(e.source!==child||e.origin!==origin||e.data.type!=='xgame:hello'||e.data.v!==1)return;
  const pair=new MessageChannel();
  port=pair.port1;
  port.onmessage=({data})=>{
    log.push(data);
    if(data.type==='play')port.postMessage({type:'playing',request:data.request,voice:data.voice});
  };
  child.postMessage({type:'ready',v:1,voices},origin,[pair.port2]);
}
</script>"""
def route(r):
    url=r.request.url
    if url.startswith(host+'/'):
        r.fulfill(body=fake,content_type='text/html',headers={'Cross-Origin-Opener-Policy':'same-origin-allow-popups'})
    elif url.startswith(base):
        if args.pages:
            r.continue_()
        else:
            name=urlsplit(url).path[len('/X-gaming/'):] or 'index.html'
            path=Path(name).resolve()
            if path.is_relative_to(Path.cwd()) and path.is_file():
                r.fulfill(path=path)
            else:
                r.abort()
    else:
        r.abort()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=args.chromium)
    ctx=browser.new_context(viewport={'width':375,'height':760},reduced_motion='reduce')
    ctx.route('**/*',route)
    errors=[]
    ctx.on('page',lambda page:page.on('pageerror',lambda e:errors.append(str(e))))
    h=ctx.new_page()
    h.goto(host+'/goc-hoc-tap/english/truyen?xgame=voice&story=vn-cay-khe')
    index=ctx.new_page()
    index.goto(base+'#truyen/vn-cay-khe')
    index.click('#storyCast')
    assert index.locator('.connectVoice').get_attribute('href')==h.url
    all_ids=index.evaluate('Object.keys(voiceRoster)')
    assert len(all_ids)==28
    index.evaluate("""()=>{
      window.spoken=[];
      window.SpeechSynthesisUtterance=class {constructor(text){this.text=text;}};
      speechSynthesis.getVoices=()=>['vi-VN','en-US'].flatMap(lang=>[1,2,3].map(n=>({
        name:lang+n,voiceURI:lang+n,lang,localService:true
      })));
      speechSynthesis.speak=u=>{spoken.push([u.voice.voiceURI,u.lang,u.text]);u.onend();};
    }""")
    index.click('#backCast')
    index.click('#fullBook')
    index.click('#readNext')
    for row in (2,2,0):
        index.locator('.speakLine').nth(row).locator('[data-lang="vi-VN"]').click()
    spoken=index.evaluate('spoken')
    assert spoken[0]==spoken[1] and spoken[0][0]!=spoken[2][0]
    assert spoken[0][1]=='vi-VN' and 'Ăn một quả' in spoken[0][2]
    index.click('#storyCast')
    assert index.locator('.deviceVoices select').count()==6
    index.locator('.deviceVoices select').first.select_option('vi-VN3')
    index.locator('.deviceVoices select').nth(3).select_option('en-US2')
    index.click('#backCast')
    index.click('#backOriginal')
    assert 'Trang 2' in index.inner_text('#resumeBook')
    index.click('#resumeBook')
    assert not index.locator('#readPrev').is_disabled()
    index.click('#backOriginal')
    index.click('#fullBook')
    for lang in ('vi-VN','en-US'):
        index.locator('.speakLine').first.locator(f'[data-lang="{lang}"]').click()
    assert index.evaluate('spoken.slice(-2).map(x=>x[0])')==['vi-VN3','en-US2']
    index.click('#backOriginal')
    assert not index.locator('#resumeBook').count()
    index.close()
    for ids in (all_ids,['Kore','Aoede','Puck','Charon'],all_ids):
        h.evaluate('ids=>{voices=ids;log.length=0}',ids)
        with h.expect_popup() as event:
            h.click('button')
        p=event.value
        p.set_default_timeout(8000)
        def ready():
            p.wait_for_function('n=>typeof StoryVoice!=="undefined"&&StoryVoice.allowed.length===n',arg=len(ids))
            p.wait_for_selector('#storyCast')
        ready()
        assert h.evaluate('log.length')==0
        assert p.evaluate("""()=>Object.entries(storyActors).every(([book,[roles,lines]])=>{
            const first=StoryVoice.remote(book).picks;
            const again=StoryVoice.remote(book).picks;
            return first.length===roles.length&&first.every((v,i)=>v===again[i]&&StoryVoice.allowed.includes(v))
              &&Object.keys(lines).every(i=>lines[i]===StoryVoice.actor(book,i))
        })""")
        p.click('#storyCast')
        assert p.locator('.roles select').count()==3
        assert p.locator('.roles select').first.locator('option').count()==len(ids)
        for i,id in enumerate(ids):
            p.locator('.roles select').first.select_option(id)
            p.click('#backCast')
            if i==0:p.click('#fullBook')
            first=p.locator('.speakLine').first
            first.locator('[data-lang="en-US"]').click()
            p.wait_for_function("v=>document.querySelector('.castStatus').textContent==='DHCB · '+v",arg=id)
            command=h.evaluate('log.at(-1)')
            assert command==dict(type='play',request=command['request'],book='vn-cay-khe',index=0,voice=id,lang='en-US')
            if id.startswith('Studio-'):
                first.locator('[data-lang="vi-VN"]').click()
                expected='Kore' if id=='Studio-O' else 'Puck'
                h.wait_for_function("v=>log.at(-1)?.voice===v",arg=expected)
            p.click('#storyCast')
            h.wait_for_function("()=>log.at(-1)?.type==='stop'")
        saved=p.locator('.roles select').evaluate_all('a=>a.map(s=>s.value)')
        p.click('#backCast')
        p.locator('.speakLine select').nth(1).select_option('2')
        p.reload()
        ready()
        p.click('#storyCast')
        assert p.locator('.roles select').evaluate_all('a=>a.map(s=>s.value)')==saved
        p.click('#backCast')
        p.click('#fullBook')
        assert p.locator('.speakLine select').nth(1).input_value()=='2'
        p.click('#readNext')
        assert p.locator('.speakLine select').nth(0).input_value()=='1'
        assert p.locator('.speakLine select').nth(2).input_value()=='2'
        for page,n in [(1,2),(2,5),(3,1)]:
            if page>1:p.click('#readNext')
            row=p.locator('.speakLine').nth(n)
            assert row.locator('select').input_value()=='2'
            row.locator('[data-lang="en-US"]').click()
            h.wait_for_function('i=>log.at(-1)?.index===i',arg=8*page+n)
            assert h.evaluate('log.at(-1).voice')==saved[2]
        if len(ids)==4:
            p.evaluate("window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}))")
            h.wait_for_function("log.at(-1)?.type==='stop'")
            p.evaluate("window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}))")
            assert 'Kết nối DHCB' in p.inner_text('#storyCast')
        else:
            h.evaluate("port.postMessage({type:'closed'})")
        p.wait_for_function('StoryVoice.allowed.length===0')
        p.close()
        print(len(ids),'available voices, persistence, Studio, same bird across three pages, disconnect OK',flush=True)
    assert not errors,errors
    browser.close()
