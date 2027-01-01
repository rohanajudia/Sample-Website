# Gym coach

This folder is the finished build of the app. Its source is in the Gym repository, so make changes there,
run `npm run build`, and copy `dist/` here, without its `pictures` folder.

The exercise pictures are fetched while this site is published: `.github/workflows/pages.yml` runs
`tools/gym-pictures/get.mjs`, a copy of the `pictures` folder of the Gym repository. Their licence allows them
in the app but not in a public repository. If they can't be fetched, the app shows the trained muscles instead.

[Exercise data by RepDB (repdb.co)](https://repdb.co)
