"""Play every DHCB adventure through its UI, plus ordinary-speed motion checks."""
import argparse
from pathlib import Path

from playwright.sync_api import sync_playwright

PAGES = 'https://www-donghanhcungban-org.github.io/X-gaming/'


def play(page, url):
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.set_default_timeout(6000)
    page.goto(url)
    click = page.click
    assert page.evaluate("""() => {
      const ids=Array.from(document.querySelectorAll('[id]'),e=>e.id);
      return new Set(ids).size===ids.length;
    }""")
    books = page.evaluate("adventures.map(b=>b.id)")
    assert len(set(books)) == len(books) == 129
    click('#tales')
    click('[data-genre=vn]')
    assert '24 truyện' in page.inner_text('.flipShelf')
    click('[data-genre=all]')
    page.fill('.finder input', 'deO cay')
    click('[data-book=hm-vn-deo-cay-giua-duong]')
    click('#fullBook')
    page.wait_for_selector('.originalText')
    assert page.locator('.originalText').count() == 8
    click('#readNext')
    assert page.locator('.originalText').count() == 5
    click('#backOriginal')
    click('#allBooks')
    page.fill('.finder input', '')
    click('[data-book=vn-cay-khe]')
    click('#startStory')
    click('#storyHint')
    assert page.locator('.storyThing.cue').count() == 3
    click('.storyThing.cue')
    page.reload()
    click('#tales')
    click('#resume')
    assert page.locator('.cleared').count() == 1
    # A new context starts the complete, unassisted-by-save-data run.
    page = page.context.browser.new_page(reduced_motion='reduce')
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.goto(url)
    page.click('#tales')
    driver = Path('check-all.js').read_text()
    stages = 0
    for n,key in enumerate(books):
        page.set_viewport_size({'width':375,'height':740} if n%2==0 else {'width':1280,'height':800})
        try:
            stages += page.evaluate(driver, n)
        except Exception:
            print('Failed', key, errors, flush=True)
            raise
        assert not errors, errors
        if n%10==9:
            print(n+1, 'stories', stages, 'main stages', flush=True)
    assert '129 / 129' in page.inner_text('.totals')
    assert int(page.inner_text('#score').split()[-1]) == stages*3
    page.click('[data-genre=awards]')
    assert page.locator('.unearned').count()==0
    page.click('.bookTile')
    page.click('#readAgain')
    assert page.locator('.passage').count()==4
    page.click('#dismiss')
    page.click('#leave')
    assert page.is_visible('#task') and page.is_visible('#tools')
    print(stages, 'main stages, 129 alternative paths, 129 rewards,', stages*3, 'stars. OK.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--chromium')
    edition = parser.add_mutually_exclusive_group()
    edition.add_argument('--pages', action='store_true')
    edition.add_argument('--offline', action='store_true')
    args = parser.parse_args()
    url = PAGES if args.pages else Path('Dao-Tu-Vung.html' if args.offline else 'index.html').resolve().as_uri()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=args.chromium)
        play(browser.new_page(reduced_motion='reduce'), url)
        browser.close()
