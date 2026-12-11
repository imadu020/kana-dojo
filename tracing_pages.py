#!/usr/bin/env python3
"""Qalam Tracing Sheets — Arabic & Urdu kids' tracing generator pages.
Added 12 Dec 2026 (niche-hunt #2, Ramadan window). Hosted inside KanaDojo as a
portable section: own CSS/JS/fonts, own URL subtree, lift-and-shift ready if a
dedicated site is created later. Generator: assets/js/tracing.js."""
CSS = '\n<link rel="stylesheet" href="/assets/css/tracing.css">'
JS = '<script src="/assets/js/tracing.js" defer></script>\n'

ARABIC = [("ا","Alif","أسد","lion"),("ب","Ba","باب","door"),("ت","Ta","تفاح","apple"),
("ث","Tha","ثعلب","fox"),("ج","Jim","جمل","camel"),("ح","Ha","حصان","horse"),
("خ","Kha","خبز","bread"),("د","Dal","دار","house"),("ذ","Dhal","ذرة","corn"),
("ر","Ra","ريشة","feather"),("ز","Zay","زهرة","flower"),("س","Sin","سيارة","car"),
("ش","Shin","شمس","sun"),("ص","Sad","صابون","soap"),("ض","Dad","ضفدع","frog"),
("ط","Ta","طائرة","aeroplane"),("ظ","Za","ظرف","envelope"),("ع","Ayn","عين","eye"),
("غ","Ghayn","غيمة","cloud"),("ف","Fa","فراشة","butterfly"),("ق","Qaf","قمر","moon"),
("ك","Kaf","كتاب","book"),("ل","Lam","ليمون","lemon"),("م","Mim","مسجد","mosque"),
("ن","Nun","نجمة","star"),("ه","Ha","هلال","crescent"),("و","Waw","وردة","rose"),
("ي","Ya","يد","hand")]
URDU = [("ا","Alif","انار","pomegranate"),("آ","Alif madda","آم","mango"),("ب","Be","بادل","cloud"),
("پ","Pe","پانی","water"),("ت","Te","تتلی","butterfly"),("ٹ","Ṭe","ٹماٹر","tomato"),
("ث","Se","ثمر","fruit"),("ج","Jim","جہاز","aeroplane"),("چ","Che","چاند","moon"),
("ح","Baṛī Ḥe","حلوہ","halwa"),("خ","Khe","خرگوش","rabbit"),("د","Dal","درخت","tree"),
("ڈ","Ḍal","ڈاک","post"),("ذ","Zal","ذائقہ","taste"),("ر","Re","روٹی","bread"),
("ڑ","Aṛe","پہاڑ","mountain"),("ز","Ze","زمین","earth"),("ژ","Zhe","ژالہ","hail"),
("س","Sin","سیب","apple"),("ش","Shin","شہد","honey"),("ص","Suad","صابن","soap"),
("ض","Zuad","ضرورت","need"),("ط","Toe","طوطا","parrot"),("ظ","Zoe","ظروف","utensils"),
("ع","Ain","عید","Eid"),("غ","Ghain","غبارہ","balloon"),("ف","Fe","فوارہ","fountain"),
("ق","Qaf","قلم","pen"),("ک","Kaf","کتاب","book"),("گ","Gaf","گھر","home"),
("ل","Lam","لیموں","lemon"),("م","Mim","مسجد","mosque"),("ن","Nun","نمک","salt"),
("ں","Nun ghunna","ماں","mother"),("و","Wao","وقت","time"),("ہ","Chhoṭī He","ہاتھی","elephant"),
("ھ","Do-chashmī He","بھائی","brother"),("ء","Hamza","چائے","tea"),("ی","Chhoṭī Ye","یقین","faith"),
("ے","Baṛī Ye","بچے","children")]

