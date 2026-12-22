"""Exercise the real player against the checkout or GitHub Pages with Chromium."""
import argparse
import re
import threading
from collections import defaultdict
from contextlib import contextmanager
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urljoin, urlsplit

from playwright.sync_api import sync_playwright

PAGES = 'https://www-donghanhcungban-org.github.io/X-gaming/'
ALIASES = {'Kore': 'female', 'Aoede': 'female2', 'Puck': 'male', 'Charon': 'male2'}
BASE = re.search(r"const base = '([^']+)'", Path('sounds.js').read_text())[1]


@contextmanager
def target(pages):
    if pages:
        yield PAGES
        return
    with ThreadingHTTPServer(('127.0.0.1', 0), SimpleHTTPRequestHandler) as server:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            yield f'http://127.0.0.1:{server.server_port}/'
        finally:
            server.shutdown()


def check(page, url):
    responses, calls, errors = {}, [], []
    files = defaultdict(set)
    local = urljoin(url, 'pronunciations/')
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('request', lambda r: calls.append(r.url))
    page.on('response', lambda r: responses.update({r.url: r.status}))
    # Chromium may hide an HTML error response behind ERR_BLOCKED_BY_ORB.
    page.on('requestfailed', lambda r: errors.append((r.url, r.failure))
            if r.url.endswith('.mp3') else None)
    # The player uses a detached Audio element. Observe native events without
    # changing the source, play() result or playback rate.
    page.add_init_script("""
        window.clips = [];
        const play = HTMLMediaElement.prototype.play;
        HTMLMediaElement.prototype.play = function(...args) {
          if (!this.dataset.observed) {
            this.dataset.observed = 'yes';
            this.addEventListener('ended', () => clips.push({
              src:this.currentSrc.split('data:')[0], time:this.currentTime, duration:this.duration,
              rate:this.playbackRate
            }));
          }
          return play.apply(this,args);
        };
    """)
    page.goto(url)
    print('Game', url, 'player', page.locator('script[src*="sounds.js"]').get_attribute('src'), flush=True)

    def verify(word, voice, click, rate=1, selector='#voiceStatus'):
        page.evaluate('clips.length=0')
        before = len(calls)
        click()
        page.wait_for_function('clips.length>0', timeout=12000)
        clip = page.evaluate('clips[0]')
        src = clip['src']
        status = responses.get(src)
        label = page.inner_text(selector)
        print('Playback', word, voice, urlsplit(src).path.rsplit('/', 1)[-1] or 'fallback',
              status, clip['time'], clip['rate'], label, flush=True)
        assert label.split(' · ')[:2] == ['DHCB', voice], label
        mirrored = word in ('water', 'apple', 'tree')
        prefix = local if mirrored else BASE
        key = word.replace(' ', '%2520')
        assert src in {prefix + key + '-' + suffix + '.mp3'
                       for suffix in (ALIASES[voice], voice, voice+'-en-US')}, src
        if mirrored:
            assert not any(r.startswith(BASE) for r in calls[before:]), calls[before:]
        assert status in (200, 206), status
        assert clip['duration'] > 0 and abs(clip['time']-clip['duration']) < .05
        assert clip['rate'] == rate
        files[word].add(src)

    for name in ALIASES:
        page.click('#journal')
        page.click('#chooseVoice')
        verify('water', name, lambda: page.locator('button', has_text=name).click())
        page.click('#dismiss')
        for word, group in [('apple', 'isle'), ('ice cream', 'basic-food-drink'), ('zucchini', 'all')]:
            page.click('#journal')
            page.select_option('select[aria-label="Bộ từ"]', group)
            if group == 'all':
                page.click('#familyOpen')
                page.get_by_text('12301 từ', exact=False).wait_for()
            page.locator('input[type=search]').fill(word)
            verify(word, name, page.locator('.indexRow').first.click)
            assert page.inner_text('#cardTitle') == word
            if word == 'apple':
                verify(word, name, page.locator('#slow').click, .75)
            page.click('#dismiss')
        page.click('#tales')
        page.click('[data-book=vn-cay-khe]')
        page.click('#startStory')
        page.click('#pages')
        verify('tree', name, page.locator('.storyWord').click, selector='.pronounced')
        page.click('#backPage')
        page.click('#libraryBtn')
        page.click('[data-book=vn-su-tich-dua-hau]')
        verify('water', name, page.locator('#startStory').click, selector='#soundLabel')
        page.click('#leave')
    assert len(files) == 5 and all(len(group) == 4 for group in files.values()), files
    assert not any('/api/' in x or '/tts-cache/' in x for x in calls)
    assert 403 not in responses.values(), responses
    assert all(code in (200, 206) for url, code in responses.items() if url.endswith('.mp3')), responses
    assert not errors, errors
    print('OK: 4 DHCB voices, 20 distinct sources, 4 slow replays, 8 story playbacks, no 403 or TTS API call.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--pages', action='store_true')
    parser.add_argument('--chromium', help='Optional system Chromium executable')
    parser.add_argument('--mobile', action='store_true')
    args = parser.parse_args()
    with target(args.pages) as url, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=args.chromium)
        device = pw.devices['Pixel 5'] if args.mobile else {}
        check(browser.new_page(reduced_motion='reduce', **device), url)
        browser.close()
