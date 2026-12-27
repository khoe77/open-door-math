# Changes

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
