"""Verify actual word playback. Use --pages for the published site, otherwise serve the checkout."""
import argparse
import re
import threading
from contextlib import contextmanager
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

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
    responses = {}
    calls = []
    page.on('request', lambda r: calls.append(r.url))
    page.on('response', lambda r: responses.update({r.url: r.status}) if r.url.startswith(BASE) else None)
    # The game uses a detached Audio element. Observe its native events without mocking playback.
    page.add_init_script("""
        window.clips = [];
        const play = HTMLMediaElement.prototype.play;
        HTMLMediaElement.prototype.play = function(...args) {
          if (!this.dataset.observed) {
            this.dataset.observed = 'yes';
            this.addEventListener('ended', () => clips.push({
              src:this.currentSrc.split('data:')[0], time:this.currentTime, duration:this.duration
            }));
          }
          return play.apply(this,args);
        };
    """)
    page.goto(url)
    print('Game', url, 'player', page.locator('script[src*="sounds.js"]').get_attribute('src'), flush=True)
    files = set()

    def verify(word, voice, click):
        page.evaluate('clips.length=0')
        click()
        page.wait_for_function('clips.length>0', timeout=12000)
        clip = page.evaluate('clips[0]')
        src = clip['src']
        status = responses.get(src)
        label = page.inner_text('#voiceStatus')
        print('Playback', word, voice, urlsplit(src).path.rsplit('/', 1)[-1] or 'local',
              status, clip['time'], label, flush=True)
        assert label.startswith('DHCB · '+voice), label
        assert src in {BASE + word + '-' + suffix + '.mp3'
                       for suffix in (ALIASES[voice], voice, voice+'-en-US')}, src
        assert status in (200, 206), status
        assert clip['duration'] > 0 and abs(clip['time']-clip['duration']) < .05
        files.add(src)

    for name in ALIASES:
        page.click('#journal')
        page.click('#chooseVoice')
        verify('water', name, lambda: page.locator('button', has_text=name).click())
        page.click('#dismiss')
        page.click('#journal')
        page.select_option('select[aria-label="Bộ từ"]', 'isle')
        page.locator('input[type=search]').fill('apple')
        verify('apple', name, lambda: page.locator('.indexRow').first.click())
        page.click('#dismiss')
    assert len(files) == 8
    assert not any('/api/' in x or '/tts-cache/' in x for x in calls)
    assert not any(code == 403 for code in responses.values()), responses
    print('OK: four DHCB voices on two words, 8 distinct sources, no 403 or TTS API call.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--pages', action='store_true')
    with target(parser.parse_args().pages) as url, sync_playwright() as pw:
        browser = pw.chromium.launch()
        check(browser.new_page(reduced_motion='reduce'), url)
        browser.close()
