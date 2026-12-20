import { equal } from 'node:assert/strict';
import { test } from 'node:test';
import { watchPwaDisplayMode } from '../pwa.js';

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
        classList: {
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

test('allows local browser access without marking it as a PWA', () => {
  for (const hostname of ['localhost', '127.0.0.1', '[::1]']) {
    const { window, classes } = createWindow('browser', false, hostname);
    watchPwaDisplayMode(window);
    equal(classes.has('local-app'), true, hostname);
    equal(classes.has('pwa'), false, hostname);
  }

  const remote = createWindow();
  watchPwaDisplayMode(remote.window);
  equal(remote.classes.has('local-app'), false);
});

test('the local welcome switch leaves PWA detection unchanged', () => {
  const browser = createWindow('browser', false, 'localhost');
  watchPwaDisplayMode(browser.window, true);
  equal(browser.classes.has('local-app'), false);
  equal(browser.classes.has('pwa'), false);

  const pwa = createWindow('standalone', false, 'localhost');
  watchPwaDisplayMode(pwa.window, true);
  equal(pwa.classes.has('local-app'), false);
  equal(pwa.classes.has('pwa'), true);
});
