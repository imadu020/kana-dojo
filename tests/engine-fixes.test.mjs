// KanaDojo Phase 2 (Worker D) regression tests — engine fixes.
// Run with the rest of the suite: node --test tests/
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);

const code = fs.readFileSync(new URL("../assets/js/kana-data.js", import.meta.url), "utf8");
const sandbox = { window: {}, module: { exports: {} } };
vm.createContext(sandbox); vm.runInContext(code, sandbox);
const DATA = sandbox.window.KANA_DATA;
const SRS = require("../assets/js/srs.js");
const APP_SRC = fs.readFileSync(new URL("../assets/js/app.js", import.meta.url), "utf8");
const SRS_SRC = fs.readFileSync(new URL("../assets/js/srs.js", import.meta.url), "utf8");
const byKana = (k) => DATA.find(e => e.kana === k);
// Deterministic RNG (LCG) so the seeded scenarios are reproducible.
const lcg = (seed) => { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };

/* ---------- 1. Duplicate-reading multiple choice ---------- */

test("choices: Worker B seeded scenario (Both scripts, prompt ぺ) never offers a twin 'pe'", () => {
  const target = byKana("ぺ"); // hiragana-dakuten-23, romaji "pe"; twin is ペ
  for (const seed of [91, 1, 7, 42, 1234]) {
    const opts = SRS.buildChoices(DATA, target, 3, lcg(seed));
    assert.equal(opts.length, 4, "seed " + seed);
    assert.equal(opts.filter(o => o.id === target.id).length, 1, "target exactly once");
    const readings = opts.map(o => o.romaji);
    assert.equal(new Set(readings).size, 4, "all readings distinct, seed " + seed + ": " + readings);
    assert.equal(readings.filter(r => r === "pe").length, 1, "only one 'pe' button");
    assert.ok(!opts.some(o => o.kana === "ペ"), "katakana twin never a distractor");
  }
});

test("choices: じ/ぢ and ず/づ homophones never twin, in both directions and both scripts", () => {
  for (const kana of ["じ", "ぢ", "ジ", "ヂ", "ず", "づ", "ズ", "ヅ", "ぺ", "ペ"]) {
    const target = byKana(kana);
    for (let seed = 0; seed < 25; seed++) {
      const opts = SRS.buildChoices(DATA, target, 3, lcg(seed * 31 + 5));
      const readings = opts.map(o => o.romaji);
      assert.equal(new Set(readings).size, opts.length, kana + " seed " + seed + ": " + readings);
      assert.equal(readings.filter(r => r === target.romaji).length, 1, kana + ": correct reading offered once");
      // romaji->kana mode displays glyphs: distinct readings <=> no second glyph with the same reading
      const glyphs = opts.map(o => o.kana);
      assert.equal(new Set(glyphs).size, glyphs.length, kana + ": glyphs distinct");
    }
  }
});

test("choices: exhaustive sweep — every target, many seeds, readings always distinct", () => {
  for (const target of DATA) {
    const opts = SRS.buildChoices(DATA, target, 3, lcg(target.id.length * 977 + 13));
    assert.equal(new Set(opts.map(o => o.romaji)).size, opts.length, target.kana);
    assert.ok(opts.every(o => o.id === target.id || o.romaji !== target.romaji), target.kana);
  }
});

test("judgement is keyed to the reading, not the card id", () => {
  // Even if a twin glyph were ever shown, its reading IS the correct answer.
  assert.equal(SRS.isChoiceCorrect(byKana("ペ"), byKana("ぺ")), true);
  assert.equal(SRS.isChoiceCorrect(byKana("ぢ"), byKana("じ")), true);
  assert.equal(SRS.isChoiceCorrect(byKana("づ"), byKana("ず")), true);
  assert.equal(SRS.isChoiceCorrect(byKana("ぱ"), byKana("ぺ")), false);
  assert.ok(APP_SRC.includes("SRS.isChoiceCorrect(o,cur)"), "drill judges by reading");
  assert.ok(APP_SRC.includes("SRS.buildChoices(entries,cur,3)"), "drill builds choices via the fixed generator");
});

/* ---------- 2. Sprint honesty: sprint answers land in SRS ---------- */

