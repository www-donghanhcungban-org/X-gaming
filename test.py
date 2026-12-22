from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch()
    page = browser.new_page(reduced_motion='reduce',viewport={'width':1200,'height':820})
    errors = []
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(Path('index.html').resolve().as_uri())
    page.click("#quests")
    page.set_default_timeout(2500)
    page.locator("#spots button").first.click()
    assert page.evaluate("""() => Object.values(courses).every(([,rows]) =>
        rows.length >= 10 && rows.every(row => row.length===4 && row.every(Boolean)) &&
        [0,1].every(d => rows.every(row => new Set(rows.filter(r => r[d]!==row[d])
          .map(r=>r[1-d]).filter(x=>x!==row[1-d])).size>=3)))""")
    for i in range(5):
        if i: page.locator("#spots button").nth(i%3).click()
        if i%3 == 0:
            icon = page.locator('#target').inner_text().split()[-1]
            page.locator(f'#lanes button[data-token="{icon}"]').click()
        elif i%3 == 1:
            lane = page.locator('#target').evaluate('(e)=>parseInt(e.style.left)')
            page.locator('#lanes button').nth((lane-18)//32).click()
        else:
            for token in '①②③':
                page.locator(f'#lanes button[data-token="{token}"]').click()
        page.locator('#answers button').first.wait_for()
        assert page.locator('#answers button').count()==3
        target='false' if i==2 else 'true'
        page.locator(f'[data-correct="{target}"]').first.click()
        if i==2: page.click('[data-correct=true]')
        assert page.locator('.right').count()==1
        page.keyboard.press('Enter')
    assert '5 sao · 1 từ' in page.inner_text('#total')
    page.click('#retry')
    page.click('[data-correct="true"]')
    page.click('#next')
    assert '1 sao · 0 từ' in page.inner_text('#total') and not page.is_visible('#retry')
    page.reload()
    page.click("#quests")
    assert page.inner_text('#best')!='Kỷ lục 0'
    page.set_viewport_size({'width':360,'height':760})
    page.select_option('#mode',index=1)
    page.click('#grown summary')
    page.select_option('#library','economy-global')
    page.click('[data-correct="true"]')
    assert page.evaluate('document.body.scrollWidth <= innerWidth')
    assert not errors,errors
    browser.close()
    print('OK')
