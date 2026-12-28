# Changes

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
