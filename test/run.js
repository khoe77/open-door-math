// Node test: load engine, problems, checker as browser globals.
globalThis.ODM = {};
require('../js/engine.js'); globalThis.ODM.engine = require('../js/engine.js');
require('../js/problems.js'); require('../js/checker.js');
const E = ODM.engine, P = ODM.problems, C = ODM.checker;
let fails = 0, n = 0;
function fail(msg, p) { fails++; if (fails < 25) console.log('FAIL', msg, p && (p.prompt || p.type)); }
for (const t of P.TYPES) {
  for (let i = 0; i < 40; i++) {
    const p = P.make(t.id); n++;
    if (p.kind === 'app') {
      const last = p.steps[p.steps.length - 1];
      let r = C.check(p, last.math); if (r.status !== 'done') fail(t.id + ' last step not done: ' + last.math + ' ans ' + p.answer + ' ' + r.status, p);
      r = C.check(p, p.exact); if (r.status !== 'done') fail(t.id + ' exact not done: ' + p.exact + ' -> ' + r.status, p);
      for (const w of p.wrongs) { if (Math.abs(w.value - p.answer) <= 0.5*Math.pow(10,-p.decimals)) fail(t.id+' wrong equals answer '+w.value, p); }
      for (const s of p.steps) { if (E.lineHTML(s.math) == null) fail(t.id + ' step unparsable: ' + s.math, p); }
      continue;
    }
    let eq; try { eq = E.parseLine(p.prompt); } catch (e) { fail('prompt parse ' + e.message, p); continue; }
    for (const s of p.solutions) if (!E.satisfies(eq, s)) fail('solution fails prompt ' + s, p);
    for (const x of p.extraneous) { const l = E.evaluate(eq.lhs, x); if (isFinite(l)) fail('extraneous is defined ' + x, p); }
    p.steps.forEach((s, k) => {
      const r = C.check(p, s.math);
      const lastK = p.steps.length - 1;
      const ok = r.status === 'correct' || r.status === 'done' || (r.status === 'candidates' && p.type === 't6');
      if (!ok) fail(`${t.id} step ${k} "${s.math}" -> ${r.status} ${r.msg && r.msg.en}`, p);
      if (k === lastK && r.status !== 'done') fail(`${t.id} last step not done "${s.math}" -> ${r.status}`, p);
    });
    const ex = C.check(p, p.exact); if (ex.status !== 'done') fail(t.id + ' exact not done ' + p.exact + ' ' + ex.status, p);
    if (p.approx != null) { const ap = C.check(p, 'x = ' + p.approx); if (ap.status !== 'done') fail(t.id + ' approx not done ' + p.approx, p); }
    // round trip: the student types the same problem
    const own = P.fromText(p.prompt);
    if (own.type !== p.type) fail(`${t.id} fromText gave ${own.type} for "${p.prompt}"`, p);
    else if (own.solutions.length !== p.solutions.length || !own.solutions.every((v, j) => E.close(v, p.solutions[j], 1e-9))) fail('fromText solutions differ', p);
  }
}
// mistake detection samples
const m = [];
const p6 = P.make('t6', { q: [3, 2, 9, -1] });
m.push(['t6 log of sum', C.check(p6, 'log_3(x + x - 8) = 2').exhibit === 12]);
m.push(['t6 candidates', C.check(p6, 'x = 9 or x = -1').status === 'candidates']);
m.push(['t6 done', C.check(p6, 'x = 9').status === 'done']);
const p5 = P.make('t5', { bk: [2, 3], c: 1 });
m.push(['t5 log diff split', C.check(p5, 'log_2(x - (x - 1)) = 3').exhibit === 12]);
m.push(['t5 log over log', C.check(p5, 'log_2(x)/log_2(x - 1) = 3').exhibit === 12]);
m.push(['t5 fraction answer', C.check(p5, 'x = 8/7').status === 'done']);
m.push(['t5 decimal answer', C.check(p5, 'x = 1.143').status === 'done']);
const p3 = P.make('t3', { r1: 8, r2: -3 });
m.push(['t3 ln negative', C.check(p3, 'x = ln 8 or x = ln(-3)').exhibit === 13]);
m.push(['t3 early round', C.check(p3, 'x = 2.07').exhibit === 14]);
m.push(['t3 identity', C.check(p3, 'x = x').status === 'identity']);
const a1 = P.make('a1');
m.push(['a1 simple interest', C.check(a1, String(a1.wrongs[0].value)).exhibit === 15]);
m.push(['a1 money with $ and commas', C.check(a1, 'A = $' + ODM.problems.money(a1.answer)).status === 'done']);
const gen = P.fromText('2^x + 3 = 11');
m.push(['generic solve', gen.type === 'generic' && gen.solutions.length === 1 && E.close(gen.solutions[0], 3)]);
m.push(['generic check line', C.check(gen, '2^x = 8').status === 'correct']);
m.push(['typed spaces', P.fromText('log_3 (x) + log_3(x - 8) = 2').type === 't6']);
m.push(['typed ln', P.fromText('ln(x+2)=3').type === 't4']);
m.push(['typed e quadratic', P.fromText('e^(2x) - 5e^x = 24').type === 't3']);
m.push(['typed 8^(x+3)=7^x', P.fromText('8^(x+3)=7^x').type === 't2']);
m.push(['typed 4^x=8', P.fromText('4^x = 8').type === 't1']);
m.push(['typed log(2x)=4', P.fromText('log(2x) = 4').type === 't4']);
for (const [name, ok] of m) { if (!ok) { fails++; console.log('FAIL mistake:', name); } }

