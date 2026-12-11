/* KanaDojo look-alikes — the kana learners actually confuse, drilled
   against each other. Pure data (window.KDLookalikes / module.exports)
   + page wiring for /look-alikes/. Tells are original wording. */
(function (global) {
  "use strict";
  /* Each set: kana that look alike, their romaji, and the tell. */
  var SETS = [
    { script: "hiragana", kana: ["ぬ", "め"], romaji: ["nu", "me"],
      tell: "ぬ (nu) finishes with a small extra loop at the bottom right; め (me) is the same shape with the loop left out." },
    { script: "hiragana", kana: ["る", "ろ"], romaji: ["ru", "ro"],
      tell: "る (ru) ties a loop at the end; ろ (ro) ends open, with no loop." },
    { script: "hiragana", kana: ["は", "ほ"], romaji: ["ha", "ho"],
      tell: "ほ (ho) carries an extra short stroke across the top; は (ha) does not." },
    { script: "hiragana", kana: ["さ", "き"], romaji: ["sa", "ki"],
      tell: "Count the horizontal strokes on the left: き (ki) has two, さ (sa) has one." },
    { script: "hiragana", kana: ["さ", "ち"], romaji: ["sa", "chi"],
      tell: "さ (sa) opens to the right like a c; ち (chi) bulges to the right and finishes with a flick at the bottom." },
    { script: "hiragana", kana: ["わ", "れ", "ね"], romaji: ["wa", "re", "ne"],
      tell: "Same first stroke, three endings: わ (wa) curves round and stops, れ (re) kicks out to the right, ね (ne) ends in a small loop." },
    { script: "hiragana", kana: ["あ", "お"], romaji: ["a", "o"],
      tell: "お (o) has a small extra stroke at the top right; あ (a) ends with a loop at the bottom instead." },
    { script: "katakana", kana: ["シ", "ツ"], romaji: ["shi", "tsu"],
      tell: "シ (shi): the two short strokes sit on the left and the long stroke sweeps up from the bottom. ツ (tsu): the short strokes sit on top and the long stroke drops down." },
    { script: "katakana", kana: ["ン", "ソ"], romaji: ["n", "so"],
      tell: "ン (n) has one short stroke on the left and a long stroke sweeping up; ソ (so) has its short stroke on top and the long stroke drops down." },
    { script: "katakana", kana: ["ア", "マ"], romaji: ["a", "ma"],
      tell: "マ (ma) closes into a triangle at the bottom; ア (a) stays open with a vertical stroke on the right." },
    { script: "katakana", kana: ["ク", "タ"], romaji: ["ku", "ta"],
      tell: "タ (ta) has an extra short stroke crossing the middle; ク (ku) is the plain two-stroke shape." },
    { script: "katakana", kana: ["ワ", "ウ"], romaji: ["wa", "u"],
      tell: "ウ (u) has a short stroke on top; ワ (wa) is the same frame without it." },
    { script: "katakana", kana: ["ス", "ヌ"], romaji: ["su", "nu"],
      tell: "ヌ (nu) crosses its two strokes like an X at the top; ス (su) keeps them apart." }
  ];
  var api = { SETS: SETS };
  global.KDLookalikes = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;

  if (typeof document === "undefined") return;
  var box = document.querySelector("[data-lookalikes]");
  if (!box) return;
  var promptEl = box.querySelector("[data-la-prompt]"),
      choicesEl = box.querySelector("[data-la-choices]"),
      msg = box.querySelector("[data-la-msg]"),
      scoreEl = box.querySelector("[data-la-score]");
  var cur = null, right = 0, tried = 0, answered = false;
  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function next() {
    var set = SETS[Math.floor(Math.random() * SETS.length)];
    var idx = Math.floor(Math.random() * set.kana.length);
    cur = { set: set, idx: idx };
    answered = false;
    promptEl.textContent = set.kana[idx];
    promptEl.setAttribute("aria-label", "kana " + set.kana[idx]);
    msg.textContent = ""; msg.className = "msg";
    scoreEl.textContent = right + " / " + tried + " correct";
    choicesEl.innerHTML = "";
    shuffle(set.romaji.map(function (r, i) { return { romaji: r, i: i }; })).forEach(function (o) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "choice"; b.textContent = o.romaji;
      b.addEventListener("click", function () {
        if (answered) return;
        answered = true; tried++;
        var ok = o.i === cur.idx;
        if (ok) right++;
        b.classList.add(ok ? "right" : "wrong");
        msg.textContent = (ok ? "✓ Correct — " : "✗ That was ") +
          set.kana[cur.idx] + " = " + set.romaji[cur.idx] + ". " + set.tell;
        msg.className = "msg " + (ok ? "good" : "bad");
        scoreEl.textContent = right + " / " + tried + " correct";
        setTimeout(next, ok ? 1400 : 3400);
      });
      choicesEl.appendChild(b);
    });
  }
  next();
})(typeof window !== "undefined" ? window : globalThis);
