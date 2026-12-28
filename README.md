# Open Door Math

Free, unlimited precalculus help for MATH&141 (Precalculus I) students. It teaches the method instead of handing out answers.

- **Free and unlimited forever.** All math runs in the student's browser. No paid AI, no server, no question limits.
- **Understanding before answers.** A four-rung hint ladder; the full solution opens only after the student tries a line.
- **Check my work.** Students type their own steps; the tool finds the first wrong line and names the likely mistake.
- **Private.** No account, no tracking, no ads. Progress stays in the browser.
- **Works offline** after the first visit, on a phone, in English and Spanish.

## Prototype scope

Exponential and logarithmic equations (OpenStax Precalculus 2e, sections 4.1, 4.6 and 4.7):
six equation types from the Exam 3 review, four local story problems, the Mistake Museum
(exhibits 12 to 15), three two-minute refreshers, printable worksheets with a QR answer key.

## Files

| Path | What it is |
| --- | --- |
| `index.html`, `css/styles.css` | The page and its look |
| `js/engine.js` | Reads typed math, evaluates it, prints it, reads it aloud |
| `js/problems.js` | Problem generators with steps, hints and checks (EN/ES) |
| `js/checker.js` | Check my work: judges each line, names mistakes |
| `js/content.js` | Mistake Museum, refreshers, screen text (EN/ES) |
| `js/graphs.js` | Graphs and pictures, drawn as SVG |
| `js/app.js` | Screens and interaction |
| `sw.js`, `manifest.json` | Offline support and install as an app |
| `test/run.js` | `node test/run.js` checks 400 generated problems and every example from the review |

See `CHANGELOG.md` for what changed and why.

## Run locally

Open `index.html` in a browser, or run `python3 -m http.server` in this folder and visit http://localhost:8000.

## Licenses

Code: MIT. Text content: CC BY-NC-SA 4.0. Textbook links go to OpenStax Precalculus 2e and Precálculo 2ed (CC BY-NC-SA 4.0); no OpenStax text is copied.
Bundled: qrcode-generator (MIT, Kazuhiko Arase), Lexend font (SIL OFL 1.1, see `fonts/LEXEND-OFL.txt`).

The Spanish translation has not yet been reviewed.
