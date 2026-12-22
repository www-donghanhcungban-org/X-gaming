from pathlib import Path
from playwright.sync_api import sync_playwright
Path("shots").mkdir(exist_ok=True)
with sync_playwright() as pw:
    browser = pw.chromium.launch()
    for width,height in [(1280,800),(375,740)]:
        p = browser.new_page(viewport=dict(width=width,height=height))
        p.on("pageerror",lambda e:print("ERROR",e))
        p.set_default_timeout(8000)
        p.goto(Path("index.html").resolve().as_uri())
        def report(name):
            print(width,name,p.locator("body").inner_text()[:400],p.evaluate("document.body.scrollWidth"))
            p.screenshot(path=f"shots/{width}-{name}.jpg",quality=78,full_page=True)
        report("start")
        for i in range(5):
            p.locator("#spots button").nth(i%3).click()
            lane=p.locator("#target").evaluate("e=>parseInt(e.style.left)")
            p.locator("#lanes button").nth((lane-18)//32).click()
            report(f"hunt{i}")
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
        p.close()
    browser.close()
