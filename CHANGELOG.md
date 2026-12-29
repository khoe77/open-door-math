# Changes

## Final round for Unit 7: December 29, 2026

1. **"New version ready" (51).** When an update has downloaded, a bar says "A new version of Open Door Math is ready. Your work is saved." with **Refresh** and **Later**. The new version waits until the student taps Refresh; it no longer swaps in silently. Before reloading, the open problem, every checked line and anything typed but not yet checked are saved and put back afterwards. Updates are looked for on each visit and when the student comes back to the tab (at most once an hour). New files are fetched fresh from the network, not from the browser's own cache. The offline copy is now version odm-v7.
2. **Exact answers are finished.** `ln(x+1) = 0` ends with x = 0: "x + 1 = e^0", then "e^0 = 1", then "x = 0". The same goes for any ln equal to 0.
3. **More worked steps:**
   - A power divided by a number, such as `2^x/4 = 8`: multiply both sides by 4, then use a common base.
   - Logs on both sides with a number, such as `log(x) + 1 = log(x+9)`: get both logs on one side, then the quotient rule. The title says "Logs on both sides".
   - Powers of the same base added or subtracted, such as `2^(x+1) - 2^x = 8` and `3^(x+2) + 3^x = 90`: split the bigger power (2^(x+1) = 2·2^x), factor, work out the parentheses, then solve.
4. **The slider line on the "What is a log?" graph** starts at x = 5.5, between the (3, 8) and (8, 3) labels, so it covers neither. This is checked at 320, 390 and 1000 pixels wide.
5. **A place for one short video on each equation type (17 to 20).** It stays hidden until a video exists, and a video shows only when it has both English and Spanish captions and transcripts. Nothing downloads until the student taps Play. Offline, it says so and points to the transcript, which works without internet. A video that fails to load shows a message. Videos are never stored in the offline copy. To add one, fill in its entry in `VIDEOS` in `js/content.js` and put the files in `videos/`.

Fixed after review (Bryan):
- **After "Later", the old version now stays until Refresh.** The offline copy used to save fresh files into the current version on every visit, so a new version slipped in anyway. Now a kept file is always used as it is, and the network is used only for a file that is not kept. Tested by publishing an update, tapping Later and reloading three times.
- **Refresh in one tab no longer reloads other open tabs.** Only the tab where Refresh was tapped reloads. Another tab keeps its work, and its own Refresh saves and reloads it. Tested with two tabs holding different problems.
- **Video messages in Both** show the English and the Spanish as two parts instead of running together.
- **Every change to the site must change the version name in `sw.js`** (now odm-v7), or returning students never get it. `node test/run.js` checks this with `test/site-version.js`, and README.md says how.

Found in the review of this round: the Play button first used the same marker as the practice buttons, so tapping it started a new problem. It now has its own marker, and the browser test checks it.

Tests: `node test/run.js` 4,787 checks and `node test/ui.js` 94 browser checks, 0 failures. The browser test publishes a real new version to the service worker, checks the bar appears, taps Refresh and checks the typed line and the problem are still there.

Still open, by decision: the Spanish review (11) and the student trial (52) happen after this unit is finished and before the next unit starts. The Spanish keeps its "not yet reviewed" note, and the site is not shared with students until both are done. The videos themselves (17 to 20) are not made yet.

## Fixes after Round 3: December 28, 2026

1. **Answers of x = 0 are found.** `e^x = 1`, `3^x = 5^(2x)` and `2^(2x) + 3*2^x - 4 = 0` said "no solution". The solver treated the tiny grid points near 0 as zeros too, so the real root looked like a flat stretch of the curve. Now 0 is tested on its own. `3^x = 5^(2x)` ends with "x = 0" instead of "x = 0/(ln 3 - 2ln 5)".
2. **Log bases are subscripts everywhere,** including letter bases in the rules (log<sub>b</sub> M = k, the product, quotient and power rules, change of base). Read aloud says "log base b of M". A student who types `log_b` is still read the same way as before.
3. **log(x) = log<sub>10</sub>(x)** shows the 10. A base that is written out is always shown.
4. **Refresher notes and graph legends show math:** 2<sup>3</sup> = 8 and log<sub>2</sub>(x), not `2^3` and `log_2(x)`.
5. **More worked steps:** growth and decay with a decimal base (`100(1.05)^t = 200`, `500(0.8)^t = 200`), a log equal to the log of a number (`ln(3x) = ln(12)`, `log(2x + 1) = log(9)`), and powers equal to unit fractions (`5^(-2x) = 1/625`).
6. **The number keys are arranged like a calculator on wide screens** (7 8 9 on top, 0 at the bottom), with the math keys beside them. Phones keep the compact layout.
7. **Random typed problems are tested** against answers worked out separately in the test: 306 problems (6 fixed ones, then 300 random ones from nine families), including x = 0, negative and fractional answers. Any seed can be tried with `ODM_SEED=5 node test/run.js`. This test found one wrong answer, now fixed: `2^x + 6 = 8` was read as `2^(x + 6) = 8` and answered x = -3. A practice problem made from typed text must now have exactly the answers of what was typed.