LINKS = [
 ("Arabic letter tracing worksheets","/tracing/arabic-letter-tracing-worksheets/","All 28 Arabic letters, dotted-outline, with start/middle/end forms."),
 ("Urdu alphabet tracing printable","/tracing/urdu-alphabet-tracing-printable/","The full Urdu alphabet in true Nastaliq, ready to print."),
 ("Arabic name tracing worksheets","/tracing/arabic-name-tracing-worksheets/","Your child's name in Arabic, dotted and ready to trace."),
 ("Urdu name tracing worksheets","/tracing/urdu-name-tracing-worksheets/","اردو میں بچے کا نام — personalised Nastaliq name sheets."),
 ("Arabic alphabet chart (printable)","/tracing/arabic-alphabet-chart-printable/","Wall chart: 28 letters, names, example words and joined forms."),
 ("Urdu alphabet chart (printable)","/tracing/urdu-alphabet-chart-printable/","اردو حروفِ تہجی چارٹ — every letter with an example word."),
 ("Ramadan worksheets for kids","/tracing/ramadan-worksheets-for-kids/","Ramadan words to trace — چاند، مسجد، روزہ — plus your child's name."),
]
def link_cards(exclude=""):
    cards = "".join(
        f'<a class="card" href="{u}"><span class="card-title">{t}</span>'
        f'<span class="card-ex">{d}</span><span class="card-go">Open →</span></a>'
        for t, u, d in LINKS if u != exclude)
    return f'<section><h2>More free tracing sheets</h2><div class="cards">{cards}</div></section>'

def gen(script, mode, text, title):
    return (f'<div class="trace-tool" data-tracing data-script="{script}" data-mode="{mode}" '
            f'data-text="{text}" data-title="{title}"></div>'
            '<noscript><p class="small">The generator needs JavaScript — the letter charts below still work without it.</p></noscript>')

def alpha_grid(data, cls):
    cells = "".join(
        f'<div class="alpha-cell"><span class="ag {cls}" lang="{"ur" if cls=="ur" else "ar"}">{l}</span>'
        f'<span class="an">{n}</span><span class="aw"><span class="{cls}">{w}</span> · {m}</span></div>'
        for l, n, w, m in data)
    return f'<div class="alpha-grid">{cells}</div>'

def forms_table(data, cls):
    rows = "".join(
        f'<tr><td class="{cls}">{l}</td><td style="font-size:1rem">{n}</td>'
        f'<td class="{cls}">{l}ـ</td><td class="{cls}">ـ{l}ـ</td><td class="{cls}">ـ{l}</td>'
        f'<td class="{cls}">{w}</td><td style="font-size:1rem">{m}</td></tr>'
        for l, n, w, m in data)
    return ('<div class="table-scroll"><table class="forms-table"><thead><tr><th>Letter</th><th>Name</th>'
            '<th>Start</th><th>Middle</th><th>End</th><th>Word</th><th>Meaning</th></tr></thead>'
            f'<tbody>{rows}</tbody></table></div>')

HOW = """<section><h2>How it works</h2><div class="steps">
<div class="step"><strong>1 · Type or pick</strong>Type your child's name or any words (one per line), pick a single letter, or choose the whole alphabet.</div>
<div class="step"><strong>2 · Choose the size</strong>Large letters for ages 3–5 and a first pencil, medium for 5–7, small for neat writing at 7+.</div>
<div class="step"><strong>3 · Download or print</strong>The PDF is exactly the preview — dotted outlines to join, a solid example first, and a blank row to try alone. No sign-up, no watermark, print as many copies as you like.</div>
</div></section>"""

