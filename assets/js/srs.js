/* KanaDojo SRS engine — Leitner boxes (SM-2-lite scheduling).
   Pure functions, no DOM: usable in the browser (window.KanaSRS) and in
   Node tests (module.exports). Boxes 0..5, intervals in days:
   box 0 = same session (0d), 1 = 1d, 2 = 2d, 3 = 4d, 4 = 7d, 5 = 14d.
   A card at box 5 answered correctly once more becomes MASTERED and
   leaves the rotation ("skips what you know"). A wrong answer demotes
   to box 0 and is due again almost immediately (10 minutes). */
(function (global) {
  "use strict";
  var INTERVALS_DAYS = [0, 1, 2, 4, 7, 14];
  var MASTER_BOX = 5;
  function createCard(id) { return { id: id, box: 0, due: 0, seen: 0, correct: 0, wrong: 0, mastered: false, introduced: false }; }
  function review(card, wasCorrect, now) {
    var c = Object.assign({}, card);
    c.seen += 1; c.introduced = true;
    if (wasCorrect) {
      c.correct += 1;
      if (c.box >= MASTER_BOX) { c.mastered = true; }
      else { c.box = Math.min(MASTER_BOX, c.box + 1); }
      var days = c.mastered ? 30 : INTERVALS_DAYS[c.box];
      c.due = now + days * 86400000;
    } else {
      c.wrong += 1; c.mastered = false; c.box = 0;
      c.due = now + 10 * 60000; /* weak characters resurface sooner: 10 minutes */
    }
    return c;
  }
  function isDue(card, now) { return card.introduced && !card.mastered && card.due <= now; }
  function isMastered(card) { return !!card.mastered; }
  /* Pick the next card: due reviews first (earliest due first), then a
     gradual drip of new cards (maxNew per session), never a mastered card. */
  function pickNext(cards, now, rng) {
    rng = rng || Math.random;
    var due = cards.filter(function (c) { return isDue(c, now); })
                   .sort(function (a, b) { return a.due - b.due; });
    if (due.length) return due[0];
    var fresh = cards.filter(function (c) { return !c.introduced && !c.mastered; });
    if (fresh.length) return fresh[Math.floor(rng() * fresh.length)];
    /* Nothing due and nothing new: resurface the weakest (lowest box) early. */
    var active = cards.filter(function (c) { return c.introduced && !c.mastered; })
                      .sort(function (a, b) { return (a.box - b.box) || (a.due - b.due); });
    return active.length ? active[0] : null;
  }
  function dueCount(cards, now) { return cards.filter(function (c) { return isDue(c, now); }).length; }
  function mastery(cards) {
    if (!cards.length) return 0;
    var m = cards.filter(function (c) { return c.mastered; }).length;
    return Math.round(100 * m / cards.length);
  }
  function dayStr(ts) { var d = new Date(ts); return d.getFullYear() + "-" + String(d.getMonth()+1).padStart(2,"0") + "-" + String(d.getDate()).padStart(2,"0"); }
  function prevDayStr(s) { var d = new Date(s + "T12:00:00"); d.setDate(d.getDate()-1); return dayStr(d.getTime()); }
  /* Streak: consecutive days with at least one study session, ending today or yesterday. */
  function updateStreak(state, today) {
    var s = Object.assign({ lastDay: null, streak: 0, best: 0, totalDays: 0 }, state || {});
    if (s.lastDay === today) return s;
    if (s.lastDay === prevDayStr(today)) s.streak += 1; else s.streak = 1;
    s.lastDay = today; s.totalDays += 1; s.best = Math.max(s.best, s.streak);
    return s;
  }
  function currentStreak(state, today) {
    if (!state || !state.lastDay) return 0;
    if (state.lastDay === today || state.lastDay === prevDayStr(today)) return state.streak || 0;
    return 0;
  }
  var api = { INTERVALS_DAYS: INTERVALS_DAYS, MASTER_BOX: MASTER_BOX, createCard: createCard, review: review, isDue: isDue, isMastered: isMastered, pickNext: pickNext, dueCount: dueCount, mastery: mastery, dayStr: dayStr, prevDayStr: prevDayStr, updateStreak: updateStreak, currentStreak: currentStreak };
  global.KanaSRS = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
