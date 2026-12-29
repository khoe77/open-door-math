/* Open Door Math: worked steps for problems a student types in.
 * The six practice types have their own generators. This file reads a typed equation,
 * decides which family it belongs to, and writes the same kind of steps, hints and
 * condition check for it. Every step it writes is run through Check my work before it
 * is shown; if any step would not pass, it gives up and the site falls back to
 * "no worked steps" rather than show a wrong one.
 */
(function (root) {
  'use strict';
  var E = root.ODM.engine;

  function T(en, es) { return { en: en, es: es }; }
  function S(math, en, es) { return { math: math, en: en, es: es }; }
  function isInt(v) { return isFinite(v) && Math.abs(v - Math.round(v)) < 1e-9 * Math.max(1, Math.abs(v)); }
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = b; b = a % b; a = t; } return a; }
  function round(v, d) { var p = Math.pow(10, d); return Math.round(v * p) / p; }

  // A number as the textbook would write it: 4, -3, 2.5, 8/7. null if it has no short form.
  function fmt(v) {
    if (!isFinite(v)) return null;
    if (isInt(v)) return String(Math.round(v));
    if (Math.abs(v * 1000 - Math.round(v * 1000)) < 1e-9 && Math.abs(v) >= 0.001) return String(Math.round(v * 1000) / 1000);
    for (var d = 2; d <= 100; d++) {
      if (Math.abs(v * d - Math.round(v * d)) < 1e-9) { var n = Math.round(v * d), g = gcd(n, d); return (n / g) + '/' + (d / g); }
    }
    if (Math.abs(v) < 1 && isInt(1 / v) && Math.abs(1 / v) <= 1e6) return (v < 0 ? '-' : '') + '1/' + Math.abs(Math.round(1 / v)); // like 1/625
    return null;
  }
  function grp(s) { return /\s[+-]\s|\//.test(s) || s[0] === '-' ? '(' + s + ')' : s; }
  function neg(s) { return '-' + (/\s[+-]\s/.test(s) ? '(' + s + ')' : s); }
  function plus(c) { return c === 0 ? '' : (c > 0 ? ' + ' + fmt(c) : ' - ' + fmt(-c)); }
  function coefX(a, V) { return a === 1 ? V : (a === -1 ? '-' + V : fmt(a) + V); }
  function linStr(l, V) { return coefX(l.a, V) + plus(l.c); }
  function bare(l) { return l.a === 1 && l.c === 0; }
  function inParens(l, V) { return bare(l) ? V : '(' + linStr(l, V) + ')'; }
  function bStr(B) { return B === 'e' ? 'e' : String(B); }
  function powStr(B, l, V) { return bStr(B) + '^' + (bare(l) ? V : '(' + linStr(l, V) + ')'); }
  function logName(b) { return b === 'e' ? 'ln' : (b === 10 ? 'log' : 'log_' + b); }
  function logStr(b, l, V) { return logName(b) + '(' + linStr(l, V) + ')'; }
  function lnOf(s) { return /^\d+$/.test(s) ? 'ln ' + s : 'ln(' + s + ')'; }
  function intLog(Q, p) { // Q = p^n for a whole n?
    if (!(Q > 0) || p === 'e') return p === 'e' && Q > 0 && isInt(Math.log(Q)) ? Math.round(Math.log(Q)) : null;
    var n = Math.log(Q) / Math.log(p);
    return isInt(n) && Math.abs(Math.pow(p, Math.round(n)) - Q) <= 1e-9 * Math.max(1, Q) ? Math.round(n) : null;
  }
  function num(v) { var s = fmt(v); return s == null ? null : { s: s, v: v, num: true }; }
  function sym(s, v) { return { s: s, v: v, num: false }; }

  // ---------- reading the equation ----------
  function strip(n) { while (n && n.k === 'paren') n = n.a; return n; }
  // a*V + c with short numbers a (not 0) and c, like 2x - 1 or 0.05t, or null
  function short(v) { var s = fmt(v); return s != null && s.indexOf('/') < 0 ? +s : null; }
  function linear(n, V) {
    var f = function (x) { var env = {}; env[V] = x; return E.evaluate(n, env); };
    var c = short(f(0)), a = short(f(1) - f(0));
    if (a == null || c == null || a === 0) return null;
    var bad = [2, -1.5, 3.7, 10, -6.25].some(function (x) { var w = a * x + c; return Math.abs(f(x) - w) > 1e-9 * Math.max(1, Math.abs(w)); });
    return bad ? null : { a: a, c: c, whole: isInt(a) && isInt(c) };
  }
  function terms(n, sign, side, out) {
    n = strip(n);
    if (n.k === 'add') { terms(n.a, sign, side, out); return terms(n.b, sign, side, out); }
    if (n.k === 'sub') { terms(n.a, sign, side, out); return terms(n.b, -sign, side, out); }
    if (n.k === 'neg') return terms(n.a, -sign, side, out);
    out.push({ sign: sign, n: n, side: side });
    return out;
  }
  function classify(t, V) {
    var n = t.n, coef = t.sign;
    if (!E.hasVar(n)) { var v = E.evaluate(n, 0); return isFinite(v) ? { kind: 'const', v: coef * v, side: t.side, n: n, sign: coef } : null; }
    var factors = [], core = null;
    (function split(m) {
      m = strip(m);
      if (m.k === 'mul') { split(m.a); split(m.b); }
      else if (m.k === 'div' && !E.hasVar(m.b)) { split(m.a); factors.push({ k: 'div', a: { k: 'num', v: 1 }, b: m.b }); }
      else factors.push(m);
    })(n);
    for (var i = 0; i < factors.length; i++) {
      var q = factors[i];
      if (!E.hasVar(q)) { var w = E.evaluate(q, 0); if (!isFinite(w) || w === 0) return null; coef *= w; }
      else if (core) return null;
      else core = q;
    }
    var den = 1; // a power divided by a whole number, like 2^x/4
    if (!isInt(coef)) { if (!isInt(1 / coef) || Math.abs(1 / coef) < 2) return null; den = Math.abs(Math.round(1 / coef)); coef = coef < 0 ? -1 : 1; }
    coef = Math.round(coef);
    if (core.k === 'pow') {
      var base = strip(core.a), ex = core.b;
      if (base.k === 'pow' && !E.hasVar(base.a) && !E.hasVar(ex)) { ex = { k: 'mul', a: base.b, b: ex }; base = strip(base.a); } // (e^x)^2
      if (E.hasVar(base)) return null;
      var B = base.k === 'const' && base.v === 'e' ? 'e' : E.evaluate(base, 0);
      if (B !== 'e' && !(isInt(B) ? B >= 2 : B > 0 && B !== 1 && short(B) != null && B < 100)) return null;
      var l = linear(ex, V); if (!l) return null;
      return { kind: 'exp', coef: coef, den: den, B: B === 'e' ? 'e' : (isInt(B) ? Math.round(B) : short(B)), lin: l, side: t.side };
    }
    if (core.k === 'fn' && (core.f === 'ln' || core.f === 'log' || core.f === 'exp')) {
      var l2 = linear(core.a, V); if (!l2) return null;
      if (core.f === 'exp') return { kind: 'exp', coef: coef, den: den, B: 'e', lin: l2, side: t.side };
      if (den !== 1) return null;
      var b = core.f === 'ln' || Math.abs((core.base == null ? 10 : core.base) - Math.E) < 1e-12 ? 'e' : (core.base == null ? 10 : core.base);
      if (b !== 'e' && (!isInt(b) || b < 2)) return null;
      return { kind: 'log', coef: coef, b: b === 'e' ? 'e' : Math.round(b), lin: l2, side: t.side };
    }
    return null;
  }
  function sum(list) { return list.reduce(function (s, t) { return s + t.v; }, 0); }

  // ---------- writing a linear equation's last steps ----------
  // l(V) = R  ->  V = ...   (R is a number or a symbolic value)
  function solveLin(l, R, V, steps) {
    var cur = R;
    if (l.c !== 0) {
      cur = R.num ? num(R.v - l.c) : sym(R.s + (l.c > 0 ? ' - ' + l.c : ' + ' + (-l.c)), R.v - l.c);
      if (!cur) return null;
      steps.push(S(coefX(l.a, V) + ' = ' + cur.s, l.c > 0 ? 'Subtract ' + l.c + ' from both sides.' : 'Add ' + (-l.c) + ' to both sides.', l.c > 0 ? 'Resta ' + l.c + ' en ambos lados.' : 'Suma ' + (-l.c) + ' en ambos lados.'));
    }
    if (l.a !== 1) {
      var v = cur.v / l.a;
      cur = cur.num ? num(v) : sym(l.a === -1 ? neg(cur.s) : (l.a < 0 ? '-' : '') + grp(cur.s) + '/' + Math.abs(l.a), v);
      if (!cur) return null;
      steps.push(S(V + ' = ' + cur.s, 'Divide both sides by ' + l.a + '.', 'Divide ambos lados entre ' + l.a + '.'));
    }
    return cur;
  }
  // D*V = Q on two sides already gathered
  function finishLin(D, Q, V, steps, why) {
    if (D === 0) return null;
    var q = num(Q); if (!q) return null;
    steps.push(S(coefX(D, V) + ' = ' + q.s, why.en, why.es));
    if (D === 1) return q;
    var r = num(Q / D); if (!r) return null;
    steps.push(S(V + ' = ' + r.s, 'Divide both sides by ' + fmt(D) + '.', 'Divide ambos lados entre ' + fmt(D) + '.'));
    return r;
  }
  var GATHER = T('Move the ' + 'x terms to the left and the numbers to the right.', 'Pasa los términos con x a la izquierda y los números a la derecha.');
  function gather(V) { return V === 'x' ? GATHER : T('Move the ' + V + ' terms to the left and the numbers to the right.', 'Pasa los términos con ' + V + ' a la izquierda y los números a la derecha.'); }
  function show(v) { return fmt(v) || String(+v.toPrecision(4)); }
  // The calculator line, when the exact answer is not already a short decimal.
  function approxOf(v) { return isInt(v) || Math.abs(v) < 0.001 || String(round(v, 3)) === fmt(v) ? null : round(v, 3); }
  function decimal(V, v, steps) { if (approxOf(v) == null) return; steps.push(S(V + ' = ' + round(v, 3), 'Use a calculator and round to 3 decimal places at the very end.', 'Usa la calculadora y redondea a 3 decimales al final.')); }

  // ---------- families ----------
  var TXT = {
    t1: {
      nudge: T('Can you write both sides as powers of the same number?', '¿Puedes escribir ambos lados como potencias del mismo número?'),
      method: T('Common base: get the power by itself, write both sides with the same base, then set the exponents equal.', 'Base común: deja la potencia sola, escribe ambos lados con la misma base y luego iguala los exponentes.'),
      check: function (ans) { return T('Exponential equations like this have no domain limits, so ' + ans + ' works. Put it back in to check.', 'Las ecuaciones exponenciales como esta no tienen límites de dominio, así que ' + ans + ' funciona. Sustitúyela para comprobar.'); }
    },
    t2: {
      nudge: T('The two sides are not powers of the same number. What tool brings an exponent down?', 'Los dos lados no son potencias del mismo número. ¿Qué herramienta baja un exponente?'),
      method: T('Get the power by itself, take ln of both sides, use the power rule to bring the exponent down, then solve.', 'Deja la potencia sola, saca ln de ambos lados, usa la regla de la potencia para bajar el exponente y resuelve.'),
      check: function () { return T('No domain limits here. Keep all the digits in your calculator until the last step, or the rounding error grows.', 'Aquí no hay límites de dominio. Guarda todos los dígitos en la calculadora hasta el último paso, o el error de redondeo crece.'); }
    },
    t3: {
      nudge: T('Look at the power with 2x. Can you write it as a square of the other power?', 'Mira la potencia con 2x. ¿Puedes escribirla como el cuadrado de la otra potencia?'),
      method: T('Substitution: write the 2x power as a square, let u be the other power, solve the quadratic in u, then undo it. A power can never be 0 or negative.', 'Sustitución: escribe la potencia con 2x como un cuadrado, sea u la otra potencia, resuelve la cuadrática en u y luego deshazla. Una potencia nunca puede ser 0 ni negativa.')
    },
    t4: {
      nudge: T('First get the log by itself. Then what does a log equal to a number tell you?', 'Primero deja el logaritmo solo. Luego, ¿qué te dice un logaritmo igual a un número?'),
      method: T('Get the log alone, rewrite in exponential form (log_b(M) = k means M = b^k), then solve. Check that the inside of the log is positive.', 'Deja el logaritmo solo, reescribe en forma exponencial (log_b(M) = k significa M = b^k) y resuelve. Comprueba que lo de adentro del logaritmo sea positivo.')
    },
    t4eq: {
      nudge: T('Both sides are logs with the same base. What does that say about the insides?', 'Ambos lados son logaritmos con la misma base. ¿Qué dice eso de lo de adentro?'),
      method: T('If log_b(M) = log_b(N), then M = N. Solve that, then check that both insides are positive.', 'Si log_b(M) = log_b(N), entonces M = N. Resuelve eso y comprueba que lo de adentro de ambos sea positivo.')
    },
    t5: {
      nudge: T('Two logs with the same base are being subtracted. Which log rule combines them?', 'Se restan dos logaritmos con la misma base. ¿Qué regla los combina?'),
      method: T('Quotient rule: log M - log N = log(M/N). Then rewrite in exponential form, solve, and check both logs.', 'Regla del cociente: log M - log N = log(M/N). Luego reescribe en forma exponencial, resuelve y comprueba ambos logaritmos.')
    },
    t6: {
      nudge: T('Two logs with the same base are being added. Which log rule combines them?', 'Se suman dos logaritmos con la misma base. ¿Qué regla los combina?'),
      method: T('Product rule: log M + log N = log(MN). Rewrite in exponential form, solve the quadratic, then check every answer in the original.', 'Regla del producto: log M + log N = log(MN). Reescribe en forma exponencial, resuelve la cuadrática y comprueba cada respuesta en la original.')
    }
  };
  function sides(c) { return { L: c.all.filter(function (t) { return t.side === 'L'; }), R: c.all.filter(function (t) { return t.side === 'R'; }) }; }

  // C*B^(ax + c) + D = N
  function expOne(c, V) {
    var ex = c.exps[0], same = c.consts.filter(function (t) { return t.side === ex.side; }), other = c.consts.filter(function (t) { return t.side !== ex.side; });
    var den = ex.den || 1, K = sum(other) - sum(same), C = ex.coef / den, Q = K / C, steps = [], P = powStr(ex.B, ex.lin, V);
    var CP = den !== 1 ? (ex.coef < 0 ? '-' : '') + P + '/' + den : (C === 1 ? P : (C === -1 ? '-' + P : C + (ex.B === 'e' ? '' : '*') + P));
    if (!(Q > 0)) return null; // a power is never 0 or negative: the generic page says "no solution"
    var Ks = fmt(K); if (Ks == null) return null;
    if (same.length) steps.push(S(CP + ' = ' + Ks, 'Get the power by itself: move the other numbers to the other side.', 'Deja la potencia sola: pasa los otros números al otro lado.'));
    else if (ex.side === 'R') steps.push(S(CP + ' = ' + Ks, 'Write the power on the left side.', 'Escribe la potencia en el lado izquierdo.'));
    var Qs = fmt(Q), Qp = null, n = intLog(Q, ex.B);
    if (Qs == null) { if (ex.B === 'e' && n != null) Qs = 'e^' + grp(String(n)); else return null; }
    if (den !== 1) steps.push(S(P + ' = ' + Qs, 'Multiply both sides by ' + (ex.coef * den) + '.', 'Multiplica ambos lados por ' + (ex.coef * den) + '.'));
    else if (C !== 1) steps.push(S(P + ' = ' + Qs, 'Divide both sides by ' + C + '.', 'Divide ambos lados entre ' + C + '.'));
    var cur, type, l = ex.lin;
    if (n == null && ex.B !== 'e' && isInt(ex.B)) { // a common base, like 4^x = 8 with base 2
      for (var p = 2; p < ex.B && !Qp; p++) { var i = intLog(ex.B, p), j = intLog(Q, p); if (i && j != null) Qp = [p, i, j]; }
    }
    if (n != null) {
      type = 't1';
      var Bn = bStr(ex.B) + '^' + grp(String(n));
      if (Bn !== Qs) steps.push(S(P + ' = ' + Bn, Qs + ' = ' + Bn + ', so both sides now have base ' + bStr(ex.B) + '.', Qs + ' = ' + Bn + ', así que ahora ambos lados tienen base ' + bStr(ex.B) + '.'));
      steps.push(S(linStr(l, V) + ' = ' + n, 'Same base on both sides, so the exponents must be equal.', 'Misma base en ambos lados, así que los exponentes deben ser iguales.'));
      cur = solveLin(l, num(n), V, steps);
    } else if (Qp) {
      type = 't1';
      var pp = Qp[0], ii = Qp[1], jj = Qp[2], m = { a: ii * l.a, c: ii * l.c };
      steps.push(S('(' + pp + '^' + ii + ')^' + (bare(l) ? V : '(' + linStr(l, V) + ')') + ' = ' + pp + '^' + grp(String(jj)), ex.B + ' = ' + pp + '^' + ii + ' and ' + Qs + ' = ' + pp + '^' + jj + '. Rewrite both sides with base ' + pp + '.', ex.B + ' = ' + pp + '^' + ii + ' y ' + Qs + ' = ' + pp + '^' + jj + '. Reescribe ambos lados con base ' + pp + '.'));
      steps.push(S(powStr(pp, m, V) + ' = ' + pp + '^' + grp(String(jj)), 'Power of a power: multiply the exponents.', 'Potencia de una potencia: multiplica los exponentes.'));
      steps.push(S(linStr(m, V) + ' = ' + jj, 'Same base on both sides, so the exponents must be equal.', 'Misma base en ambos lados, así que los exponentes deben ser iguales.'));
      cur = solveLin(m, num(jj), V, steps);
    } else if (ex.B === 'e') {
      type = 't2';
      steps.push(S(linStr(l, V) + ' = ' + lnOf(Qs), 'Take ln of both sides. ln(e^M) = M, so the exponent comes down.', 'Saca ln de ambos lados. ln(e^M) = M, así que el exponente baja.'));
      cur = solveLin(l, sym(lnOf(Qs), Math.log(Q)), V, steps);
    } else if (l.c === 0 && l.a !== 1) {
      type = 't2';
      var lnB0 = 'ln ' + ex.B, v0 = Math.log(Q) / (l.a * Math.log(ex.B));
      steps.push(S('ln(' + P + ') = ' + lnOf(Qs), 'Take ln of both sides. Any log works; ln is on every scientific calculator.', 'Saca ln de ambos lados. Cualquier logaritmo sirve; ln está en toda calculadora científica.'));
      steps.push(S(coefX(l.a, V) + ' ' + lnB0 + ' = ' + lnOf(Qs), 'Power rule: ln(M^p) = p ln M. The exponent comes down in front.', 'Regla de la potencia: ln(M^p) = p ln M. El exponente baja al frente.'));
      cur = sym((l.a < 0 ? '-' : '') + lnOf(Qs) + '/(' + Math.abs(l.a) + lnB0 + ')', v0);
      steps.push(S(V + ' = ' + cur.s, 'Divide both sides by ' + l.a + ' ' + lnB0 + '.', 'Divide ambos lados entre ' + l.a + ' ' + lnB0 + '.'));
    } else {
      type = 't2';
      var lnB = 'ln ' + ex.B, R = lnOf(Qs) + '/' + lnB;
      steps.push(S('ln(' + P + ') = ' + lnOf(Qs), 'Take ln of both sides. Any log works; ln is on every scientific calculator.', 'Saca ln de ambos lados. Cualquier logaritmo sirve; ln está en toda calculadora científica.'));
      steps.push(S((bare(l) ? V + ' ' : '(' + linStr(l, V) + ')') + lnB + ' = ' + lnOf(Qs), 'Power rule: ln(M^p) = p ln M. The exponent comes down in front.', 'Regla de la potencia: ln(M^p) = p ln M. El exponente baja al frente.'));
      steps.push(S(linStr(l, V) + ' = ' + R, 'Divide both sides by ' + lnB + '.', 'Divide ambos lados entre ' + lnB + '.'));
      cur = solveLin(l, sym(R, Math.log(Q) / Math.log(ex.B)), V, steps);
    }
    if (!cur) return null;
    var exact = V + ' = ' + cur.s;
    decimal(V, cur.v, steps);
    return { type: type, steps: steps, solutions: [cur.v], extraneous: [], exact: exact, approx: approxOf(cur.v),
      check: TXT[type].check(exact), refreshers: type === 't2' ? ['calculator', 'exponents'] : ['exponents'], exhibits: type === 't2' ? [14] : [] };
  }

  // B1^(L1) = B2^(L2)
  function expTwo(c, V) {
    var a = c.exps[0], b = c.exps[1];
    if (a.side === b.side || a.coef !== 1 || b.coef !== 1 || c.consts.length) return null;
    if (a.side === 'R') { var t = a; a = b; b = t; }
    var steps = [], base = null;
    if (a.B !== 'e' && b.B !== 'e' && isInt(a.B) && isInt(b.B)) for (var p = 2; p <= Math.min(a.B, b.B) && !base; p++) { var i = intLog(a.B, p), j = intLog(b.B, p); if (i && j) base = [p, i, j]; }
    if (a.B === 'e' && b.B === 'e') base = ['e', 1, 1];
    if (base) {
      var pp = base[0], m1 = { a: base[1] * a.lin.a, c: base[1] * a.lin.c }, m2 = { a: base[2] * b.lin.a, c: base[2] * b.lin.c };
      var side = function (B, k, l) { return k === 1 ? powStr(B, l, V) : '(' + pp + '^' + k + ')^' + (bare(l) ? V : '(' + linStr(l, V) + ')'); };
      if (base[1] !== 1 || base[2] !== 1) {
        steps.push(S(side(a.B, base[1], a.lin) + ' = ' + side(b.B, base[2], b.lin), 'Write both bases as powers of ' + pp + '.', 'Escribe ambas bases como potencias de ' + pp + '.'));
        steps.push(S(powStr(pp, m1, V) + ' = ' + powStr(pp, m2, V), 'Power of a power: multiply the exponents.', 'Potencia de una potencia: multiplica los exponentes.'));
      }
      steps.push(S(linStr(m1, V) + ' = ' + linStr(m2, V), 'Same base on both sides, so the exponents must be equal.', 'Misma base en ambos lados, así que los exponentes deben ser iguales.'));
      var r = finishLin(m1.a - m2.a, m2.c - m1.c, V, steps, gather(V));
      if (!r) return null;
      decimal(V, r.v, steps);
      return { type: 't1', steps: steps, solutions: [r.v], extraneous: [], exact: V + ' = ' + r.s, approx: approxOf(r.v), check: TXT.t1.check(V + ' = ' + r.s), refreshers: ['exponents'], exhibits: [] };
    }
    // different bases: ln of both sides
    var lnv = function (B) { return B === 'e' ? 1 : Math.log(B); };
    var term = function (k, x, B) { // k * (x) * ln B, written the way a student would
      if (k === 0) return null;
      var mag = Math.abs(k), ln = B === 'e' ? '' : 'ln ' + B, s;
      if (x) s = (mag === 1 ? '' : mag) + V + (ln ? ' ' + ln : '');
      else s = ln ? (mag === 1 ? '' : mag) + ln : String(mag);
      return { neg: k < 0, s: s };
    };
    var join = function (list) {
      list = list.filter(Boolean); if (!list.length) return '0';
      return list.map(function (t, i) { return i === 0 ? (t.neg ? '-' : '') + t.s : (t.neg ? ' - ' : ' + ') + t.s; }).join('');
    };
    var expSide = function (e) { return e.B === 'e' ? linStr(e.lin, V) : (bare(e.lin) ? V + ' ln ' + e.B : '(' + linStr(e.lin, V) + ')ln ' + e.B); };
    var A = a.lin, Bl = b.lin;
    var den = A.a * lnv(a.B) - Bl.a * lnv(b.B), numr = Bl.c * lnv(b.B) - A.c * lnv(a.B);
    if (Math.abs(den) < 1e-12) return null;
    var sol = numr / den;
    steps.push(S('ln(' + powStr(a.B, A, V) + ') = ln(' + powStr(b.B, Bl, V) + ')', 'Take ln of both sides.', 'Saca ln de ambos lados.'));
    steps.push(S(expSide(a) + ' = ' + expSide(b), 'Power rule: the exponents come down in front. (ln e = 1.)', 'Regla de la potencia: los exponentes bajan al frente. (ln e = 1.)'));
    var dist = join([term(A.a, true, a.B), term(A.c, false, a.B)]) + ' = ' + join([term(Bl.a, true, b.B), term(Bl.c, false, b.B)]);
    if (dist !== steps[steps.length - 1].math) steps.push(S(dist, 'Distribute.', 'Distribuye.'));
    var rhs = join([term(Bl.c, false, b.B), term(-A.c, false, a.B)]);
    steps.push(S(join([term(A.a, true, a.B), term(-Bl.a, true, b.B)]) + ' = ' + rhs, gather(V).en, gather(V).es));
    var inner = join([term(A.a, false, a.B), term(-Bl.a, false, b.B)]);
    steps.push(S(V + '(' + inner + ') = ' + rhs, 'Factor out ' + V + '.', 'Factoriza la ' + V + '.'));
    var exact;
    if (rhs === '0') {
      sol = 0; exact = V + ' = 0';
      steps.push(S(exact, 'Divide both sides by (' + inner + '), which is not 0. Zero divided by any other number is 0.', 'Divide ambos lados entre (' + inner + '), que no es 0. Cero entre cualquier otro número es 0.'));
    } else {
      exact = V + ' = ' + (/\s[+-]\s/.test(rhs) || rhs[0] === '-' ? '(' + rhs + ')' : rhs) + '/(' + inner + ')';
      steps.push(S(exact, 'Divide. This is the exact answer.', 'Divide. Esta es la respuesta exacta.'));
    }
    decimal(V, sol, steps);
    return { type: 't2', steps: steps, solutions: [sol], extraneous: [], exact: exact, approx: approxOf(sol), check: TXT.t2.check(), refreshers: ['calculator', 'exponents'], exhibits: [14], useGap: true };
  }

  // Powers of one base that differ only by a number in the exponent: 2^(x + 1) - 2^x = 8
  function expFactor(c, V) {
    var ex = c.exps, side = ex[0].side, B = ex[0].B, a = ex[0].lin.a;
    if (B === 'e' || !isInt(B) || ex.some(function (e) { return e.side !== side || e.B !== B || e.lin.a !== a || !e.lin.whole || (e.den || 1) !== 1; })) return null;
    var m = Math.min.apply(null, ex.map(function (e) { return e.lin.c; }));
    if (ex.every(function (e) { return e.lin.c === m; })) return null;
    var base = { a: a, c: m, whole: true }, P = powStr(B, base, V);
    var w = ex.map(function (e) { return e.coef * Math.pow(B, e.lin.c - m); });
    var Ssum = w.reduce(function (s, v) { return s + v; }, 0);
    if (!isInt(Ssum) || Ssum === 0 || w.some(function (v) { return !isInt(v) || Math.abs(v) > 1e6; })) return null;
    var same = c.consts.filter(function (t) { return t.side === side; }), other = c.consts.filter(function (t) { return t.side !== side; });
    var K = sum(other) - sum(same), Ks = fmt(K); if (Ks == null) return null;
    var term = function (v, i) { var mag = Math.abs(v), t = mag === 1 ? P : mag + '*' + P; return i === 0 ? (v < 0 ? '-' : '') + t : (v < 0 ? ' - ' : ' + ') + t; };
    var list = function (vs) { return vs.map(function (v, i) { return i === 0 ? String(v) : (v < 0 ? ' - ' + (-v) : ' + ' + v); }).join(''); };
    var big = ex.filter(function (e) { return e.lin.c !== m; })[0], d = big.lin.c - m;
    var steps = [];
    steps.push(S(w.map(term).join('') + ' = ' + Ks,
      'Split the bigger power with b^(m + n) = b^m · b^n: ' + powStr(B, big.lin, V) + ' = ' + B + '^' + grp(String(d)) + ' · ' + P + ' = ' + Math.pow(B, d) + '·' + P + '.' + (same.length ? ' Move the other numbers to the other side.' : ''),
      'Separa la potencia mayor con b^(m + n) = b^m · b^n: ' + powStr(B, big.lin, V) + ' = ' + B + '^' + grp(String(d)) + ' · ' + P + ' = ' + Math.pow(B, d) + '·' + P + '.' + (same.length ? ' Pasa los otros números al otro lado.' : '')));
    steps.push(S(P + '(' + list(w) + ') = ' + Ks, 'Factor out ' + P + '.', 'Factoriza ' + P + '.'));
    steps.push(S((Ssum === 1 ? P : (Ssum === -1 ? '-' + P : Ssum + '*' + P)) + ' = ' + Ks, 'Work out the parentheses: ' + list(w) + ' = ' + Ssum + '.', 'Calcula el paréntesis: ' + list(w) + ' = ' + Ssum + '.'));
    var one = { exps: [{ kind: 'exp', coef: Ssum, den: 1, B: B, lin: base, side: 'L' }], consts: [{ kind: 'const', v: K, side: 'R' }] };
    one.all = one.exps.concat(one.consts);
    var r = expOne(one, V); if (!r) return null;
    r.steps = steps.concat(r.steps);
    r.refreshers = ['exponents'].concat(r.refreshers.filter(function (x) { return x !== 'exponents'; }));
    return r;
  }

  // B^(2x) + M B^x + N = 0, in any arrangement
  function expQuad(c, V) {
    var p = null, i;
    for (i = 0; i < c.exps.length; i++) { var e = c.exps[i]; if (e.lin.c !== 0 || !e.lin.whole) return null; }
    if (c.exps.every(function (e) { return e.B === 'e'; })) p = 'e';
    else if (c.exps.some(function (e) { return e.B === 'e'; })) return null;
    else { for (var q = 2; q <= 10 && !p; q++) if (c.exps.every(function (e) { return intLog(e.B, q); })) p = q; }
    if (!p) return null;
    var A = 0, M = 0, N = 0, lv = c.exps.map(function (e) { return (p === 'e' ? 1 : intLog(e.B, p)) * e.lin.a; });
    for (i = 0; i < c.exps.length; i++) {
      var s = c.exps[i].side === 'L' ? 1 : -1;
      if (lv[i] === 2) A += s * c.exps[i].coef; else if (lv[i] === 1) M += s * c.exps[i].coef; else return null;
    }
    c.consts.forEach(function (t) { N += (t.side === 'L' ? 1 : -1) * t.v; });
    if (!A || !M || !isInt(N)) return null;
    var div = A;
    if (M % div !== 0 || N % div !== 0) return null;
    A = 1; M /= div; N = Math.round(N / div);
    var disc = M * M - 4 * N, sq = Math.round(Math.sqrt(Math.max(disc, 0)));
    if (disc < 0 || sq * sq !== disc || (-M + sq) % 2 !== 0) return null;
    var r1 = (-M + sq) / 2, r2 = (-M - sq) / 2;
    var U = bStr(p) + '^' + V, sep = p === 'e' ? '' : '*';
    var mid = M === 1 ? ' + ' + U : (M === -1 ? ' - ' + U : (M > 0 ? ' + ' + M : ' - ' + (-M)) + sep + U);
    var sqWhy = p === 'e' ? 'e^(2' + V + ') = (e^' + V + ')^2.' : 'A power with 2' + V + ' is a square: ' + p + '^(2' + V + ') = (' + p + '^' + V + ')^2.';
    var sqWhyEs = p === 'e' ? 'e^(2' + V + ') = (e^' + V + ')^2.' : 'Una potencia con 2' + V + ' es un cuadrado: ' + p + '^(2' + V + ') = (' + p + '^' + V + ')^2.';
    var steps = [S('(' + U + ')^2' + mid + plus(N) + ' = 0', sqWhy + ' Move everything to one side so it equals 0.' + (div !== 1 ? ' Divide every term by ' + div + '.' : ''), sqWhyEs + ' Pasa todo a un lado para que sea igual a 0.' + (div !== 1 ? ' Divide cada término entre ' + div + '.' : ''))];
    var fac = function (r) { return r === 0 ? U : '(' + U + plus(-r) + ')'; };
    var uq = 'u^2' + (M === 1 ? ' + u' : M === -1 ? ' - u' : (M > 0 ? ' + ' + M + 'u' : ' - ' + (-M) + 'u')) + plus(N);
    var fu = function (r) { return r === 0 ? 'u' : '(u' + plus(-r) + ')'; };
    steps.push(S(r1 === r2 ? '(' + U + plus(-r1) + ')^2 = 0' : fac(r1) + fac(r2) + ' = 0', 'Think of ' + U + ' as u: ' + uq + ' factors as ' + (r1 === r2 ? fu(r1) + '^2' : fu(r1) + fu(r2)) + '.', 'Piensa en ' + U + ' como u: ' + uq + ' se factoriza como ' + (r1 === r2 ? fu(r1) + '^2' : fu(r1) + fu(r2)) + '.'));
    var roots = r1 === r2 ? [r1] : [r1, r2];
    if (roots.length > 1) steps.push(S(roots.map(function (r) { return U + ' = ' + r; }).join(' or '), 'Set each factor equal to 0.', 'Iguala cada factor a 0.'));
    var good = roots.filter(function (r) { return r > 0; }), badR = roots.filter(function (r) { return r <= 0; });
    if (!good.length) return null;
    var xs = good.map(function (r) {
      var n = intLog(r, p);
      if (n != null) return { s: String(n), v: n };
      return p === 'e' ? { s: 'ln ' + r, v: Math.log(r) } : { s: 'ln ' + r + '/ln ' + p, v: Math.log(r) / Math.log(p) };
    });
    var never = badR.map(function (r) { return U + ' = ' + r; }).join(' and ');
    var exact = xs.map(function (x) { return V + ' = ' + x.s; }).join(' or ');
    steps.push(S(exact, (p === 'e' ? 'Undo e^' + V + ' with ln.' : 'Undo the power: take ln of both sides, or spot the power of ' + p + '.') + (never ? ' But ' + never + ' has no solution: ' + U + ' is always positive.' : ''),
      (p === 'e' ? 'Deshaz e^' + V + ' con ln.' : 'Deshaz la potencia: saca ln de ambos lados o reconoce la potencia de ' + p + '.') + (never ? ' Pero ' + never.replace(/ and /g, ' y ') + ' no tiene solución: ' + U + ' siempre es positivo.' : '')));
    var vals = xs.map(function (x) { return x.v; }), approx = null;
    if (vals.some(function (v) { return approxOf(v) != null; })) { approx = vals.map(function (v) { return round(v, 3); }); steps.push(S(approx.map(function (v) { return V + ' = ' + v; }).join(' or '), 'Use a calculator for the decimal answers.', 'Usa la calculadora para las respuestas decimales.')); }
    var check = never ? T(U + ' can never be 0 or negative, so ' + never + ' is thrown out. Only ' + exact + ' is left.', U + ' nunca puede ser 0 ni negativo, así que ' + never.replace(/ and /g, ' y ') + ' se descarta. Solo queda ' + exact.replace(/ or /g, ' o ') + '.')
      : T('Both values of ' + U + ' are positive, so both answers work. Put each one back in to check.', 'Ambos valores de ' + U + ' son positivos, así que ambas respuestas funcionan. Sustituye cada una para comprobar.');
    var out = { type: 't3', steps: steps, solutions: vals.sort(function (a, b) { return a - b; }), extraneous: [], exact: exact, approx: approx && approx.length === 1 ? approx[0] : null, approxList: approx, check: check,
      sub: U, refreshers: ['substitution', 'quadratic'], exhibits: badR.length ? [13] : [] };
    if (p === 'e' && r1 > 0 && r2 < 0) out.subRoots = [r1, r2];
    if (p === 'e' && badR.length) out.badValues = badR.map(function (r) { return { text: 'ln(' + r + ')', en: 'ln of ' + (r === 0 ? '0' : 'a negative number') + ' is not defined. e^' + V + ' = ' + r + ' has no solution.', es: 'El ln de ' + (r === 0 ? '0' : 'un número negativo') + ' no está definido. e^' + V + ' = ' + r + ' no tiene solución.' }; });
    return out;
  }

  // k log_b(ax + c) + d = n
  function logOne(c, V) {
    var g = c.logs[0], same = c.consts.filter(function (t) { return t.side === g.side; }), other = c.consts.filter(function (t) { return t.side !== g.side; });
    var K = sum(other) - sum(same), k = g.coef, q = K / k, LOG = logStr(g.b, g.lin, V), steps = [];
    var Ks = fmt(K), qs = fmt(q); if (Ks == null || qs == null) return null;
    var kL = k === 1 ? LOG : (k === -1 ? '-' + LOG : k + LOG);
    if (same.length) steps.push(S(kL + ' = ' + Ks, 'Get the log by itself: move the other numbers to the other side.', 'Deja el logaritmo solo: pasa los otros números al otro lado.'));
    else if (g.side === 'R') steps.push(S(kL + ' = ' + Ks, 'Write the log on the left side.', 'Escribe el logaritmo en el lado izquierdo.'));
    if (k !== 1) steps.push(S(LOG + ' = ' + qs, 'Divide both sides by ' + k + '.', 'Divide ambos lados entre ' + k + '.'));
    var P = g.b === 'e' ? Math.exp(q) : Math.pow(g.b, q), Rs = bStr(g.b) + '^' + grp(qs), name = logName(g.b);
    var formEn = (name === 'ln' ? 'ln M = ' + qs + ' means M = e^' + grp(qs) : name.replace('_', ' base ') + ' M = ' + qs + ' means M = ' + Rs) + '.';
    var formEs = (name === 'ln' ? 'ln M = ' + qs + ' significa M = e^' + grp(qs) : name.replace('_', ' base ') + ' M = ' + qs + ' significa M = ' + Rs) + '.';
    steps.push(S(linStr(g.lin, V) + ' = ' + Rs, 'Exponential form: ' + formEn, 'Forma exponencial: ' + formEs));
    var R = sym(Rs, P);
    if ((g.b !== 'e' || q === 0) && (isInt(P) || (fmt(P) != null && /^-?[\d.]+$/.test(fmt(P)))) && Math.abs(P) < 1e7) { // e^0 = 1 is worked out too
      R = num(P);
      if (R.s !== Rs) steps.push(S(linStr(g.lin, V) + ' = ' + R.s, 'Evaluate ' + Rs + ' = ' + R.s + '.', 'Calcula ' + Rs + ' = ' + R.s + '.'));
    }
    var cur = solveLin(g.lin, R, V, steps);
    if (!cur) return null;
    var exact = V + ' = ' + cur.s, nice = cur.num;
    decimal(V, cur.v, steps);
    var inside = linStr(g.lin, V);
    return { type: 't4', steps: steps, solutions: [cur.v], extraneous: [], exact: exact, approx: approxOf(cur.v),
      check: T('Check the domain: ' + inside + ' must be positive. At ' + exact + ' it equals ' + Rs + ', which is positive, so the answer works.', 'Revisa el dominio: ' + inside + ' debe ser positivo. En ' + exact + ' vale ' + Rs + ', que es positivo, así que la respuesta funciona.'),
      refreshers: ['logs', 'exponents'], exhibits: nice ? [13] : [13, 14] };
  }

  // log_b(L1) = log_b(L2)
  function logEqual(c, V) {
    var a = c.logs[0], b = c.logs[1];
    if (a.side === b.side || a.coef !== 1 || b.coef !== 1 || a.b !== b.b || c.consts.length || !a.lin.whole || !b.lin.whole) return null;
    if (a.side === 'R') { var t = a; a = b; b = t; }
    var steps = [S(linStr(a.lin, V) + ' = ' + linStr(b.lin, V), 'Same base on both sides, so the insides must be equal.', 'Misma base en ambos lados, así que lo de adentro debe ser igual.')];
    var r = finishLin(a.lin.a - b.lin.a, b.lin.c - a.lin.c, V, steps, gather(V));
    if (!r) return null;
    var x = r.v, v1 = a.lin.a * x + a.lin.c, v2 = b.lin.a * x + b.lin.c;
    if (!(v1 > 0 && v2 > 0)) return null;
    decimal(V, x, steps);
    return { type: 't4', title: T('Log equals log', 'Logaritmo igual a logaritmo'), steps: steps, solutions: [x], extraneous: [], exact: V + ' = ' + r.s, approx: approxOf(x),
      check: T('Both insides must be positive. At ' + V + ' = ' + r.s + ', ' + linStr(a.lin, V) + ' = ' + show(v1) + ' and ' + linStr(b.lin, V) + ' = ' + show(v2) + ', so the answer works.', 'Lo de adentro de ambos debe ser positivo. En ' + V + ' = ' + r.s + ', ' + linStr(a.lin, V) + ' = ' + show(v1) + ' y ' + linStr(b.lin, V) + ' = ' + show(v2) + ', así que la respuesta funciona.'),
      refreshers: ['logs', 'domain'], exhibits: [13], txt: 't4eq' };
  }

  // log_b(ax + c) = log_b(N), where N is a number
  function logEqualNum(c, V) {
    var g = c.logs[0], k = c.consts[0], n = strip(k.n);
    if (c.consts.length !== 1 || g.side === k.side || g.coef !== 1 || k.sign !== 1 || n.k !== 'fn' || (n.f !== 'ln' && n.f !== 'log')) return null;
    var b = n.f === 'ln' ? 'e' : (n.base == null ? 10 : n.base);
    if (b !== g.b) return null;
    var N = E.evaluate(n.a, {}), Ns = fmt(N);
    if (!(N > 0) || Ns == null || Ns.indexOf('/') >= 0) return null;
    var steps = [S(linStr(g.lin, V) + ' = ' + Ns, 'Same base on both sides, so the insides must be equal.', 'Misma base en ambos lados, así que lo de adentro debe ser igual.')];
    var cur = solveLin(g.lin, num(N), V, steps);
    if (!cur || !cur.num) return null;
    decimal(V, cur.v, steps);
    var exact = V + ' = ' + cur.s;
    return { type: 't4', title: T('Log equals log', 'Logaritmo igual a logaritmo'), steps: steps, solutions: [cur.v], extraneous: [], exact: exact, approx: approxOf(cur.v),
      check: T('The inside must be positive. At ' + exact + ', ' + linStr(g.lin, V) + ' = ' + Ns + ', which is positive, so the answer works.', 'Lo de adentro debe ser positivo. En ' + exact + ', ' + linStr(g.lin, V) + ' = ' + Ns + ', que es positivo, así que la respuesta funciona.'),
      refreshers: ['logs', 'domain'], exhibits: [13], txt: 't4eq' };
  }

  // log_b(L1) + d = log_b(L2) + e: bring both logs to one side, then it is a difference of logs
  function logMoved(c, V) {
    var a = c.logs[0], b = c.logs[1];
    if (a.side === b.side || a.coef !== 1 || b.coef !== 1 || a.b !== b.b || !c.consts.length) return null;
    var tries = [[b, a], [a, b]]; // keep the log that gives a positive number on the other side, if one does
    for (var i = 0; i < 2; i++) {
      var keep = tries[i][0], move = tries[i][1];
      var K = c.consts.reduce(function (s, t) { return s + (t.side === move.side ? t.v : -t.v); }, 0);
      if (!(K > 0) && i === 0) continue;
      var moved = { logs: [{ kind: 'log', coef: 1, b: keep.b, lin: keep.lin, side: 'L' }, { kind: 'log', coef: -1, b: move.b, lin: move.lin, side: 'L' }], consts: [{ kind: 'const', v: K, side: 'R' }], exps: [] };
      moved.all = moved.logs.concat(moved.consts);
      var r = logTwo(moved, V, true);
      if (r) { r.title = T('Logs on both sides', 'Logaritmos en ambos lados'); return r; }
    }
    return null;
  }

  // log_b(L1) +/- log_b(L2) = K
  function logTwo(c, V, moved) {
    var a = c.logs[0], b = c.logs[1];
    if (a.side !== b.side || a.b !== b.b || Math.abs(a.coef) !== 1 || Math.abs(b.coef) !== 1 || !a.lin.whole || !b.lin.whole) return null;
    if (a.coef < 0) { var t = a; a = b; b = t; }
    if (a.coef < 0) return null;
    var same = c.consts.filter(function (x) { return x.side === a.side; }), other = c.consts.filter(function (x) { return x.side !== a.side; });
    var K = sum(other) - sum(same), Bb = a.b, P = Bb === 'e' ? Math.exp(K) : Math.pow(Bb, K);
    if (isInt(P)) P = Math.round(P);
    var Ps = fmt(P), Ks = fmt(K); if (Ps == null || (Bb === 'e' && !isInt(P))) return null;
    var Kshow = Ks != null ? Ks : logName(Bb) + '(' + Ps + ')';
    var name = logName(Bb), steps = [], l1 = a.lin, l2 = b.lin;
    if (moved) steps.push(S(logStr(Bb, l1, V) + ' - ' + logStr(Bb, l2, V) + ' = ' + Kshow, 'Get both logs on one side: subtract ' + logStr(Bb, l2, V) + ' from both sides, and move the numbers to the other side.', 'Pon ambos logaritmos en un lado: resta ' + logStr(Bb, l2, V) + ' en ambos lados y pasa los números al otro lado.'));
    else if (same.length || a.side === 'R') steps.push(S(logStr(Bb, l1, V) + (b.coef > 0 ? ' + ' : ' - ') + logStr(Bb, l2, V) + ' = ' + Kshow, 'Get the logs by themselves on one side.', 'Deja los logaritmos solos en un lado.'));
    var formEn = Ks != null ? 'Exponential form: ' + bStr(Bb) + '^' + grp(Ks) + ' = ' + Ps + '.' : 'Same base on both sides, so the insides must be equal.';
    var formEs = Ks != null ? 'Forma exponencial: ' + bStr(Bb) + '^' + grp(Ks) + ' = ' + Ps + '.' : 'Misma base en ambos lados, así que lo de adentro debe ser igual.';
    var V2 = V, valid, extraneous, sols, exact, approx = null;
    var arg = function (l, x) { return l.a * x + l.c; };
    var okAt = function (x) { return arg(l1, x) > 0 && arg(l2, x) > 0; };
    if (b.coef > 0) { // product
      var prod = inParens(l1, V) + inParens(l2, V);
      steps.push(S(name + '(' + prod + ') = ' + Kshow, 'Product rule: a sum of logs is the log of a product.', 'Regla del producto: una suma de logaritmos es el logaritmo de un producto.'));
      steps.push(S(prod + ' = ' + Ps, formEn, formEs));
      var A = l1.a * l2.a, B = l1.a * l2.c + l2.a * l1.c, C = l1.c * l2.c - P;
      if (A < 0) { A = -A; B = -B; C = -C; }
      if (!isInt(C)) return null;
      var quad = coefX(A, V + '^2') + (B ? (B > 0 ? ' + ' : ' - ') + coefX(Math.abs(B), V) : '') + plus(C) + ' = 0';
      steps.push(S(quad, 'Multiply out and move ' + Ps + ' over so the quadratic equals 0.', 'Multiplica y pasa el ' + Ps + ' para que la cuadrática sea igual a 0.'));
      var disc = B * B - 4 * A * C; if (disc < 0) return null;
      var sq = Math.round(Math.sqrt(disc)), rational = sq * sq === disc, roots, rs;
      if (rational) {
        roots = [(-B + sq) / (2 * A), (-B - sq) / (2 * A)];
        if (roots[0] === roots[1]) roots = [roots[0]];
        rs = roots.map(fmt);
        var factor = function (r) { // (d x - n) for r = n/d
          var f = fmt(r).split('/'), n = +f[0], d = f[1] ? +f[1] : 1;
          return { d: d, s: n === 0 ? coefX(d, V) : '(' + coefX(d, V) + plus(-n) + ')' };
        };
        var fs = roots.map(factor), k = A / fs.reduce(function (m, f) { return m * f.d; }, roots.length === 1 ? fs[0].d : 1);
        if (!isInt(k)) return null;
        var fstr = roots.length === 1 ? (k === 1 ? '' : k) + '(' + fs[0].s.replace(/^\(|\)$/g, '') + ')^2' : (k === 1 ? '' : k) + fs[0].s + fs[1].s;
        steps.push(S(fstr + ' = 0', 'Factor.', 'Factoriza.'));
        if (roots.length > 1) steps.push(S(rs.map(function (s) { return V + ' = ' + s; }).join(' or '), 'Set each factor equal to 0. Two candidates: now check them.', 'Iguala cada factor a 0. Dos candidatos: ahora compruébalos.'));
      } else {
        var den = 2 * A, top = -B;
        var form = function (sgn) { var s = (top ? top + (sgn > 0 ? ' + ' : ' - ') : (sgn > 0 ? '' : '-')) + 'sqrt(' + disc + ')'; return den === 1 ? s : (top ? '(' + s + ')' : s) + '/' + den; };
        roots = [(top + Math.sqrt(disc)) / den, (top - Math.sqrt(disc)) / den];
        rs = [form(1), form(-1)];
        steps.push(S(V + ' = ' + rs[0] + ' or ' + V + ' = ' + rs[1], 'It does not factor, so use the quadratic formula with a = ' + A + ', b = ' + B + ', c = ' + C + '.', 'No se factoriza, así que usa la fórmula cuadrática con a = ' + A + ', b = ' + B + ', c = ' + C + '.'));
      }
      valid = []; extraneous = [];
      roots.forEach(function (r, i) { (okAt(r) ? valid : extraneous).push({ v: r, s: rs[i] }); });
      if (!valid.length) return null;
      exact = valid.map(function (r) { return V + ' = ' + r.s; }).join(' or ');
      var throwEn = extraneous.map(function (r) { var l = arg(l1, r.v) > 0 ? l2 : l1; return V + ' = ' + r.s + ' would need ' + name + '(' + show(arg(l, r.v)) + '), and a log only takes positive numbers. Throw it out.'; }).join(' ');
      var throwEs = extraneous.map(function (r) { var l = arg(l1, r.v) > 0 ? l2 : l1; return V + ' = ' + r.s + ' necesitaría ' + name + '(' + show(arg(l, r.v)) + '), y un logaritmo solo acepta números positivos. Descártalo.'; }).join(' ');
      if (extraneous.length) steps.push(S(exact, throwEn, throwEs));
      else { var last = steps[steps.length - 1]; last.en += ' Both keep every log argument positive, so both work.'; last.es += ' Ambos mantienen positivo cada argumento de logaritmo, así que ambos funcionan.'; }
      sols = valid.map(function (r) { return r.v; });
      if (sols.some(function (v) { return approxOf(v) != null; })) { approx = sols.map(function (v) { return round(v, 3); }); steps.push(S(approx.map(function (v) { return V + ' = ' + v; }).join(' or '), 'Use a calculator for the decimal answer.', 'Usa la calculadora para la respuesta decimal.')); }
      var ex = extraneous.map(function (r) { return r.v; });
      return { type: 't6', steps: steps, solutions: sols, extraneous: ex, exact: exact, approx: approx && approx.length === 1 ? approx[0] : null, approxList: approx,
        check: extraneous.length
          ? T(extraneous.map(function (r) { return V + ' = ' + r.s; }).join(' and ') + ' is extraneous: it puts a negative number or 0 inside a log in the original. Only ' + exact + ' works.', extraneous.map(function (r) { return V + ' = ' + r.s; }).join(' y ') + ' es extraña: pone un número negativo o 0 dentro de un logaritmo en la original. Solo ' + exact.replace(/ or /g, ' o ') + ' funciona.')
          : T('Every log argument stays positive at ' + exact + ', so it works.', 'Cada argumento de logaritmo es positivo en ' + exact.replace(/ or /g, ' o ') + ', así que funciona.'),
        refreshers: ['logrules', 'domain', 'quadratic'], exhibits: [12, 13] };
    }
    // quotient
    var q1 = inParens(l1, V), q2 = inParens(l2, V);
    steps.push(S(name + '(' + q1 + '/' + q2 + ') = ' + Kshow, 'Quotient rule: a difference of logs is the log of a quotient.', 'Regla del cociente: una resta de logaritmos es el logaritmo de un cociente.'));
    steps.push(S(q1 + '/' + q2 + ' = ' + Ps, formEn, formEs));
    var times = P === 1 ? linStr(l2, V) : grp(Ps) + q2;
    steps.push(S(linStr(l1, V) + ' = ' + times, 'Multiply both sides by ' + q2 + '.', 'Multiplica ambos lados por ' + q2 + '.'));
    var spread = { a: P * l2.a, c: P * l2.c };
    if (!isFinite(spread.a) || fmt(spread.a) == null || fmt(spread.c) == null) return null;
    var dist = linStr(l1, V) + ' = ' + linStr(spread, V);
    if (dist !== steps[steps.length - 1].math) steps.push(S(dist, 'Distribute.', 'Distribuye.'));
    var r = finishLin(l1.a - spread.a, spread.c - l1.c, V, steps, gather(V));
    if (!r || !okAt(r.v)) return null;
    decimal(V, r.v, steps);
    exact = V + ' = ' + r.s;
    return { type: 't5', steps: steps, solutions: [r.v], extraneous: [], exact: exact, approx: approxOf(r.v),
      check: T('Both log arguments must be positive. At ' + exact + ', ' + linStr(l1, V) + ' = ' + show(arg(l1, r.v)) + ' and ' + linStr(l2, V) + ' = ' + show(arg(l2, r.v)) + ', so it works.', 'Ambos argumentos deben ser positivos. En ' + exact + ', ' + linStr(l1, V) + ' = ' + show(arg(l1, r.v)) + ' y ' + linStr(l2, V) + ' = ' + show(arg(l2, r.v)) + ', así que funciona.'),
      refreshers: ['logrules', 'domain'], exhibits: [12, 13] };
  }

  // ---------- the whole thing ----------
  function read(parsed, V) {
    var all = terms(parsed.lhs, 1, 'L', []).concat(terms(parsed.rhs, 1, 'R', [])).map(function (t) { return classify(t, V); });
    if (all.some(function (t) { return !t; })) return null;
    var c = { all: all, exps: all.filter(function (t) { return t.kind === 'exp'; }), logs: all.filter(function (t) { return t.kind === 'log'; }), consts: all.filter(function (t) { return t.kind === 'const'; }) };
    // numbers on the same side add up, so 2 + 3 reads as 5
    return c;
  }
  function attempt(c, V) {
    if (c.exps.length && c.logs.length) return null;
    if (c.exps.length === 1) return expOne(c, V);
    if (c.exps.length === 2 && !c.consts.length && c.exps[0].side !== c.exps[1].side) return expTwo(c, V);
    if (c.exps.some(function (e) { return (e.den || 1) !== 1; })) return null;
    if (c.exps.length >= 2) return expQuad(c, V) || expFactor(c, V);
    if (c.logs.length === 1) return logEqualNum(c, V) || logOne(c, V);
    if (c.logs.length === 2) return c.logs[0].side !== c.logs[1].side ? (logEqual(c, V) || logMoved(c, V)) : logTwo(c, V);
    return null;
  }

  // Build a problem with worked steps from typed text, or null.
  function build(text, typesById) {
    var parsed;
    try { parsed = E.parseLine(text); } catch (e) { return null; }
    if (parsed.kind !== 'equation') return null;
    var letters = E.varsOf(parsed.rhs, E.varsOf(parsed.lhs));
    if (letters.length !== 1) return null;
    var V = letters[0], c = read(parsed, V);
    if (!c) return null;
    var r;
    try { r = attempt(c, V); } catch (e) { r = null; }
    if (!r) return null;
    r.solutions = r.solutions.slice().sort(function (a, b) { return a - b; });
    var txt = TXT[r.txt || r.type];
    var p = {
      type: r.type, kind: 'equation', own: true, prompt: String(text).trim(), varName: V, solutions: r.solutions, extraneous: r.extraneous, exact: r.exact, approx: r.approx,
      approxList: r.approxList || null, steps: r.steps, nudge: txt.nudge, method: txt.method, check: r.check, section: '4.6', refreshers: r.refreshers, exhibits: r.exhibits,
      sub: r.sub, subRoots: r.subRoots, badValues: r.badValues, useGap: r.useGap, built: true
    };
    var info = typesById && typesById[r.type];
    p.title = r.title || (info ? { en: info.en, es: info.es } : { en: 'Your own problem', es: 'Tu propio problema' });
    return verify(p, parsed) ? p : null;
  }

  // Every step must pass Check my work, and the answers must match a search of the original.
  function verify(p, parsed) {
    var C = root.ODM.checker;
    var found = E.solve(parsed);
    if (found.length !== p.solutions.length || !found.every(function (v, i) { return E.close(v, p.solutions[i], 1e-6); })) return false;
    if (!p.steps.length) return false;
    var past = [];
    for (var i = 0; i < p.steps.length; i++) {
      var st = C.check(p, p.steps[i].math, past).status, last = i === p.steps.length - 1;
      if (last ? st !== 'done' : !/^(correct|candidates|done)$/.test(st)) return false;
      if (/^(correct|candidates)$/.test(st)) past.push(p.steps[i].math);
    }
    return C.check(p, p.exact, []).status === 'done';
  }

  var api = { build: build, fmt: fmt };
  root.ODM = root.ODM || {};
  root.ODM.typed = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
