/* KanaDojo — ad loader (fleet pattern).
   Adsterra website 6268112 (registered 10 Dec 2026, Approved) — the site's
   own invoke keys are pasted into ADS_CONFIG below. page-top = 728x90
   banner · in-content = 300x250 banner · page-bottom = Native banner.
   No popunder, no social bar — ever. Empty slots remove themselves. */
window.ADS_CONFIG = {
  slots: {
    "page-top": "<script>atOptions={'key':'290dd9866f0e3885ab6331cabce7fed5','format':'iframe','height':90,'width':728,'params':{}};</script><script data-cfasync=\"false\" src=\"https://bauval.org/22/290dd9866f0e3885ab6331cabce7fed5/invoke.js\"></script>",
    "in-content": "<script>atOptions={'key':'63a56ab92029fa666689b0df7924a1d3','format':'iframe','height':250,'width':300,'params':{}};</script><script data-cfasync=\"false\" src=\"https://bauval.org/22/63a56ab92029fa666689b0df7924a1d3/invoke.js\"></script>",
    "page-bottom": "<script async fetchpriority=\"high\" data-cfasync=\"false\" src=\"https://bauval.org/21/d58c43f175b6b2db049fdda0de63d2ac/invoke.js\"></script><div id=\"container-d58c43f175b6b2db049fdda0de63d2ac\"></div>"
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
(function () {
  var cfg = window.ADS_CONFIG || { slots: {} };
  function fill(slot) {
    var code = cfg.slots[slot.getAttribute("data-slot")];
    if (!code) return false;
    var label = document.createElement("div"); label.className="ad-label"; label.textContent="Advertisement"; slot.appendChild(label);
    var box = document.createElement("div"); box.innerHTML = code; slot.appendChild(box);
    box.querySelectorAll("script").forEach(function (old) {
      var s=document.createElement("script");
      for (var i=0;i<old.attributes.length;i++) s.setAttribute(old.attributes[i].name, old.attributes[i].value);
      s.textContent=old.textContent; old.replaceWith(s);
    });
    slot.classList.add("filled"); return true;
  }
  function run(){ document.querySelectorAll(".ad-slot[data-slot]").forEach(function(slot){ if(!fill(slot)){ setTimeout(function(){slot.remove();},4500); } }); }
  if (document.readyState==="loading") document.addEventListener("DOMContentLoaded",run); else run();
})();
