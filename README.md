# Fretchord
Ukulele chords and frets

Browser visitors see installation instructions and the app in a centered
column. Landscape displays chords in two horizontally scrolling rows, or
three when the fretboard is hidden, filled top to bottom; portrait displays
vertically scrolling rows.
Landscape aims for a 5:3 aspect ratio and is capped at 9:4 relative to the
viewport height, leaving space at the sides on wider screens.
Portrait fills the available width and viewport height.
In portrait, chord-category tabs appear below the toolbar while exploring,
selecting keys, scales or tunings, comparing scales, and finding chords.
In landscape, use the grip button in the key, scale, comparison, or chord
finder toolbar to change chord categories, then close the category toolbar
to return.
The hand button hides or shows the fretboard. Show it to select notes
in the chord and scale finder. The Home page's fretboard, sound and tuning
controls are also available beside the chords and fretboard in landscape,
or below them in portrait. Closing tuning returns to the previous view.
Use the My chords button beside the chord categories to open My chords; its badge
shows the number of collected chords. Drag chord diagrams onto the plus icon in
the drag toolbar to add them to the global ordered list, or onto the minus icon
to remove chords already in it. Reorder chords by dragging within My chords, or
drop one on the minus icon in its drag toolbar to remove it. Use the trash button
in the My chords toolbar to clear the whole list.
My chords is saved in browser storage and stays in step across open tabs and
windows that share that storage. If a change cannot be saved, the app says
so and leaves the list as it was. If the list cannot be read, the badge shows `!`
and the saved data is left untouched; damaged data can be reset with the trash
button. Keyboard users can press `F` on a chord to add it,
`Delete` to remove one in My chords, and `Alt`+arrow keys to reorder it.
A translucent preview follows the dragged chord. On touchscreens, press and hold
a diagram briefly before dragging; swipe normally to scroll the chord list. While
reordering, drag near an edge of the chord list to scroll it.
How-to dialogs appear when opening the Explorer, My chords, key and scale
selection, scale comparison, chord and scale finding, and tuning selection.
Close or Escape dismisses a dialog until its page is next opened; Got it
remembers the dismissal in browser storage. Use Configure How-to dialogs on the
Home page to make all of them appear again (OK) or hide them all (Dismiss all).
The Home page places its sound and tuning controls above the menu in portrait.
Add the `browser-only` class to content that should be hidden in installed
and local app layouts.

## Development

Requires Node.js 22.12 or newer.

```sh
npm install
npm run dev
```

Set `SHOW_WELCOME_ON_LOCALHOST` in `main.js` to `false` to show the app layout
on localhost, or `true` to show the browser page. This does not change PWA
display-mode detection.

Set `data-browser-layout` on the `html` element in `index.html` to `auto`,
`portrait`, or `landscape` to choose the embedded browser page's layout.
`auto` follows the viewport; the override does not rotate the screen and is
ignored in PWA and local app layouts. The effective layout is
also reflected by the `layout-portrait` or `layout-landscape` class on `html`.

Font families are defined in `:root` in `style.css`. `--layout-font-size` on
`#layout` sets the toolbar font size relative to layout width; fretboard
text uses 90% of that size, and toolbar icons scale from it. `--layout-toolbar-padding`
sets horizontal spacing relative to that font size, and
`--layout-toolbar-options-padding-block` controls the options' vertical inset.
In portrait, `--layout-fretboard-height` is capped at `12rem` and otherwise
scales with app width (`50cqw`); landscape uses flexible height. The portrait
layout also caps `--layout-font-size` at `1.2rem`. The portrait chord count
grows from 5 to 8 per row as the chord area widens. Adjust the `clamp()`
limits, offset, or `7.5rem` step in the portrait `--chords-per-row` formula;
older browsers fall back to the fixed value on `#layout`. Diagrams use a fixed aspect
ratio and show frets through 12 with single-digit starting labels;
`--chord-name-scale` sets name size relative to diagram width in each orientation. Names do not
wrap, so check that they fit when changing fonts or chord types. Set
`--layout-gap` in the default and portrait rules to adjust spacing between
toolbar rows, the main content, and the fretboard.

`npm run build` creates the production app and offline precache; `npm run preview`
serves that build locally. The first visit must be online so the service worker can
cache the app for later offline use. Toolbar icons are bundled from Font Awesome
and supplied to Web Awesome as data URLs, rather than fetched from its icon CDN.

The Home toolbar displays the production build date and time in CET (UTC+1,
without daylight saving time). It is
generated automatically during each build; the development server shows
`Development` instead. The package version in `package.json` is maintained
separately.

When running in an app display mode, including iOS standalone, the `html`
element has a `pwa` class for styling. This detects display mode, not whether
the app is installed; an installed app opened in a browser tab has no class.

### Themes

The default palette and app theme variables are in `themes/default.css`;
Web Awesome overrides remain in `style.css`. Hover colors are controlled by
`--theme-hover` and `--theme-hover-zero`; dialog colors use `--theme-dialog`
and `--theme-dialog-text`.

