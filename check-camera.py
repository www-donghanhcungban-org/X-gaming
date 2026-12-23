"""Touch orbit, simultaneous steering, pinch limits, projected taps and 2D isolation."""
from pathlib import Path
from importlib import import_module
import argparse
from playwright.sync_api import sync_playwright

measure = import_module('check-motion').MEASURE

def check(page,url):
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.set_default_timeout(6000)
    page.goto(url)
    page.wait_for_function("World3D.active && document.querySelector('#world3d').width>300")
    page.wait_for_timeout(330)
    session=page.context.new_cdp_session(page)
    area=page.locator('#terrain').bounding_box()
    def pt(x,y,i=1):
        return dict(x=area['x']+area['width']*x,y=area['y']+area['height']*y,id=i)
    def send(kind,*points):
        session.send('Input.dispatchTouchEvent',dict(type='touch'+kind,touchPoints=list(points)))
    def pos():
        return page.evaluate(measure)
    def zoom():
        return int(page.locator('#resetView').get_attribute('title').split()[-1][:-1])
    def angle():
        return float(page.locator('#resetView svg').evaluate("n=>n.style.transform.split('(')[1].split('rad')[0]"))
    ratio=area['width']/page.locator('#map').bounding_box()['width']
    start=pos()
    send('Start',pt(.19,.55))
    send('Move',pt(.59,.65))
    send('End')
    page.wait_for_timeout(230)
    assert abs(angle()+1.52*ratio)<.04 and start==pos() and not page.is_visible('#card')
    send('Start',pt(.44,.5),pt(.56,.5,2))
    send('Move',pt(.19,.5),pt(.81,.5,2))
    send('End')
    page.wait_for_function("""()=>{
      const c=document.querySelector('#world3d');
      return World3D.active && c.width>=c.clientWidth*3.2 &&
        c.getContext('webgl2').getError()===0;
    }""")
    assert zoom()==250 and abs(angle()+1.52*ratio)<.04
    send('Start',pt(.12,.5),pt(.88,.5,2))
    send('Move',pt(.44,.5),pt(.56,.5,2))
    send('Cancel')
    page.wait_for_timeout(240)
    assert zoom()==75 and start==pos() and not page.is_visible('#card')
    pad=page.locator('.dial').bounding_box()
    stick=dict(x=pad['x']+pad['width']/2,y=pad['y']+pad['height']/2,id=1)
    send('Start',stick)
    send('Start',stick,pt(.32,.55,2))
    right=dict(stick,x=stick['x']+37)
    send('Move',right,pt(.39,.55,2))
    page.wait_for_timeout(180)
    send('End')
    page.wait_for_timeout(280)
    assert angle() < -1.68*ratio and pos()[1]>start[1] and zoom()==75
    assert not page.is_visible('#waypoint') and not page.is_visible('#card')
    page.locator('#resetView').tap()
    assert zoom()==108 and angle()==0
    page.keyboard.press('1')
    page.wait_for_timeout(370)
    x0=page.locator('[data-id=home]').bounding_box()['x']
    page.keyboard.down('d')
    page.wait_for_function('()=>('+measure+')()[0]>.60')
    page.keyboard.up('d')
    page.wait_for_timeout(450)
    assert page.locator('[data-id=home]').bounding_box()['x']<x0-area['width']*.13
    page.keyboard.press('1')
    page.wait_for_timeout(420)
    send('Start',pt(.24,.5))
    send('Move',pt(.43,.5))
    send('End')
    page.wait_for_timeout(240)
    dest=pt(.56,.57)
    target=page.evaluate("""([x,y])=>{
      const b=document.querySelector('#terrain').getBoundingClientRect();
      const v=World3D.camera.ground(x-b.x,y-b.y);return [v[0]/b.width,v[1]/b.height];
    }""",[dest['x'],dest['y']])
    page.touchscreen.tap(dest['x'],dest['y'])
    page.wait_for_timeout(780)
    assert all(abs(a-b)<.015 for a,b in zip(target,pos())),(target,pos())
    page.click('#graphics [value="2d"]')
    assert not page.is_visible('#resetView')
    assert page.evaluate("Array.from(document.querySelectorAll('.thing')).every(n=>!n.style.translate)")
    assert not errors,errors
    print(page.viewport_size,'camera, pinch, steering, projected tap, reset and 2D OK',flush=True)

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--chromium')
    parser.add_argument('--url',default=Path('Dao-Tu-Vung.html').resolve().as_uri())
    args=parser.parse_args()
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=args.chromium)
        for w,h in [(375,740),(812,375)]:
            p=b.new_page(viewport=dict(width=w,height=h),is_mobile=True,has_touch=True)
            check(p,args.url)
            p.close()
        b.close()
