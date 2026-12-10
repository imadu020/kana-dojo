#!/usr/bin/env python3
"""KanaDojo — hiragana & katakana adaptive trainer (SRS / Leitner).
Static build, fleet pattern. Colour #00BFA5 on white. Built 7 December 2026.
Dataset: 46 basic + 25 dakuten/handakuten + 33 yoon per script = 104 per
script, 208 total. Romaji is Hepburn. Progress lives in localStorage only."""
import json, os, re, secrets

BASE = "https://kana-dojo-o4u.pages.dev"
ROOT = os.path.dirname(os.path.abspath(__file__))
CHECKED = "7 December 2026"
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

NAV = [("Drill","/"),("Sprint","/sprint/"),("Dashboard","/dashboard/"),("Charts","/charts/"),("Hiragana Chart","/hiragana-chart/"),("Katakana Chart","/katakana-chart/"),("Guide","/guide/"),("About","/about/")]

# Wrap runs of Japanese characters in lang="ja" spans (HTML rendering only —
# never applied to the JSON-LD copies of the same text).
JA_RE = re.compile(r'[぀-ヿ㐀-鿿]+')
def ja(s): return JA_RE.sub(lambda m: f'<span lang="ja">{m.group(0)}</span>', s)

def head(title,desc,path,ld_extra="",noindex=False):
    url=BASE+path
    ld='{"@context":"https://schema.org","@type":"WebSite","name":"KanaDojo","url":"'+BASE+'/"}'
    robots='<meta name="robots" content="noindex, follow">' if noindex else ''
    canon='' if noindex else f'<link rel="canonical" href="{url}">'
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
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
<link rel="stylesheet" href="/assets/css/style.css">
<script type="application/ld+json">{ld}</script>
{ld_extra}
</head>
<body>
<header class="site-head"><div class="head-in">
<a class="brand" href="/"><img class="logo-mark" src="/assets/img/logo.svg" alt="" width="38" height="38">Kana<span>Dojo</span></a>
<nav>{''.join(f'<a href="{h}">{t}</a>' for t,h in NAV)}</nav>
</div></header>
<main>
<div class="ad-slot leader-slot" data-slot="page-top"></div>
"""

SISTERS=[("Verb Conjugator","V","#006064","https://verb-conjugator.pages.dev","Spanish, French & Portuguese verbs, fully conjugated"),
("Times Tables World","T","#00B0FF","https://times-tables-world.pages.dev","Times tables practice in five languages"),
("Test Arena","A","#283593","https://test-arena-1nz.pages.dev","Every type of test, every level — timed mocks")]
def sisters():
    cards="".join(f'<a class="sister-card" style="--sc:{c}" href="{u}"><span class="sister-mark">{m}</span><span class="sister-body"><strong>{n}</strong><span>{d}</span></span><span class="sister-go">Open →</span></a>' for n,m,c,u,d in SISTERS)
    return f'<section class="sisters"><h2>Related sites</h2><div class="sister-grid">{cards}</div></section>\n'

def foot():
    # Smartlink (Adsterra website 6268112, placement 32775172): the labelled
    # "Sponsored" footer link (fleet pattern — see assets/js/ads.js config).
    return f"""<div class="ad-slot" data-slot="page-bottom"></div>
