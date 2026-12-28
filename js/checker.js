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

  // ----- letters -----
  // A capital X typed by a phone keyboard still means x.
  function sameLetter(a, b) { return a.toLowerCase() === b.toLowerCase(); }
  function lettersOf(parts) { var out = []; parts.forEach(function (pt) { E.varsOf(pt.lhs, out); E.varsOf(pt.rhs, out); }); return out; }
  function table(problem, x, sub) { // { x: 2, X: 2, u: e^2 }
    var t = {}; t[problem.varName] = x; t[problem.varName.toLowerCase()] = x; t[problem.varName.toUpperCase()] = x;
    if (sub) t[sub.name] = E.evaluate(sub.expr, x);
    return t;
  }
  // "u = e^x" or "e^x = u": one new letter alone on a side, the problem's own letter on the other.
  function definition(L, x) {
    if (L.kind !== 'equation') return null;
    var one = function (a, b) {
      if (a.k !== 'var' || sameLetter(a.v, x)) return null;
      var vs = E.varsOf(b);
      return vs.length && vs.every(function (v) { return sameLetter(v, x); }) ? { name: a.v, expr: b } : null;
    };
    return one(L.lhs, L.rhs) || one(L.rhs, L.lhs);
  }
  // Which substitution is in force? The student's latest definition, or the one the hint suggests.
  function substitution(problem, lines, name) {
    for (var i = lines.length - 1; i >= 0; i--) {
      try { var d = definition(E.parseLine(lines[i]), problem.varName); if (d && d.name === name) return d; } catch (e) { /* not math */ }
    }
    return problem.sub ? { name: name, expr: E.parseExpression(problem.sub) } : null;
  }
  function usesHintedSub(problem, sub) {
    return !!problem.sub && [0.4, 1.3, 2.2].every(function (x) { return E.close(E.evaluate(sub.expr, x), E.evaluate(E.parseExpression(problem.sub), x), 1e-9); });
  }
  function rootsOf(parts) { var out = []; parts.forEach(function (pt) { if (!E.isIdentity(pt)) out = out.concat(E.solve(pt)); }); return out; }
  function show(v) { return String(+v.toPrecision(5)).replace('-', '\u2212'); }

  // A line written in u (after u = e^x).
  function checkSub(problem, L, parts, sub, lines) {
    var want = problem.solutions.map(function (x) { return E.evaluate(sub.expr, x); });
    var known = usesHintedSub(problem, sub) ? problem.subRoots : null, n = sub.name;
    lines.forEach(function (t) { // u-values allowed by earlier accepted lines
      try { var P = E.parseLine(t), ps = P.kind === 'equations' ? P.list : [P]; if (P.kind.indexOf('equation') === 0 && lettersOf(ps).join() === n) known = (known || []).concat(rootsOf(ps)); } catch (e) { /* skip */ }
    });
    if (L.kind === 'answers') {
      var vals = L.values.map(function (v) { return E.evaluate(v, NaN); });
      var strange = vals.filter(function (v) { return matchValue(v, want) < 0 && matchValue(v, known || []) < 0; });
      var missing = want.filter(function (v) { return matchValue(v, vals) < 0; });
      if (strange.length || missing.length === want.length) return { status: 'wrong', msg: T('That value of ' + n + ' does not fit. Put it back into your equation in ' + n + ' and check.', 'Ese valor de ' + n + ' no encaja. Sustitúyelo en tu ecuación con ' + n + ' y compruébalo.') };
      if (missing.length) return { status: 'extra', msg: T('That value of ' + n + ' works, but there is another one. Find every value of ' + n + ' first.', 'Ese valor de ' + n + ' funciona, pero hay otro. Primero encuentra todos los valores de ' + n + '.') };
      return { status: 'correct', msg: T('Correct. That is ' + n + ', not ' + problem.varName + ' yet. Now switch back from ' + n + ' to ' + problem.varName + '.', 'Correcto. Eso es ' + n + ', todavía no ' + problem.varName + '. Ahora regresa de ' + n + ' a ' + problem.varName + '.') };
    }
    var ok = problem.solutions.every(function (x) { return parts.some(function (pt) { return E.satisfies(pt, table(problem, x, sub)); }); });
    if (!ok) return { status: 'wrong', msg: T('This line in ' + n + ' does not match the original equation. Check each piece you replaced, and the signs.', 'Esta línea con ' + n + ' no coincide con la ecuación original. Revisa cada parte que reemplazaste y los signos.') };
    if (known && lettersOf(parts).length === 1) {
      var more = rootsOf(parts).filter(function (v) { return matchValue(v, want) < 0 && matchValue(v, known) < 0; });
      if (more.length) return extraRoots(n, more[0]);
    }
    return { status: 'correct', msg: T('Correct step. The substitution works. Keep going!', 'Paso correcto. La sustitución funciona. ¡Sigue así!') };
  }
  function extraRoots(name, v) {
    return { status: 'extra', msg: T('This line is true for the answer, but it also allows ' + name + ' = ' + show(v) + ', which the original equation does not. If you squared or multiplied both sides, that can happen: test every answer at the end. If not, compare this line with the one before it.',
      'Esta línea es verdadera para la respuesta, pero también permite ' + name + ' = ' + show(v) + ', y la ecuación original no. Si elevaste al cuadrado o multiplicaste ambos lados, puede pasar: prueba cada respuesta al final. Si no, compara esta línea con la anterior.') };
  }

  function matchValue(v, list, tol) {
    for (var i = 0; i < list.length; i++) if (E.close(v, list[i], tol || 1e-6)) return i;
    return -1;
  }

  // ----- equation problems -----
  // lines: the student's earlier accepted lines, as text.
  function checkEquation(problem, text, lines) {
    var L, x = problem.varName;
    lines = lines || [];
    if (/^\s*(there is |there's |hay |tiene )?(no|ninguna|sin)\b[a-z\s]*soluci?[oó]n(es)?( real(es)?)?[.\s]*$/i.test(text) || /^\s*no( real)? solutions?[.\s]*$/i.test(text)) {
      return problem.solutions.length
        ? { status: 'wrong', msg: T('This equation does have a real solution. Look at your steps again.', 'Esta ecuación sí tiene solución real. Revisa tus pasos.') }
        : { status: 'done', msg: T('That matches what I found: no real solution. Make sure your steps show why.', 'Coincide con lo que encontré: no hay solución real. Asegúrate de que tus pasos muestren por qué.') };
    }
    try { L = E.parseLine(text); } catch (e) {
      return { status: 'parse', msg: T("I couldn't read that line. Check the parentheses, or use the keys below. Example: log_2(x) = 3", 'No pude leer esa línea. Revisa los paréntesis o usa las teclas de abajo. Ejemplo: log_2(x) = 3') };
    }
    if (L.kind === 'empty') return { status: 'parse', msg: T('Type a line first.', 'Escribe una línea primero.') };
    if (L.kind === 'expression') return { status: 'parse', msg: T('Write it as an equation with an = sign, so it can be checked.', 'Escríbelo como una ecuación con el signo =, para poder comprobarlo.') };

    var sols = problem.solutions, extra = problem.extraneous || [], original = E.parseLine(problem.prompt);
    var parts = L.kind === 'equations' ? L.list : [L];

    // Letters that are not the problem's own: a substitution, or a slip.
    var others = (L.kind === 'answers' ? [L.name] : lettersOf(parts)).filter(function (v) { return !sameLetter(v, x); });
    if (others.length) {
      var def = definition(L, x);
      if (def) return { status: 'correct', msg: T('Good idea. Now rewrite the whole equation using ' + def.name + '.', 'Buena idea. Ahora reescribe toda la ecuación usando ' + def.name + '.') };
      var sub = others.length === 1 ? substitution(problem, lines, others[0]) : null;
      if (sub) return checkSub(problem, L, parts, sub, lines);
      return { status: 'parse', msg: T('This problem uses ' + x + ', and I do not know what ' + others.join(', ') + ' stands for. For a substitution, say it first, like u = e^x.', 'Este problema usa ' + x + ', y no sé qué significa ' + others.join(', ') + '. Para una sustitución, defínela primero, como u = e^x.') };
    }

    if (L.kind === 'answers') {
      var vals = L.values.map(function (v) { return E.evaluate(v, NaN); });
      var bad = vals.filter(function (v) { return !isFinite(v); });
      if (bad.length) {
        var hint = (problem.badValues && problem.badValues[0]) || null;
        return { status: 'wrong', exhibit: 13, msg: hint ? T(hint.en, hint.es) : T('One of those values is not a real number, for example the log of a negative number. Throw it out.', 'Uno de esos valores no es un número real, por ejemplo el logaritmo de un número negativo. Descártalo.') };
      }
      vals.forEach(function (v) { // an answer the search missed still counts if it works in the original
        if (matchValue(v, sols) < 0 && E.satisfies(original, v)) sols = sols.concat([v]);
      });
      var found = sols.map(function () { return false; }), rounded = false, extraHit = [], other = [], nearMiss = false, undef = [];
      vals.forEach(function (v) {
        var i = matchValue(v, sols, 1e-8);
        for (var j = 0; i < 0 && j < sols.length; j++) {
          // accept rounded decimals: 3 places, or 5 digits for very large answers
          var s = sols[j], off = Math.abs(v - s);
          if (!Number.isInteger(s) && (off <= 0.0005 + 1e-12 && off <= 0.005 * Math.abs(s) || off <= 1e-5 * Math.abs(s))) { i = j; rounded = true; }
        }
        if (i >= 0) { found[i] = true; return; }
        if (matchValue(v, extra, 1e-6) >= 0) { extraHit.push(v); return; }
        if (!isFinite(E.evaluate(original.lhs, v) - E.evaluate(original.rhs, v))) { undef.push(v); return; }
        if (sols.some(function (s) { return Math.abs(v - s) <= 0.02 * Math.max(1, Math.abs(s)); })) nearMiss = true;
        other.push(v);
      });
      var all = found.length > 0 && found.every(Boolean), hits = found.filter(Boolean).length;
      if (all && !other.length && !extraHit.length && !undef.length) {
        var exact = rounded && problem.exact;
        return { status: 'done', rounded: rounded, msg: rounded
          ? T('Yes! That rounds correctly.' + (exact ? ' The exact answer is ' + exact + '.' : ''), '¡Sí! Está bien redondeado.' + (exact ? ' La respuesta exacta es ' + exact + '.' : ''))
          : T('Yes! That is the answer. Now read the condition check below.', '¡Sí! Esa es la respuesta. Ahora lee la comprobación de condiciones abajo.') };
      }
      if (all && !other.length && extraHit.length && !undef.length) {
        return { status: 'candidates', exhibit: 13, msg: T('Good algebra! But one of these is an impostor. Plug each one into the original equation: can every log be taken?', '¡Buen álgebra! Pero uno de estos es un impostor. Sustituye cada uno en la ecuación original: ¿se puede sacar cada logaritmo?') };
      }
      if (undef.length || extraHit.length) {
        var u0 = undef.concat(extraHit)[0];
        return { status: 'wrong', exhibit: 13, msg: T(x + ' = ' + show(u0) + ' cannot go into the original equation: it asks for something that does not exist, like the log of a negative number. Throw it out.', x + ' = ' + show(u0) + ' no puede entrar en la ecuación original: pide algo que no existe, como el logaritmo de un número negativo. Descártalo.') };
      }
      if (hits && !other.length) {
        return { status: 'extra', msg: T('That works, but it is not the only solution. Find the others and write them together, like ' + x + ' = 1 or ' + x + ' = 2.', 'Eso funciona, pero no es la única solución. Encuentra las demás y escríbelas juntas, como ' + x + ' = 1 o ' + x + ' = 2.') };
      }
      if (nearMiss) {
        return { status: 'wrong', exhibit: 14, msg: T('So close! The value is off by a little, which usually means something was rounded too early. Keep every digit until the last step.', '¡Muy cerca! El valor está un poco desviado, lo que suele significar que algo se redondeó demasiado pronto. Guarda todos los dígitos hasta el último paso.') };
      }
      if (!sols.length) {
        return { status: 'wrong', msg: T('That value does not make the original equation true. I could not find a real solution, so there may be none.', 'Ese valor no hace verdadera la ecuación original. No pude encontrar una solución real, así que puede que no exista.') };
      }
      return { status: 'wrong', msg: T('That value does not make the original equation true. Try plugging it in, then look back at your steps.', 'Ese valor no hace verdadera la ecuación original. Sustitúyelo y luego revisa tus pasos.') };
    }

    // An equation, or "A = B or C = D"
    if (parts.length === 1 && E.isIdentity(parts[0])) {
      return { status: 'identity', msg: T('That is true for every x, so it does not move you toward the answer. What can you do to the original equation?', 'Eso es verdadero para toda x, así que no te acerca a la respuesta. ¿Qué puedes hacerle a la ecuación original?') };
    }
    var holds = function (s) { return parts.some(function (pt) { return E.satisfies(pt, s); }); };
    var kept = sols.filter(holds);
    if (sols.length && kept.length === sols.length) {
      // Same answers, but does this line let new ones in?
      var allowed = sols.concat(extra), prev = lines.length ? lines[lines.length - 1] : null;
      try { var PL = prev && E.parseLine(prev), pp = PL && (PL.kind === 'equations' ? PL.list : [PL]); if (pp && PL.kind.indexOf('equation') === 0 && lettersOf(pp).every(function (v) { return sameLetter(v, x); })) allowed = allowed.concat(rootsOf(pp)); } catch (e) { /* skip */ }
      var more = rootsOf(parts).filter(function (v) { return matchValue(v, allowed) < 0; });
      if (more.length) return extraRoots(x, more[0]);
    }
    if (sols.length && kept.length === sols.length) return { status: 'correct', msg: T('Correct step. Keep going!', 'Paso correcto. ¡Sigue así!') };

    if (parts.some(function (pt) { return hasLogOfSum(pt.lhs) || hasLogOfSum(pt.rhs); })) {
      return { status: 'wrong', exhibit: 12, msg: T('This line is where it went off track. It looks like the log was split or joined across + or −. The log rules work on products and quotients, not sums.', 'Aquí se desvió. Parece que el logaritmo se separó o se juntó a través de + o −. Las reglas de logaritmos funcionan con productos y cocientes, no con sumas.') };
    }
    if (parts.some(function (pt) { return hasLogOverLog(pt.lhs) || hasLogOverLog(pt.rhs); })) {
      return { status: 'wrong', exhibit: 12, msg: T('Careful: log M − log N is log(M/N), not log M / log N.', 'Cuidado: log M − log N es log(M/N), no log M / log N.') };
    }
    if (kept.length) {
      return { status: 'wrong', msg: T('This line keeps ' + x + ' = ' + show(kept[0]) + ' but loses another solution. Did you divide both sides by something that can be 0?', 'Esta línea conserva ' + x + ' = ' + show(kept[0]) + ' pero pierde otra solución. ¿Dividiste ambos lados entre algo que puede ser 0?') };
    }
    if (!sols.length) return { status: 'unknown', msg: T('I could not find a real solution to this equation, so I cannot check its steps. If you think there is none, type: no solution', 'No pude encontrar una solución real de esta ecuación, así que no puedo comprobar los pasos. Si crees que no hay, escribe: sin solución') };
    return { status: 'wrong', msg: T('This line is not true for the real solution, so something changed along the way. Compare it with your last correct line.', 'Esta línea no es verdadera para la solución real, así que algo cambió en el camino. Compárala con tu última línea correcta.') };
  }

  // ----- story problems: compare numbers -----
  function cleanNumbers(text) {
    return String(text)
      .replace(/(\d),(?=\d{3}\b)/g, '$1')
      .replace(/(\d)\s*°?\s*[FC](?![a-zA-Z])/g, '$1')
      .replace(/[$°]/g, '')
      .replace(/(\d|\s|\))\s*(dollars?|d[oó]lares|years?|yrs?|a[nñ]os?|hours?|hrs?|horas?|minutes?|minutos?|mins?|mg|kg|degrees?|grados?)(?![a-zA-Z])/gi, '$1')
      .replace(/(\d(?:\.\d+)?)\s*%/g, '($1/100)')
      .replace(/≈/g, '=')
      .trim();
  }
  // Two-character names in the formulas become single letters: A0 and T0 -> Q, Ts -> S.
  function shortNames(text) { return text.replace(/[AT]_?\{?0\}?(?![0-9.])/g, 'Q').replace(/T_?\{?s\}?(?![a-z])/g, 'S'); }
  var LETTER_NAMES = { Q: 'A0/T0', S: 'Ts' };

  // A setup or algebra line in a story, such as 6250 = 2500e^(0.045t).
  function checkSetup(problem, L, parts) {
    var known = problem.known || [], names = L.kind === 'answers' ? [L.name] : lettersOf(parts);
    var strange = names.filter(function (v) { return !known.length || !Object.prototype.hasOwnProperty.call(known[0], v); });
    if (strange.length) {
      return { status: 'parse', msg: T('I do not know what ' + strange.join(', ') + ' stands for in this story. Use the letters from the formula in the hint.', 'No sé qué significa ' + strange.join(', ') + ' en esta historia. Usa las letras de la fórmula de la pista.') };
    }
    if (L.kind === 'answers') { // a value read from the story, such as n = 12
      var v = E.evaluate(L.values[0], NaN), nm = L.name;
      if (L.values.length === 1 && known.some(function (k) { return Math.abs(v - k[nm]) <= 1e-3 * Math.abs(k[nm]); })) return { status: 'correct', msg: T('That value is right. Keep going!', 'Ese valor es correcto. ¡Sigue así!') };
      if (nm === 'r' && problem.percent && E.close(v, problem.percent)) return { status: 'wrong', msg: T('Change the percent to a decimal first: ' + problem.percent + '% = ' + known[0].r + '.', 'Primero cambia el porcentaje a decimal: ' + problem.percent + '% = ' + known[0].r + '.') };
      if (known.some(function (k) { return Math.abs(v - k[nm]) <= 0.02 * Math.abs(k[nm]); })) return { status: 'wrong', exhibit: 14, msg: T('Very close. It looks rounded. Keep more digits of ' + (LETTER_NAMES[nm] || nm) + ' until the end.', 'Muy cerca. Parece redondeado. Guarda más dígitos de ' + (LETTER_NAMES[nm] || nm) + ' hasta el final.') };
      return { status: 'wrong', msg: T('That is not the value of ' + (LETTER_NAMES[nm] || nm) + ' in this story. Read the story once more.', 'Ese no es el valor de ' + (LETTER_NAMES[nm] || nm) + ' en esta historia. Lee la historia otra vez.') };
    }
    if (parts.some(E.isIdentity)) return { status: 'identity', msg: T('That is always true, so it does not move you forward. Put in the numbers from the story.', 'Eso siempre es verdadero, así que no te hace avanzar. Pon los números de la historia.') };
    var ok = parts.every(function (pt) { return known.some(function (k) { return E.satisfies(pt, k, 1e-3); }); });
    if (ok) return { status: 'correct', msg: T('Correct step. Keep going!', 'Paso correcto. ¡Sigue así!') };
    if (problem.percent) { // the same line with r left as a percent?
      var asPercent = known.map(function (k) { var c = {}; for (var q in k) c[q] = k[q]; c.r = problem.percent; return c; });
      if (parts.every(function (pt) { return asPercent.some(function (k) { return E.satisfies(pt, k, 1e-3); }); })) return { status: 'wrong', msg: T('Change the percent to a decimal first: ' + problem.percent + '% = ' + known[0].r + '.', 'Primero cambia el porcentaje a decimal: ' + problem.percent + '% = ' + known[0].r + '.') };
    }
    return { status: 'wrong', msg: T('This line does not fit the story. Check which number goes with each letter, and the sign of the exponent.', 'Esta línea no encaja con la historia. Revisa qué número va con cada letra y el signo del exponente.') };
  }
  function checkApp(problem, text) {
    var L;
    try { L = E.parseLine(shortNames(cleanNumbers(text))); } catch (e) {
      return { status: 'parse', msg: T("I couldn't read that. Type a number, or a calculation like 5000(1 + 0.05/12)^(12*8).", 'No pude leer eso. Escribe un número o un cálculo como 5000(1 + 0.05/12)^(12*8).') };
    }
    var expr = null, parts = L.kind === 'equations' ? L.list : [L];
    if (L.kind === 'answers' && L.name === problem.varName) expr = L.values[0];
    else if (L.kind === 'expression') expr = L.expr;
    else if (L.kind !== 'empty') return checkSetup(problem, L, parts);
    if (!expr || E.hasVar(expr)) {
      return { status: 'parse', msg: T('Write it as an equation with an = sign, or put in the numbers to get a value.', 'Escríbelo como una ecuación con el signo =, o pon los números para obtener un valor.') };
    }
    if (L.kind === 'answers' && L.values.length > 1) return { status: 'parse', msg: T('Give one answer.', 'Da una sola respuesta.') };
    var v = E.evaluate(expr, NaN);
    if (!isFinite(v)) return { status: 'wrong', msg: T('That calculation is not a real number. Check for the log of a negative or zero.', 'Ese cálculo no es un número real. Revisa si hay un logaritmo de un negativo o de cero.') };
    var ans = problem.answer, tolR = 0.5 * Math.pow(10, -problem.decimals) + 1e-9;
    if (Math.abs(v - ans) <= tolR) {
      var scale = Math.pow(10, problem.decimals), exact = Math.abs(v * scale - Math.round(v * scale)) > 1e-6;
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

  function check(problem, text, lines) {
    return problem.kind === 'app' ? checkApp(problem, text) : checkEquation(problem, text, lines);
  }

  var api = { check: check, checkEquation: checkEquation, checkApp: checkApp, cleanNumbers: cleanNumbers };
  root.ODM = root.ODM || {};
  root.ODM.checker = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
