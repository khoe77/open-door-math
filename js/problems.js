/* Open Door Math: problem generators for MATH&141 Unit 7 (OpenStax 4.6-4.7).
 * Every generator makes a fresh problem with its steps, hints and checks,
 * in English and Spanish. Unlimited practice, no server.
 */
(function (root) {
  'use strict';

  var LINKS = {
    '4.1': { en: 'https://openstax.org/books/precalculus-2e/pages/4-1-exponential-functions', es: 'https://openstax.org/books/prec%C3%A1lculo-2ed/pages/4-1-funciones-exponenciales' },
    '4.6': { en: 'https://openstax.org/books/precalculus-2e/pages/4-6-exponential-and-logarithmic-equations', es: 'https://openstax.org/books/prec%C3%A1lculo-2ed/pages/4-6-ecuaciones-exponenciales-y-logaritmicas' },
    '4.7': { en: 'https://openstax.org/books/precalculus-2e/pages/4-7-exponential-and-logarithmic-models', es: 'https://openstax.org/books/prec%C3%A1lculo-2ed/pages/4-7-modelos-exponenciales-y-logaritmicos' }
  };

  // ---------- random numbers (seedable, so a printed worksheet's answer key matches) ----------
  var rand = Math.random;
  function setSeed(seed) {
    if (seed == null) { rand = Math.random; return; }
    var a = seed >>> 0;
    rand = function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  // ---------- small helpers ----------
  function ri(a, b) { return a + Math.floor(rand() * (b - a + 1)); }
  function pick(arr) { return arr[Math.floor(rand() * arr.length)]; }
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = b; b = a % b; a = t; } return a; }
  function frac(n, d) { // syntax string of a reduced fraction
    if (d < 0) { n = -n; d = -d; }
    var g = gcd(n, d); n /= g; d /= g;
    return d === 1 ? String(n) : n + '/' + d;
  }
  function plusC(c) { return c === 0 ? '' : (c > 0 ? ' + ' + c : ' - ' + (-c)); }   // "x + 3" / "x - 3"
  function lg(b) { return b === 10 ? 'log' : 'log_' + b; }                         // log, log_2
  function round(v, d) { var p = Math.pow(10, d); return Math.round(v * p) / p; }
  function money(v) { return v.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function S(math, en, es) { return { math: math, en: en, es: es }; }
  function T(en, es) { return { en: en, es: es }; }

  var NAMES = ['Ana', 'Jordan', 'Luis', 'Mai', 'Diego', 'Priya', 'Sam', 'Rosa', 'Tyler', 'Yesenia', 'Omar', 'Kim'];

  // ---------- Equation types (Exam 3 Review #9) ----------

  // T1: common base.  5^x = 625,  2^(x+1) = 32,  4^x = 8
  function t1(o) {
    o = o || {};
    if (o.level === 'exam' && !o.variant) return exam('t1', examT1) || t1({});
    if (o.level === 'easy' && !o.variant) o = { variant: 'basic', c: 0 };
    if (o.variant === 'pow' || (o.variant == null && rand() < 0.4)) {
      var pr = o.pr || pick([[2, 2, 3, 4, 8], [2, 3, 4, 8, 16], [3, 2, 3, 9, 27], [5, 2, 3, 25, 125], [3, 3, 2, 27, 9], [2, 4, 3, 16, 8], [2, 2, 5, 4, 32], [2, 3, 2, 8, 4]]);
      var p = pr[0], a = pr[1], b = pr[2], L = pr[3], R = pr[4];
      var ans = frac(b, a);
      return {
        type: 't1', par: { b: L, N: R, c: 0 }, prompt: L + '^x = ' + R, solutions: [b / a], extraneous: [], exact: 'x = ' + ans, approx: null,
        nudge: T(L + ' and ' + R + ' are both powers of the same number. Which one?', L + ' y ' + R + ' son potencias del mismo número. ¿De cuál?'),
        method: T('Common base: write both sides as powers of ' + p + ', then set the exponents equal.', 'Base común: escribe ambos lados como potencias de ' + p + ' y luego iguala los exponentes.'),
        steps: [
          S('(' + p + '^' + a + ')^x = ' + p + '^' + b, L + ' = ' + p + '^' + a + ' and ' + R + ' = ' + p + '^' + b + '. Rewrite both sides with base ' + p + '.', L + ' = ' + p + '^' + a + ' y ' + R + ' = ' + p + '^' + b + '. Reescribe ambos lados con base ' + p + '.'),
          S(p + '^(' + a + 'x) = ' + p + '^' + b, 'Power of a power: multiply the exponents.', 'Potencia de una potencia: multiplica los exponentes.'),
          S(a + 'x = ' + b, 'Same base on both sides, so the exponents must be equal.', 'Misma base en ambos lados, así que los exponentes deben ser iguales.'),
          S('x = ' + ans, 'Divide both sides by ' + a + '.', 'Divide ambos lados entre ' + a + '.')
        ],
        check: T('Exponential equations like this have no domain limits on x, so x = ' + ans + ' works. Check: ' + L + '^(' + ans + ') = ' + R + '.', 'Ecuaciones exponenciales como esta no limitan el dominio de x, así que x = ' + ans + ' funciona. Comprobación: ' + L + '^(' + ans + ') = ' + R + '.'),
        section: '4.6', refreshers: ['exponents'], exhibits: []
      };
    }
    var base = o.base || pick([2, 3, 4, 5, 6, 7]);
    var n = o.n || (base <= 3 ? ri(2, 6) : ri(2, 4));
    var c = o.c != null ? o.c : pick([0, 0, 1, 2, 3, 4, -1, -2, -3]);
    var N = Math.pow(base, n);
    var lhs = c === 0 ? base + '^x' : base + '^(x' + plusC(c) + ')';
    var expo = c === 0 ? 'x' : 'x' + plusC(c);
    var sol = n - c;
    var steps = [
      S(lhs + ' = ' + base + '^' + n, N + ' = ' + base + '^' + n + ', so both sides now have base ' + base + '.', N + ' = ' + base + '^' + n + ', así que ahora ambos lados tienen base ' + base + '.'),
      S(expo + ' = ' + n, 'Same base on both sides, so the exponents must be equal.', 'Misma base en ambos lados, así que los exponentes deben ser iguales.')
    ];
    if (c !== 0) steps.push(S('x = ' + sol, (c > 0 ? 'Subtract ' + c : 'Add ' + (-c)) + ' on both sides.', (c > 0 ? 'Resta ' + c : 'Suma ' + (-c)) + ' en ambos lados.'));
    return {
      type: 't1', par: { b: base, N: N, n: n, c: c }, prompt: lhs + ' = ' + N, solutions: [sol], extraneous: [], exact: 'x = ' + sol, approx: null,
      nudge: T('Can you write ' + N + ' as a power of ' + base + '?', '¿Puedes escribir ' + N + ' como una potencia de ' + base + '?'),
      method: T('Common base: write both sides with base ' + base + ', then set the exponents equal.', 'Base común: escribe ambos lados con base ' + base + ' y luego iguala los exponentes.'),
      steps: steps,
      check: T('No domain limits here, so x = ' + sol + ' works. Check: ' + base + '^' + n + ' = ' + N + '.', 'Aquí no hay límites de dominio, así que x = ' + sol + ' funciona. Comprobación: ' + base + '^' + n + ' = ' + N + '.'),
      section: '4.6', refreshers: ['exponents'], exhibits: []
    };
  }

  // T2: needs logs.  8^(x+3) = 7^x  or  3^x = 20
  function t2(o) {
    o = o || {};
    if (o.level === 'exam' && !o.variant) return exam('t2', examT2) || t2({});
    if (o.level === 'easy' && !o.variant) o = { variant: 'single' };
    if (o.variant === 'single' || (o.variant == null && rand() < 0.4)) {
      var b = o.b || pick([2, 3, 5, 6, 7]);
      var N = o.N || ri(10, 60); while (!o.N && Math.abs(Math.log(N) / Math.log(b) - Math.round(Math.log(N) / Math.log(b))) < 1e-9) N++;
      var v = Math.log(N) / Math.log(b);
      return {
        type: 't2', par: { b: b, N: N }, prompt: b + '^x = ' + N, solutions: [v], extraneous: [], exact: 'x = ln ' + N + '/ln ' + b, approx: round(v, 3),
        nudge: T(N + ' is not a whole power of ' + b + '. What tool brings an exponent down?', N + ' no es una potencia exacta de ' + b + '. ¿Qué herramienta baja un exponente?'),
        method: T('Take the natural log (ln) of both sides, then use the power rule to bring x down.', 'Saca el logaritmo natural (ln) de ambos lados y usa la regla de la potencia para bajar la x.'),
        steps: [
          S('ln(' + b + '^x) = ln ' + N, 'Take ln of both sides. Any log works; ln is on every scientific calculator.', 'Saca ln de ambos lados. Cualquier logaritmo sirve; ln está en toda calculadora científica.'),
          S('x ln ' + b + ' = ln ' + N, 'Power rule: ln(M^p) = p ln M. The exponent comes down in front.', 'Regla de la potencia: ln(M^p) = p ln M. El exponente baja al frente.'),
          S('x = ln ' + N + '/ln ' + b, 'Divide by ln ' + b + '. This is the exact answer.', 'Divide entre ln ' + b + '. Esta es la respuesta exacta.'),
          S('x = ' + round(v, 3), 'Use a calculator and round to 3 decimal places at the very end.', 'Usa la calculadora y redondea a 3 decimales al final.')
        ],
        check: T('No domain limits on x here. Check: ' + b + '^' + round(v, 3) + ' ≈ ' + N + '.', 'Aquí no hay límites de dominio. Comprobación: ' + b + '^' + round(v, 3) + ' ≈ ' + N + '.'),
        section: '4.6', refreshers: ['calculator', 'exponents'], exhibits: [14]
      };
    }
    // bases that are powers of one number (like 8 and 4) belong to "same base", not here
    var a = o.a || ri(2, 9), bb = o.bb || ri(2, 9); while (!o.bb && (bb === a || commonBase(a, bb))) bb = ri(2, 9);
    var c = o.c || ri(1, 4);
    var xc = '(x' + plusC(c) + ')', mc = c > 0 ? '-' + c : String(-c), pc = c > 0 ? ' + ' + c : ' - ' + (-c);
    var sol = -c * Math.log(a) / (Math.log(a) - Math.log(bb));
    return {
      type: 't2', par: { two: true, a: a, b: bb, c: c }, prompt: a + '^' + xc + ' = ' + bb + '^x', solutions: [sol], extraneous: [],
      exact: 'x = ' + mc + 'ln ' + a + '/(ln ' + a + ' - ln ' + bb + ')', approx: round(sol, 3),
      nudge: T('The bases ' + a + ' and ' + bb + ' are not powers of the same number. How can you get x out of the exponents?', 'Las bases ' + a + ' y ' + bb + ' no son potencias del mismo número. ¿Cómo sacas la x de los exponentes?'),
      method: T('Take ln of both sides, bring the exponents down with the power rule, then gather the x terms and factor out x.', 'Saca ln de ambos lados, baja los exponentes con la regla de la potencia, junta los términos con x y factoriza la x.'),
      steps: [
        S('ln(' + a + '^' + xc + ') = ln(' + bb + '^x)', 'Take ln of both sides.', 'Saca ln de ambos lados.'),
        S(xc + 'ln ' + a + ' = x ln ' + bb, 'Power rule: the exponents come down in front.', 'Regla de la potencia: los exponentes bajan al frente.'),
        S('x ln ' + a + pc + 'ln ' + a + ' = x ln ' + bb, 'Distribute ln ' + a + '.', 'Distribuye ln ' + a + '.'),
        S('x ln ' + a + ' - x ln ' + bb + ' = ' + mc + 'ln ' + a, 'Move every x term to the left and the rest to the right.', 'Pasa los términos con x a la izquierda y lo demás a la derecha.'),
        S('x(ln ' + a + ' - ln ' + bb + ') = ' + mc + 'ln ' + a, 'Factor out x.', 'Factoriza la x.'),
        S('x = ' + mc + 'ln ' + a + '/(ln ' + a + ' - ln ' + bb + ')', 'Divide. This is the exact answer.', 'Divide. Esta es la respuesta exacta.'),
        S('x = ' + round(sol, 3), 'Now use a calculator, rounding only at the end.', 'Ahora usa la calculadora y redondea solo al final.')
      ],
      check: T('No domain limits on x here, so the answer stands. Keep all digits until the last step, or the rounding error grows.', 'Aquí no hay límites de dominio, así que la respuesta es válida. Guarda todos los dígitos hasta el último paso, o el error de redondeo crece.'),
      section: '4.6', refreshers: ['calculator', 'exponents'], exhibits: [14]
    };
  }

  // T3: quadratic type.  e^(2x) - 5e^x = 24
  function t3(o) {
    o = o || {};
    if (o.level === 'exam' && !o.r1) return exam('t3', examT3) || t3({});
    var easy = o.level === 'easy';
    var r1 = o.r1 || (easy ? ri(2, 8) : ri(2, 12)), r2 = o.r2 || -(easy ? ri(1, 4) : ri(1, 9)); while (!o.r2 && r1 + r2 === 0) r2 = -ri(1, 4);
    var zero = o.zero != null ? o.zero : (!easy && !o.r1 && rand() < 0.4); // e^(2x) - 5e^x - 24 = 0
    var s = r1 + r2, P = -r1 * r2;
    var mid = s === 0 ? '' : (s > 0 ? ' - ' + (s === 1 ? '' : s) + 'e^x' : ' + ' + (-s === 1 ? '' : -s) + 'e^x');
    var mid0 = mid;
    return {
      type: 't3', par: { r1: r1, r2: r2, s: s, P: P }, prompt: 'e^(2x)' + mid + (zero ? ' - ' + P + ' = 0' : ' = ' + P), solutions: [Math.log(r1)], extraneous: [], exact: 'x = ln ' + r1, approx: round(Math.log(r1), 3),
      nudge: T('Look at e^(2x). Can you write it using e^x?', 'Mira e^(2x). ¿Puedes escribirlo usando e^x?'),
      method: T('Substitution: e^(2x) = (e^x)^2, so let u = e^x. Solve the quadratic in u, then undo with ln.', 'Sustitución: e^(2x) = (e^x)^2, así que sea u = e^x. Resuelve la cuadrática en u y luego deshaz con ln.'),
      steps: [
        S('(e^x)^2' + mid0 + ' - ' + P + ' = 0', 'e^(2x) = (e^x)^2. Move everything to one side so it equals 0.', 'e^(2x) = (e^x)^2. Pasa todo a un lado para que sea igual a 0.'),
        S('(e^x - ' + r1 + ')(e^x + ' + (-r2) + ') = 0', 'Think of e^x as u: u^2' + (s > 0 ? ' - ' + s + 'u' : (s < 0 ? ' + ' + (-s) + 'u' : '')) + ' - ' + P + ' factors as (u - ' + r1 + ')(u + ' + (-r2) + ').', 'Piensa en e^x como u: u^2' + (s > 0 ? ' - ' + s + 'u' : (s < 0 ? ' + ' + (-s) + 'u' : '')) + ' - ' + P + ' se factoriza como (u - ' + r1 + ')(u + ' + (-r2) + ').'),
        S('e^x = ' + r1 + ' or e^x = ' + r2, 'Set each factor equal to 0.', 'Iguala cada factor a 0.'),
        S('x = ln ' + r1, 'e^x = ' + r1 + ' gives x = ln ' + r1 + '. But e^x = ' + r2 + ' has no solution: e^x is always positive.', 'e^x = ' + r1 + ' da x = ln ' + r1 + '. Pero e^x = ' + r2 + ' no tiene solución: e^x siempre es positivo.'),
        S('x = ' + round(Math.log(r1), 3), 'Use a calculator for the decimal answer.', 'Usa la calculadora para la respuesta decimal.')
      ],
      check: T('e^x can never be negative, so e^x = ' + r2 + ' is thrown out. Only x = ln ' + r1 + ' is left.', 'e^x nunca puede ser negativo, así que e^x = ' + r2 + ' se descarta. Solo queda x = ln ' + r1 + '.'),
      badValues: [{ text: 'ln(' + r2 + ')', en: 'ln of a negative number is not defined. e^x = ' + r2 + ' has no solution.', es: 'El ln de un número negativo no está definido. e^x = ' + r2 + ' no tiene solución.' }],
      sub: 'e^x', subRoots: [r1, r2],
      section: '4.6', refreshers: ['substitution', 'quadratic'], exhibits: [13]
    };
  }

  // T4: one log.  log(2x) = 4,  log_3(x + 5) = 2,  ln(x + 2) = 3
  function t4(o) {
    o = o || {};
    if (o.level === 'exam' && !o.form) return exam('t4', examT4) || t4({});
    if (o.level === 'easy' && !o.form) o = { form: 'b', a: 1 };
    var form = o.form || pick(['b', 'b', 'ln']);
    if (form === 'ln') {
      var c = o.c || ri(1, 6), k = o.k || ri(1, 4), sol = Math.exp(k) - c;
      return {
        type: 't4', par: { ln: true, c: c, k: k }, prompt: 'ln(x' + plusC(c) + ') = ' + k, solutions: [sol], extraneous: [], exact: 'x = e^' + k + plusC(-c), approx: round(sol, 3),
        nudge: T('ln means log base e. What does ln M = ' + k + ' say about M?', 'ln es el logaritmo en base e. ¿Qué dice ln M = ' + k + ' sobre M?'),
        method: T('Rewrite in exponential form: ln M = k means M = e^k.', 'Reescribe en forma exponencial: ln M = k significa M = e^k.'),
        steps: [
          S('x' + plusC(c) + ' = e^' + k, 'Exponential form: ln M = k means M = e^k.', 'Forma exponencial: ln M = k significa M = e^k.'),
          S('x = e^' + k + plusC(-c), (c > 0 ? 'Subtract ' + c : 'Add ' + (-c)) + '. This is the exact answer.', (c > 0 ? 'Resta ' + c : 'Suma ' + (-c)) + '. Esta es la respuesta exacta.'),
          S('x = ' + round(sol, 3), 'Use a calculator for the decimal.', 'Usa la calculadora para el decimal.')
        ],
        check: T('Check the domain: x' + plusC(c) + ' = e^' + k + ', which is positive, so ln is defined. x = ' + round(sol, 3) + ' works.', 'Revisa el dominio: x' + plusC(c) + ' = e^' + k + ', que es positivo, así que ln está definido. x = ' + round(sol, 3) + ' funciona.'),
        section: '4.6', refreshers: ['logs', 'exponents'], exhibits: [13, 14]
      };
    }
    var b = o.b || pick([10, 10, 2, 3, 5]);
    var k = o.k || (b === 10 ? ri(1, 4) : (b === 2 ? ri(2, 5) : ri(1, 3)));
    var a = o.a || ri(1, 5), c2 = o.c2 != null ? o.c2 : pick([0, 0, 1, 2, 3, -1]);
    var P = Math.pow(b, k);
    var sol2 = (P - c2) / a;
    var arg = (a === 1 ? 'x' : a + 'x') + plusC(c2);
    var ans = frac(P - c2, a);
    var steps = [
      S(arg + ' = ' + b + '^' + k, 'Exponential form: ' + lg(b).replace('_', ' base ') + ' M = ' + k + ' means M = ' + b + '^' + k + '.', 'Forma exponencial: ' + lg(b).replace('_', ' base ') + ' M = ' + k + ' significa M = ' + b + '^' + k + '.'),
      S(arg + ' = ' + P, 'Evaluate ' + b + '^' + k + ' = ' + P + '.', 'Calcula ' + b + '^' + k + ' = ' + P + '.')
    ];
    if (c2 !== 0) steps.push(S((a === 1 ? 'x' : a + 'x') + ' = ' + (P - c2), (c2 > 0 ? 'Subtract ' + c2 : 'Add ' + (-c2)) + ' on both sides.', (c2 > 0 ? 'Resta ' + c2 : 'Suma ' + (-c2)) + ' en ambos lados.'));
    if (a !== 1) steps.push(S('x = ' + ans, 'Divide by ' + a + '.', 'Divide entre ' + a + '.'));
    return {
      type: 't4', par: { b: b, k: k, a: a, c: c2 }, prompt: lg(b) + '(' + arg + ') = ' + k, solutions: [sol2], extraneous: [], exact: 'x = ' + ans, approx: null,
      nudge: T('What does a log equal to a number tell you? Try rewriting it without the log.', '¿Qué te dice un logaritmo igual a un número? Intenta reescribirlo sin el logaritmo.'),
      method: T('Rewrite in exponential form: log_b(M) = k means M = b^k.' + (b === 10 ? ' "log" with no base means base 10.' : ''), 'Reescribe en forma exponencial: log_b(M) = k significa M = b^k.' + (b === 10 ? ' "log" sin base significa base 10.' : '')),
      steps: steps,
      check: T('Check the domain: ' + arg + ' must be positive. At x = ' + ans + ' it equals ' + P + ', so the answer works.', 'Revisa el dominio: ' + arg + ' debe ser positivo. En x = ' + ans + ' vale ' + P + ', así que la respuesta funciona.'),
      section: '4.6', refreshers: ['logs', 'exponents'], exhibits: [13]
    };
  }

  // T5: condense a difference.  log_2(x) - log_2(x - 1) = 3
  function t5(o) {
    o = o || {};
    if (o.level === 'exam' && !o.bk) return exam('t5', examT5) || t5({});
    var easy = o.level === 'easy';
    var bk = o.bk || pick(easy ? [[2, 1], [2, 2], [3, 1], [10, 1]] : [[2, 1], [2, 2], [2, 3], [2, 4], [2, 5], [3, 1], [3, 2], [3, 3], [4, 1], [4, 2], [5, 1], [5, 2], [6, 1], [7, 1], [8, 1], [10, 1], [10, 2]]);
    var b = bk[0], k = bk[1], P = Math.pow(b, k);
    var c = o.c || (easy ? ri(1, 6) : ri(1, 9));
    if (o.flip || (o.flip == null && !easy && !o.bk && rand() < 0.35)) return t5flip(b, k, c);
    var sol = c * P / (P - 1);
    var ans = frac(c * P, P - 1);
    var L = lg(b);
    return {
      type: 't5', par: { b: b, k: k, c: c }, prompt: L + '(x) - ' + L + '(x - ' + c + ') = ' + k, solutions: [sol], extraneous: [], exact: 'x = ' + ans, approx: Number.isInteger(sol) ? null : round(sol, 3),
      nudge: T('Two logs with the same base are being subtracted. Which log rule combines them?', 'Se restan dos logaritmos con la misma base. ¿Qué regla los combina?'),
      method: T('Quotient rule: log M - log N = log(M/N). Then rewrite in exponential form and solve.', 'Regla del cociente: log M - log N = log(M/N). Luego reescribe en forma exponencial y resuelve.'),
      steps: [
        S(L + '(x/(x - ' + c + ')) = ' + k, 'Quotient rule: a difference of logs is the log of a quotient.', 'Regla del cociente: una resta de logaritmos es el logaritmo de un cociente.'),
        S('x/(x - ' + c + ') = ' + P, 'Exponential form: ' + b + '^' + k + ' = ' + P + '.', 'Forma exponencial: ' + b + '^' + k + ' = ' + P + '.'),
        S('x = ' + P + '(x - ' + c + ')', 'Multiply both sides by (x - ' + c + ').', 'Multiplica ambos lados por (x - ' + c + ').'),
        S('x = ' + P + 'x - ' + (P * c), 'Distribute.', 'Distribuye.'),
        S('x - ' + P + 'x = -' + (P * c), 'Move the x terms to one side.', 'Pasa los términos con x a un lado.'),
        S('-' + (P === 2 ? '' : P - 1) + 'x = -' + (P * c), 'Combine like terms.', 'Combina términos semejantes.'),
        S('x = ' + ans, 'Divide both sides by -' + (P - 1) + '.', 'Divide ambos lados entre -' + (P - 1) + '.')
      ],
      check: T('Both log arguments must be positive: x > 0 and x - ' + c + ' > 0. x = ' + ans + (Number.isInteger(sol) ? '' : ' ≈ ' + round(sol, 3)) + ' is bigger than ' + c + ', so it works.', 'Ambos argumentos deben ser positivos: x > 0 y x - ' + c + ' > 0. x = ' + ans + (Number.isInteger(sol) ? '' : ' ≈ ' + round(sol, 3)) + ' es mayor que ' + c + ', así que funciona.'),
      section: '4.6', refreshers: ['logrules', 'domain'], exhibits: [12, 13]
    };
  }

  // T5, the other way round:  log_2(x + 3) - log_2(x) = 2
  function t5flip(b, k, c) {
    var P = Math.pow(b, k), L = lg(b), sol = c / (P - 1), ans = frac(c, P - 1);
    return {
      type: 't5', par: { b: b, k: k, c: c, flip: true }, prompt: L + '(x + ' + c + ') - ' + L + '(x) = ' + k, solutions: [sol], extraneous: [], exact: 'x = ' + ans, approx: Number.isInteger(sol) ? null : round(sol, 3),
      nudge: T('Two logs with the same base are being subtracted. Which log rule combines them?', 'Se restan dos logaritmos con la misma base. ¿Qué regla los combina?'),
      method: T('Quotient rule: log M - log N = log(M/N). Then rewrite in exponential form and solve.', 'Regla del cociente: log M - log N = log(M/N). Luego reescribe en forma exponencial y resuelve.'),
      steps: [
        S(L + '((x + ' + c + ')/x) = ' + k, 'Quotient rule: a difference of logs is the log of a quotient. The first log goes on top.', 'Regla del cociente: una resta de logaritmos es el logaritmo de un cociente. El primer logaritmo va arriba.'),
        S('(x + ' + c + ')/x = ' + P, 'Exponential form: ' + b + '^' + k + ' = ' + P + '.', 'Forma exponencial: ' + b + '^' + k + ' = ' + P + '.'),
        S('x + ' + c + ' = ' + P + 'x', 'Multiply both sides by x.', 'Multiplica ambos lados por x.'),
        S('x - ' + P + 'x = -' + c, 'Move the x terms to the left and the numbers to the right.', 'Pasa los términos con x a la izquierda y los números a la derecha.'),
        S('-' + (P === 2 ? '' : P - 1) + 'x = -' + c, 'Combine like terms.', 'Combina términos semejantes.'),
        S('x = ' + ans, 'Divide both sides by -' + (P - 1) + '.', 'Divide ambos lados entre -' + (P - 1) + '.')
      ],
      check: T('Both log arguments must be positive: x > 0 and x + ' + c + ' > 0. x = ' + ans + (Number.isInteger(sol) ? '' : ' ≈ ' + round(sol, 3)) + ' is positive, so it works.', 'Ambos argumentos deben ser positivos: x > 0 y x + ' + c + ' > 0. x = ' + ans + (Number.isInteger(sol) ? '' : ' ≈ ' + round(sol, 3)) + ' es positivo, así que funciona.'),
      section: '4.6', refreshers: ['logrules', 'domain'], exhibits: [12, 13]
    };
  }

  // T6: condense a sum, one extraneous root.  log_3(x) + log_3(x - 8) = 2
  var T6SET = [[3, 2, 9, -1], [2, 3, 8, -1], [2, 3, 4, -2], [2, 4, 16, -1], [2, 4, 8, -2], [3, 3, 27, -1], [3, 3, 9, -3], [10, 2, 25, -4], [10, 2, 20, -5], [6, 2, 12, -3], [6, 2, 9, -4], [5, 2, 25, -1]];
  // Every log_b(x) + log_b(x - c) = k with x(x - c) = b^k that factors: [b, k, r1, r2], r1 > 0 > r2, c = r1 + r2.
  var T6ALL = (function () {
    var out = [];
    [[2, 1], [2, 2], [2, 3], [2, 4], [2, 5], [2, 6], [2, 7], [3, 1], [3, 2], [3, 3], [3, 4], [3, 5], [4, 1], [4, 2], [4, 3], [5, 1], [5, 2], [5, 3], [6, 1], [6, 2], [6, 3], [7, 1], [7, 2], [8, 1], [8, 2], [9, 1], [9, 2], [10, 1], [10, 2], [10, 3]].forEach(function (bk) {
      var P = Math.pow(bk[0], bk[1]);
      for (var d = 1; d <= P; d++) if (P % d === 0 && d * d !== P && Math.abs(d - P / d) <= 60) out.push([bk[0], bk[1], d, -P / d]);
    });
    return out;
  })();
  var T6EASY = T6SET.concat(T6ALL.filter(function (q) { return Math.pow(q[0], q[1]) <= 36 && q[2] + q[3] > 0; }));
  function t6(o) {
    o = o || {};
    if (o.level === 'exam' && !o.q) return exam('t6', examT6) || t6({});
    var q = o.q || pick(o.level === 'easy' ? T6EASY : T6ALL), b = q[0], k = q[1], r1 = q[2], r2 = q[3];
    var P = Math.pow(b, k), c = r1 + r2, L = lg(b), ac = Math.abs(c);
    var xc = 'x' + plusC(-c), cx = (ac === 1 ? '' : ac) + 'x';
    return {
      type: 't6', par: { b: b, k: k, c: c, r1: r1, r2: r2 }, prompt: L + '(x) + ' + L + '(' + xc + ') = ' + k, solutions: [r1], extraneous: [r2], exact: 'x = ' + r1, approx: null,
      nudge: T('Two logs with the same base are being added. Which log rule combines them?', 'Se suman dos logaritmos con la misma base. ¿Qué regla los combina?'),
      method: T('Product rule: log M + log N = log(MN). Rewrite in exponential form, solve the quadratic, then check every answer in the original.', 'Regla del producto: log M + log N = log(MN). Reescribe en forma exponencial, resuelve la cuadrática y comprueba cada respuesta en la original.'),
      steps: [
        S(L + '(x(' + xc + ')) = ' + k, 'Product rule: a sum of logs is the log of a product.', 'Regla del producto: una suma de logaritmos es el logaritmo de un producto.'),
        S('x(' + xc + ') = ' + P, 'Exponential form: ' + b + '^' + k + ' = ' + P + '.', 'Forma exponencial: ' + b + '^' + k + ' = ' + P + '.'),
        S('x^2 ' + (c > 0 ? '- ' : '+ ') + cx + ' - ' + P + ' = 0', 'Distribute and move ' + P + ' over so the quadratic equals 0.', 'Distribuye y pasa el ' + P + ' para que la cuadrática sea igual a 0.'),
        S('(x - ' + r1 + ')(x + ' + (-r2) + ') = 0', 'Factor: find two numbers that multiply to -' + P + ' and add to ' + (-c) + '.', 'Factoriza: busca dos números que multiplicados den -' + P + ' y sumados den ' + (-c) + '.'),
        S('x = ' + r1 + ' or x = ' + r2, 'Two candidates. Now the condition check!', 'Dos candidatos. ¡Ahora la comprobación de condiciones!'),
        S('x = ' + r1, 'x = ' + r2 + ' would need ' + L + '(' + r2 + '), and you cannot take the log of a negative number. Throw it out.', 'x = ' + r2 + ' necesitaría ' + L + '(' + r2 + '), y no se puede sacar el logaritmo de un número negativo. Descártalo.')
      ],
      check: T('x = ' + r2 + ' is extraneous: it makes ' + L + '(' + r2 + ') in the original. x = ' + r1 + ' keeps both arguments positive (' + r1 + ' and ' + (r1 - c) + '), so it is the only solution.', 'x = ' + r2 + ' es extraña: produce ' + L + '(' + r2 + ') en la original. x = ' + r1 + ' mantiene ambos argumentos positivos (' + r1 + ' y ' + (r1 - c) + '), así que es la única solución.'),
      section: '4.6', refreshers: ['logrules', 'domain', 'quadratic'], exhibits: [12, 13]
    };
  }

  // ---------- Exam level: harder forms, with steps written by typed.js ----------
  function built(typeId, prompt) {
    var p = prompt && root.ODM.typed && root.ODM.typed.build(prompt, BY_ID);
    return p && p.type === typeId ? p : null;
  }
  function exam(typeId, maker) {
    for (var i = 0; i < 80; i++) { var p = built(typeId, maker()); if (p) { p.own = false; return p; } }
    return null;
  }
  function lin(a, c) { return (a === 1 ? 'x' : a + 'x') + plusC(c); }
  function powOf(B, a, c) { return B + '^' + (a === 1 && !c ? 'x' : '(' + lin(a, c) + ')'); }
  function examT1() {
    var kind = ri(0, 2), p, x;
    if (kind === 0) { // B^(ax + c) = N, with N a power of the same number
      p = pick([2, 3, 5]); var i = p === 5 ? 1 : ri(1, 2), a = ri(2, 3), c = ri(-3, 3); x = ri(-1, 3);
      var j = i * (a * x + c);
      return j >= 1 && Math.pow(p, j) <= 100000 ? powOf(Math.pow(p, i), a, c) + ' = ' + Math.pow(p, j) : '';
    }
    if (kind === 1) { // 9^(x - 1) = 27^x
      p = pick([2, 3]); var i1 = ri(1, 3), i2 = ri(1, 3), a1 = ri(1, 2), a2 = ri(1, 2), c1 = ri(-3, 3); x = ri(-3, 4);
      var top = i1 * (a1 * x + c1) - i2 * a2 * x;
      if (i1 === i2 || top % i2) return '';
      var c2 = top / i2;
      return Math.abs(c2) <= 6 && (c1 || c2) ? powOf(Math.pow(p, i1), a1, c1) + ' = ' + powOf(Math.pow(p, i2), a2, c2) : '';
    }
    var B = pick([2, 3, 4, 5]), n = B === 2 ? ri(3, 6) : ri(2, 3), C = ri(2, 5), D = pick([-7, -4, -3, 3, 5, 9]);
    return C + '*' + B + '^x' + plusC(D) + ' = ' + (C * Math.pow(B, n) + D);
  }
  function examT2() {
    var kind = ri(0, 2);
    if (kind === 0) { var b = pick([2, 3, 5, 6, 7]); return ri(2, 6) + '*' + powOf(b, ri(1, 3), ri(-2, 2)) + plusC(pick([-5, -2, 3, 4, 10])) + ' = ' + ri(20, 90); }
    if (kind === 1) { var A = pick([200, 500, 1000, 1500]); return A + 'e^(' + pick([0.02, 0.03, 0.04, 0.05, 0.06, 0.08]) + 'x) = ' + A * pick([1.5, 2, 2.5, 3, 4]); }
    var a = pick([2, 3, 5, 6, 7]), bb = pick([2, 3, 5, 6, 7]);
    return a === bb ? '' : powOf(a, ri(1, 2), ri(-3, 3)) + ' = ' + powOf(bb, ri(1, 2), ri(-3, 3));
  }
  function examT3() {
    var kind = ri(0, 2), r1, r2;
    if (kind === 0) { r1 = ri(2, 9); r2 = ri(1, 8); return r1 === r2 ? '' : 'e^(2x) - ' + (r1 + r2) + 'e^x + ' + r1 * r2 + ' = 0'; }
    if (kind === 1) {
      var p = pick([2, 3]); r1 = Math.pow(p, ri(1, 3)); r2 = pick([Math.pow(p, ri(0, 2)), -ri(1, 4)]);
      var s2 = r1 + r2; if (r1 === r2 || !s2) return '';
      var m2 = Math.abs(s2) === 1 ? '' : Math.abs(s2) + '*';
      return (p * p) + '^x ' + (s2 > 0 ? '- ' : '+ ') + m2 + p + '^x' + plusC(r1 * r2) + ' = 0';
    }
    r1 = ri(2, 9); r2 = -ri(1, 6); var s = r1 + r2;
    return s <= 0 ? '' : 'e^(2x) = ' + (s === 1 ? '' : s) + 'e^x + ' + (-r1 * r2);
  }
  function examT4() {
    var kind = ri(0, 2), b = pick([2, 3, 10]);
    if (kind === 0) { var q = b === 10 ? ri(1, 3) : ri(1, 4), k = ri(2, 4), d = pick([-3, -1, 1, 2, 5]); return k + lg(b) + '(' + lin(ri(1, 4), ri(-5, 5)) + ')' + plusC(d) + ' = ' + (k * q + d); }
    if (kind === 1) return 'ln(' + lin(ri(2, 5), ri(-4, 6)) + ')' + plusC(pick([-2, 1, 3])) + ' = ' + ri(2, 5);
    var A1 = ri(2, 4), A2 = ri(1, 3), x = ri(1, 9), C1 = ri(-6, 6);
    if (A1 === A2 || A1 * x + C1 <= 0) return '';
    return lg(b) + '(' + lin(A1, C1) + ') = ' + lg(b) + '(' + lin(A2, A1 * x + C1 - A2 * x) + ')';
  }
  function examT5() {
    var bk = pick([[2, 1], [2, 2], [2, 3], [3, 1], [3, 2], [5, 1], [10, 1]]), L = lg(bk[0]), P = Math.pow(bk[0], bk[1]), kind = ri(0, 2);
    if (kind === 0) return L + '(x + ' + ri(1, 9) + ') - ' + L + '(x - ' + ri(1, 6) + ') = ' + bk[1];
    if (kind === 1) return P < 3 ? '' : L + '(' + ri(2, P - 1) + 'x) - ' + L + '(x - ' + ri(1, 6) + ') = ' + bk[1];
    return L + '(x) - ' + L + '(x + ' + ri(1, 9) + ') = -1';
  }
  function examT6() {
    var bk = pick([[2, 2], [2, 3], [2, 4], [3, 2], [3, 3], [5, 2], [10, 1], [10, 2]]), L = lg(bk[0]), P = Math.pow(bk[0], bk[1]);
    if (rand() < 0.65) { // log(x + m) + log(x + n) = k
      var ds = []; for (var d = 1; d <= P; d++) if (P % d === 0) ds.push(d);
      var s = pick(ds), t = P / s, x = ri(-3, 6), m = s - x, n = t - x;
      return m === n || (!m && !n) ? '' : L + '(' + lin(1, m) + ') + ' + L + '(' + lin(1, n) + ') = ' + bk[1];
    }
    return L + '(x) + ' + L + '(x + ' + ri(1, 5) + ') = ' + bk[1];
  }

  // ---------- Local stories (4.1 and 4.7) ----------

  // A1: compound interest, monthly
  function a1() {
    var who = pick(NAMES), P = pick([1500, 2000, 2500, 3200, 4000, 5000, 5950, 6500]);
    var rPct = pick([3.5, 4, 4.5, 5, 5.2, 5.7, 6]), r = rPct / 100, t = ri(3, 12);
    var A = P * Math.pow(1 + r / 12, 12 * t);
    var simple = P * (1 + r * t), annual = P * Math.pow(1 + r, t), early = P * Math.pow(round(1 + r / 12, 3), 12 * t);
    return {
      type: 'a1', kind: 'app', varName: 'A', percent: rPct, known: [{ A: A, P: P, r: r, n: 12, t: t }],
      story: T(who + ' puts $' + money(P) + ' from a summer job into a savings account at a Tri-Cities credit union. The account earns ' + rPct + '% interest, compounded monthly. How much is in the account after ' + t + ' years? Round to the nearest cent.',
        who + ' pone $' + money(P) + ' de un trabajo de verano en una cuenta de ahorros de una cooperativa de crédito de Tri-Cities. La cuenta gana ' + rPct + '% de interés, compuesto mensualmente. ¿Cuánto hay en la cuenta después de ' + t + ' años? Redondea al centavo.'),
      answer: A, decimals: 2, unit: '$', exact: 'A = ' + P + '(1 + ' + r + '/12)^(12*' + t + ')',
      nudge: T('Which formula fits money that grows a little every month?', '¿Qué fórmula sirve para dinero que crece un poco cada mes?'),
      method: T('Compound interest: A = P(1 + r/n)^(nt), with r as a decimal and n = 12 for monthly.', 'Interés compuesto: A = P(1 + r/n)^(nt), con r en decimal y n = 12 para mensual.'),
      steps: [
        S('A = P(1 + r/n)^(n*t)', 'Start from the compound interest formula.', 'Empieza con la fórmula de interés compuesto.'),
        S('A = ' + P + '(1 + ' + r + '/12)^(12*' + t + ')', 'P = ' + P + ', r = ' + rPct + '% = ' + r + ', n = 12 (monthly), t = ' + t + '.', 'P = ' + P + ', r = ' + rPct + '% = ' + r + ', n = 12 (mensual), t = ' + t + '.'),
        S('A = ' + A.toFixed(2), 'Type the whole thing into your calculator at once, then round to the cent.', 'Escribe todo en la calculadora de una vez y luego redondea al centavo.')
      ],
      check: T('Sense check: the balance grew from $' + money(P) + ' to $' + money(A) + '. More than simple interest ($' + money(simple) + ') because interest earns interest.', 'Revisión: el saldo creció de $' + money(P) + ' a $' + money(A) + '. Más que con interés simple ($' + money(simple) + ') porque el interés gana interés.'),
      intermediates: [],
      wrongs: [
        { value: simple, exhibit: 15, en: 'That is simple interest. Compounding means interest is added every month.', es: 'Eso es interés simple. Compuesto significa que el interés se suma cada mes.' },
        { value: annual, exhibit: 15, en: 'That compounds once a year. The problem says monthly, so n = 12.', es: 'Eso se compone una vez al año. El problema dice mensual, así que n = 12.' },
        { value: early, exhibit: 14, en: 'Very close! It looks like 1 + r/12 was rounded before raising it to the power.', es: '¡Muy cerca! Parece que 1 + r/12 se redondeó antes de elevarlo a la potencia.' },
        { value: P * Math.pow(1 + rPct / 12, 12 * t), exhibit: null, en: 'Change the percent to a decimal first: ' + rPct + '% = ' + r + '.', es: 'Primero cambia el porcentaje a decimal: ' + rPct + '% = ' + r + '.' }
      ],
      section: '4.1', refreshers: ['exponents'], exhibits: [14, 15]
    };
  }

  // A2: continuous growth, solve for time
  function a2() {
    var who = pick(NAMES), P = pick([1000, 2000, 2500, 3000, 5000]), mult = pick([1.5, 2, 2.5, 3]);
    var A = P * mult, rPct = pick([3, 4, 4.5, 5, 6, 7]), r = rPct / 100;
    var t = Math.log(A / P) / r;
    return {
      type: 'a2', kind: 'app', varName: 't', percent: rPct, known: [{ A: A, P: P, r: r, t: t }],
      story: T(who + ' puts $' + money(P) + ' from a tax refund into an account that pays ' + rPct + '% interest compounded continuously. How many years until it grows to $' + money(A) + '? Round to the nearest hundredth.',
        who + ' pone $' + money(P) + ' de su reembolso de impuestos en una cuenta que paga ' + rPct + '% de interés compuesto continuamente. ¿Cuántos años tarda en llegar a $' + money(A) + '? Redondea a la centésima.'),
      answer: t, decimals: 2, unit: 'years', exact: 't = ln(' + A + '/' + P + ')/' + r,
      nudge: T('"Compounded continuously" points to a formula with e in it. Which one?', '"Compuesto continuamente" apunta a una fórmula con e. ¿Cuál?'),
      method: T('Continuous growth: A = Pe^(rt). Divide by P, then take ln of both sides to bring t down.', 'Crecimiento continuo: A = Pe^(rt). Divide entre P y luego saca ln de ambos lados para bajar la t.'),
      steps: [
        S(A + ' = ' + P + 'e^(' + r + 't)', 'A = Pe^(rt) with A = ' + A + ', P = ' + P + ', r = ' + r + '.', 'A = Pe^(rt) con A = ' + A + ', P = ' + P + ', r = ' + r + '.'),
        S(frac(A * 10, P * 10).replace(/^(\d+)\/(\d+)$/, '$1/$2') + ' = e^(' + r + 't)', 'Divide both sides by ' + P + '.', 'Divide ambos lados entre ' + P + '.'),
        S('ln(' + mult + ') = ' + r + 't', 'Take ln of both sides: ln(e^(rt)) = rt.', 'Saca ln de ambos lados: ln(e^(rt)) = rt.'),
        S('t = ln(' + mult + ')/' + r, 'Divide by ' + r + '.', 'Divide entre ' + r + '.'),
        S('t = ' + t.toFixed(2), 'Use a calculator and round at the end.', 'Usa la calculadora y redondea al final.')
      ],
      check: T('Sense check: at ' + rPct + '%, money takes about ' + Math.round(69 / rPct) + ' years to double, so ' + t.toFixed(2) + ' years is reasonable.', 'Revisión: al ' + rPct + '%, el dinero tarda unos ' + Math.round(69 / rPct) + ' años en duplicarse, así que ' + t.toFixed(2) + ' años es razonable.'),
      intermediates: [{ value: mult }, { value: Math.log(mult) }],
      wrongs: [
        { value: Math.log(A / P) / rPct, exhibit: null, en: 'Change the percent to a decimal first: ' + rPct + '% = ' + r + '.', es: 'Primero cambia el porcentaje a decimal: ' + rPct + '% = ' + r + '.' },
        { value: round(Math.log(mult), 1) / r, exhibit: 14, en: 'Close! It looks like ln(' + mult + ') was rounded too early. Keep all its digits.', es: '¡Cerca! Parece que ln(' + mult + ') se redondeó demasiado pronto. Guarda todos sus dígitos.' }
      ],
      section: '4.1', refreshers: [], exhibits: [14]
    };
  }

  // A3: medication half-life (nursing)
  function a3() {
    var D = pick([200, 250, 300, 400, 500, 650]), h = pick([3, 4, 5, 6, 8]), t = ri(5, 20);
    while (t % h === 0) t = ri(5, 20);
    var A = D * Math.pow(0.5, t / h);
    return {
      type: 'a3', kind: 'app', varName: 'A', known: [{ A: A, Q: D, t: t, h: h }],
      story: T('A nurse at a Kennewick clinic gives a patient ' + D + ' mg of a medication. Its half-life in the body is ' + h + ' hours. How much is left after ' + t + ' hours? Round to the nearest hundredth.',
        'Una enfermera de una clínica en Kennewick le da a un paciente ' + D + ' mg de un medicamento. Su vida media en el cuerpo es de ' + h + ' horas. ¿Cuánto queda después de ' + t + ' horas? Redondea a la centésima.'),
      answer: A, decimals: 2, unit: 'mg', exact: 'A = ' + D + '(1/2)^(' + t + '/' + h + ')',
      nudge: T('Every ' + h + ' hours, the amount is cut in half. How many half-lives fit in ' + t + ' hours?', 'Cada ' + h + ' horas, la cantidad se reduce a la mitad. ¿Cuántas vidas medias caben en ' + t + ' horas?'),
      method: T('Half-life model: A = A0(1/2)^(t/h), where h is the half-life.', 'Modelo de vida media: A = A0(1/2)^(t/h), donde h es la vida media.'),
      steps: [
        S('A = ' + D + '(1/2)^(t/' + h + ')', 'Start with ' + D + ' mg; it halves every ' + h + ' hours.', 'Empieza con ' + D + ' mg; se reduce a la mitad cada ' + h + ' horas.'),
        S('A = ' + D + '(1/2)^(' + t + '/' + h + ')', 'Put in t = ' + t + '. That is ' + round(t / h, 3) + ' half-lives.', 'Sustituye t = ' + t + '. Son ' + round(t / h, 3) + ' vidas medias.'),
        S('A = ' + A.toFixed(2), 'Calculate, keeping the exponent unrounded.', 'Calcula sin redondear el exponente.')
      ],
      check: T('Sense check: ' + t + ' hours is between ' + Math.floor(t / h) + ' and ' + Math.ceil(t / h) + ' half-lives, so the dose should be between ' + round(D * Math.pow(0.5, Math.ceil(t / h)), 2) + ' mg and ' + round(D * Math.pow(0.5, Math.floor(t / h)), 2) + ' mg. It is.', 'Revisión: ' + t + ' horas está entre ' + Math.floor(t / h) + ' y ' + Math.ceil(t / h) + ' vidas medias, así que la dosis debe estar entre ' + round(D * Math.pow(0.5, Math.ceil(t / h)), 2) + ' mg y ' + round(D * Math.pow(0.5, Math.floor(t / h)), 2) + ' mg. Lo está.'),
      intermediates: [{ value: t / h }],
      wrongs: [
        { value: D * 0.5 * (t / h), exhibit: null, en: 'The (1/2) needs t/' + h + ' as its exponent, not as a multiplier.', es: 'El (1/2) necesita t/' + h + ' como exponente, no como multiplicador.' },
        { value: D * Math.pow(0.5, round(t / h, 1)), exhibit: 14, en: 'Close! The exponent ' + t + '/' + h + ' was rounded too early.', es: '¡Cerca! El exponente ' + t + '/' + h + ' se redondeó demasiado pronto.' },
        { value: D * Math.pow(0.5, t * h), exhibit: null, en: 'Check the exponent: it is t divided by the half-life, t/' + h + '.', es: 'Revisa el exponente: es t entre la vida media, t/' + h + '.' }
      ],
      section: '4.7', refreshers: ['exponents'], exhibits: [14]
    };
  }

  // A4: Newton's law of cooling (coffee)
  function a4() {
    var T0 = pick([180, 185, 190, 195, 200]), Ts = pick([66, 68, 70, 72]), t1 = pick([5, 8, 10]);
    var T1 = T0 - pick([30, 40, 50, 60]), t2 = t1 + pick([5, 8, 10, 15]);
    var ratio = (T1 - Ts) / (T0 - Ts), kk = -Math.log(ratio) / t1;
    var T2 = Ts + (T0 - Ts) * Math.exp(-kk * t2);
    var noTs = T0 * Math.pow(T1 / T0, t2 / t1);
    var who = pick(NAMES);
    return {
      type: 'a4', kind: 'app', varName: 'T', known: [{ T: T2, Q: T0, S: Ts, k: kk, t: t2 }, { T: T1, Q: T0, S: Ts, k: kk, t: t1 }],
      story: T(who + ' buys a ' + T0 + '°F coffee at a Pasco coffee stand and sets it down in a ' + Ts + '°F classroom. After ' + t1 + ' minutes it is ' + T1 + '°F. What is its temperature after ' + t2 + ' minutes? Round to the nearest degree.',
        who + ' compra un café a ' + T0 + '°F en un puesto de café de Pasco y lo deja en un salón a ' + Ts + '°F. Después de ' + t1 + ' minutos está a ' + T1 + '°F. ¿Cuál es su temperatura después de ' + t2 + ' minutos? Redondea al grado.'),
      answer: T2, decimals: 0, unit: '°F', exact: 'T = ' + Ts + ' + ' + (T0 - Ts) + 'e^(-' + round(kk, 5) + '*' + t2 + ')',
      nudge: T('The coffee cools toward the room temperature, not toward 0. Which model has that built in?', 'El café se enfría hacia la temperatura del salón, no hacia 0. ¿Qué modelo incluye eso?'),
      method: T("Newton's law of cooling: T(t) = Ts + (T0 - Ts)e^(-kt). Use the " + t1 + '-minute reading to find k, then find T(' + t2 + ').', 'Ley de enfriamiento de Newton: T(t) = Ts + (T0 - Ts)e^(-kt). Usa la lectura de los ' + t1 + ' minutos para hallar k y luego T(' + t2 + ').'),
      steps: [
        S('T = ' + Ts + ' + ' + (T0 - Ts) + 'e^(-k*t)', 'Ts = ' + Ts + ' (the room) and T0 - Ts = ' + T0 + ' - ' + Ts + ' = ' + (T0 - Ts) + '.', 'Ts = ' + Ts + ' (el salón) y T0 - Ts = ' + T0 + ' - ' + Ts + ' = ' + (T0 - Ts) + '.'),
        S(T1 + ' = ' + Ts + ' + ' + (T0 - Ts) + 'e^(-' + t1 + 'k)', 'Use the reading: T = ' + T1 + ' when t = ' + t1 + '.', 'Usa la lectura: T = ' + T1 + ' cuando t = ' + t1 + '.'),
        S(frac(T1 - Ts, T0 - Ts) + ' = e^(-' + t1 + 'k)', 'Subtract ' + Ts + ', then divide by ' + (T0 - Ts) + '.', 'Resta ' + Ts + ' y luego divide entre ' + (T0 - Ts) + '.'),
        S('k = -ln(' + frac(T1 - Ts, T0 - Ts) + ')/' + t1, 'Take ln of both sides and divide by -' + t1 + '. k ≈ ' + round(kk, 5) + '; keep all the digits in your calculator.', 'Saca ln de ambos lados y divide entre -' + t1 + '. k ≈ ' + round(kk, 5) + '; guarda todos los dígitos en la calculadora.'),
        S('T = ' + Math.round(T2), 'Now put t = ' + t2 + ' into T = ' + Ts + ' + ' + (T0 - Ts) + 'e^(-kt) and round to the nearest degree.', 'Ahora sustituye t = ' + t2 + ' en T = ' + Ts + ' + ' + (T0 - Ts) + 'e^(-kt) y redondea al grado.')
      ],
      check: T('Sense check: the coffee is still warmer than the room (' + Ts + '°F) and cooler than ' + T1 + '°F. ' + Math.round(T2) + '°F fits.', 'Revisión: el café sigue más caliente que el salón (' + Ts + '°F) y más frío que ' + T1 + '°F. ' + Math.round(T2) + '°F encaja.'),
      intermediates: [{ value: kk }, { value: ratio }, { value: Math.log(ratio) }],
      wrongs: [
        { value: noTs, exhibit: null, en: 'Remember the room: the coffee cools toward ' + Ts + '°F, not toward 0°F. Use T = Ts + (T0 - Ts)e^(-kt).', es: 'Recuerda el salón: el café se enfría hacia ' + Ts + '°F, no hacia 0°F. Usa T = Ts + (T0 - Ts)e^(-kt).' },
        { value: Ts + (T0 - Ts) * Math.exp(-round(kk, 2) * t2), exhibit: 14, en: 'Close! k was rounded too early. Keep all its digits.', es: '¡Cerca! k se redondeó demasiado pronto. Guarda todos sus dígitos.' }
      ],
      section: '4.7', refreshers: [], exhibits: [14]
    };
  }

  var TYPES = [
    { id: 't1', gen: t1, en: 'Same base on both sides', es: 'Misma base en ambos lados', example: '5^x = 625' },
    { id: 't2', gen: t2, en: 'Exponentials that need logs', es: 'Exponenciales que necesitan logaritmos', example: '8^(x + 3) = 7^x' },
    { id: 't3', gen: t3, en: 'Quadratic in disguise', es: 'Cuadrática disfrazada', example: 'e^(2x) - 5e^x = 24' },
    { id: 't4', gen: t4, en: 'One log equals a number', es: 'Un logaritmo igual a un número', example: 'log(2x) = 4' },
    { id: 't5', gen: t5, en: 'Combine a difference of logs', es: 'Combina una resta de logaritmos', example: 'log_2(x) - log_2(x - 1) = 3' },
    { id: 't6', gen: t6, en: 'Combine a sum, watch for impostors', es: 'Combina una suma, cuidado con los impostores', example: 'log_3(x) + log_3(x - 8) = 2' },
    { id: 'a1', gen: a1, en: 'Savings at a credit union', es: 'Ahorros en una cooperativa', example: 'compound interest', exEs: 'interés compuesto' },
    { id: 'a2', gen: a2, en: 'How long to grow?', es: '¿Cuánto tarda en crecer?', example: 'continuous growth', exEs: 'crecimiento continuo' },
    { id: 'a3', gen: a3, en: 'Medication half-life', es: 'Vida media de un medicamento', example: 'nursing', exEs: 'enfermería' },
    { id: 'a4', gen: a4, en: 'Coffee cooling down', es: 'Un café que se enfría', example: "Newton's cooling", exEs: 'enfriamiento de Newton' }
  ];

  var BY_ID = {}; TYPES.forEach(function (t) { BY_ID[t.id] = t; });
  var LEVELS = ['easy', 'medium', 'exam'];
  function make(typeId, opts) {
    var t = TYPES.filter(function (x) { return x.id === typeId; })[0];
    var p = t.gen(opts);
    p.level = (opts && opts.level) || 'medium';
    p.kind = p.kind || 'equation';
    p.varName = p.varName || 'x';
    p.title = { en: t.en, es: t.es };
    p.link = LINKS[p.section];
    if (p.wrongs) { // a "wrong" value that rounds to the right answer is not wrong
      var tol = 0.5 * Math.pow(10, -p.decimals);
      p.wrongs = p.wrongs.filter(function (w) { return isFinite(w.value) && Math.abs(w.value - p.answer) > tol; });
    }
    return p;
  }

  // ---------- A student's own problem ----------
  function isPow(N, b) { // N = b^n for a whole n >= 1 ?
    if (b < 2) return null;
    var n = Math.round(Math.log(N) / Math.log(b));
    return n >= 1 && Math.pow(b, n) === N ? n : null;
  }
  function commonBase(L, R) {
    for (var p = 2; p <= 10; p++) { var a = isPow(L, p), b = isPow(R, p); if (a && b) return [p, a, b, L, R]; }
    return null;
  }
  function intSqrt(v) { var r = Math.round(Math.sqrt(v)); return r * r === v ? r : null; }

  // How many logs in n would be taken of a negative number at x = v?
  function negLogs(n, v) {
    if (!n) return 0;
    var own = n.k === 'fn' && (n.f === 'log' || n.f === 'ln') && root.ODM.engine.evaluate(n.a, v) < 0 ? 1 : 0;
    return own + negLogs(n.a, v) + negLogs(n.b, v);
  }

  function fromText(text) {
    var E = root.ODM.engine;
    var parsed;
    try { parsed = E.parseLine(text); } catch (e) { return { error: e.message === 'unsupported' ? 'unsupported' : 'parse' }; }
    if (parsed.kind !== 'equation' || !(E.hasVar(parsed.lhs) || E.hasVar(parsed.rhs))) return { error: 'notEquation' };
    var letters = E.varsOf(parsed.rhs, E.varsOf(parsed.lhs));
    if (letters.length > 1) return { error: 'manyLetters' };
    if (E.isIdentity(parsed)) return { error: 'identity' };
    var s = String(text).toLowerCase().replace(/\s+/g, '').replace(/[\u2212\u2013]/g, '-')
      .replace(/log_\{?(\d+)\}?/g, 'log$1').replace(/log10\(/g, 'log(').replace(/(\d)\*(?=[a-z(])/g, '$1');
    var m, p = null;
    if ((m = s.match(/^(\d+)\^(?:x|\(x([+-]\d+)?\))=(\d+)$/))) { // 2^x = 8 or 2^(x+1) = 8, never 2^x + 6 = 8
      var base = +m[1], c = m[2] ? +m[2] : 0, N = +m[3], n = isPow(N, base);
      if (n) p = make('t1', { variant: 'basic', base: base, n: n, c: c });
      else if (c === 0 && commonBase(base, N)) p = make('t1', { variant: 'pow', pr: commonBase(base, N) });
      else if (c === 0 && base >= 2) p = make('t2', { variant: 'single', b: base, N: N });
    } else if ((m = s.match(/^(\d+)\^\(x([+-]\d+)\)=(\d+)\^x$/))) {
      if (+m[1] !== +m[3] && +m[1] >= 2 && +m[3] >= 2 && !commonBase(+m[1], +m[3])) p = make('t2', { variant: 'two', a: +m[1], c: +m[2], bb: +m[3] });
    } else if ((m = s.match(/^e\^\(?2x\)?([+-]\d*)e\^x=(\d+)$/))) {
      var mm = m[1] === '-' ? -1 : (m[1] === '+' ? 1 : +m[1]), P = +m[2];
      var sq = intSqrt(mm * mm + 4 * P);
      if (sq != null && (-mm + sq) % 2 === 0) {
        var r1 = (-mm + sq) / 2, r2 = (-mm - sq) / 2;
        if (r1 > 0 && r2 < 0) p = make('t3', { r1: r1, r2: r2 });
      }
    } else if ((m = s.match(/^ln\(x([+-]\d+)\)=(\d+)$/))) {
      p = make('t4', { form: 'ln', c: +m[1], k: +m[2] });
    } else if ((m = s.match(/^log(\d*)\((\d*)x([+-]\d+)?\)=(\d+)$/))) {
      var b4 = m[1] ? +m[1] : 10;
      if (b4 >= 2 && +m[4] >= 1) p = make('t4', { form: 'b', b: b4, a: m[2] ? +m[2] : 1, c2: m[3] ? +m[3] : 0, k: +m[4] });
    } else if ((m = s.match(/^log(\d*)\(?x\)?-log(\d*)\(x-(\d+)\)=(\d+)$/))) {
      if (m[1] === m[2]) p = make('t5', { bk: [m[1] ? +m[1] : 10, +m[4]], c: +m[3] });
    } else if ((m = s.match(/^log(\d*)\(?x\)?\+log(\d*)\(x-(\d+)\)=(\d+)$/))) {
      if (m[1] === m[2]) {
        var b6 = m[1] ? +m[1] : 10, k6 = +m[4], c6 = +m[3], P6 = Math.pow(b6, k6), q6 = intSqrt(c6 * c6 + 4 * P6);
        if (q6 != null && (c6 + q6) % 2 === 0) p = make('t6', { q: [b6, k6, (c6 + q6) / 2, (c6 - q6) / 2] });
      }
    }
    // A safety net: the practice problem must have exactly the answers of what was typed.
    if (p) {
      var typedSols = E.solve(parsed);
      if (typedSols.length !== p.solutions.length || !typedSols.every(function (v, i) { return E.close(v, p.solutions[i], 1e-6); })) p = null;
    }
    if (p) { p.own = true; return p; }
    // Other exponential and log equations get worked steps written for them (see typed.js).
    var built = root.ODM.typed && root.ODM.typed.build(text, BY_ID);
    if (built) { built.link = LINKS[built.section]; return built; }
    // Anything else: Check my work still works, using numeric solutions.
    var sols = E.solve(parsed);
    // Values the algebra can produce but the original cannot take, such as the log of a negative number.
    var impostors = E.solve(parsed, true).filter(function (v) { return negLogs(parsed.lhs, v) + negLogs(parsed.rhs, v) > 1 && (negLogs(parsed.lhs, v) + negLogs(parsed.rhs, v)) % 2 === 0 && !isFinite(E.evaluate(parsed.lhs, v) - E.evaluate(parsed.rhs, v)); });
    return {
      type: 'generic', kind: 'equation', own: true, prompt: text, varName: letters[0], solutions: sols, extraneous: impostors,
      exact: null, approx: null, steps: [],
      title: { en: 'Your own problem', es: 'Tu propio problema' },
      nudge: T('What kind of equation is this: exponential (x in an exponent) or logarithmic (x inside a log)?', '¿Qué tipo de ecuación es: exponencial (x en un exponente) o logarítmica (x dentro de un logaritmo)?'),
      method: T('Exponential: get the power alone, then take a log of both sides. Logarithmic: combine the logs into one, then rewrite in exponential form. Always check answers in the original.', 'Exponencial: deja la potencia sola y saca logaritmo de ambos lados. Logarítmica: combina los logaritmos en uno y reescribe en forma exponencial. Siempre comprueba las respuestas en la original.'),
      check: T(sols.length ? 'Plug each answer into the original equation. Every log argument must be positive.' : 'I could not find a real solution. There may be none, but check with algebra to be sure.', sols.length ? 'Sustituye cada respuesta en la ecuación original. Cada argumento de logaritmo debe ser positivo.' : 'No pude encontrar una solución real. Puede que no exista, pero compruébalo con álgebra.'),
      section: '4.6', link: LINKS['4.6'], refreshers: [], exhibits: [12, 13, 14], generic: true
    };
  }

  // A worksheet link: #worksheet/<type>/<seed>/<level>. null if any part is missing or wrong.
  function sheetLink(type, seed, level) {
    if (!BY_ID[type] || !/^\d{1,7}$/.test(String(seed == null ? '' : seed)) || +seed < 1) return null;
    if (level != null && level !== '' && LEVELS.indexOf(level) < 0) return null;
    return { type: type, seed: +seed, level: level || 'medium' };
  }

  var api = { TYPES: TYPES, LEVELS: LEVELS, make: make, setSeed: setSeed, fromText: fromText, sheetLink: sheetLink, LINKS: LINKS, money: money };
  root.ODM = root.ODM || {};
  root.ODM.problems = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
