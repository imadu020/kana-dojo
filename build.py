#!/usr/bin/env python3
"""KanaDojo — hiragana & katakana adaptive trainer (SRS / Leitner).
Static build, fleet pattern. Colour #00BFA5 on white. Built 7 December 2026.
Dataset: 46 basic + 25 dakuten/handakuten + 33 yoon per script = 104 per
script, 208 total. Romaji is Hepburn. Progress lives in localStorage only."""
import json, os, re, secrets

BASE = "https://kana-dojo-o4u.pages.dev"
ROOT = os.path.dirname(os.path.abspath(__file__))
CHECKED = "11 December 2026"
LIMIT = "KanaDojo teaches the two syllabaries — the first step of Japanese, not the whole language."

# ---------------------------------------------------------------- data
# Rows: (hiragana, katakana, romaji). None = empty cell in the gojuuon table.
BASIC_ROWS = [
 [("あ","ア","a"),("い","イ","i"),("う","ウ","u"),("え","エ","e"),("お","オ","o")],
 [("か","カ","ka"),("き","キ","ki"),("く","ク","ku"),("け","ケ","ke"),("こ","コ","ko")],
 [("さ","サ","sa"),("し","シ","shi"),("す","ス","su"),("せ","セ","se"),("そ","ソ","so")],
 [("た","タ","ta"),("ち","チ","chi"),("つ","ツ","tsu"),("て","テ","te"),("と","ト","to")],
 [("な","ナ","na"),("に","ニ","ni"),("ぬ","ヌ","nu"),("ね","ネ","ne"),("の","ノ","no")],
 [("は","ハ","ha"),("ひ","ヒ","hi"),("ふ","フ","fu"),("へ","ヘ","he"),("ほ","ホ","ho")],
 [("ま","マ","ma"),("み","ミ","mi"),("む","ム","mu"),("め","メ","me"),("も","モ","mo")],
 [("や","ヤ","ya"),None,("ゆ","ユ","yu"),None,("よ","ヨ","yo")],
 [("ら","ラ","ra"),("り","リ","ri"),("る","ル","ru"),("れ","レ","re"),("ろ","ロ","ro")],
 [("わ","ワ","wa"),None,None,None,("を","ヲ","wo")],
 [("ん","ン","n"),None,None,None,None],
]
DAKUTEN_ROWS = [
 [("が","ガ","ga"),("ぎ","ギ","gi"),("ぐ","グ","gu"),("げ","ゲ","ge"),("ご","ゴ","go")],
 [("ざ","ザ","za"),("じ","ジ","ji"),("ず","ズ","zu"),("ぜ","ゼ","ze"),("ぞ","ゾ","zo")],
 [("だ","ダ","da"),("ぢ","ヂ","ji"),("づ","ヅ","zu"),("で","デ","de"),("ど","ド","do")],
 [("ば","バ","ba"),("び","ビ","bi"),("ぶ","ブ","bu"),("べ","ベ","be"),("ぼ","ボ","bo")],
 [("ぱ","パ","pa"),("ぴ","ピ","pi"),("ぷ","プ","pu"),("ぺ","ペ","pe"),("ぽ","ポ","po")],
]
YOON_ROWS = [
 [("きゃ","キャ","kya"),("きゅ","キュ","kyu"),("きょ","キョ","kyo")],
 [("しゃ","シャ","sha"),("しゅ","シュ","shu"),("しょ","ショ","sho")],
 [("ちゃ","チャ","cha"),("ちゅ","チュ","chu"),("ちょ","チョ","cho")],
 [("にゃ","ニャ","nya"),("にゅ","ニュ","nyu"),("にょ","ニョ","nyo")],
 [("ひゃ","ヒャ","hya"),("ひゅ","ヒュ","hyu"),("ひょ","ヒョ","hyo")],
 [("みゃ","ミャ","mya"),("みゅ","ミュ","myu"),("みょ","ミョ","myo")],
 [("りゃ","リャ","rya"),("りゅ","リュ","ryu"),("りょ","リョ","ryo")],
 [("ぎゃ","ギャ","gya"),("ぎゅ","ギュ","gyu"),("ぎょ","ギョ","gyo")],
 [("じゃ","ジャ","ja"),("じゅ","ジュ","ju"),("じょ","ジョ","jo")],
 [("びゃ","ビャ","bya"),("びゅ","ビュ","byu"),("びょ","ビョ","byo")],
 [("ぴゃ","ピャ","pya"),("ぴゅ","ピュ","pyu"),("ぴょ","ピョ","pyo")],
]
def entries():
    out=[]
    for kind,rows in (("basic",BASIC_ROWS),("dakuten",DAKUTEN_ROWS),("yoon",YOON_ROWS)):
        i=0
        for row in rows:
            for cell in row:
                if not cell: continue
                h,k,r=cell
                out.append({"id":f"hiragana-{kind}-{i}","script":"hiragana","kind":kind,"kana":h,"romaji":r})
                out.append({"id":f"katakana-{kind}-{i}","script":"katakana","kind":kind,"kana":k,"romaji":r})
                i+=1
    return out
