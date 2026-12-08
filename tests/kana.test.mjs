// KanaDojo test suite — data completeness/accuracy + SRS + streak logic.
// Run: node --test tests/kana.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);

// Load kana-data.js (browser file) in a sandbox with a window global.
const code = fs.readFileSync(new URL("../assets/js/kana-data.js", import.meta.url), "utf8");
const sandbox = { window: {}, module: { exports: {} } };
vm.createContext(sandbox); vm.runInContext(code, sandbox);
const DATA = sandbox.window.KANA_DATA;
const SRS = require("../assets/js/srs.js");

const byScriptKind = (s, k) => DATA.filter(e => e.script === s && e.kind === k);

test("dataset totals: 208 = (46+25+33) x 2 scripts", () => {
  assert.equal(DATA.length, 208);
  for (const s of ["hiragana", "katakana"]) {
    assert.equal(byScriptKind(s, "basic").length, 46, s + " basic");
    assert.equal(byScriptKind(s, "dakuten").length, 25, s + " dakuten");
    assert.equal(byScriptKind(s, "yoon").length, 33, s + " yoon");
  }
  assert.equal(new Set(DATA.map(e => e.id)).size, 208, "ids unique");
  assert.equal(new Set(DATA.map(e => e.script + e.kana)).size, 208, "kana unique per script");
});

test("spot-verified romaji table (tricky kana)", () => {
  const table = { "し":"shi","シ":"shi","ち":"chi","チ":"chi","つ":"tsu","ツ":"tsu","ふ":"fu","フ":"fu","じ":"ji","ジ":"ji","づ":"zu","ヅ":"zu","を":"wo","ヲ":"wo","ん":"n","ン":"n","ぢ":"ji","ヂ":"ji","しゃ":"sha","シャ":"sha","ちゃ":"cha","きゃ":"kya","じゃ":"ja","りゅ":"ryu" };
  for (const [kana, romaji] of Object.entries(table)) {
    const hits = DATA.filter(e => e.kana === kana);
    assert.ok(hits.length >= 1, kana + " present");
    for (const h of hits) assert.equal(h.romaji, romaji, kana);
  }
});

test("full basic romaji sequence (hiragana, gojuuon order)", () => {
  const seq = byScriptKind("hiragana","basic").map(e => e.romaji).join(" ");
  assert.equal(seq, "a i u e o ka ki ku ke ko sa shi su se so ta chi tsu te to na ni nu ne no ha hi fu he ho ma mi mu me mo ya yu yo ra ri ru re ro wa wo n");
  const seqK = byScriptKind("katakana","basic").map(e => e.romaji).join(" ");
  assert.equal(seqK, seq, "katakana romaji matches hiragana");
  const kanaK = byScriptKind("katakana","basic").map(e => e.kana).join("");
  assert.equal(kanaK, "アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン");
  const kanaH = byScriptKind("hiragana","basic").map(e => e.kana).join("");
  assert.equal(kanaH, "あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん");
});

test("dakuten derivation correctness (both scripts)", () => {
  // base -> dakuten pairs, hand-verified; dakuten codepoint is base+1, handakuten base+2
  const pairs = [["か","が"],["き","ぎ"],["さ","ざ"],["し","じ"],["す","ず"],["た","だ"],["ち","ぢ"],["つ","づ"],["は","ば"],["ひ","び"],["ふ","ぶ"],["カ","ガ"],["キ","ギ"],["サ","ザ"],["シ","ジ"],["ス","ズ"],["タ","ダ"],["チ","ヂ"],["ツ","ヅ"],["ハ","バ"],["ヒ","ビ"],["フ","ブ"]];
  for (const [base, dak] of pairs) {
    assert.equal(dak.codePointAt(0), base.codePointAt(0) + 1, base + "->" + dak);
    assert.ok(DATA.some(e => e.kana === dak), dak + " in dataset");
  }
  const handa = [["は","ぱ"],["ひ","ぴ"],["ふ","ぷ"],["へ","ぺ"],["ほ","ぽ"],["ハ","パ"],["ヒ","ピ"],["フ","プ"],["ヘ","ペ"],["ホ","ポ"]];
  for (const [base, han] of handa) {
    assert.equal(han.codePointAt(0), base.codePointAt(0) + 2, base + "->" + han);
    assert.ok(DATA.some(e => e.kana === han), han + " in dataset");
  }
  // romaji derivation: voiced counterpart mapping is consistent
  const voiced = { ka:"ga",ki:"gi",ku:"gu",ke:"ge",ko:"go", sa:"za",shi:"ji",su:"zu",se:"ze",so:"zo", ta:"da",chi:"ji",tsu:"zu",te:"de",to:"do", ha:"ba",hi:"bi",fu:"bu",he:"be",ho:"bo" };
  for (const s of ["hiragana","katakana"]) {
    const basics = byScriptKind(s,"basic"), daks = byScriptKind(s,"dakuten");
    for (const b of basics) if (voiced[b.romaji]) {
      const match = daks.filter(d => d.romaji === voiced[b.romaji]);
      assert.ok(match.length >= 1, s + " " + b.romaji + " -> " + voiced[b.romaji]);
    }
    assert.equal(daks.slice(20).map(e=>e.romaji).join(" "), "pa pi pu pe po", s + " handakuten romaji");
  }
});

