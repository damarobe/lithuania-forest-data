# Lithuania's forests in data

A static site in English and Lithuanian: a 3D map, 54 topic charts, a page for each of the 60 municipalities, and a data catalogue with CSV files. It needs no server code and no build step.

## Publish on GitHub Pages

1. Put the contents of this folder at the root of a repository, including the hidden `.github` folder.
2. Go to **Settings > Pages** and set **Source** to **GitHub Actions**.
3. Push to `main`, or open **Actions > Deploy to GitHub Pages > Run workflow**. The site appears at `https://<user>.github.io/<repository>/`.

The workflow is `.github/workflows/pages.yml`. To publish without it, set **Source** to **Deploy from a branch**, then choose `main` and `/ (root)`.

All paths are relative, so any repository name works. To test it on your computer, run `python3 -m http.server` in this folder and open `http://localhost:8000`. Opening `index.html` as a file does not work, because browsers block the data request.

## What is inside

| Path | Contents |
|---|---|
| `index.html`, `css/site.css`, `js/app.js` | The site, in plain HTML, CSS and JavaScript |
| `js/echarts.min.js` | Apache ECharts 6.1.0 (Apache 2.0 licence) |
| `js/map3d.min.js` | The 3D map, bundled with Three.js 0.188 (MIT licence) |
| `src/map3d.js` | Source of the 3D map |
| `data/site.json` | Everything the site draws |
| `data/*.csv` | The same data as 33 tables |
| `analysis/` | The analysis notebooks and the raw portal tables it reads |
| `fonts/` | Sofia Sans (SIL Open Font Licence) |

To change the 3D map, edit `src/map3d.js`, then run:

```
npm install three@0.188.0 esbuild
npx esbuild src/map3d.js --bundle --minify --format=iife --outfile=js/map3d.min.js
```

## Sources

- Lithuanian Data Portal (State Forest Service, State Data Agency), read through its API
- State Forest Service: forest assessment of 1 January 2026, private forest management plans 2016-2025, forestry statistics 2019-2021 and 2023 (chapters 3, 6, 7 and 9), forest condition report 2025
- National Audit Office: forest cover targets
- Forest fires in 2023: State Forest Enterprise figure reported by paninfo.lt
- Global Forest Watch country workbook for Lithuania (Hansen et al. 2013; Sims et al. 2025; Harris et al. 2021, updated by Gibbs et al. 2025)
- Statbase, FAO Global Forest Resources Assessment 2025
- worldrainforests.com, archived forest profile of Lithuania
- Boundaries: geoBoundaries (Runfola et al. 2020, https://doi.org/10.1371/journal.pone.0231866), from OpenStreetMap, ODbL 1.0

Check each publisher's terms before you reuse its data. The data catalogue page lists known problems in the data.

The analysis and text were produced with Claude. The Lithuanian text has not been checked by an editor.

The notebook records the runs as they were made, so its file paths point to the machine it ran on. Change `R`, `X` and the two boundary paths before you run it again. `X` is the Global Forest Watch workbook, which is not included here.
