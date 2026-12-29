/* Open Door Math: the screens. */
(function () {
  'use strict';
  var E = ODM.engine, P = ODM.problems, C = ODM.checker, K = ODM.content, G = ODM.graphs, PATH = ODM.path;
  var main = document.getElementById('main');

  // ---------- saved settings and progress (this browser only) ----------
  function load(key, dflt) { try { var v = JSON.parse(localStorage.getItem(key)); return v == null ? dflt : v; } catch (e) { return dflt; } }
  function save(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) { /* private mode: fine */ } }
  var settings = Object.assign({ lang: 'en', size: 'normal', font: 'default', theme: 'auto', words: false, level: 'medium', keys: null }, load('odm-settings', {}));
  if (P.LEVELS.indexOf(settings.level) < 0) settings.level = 'medium';
  var progress = PATH.migrate(load('odm-progress', {}));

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
  // POW is heard but not seen, so a screen reader says "5 to the power 4", not "54".
  function prose(s, lang) {
    lang = lang || mathLang();
    var sup = '<span class="sr">' + (lang === 'es' ? ' elevado a ' : ' to the power ') + '</span><sup>';
    var two = String(s).split(SEP);
    if (two.length > 1) return prose(two[0], 'en') + '<div class="es" lang="es">' + prose(two[1], 'es') + '</div>';
    var h = raw(s);
    h = h.replace(/log_(\d+|e)/g, 'log<sub>$1</sub>').replace(/log_([a-df-zA-Z])(?![a-zA-Z])/g, 'log<sub><i>$1</i></sub>');
    h = h.replace(/\^\(([^()]*(?:\([^()]*\)[^()]*)*)\)/g, sup + '$1</sup>');
    h = h.replace(/\^(-?[0-9a-zA-Z]+(?:\.[0-9]+)?)/g, sup + '$1</sup>');
    h = h.replace(/sqrt\(/g, '√(').replace(/ - /g, ' − ').replace(/(^|[\s(>])-(?=[\d(]|x\b)/g, '$1−');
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
    if (settings.lang === 'es') return prose(obj.es, 'es');
    var h = prose(obj.en, 'en');
    if (showBoth()) h += '<div class="es" lang="es">' + prose(obj.es, 'es') + '</div>';
    return h;
  }

  var kit = { esc: esc, attr: attr, L: L, both: both, math: math, prose: prose }; // what the graphs need from this file
  function say(text) { // for screen readers
    var el = document.getElementById('live'); el.textContent = '';
    setTimeout(function () { el.textContent = text; }, 60);
  }
  function plainText(html) { var d = document.createElement('div'); d.innerHTML = html; return d.textContent; }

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
  function startProblem(p, set) {
    S = { p: p, lines: [], rungs: [false, false, false, false], finished: false, shown: false, wrongCount: 0, lastRes: null, draft: '', set: set || null };
    keep();
    if (location.hash === '#study') render(); else location.hash = '#study';
  }

  // Keep the open problem on this device, so a refresh does not lose the work.
  var FORMAT = 3;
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

  var NAMES = {
    '^': { en: 'power', es: 'potencia' }, '^( )': { en: 'power with parentheses', es: 'potencia con paréntesis' }, '( )': { en: 'parentheses', es: 'paréntesis' },
    'e^x': { en: 'e to the x', es: 'e a la x' }, '=': { en: 'equals', es: 'igual' }, 'log': { en: 'log', es: 'logaritmo' }, 'log_b': { en: 'log with a base', es: 'logaritmo con base' },
    'ln': { en: 'natural log', es: 'logaritmo natural' }, '√': { en: 'square root', es: 'raíz cuadrada' }, '/': { en: 'divided by', es: 'entre' }, '−': { en: 'minus', es: 'menos' }, '+': { en: 'plus', es: 'más' }
  };
  // The math keys open only when asked, so the page stays short on a phone.
  function keysOpen() { return settings.keys == null ? !(window.matchMedia && window.matchMedia('(max-width: 640px)').matches) : !!settings.keys; }
  function keyboard(target) {
    var keys = [['x', 'x'], ['^', 'x^'], ['^( )', '^()'], ['( )', '()'], ['e', 'e'], ['e^x', 'e^x'], ['=', ' = '],
      ['log', 'log('], ['log_b', 'log_('], ['ln', 'ln('], ['√', 'sqrt('], ['/', '/'], ['−', '-'], ['+', '+']];
    var open = keysOpen(), id = 'keys-' + target;
    var h = '<button type="button" class="btn small keys-toggle" data-act="keys" aria-expanded="' + open + '" aria-controls="' + id + '">⌨ ' + esc(open ? ui().keysHide : ui().keysShow) + '</button>' +
      '<div class="keys" id="' + id + '" role="group" aria-label="' + attr(ui().keysLabel) + '" data-for="' + target + '"' + (open ? '' : ' hidden') + '>';
    h += '<div class="pad nums">';
    ['7', '8', '9', '4', '5', '6', '1', '2', '3', '0', '.', '*'].forEach(function (d) { h += '<button type="button" class="key num" data-ins="' + d + '"' + (d === '*' ? ' aria-label="' + attr(L({ en: 'times', es: 'por' })) + '">×' : (d === '.' ? ' aria-label="' + attr(L({ en: 'decimal point', es: 'punto decimal' })) + '">.' : '>' + d)) + '</button>'; });
    h += '</div><div class="pad ops">';
    var labels = { '^': 'x<sup>n</sup>', '^( )': 'x<sup>( )</sup>', 'e^x': 'e<sup>x</sup>', 'log_b': 'log<sub>b</sub>' };
    keys.forEach(function (k) { h += '<button type="button" class="key" data-ins="' + esc(k[1]) + '" aria-label="' + attr(L(NAMES[k[0]] || k[0])) + '">' + (labels[k[0]] || esc(k[0])) + '</button>'; });
var u = ui();
    h += '<button type="button" class="key wide" data-ins=" ' + (settings.lang === 'es' ? 'o' : 'or') + ' ">' + esc(u.orWord) + '</button><button type="button" class="key wide" data-act="back" aria-label="' + attr(u.backspace) + '">⌫</button><button type="button" class="key wide" data-act="clear">' + esc(u.clear) + '</button>';
    return h + '</div></div>';
  }

  function typeName(id) { var t = P.TYPES.filter(function (x) { return x.id === id; })[0]; return t ? L(t) : ''; }
  // How a student is doing with one type, in words: "2 on your own · 1 with the solution"
  function statusText(e) {
    var st = PATH.status(e);
    if (st === 'new') return '';
    var one = function (lang) {
      var u = K.UI[lang], parts = [];
      if (e.own) parts.push(e.own + ' ' + u.onOwn);
      if (e.hint) parts.push(e.hint + ' ' + u.withHint);
      if (e.shown) parts.push(e.shown + ' ' + u.withSolution);
      return (st === 'solid' ? '✓ ' + u.solid + ' · ' : '') + parts.join(' · ');
    };
    return settings.lang === 'both' ? pair(one('en'), one('es')) : one(mathLang());
  }
  function levelPicker() {
    var u = ui();
    var h = '<fieldset class="levels"><legend>' + esc(u.levelTitle) + '</legend>';
    P.LEVELS.forEach(function (lv) {
      h += '<label class="lv"><input type="radio" name="level" value="' + lv + '" data-set="level"' + (settings.level === lv ? ' checked' : '') + ' aria-describedby="level-help"><span>' + esc(u['level_' + lv]) + '</span></label>';
    });
    return h + '<p class="quiet small lv-help" id="level-help">' + esc(u['levelHelp_' + settings.level]) + ' ' + esc(u.levelNote) + '</p></fieldset>';
  }
  function pathCard() {
    var u = ui(), nx = PATH.nextUp(progress, P.TYPES.map(function (t) { return t.id; }));
    var h = '<section class="card path"><h2>' + esc(u.pathTitle) + '</h2>';
    h += '<p class="small">' + esc(nx.id ? u['why_' + nx.reason] : u.why_mixed) + '</p><div class="row">';
    if (nx.id) h += '<button class="btn primary small" data-type="' + nx.id + '">' + esc(u.reviewNext) + ': ' + esc(typeName(nx.id)) + '</button>';
    h += '<button class="btn small" data-act="mixed" aria-describedby="mixed-help">' + esc(u.mixedBtn) + '</button></div><p class="small quiet" id="mixed-help">' + esc(u.mixedHelp) + '</p>';
    return h + '</section>';
  }
  function homeView() {
    var u = ui();
    var h = '<div class="home">';
    h += '<section class="card hero"><h1>' + esc(u.tagline) + '</h1><p class="unit"><strong>' + esc(u.unitNow) + '</strong> ' + esc(u.unitMore) + '</p><ul class="promises">' +
      u.promises.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
      '<p class="small" style="margin-top:8px"><a href="#refresh/logs">' + esc(u.newToLogs) + '</a></p>' +
      (S && !S.finished ? '<p><a class="btn small" href="#study">' + esc(S.set ? u.keepGoingSet : u.keepGoing) + ' →</a></p>' : '') + '</section>';
    h += '<section class="card own"><h2>' + esc(u.ownTitle) + '</h2><p class="quiet small">' + esc(u.ownHelp) + '</p>' +
      '<form id="own-form" class="input-wrap" autocomplete="off"><label class="sr" for="own-input">' + esc(u.ownTitle) + '</label>' +
      '<input id="own-input" class="line-input" inputmode="text" autocapitalize="off" spellcheck="false" placeholder="log_3(x) + log_3(x - 8) = 2">' +
      '<button class="btn primary" type="submit">' + esc(u.ownGo) + '</button></form>' +
      '<div class="preview" id="own-preview" aria-live="polite"></div>' + keyboard('own-input') +
      '<div id="own-msg"></div></section>';
    h += '<div class="practice"><h2 class="section-label">' + esc(u.practiceTitle) + '</h2><p class="quiet small">' + esc(u.practiceHelp) + '</p>' + levelPicker() + '<div class="grid">';
    P.TYPES.forEach(function (t) {
      if (t.id === 'a1') h += '</div>' + pathCard() + '<h2 class="section-label">' + esc(u.storiesTitle) + '</h2><div class="grid">';
      var st = statusText(progress[t.id]);
      var ex = t.id[0] === 'a' ? '<span class="t-ex">' + esc(L({ en: t.example, es: t.exEs })) + '</span>' : '<span class="t-ex">' + math(t.example) + '</span>';
      h += '<button class="type' + (PATH.status(progress[t.id]) === 'solid' ? ' solid' : '') + '" data-type="' + t.id + '"><span class="t-name">' + esc(L(t)) + '</span>' + ex +
        (st ? '<span class="t-count">' + esc(st) + '</span>' : '') + '</button>';
    });
    h += '</div></div></div>';
    return h;
  }

  // "Mixed review: problem 2 of 6", in the chosen language(s)
  function setLabel(k, n) {
    var one = function (lang) { return K.UI[lang].setTitle + ': ' + K.UI[lang].problemWord + ' ' + k + ' ' + K.UI[lang].ofWord + ' ' + n; };
    return settings.lang === 'both' ? pair(one('en'), one('es')) : one(mathLang());
  }
  function lineLabel(key, n) { return settings.lang === 'both' ? pair(K.UI.en[key] + ' ' + n, K.UI.es[key] + ' ' + n) : K.UI[mathLang()][key] + ' ' + n; }

  function studyView() {
    if (!S) return homeView();
    var u = ui(), p = S.p;
    var h = '<div class="row no-print" style="margin-bottom:10px"><a class="btn small" href="#">← ' + esc(u.home) + '</a></div>';
    // Problem card
    // In a mixed review the type stays hidden until the problem is done: naming it is part of the skill.
    var hide = S.set && !S.finished;
    h += '<section class="card"><h1 class="p-title">' + esc(S.set ? setLabel(S.set.at + 1, S.set.ids.length) : L(p.title)) + '</h1>' +
      (hide ? '<p class="quiet small">' + esc(u.setHidden) + '</p>' : '') + (!p.own && p.kind !== 'app' && p.level && p.level !== 'medium' ? '<p class="level-tag small">' + esc(u['level_' + p.level]) + '</p>' : '');
    if (p.kind === 'app') h += '<p class="story">' + both(p.story) + '</p>';
    else h += '<div class="prompt">' + math(p.prompt) + '</div>' + (p.solutions.some(function (v) { return !Number.isInteger(v); }) ? '<p class="quiet small" style="text-align:center">' + esc(u.roundRule) + '</p>' : '');
    h += '<div class="row"><button class="btn small" data-act="speak">🔈 ' + esc(u.readAloud) + '</button>' +
      '<span class="small quiet">' + esc(u.readBook) + ' <a href="' + p.link.en + '" target="_blank" rel="noopener">' + esc(u.bookEn) + ' ' + esc(p.section) + '</a> · <a href="' + p.link.es + '" target="_blank" rel="noopener">' + esc(u.bookEs) + ' ' + esc(p.section) + '</a></span></div>';
    if (p.generic) h += '<div class="feedback info small">' + esc(p.solutions.length ? u.notSupported : u.noSolution) + '</div>';
    h += '</section>';

    // Work area
    if (!S.finished) {
      h += '<section class="card"><h2>' + esc(u.workTitle) + '</h2><p class="quiet small">' + esc(u.workHelp) + '</p>';
      if (S.lines.length) {
        h += '<ol class="lines" aria-label="' + attr(u.workTitle) + '">';
        S.lines.forEach(function (ln, i) {
          var cls = { correct: 'ok', done: 'ok', candidates: 'cand', wrong: 'bad', identity: 'cand', parse: 'cand', unknown: 'cand' }[ln.res.status] || 'cand';
          var mark = cls === 'ok' ? '✓' : (cls === 'bad' ? '✗' : '!'), n = i + 1;
          if (S.editing === i) {
            h += '<li class="' + cls + ' editing"><span class="mark" aria-hidden="true">' + mark + '</span><form class="edit-form input-wrap" data-edit-form="' + i + '" autocomplete="off">' +
              '<input class="line-input" id="edit-input" autocapitalize="off" spellcheck="false" value="' + raw(ln.text) + '" aria-label="' + attr(lineLabel('editLine', n)) + '">' +
              '<button class="btn small primary" type="submit">' + esc(u.saveLine) + '</button><button class="btn small" type="button" data-act="edit-cancel">' + esc(u.cancel) + '</button>' +
              (S.editMsg ? '<div class="small" style="flex-basis:100%" role="alert">' + both(S.editMsg) + '</div>' : '') + '</form></li>';
            return;
          }
          h += '<li class="' + cls + '"><span class="mark" aria-hidden="true">' + mark + '</span><div class="content">' + math(ln.text) + '</div>' +
            '<span class="line-tools"><button type="button" class="tool" data-edit="' + i + '" aria-label="' + attr(lineLabel('editLine', n)) + '" title="' + attr(lineLabel('editLine', n)) + '">✎</button>' +
            '<button type="button" class="tool" data-del="' + i + '" aria-label="' + attr(lineLabel('deleteLine', n)) + '" title="' + attr(lineLabel('deleteLine', n)) + '">✕</button></span></li>';
        });
        h += '</ol><p class="small" style="margin:6px 0 0"><button type="button" class="btn small" data-act="undo">↶ ' + esc(u.undoLine) + '</button></p>';
      }
      if (S.lastRes) h += feedbackBox(S.lastRes);
      h += '<form id="line-form" class="input-wrap" autocomplete="off" style="margin-top:10px">' +
        '<input id="line-input" class="line-input" autocapitalize="off" spellcheck="false" aria-label="' + attr(u.workTitle) + '" placeholder="' + attr(p.kind === 'app' ? u.appPlaceholder : u.placeholder) + '">' +
        '<button class="btn primary" type="submit">' + esc(u.checkBtn) + '</button></form>' + (S.answered ? '<p style="margin-top:8px"><button type="button" class="btn small" data-act="skip-why">' + esc(u.skipWhy) + '</button></p>' : '') + '<div class="preview" id="line-preview" aria-live="polite"></div>' + keyboard('line-input') + '</section>';
      // The hint ladder comes before the graph, so it is close at hand on a phone.
      h += ladderView() + videoCard(p.type);
      var pic = G.forProblem(p, false, kit);
      if (pic) h += '<details class="card pic no-print" data-pic' + (S.pic ? ' open' : '') + '><summary><h2>' + esc(p.kind === 'app' ? u.pictureTitle : u.graphTitle) + '</h2></summary>' + pic + '</details>';
    } else {
      h += solutionView();
    }
    return h;
  }

  function feedbackBox(res) {
    var u = ui();
    var cls = { correct: 'ok', done: 'ok', candidates: 'cand', wrong: 'bad' }[res.status] || 'info';
    var h = '<div class="feedback ' + cls + '">' + (S.answered && res.status === 'done' ? esc(ui().needWhy) : both(res.msg));
    if (res.exhibit && K.EXHIBITS[res.exhibit]) {
      h += '<details class="exhibit"><summary>' + esc(u.seeExhibit) + ' ' + esc(L(K.EXHIBITS[res.exhibit].name)) + '</summary><div class="inner">' + exhibitBody(res.exhibit, true) + '</div></details>';
    }
    var rf = S.p.refreshers && S.p.refreshers[0];
    if (res.status === 'wrong' && S.wrongCount >= 2 && rf) {
      h += '<details class="refresher"><summary>' + esc(u.needRefresher) + ' ' + esc(L(K.REFRESHERS[rf].name)) + '</summary><div class="inner">' + refresherBody(rf, true) + '</div></details>';
    }
    return h + '</div>';
  }

  function accepted() { return S.lines.filter(function (ln) { return /^(correct|extra|candidates)$/.test(ln.res.status); }).map(function (ln) { return ln.text; }); }
  // The full solution opens after real effort: a correct line, two different tries, or two hints.
  function unlocked() {
    var tries = {}; S.lines.forEach(function (ln) { if (ln.res.status !== 'identity') tries[ln.text.replace(/\s/g, '')] = 1; });
    return !!S.answered || accepted().length > 0 || Object.keys(tries).length >= 2 || (S.hints || []).filter(Boolean).length >= 2;
  }

  function ladderView() {
    var u = ui(), p = S.p;
    var done = accepted(), at = C.position(p, done), next = p.steps[Math.min(at + 1, p.steps.length - 1)];
    var where = at >= 0 ? u.stepOf : (done.length ? u.stepOwn : u.stepFirst);
    var rungs = [
      { title: u.rung1, body: both(p.nudge) },
      { title: u.rung2, body: both(p.method) + (p.refreshers && p.refreshers[0] && K.REFRESHERS[p.refreshers[0]] ? '<p class="small" style="margin-top:6px"><a href="#refresh/' + p.refreshers[0] + '">' + esc(u.refresherLink) + ' ' + esc(L(K.REFRESHERS[p.refreshers[0]].name)) + '</a></p>' : '') },
      { title: u.rung3, body: next ? '<p class="small quiet">' + esc(where) + '</p>' + math(next.math) + '<div class="why">' + both({ en: next.en, es: next.es }) + '</div>' : esc(u.nextGeneric) },
      { title: u.rung4, body: '' }
    ];
    var h = '<section class="card no-print"><h2>' + esc(u.ladderTitle) + '</h2><ol class="ladder">';
    rungs.forEach(function (r, i) {
      var locked = i === 3 && !unlocked();
      var open = S.rungs[i];
      h += '<li class="rung' + (open ? ' open' : '') + (locked ? ' locked' : '') + '"><button type="button" data-rung="' + i + '" aria-expanded="' + open + '"' + (locked ? ' aria-disabled="true"' : '') + '><span class="n">' + (i + 1) + '</span><span>' + esc(r.title) + (locked ? ' <span class="small">(' + esc(u.rung4Locked) + ')</span>' : '') + '</span></button>' +
        (open && i < 3 ? '<div class="body">' + r.body + '</div>' : '') + '</li>';
    });
    return h + '</ol></section>';
  }

  // The new line, with the pieces that differ from the line before it marked.
  function pieces(html) { return html.match(/<[^>]+>|&[a-z#0-9]+;|[0-9.]+|[A-Za-z]+|\s+|[^<]/g) || []; }
  function marked(before, now) {
    var a = before && E.lineHTML(before, mathLang()), b = E.lineHTML(now, mathLang());
    if (a == null || b == null) return math(now);
    // compare the visible pieces, remembering whether each one is raised or lowered
    var list = function (html) { var lvl = '', out = []; pieces(html).forEach(function (t) { if (t[0] === '<') { if (/^<su/.test(t)) lvl += t; else if (/^<\/su/.test(t)) lvl = lvl.slice(0, -5); out.push({ t: t, tag: true }); } else out.push({ t: t, key: t.trim() ? lvl + t : null }); }); return out; };
    var A = list(a).filter(function (q) { return q.key; }), Bn = list(b), B = Bn.filter(function (q) { return q.key; }), n = A.length, m = B.length, T = [], i, j;
    for (i = n; i >= 0; i--) { T[i] = []; for (j = m; j >= 0; j--) T[i][j] = i === n || j === m ? 0 : (A[i].key === B[j].key ? T[i + 1][j + 1] + 1 : Math.max(T[i + 1][j], T[i][j + 1])); }
    for (i = 0, j = 0; j < m;) { if (i < n && A[i].key === B[j].key) { B[j].same = true; i++; j++; } else if (i < n && T[i + 1][j] >= T[i][j + 1]) i++; else j++; }
    // On each side of the = sign, mark everything from the first change to the last one.
    var eqAt = B.findIndex(function (q) { return q.t === '='; }); if (eqAt < 0) eqAt = m;
    [[0, eqAt], [eqAt + 1, m]].forEach(function (r) {
      var first = -1, last = -1; for (var k = r[0]; k < r[1]; k++) if (!B[k].same) { if (first < 0) first = k; last = k; }
      if (last >= 0 && last + 1 < r[1] && /^[\u2212+\/-]$/.test(B[last].t)) last++; // a sign belongs to the number after it
      for (k = first; first >= 0 && k <= last; k++) B[k].same = false;
    });
    var out = Bn.map(function (q) { return q.tag || q.same || !q.key || q.t === '=' ? q.t : '<mark>' + q.t + '</mark>'; }).join('');
    return '<span class="math" role="math" aria-label="' + attr(E.lineWords(now, mathLang())) + '">' + out + '</span>' + (settings.words ? '<span class="words">' + raw(E.lineWords(now, mathLang())) + '</span>' : '');
  }
  // Play the worked solution one line at a time.
  var play = { at: -1, timer: null };
  function stopPlay() { clearInterval(play.timer); play.timer = null; }
  function showStep(at) {
    var lis = main.querySelectorAll('.steps li'), u = ui(), all = at < 0;
    play.at = all ? -1 : Math.max(0, Math.min(lis.length - 1, at));
    Array.prototype.forEach.call(lis, function (li, i) { li.hidden = !all && i > play.at; li.classList.toggle('now', !all && i === play.at); });
    if (!all && play.at === lis.length - 1) stopPlay();
    Array.prototype.forEach.call(main.querySelectorAll('[data-play]'), function (b) {
      var k = b.dataset.play;
      if (k === 'play') b.innerHTML = play.timer ? '❚❚ ' + esc(u.pause) : '▶ ' + esc(u.playSteps); else b.hidden = all;
      if (k === 'prev') b.disabled = play.at === 0; if (k === 'next') b.disabled = play.at === lis.length - 1;
    });
    var label = pair(K.UI.en.stepWord + ' ' + (play.at + 1) + ' ' + K.UI.en.ofWord + ' ' + lis.length, K.UI.es.stepWord + ' ' + (play.at + 1) + ' ' + K.UI.es.ofWord + ' ' + lis.length);
    if (settings.lang !== 'both') label = label.split(SEP)[settings.lang === 'es' ? 1 : 0];
    document.getElementById('play-at').innerHTML = all ? '' : esc(label) + (play.at ? '. ' + esc(u.changed) : '');
    if (!all) { var li = lis[play.at], mth = li.querySelector('.math'); say(plainText(attr(label)) + '. ' + (mth.getAttribute('aria-label') || '') + '. ' + li.querySelector('.why').textContent); if (li.scrollIntoView) li.scrollIntoView({ block: 'nearest' }); }
  }

  function solutionView() {
    var u = ui(), p = S.p;
    var h = '<section class="card"><h2 id="sol-title" tabindex="-1">' + esc(u.solutionTitle) + '</h2>' + (S.set ? '<p class="this-was"><strong>' + esc(u.thisWas) + '</strong> ' + esc(L(p.title)) + '</p>' : '');
    h += S.shown ? '<p class="quiet">' + esc(p.steps.length ? u.shownSolution : u.noSteps) + '</p>' : '<div class="celebrate">' + esc(S.skipped ? u.rightAnswer : u.youDidIt) + '</div>' + (p.steps.length ? '' : '<p class="quiet small">' + esc(u.noSteps) + '</p>');
    if (p.steps.length) {
      if (p.steps.length > 1) h += '<div class="player no-print" role="group" aria-label="' + attr(u.playSteps) + '"><button type="button" class="btn small" data-play="play">▶ ' + esc(u.playSteps) + '</button><button type="button" class="btn small" data-play="prev" hidden>' + esc(u.prev) + '</button><button type="button" class="btn small" data-play="next" hidden>' + esc(u.next) + '</button><button type="button" class="btn small" data-play="all" hidden>' + esc(u.showAll) + '</button><span class="small quiet" id="play-at"></span></div>';
      h += '<ol class="steps">';
      p.steps.forEach(function (s, i) {
        h += '<li><div class="content">' + marked(i ? p.steps[i - 1].math : (p.prompt || null), s.math) + '</div><div class="why">' + both(s) + '</div></li>';
      });
      h += '</ol>';
    }
    if (p.kind === 'app') {
      h += '<div class="answer-box"><div><span class="small quiet">' + esc(u.approx) + '</span><br><strong>' + esc(appAnswerText(p)) + '</strong></div></div>';
    } else {
      h += '<div class="answer-box">';
      if (p.exact) h += '<div><span class="small quiet">' + esc(u.exact) + '</span><br>' + math(p.exact) + '</div>';
      var vn = p.varName || 'x';
      if (p.approxList) h += '<div><span class="small quiet">' + esc(u.approx) + '</span><br>' + math(p.approxList.map(function (v) { return vn + ' = ' + v; }).join(' or ')) + '</div>';
      else if (p.approx != null) h += '<div><span class="small quiet">' + esc(u.approx) + '</span><br>' + math(vn + ' = ' + p.approx) + '</div>';
      if (!p.exact && p.solutions.length) h += '<div><span class="small quiet">' + esc(u.approx) + '</span><br>' + math(p.solutions.map(function (v) { return vn + ' = ' + +v.toPrecision(6); }).join(' or ')) + '</div>';
      h += '</div>';
    }
    var pic = G.forProblem(p, true, kit);
    var hadImpostor = (p.extraneous && p.extraneous.length) || p.type === 't3';
    h += '<div class="cond ' + (hadImpostor ? 'pink' : 'good') + '"><h3>' + (hadImpostor ? '⚠' : '✓') + ' ' + esc(u.conditionTitle) + '</h3>' + both(p.check) + '</div>';
    if (hadImpostor && K.EXHIBITS[13]) h += '<details class="exhibit"><summary>' + esc(u.seeExhibit) + ' ' + esc(L(K.EXHIBITS[13].name)) + '</summary><div class="inner">' + exhibitBody(13, true) + '</div></details>';
    if (pic) h += '<h3 style="margin-top:16px">' + esc(u.graphDone) + '</h3>' + pic;
    h += '<div class="row no-print" style="margin-top:14px">';
    if (S.set) h += S.set.at < S.set.ids.length - 1 ? '<button class="btn primary" data-act="set-next">' + esc(u.setNext) + ' →</button>' : '<a class="btn primary" href="#set">' + esc(u.setDone) + ' →</a>';
    else if (!p.generic) h += '<button class="btn primary" data-act="fresh">' + esc(u.fresh) + '</button><button class="btn" data-act="worksheet">' + esc(u.print) + '</button>';
    h += '<a class="btn" href="#">' + esc(S.set ? u.home : u.another) + '</a></div></section>';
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
      (compact ? '' : G.fixed(String(id), kit));
  }

  function museumView(focus) {
    var u = ui();
    var h = '<h1>' + esc(u.museumTitle) + '</h1><p>' + esc(u.museumIntro) + '</p><p class="quiet small">' + esc(u.museumCount) + '</p>';
    // Numbered within this unit, so the list does not look as if exhibits are missing.
    Object.keys(K.EXHIBITS).forEach(function (id, i) {
      h += '<section class="card exhibit-card" id="exhibit-' + id + '"><span class="tag">' + esc(u.exhibitWord) + ' ' + (i + 1) + '</span><h2>' + esc(L(K.EXHIBITS[id].name)) + '</h2>' + exhibitBody(id) + '</section>';
    });
    h += '<p class="quiet">' + esc(u.moreExhibits) + ' ' + esc(L({ en: K.MORE_EXHIBITS.en.join(', ') + '.', es: K.MORE_EXHIBITS.es.join(', ') + '.' })) + '</p>';
    return h;
  }

  function refresherBody(id, compact) {
    var u = ui(), r = K.REFRESHERS[id];
    var h = '<p>' + both(r.intro) + '</p><ul class="rules">';
    r.rules.forEach(function (rule, i) { h += '<li>' + math(rule) + '<div class="small quiet">' + prose(L({ en: r.ruleWords.en[i], es: r.ruleWords.es[i] })) + '</div></li>'; });
    return h + '</ul>' + (compact ? '' : G.fixed(id, kit)) + quizForm(id);
  }
  // One quick-check question at a time, with "Another question" to go through them all.
  var quizAt = {};
  function quizForm(id) {
    var u = ui(), r = K.REFRESHERS[id], i = quizAt[id] || 0, q = r.quiz[i], n = r.quiz.length;
    var count = settings.lang === 'both' ? pair(K.UI.en.quickCheck + ' (' + (i + 1) + ' ' + K.UI.en.ofWord + ' ' + n + ')', K.UI.es.quickCheck + ' (' + (i + 1) + ' ' + K.UI.es.ofWord + ' ' + n + ')') : K.UI[mathLang()].quickCheck + ' (' + (i + 1) + ' ' + K.UI[mathLang()].ofWord + ' ' + n + ')';
    return '<form class="quiz input-wrap" data-quiz="' + id + '" data-q="' + i + '" autocomplete="off"><label for="quiz-' + id + '" style="flex-basis:100%;font-weight:600">' + esc(count) + ': ' + prose(L(q.q)) + '</label>' +
      '<input class="line-input" id="quiz-' + id + '" style="flex:0 1 180px" autocapitalize="off" spellcheck="false"><button class="btn" type="submit">' + esc(u.checkAnswer) + '</button>' +
      (n > 1 ? '<button class="btn small" type="button" data-act="quiz-next" data-id="' + id + '">' + esc(u.anotherQuestion) + ' →</button>' : '') +
      '<div class="quiz-msg small" style="flex-basis:100%" aria-live="polite"></div></form>';
  }
  function refreshView() {
    var u = ui();
    var h = '<h1>' + esc(u.refreshTitle) + '</h1><p>' + esc(u.refreshIntro) + '</p>';
    if (S && !S.finished) h += '<p><a class="btn small" href="#study">← ' + esc(u.backToProblem) + '</a></p>';
    h += '<nav class="toc" aria-label="' + attr(u.refreshTitle) + '"><ul>' + Object.keys(K.REFRESHERS).map(function (id) { return '<li><a href="#refresh/' + id + '">' + esc(L(K.REFRESHERS[id].name)) + '</a></li>'; }).join('') + '</ul></nav>';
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
  // A worksheet or answer-key link that is cut off or mistyped gets a clear message.
  function badLinkView(key) {
    var u = ui();
    return '<section class="card"><h1>' + esc(key ? u.badKeyTitle : u.badSheetTitle) + '</h1><p>' + esc(u.badLink) + '</p><div class="row"><a class="btn primary" href="#">' + esc(u.home) + '</a></div></section>';
  }
  function worksheetView(type, seed, key, level) {
    var u = ui(), ok = P.sheetLink(type, seed, level);
    if (!ok) return badLinkView(key);
    seed = ok.seed; level = ok.level;
    P.setSeed(seed);
    var probs = [], seen = {};
    for (var i = 0, tries = 0; probs.length < 6 && tries < 60; tries++) { var q = P.make(type, { level: level }), id = q.prompt || q.story.en; if (!seen[id] || tries > 40) { seen[id] = 1; probs.push(q); } }
    P.setSeed(null);
    var t = P.TYPES.filter(function (x) { return x.id === type; })[0];
    var base = location.href.split('#')[0];
    var keyUrl = base + '#key/' + type + '/' + seed + (level !== 'medium' ? '/' + level : '');
    var h = '<div class="row no-print" style="margin-bottom:10px"><a class="btn small" href="#">← ' + esc(u.home) + '</a>' + (key ? '' : '<button class="btn small primary" data-act="print">' + esc(u.printNow) + '</button>') + '</div>';
    h += '<section class="card sheet"><div class="sheet-head"><div><h1>' + esc(key ? u.worksheetKey : u.worksheetTitle) + '</h1><p>' + esc(L(t)) + (t.id[0] === 't' ? ' · ' + esc(u['level_' + level]) : '') + ' · Open Door Math</p>' + (key ? '' : '<p>' + esc(u.worksheetName) + ': ______________________</p>') + '</div>';
    if (!key && typeof qrcode === 'function') {
      var qr = qrcode(0, 'M'); qr.addData(keyUrl); qr.make();
      h += '<div class="sheet-qr">' + qr.createSvgTag({ cellSize: 3, margin: 2, scalable: true }) + esc(u.worksheetScan) + '</div>';
    }
    h += '</div><ol class="' + (key ? 'key' : '') + '">';
    probs.forEach(function (p) {
      var q = p.kind === 'app' ? '<p class="story">' + prose(L(p.story)) + '</p>' : math(p.prompt);
      var a = '';
      if (key) a = '<div style="margin-top:4px"><strong>' + (p.kind === 'app' ? esc(appAnswerText(p)) : math(p.exact) + (p.approxList ? ' ≈ ' + p.approxList.join(', ') : (p.approx != null ? ' ≈ ' + p.approx : ''))) + '</strong></div>';
      h += '<li>' + q + a + '</li>';
    });
    h += '</ol></section>';
    return h;
  }

  // ---------- how a mixed review went ----------
  function setView() {
    var u = ui();
    if (!S || !S.set) return homeView();
    var set = S.set, h = '<div class="row" style="margin-bottom:10px"><a class="btn small" href="#">← ' + esc(u.home) + '</a></div><section class="card"><h1>' + esc(u.setSummary) + '</h1><ol class="set-list">';
    set.ids.forEach(function (id, i) {
      var r = set.results[i], icon = r === 'own' ? '✓' : (r === 'hint' ? '◐' : (r === 'shown' ? '○' : '·'));
      h += '<li class="set-' + (r || 'open') + '"><span class="mark" aria-hidden="true">' + icon + '</span><span><strong>' + esc(typeName(id)) + '</strong><br><span class="small">' + esc(r ? u['outcome_' + r] : u.outcome_open) + '</span></span></li>';
    });
    h += '</ol>';
    var nx = PATH.nextUp(progress, P.TYPES.map(function (t) { return t.id; }));
    var own = set.results.filter(function (r) { return r === 'own'; }).length;
    h += '<p>' + esc(L({ en: own + ' of ' + set.ids.length + ' on your own.', es: own + ' de ' + set.ids.length + ' por tu cuenta.' })) + '</p>';
    if (nx.id) h += '<p>' + esc(u['why_' + nx.reason]) + '</p>';
    h += '<div class="row">' + (nx.id ? '<button class="btn primary" data-type="' + nx.id + '">' + esc(u.reviewNext) + ': ' + esc(typeName(nx.id)) + '</button>' : '') + '<button class="btn" data-act="mixed">' + esc(u.mixedAgain) + '</button></div></section>';
    return h;
  }

  // ---------- report a problem (nothing is sent; the student copies and sends it) ----------
  var REPO = 'https://github.com/khoe77/open-door-math/issues/new';
  function reportText() {
    var u = K.UI[mathLang()], t = [u.reportWhat, '', '', '---'];
    t.push(u.reportProblem + ': ' + (S ? (S.p.kind === 'app' ? S.p.story[mathLang()] : S.p.prompt) : u.reportNone));
    if (S && S.lines.length) { t.push(u.reportLines + ':'); S.lines.forEach(function (ln, i) { t.push((i + 1) + '. ' + ln.text + '  [' + ln.res.status + ']'); }); }
    t.push(u.reportLang + ': ' + settings.lang, 'Open Door Math 4');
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
    var ub = document.getElementById('update'); if (ub && !ub.hidden && waitingWorker) showUpdate(waitingWorker); // in the chosen language
    var hash = location.hash.replace(/^#/, ''); jump = null;
    var parts = hash.split('/');
    var view = parts[0] || 'home';
    var h;
    stopPlay(); G.reset();
    if (view === 'study') { h = studyView(); setNav(S ? '' : 'home'); }
    else if (view === 'museum') { h = museumView(parts[1]); setNav('museum'); }
    else if (view === 'refresh') { h = refreshView(); setNav('refresh'); }
    else if (view === 'settings') { h = settingsView(); setNav('settings'); }
    else if (view === 'report') { h = reportView(); setNav(''); }
    else if (view === 'set') { h = setView(); setNav(''); }
    else if (view === 'worksheet' || view === 'key') { h = worksheetView(parts[1], parts[2], view === 'key', parts[3]); setNav(''); }
    else { h = homeView(); setNav('home'); }
    main.innerHTML = h;
    G.wire(main, kit);
    var ttl = main.querySelector('h1');
    document.title = (view === 'home' || !ttl ? '' : plainText(ttl.innerHTML.replace(/<span class="es2".*$/, '')) + ' - ') + 'Open Door Math';
    var li = document.getElementById('line-input');
    if (li && S && S.draft) { li.value = S.draft; updatePreview(li); }
    if ((view === 'museum' || view === 'refresh') && parts[1]) { var el = document.getElementById((view === 'museum' ? 'exhibit-' : 'refresh-') + parts[1]); if (el) { el.scrollIntoView(); el.setAttribute('tabindex', '-1'); jump = el; } }
    if (view === 'settings' && navigator.serviceWorker && navigator.serviceWorker.controller) {
      var st = document.getElementById('offline-status'); if (st) st.innerHTML = esc(ui().offlineReady) + ' ' + esc(ui().installHint);
    }
  }
  var jump = null; // a section the link pointed to, such as one refresher
  window.addEventListener('hashchange', function () { render(); if (jump) { jump.focus({ preventScroll: true }); jump.scrollIntoView(); } else { main.focus({ preventScroll: true }); window.scrollTo(0, 0); } });

  function updatePreview(input) {
    var pv = document.getElementById(input.id === 'own-input' ? 'own-preview' : 'line-preview');
    if (!pv) return;
    var v = input.value.trim();
    if (!v) { pv.innerHTML = ''; return; }
    var text = S && S.p.kind === 'app' && input.id === 'line-input' ? C.cleanNumbers(v) : v;
    var h = E.lineHTML(text, mathLang());
    pv.innerHTML = h == null ? '<span>' + esc(ui().cantRead) + '</span>' : esc(ui().preview) + ' <span class="math">' + h + '</span>';
  }

  function finish() {
    S.finished = true; S.draft = ''; S.editing = null; keep(); play.at = -1; render();
    var t = document.getElementById('sol-title'); if (t) t.focus();
  }
  // How the problem went: on your own, with a hint, or with the full solution. It feeds "what to review next".
  function complete(outcome) {
    if (!S.recorded && !S.p.generic) { PATH.record(progress, S.p.type, outcome); save('odm-progress', progress); }
    if (S.set) S.set.results[S.set.at] = outcome;
    S.recorded = true;
    finish();
  }
  function outcome() { return S.shown ? 'shown' : ((S.hints && S.hints[2]) || S.skipped ? 'hint' : 'own'); }
  // Check every line again, in order, after one is changed or taken away.
  function recheck() {
    var past = [];
    S.wrongCount = 0;
    S.lines.forEach(function (ln) {
      ln.res = C.check(S.p, ln.text, past);
      if (ln.res.status === 'wrong') S.wrongCount++;
      if (/^(correct|extra|candidates)$/.test(ln.res.status)) past.push(ln.text);
    });
    S.lastRes = S.lines.length ? S.lines[S.lines.length - 1].res : null;
    S.answered = S.lines.some(function (ln) { return ln.res.status === 'done'; });
  }
  // After a line is checked: a bare answer asks for one line of work; a worked answer finishes.
  function afterLine(text, res) {
    var worked = accepted().length > 0;
    if (res.status === 'done' && !worked && !C.showsWork(text) && (S.p.kind === 'app' || S.p.solutions.length)) { S.answered = true; return false; }
    if (res.status === 'done' || (S.answered && /^(correct|candidates)$/.test(res.status))) { complete(outcome()); say(attr(ui().youDidIt)); return true; }
    return false;
  }
  function startSet() {
    var set = { ids: PATH.mixedSet(progress), at: 0, level: settings.level, results: [] };
    startProblem(P.make(set.ids[0], { level: set.level }), set);
  }

  // ---------- events ----------
  main.addEventListener('input', function (e) { if (e.target.classList.contains('line-input')) { updatePreview(e.target); if (e.target.id === 'line-input') keep(e.target.value); } });

  main.addEventListener('input', function (e) { if (e.target.dataset.graph) G.probe(e.target, kit); });
  // drag on a graph: moves its slider
  var dragging = null;
  function drag(e) { var i = G.dragTo(dragging, e.clientX); if (i) G.probe(i, kit); }
  main.addEventListener('pointerdown', function (e) { var g = e.target.closest && e.target.closest('svg[data-drag]'); if (g) { dragging = g; drag(e); } });
  window.addEventListener('pointermove', function (e) { if (dragging) drag(e); });
  ['pointerup', 'pointercancel'].forEach(function (n) { window.addEventListener(n, function () { dragging = null; }); });
  main.addEventListener('toggle', function (e) { if (S && e.target.hasAttribute && e.target.hasAttribute('data-pic')) { S.pic = e.target.open; keep(); } }, true);

  main.addEventListener('click', function (e) {
    var t = e.target.closest('button, a');
    if (!t) return;
    if (t.dataset.type) { startProblem(P.make(t.dataset.type, { level: settings.level })); return; }
    if (t.dataset.act === 'keys') {
      settings.keys = t.getAttribute('aria-expanded') !== 'true'; save('odm-settings', settings);
      Array.prototype.forEach.call(main.querySelectorAll('.keys-toggle'), function (b) { b.setAttribute('aria-expanded', String(settings.keys)); b.innerHTML = '⌨ ' + esc(settings.keys ? ui().keysHide : ui().keysShow); });
      Array.prototype.forEach.call(main.querySelectorAll('.keys'), function (k) { k.hidden = !settings.keys; });
      return;
    }
    if (t.dataset.act === 'mixed') { startSet(); return; }
    if (t.dataset.act === 'set-next' && S && S.set) { var st = S.set; st.at++; startProblem(P.make(st.ids[st.at], { level: st.level }), st); return; }
    if (t.dataset.act === 'quiz-next') { var qid = t.dataset.id; quizAt[qid] = ((quizAt[qid] || 0) + 1) % K.REFRESHERS[qid].quiz.length; var form = t.closest('form'); form.outerHTML = quizForm(qid); var nf = main.querySelector('form[data-quiz="' + qid + '"] input'); if (nf) nf.focus(); return; }
    if (S && !S.finished && (t.dataset.edit != null || t.dataset.del != null || t.dataset.act === 'undo' || t.dataset.act === 'edit-cancel')) {
      if (t.dataset.edit != null) { S.editing = +t.dataset.edit; S.editMsg = null; }
      else if (t.dataset.act === 'edit-cancel') { S.editing = null; S.editMsg = null; }
      else {
        var at = t.dataset.del != null ? +t.dataset.del : S.lines.length - 1;
        if (at < 0) return;
        S.lines.splice(at, 1); S.editing = null; recheck();
        say(attr(lineLabel('lineDeleted', at + 1)));
      }
      keep(); render();
      var focusTo = document.getElementById(S.editing != null ? 'edit-input' : 'line-input'); if (focusTo) focusTo.focus();
      return;
    }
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
    if (t.dataset.play) {
      var k = t.dataset.play;
      if (k === 'play') {
        if (play.timer) { stopPlay(); showStep(play.at); return; }
        var last = main.querySelectorAll('.steps li').length - 1, from = play.at < 0 || play.at >= last ? 0 : play.at + 1;
        play.timer = setInterval(function () { showStep(play.at + 1); }, 4500);
        showStep(from);
      } else { stopPlay(); showStep(k === 'all' ? -1 : play.at + (k === 'next' ? 1 : -1)); if (t.disabled || t.hidden) main.querySelector('[data-play="play"]').focus(); }
      return;
    }
    if (act === 'skip-why' && S) { S.skipped = true; complete('hint'); return; }
    if (t.dataset.rung != null) {
      var i = +t.dataset.rung;
      if (i === 3) {
        if (!unlocked()) { say(attr(ui().rung4Locked)); return; }
        S.shown = true; complete('shown'); return;
      }
      S.rungs[i] = !S.rungs[i]; if (S.rungs[i]) { S.hints = S.hints || []; S.hints[i] = true; }
      keep(); render();
      var again = main.querySelector('[data-rung="' + i + '"]'); if (again) again.focus({ preventScroll: true });
      return;
    }
    if (act === 'speak' && S) {
      hush();
      (settings.lang === 'both' ? ['en', 'es'] : [settings.lang]).forEach(function (lang) {
        speak(S.p.kind === 'app' ? S.p.story[lang] : E.lineWords(S.p.prompt, lang), lang);
      });
      return;
    }
    if (act === 'report-copy') {
      var box = document.getElementById('report-text'), tell = function (ok) { document.getElementById('report-msg').innerHTML = esc(ok ? ui().reportCopied : ui().reportManual); if (!ok) box.select(); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(box.value).then(function () { tell(true); }, function () { tell(false); });
      else tell(false);
      return;
    }
    if (t.id === 'report-gh') { t.href = REPO + '?title=' + encodeURIComponent('Problem report') + '&body=' + encodeURIComponent(document.getElementById('report-text').value); return; }
    if (act === 'fresh' && S) { startProblem(P.make(S.p.type, { level: S.p.own ? settings.level : (S.p.level || settings.level) })); return; }
    if (act === 'worksheet' && S) { var lv = S.p.own ? settings.level : (S.p.level || 'medium'); location.hash = '#worksheet/' + S.p.type + '/' + (1 + Math.floor(Math.random() * 999999)) + (lv !== 'medium' && S.p.kind !== 'app' ? '/' + lv : ''); return; }
    if (act === 'print') { try { window.print(); } catch (err) { /* printing blocked in this preview */ } return; }
    if (act === 'reset') { progress = PATH.migrate({}); save('odm-progress', progress); S = null; save('odm-current', null); t.textContent = '✓'; return; }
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
      var res = C.check(S.p, text, accepted());
      S.lastRes = res;
      S.draft = res.status === 'parse' ? text : '';
      if (res.status !== 'parse') { S.lines.push({ text: S.p.kind === 'app' ? C.cleanNumbers(text) : text, res: res }); }
      if (res.status === 'wrong') S.wrongCount++;
      // A bare answer is not finished until one line shows the thinking.
      if (afterLine(text, res)) return;
      if (/^(correct|extra|candidates)$/.test(res.status)) S.rungs[2] = false; // the next step is a new hint: let the student ask for it
      keep(); render();
      say(S.answered && res.status === 'done' ? attr(ui().needWhy) : attr(L(res.msg)));
      var ni = document.getElementById('line-input'); if (ni) ni.focus();
      return;
    }
    if (f.dataset.editForm != null) {
      var k = +f.dataset.editForm, v2 = document.getElementById('edit-input').value.trim();
      if (!v2) return;
      var test = C.check(S.p, v2, []);
      if (test.status === 'parse') { S.editMsg = test.msg; keep(); render(); var ei = document.getElementById('edit-input'); if (ei) { ei.value = v2; ei.focus(); } return; }
      S.lines[k].text = S.p.kind === 'app' ? C.cleanNumbers(v2) : v2; S.editing = null; S.editMsg = null; recheck();
      var mine = S.lines[k].res;
      S.lastRes = mine;
      if (k === S.lines.length - 1 && afterLine(v2, mine)) return;
      keep(); render(); say(attr(L(mine.msg)));
      var back = document.getElementById('line-input'); if (back) back.focus();
      return;
    }
    if (f.dataset.quiz) {
      var r = K.REFRESHERS[f.dataset.quiz], q = r.quiz[+f.dataset.q || 0], box = f.querySelector('.quiz-msg');
      var ok = K.checkQuiz(q, f.querySelector('input').value);
      if (ok == null) return;
      f.dataset.tries = (+f.dataset.tries || 0) + 1;
      var why = ok || +f.dataset.tries >= 2 ? '<div style="margin-top:4px">' + (ok ? '' : esc(ui().answerWas) + ' ' + prose(q.answer) + '. ') + both(q.why) + '</div>' : '';
      box.innerHTML = '<span style="color:var(--' + (ok ? 'good' : 'bad') + ');font-weight:600">' + esc(ok ? ui().correct : ui().notQuite) + '</span>' + why;
    }
  });

  main.addEventListener('change', function (e) {
    var k = e.target.dataset.set;
    if (!k) return;
    settings[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    save('odm-settings', settings); applySettings(); render();
    var again = main.querySelector(k === 'level' ? 'input[name="level"]:checked' : '[data-set="' + k + '"]'); if (again) again.focus();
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
  // ---------- A short video per equation type (17-20) ----------
  // Hidden until a video exists. Nothing is downloaded until the student taps Play; offline, a message says so.
  function videoCard(type) {
    var v = K.videoFor(type); if (!v) return '';
    var u = ui();
    return '<section class="card video no-print" data-video="' + attr(type) + '"><h2>' + esc(u.videoTitle) + (v.minutes ? ' <span class="small quiet">(' + v.minutes + ' ' + esc(u.videoMinutes) + ')</span>' : '') + '</h2>' +
      '<div class="video-box"><button type="button" class="btn primary" data-act="video-play" data-video-type="' + attr(type) + '">▶ ' + esc(u.videoPlay) + '</button><p class="small quiet">' + esc(u.videoNote) + '</p></div>' +
      '<p class="video-msg small" role="status"></p>' +
      '<details class="video-transcript"><summary>' + esc(u.videoTranscript) + '</summary>' + both(v.transcript) + '</details></section>';
  }
  function playVideo(type, btn) {
    var v = K.videoFor(type), card = btn.closest('.video'), msg = card.querySelector('.video-msg'), u = ui();
    if (!navigator.onLine) { msg.innerHTML = esc(u.videoOffline); return; }
    var es = settings.lang === 'es';
    var tracks = '<track kind="captions" srclang="en" label="English" src="' + attr(v.captions.en) + '"' + (es ? '' : ' default') + '>' +
      '<track kind="captions" srclang="es" label="Español" src="' + attr(v.captions.es) + '"' + (es ? ' default' : '') + '>';
    var box = card.querySelector('.video-box');
    box.innerHTML = '<video controls playsinline preload="metadata" src="' + attr(v.src) + '"' + (v.poster ? ' poster="' + attr(v.poster) + '"' : '') + '>' + tracks + '</video>';
    var vid = box.querySelector('video');
    vid.addEventListener('error', function () { msg.innerHTML = esc(navigator.onLine ? u.videoFailed : u.videoOffline); }, true);
    var p = vid.play && vid.play(); if (p && p.catch) p.catch(function () { /* the student can press play */ });
    vid.focus();
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-act="video-play"]');
    if (b) playVideo(b.dataset.videoType, b);
  });
  window.addEventListener('offline', function () { Array.prototype.forEach.call(document.querySelectorAll('.video .video-msg'), function (m) { if (m.closest('.video').querySelector('video')) m.innerHTML = esc(ui().videoOffline); }); });

  // ---------- "New version ready" (51) ----------
  // A new version waits in the background until the student taps Refresh. Before reloading, everything
  // typed but not yet checked is put aside, then put back after the reload, so no work is lost.
  var waitingWorker = null, refreshAsked = false; // refreshAsked: Refresh was tapped in this tab
  function showUpdate(worker) {
    waitingWorker = worker;
    var box = document.getElementById('update'); if (!box) return;
    var u = ui();
    box.innerHTML = '<span>' + prose(L({ en: K.UI.en.updateReady, es: K.UI.es.updateReady })) + '</span>' +
      '<button type="button" class="btn small primary" data-act="update-now">' + esc(u.updateBtn) + '</button>' +
      '<button type="button" class="btn small" data-act="update-later">' + esc(u.updateLater) + '</button>';
    box.hidden = false;
  }
  function putAside() {
    var aside = { hash: location.hash, at: window.scrollY, fields: {} };
    Array.prototype.forEach.call(document.querySelectorAll('#main input[id]'), function (inp) { if (inp.type !== 'radio' && inp.value) aside.fields[inp.id] = inp.value; });
    var li = document.getElementById('line-input'); if (li) keep(li.value); else keep();
    try { sessionStorage.setItem('odm-aside', JSON.stringify(aside)); } catch (e) { /* private mode: the open problem is still kept */ }
  }
  function putBack() {
    var aside = null;
    try { aside = JSON.parse(sessionStorage.getItem('odm-aside') || 'null'); sessionStorage.removeItem('odm-aside'); } catch (e) { aside = null; }
    if (!aside || aside.hash !== location.hash) return;
    Object.keys(aside.fields || {}).forEach(function (id) { var inp = document.getElementById(id); if (inp && !inp.value) { inp.value = aside.fields[id]; if (inp.classList.contains('line-input')) updatePreview(inp); } });
    if (aside.at) window.scrollTo(0, aside.at);
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-act="update-now"], [data-act="update-later"]');
    if (!b) return;
    var box = document.getElementById('update');
    if (b.dataset.act === 'update-later') { box.hidden = true; return; }
    putAside();
    if (waitingWorker) { refreshAsked = true; waitingWorker.postMessage({ type: 'odm-refresh' }); } else location.reload();
  });
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    var reloading = false;
    // Only the tab where Refresh was tapped reloads. Other open tabs keep their work; their own Refresh then
    // saves and does a plain reload, because the new version is already in charge.
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (refreshAsked && !reloading) { reloading = true; location.reload(); return; }
      waitingWorker = null;
    });
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').then(function (reg) {
        if (reg.waiting && navigator.serviceWorker.controller) showUpdate(reg.waiting);
        reg.addEventListener('updatefound', function () {
          var w = reg.installing; if (!w) return;
          w.addEventListener('statechange', function () { if (w.state === 'installed' && navigator.serviceWorker.controller) showUpdate(w); });
        });
        // look for a new version when the student comes back to the tab, at most once an hour
        var last = Date.now();
        document.addEventListener('visibilitychange', function () { if (!document.hidden && Date.now() - last > 3600000) { last = Date.now(); reg.update().catch(function () {}); } });
      }).catch(function () { /* still works online */ });
    });
  }

  render();
  putBack();
})();