def tracing_pages(page, faq_ld, faq_html, app_ld):
    P = {}
    common_faq = [
      ("Is it really free? Is there a watermark?",
       "Yes — completely free, no sign-up, no email, and no watermark across the sheet. Print one copy or fifty, for home or for a whole class."),
      ("Which way do children write Arabic and Urdu?",
       "Right to left. Every sheet starts at the right side of the row, and the solid example sits at the right so your child copies in the correct direction from the first pencil stroke."),
      ("What age is tracing for?",
       "Large letters suit ages 3–5 holding a thick pencil or crayon. Medium suits 5–7, and small letters help children aged 7+ write neatly on ordinary lines."),
    ]
    # ---- hub -------------------------------------------------------------
    faqs = common_faq + [
      ("Arabic or Urdu — which should I choose?",
       "Arabic letters are drawn in clear Naskh, the style used in Qur'an classes and Arabic textbooks. Urdu is drawn in true Nastaliq — the sloped, flowing style Urdu is actually written in — including the extra Urdu letters پ چ ڑ ژ گ ں ھ ے that Arabic does not have."),
      ("Can I make a sheet with my child's own name?",
       "Yes — that is the point. Type the name in Arabic or Urdu letters (or tap a popular name), and the sheet repeats it across the page: solid example, dotted rows to trace, then a blank row to write alone."),
    ]
    P["tracing/index.html"] = page(
      "Arabic & Urdu Tracing Worksheets Generator — Free Printable Name & Letter Sheets for Kids",
      "Free Arabic and Urdu tracing worksheet generator: type your child's name or pick a letter, get dotted-outline printable sheets in Arabic (Naskh) and true Nastaliq Urdu. No sign-up, no watermark, PDF download.",
      "/tracing/", f"""
<section class="hero"><p class="kicker">Free · No sign-up · No watermark · Print at home</p>
<h1>Arabic &amp; Urdu tracing worksheets, <span>made with your child's name</span></h1>
<p class="lede">Most tracing sites give you a fixed PDF or ask for an email. This one is a generator: type a name or any words, pick one letter, or print the whole alphabet — Arabic in clear Naskh, Urdu in <strong>true Nastaliq</strong>, dotted outlines your child joins with a pencil, right to left as the script is written.</p></section>
{gen("urdu","words","محمد","Urdu name tracing sheet")}
<div class="ad-slot" data-slot="in-content"></div>
{HOW}
<section><h2>Why parents use these sheets</h2>
<p>Children learning Arabic for Qur'an class or Urdu as a home language need one thing fixed worksheets cannot give: <strong>their own name</strong>, big enough to trace, in the exact letters they are learning. A sheet that says <span class="ur" lang="ur">فاطمہ</span> or <span class="ar" lang="ar">يوسف</span> gets finished; a generic alphabet page gets abandoned. Each sheet follows the order teachers use — a solid example to look at, dotted rows to trace, then a blank row with guidelines to write alone — and the guidelines (top line, dashed middle, baseline) teach where tall letters and deep tails belong, which matters more in Nastaliq than in almost any other script.</p>
<p>The designs are deliberately plain and geometric — a double border with corner diamonds, no pictures to distract from the letter shapes — so the sheets print cleanly on any home printer and suit every family.</p></section>
{link_cards()}
<section><h2>Questions, answered honestly</h2>{faq_html(faqs)}</section>""",
      faq_ld(faqs) + app_ld("Qalam Tracing Sheets", "/tracing/"), JS, CSS)

    # ---- Arabic letters --------------------------------------------------
    faqs = common_faq + [
      ("How many letters are in the Arabic alphabet?",
       "28. This page covers all of them, and the letter sheet shows each letter's start, middle and end forms, because Arabic letters change shape when they join."),
      ("Do all Arabic letters join up?",
       "No — six letters (ا د ذ ر ز و) join to the letter before them but never to the letter after. The generator says so on the sheet instead of pretending otherwise, so children learn the real rule early."),
    ]
    P["tracing/arabic-letter-tracing-worksheets/index.html"] = page(
      "Arabic Letter Tracing Worksheets — Free Printable Dotted Alphabet Sheets for Kids",
      "Free printable Arabic letter tracing worksheets: all 28 letters with dotted outlines, start/middle/end joined forms and example words. Pick a letter or print the whole alphabet. No sign-up, no watermark.",
      "/tracing/arabic-letter-tracing-worksheets/", f"""
<section class="hero"><p class="kicker">Arabic · 28 letters · Dotted outline</p>
<h1>Arabic letter tracing worksheets</h1>
<p class="lede">Pick any of the 28 Arabic letters and print a full tracing page — dotted outlines to join, the letter's joined forms, and an example word — or print the whole alphabet as one set. Letters are drawn in clear Naskh, the style children meet in Qur'an class and Arabic textbooks.</p></section>
{gen("arabic","letter","ب","Arabic letter tracing sheet")}
<div class="ad-slot" data-slot="in-content"></div>
{HOW}
<section><h2>The 28 Arabic letters</h2>{alpha_grid(ARABIC,"ar")}
<p>Tap “Whole alphabet” in the generator to turn this chart into dotted tracing pages, or “One letter” for a full page on a single letter. For a wall chart with joined forms, see the <a href="/tracing/arabic-alphabet-chart-printable/">printable Arabic alphabet chart</a>.</p></section>
{link_cards("/tracing/arabic-letter-tracing-worksheets/")}
<section><h2>Questions, answered honestly</h2>{faq_html(faqs)}</section>""",
      faq_ld(faqs) + app_ld("Arabic Letter Tracing Worksheets", "/tracing/arabic-letter-tracing-worksheets/"), JS, CSS)

    # ---- Urdu alphabet ---------------------------------------------------
    faqs = common_faq + [
      ("How many letters are in the Urdu alphabet?",
       "Urdu is usually counted as 39 letters. Alphabet charts also show آ (alif madda) and ھ (do-chashmi he) as their own tiles, so this generator shows 40 tiles — nothing your child meets in a qaida is missing."),
      ("Why does Urdu look different from Arabic here?",
       "Because Urdu is written in Nastaliq — sloped, stacked and flowing — while Arabic teaching uses Naskh. Many “Urdu” worksheets online are really Arabic-style letters. These sheets use a true Nastaliq font, so بچے trace the shapes they will actually read in Urdu books."),
    ]
    P["tracing/urdu-alphabet-tracing-printable/index.html"] = page(
      "Urdu Alphabet Tracing Printable — اردو حروفِ تہجی Dotted Worksheets in Nastaliq",
      "Free printable Urdu alphabet tracing worksheets in true Nastaliq: every letter from ا to ے with dotted outlines and example words. اردو حروف تہجی لکھنے کی مشق — no sign-up, no watermark, PDF download.",
      "/tracing/urdu-alphabet-tracing-printable/", f"""
<section class="hero"><p class="kicker">Urdu · Nastaliq · <span class="ur" lang="ur">حروفِ تہجی</span></p>
<h1>Urdu alphabet tracing printable</h1>
<p class="lede"><span class="ur" lang="ur">اردو حروفِ تہجی کی مشق</span> — the full Urdu alphabet as dotted tracing sheets in <strong>true Nastaliq</strong>, including the letters Arabic doesn't have: <span class="ur" lang="ur">پ چ ڑ ژ گ ں ھ ے</span>. Print the whole alphabet, or one letter at a time with its example word.</p></section>
{gen("urdu","alphabet","ا","Urdu alphabet tracing sheet")}
<div class="ad-slot" data-slot="in-content"></div>
{HOW}
<section><h2>Every Urdu letter, with a word</h2>{alpha_grid(URDU,"ur")}
<p>Urdu is usually counted as 39 letters; charts also show <span class="ur" lang="ur">آ</span> and <span class="ur" lang="ur">ھ</span> as their own tiles, so you will count 40 above — everything in a child's qaida is here. For the wall version see the <a href="/tracing/urdu-alphabet-chart-printable/">printable Urdu alphabet chart</a>.</p></section>
{link_cards("/tracing/urdu-alphabet-tracing-printable/")}
<section><h2>Questions, answered honestly</h2>{faq_html(faqs)}</section>""",
      faq_ld(faqs) + app_ld("Urdu Alphabet Tracing Printable", "/tracing/urdu-alphabet-tracing-printable/"), JS, CSS)

    # ---- Arabic name -----------------------------------------------------
    P["tracing/arabic-name-tracing-worksheets/index.html"] = page(
      "Arabic Name Tracing Worksheets — Personalised Printable Sheets with Your Child's Name",
      "Make a free personalised Arabic name tracing worksheet: type your child's name in Arabic letters and download a dotted-outline printable sheet. No sign-up, no watermark.",
      "/tracing/arabic-name-tracing-worksheets/", f"""
<section class="hero"><p class="kicker">Personalised · Arabic · Free PDF</p>
<h1>Arabic name tracing worksheets</h1>
<p class="lede">Type your child's name in Arabic letters — <span class="ar" lang="ar">محمد، فاطمة، مريم، يوسف</span> — or tap a popular name below, and print a sheet that repeats it across the page: solid example first, dotted rows to trace, a blank row to write alone. Children finish sheets with their own name on them.</p></section>
{gen("arabic","words","فاطمة","Arabic name tracing sheet")}
<div class="ad-slot" data-slot="in-content"></div>
{HOW}
<section><h2>Ideas beyond one name</h2>
<p>Add a second line for a surname, a sibling, or the words your child is learning this week — one word per line, each gets its own rows. Grandparents' names make a lovely gift sheet, and a class set takes a minute per child. Learning Urdu at home too? The same generator makes <a href="/tracing/urdu-name-tracing-worksheets/">Urdu name sheets in Nastaliq</a>.</p></section>
{link_cards("/tracing/arabic-name-tracing-worksheets/")}
<section><h2>Questions, answered honestly</h2>{faq_html(common_faq)}</section>""",
      faq_ld(common_faq) + app_ld("Arabic Name Tracing Worksheets", "/tracing/arabic-name-tracing-worksheets/"), JS, CSS)

    # ---- Urdu name -------------------------------------------------------
    P["tracing/urdu-name-tracing-worksheets/index.html"] = page(
      "Urdu Name Tracing Worksheets — بچے کے نام کی مشق Personalised Nastaliq Sheets",
      "Free personalised Urdu name tracing worksheets in true Nastaliq: type your child's name in Urdu and download a dotted printable sheet. اردو میں نام لکھنے کی مشق — no sign-up, no watermark.",
      "/tracing/urdu-name-tracing-worksheets/", f"""
<section class="hero"><p class="kicker">Personalised · Urdu Nastaliq · <span class="ur" lang="ur">نام کی مشق</span></p>
<h1>Urdu name tracing worksheets</h1>
<p class="lede"><span class="ur" lang="ur">اپنے بچے کا نام لکھیں اور پرنٹ کریں</span> — type your child's name in Urdu, or tap a popular name, and print a Nastaliq sheet built around it: <span class="ur" lang="ur">محمد، فاطمہ، علی، زینب</span>. Solid example, dotted rows, then a blank row to write alone — the way Urdu is really written, slope and all.</p></section>
{gen("urdu","words","فاطمہ","Urdu name tracing sheet")}
<div class="ad-slot" data-slot="in-content"></div>
{HOW}
<section><h2>More than a name</h2>
<p>One word per line means a whole week's vocabulary fits on one sheet — <span class="ur" lang="ur">امی، ابو، گھر، کتاب</span> — or make a set for siblings, each with their own name in large letters. For single letters and the full alphabet, see the <a href="/tracing/urdu-alphabet-tracing-printable/">Urdu alphabet tracing printable</a>.</p></section>
{link_cards("/tracing/urdu-name-tracing-worksheets/")}
<section><h2>Questions, answered honestly</h2>{faq_html(common_faq)}</section>""",
      faq_ld(common_faq) + app_ld("Urdu Name Tracing Worksheets", "/tracing/urdu-name-tracing-worksheets/"), JS, CSS)

    # ---- Ramadan ---------------------------------------------------------
    faqs = common_faq + [
      ("When is Ramadan?",
       "Ramadan moves about eleven days earlier each year; it is expected to begin around 8 February 2027 (the exact start depends on the moon sighting). These sheets are ready whenever your family starts — print the word set now and add your child's name."),
      ("Are these religious lessons?",
       "No — they are handwriting practice with Ramadan vocabulary: moon, mosque, fast, iftar, sehri, dua. Families and teachers add the meaning in their own way."),
    ]
    P["tracing/ramadan-worksheets-for-kids/index.html"] = page(
      "Ramadan Worksheets for Kids — Free Printable Tracing Sheets (Arabic & Urdu)",
      "Free printable Ramadan tracing worksheets for kids: Ramadan words in Arabic and Urdu Nastaliq — چاند، مسجد، روزہ، افطار — plus personalised name sheets. No sign-up, no watermark.",
      "/tracing/ramadan-worksheets-for-kids/", f"""
<section class="hero"><p class="kicker">Ramadan · Arabic &amp; Urdu · Free printable</p>
<h1>Ramadan worksheets for kids</h1>
<p class="lede">Trace the words of the month — <span class="ur" lang="ur">رمضان، چاند، مسجد، روزہ، افطار، سحری، دعا</span> — in dotted Nastaliq, then add your child's name for a sheet that is theirs. Switch to Arabic for <span class="ar" lang="ar">رمضان، هلال، مسجد، صوم، إفطار</span>. Ramadan is expected around 8 February 2027; print early and keep a folder ready.</p></section>
{gen("urdu","words","رمضان|چاند|مسجد|روزہ|افطار|سحری","Ramadan tracing sheet")}
<div class="ad-slot" data-slot="in-content"></div>
{HOW}
<section><h2>Make a Ramadan folder</h2>
<p>Print one word sheet for each week, a name sheet for the fridge door, and the <a href="/tracing/urdu-alphabet-tracing-printable/">full alphabet</a> for quiet afternoons before iftar. Large letters suit little ones who are fasting for a few hours and proud of it; small letters give older children neat-writing practice. Everything is free and watermark-free, so a whole madrasa class set costs only paper.</p></section>
{link_cards("/tracing/ramadan-worksheets-for-kids/")}
<section><h2>Questions, answered honestly</h2>{faq_html(faqs)}</section>""",
      faq_ld(faqs) + app_ld("Ramadan Worksheets for Kids", "/tracing/ramadan-worksheets-for-kids/"), JS, CSS)

    # ---- charts ----------------------------------------------------------
    P["tracing/arabic-alphabet-chart-printable/index.html"] = page(
      "Arabic Alphabet Chart Printable — 28 Letters with Joined Forms & Example Words",
      "Free printable Arabic alphabet chart: all 28 letters with names, start/middle/end joined forms and example words, plus dotted tracing pages from the same generator.",
      "/tracing/arabic-alphabet-chart-printable/", f"""
<section class="hero"><p class="kicker">Wall chart · Arabic · Free</p>
<h1>Arabic alphabet chart — printable</h1>
<p class="lede">All 28 Arabic letters with their names, joined forms and an example word each. Print this page for the wall, then turn the same alphabet into dotted tracing sheets below.</p></section>
<section>{forms_table(ARABIC,"ar")}
<p>Six letters — <span class="ar" lang="ar">ا د ذ ر ز و</span> — never join to the letter after them, so their “start” form is simply the letter itself. That is the real rule, shown honestly in the table.</p></section>
{gen("arabic","alphabet","ا","Arabic alphabet tracing sheet")}
<div class="ad-slot" data-slot="in-content"></div>
{link_cards("/tracing/arabic-alphabet-chart-printable/")}""",
      app_ld("Arabic Alphabet Chart Printable", "/tracing/arabic-alphabet-chart-printable/"), JS, CSS)

    P["tracing/urdu-alphabet-chart-printable/index.html"] = page(
      "Urdu Alphabet Chart Printable — اردو حروفِ تہجی چارٹ with Example Words",
      "Free printable Urdu alphabet chart in Nastaliq: every letter ا to ے with names, joined forms and example words. اردو حروف تہجی چارٹ — plus dotted tracing sheets.",
      "/tracing/urdu-alphabet-chart-printable/", f"""
<section class="hero"><p class="kicker">Wall chart · Urdu Nastaliq · <span class="ur" lang="ur">حروفِ تہجی چارٹ</span></p>
<h1>Urdu alphabet chart — printable</h1>
<p class="lede">The complete Urdu alphabet in true Nastaliq — names, joined forms and an example word for every letter, from <span class="ur" lang="ur">انار</span> to <span class="ur" lang="ur">بچے</span>. Print the chart, then make dotted tracing pages from the same letters below.</p></section>
<section>{forms_table(URDU,"ur")}
<p>Urdu is usually counted as 39 letters; the chart also gives <span class="ur" lang="ur">آ</span> and <span class="ur" lang="ur">ھ</span> their own rows, as children's qaidas do. Letters such as <span class="ur" lang="ur">ا د ر و ے</span> never join to the next letter — their “start” form is the letter itself.</p></section>
{gen("urdu","alphabet","ا","Urdu alphabet tracing sheet")}
<div class="ad-slot" data-slot="in-content"></div>
{link_cards("/tracing/urdu-alphabet-chart-printable/")}""",
      app_ld("Urdu Alphabet Chart Printable", "/tracing/urdu-alphabet-chart-printable/"), JS, CSS)
    return P
