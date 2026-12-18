# Cosmically Unbothered

Run `ruby build.rb` from this folder after cloning or editing. Open the resulting
`index.html` directly in a browser. Ruby uses its standard library only.
The generated file works offline and is ignored by Git. Edit the sources below.

- `template.html` contains the page layout and three build placeholders.
- `css/style.css` controls the appearance.
- `data/interpretations.json` groups readings by topic and planet. Edit
  `opening` for the first or retrograde reading and `followUp` for the next phase.
- `data/uk-towns.json` contains town and district names, latitude and longitude.
- `js/calculations.js` calculates UK birth times, signs and transit scores.
- `js/app.js` handles settings, town search and the birth form.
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

After building, run `node test/calendar.cjs` from the project root to check
the sign-only calendar, recurring themes and natal aspect calculations.
Birth details are cleared after calculation. Natal degrees remain in memory
until refresh. A sign selected manually changes the houses only.
