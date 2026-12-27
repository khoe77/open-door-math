/* Open Door Math: "Check my work".
 * Looks at one line a student wrote and decides: a correct step, the finished
 * answer, candidates that still need the condition check, or the first wrong line,
 * with the likely mistake named.
 */
(function (root) {
  'use strict';
  var E = root.ODM.engine;

  function T(en, es) { return { en: en, es: es }; }

  // ----- mistake detectors -----
  // log(A + B) or log(A - B) where both A and B contain x: the log-of-a-sum mistake (exhibit 12)
  function terms(n, out) { // flatten + and - (and parentheses) into a list of terms
    if (n.k === 'paren') return terms(n.a, out);
    if (n.k === 'add' || n.k === 'sub') { terms(n.a, out); terms(n.b, out); return out; }
    if (n.k === 'neg') return terms(n.a, out);
    out.push(n); return out;
  }
  function linearInX(n) { // x, 3x, 2*x: x appears, but not inside powers, logs or products of x
    if (n.k === 'var') return true;
    if (n.k === 'paren' || n.k === 'neg') return linearInX(n.a);
    if (n.k === 'mul') return (linearInX(n.a) && !E.hasVar(n.b)) || (linearInX(n.b) && !E.hasVar(n.a));
    return false;
  }
  function hasLogOfSum(n) {
    if (!n) return false;
    if (n.k === 'fn' && (n.f === 'log' || n.f === 'ln')) {
      var ts = terms(n.a, []).filter(function (t) { return E.hasVar(t); });
      if (ts.length >= 2 && ts.every(linearInX)) return true;
    }
    return hasLogOfSum(n.a) || hasLogOfSum(n.b);
  }
  // log A / log B where both hold x: mixing up the quotient rule (exhibit 12)
  function hasLogOverLog(n) {
    if (!n) return false;
    if (n.k === 'div') {
      var a = n.a.k === 'paren' ? n.a.a : n.a, b = n.b.k === 'paren' ? n.b.a : n.b;
      var isLog = function (m) { return m.k === 'fn' && (m.f === 'log' || m.f === 'ln') && E.hasVar(m.a); };
      if (isLog(a) && isLog(b)) return true;
    }
    return hasLogOverLog(n.a) || hasLogOverLog(n.b);
  }

  function matchValue(v, list, tol) {
    for (var i = 0; i < list.length; i++) if (E.close(v, list[i], tol || 1e-6)) return i;
    return -1;
  }

  // ----- equation problems -----
  function checkEquation(problem, text) {
    var L;
    try { L = E.parseLine(text); } catch (e) {
      return { status: 'parse', msg: T("I couldn't read that line. Check the parentheses, or use the keys below. Example: log_2(x) = 3", 'No pude leer esa línea. Revisa los paréntesis o usa las teclas de abajo. Ejemplo: log_2(x) = 3') };
    }
    if (L.kind === 'empty') return { status: 'parse', msg: T('Type a line first.', 'Escribe una línea primero.') };
    if (L.kind === 'expression') return { status: 'parse', msg: T('Write it as an equation with an = sign, so it can be checked.', 'Escríbelo como una ecuación con el signo =, para poder comprobarlo.') };

    var sols = problem.solutions, extra = problem.extraneous || [];

    if (L.kind === 'answers') {
      var vals = L.values.map(function (v) { return E.evaluate(v, NaN); });
      var bad = vals.filter(function (v) { return !isFinite(v); });
      if (bad.length) {
        var hint = (problem.badValues && problem.badValues[0]) || null;
        return { status: 'wrong', exhibit: 13, msg: hint ? T(hint.en, hint.es) : T('One of those values is not a real number, for example the log of a negative number. Throw it out.', 'Uno de esos valores no es un número real, por ejemplo el logaritmo de un número negativo. Descártalo.') };
      }
      var found = sols.map(function () { return false; }), rounded = false, extraHit = [], other = [], nearMiss = false;
      vals.forEach(function (v) {
        var i = matchValue(v, sols, 1e-6);
        if (i < 0) {
          // accept rounded decimals: 3 places (or the problem's own rounding)
          for (var j = 0; j < sols.length; j++) if (Math.abs(v - sols[j]) <= 0.0005 + 1e-12) { i = j; rounded = true; break; }
        }
        if (i >= 0) { found[i] = true; return; }
        if (matchValue(v, extra, 1e-6) >= 0) { extraHit.push(v); return; }
        if (sols.some(function (s) { return Math.abs(v - s) <= 0.02 * Math.max(1, Math.abs(s)); })) nearMiss = true;
        other.push(v);
      });
      var all = found.every(Boolean);
      if (all && !other.length && !extraHit.length) {
        return { status: 'done', rounded: rounded, msg: rounded
          ? T('Yes! That rounds correctly. The exact answer is ' + (problem.exact || '') + '.', '¡Sí! Está bien redondeado. La respuesta exacta es ' + (problem.exact || '') + '.')
          : T('Yes! That is the answer. Now read the condition check below.', '¡Sí! Esa es la respuesta. Ahora lee la comprobación de condiciones abajo.') };
      }
      if (all && !other.length && extraHit.length) {
        return { status: 'candidates', exhibit: 13, msg: T('Good algebra! But one of these is an impostor. Plug each one into the original equation: can every log be taken?', '¡Buen álgebra! Pero uno de estos es un impostor. Sustituye cada uno en la ecuación original: ¿se puede sacar cada logaritmo?') };
      }
      if (nearMiss) {
        return { status: 'wrong', exhibit: 14, msg: T('So close! The value is off by a little, which usually means something was rounded too early. Keep every digit until the last step.', '¡Muy cerca! El valor está un poco desviado, lo que suele significar que algo se redondeó demasiado pronto. Guarda todos los dígitos hasta el último paso.') };
      }
      if (!sols.length) {
        return { status: 'wrong', msg: T('This equation has no real solution, so no value of x works.', 'Esta ecuación no tiene solución real, así que ningún valor de x funciona.') };
      }
      return { status: 'wrong', msg: T('That value does not make the original equation true. Try plugging it in, then look back at your steps.', 'Ese valor no hace verdadera la ecuación original. Sustitúyelo y luego revisa tus pasos.') };
    }

    // An equation, or "A = B or C = D"
    var parts = L.kind === 'equations' ? L.list : [L];
    if (parts.length === 1 && E.isIdentity(parts[0])) {
      return { status: 'identity', msg: T('That is true for every x, so it does not move you toward the answer. What can you do to the original equation?', 'Eso es verdadero para toda x, así que no te acerca a la respuesta. ¿Qué puedes hacerle a la ecuación original?') };
    }
    var ok = sols.length > 0 && sols.every(function (s) { return parts.some(function (pt) { return E.satisfies(pt, s); }); });
    if (ok) return { status: 'correct', msg: T('Correct step. Keep going!', 'Paso correcto. ¡Sigue así!') };

    if (parts.some(function (pt) { return hasLogOfSum(pt.lhs) || hasLogOfSum(pt.rhs); })) {
      return { status: 'wrong', exhibit: 12, msg: T('This line is where it went off track. It looks like the log was split or joined across + or −. The log rules work on products and quotients, not sums.', 'Aquí se desvió. Parece que el logaritmo se separó o se juntó a través de + o −. Las reglas de logaritmos funcionan con productos y cocientes, no con sumas.') };
    }
    if (parts.some(function (pt) { return hasLogOverLog(pt.lhs) || hasLogOverLog(pt.rhs); })) {
      return { status: 'wrong', exhibit: 12, msg: T('Careful: log M − log N is log(M/N), not log M / log N.', 'Cuidado: log M − log N es log(M/N), no log M / log N.') };
    }
    if (!sols.length) return { status: 'unknown', msg: T('This equation has no real solution, so its steps cannot be checked against one.', 'Esta ecuación no tiene solución real, así que sus pasos no se pueden comprobar con una.') };
    return { status: 'wrong', msg: T('This line is not true for the real solution, so something changed along the way. Compare it with your last correct line.', 'Esta línea no es verdadera para la solución real, así que algo cambió en el camino. Compárala con tu última línea correcta.') };
  }

  // ----- story problems: compare numbers -----
  function cleanNumbers(text) {
    return String(text)
      .replace(/(\d),(?=\d{3}\b)/g, '$1')
      .replace(/[$°]/g, '')
      .replace(/\b(dollars?|d[oó]lares|years?|a[nñ]os?|hours?|horas?|minutes?|minutos?|mg|kg|degrees?|grados?|F)\b/gi, '')
      .replace(/≈/g, '=')
      .trim();
  }
  function checkApp(problem, text) {
    var L;
    try { L = E.parseLine(cleanNumbers(text)); } catch (e) {
      return { status: 'parse', msg: T("I couldn't read that. Type a number, or a calculation like 5000(1 + 0.05/12)^(12*8).", 'No pude leer eso. Escribe un número o un cálculo como 5000(1 + 0.05/12)^(12*8).') };
    }
    var expr = null;
    if (L.kind === 'answers') expr = L.values[0];
    else if (L.kind === 'expression') expr = L.expr;
    else if (L.kind === 'equation' && !E.hasVar(L.rhs)) expr = L.rhs;
    if (!expr || E.hasVar(expr)) {
      return { status: 'parse', msg: T('Put the numbers into the formula so the value can be checked.', 'Pon los números en la fórmula para poder comprobar el valor.') };
    }
    var v = E.evaluate(expr, NaN);
    if (!isFinite(v)) return { status: 'wrong', msg: T('That calculation is not a real number. Check for the log of a negative or zero.', 'Ese cálculo no es un número real. Revisa si hay un logaritmo de un negativo o de cero.') };
    var ans = problem.answer, tolR = 0.5 * Math.pow(10, -problem.decimals) + 1e-9;
    if (Math.abs(v - ans) <= tolR) {
      var exact = Math.abs(v - ans) < 1e-6 * Math.max(1, Math.abs(ans));
      return { status: 'done', msg: exact
        ? T('Yes! That is it. Now round to ' + roundWords(problem.decimals, 'en') + ' for the final answer.', '¡Sí! Eso es. Ahora redondea ' + roundWords(problem.decimals, 'es') + ' para la respuesta final.')
        : T('Yes! That is the answer, rounded correctly.', '¡Sí! Esa es la respuesta, bien redondeada.') };
    }
    var w = (problem.wrongs || []).filter(function (x) { return isFinite(x.value) && Math.abs(v - x.value) <= Math.max(tolR, 1e-3 * Math.abs(x.value)); })[0];
    if (w) return { status: 'wrong', exhibit: w.exhibit, msg: T(w.en, w.es) };
    var mid = (problem.intermediates || []).some(function (x) { return Math.abs(v - x.value) <= 1e-3 * Math.max(1, Math.abs(x.value)); });
    if (mid) return { status: 'correct', msg: T('That number is right. Keep going!', 'Ese número es correcto. ¡Sigue así!') };
    if (Math.abs(v - ans) <= 0.01 * Math.abs(ans)) {
      return { status: 'wrong', exhibit: 14, msg: T('So close! Something was probably rounded too early. Keep every digit until the end.', '¡Muy cerca! Seguramente algo se redondeó demasiado pronto. Guarda todos los dígitos hasta el final.') };
    }
    return { status: 'wrong', msg: T('That number does not match. Check which values go where in the formula.', 'Ese número no coincide. Revisa qué valores van en cada lugar de la fórmula.') };
  }
  function roundWords(d, lang) {
    if (lang === 'es') return d === 0 ? 'al grado entero' : (d === 2 ? 'a 2 decimales' : 'a ' + d + ' decimales');
    return d === 0 ? 'the nearest whole number' : d + ' decimal places';
  }

  function check(problem, text) {
    return problem.kind === 'app' ? checkApp(problem, text) : checkEquation(problem, text);
  }

  var api = { check: check, checkEquation: checkEquation, checkApp: checkApp, cleanNumbers: cleanNumbers };
  root.ODM = root.ODM || {};
  root.ODM.checker = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