Tests: `node test/run.js` 4,739 checks and `node test/ui.js` 64 browser checks, 0 failures. The offline copy is now version odm-v5, so returning students get these fixes.

## Round 3: December 28, 2026

Practice path, more worked steps and ease of use. The videos (17 to 20) are not in this round: they wait for a decision.

### Teaching and practice

- **28. Worked steps for typed problems.** Most exponential and log equations a student types now get the same steps, hints and condition check as the practice types: common bases (`3^(2x-1) = 27`, `9^(x-1) = 27^x`), a power with numbers around it (`3*2^x + 5 = 53`), logs of both sides (`e^x = 2^(x+1)`), quadratics in disguise in any arrangement and with base 2 (`e^(2x) - 7e^x + 12 = 0`, `4^x - 6*2^x + 8 = 0`), a log with a coefficient (`2log(x) = 4`), log equals log, and sums and differences of logs with any linear insides (`log_2(x+1) + log_2(x-1) = 3`), including ones that need the quadratic formula. Every step is run through Check my work before it is shown; if any step would not pass, the site shows no steps rather than a wrong one.
- **30. More variety.** Each of the six types now has well over 100 different problems (it was 12 for "combine a sum"). The home page says "Practice as much as you want" instead of "Unlimited problems". A "needs logs" problem no longer uses bases that are powers of one number, such as 8 and 4.
- **31. A practice path.** Easy, Medium and Exam levels for the six equation types; Exam uses the harder forms above. "Review next" picks a type from what the student did: a type where they opened the full solution, then one where they used a hint, then one not tried yet. A type is "solid" after three in a row on their own. Mixed review gives six problems (four equation types, two stories) with the type hidden until each is done, then a summary. Worksheets and their answer keys keep the level.
- **32. Logs from the start.** New refreshers: "What is a log?", "Log rules", "Where a log exists" and "Logs on your calculator", with a graph of 2^x and log_2(x). The home page links to "What is a log?", and the method hint links to the refresher that fits.
- **33. More quick checks.** Every refresher has five to seven questions, one at a time, with "Another question". Answers are checked by value, so `x = -2`, `-2`, `sí` and `u²` all work. A right answer shows why; a second wrong try shows the answer and why.
- **34. Which unit.** The home page says "Covers now: Unit 7, exponential and logarithmic equations (OpenStax 4.1, 4.6, 4.7). Other MATH&141 units are not here yet." The page description and app description say the same.

### Ease of use

- **37.** On a phone, practice comes first (the first type is now on the first screen, at about 720 pixels instead of 1,070), the math keys fold away until asked for, and the hint ladder sits above the graph.
- **38.** Each line can be edited or deleted, and "Undo last line" removes the last one. The lines after it are checked again.
- **39.** The math keys have number keys, a decimal point and ×.
- **40.** Fractions are stacked as in the textbook. Inside an exponent, such as `(1/2)^(t/6)`, a slash is kept because it is easier to read.
- **41.** Mistake Museum exhibits are numbered 1 to 4 for this unit.
- **42.** A damaged or cut-off worksheet or answer-key link shows a clear message instead of a blank page.

### Found and fixed in the review of this round

- `3*2^x = 48` was read as `32^x = 48`.
- A correctly rounded small answer, such as `x = 0.067` for 1/15, was called "rounded too early". The stated rule (3 decimal places) is now followed.
- Long lines in worked steps could widen the page on a narrow phone; they now scroll inside their step.
- "Combine a sum" problems with `x + c` inside now name the signs correctly in their mistake messages.

### Tests

- `node test/run.js`: 4,066 checks, 0 failures. New checks cover every item above: 23 typed problems step by step, 100+ different problems per type, every level of every type, the practice path, every refresher question, stacked fractions and damaged links.
- `node test/ui.js` (new, needs Playwright): 55 browser checks at phone width, including edit and delete, number keys, mixed review, and no overflow or missing text at 320 pixels in English, Español and Both.
- Also checked by hand in a browser: offline use after the first visit (new files are in the offline copy, version odm-v4), and an automatic accessibility scan (axe) with no violations other than the keypad keys, whose spoken names ("power", "square root") differ from the symbols on them on purpose (item 49).

