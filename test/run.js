// Node test: load engine, problems, checker as browser globals.
globalThis.ODM = {};
require('../js/engine.js'); globalThis.ODM.engine = require('../js/engine.js');
require("../js/problems.js"); require("../js/checker.js"); require("../js/typed.js");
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
const gen = P.fromText('2^x + x = 5');
m.push(['generic solve', gen.type === 'generic' && gen.solutions.length === 1 && E.close(gen.solutions[0], 1.7156, 1e-4)]);
const own1 = P.fromText('2^x + 3 = 11');
m.push(['typed with steps', own1.type === 't1' && own1.steps.length === 3 && E.close(own1.solutions[0], 3)]);
m.push(['typed check line', C.check(own1, '2^x = 8').status === 'correct']);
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
lines(1, 'e^(2x) - 7e^x + 12 = 0', [['w = e^x', 'correct'], ['w^2 - 7w + 12 = 0', 'correct'], ['w = 3', 'extra'], ['w = 3 or w = 4', 'correct'], ['x = ln 3', 'extra'], ['x = ln 3 or x = ln 4', 'done']]);
// Round 3: that problem now has worked steps and a hint naming the substitution, so a new letter is read as it.
// Without a hint, a new letter must still be defined first.
lines(1, 'e^(2x) - 6e^x + 7 = 0', [['w^2 - 6w + 7 = 0', 'parse'], ['w = e^x', 'correct'], ['w^2 - 6w + 7 = 0', 'correct']]);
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