To add a theme, load its stylesheet after the default stylesheet in
`index.html` and override variables on `:root[data-theme="name"]`. Keep
overrides on the root so dependent variables resolve against the selected
palette. The default variables remain available as fallbacks.

The Alpine `settings.theme` value controls the `html` element's `data-theme`
attribute, so changing it selects a loaded theme immediately. It defaults to
`default`; there is no selection UI or persistence yet.

### Listening to notes

The scale selector includes Harm. Min. (harmonic minor) and Mel. Min. (melodic
minor). Melodic minor uses the ascending form as a fixed note set throughout the
app; classical descending melodic minor instead uses natural minor. The existing
Minor scale is natural minor.

Select a key or scale to hear its notes, a tuning to hear its open strings, or a
chord diagram to hear its displayed fingering strummed. Select a tuning again
to replay its open strings. A new selection stops
the previous sound. Scale previews end on the root an octave higher. Chord
playback uses the selected tuning: Standard (G4–C4–E4–A4), D-Tuning
(A4–D4–F#4–B4), or Baritone (D3–G3–B3–E4).
Changing tuning keeps the selected sounding key. Use the volume
button to mute or unmute playback.

Adjust the synthesized string `volume` (in dB) and Tone.js scheduling
`lookAhead` (in seconds) in `audio.js`. Higher volume may clip; a shorter
look-ahead can improve response but may cause glitches.

String variation adds subtle per-string differences in attack, brightness,
sustain and strum timing to chord previews, without changing their pitches.
It is enabled by default through `settings.stringVariation` in `main.js`.
Scale and tuning previews are unchanged.

Chord previews also use a quiet, short resonator when two sounding strings have
a close harmonic. It approximates string coupling rather than physically
modeling two-way energy transfer. Muted strings, scales and tuning previews
are excluded.

When a chord is selected, other scale notes appear as smaller circles while
colored chord notes remain full-size.
In a category tab without the selected chord, the fretboard shows the scale
full-size. The selection returns with its tab, unless another chord is selected.
Changing or swapping the key or scale clears it only if the new scale lacks the
chord.

### Left-handed view

Use the hand button in the tuning toolbar to reverse the fretboard horizontally.
The view defaults to right-handed and resets on reload.

### Comparing scales

Use the half-circle button in the key or scale toolbar to choose a separate
key and scale for comparison. The comparison selection is retained when the
toolbar is closed. Use the original key/scale button to swap the two scales.
The original button is underlined in red and the comparison button in green.
On the fretboard, red notes belong only to the original
scale, green notes only to the comparison scale, and yellow notes to both. Note
names use the comparison scale's spelling. The chord list shows the union of
both scales for the selected chord category, sorted alphabetically; select All
to include every category. Diagram symbols use the same colors to indicate
which scale suggests each chord. Enharmonic chords are shown once.
Select a chord to play it and highlight its diagram notes on the fretboard;
other comparison notes shrink. Select it again to clear the highlight. Changing
the comparison key or scale clears the highlight without changing the Explorer
chord selection. Set `--layout-reference-note-scale` in `style.css` to adjust
the size of smaller reference notes.

### Scale finder

The Scales option in the finder displays the selected scale's note names as
smaller circles. Select or deselect any fret by clicking it; multiple frets can
be selected on each string. After three distinct pitches are selected, matching
scales appear as buttons. Select one to highlight its notes, or select it again
to clear the highlight. Other scales with the same notes are shown dimmed.
Use the check button to set the highlighted scale as
the app's current key and scale and return to Explore with no chord selected.

In either finder mode, when the current scale is not C Major, use the keyboard
button to switch the reference notes between the current scale and C Major.
The button retains its setting when hidden. A selected scale result still
displays its own notes until deselected.

In Chords mode, select at least two notes to see all matching chord diagrams.
Scale notes also appear as smaller circles, while selected notes and chord tones
remain full-size. Use the category tabs to filter matching chords; select All
to show every group.

The finder shows an icon until two chord notes are selected, or whenever no
scales match the selected pitches.

### Chord shape viewer

With the development server running, open `/sandbox/chords.html` to inspect and
cycle through standard-tuning shapes up to fret 12. The viewer shows shapes that
fit within six rows. Open and muted strings appear in the first row; for shifted
shapes, a number beside the second row indicates its fret. Fret 12 is displayed as 0.
Copy the JSON selection into `chordIndices` in `chords.js`; use Load to restore
an edited selection and Reset to return to the indices in that file. Enharmonic
spellings are selected separately. The app uses the same shapes and the same
layout rules (`diagram.js`); the viewer renders them as ASCII and the app as SVG.

## App icons

The browser favicon and PWA manifest use `public/favicon.svg` as the standard scalable
icon. For broader install support, square 192×192 and 512×512 PNG icons can also be added.
