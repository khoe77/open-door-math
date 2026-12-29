// Browser checks for the screens (Round 3 ease-of-use items). Needs Playwright with Chromium:
//   node test/ui.js
// It starts its own small web server on port 8766, so nothing else is needed.
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { console.log('Playwright is not installed here, so the browser checks were skipped.'); process.exit(0); }
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  const file = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!file.startsWith(ROOT) || !fs.existsSync(file)) { res.writeHead(404); return res.end(); }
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