// ---------- Round 3 ----------
require('../js/path.js');
const PATH = ODM.path, K = ODM.content;
// 28: typed problems get worked steps, and every step passes Check my work
const typed = [
  ['3^(2x-1) = 27', 't1', [2]], ['e^(2x) - 7e^x + 12 = 0', 't3', [Math.log(3), Math.log(4)]], ['2log(x) = 4', 't4', [100]], ['log_2(x+1) + log_2(x-1) = 3', 't6', [3]],
  ['4^x = 2^(x+3)', 't1', [3]], ['9^(x-1) = 27^x', 't1', [-2]], ['3*2^x = 48', 't1', [4]], ['2^x + 3 = 11', 't1', [3]], ['2^x = 1/8', 't1', [-3]],
  ['5e^x = 20', 't2', [Math.log(4)]], ['7^(2x) = 30', 't2', [Math.log(30) / 14 * 7 / Math.log(7) * Math.log(7) / 7 * 7 / 2 / 1]], ['e^x = 2^(x+1)', 't2', [Math.LN2 / (1 - Math.LN2)]], ['6250 = 2500e^(0.045t)', 't2', [Math.log(2.5) / 0.045]],
  ['4^x - 6*2^x + 8 = 0', 't3', [1, 2]], ['e^(2x) = e^x + 6', 't3', [Math.log(3)]],
  ['ln(2x+1) = 3', 't4', [(Math.exp(3) - 1) / 2]], ['log(x) = 4.5', 't4', [Math.pow(10, 4.5)]], ['ln(x) = -20', 't4', [Math.exp(-20)]], ['3log_2(x-1) + 1 = 7', 't4', [5]], ['log(x+3) = log(2x-1)', 't4', [4]],
  ['log_3(x+2) - log_3(x) = 2', 't5', [0.25]], ['ln(x) + ln(x+1) = ln(6)', 't6', [2]], ['log(x) + log(x+1) = 2', 't6', [(-1 + Math.sqrt(401)) / 2]]
];
typed[10][2] = [Math.log(30) / (2 * Math.log(7))];
for (const [q, type, sols] of typed) {
  const p = P.fromText(q);
  expect(`28 [${q}] type`, p.type, type);
  expect(`28 [${q}] has steps`, p.steps.length > 0, true);
  expect(`28 [${q}] answers`, p.solutions.length === sols.length && p.solutions.every((v, i) => E.close(v, sols[i], 1e-9)), true);
  const past = []; p.steps.forEach((st, k) => { const got = C.check(p, st.math, past).status; expect(`28 [${q}] step ${k + 1} ${st.math}`, k === p.steps.length - 1 ? got === 'done' : /correct|candidates|done/.test(got), true); if (/correct|candidates/.test(got)) past.push(st.math); });
  expect(`28 [${q}] graph`, /<svg/.test(ODM.graphs.forProblem(p, true, kit)) && !/NaN|undefined/.test(ODM.graphs.forProblem(p, true, kit)), true);
}
expect('28 impostor named', P.fromText('log_2(x+1) + log_2(x-1) = 3').extraneous, -3);
expect('28 outside the unit has no steps', P.fromText('2^x + x = 5').steps.length, 0);
// 30: more variety, and no "needs logs" problem whose bases share a power (like 8 and 4)
P.setSeed(11);
for (const id of ['t1', 't2', 't3', 't4', 't5', 't6']) { const seen = new Set(); for (let i = 0; i < 3000; i++) seen.add(P.make(id).prompt); expect(`30 ${id} has 100+ different problems`, seen.size >= 100, true); }
for (let i = 0; i < 300; i++) { const p = P.make('t2', { variant: 'two' }); expect('30 t2 bases ' + p.prompt, P.fromText(p.prompt).type, 't2'); }
expect('30 claim', K.UI.en.promises.join().includes('Unlimited') || K.UI.es.promises.join().includes('ilimitados'), false);
// 31: levels; every step of every level checks
for (const id of ['t1', 't2', 't3', 't4', 't5', 't6']) for (const level of P.LEVELS) for (let i = 0; i < (level === 'exam' ? 12 : 25); i++) {
  const p = P.make(id, { level }); expect(`31 ${id} ${level} type`, p.type, id); expect(`31 ${id} ${level} level`, p.level, level);
  const past = []; p.steps.forEach((st, k) => { const got = C.check(p, st.math, past).status; expect(`31 ${id} ${level} ${p.prompt} step ${k + 1}`, k === p.steps.length - 1 ? got === 'done' : /correct|candidates|done/.test(got), true); if (/correct|candidates/.test(got)) past.push(st.math); });
}
P.setSeed(3); const easy = P.make('t1', { level: 'easy' }); expect('31 easy is one step', /^\d\^x = \d+$/.test(easy.prompt), true);
// 31: the practice path
let pr = PATH.migrate({ t1: 3, t2: 'junk' });
expect('31 old counts kept', pr.t1.own, 3); expect('31 junk dropped', pr.t2, undefined);
expect('31 new type first', JSON.stringify(PATH.nextUp(pr, ['t1', 't2'])), JSON.stringify({ id: 't2', reason: 'new' }));
PATH.record(pr, 't2', 'own'); PATH.record(pr, 't1', 'shown');
expect('31 after the full solution, review that type', PATH.nextUp(pr, ['t1', 't2']).id + ' ' + PATH.nextUp(pr, ['t1', 't2']).reason, 't1 shown');
for (const o of ['own', 'own', 'own']) PATH.record(pr, 't1', o);
expect('31 three on your own is solid', PATH.status(pr.t1), 'solid');
PATH.record(pr, 't2', 'hint'); expect('31 a hint brings it back', PATH.nextUp(pr, ['t1', 't2']).reason, 'hint');
for (let i = 0; i < 3; i++) PATH.record(pr, 't2', 'own'); expect('31 all solid: mix', PATH.nextUp(pr, ['t1', 't2']).reason, 'mixed');
for (let i = 0; i < 50; i++) { const set = PATH.mixedSet(pr); expect('31 mixed set', set.length === 6 && new Set(set).size === 6 && set.filter(x => x[0] === 't').length === 4, true); }
// 32, 33: log refreshers, several quick checks each
for (const id of ['logs', 'logrules', 'domain', 'calculator']) expect('32 refresher ' + id, !!K.REFRESHERS[id], true);
for (const [id, rf] of Object.entries(K.REFRESHERS)) {
  expect(`33 ${id} has 5+ questions`, rf.quiz.length >= 5, true);
  rf.quiz.forEach((q, i) => { expect(`33 ${id} ${i} answer accepted`, K.checkQuiz(q, q.answer), true); expect(`33 ${id} ${i} wrong refused`, K.checkQuiz(q, /^(yes|no)$/.test(q.answer) ? (q.answer === 'yes' ? 'no' : 'yes') : '12345'), false); expect(`33 ${id} ${i} why`, !!(q.why.en && q.why.es), true); });
  for (const line of rf.rules) expect(`32 ${id} rule shows`, typeof line, 'string');
}
expect('33 "x = -2" accepted', K.checkQuiz(K.REFRESHERS.logs.quiz[2], 'x = -2'), true);
expect('33 "sí" accepted', K.checkQuiz(K.REFRESHERS.domain.quiz[3], 'sí'), true);
expect('33 rounding to 3 places', K.checkQuiz(K.REFRESHERS.calculator.quiz[0], '2.73'), false);
for (const id of ['logs', 'domain']) expect('32 picture ' + id, /<svg/.test(ODM.graphs.fixed(id, kit)) && !/NaN|undefined/.test(ODM.graphs.fixed(id, kit)), true);
// 34: say which unit is covered
expect('34 unit named', K.UI.en.unitNow.includes('Unit 7') && K.UI.es.unitNow.includes('Unidad 7'), true);
// 40: fractions stack as in the textbook (but not inside an exponent)
expect('40 stacked', E.lineHTML('x/(x - 2) = 8').startsWith('<span class="frac"><span class="fn"><i>x</i></span><span class="fd"><i>x</i> − 2</span></span>'), true);
expect('40 slash in exponent', E.lineHTML('A = 400(1/2)^(t/6)').includes('<sup><i>t</i>/6</sup>'), true);
// 42: a damaged worksheet or answer-key link is caught
expect('42 good link', JSON.stringify(P.sheetLink('t3', '12345', 'exam')), JSON.stringify({ type: 't3', seed: 12345, level: 'exam' }));
for (const bad of [['t9', '5'], ['t3', 'abc'], ['t3', ''], ['t3', undefined], ['t3', '0'], ['t3', '5', 'hard'], ['', '5']]) expect('42 bad link ' + bad.join('/'), P.sheetLink(...bad), null);
P.setSeed(99); const ws1 = [1, 2, 3].map(() => P.make('t6', { level: 'exam' }).prompt).join(); P.setSeed(99); const ws2 = [1, 2, 3].map(() => P.make('t6', { level: 'exam' }).prompt).join();
expect('42 exam worksheet key matches', ws1, ws2);
// the stated rounding rule: 3 decimal places is right, even for a small answer
expect('26 small answer to 3 places', C.check(P.make('t5', { bk: [4, 2], c: 1, flip: true }), 'x = 0.067').status, 'done');
expect('same words in both languages, round 3', Object.keys(K.UI.en).sort().join(), Object.keys(K.UI.es).sort().join());

