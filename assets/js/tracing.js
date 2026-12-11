/* Qalam Tracing Sheets — free Arabic & Urdu tracing worksheet generator.
   Type a name/words, pick a letter, or print the whole alphabet.
   Dotted-outline tracing is drawn on canvas (stroke + round-cap dash), so the
   preview IS the PDF: the download embeds the same drawing at 300 dpi.
   Fonts: Noto Nastaliq Urdu (true Nastaliq, RTL) + Noto Naskh Arabic, OFL,
   self-hosted. Nothing is uploaded; everything runs in the browser. */
(function () {
"use strict";
/* [letter, name, example word, example meaning] */
var ARABIC = [
["ا","Alif","أسد","lion"],["ب","Ba","باب","door"],["ت","Ta","تفاح","apple"],
["ث","Tha","ثعلب","fox"],["ج","Jim","جمل","camel"],["ح","Ha","حصان","horse"],
["خ","Kha","خبز","bread"],["د","Dal","دار","house"],["ذ","Dhal","ذرة","corn"],
["ر","Ra","ريشة","feather"],["ز","Zay","زهرة","flower"],["س","Sin","سيارة","car"],
["ش","Shin","شمس","sun"],["ص","Sad","صابون","soap"],["ض","Dad","ضفدع","frog"],
["ط","Ta","طائرة","aeroplane"],["ظ","Za","ظرف","envelope"],["ع","Ayn","عين","eye"],
["غ","Ghayn","غيمة","cloud"],["ف","Fa","فراشة","butterfly"],["ق","Qaf","قمر","moon"],
["ك","Kaf","كتاب","book"],["ل","Lam","ليمون","lemon"],["م","Mim","مسجد","mosque"],
["ن","Nun","نجمة","star"],["ه","Ha","هلال","crescent"],["و","Waw","وردة","rose"],
["ي","Ya","يد","hand"]];
var URDU = [
["ا","Alif","انار","pomegranate"],["آ","Alif madda","آم","mango"],["ب","Be","بادل","cloud"],
["پ","Pe","پانی","water"],["ت","Te","تتلی","butterfly"],["ٹ","Ṭe","ٹماٹر","tomato"],
["ث","Se","ثمر","fruit"],["ج","Jim","جہاز","aeroplane"],["چ","Che","چاند","moon"],
["ح","Baṛī Ḥe","حلوہ","halwa"],["خ","Khe","خرگوش","rabbit"],["د","Dal","درخت","tree"],
["ڈ","Ḍal","ڈاک","post"],["ذ","Zal","ذائقہ","taste"],["ر","Re","روٹی","bread"],
["ڑ","Aṛe","پہاڑ","mountain"],["ز","Ze","زمین","earth"],["ژ","Zhe","ژالہ","hail"],
["س","Sin","سیب","apple"],["ش","Shin","شہد","honey"],["ص","Suad","صابن","soap"],
["ض","Zuad","ضرورت","need"],["ط","Toe","طوطا","parrot"],["ظ","Zoe","ظروف","utensils"],
["ع","Ain","عید","Eid"],["غ","Ghain","غبارہ","balloon"],["ف","Fe","فوارہ","fountain"],
["ق","Qaf","قلم","pen"],["ک","Kaf","کتاب","book"],["گ","Gaf","گھر","home"],
["ل","Lam","لیموں","lemon"],["م","Mim","مسجد","mosque"],["ن","Nun","نمک","salt"],
["ں","Nun ghunna","ماں","mother"],["و","Wao","وقت","time"],["ہ","Chhoṭī He","ہاتھی","elephant"],
["ھ","Do-chashmī He","بھائی","brother"],["ء","Hamza","چائے","tea"],["ی","Chhoṭī Ye","یقین","faith"],
["ے","Baṛī Ye","بچے","children"]];
var NAMES = {
  arabic: ["محمد","فاطمة","علي","مريم","أحمد","عائشة","يوسف","زينب","خديجة","عمر"],
  urdu: ["محمد","فاطمہ","علی","مریم","احمد","عائشہ","یوسف","زینب","خدیجہ","عمر"]
};
var NON_JOINING = "اآدڈذرڑزژوےء"; /* letters that never join to the next letter */
function forms(letter) {
  var t = "ـ"; /* tatweel */
  return { isolated: letter, initial: letter + t, medial: t + letter + t, final: t + letter,
           joinsForward: NON_JOINING.indexOf(letter) === -1 };
}
/* Minimal PDF writer: one JPEG per page (the canvas drawing at 300 dpi). */
function buildPdf(pages, pageWpt, pageHpt) {
  var enc = new TextEncoder(), chunks = [], offsets = [], len = 0;
  function push(b) { if (typeof b === "string") b = enc.encode(b); chunks.push(b); len += b.length; }
  function obj(n, body) { offsets[n] = len; push(n + " 0 obj\n"); push(body); push("\nendobj\n"); }
  push("%PDF-1.4\n");
  var kids = pages.map(function (_, i) { return (3 + i * 3) + " 0 R"; }).join(" ");
  obj(1, "<< /Type /Catalog /Pages 2 0 R >>");
  obj(2, "<< /Type /Pages /Kids [" + kids + "] /Count " + pages.length + " >>");
  pages.forEach(function (p, i) {
    var pageObj = 3 + i * 3, imgObj = pageObj + 1, conObj = pageObj + 2;
    obj(pageObj, "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 " + pageWpt + " " + pageHpt +
      "] /Resources << /XObject << /Im" + i + " " + imgObj + " 0 R >> >> /Contents " + conObj + " 0 R >>");
    offsets[imgObj] = len;
    push(imgObj + " 0 obj\n<< /Type /XObject /Subtype /Image /Width " + p.w + " /Height " + p.h +
      " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " + p.jpeg.length + " >>\nstream\n");
    push(p.jpeg); push("\nendstream\nendobj\n");
    var content = "q " + pageWpt + " 0 0 " + pageHpt + " 0 0 cm /Im" + i + " Do Q";
    obj(conObj, "<< /Length " + content.length + " >>\nstream\n" + content + "\nendstream");
  });
  var xref = len, total = 3 + pages.length * 3;
  var out = "xref\n0 " + total + "\n0000000000 65535 f \n";
  for (var n = 1; n < total; n++) out += String(offsets[n]).padStart(10, "0") + " 00000 n \n";
  push(out + "trailer\n<< /Size " + total + " /Root 1 0 R >>\nstartxref\n" + xref + "\n%%EOF");
  var all = new Uint8Array(len), at = 0;
  chunks.forEach(function (c) { all.set(c, at); at += c.length; });
  return all;
}
if (typeof module !== "undefined" && module.exports) {
  module.exports = { ARABIC: ARABIC, URDU: URDU, forms: forms, buildPdf: buildPdf };
}

var PAPER = { a4: { w: 210, h: 297, wpt: 595, hpt: 842 }, letter: { w: 216, h: 279, wpt: 612, hpt: 792 } };
var SIZES = { large: 21, medium: 15.5, small: 11 }; /* font size in mm */
var TEAL = "#00695C", GOLD = "#B8860B", INK = "#14312b";

function fontFor(script, mm) {
  return mm + "px " + (script === "urdu" ? '"Noto Nastaliq Urdu"' : '"Noto Naskh Arabic"') + ", serif";
}
function drawText(ctx, text, x, baseline, mm, script, style) {
  ctx.font = fontFor(script, mm);
  ctx.textAlign = "right"; ctx.textBaseline = "alphabetic"; ctx.direction = "rtl";
  if (style === "solid") { ctx.fillStyle = INK; ctx.fillText(text, x, baseline); }
  else if (style === "faded") { ctx.fillStyle = "#c3cfca"; ctx.fillText(text, x, baseline); }
  else { /* dotted outline: round-cap dashed stroke follows the glyph shape */
    ctx.strokeStyle = "#5b7a72"; ctx.lineWidth = Math.max(0.32, mm * 0.028);
    ctx.lineCap = "round"; ctx.setLineDash([0.01, Math.max(0.9, mm * 0.085)]);
    ctx.strokeText(text, x, baseline); ctx.setLineDash([]);
  }
}
function textW(ctx, text, mm, script) { ctx.font = fontFor(script, mm); return ctx.measureText(text).width; }

/* Draw one sheet. ctx is pre-scaled so 1 unit = 1 mm. Returns page count drawn
   via the pages array of {draw(ctx)} closures built by layout(). */
function layout(cfg) {
  var paper = PAPER[cfg.paper], margin = 14, innerW = paper.w - margin * 2;
  var mm = SIZES[cfg.size] * (cfg.script === "urdu" ? 1.12 : 1);
  var rowH = mm * (cfg.script === "urdu" ? 1.98 : 1.58);
  var headH = 30, footH = 12;
  var rowsPerPage = Math.max(2, Math.floor((paper.h - headH - footH - margin) / rowH));
  var items = []; /* {text, label} one per row (words mode) */
  if (cfg.mode === "words") {
    cfg.lines.forEach(function (l) { if (l.trim()) items.push({ text: l.trim() }); });
    if (!items.length) items.push({ text: cfg.script === "urdu" ? "محمد" : "محمد" });
  } else if (cfg.mode === "letter") {
    var d = (cfg.script === "urdu" ? URDU : ARABIC)[cfg.letterIdx];
    items.push({ text: d[0], repeat: true, label: d[1] });
    items.push({ text: d[0], repeat: true });
    items.push({ text: d[2], label: d[3] });
    items.push({ text: d[2] });
    items.push({ text: d[0], repeat: true });
    items.push({ text: "", blank: true });
  }
  var pages = [];
  if (cfg.mode === "alphabet") {
    var data = cfg.script === "urdu" ? URDU : ARABIC;
    var cols = cfg.size === "large" ? 4 : cfg.size === "medium" ? 5 : 6;
    var cellW = innerW / cols;
    var gridRows = Math.max(1, Math.floor((paper.h - headH - footH - margin) / (rowH * 1.18)));
    var cellH = (paper.h - headH - footH - margin) / gridRows;
    var perPage = cols * gridRows;
    for (var s = 0; s < data.length; s += perPage) {
      (function (slice) {
        pages.push(function (ctx) {
          frame(ctx, paper, cfg);
          slice.forEach(function (d, i) {
            var cx = margin + (cols - 1 - (i % cols)) * cellW, cy = headH + Math.floor(i / cols) * cellH;
            ctx.strokeStyle = "#cfe7df"; ctx.lineWidth = 0.35;
            ctx.strokeRect(cx + 1, cy + 1, cellW - 2, cellH - 2);
            guidelines(ctx, cx + 3, cx + cellW - 3, cy + cellH * 0.68, mm);
            drawText(ctx, d[0], cx + cellW / 2 + textW(ctx, d[0], mm, cfg.script) / 2,
                     cy + cellH * 0.68, mm, cfg.script, cfg.style);
            ctx.direction = "ltr"; ctx.textAlign = "center"; ctx.fillStyle = "#55706a";
            ctx.font = "3.4px sans-serif"; ctx.fillText(d[1] + " · " + d[3], cx + cellW / 2, cy + cellH - 2.4);
          });
        });
      })(data.slice(s, s + perPage));
    }
    return { pages: pages, paper: paper };
  }
  /* words / letter: paginate rows */
  var rowList = [];
  items.forEach(function (it) { rowList.push(it); });
  if (cfg.mode === "words" && cfg.progression) {
    /* model rows first (already), then dotted repeats, then one blank row */
    var extra = items.map(function (it) { return { text: it.text, forceStyle: cfg.style }; });
    rowList = items.map(function (it) { return { text: it.text, modelFirst: true }; })
      .concat(extra).concat([{ text: "", blank: true }]);
  }
  if (rowList.length < rowsPerPage && items.length) {
    var blankRow = rowList.length && rowList[rowList.length - 1].blank ? rowList.pop() : null;
    var k = 0;
    while (rowList.length < rowsPerPage - (blankRow ? 1 : 0)) {
      var src = items[k % items.length]; k++;
      rowList.push({ text: src.text, repeat: src.repeat, forceStyle: cfg.style });
    }
    if (blankRow) rowList.push(blankRow);
  }
  for (var p = 0; p < rowList.length; p += rowsPerPage) {
    (function (slice) {
      pages.push(function (ctx) {
        frame(ctx, paper, cfg);
        slice.forEach(function (it, i) {
          var top = headH + i * rowH, baseline = top + rowH * 0.72;
          guidelines(ctx, margin, paper.w - margin, baseline, mm);
          if (it.blank || !it.text) return;
          var style = it.forceStyle || cfg.style;
          /* repeat the word/letter across the row, right to left */
          var w = textW(ctx, it.text, mm, cfg.script), gap = mm * 0.85;
          var x = paper.w - margin - 2, first = true;
          if (w > innerW - 4) { /* shrink a long word to fit once */
            var fit = mm * (innerW - 4) / w;
            drawText(ctx, it.text, x, baseline, fit, cfg.script, style); return;
          }
          while (x - w >= margin + 1) {
            drawText(ctx, it.text, x, baseline, mm, cfg.script,
                     (it.modelFirst && first) ? "solid" : style);
            x -= w + gap; first = false;
          }
          if (it.label) {
            ctx.direction = "ltr"; ctx.textAlign = "left"; ctx.fillStyle = "#55706a";
            ctx.font = "3.6px sans-serif"; ctx.fillText(it.label, margin, top + 4.2);
          }
        });
      });
    })(rowList.slice(p, p + rowsPerPage));
  }
  return { pages: pages, paper: paper };
}
function guidelines(ctx, x1, x2, baseline, mm) {
  ctx.lineWidth = 0.3;
  ctx.strokeStyle = "#9fc9bc"; ctx.beginPath(); ctx.moveTo(x1, baseline); ctx.lineTo(x2, baseline); ctx.stroke();
  ctx.strokeStyle = "#dcebe5"; ctx.beginPath(); ctx.moveTo(x1, baseline - mm * 0.95); ctx.lineTo(x2, baseline - mm * 0.95); ctx.stroke();
  ctx.setLineDash([1.6, 1.6]); ctx.strokeStyle = "#c8ddd5";
  ctx.beginPath(); ctx.moveTo(x1, baseline - mm * 0.48); ctx.lineTo(x2, baseline - mm * 0.48); ctx.stroke();
  ctx.setLineDash([]);
}
function frame(ctx, paper, cfg) {
  ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, paper.w, paper.h);
  ctx.strokeStyle = TEAL; ctx.lineWidth = 0.7; ctx.strokeRect(7, 7, paper.w - 14, paper.h - 14);
  ctx.strokeStyle = GOLD; ctx.lineWidth = 0.3; ctx.strokeRect(9, 9, paper.w - 18, paper.h - 18);
  /* corner diamonds — geometric, no figures */
  [[7,7],[paper.w-7,7],[7,paper.h-7],[paper.w-7,paper.h-7]].forEach(function (c) {
    ctx.save(); ctx.translate(c[0], c[1]); ctx.rotate(Math.PI / 4);
    ctx.fillStyle = GOLD; ctx.fillRect(-1.7, -1.7, 3.4, 3.4); ctx.restore();
  });
  ctx.direction = "ltr"; ctx.textAlign = "left"; ctx.fillStyle = TEAL;
  ctx.font = "700 " + (cfg.sheetTitle.length > 26 ? 5.1 : 6.2) + "px sans-serif"; ctx.fillText(cfg.sheetTitle, 14, 19);
  ctx.fillStyle = "#55706a"; ctx.font = "3.8px sans-serif";
  ctx.fillText("Trace slowly, right to left. Start at the right side of each row.", 14, 24.5);
  ctx.textAlign = "right"; ctx.fillStyle = INK; ctx.font = "4.2px sans-serif";
  ctx.fillText("Name: __________________    Date: ____________", paper.w - 14, 19);
  ctx.textAlign = "center"; ctx.fillStyle = "#8aa79d"; ctx.font = "3.2px sans-serif";
  ctx.fillText("Free tracing sheet from Qalam Tracing Sheets · kana-dojo-o4u.pages.dev/tracing — no watermark, print as many as you like",
               paper.w / 2, paper.h - 11.5);
}
function renderPage(cfg, pageIdx, pxPerMm) {
  var lay = layout(cfg), paper = lay.paper;
  var c = document.createElement("canvas");
  c.width = Math.round(paper.w * pxPerMm); c.height = Math.round(paper.h * pxPerMm);
  var ctx = c.getContext("2d"); ctx.scale(pxPerMm, pxPerMm);
  lay.pages[pageIdx](ctx);
  return { canvas: c, count: lay.pages.length, paper: paper };
}

function init(root) {
  var cfg = {
    script: root.getAttribute("data-script") || "urdu",
    mode: root.getAttribute("data-mode") || "words",
    size: "large", style: "dotted", paper: "a4", progression: true,
    letterIdx: 1, lines: (root.getAttribute("data-text") || "محمد").split("|"),
    sheetTitle: root.getAttribute("data-title") || "Tracing sheet"
  };
  root.innerHTML =
    '<div class="trace-controls">' +
    '<div><label>Script</label><div class="seg" role="group" aria-label="Script">' +
      '<button type="button" data-script-btn="arabic" aria-pressed="false">Arabic <span class="glyph ar">عربي</span></button>' +
      '<button type="button" data-script-btn="urdu" aria-pressed="false">Urdu <span class="glyph ur">اردو</span></button></div></div>' +
    '<div><label>Sheet type</label><div class="seg" role="group" aria-label="Sheet type">' +
      '<button type="button" data-mode-btn="words" aria-pressed="false">Name &amp; words</button>' +
      '<button type="button" data-mode-btn="letter" aria-pressed="false">One letter</button>' +
      '<button type="button" data-mode-btn="alphabet" aria-pressed="false">Whole alphabet</button></div></div>' +
    '<div><label for="tr-size">Letter size (difficulty)</label><select id="tr-size">' +
      '<option value="large">Large — ages 3–5, first pencil</option>' +
      '<option value="medium">Medium — ages 5–7</option>' +
      '<option value="small">Small — ages 7+, neat writing</option></select></div>' +
    '<div><label for="tr-style">Tracing style</label><select id="tr-style">' +
      '<option value="dotted">Dotted outline — join the dots</option>' +
      '<option value="faded">Light grey — trace over</option>' +
      '<option value="solid">Solid — copy underneath</option></select></div>' +
    '<div><label for="tr-paper">Paper</label><select id="tr-paper">' +
      '<option value="a4">A4 (UK / Pakistan / most of the world)</option>' +
      '<option value="letter">US Letter</option></select></div>' +
    '</div>' +
    '<div data-words-box><label for="tr-text" style="font-weight:700;color:var(--accent-deep)">Type a name or words — one per line</label>' +
    '<textarea id="tr-text" dir="rtl" lang="ur" rows="2"></textarea>' +
    '<div class="name-chips" data-chips aria-label="Popular names"></div>' +
    '<label class="checkline"><input type="checkbox" data-progression checked> ' +
    '<span>Learning steps: solid example first, then dotted rows, then a blank row to try alone</span></label></div>' +
    '<div data-letter-box hidden><label style="font-weight:700;color:var(--accent-deep)">Pick a letter</label>' +
    '<div class="letter-grid" data-letter-grid></div><p class="small" data-forms-note></p></div>' +
    '<div class="sheet-wrap"><canvas data-sheet aria-label="Preview of your tracing sheet"></canvas>' +
    '<p class="sheet-cap" data-cap></p></div>' +
    '<div class="trace-actions"><button type="button" class="btn" data-pdf>⬇ Download PDF (free)</button>' +
    '<button type="button" class="btn ghost" data-print>Print sheet</button>' +
    '<span class="small">No sign-up, no watermark. The PDF is exactly the preview above.</span></div>';
  var $ = function (s) { return root.querySelector(s); };
  var textEl = $("[data-words-box] textarea");
  textEl.value = cfg.lines.join("\n");
  function syncButtons() {
    root.querySelectorAll("[data-script-btn]").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-script-btn") === cfg.script)); });
    root.querySelectorAll("[data-mode-btn]").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-mode-btn") === cfg.mode)); });
    $("[data-words-box]").hidden = cfg.mode !== "words";
    $("[data-letter-box]").hidden = cfg.mode !== "letter";
    textEl.className = cfg.script === "urdu" ? "ur" : "ar";
    textEl.lang = cfg.script === "urdu" ? "ur" : "ar";
    var chips = $("[data-chips]"); chips.innerHTML = "";
    NAMES[cfg.script].forEach(function (n) {
      var b = document.createElement("button"); b.type = "button"; b.textContent = n;
      b.className = cfg.script === "urdu" ? "ur" : "ar";
      b.addEventListener("click", function () { textEl.value = n; cfg.lines = [n]; draw(); });
      chips.appendChild(b);
    });
    var grid = $("[data-letter-grid]"); grid.innerHTML = "";
    (cfg.script === "urdu" ? URDU : ARABIC).forEach(function (d, i) {
      var b = document.createElement("button"); b.type = "button";
      b.setAttribute("aria-pressed", String(i === cfg.letterIdx));
      b.setAttribute("aria-label", "Letter " + d[1]);
      b.innerHTML = '<span class="lg ' + (cfg.script === "urdu" ? "ur" : "ar") + '">' + d[0] +
                    '</span><span class="ln">' + d[1] + "</span>";
      b.addEventListener("click", function () { cfg.letterIdx = i; syncButtons(); draw(); });
      grid.appendChild(b);
    });
    if (cfg.mode === "letter") {
      var d = (cfg.script === "urdu" ? URDU : ARABIC)[cfg.letterIdx], f = forms(d[0]);
      var cls = cfg.script === "urdu" ? "ur" : "ar";
      $("[data-forms-note]").innerHTML = "Letter <strong>" + d[1] + "</strong> — isolated <span class=\"" + cls +
        "\">" + f.isolated + "</span> · start <span class=\"" + cls + "\">" + f.initial + "</span> · middle <span class=\"" +
        cls + "\">" + f.medial + "</span> · end <span class=\"" + cls + "\">" + f.final + "</span>" +
        (f.joinsForward ? "" : " · This letter does not join to the letter after it — that is correct, not a mistake.") +
        " Example word: <span class=\"" + cls + "\">" + d[2] + "</span> (" + d[3] + ").";
    }
  }
  var drawQueued = false;
  function draw() {
    if (drawQueued) return; drawQueued = true;
    requestAnimationFrame(function () {
      drawQueued = false;
      cfg.lines = textEl.value.split("\n");
      var fonts = cfg.script === "urdu" ? '"Noto Nastaliq Urdu"' : '"Noto Naskh Arabic"';
      document.fonts.load("40px " + fonts, "محمد").then(function () {
        var r = renderPage(cfg, 0, 4.2), c = $("[data-sheet]");
        c.width = r.canvas.width; c.height = r.canvas.height;
        c.getContext("2d").drawImage(r.canvas, 0, 0);
        $("[data-cap]").textContent = "Preview — page 1 of " + r.count +
          (r.count > 1 ? " (the PDF contains all " + r.count + " pages)" : "") +
          ". " + (cfg.script === "urdu" ? "Urdu in true Nastaliq, right to left." : "Arabic in clear Naskh, right to left.");
      });
    });
  }
  root.querySelectorAll("[data-script-btn]").forEach(function (b) {
    b.addEventListener("click", function () { cfg.script = b.getAttribute("data-script-btn"); syncButtons(); draw(); }); });
  root.querySelectorAll("[data-mode-btn]").forEach(function (b) {
    b.addEventListener("click", function () { cfg.mode = b.getAttribute("data-mode-btn"); syncButtons(); draw(); }); });
  $("#tr-size").addEventListener("change", function (e) { cfg.size = e.target.value; draw(); });
  $("#tr-style").addEventListener("change", function (e) { cfg.style = e.target.value; draw(); });
  $("#tr-paper").addEventListener("change", function (e) { cfg.paper = e.target.value; draw(); });
  $("[data-progression]").addEventListener("change", function (e) { cfg.progression = e.target.checked; draw(); });
  textEl.addEventListener("input", draw);
  $("[data-pdf]").addEventListener("click", function () {
    cfg.lines = textEl.value.split("\n");
    var lay = layout(cfg), pages = [];
    lay.pages.forEach(function (_, i) {
      var r = renderPage(cfg, i, 11.81); /* 300 dpi */
      var bin = atob(r.canvas.toDataURL("image/jpeg", 0.92).split(",")[1]);
      var bytes = new Uint8Array(bin.length);
      for (var j = 0; j < bin.length; j++) bytes[j] = bin.charCodeAt(j);
      pages.push({ jpeg: bytes, w: r.canvas.width, h: r.canvas.height });
    });
    var pdf = buildPdf(pages, lay.paper.wpt, lay.paper.hpt);
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([pdf], { type: "application/pdf" }));
    a.download = cfg.script + "-tracing-sheet.pdf";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
    if (window.noteGenuineDownload) window.noteGenuineDownload();
  });
  $("[data-print]").addEventListener("click", function () {
    cfg.lines = textEl.value.split("\n");
    var lay = layout(cfg), area = document.getElementById("print-area");
    if (!area) { area = document.createElement("div"); area.id = "print-area"; document.body.appendChild(area); }
    area.innerHTML = "";
    lay.pages.forEach(function (_, i) {
      var img = document.createElement("img");
      img.src = renderPage(cfg, i, 8).canvas.toDataURL("image/png");
      img.alt = "Tracing sheet page " + (i + 1); area.appendChild(img);
    });
    setTimeout(function () { window.print(); }, 60);
  });
  syncButtons(); draw();
}
if (typeof module !== "undefined" && module.exports) {
  module.exports.layout = layout; module.exports.PAPER = PAPER;
}
if (typeof document !== "undefined") document.querySelectorAll("[data-tracing]").forEach(init);
})();
