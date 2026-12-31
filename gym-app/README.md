# Gym coach

A workout planner, guided session and lifting log, built with React and TypeScript. It works offline and installs to a phone's home screen. Workouts are saved only on the phone that logged them.

```
npm install
npm run dev      # try it locally
npm test         # plan, saved data and backup tests
npm run build    # checks types and writes the finished app to dist/
```

- `src/data` has the exercises, workouts, setup questions and guide.
- `src/logic` builds plans, reads the log and cleans saved data. It has no React in it, so it is easy to test.
- `src/store.ts` holds all app data. Saving goes through its `storage` object, so an online account can be added there later.
- `src/screens` and `src/components` are what you see.
- `public/about` is the landing page.
- `src/sw.js` keeps the app working offline. The build fills in its version and file list.

Data from the first version of the app is brought up to date in `src/logic/saved.ts` when the app opens.
The fonts are Barlow and Barlow Condensed, under the SIL Open Font License in `public/fonts/OFL.txt`.

To host it on Cloudflare, connect this repository to a Worker named `gym`, with `npm run build` as the build command
and `npx wrangler deploy` as the deploy command.
