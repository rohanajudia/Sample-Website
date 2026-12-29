# Six-day gym coach

A workout planner, guided session and lifting log in plain HTML, CSS and JavaScript. There is no build step.

- `index.html` is the whole app. Exercises are in `RAW` and the weekly split is in `DAYS`.
- `sw.js` makes it work offline. Add any new file to its `FILES` list.
- `manifest.webmanifest` and `icons/` let a phone install it to the home screen.
- Workouts are saved only in the browser that logged them.

To run it locally, serve this folder, for example `npx serve .`, and open the address it prints.
The fonts are Barlow and Barlow Condensed, under the SIL Open Font License in `fonts/OFL.txt`.