### Still open

- **11.** The Spanish, including the new text from this round, needs review by a fluent math colleague.
- **17 to 20.** Videos: waiting for a decision.
- Round 4: 51 ("New version ready" message) and 52 (student trial plan), then the next unit.

## Round 2: December 27, 2026

### Graphs and pictures (drawn in the browser, so they work offline)

- **12.** Every equation has a graph of both sides, with a slider. Before the student finishes it asks for an estimate; afterwards it marks the solution. When the numbers are too large or small to draw, it graphs ln(left) - ln(right).
- **13.** Regions where a log does not exist are shaded, and the impostor answer is shown inside them.
- **14.** e^x is drawn above a negative height it never reaches.
- **15.** Pictures for all four stories, and for the Mistake Museum and two refreshers.
- **16.** Worked solutions play one line at a time, with the changed part highlighted, and can be paused.

### Teaching quality

- **21.** The full solution opens after one correct line, two different tries, or two hints.
- **22.** "The next step" follows the student's last correct line, including lines in u and rearranged lines.
- **23.** A bare right answer asks for one line of work, or the student can skip to the solution card.
- **24.** The answer box shows a neutral example.
- **25.** Common mistakes are named, such as multiplying the base by the exponent, dropping a log, switched factor signs, or one wrong sign.
- **26.** The rounding rule is stated. 2.73 for 2.727 is called correctly rounded but short, not an error.

### Accessibility

- **44.** Focus stays on the hint button, and moves to the solution when it opens. Feedback is announced.
- **45.** Focus outlines, input borders, tags and marks meet contrast rules in light and dark.
- **46.** Every page has a main heading and its own tab title.
- **47.** Spoken math says where a group starts, and powers inside sentences are read as powers.
- **48, 49.** The words setting and the keypad keys have clear names in both languages.

### Found and fixed in the review of this round

Slider line covering answer labels, parabolas cut off, clipped dollar labels, step highlights that marked only brackets, "5 to the 4" read as "54", hyphens used as minus signs, one low-contrast menu label.

### Also fixed

- **35.** No more `-1x` or "4 ≈ 4".

### Still open

- **11.** The Spanish, including new text from this round, needs review by a fluent math colleague.
- Round 3: videos (17 to 20), more worked types and a practice path (28 to 34), ease of use (37 to 42), then 51 and 52.

## Round 1: December 27, 2026

Fixes from the full review of December 27, 2026. Numbers match the review list.

### Math checking

- **1. Substitution.** Lines in `u` are checked after `u = e^x`. Another letter works once the student defines it.
- **2. False solutions.** The solver compares sizes safely, so `4^x = 2^(x+3)` gives only `x = 3`. Equations that are always true are named as such.
- **3. "No real solution."** The search now covers very large and very small answers. When it finds nothing it says so, without claiming there is none. Students can type `no solution`.
- **4. Unrelated lines.** Unknown letters are refused. A line that lets in new answers, such as `x^2 = 16`, gets a caution. A line that loses an answer is marked wrong. A line with exactly the same solutions, such as `x^3 = 64`, is still accepted, because it is equivalent.
- **5. Story problems.** Formula, setup and algebra lines are checked.
- **6. Units.** `116°F`, `34.16mg` and similar are read correctly.
- **7. Impostor answers.** Typed problems now explain an extraneous answer.

### English and Spanish

- **8 and 9.** English, Español and Both are in the top bar of every page and change the whole page at once. Typed work is kept.
- **10.** Remaining English text is translated. Read aloud speaks both languages in Both.
- **11. Still open.** The Spanish, including the new text from this round, needs review by a fluent math colleague.

### Safety

- **36.** The open problem, lines, hints and half-typed line survive a refresh. They stay on the device.
- **43.** "Something looks wrong?" at the bottom of every page prepares a report to copy. Nothing is sent automatically.
- **50.** Every failing example from the review is now a test (`node test/run.js`).

### Also fixed along the way

- **27.** A correctly rounded story answer is no longer told to round.
- **29.** `sin`, `cos` and similar are refused with a message instead of being misread.

### Next

Round 2: graphs and pictures (12 to 16), teaching quality (21 to 26), accessibility (44 to 49).