test("sprint recording: correct introduces/promotes, missed enters box 0 due in 10 min, persisted in kanadojo-v1", () => {
  // Simulate exactly what the sprint submit handler does, through a
  // localStorage-shaped round trip under the real key.
  const store = {};
  const fakeLS = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } };
  const loadState = () => { const s = JSON.parse(fakeLS.getItem("kanadojo-v1") || "{}"); s.cards = s.cards || {}; return s; };
  const now = 1_700_000_000_000;
  // Correct sprint answer for あ
  let s = loadState(); SRS.recordAnswer(s.cards, byKana("あ").id, true, now); fakeLS.setItem("kanadojo-v1", JSON.stringify(s));
  // Missed sprint answer for か
  s = loadState(); SRS.recordAnswer(s.cards, byKana("か").id, false, now); fakeLS.setItem("kanadojo-v1", JSON.stringify(s));
  const after = loadState();
  const a = after.cards[byKana("あ").id], ka = after.cards[byKana("か").id];
  assert.ok(a && a.introduced && a.correct === 1 && a.box === 1 && a.due === now + 86400000, "correct sprint answer is a real review");
  assert.ok(ka && ka.introduced && ka.wrong === 1 && ka.box === 0 && ka.due === now + 10 * 60000, "missed sprint kana due in 10 min");
  // …and the drill resurfaces the missed sprint kana first:
  const cards = DATA.filter(e => e.kind === "basic").map(e => after.cards[e.id] || SRS.createCard(e.id));
  assert.equal(SRS.pickNext(cards, now + 10 * 60000).id, ka.id, "missed sprint kana is due-first in the drill");
  assert.ok(/data-sprint[\s\S]*SRS\.recordAnswer\(s\.cards, curS\.id/.test(APP_SRC) || APP_SRC.includes("SRS.recordAnswer(s.cards, curS.id"), "sprint handler in app.js writes SRS reviews");
});

/* ---------- 3. Staged introduction + subset selection ---------- */

test("pickNext introduces new cards in dataset/chart order — basic first, never yoon first", () => {
  const now = 1_700_000_000_000;
  const hiragana = DATA.filter(e => e.script === "hiragana");
  let cards = hiragana.map(e => SRS.createCard(e.id));
  // An rng that would have picked the LAST fresh card under the old random rule:
  const picked = [];
  for (let i = 0; i < 8; i++) {
    const p = SRS.pickNext(cards, now, () => 0.999);
    picked.push(p.id);
    cards = cards.map(c => c.id === p.id ? SRS.review(c, true, now) : c);
  }
  assert.equal(picked.join(","), hiragana.slice(0, 8).map(e => e.id).join(","), "first prompts follow chart order");
  assert.equal(picked.map(id => hiragana.find(e => e.id === id).kana).join(""), "あいうえおかきく");
  assert.ok(picked.every(id => hiragana.find(e => e.id === id).kind === "basic"), "no dakuten/yoon among first prompts");
  // Across kinds: basic exhausts before dakuten, dakuten before yoon.
  const kinds = [];
  let cs = hiragana.map(e => SRS.createCard(e.id));
  for (let i = 0; i < hiragana.length; i++) {
    const p = SRS.pickNext(cs, now, () => 0.5);
    kinds.push(hiragana.find(e => e.id === p.id).kind);
    cs = cs.map(c => c.id === p.id ? SRS.review(c, true, now) : c);
  }
  assert.equal([...new Set(kinds)].join(","), "basic,dakuten,yoon", "kind order basic -> dakuten -> yoon");
});

test("pool filter: groupOf + filterByGroups present EXACTLY the selected pool", () => {
  assert.equal(SRS.groupOf(byKana("あ")), "vowels");
  assert.equal(SRS.groupOf(byKana("か")), "k");
  assert.equal(SRS.groupOf(byKana("し")), "s");
  assert.equal(SRS.groupOf(byKana("ん")), "w");
  assert.equal(SRS.groupOf(byKana("ぢ")), "dakuten");
  assert.equal(SRS.groupOf(byKana("きゃ")), "yoon");
  assert.equal(SRS.filterByGroups(DATA, ["vowels"]).length, 10, "vowels: 5 x 2 scripts");
  assert.equal(SRS.filterByGroups(DATA, SRS.DEFAULT_GROUPS).length, 92, "default = basic rows only (no dakuten/yoon)");
  assert.ok(SRS.filterByGroups(DATA, SRS.DEFAULT_GROUPS).every(e => e.kind === "basic"));
  assert.equal(SRS.filterByGroups(DATA, ["dakuten"]).length, 50);
  assert.equal(SRS.filterByGroups(DATA, ["yoon"]).length, 66);
  assert.equal(SRS.filterByGroups(DATA, ["k", "s"]).length, 20, "K+S rows only");
  assert.deepEqual(SRS.DEFAULT_GROUPS, SRS.BASIC_GROUP_IDS, "brand-new default excludes dakuten/yoon");
});