// ---------- After Round 3 ----------
// 1: an answer of x = 0 is found, not mistaken for a flat stretch of the curve
for (const q of ['e^x = 1', '3^x = 5^(2x)', '2^(2x) + 3*2^x - 4 = 0', 'ln(x + 1) = 0', 'log_2(x + 1) = 0', 'x^2 = 0']) {
  expect('fix 1 solve ' + q, JSON.stringify(E.solve(E.parseLine(q))), '[0]');
}
expect('fix 1 still several roots', JSON.stringify(E.solve(E.parseLine('x^3 - x = 0'))), '[-1,0,1]');
expect('fix 1 no false 0', JSON.stringify(E.solve(E.parseLine('e^x = 2'))), JSON.stringify([Math.log(2)]));
expect('fix 1 no false 0 near 0', E.solve(E.parseLine('x^2 + 0.000001 = 0')).length, 0);
for (const q of ['e^x = 1', '3^x = 5^(2x)', '2^(2x) + 3*2^x - 4 = 0']) {
  const p = P.fromText(q);
  expect('fix 1 steps ' + q, !!(p.built && p.steps.length), true);
  expect('fix 1 answer ' + q, JSON.stringify(p.solutions), '[0]');
  expect('fix 1 last line ' + q, p.steps[p.steps.length - 1].math, 'x = 0');
  expect('fix 1 checker accepts x = 0 for ' + q, C.check(p, 'x = 0').status, 'done');
}
// 2 and 3: log bases are subscripts, letters included, and a written base 10 is shown
expect('fix 2 log_b', E.lineHTML('log_b(M) = k'), 'log<sub><i>b</i></sub> <i>M</i> = <i>k</i>');
expect('fix 2 log_b words', E.lineWords('log_b(M) = k', 'en'), 'log base b of M, equals k');
for (const id of Object.keys(K.REFRESHERS)) for (const rule of K.REFRESHERS[id].rules) {
  if (!/log_/.test(rule)) continue;
  const h = E.lineHTML(rule);
  expect('fix 2 rule shows as math: ' + rule, h != null, true);
  if (h) expect('fix 2 rule has a subscript base: ' + rule, h && (h.match(/log<sub>/g) || []).length, (rule.match(/log_/g) || []).length);
}
expect('fix 2 a student typing log_b is read as before', JSON.stringify(E.parseLine('log_b(x) = 2')).includes('"base":"b"'), false);
expect('fix 3 base 10 shown', E.lineHTML('log(x) = log_10(x)'), 'log <i>x</i> = log<sub>10</sub> <i>x</i>');
expect('fix 3 base 10 words', E.lineWords('log(x) = log_10(x)', 'en'), 'log of x, equals log base 10 of x');
expect('fix 3 same value', E.isIdentity(E.parseLine('log(x) = log_10(x)')), true);
// 5: worked steps for growth with a decimal base, and log of a product equal to a log of a number
{
  const g = P.fromText('100(1.05)^t = 200');
  expect('fix 5 growth has steps', !!(g.built && g.steps.length >= 4), true);
  expect('fix 5 growth letter', g.varName, 't');
  expect('fix 5 growth answer', E.close(g.solutions[0], Math.log(2) / Math.log(1.05), 1e-12), true);
  expect('fix 5 growth exact', g.exact, 't = ln 2/ln 1.05');
  expect('fix 5 growth rounded', g.approx, 14.207);
  expect('fix 5 growth first step', g.steps[0].math, '1.05^t = 2');
  const l = P.fromText('ln(3x) = ln(12)');
  expect('fix 5 ln has steps', JSON.stringify(l.steps.map(s => s.math)), JSON.stringify(['3x = 12', 'x = 4']));
  expect('fix 5 ln answer', JSON.stringify(l.solutions), '[4]');
  expect('fix 5 ln condition', /3x = 12, which is positive/.test(l.check.en), true);
  for (const q of ['500(0.8)^t = 200', '2000(1.03)^t = 5000', 'log(2x + 1) = log(9)', 'ln(x - 2) = ln(5)', 'log_3(4x) = log_3(10)']) {
    const p = P.fromText(q); expect('fix 5 more: ' + q, !!(p.built && p.steps.length), true);
  }
}
// 7 found: 2^x + 6 = 8 was read as 2^(x + 6) = 8 and given the answer -3
{
  const p = P.fromText('2^x + 6 = 8');
  expect('fix 7 found: 2^x + 6 = 8', JSON.stringify(p.solutions), '[1]');
  expect('fix 7 found: 2^x + 6 = 8 first step', p.steps[0].math, '2^x = 2');
  expect('fix 7 found: 2^(x + 6) = 8 still read with its exponent', JSON.stringify(P.fromText('2^(x + 6) = 8').solutions), '[-3]');
  expect('fix 7 found: x - 3 is not a practice problem with another answer', JSON.stringify(P.fromText('3^x - 3 = 6').solutions), '[2]');
}
// 7: random typed problems, each answer worked out here separately from the site's own solver
{
  let seed = +(process.env.ODM_SEED || 20261228);
  const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  const pick = a => a[Math.floor(rnd() * a.length)];
  const sg = v => (v < 0 ? ' - ' + -v : ' + ' + v);
  const lin = (a, c) => (a === 1 ? 'x' : a === -1 ? '-x' : a + 'x') + (c ? sg(c) : '');
  const power = (b, n) => (n >= 0 ? String(Math.pow(b, n)) : '1/' + Math.pow(b, -n));
  const makers = [
    () => { // common base: b^(ax + c) = b^n, x chosen first (0, negative or a fraction)
      const b = pick([2, 3, 5]), a = pick([1, 2, 3, -1, -2]), x0 = pick([0, -1, -2, 1 / 2, -1 / 2, 3 / 2, 2]);
      const c = pick([-3, -1, 0, 1, 2, 4]) ; const n = a * x0 + c; if (!Number.isInteger(n) || Math.abs(n) > 4) return null;
      return [b + '^(' + lin(a, c) + ') = ' + power(b, n), [x0]];
    },
    () => { // C*b^x + D = N
      const b = pick([2, 3, 4]), C0 = pick([1, 2, 3, 5]), D = pick([-7, -1, 3, 6]), k = pick([0, 1, 2, 3, -1]);
      const N = C0 * Math.pow(b, k) + D; if (!Number.isInteger(N)) return null;
      return [(C0 === 1 ? '' : C0 + '*') + b + '^x' + sg(D) + ' = ' + N, [k]];
    },
    () => { // two bases: b1^x = b2^(x + c), x = c ln b2 / (ln b1 - ln b2), or 0 when c = 0
      const b1 = pick([2, 3, 5, 7]), b2 = pick([3, 5, 6, 10]), c = pick([0, 1, -1, 2]); if (b1 === b2 || Math.log(b1) / Math.log(b2) % 1 === 0 || Math.log(b2) / Math.log(b1) % 1 === 0) return null;
      return [b1 + '^x = ' + b2 + '^(' + lin(c === 0 ? 2 : 1, c) + ')', [c === 0 ? 0 : c * Math.log(b2) / (Math.log(b1) - Math.log(b2))]];
    },
    () => { // e^(2x) - (r1 + r2)e^x + r1 r2 = 0 with whole r1, r2 > 0; r = 1 gives x = 0
      const r1 = pick([1, 2, 3, 5]), r2 = pick([1, 4, 6, 7]); if (r1 === r2) return null;
      return ['e^(2x)' + sg(-(r1 + r2)) + 'e^x' + sg(r1 * r2) + ' = 0', [Math.log(r1), Math.log(r2)].sort((p, q) => p - q)];
    },
    () => { // base 2 quadratic, one root thrown out
      const k = pick([0, 1, 2, 3]), r = Math.pow(2, k), s = pick([-1, -3, -4, -5]); if (r + s === 0) return null;
      return ['2^(2x)' + sg(-(r + s)) + '*2^x' + sg(r * s) + ' = 0', [k]];
    },
    () => { // log_b(ax + c) = k
      const b = pick([2, 3, 10]), a = pick([1, 2, 4, -1]), c = pick([-3, 0, 1, 5]), k = pick([0, 1, 2, -1]);
      const x0 = (Math.pow(b, k) - c) / a; if (Math.abs(x0 * 8 - Math.round(x0 * 8)) > 1e-9) return null;
      return [(b === 10 ? 'log' : 'log_' + b) + '(' + lin(a, c) + ') = ' + k, [x0]];
    },
    () => { // ln(ax + c) = ln(N)
      const a = pick([1, 2, 3, 4]), c = pick([-2, 0, 3]), N = pick([1, 2, 6, 12]);
      if (N - c === 0) return null;
      return ['ln(' + lin(a, c) + ') = ln(' + N + ')', [(N - c) / a]];
    },
    () => { // log_2(x + p) + log_2(x + q) = k: solve (x + p)(x + q) = 2^k here, keep roots inside the domain
      const p = pick([0, 1, 2, 3, -1]), q = pick([2, 4, 5, 7]), k = pick([2, 3, 4, 5]); if (p === q) return null;
      const B = p + q, C0 = p * q - Math.pow(2, k), d = B * B - 4 * C0; if (d < 0) return null;
      const xs = [(-B - Math.sqrt(d)) / 2, (-B + Math.sqrt(d)) / 2].filter(x => x + p > 0 && x + q > 0);
      const inn = v => (v === 0 ? 'x' : 'x' + sg(v));
      return ['log_2(' + inn(p) + ') + log_2(' + inn(q) + ') = ' + k, xs];
    },
    () => { // growth or decay: P(r)^t = Q
      const P0 = pick([100, 500, 2000]), r = pick([1.05, 1.03, 0.8, 0.5, 1.2]), Q = P0 * pick([2, 3, 0.5, 0.25]);
      return [P0 + '(' + r + ')^t = ' + Q, [Math.log(Q / P0) / Math.log(r)]];
    }
  ];
  let tried = 0, built = 0, zeros = 0, negs = 0, fracs = 0;
  // a few fixed ones first, so every run has x = 0, negative and fractional answers whatever the seed
  const fixed = [['7^(2x - 1) = 1/7', [0]], ['2^(3x + 1) = 1/4', [-1]], ['9^(x + 1) = 27', [1 / 2]], ['log_2(4x + 3) = 0', [-1 / 2]], ['ln(2x + 1) = ln(1)', [0]], ['e^(2x) - 3e^x + 2 = 0', [0, Math.log(2)]]];
  while (tried < 300 + fixed.length) {
    const made = tried < fixed.length ? fixed[tried] : pick(makers)(); if (!made) continue;
    const [text, want] = made; tried++;
    want.forEach(v => { if (v === 0) zeros++; else if (v < 0) negs++; if (!Number.isInteger(v)) fracs++; });
    const p = P.fromText(text), got = p.solutions || [];
    const same = got.length === want.length && got.every((v, i) => Math.abs(v - want[i]) <= 1e-9 * Math.max(1, Math.abs(want[i])));
    expect('fix 7 answer for ' + text + ' (got ' + got + ', want ' + want + ')', same, true);
    if (p.steps && p.steps.length) built++;
    expect('fix 7 worked steps for ' + text, !!(p.steps && p.steps.length), true);
  }
  expect('fix 7 covers x = 0', zeros >= 3, true);
  expect('fix 7 covers negative answers', negs >= 3, true);
  expect('fix 7 covers fractional answers', fracs >= 3, true);
}

