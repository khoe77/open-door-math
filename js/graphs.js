/* Open Door Math: graphs and pictures.
 * Everything is drawn here as SVG, so it works offline and nothing is loaded from other sites.
 * Before a problem is finished the pictures ask a question; afterwards they show the answer.
 */
(function (root) {
  'use strict';
  var E = root.ODM.engine;
  var W = 400, H = 270, L = 56, R = 14, TP = 16, B = 34; // drawing size and margins
  var models = {}, count = 0;

  function T(en, es) { return { en: en, es: es }; }
  function num(v) {
    if (Math.abs(v) < 1e-12) return '0';
    var a = Math.abs(v), s;
    if (a >= 1e6 || a < 1e-3) { s = v.toExponential(1).split('e'); return s[0].replace('-', '\u2212') + '\u00d710^' + (+s[1]); }
    s = String(+v.toPrecision(a >= 1000 ? 6 : 4));
    return s.replace('-', '\u2212').replace(/\B(?=(\d{3})+(?!\d)(?!.*\.\d))/g, a >= 10000 ? ',' : '');
  }
  function plain(v) { // powers as <tspan> are fussy; small superscript digits are enough here
    return num(v).replace(/\^(-?\d+)/, function (_, d) { return d.replace(/./g, function (c) { return c === '-' ? '\u207b' : '\u2070\u00b9\u00b2\u00b3\u2074\u2075\u2076\u2077\u2078\u2079'[+c]; }); });
  }
  function nice(span, n) { var p = Math.pow(10, Math.floor(Math.log10(span / n))), q = span / n / p; return (q <= 1 ? 1 : q <= 2 ? 2 : q <= 5 ? 5 : 10) * p; }
  function ticks(a, b, n) { var s = nice(b - a, n), out = []; for (var i = Math.ceil(a / s - 1e-9); i * s <= b + s * 1e-9; i++) out.push(i * s); return out; }

  function frame(x0, x1, y0, y1) {
    var f = { x0: x0, x1: x1, y0: y0, y1: y1, X: function (x) { return L + (x - x0) / (x1 - x0) * (W - L - R); }, Y: function (y) { return H - B - (y - y0) / (y1 - y0) * (H - TP - B); } };
    return f;
  }
  function r1(v) { return Math.round(v * 10) / 10; }
  function curve(f, fn, cls) {
    var d = '', pen = false, N = 320, pad = (f.y1 - f.y0) * 4;
    for (var i = 0; i <= N; i++) {
      var x = f.x0 + (f.x1 - f.x0) * i / N, y = fn(x);
      if (y == null || !isFinite(y)) { pen = false; continue; }
      y = Math.max(f.y0 - pad, Math.min(f.y1 + pad, y));
      d += (pen ? 'L' : 'M') + r1(f.X(x)) + ' ' + r1(f.Y(y)); pen = true;
    }
    return '<path class="g-line ' + cls + '" d="' + d + '"/>';
  }
  function axes(f, o) {
    var s = '', xt = o.xt || ticks(f.x0, f.x1, 6), yt = o.yt || ticks(f.y0, f.y1, 5);
    yt.forEach(function (y) { s += '<line class="g-grid" x1="' + L + '" x2="' + (W - R) + '" y1="' + r1(f.Y(y)) + '" y2="' + r1(f.Y(y)) + '"/><text class="g-tick" x="' + (L - 6) + '" y="' + r1(f.Y(y) + 4) + '" text-anchor="end">' + (o.yf || plain)(y) + '</text>'; });
    xt.forEach(function (x) { s += '<text class="g-tick" x="' + r1(f.X(x)) + '" y="' + (H - B + 16) + '" text-anchor="middle">' + (o.xf || plain)(x) + '</text>'; });
    if (f.y0 <= 0 && f.y1 >= 0) s += '<line class="g-axis" x1="' + L + '" x2="' + (W - R) + '" y1="' + r1(f.Y(0)) + '" y2="' + r1(f.Y(0)) + '"/>';
    if (f.x0 <= 0 && f.x1 >= 0) s += '<line class="g-axis" y1="' + TP + '" y2="' + (H - B) + '" x1="' + r1(f.X(0)) + '" x2="' + r1(f.X(0)) + '"/>';
    s += '<text class="g-name" x="' + (W - R) + '" y="' + (H - 3) + '" text-anchor="end">' + (o.xn || 'x') + '</text>';
    return s;
  }
  function dot(f, x, y, cls, label, dx, dy, anchor) {
    var px = r1(f.X(x)), py = r1(f.Y(y));
    return '<circle class="g-dot ' + cls + '" cx="' + px + '" cy="' + py + '" r="5.5"/>' + (label ? tag(px + (dx == null ? 9 : dx), py + (dy == null ? -9 : dy), label, anchor) : '');
  }
  function tag(x, y, s, anchor) { // keep labels inside the picture
    var w = s.length * 7.2; anchor = anchor || 'start';
    if (anchor === 'start' && x + w > W - 4) { anchor = 'end'; x -= 18; }
    if (anchor === 'end' && x - w < 4) { anchor = 'start'; x += 18; }
    return '<text class="g-tag" x="' + r1(x) + '" y="' + r1(Math.max(14, Math.min(H - B - 4, y))) + '" text-anchor="' + anchor + '">' + s + '</text>';
  }

  // o: { svg, alt, legend: [[class, text|{en,es}, isMath]], caption, model }
  function figure(o, h) {
    var id = 'g' + (++count), m = o.model;
    var s = '<figure class="graph" id="' + id + '"><svg viewBox="' + (o.box || '0 0 ' + W + ' ' + H) + '" role="img" aria-label="' + h.attr(h.L(o.alt)) + '"' + (m ? ' data-drag="' + id + '"' : '') + '>' +
      '<defs><clipPath id="' + id + 'c"><rect x="' + L + '" y="' + TP + '" width="' + (W - L - R) + '" height="' + (H - TP - B) + '"/></clipPath>' +
      '<pattern id="' + id + 'h" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line class="g-hatch" x1="0" y1="0" x2="0" y2="7"/></pattern></defs>' +
      o.svg.replace(/CLIP/g, 'url(#' + id + 'c)').replace(/HATCH/g, 'url(#' + id + 'h)') + (m ? '<g class="g-probe" clip-path="url(#' + id + 'c)"></g>' : '') + '</svg>';
    if (o.legend) s += '<ul class="g-legend">' + o.legend.map(function (l) {
      var key = l[0] === 'shade' ? '<rect class="g-shadebox" x="1" y="1" width="24" height="10"/>' : '<line class="g-line ' + l[0] + '" x1="1" x2="25" y1="6" y2="6"/>';
      return '<li><svg class="g-key" viewBox="0 0 26 12" aria-hidden="true">' + key + '</svg><span>' + (l[2] ? h.math(l[1]) : (h.prose ? h.prose(h.L(l[1])) : h.esc(h.L(l[1])))) + '</span></li>';
    }).join('') + '</ul>';
    if (m) {
      models[id] = m;
      s += '<label class="g-slide"><span>' + h.esc(h.L(T('Slide ' + m.v + ', or drag on the graph', 'Mueve ' + m.v + ', o arrastra sobre la gráfica'))) + '</span>' +
        '<input type="range" data-graph="' + id + '" min="' + m.min + '" max="' + m.max + '" step="' + m.step + '" value="' + m.start + '"></label><p class="g-read" id="' + id + 'r"></p>';
    }
    return s + (o.caption ? '<figcaption>' + h.both(o.caption) + '</figcaption>' : '') + '</figure>';
  }

  // Move the probe line of one graph to the slider's value.
  function probe(input, h) {
    var id = input.dataset.graph, m = models[id], fig = document.getElementById(id);
    if (!m || !fig) return;
    var x = +input.value; if (Math.abs(x) < m.step / 1e3) x = 0;
    var s = '<line class="g-cross" x1="' + r1(m.f.X(x)) + '" x2="' + r1(m.f.X(x)) + '" y1="' + TP + '" y2="' + (H - B) + '"/>';
    m.series.forEach(function (q) { var y = q.f(x); if (y != null && isFinite(y)) s += '<circle class="g-dot ' + q.c + '" cx="' + r1(m.f.X(x)) + '" cy="' + r1(m.f.Y(y)) + '" r="4.5"/>'; });
    fig.querySelector('.g-probe').innerHTML = s;
    var t = m.read(x);
    document.getElementById(id + 'r').innerHTML = h.both(t);
    input.setAttribute('aria-valuetext', h.L(t).split('\u0001').join(' / '));
  }
  function wire(scope, h) {
    Array.prototype.forEach.call(scope.querySelectorAll('input[data-graph]'), function (i) { probe(i, h); });
  }
  function dragTo(svg, clientX) { // returns the slider that was moved
    var input = document.querySelector('input[data-graph="' + svg.dataset.drag + '"]'), m = models[svg.dataset.drag];
    if (!input || !m) return null;
    var b = svg.getBoundingClientRect(), px = (clientX - b.left) / b.width * W;
    input.value = m.f.x0 + (px - L) / (W - L - R) * (m.f.x1 - m.f.x0);
    return input;
  }
  function slider(f, v) {
    var step = nice(f.x1 - f.x0, 200), min = Math.ceil(f.x0 / step - 1e-9) * step, max = Math.floor(f.x1 / step + 1e-9) * step, dp = Math.max(0, -Math.floor(Math.log10(step)));
    var start = f.x0 + (f.x1 - f.x0) * 0.93;
    return { v: v, f: f, step: +step.toFixed(Math.min(20, dp)), min: +min.toFixed(Math.min(20, dp)), max: +max.toFixed(Math.min(20, dp)), start: +(Math.round(start / step) * step).toFixed(Math.min(20, dp)) };
  }

  // ---------- both sides of an equation ----------
  function logArgs(n, out) { if (!n) return out; if (n.k === 'fn' && (n.f === 'ln' || n.f === 'log')) out.push(n.a); logArgs(n.a, out); logArgs(n.b, out); return out; }
  function equation(p, done, h) {
    var eq; try { eq = E.parseLine(p.prompt); } catch (e) { return ''; }
    if (eq.kind !== 'equation') return '';
    var v = p.varName || 'x', near = function (a) { return a.slice().sort(function (x, y) { return Math.abs(x) - Math.abs(y); }).slice(0, 5); };
    var sols = near(p.solutions), extra = near(p.extraneous || []);
    var edges = []; logArgs(eq.rhs, logArgs(eq.lhs, [])).forEach(function (a) { if (E.hasVar(a)) edges = edges.concat(E.solve({ lhs: a, rhs: { k: 'num', v: 0 } })); });
    edges = near(edges);
    var size = function (n, x) { var r = E.sEval(n, x); return r && r.s > 0 ? r.l : null; };
    var useGap = sols.length > 0 && sols.every(function (s) { var a = size(eq.lhs, s), b = size(eq.rhs, s); return a != null && b != null && (a > 13 || a < -7); });
    if (p.useGap || (p.type === 't2' && p.par && p.par.two)) useGap = true;
    var pts = sols.concat(extra, edges);
    if (!pts.length) pts = [-4, 4];
    if (pts.every(function (x) { return Math.abs(x) <= 12; })) pts.push(0);
    var lo = Math.min.apply(null, pts), hi = Math.max.apply(null, pts), span = hi - lo, pad = span > 0 ? span * 0.45 : Math.max(2, Math.abs(lo) * 0.5);
    var fL, fR, y0, y1, ys;
    if (useGap) {
      fL = function (x) { var a = size(eq.lhs, x), b = size(eq.rhs, x); return a == null || b == null ? null : a - b; };
      fR = function () { return 0; };
      var ends = [fL(lo - pad), fL(hi + pad), 0].filter(function (y) { return y != null; });
      y0 = Math.min.apply(null, ends); y1 = Math.max.apply(null, ends); var g = (y1 - y0) * 0.12 || 1; y0 -= g; y1 += g;
    } else {
      fL = function (x) { return E.evaluate(eq.lhs, x); }; fR = function (x) { return E.evaluate(eq.rhs, x); };
      ys = sols.map(fL).filter(isFinite);
      if (!ys.length) { ys = []; for (var i = 0; i <= 40; i++) { var q = lo - pad + (hi - lo + 2 * pad) * i / 40; [fL(q), fR(q)].forEach(function (y) { if (isFinite(y) && Math.abs(y) < 12) ys.push(y); }); } if (!ys.length) ys = [1]; }
      if (sols.length > 1 || (ys.length && ys.every(function (y) { return Math.abs(y) < 1e-9; }))) { // show the shape between the crossings
        var sp = pts.slice().sort(function (a, b) { return a - b; }); for (i = 1; i < sp.length; i++) { var mv = fL((sp[i] + sp[i - 1]) / 2); if (isFinite(mv)) ys.push(mv); }
      }
      var top = Math.max.apply(null, ys.concat(0)), low = Math.min.apply(null, ys.concat(0)), ht = top - low || 1;
      y0 = low - ht * 0.35; y1 = top + ht * 0.8;
    }
    var f = frame(lo - pad, hi + pad, y0, y1), s = '', shaded = false;
    // where at least one side does not exist
    var run = null, N = 600, bad = function (x) { return !isFinite(E.evaluate(eq.lhs, x)) && E.sEval(eq.lhs, x) === null || !isFinite(E.evaluate(eq.rhs, x)) && E.sEval(eq.rhs, x) === null; };
    var snap = function (x) { var near1 = edges.filter(function (e) { return Math.abs(e - x) <= (f.x1 - f.x0) / N * 1.5; })[0]; return near1 == null ? x : near1; };
    for (i = 0; i <= N + 1; i++) {
      var x = f.x0 + (f.x1 - f.x0) * i / N, b = i <= N && bad(x);
      if (b && run == null) run = i === 0 ? f.x0 : snap(x);
      if (!b && run != null) { var to = i > N ? f.x1 : snap(x); if ((to - run) / (f.x1 - f.x0) > 0.01) { shaded = true; s += '<rect class="g-shade" x="' + r1(f.X(run)) + '" y="' + TP + '" width="' + r1(f.X(to) - f.X(run)) + '" height="' + (H - TP - B) + '"/><rect fill="HATCH" x="' + r1(f.X(run)) + '" y="' + TP + '" width="' + r1(f.X(to) - f.X(run)) + '" height="' + (H - TP - B) + '"/>'; } run = null; }
    }
    s += axes(f, { xn: v }) + '<g clip-path="CLIP">' + curve(f, fR, 'c2') + curve(f, fL, 'c1') + '</g>';
    var cap;
    if (done) {
      sols.forEach(function (x) { s += dot(f, x, useGap ? 0 : fL(x), 'ans', v + ' = ' + plain(+x.toPrecision(4))); });
      extra.forEach(function (x) { s += '<line class="g-imp" x1="' + r1(f.X(x)) + '" x2="' + r1(f.X(x)) + '" y1="' + TP + '" y2="' + (H - B) + '"/>' + tag(f.X(x) + 5, TP + 14, v + ' = ' + plain(+x.toPrecision(4)) + ' \u2717'); });
      cap = extra.length ? T('The curves meet once, inside the allowed region. The impostor ' + v + ' = ' + plain(extra[0]) + ' lands in the shaded region, where a log does not exist, so there is no curve there to meet.', 'Las curvas se cruzan una vez, dentro de la región permitida. El impostor ' + v + ' = ' + plain(extra[0]) + ' cae en la región sombreada, donde un logaritmo no existe, así que ahí no hay curva que cruzar.')
        : sols.length ? T('The marked point is the solution: the value of ' + v + ' where both sides are equal.', 'El punto marcado es la solución: el valor de ' + v + ' donde ambos lados son iguales.')
          : T('The curves do not meet in this window.', 'Las curvas no se cruzan en esta ventana.');
      if (sols.length > 1 && !extra.length) cap = T('Each marked point is a solution: both sides are equal there.', 'Cada punto marcado es una solución: ahí ambos lados son iguales.');
    } else cap = T('Where do the two sides meet? Estimate it here, then use algebra to find it exactly.', '¿Dónde se cruzan los dos lados? Estímalo aquí y luego usa álgebra para hallarlo exactamente.');
    if (useGap) cap = T('These numbers are too big or too small to draw side by side, so this line shows ln(left side) \u2212 ln(right side). The two sides are equal where it crosses 0. ' + cap.en.replace(/^Where do the two sides meet\? /, ''), 'Estos números son muy grandes o muy pequeños para dibujarlos juntos, así que esta línea muestra ln(lado izquierdo) \u2212 ln(lado derecho). Los dos lados son iguales donde cruza el 0. ' + cap.es.replace(/^¿Dónde se cruzan los dos lados\? /, ''));
    var m = slider(f, v); m.series = [{ f: fR, c: 'c2' }, { f: fL, c: 'c1' }];
    m.read = function (x) {
      var a = fL(x), c = fR(x), xs = v + ' = ' + plain(+x.toPrecision(6));
      if (bad(x)) return T(xs + ': a log does not exist here.', xs + ': aquí un logaritmo no existe.');
      if (useGap) return T(xs + ': ln(left) \u2212 ln(right) = ' + plain(+a.toPrecision(3)), xs + ': ln(izquierdo) \u2212 ln(derecho) = ' + plain(+a.toPrecision(3)));
      var same = E.close(a, c, 1e-6);
      return T(xs + ': left side = ' + plain(a) + ', right side = ' + plain(c) + (same ? '. Equal!' : ''), xs + ': lado izquierdo = ' + plain(a) + ', lado derecho = ' + plain(c) + (same ? '. ¡Iguales!' : ''));
    };
    var sides = p.prompt.split('='), legend = useGap ? [['c1', T('ln(left side) \u2212 ln(right side)', 'ln(lado izquierdo) \u2212 ln(lado derecho)')]] : [['c1', sides[0], true], ['c2', sides[1], true]];
    if (shaded) legend.push(['shade', T('Not allowed: a log does not exist here', 'No permitido: aquí un logaritmo no existe')]);
    return figure({ svg: s, legend: legend, caption: cap, model: m, alt: T('Graph of the left side and the right side of the equation.' + (done ? ' They are equal at ' + (sols.length ? sols.map(function (x) { return v + ' = ' + plain(+x.toPrecision(4)); }).join(', ') : 'no point shown') + '.' : ' Use the slider to compare them.'), 'Gráfica del lado izquierdo y del lado derecho de la ecuación.' + (done ? ' Son iguales en ' + (sols.length ? sols.map(function (x) { return v + ' = ' + plain(+x.toPrecision(4)); }).join(', ') : 'ningún punto mostrado') + '.' : ' Usa el control para compararlos.')) }, h);
  }

  // ---------- e^x never reaches a negative number ----------
  function expLevels(a, b, h) {
    var hi = Math.max(a * 1.6, 4), lo = Math.min(b * 1.7, -hi * 0.2), f = frame(-3, Math.log(hi) + 0.3, lo, hi), ex = function (x) { return Math.exp(x); };
    var s = axes(f, {}) + '<g clip-path="CLIP">' + curve(f, function () { return a; }, 'c2') + curve(f, function () { return b; }, 'c3') + curve(f, ex, 'c1') + '</g>' +
      dot(f, Math.log(a), a, 'ans', 'x = ln ' + a, -9, -9, 'end');
    return figure({ svg: s, legend: [['c1', 'e^x', true], ['c2', T('height ' + a + ': reached once', 'altura ' + a + ': se alcanza una vez')], ['c3', T('height ' + plain(b) + ': never reached', 'altura ' + plain(b) + ': nunca se alcanza')]],
      caption: T('The curve e^x gets close to 0 on the left but never touches it. It is always above 0, so it can never equal ' + plain(b) + '.', 'La curva e^x se acerca a 0 a la izquierda, pero nunca lo toca. Siempre está por encima de 0, así que nunca puede ser igual a ' + plain(b) + '.'),
      alt: T('Graph of e to the x. It crosses height ' + a + ' once and never reaches height ' + plain(b) + '.', 'Gráfica de e a la x. Cruza la altura ' + a + ' una vez y nunca llega a la altura ' + plain(b) + '.') }, h);
  }

  // ---------- story pictures ----------
  function money(v) { return '$' + root.ODM.problems.money(v).replace(/\.00$/, ''); }
  function growth(P, r, t, done, h) { // simple, yearly and monthly interest
    var simple = function (x) { return P * (1 + r * x); }, year = function (x) { return P * Math.pow(1 + r, x); }, month = function (x) { return P * Math.pow(1 + r / 12, 12 * x); };
    var end = month(t), pad = (end - P) * 0.12, f = frame(0, t * 1.04, P - pad, end + pad * 1.6);
    var s = axes(f, { xn: 't', yt: done ? null : [P], yf: money, xt: ticks(0, t, 6) }) + '<g clip-path="CLIP">' + curve(f, simple, 'c2') + (done ? curve(f, year, 'c3') : '') + curve(f, month, 'c1') + '</g>';
    s += done ? dot(f, t, end, 'ans', money(end), -10, -8, 'end') : dot(f, t, end, 'ans', '?', -10, -6, 'end');
    var o = { svg: s, legend: [['c1', T('monthly compounding', 'compuesto mensual')]].concat(done ? [['c3', T('yearly compounding', 'compuesto anual')]] : [], [['c2', T('simple interest', 'interés simple')]]),
      alt: T('Money growing over ' + t + ' years. Monthly compounding bends above the straight line of simple interest.', 'Dinero que crece durante ' + t + ' años. El interés compuesto mensual se curva por encima de la línea recta del interés simple.'),
      caption: done ? T('After ' + t + ' years: monthly ' + money(end) + ', yearly ' + money(year(t)) + ', simple ' + money(simple(t)) + '. Compounding pulls ahead because interest earns interest. The money scale does not start at $0.', 'Después de ' + t + ' años: mensual ' + money(end) + ', anual ' + money(year(t)) + ', simple ' + money(simple(t)) + '. El compuesto se adelanta porque el interés gana interés. La escala de dinero no empieza en $0.')
        : T('Start at ' + money(P) + '. The curve bends upward because interest earns interest. How high is the "?" after ' + t + ' years?', 'Empieza en ' + money(P) + '. La curva sube cada vez más porque el interés gana interés. ¿Qué tan alto está el "?" después de ' + t + ' años?') };
    if (done) { o.model = slider(f, 't'); o.model.min = 0; o.model.max = t; o.model.start = t / 2; o.model.series = [{ f: simple, c: 'c2' }, { f: year, c: 'c3' }, { f: month, c: 'c1' }];
      o.model.read = function (x) { return T('t = ' + plain(+x.toPrecision(4)) + ' years: monthly ' + money(month(x)) + ', yearly ' + money(year(x)) + ', simple ' + money(simple(x)), 't = ' + plain(+x.toPrecision(4)) + ' años: mensual ' + money(month(x)) + ', anual ' + money(year(x)) + ', simple ' + money(simple(x))); }; }
    return figure(o, h);
  }
  function goal(k, done, h) { // continuous growth up to a goal
    var fn = function (x) { return k.P * Math.exp(k.r * x); }, end = k.t * 1.3, dbl = Math.log(2) / k.r, f = frame(0, end, 0, fn(end) * 1.05);
    var s = axes(f, { xn: 't', yf: money, yt: [0, k.P, k.A], xt: done ? null : [0] }) + '<g clip-path="CLIP">' + curve(f, function () { return k.A; }, 'c2') + curve(f, fn, 'c1') + '</g>' + dot(f, k.t, k.A, 'ans', done ? 't = ' + k.t.toFixed(2) : 't = ?', -10, -9, 'end');
    if (done && dbl < end && Math.abs(dbl - k.t) > 0.5) s += dot(f, dbl, 2 * k.P, 'c1', '\u00d72', 9, 14);
    return figure({ svg: s, legend: [['c1', T('money in the account', 'dinero en la cuenta')], ['c2', T('the goal, ' + money(k.A), 'la meta, ' + money(k.A))]],
      alt: T('Money growing from ' + money(k.P) + ' until it reaches the goal of ' + money(k.A) + (done ? ' at t = ' + k.t.toFixed(2) + ' years.' : '.'), 'Dinero que crece desde ' + money(k.P) + ' hasta llegar a la meta de ' + money(k.A) + (done ? ' en t = ' + k.t.toFixed(2) + ' años.' : '.')),
      caption: done ? T('The curve reaches the goal at t = ' + k.t.toFixed(2) + ' years. At this rate, money doubles every ' + dbl.toFixed(1) + ' years' + (dbl < end && Math.abs(dbl - k.t) > 0.5 ? ' (the \u00d72 point)' : '') + '.', 'La curva llega a la meta en t = ' + k.t.toFixed(2) + ' años. A esta tasa, el dinero se duplica cada ' + dbl.toFixed(1) + ' años' + (dbl < end && Math.abs(dbl - k.t) > 0.5 ? ' (el punto \u00d72)' : '') + '.')
        : T('You know the height (the goal). You are looking for the time below it, so the unknown is in the exponent.', 'Ya conoces la altura (la meta). Buscas el tiempo que le corresponde, así que la incógnita está en el exponente.') }, h);
  }
  function halves(k, done, h) { // half-life bars
    var n = Math.min(6, Math.ceil(k.t / k.h) + 1), D = k.Q, fn = function (x) { return D * Math.pow(0.5, x / k.h); }, f = frame(-k.h * 0.5, k.h * (n + 0.5), 0, D * 1.12), xs = [], s = '', top = '', w = (f.X(k.h) - f.X(0)) * 0.5;
    for (var i = 0; i <= n; i++) xs.push(i * k.h);
    s = axes(f, { xn: 't (h)', xt: xs, yt: [0, D / 2, D] });
    s = s.replace(/<line class="g-axis" y1[^>]*>/, '');
    xs.forEach(function (x, j) { var y = f.Y(fn(x)); s += '<path class="g-bar" d="M' + r1(f.X(x) - w / 2) + ' ' + (H - B) + 'V' + r1(y + 3) + 'q0 -3 3 -3h' + r1(w - 6) + 'q3 0 3 3V' + (H - B) + 'z"/>'; if (j < 5) top += '<text class="g-tick halo" text-anchor="middle" x="' + r1(f.X(x)) + '" y="' + r1(y - 6) + '">' + plain(fn(x)) + '</text>'; });
    s += '<g clip-path="CLIP">' + curve(f, function (x) { return x < 0 ? null : fn(x); }, 'c2') + '</g><line class="g-imp" x1="' + r1(f.X(k.t)) + '" x2="' + r1(f.X(k.t)) + '" y1="' + TP + '" y2="' + (H - B) + '"/>' + top + dot(f, k.t, fn(k.t), 'ans') + tag(f.X(k.t) + 5, TP + 30, 't = ' + k.t + (done ? ': ' + fn(k.t).toFixed(2) + ' mg' : ': ?'));
    return figure({ svg: s, alt: T('Bars that are cut in half every ' + k.h + ' hours, starting at ' + D + ' milligrams. A line marks ' + k.t + ' hours.', 'Barras que se reducen a la mitad cada ' + k.h + ' horas, empezando en ' + D + ' miligramos. Una línea marca ' + k.t + ' horas.'),
      caption: T('Each bar is half of the one before it. The line at ' + k.t + ' hours falls between two bars, so the exponent is not a whole number.', 'Cada barra es la mitad de la anterior. La línea en ' + k.t + ' horas cae entre dos barras, así que el exponente no es un número entero.') }, h);
  }
  function cooling(k, k1, done, h) {
    var fn = function (x) { return k.S + (k.Q - k.S) * Math.exp(-k.k * x); }, f = frame(0, k.t * 1.5, k.S - 18, k.Q + 12), deg = function (y) { return Math.round(y) + '\u00b0'; };
    var s = axes(f, { xn: 't (min)', yt: [k.S, k.Q], yf: deg, xt: [0, k1.t, k.t] }) + '<g clip-path="CLIP">' + curve(f, function () { return k.S; }, 'c2') + curve(f, fn, 'c1') + '</g>' + dot(f, k1.t, k1.T, 'c1', deg(k1.T)) + dot(f, k.t, fn(k.t), 'ans', done ? deg(fn(k.t)) : '?');
    var o = { svg: s, legend: [['c1', T('the coffee', 'el café')], ['c2', T('the room', 'el salón')]], alt: T('Coffee temperature falling quickly at first, then slowly, toward the room temperature of ' + k.S + ' degrees.', 'Temperatura del café que baja rápido al principio y luego despacio, hacia la temperatura del salón, ' + k.S + ' grados.'),
      caption: T('The curve flattens toward the room, ' + k.S + '°F, not toward 0. That is why the model starts with ' + k.S + ' +.', 'La curva se aplana hacia la temperatura del salón, ' + k.S + '°F, no hacia 0. Por eso el modelo empieza con ' + k.S + ' +.') };
    if (done) { o.model = slider(f, 't'); o.model.series = [{ f: fn, c: 'c1' }]; o.model.read = function (x) { return T('After ' + plain(+x.toPrecision(3)) + ' minutes: ' + fn(x).toFixed(1) + '°F', 'Después de ' + plain(+x.toPrecision(3)) + ' minutos: ' + fn(x).toFixed(1) + '°F'); }; }
    return figure(o, h);
  }

  // One problem's picture. done = the student has finished it.
  function forProblem(p, done, h) {
    if (p.kind !== 'app') return equation(p, done, h) + (done && p.type === 't3' && p.subRoots ? expLevels(p.subRoots[0], p.subRoots[1], h) : '');
    var k = p.known && p.known[0]; if (!k) return '';
    if (p.type === 'a1') return growth(k.P, k.r, k.t, done, h);
    if (p.type === 'a2') return goal(k, done, h);
    if (p.type === 'a3') return halves(k, done, h);
    return cooling(k, p.known[1], done, h);
  }

  // ---------- pictures for the Mistake Museum and the refreshers ----------
  function fixed(id, h) {
    var f, s, P = root.ODM.problems;
    if (id === '13') return equation(P.make('t6', { q: [3, 2, 9, -1] }), true, h);
    if (id === '12') {
      var one = function (x) { return x > -10 ? Math.log10(x + 10) : null; }, two = function (x) { return x > 0 ? Math.log10(x) + 1 : null; };
      f = frame(0, 30, 0, 3); s = axes(f, { xn: 'a' }) + '<g clip-path="CLIP">' + curve(f, two, 'c2') + curve(f, one, 'c1') + '</g>';
      var m = slider(f, 'a'); m.start = 10; m.min = 1; m.series = [{ f: two, c: 'c2' }, { f: one, c: 'c1' }];
      m.read = function (x) { return T('a = ' + plain(x) + ': log(a + 10) = ' + one(x).toFixed(3) + ', log a + log 10 = ' + two(x).toFixed(3), 'a = ' + plain(x) + ': log(a + 10) = ' + one(x).toFixed(3) + ', log a + log 10 = ' + two(x).toFixed(3)); };
      return figure({ svg: s, model: m, legend: [['c1', 'log(a + 10)', true], ['c2', 'log(a) + log(10)', true]], alt: T('Two different curves: log of a plus 10, and log a plus log 10.', 'Dos curvas diferentes: logaritmo de a más 10, y logaritmo de a más logaritmo de 10.'),
        caption: T('If the rule were true, these would be one curve. They touch at a single point, near a = 1.11, and differ everywhere else.', 'Si la regla fuera cierta, serían una sola curva. Se tocan en un solo punto, cerca de a = 1.11, y son diferentes en todos los demás.') }, h);
    }
    if (id === '14') {
      f = frame(17.8, 18.5, 0, 2); s = '<line class="g-axis" x1="' + L + '" x2="' + (W - R) + '" y1="150" y2="150"/>';
      ticks(17.8, 18.5, 7).forEach(function (x) { s += '<line class="g-axis" x1="' + r1(f.X(x)) + '" x2="' + r1(f.X(x)) + '" y1="145" y2="155"/><text class="g-tick" text-anchor="middle" x="' + r1(f.X(x)) + '" y="172">' + x.toFixed(1) + '</text>'; });
      var a = r1(f.X(18)), b = r1(f.X(Math.log(2.5) / 0.05));
      s += '<circle class="g-dot c2" cx="' + a + '" cy="150" r="6"/><circle class="g-dot c1" cx="' + b + '" cy="150" r="6"/><text class="g-tag" text-anchor="middle" x="' + a + '" y="126">18.00</text><text class="g-tag" text-anchor="middle" x="' + b + '" y="126">18.33</text><path class="g-cross" d="M' + a + ' 192V198H' + b + 'V192"/><text class="g-tick" text-anchor="middle" x="' + (a + b) / 2 + '" y="215">0.33</text>';
      return figure({ svg: s, box: '0 100 400 125', legend: [['c2', T('rounded too early', 'redondeado demasiado pronto')], ['c1', T('rounded once, at the end', 'redondeado una vez, al final')]], alt: T('Number line in years: rounding too early gives 18.00, rounding at the end gives 18.33.', 'Recta numérica en años: redondear demasiado pronto da 18.00 y redondear al final da 18.33.'), caption: T('A gap of 0.33 years is about four months.', 'Una diferencia de 0.33 años son unos cuatro meses.') }, h);
    }
    if (id === '15') return growth(5000, 0.06, 10, true, h);
    if (id === 'substitution') return expLevels(8, -3, h);
    if (id === 'quadratic') return equation({ prompt: 'x^2 - 8x - 9 = 0', solutions: [-1, 9], extraneous: [], varName: 'x' }, false, h);
    if (id === 'logs') { // 2^x and log_2(x) undo each other
      var up = function (x) { return Math.pow(2, x); }, lg2 = function (x) { return x > 0 ? Math.log(x) / Math.LN2 : null; };
      f = frame(-3, 8.5, -3.5, 8.5);
      s = '<rect class="g-shade" x="' + L + '" y="' + TP + '" width="' + r1(f.X(0) - L) + '" height="' + (H - TP - B) + '"/>' + axes(f, {}) + '<g clip-path="CLIP">' + curve(f, function (x) { return x; }, 'c3') + curve(f, up, 'c1') + curve(f, lg2, 'c2') + '</g>' +
        dot(f, 3, 8, 'c1', '(3, 8)', 9, 4) + dot(f, 8, 3, 'c2', '(8, 3)', -9, 18, 'end');
      var lm = slider(f, 'x'); lm.min = 0.25; lm.start = 5.5; /* starts between the two labels, so the line covers neither */ lm.series = [{ f: up, c: 'c1' }, { f: lg2, c: 'c2' }];
      lm.read = function (x) { return x <= 0 ? T('x = ' + plain(x) + ': log_2(x) does not exist here.', 'x = ' + plain(x) + ': log_2(x) no existe aquí.') : T('x = ' + plain(+x.toPrecision(3)) + ': 2^x = ' + plain(+up(x).toPrecision(4)) + ', and log_2(x) = ' + plain(+lg2(x).toPrecision(4)) + '.', 'x = ' + plain(+x.toPrecision(3)) + ': 2^x = ' + plain(+up(x).toPrecision(4)) + ', y log_2(x) = ' + plain(+lg2(x).toPrecision(4)) + '.'); };
      return figure({ svg: s, model: lm, legend: [['c1', '2^x', true], ['c2', 'log_2(x)', true], ['c3', 'y = x', true], ['shade', T('log_2(x) does not exist here', 'log_2(x) no existe aquí')]],
        caption: T('log_2 undoes 2^x: 2^3 = 8 and log_2(8) = 3. The two curves are mirror images across the line y = x. The log curve exists only to the right of 0.', 'log_2 deshace 2^x: 2^3 = 8 y log_2(8) = 3. Las dos curvas son reflejos una de la otra respecto a la recta y = x. La curva del logaritmo solo existe a la derecha del 0.'),
        alt: T('Graph of 2 to the x and log base 2 of x, mirror images across the line y equals x. The point 3, 8 on one matches the point 8, 3 on the other.', 'Gráfica de 2 a la x y del logaritmo en base 2 de x, reflejos respecto a la recta y igual a x. El punto 3, 8 de una corresponde al punto 8, 3 de la otra.') }, h);
    }
    if (id === 'domain') return equation({ prompt: 'log(x - 3) = 1', solutions: [13], extraneous: [], varName: 'x' }, false, h);
    return '';
  }

  root.ODM.graphs = { forProblem: forProblem, fixed: fixed, wire: wire, probe: probe, dragTo: dragTo, reset: function () { models = {}; } };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.ODM.graphs;
})(typeof window !== 'undefined' ? window : globalThis);
