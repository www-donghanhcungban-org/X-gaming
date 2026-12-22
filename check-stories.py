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
    books = page.evaluate('adventures')
    assert len(books) == 16
    assert page.evaluate("""adventures.every(b=>b.scenes.length===4 && excerpts[b.id].lines.length===4 &&
      b.words.length===4 && [...b.words,...b.scenes.filter(s=>s[2]==='listen')
      .flatMap(s=>s[5].split(' '))].every(w=>DHCBVoice.row(w) && dhcbFiles[w]))""")
    score = lambda: int(page.inner_text('#score').split()[-1])
    initial = score()
    click('#tales')
    click('[data-genre=vn]')
    assert page.locator('.bookTile').count() == 8
    click('[data-genre=all]')
    kinds = set()
    for n, book in enumerate(books):
        page.set_viewport_size({'width': 375, 'height': 740} if n % 2 == 0 else
                               {'width': 1280, 'height': 800})
        key = book['id']
        click(f'[data-book="{key}"]')
        assert page.locator('[data-step="1"]').is_disabled()
        click('#startStory')
        for k, scene in enumerate(book['scenes']):
            kind = scene[2]
            kinds.add(kind)
            assert page.get_attribute('#map', 'data-action') == kind
            assert page.inner_text('#missionTitle') == scene[3]
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            assert page.evaluate("""() => {
              const m=document.querySelector('#map').getBoundingClientRect();
              return Array.from(document.querySelectorAll('[data-slot]')).every(el=>{
                const b=el.getBoundingClientRect();
                return b.left>=m.left && b.right<=m.right && b.top>=m.top && b.bottom<=m.bottom;
              });
            }"""), (key, kind, 'object outside map')
            run = page.evaluate("([key,k])=>JSON.parse(localStorage.getItem('dhcb.stories.v1'))[key].runs[k]", [key,k])
            layout = run['layout']
            def tile(i):
                click(f'[data-slot="{i}"]')
            if n == 0 and k == 0:
                click('#storyHint')
                assert page.locator('.storyThing.cue').count() == 3
                tile(layout.index(1))
                assert page.locator('.cleared').count() == 0
                tile(layout.index(0))
                page.reload()
                click('#tales')
                click('#resume')
                assert page.locator('.cleared').count() == 1
            if kind == 'find':
                for i, item in enumerate(layout):
                    if item == 0 and page.locator(f'[data-slot="{i}"]').is_enabled():
                        tile(i)
            elif kind == 'pairs':
                if 'mismatch' not in kinds:
                    tile(layout.index(0))
                    tile(layout.index(1))
                    page.wait_for_function("document.querySelectorAll('.storyThing b').length===6 && [...document.querySelectorAll('.storyThing b')].every(b=>b.textContent==='?')")
                    kinds.add('mismatch')
                for item in range(3):
                    for i, value in enumerate(layout):
                        if value == item:
                            tile(i)
            elif kind in ('order', 'carry', 'listen'):
                tile(layout.index(1))
                assert page.locator('.cleared').count() == 0
                for item in range(len(layout)):
                    tile(layout.index(item))
            elif kind == 'race':
                tile(2)
                assert page.locator('.cleared').count() == 0
                for i in range(5):
                    tile(i)
            elif kind == 'ally':
                tile(n % 2)
                click('#recruit')
            elif kind == 'talk':
                tile(0)
                answer = scene[7]
                click(f'[data-answer="{1-answer}"]')
                assert page.is_disabled(f'[data-answer="{1-answer}"]')
                click(f'[data-answer="{answer}"]')
            elif kind == 'beat':
                tile(0)
                for _ in range(3):
                    click('#beat')
            else:
                raise AssertionError(kind)
            assert score() == initial + 3*(4*n+k+1), (key,k)
            assert book['words'][k] in page.inner_text('.storyWord')
            if k == 0 and n == 0:
                click('.storyWord')
                page.wait_for_function("document.querySelector('.pronounced').textContent.includes('·')")
                click('#againStory')
                for _ in range(3):
                    click('.storyThing:has-text("Khế")')
                assert score() == initial+3
            if k < 3:
                click('#nextStory')
            else:
                click('#chooseStory')
        print(key, '4/4', flush=True)
        assert not errors, errors
    click('[data-genre=awards]')
    assert page.locator('.bookTile:not(:has(.unearned))').count() == len(books)
    click('.bookTile')
    click('#readAgain')
    assert page.locator('.passage').count() == 4
    click('#dismiss')
    click('#leave')
    assert page.is_visible('#task') and page.is_visible('#tools') and not page.is_visible('#storyMission')
    assert not errors, errors
    print('64 stages, 16 rewards, 192 stars, reload, retry and reading passed.')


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