ENTRIES = entries()
COUNTS = {k: sum(1 for e in ENTRIES if e["kind"]==k)//2 for k in ("basic","dakuten","yoon")}

NAV = [("Drill","/"),("Converter","/kana-converter/"),("Words","/words/"),("Look-alikes","/look-alikes/"),("Sprint","/sprint/"),("Dashboard","/dashboard/"),("Charts","/charts/"),("Guide","/guide/"),("Tracing","/tracing/"),("About","/about/")]

# Wrap runs of Japanese characters in lang="ja" spans (HTML rendering only —
# never applied to the JSON-LD copies of the same text).
JA_RE = re.compile(r'[぀-ヿ㐀-鿿]+')
def ja(s): return JA_RE.sub(lambda m: f'<span lang="ja">{m.group(0)}</span>', s)

def head(title,desc,path,ld_extra="",noindex=False,extra_head=""):
    url=BASE+path
    ld='{"@context":"https://schema.org","@type":"WebSite","name":"KanaDojo","url":"'+BASE+'/"}'
    robots='<meta name="robots" content="noindex, follow">' if noindex else ''
    canon='' if noindex else f'<link rel="canonical" href="{url}">'
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="google-site-verification" content="4cG-Xgdo_r61ClE7yeh8MrbAPYSqcxFUXi9z2Y-alfo">
<title>{title}</title>
<meta name="description" content="{desc}">
<meta name="theme-color" content="#00BFA5">
{robots}{canon}
<meta property="og:type" content="website">
<meta property="og:site_name" content="KanaDojo">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{BASE}/assets/og.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="{BASE}/assets/og.png">
<meta name="twitter:title" content="{title}">
<meta name="twitter:description" content="{desc}">
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" href="/assets/img/favicon.svg" type="image/svg+xml">
<link rel="icon" type="image/png" sizes="48x48" href="/assets/img/favicon-48.png">
<link rel="icon" type="image/png" sizes="32x32" href="/assets/img/favicon-32.png">
<link rel="icon" type="image/png" sizes="16x16" href="/assets/img/favicon-16.png">
<link rel="apple-touch-icon" sizes="180x180" href="/assets/img/apple-touch-icon.png">
<link rel="stylesheet" href="/assets/css/style.css?v=design16d">{extra_head}
<script type="application/ld+json">{ld}</script>
{ld_extra}
</head>
<body>
<a class="skip-link" href="#main">Skip to main content</a>
<header class="site-head"><div class="head-in">
<a class="brand" href="/"><img class="logo-mark" src="/assets/img/logo.svg" alt="" width="38" height="38">Kana<span>Dojo</span></a>
<nav>{''.join(f'<a href="{h}">{t}</a>' for t,h in NAV)}</nav>
</div></header>
<main id="main" tabindex="-1">
<div class="ad-slot leader-slot" data-slot="page-top"></div>
"""

SISTERS=[("Verb Conjugator","V","#006064","https://verb-conjugator.pages.dev","Spanish, French & Portuguese verbs, fully conjugated"),
("Times Tables World","T","#00B0FF","https://times-tables-world.pages.dev","Times tables practice in five languages"),
("Test Arena","A","#283593","https://test-arena-1nz.pages.dev","Every type of test, every level — timed mocks")]
def sisters():
    cards="".join(f'<a class="sister-card" style="--sc:{c}" href="{u}"><span class="sister-mark">{m}</span><span class="sister-body"><strong>{n}</strong><span>{d}</span></span><span class="sister-go">Open →</span></a>' for n,m,c,u,d in SISTERS)
    return f'<section class="sisters"><h2>Related sites</h2><div class="sister-grid">{cards}</div></section>\n'

def foot(extra_scripts=""):
    # Smartlink (Adsterra website 6268112, placement 32775172): the labelled
    # "Sponsored" footer link (fleet pattern — see assets/js/ads.js config).
    return f"""<div class="ad-slot" data-slot="page-bottom"></div>
</main>
{sisters()}
<footer class="site-foot"><div class="site-foot-in">
<p><strong>KanaDojo</strong> — learn hiragana &amp; katakana with a trainer that skips what you already know. Data checked {CHECKED}.</p>
<p class="foot-note">{LIMIT} Progress is stored only in your browser (localStorage) — no account, nothing uploaded.</p>
<p class="small"><a href="/about/">About</a> · <a href="/privacy/">Privacy</a> · <a href="/guide/">Learning guide</a> · <a href="/kana-converter/">Kana converter</a> · <a href="/words/">Read real words</a> · <a href="/look-alikes/">Look-alike kana</a> · <a href="/charts/">Kana charts</a> · <a href="/dashboard/">Dashboard</a> · <a href="/tracing/">Arabic &amp; Urdu tracing sheets</a> · <a href="https://webmintpk.pages.dev">WebMint hub — all our websites</a> · <a href="https://araplhn.org/4/e940dda56dfa37ce8ddee3b0b2fd61c5" target="_blank" rel="sponsored noopener">Sponsored</a></p>
</div></footer>
<script src="/assets/js/ads.js?v=ads16d" defer></script>
<script src="/assets/js/tts.js" defer></script>
<script src="/assets/js/kana-data.js" defer></script>
<script src="/assets/js/srs.js" defer></script>
<script src="/assets/js/app.js" defer></script>
{extra_scripts}</body></html>
"""

def faq_ld(faqs):
    data={"@context":"https://schema.org","@type":"FAQPage","mainEntity":[{"@type":"Question","name":q,"acceptedAnswer":{"@type":"Answer","text":a}} for q,a in faqs]}
    return '<script type="application/ld+json">'+json.dumps(data)+'</script>'
def faq_html(faqs): return "".join(f"<h3>{ja(q)}</h3><p>{ja(a)}</p>" for q,a in faqs)
def app_ld(name,path):
    data={"@context":"https://schema.org","@type":"WebApplication","name":name,"url":BASE+path,"applicationCategory":"EducationalApplication","operatingSystem":"Any (browser)","isAccessibleForFree":True,"offers":{"@type":"Offer","price":"0","priceCurrency":"USD"}}
    return '<script type="application/ld+json">'+json.dumps(data)+'</script>'
def page(title,desc,path,body,ld_extra="",extra_scripts="",extra_head=""):
    return head(title,desc,path,ld_extra,extra_head=extra_head)+body+foot(extra_scripts)

def chart_table(rows, script_idx):
    out='<div class="table-scroll"><table class="kana"><tbody>'
    for row in rows:
        out+="<tr>"
        for cell in row:
            if cell is None: out+="<td></td>"
            else: out+=f'<td><button type="button" class="kk" lang="ja" data-say="{cell[script_idx]}" aria-label="Hear {cell[script_idx]} ({cell[2]})" title="Hear it">{cell[script_idx]}</button><span class="rr">{cell[2]}</span></td>'
        out+="</tr>"
    return out+"</tbody></table></div>"
def chart_sections(script_name, idx):
    return f"""<h2>Basic {script_name} — 46</h2>{chart_table(BASIC_ROWS,idx)}
<h2>Dakuten &amp; handakuten — 25</h2><p>{ja('Two small strokes (dakuten ゛) or a small circle (handakuten ゜) change the sound: か ka → が ga, は ha → ば ba → ぱ pa.')}</p>{chart_table(DAKUTEN_ROWS,idx)}
<h2>Yōon combinations — 33</h2><p>{ja('An i-row kana plus a small ゃ ゅ ょ (or ャ ュ ョ) makes one blended syllable: き ki + ゃ = きゃ kya.')}</p>{chart_table(YOON_ROWS,idx)}"""

DRILL = """<div class="tool" data-drill>
  <div class="drill-controls">
    <label>Script track <select data-track><option value="hiragana">Hiragana</option><option value="katakana">Katakana</option><option value="both" selected>Both scripts</option></select></label>
    <label>Mode <select data-mode><option value="mc">Kana → romaji (multiple choice)</option><option value="typed">Kana → romaji (typed)</option><option value="romaji-kana">Romaji → kana (multiple choice)</option></select></label>
  </div>
  <p class="small" data-drill-stats role="status"></p>
  <div class="kana-big" data-prompt lang="ja">あ</div>
  <div class="choices" data-choices></div>
  <form data-typed hidden><div class="typed-row"><input type="text" data-typed-input autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="Type the romaji, e.g. shi" aria-label="Type the romaji"><button class="btn" type="submit">Check</button></div></form>
  <p class="msg" data-msg role="status"></p>
  <p><button class="btn ghost" type="button" data-next>Skip →</button> <button class="btn ghost" type="button" data-mixed>Mixed review (both scripts)</button></p>
  <p class="small">Keyboard: press <strong>1–4</strong> to pick an answer in multiple-choice mode.</p>
  <p class="tool-hint">How the engine works: new kana are introduced gradually. A correct answer promotes a character up a Leitner box and pushes its next review further away (same session while it is new at box 0, then 1, 2, 4, 7, then 14 days). A wrong answer drops it to box 0 and it resurfaces in about 10 minutes. Reach the top and answer once more and the character is <strong>mastered — it leaves your rotation</strong>. That is “skips what you know”, made visible on the <a href="/dashboard/">dashboard</a>.</p>
</div>"""

FAQS=[
 ("How many kana are there?","Each script has 46 basic characters, 25 dakuten/handakuten forms and 33 yōon combinations — 104 per script, 208 in total. KanaDojo teaches all of them, in both hiragana and katakana."),
 ("What is the difference between hiragana and katakana?","They represent exactly the same sounds. Hiragana (あ) is the rounded script used for native Japanese words and grammar. Katakana (ア) is the angular script used for foreign loanwords, names and emphasis. You need both to read real Japanese."),
 ("How does the trainer decide what to show me?","With spaced repetition (a Leitner-box scheduler). Characters you answer correctly are shown less and less often until they are marked mastered and leave the rotation; characters you miss come back within minutes. Your progress is stored only in this browser — there is no account."),
 ("Is KanaDojo free? Do I need an account?","Completely free, no account, no sign-up. Open the page and drill. Your progress, streak and dashboard live in your browser's local storage and never leave your device."),
 ("Will this teach me Japanese?","It teaches the two syllabaries — the first step of Japanese, not the whole language. After kana, the next steps are vocabulary, grammar and kanji, in that order."),
 ("How long does it take to learn hiragana and katakana?","Most learners recognise the 46 basic hiragana within one to two weeks of short daily practice, katakana in a similar stretch after that, and feel comfortable with the full 208 (dakuten and yōon included) within about a month. Reading speed keeps improving for months after that — that is what the sprint and word reading are for. Anyone promising fluency in a weekend is selling something."),
 ("Can I convert romaji to hiragana or katakana here?","Yes — the free kana converter turns romaji into hiragana and katakana as you type, and kana back into Hepburn romaji. It handles small っ (kitte → きって), ん (sensei → せんせい) and yōon (kyou → きょう). It converts writing systems, not meaning: it will not translate English into Japanese."),
 ("What romaji system does KanaDojo use?","Hepburn, the standard used in most textbooks and dictionaries: し is shi, ち is chi, つ is tsu, ふ is fu, じ is ji and を is wo (pronounced 'o' in modern Japanese)."),
]

PAGES={}
PAGES["index.html"]=page("Learn Hiragana & Katakana Free Online — Kana Quiz & Trainer | KanaDojo",
 "Learn hiragana and katakana free online: all 208 kana in an adaptive quiz trainer with spaced repetition, charts, a romaji converter and word reading. No sign-up.",
 "/", f"""
<section class="hero">
<h1>Learn kana — <span>the trainer skips what you already know</span></h1>
<p class="lede">All 208 kana (46 basic + 25 dakuten + 33 yōon, in both hiragana and katakana) taught by a real spaced-repetition engine: characters you know fade out of your rotation, characters you miss come straight back. {LIMIT}</p>
<p class="small" data-kd-summary role="status"></p>
<p><a class="btn" href="/sprint/">Try the 60-second sprint →</a> <a class="btn ghost" href="/dashboard/">My dashboard</a></p>
<div class="kana-strip" lang="ja" aria-hidden="true">あいうえお アイウエオ かきくけこ カキクケコ</div></section>
{DRILL}
<div class="ad-slot" data-slot="native"></div>
<section><h2>From zero to reading kana</h2><div class="steps">
<div class="step"><strong>1 · Drill</strong>Start above. New kana arrive a few at a time; the engine handles the scheduling.</div>
<div class="step"><strong>2 · Sprint</strong>The <a href="/sprint/">60-second sprint</a> turns recognition into speed — a stranger can go from zero to a scored sprint in under a minute.</div>
<div class="step"><strong>3 · Watch mastery grow</strong>The <a href="/dashboard/">dashboard</a> colours every character by its box, so “what you know” is visible at a glance.</div>
<div class="step"><strong>4 · Use the charts</strong>Full printable <a href="/hiragana-chart/">hiragana</a> and <a href="/katakana-chart/">katakana</a> charts for the wall — browse both from the <a href="/charts/">charts hub</a>, and tap any kana on a chart to hear it spoken.</div>
</div></section>
<section><div class="ad-slot leader-slot" data-slot="page-top"></div>
<h2>More ways to practise</h2><div class="cards">
<a class="card" href="/kana-converter/"><span class="card-title">Romaji ↔ kana converter</span><span class="card-ex">Type <em>arigatou</em> and get <span lang="ja">ありがとう</span> and <span lang="ja">アリガトウ</span> live — or paste kana to get Hepburn romaji back. Copy and hear-it buttons included.</span><span class="card-go">Convert →</span></a>
<a class="card" href="/words/"><span class="card-title">Read real Japanese words</span><span class="card-ex">78 everyday words in hiragana and katakana — <span lang="ja">ねこ</span>, <span lang="ja">がっこう</span>, <span lang="ja">コーヒー</span> — type the reading, then see the meaning.</span><span class="card-go">Read words →</span></a>
<a class="card" href="/tracing/"><span class="card-title">Arabic &amp; Urdu tracing sheets for kids</span><span class="card-ex">Free printable name and letter tracing worksheets — dotted-outline Arabic letters and true Nastaliq Urdu, personalised with your child's name. No sign-up, no watermark.</span><span class="card-go">Make a sheet →</span></a>
<a class="card" href="/look-alikes/"><span class="card-title">Look-alike kana drill</span><span class="card-ex"><span lang="ja">ぬ</span> vs <span lang="ja">め</span>, <span lang="ja">シ</span> vs <span lang="ja">ツ</span> — the pairs everyone confuses, drilled against each other with the tell explained.</span><span class="card-go">Drill the pairs →</span></a>
</div></section>
<section><div class="ad-slot" data-slot="in-content"></div>
<h2>Questions, answered honestly</h2>{faq_html(FAQS)}</section>""", faq_ld(FAQS)+app_ld("KanaDojo","/"))

PAGES["sprint/index.html"]=page("Hiragana & Katakana Test — 60-Second Kana Quiz Online | KanaDojo",
 "Test yourself free online: how many hiragana and katakana can you read in 60 seconds? Pick a script, type each romaji, get your score and missed kana. No sign-up.",
 "/sprint/", f"""
<section class="hero"><p class="kicker">Test Yourself · 60 Seconds</p><h1>The 60-second kana sprint</h1>
<p class="lede">One minute, as many kana as you can read. Type each romaji and press Enter. This is the fastest way to find out where you really stand — try it before you drill, then again after.</p></section>
<div class="tool" data-sprint>
<div class="drill-controls"><label>Script <select data-sprint-script><option value="both" selected>Hiragana + katakana</option><option value="hiragana">Hiragana only</option><option value="katakana">Katakana only</option></select></label></div>
<p class="small" data-sprint-best role="status"></p>
<p>Time left: <span class="sprint-time" data-sprint-time>60</span>s · Score: <strong data-sprint-score>0 / 0</strong></p>
<div class="kana-big" data-sprint-prompt lang="ja">あ</div>
<form data-sprint-form><div class="typed-row"><input type="text" data-sprint-input disabled autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="romaji…" aria-label="Type the romaji"><button class="btn" type="submit">Enter</button></div></form>
<p class="msg" data-sprint-msg role="status"></p>
<p><button class="btn" type="button" data-sprint-start>Start the 60-second sprint</button></p>
<p data-sprint-missed></p>
</div>
<div class="ad-slot" data-slot="in-content"></div>
<section><h2>Then close the gaps</h2><p>Every kana you missed in the sprint is exactly what the <a href="/">adaptive drill</a> will resurface first. Your sprint best is saved on this device only.</p></section>""", app_ld("Kana Sprint","/sprint/"))

PAGES["dashboard/index.html"]=page("My Kana Dashboard — Mastery, Streak & Reviews Due | KanaDojo",
 "Your kana mastery at a glance: per-character grids for hiragana and katakana, overall mastery %, day streak and reviews due now. Stored only in your browser.",
 "/dashboard/", f"""
<section class="hero"><p class="kicker">Progress · Stored Only In Your Browser</p><h1>My dashboard</h1>
<p class="lede" data-kd-summary role="status"></p>
<p class="small">Each cell shows a kana and its romaji. The cell's colour is its Leitner box — the same colours on every screen, no tapping or hovering needed:</p>
<ul class="legend"><li><span class="sw"></span> Not started</li><li><span class="sw b12"></span> Boxes 1–2 — learning</li><li><span class="sw b34"></span> Boxes 3–4 — nearly there</li><li><span class="sw b5"></span> Box 5 — one more correct answer masters it</li><li><span class="sw mastered"></span> <strong>Mastered — out of your rotation</strong></li></ul></section>
<section><h2>Hiragana mastery — 104 characters</h2><div class="grid" data-mastery-grid="hiragana"></div></section>
<section><h2>Katakana mastery — 104 characters</h2><div class="grid" data-mastery-grid="katakana"></div></section>
<div class="ad-slot" data-slot="in-content"></div>
<section><h2>Manage your progress</h2><p>Progress lives in this browser's local storage (no account — stated up front). Clearing this site's data deletes it.</p>
<p><button class="btn ghost" type="button" data-reset-progress>Reset all progress</button> <a class="btn" href="/">Back to the drill →</a></p></section>""")

for slug,name,idx in (("hiragana-chart","Hiragana",0),("katakana-chart","Katakana",1)):
    PAGES[f"{slug}/index.html"]=page(f"{name} Chart — Basic, Dakuten & Yōon (Printable) | KanaDojo",
     f"The complete {name.lower()} chart: 46 basic characters, 25 dakuten/handakuten and 33 yōon combinations with Hepburn romaji. Printable, free.",
     f"/{slug}/", f"""
<section class="hero"><p class="kicker">{name} Chart · Printable</p><h1>The full {name.lower()} chart</h1>
<p class="lede">46 basic + 25 dakuten/handakuten + 33 yōon = 104 characters, with Hepburn romaji under every one. <strong>Tap any kana to hear it spoken aloud.</strong> <button class="btn ghost" type="button" onclick="window.print()">Print this chart</button></p></section>
<section>{chart_sections(name.lower(),idx)}</section>
<div class="ad-slot" data-slot="in-content"></div>
<section><h2>Charts show you the map — drills teach you the territory</h2><p>A chart alone does not stick. Run the <a href="/">adaptive drill</a> and the same characters are scheduled by what you actually remember.</p></section>""")

PAGES["charts/index.html"]=page("Kana Charts — Hiragana & Katakana Charts with Romaji | KanaDojo","Free printable hiragana and katakana charts with Hepburn romaji: 46 basic, 25 dakuten and 33 yōon per script — 208 kana in total. Tap any kana to hear it.","/charts/",
 f"""<section class="hero"><h1>Kana charts</h1><p class="lede">Pick a script — both charts are complete and printable.</p></section>
<section><div class="cards"><a class="card" href="/hiragana-chart/"><span class="card-title">Hiragana chart</span><span class="card-ex"><span lang="ja">あ</span> — the rounded script for native words and grammar. 104 characters, tap any kana to hear it.</span><span class="card-go">Open →</span></a>
<a class="card" href="/katakana-chart/"><span class="card-title">Katakana chart</span><span class="card-ex"><span lang="ja">ア</span> — the angular script for loanwords and names. 104 characters, tap any kana to hear it.</span><span class="card-go">Open →</span></a></div>
<h2>What is on each chart</h2>
<ul class="notes"><li><strong>46 basic kana</strong> — the gojūon table: five vowels, then the k, s, t, n, h, m, y, r and w rows, plus <span lang="ja">ん</span>.</li>
<li><strong>25 dakuten &amp; handakuten</strong> — the same shapes with two small strokes (<span lang="ja">か→が</span>) or a small circle (<span lang="ja">は→ぱ</span>).</li>
<li><strong>33 yōon combinations</strong> — an i-row kana plus small <span lang="ja">ゃ ゅ ょ</span>: <span lang="ja">きゃ</span> kya, <span lang="ja">しゃ</span> sha, <span lang="ja">ちゃ</span> cha.</li></ul>
<p>104 characters per script, 208 in total, every one with Hepburn romaji underneath. Both charts print cleanly — open one and use its Print button. Then make the shapes stick with the <a href="/">adaptive drill</a>, check the pairs people confuse in the <a href="/look-alikes/">look-alike drill</a>, or convert your own words with the <a href="/kana-converter/">romaji converter</a>.</p></section>""")

PAGES["guide/index.html"]=page("How Hiragana & Katakana Differ — And a Sane Learning Order | KanaDojo",
 "Hiragana vs katakana explained plainly, which to learn first, and a sane order: basic kana, dakuten, yōon, then words. With the honest limits of kana-only study.",
 "/guide/", f"""
<section class="hero"><p class="kicker">Learning Guide</p><h1>Two scripts, one sound set — <span>and a sane order to learn them</span></h1></section>
<section><h2>How the two scripts differ</h2>
<p>Hiragana and katakana are two ways of writing the <em>same</em> syllables. <span lang="ja">あ</span> and <span lang="ja">ア</span> are both “a”; <span lang="ja">き</span> and <span lang="ja">キ</span> are both “ki”. Japanese uses them for different jobs:</p>
<ul class="notes"><li><strong>Hiragana</strong> — native Japanese words, verb and adjective endings, and grammar particles. It is the first script Japanese children learn, and the one beginners should learn first.</li>
<li><strong>Katakana</strong> — foreign loanwords (<span lang="ja">コーヒー</span>, coffee), foreign names, scientific terms and emphasis, a bit like italics.</li>
<li><strong>Kanji</strong> — the Chinese-derived characters for word roots. Thousands of them — and deliberately <em>not</em> what this site teaches. {LIMIT}</li></ul>
<h2>A sane learning order</h2><div class="steps">
<div class="step"><strong>1 · Hiragana basics (46)</strong>The five vowels, then row by row: k, s, t, n, h, m, y, r, w. Most learners can recognise these within a week of short daily drills.</div>
<div class="step"><strong>2 · Dakuten (25)</strong>Not new shapes — small marks on shapes you know: <span lang="ja">か→が, さ→ざ, た→だ, は→ば/ぱ</span>.</div>
<div class="step"><strong>3 · Yōon (33)</strong>Small <span lang="ja">ゃ ゅ ょ</span> combinations: <span lang="ja">きゃ</span> kya, <span lang="ja">しゃ</span> sha, <span lang="ja">ちゃ</span> cha. Again, blends of known shapes.</div>
<div class="step"><strong>4 · Katakana, same order</strong>The sounds are identical, so this is pure shape-learning — the drill's katakana track reuses everything you already know.</div>
<div class="step"><strong>5 · Words, not more charts</strong>Once kana are automatic, read real words. Speed comes from the <a href="/sprint/">sprint</a> and from reading, not from re-studying the chart.</div>
</div>
<h2>How long does it actually take?</h2>
<p>Honest ranges, not promises: most learners recognise the 46 basic hiragana within <strong>one to two weeks</strong> of short daily practice, katakana in a similar stretch, and the full 208 — dakuten and yōon included — within <strong>about a month</strong>. Reading them <em>fast</em>, without sounding each one out, takes longer and comes from reading real words, which is why KanaDojo has a <a href="/words/">word-reading mode</a> and a <a href="/sprint/">60-second sprint</a> alongside the drill. Short daily sessions beat one long cram: the spaced-repetition engine is built for exactly that.</p>
<h2>The pairs everyone confuses</h2>
<p>A handful of near-twin shapes cause most early mistakes: <span lang="ja">ぬ/め</span>, <span lang="ja">る/ろ</span>, <span lang="ja">は/ほ</span> in hiragana and <span lang="ja">シ/ツ</span>, <span lang="ja">ン/ソ</span> in katakana. They are worth drilling against each other, not in isolation — the <a href="/look-alikes/">look-alike drill</a> does exactly that and explains the tell after every answer.</p>
<p class="small">Facts checked {CHECKED}. Romaji on this site is Hepburn.</p></section>
<section><h2>Questions, answered honestly</h2>{faq_html(FAQS)}</section>""", faq_ld(FAQS))

PAGES["about/index.html"]=page("About KanaDojo — A Free Adaptive Kana Trainer",
 "What KanaDojo is, how its spaced-repetition engine works, where its kana data comes from, and what it deliberately does not teach.",
 "/about/", f"""
<section class="hero"><h1>About <span>KanaDojo</span></h1></section>
<section><p>Most kana websites are a static chart with a quiz bolted on. KanaDojo is the other way round: the product is an adaptive drill engine (a Leitner-box spaced-repetition scheduler, running entirely in your browser), and the complete charts — 46 basic, 25 dakuten/handakuten and 33 yōon per script — are the dataset underneath it.</p>
<h2>The data</h2><p>The kana dataset is factual script data: the standard gojūon tables for hiragana and katakana with Hepburn romaji, including the irregular readings (<span lang="ja">し</span> shi, <span lang="ja">ち</span> chi, <span lang="ja">つ</span> tsu, <span lang="ja">ふ</span> fu, <span lang="ja">を</span> wo). Counts are exact and test-verified: 104 characters per script, 208 in total.</p>
<h2>What KanaDojo is not</h2><p>{LIMIT} It does not teach kanji, vocabulary or grammar, and it will not make you fluent — it gets the first gate out of your way, properly.</p>
<p class="small">Facts checked {CHECKED}.</p></section>""")

PAGES["privacy/index.html"]=page("Privacy — KanaDojo","Your progress never leaves your device. No account, no server-side tracking of your answers.","/privacy/","""
<section class="hero"><h1>Privacy</h1></section>
<section><p>Every drill on KanaDojo runs entirely in your browser. Your answers, mastery, streak and sprint best are stored only in your browser's local storage — they are never sent to a server, and there is no account to sign into. Clearing this site's data deletes them.</p>
<p>Advertising: this site is supported by ads served through Adsterra (banner and native units, plus a labelled “Sponsored” link in the footer). Adsterra may set cookies or use similar technology to serve and measure those ads, under its own privacy policy. There are no popunder or social-bar ads on this site. Your drill answers and progress are still never shared with advertisers — they never leave your browser.</p>
<p class="small">This page was corrected on 11 December 2026: an earlier version wrongly said no ads were served, after ads had in fact been switched on (10 December 2026). Sorry for the stale text.</p></section>""")


CONV_FAQS=[
 ("How do I convert romaji to hiragana?","Type or paste the romaji — the Japanese word in Latin letters, like arigatou or sensei — into the box. The hiragana appears as you type (ありがとう, せんせい), with the katakana version underneath. Copy either with its Copy button."),
 ("How do I convert hiragana or katakana to romaji?","Paste kana into the same box. The converter detects kana automatically and shows Hepburn romaji: がっこう becomes gakkou, コーヒー becomes koohii."),
 ("How do I type the small っ, ん and small ゃ ゅ ょ?","Double the consonant for small っ (kitte → きって, matcha → まっちゃ). The letter n becomes ん before a consonant or at the end of a word (sensei → せんせい); write n' to force ん before a vowel (kin'en → きんえん, but kinen → きねん). Add a y-sound for small ゃ ゅ ょ (kyou → きょう, sha → しゃ). A hyphen gives the long-vowel mark (ra-men → ラーメン)."),
 ("Which romaji spellings does the converter accept?","Hepburn (shi, chi, tsu, fu, ji) and the Kunrei/keyboard spellings (si, ti, tu, hu, zi) both work and give the same kana. Output romaji is always Hepburn."),
 ("Can it translate English into Japanese, or convert kanji?","No — honestly. It converts between writing systems for Japanese sounds: type the Japanese word in romaji (neko for cat) and you get ねこ. Typing the English word 'cat' will not give you the Japanese word. Kanji passes through unchanged, because most kanji have several readings and the right one depends on the word."),
 ("Is my text uploaded anywhere?","No. The conversion runs entirely in your browser, like everything on KanaDojo. Nothing you type is sent to a server."),
]
PAGES["kana-converter/index.html"]=page("Romaji to Hiragana & Katakana Converter — Kana to Romaji | KanaDojo",
 "Free online converter: romaji to hiragana and katakana as you type, and kana back to Hepburn romaji. Handles っ, ん and yōon. Copy buttons, no sign-up, nothing uploaded.",
 "/kana-converter/", f"""
<section class="hero"><p class="kicker">Free Converter · Runs In Your Browser</p>
<h1>Romaji to hiragana &amp; katakana converter</h1>
<p class="lede">Type Japanese in romaji — <em>arigatou</em>, <em>gakkou</em>, <em>sensei</em> — and get hiragana and katakana live. Paste kana instead and get Hepburn romaji back. One box, both directions, nothing uploaded.</p></section>
<div class="tool" data-converter>
<label for="conv-input"><strong>Type romaji, or paste hiragana / katakana</strong></label>
<textarea class="conv-input" id="conv-input" data-conv-input rows="3" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="arigatou gozaimasu — or paste ありがとう">arigatou gozaimasu</textarea>
<div class="example-row"><span class="small">Try:</span>
<button type="button" data-conv-example="gakkou">gakkou</button>
<button type="button" data-conv-example="konnichiwa">konnichiwa</button>
<button type="button" data-conv-example="toukyou">toukyou</button>
<button type="button" data-conv-example="ra-men">ra-men</button>
<button type="button" data-conv-example="ありがとう">ありがとう</button>
<button type="button" data-conv-example="コーヒー">コーヒー</button></div>
<p class="small" data-conv-detected role="status"></p>
<div class="conv-outs">
<div class="conv-out"><h2>Hiragana</h2><p class="conv-text" lang="ja" data-out-hiragana>—</p><button class="btn ghost" type="button" data-copy="hiragana">Copy</button> <button class="btn ghost" type="button" data-hear="hiragana">🔊 Hear it</button></div>
<div class="conv-out"><h2>Katakana</h2><p class="conv-text" lang="ja" data-out-katakana>—</p><button class="btn ghost" type="button" data-copy="katakana">Copy</button> <button class="btn ghost" type="button" data-hear="katakana">🔊 Hear it</button></div>
<div class="conv-out"><h2>Romaji (Hepburn)</h2><p class="conv-text" data-out-romaji>—</p><button class="btn ghost" type="button" data-copy="romaji">Copy</button></div>
</div>
<p class="tool-hint">Honest limits: this converts <em>sounds between writing systems</em>, it does not translate. Type the Japanese word in romaji (<em>neko</em>) to get <span lang="ja">ねこ</span>; typing the English word will not give you the Japanese word. Kanji passes through unchanged. Particles are written as spelled — type <em>ha</em> for the topic particle <span lang="ja">は</span> (the greetings <em>konnichiwa</em> and <em>konbanwa</em> are recognised automatically).</p>
</div>
<div class="ad-slot" data-slot="in-content"></div>
<section><h2>How the conversion rules work</h2>
<ul class="notes">
<li><strong>Doubled consonant → small <span lang="ja">っ</span></strong>: <em>kitte</em> → <span lang="ja">きって</span>, <em>gakkou</em> → <span lang="ja">がっこう</span>, <em>matcha</em> → <span lang="ja">まっちゃ</span>.</li>
<li><strong><em>n</em> before a consonant or at the end → <span lang="ja">ん</span></strong>: <em>sensei</em> → <span lang="ja">せんせい</span>, <em>shinbun</em> → <span lang="ja">しんぶん</span>. Write <em>n'</em> to force it before a vowel: <em>kin'en</em> → <span lang="ja">きんえん</span>, but <em>kinen</em> → <span lang="ja">きねん</span>.</li>
<li><strong>Y-sounds → yōon</strong>: <em>kya</em> → <span lang="ja">きゃ</span>, <em>sha</em> → <span lang="ja">しゃ</span>, <em>cho</em> → <span lang="ja">ちょ</span> — one blended syllable, not two.</li>
<li><strong>Long vowels</strong>: write them as spelled (<em>ou</em> in <em>toukyou</em> → <span lang="ja">とうきょう</span>), use a hyphen for the katakana long-vowel mark (<em>ra-men</em> → <span lang="ja">ラーメン</span>), or use macrons (<em>rāmen</em>).</li>
<li><strong>Both romaji systems accepted</strong>: Hepburn (<em>shi, chi, tsu, fu, ji</em>) and Kunrei/keyboard (<em>si, ti, tu, hu, zi</em>) give the same kana.</li>
</ul>
<p>Want to read the kana instead of converting them? Start the <a href="/">adaptive drill</a>, browse the <a href="/hiragana-chart/">hiragana chart</a> and <a href="/katakana-chart/">katakana chart</a>, or practise on <a href="/words/">real words</a>.</p></section>
<section><h2>Questions, answered honestly</h2>{faq_html(CONV_FAQS)}</section>""",
 faq_ld(CONV_FAQS)+app_ld("Kana Converter","/kana-converter/"),
 '<script src="/assets/js/converter.js" defer></script>\n')

PAGES["words/index.html"]=page("Read Real Japanese Words — Hiragana & Katakana Word Practice | KanaDojo",
 "Practise reading real Japanese words in hiragana and katakana: 78 everyday words, type the romaji, see the meaning, hear it spoken. Free, no sign-up.",
 "/words/", f"""
<section class="hero"><p class="kicker">Word Reading · 78 Real Words</p>
<h1>Read real Japanese words</h1>
<p class="lede">Charts teach shapes; words teach reading. Each card is a real everyday Japanese word written in kana — type how it reads in romaji, press Enter, and see the meaning. Hiragana words are native Japanese; katakana words are mostly loanwords you may already half-know.</p></section>
<div class="tool" data-words>
<div class="drill-controls"><label>Words in <select data-word-script><option value="both" selected>Hiragana + katakana</option><option value="hiragana">Hiragana only</option><option value="katakana">Katakana only</option></select></label></div>
<p class="small" data-word-score role="status"></p>
<div class="word-big" data-word-prompt lang="ja">ねこ</div>
<form data-word-form><div class="typed-row"><input type="text" data-word-input autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="Type the romaji, e.g. neko" aria-label="Type the romaji reading"><button class="btn" type="submit">Check</button></div></form>
<p class="msg" data-word-msg role="status"></p>
<p><button class="btn ghost" type="button" data-word-hear>🔊 Hear it</button> <button class="btn ghost" type="button" data-word-reveal>Reveal answer</button> <button class="btn ghost" type="button" data-word-next>Next word →</button></p>
<p class="tool-hint">Romaji is Hepburn as the word is written: <span lang="ja">がっこう</span> is <em>gakkou</em> (small <span lang="ja">っ</span> doubles the consonant), <span lang="ja">コーヒー</span> is <em>koohii</em> (the <span lang="ja">ー</span> lengthens the vowel). Press Enter again after checking to move to the next word.</p>
</div>
<div class="ad-slot" data-slot="in-content"></div>
<section><h2>Why words, and why now</h2>
<p>Single-kana drills build recognition; words build the habit of reading left to right without sounding out every character — the step between “I know the chart” and actually reading Japanese. Start here once the basic 46 feel familiar, and keep the <a href="/">adaptive drill</a> for the characters you still miss. The <a href="/kana-converter/">converter</a> turns any word you meet elsewhere into the other script, and the <a href="/sprint/">60-second sprint</a> measures raw speed.</p>
<p class="small">78 words: 52 hiragana, 26 katakana. Meanings are the common beginner sense of each word. {LIMIT}</p></section>""",
 app_ld("Kana Word Reading","/words/"),
 '<script src="/assets/js/words.js" defer></script>\n')

LA_SETS=[
 ("hiragana",["ぬ nu","め me"],"ぬ (nu) finishes with a small extra loop at the bottom right; め (me) is the same shape with the loop left out."),
 ("hiragana",["る ru","ろ ro"],"る (ru) ties a loop at the end; ろ (ro) ends open, with no loop."),
 ("hiragana",["は ha","ほ ho"],"ほ (ho) carries an extra short stroke across the top; は (ha) does not."),
 ("hiragana",["さ sa","き ki"],"Count the horizontal strokes on the left: き (ki) has two, さ (sa) has one."),
 ("hiragana",["さ sa","ち chi"],"さ (sa) opens to the right like a c; ち (chi) bulges to the right and finishes with a flick at the bottom."),
 ("hiragana",["わ wa","れ re","ね ne"],"Same first stroke, three endings: わ (wa) curves round and stops, れ (re) kicks out to the right, ね (ne) ends in a small loop."),
 ("hiragana",["あ a","お o"],"お (o) has a small extra stroke at the top right; あ (a) ends with a loop at the bottom instead."),
 ("katakana",["シ shi","ツ tsu"],"シ (shi): the two short strokes sit on the left and the long stroke sweeps up from the bottom. ツ (tsu): the short strokes sit on top and the long stroke drops down."),
 ("katakana",["ン n","ソ so"],"ン (n) has one short stroke on the left and a long stroke sweeping up; ソ (so) has its short stroke on top and the long stroke drops down."),
 ("katakana",["ア a","マ ma"],"マ (ma) closes into a triangle at the bottom; ア (a) stays open with a vertical stroke on the right."),
 ("katakana",["ク ku","タ ta"],"タ (ta) has an extra short stroke crossing the middle; ク (ku) is the plain two-stroke shape."),
 ("katakana",["ワ wa","ウ u"],"ウ (u) has a short stroke on top; ワ (wa) is the same frame without it."),
 ("katakana",["ス su","ヌ nu"],"ヌ (nu) crosses its two strokes like an X at the top; ス (su) keeps them apart."),
]
def la_cards():
    out=""
    for script,pair,tell in LA_SETS:
        kana=" ".join(p.split()[0] for p in pair); romaji=" vs ".join(p.split()[1] for p in pair)
        out+=f'<div class="pair"><div class="pair-kana" lang="ja">{kana}</div><div class="pair-romaji">{romaji}</div><p>{ja(tell)}</p><p class="small">{script.capitalize()}</p></div>'
    return out
PAGES["look-alikes/index.html"]=page("Look-Alike Kana — Similar Hiragana & Katakana Drill | KanaDojo",
 "The kana everyone confuses — ぬ vs め, る vs ろ, シ vs ツ, ン vs ソ — drilled against each other free online, with the tell explained after every answer.",
 "/look-alikes/", f"""
<section class="hero"><p class="kicker">Confusable Kana · 13 Sets</p>
<h1>Look-alike kana, drilled against each other</h1>
<p class="lede">Most early kana mistakes are not the whole chart — they are a handful of near-twin shapes. This drill only ever asks those, and the wrong answers are always the look-alikes themselves, so every question trains the exact distinction you keep missing.</p></section>
<div class="tool" data-lookalikes>
<p class="small" data-la-score role="status"></p>
<div class="kana-big" data-la-prompt lang="ja">ぬ</div>
<div class="choices" data-la-choices></div>
<p class="msg" data-la-msg role="status"></p>
</div>
<div class="ad-slot" data-slot="in-content"></div>
<section><h2>The 13 sets, and how to tell them apart</h2>
<div class="pair-grid">{la_cards()}</div>
<p>Once the pairs stop tripping you, go back to the <a href="/">adaptive drill</a> for the full 208, test speed in the <a href="/sprint/">sprint</a>, and read the shapes in context on the <a href="/words/">word-reading page</a>. Full reference: <a href="/hiragana-chart/">hiragana chart</a> · <a href="/katakana-chart/">katakana chart</a>.</p></section>""",
 app_ld("Look-Alike Kana Drill","/look-alikes/"),
 '<script src="/assets/js/lookalikes.js" defer></script>\n')

from tracing_pages import tracing_pages
PAGES.update(tracing_pages(page, faq_ld, faq_html, app_ld))

PAGES["404.html"]=head("Page not found — KanaDojo","That page is not here.","/404.html",noindex=True)+"""
<section class="hero"><h1>404 — <span>that page is not here</span></h1><p class="lede">The drill is:</p><p><a class="btn" href="/">Open KanaDojo</a></p></section>"""+foot()

def make_og():
    try:
        from PIL import Image, ImageDraw, ImageFont
        img=Image.new("RGB",(1200,630),(0,191,165)); d=ImageDraw.Draw(img)
        mark=Image.open(os.path.join(ROOT,"assets","img","icon-512.png")).convert("RGBA").resize((340,340))
        img.paste(mark,(80,145),mark)
        fb="/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf"
        fr="/usr/share/fonts/truetype/noto/NotoSans-Regular.ttf"
        d.text((470,215),"KanaDojo",font=ImageFont.truetype(fb,110),fill=(255,255,255))
        d.text((474,350),"Learn hiragana & katakana",font=ImageFont.truetype(fr,52),fill=(255,255,255))
        d.text((474,420),"208 kana · adaptive spaced repetition",font=ImageFont.truetype(fr,40),fill=(224,255,250))
        img.save(os.path.join(ROOT,"assets","og.png"))
    except Exception as e:
        print("og.png skipped:",e)

def build():
    # kana data for the browser / tests
    with open(os.path.join(ROOT,"assets","js","kana-data.js"),"w",encoding="utf-8") as f:
        f.write("/* Generated by build.py from the dataset in build.py — do not edit by hand. */\n")
        f.write("window.KANA_DATA="+json.dumps(ENTRIES,ensure_ascii=False)+";\n")
        f.write('if (typeof module!=="undefined"&&module.exports) module.exports=window.KANA_DATA;\n')
    make_og()
    # IndexNow key file (generated once, then stable)
    keys=[fn[:-4] for fn in os.listdir(ROOT) if len(fn)==36 and fn.endswith(".txt") and all(c in "0123456789abcdef" for c in fn[:-4])]
    if not keys:
        key=secrets.token_hex(16)
        with open(os.path.join(ROOT,key+".txt"),"w") as f: f.write(key)
    for rel,html in PAGES.items():
        path=os.path.join(ROOT,rel); os.makedirs(os.path.dirname(path),exist_ok=True)
        with open(path,"w",encoding="utf-8") as f: f.write(html)
    urls=[BASE+("/" if rel=="index.html" else "/"+rel.replace("index.html","")) for rel in PAGES if rel!="404.html"]
    sm=['<?xml version="1.0" encoding="UTF-8"?>','<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']+[f"<url><loc>{u}</loc></url>" for u in sorted(urls)]+["</urlset>"]
    with open(os.path.join(ROOT,"sitemap.xml"),"w",encoding="utf-8") as f: f.write("\n".join(sm)+"\n")
    with open(os.path.join(ROOT,"robots.txt"),"w",encoding="utf-8") as f: f.write(f"User-agent: *\nAllow: /\nSitemap: {BASE}/sitemap.xml\n")
    print(f"KanaDojo built: {len(PAGES)} pages (incl. 404), dataset {len(ENTRIES)} kana (basic {COUNTS['basic']}x2, dakuten {COUNTS['dakuten']}x2, yoon {COUNTS['yoon']}x2)")

if __name__=="__main__":
    build()
