"""Exercise the real GPU, live mode changes, persistence and 2D fallback."""
import argparse
from pathlib import Path
from playwright.sync_api import sync_playwright


def check(browser, url):
    errors=[]
    def new_page():
        page=browser.new_page(is_mobile=True,has_touch=True,viewport=dict(width=375,height=740))
        page.set_default_timeout(8000)
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('console',lambda m:errors.append(m.text) if m.type=='warning' and 'GL_INVALID' in m.text else None)
        return page
    p=new_page()
    p.goto(url)
    gpu=p.locator('#world3d')
    p.wait_for_function("document.querySelector('#world3d')?.width>300 && World3D.active")
    assert p.evaluate("document.querySelector('#world3d').getContext('webgl2').getError()")==0
    p.locator('#explorers [value=boy]').tap()
    assert p.locator('#explorers [value=boy]').get_attribute('aria-pressed')=='true'
    p.keyboard.down('d')
    p.wait_for_timeout(300)
    p.keyboard.up('d')
    p.wait_for_timeout(300)
    before=p.locator('#hero').bounding_box()
    p.click('#graphics [value="2d"]')
    assert not gpu.is_visible() and p.locator('#hero').bounding_box()==before
    p.reload()
    assert not gpu.is_visible()
    assert p.locator('#explorers [value=boy]').get_attribute('aria-pressed')=='true'
    p.locator('#explorers [value=girl]').tap()
    assert p.locator('#explorers [value=girl]').get_attribute('aria-pressed')=='true'
    p.click('#graphics [value="3d"]')
    p.reload()
    assert gpu.is_visible()
    # Check each setting independently of the current story, including
    # depth-buffer coverage when the illustrated background is disabled.
    assert p.evaluate("""async()=>{
      const map=document.querySelector('#map'),canvas=document.querySelector('#world3d');
      const original=map.dataset.zone,gl=canvas.getContext('webgl2');
      const tile=document.createElement('canvas');tile.width=48;tile.height=52;
      const ctx=tile.getContext('2d'),snapshots=new Set();
      try{
        for(let i=0;i<12;i++){
          map.dataset.zone=i;
          await new Promise(requestAnimationFrame);
          await new Promise(requestAnimationFrame);
          if(!World3D.active || getComputedStyle(map).backgroundImage!=='none')return false;
          ctx.clearRect(0,0,48,52);ctx.drawImage(canvas,0,0,48,52);
          if(!ctx.getImageData(0,0,48,52).data.every((v,j)=>j%4!==3||v>230))return false;
          if(gl.getError()!==0)return false;
          snapshots.add(tile.toDataURL());
        }
        return snapshots.size===12;
      }finally{map.dataset.zone=original;}
    }""")
    for zone in '1234':
        p.keyboard.press(zone)
        p.wait_for_timeout(350)
        assert p.evaluate("World3D.active && document.querySelector('#world3d').getContext('webgl2').getError()===0")
    p.keyboard.press('3')
    p.click('[data-id=wild0]')
    p.wait_for_selector('#catch canvas')
    p.wait_for_timeout(320)
    assert p.evaluate("""()=>{
      const c=document.querySelector('#catch canvas')
      return c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(x=>x>50)
    }""")
    p.click('#dismiss')
    p.click('#tales')
    p.click('[data-book="vn-cay-khe"]')
    p.click('#startStory')
    p.click('#storyHint')
    p.wait_for_timeout(350)
    old=p.locator('#map').get_attribute('data-action')
    for mode in ['2d','3d']:
        p.click(f'#graphics [value="{mode}"]')
        assert p.locator('#map').get_attribute('data-action')==old
    p.evaluate("""document.querySelector('#world3d').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()""")
    p.wait_for_selector('#graphicsStatus')
    assert not gpu.is_visible()
    p.close()
    p=new_page()
    p.add_init_script("""const get=HTMLCanvasElement.prototype.getContext;
       HTMLCanvasElement.prototype.getContext=function(name,...rest){
         return name==='webgl2'?null:get.call(this,name,...rest);
       }""")
    p.goto(url)
    assert p.locator('#graphics [value="3d"]').is_disabled()
    assert p.locator('#avatar canvas').is_visible()
    assert not errors,errors
    p.close()
    print('WebGL 2, mode selection, saved preference, four zones, catch, story, context loss and fallback OK')


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--chromium')
    parser.add_argument('--url',default=Path('Dao-Tu-Vung.html').resolve().as_uri())
    args=parser.parse_args()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=args.chromium)
        check(browser,args.url)
        browser.close()
