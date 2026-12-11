/* KanaDojo word reading — read real Japanese words written in kana.
   Pure data + check (window.KDWords / module.exports) + page wiring for
   /words/. Romaji is Hepburn as written; a few words also accept the
   pronounced spelling of a particle (konnichiwa). Meanings are the
   common beginner sense of each word. */
(function (global) {
  "use strict";
  /* [kana, romaji, meaning, script, extra accepted spellings] */
  var WORDS = [
    ["ねこ","neko","cat","hiragana"],["いぬ","inu","dog","hiragana"],
    ["さくら","sakura","cherry blossom","hiragana"],["やま","yama","mountain","hiragana"],
    ["かわ","kawa","river","hiragana"],["うみ","umi","sea","hiragana"],
    ["そら","sora","sky","hiragana"],["あめ","ame","rain","hiragana"],
    ["ゆき","yuki","snow","hiragana"],["はな","hana","flower","hiragana"],
    ["ほん","hon","book","hiragana"],["みず","mizu","water","hiragana"],
    ["おちゃ","ocha","tea","hiragana"],["すし","sushi","sushi","hiragana"],
    ["さかな","sakana","fish","hiragana"],["とり","tori","bird","hiragana"],
    ["うま","uma","horse","hiragana"],["くるま","kuruma","car","hiragana"],
    ["でんしゃ","densha","train","hiragana"],["がっこう","gakkou","school","hiragana"],
    ["せんせい","sensei","teacher","hiragana"],["ともだち","tomodachi","friend","hiragana"],
    ["かぞく","kazoku","family","hiragana"],["あした","ashita","tomorrow","hiragana"],
    ["きょう","kyou","today","hiragana"],["よる","yoru","night","hiragana"],
    ["あさ","asa","morning","hiragana"],["ひる","hiru","noon / daytime","hiragana"],
    ["まち","machi","town","hiragana"],["みせ","mise","shop","hiragana"],
    ["えき","eki","station","hiragana"],["うち","uchi","home / house","hiragana"],
    ["へや","heya","room","hiragana"],["つくえ","tsukue","desk","hiragana"],
    ["いす","isu","chair","hiragana"],["かばん","kaban","bag","hiragana"],
    ["くつ","kutsu","shoes","hiragana"],["ぼうし","boushi","hat","hiragana"],
    ["めがね","megane","glasses","hiragana"],["とけい","tokei","clock / watch","hiragana"],
    ["でんわ","denwa","telephone","hiragana"],["しんぶん","shinbun","newspaper","hiragana"],
    ["てがみ","tegami","letter","hiragana"],["りょこう","ryokou","travel / trip","hiragana"],
    ["おんがく","ongaku","music","hiragana"],["えいが","eiga","film / movie","hiragana"],
    ["しゃしん","shashin","photograph","hiragana"],["きって","kitte","postage stamp","hiragana"],
    ["ざっし","zasshi","magazine","hiragana"],["こんにちは","konnichiwa","hello / good afternoon","hiragana",["konnichiha"]],
    ["ありがとう","arigatou","thank you","hiragana"],["さようなら","sayounara","goodbye","hiragana"],
    ["コーヒー","koohii","coffee","katakana"],["テレビ","terebi","television","katakana"],
    ["パン","pan","bread","katakana"],["ケーキ","keeki","cake","katakana"],
    ["ジュース","juusu","juice","katakana"],["ホテル","hoteru","hotel","katakana"],
    ["タクシー","takushii","taxi","katakana"],["バス","basu","bus","katakana"],
    ["カメラ","kamera","camera","katakana"],["コンピューター","konpyuutaa","computer","katakana"],
    ["スマホ","sumaho","smartphone","katakana"],["レストラン","resutoran","restaurant","katakana"],
    ["スーパー","suupaa","supermarket","katakana"],["トイレ","toire","toilet","katakana"],
    ["ドア","doa","door","katakana"],["ベッド","beddo","bed","katakana"],
    ["シャワー","shawaa","shower","katakana"],["エアコン","eakon","air conditioner","katakana"],
    ["チケット","chiketto","ticket","katakana"],["サッカー","sakkaa","soccer","katakana"],
    ["テニス","tenisu","tennis","katakana"],["ピアノ","piano","piano","katakana"],
    ["ギター","gitaa","guitar","katakana"],["カラオケ","karaoke","karaoke","katakana"],
    ["アニメ","anime","anime","katakana"],["マンガ","manga","manga (comics)","katakana"]
  ].map(function (w) {
    return { kana: w[0], romaji: w[1], meaning: w[2], script: w[3], accept: w[4] || [] };
  });
  function isCorrect(input, word) {
    var v = String(input == null ? "" : input).trim().toLowerCase().replace(/[\s-]/g, "");
    if (!v) return false;
    return v === word.romaji || word.accept.indexOf(v) >= 0;
  }
  var api = { WORDS: WORDS, isCorrect: isCorrect };
  global.KDWords = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;

  if (typeof document === "undefined") return;
  var box = document.querySelector("[data-words]");
  if (!box) return;
  var promptEl = box.querySelector("[data-word-prompt]"),
      form = box.querySelector("[data-word-form]"),
      input = box.querySelector("[data-word-input]"),
      msg = box.querySelector("[data-word-msg]"),
      scoreEl = box.querySelector("[data-word-score]"),
      scriptSel = box.querySelector("[data-word-script]"),
      revealBtn = box.querySelector("[data-word-reveal]"),
      nextBtn = box.querySelector("[data-word-next]"),
      hearBtn = box.querySelector("[data-word-hear]");
  var cur = null, right = 0, tried = 0, answered = false, lastKana = null;
  function pool() {
    var s = scriptSel ? scriptSel.value : "both";
    return WORDS.filter(function (w) { return s === "both" || w.script === s; });
  }
  function score() { scoreEl.textContent = right + " / " + tried + " correct"; }
  function next() {
    var p = pool(), w;
    do { w = p[Math.floor(Math.random() * p.length)]; } while (p.length > 1 && w.kana === lastKana);
    cur = w; lastKana = w.kana; answered = false;
    promptEl.textContent = w.kana;
    promptEl.setAttribute("aria-label", "Japanese word in " + w.script);
    input.value = ""; msg.textContent = ""; msg.className = "msg";
    score(); input.focus();
  }
  function show(ok, skipped) {
    answered = true;
    msg.textContent = (skipped ? "" : ok ? "✓ Correct — " : "✗ Not quite — ") +
      cur.kana + " = " + cur.romaji + " · “" + cur.meaning + "”";
    msg.className = "msg " + (ok ? "good" : skipped ? "" : "bad");
    score();
  }
  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    if (!cur) return;
    if (answered) { next(); return; }
    tried++;
    var ok = isCorrect(input.value, cur);
    if (ok) right++;
    show(ok, false);
  });
  revealBtn.addEventListener("click", function () { if (cur && !answered) { tried++; show(false, true); } });
  nextBtn.addEventListener("click", next);
  hearBtn.addEventListener("click", function () { if (cur && global.KD_TTS) global.KD_TTS.speak(cur.kana); });
  if (scriptSel) scriptSel.addEventListener("change", next);
  next();
})(typeof window !== "undefined" ? window : globalThis);
