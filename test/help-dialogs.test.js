import { deepEqual, equal, throws } from 'node:assert/strict';
import { test } from 'node:test';
import {
  dismissAllHelpDialogs, helpDialogForToolbar, loadDismissedHelpDialogs, resetDismissedHelpDialogs, saveDismissedHelpDialogs
} from '../help-dialogs.js';

function createStorage() {
  const entries = new Map();
  return {
    getItem: key => entries.has(key) ? entries.get(key) : null,
    setItem: (key, value) => entries.set(key, value),
    removeItem: key => entries.delete(key)
  };
}

test('key and scale variants share their respective help dialogs', () => {
  equal(helpDialogForToolbar('keys'), helpDialogForToolbar('scales'));
  equal(helpDialogForToolbar('comparison-keys'), helpDialogForToolbar('comparison-scales'));
  equal(helpDialogForToolbar('home'), undefined);
  equal(helpDialogForToolbar('toString'), undefined);
});

test('dismissals persist independently and reset without touching other storage', () => {
  const storage = createStorage();
  storage.setItem('other', 'keep');
  deepEqual([...loadDismissedHelpDialogs(storage)], []);
  saveDismissedHelpDialogs(storage, new Set(['explorerDialog', 'finderDialog']));
  const dismissed = loadDismissedHelpDialogs(storage);
  equal(dismissed.has('explorerDialog'), true);
  equal(dismissed.has('finderDialog'), true);
  equal(dismissed.has('myChordsDialog'), false);
  resetDismissedHelpDialogs(storage);
  deepEqual([...loadDismissedHelpDialogs(storage)], []);
  equal(storage.getItem('other'), 'keep');
});

test('dismissing all covers the dialog of every page', () => {
  const storage = createStorage();
  dismissAllHelpDialogs(storage);
  const dismissed = loadDismissedHelpDialogs(storage);
  for (const toolbar of ['explore', 'mychords', 'keys', 'comparison-keys', 'chordfinder', 'tunings']) {
    equal(dismissed.has(helpDialogForToolbar(toolbar)), true);
  }
});

test('malformed data and storage failures are reported', () => {
  const storage = createStorage();
  saveDismissedHelpDialogs(storage, new Set([123]));
  throws(() => loadDismissedHelpDialogs(storage), /array of strings/);
  const unavailable = {
    getItem() { throw new Error('unavailable'); },
    setItem() { throw new Error('unavailable'); },
    removeItem() { throw new Error('unavailable'); }
  };
  throws(() => loadDismissedHelpDialogs(unavailable), /unavailable/);
  throws(() => saveDismissedHelpDialogs(unavailable, new Set()), /unavailable/);
  throws(() => resetDismissedHelpDialogs(unavailable), /unavailable/);
});