test("yoon structure: i-row kana + small ya/yu/yo, romaji blends", () => {
  for (const s of ["hiragana","katakana"]) {
    const ys = byScriptKind(s,"yoon");
    assert.equal(ys.length, 33);
    for (const e of ys) {
      assert.equal([...e.kana].length, 2, e.kana + " is 2 chars");
      assert.ok("ゃゅょャュョ".includes([...e.kana][1]), e.kana + " ends small");
      assert.ok(/(ya|yu|yo)$/.test(e.romaji) || /(a|u|o)$/.test(e.romaji), e.romaji);
    }
  }
});

test("SRS: correct promotes + lengthens interval, wrong demotes + shortens", () => {
  const now = 1_700_000_000_000;
  let c = SRS.createCard("x");
  c = SRS.review(c, true, now);
  assert.equal(c.box, 1); assert.equal(c.due, now + 1*86400000);
  c = SRS.review(c, true, now);
  assert.equal(c.box, 2); assert.equal(c.due, now + 2*86400000);
  const before = c.due - now;
  c = SRS.review(c, false, now);
  assert.equal(c.box, 0); assert.ok(c.due - now < before, "wrong answer shortens interval");
  assert.equal(c.due, now + 10*60000);
});

test("SRS: mastered card is excluded from rotation", () => {
  const now = 1_700_000_000_000;
  let c = SRS.createCard("m"); c.box = 5; c.introduced = true;
  c = SRS.review(c, true, now);
  assert.equal(c.mastered, true);
  const fresh = SRS.createCard("f");
  const picked = SRS.pickNext([c, fresh], now, () => 0);
  assert.equal(picked.id, "f", "mastered never picked while new cards remain");
  assert.equal(SRS.pickNext([c], now), null, "all mastered -> nothing to drill");
  assert.equal(SRS.dueCount([c], now + 999*86400000), 0, "mastered never due");
});

test("SRS: due reviews come before new cards; new cards drip in", () => {
  const now = 1_700_000_000_000;
  let due = SRS.createCard("d"); due = SRS.review(due, true, now - 2*86400000); // due in past
  const fresh = SRS.createCard("n");
  assert.equal(SRS.pickNext([fresh, due], now, () => 0).id, "d");
  assert.equal(SRS.dueCount([due, fresh], now), 1);
});

test("streak logic: consecutive days increment, gaps reset, same day no double count", () => {
  let s = SRS.updateStreak(null, "2026-12-07");
  assert.equal(s.streak, 1);
  s = SRS.updateStreak(s, "2026-12-07"); assert.equal(s.streak, 1, "same day");
  s = SRS.updateStreak(s, "2026-12-08"); assert.equal(s.streak, 2, "next day");
  s = SRS.updateStreak(s, "2026-12-10"); assert.equal(s.streak, 1, "gap resets");
  assert.equal(SRS.currentStreak(s, "2026-12-11"), 1, "yesterday still counts");
  assert.equal(SRS.currentStreak(s, "2026-12-12"), 0, "stale streak reads 0");
  assert.equal(SRS.prevDayStr("2026-03-01"), "2026-02-28");
});

test("built pages carry fleet essentials", () => {
  const idx = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  assert.ok(idx.includes("https://kana-dojo-o4u.pages.dev/"), "canonical BASE");
  assert.ok(idx.includes("#00BFA5") || fs.readFileSync(new URL("../assets/css/style.css", import.meta.url),"utf8").includes("#00BFA5"), "hard colour");
  assert.ok(idx.includes('data-slot="page-top"') && idx.includes('data-slot="in-content"') && idx.includes('data-slot="page-bottom"'), "ad slots");
  assert.ok(idx.includes("webmintpk.pages.dev"), "WebMint hub link");
  assert.ok(idx.includes("first step of Japanese, not the whole language"), "honest limitation");
  assert.ok(idx.includes("data-drill"), "drill engine on homepage");
  const dash = fs.readFileSync(new URL("../dashboard/index.html", import.meta.url), "utf8");
  assert.ok(dash.includes('data-mastery-grid="hiragana"') && dash.includes('data-mastery-grid="katakana"'), "dashboard grids");
  const sprint = fs.readFileSync(new URL("../sprint/index.html", import.meta.url), "utf8");
  assert.ok(sprint.includes("data-sprint"), "sprint mode");
  const ads = fs.readFileSync(new URL("../assets/js/ads.js", import.meta.url), "utf8");
  assert.ok(ads.includes("noteGenuineDownload"), "noteGenuineDownload helper");
  assert.ok(!/PASTE_[A-Z0-9_]+_KEY['"]\s*:/.test(ads.replace(/\/\*[\s\S]*?\*\//g,"")), "no invented ad keys outside comments");
});
