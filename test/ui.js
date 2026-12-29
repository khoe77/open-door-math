// Browser checks for the screens (Round 3 ease-of-use items). Needs Playwright with Chromium:
//   node test/ui.js
// It starts its own small web server on port 8766, so nothing else is needed.
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { console.log('Playwright is not installed here, so the browser checks were skipped.'); process.exit(0); }
let swExtra = ''; // a test changes this to publish a "new version"
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  const file = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!file.startsWith(ROOT) || !fs.existsSync(file)) { res.writeHead(404); return res.end(); }
  if (swExtra && file.endsWith('index.html')) { res.writeHead(200, { 'Content-Type': 'text/html' }); return res.end(fs.readFileSync(file, 'utf8').replace('</body>', '<!-- new version -->\n</body>')); }
  if (file.endsWith('sw.js')) { res.writeHead(200, { 'Content-Type': 'text/javascript', 'Cache-Control': 'no-cache' }); return res.end(fs.readFileSync(file, 'utf8').replace(/var CACHE = '([^']+)'/, (m, c) => "var CACHE = '" + c + (swExtra ? '-test' + swExtra.length : '') + "'") + swExtra); } // a new version has a new name, as the real site's must
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' }); fs.createReadStream(file).pipe(res);
}).listen(8766);
const URL = 'http://localhost:8766/';
let fails = 0, n = 0;
function ok(name, cond, extra) { n++; if (!cond) { fails++; console.log('FAIL', name, extra === undefined ? '' : extra); } }

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const open = async (w, lang) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: 844 }, serviceWorkers: 'block' });
    if (lang) await ctx.addInitScript(l => { if (!sessionStorage.odmTest) { localStorage.setItem('odm-settings', JSON.stringify({ lang: l })); sessionStorage.odmTest = 1; } }, lang);
    const pg = await ctx.newPage();
    pg.on('pageerror', e => errors.push(String(e))); pg.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await pg.goto(URL); await pg.waitForSelector('.type');
    return pg;
  };
  const pg = await open(390);
  // 37: on a phone, practice is on the first screen and the keys are folded away
  ok('37 first practice type on the first screen', await pg.$eval('.type', e => e.getBoundingClientRect().top) < 844);
  ok('37 practice before "type your own" on a phone', await pg.$eval('.practice', e => e.getBoundingClientRect().top) < await pg.$eval('.own', e => e.getBoundingClientRect().top));
  ok('37 math keys folded on a phone', await pg.$eval('.keys', e => e.hidden));
  // 31: a level, then a type
  await pg.click('input[value="exam"]'); await pg.click('[data-type="t6"]'); await pg.waitForSelector('#line-input');
  ok('31 exam level shown', /Exam/.test(await pg.$eval('.level-tag', e => e.textContent)));
  ok('37 hint ladder before the graph', await pg.$eval('.ladder', e => e.getBoundingClientRect().top) < await pg.$eval('details.pic', e => e.getBoundingClientRect().top));
  // 28 + 38: a typed problem, then edit and delete lines
  await pg.goto(URL + '#'); await pg.fill('#own-input', 'log_2(x+1) + log_2(x-1) = 3'); await pg.click('#own-form button[type=submit]'); await pg.waitForSelector('#line-input');
  for (const l of ['(x+1)(x-1) = 8', 'x^2 - 1 = 9', 'x^2 = 9']) { await pg.fill('#line-input', l); await pg.press('#line-input', 'Enter'); }
  ok('38 a wrong line is marked', (await pg.$$eval('.lines li', ls => ls.map(l => l.className))).join() === 'ok,bad,ok');
  await pg.click('[data-edit="1"]'); await pg.fill('#edit-input', 'x^2 - 1 = 8'); await pg.press('#edit-input', 'Enter');
  ok('38 edited line is checked again', (await pg.$$eval('.lines li', ls => ls.map(l => l.className))).join() === 'ok,ok,ok');
  await pg.click('[data-del="2"]'); ok('38 delete', (await pg.$$eval('.lines li', ls => ls.length)) === 2);
  await pg.click('[data-act="undo"]'); ok('38 undo', (await pg.$$eval('.lines li', ls => ls.length)) === 1);
  // 39: number keys
  await pg.click('[data-act="keys"]'); ok('39 keys open', !(await pg.$eval('#keys-line-input', e => e.hidden)));
  await pg.fill('#line-input', ''); for (const k of ['x', '=', '3']) await pg.click(`#keys-line-input [data-ins="${k === '=' ? ' = ' : k}"]`);
  ok('39 typed with the keys', await pg.$eval('#line-input', e => e.value) === 'x = 3');
  await pg.press('#line-input', 'Enter'); await pg.waitForSelector('#sol-title');
  ok('28 worked steps for a typed problem', (await pg.$$eval('.steps li', l => l.length)) >= 5);
  // 31: mixed review hides the type until it is done
  await pg.goto(URL + '#'); await pg.click('[data-act="mixed"]'); await pg.waitForSelector('.p-title');
  ok('31 mixed review title', /Mixed review: problem 1 of 6/.test(await pg.$eval('.p-title', e => e.textContent)));
  for (const r of ['0', '1', '3']) await pg.click(`[data-rung="${r}"]`);
  ok('31 type named afterwards', /This was:/.test(await pg.$eval('.this-was', e => e.textContent)));
  await pg.click('[data-act="set-next"]'); ok('31 next in the set', /problem 2 of 6/.test(await pg.$eval('.p-title', e => e.textContent)));
  await pg.goto(URL + '#set'); ok('31 set summary', (await pg.$$eval('.set-list li', l => l.length)) === 6);
  // 41, 42, 32/33
  await pg.goto(URL + '#museum'); ok('41 exhibits numbered from 1', (await pg.$$eval('.exhibit-card .tag', t => t.map(x => x.textContent))).join() === 'Exhibit 1,Exhibit 2,Exhibit 3,Exhibit 4');
  await pg.goto(URL + '#key/t9/abc'); ok('42 damaged key link explained', /not complete/.test(await pg.$eval('h1', e => e.textContent)));
  await pg.goto(URL + '#key/t3/12345/exam'); ok('42 good key link', (await pg.$$eval('.sheet li', l => l.length)) === 6);
  await pg.goto(URL + '#refresh/logs'); await pg.fill('#quiz-logs', '5'); await pg.click('form[data-quiz="logs"] button[type=submit]');
  ok('33 quick check answered', /Correct/.test(await pg.$eval('form[data-quiz="logs"] .quiz-msg', e => e.textContent)));
  await pg.click('form[data-quiz="logs"] [data-act="quiz-next"]'); ok('33 another question', /2 of 7/.test(await pg.$eval('form[data-quiz="logs"] label', e => e.textContent)));
  // After Round 3, items 2 to 4: rules, notes and the graph legend show math, with log bases as subscripts
  await pg.goto(URL + '#refresh/logs'); await pg.waitForTimeout(100);
  const rules = await pg.$$eval('#refresh-logs .rules li', ls => ls.map(l => l.innerHTML));
  ok('fix 2 log_b rule has a subscript b', /log<sub><i>b<\/i><\/sub>/.test(rules[0]));
  ok('fix 3 base 10 is shown', /log<sub>10<\/sub>/.test(rules[4]));
  ok('fix 4 note shows 2^3 as a power', /2<span class="sr">[^<]*<\/span><sup>3<\/sup>/.test(rules[2]));
  ok('fix 4 no raw ^ or log_ in the notes', !(await pg.$eval('#refresh-logs', e => /\^|log_/.test(e.innerText))));
  const legend = await pg.$eval('#refresh-logs .g-legend', e => e.innerHTML);
  ok('fix 4 legend shows log_2 with a subscript', (legend.match(/log<sub>2<\/sub>/g) || []).length >= 2 && !/log_2/.test(legend));
  ok('fix 2 no raw log_ in the log rules', !(await pg.$eval('#refresh-logrules', e => /log_/.test(e.innerText))));
  // After Round 3, item 6: on a wide screen the number keys sit like a calculator
  {
    const wide = await browser.newPage({ viewport: { width: 1000, height: 900 } });
    await wide.goto(URL); await wide.click('[data-type="t4"]'); await wide.waitForSelector('#line-input');
    const box = async d => wide.$eval('.pad.nums [data-ins="' + d + '"]', e => { const r = e.getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top) }; });
    const [k7, k8, k9, k4, k1, k0] = [await box('7'), await box('8'), await box('9'), await box('4'), await box('1'), await box('0')];
    ok('fix 6 7 8 9 in one row', k7.y === k8.y && k8.y === k9.y && k7.x < k8.x && k8.x < k9.x);
    ok('fix 6 4 under 7, 1 under 4, 0 at the bottom', k4.x === k7.x && k4.y > k7.y && k1.x === k7.x && k1.y > k4.y && k0.y > k1.y);
    ok('fix 6 math keys beside the numbers', await wide.$eval('.pad.ops', e => e.getBoundingClientRect().left) > k9.x);
    await wide.close();
  }
  // Final round, item 4: the slider line on "What is a log?" starts clear of both point labels
  for (const w of [320, 390, 1000]) {
    const g = await browser.newPage({ viewport: { width: w, height: 900 } });
    await g.goto(URL + '#refresh/logs'); await g.waitForTimeout(150);
    const clash = await g.evaluate(() => {
      const fig = document.querySelector('#refresh-logs figure.graph'), line = fig.querySelector('.g-probe line').getBoundingClientRect();
      return [...fig.querySelectorAll('svg text')].filter(t => /\(\d, \d\)/.test(t.textContent)).map(t => t.getBoundingClientRect())
        .some(r => line.left >= r.left - 4 && line.left <= r.right + 4 && line.top <= r.bottom && line.bottom >= r.top);
    });
    ok('final 4 slider line clear of the (3, 8) and (8, 3) labels at ' + w + 'px', !clash);
    await g.close();
  }
  // Final round, item 5: the video spot stays hidden, and when a video exists it loads only on tap
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    const v = await ctx.newPage(); v.on('pageerror', e => errors.push(String(e)));
    const asked = []; v.on('request', r => { if (/videos\//.test(r.url())) asked.push(r.url()); });
    await v.goto(URL); await v.click('[data-type="t1"]'); await v.waitForSelector('#line-input');
    ok('final 5 no video spot while no video exists', (await v.$$('.video')).length === 0);
    await v.evaluate(() => { ODM.content.VIDEOS.t1 = { src: 'videos/t1.mp4', minutes: 2, captions: { en: 'videos/t1.en.vtt', es: 'videos/t1.es.vtt' }, transcript: { en: 'First get the power by itself.', es: 'Primero deja la potencia sola.' } }; location.hash = '#settings'; });
    await v.goto(URL + '#study'); await v.waitForSelector('.video');
    ok('final 5 video spot shown once a video exists', (await v.$$('.video')).length === 1);
    ok('final 5 nothing downloaded before the tap', asked.length === 0 && (await v.$$('.video video')).length === 0);
    ok('final 5 transcript is there', /First get the power/.test(await v.$eval('.video-transcript', e => e.textContent)));
    await ctx.setOffline(true); await v.click('[data-act="video-play"]');
    ok('final 5 offline message', /offline/.test(await v.$eval('.video-msg', e => e.textContent)));
    ok('final 5 nothing loaded offline', (await v.$$('.video video')).length === 0);
    await ctx.setOffline(false); await v.click('[data-act="video-play"]'); await v.waitForSelector('.video video');
    const tracks = await v.$$eval('.video video track', ts => ts.map(t => t.srclang + (t.default ? '*' : '') + ':' + t.kind));
    ok('final 5 English and Spanish captions', tracks.join() === 'en*:captions,es:captions', tracks);
    await v.waitForTimeout(400);
    ok('final 5 a missing video shows a message', /did not load/.test(await v.$eval('.video-msg', e => e.textContent)));
    await ctx.close();
    errors.splice(0, errors.length, ...errors.filter(e => !/404|Failed to load resource/.test(e))); // the test video does not exist on purpose
  }
  // Final round, item 1: "New version ready", and Refresh keeps the work
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const u = await ctx.newPage(); u.on('pageerror', e => errors.push(String(e)));
    await u.goto(URL); await u.evaluate(() => navigator.serviceWorker.ready);
    await u.waitForFunction(() => !!navigator.serviceWorker.controller);
    ok('final 1 no message on the first visit', await u.$eval('#update', e => e.hidden));
    await u.click('[data-type="t4"]'); await u.waitForSelector('#line-input');
    const prompt = await u.$eval('.prompt', e => e.textContent);
    await u.fill('#line-input', 'x + 1 = '); await u.dispatchEvent('#line-input', 'input');
    swExtra = '\n// a new version';
    await u.evaluate(() => navigator.serviceWorker.getRegistration().then(r => r.update()));
    await u.waitForSelector('#update:not([hidden])', { timeout: 10000 });
    ok('final 1 message appears', /new version/i.test(await u.$eval('#update', e => e.textContent)));
    ok('final 1 Refresh button', (await u.$$('#update [data-act="update-now"]')).length === 1);
    await Promise.all([u.waitForEvent('load'), u.click('[data-act="update-now"]')]);
    await u.waitForSelector('#line-input');
    ok('final 1 the typed line is still there after Refresh', await u.$eval('#line-input', e => e.value) === 'x + 1 = ');
    ok('final 1 the same problem after Refresh', (await u.$eval('.prompt', e => e.textContent)) === prompt && prompt.length > 3);
    ok('final 1 message gone after Refresh', await u.$eval('#update', e => e.hidden));
    ok('final 1 the new version is in charge', await u.evaluate(() => navigator.serviceWorker.getRegistration().then(r => !r.waiting && !!r.active)));
    swExtra = '';
    await ctx.close();
  }
  const isNew = pg2 => pg2.evaluate(() => document.documentElement.outerHTML.includes('<!-- new version -->'));
  const ready = async pg2 => { await pg2.goto(URL); await pg2.evaluate(() => navigator.serviceWorker.ready); await pg2.waitForFunction(() => !!navigator.serviceWorker.controller); };
  // PR 5 follow-up, item 1: after "Later", the old version stays through reloads until Refresh is tapped
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const u = await ctx.newPage(); u.on('pageerror', e => errors.push(String(e)));
    await ready(u);
    swExtra = '\n// a new version';
    await u.evaluate(() => navigator.serviceWorker.getRegistration().then(r => r.update()));
    await u.waitForSelector('#update:not([hidden])', { timeout: 10000 });
    await u.click('[data-act="update-later"]');
    ok('follow-up 1 Later hides the message', await u.$eval('#update', e => e.hidden));
    let stayed = true;
    for (let i = 0; i < 3; i++) { await u.reload(); await u.waitForSelector('.type'); if (await isNew(u)) stayed = false; }
    ok('follow-up 1 old version kept through 3 reloads after Later', stayed);
    ok('follow-up 1 message comes back after a reload', !(await u.$eval('#update', e => e.hidden)));
    await Promise.all([u.waitForEvent('load'), u.click('[data-act="update-now"]')]);
    await u.waitForSelector('.type');
    ok('follow-up 1 new version after Refresh', await isNew(u));
    swExtra = '';
    await ctx.close();
  }
  // PR 5 follow-up, item 2: Refresh in one tab does not reload another tab or lose its work
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const a = await ctx.newPage(), b = await ctx.newPage();
    [a, b].forEach(p2 => p2.on('pageerror', e => errors.push(String(e))));
    await ready(a); await ready(b);
    await a.click('[data-type="t1"]'); await a.waitForSelector('#line-input'); await a.fill('#line-input', 'x = 1');
    await b.bringToFront(); await b.click('[data-type="t5"]'); await b.waitForSelector('#line-input'); await b.fill('#line-input', 'x + 2 = '); await b.dispatchEvent('#line-input', 'input');
    const promptB = await b.$eval('.prompt', e => e.textContent);
    await b.evaluate(() => { window.stillHere = true; });
    swExtra = '\n// another new version';
    await a.evaluate(() => navigator.serviceWorker.getRegistration().then(r => r.update()));
    await a.waitForSelector('#update:not([hidden])', { timeout: 10000 }); await b.waitForSelector('#update:not([hidden])', { timeout: 10000 });
    await a.bringToFront();
    await Promise.all([a.waitForEvent('load'), a.click('[data-act="update-now"]')]);
    await a.waitForSelector('#line-input'); await b.waitForTimeout(800);
    ok('follow-up 2 the tab where Refresh was tapped has the new version', await isNew(a));
    ok('follow-up 2 the other tab did not reload', await b.evaluate(() => window.stillHere === true));
    ok('follow-up 2 the other tab keeps its typed line', await b.$eval('#line-input', e => e.value) === 'x + 2 = ');
    await b.bringToFront();
    await Promise.all([b.waitForEvent('load'), b.click('[data-act="update-now"]')]);
    await b.waitForSelector('#line-input');
    ok('follow-up 2 the other tab\'s Refresh reloads it with its own problem', await b.$eval('.prompt', e => e.textContent) === promptB);
    ok('follow-up 2 and its typed line', await b.$eval('#line-input', e => e.value) === 'x + 2 = ');
    ok('follow-up 2 and the new version', await isNew(b));
    swExtra = '';
    await ctx.close();
  }
  // PR 5 follow-up, item 3: in Both, video messages show English and Spanish apart, not run together
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    await ctx.addInitScript(() => { if (!sessionStorage.odmTest) { localStorage.setItem('odm-settings', JSON.stringify({ lang: 'both' })); sessionStorage.odmTest = 1; } });
    const v = await ctx.newPage(); v.on('pageerror', e => errors.push(String(e)));
    await v.goto(URL); await v.click('[data-type="t1"]'); await v.waitForSelector('#line-input');
    await v.evaluate(() => { ODM.content.VIDEOS.t1 = { src: 'videos/t1.mp4', captions: { en: 'a.vtt', es: 'b.vtt' }, transcript: { en: 'a', es: 'b' } }; location.hash = '#settings'; });
    await v.goto(URL + '#study'); await v.waitForSelector('.video');
    await ctx.setOffline(true); await v.click('[data-act="video-play"]');
    const m = await v.$eval('.video-msg', e => ({ html: e.innerHTML, text: e.textContent }));
    ok('follow-up 3 Both: Spanish in its own part', /<span class="es2" lang="es">No tienes internet/.test(m.html), m.html);
    ok('follow-up 3 Both: no hidden separator in the text', !/\u0001/.test(m.text));
    await ctx.close();
  }
  // every language, narrow phone: no text runs off the page and nothing reads "undefined"
  for (const lang of ['en', 'es', 'both']) {
    const p2 = await open(320, lang);
    for (const route of ['#', '#refresh', '#museum', '#settings', '#key/t6/77/exam']) {
      await p2.goto(URL + route); await p2.waitForTimeout(80);
      ok(`${lang} ${route} fits 320px`, await p2.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      ok(`${lang} ${route} text`, !/undefined|NaN/.test(await p2.$eval('#main', e => e.innerText)));
    }
    await p2.goto(URL + '#'); await p2.click('[data-type="a1"]'); for (const r of ['0', '1', '3']) await p2.click(`[data-rung="${r}"]`);
    ok(`${lang} solution fits 320px`, await p2.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await p2.context().close();
  }
  ok('no errors in the console', !errors.length, errors);
  await browser.close(); server.close();
  console.log(`${n} browser checks, ${fails} failures`);
  process.exit(fails ? 1 : 0);
})();