</main>
{sisters()}
<footer class="site-foot"><div class="site-foot-in">
<p><strong>KanaDojo</strong> — learn hiragana &amp; katakana with a trainer that skips what you already know. Data checked {CHECKED}.</p>
<p class="foot-note">{LIMIT} Progress is stored only in your browser (localStorage) — no account, nothing uploaded.</p>
<p class="small"><a href="/about/">About</a> · <a href="/privacy/">Privacy</a> · <a href="/guide/">Learning guide</a> · <a href="/charts/">Kana charts</a> · <a href="/dashboard/">Dashboard</a> · <a href="https://webmintpk.pages.dev">WebMint hub — all our websites</a> · <a href="https://araplhn.org/4/e940dda56dfa37ce8ddee3b0b2fd61c5" target="_blank" rel="sponsored noopener">Sponsored</a></p>
</div></footer>
<script src="/assets/js/ads.js" defer></script>
<script src="/assets/js/tts.js" defer></script>
<script src="/assets/js/kana-data.js" defer></script>
<script src="/assets/js/srs.js" defer></script>
<script src="/assets/js/app.js" defer></script>
</body></html>
"""

def faq_ld(faqs):
    data={"@context":"https://schema.org","@type":"FAQPage","mainEntity":[{"@type":"Question","name":q,"acceptedAnswer":{"@type":"Answer","text":a}} for q,a in faqs]}
    return '<script type="application/ld+json">'+json.dumps(data)+'</script>'
def faq_html(faqs): return "".join(f"<h3>{ja(q)}</h3><p>{ja(a)}</p>" for q,a in faqs)
def app_ld(name,path):
    data={"@context":"https://schema.org","@type":"WebApplication","name":name,"url":BASE+path,"applicationCategory":"EducationalApplication","operatingSystem":"Any (browser)","isAccessibleForFree":True,"offers":{"@type":"Offer","price":"0","priceCurrency":"USD"}}
    return '<script type="application/ld+json">'+json.dumps(data)+'</script>'
def page(title,desc,path,body,ld_extra=""):
    return head(title,desc,path,ld_extra)+body+foot()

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
  <p class="tool-hint">How the engine works: new kana are introduced gradually. A correct answer promotes a character up a Leitner box and pushes its next review further away (same session while it is new at box 0, then 1, 2, 4, 7, then 14 days). A wrong answer drops it to box 0 and it resurfaces in about 10 minutes. Reach the top and answer once more and the character is <strong>mastered — it leaves your rotation</strong>. That is “skips what you know”, made visible on the <a href="/dashboard/">dashboard</a>.</p>
</div>"""

FAQS=[
 ("How many kana are there?","Each script has 46 basic characters, 25 dakuten/handakuten forms and 33 yōon combinations — 104 per script, 208 in total. KanaDojo teaches all of them, in both hiragana and katakana."),
 ("What is the difference between hiragana and katakana?","They represent exactly the same sounds. Hiragana (あ) is the rounded script used for native Japanese words and grammar. Katakana (ア) is the angular script used for foreign loanwords, names and emphasis. You need both to read real Japanese."),
 ("How does the trainer decide what to show me?","With spaced repetition (a Leitner-box scheduler). Characters you answer correctly are shown less and less often until they are marked mastered and leave the rotation; characters you miss come back within minutes. Your progress is stored only in this browser — there is no account."),
 ("Is KanaDojo free? Do I need an account?","Completely free, no account, no sign-up. Open the page and drill. Your progress, streak and dashboard live in your browser's local storage and never leave your device."),
 ("Will this teach me Japanese?","It teaches the two syllabaries — the first step of Japanese, not the whole language. After kana, the next steps are vocabulary, grammar and kanji, in that order."),
 ("What romaji system does KanaDojo use?","Hepburn, the standard used in most textbooks and dictionaries: し is shi, ち is chi, つ is tsu, ふ is fu, じ is ji and を is wo (pronounced 'o' in modern Japanese)."),
]

