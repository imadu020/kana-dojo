/* KanaDojo — ad loader (fleet pattern).
   Adsterra website 6268112 (registered 10 Dec 2026, Approved) — the site's
   own invoke keys are pasted into ADS_CONFIG below. page-top = 728x90
   banner · in-content = 300x250 banner · page-bottom = Native banner.
   No popunder, no social bar — ever. Empty slots remove themselves. */
window.ADS_CONFIG = {
  slots: {
    "page-top": "<script>atOptions={'key':'290dd9866f0e3885ab6331cabce7fed5','format':'iframe','height':90,'width':728,'params':{}};</script><script data-cfasync=\"false\" src=\"https://bauval.org/22/290dd9866f0e3885ab6331cabce7fed5/invoke.js\"></script>",
    "in-content": "<script>atOptions={'key':'63a56ab92029fa666689b0df7924a1d3','format':'iframe','height':250,'width':300,'params':{}};</script><script data-cfasync=\"false\" src=\"https://bauval.org/22/63a56ab92029fa666689b0df7924a1d3/invoke.js\"></script>",
    "native": "<script async fetchpriority=\"high\" data-cfasync=\"false\" src=\"https://bauval.org/21/d58c43f175b6b2db049fdda0de63d2ac/invoke.js\"></script><div id=\"container-d58c43f175b6b2db049fdda0de63d2ac\"></div>",
    "page-bottom": "<script>atOptions={'key':'63a56ab92029fa666689b0df7924a1d3','format':'iframe','height':250,'width':300,'params':{}};</script><script data-cfasync=\"false\" src=\"https://bauval.org/22/63a56ab92029fa666689b0df7924a1d3/invoke.js\"></script>"
  },
  /* Smartlink (placement 32775172) — rendered in the footer as the labelled
     "Sponsored" link (see build.py foot()). */
  smartlink: "https://araplhn.org/4/e940dda56dfa37ce8ddee3b0b2fd61c5"
};
/* Genuine-download Smartlink hook (fleet pattern): inert while smartlink is empty. */
window.noteGenuineDownload = function () {
  try {
    var url = (window.ADS_CONFIG || {}).smartlink;
    if (!url) return false;
    if (window.sessionStorage.getItem("kd-smartlink-shown")) return false;
    window.sessionStorage.setItem("kd-smartlink-shown", "1");
    window.open(url, "_blank", "noopener");
    return true;
  } catch (e) { return false; }
};

/* Loader (16 Dec ads fix, batch7d): sequential, no atOptions clobber,
   20s fill window, label only on fill, display:none slots never load.
   Placement repair: a leader sitting above the hero (old template) moves
   below the hero; if the page has no Native slot (old pages bundled it
   into page-bottom), one is inserted after the tool/result block. */
(function () {
  function place() {
    var main = document.querySelector("main");
    var leader = document.querySelector('.ad-slot[data-slot="page-top"]');
    var hero = main && main.querySelector(":scope > section");
    if (leader && hero && (leader.compareDocumentPosition(hero) & Node.DOCUMENT_POSITION_FOLLOWING)) {
      hero.insertAdjacentElement("afterend", leader);
    }
    if (!document.querySelector('.ad-slot[data-slot="native"]') &&
        window.ADS_CONFIG && window.ADS_CONFIG.slots && window.ADS_CONFIG.slots["native"]) {
      var n = document.createElement("div");
      n.className = "ad-slot"; n.setAttribute("data-slot", "native");
      var tool = document.querySelector(".tool-shell,.tool,[data-explorer],[data-drill],#pair-checker,.map-wrap");
      var bottom = document.querySelector('.ad-slot[data-slot="page-bottom"]');
      if (tool) tool.insertAdjacentElement("afterend", n);
      else if (bottom) bottom.insertAdjacentElement("beforebegin", n);
    }
  }
  function run() {
    place();
    var cfg = window.ADS_CONFIG;
    if (!cfg || !cfg.slots) return;
    var queue = Array.prototype.slice.call(document.querySelectorAll(".ad-slot[data-slot]"));
    function filled(el) {
      var ok = false;
      el.querySelectorAll("iframe").forEach(function (f) { if (f.offsetHeight > 0) ok = true; });
      if (!ok) el.querySelectorAll("[id^='container-']").forEach(function (c) {
        if (c.childElementCount > 0 && c.offsetHeight > 0) ok = true;
      });
      return ok;
    }
    function watch(el) {
      var tries = 0;
      var t = setInterval(function () {
        tries++;
        if (filled(el)) { el.classList.add("filled"); clearInterval(t); }
        else if (tries >= 40) { clearInterval(t); el.remove(); } /* 20s */
      }, 500);
    }
    function loadNext() {
      var el = queue.shift();
      if (!el) return;
      var code = cfg.slots[el.getAttribute("data-slot")];
      if (!code || getComputedStyle(el).display === "none") {
        if (!code) el.remove();
        loadNext(); return;
      }
      var label = document.createElement("div");
      label.className = "ad-label"; label.textContent = "Advertisement";
      var body = document.createElement("div");
      body.className = "ad-body"; body.innerHTML = code;
      el.appendChild(label); el.appendChild(body);
      watch(el);
      var scripts = Array.prototype.slice.call(body.querySelectorAll("script"));
      (function runScript() {
        var old = scripts.shift();
        if (!old) { loadNext(); return; }
        var s = document.createElement("script");
        for (var i = 0; i < old.attributes.length; i++)
          s.setAttribute(old.attributes[i].name, old.attributes[i].value);
        if (old.textContent) s.textContent = old.textContent;
        var advanced = false;
        function advance() { if (!advanced) { advanced = true; runScript(); } }
        if (s.src) { s.onload = advance; s.onerror = advance; setTimeout(advance, 4000); }
        old.replaceWith(s);
        if (!s.src) advance();
      })();
    }
    loadNext();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run);
  else run();
})();
