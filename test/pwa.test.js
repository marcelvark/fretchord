import { equal, throws } from 'node:assert/strict';
import { test } from 'node:test';
import { isPortraitLayout, watchPwaDisplayMode } from '../pwa.js';

function createWindow(mode = 'browser', standalone = false, hostname = 'example.com') {
  const classes = new Set();
  let onChange;
  const media = {
    matches: false,
    addEventListener(event, listener) {
      if (event === 'change') onChange = listener;
    }
  };
  const window = {
    navigator: { standalone },
    location: { hostname },
    document: {
      documentElement: {
        dataset: {},
        classList: {
          contains(name) {
            return classes.has(name);
          },
          toggle(name, enabled) {
            if (enabled) classes.add(name);
            else classes.delete(name);
          }
        }
      }
    },
    matchMedia(query) {
      media.matches = query.includes(`(display-mode: ${mode})`);
      return media;
    }
  };

  return { window, classes, media, change: () => onChange() };
}

test('marks app display modes and iOS standalone, but not browser tabs', () => {
  for (const mode of ['standalone', 'fullscreen', 'minimal-ui', 'window-controls-overlay']) {
    const { window, classes } = createWindow(mode);
    watchPwaDisplayMode(window);
    equal(classes.has('pwa'), true, mode);
  }

  const ios = createWindow('browser', true);
  watchPwaDisplayMode(ios.window);
  equal(ios.classes.has('pwa'), true);

  const browser = createWindow();
  watchPwaDisplayMode(browser.window);
  equal(browser.classes.has('pwa'), false);
});

test('browser page layout override does not affect PWA or local app layouts', () => {
  const browser = createWindow();
  watchPwaDisplayMode(browser.window);
  const root = browser.window.document.documentElement;

  equal(isPortraitLayout(browser.window, true), true);
  equal(isPortraitLayout(browser.window, false), false);
  root.dataset.browserLayout = 'portrait';
  equal(isPortraitLayout(browser.window, false), true);
  root.dataset.browserLayout = 'landscape';
  equal(isPortraitLayout(browser.window, true), false);

  const pwa = createWindow('standalone');
  watchPwaDisplayMode(pwa.window);
  pwa.window.document.documentElement.dataset.browserLayout = 'portrait';
  equal(isPortraitLayout(pwa.window, false), false);

  const local = createWindow('browser', false, 'localhost');
  watchPwaDisplayMode(local.window);
  local.window.document.documentElement.dataset.browserLayout = 'landscape';
  equal(isPortraitLayout(local.window, true), true);
});

test('invalid browser layout settings fail explicitly', () => {
  const { window } = createWindow();
  window.document.documentElement.dataset.browserLayout = 'sideways';
  throws(() => isPortraitLayout(window, true), /Invalid browser layout: sideways/);
});

test('updates the class when the display mode changes', () => {
  const { window, classes, media, change } = createWindow();
  watchPwaDisplayMode(window);
  media.matches = true;
  change();
  equal(classes.has('pwa'), true);
  media.matches = false;
  change();
  equal(classes.has('pwa'), false);
});

test('optionally displays the app layout on localhost without marking it as a PWA', () => {
  for (const hostname of ['localhost', '127.0.0.1', '[::1]']) {
    const app = createWindow('browser', false, hostname);
    watchPwaDisplayMode(app.window, false);
    equal(app.classes.has('local-app'), true, hostname);
    equal(app.classes.has('pwa'), false, hostname);

    const browser = createWindow('browser', false, hostname);
    watchPwaDisplayMode(browser.window, true);
    equal(browser.classes.has('local-app'), false, hostname);
    equal(browser.classes.has('pwa'), false, hostname);
  }

  const remote = createWindow();
  watchPwaDisplayMode(remote.window, false);
  equal(remote.classes.has('local-app'), false);

  const pwa = createWindow('standalone', false, 'localhost');
  watchPwaDisplayMode(pwa.window, true);
  equal(pwa.classes.has('local-app'), false);
  equal(pwa.classes.has('pwa'), true);
});
