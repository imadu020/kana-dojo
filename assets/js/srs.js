/* KanaDojo SRS engine — Leitner boxes (SM-2-lite scheduling).
   Pure functions, no DOM: usable in the browser (window.KanaSRS) and in
   Node tests (module.exports). Boxes 0..5, intervals in days:
   box 0 = same session (0d), 1 = 1d, 2 = 2d, 3 = 4d, 4 = 7d, 5 = 14d.
   A card at box 5 answered correctly once more becomes MASTERED and
   leaves the rotation ("skips what you know"). A wrong answer demotes
   to box 0 and is due again almost immediately (10 minutes).

   New-card introduction (pickNext): due reviews first (earliest due
   first), then NEW cards in the order the caller passes them — app.js
   passes dataset/chart order (basic gojuon rows, then dakuten, then
   yoon), so a beginner meets basic kana first, never yoon first. The
   caller may pass options.maxNew together with
   options.sessionNewCount: once that many new cards have been
   introduced in the current session, pickNext stops introducing new
   cards and resurfaces the weakest active card instead. With no
   options, there is no cap. Callers may also pass
   options.excludeIds (e.g. a just-skipped card): excluded cards are
   only served when nothing else is available. */
(function (global) {
  "use strict";
  var INTERVALS_DAYS = [0, 1, 2, 4, 7, 14];
  var MASTER_BOX = 5;
  var MAX_NEW_PER_SESSION = 10;
  var SKIP_DEFER_PROMPTS = 3;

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
  /* Record one answer (drill or sprint) into a {id: card} map, creating
     the card on first use. Mutates the map, returns the updated card.
     A correct sprint answer therefore introduces/promotes the card; a
     missed sprint answer enters at box 0, due in 10 minutes, so the
     drill really does resurface missed sprint kana first. */
  function recordAnswer(cards, id, wasCorrect, now) {
    if (!cards[id]) cards[id] = createCard(id);
    cards[id] = review(cards[id], wasCorrect, now);
    return cards[id];
  }
  function isDue(card, now) { return card.introduced && !card.mastered && card.due <= now; }
  function isMastered(card) { return !!card.mastered; }

  function pickNext(cards, now, rng, options) {
    /* rng is accepted for backward compatibility; new cards are no
       longer picked randomly (see header: dataset/chart order). */
    options = options || {};
    var excluded = {};
    (options.excludeIds || []).forEach(function (id) { excluded[id] = true; });
    var capReached = typeof options.maxNew === "number" &&
      typeof options.sessionNewCount === "number" &&
      options.sessionNewCount >= options.maxNew;
    var due = cards.filter(function (c) { return isDue(c, now); })
                   .sort(function (a, b) { return a.due - b.due; });
    var dueOpen = due.filter(function (c) { return !excluded[c.id]; });
    if (dueOpen.length) return dueOpen[0];
    var fresh = cards.filter(function (c) { return !c.introduced && !c.mastered; });
    var freshOpen = fresh.filter(function (c) { return !excluded[c.id]; });
    if (!capReached && freshOpen.length) return freshOpen[0];
    var active = cards.filter(function (c) { return c.introduced && !c.mastered; })
                      .sort(function (a, b) { return (a.box - b.box) || (a.due - b.due); });
    var activeOpen = active.filter(function (c) { return !excluded[c.id]; });
    if (activeOpen.length) return activeOpen[0];
    /* Fallback (ignoring exclusions) so the drill never stalls when
       every candidate is deferred, e.g. a very small selected pool. */
    if (due.length) return due[0];
    if (!capReached && fresh.length) return fresh[0];
    return active.length ? active[0] : null;
  }
  function dueCount(cards, now) { return cards.filter(function (c) { return isDue(c, now); }).length; }
  function mastery(cards) {
    if (!cards.length) return 0;
    var m = cards.filter(function (c) { return c.mastered; }).length;
    return Math.round(100 * m / cards.length);
  }
  /* Honest counters. "Learning" = introduced but not yet learned
     (boxes 0-1). "Learned" = box >= 2 (the card has been answered
     correctly at least twice across spaced reviews) or mastered.
     A card seen once — even answered wrong — is Learning, never
     Learned. accuracy is a rounded percent, or null before any answer. */
  function countStats(cards) {
    var introduced = 0, learning = 0, learned = 0, mastered = 0, correct = 0, wrong = 0;
    cards.forEach(function (c) {
      correct += c.correct || 0; wrong += c.wrong || 0;
      if (c.mastered) mastered += 1;
      if (c.introduced) {
        introduced += 1;
        if (c.mastered || c.box >= 2) learned += 1; else learning += 1;
      }
    });
    var attempts = correct + wrong;
    return { total: cards.length, introduced: introduced, learning: learning, learned: learned,
             mastered: mastered, correct: correct, wrong: wrong, attempts: attempts,
             accuracy: attempts ? Math.round(100 * correct / attempts) : null };
  }

  /* ---- Practice-set groups (pool filter) ----
     Group ids in chart order. Basic rows are derived from the entry's
     dataset index (id suffix): 0-4 vowels, 5-9 K, 10-14 S, 15-19 T,
     20-24 N, 25-29 H, 30-34 M, 35-37 Y, 38-42 R, 43-45 W. */
  var GROUPS = [
    { id: "vowels", label: "Vowels" }, { id: "k", label: "K row" },
    { id: "s", label: "S row" }, { id: "t", label: "T row" },
    { id: "n", label: "N row" }, { id: "h", label: "H row" },
    { id: "m", label: "M row" }, { id: "y", label: "Y row" },
    { id: "r", label: "R row" }, { id: "w", label: "W row" },
    { id: "dakuten", label: "Dakuten & handakuten" }, { id: "yoon", label: "Yōon combinations" }
  ];
  var GROUP_IDS = GROUPS.map(function (g) { return g.id; });
  var BASIC_GROUP_IDS = GROUP_IDS.slice(0, 10);
  var DEFAULT_GROUPS = BASIC_GROUP_IDS.slice(); /* brand-new user: basic rows only */
  function groupOf(entry) {
    if (!entry) return null;
    if (entry.kind === "dakuten") return "dakuten";
    if (entry.kind === "yoon") return "yoon";
    var idx = parseInt(String(entry.id).split("-").pop(), 10);
    if (isNaN(idx)) return null;
    if (idx <= 4) return "vowels";
    if (idx <= 9) return "k";
    if (idx <= 14) return "s";
    if (idx <= 19) return "t";
    if (idx <= 24) return "n";
    if (idx <= 29) return "h";
    if (idx <= 34) return "m";
    if (idx <= 37) return "y";
    if (idx <= 42) return "r";
    return "w";
  }
  function filterByGroups(entries, groups) {
    if (!groups) return entries.slice();
    var set = {}; groups.forEach(function (g) { set[g] = true; });
    return entries.filter(function (e) { return !!set[groupOf(e)]; });
  }

  /* ---- Multiple choice with DISTINCT readings ----
     Every choice in a question must carry a different reading, and no
     distractor may share the target's reading (the twin-script glyph
     ぺ/ペ "pe", and the homophones じ/ぢ "ji", ず/づ "zu", must never
     appear as a "wrong" twin of the correct answer). Judgement is
     keyed to the reading itself (isChoiceCorrect), not to card id. */
  function shuffleArr(a, rng) {
    rng = rng || Math.random; a = a.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rng() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function buildChoices(entries, target, count, rng) {
    count = typeof count === "number" ? count : 3;
    var seenReading = {}; seenReading[target.romaji] = true;
    var distractors = [];
    var pool = shuffleArr(entries.filter(function (e) { return e.id !== target.id; }), rng);
    for (var i = 0; i < pool.length && distractors.length < count; i++) {
      if (seenReading[pool[i].romaji]) continue;
      seenReading[pool[i].romaji] = true;
      distractors.push(pool[i]);
    }
    return shuffleArr(distractors.concat([target]), rng);
  }
  function isChoiceCorrect(choice, target) { return !!choice && !!target && choice.romaji === target.romaji; }

  /* ---- Typed answers: Hepburn is the standard, but unambiguous
     Kunrei-shiki variants for the exact kana shown are accepted ----
     si denotes し/シ, ti ち/チ, tu つ/ツ, hu ふ/フ, zi じ/ジ,
     di ぢ/ヂ, du づ/ヅ. Note zi/di (and plain ji/zu) are NOT
     interchangeable here: di is accepted only for ぢ/ヂ, zi only
     for じ/ジ, du only for づ/ヅ — each variant denotes one kana. */
  var TYPED_VARIANTS = { "し": "si", "シ": "si", "ち": "ti", "チ": "ti", "つ": "tu", "ツ": "tu",
                         "ふ": "hu", "フ": "hu", "じ": "zi", "ジ": "zi", "ぢ": "di", "ヂ": "di", "づ": "du", "ヅ": "du" };
  var VARIANT_TO_HEPBURN = { si: "shi", ti: "chi", tu: "tsu", hu: "fu", zi: "ji", di: "ji", du: "zu" };
  function isTypedCorrect(input, entry) {
    var v = String(input == null ? "" : input).trim().toLowerCase();
    if (!v || !entry) return false;
    if (typeof entry === "string") return v === entry || VARIANT_TO_HEPBURN[v] === entry;
    if (v === entry.romaji) return true;
    return TYPED_VARIANTS[entry.kana] === v;
  }

  /* ---- Skip deferral (session state kept by the caller) ----
     deferSkip marks a card; deferredIds lists cards still deferred;
     tickDeferred counts one served prompt off every deferred card.
     With SKIP_DEFER_PROMPTS = 3 a skipped card sits behind at least
     the next 3 prompts before it can be served again. */
  function deferSkip(deferred, id, prompts) {
    deferred = deferred || {};
    deferred[id] = typeof prompts === "number" ? prompts : SKIP_DEFER_PROMPTS;
    return deferred;
  }
  function deferredIds(deferred) {
    return Object.keys(deferred || {}).filter(function (id) { return deferred[id] > 0; });
  }
  function tickDeferred(deferred) {
    Object.keys(deferred || {}).forEach(function (id) {
      deferred[id] -= 1;
      if (deferred[id] <= 0) delete deferred[id];
    });
    return deferred;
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
  var api = { INTERVALS_DAYS: INTERVALS_DAYS, MASTER_BOX: MASTER_BOX, MAX_NEW_PER_SESSION: MAX_NEW_PER_SESSION, SKIP_DEFER_PROMPTS: SKIP_DEFER_PROMPTS, createCard: createCard, review: review, recordAnswer: recordAnswer, isDue: isDue, isMastered: isMastered, pickNext: pickNext, dueCount: dueCount, mastery: mastery, countStats: countStats, GROUPS: GROUPS, GROUP_IDS: GROUP_IDS, BASIC_GROUP_IDS: BASIC_GROUP_IDS, DEFAULT_GROUPS: DEFAULT_GROUPS, groupOf: groupOf, filterByGroups: filterByGroups, buildChoices: buildChoices, isChoiceCorrect: isChoiceCorrect, TYPED_VARIANTS: TYPED_VARIANTS, isTypedCorrect: isTypedCorrect, deferSkip: deferSkip, deferredIds: deferredIds, tickDeferred: tickDeferred, dayStr: dayStr, prevDayStr: prevDayStr, updateStreak: updateStreak, currentStreak: currentStreak };
  global.KanaSRS = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