test("window.KD pool-filter API persists in kanadojo-v1 and defaults to basic-only", () => {
  const store = {};
  const fakeDoc = { querySelector: () => null, querySelectorAll: () => [], createElement: () => ({ setAttribute() {}, addEventListener() {}, appendChild() {} }) };
  const sb = { window: {}, document: fakeDoc, localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } }, setInterval: () => 0, clearInterval: () => {}, setTimeout: () => 0, confirm: () => false, location: {} };
  sb.window = sb; vm.createContext(sb);
  vm.runInContext(fs.readFileSync(new URL("../assets/js/kana-data.js", import.meta.url), "utf8"), sb);
  vm.runInContext(fs.readFileSync(new URL("../assets/js/srs.js", import.meta.url), "utf8"), sb);
  vm.runInContext(APP_SRC, sb);
  assert.ok(sb.window.KD, "window.KD exposed");
  assert.deepEqual([...sb.window.KD.getPoolFilter()], SRS.DEFAULT_GROUPS, "fresh user: basic rows only");
  sb.window.KD.setPoolFilter(["vowels", "k"]);
  assert.deepEqual([...sb.window.KD.getPoolFilter()], ["vowels", "k"]);
  const persisted = JSON.parse(store["kanadojo-v1"]);
  assert.deepEqual(persisted.poolFilter.groups, ["vowels", "k"], "filter persisted in kanadojo-v1");
  sb.window.KD.setPoolFilter([]); // invalid: ignored, pool never empty
  assert.deepEqual([...sb.window.KD.getPoolFilter()], ["vowels", "k"]);
  sb.window.KD.setPoolFilter(["bogus"]);
  assert.deepEqual([...sb.window.KD.getPoolFilter()], ["vowels", "k"]);
});

/* ---------- 4. Skip deferral ---------- */

test("skip deferral: a skipped card sits behind at least the next 3 prompts", () => {
  const now = 1_700_000_000_000;
  const entries = DATA.filter(e => e.script === "hiragana" && e.kind === "basic").slice(0, 6);
  let cards = entries.map(e => SRS.createCard(e.id));
  let deferred = {};
  const first = SRS.pickNext(cards, now, Math.random, { excludeIds: SRS.deferredIds(deferred) });
  SRS.deferSkip(deferred, first.id, SRS.SKIP_DEFER_PROMPTS);
  const served = [];
  for (let i = 0; i < 3; i++) {
    const p = SRS.pickNext(cards, now, Math.random, { excludeIds: SRS.deferredIds(deferred) });
    served.push(p.id);
    SRS.tickDeferred(deferred);
    cards = cards.map(c => c.id === p.id ? SRS.review(c, true, now) : c);
  }
  assert.ok(!served.includes(first.id), "skipped card not re-served within 3 prompts: " + served);
  const fourth = SRS.pickNext(cards, now, Math.random, { excludeIds: SRS.deferredIds(deferred) });
  assert.ok(fourth, "drill never stalls after deferral expires");
  assert.equal(SRS.SKIP_DEFER_PROMPTS, 3);
  assert.ok(APP_SRC.includes("SRS.deferSkip(deferred, cur.id"), "Skip button defers in app.js");
});

/* ---------- 5. Typed-answer fairness ---------- */

