import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync, existsSync } from "node:fs";
const require = createRequire(import.meta.url);
const C = require("../assets/js/converter.js");
const W = require("../assets/js/words.js");
const LA = require("../assets/js/lookalikes.js");

test("romaji -> hiragana: sokuon, n, yoon, greetings, aliases", () => {
  assert.equal(C.romajiToHiragana("arigatou"), "ありがとう");
  assert.equal(C.romajiToHiragana("gakkou"), "がっこう");
  assert.equal(C.romajiToHiragana("kitte"), "きって");
  assert.equal(C.romajiToHiragana("matcha"), "まっちゃ");
  assert.equal(C.romajiToHiragana("sensei"), "せんせい");
  assert.equal(C.romajiToHiragana("shinbun"), "しんぶん");
  assert.equal(C.romajiToHiragana("shimbun"), "しんぶん");
  assert.equal(C.romajiToHiragana("kinen"), "きねん");
  assert.equal(C.romajiToHiragana("kin'en"), "きんえん");
  assert.equal(C.romajiToHiragana("kyou"), "きょう");
  assert.equal(C.romajiToHiragana("konnichiwa"), "こんにちは");
  assert.equal(C.romajiToHiragana("konbanwa"), "こんばんは");
  assert.equal(C.romajiToHiragana("onna"), "おんな");
  assert.equal(C.romajiToHiragana("si ti tu hu zi"), "し ち つ ふ じ");
  assert.equal(C.romajiToHiragana("ra-men"), "らーめん");
});

test("romaji -> katakana and kana -> romaji round trips", () => {
  assert.equal(C.romajiToKatakana("ko-hi-"), "コーヒー");
  assert.equal(C.romajiToKatakana("arigatou"), "アリガトウ");
  assert.equal(C.kanaToRomaji("ありがとう"), "arigatou");
  assert.equal(C.kanaToRomaji("がっこう"), "gakkou");
  assert.equal(C.kanaToRomaji("コーヒー"), "koohii");
  assert.equal(C.kanaToRomaji("まっちゃ"), "matcha");
  assert.equal(C.kanaToRomaji("とうきょう"), "toukyou");
  const all = C.convertAll("ありがとう");
  assert.equal(all.detected, "kana");
  assert.equal(all.katakana, "アリガトウ");
  assert.equal(C.convertAll("sakura").hiragana, "さくら");
});

test("words: 78 real words, romaji matches kana via converter", () => {
  assert.equal(W.WORDS.length, 78);
  assert.equal(W.WORDS.filter(w => w.script === "hiragana").length, 52);
  assert.equal(W.WORDS.filter(w => w.script === "katakana").length, 26);
  for (const w of W.WORDS) {
    const back = C.kanaToRomaji(w.kana);
    assert.ok(back === w.romaji || w.accept.includes(back), `${w.kana} -> ${back} != ${w.romaji}`);
    assert.ok(W.isCorrect(w.romaji, w));
    assert.ok(!W.isCorrect("zzz", w));
  }
});

test("look-alikes: 13 sets, kana/romaji aligned", () => {
  assert.equal(LA.SETS.length, 13);
  for (const s of LA.SETS) {
    assert.equal(s.kana.length, s.romaji.length);
    assert.ok(s.tell.length > 20);
    s.kana.forEach((k, i) => assert.equal(C.kanaToRomaji(k), s.romaji[i]));
  }
});

test("new pages built, in sitemap, ads slots present, privacy honest", () => {
  const sm = readFileSync(new URL("../sitemap.xml", import.meta.url), "utf8");
  for (const slug of ["kana-converter", "words", "look-alikes"]) {
    assert.ok(existsSync(new URL(`../${slug}/index.html`, import.meta.url)), slug);
    assert.ok(sm.includes(`/${slug}/`), slug + " in sitemap");
    const html = readFileSync(new URL(`../${slug}/index.html`, import.meta.url), "utf8");
    assert.ok(html.includes('data-slot="page-top"') && html.includes('data-slot="in-content"') && html.includes('data-slot="page-bottom"'), slug + " ad slots");
    assert.ok(html.includes('rel="canonical"'), slug + " canonical");
  }
  const privacy = readFileSync(new URL("../privacy/index.html", import.meta.url), "utf8");
  assert.ok(!privacy.includes("no ads are served today"), "stale privacy claim removed");
  assert.ok(privacy.includes("Adsterra"), "privacy discloses Adsterra");
});
