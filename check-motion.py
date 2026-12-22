"""Test actual movement and interruptible interactions without reduced motion."""
import argparse
from pathlib import Path
from playwright.sync_api import sync_playwright

PAGES = 'https://www-donghanhcungban-org.github.io/X-gaming/'
MEASURE = """() => {
  const m=document.getElementById('terrain').getBoundingClientRect();
  const h=document.getElementById('hero').getBoundingClientRect();
  return [(h.left+h.width*.5-m.left)/m.width, (h.top+h.height*.91-m.top)/m.height];
}"""


def exercise(page, url, mobile):
    page.set_default_timeout(6500)
    errors = []
    page.on('pageerror', lambda e: errors.append(e))
    # Free dragging steers only in 2D. The orbit controls are covered in check-camera.py.
    page.goto(url+"?view=2d")
    pos = lambda: page.evaluate(MEASURE)
    rest = lambda: page.wait_for_function("!document.getElementById('hero').classList.contains('walk') && document.getElementById('waypoint').hidden")
    key = page.keyboard
    pointer = page.mouse
    m = page.locator('#terrain').bounding_box()

    def xy(a,b):
        return (m['x']+a*m['width'],m['y']+b*m['height'])

    tap = page.touchscreen.tap if mobile else pointer.click
    page.wait_for_function('document.getElementById("hero").getBoundingClientRect().x > 50')
    assert abs(pos()[0]-.45)<.005
    key.press('d')
    page.wait_for_function("("+MEASURE+")()[0]>.455")
    rest()
    key.down('a')
    key.down('w')
    page.wait_for_function("("+MEASURE+")()[1]<.46")
    key.up('a')
    key.up('w')
    rest()
    x,y=pos()
    assert x<.46 and y<.46
    key.press('1')
    page.click('#pace')
    assert page.inner_text('#pace')=='Lướt'
    key.down('Shift')
    key.down('ArrowRight')
    page.wait_for_function("("+MEASURE+")()[0]>.83")
    key.up('ArrowRight')
    key.up('Shift')
    rest()
    tap(*xy(.32,.47))
    rest()
    x,y=pos()
    assert abs(x-.32)<.01 and abs(y-.47)<.01, (x,y)
    pointer.move(*xy(.44,.49))
    pointer.down()
    pointer.move(*xy(.63,.49),steps=5)
    assert page.is_visible('#stick')
    page.wait_for_function("("+MEASURE+")()[0]>.52")
    pointer.up()
    rest()
    assert not page.is_visible('#stick') and not page.is_visible('#card')
    page.click('#pace')
    assert page.inner_text('#pace')=='Đi bộ'
    page.click('[data-id=pick]')
    key.down('ArrowRight')
    page.wait_for_timeout(140)
    key.up('ArrowRight')
    rest()
    assert not page.is_visible('#card')
    key.down('ArrowLeft')
    page.click('#tales')
    key.up('ArrowLeft')
    before=pos()
    page.wait_for_timeout(175)
    assert before==pos()
    page.click('[data-book=vn-cay-khe]')
    page.click('#startStory')
    page.click('#pace')
    assert page.inner_text('#pace')=='Chạy'
    # Trace the real frame intervals during a long move on clear terrain.
    page.evaluate("""() => {
      window.framesSeen=[];window.tracing=true;
      requestAnimationFrame(function trace(t){
        const hero=document.getElementById('hero');
        if(hero.classList.contains('walk'))framesSeen.push([t,hero.dataset.pose]);
        if(tracing)requestAnimationFrame(trace);
      });
    }""")
    tap(*xy(.92,.61))
    rest()
    frames=page.evaluate('tracing=false;framesSeen')
    assert len(set(f[1] for f in frames))>=3 and len(frames)>6,frames
    fps=(len(frames)-1)*1000/(frames[-1][0]-frames[0][0])
    print(mobile and 'phone' or 'desktop',len(frames),'frames, %.1f fps sampled'%fps,flush=True)
    assert abs(pos()[0]-.92)<.01
    # Actual taps, character approaches the object before it can be collected.
    for n in range(3):
        item=page.locator('.storyThing:has-text("Khế")').first
        item.tap() if mobile else item.click()
        if n < 2:
            page.wait_for_function("n=>document.querySelectorAll('.cleared').length===n",arg=n+1)
    page.click('#nextStory')
    key.press('e')
    page.click('[data-answer="1"]')
    page.click('#nextStory')
    for i in range(5):
        page.click(f'[data-slot="{i}"]')
        if i < 4:
            page.wait_for_function("n=>document.querySelectorAll('.cleared').length===n",arg=i+1)
            assert page.is_visible('#raceClock')
    page.wait_for_selector('#nextStory')
    assert 'Kỷ lục' in page.inner_text('#info')
    page.click('#returnIsland')
    assert not page.is_visible('#raceClock')
    assert not errors,errors
    print('Controls, speed, bridge, cancellation and race passed.', flush=True)


if __name__ == '__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--pages',action='store_true')
    parser.add_argument('--chromium')
    args=parser.parse_args()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=args.chromium)
        for mobile in (False,True):
            size={'width':375,'height':740} if mobile else {'width':1280,'height':800}
            page=browser.new_page(viewport=size,is_mobile=mobile,has_touch=mobile)
            exercise(page,PAGES if args.pages else Path('index.html').resolve().as_uri(),mobile)
            page.close()
        browser.close()
