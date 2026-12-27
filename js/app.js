/* Open Door Math: the screens. */
(function () {
  'use strict';
  var E = ODM.engine, P = ODM.problems, C = ODM.checker, K = ODM.content;
  var main = document.getElementById('main');

  // ---------- saved settings and progress (this browser only) ----------
  function load(key, dflt) { try { var v = JSON.parse(localStorage.getItem(key)); return v == null ? dflt : v; } catch (e) { return dflt; } }
  function save(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) { /* private mode: fine */ } }
  var settings = Object.assign({ lang: 'en', size: 'normal', font: 'default', theme: 'auto', words: false }, load('odm-settings', {}));
  var progress = load('odm-progress', {});

  function applySettings() {
    var r = document.documentElement;
    r.dataset.theme = settings.theme; r.dataset.size = settings.size; r.dataset.font = settings.font;
    r.lang = settings.lang === 'es' ? 'es' : 'en';
  }
  applySettings();

  // In "both" mode a text carries English and Spanish, joined by SEP. esc() prints them as two pieces,
  // attr() as "English / Español" for places that cannot hold tags.
  var SEP = '\u0001', BOTH = {};
  function pair(a, b) { return a === b ? a : a + SEP + b; }
  Object.keys(K.UI.en).forEach(function (k) {
    var a = K.UI.en[k], b = K.UI.es[k];
    BOTH[k] = Array.isArray(a) ? a.map(function (x, i) { return pair(x, b[i]); }) : pair(a, b);
  });
  function ui() { return settings.lang === 'both' ? BOTH : K.UI[settings.lang === 'es' ? 'es' : 'en']; }
  function L(obj) {
    if (!obj) return '';
    if (typeof obj === 'string') return obj;
    return settings.lang === 'es' ? obj.es : (settings.lang === 'both' ? pair(obj.en, obj.es) : obj.en);
  }
  function mathLang() { return settings.lang === 'es' ? 'es' : 'en'; }
  function showBoth() { return settings.lang === 'both'; }

  // ---------- formatting ----------
  function esc(s) {
    var two = String(s).split(SEP);
    return raw(two[0]) + (two.length > 1 ? '<span class="es2" lang="es">' + raw(two[1]) + '</span>' : '');
  }
  function attr(s) { return raw(String(s).split(SEP).join(' / ')); }
  function raw(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  // Prose with light math: b^k, e^(2x), log_2, sqrt -> nice HTML
  function prose(s) {
    var two = String(s).split(SEP);
    if (two.length > 1) return prose(two[0]) + '<div class="es" lang="es">' + prose(two[1]) + '</div>';
    var h = raw(s);
    h = h.replace(/log_(\d+|e|b)/g, 'log<sub>$1</sub>');
    h = h.replace(/\^\(([^()]*(?:\([^()]*\)[^()]*)*)\)/g, '<sup>$1</sup>');
    h = h.replace(/\^(-?[0-9a-zA-Z.]+)/g, '<sup>$1</sup>');
    h = h.replace(/sqrt\(/g, '√(');
    return h;
  }
  function math(src) {
    var h = E.lineHTML(src, mathLang());
    var words = E.lineWords(src, settings.lang === 'es' ? 'es' : 'en');
    if (h == null) return '<span class="math">' + prose(src) + '</span>';
    return '<span class="math" role="math" aria-label="' + esc(words) + '">' + h + '</span>' +
      (settings.words ? '<span class="words">' + esc(words) + '</span>' : '');
  }
  function both(obj) { // English, with Spanish under it when chosen
    if (settings.lang === 'es') return prose(obj.es);
    var h = prose(obj.en);
    if (showBoth()) h += '<div class="es" lang="es">' + prose(obj.es) + '</div>';
    return h;
  }

  // ---------- read aloud ----------
  function hush() { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); }
  function speak(text, lang) {
    if (!('speechSynthesis' in window)) return;
    var u = new SpeechSynthesisUtterance(text);
    u.lang = lang === 'es' ? 'es-MX' : 'en-US';
    u.rate = 0.92;
    window.speechSynthesis.speak(u);
  }

  // ---------- state of the current problem ----------
  var S = null; // { p, lines: [{text, res}], rungs: [bool x4], attempted, progressIdx, finished, shown, wrongCount, lastRes, esSteps: {} }
  function startProblem(p) {
    S = { p: p, lines: [], rungs: [false, false, false, false], attempted: false, progressIdx: 0, finished: false, shown: false, wrongCount: 0, lastRes: null, draft: '' };
    keep();
    if (location.hash === '#study') render(); else location.hash = '#study';
  }

  // Keep the open problem on this device, so a refresh does not lose the work.
  var FORMAT = 2;
  function keep(draft) { if (S) { if (draft != null) S.draft = draft; save('odm-current', { v: FORMAT, s: S }); } }
  (function () {
    var c = load('odm-current', null);
    if (c && c.v === FORMAT && c.s && c.s.p && c.s.p.steps && c.s.p.link && Array.isArray(c.s.lines) && Array.isArray(c.s.rungs)) S = c.s;
  })();

  // ---------- views ----------
  function setNav(name) {
    ['home', 'museum', 'refresh', 'settings'].forEach(function (n) {
      var a = document.querySelector('[data-nav="' + n + '"]');
      if (a) { if (n === name) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }
    });
    var u = ui();
    document.getElementById('nav-practice').innerHTML = esc(u.navPractice);
    document.getElementById('nav-museum').innerHTML = esc(u.navMuseum);
    document.getElementById('nav-refresh').innerHTML = esc(u.navRefresh);
    document.getElementById('nav-settings').innerHTML = esc(u.navSettings);
    document.getElementById('foot').innerHTML = esc(u.credits) + (settings.lang !== 'en' ? ' ' + esc(u.spanishNote) : '') + ' <a href="#report">' + esc(u.reportLink) + '</a>';
    Array.prototype.forEach.call(document.querySelectorAll('#lang-switch button'), function (b) { b.setAttribute('aria-pressed', String(b.dataset.lang === settings.lang)); if (b.dataset.lang === 'both') { b.textContent = settings.lang === 'es' ? K.UI.es.bothLabel : K.UI.en.bothLabel; b.lang = settings.lang === 'es' ? 'es' : 'en'; } });
  }

  function keyboard(target) {
    var keys = [['x', 'x'], ['^', 'x^'], ['^( )', '^()'], ['( )', '()'], ['e', 'e'], ['e^x', 'e^x'], ['=', ' = '],
      ['log', 'log('], ['log_b', 'log_('], ['ln', 'ln('], ['√', 'sqrt('], ['/', '/'], ['−', '-'], ['+', '+']];
    var h = '<div class="keys" role="group" aria-label="' + attr(ui().keysLabel) + '" data-for="' + target + '">';
    var labels = { '^': 'x<sup>n</sup>', '^( )': 'x<sup>( )</sup>', 'e^x': 'e<sup>x</sup>', 'log_b': 'log<sub>b</sub>' };
    keys.forEach(function (k) { h += '<button type="button" class="key" data-ins="' + esc(k[1]) + '" aria-label="' + esc(k[0]) + '">' + (labels[k[0]] || esc(k[0])) + '</button>'; });
var u = ui();
    h += '<button type="button" class="key wide" data-ins=" ' + (settings.lang === 'es' ? 'o' : 'or') + ' ">' + esc(u.orWord) + '</button><button type="button" class="key wide" data-act="back" aria-label="' + attr(u.backspace) + '">⌫</button><button type="button" class="key wide" data-act="clear">' + esc(u.clear) + '</button>';
    return h + '</div>';
  }

  function homeView() {
    var u = ui();
    var h = '<section class="card hero"><h1>' + esc(u.tagline) + '</h1><ul class="promises">' +
      u.promises.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul><p class="quiet small" style="margin-top:8px">' + esc(u.course) + '</p>' + (S && !S.finished ? '<p><a class="btn small" href="#study">' + esc(u.keepGoing) + ' →</a></p>' : '') + '</section>';
    h += '<section class="card"><h2>' + esc(u.ownTitle) + '</h2><p class="quiet small">' + esc(u.ownHelp) + '</p>' +
      '<form id="own-form" class="input-wrap" autocomplete="off"><label class="sr" for="own-input" style="position:absolute;left:-999px">' + esc(u.ownTitle) + '</label>' +
      '<input id="own-input" class="line-input" inputmode="text" autocapitalize="off" spellcheck="false" placeholder="log_3(x) + log_3(x - 8) = 2">' +
      '<button class="btn primary" type="submit">' + esc(u.ownGo) + '</button></form>' +
      '<div class="preview" id="own-preview" aria-live="polite"></div>' + keyboard('own-input') +
      '<div id="own-msg"></div></section>';
    h += '<div class="section-label">' + esc(u.practiceTitle) + '</div><p class="quiet small">' + esc(u.practiceHelp) + '</p><div class="grid">';
    P.TYPES.forEach(function (t) {
      if (t.id === 'a1') h += '</div><div class="section-label">' + esc(u.storiesTitle) + '</div><div class="grid">';
      var n = progress[t.id] || 0;
      var ex = t.id[0] === 'a' ? '<span class="t-ex">' + esc(L({ en: t.example, es: t.exEs })) + '</span>' : '<span class="t-ex">' + math(t.example) + '</span>';
      h += '<button class="type" data-type="' + t.id + '"><span class="t-name">' + esc(L(t)) + '</span>' + ex +
        (n ? '<span class="t-count">' + n + ' ' + esc(u.solved) + '</span>' : '') + '</button>';
    });
    h += '</div>';
    return h;
  }

  function studyView() {
    if (!S) return homeView();
    var u = ui(), p = S.p;
    var h = '<div class="row no-print" style="margin-bottom:10px"><a class="btn small" href="#">← ' + esc(u.home) + '</a></div>';
    // Problem card
    h += '<section class="card"><div class="quiet small">' + esc(L(p.title)) + '</div>';
    if (p.kind === 'app') h += '<p class="story">' + both(p.story) + '</p>';
    else h += '<div class="prompt">' + math(p.prompt) + '</div>';
    h += '<div class="row"><button class="btn small" data-act="speak">🔈 ' + esc(u.readAloud) + '</button>' +
      '<span class="small quiet">' + esc(u.readBook) + ' <a href="' + p.link.en + '" target="_blank" rel="noopener">' + esc(u.bookEn) + ' ' + esc(p.section) + '</a> · <a href="' + p.link.es + '" target="_blank" rel="noopener">' + esc(u.bookEs) + ' ' + esc(p.section) + '</a></span></div>';
    if (p.generic) h += '<div class="feedback info small">' + esc(p.solutions.length ? u.notSupported : u.noSolution) + '</div>';
    h += '</section>';

    // Work area
    if (!S.finished) {
      h += '<section class="card"><h2>' + esc(u.workTitle) + '</h2><p class="quiet small">' + esc(u.workHelp) + '</p>';
      if (S.lines.length) {
        h += '<ol class="lines" aria-label="' + attr(u.workTitle) + '">';
        S.lines.forEach(function (ln) {
          var cls = { correct: 'ok', done: 'ok', candidates: 'cand', wrong: 'bad', identity: 'cand', parse: 'cand', unknown: 'cand' }[ln.res.status] || 'cand';
          var mark = cls === 'ok' ? '✓' : (cls === 'bad' ? '✗' : '!');
          h += '<li class="' + cls + '"><span class="mark" aria-hidden="true">' + mark + '</span><div class="content">' + math(ln.text) + '</div></li>';
        });
        h += '</ol>';
      }
      if (S.lastRes) h += feedbackBox(S.lastRes);
      h += '<form id="line-form" class="input-wrap" autocomplete="off" style="margin-top:10px">' +
        '<input id="line-input" class="line-input" autocapitalize="off" spellcheck="false" aria-label="' + attr(u.workTitle) + '" placeholder="' + attr(p.kind === 'app' ? u.appPlaceholder : u.placeholder) + '">' +
        '<button class="btn primary" type="submit">' + esc(u.checkBtn) + '</button></form><div class="preview" id="line-preview" aria-live="polite"></div>' + keyboard('line-input') + '</section>';
      h += ladderView();
    } else {
      h += solutionView();
    }
    return h;
  }

  function feedbackBox(res) {
    var u = ui();
    var cls = { correct: 'ok', done: 'ok', candidates: 'cand', wrong: 'bad' }[res.status] || 'info';
    var h = '<div class="feedback ' + cls + '" role="status">' + both(res.msg);
    if (res.exhibit && K.EXHIBITS[res.exhibit]) {
      h += '<details class="exhibit"><summary>' + esc(u.seeExhibit) + ' ' + esc(L(K.EXHIBITS[res.exhibit].name)) + '</summary><div class="inner">' + exhibitBody(res.exhibit, true) + '</div></details>';
    }
    var rf = S.p.refreshers && S.p.refreshers[0];
    if (res.status === 'wrong' && S.wrongCount >= 2 && rf) {
      h += '<details class="refresher"><summary>' + esc(u.needRefresher) + ' ' + esc(L(K.REFRESHERS[rf].name)) + '</summary><div class="inner">' + refresherBody(rf) + '</div></details>';
    }
    return h + '</div>';
  }

  function ladderView() {
    var u = ui(), p = S.p;
    var stepIdx = Math.min(S.progressIdx, Math.max(0, p.steps.length - 1));
    var next = p.steps[stepIdx];
    var rungs = [
      { title: u.rung1, body: both(p.nudge) },
      { title: u.rung2, body: both(p.method) },
      { title: u.rung3, body: next ? math(next.math) + '<div class="why">' + both({ en: next.en, es: next.es }) + '</div>' : esc(u.nextGeneric) },
      { title: u.rung4, body: '' }
    ];
    var h = '<section class="card no-print"><h2>' + esc(u.ladderTitle) + '</h2><ol class="ladder">';
    rungs.forEach(function (r, i) {
      var locked = i === 3 && !S.attempted;
      var open = S.rungs[i];
      h += '<li class="rung' + (open ? ' open' : '') + (locked ? ' locked' : '') + '"><button type="button" data-rung="' + i + '" aria-expanded="' + open + '"' + (locked ? ' aria-disabled="true"' : '') + '><span class="n">' + (i + 1) + '</span><span>' + esc(r.title) + (locked ? ' <span class="small">(' + esc(u.rung4Locked) + ')</span>' : '') + '</span></button>' +
        (open && i < 3 ? '<div class="body">' + r.body + '</div>' : '') + '</li>';
    });
    return h + '</ol></section>';
  }

  function solutionView() {
    var u = ui(), p = S.p;
    var h = '<section class="card"><h2>' + esc(u.solutionTitle) + '</h2>';
    h += S.shown ? '<p class="quiet">' + esc(u.shownSolution) + '</p>' : '<div class="celebrate">' + esc(u.youDidIt) + '</div>';
    if (p.steps.length) {
      h += '<ol class="steps">';
      p.steps.forEach(function (s) {
        h += '<li><div class="content">' + math(s.math) + '</div><div class="why">' + both(s) + '</div></li>';
      });
      h += '</ol>';
    }
    if (p.kind === 'app') {
      h += '<div class="answer-box"><div><span class="small quiet">' + esc(u.approx) + '</span><br><strong>' + esc(appAnswerText(p)) + '</strong></div></div>';
    } else {
      h += '<div class="answer-box">';
      if (p.exact) h += '<div><span class="small quiet">' + esc(u.exact) + '</span><br>' + math(p.exact) + '</div>';
      if (p.approx != null) h += '<div><span class="small quiet">' + esc(u.approx) + '</span><br>' + math('x = ' + p.approx) + '</div>';
      if (!p.exact && p.solutions.length) h += '<div><span class="small quiet">' + esc(u.approx) + '</span><br>' + math('x = ' + p.solutions.map(function (v) { return +v.toFixed(4); }).join(' or ')) + '</div>';
      h += '</div>';
    }
    var hadImpostor = (p.extraneous && p.extraneous.length) || p.type === 't3';
    h += '<div class="cond ' + (hadImpostor ? 'pink' : 'good') + '"><h3>' + (hadImpostor ? '⚠' : '✓') + ' ' + esc(u.conditionTitle) + '</h3>' + both(p.check) + '</div>';
    if (hadImpostor && K.EXHIBITS[13]) h += '<details class="exhibit"><summary>' + esc(u.seeExhibit) + ' ' + esc(L(K.EXHIBITS[13].name)) + '</summary><div class="inner">' + exhibitBody(13, true) + '</div></details>';
    h += '<div class="row no-print" style="margin-top:14px">';
    if (!p.generic) h += '<button class="btn primary" data-act="fresh">' + esc(u.fresh) + '</button><button class="btn" data-act="worksheet">' + esc(u.print) + '</button>';
    h += '<a class="btn" href="#">' + esc(u.another) + '</a></div></section>';
    return h;
  }
  function appAnswerText(p) {
    var v = p.answer;
    if (p.unit === '$') return '$' + P.money(v);
    return v.toFixed(p.decimals) + ' ' + (p.unit === 'years' ? L({ en: 'years', es: 'años' }) : p.unit);
  }

  function exhibitBody(id, compact) {
    var u = ui(), x = K.EXHIBITS[id];
    return '<div class="wrong-right"><div class="w"><span class="lbl">✗ ' + esc(u.wrongLabel) + '</span>' + prose(L(x.wrong)) + '</div><div class="r"><span class="lbl">✓ ' + esc(u.rightLabel) + '</span>' + prose(L(x.right)) + '</div></div>' +
      '<dl><dt>' + esc(u.feelsLabel) + '</dt><dd>' + both(x.feels) + '</dd><dt>' + esc(u.tryLabel) + '</dt><dd>' + both(x.tryIt) + '</dd><dt>' + esc(u.catchLabel) + '</dt><dd>' + both(x.catchIt) + '</dd></dl>' +
      (compact ? '' : '');
  }

  function museumView(focus) {
    var u = ui();
    var h = '<h1>' + esc(u.museumTitle) + '</h1><p>' + esc(u.museumIntro) + '</p>';
    Object.keys(K.EXHIBITS).forEach(function (id) {
      h += '<section class="card exhibit-card" id="exhibit-' + id + '"><span class="tag">#' + id + '</span><h2>' + esc(L(K.EXHIBITS[id].name)) + '</h2>' + exhibitBody(id) + '</section>';
    });
    h += '<p class="quiet">' + esc(u.moreExhibits) + ' ' + esc(L({ en: K.MORE_EXHIBITS.en.join(', ') + '.', es: K.MORE_EXHIBITS.es.join(', ') + '.' })) + '</p>';
    return h;
  }

  function refresherBody(id) {
    var u = ui(), r = K.REFRESHERS[id];
    var h = '<p>' + both(r.intro) + '</p><ul class="rules">';
    r.rules.forEach(function (rule, i) { h += '<li>' + math(rule) + '<div class="small quiet">' + esc(L({ en: r.ruleWords.en[i], es: r.ruleWords.es[i] })) + '</div></li>'; });
    h += '</ul><form class="quiz input-wrap" data-quiz="' + id + '" autocomplete="off"><label style="flex-basis:100%;font-weight:600">' + esc(u.quickCheck) + ': ' + prose(L(r.quiz.q)) + '</label>' +
      '<input class="line-input" style="flex:0 1 160px" aria-label="' + attr(u.quickCheck) + '"><button class="btn" type="submit">' + esc(u.checkAnswer) + '</button><div class="quiz-msg small" style="flex-basis:100%" aria-live="polite"></div></form>';
    return h;
  }
  function refreshView() {
    var u = ui();
    var h = '<h1>' + esc(u.refreshTitle) + '</h1><p>' + esc(u.refreshIntro) + '</p>';
    if (S && !S.finished) h += '<p><a class="btn small" href="#study">← ' + esc(u.backToProblem) + '</a></p>';
    Object.keys(K.REFRESHERS).forEach(function (id) {
      h += '<section class="card" id="refresh-' + id + '"><h2>' + esc(L(K.REFRESHERS[id].name)) + '</h2>' + refresherBody(id) + '</section>';
    });
    return h;
  }

  function settingsView() {
    var u = ui();
    function opt(v, cur, label) { return '<option value="' + v + '"' + (v === cur ? ' selected' : '') + '>' + attr(label) + '</option>'; }
    var h = '<h1>' + esc(u.settingsTitle) + '</h1><section class="card settings">' +
      '<label for="set-lang">' + esc(u.language) + '</label><select id="set-lang" data-set="lang">' + opt('en', settings.lang, 'English') + opt('es', settings.lang, 'Español') + opt('both', settings.lang, u.langBoth) + '</select>' +
      '<label for="set-size">' + esc(u.textSize) + '</label><select id="set-size" data-set="size">' + opt('normal', settings.size, u.normal) + opt('large', settings.size, u.large) + opt('larger', settings.size, u.larger) + '</select>' +
      '<label for="set-font">' + esc(u.fontLabel) + '</label><select id="set-font" data-set="font">' + opt('default', settings.font, u.fontDefault) + opt('lexend', settings.font, u.fontLexend) + '</select>' +
      '<label for="set-theme">' + esc(u.theme) + '</label><select id="set-theme" data-set="theme">' + opt('auto', settings.theme, u.auto) + opt('light', settings.theme, u.light) + opt('dark', settings.theme, u.dark) + '</select>' +
      '<div class="check-row"><input type="checkbox" id="set-words" data-set="words"' + (settings.words ? ' checked' : '') + '><label for="set-words" style="margin:0">' + esc(u.symbolsWords) + '</label></div>' +
      '</section><section class="card"><h2>' + esc(u.privacyTitle) + '</h2><p>' + esc(u.privacy) + '</p><p class="quiet small" id="offline-status">' + esc(u.installHint) + '</p>' +
      '<button class="btn" data-act="reset">' + esc(u.resetProgress) + '</button></section>';
    return h;
  }

  // Printable worksheet: same seed -> same problems, so the QR answer key matches.
  function worksheetView(type, seed, key) {
    var u = ui();
    P.setSeed(seed);
    var probs = [], seen = {};
    for (var i = 0, tries = 0; probs.length < 6 && tries < 60; tries++) { var q = P.make(type), id = q.prompt || q.story.en; if (!seen[id] || tries > 40) { seen[id] = 1; probs.push(q); } }
    P.setSeed(null);
    var t = P.TYPES.filter(function (x) { return x.id === type; })[0];
    var base = location.href.split('#')[0];
    var keyUrl = base + '#key/' + type + '/' + seed;
    var h = '<div class="row no-print" style="margin-bottom:10px"><a class="btn small" href="#">← ' + esc(u.home) + '</a>' + (key ? '' : '<button class="btn small primary" data-act="print">' + esc(u.printNow) + '</button>') + '</div>';
    h += '<section class="card sheet"><div class="sheet-head"><div><h1>' + esc(key ? u.worksheetKey : u.worksheetTitle) + '</h1><p>' + esc(L(t)) + ' · Open Door Math</p>' + (key ? '' : '<p>' + esc(u.worksheetName) + ': ______________________</p>') + '</div>';
    if (!key && typeof qrcode === 'function') {
      var qr = qrcode(0, 'M'); qr.addData(keyUrl); qr.make();
      h += '<div class="sheet-qr">' + qr.createSvgTag({ cellSize: 3, margin: 2, scalable: true }) + esc(u.worksheetScan) + '</div>';
    }
    h += '</div><ol class="' + (key ? 'key' : '') + '">';
    probs.forEach(function (p) {
      var q = p.kind === 'app' ? '<p class="story">' + prose(L(p.story)) + '</p>' : math(p.prompt);
      var a = '';
      if (key) a = '<div style="margin-top:4px"><strong>' + (p.kind === 'app' ? esc(appAnswerText(p)) : math(p.exact) + (p.approx != null ? ' ≈ ' + p.approx : '')) + '</strong></div>';
      h += '<li>' + q + a + '</li>';
    });
    h += '</ol></section>';
    return h;
  }

  // ---------- report a problem (nothing is sent; the student copies and sends it) ----------
  var REPO = 'https://github.com/khoe77/open-door-math/issues/new';
  function reportText() {
    var u = K.UI[mathLang()], t = [u.reportWhat, '', '', '---'];
    t.push(u.reportProblem + ': ' + (S ? (S.p.kind === 'app' ? S.p.story[mathLang()] : S.p.prompt) : u.reportNone));
    if (S && S.lines.length) { t.push(u.reportLines + ':'); S.lines.forEach(function (ln, i) { t.push((i + 1) + '. ' + ln.text + '  [' + ln.res.status + ']'); }); }
    t.push(u.reportLang + ': ' + settings.lang, 'Open Door Math 2');
    return t.join('\n');
  }
  function reportView() {
    var u = ui();
    return '<div class="row" style="margin-bottom:10px"><a class="btn small" href="#' + (S ? 'study' : '') + '">← ' + esc(S ? u.backToProblem : u.home) + '</a></div>' +
      '<section class="card"><h1>' + esc(u.reportTitle) + '</h1><p>' + esc(u.reportIntro) + '</p>' +
      '<textarea id="report-text" class="report-text" aria-label="' + attr(u.reportTitle) + '">' + raw(reportText()) + '</textarea>' +
      '<div class="row" style="margin-top:10px"><button class="btn primary" data-act="report-copy">' + esc(u.reportCopy) + '</button>' +
      '<a class="btn" id="report-gh" href="' + REPO + '" target="_blank" rel="noopener">' + esc(u.reportGithub) + '</a></div><p id="report-msg" role="status" style="margin-top:10px"></p></section>';
  }

  // ---------- render + routing ----------
  function render() {
    var hash = location.hash.replace(/^#/, '');
    var parts = hash.split('/');
    var view = parts[0] || 'home';
    var h;
    if (view === 'study') { h = studyView(); setNav(S ? '' : 'home'); }
    else if (view === 'museum') { h = museumView(parts[1]); setNav('museum'); }
    else if (view === 'refresh') { h = refreshView(); setNav('refresh'); }
    else if (view === 'settings') { h = settingsView(); setNav('settings'); }
    else if (view === 'report') { h = reportView(); setNav(''); }
    else if (view === 'worksheet' || view === 'key') { h = worksheetView(parts[1], +parts[2] || 1, view === 'key'); setNav(''); }
    else { h = homeView(); setNav('home'); }
    main.innerHTML = h;
    var li = document.getElementById('line-input');
    if (li && S && S.draft) { li.value = S.draft; updatePreview(li); }
    if (view === 'museum' && parts[1]) { var el = document.getElementById('exhibit-' + parts[1]); if (el) el.scrollIntoView(); }
    if (view === 'settings' && navigator.serviceWorker && navigator.serviceWorker.controller) {
      var st = document.getElementById('offline-status'); if (st) st.innerHTML = esc(ui().offlineReady) + ' ' + esc(ui().installHint);
    }
  }
  window.addEventListener('hashchange', function () { render(); main.focus({ preventScroll: true }); window.scrollTo(0, 0); });

  function updatePreview(input) {
    var pv = document.getElementById(input.id === 'own-input' ? 'own-preview' : 'line-preview');
    if (!pv) return;
    var v = input.value.trim();
    if (!v) { pv.innerHTML = ''; return; }
    var text = S && S.p.kind === 'app' && input.id === 'line-input' ? C.cleanNumbers(v) : v;
    var h = E.lineHTML(text, mathLang());
    pv.innerHTML = h == null ? '<span>' + esc(ui().cantRead) + '</span>' : esc(ui().preview) + ' <span class="math">' + h + '</span>';
  }

  // ---------- events ----------
  main.addEventListener('input', function (e) { if (e.target.classList.contains('line-input')) { updatePreview(e.target); if (e.target.id === 'line-input') keep(e.target.value); } });

  main.addEventListener('click', function (e) {
    var t = e.target.closest('button, a');
    if (!t) return;
    if (t.dataset.type) { startProblem(P.make(t.dataset.type)); return; }
    if (t.dataset.ins != null || t.dataset.act === 'back' || t.dataset.act === 'clear') {
      var group = t.closest('.keys'); var inp = document.getElementById(group.dataset.for);
      if (!inp) return;
      var s0 = inp.selectionStart == null ? inp.value.length : inp.selectionStart, s1 = inp.selectionEnd == null ? s0 : inp.selectionEnd;
      if (t.dataset.act === 'clear') { inp.value = ''; s0 = 0; }
      else if (t.dataset.act === 'back') { if (s0 === s1 && s0 > 0) s0--; inp.value = inp.value.slice(0, s0) + inp.value.slice(s1); }
      else {
        var ins = t.dataset.ins, caret = ins.length;
        if (ins.slice(-2) === '()') caret = ins.length - 1; // put the cursor inside ( )
        if (ins === 'x^') { ins = '^'; caret = 1; }
        inp.value = inp.value.slice(0, s0) + ins + inp.value.slice(s1); s0 = s0 + caret;
      }
      inp.focus(); try { inp.setSelectionRange(s0, s0); } catch (err) { /* ok */ }
      updatePreview(inp); if (inp.id === 'line-input') keep(inp.value);
      return;
    }
    var act = t.dataset.act;
    if (t.dataset.rung != null) {
      var i = +t.dataset.rung;
      if (i === 3) {
        if (!S.attempted) return;
        S.shown = true; S.finished = true; keep(); render(); return;
      }
      S.rungs[i] = !S.rungs[i]; keep(); render(); return;
    }
    if (act === 'speak' && S) {
      hush();
      (settings.lang === 'both' ? ['en', 'es'] : [settings.lang]).forEach(function (lang) {
        speak(S.p.kind === 'app' ? S.p.story[lang] : E.lineWords(S.p.prompt, lang), lang);
      });
      return;
    }
    if (act === 'report-copy') {
      var box = document.getElementById('report-text'), say = function (ok) { document.getElementById('report-msg').innerHTML = esc(ok ? ui().reportCopied : ui().reportManual); if (!ok) box.select(); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(box.value).then(function () { say(true); }, function () { say(false); });
      else say(false);
      return;
    }
    if (t.id === 'report-gh') { t.href = REPO + '?title=' + encodeURIComponent('Problem report') + '&body=' + encodeURIComponent(document.getElementById('report-text').value); return; }
    if (act === 'fresh' && S) { startProblem(P.make(S.p.type)); return; }
    if (act === 'worksheet' && S) { location.hash = '#worksheet/' + S.p.type + '/' + (1 + Math.floor(Math.random() * 999999)); return; }
    if (act === 'print') { try { window.print(); } catch (err) { /* printing blocked in this preview */ } return; }
    if (act === 'reset') { progress = {}; save('odm-progress', progress); S = null; save('odm-current', null); t.textContent = '✓'; return; }
  });

  main.addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target;
    if (f.id === 'own-form') {
      var v = document.getElementById('own-input').value.trim();
      var msg = document.getElementById('own-msg');
      if (!v) return;
      var p = P.fromText(v);
      if (p.error) { msg.innerHTML = '<div class="feedback bad">' + esc({ parse: ui().parseError, unsupported: ui().unsupported, manyLetters: ui().manyLetters, identity: ui().identity }[p.error] || ui().notEquation) + '</div>'; return; }
      startProblem(p); return;
    }
    if (f.id === 'line-form' && S) {
      var inp = document.getElementById('line-input'), text = inp.value.trim();
      if (!text) return;
      var res = C.check(S.p, text, S.lines.filter(function (ln) { return /^(correct|extra|candidates)$/.test(ln.res.status); }).map(function (ln) { return ln.text; }));
      S.lastRes = res;
      S.draft = res.status === 'parse' ? text : '';
      if (res.status !== 'parse') { S.lines.push({ text: S.p.kind === 'app' ? C.cleanNumbers(text) : text, res: res }); S.attempted = true; }
      if (res.status === 'correct') S.progressIdx++;
      if (res.status === 'wrong') S.wrongCount++;
      if (res.status === 'done') {
        S.finished = true;
        if (!S.p.generic) { progress[S.p.type] = (progress[S.p.type] || 0) + 1; save('odm-progress', progress); }
      }
      keep(); render();
      var ni = document.getElementById('line-input'); if (ni) ni.focus();
      return;
    }
    if (f.dataset.quiz) {
      var r = K.REFRESHERS[f.dataset.quiz], ans = f.querySelector('input').value.replace(/\s|\*/g, '').replace('²', '^2').toLowerCase();
      var ok = ans === r.quiz.answer.replace(/\s/g, '') || (r.quiz.answer === '-1' && /^(x=)?-1$/.test(ans));
      f.querySelector('.quiz-msg').innerHTML = '<span style="color:var(--' + (ok ? 'good' : 'bad') + ');font-weight:600">' + esc(ok ? ui().correct : ui().notQuite) + '</span>';
    }
  });

  main.addEventListener('change', function (e) {
    var k = e.target.dataset.set;
    if (!k) return;
    settings[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    save('odm-settings', settings); applySettings(); render();
  });

  // The language switch in the top bar changes the whole page at once and keeps what is typed.
  document.getElementById('lang-switch').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var typed = Array.prototype.map.call(main.querySelectorAll('input.line-input, textarea'), function (i) { return i.value; });
    hush();
    settings.lang = b.dataset.lang; save('odm-settings', settings); applySettings(); render();
    Array.prototype.forEach.call(main.querySelectorAll('input.line-input'), function (i, n) { if (typed[n]) { i.value = typed[n]; updatePreview(i); } });
  });

  // ---------- offline ----------
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () { /* still works online */ }); });
  }

  render();
})();
