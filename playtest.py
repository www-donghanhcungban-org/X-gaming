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
        p.close()
    browser.close()
