/* KanaDojo converter — romaji <-> hiragana <-> katakana.
   Pure functions (window.KDConvert / module.exports) + page wiring for
   /kana-converter/. Hepburn output; Hepburn + Kunrei/keyboard input
   spellings accepted (shi/si, chi/ti, tsu/tu, fu/hu, ji/zi).
   Rules: doubled consonant (or tch) -> small tsu; n before a consonant,
   at the end, or written n' -> n-kana; m before b/p/m -> n-kana;
   hyphen -> long-vowel mark; macrons (a with macron etc.) expand to
   the usual kana spelling (ou for long o in hiragana, mark in katakana).
   Kanji and other characters pass through unchanged — this converts
   writing systems, it does not translate. */
(function (global) {
  "use strict";
  var SYL = {
    a:"あ",i:"い",u:"う",e:"え",o:"お",
    ka:"か",ki:"き",ku:"く",ke:"け",ko:"こ",
    sa:"さ",shi:"し",su:"す",se:"せ",so:"そ",
    ta:"た",chi:"ち",tsu:"つ",te:"て",to:"と",
    na:"な",ni:"に",nu:"ぬ",ne:"ね",no:"の",
    ha:"は",hi:"ひ",fu:"ふ",he:"へ",ho:"ほ",
    ma:"ま",mi:"み",mu:"む",me:"め",mo:"も",
    ya:"や",yu:"ゆ",yo:"よ",
    ra:"ら",ri:"り",ru:"る",re:"れ",ro:"ろ",
    wa:"わ",wo:"を",n:"ん",
    ga:"が",gi:"ぎ",gu:"ぐ",ge:"げ",go:"ご",
    za:"ざ",ji:"じ",zu:"ず",ze:"ぜ",zo:"ぞ",
    da:"だ",di:"ぢ",du:"づ",de:"で",do:"ど",
    ba:"ば",bi:"び",bu:"ぶ",be:"べ",bo:"ぼ",
    pa:"ぱ",pi:"ぴ",pu:"ぷ",pe:"ぺ",po:"ぽ",
    kya:"きゃ",kyu:"きゅ",kyo:"きょ",
    sha:"しゃ",shu:"しゅ",sho:"しょ",
    cha:"ちゃ",chu:"ちゅ",cho:"ちょ",
    nya:"にゃ",nyu:"にゅ",nyo:"にょ",
    hya:"ひゃ",hyu:"ひゅ",hyo:"ひょ",
    mya:"みゃ",myu:"みゅ",myo:"みょ",
    rya:"りゃ",ryu:"りゅ",ryo:"りょ",
    gya:"ぎゃ",gyu:"ぎゅ",gyo:"ぎょ",
    ja:"じゃ",ju:"じゅ",jo:"じょ",
    bya:"びゃ",byu:"びゅ",byo:"びょ",
    pya:"ぴゃ",pyu:"ぴゅ",pyo:"ぴょ",
    fa:"ふぁ",fi:"ふぃ",fe:"ふぇ",fo:"ふぉ",
    wi:"うぃ",we:"うぇ",va:"ゔぁ",vi:"ゔぃ",vu:"ゔ",ve:"ゔぇ",vo:"ゔぉ",
    xa:"ぁ",xi:"ぃ",xu:"ぅ",xe:"ぇ",xo:"ぉ",xya:"ゃ",xyu:"ゅ",xyo:"ょ",xtsu:"っ",xtu:"っ",
    /* Kunrei / keyboard aliases */
    si:"し",ti:"ち",tu:"つ",hu:"ふ",zi:"じ",
    sya:"しゃ",syu:"しゅ",syo:"しょ",
    tya:"ちゃ",tyu:"ちゅ",tyo:"ちょ",cya:"ちゃ",cyu:"ちゅ",cyo:"ちょ",
    jya:"じゃ",jyu:"じゅ",jyo:"じょ",zya:"じゃ",zyu:"じゅ",zyo:"じょ",
    dya:"ぢゃ",dyu:"ぢゅ",dyo:"ぢょ"
  };
  var K2R = {};
  Object.keys(SYL).forEach(function (r) {
    var k = SYL[r];
    if (!K2R[k] || r.length < K2R[k].length) K2R[k] = r;
  });
  /* Preferred Hepburn spellings where aliases compete. */
  K2R["し"]="shi"; K2R["ち"]="chi"; K2R["つ"]="tsu"; K2R["ふ"]="fu";
  K2R["じ"]="ji"; K2R["ぢ"]="ji"; K2R["づ"]="zu"; K2R["を"]="wo";
  K2R["しゃ"]="sha"; K2R["しゅ"]="shu"; K2R["しょ"]="sho";
  K2R["ちゃ"]="cha"; K2R["ちゅ"]="chu"; K2R["ちょ"]="cho";
  K2R["じゃ"]="ja"; K2R["じゅ"]="ju"; K2R["じょ"]="jo";

  function hiraToKata(s) {
    return String(s).replace(/[ぁ-ヶ]/g, function (c) {
      return String.fromCharCode(c.charCodeAt(0) + 0x60);
    });
  }
  function kataToHira(s) {
    return String(s).replace(/[ァ-ヶ]/g, function (c) {
      return String.fromCharCode(c.charCodeAt(0) - 0x60);
    });
  }

  var MACRON = {"ā":"aa","ī":"ii","ū":"uu","ē":"ee","ō":"ou"};
  function romajiToHiragana(input) {
    var s = String(input == null ? "" : input).toLowerCase()
      .replace(/[āīūēō]/g, function (c) { return MACRON[c]; });
    /* Greetings whose final particle is pronounced wa but written ha. */
    s = s.replace(/konnichiwa/g, "こんにちは").replace(/konbanwa/g, "こんばんは");
    var out = "", i = 0;
    while (i < s.length) {
      var rest = s.slice(i), c = s[i];
      if (c === "-") { out += "ー"; i++; continue; }
      if (c === "'" || c === "’") { i++; continue; }
      /* n' forces the n-kana */
      if (c === "n" && (rest[1] === "'" || rest[1] === "’")) { out += "ん"; i += 2; continue; }
      /* nn before a vowel/y: first n is the n-kana, second starts a syllable */
      if (rest.indexOf("nn") === 0 && /[aiueoy]/.test(rest[2] || "")) { out += "ん"; i += 1; continue; }
      if (rest === "nn") { out += "ん"; i += 2; continue; } /* keyboard spelling */
      /* m before b/p/m is the n-kana (shimbun) */
      if (c === "m" && /[bpm]/.test(rest[1] || "")) { out += "ん"; i++; continue; }
      /* doubled consonant (not n) or tch/cch -> small tsu */
      if (/[bcdfghjkprstvwz]/.test(c) && (rest[1] === c || (c === "t" && rest.indexOf("tch") === 0) || (c === "c" && rest.indexOf("cch") === 0))) {
        out += "っ"; i++; continue;
      }
      var matched = null;
      for (var len = Math.min(4, rest.length); len >= 1; len--) {
        var cand = rest.slice(0, len);
        if (cand === "n") {
          /* bare n only when no vowel/y follows (else na/ni/nya wins above) */
          if (/[aiueoy]/.test(rest[1] || "")) continue;
          matched = "n"; break;
        }
        if (SYL[cand]) { matched = cand; break; }
      }
      if (matched) { out += SYL[matched]; i += matched.length; }
      else { out += c; i++; }
    }
    return out;
  }
  function romajiToKatakana(input) {
    /* Macrons become the long-vowel mark in katakana. */
    var s = String(input == null ? "" : input).toLowerCase()
      .replace(/[āīūēō]/g, "-");
    return hiraToKata(romajiToHiragana(s));
  }
  function kanaToRomaji(input) {
    var s = kataToHira(String(input == null ? "" : input));
    var out = "", i = 0, lastVowel = "";
    while (i < s.length) {
      var two = s.slice(i, i + 2), one = s[i];
      if (one === "ー") { out += lastVowel; i++; continue; }
      if (one === "っ") {
        var next = K2R[s.slice(i + 1, i + 3)] || K2R[s[i + 1]] || "";
        if (next) out += (next.indexOf("ch") === 0 ? "t" : next[0]);
        i++; continue;
      }
      if (K2R[two]) { out += K2R[two]; lastVowel = K2R[two].slice(-1); i += 2; continue; }
      if (K2R[one]) { out += K2R[one]; lastVowel = K2R[one].slice(-1); i++; continue; }
      out += one; i++;
    }
    return out;
  }
  /* One box in, all three scripts out. Kana input is detected; anything
     else is treated as romaji. */
  function convertAll(input) {
    var s = String(input == null ? "" : input);
    if (/[぀-ヿ]/.test(s)) {
      var h = kataToHira(s);
      return { hiragana: h, katakana: hiraToKata(h), romaji: kanaToRomaji(s), detected: "kana" };
    }
    var hh = romajiToHiragana(s);
    return { hiragana: hh, katakana: romajiToKatakana(s), romaji: s.toLowerCase(), detected: "romaji" };
  }

  var api = { romajiToHiragana: romajiToHiragana, romajiToKatakana: romajiToKatakana,
    kanaToRomaji: kanaToRomaji, hiraToKata: hiraToKata, kataToHira: kataToHira, convertAll: convertAll };
  global.KDConvert = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;

  /* ---------- page wiring (/kana-converter/) ---------- */
  if (typeof document === "undefined") return;
  var box = document.querySelector("[data-converter]");
  if (!box) return;
  var input = box.querySelector("[data-conv-input]");
  var outs = { hiragana: box.querySelector("[data-out-hiragana]"),
               katakana: box.querySelector("[data-out-katakana]"),
               romaji: box.querySelector("[data-out-romaji]") };
  var detectedEl = box.querySelector("[data-conv-detected]");
  function render() {
    var r = convertAll(input.value);
    outs.hiragana.textContent = r.hiragana || "—";
    outs.katakana.textContent = r.katakana || "—";
    outs.romaji.textContent = r.romaji || "—";
    if (detectedEl) detectedEl.textContent = !input.value.trim() ? "" :
      (r.detected === "kana" ? "Kana detected — showing hiragana, katakana and Hepburn romaji."
                             : "Romaji detected — showing hiragana and katakana.");
  }
  input.addEventListener("input", render);
  box.querySelectorAll("[data-conv-example]").forEach(function (b) {
    b.addEventListener("click", function () { input.value = b.getAttribute("data-conv-example"); render(); input.focus(); });
  });
  box.querySelectorAll("[data-copy]").forEach(function (b) {
    b.addEventListener("click", function () {
      var el = outs[b.getAttribute("data-copy")];
      var text = el ? el.textContent : "";
      if (!text || text === "—") return;
      function done() { b.textContent = "Copied ✓"; setTimeout(function () { b.textContent = "Copy"; }, 1600); }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, done);
      else done();
    });
  });
  box.querySelectorAll("[data-hear]").forEach(function (b) {
    b.addEventListener("click", function () {
      var el = outs[b.getAttribute("data-hear")];
      if (el && global.KD_TTS) global.KD_TTS.speak(el.textContent);
    });
  });
  render();
})(typeof window !== "undefined" ? window : globalThis);
