/* KanaDojo — pronunciation via the browser's built-in speech synthesis.
   No audio files, no network: window.KD_TTS.speak(text) reads Japanese text
   aloud with a ja-JP voice when the device has one. It no-ops silently when
   speechSynthesis is unavailable. Chart pages use it through [data-say]
   buttons; the drill (app.js) calls KD_TTS.speak directly. */
(function () {
  "use strict";
  function pickVoice() {
    try {
      var voices = window.speechSynthesis.getVoices() || [];
      for (var i = 0; i < voices.length; i++) {
        if (/^ja([-_]JP)?$/i.test(voices[i].lang) || /^ja/i.test(voices[i].lang)) return voices[i];
      }
    } catch (e) { /* fall through to the default voice */ }
    return null;
  }
  function speak(text) {
    try {
      if (!("speechSynthesis" in window) || typeof window.SpeechSynthesisUtterance !== "function") return;
      var t = String(text == null ? "" : text).trim();
      if (!t) return;
      window.speechSynthesis.cancel();
      var u = new window.SpeechSynthesisUtterance(t);
      u.lang = "ja-JP";
      u.rate = 0.85;
      var v = pickVoice();
      if (v) u.voice = v;
      window.speechSynthesis.speak(u);
    } catch (e) { /* speech is a nicety — never break the page over it */ }
  }
  window.KD_TTS = { speak: speak };
  /* Voices often load asynchronously; warm the list so the first tap is fast. */
  try {
    if ("speechSynthesis" in window && typeof window.speechSynthesis.addEventListener === "function") {
      window.speechSynthesis.addEventListener("voiceschanged", pickVoice);
    }
  } catch (e) { /* ignore */ }
  /* Static pages (charts): any element with data-say speaks its kana on tap. */
  document.addEventListener("click", function (ev) {
    var el = ev.target && ev.target.closest ? ev.target.closest("[data-say]") : null;
    if (el) speak(el.getAttribute("data-say"));
  });
})();
