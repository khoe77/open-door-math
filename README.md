# Open Door Math

Free precalculus help for MATH&141 (Precalculus I) students, with no limit on use. It covers Unit 7 now: exponential and logarithmic equations. It teaches the method instead of handing out answers.

- **Free and unlimited forever.** All math runs in the student's browser. No paid AI, no server, no question limits.
- **Understanding before answers.** A four-rung hint ladder; the full solution opens only after the student tries a line.
- **Check my work.** Students type their own steps; the tool finds the first wrong line and names the likely mistake.
- **Private.** No account, no tracking, no ads. Progress stays in the browser.
- **Works offline** after the first visit, on a phone, in English and Spanish.

## Prototype scope

Exponential and logarithmic equations (OpenStax Precalculus 2e, sections 4.1, 4.6 and 4.7):
six equation types from the Exam 3 review at three levels (Easy, Medium, Exam), worked steps for
most exponential and log equations a student types in, four local story problems, mixed review with
"what to review next", the Mistake Museum (four exhibits), seven two-minute refreshers with quick checks
(including "What is a log?"), and printable worksheets with a QR answer key.

## Files

| Path | What it is |
| --- | --- |
| `index.html`, `css/styles.css` | The page and its look |
| `js/engine.js` | Reads typed math, evaluates it, prints it, reads it aloud |
| `js/problems.js` | Problem generators with steps, hints and checks (EN/ES) |
| `js/checker.js` | Check my work: judges each line, names mistakes |
| `js/typed.js` | Worked steps for equations a student types in; every step is checked before it is shown |
| `js/path.js` | The practice path: progress per type, what to review next, mixed review sets |
| `js/content.js` | Mistake Museum, refreshers, screen text (EN/ES) |
| `js/graphs.js` | Graphs and pictures, drawn as SVG |
| `js/app.js` | Screens and interaction |
| `sw.js`, `manifest.json` | Offline support and install as an app |
| `test/run.js` | `node test/run.js` checks generated problems at every level, typed problems, refreshers and every example from the review |
| `test/site-version.js` | Checks that the version name in `sw.js` changed with the site files |
| `test/ui.js` | `node test/ui.js` (needs Playwright) checks the screens on a phone, in English, Español and Both |

See `CHANGELOG.md` for what changed and why.

## Releasing a change

Returning students get a change only when the version name in `sw.js` changes. So with **every** change to a site file:

1. Change `var CACHE = 'odm-vN'` in `sw.js` to the next number.
2. Run `node test/site-version.js --stamp` to record it.

`node test/run.js` fails if site files changed but the version name did not. The site keeps using the version a student has until they tap **Refresh** on the "New version ready" bar.

## Run locally

Open `index.html` in a browser, or run `python3 -m http.server` in this folder and visit http://localhost:8000.

## Licenses

Code: MIT. Text content: CC BY-NC-SA 4.0. Textbook links go to OpenStax Precalculus 2e and Precálculo 2ed (CC BY-NC-SA 4.0); no OpenStax text is copied.
Bundled: qrcode-generator (MIT, Kazuhiko Arase), Lexend font (SIL OFL 1.1, see `fonts/LEXEND-OFL.txt`).

The Spanish translation has not yet been reviewed.
