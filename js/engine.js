/* Open Door Math: math engine.
 * Reads typed math (e.g. "log_2(x) - log_2(x-1) = 3", "e^(2x) - 5e^x = 24"),
 * evaluates it, prints it nicely, reads it aloud in words, and checks lines.
 * No libraries, no network: everything runs in the student's browser.
 */
(function (root) {
  'use strict';

  // ---------- Tokenizer ----------
  var FUNCS = { ln: 1, log: 1, sqrt: 1, exp: 1 };

  function tokenize(src) {
    var s = String(src)
      .replace(/[\u2212\u2013\u2014]/g, '-')
      .replace(/[\u00d7\u22c5\u00b7]/g, '*')
      .replace(/\u00f7/g, '/')
      .replace(/\u221a/g, 'sqrt')
      .replace(/\u03c0/g, 'pi')
      .replace(/\u2070/g, '^0').replace(/\u00b9/g, '^1').replace(/\u00b2/g, '^2').replace(/\u00b3/g, '^3')
      .replace(/\u2074/g, '^4').replace(/\u2075/g, '^5').replace(/\u2076/g, '^6')
      .replace(/\u2077/g, '^7').replace(/\u2078/g, '^8').replace(/\u2079/g, '^9')
      .replace(/\u2080/g, '0').replace(/\u2081/g, '1').replace(/\u2082/g, '2').replace(/\u2083/g, '3')
      .replace(/\u2084/g, '4').replace(/\u2085/g, '5').replace(/\u2086/g, '6').replace(/\u2087/g, '7')
      .replace(/\u2088/g, '8').replace(/\u2089/g, '9');
    var out = [], i = 0;
    while (i < s.length) {
      var c = s[i];
      if (/\s/.test(c)) { i++; continue; }
      if (/[0-9.]/.test(c)) {
        var j = i; while (j < s.length && /[0-9.]/.test(s[j])) j++;
        var numText = s.slice(i, j);
        if ((numText.match(/\./g) || []).length > 1 || numText === '.') throw new Error('number');
        out.push({ t: 'num', v: parseFloat(numText), text: numText }); i = j; continue;
      }
      if (/[a-zA-Z]/.test(c)) {
        var k = i; while (k < s.length && /[a-zA-Z]/.test(s[k])) k++;
        var orig = s.slice(i, k), word = orig.toLowerCase();
        i = k;
        if (/^(sin|cos|tan|sec|csc|cot|arc\w*|abs|sen|lim|dx|dy)$/.test(word)) throw new Error('unsupported');
        // split words like "xln" or "2xe" into known pieces
        while (word.length) {
          if (word.indexOf('sqrt') === 0) { out.push({ t: 'fn', v: 'sqrt' }); word = word.slice(4); orig = orig.slice(4); continue; }
          if (word.indexOf('log') === 0) {
            word = word.slice(3); orig = orig.slice(3);
            // base: log_2(..), log2(..), log_{2}
            var base = null;
            if (!word.length) {
              var m = s.slice(i).match(/^\s*_?\s*\{?\s*([0-9.]+|e)\s*\}?/);
              var ml = DISPLAY && s.slice(i).match(/^\s*_\s*\{?\s*([a-df-zA-Z])\s*\}?(?![a-zA-Z])/); // log_b, only for showing rules
              if (ml) { base = ml[1]; i += ml[0].length; }
              else if (m && (s.slice(i).match(/^\s*_/) || /^[0-9]/.test(s.slice(i)))) {
                base = m[1] === 'e' ? Math.E : parseFloat(m[1]);
                i += m[0].length;
              }
            }
            out.push({ t: 'fn', v: 'log', base: base });
            continue;
          }
          if (word.indexOf('ln') === 0) { out.push({ t: 'fn', v: 'ln' }); word = word.slice(2); orig = orig.slice(2); continue; }
          if (word.indexOf('exp') === 0) { out.push({ t: 'fn', v: 'exp' }); word = word.slice(3); orig = orig.slice(3); continue; }
          if (word.indexOf('pi') === 0) { out.push({ t: 'const', v: 'pi' }); word = word.slice(2); orig = orig.slice(2); continue; }
          if (word.indexOf('or') === 0) { out.push({ t: 'sep' }); word = word.slice(2); orig = orig.slice(2); continue; }
          if (word.indexOf('and') === 0) { out.push({ t: 'sep' }); word = word.slice(3); orig = orig.slice(3); continue; }
          if (orig[0] === 'y' || orig[0] === 'o') { // Spanish "y" / "o" as separators
            out.push({ t: 'sep' }); word = word.slice(1); orig = orig.slice(1); continue;
          }
          var ch = orig[0]; word = word.slice(1); orig = orig.slice(1);
          if (ch === 'e') out.push({ t: 'const', v: 'e' });
          else out.push({ t: 'var', v: ch });
        }
        continue;
      }
      if (c === '_') { i++; continue; }
      if ('+-*/^()=,;'.indexOf(c) >= 0) {
        if (c === ',' || c === ';') out.push({ t: 'sep' });
        else out.push({ t: 'op', v: c });
        i++; continue;
      }
      if (c === '[' || c === '{') { out.push({ t: 'op', v: '(' }); i++; continue; }
      if (c === ']' || c === '}') { out.push({ t: 'op', v: ')' }); i++; continue; }
      throw new Error('char:' + c);
    }
    return out;
  }

  // ---------- Parser (precedence climbing with implicit multiplication) ----------
  function Parser(tokens) { this.tk = tokens; this.p = 0; }
  Parser.prototype.peek = function () { return this.tk[this.p]; };
  Parser.prototype.next = function () { return this.tk[this.p++]; };
  Parser.prototype.isOp = function (v) { var t = this.peek(); return t && t.t === 'op' && t.v === v; };
  Parser.prototype.expect = function (v) { if (!this.isOp(v)) throw new Error('expected ' + v); this.p++; };

  Parser.prototype.parseExpr = function () {
    var left = this.parseTerm();
    while (this.isOp('+') || this.isOp('-')) {
      var op = this.next().v;
      left = { k: op === '+' ? 'add' : 'sub', a: left, b: this.parseTerm() };
    }
    return left;
  };
  Parser.prototype.startsFactor = function () {
    var t = this.peek();
    if (!t) return false;
    if (t.t === 'num' || t.t === 'var' || t.t === 'const' || t.t === 'fn') return true;
    return t.t === 'op' && t.v === '(';
  };
  Parser.prototype.parseTerm = function () {
    var left = this.parseUnary();
    for (;;) {
      if (this.isOp('*')) { this.next(); left = { k: 'mul', a: left, b: this.parseUnary() }; }
      else if (this.isOp('/')) { this.next(); left = { k: 'div', a: left, b: this.parseUnary() }; }
      else if (this.startsFactor()) { left = { k: 'mul', a: left, b: this.parsePower(), implicit: true }; }
      else break;
    }
    return left;
  };
  Parser.prototype.parseUnary = function () {
    if (this.isOp('-')) { this.next(); return { k: 'neg', a: this.parseUnary() }; }
    if (this.isOp('+')) { this.next(); return this.parseUnary(); }
    return this.parsePower();
  };
  Parser.prototype.parsePower = function () {
    var base = this.parsePrimary();
    if (this.isOp('^')) {
      this.next();
      var exp;
      if (this.isOp('-')) { this.next(); exp = { k: 'neg', a: this.parsePowerOperand() }; }
      else exp = this.parsePowerOperand();
      return { k: 'pow', a: base, b: exp };
    }
    return base;
  };
  // Exponent: a single primary (possibly with its own ^), e.g. e^x, 2^(x+1), 2^3^2
  // but "e^2x" is read as e^(2x), the way students write it by hand.
  Parser.prototype.parsePowerOperand = function () {
    var t = this.peek();
    if (t && t.t === 'num') {
      var after = this.tk[this.p + 1];
      if (after && (after.t === 'var') ) {
        var n = this.next(); var v = this.next();
        var node = { k: 'mul', a: { k: 'num', v: n.v, text: n.text }, b: { k: 'var', v: v.v }, implicit: true };
        return node;
      }
    }
    return this.parsePower();
  };
  Parser.prototype.parsePrimary = function () {
    var t = this.next();
    if (!t) throw new Error('end');
    if (t.t === 'num') return { k: 'num', v: t.v, text: t.text };
    if (t.t === 'var') return { k: 'var', v: t.v };
    if (t.t === 'const') return { k: 'const', v: t.v };
    if (t.t === 'fn') {
      var arg;
      if (this.isOp('(')) { this.next(); arg = this.parseExpr(); this.expect(')'); }
      else {
        // "ln 8", "ln x", "log 2x" -> function of the next factor (with powers)
        arg = this.parsePower();
        // allow "ln 2x" = ln(2x): a number followed directly by a variable
        if (arg.k === 'num') { var nx = this.peek(); if (nx && nx.t === 'var') { var vv = this.next(); arg = { k: 'mul', a: arg, b: { k: 'var', v: vv.v }, implicit: true }; } }
      }
      var node = { k: 'fn', f: t.v, a: arg };
      if (t.v === 'log') { node.base = t.base == null ? 10 : t.base; if (t.base != null) node.written = true; }
      return node;
    }
    if (t.t === 'op' && t.v === '(') { var e = this.parseExpr(); this.expect(')'); return { k: 'paren', a: e }; }
    throw new Error('unexpected');
  };

  function parseExpression(src) {
    var p = new Parser(tokenize(src));
    var e = p.parseExpr();
    if (p.p !== p.tk.length) throw new Error('trailing');
    return e;
  }

  // A "line" is an equation (lhs = rhs), a list of answers (x = 9 or x = -1), or an expression.
  function parseLine(src) {
    var text = String(src).trim();
    if (!text) return { kind: 'empty' };
    var tokens = tokenize(text);
    // split on separators first (answer lists)
    var groups = [[]];
    tokens.forEach(function (t) { if (t.t === 'sep') groups.push([]); else groups[groups.length - 1].push(t); });
    groups = groups.filter(function (g) { return g.length; });
    var parts = groups.map(function (g) {
      var eqIdx = [];
      g.forEach(function (t, i) { if (t.t === 'op' && t.v === '=') eqIdx.push(i); });
      if (eqIdx.length > 1) throw new Error('two equals');
      if (eqIdx.length === 0) { var p0 = new Parser(g); var e0 = p0.parseExpr(); if (p0.p !== g.length) throw new Error('trailing'); return { lhs: e0 }; }
      var l = g.slice(0, eqIdx[0]), r = g.slice(eqIdx[0] + 1);
      if (!l.length || !r.length) throw new Error('empty side');
      var pl = new Parser(l), pr = new Parser(r);
      var el = pl.parseExpr(), er = pr.parseExpr();
      if (pl.p !== l.length || pr.p !== r.length) throw new Error('trailing');
      return { lhs: el, rhs: er };
    });
    // Answer list: every part is "x = number" (or a bare number after the first)
    var isAnswer = parts.every(function (pt, i) {
      if (pt.rhs && pt.lhs.k === 'var' && !hasVar(pt.rhs)) return true;
      if (pt.rhs && pt.rhs.k === 'var' && !hasVar(pt.lhs)) return true;
      if (!pt.rhs && i > 0 && !hasVar(pt.lhs)) return true;
      return false;
    });
    if (isAnswer) {
      var vals = parts.map(function (pt) {
        if (!pt.rhs) return pt.lhs;
        return pt.lhs.k === 'var' ? pt.rhs : pt.lhs;
      });
      var first = parts[0], vname = first.lhs.k === 'var' ? first.lhs.v : (first.rhs && first.rhs.k === 'var' ? first.rhs.v : 'x');
      return { kind: 'answers', values: vals, name: vname, text: text };
    }
    if (parts.length > 1) {
      if (parts.every(function (pt) { return pt.rhs; })) return { kind: 'equations', list: parts, text: text };
      throw new Error('list');
    }
    if (parts[0].rhs) return { kind: 'equation', lhs: parts[0].lhs, rhs: parts[0].rhs, text: text };
    return { kind: 'expression', expr: parts[0].lhs, text: text };
  }

  function hasVar(n) {
    if (!n) return false;
    if (n.k === 'var') return true;
    return hasVar(n.a) || hasVar(n.b);
  }

  // Which letters does this expression use?
  function varsOf(n, out) {
    out = out || [];
    if (!n) return out;
    if (n.k === 'var' && out.indexOf(n.v) < 0) out.push(n.v);
    varsOf(n.a, out); varsOf(n.b, out);
    return out;
  }

  // ---------- Evaluate ----------
  // x is a number (used for every letter) or a table of letters, e.g. { x: 2, u: 8 }.
  function lookup(name, x) {
    if (typeof x === 'number') return x;
    return Object.prototype.hasOwnProperty.call(x, name) ? x[name] : NaN;
  }
  function evaluate(n, x) {
    switch (n.k) {
      case 'num': return n.v;
      case 'var': return lookup(n.v, x);
      case 'const': return n.v === 'e' ? Math.E : Math.PI;
      case 'paren': return evaluate(n.a, x);
      case 'neg': return -evaluate(n.a, x);
      case 'add': return evaluate(n.a, x) + evaluate(n.b, x);
      case 'sub': return evaluate(n.a, x) - evaluate(n.b, x);
      case 'mul': return evaluate(n.a, x) * evaluate(n.b, x);
      case 'div': return evaluate(n.a, x) / evaluate(n.b, x);
      case 'pow': {
        var b = evaluate(n.a, x), e = evaluate(n.b, x);
        if (b < 0 && Math.abs(e - Math.round(e)) > 1e-12) return NaN;
        return Math.pow(b, e);
      }
      case 'fn': {
        var a = evaluate(n.a, x);
        if (n.f === 'ln') return a > 0 ? Math.log(a) : NaN;
        if (n.f === 'log') return a > 0 && n.base > 0 && n.base !== 1 ? Math.log(a) / Math.log(n.base) : NaN;
        if (n.f === 'sqrt') return a >= 0 ? Math.sqrt(a) : NaN;
        if (n.f === 'exp') return Math.exp(a);
      }
    }
    return NaN;
  }

  // ---------- Pretty print (HTML) ----------
  function fmtNum(v, text) {
    if (text) return text;
    if (Number.isInteger(v)) return String(v);
    return String(+v.toFixed(6));
  }
  function baseText(b, words) {
    if (typeof b === 'string') return words ? b : '<i>' + b + '</i>';
    if (Math.abs(b - Math.E) < 1e-12) return 'e';
    return fmtNum(b);
  }
  function prec(n) {
    switch (n.k) {
      case 'add': case 'sub': return 1;
      case 'mul': case 'div': return 2;
      case 'neg': return 2.5;
      case 'pow': return 3;
      default: return 4;
    }
  }
  // Fractions are stacked as in the textbook, except inside an exponent, where a slash is easier to read.
  function toHTML(n, inSup) {
    function wrap(child, min) { var h = toHTML(child, inSup); return prec(child) < min ? '(' + h + ')' : h; }
    function bare(m) { while (m.k === 'paren') m = m.a; return toHTML(m, inSup); }
    switch (n.k) {
      case 'num': return fmtNum(n.v, n.text);
      case 'var': return '<i>' + n.v + '</i>';
      case 'const': return n.v === 'e' ? '<i>e</i>' : '\u03c0';
      case 'paren': return n.a.k === 'div' && !inSup ? toHTML(n.a) : '(' + toHTML(n.a, inSup) + ')';
      case 'neg': return '\u2212' + wrap(n.a, 2.5);
      case 'add': return toHTML(n.a, inSup) + ' + ' + toHTML(n.b, inSup);
      case 'sub': return toHTML(n.a, inSup) + ' \u2212 ' + wrap(n.b, 2);
      case 'mul': {
        var l = wrap(n.a, 2), r = wrap(n.b, 2);
        var juxt = n.implicit || (n.a.k === 'num' && (n.b.k === 'var' || n.b.k === 'fn' || n.b.k === 'paren' || n.b.k === 'const' || (n.b.k === 'pow' && n.b.a.k !== 'num')));
        return juxt ? (n.b.k === 'fn' ? l + '\u2009' + r : l + r) : l + ' \u00b7 ' + r;
      }
      case 'div': return inSup ? wrap(n.a, 2) + '/' + wrap(n.b, 3) : '<span class="frac"><span class="fn">' + bare(n.a) + '</span><span class="fd">' + bare(n.b) + '</span></span>';
      case 'pow': {
        var b = n.a.k === 'paren' ? '(' + toHTML(n.a.a, inSup) + ')' : toHTML(n.a, inSup); if (prec(n.a) <= 3 && n.a.k !== 'paren') b = '(' + b + ')';
        var e = n.b.k === 'paren' ? toHTML(n.b.a, true) : toHTML(n.b, true);
        return b + '<sup>' + e + '</sup>';
      }
      case 'fn': {
        var name = n.f === 'log' ? (n.base === 10 && !n.written ? 'log' : 'log<sub>' + baseText(n.base) + '</sub>') : (n.f === 'sqrt' ? '\u221a' : n.f);
        var inner = n.a.k === 'paren' ? toHTML(n.a.a, inSup) : toHTML(n.a, inSup);
        var simple = n.f !== 'sqrt' && (n.a.k === 'num' || n.a.k === 'var' || n.a.k === 'const');
        return simple ? name + ' ' + inner : name + '(' + inner + ')';
      }
    }
    return '';
  }

  // Pretty-print a whole line (equation, answers, expression) from typed text.
  // Letters as log bases (log_b) are read only when showing rules, never when checking work.
  var DISPLAY = false;
  function shown(src) { DISPLAY = true; try { return parseLine(src); } finally { DISPLAY = false; } }
  function lineHTML(src, lang) {
    var or = ' &nbsp;' + (lang === 'es' ? 'o' : 'or') + '&nbsp; ';
    try {
      var L = shown(src);
      if (L.kind === 'equation') return toHTML(L.lhs) + ' = ' + toHTML(L.rhs);
      if (L.kind === 'equations') return L.list.map(function (p) { return toHTML(p.lhs) + ' = ' + toHTML(p.rhs); }).join(or);
      if (L.kind === 'answers') return L.values.map(function (v) { return '<i>' + L.name + '</i> = ' + toHTML(v); }).join(or);
      if (L.kind === 'expression') return toHTML(L.expr);
      return '';
    } catch (e) { return null; }
  }

  // ---------- Read aloud: math in words ----------
  var WORDS = {
    en: { plus: 'plus', minus: 'minus', times: 'times', over: 'divided by', pow: 'to the power', sq: 'squared', end: '', neg: 'negative',
      ln: 'the natural log of', log: 'log of', logb: 'log base', of: 'of', sqrt: 'the square root of', eq: 'equals', or: 'or', e: 'e', qty: 'the quantity', x: 'x' },
    es: { plus: 'más', minus: 'menos', times: 'por', over: 'entre', pow: 'elevado a', sq: 'al cuadrado', end: '', neg: 'negativo',
      ln: 'el logaritmo natural de', log: 'logaritmo de', logb: 'logaritmo en base', of: 'de', sqrt: 'la raíz cuadrada de', eq: 'es igual a', or: 'o', e: 'e', qty: 'la cantidad', x: 'equis' }
  };
  function toWords(n, lang) {
    var W = WORDS[lang] || WORDS.en;
    function strip(m) { while (m.k === 'paren') m = m.a; return m; }
    function w(m) { return toWords(m, lang); }
    // Anything with + or - inside gets "the quantity ...," so its start and end can be heard.
    function group(m) { m = strip(m); return m.k === 'add' || m.k === 'sub' ? W.qty + ' ' + w(m) + ',' : w(m); }
    function part(m) { var q = strip(m); return q.k === 'add' || q.k === 'sub' || q.k === 'mul' || q.k === 'div' ? W.qty + ' ' + w(q) + ',' : w(q); }
    switch (n.k) {
      case 'num': return fmtNum(n.v, n.text);
      case 'var': return n.v === 'x' ? W.x : n.v;
      case 'const': return n.v === 'e' ? 'e' : 'pi';
      case 'paren': return group(n);
      case 'neg': return W.neg + ' ' + group(n.a);
      case 'add': return w(n.a) + ' ' + W.plus + ' ' + w(n.b);
      case 'sub': return w(n.a) + ' ' + W.minus + ' ' + group(n.b);
      case 'mul':
        if (n.a.k === 'num' && (n.b.k === 'var' || n.b.k === 'const')) return w(n.a) + ' ' + w(n.b);
        return group(n.a) + ' ' + W.times + ' ' + group(n.b);
      case 'div': return part(n.a) + ' ' + W.over + ' ' + part(n.b);
      case 'pow':
        if (n.b.k === 'num' && n.b.v === 2) return part(n.a) + ' ' + W.sq;
        return part(n.a) + ' ' + W.pow + ' ' + group(n.b) + ',';
      case 'fn':
        if (n.f === 'ln') return W.ln + ' ' + part(n.a) + ',';
        if (n.f === 'sqrt') return W.sqrt + ' ' + part(n.a) + ',';
        if (n.f === 'log') return (n.base === 10 && !n.written ? W.log : W.logb + ' ' + baseText(n.base, true) + ' ' + W.of) + ' ' + part(n.a) + ',';
        return n.f + ' ' + part(n.a);
    }
    return '';
  }
  function tidyWords(s) { return s.replace(/,(\s*,)+/g, ',').replace(/,\s*$/, '').replace(/\s+/g, ' ').replace(/ a el /g, ' al '); }
  function rawWords(src, lang) {
    var W = WORDS[lang] || WORDS.en;
    try {
      var L = shown(src);
      if (L.kind === 'equation') return toWords(L.lhs, lang) + ' ' + W.eq + ' ' + toWords(L.rhs, lang);
      if (L.kind === 'equations') return L.list.map(function (p) { return toWords(p.lhs, lang) + ' ' + W.eq + ' ' + toWords(p.rhs, lang); }).join(', ' + W.or + ' ');
      if (L.kind === 'answers') return L.values.map(function (v) { return (L.name === 'x' ? W.x : L.name) + ' ' + W.eq + ' ' + toWords(v, lang); }).join(', ' + W.or + ' ');
      if (L.kind === 'expression') return toWords(L.expr, lang);
    } catch (e) { /* fall through */ }
    return String(src);
  }
  function lineWords(src, lang) { return tidyWords(rawWords(src, lang)); }

  // ---------- Checking ----------
  // Relative comparison, so that 0.000000002 and 0 are not "the same".
  function close(a, b, tol) {
    if (!isFinite(a) || !isFinite(b)) return false;
    return Math.abs(a - b) <= Math.max(1e-12, (tol || 1e-6) * Math.max(Math.abs(a), Math.abs(b)));
  }

  /* Safe values. Each value is kept as a sign and a natural log of its size, so 2^(-5000) and 10^400
   * never collapse to 0 or infinity. m is the log of the size of the pieces that went into it: it says
   * how much rounding noise to expect after a subtraction. null means "not defined". */
  var NONE = -Infinity;
  function sv(s, l, m) { return { s: s, l: l, m: m }; }
  function sNum(v) { return v === 0 ? sv(0, NONE, NONE) : sv(v < 0 ? -1 : 1, Math.log(Math.abs(v)), Math.log(Math.abs(v))); }
  function sVal(a) { return a.s === 0 ? 0 : a.s * Math.exp(a.l); }
  function lse(p, q) { if (p === NONE) return q; if (q === NONE) return p; var hi = Math.max(p, q); return hi + Math.log1p(Math.exp(Math.min(p, q) - hi)); }
  function sAdd(a, b) {
    var m = lse(a.m, b.m);
    if (a.s === 0) return sv(b.s, b.l, m);
    if (b.s === 0) return sv(a.s, a.l, m);
    var hi = a.l >= b.l ? a : b, lo = hi === a ? b : a;
    if (a.s === b.s) return sv(a.s, lse(a.l, b.l), m);
    if (hi.l === lo.l) return sv(0, NONE, m);
    return sv(hi.s, hi.l + Math.log1p(-Math.exp(lo.l - hi.l)), m);
  }
  function sNeg(a) { return sv(-a.s, a.l, a.m); }
  // absLog: read log(M) as log|M|, to find the impostor answers that the algebra would produce.
  function sEval(n, x, absLog) {
    var a, b, v, e;
    if (n.k === 'num') return sNum(n.v);
    if (n.k === 'const') return sNum(n.v === 'e' ? Math.E : Math.PI);
    if (n.k === 'var') { v = lookup(n.v, x); return isFinite(v) ? sNum(v) : null; }
    a = sEval(n.a, x, absLog); if (!a) return null;
    if (n.k === 'paren') return a;
    if (n.k === 'neg') return sNeg(a);
    if (n.k === 'fn') {
      if (n.f === 'exp') { v = sVal(a); return isFinite(v) ? sv(1, v, v + Math.max(0, a.m)) : null; }
      if (n.f === 'sqrt') { if (a.s < 0) return null; return a.s === 0 ? sv(0, NONE, a.m / 2) : sv(1, a.l / 2, a.m - a.l / 2); }
      if (a.s === 0 || (a.s < 0 && !absLog)) return null;
      var lb = n.f === 'log' ? Math.log(n.base) : 1;
      if (!isFinite(lb) || lb === 0) return null;
      e = sNum(a.l / lb); e.m = Math.max(e.l, a.m - a.l - Math.log(Math.abs(lb)));
      return e;
    }
    b = sEval(n.b, x, absLog); if (!b) return null;
    switch (n.k) {
      case 'add': return sAdd(a, b);
      case 'sub': return sAdd(a, sNeg(b));
      case 'mul': return a.s * b.s === 0 ? sv(0, NONE, a.m + b.m) : sv(a.s * b.s, a.l + b.l, a.m + b.m);
      case 'div': if (b.s === 0) return null; return a.s === 0 ? sv(0, NONE, a.m - b.l) : sv(a.s * b.s, a.l - b.l, a.m + b.m - 2 * b.l);
      case 'pow': {
        e = sVal(b); if (!isFinite(e)) return null;
        if (a.s === 0) return e > 0 ? sv(0, NONE, a.m === NONE ? NONE : a.m * e) : (e === 0 ? sNum(1) : null);
        var sign = 1, whole = Math.round(e);
        if (a.s < 0) { if (Math.abs(e - whole) > 1e-12) return null; sign = whole % 2 ? -1 : 1; }
        v = e * a.l;
        var noise = Math.max(0, e === 0 ? 0 : Math.log(Math.abs(e)) + a.m - a.l, a.l === 0 ? 0 : b.m + Math.log(Math.abs(a.l)));
        return sv(sign, v, v + noise);
      }
    }
    return null;
  }
  // lhs - rhs, and how big that is compared with its pieces (rel is a log: -20 means "practically 0").
  function gap(eq, x, absLog) {
    var l = sEval(eq.lhs, x, absLog); if (!l) return null;
    var r = sEval(eq.rhs, x, absLog); if (!r) return null;
    var d = sAdd(l, sNeg(r));
    d.rel = d.s === 0 ? NONE : d.l - d.m;
    return d;
  }
  // Does x = v make lhs = rhs?
  function satisfies(eq, v, tol) {
    var d = gap(eq, v);
    return !!d && d.rel <= Math.log(tol || 1e-8);
  }
  // Is the equation true for every value of its letters (e.g. "x = x")?  Tested at several points.
  function isIdentity(eq) {
    var pts = [0.37, 1.37, 2.71, 4.13, 7.9, 11.3, -1.3], names = varsOf(eq.rhs, varsOf(eq.lhs)), ok = 0, tried = 0;
    pts.forEach(function (p) {
      var env = {}; names.forEach(function (nm, i) { env[nm] = p + i * 0.618; });
      var d = gap(eq, env);
      if (d) { tried++; if (d.rel <= Math.log(1e-10)) ok++; }
    });
    return tried >= 3 && ok === tried;
  }

  // ---------- Solve any one-letter equation by searching ----------
  var GRID = null;
  function grid() {
    if (GRID) return GRID;
    var g = [], i, v;
    for (i = -3000; i <= 3000; i++) g.push(i / 50);                                 // -60 to 60, closely
    for (i = 1; i <= 270; i++) { v = 60 * Math.pow(10, i / 20); g.push(v, -v); }   // out to about 10^15
    for (i = 17; i <= 140; i++) { v = Math.pow(10, -i / 10); g.push(v, -v); }      // in to about 10^-14
    GRID = g.sort(function (p, q) { return p - q; });
    return GRID;
  }
  function solve(eq, absLog) {
    var ZERO = Math.log(1e-12), roots = [], pts = grid().slice(), i, k;
    function f(x) { return gap(eq, x, absLog); }
    function isZero(d) { return d.rel <= ZERO; }
    function add(r) {
      var w = Math.round(r);
      if (Math.abs(r - w) <= 1e-9 * Math.max(1, Math.abs(r)) && satisfiesAt(w)) r = w;
      if (!roots.some(function (q) { return Math.abs(q - r) <= 1e-7 * Math.max(Math.abs(r), 1e-9); })) roots.push(r);
    }
    function satisfiesAt(x) { var d = f(x); return !!d && d.rel <= Math.log(1e-8); }
    // Look closely next to every edge of the domain (where a log starts to exist).
    var ds = pts.map(f), extra = [];
    for (i = 1; i < pts.length; i++) {
      if (!ds[i] === !ds[i - 1]) continue;
      var good = ds[i] ? pts[i] : pts[i - 1], bad = ds[i] ? pts[i - 1] : pts[i], span = Math.abs(good - bad), dir = good > bad ? 1 : -1;
      for (k = 0; k < 100; k++) { var mid = (good + bad) / 2; if (mid === good || mid === bad) break; if (f(mid)) good = mid; else bad = mid; }
      for (k = 1; k <= 56; k++) extra.push(good + dir * span * Math.pow(10, -k / 4));
    }
    if (extra.length) { pts = pts.concat(extra).sort(function (p, q) { return p - q; }); ds = pts.map(f); }
    for (i = 1; i < pts.length && roots.length < 40; i++) {
      var A = ds[i - 1], B = ds[i], C = ds[i + 1];
      if (!B) continue;
      if (pts[i] === 0 && isZero(B)) { // tiny grid points around 0 also look like zeros, so test 0 on its own
        var fl = f(-0.001), fr = f(0.001);
        if ((fl && !isZero(fl)) || (fr && !isZero(fr))) { add(0); continue; }
      }
      if (isZero(B)) { // a true root stands alone; a run of zeros is only a curve flattening out
        if (i < pts.length - 1 && !(A && isZero(A)) && !(C && isZero(C)) && (A || C)) add(pts[i]);
        continue;
      }
      if (A && !isZero(A) && A.s !== B.s) {
        var lo = pts[i - 1], hi = pts[i];
        for (k = 0; k < 200; k++) { var m = (lo + hi) / 2; if (m === lo || m === hi) break; var dm = f(m); if (!dm) break; if (dm.s === 0) { lo = hi = m; break; } if (dm.s === A.s) lo = m; else hi = m; }
        var dl = f(lo), dh = f(hi), best = dl && (!dh || dl.rel <= dh.rel) ? lo : hi, db = f(best);
        if (db && db.rel <= Math.log(1e-6)) add(best); // otherwise it was a jump, like 1/(x-2) at x = 2
      } else if (A && C && !isZero(A) && !isZero(C) && A.s === B.s && B.s === C.s && B.l < A.l && B.l < C.l) {
        // the curve may touch 0 without crossing it
        var p = pts[i - 1], q = pts[i + 1], G = 0.6180339887498949;
        for (k = 0; k < 90; k++) {
          var x1 = q - G * (q - p), x2 = p + G * (q - p), f1 = f(x1), f2 = f(x2);
          if (!f1 || !f2) break;
          if (f1.l < f2.l) q = x2; else p = x1;
        }
        var r = (p + q) / 2, dr = f(r);
        if (dr && isZero(dr)) add(r);
      }
    }
    return roots.sort(function (a, b) { return a - b; });
  }

  var api = {
    tokenize: tokenize, parseExpression: parseExpression, parseLine: parseLine, evaluate: evaluate,
    toHTML: toHTML, lineHTML: lineHTML, lineWords: lineWords, toWords: toWords,
    varsOf: varsOf, solve: solve, sEval: sEval, satisfies: satisfies, isIdentity: isIdentity, close: close, hasVar: hasVar, fmtNum: fmtNum
  };
  root.ODM = root.ODM || {};
  root.ODM.engine = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
