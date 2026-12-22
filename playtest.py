from pathlib import Path
from playwright.sync_api import sync_playwright
Path("shots").mkdir(exist_ok=True)
# Test the same browser fetch used by DHCB. A thrown CORS error and a
# non-audio HTTP response are separate from MP3 decode/playback failures.
import re
media_base = re.search(r"const base = '([^']+)'",Path('sounds.js').read_text())[1]
with sync_playwright() as pw:
    browser=pw.chromium.launch()
    page=browser.new_page()
    page.goto('https://www-donghanhcungban-org.github.io/X-gaming/')
    page.on('response',lambda r: print("Browser audio",r.url.split('/')[-1],r.status,r.headers.get('content-type'),flush=True) if r.url.startswith(media_base) else None)
    for file in ['water-Kore.mp3','water-Kore-en-US.mp3','water-Studio-O.mp3','apple-Studio-O.mp3']:
        print("Fetch",file,page.evaluate("""async url=>{
          try{
            let response=await fetch(url,{credentials:'omit',signal:AbortSignal.timeout(8000)});
            let bytes=await response.arrayBuffer();
            if(!response.ok) return [response.status,response.headers.get('Content-Type'),new TextDecoder().decode(bytes.slice(0,240)).match(/<title>[^<]+|error code: [0-9]+/i)?.[0]];
            let sound=await new AudioContext().decodeAudioData(bytes);
            return [response.status,bytes.byteLength,sound.duration];
          }catch(e){return e.name+' '+e.message.slice(0,80)}
        }""",media_base+file),flush=True)
    browser.close()
