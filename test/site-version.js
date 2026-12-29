// The site's version check. Returning students get a change only when the version name in sw.js
// (CACHE = 'odm-vN') changes, so every change to a site file must come with a new name.
//   node test/site-version.js          check (node test/run.js runs this too)
//   node test/site-version.js --stamp  after changing CACHE in sw.js, record the new files and name
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const ROOT = path.join(__dirname, '..');
function current() {
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const cache = (sw.match(/var CACHE = '([^']+)'/) || [])[1];
  const files = JSON.parse(sw.match(/var FILES = (\[[\s\S]*?\]);/)[1].replace(/'/g, '"')).filter(f => f !== './');
  const h = crypto.createHash('sha256');
  h.update(sw.replace(/var CACHE = '[^']+'/, '')); // sw.js itself, apart from its version name
  for (const f of files) { h.update(f); h.update(fs.readFileSync(path.join(ROOT, f))); }
  return { cache, hash: h.digest('hex'), files: files.length };
}
const STAMP = path.join(__dirname, 'site-version.json');
function check() {
  const now = current(), was = JSON.parse(fs.readFileSync(STAMP, 'utf8'));
  if (now.hash === was.hash && now.cache === was.cache) return null;
  if (now.hash !== was.hash && now.cache === was.cache) return 'Site files changed but the version name in sw.js is still ' + now.cache + '. Change it (for example to the next number), then run node test/site-version.js --stamp.';
  return 'The version name in sw.js is ' + now.cache + ' but the record says ' + was.cache + '. Run node test/site-version.js --stamp to record it.';
}
if (require.main === module) {
  if (process.argv.includes('--stamp')) {
    const now = current(), was = fs.existsSync(STAMP) ? JSON.parse(fs.readFileSync(STAMP, 'utf8')) : {};
    if (was.cache === now.cache && was.hash !== now.hash) { console.log('Refused: change the version name in sw.js first (it is still ' + now.cache + ').'); process.exit(1); }
    fs.writeFileSync(STAMP, JSON.stringify({ cache: now.cache, hash: now.hash }, null, 2) + '\n');
    console.log('Recorded ' + now.cache + ' for ' + now.files + ' files.');
  } else { const msg = check(); console.log(msg || 'Version name matches the site files.'); process.exit(msg ? 1 : 0); }
}
module.exports = { current, check };
