# Kana Dojo — enhancement + SEO/query pass, 11 Dec 2026

Live: https://kana-dojo-o4u.pages.dev (verified 200 before starting).
Live GSC/Bing query data is PARKED (websites-account login unavailable) —
this pass used keyword/competitor research instead. Ranking #1 is the aim,
never a promise. All completions agent-claimed, awaiting Imad's rendered-eye verdict.

## Queries targeted (search intent, competitor evidence)
Competitors ranking for the niche (checked 11 Dec): Yomimaru/Yomikana,
Hikakanji, My Senpai Kana Challenge + converter, CleverQuestLab Kana Trainer,
HiraKana, Hiragame, RIKEE kana quiz, GyanMirai kana test, plus converter
pages (LibraTool, JapaneseJLPT, InBrowser, MultiLangConvert).
Their winning features we lacked: romaji↔kana converter, reading real words,
look-alike/confusable drills, keyboard shortcuts, session score, visible
best score. Stroke-order tracing/mnemonics deferred (needs licensed stroke
data — not faked).

- "learn hiragana katakana free online" / "hiragana quiz" / "kana trainer" → homepage (retitled)
- "romaji to hiragana converter" / "hiragana to romaji" / "romaji to katakana" → NEW /kana-converter/
- "hiragana words" / "read japanese words" / "katakana words practice" → NEW /words/
- "similar hiragana" / "confusing kana" / "シ vs ツ" → NEW /look-alikes/
- "hiragana test" / "katakana test" / "kana quiz online" → /sprint/ (retitled)
- "hiragana chart" / "katakana chart printable" → existing chart pages + enriched /charts/ hub
- "how long to learn hiragana" / "hiragana vs katakana which first" → /guide/ + homepage FAQ

## Changes shipped
1. **/kana-converter/** — one box, both directions, live: romaji→hiragana+katakana,
   kana→Hepburn romaji (auto-detected). Handles small っ (kitte→きって,
   matcha→まっちゃ), ん + n' (kin'en→きんえん vs kinen→きねん), yōon,
   hyphen/macron long vowels, Hepburn+Kunrei input, konnichiwa/konbanwa
   particle spelling. Copy + hear-it per output, example chips, rules section,
   FAQ + FAQPage/WebApplication schema. Honest limit stated: converts sounds,
   does not translate; kanji passes through.
2. **/words/** — 78 real words (52 hiragana + 26 katakana, counts test-verified):
   type the romaji reading, see meaning, hear it, reveal/next, script filter,
   running score. Every word's romaji machine-checked against the converter.
3. **/look-alikes/** — 13 confusable sets (ぬ/め, る/ろ, は/ほ, さ/き, さ/ち,
   わ/れ/ね, あ/お, シ/ツ, ン/ソ, ア/マ, ク/タ, ワ/ウ, ス/ヌ) drilled against
   each other only, tell explained after every answer, plus all 13 sets
   listed with tells on the page.
4. **Drill**: keyboard 1–4 to answer (number shown on each choice), session
   score/streak in the stats line.
5. **Sprint**: script selector (hiragana/katakana/both), best score now
   actually displayed (was saved but never shown), missed-kana list at the end.
6. **Privacy page corrected**: it still claimed "no ads are served today"
   after Adsterra went live 10 Dec — now discloses Adsterra units + Sponsored
   link, with a dated correction note. (Release-blocking honesty fix.)
7. **SEO**: query-led titles/meta (home, sprint, charts hub), charts hub
   enriched (was thin: 2 cards only), guide gains "how long" + confusables
   sections, homepage gains kana strip + 3 tool cards + 2 FAQs (how long,
   converter), nav/footer internal links to new pages, sitemap regenerated
   (12 URLs), canonical/OG/schema on every new page.
8. **Ads**: settled Adsterra byte-untouched (ads.js unchanged; same
   page-top 728 / in-content 300 / page-bottom Native slots + footer
   Sponsored Smartlink on new pages; no popunder/social bar; one Native max).
9. Halal screen: language-learning content only; nothing in the screened
   categories. (A beer vocab word was deliberately left out of /words/.)

## Verification (own-result)
- Node tests 28/28 (23 existing + 5 new in tests/converter-words.test.mjs:
  converter rules, round trips, all 78 words romaji↔kana, 13 look-alike
  sets aligned, new pages in sitemap with ad slots + canonical, privacy fix).
- Headless Chrome rendered DOM: converter prefilled example renders
  ありがとう ございます / アリガトウ ゴザイマス; words page serves a real
  word prompt; drill renders 4 numbered choices; sprint shows best-score line.
- Screenshots checked: home desktop (1280) + converter mobile (390) — clean,
  no overflow, hard #00BFA5 identity kept.

## Top how-to queries for the tutorial-video lane
1. how to learn hiragana fast (free, online)
2. how to convert romaji to hiragana
3. hiragana vs katakana — which to learn first
4. how to tell similar kana apart (ぬ/め, シ/ツ)
5. how long does it take to learn hiragana and katakana

## Deferred
- Stroke-order animation/tracing (needs licensed stroke data, e.g. KanjiVG
  CC BY-SA — a deliberate licensing decision, not faked).
- Mnemonics per kana (original set would need writing + review).
- GSC/Bing/GA4 console steps remain owed (owner Chrome) per CHAIN_OWED.md.
- Live query data parked until websites login returns; revisit titles then.

## Commit / IndexNow
- Commit: see git log (this file ships in the same commit).
- IndexNow: submitted all 12 sitemap URLs after deploy (result recorded in
  the lane report; key file already at repo root).
