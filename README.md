# Cosmically Unbothered

Run `ruby build.rb` from this folder after cloning or editing. Open the resulting
`index.html` directly in a browser. Ruby uses its standard library only.
The generated file works offline and is ignored by Git. Edit the sources below.

- `template.html` contains the page layout and three build placeholders.
- `css/style.css` controls the appearance.
- `data/interpretations.json` groups readings by topic and planet. Edit
  `opening` and `followUp` for the two themes. Use `review` for retrogrades and
  returns, and `direct` for forward motion and departures.
  Use `good` and `bad` for possible ease and friction. Mixed readings show both.
  Keep the themes specific and the circumstances open. Avoid assuming events,
  relationships or employment, and leave out instructions and homework.
- `data/natal.json` supplies two endings per tone for each natal planet.
  The calendar pairs these with the topic themes in chronological order.
- `data/uk-towns.json` contains town and district names, latitude and longitude.
- `js/calculations.js` calculates UK birth times, signs and transit scores.
- `js/transits.js` follows sign visits and personal aspect windows (1° orb) across months and years.
- `js/app.js` handles settings, town search and the birth form.
- `js/gantt.js` plots monthly calendar picks when the selected profiles have no
  birth chart. Those blocks open calendar months and do not encode duration.
  With a birth chart the timeline shows personal highlights within 1° of a natal aspect.
  It checks the adjoining years for visits that cross New Year. A diamond
  marks an exact contact and stripes mark a return during the displayed year.
- `js/timeline.js` renders the calendar, selects interpretations and manages memories.
- `build.rb` sets the topic and planet order, checks the data and bundles the page.

Birth inputs and memories belong in the running app only. Refreshing clears them.
The source includes the two original display names and default Sun signs.

## Credits

[Astronomy Engine 2.1.19](https://github.com/cosinekitty/astronomy) is included
under its MIT licence in `vendor/astronomy-engine.js`. UK locations are adapted
from [GeoNames cities500 and admin2Codes](https://download.geonames.org/export/dump/)
under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The list was
filtered to GB locations using Europe/London and coordinates rounded to four decimals.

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
- `test/data.test.js` checks towns, form clearing and the interpretation library.

The test page uses local browser builds of Mocha 10.8.2 and Chai 4.5.0.
Chai 4 exposes the global used by these scripts. Licences are in `vendor/`.
These test libraries are excluded from the standalone calendar.
