from pathlib import Path
from playwright.sync_api import sync_playwright
Path("shots").mkdir(exist_ok=True)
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
        for thing in ['pick','wild','plot','water','grow','crop','fish','pet','flower']:
            p.click('[data-id="'+thing+'"]')
            if thing=='wild':
                p.get_by_text('Dừng cho dễ bắt').click()
                p.click('#catch')
            if thing=='fish': p.click('#pull')
            p.wait_for_selector('#continue')
            if thing=='pick':
                p.click('#hear')
                report('listen')
                p.wait_for_timeout(450)
                assert p.evaluate("performance.getEntriesByType('resource').every(r=>!r.name.startsWith('http'))")
            p.click('#continue')
        assert '9/9' in p.inner_text('#rank')
        report('done')
        p.click('[data-id="home"]')
        p.click('#tomorrow')
        p.reload()
        assert 'Ngày 2' in p.inner_text('#rank')
        def go(zone):
            p.click(f'#zones [data-zone="{zone}"]')
            assert p.evaluate('document.body.scrollWidth<=innerWidth')
        go('garden')
        report('garden')
        p.click('[data-id=garden0]')
        assert p.locator('[data-seed]').count()==20
        p.click('[data-seed=watermelon]')
        p.wait_for_function("document.querySelector('#reader').currentTime>0")
        p.click('#continue')
        for i in range(3):
            p.click('[data-id=garden0]')
            p.click('#continue')
        go('ranch')
        report('ranch')
        p.click('#herd')
        for i in range(3):
            p.click('[data-id=ranch1]')
            p.click('#care')
            p.click('#continue')
        p.click('[data-id=ranch1]')
        p.click('#adopt')
        assert p.inner_text('#buddy')=='🐇'
        go('coast')
        p.click('#coastVoice')
        p.wait_for_function("document.querySelector('#reader').currentTime>0")
        report('coast')
        for i in range(6):
            p.click('[data-id=coast'+str(i)+']')
            p.wait_for_function("!document.querySelector('#hero').classList.contains('walk')")
            if p.locator('#card').is_visible():break
        p.click('#continue')
        p.click('#lexicon')
        p.fill('#lookup','dolphin')
        p.click('[data-word=dolphin]')
        p.click('#hear')
        p.wait_for_function("document.querySelector('#reader').currentTime>0")
        report('dictionary')
        p.click('#continue')
        p.reload()
        assert p.inner_text('#buddy')=='🐇'
        assert 'Ngày 2' in p.inner_text('#rank')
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
    browser.close()

