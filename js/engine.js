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
        // split words like "xln" or "2xe" into known pieces
        while (word.length) {
          if (word.indexOf('sqrt') === 0) { out.push({ t: 'fn', v: 'sqrt' }); word = word.slice(4); orig = orig.slice(4); continue; }
          if (word.indexOf('log') === 0) {
            word = word.slice(3); orig = orig.slice(3);
            // base: log_2(..), log2(..), log_{2}
            var base = null;
            if (!word.length) {
              var m = s.slice(i).match(/^\s*_?\s*\{?\s*([0-9.]+|e)\s*\}?/);
              if (m && (s.slice(i).match(/^\s*_/) || /^[0-9]/.test(s.slice(i)))) {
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
      if (t.v === 'log') node.base = t.base == null ? 10 : t.base;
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

  // ---------- Evaluate ----------
  function evaluate(n, x) {
    switch (n.k) {
      case 'num': return n.v;
      case 'var': return x;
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
  function baseText(b) {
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
  function toHTML(n) {
    function wrap(child, min) { var h = toHTML(child); return prec(child) < min ? '(' + h + ')' : h; }
    switch (n.k) {
      case 'num': return fmtNum(n.v, n.text);
      case 'var': return '<i>' + n.v + '</i>';
      case 'const': return n.v === 'e' ? '<i>e</i>' : '\u03c0';
      case 'paren': return '(' + toHTML(n.a) + ')';
      case 'neg': return '\u2212' + wrap(n.a, 2.5);
      case 'add': return toHTML(n.a) + ' + ' + toHTML(n.b);
      case 'sub': return toHTML(n.a) + ' \u2212 ' + wrap(n.b, 2);
      case 'mul': {
        var l = wrap(n.a, 2), r = wrap(n.b, 2);
        var juxt = n.implicit || (n.a.k === 'num' && (n.b.k === 'var' || n.b.k === 'fn' || n.b.k === 'paren' || n.b.k === 'const' || (n.b.k === 'pow' && n.b.a.k !== 'num')));
        return juxt ? (n.b.k === 'fn' ? l + '\u2009' + r : l + r) : l + ' \u00b7 ' + r;
      }
      case 'div': return wrap(n.a, 2) + '/' + wrap(n.b, 3);
      case 'pow': {
        var b = toHTML(n.a); if (prec(n.a) <= 3 && n.a.k !== 'paren') b = '(' + b + ')';
        var e = n.b.k === 'paren' ? toHTML(n.b.a) : toHTML(n.b);
        return b + '<sup>' + e + '</sup>';
      }
      case 'fn': {
        var name = n.f === 'log' ? (n.base === 10 ? 'log' : 'log<sub>' + baseText(n.base) + '</sub>') : (n.f === 'sqrt' ? '\u221a' : n.f);
        var inner = n.a.k === 'paren' ? toHTML(n.a.a) : toHTML(n.a);
        var simple = n.f !== 'sqrt' && (n.a.k === 'num' || n.a.k === 'var' || n.a.k === 'const');
        return simple ? name + ' ' + inner : name + '(' + inner + ')';
      }
    }
    return '';
  }

  // Pretty-print a whole line (equation, answers, expression) from typed text.
  function lineHTML(src) {
    try {
      var L = parseLine(src);
      if (L.kind === 'equation') return toHTML(L.lhs) + ' = ' + toHTML(L.rhs);
      if (L.kind === 'equations') return L.list.map(function (p) { return toHTML(p.lhs) + ' = ' + toHTML(p.rhs); }).join(' &nbsp;or&nbsp; ');
      if (L.kind === 'answers') return L.values.map(function (v) { return '<i>' + L.name + '</i> = ' + toHTML(v); }).join(' &nbsp;or&nbsp; ');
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
    function w(m) { return toWords(m, lang); }
    switch (n.k) {
      case 'num': return fmtNum(n.v, n.text);
      case 'var': return W.x;
      case 'const': return n.v === 'e' ? 'e' : 'pi';
      case 'paren': return W.qty + ' ' + w(n.a) + ',';
      case 'neg': return W.neg + ' ' + w(n.a);
      case 'add': return w(n.a) + ' ' + W.plus + ' ' + w(n.b);
      case 'sub': return w(n.a) + ' ' + W.minus + ' ' + w(n.b);
      case 'mul':
        if (n.a.k === 'num' && (n.b.k === 'var' || n.b.k === 'const')) return w(n.a) + ' ' + w(n.b);
        return w(n.a) + ' ' + W.times + ' ' + w(n.b);
      case 'div': return w(n.a) + ' ' + W.over + ' ' + w(n.b);
      case 'pow':
        if (n.b.k === 'num' && n.b.v === 2) return w(n.a) + ' ' + W.sq;
        return w(n.a) + ' ' + W.pow + ' ' + w(n.b) + ',';
      case 'fn':
        if (n.f === 'ln') return W.ln + ' ' + w(n.a) + ',';
        if (n.f === 'sqrt') return W.sqrt + ' ' + w(n.a) + ',';
        if (n.f === 'log') return (n.base === 10 ? W.log : W.logb + ' ' + baseText(n.base) + ' ' + W.of) + ' ' + w(n.a) + ',';
        return n.f + ' ' + w(n.a);
    }
    return '';
  }
  function lineWords(src, lang) {
    var W = WORDS[lang] || WORDS.en;
    try {
      var L = parseLine(src);
      if (L.kind === 'equation') return toWords(L.lhs, lang) + ' ' + W.eq + ' ' + toWords(L.rhs, lang);
      if (L.kind === 'equations') return L.list.map(function (p) { return toWords(p.lhs, lang) + ' ' + W.eq + ' ' + toWords(p.rhs, lang); }).join(', ' + W.or + ' ');
      if (L.kind === 'answers') return L.values.map(function (v) { return (L.name === 'x' ? W.x : L.name) + ' ' + W.eq + ' ' + toWords(v, lang); }).join(', ' + W.or + ' ');
      if (L.kind === 'expression') return toWords(L.expr, lang);
    } catch (e) { /* fall through */ }
    return String(src);
  }

  // ---------- Checking ----------
  function close(a, b, tol) {
    tol = tol || 1e-6;
    if (!isFinite(a) || !isFinite(b)) return false;
    return Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b));
  }
  // Does x = v make lhs = rhs?
  function satisfies(eq, v) {
    var l = evaluate(eq.lhs, v), r = evaluate(eq.rhs, v);
    return close(l, r, 1e-6);
  }
  // Is the equation true for every x (e.g. "x = x")?  Tested at several points.
  function isIdentity(eq) {
    var pts = [1.37, 2.71, 4.13, 7.9, 11.3], ok = 0, tried = 0;
    pts.forEach(function (p) {
      var l = evaluate(eq.lhs, p), r = evaluate(eq.rhs, p);
      if (isFinite(l) && isFinite(r)) { tried++; if (close(l, r, 1e-9)) ok++; }
    });
    return tried >= 3 && ok === tried;
  }

  var api = {
    tokenize: tokenize, parseExpression: parseExpression, parseLine: parseLine, evaluate: evaluate,
    toHTML: toHTML, lineHTML: lineHTML, lineWords: lineWords, toWords: toWords,
    satisfies: satisfies, isIdentity: isIdentity, close: close, hasVar: hasVar, fmtNum: fmtNum
  };
  root.ODM = root.ODM || {};
  root.ODM.engine = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