// ---------- Review of December 27, 2026: every example that failed, kept as a test ----------
require('../js/content.js'); require('../js/graphs.js');
let r = 0;
function expect(item, got, want) { r++; if (String(got) !== String(want)) { fails++; console.log(`FAIL review item ${item}: got ${got}, want ${want}`); } }
function lines(item, prompt, list) { // each accepted line becomes history for the next
  const p = P.fromText(prompt), past = [];
  for (const [text, want] of list) { const st = C.check(p, text, past).status; expect(`${item} [${prompt}] ${text}`, st, want); if (/correct|extra|candidates/.test(st)) past.push(text); }
}
lines(1, 'e^(2x) - 5e^x = 24', [['u = e^x', 'correct'], ['u^2 - 5u - 24 = 0', 'correct'], ['u^2 - 5u + 24 = 0', 'wrong'], ['(u-8)(u+3) = 0', 'correct'], ['u = 8 or u = -3', 'correct'], ['u = 5', 'wrong'], ['e^x = 8', 'correct'], ['x = ln 8', 'done']]);
lines(1, 'e^(2x) - 5e^x = 24', [['u^2 - 5u - 24 = 0', 'correct'], ['u^2 = 64', 'extra']]);
lines(1, 'e^(2x) - 7e^x + 12 = 0', [['w^2 - 7w + 12 = 0', 'parse'], ['w = e^x', 'correct'], ['w^2 - 7w + 12 = 0', 'correct'], ['w = 3', 'extra'], ['w = 3 or w = 4', 'correct'], ['x = ln 3', 'extra'], ['x = ln 3 or x = ln 4', 'done']]);
expect(2, P.fromText('4^x = 2^(x+3)').solutions, 3);
expect(2, P.fromText('3^(2x) = 9^x').error, 'identity');
lines(2, '4^x = 2^(x+3)', [['2^(2x) = 2^(x+3)', 'correct'], ['2x = x + 3', 'correct'], ['x = 3', 'done']]);
lines(3, 'log(x) = 4.5', [['x = 10^4.5', 'done']]);
lines(3, 'log(x) = 4.5', [['x = 31622.777', 'done']]);
lines(3, 'ln(x) = -20', [['x = 0', 'wrong'], ['x = e^(-20)', 'done']]);
lines(3, 'e^x = -3', [['x = 1', 'wrong'], ['no solution', 'done']]);
for (const q of ['e^x + 5 = 5', 'e^x = 0', 'x + 1 = x', '1/(x-2) = 0', 'x^2 = -1']) expect('3 none: ' + q, P.fromText(q).solutions.length, 0);
expect('3 double root', P.fromText('x^2 - 6x + 9 = 0').solutions, 3);
lines(4, 'log_2(x) - log_2(x - 2) = 1', [['x^2 = 16', 'extra'], ['a + b = 8', 'parse'], ['z = 4', 'parse'], ['X = 4', 'done']]);
lines(4, 'x^2 - 5x + 6 = 0', [['x - 2 = 0', 'wrong'], ['x = 2', 'extra'], ['x = 2 or x = 3', 'done']]);
P.setSeed(5);
for (let i = 0; i < 10; i++) for (const id of ['a1', 'a2', 'a3', 'a4']) {
  const p = P.make(id); p.steps.forEach((s, k) => expect(`5 ${id} step ${k + 1} ${s.math}`, C.check(p, s.math).status, k === p.steps.length - 1 || s.math === p.exact || /^t = ln/.test(s.math) ? 'done' : 'correct'));
}
const s1 = P.make('a1');
expect('5 n = 12', C.check(s1, 'n = 12').status, 'correct'); expect('5 n = 4', C.check(s1, 'n = 4').status, 'wrong');
expect('5 formula', C.check(s1, 'A = P(1 + r/n)^(nt)').status, 'correct');
const s4 = P.make('a4'), deg = Math.round(s4.answer);
for (const t of [deg + '°F', deg + ' °F', deg + 'F', 'T = ' + deg + ' degrees', '' + deg]) expect('6 ' + t, C.check(s4, t).status, 'done');
const s3 = P.make('a3'); expect('6 mg', C.check(s3, s3.answer.toFixed(2) + 'mg').status, 'done');
lines(7, 'log(x) + log(x+3) = 1', [['x(x+3) = 10', 'correct'], ['x = 2 or x = -5', 'candidates'], ['x = 2', 'done']]);
expect(29, P.fromText('sin(x) = 1').error, 'unsupported');
const UI = ODM.content.UI;
expect('10 same words in both languages', Object.keys(UI.en).sort().join(), Object.keys(UI.es).sort().join());