test("typed: Kunrei variants accepted for the kana they denote; Hepburn still standard", () => {
  const cases = [["si", "し", true], ["si", "シ", true], ["ti", "ち", true], ["tu", "つ", true], ["hu", "ふ", true],
                 ["zi", "じ", true], ["zi", "ジ", true], ["di", "ぢ", true], ["di", "ヂ", true], ["du", "づ", true], ["du", "ヅ", true],
                 ["shi", "し", true], ["chi", "ち", true], ["tsu", "つ", true], ["fu", "ふ", true],
                 ["ji", "じ", true], ["ji", "ぢ", true], ["zu", "ず", true], ["zu", "づ", true],
                 ["di", "じ", false], ["zi", "ぢ", false], ["du", "ず", false],
                 ["sa", "し", false], ["shi", "ち", false], ["", "し", false], [" SI ", "し", true]];
  for (const [input, kana, want] of cases) {
    assert.equal(SRS.isTypedCorrect(input, byKana(kana)), want, JSON.stringify(input) + " for " + kana);
  }
  assert.ok(APP_SRC.includes("SRS.isTypedCorrect(typedInput.value, cur)"), "drill typed mode uses the fair check");
  assert.ok(APP_SRC.includes("SRS.isTypedCorrect(sInput.value, curS)"), "sprint uses the fair check");
});

/* ---------- 6. Honest counters ---------- */

test("countStats: a once-missed card is Learning, not Learned; accuracy from stored totals", () => {
  const now = 1_700_000_000_000;
  let missed = SRS.review(SRS.createCard("missed"), false, now);            // box 0, seen once
  let once = SRS.review(SRS.createCard("once"), true, now);                 // box 1
  let twice = SRS.review(SRS.review(SRS.createCard("twice"), true, now), true, now); // box 2
  let master = SRS.createCard("master"); master.box = 5; master.introduced = true; master = SRS.review(master, true, now);
  const st = SRS.countStats([missed, once, twice, master, SRS.createCard("fresh")]);
  assert.equal(st.introduced, 4);
  assert.equal(st.learning, 2, "box0 + box1 are Learning");
  assert.equal(st.learned, 2, "box>=2 (incl. mastered) are Learned");
  assert.equal(st.mastered, 1);
  assert.equal(st.correct, 4); assert.equal(st.wrong, 1);
  assert.equal(st.accuracy, 80, "4 correct of 5 attempts");
  assert.equal(SRS.countStats([SRS.createCard("x")]).accuracy, null, "no attempts -> no accuracy figure");
  assert.ok(!APP_SRC.includes('Learned: "+seen'), "old mislabelled counter is gone");
  assert.ok(APP_SRC.includes("Learning: ") && APP_SRC.includes("Learned: "), "drill stats show both honest labels");
});

/* ---------- 7. New-card cap is real (was a false code comment) ---------- */

test("maxNew cap: pickNext stops introducing new cards once the session cap is reached", () => {
  const now = 1_700_000_000_000;
  let active = SRS.review(SRS.createCard("active"), true, now); // box 1, due tomorrow
  const fresh = SRS.createCard("fresh");
  const under = SRS.pickNext([active, fresh], now, Math.random, { maxNew: SRS.MAX_NEW_PER_SESSION, sessionNewCount: SRS.MAX_NEW_PER_SESSION - 1 });
  assert.equal(under.id, "fresh", "below the cap a new card is introduced");
  const at = SRS.pickNext([active, fresh], now, Math.random, { maxNew: SRS.MAX_NEW_PER_SESSION, sessionNewCount: SRS.MAX_NEW_PER_SESSION });
  assert.equal(at.id, "active", "at the cap the weakest active card resurfaces instead");
  assert.ok(!SRS_SRC.includes("gradual drip of new cards (maxNew per session)"), "false comment removed");
  assert.ok(APP_SRC.includes("sessionNewCount:sessionNewCount"), "app.js tracks and passes the session count");
});

/* ---------- 8. Audio hook ---------- */

test("audio hook: drill has a speak button calling KD_TTS.speak(cur.kana), guarded for absence", () => {
  assert.ok(APP_SRC.includes('setAttribute("data-speak","")'), "speak button is created in the drill UI");
  assert.ok(APP_SRC.includes("window.KD_TTS") && APP_SRC.includes("window.KD_TTS.speak(cur.kana)"), "calls KD_TTS.speak with the current kana");
  assert.ok(/try\{ if\(window\.KD_TTS/.test(APP_SRC), "call is guarded so a missing tts.js cannot break the drill");
});
