"""Exercise the two-thumb controls with Chromium touch input, including cancellation."""
import argparse
from pathlib import Path
from playwright.sync_api import sync_playwright
from importlib import import_module

MEASURE = import_module("check-motion").MEASURE

def check(page, url):
    page.set_default_timeout(4000)
    page.goto(url)
    session = page.context.new_cdp_session(page)
    def send(kind, *points):
        session.send("Input.dispatchTouchEvent", dict(type="touch"+kind, touchPoints=list(points)))
    def point(selector, i):
        box = page.locator(selector).bounding_box()
        return dict(id=i, x=box['x']+box['width']/2, y=box['y']+box['height']/2)
    def position():
        return page.evaluate(MEASURE)
    def wait(condition):
        page.wait_for_function('()=>{const [x,y]=('+MEASURE+')();return '+condition+'}')
    center = point('.dial', 1)
    action = point('#touchUse', 2)
    assert center['y']+48 < page.viewport_size['height']
    assert action['y']+42 < page.viewport_size['height']
    assert page.evaluate('''()=>{
      const map=document.querySelector('#map').getBoundingClientRect();
      const controls=['.dial','#touchUse','#pace'].map(s=>document.querySelector(s).getBoundingClientRect());
      const tiles=Array.from(document.querySelectorAll('#things button'),t=>t.getBoundingClientRect());
      return controls.every(c=>c.left>=map.left && c.right<=map.right && c.top>=map.top && c.bottom<=map.bottom)
        && controls.slice(0,2).every(c=>tiles.every(t=>t.right<c.left || t.left>c.right || t.top>c.bottom || t.bottom<c.top));
    }''')
    x,y = position()
    send('Start', center)
    page.wait_for_timeout(100)
    assert position()==[x,y]
    send('Move', dict(center,x=center['x']+65,y=center['y']-65))
    wait('x>.51 && y<.50')
    send('Move', dict(center,x=center['x']-41,y=center['y']+41))
    wait('x<.44 && y>.54')
    send('End')
    before = position()
    page.wait_for_timeout(160)
    assert before == position()
    assert not page.locator('.steering').count()
    send('Start', center)
    send('Move', dict(center,x=center['x']+36))
    wait('x>.49')
    send('Cancel')
    before = position()
    page.wait_for_timeout(160)
    assert before == position()
    assert not page.locator('.steering').count()
    page.reload()
    send('Start', center)
    left = dict(center, x=center['x']-35)
    send('Move',left)
    wait('x<.40')
    send('Start',left,action)
    page.wait_for_function("!document.getElementById('waypoint').hidden || document.getElementById('card').open")
    send('End')
    assert not page.locator('.steering').count()
    assert page.evaluate('scrollY===0 && document.documentElement.scrollWidth<=innerWidth')
    print(page.viewport_size, 'diagonal, reverse, release, cancel, two thumbs OK')

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--chromium')
    parser.add_argument('--offline',action='store_true')
    args=parser.parse_args()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=args.chromium)
        for w,h in [(375,740),(812,375),(320,600),(915,412)]:
            page=browser.new_page(viewport=dict(width=w,height=h),is_mobile=True,has_touch=True)
            check(page,Path('Dao-Tu-Vung.html' if args.offline else 'index.html').resolve().as_uri())
            page.close()
        browser.close()
