/* Open Door Math: the practice path. What a student has done with each type, what to
 * review next, and which types go into a mixed review. Kept only in this browser.
 */
(function (root) {
  'use strict';

  var EQUATIONS = ['t1', 't2', 't3', 't4', 't5', 't6'], STORIES = ['a1', 'a2', 'a3', 'a4'];
  var OUTCOMES = ['own', 'hint', 'shown']; // on your own; with the next-step hint or a skipped why; used the full solution

  // Older versions kept only a count per type.
  function migrate(progress) {
    var out = { n: 0 };
    Object.keys(progress || {}).forEach(function (id) {
      var v = progress[id];
      if (id === 'n') { out.n = +v || 0; return; }
      if (typeof v === 'number') out[id] = { own: v, hint: 0, shown: 0, last: [], at: 0 };
      else if (v && typeof v === 'object') out[id] = { own: +v.own || 0, hint: +v.hint || 0, shown: +v.shown || 0, last: Array.isArray(v.last) ? v.last.filter(function (o) { return OUTCOMES.indexOf(o) >= 0; }).slice(-5) : [], at: +v.at || 0 };
    });
    return out;
  }

  function record(progress, id, outcome) {
    if (OUTCOMES.indexOf(outcome) < 0) return progress;
    var e = progress[id] || (progress[id] = { own: 0, hint: 0, shown: 0, last: [], at: 0 });
    e[outcome]++;
    e.last = e.last.concat([outcome]).slice(-5);
    progress.n = (progress.n || 0) + 1;
    e.at = progress.n;
    return progress;
  }

  // new: never tried; solid: the last three were done on your own; otherwise practicing.
  function status(e) {
    if (!e || !e.last || !(e.own + e.hint + e.shown)) return 'new';
    var l = e.last.slice(-3);
    return l.length === 3 && l.every(function (o) { return o === 'own'; }) ? 'solid' : 'practicing';
  }

  // What to review next, and why: { id, reason } with reason shown, hint, new, more or mixed.
  function nextUp(progress, ids) {
    ids = ids || EQUATIONS.concat(STORIES);
    var recent = function (outcome) {
      var best = null;
      ids.forEach(function (id) { var e = progress[id]; if (e && e.last.length && e.last[e.last.length - 1] === outcome && status(e) !== 'solid' && (!best || e.at > progress[best].at)) best = id; });
      return best;
    };
    var id = recent('shown'); if (id) return { id: id, reason: 'shown' };
    id = recent('hint'); if (id) return { id: id, reason: 'hint' };
    for (var i = 0; i < ids.length; i++) if (status(progress[ids[i]]) === 'new') return { id: ids[i], reason: 'new' };
    var open = ids.filter(function (x) { return status(progress[x]) !== 'solid'; });
    if (open.length) { open.sort(function (a, b) { return progress[a].own - progress[b].own; }); return { id: open[0], reason: 'more' }; }
    return { id: null, reason: 'mixed' };
  }

  // A mixed review: four equation types and two stories, weaker types more likely, in random order.
  function mixedSet(progress, rand, nEq, nStory) {
    rand = rand || Math.random;
    var weight = function (id) { var s = status(progress[id]); return s === 'solid' ? 1 : (s === 'new' ? 2 : 3); };
    var draw = function (pool, n) {
      pool = pool.slice(); var out = [];
      while (out.length < n && pool.length) {
        var total = pool.reduce(function (t, id) { return t + weight(id); }, 0), r = rand() * total, k = 0;
        while (k < pool.length - 1 && (r -= weight(pool[k])) >= 0) k++;
        out.push(pool.splice(k, 1)[0]);
      }
      return out;
    };
    var set = draw(EQUATIONS, nEq == null ? 4 : nEq).concat(draw(STORIES, nStory == null ? 2 : nStory));
    for (var i = set.length - 1; i > 0; i--) { var j = Math.floor(rand() * (i + 1)), t = set[i]; set[i] = set[j]; set[j] = t; }
    return set;
  }

  var api = { migrate: migrate, record: record, status: status, nextUp: nextUp, mixedSet: mixedSet, EQUATIONS: EQUATIONS, STORIES: STORIES };
  root.ODM = root.ODM || {};
  root.ODM.path = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
