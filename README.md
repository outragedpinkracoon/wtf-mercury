# wtf-mercury

Source for the WTF Mercury site.

Run `ruby build.rb` from this folder after cloning or editing. Open the resulting
`index.html` directly in a browser. Ruby uses its standard library only.
The generated file works offline and is ignored by Git. Edit the sources below.

For local testing, open `local.html` instead: it starts with two people already
filled in. To use your own details, create `data/local.json` and rebuild:

```json
[{"id": "you", "name": "Alex", "date": "1990-06-15", "time": "12:00", "town": "York"},
 {"id": "other", "name": "Jo", "date": "1988-11-02", "time": "12:00", "town": "Leeds"}]
```

Both files are ignored by Git. Publish only `index.html`, `privacy.html`, `terms.html`, `count.html`, `share.png` and `icon.png`.

- `template.html` contains the page layout and three build placeholders.
- `share.png` is the preview image shown when someone shares a link. When it changes, raise the
  number in `share.png?v=5` in `template.html` so apps fetch the new one.
- `icon.png` is the pink-yolked egg in the browser tab, borrowed from Januar-eggy. When it changes, raise
  the number in `icon.png?v=1` in all three templates. `icon.svg` is the original drawing.
- `css/style.css` controls the appearance. The build embeds the files in `fonts/`.
- `data/interpretations.json` maps each life area and planet to a sub-area via
  `label`. The older monthly wording and `data/natal.json` are kept for reference.
- `data/timeline.json` supplies the same explanation to the calendar and timeline.
  Look up the life area, then the label, then `good`, `bad` or `mixed`.
  Describe how that area of life might feel without assuming specific events.
- `data/uk-towns.json` contains town and district names, latitude and longitude.
- `js/calculations.js` calculates UK birth times, signs and transit scores.
- `js/transits.js` follows sign visits and personal aspect windows (1° orb) across months and years.
- `js/mercury.js` draws Mercury, its moods and one-liners, and works out the retrograde dates.
- `js/wheel.js` draws the year wheel, the month beside it and the wheel or list switch.
- `privacy-template.html` is the privacy statement. Update it whenever stored data, hosting or contact details change.
- `terms-template.html` is the disclaimer. The birth form and footer link to it.
- `js/remember.js` saves, restores and forgets charts. `js/start.js` restores them on load.
- `js/app.js` handles settings, town search and the birth form.
- `js/timeline.js` renders the calendar and selects interpretations for all four views.
- `js/endings.js` answers “When does it end?”.
- `js/why.js` explains red or green calendar picks grouped by topic for the year.
- `build.rb` sets the topic and planet order, checks the data and bundles the page.

Visitors add their own birth date, time and UK birthplace, and can add a second
person to compare. Without a birth time, readings use the Sun sign and skip the Moon. Names and charts stay in the current tab and clear on refresh,
unless a visitor ticks “Remember”, which saves them in that browser’s local storage.
A Content Security Policy stops the page sending data to other sites in the background.

## Counting visits

Birth details must never reach GoatCounter. `count.html` holds one fixed image address and no
scripts, and `index.html` loads it in a sandboxed frame. The security policy on `index.html`
doesn't allow GoatCounter, so the calendar's code can't contact it even by mistake. Never add
GoatCounter's `count.js` or its address to `index.html`.

Only builds with `COUNT_VISITS=1` include the frame. The publish workflow sets it, so local
copies and tests aren't counted. `test/privacy.test.js` checks the policy.

## Credits

[Astronomy Engine 2.1.19](https://github.com/cosinekitty/astronomy) is included
under its MIT licence in `vendor/astronomy-engine.js`. UK locations are adapted
from [GeoNames cities500 and admin2Codes](https://download.geonames.org/export/dump/)
under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The list was
filtered to GB locations using Europe/London and coordinates rounded to four decimals.

Fonts are [Fraunces](https://github.com/undercasetype/Fraunces) and
[Bricolage Grotesque](https://github.com/ateliertriay/bricolage), both under the
SIL Open Font License in `fonts/`.

## Calendar checks

Run `ruby build.rb` and open `tests.html` in your browser. On macOS:

```sh
ruby build.rb
open tests.html
```

The report lists passing and failing checks. Click a test title to see its code.
Refresh after editing JS or tests. Rebuild after changing the template or data.
The build generates a local fixture in `test/fixture.js` using the same markup
and data as the calendar. The test page runs the real JS against that fixture.

- `test/calculations.test.js` covers UK time changes and planetary positions.
- `test/calendar.test.js` checks scoring, summaries, filters and natal aspects.
- `test/transits.test.js` checks transit boundaries, inactive gaps and retrograde returns.
- `test/privacy.test.js` checks the calendar can't contact GoatCounter or any other site.
- `test/data.test.js` checks towns, form clearing and the interpretation library.

The test page uses local browser builds of Mocha 10.8.2 and Chai 4.5.0.
Chai 4 exposes the global used by these scripts. Licences are in `vendor/`.
These test libraries are excluded from the standalone calendar.