// ---------- Final round for Unit 7 ----------
// 2: exact answers are finished: e^0 is worked out to 1
for (const [q, last, lines] of [['ln(x+1) = 0', 'x = 0', 3], ['ln(2x + 1) = 0', 'x = 0', 4], ['ln(x) = 0', 'x = 1', 2], ['ln(x - 2) = 0', 'x = 3', 3]]) {
  const p = P.fromText(q);
  expect('final 2 last line ' + q, p.steps[p.steps.length - 1].math, last);
  expect('final 2 exact ' + q, p.exact, last);
  expect('final 2 steps ' + q, p.steps.length, lines);
  expect('final 2 no e^0 left in the answer ' + q, /e\^0/.test(p.exact), false);
}
// 3: more worked steps
{
  const a = P.fromText('2^x/4 = 8');
  expect('final 3 power over a number', JSON.stringify(a.steps.map(s => s.math)), JSON.stringify(['2^x = 32', '2^x = 2^5', 'x = 5']));
  expect('final 3 power over a number, why', a.steps[0].en, 'Multiply both sides by 4.');
  const b = P.fromText('log(x) + 1 = log(x+9)');
  expect('final 3 logs on both sides', JSON.stringify(b.steps.map(s => s.math)), JSON.stringify(['log(x + 9) - log(x) = 1', 'log((x + 9)/x) = 1', '(x + 9)/x = 10', 'x + 9 = 10x', '-9x = -9', 'x = 1']));
  expect('final 3 logs on both sides answer', JSON.stringify(b.solutions), '[1]');
  expect('final 3 logs on both sides title', b.title.en, 'Logs on both sides');
  expect('final 3 logs on both sides condition', /x \+ 9 = 10 and x = 1/.test(b.check.en), true);
  const c = P.fromText('2^(x+1) - 2^x = 8');
  expect('final 3 factor a power', JSON.stringify(c.steps.map(s => s.math)), JSON.stringify(['2*2^x - 2^x = 8', '2^x(2 - 1) = 8', '2^x = 8', '2^x = 2^3', 'x = 3']));
  expect('final 3 factor a power, why', /2\^\(x \+ 1\) = 2\^1 · 2\^x = 2·2\^x/.test(c.steps[0].en), true);
  for (const [q, want] of [['3^(x+2) + 3^x = 90', [2]], ['5^x/25 = 5', [3]], ['2^(x+3) - 2^(x+1) = 48', [3]], ['log_2(x) + 3 = log_2(x + 14)', [2]], ['ln(x + 8) = ln(x) + ln(3)', null], ['3^(x+1) + 3^x = 10', [Math.log(2.5) / Math.log(3)]], ['log(x + 99) - 2 = log(x)', [1]]]) {
    const p = P.fromText(q);
    if (want) { expect('final 3 more: ' + q, !!(p.steps && p.steps.length), true); expect('final 3 more answer: ' + q, p.solutions.every((v, i) => Math.abs(v - want[i]) < 1e-9), true); }
    else expect('final 3 more still solved: ' + q, p.solutions.length, 1);
  }
}
// 5: a place for a video per equation type, hidden until one exists
expect('final 5 a spot for each equation type', Object.keys(K.VIDEOS).sort().join(), 't1,t2,t3,t4,t5,t6');
expect('final 5 hidden while there is no video', ['t1', 't2', 't3', 't4', 't5', 't6'].map(K.videoFor).every(v => v === null), true);
K.VIDEOS.t1 = { src: 'videos/t1.mp4', captions: { en: 'videos/t1.en.vtt' }, transcript: { en: 'a', es: 'b' } };
expect('final 5 hidden without Spanish captions', K.videoFor('t1'), null);
K.VIDEOS.t1.captions.es = 'videos/t1.es.vtt';
expect('final 5 shown with both captions and transcripts', K.videoFor('t1') && K.videoFor('t1').src, 'videos/t1.mp4');
K.VIDEOS.t1 = null;
{
  const sw = require('fs').readFileSync(__dirname + '/../sw.js', 'utf8');
  expect('final 5 videos are never kept offline', /\\\/videos\\\//.test(sw) && /range/.test(sw), true);
  expect('final 1 the new version waits for Refresh', /skipWaiting/.test(sw.split("addEventListener('install'")[1].split('});')[0]), false);
  expect('final 1 Refresh starts the new version', /odm-refresh[\s\S]*skipWaiting/.test(sw), true);
  expect('final 1 new files come from the network', /cache: 'reload'/.test(sw), true);
}
expect('decision: the Spanish keeps its not-yet-reviewed note', /not yet reviewed/.test(K.UI.en.spanishNote) && /aún no ha sido revisada/.test(K.UI.es.spanishNote), true);
{ // every change to the site must change the version name in sw.js, or returning students never get it
  const SV = require('./site-version.js'), msg = SV.check();
  if (msg) console.log('  ' + msg);
  expect('site version: sw.js version name changed with the files', msg, null);
}
expect('same words in both languages, final round', Object.keys(K.UI.en).sort().join(), Object.keys(K.UI.es).sort().join());

P.setSeed(null);
console.log(r + ' review checks');
console.log(`${n} generated problems, ${m.length} mistake checks, ${fails} failures`);
process.exit(fails ? 1 : 0);