// ---------- Round 2: teaching quality ----------
const msg = (q, text, past) => C.check(P.fromText(q), text, past || []).msg.en;
const says = (item, q, text, part) => expect(`${item} [${q}] ${text}`, msg(q, text).includes(part), true);
says(25, '3^x = 20', 'x = ln(20/3)', 'not the same as');
says(25, '3^x = 20', 'x = ln 3/ln 20', 'upside down');
says(25, '5^x = 625', 'x = 125', 'not 5 times x');
says(25, 'log(2x) = 4', '2x = 40', 'multiplied 10 by 4');
says(25, 'log(2x) = 4', '2x = 4', 'cannot just be dropped');
says(25, 'log_3(x) + log_3(x - 8) = 2', 'x^2 - 8x + 9 = 0', 'its sign changes');
says(25, 'log_3(x) + log_3(x - 8) = 2', '(x+9)(x-1) = 0', 'signs in the factors');
says(25, 'log_2(x) - log_2(x - 2) = 1', 'x = 2x + 4', 'Check the signs on the right');
says(25, 'e^(2x) - 5e^x = 24', 'x = 8', 'That is e^x, not x');
lines(26, '3^x = 20', [['x = 2.73', 'extra'], ['x = 2.72', 'wrong'], ['x = 2.727', 'done']]);
const at = (q, past) => C.position(P.fromText(q), past);
expect('22 no line yet', at('log_3(x) + log_3(x - 8) = 2', []), -1);
expect('22 rearranged', at('log_3(x) + log_3(x - 8) = 2', ['x^2 - 8x = 9']), 1);
expect('22 swapped factors', at('log_3(x) + log_3(x - 8) = 2', ['(x+1)(x-9) = 0']), 3);
expect('22 line in u', at('e^(2x) - 5e^x = 24', ['u^2 - 5u - 24 = 0']), 0);
expect('22 other route', at('log_2(x) - log_2(x - 2) = 1', ['x^2 = 16']), -1);
for (let i = 0; i < 5; i++) for (const t of P.TYPES) { const p = P.make(t.id); p.steps.forEach((s, k) => expect(`22 ${t.id} step ${k}`, C.position(p, [s.math]), k)); }
expect('47 grouping', E.lineWords('log_2(x - 2) = 1', 'en'), 'log base 2 of the quantity x minus 2, equals 1');
expect('47 letters', E.lineWords('A = 5t', 'es'), 'A es igual a 5 t');
// correct lines, rearranged, must never be called wrong
for (const id of ['t1', 't2', 't3', 't4', 't5', 't6']) for (let i = 0; i < 4; i++) { const p = P.make(id); for (const s of p.steps) {
  if (/ or /.test(s.math) || (/^x = [-\d.]+$/.test(s.math) && p.approx)) continue;
  const k = s.math.indexOf('='), a = s.math.slice(0, k), b = s.math.slice(k + 1);
  for (const l of [`${b} = ${a}`, `(${a}) - (${b}) = 0`, `(${a}) + 5 = (${b}) + 5`]) expect(`rearranged ${p.prompt}: ${l}`, /correct|done|extra|candidates/.test(C.check(p, l).status), true);
} }
// every problem type has a picture, before and after
const kit = { esc: String, attr: String, L: (o) => typeof o === 'string' ? o : o.en, both: (o) => o.en, math: String };
for (const t of P.TYPES) for (const d of [false, true]) { const g = ODM.graphs.forProblem(P.make(t.id), d, kit); expect(`12-15 ${t.id}`, g.includes('<svg') && !/NaN|undefined|Infinity/.test(g), true); }
for (const id of ['12', '13', '14', '15', 'substitution', 'quadratic']) expect('graph ' + id, /NaN|undefined/.test(ODM.graphs.fixed(id, kit)) || !ODM.graphs.fixed(id, kit), false);
P.setSeed(null);
console.log(r + ' review checks');
console.log(`${n} generated problems, ${m.length} mistake checks, ${fails} failures`);
process.exit(fails ? 1 : 0);