PAGES={}
PAGES["index.html"]=page("KanaDojo — Learn Hiragana & Katakana Free (Adaptive Trainer)",
 "Free adaptive kana trainer: all 208 hiragana & katakana with spaced repetition that skips what you know. Charts, dashboard and a 60-second sprint — no account.",
 "/", f"""
<section class="hero"><p class="kicker">Free · No sign-up · Progress saved in your browser</p>
<h1>Learn kana — <span>the trainer skips what you already know</span></h1>
<p class="lede">All 208 kana (46 basic + 25 dakuten + 33 yōon, in both hiragana and katakana) taught by a real spaced-repetition engine: characters you know fade out of your rotation, characters you miss come straight back. {LIMIT}</p>
<p class="small" data-kd-summary role="status"></p>
<p><a class="btn" href="/sprint/">Try the 60-second sprint →</a> <a class="btn ghost" href="/dashboard/">My dashboard</a></p></section>
{DRILL}
<div class="ad-slot" data-slot="in-content"></div>
<section><h2>From zero to reading kana</h2><div class="steps">
<div class="step"><strong>1 · Drill</strong>Start above. New kana arrive a few at a time; the engine handles the scheduling.</div>
<div class="step"><strong>2 · Sprint</strong>The <a href="/sprint/">60-second sprint</a> turns recognition into speed — a stranger can go from zero to a scored sprint in under a minute.</div>
<div class="step"><strong>3 · Watch mastery grow</strong>The <a href="/dashboard/">dashboard</a> colours every character by its box, so “what you know” is visible at a glance.</div>
<div class="step"><strong>4 · Use the charts</strong>Full printable <a href="/hiragana-chart/">hiragana</a> and <a href="/katakana-chart/">katakana</a> charts for the wall — browse both from the <a href="/charts/">charts hub</a>, and tap any kana on a chart to hear it spoken.</div>
</div></section>
<section><h2>Questions, answered honestly</h2>{faq_html(FAQS)}</section>""", faq_ld(FAQS)+app_ld("KanaDojo","/"))

PAGES["sprint/index.html"]=page("60-Second Kana Sprint — Test Yourself | KanaDojo",
 "How many kana can you read in 60 seconds? A free timed sprint over the 46 basic hiragana and katakana — instant start, instant score, no sign-up.",
 "/sprint/", f"""
<section class="hero"><p class="kicker">Test Yourself · 60 Seconds</p><h1>The 60-second kana sprint</h1>
<p class="lede">One minute, as many kana as you can read. Type each romaji and press Enter. This is the fastest way to find out where you really stand — try it before you drill, then again after.</p></section>
<div class="tool" data-sprint>
<p>Time left: <span class="sprint-time" data-sprint-time>60</span>s · Score: <strong data-sprint-score>0 / 0</strong></p>
<div class="kana-big" data-sprint-prompt lang="ja">あ</div>
<form data-sprint-form><div class="typed-row"><input type="text" data-sprint-input disabled autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="romaji…" aria-label="Type the romaji"><button class="btn" type="submit">Enter</button></div></form>
<p class="msg" data-sprint-msg role="status"></p>
<p><button class="btn" type="button" data-sprint-start>Start the 60-second sprint</button></p>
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

PAGES["charts/index.html"]=page("Kana Charts — Hiragana & Katakana | KanaDojo","Both kana charts in one place: hiragana and katakana, basic, dakuten and yōon, printable.","/charts/",
 f"""<section class="hero"><h1>Kana charts</h1><p class="lede">Pick a script — both charts are complete and printable.</p></section>
<section><div class="cards"><a class="card" href="/hiragana-chart/"><span class="card-title">Hiragana chart</span><span class="card-ex"><span lang="ja">あ</span> — the rounded script for native words and grammar. 104 characters, tap any kana to hear it.</span><span class="card-go">Open →</span></a>
<a class="card" href="/katakana-chart/"><span class="card-title">Katakana chart</span><span class="card-ex"><span lang="ja">ア</span> — the angular script for loanwords and names. 104 characters, tap any kana to hear it.</span><span class="card-go">Open →</span></a></div></section>""")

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
<p>Advertising: this site is designed to be supported by ads served through Adsterra, but <strong>no ads are served today</strong> — the ad slots on every page are currently empty placeholders, no advertising code runs, and no advertising cookies are set by this site. If ads are switched on later, this page will be updated to say so before they appear.</p></section>""")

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