with sync_playwright() as pw:
    browser = pw.chromium.launch()
    for width,height in [(1280,800),(375,740)]:
        p = browser.new_page(viewport=dict(width=width,height=height))
        errors=[]
        p.on("pageerror",lambda e:errors.append(e))
        p.set_default_timeout(8000)
        p.goto(Path("index.html").resolve().as_uri())
        def report(name):
            print(width,name,p.locator("body").inner_text()[:400],p.evaluate("document.body.scrollWidth"))
            p.screenshot(path=f"shots/{width}-{name}.jpg",quality=78,full_page=True)
        report("map")
        p.set_default_timeout(5000)
        def step():
            p.click('#go')
        def done():
            p.click('#continue')
        step()
        p.click('#hear')
        p.get_by_text('Giọng dự phòng', exact=False).wait_for()
        report("listen")
        done()
        step()
        p.locator('[data-word="carrot"]').wait_for()
        assert p.locator('[data-word]').count()==37
        p.click('[data-word="carrot"]')
        done()
        for _ in range(3):
            step()
            done()
        step()
        p.click('#pull')
        done()
        report("beach")
        step()
        p.click('[data-word="fish"]')
        done()
        step()
        p.click('#groom')
        done()
        report("ranch")
        step()
        p.get_by_text('Dừng cho dễ bắt').click()
        p.click('#catch')
        done()
        step()
        done()
        report("forest")
        step()
        for i in range(3):
            p.click('#hintWord')
            target = p.inner_text('.hintText').split('·')[0].strip()
            if i==0:
                p.locator('[data-word]:not([data-word="'+target+'"])').first.click()
            p.locator('[data-word="'+target+'"]').click()
            if i<2: p.click('#back')
            else: done()
        step()
        p.click('[data-meal="juice"]')
        done()
        assert '12/12' in p.inner_text('#story')
        report('done')
        step()
        p.click('#tomorrow')
        p.reload()
        assert 'Ngày 2' in p.inner_text('#rank')
        p.click('#journal')
        p.select_option('select[aria-label="Bộ từ"]','all')
        p.click('#familyOpen')
        p.get_by_text('12301 từ',exact=False).wait_for()
        p.locator('input[type=search]').fill('zucchini')
        p.locator('.indexRow').first.click()
        assert 'zucchini' in p.inner_text('#cardTitle')
        done()
        assert p.evaluate("performance.getEntriesByType('resource').every(r=>!r.name.startsWith('http'))")
        p.click('#quests')
        report("start")
        for i in range(5):
            p.locator("#spots button").nth(i%3).click()
            report(f"hunt{i}")
            if i%3==0:
                icon = p.locator('#target').inner_text().split()[-1]
                p.locator(f'#lanes button[data-token="{icon}"]').click()
            elif i%3==1:
                lane=p.locator("#target").evaluate("e=>parseInt(e.style.left)")
                p.locator("#lanes button").nth((lane-18)//32).click()
            else:
                for token in '①②③': p.locator(f'#lanes button[data-token="{token}"]').click()
            p.locator("#answers button").first.wait_for()
            if i==0:
                p.locator("[data-correct=false]").first.click()
                report("hint")
            p.locator("[data-correct=true]").click()
            report(f"win{i}")
            p.click("#next")
        report("finish")
        p.click("#retry")
        p.click("[data-correct=true]")
        p.click("#next")
        report("review")
        assert not errors,errors
        assert p.evaluate('document.body.scrollWidth<=innerWidth')
        p.click('#home')
        assert 'Ngày 2' in p.inner_text('#rank')
        p.close()

    # Smoke-test the compact edition as a genuine stand-alone file.
    p = browser.new_page(viewport=dict(width=360,height=720), reduced_motion='reduce')
    p.set_default_timeout(5000)
    p.goto(Path('Dao-Tu-Vung.html').resolve().as_uri())
    p.click('#go')
    p.get_by_text('Giọng dự phòng', exact=False).wait_for()
    assert p.inner_text('#cardTitle')=='apple'
    assert p.evaluate("performance.getEntriesByType('resource').every(r=>!r.name.startsWith('http'))")
    p.click('#continue')
    p.click('#journal')
    p.click('#chooseVoice')
    assert p.inner_text('#onlineVoice')=='Bật kho DHCB'
    p.close()
    browser.close()

# Exercise the four public DHCB voice choices with a local copy of the web client.
# This check uses only the public static MP3s for "water" and "apple".
if __name__ == '__main__':
    import urllib.request, re
    cdn = re.search(r"const base = '([^']+)'",Path('sounds.js').read_text())[1]
    for sample in ['water-Kore.mp3']:
        try:
            with urllib.request.urlopen(cdn+sample,timeout=6) as res:
                print('Public MP3 sample',sample,res.status,res.headers.get('Content-Type'),len(res.read(512)))
        except urllib.error.HTTPError as e:
            from html import unescape
            page=e.read(30000).decode('utf-8',errors='replace')
            page=re.sub(r'(?is)<(style|script).*?</\1>', ' ', page)
            page=' '.join(unescape(re.sub(r'<[^>]+>', ' ', page)).split())
            page=re.sub(r'[a-zA-Z0-9]{15,}|[0-9.:]{7,}', '...',page)
            print('Public MP3 diagnostic',e.code,e.headers.get('Content-Type'),e.headers.get('Server'),page[:550])
        except Exception as e:
            print('Public MP3 sample',sample,str(e)[:130])
    import threading
    from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
    with ThreadingHTTPServer(('127.0.0.1',0), SimpleHTTPRequestHandler) as server:
        threading.Thread(target=server.serve_forever,daemon=True).start()
        with sync_playwright() as pw:
            browser = pw.chromium.launch()
            p = browser.new_page(reduced_motion='reduce')
            p.set_default_timeout(12000)
            p.on('requestfailed',lambda req: print('Playback error',req.url.split('/')[-1],req.failure) if '/pronunciations/' in req.url else None)
            p.on('response', lambda res: print("DHCB MP3",res.url.split('/')[-1],res.status)
                 if '/pronunciations/' in res.url else None)
            p.goto(f'http://127.0.0.1:{server.server_port}/')
            p.click('#journal')
            p.click('#chooseVoice')
            for voice in ['Puck','Charon','Aoede','Kore']:
                p.locator('button',has_text=voice).click()
                p.wait_for_function("() => /DHCB|dự phòng|trên máy|Chạm/.test(document.getElementById('voiceStatus').textContent)")
                print('Voice water',voice,p.inner_text('#voiceStatus'))
            p.click('#dismiss')
            p.click('#go')
            p.locator('#cardTitle',has_text='apple').wait_for()
            p.wait_for_function("() => /DHCB|dự phòng|trên máy|Chạm/.test(document.getElementById('voiceStatus')?.textContent)")
            print('Voice apple',p.inner_text('#voiceStatus'))
            p.screenshot(path='shots/online.jpg',quality=85)
            browser.close()
        server.shutdown()
