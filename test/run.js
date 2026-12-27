// Node test: load engine, problems, checker as browser globals.
globalThis.ODM = {};
require('../js/engine.js'); globalThis.ODM.engine = require('../js/engine.js');
require('../js/problems.js'); require('../js/checker.js');
const E = ODM.engine, P = ODM.problems, C = ODM.checker;
let fails = 0, n = 0;
function fail(msg, p) { fails++; if (fails < 25) console.log('FAIL', msg, p && (p.prompt || p.type)); }
for (const t of P.TYPES) {
  for (let i = 0; i < 400; i++) {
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
console.log(`${n} generated problems, ${m.length} mistake checks, ${fails} failures`);
process.exit(fails ? 1 : 0);
