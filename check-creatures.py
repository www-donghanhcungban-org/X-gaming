"""Check rendered frames, not just the movement state."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import argparse

def check(page,url):
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.set_default_timeout(5000)
    page.add_init_script("""localStorage.setItem('dhcb.farm2',JSON.stringify({auto:false,friend:'dog'}))""")
    page.goto(url)
    # Rasterize every species in both modes and check for empty or clipped art.
    keys = """chick rooster goose camel insect fly snake cat dog rabbit duck sheep
              cow horse goat chicken pig fox deer bear panda wolf squirrel mouse
              tiger monkey donkey kangaroo hedgehog elephant frog turtle eagle bird
              parrot owl swan bee butterfly fish dolphin whale shark seal crab shrimp
              octopus starfish""".split()
    assert len(set(keys)) == 48
    for mode in ['3d','2d']:
        if mode=='3d' and page.is_disabled('#graphics [value="3d"]'):
            continue
        page.click(f'#graphics [value="{mode}"]')
        assert page.evaluate('World3D.active')==(mode=='3d')
        failures=page.evaluate("""keys=>keys.filter(key=>{
          const art=IslandCast.portrait(key);
          if(!art || art.width<384)return true;
          const n=art.width,ctx=art.getContext('2d');
          const data=ctx.getImageData(0,0,n,n).data;
          let painted=0;
          for(let i=3;i<data.length;i+=4){
            if(data[i]<127)continue;
            const x=(i>>2)%n,y=Math.floor((i>>2)/n);
            if(!x||!y||x===n-1||y===n-1)return true;
            painted++;
          }
          return painted<n*n*.01;
        })""",keys)
        assert not failures,(mode,failures)
        print(mode,'48 animal portraits OK',flush=True)
    page.click('#graphics [value="2d"]')
    def samples(selector):
        return page.evaluate("""async selector=>{
          const c=document.querySelector(selector+' canvas');
          const frames=new Set();
          for(let i=0;i<8;i++){
            await new Promise(ok=>setTimeout(ok,32));
            frames.add(c.toDataURL());
          }
          return frames.size
        }""",selector)
    for key in ['d','a','w','s']:
        page.keyboard.down(key)
        count=samples('#avatar')
        page.keyboard.up(key)
        assert count>=4,(key,count)
        page.wait_for_timeout(225)
    page.keyboard.press('2')
    assert page.locator('#things canvas').count()==10
    page.keyboard.down('a')
    assert samples('#escort')>=4
    page.keyboard.up('a')
    assert samples('[data-id=cat]')>=2
    page.keyboard.press('3')
    page.click('[data-id=wild0]')
    page.wait_for_selector('#catch canvas')
    assert samples('#catch')>=4
    page.get_by_text('Dừng cho dễ bắt').click()
    page.wait_for_timeout(100)
    assert samples('#catch')==1
    page.click('#dismiss')
    books=page.evaluate('Object.values(Object.fromEntries(adventures.filter(b=>b.actor).map(b=>[b.actor,b.id])))')
    for book in books:
        page.goto(url.split('#')[0]+'#truyen/'+book)
        page.reload()
        page.click('#startStory')
        if page.locator('.road').count():page.locator('.road').first.click()
        assert page.locator('#avatar canvas').count()==1,book
    assert not errors,errors
    print('Movement in four directions, companion, pasture, chase, pause and',len(books),'story roles OK')

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--chromium')
    parser.add_argument('--url',default=Path('Dao-Tu-Vung.html').resolve().as_uri())
    args=parser.parse_args()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=args.chromium)
        check(browser.new_page(viewport=dict(width=375,height=740),is_mobile=True,has_touch=True),args.url)
        browser.close()
