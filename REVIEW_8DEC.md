# Kana Dojo — Deep Review + Masterpiece Build (8 Dec 2026)

Programme #30 (Masterpiece Programme). Method: Phase 1 deep review by three
independent workers (inventory + dataset verification; stranger walk + engine
tests via Playwright; competitor/SEO/ads/mobile audit), Phase 2 six-axis build
by two workers (engine; interface/CSS/SEO), then an independent verification
worker re-proving every claim in a real browser. Owner's rendered-eye verdict
is the final acceptance test, collected asynchronously.

Evidence files: `~/workspace/kana-dojo-review-evidence/` (workerA.md,
workerB.md, workerC.md, workerF-verification.md + screenshots).

## Phase 1 — Deep review

### Inventory (verified)
10 pages: homepage adaptive drill, sprint (60-second), dashboard, charts hub,
hiragana chart, katakana chart, guide, about, privacy, 404. Live site was
byte-identical to repo HEAD `97bccbe` on every page and asset checked —
zero discrepancies. Repo tests at start: 10/10.

### Dataset verification — 208/208, ZERO errors (100%, not a sample)
Every hiragana + katakana entry (glyph, romaji, classification) was extracted
programmatically and diffed against an independent reference built from
Wikipedia's Hiragana and Katakana tables (modified Hepburn), cross-checked
with Tofugu's chart and Tsuzuki's combined chart. No mismatched, missing,
extra or misclassified entries. Tricky pairs confirmed: し shi, ち chi,
つ tsu, ふ fu, じ ji, ぢ ji, づ zu, を wo (pronounced "o" — disclosed on the
site), ん n, and all yōon (しゃ sha, ちゃ cha, じゃ ja…).
Romanisation: **modified Hepburn, applied consistently** — no Kunrei forms
(si/ti/tu/hu/zi) anywhere in the 208 entries.
Coverage limits (honest, not errors): no sokuon っ/ッ entries, no chōonpu ー
entry (the guide uses it inside コーヒー), no ぢゃ-row yōon (conventional
33-count kept), no は/へ particle-reading notes. No stroke-order data and no
example words exist on the site, and neither is claimed.

### Own-result test — engine arithmetic exact; one release-blocking defect
Passed exactly (recomputed): quiz keying (scripted 7-right/3-wrong — every
judgement matched true readings; stored totals Σ7/Σ3); sprint score and timer
(60.0s, ≤1s deviation over 12 samples); Leitner SRS (correct → box+1, due
+1440 min; wrong → box 0, +10 min; box-5 correct → mastered, +30.000 days;
due cards served before new; state byte-identical across reload); drill pool
by script track (60/60 hiragana, 30/30 katakana, zero leakage); dashboard
stats reconciled with performed activity in two independent contexts.

**RELEASE-BLOCKING defect found — duplicate-reading choices.** In
Both-scripts mode a question could offer two buttons with the identical
correct reading (prompt ぺ, choices `pe, pe, pa, ja`); clicking the
twin-script `pe` was judged **wrong** and demoted the learner's SRS card.
Proven deterministically with a seeded RNG. Also present for じ/ぢ and ず/づ
within one script, and in romaji→kana mode. ~1.4% of Both-track questions.

Further findings:
- **False sprint claim:** the sprint page said missed sprint kana "will
  resurface first" in the drill — sprint results were never written to SRS
  (state held 0 cards after a full sprint).
- **No learn-a-row / subset selection existed at all** (only track + mode).
  A fresh beginner's first-ever prompt was a yōon (にょ); 7 of the first 12
  prompts were yōon — no staged introduction, against the site's own guide.
- "Learned: N" counted merely-introduced cards (a once-missed card counted
  as learned). No accuracy figure was displayed anywhere despite the data
  being stored. Typed mode silently demoted cards for Kunrei spellings
  (typing `si` for し → wrong, box 2 → box 0). Skip could immediately
  re-serve the same kana.
- SRS spec (from code): boxes 0–5, intervals [0, 1, 2, 4, 7, 14] days;
  wrong → box 0, due +10 min; box-5 correct → mastered (+30d, out of
  rotation). A code comment claimed a "maxNew per session" drip that did
  not exist.

### Competitor comparison (web-grounded, pages fetched 8 Dec 2026)
Tofugu (guide + quiz), RealKana, Kana Pro, KanaMaster, Duolingo Japanese
Characters tabs, DJT Kana. Kana Dojo already wins on: all 208 kana free in
both scripts, true Leitner SRS with retirement, mastery dashboard, 60-second
sprint, no account. Ranked gaps (ideas only — no rival assets copied):
1. audio pronunciation (every rival has it; Kana Dojo had none),
2. stroke order, 3. row/custom-set selection, 4. original mnemonics,
5. handwriting canvas, 6. word-level reading, 7. font variation,
8. listening mode, 9. confusables drill, 10. placement test,
11. っ/ー/extended-katakana coverage, 12. hide-romaji mode.
Note: an unrelated pre-existing "KanaDojo" product exists at kanadojo.com
(kanji/JLPT) — a brand/SEO collision outside this site's control.

### SEO / ads / mobile audit
SEO unusually clean: canonicals 9/9 on the real suffixed URL
`https://kana-dojo-o4u.pages.dev` (repo + live), sitemap 9/9 suffixed,
robots correct, titles/descriptions unique, JSON-LD valid, **zero invented
claims** (no user counts/ratings/testimonials; all counts verified against
the data files). Findings: `/charts/` was an orphan (no internal inbound
links) and thin; homepage title ~80 chars / description ~210 chars
(truncating); no twitter:image, no theme-color.
Privacy page claimed the site "shows ads served by Adsterra" — in reality
all 3 ad slots are empty placeholders, Smartlink is empty, and Adsterra
registration is still owed (CHAIN_OWED #7). No ads render today.
Ads state (settled, unchanged): loader only, unconfigured; page-top 728×90
above hero, in-content 300×250 below the tools, page-bottom native; no
popunder/social bar; no slot covers drills or quiz controls. **Latent
defect: zero CLS reserves** — slots collapsed with `display:none` and no
min-height, so pasting keys later would shift every page.
Mobile: core targets passed (choices ~86px, buttons ~49px, inputs ≥16px),
but header nav links were ~39px tall (sub-44 failure), the wrapped sticky
header could outgrow `scroll-padding-top: 96px` on phones, chart tables had
no overflow guard, and dashboard box info hid in `title=` tooltips
(unreachable on touch). **No animation system existed** (0 transitions /
keyframes in the stylesheet). Brand #00BFA5 measures ~2.3:1 on white —
fails WCAG AA as text; the palette already contained `--accent-dark
#00695C` (~6.3:1). ~Half the stylesheet was dead fleet CSS.

## Phase 2 — Six-axis build

### 1. Interface
Hero remains the working product — the adaptive drill itself, now with a
beginner-safe setup: a group-selection panel (Vowels, K–W rows, Dakuten,
Yōon) where new learners start with the basic rows only, plus a "🔊 Hear
it" button on the prompt card. Brand teal #00BFA5 identity kept; teal is
now used for fills/borders/graphic accents, with #00695C carrying text.
Charts pages turned into soundboards: every kana glyph is a tap-to-hear
button. `/charts/` de-orphaned (nav item on all pages + contextual and
footer links).

### 2. Animation
A motion system now exists: one easing token
`--ease: cubic-bezier(.2,.7,.2,1)`; transitions on transform/opacity only
(buttons, cards, choices, nav, speak buttons) plus a subtle entrance
keyframe; a global `prefers-reduced-motion: reduce` block disables all
transitions/animations and smooth scrolling. No layout properties animate.

### 3. Working (all Phase-1 failures fixed)
- **Duplicate-reading defect fixed at the generator:** `SRS.buildChoices`
  guarantees all choices carry distinct readings and no distractor shares
  the target's reading (both modes, both scripts); judgement is now keyed
  to the reading itself (`choice.romaji === target.romaji`), so a
  same-reading answer can never be judged wrong again.
- **Sprint claim made true:** sprint answers are now recorded into the SRS
  store (`SRS.recordAnswer`) — missed sprint kana enter at box 0 due in
  10 minutes and genuinely resurface first in the drill; correct answers
  promote normally. Best-score behaviour unchanged.
- **Staged introduction:** new cards are introduced in chart order (basic
  gojūon → dakuten → yōon); a fresh user's first prompts are あ い う…,
  never yōon. The previously fictional "maxNew per session" is now real:
  `MAX_NEW_PER_SESSION = 10`, after which the weakest active card
  resurfaces instead of a new one.
- **Subset selection:** pool filter (12 group checkboxes) — the drill
  serves exactly the selected pool; default for new users is basic rows
  only (92 of 208 in Both track); the pool cannot be emptied; the
  selection persists in `kanadojo-v1` (`window.KD.getPoolFilter /
  setPoolFilter` API).
- **Skip deferral:** a skipped card is held behind the next 3 prompts
  (with a no-stall fallback for tiny pools).
- **Typed fairness:** Hepburn remains the displayed standard, but
  unambiguous variants are accepted (si→し, ti→ち, tu→つ, hu→ふ, zi→じ,
  di→ぢ only, du→づ only — `di` for じ is still wrong, by design).
- **Honest counters:** stats now read `Learning: N · Learned: M/total ·
  Mastered: … · Due now: … · Accuracy: P%`, where Learned = box ≥ 2 or
  mastered (a once-missed card is Learning, never Learned) and Accuracy
  is computed from the stored totals.
- Homepage engine hint corrected to include the box-0 same-session
  interval.
- **Audio (competitor gap #1) closed without assets:** `assets/js/tts.js`
  exposes `window.KD_TTS.speak(text)` using the browser's speechSynthesis
  with a ja-JP voice when available; it no-ops silently where unavailable.
  Wired into the drill prompt button and all 208 chart glyphs.
- Privacy page rewritten truthfully: progress lives only in the visitor's
  own localStorage; ads via Adsterra are *planned*, no ads are served
  today, no ad code runs, no advertising cookies are set.
- `lang="ja"` markup on glyph content (charts, prompts, guide/about
  examples) with a Japanese font stack for `[lang="ja"]`.
- Dead CSS removed with grep proof: stylesheet 13,300 → 9,615 bytes.

### 4. Mobile (release-blocking section)
Verified in headless Chromium at 390px and 360px (Worker F): zero
horizontal overflow on home/drill, charts, hiragana chart, dashboard and
sprint; header nav targets now 45.1px (were ~39px); choice buttons 69px;
all inputs ≥16px; chart tables scroll inside `.table-scroll` wrappers —
the page itself never scrolls sideways; dashboard box info is now a
visible colour legend (the old tooltip text also misstated a colour —
corrected). `scroll-padding-top` is now responsive (96px desktop → 196px
≤920px → 248px ≤480px) so the wrapped sticky header cannot cover
anchored content. Tap-answering and tap-to-hear both work by touch.

### 5. SEO
Homepage title 80 → 60 chars ("KanaDojo — Learn Hiragana & Katakana Free
(Adaptive Trainer)"); description 210 → 159 chars. `theme-color` and
`twitter:image` added to every page. Canonicals and sitemap verified
still exactly on `https://kana-dojo-o4u.pages.dev` after regeneration;
sitemap.xml, robots.txt, kana-data.js and og.png byte-identical to
before. No claims were added; every count on the site still matches the
data files.

### 6. Ads — best places, settled formats untouched
Placements, formats and the (empty) key state are exactly as settled —
nothing invented, Smartlink still empty, registration still a CHAIN_OWED
console item. The latent CLS defect is fixed in CSS only: min-height
reserves per slot (page-top 90px / 60px mobile, in-content 270px
incl. label, page-bottom 120px / 100px mobile) with an overflow guard, so
the day keys are pasted no page will shift; today's empty slots still
collapse and self-remove exactly as before. No slot covers drills, quiz
or sprint controls. The site has no downloads, so no download-Smartlink
exists and none was invented (`noteGenuineDownload()` remains inert).

## Verification (independent worker, Playwright, local serve of the build)
10/10 items PASS:
1. Duplicate-reading: **1,650 UI questions** across all modes — 0
   duplicate-reading questions, 0 correct-reading clicks judged wrong;
   plus 6,240 generated choice sets + 3,000 forced twin-scenario draws —
   0 twins. The old failing prompts (ぺ, ペ, じ, ぢ, ず, づ) all appeared
   and behaved correctly.
2. Sprint→SRS: deliberate misses landed at box 0, due +9.99 min; under a
   fake clock they resurfaced as drill prompts #1 and #2; best score saved.
3. Staged introduction: fresh profile's first 15 prompts all basic
   gojūon; default pool /92.
4. Pool filter: Vowels+K selection — 70 prompts, exactly the 20 in-pool
   kana, 0 leakage; last checkbox cannot be emptied; persists on reload.
5. Skip deferral: 4/4 trials — skipped card absent for the next 3 prompts.
6. Typed variants: 7/7 cases (si/ti/tu/hu/zi accepted for their kana;
   di accepted for ぢ, rejected for じ) — messages and stored cards agree.
7. Honest counters: scripted mix reproduced exactly —
   `Learning: 4 · Learned: 1/92 · Accuracy: 83%` (scripted 5/6).
8. Mobile: as section 4 above; TTS stub recorded the correct utterance
   from chart and drill; with TTS genuinely absent, no page errors.
9. Regression: full suite **23/23 green** (10 original + 13 new engine
   tests); 0 console/page errors across all runs. (In this VM's Node,
   run the suite as `node --test tests/*.mjs` — the bare-directory form
   is treated as a module path.)
10. SEO spot-check: title 60 / description 159 chars; canonicals 9/9 on
    the suffixed URL; /charts/ in the header nav.

## Honest deferrals
- **Stroke order** (gap #2) and **original mnemonics** (gap #4): not
  faked. Stroke order needs a properly licensed dataset (e.g. KanjiVG,
  CC BY-SA, with attribution) integrated as its own pass; mnemonics must
  be authored original text, never copied from Tofugu or any rival.
- Handwriting canvas, word-level reading, listening mode, confusables
  drill, placement test, hide-romaji mode, and っ/ー/extended-katakana
  dataset coverage remain ranked gaps in the Phase 1 evidence
  (workerC.md), not built in this pass.
- Per-cell Leitner box *numbers* on the dashboard still appear in
  `title=` attributes (the visible legend now carries the meaning on
  touch devices); printing numbers inside cells is a small follow-up in
  app.js rendering.
- Mobile verification is headless-Chromium at 360/390px plus CSS
  arithmetic — a physical-device pass remains owner-browser-owed, as
  with sibling sites in this programme.
- Adsterra registration/keys, consoles (GSC/Bing/GA) remain the standing
  CHAIN_OWED Chrome-sitting items; nothing was invented to fill them.
- An unrelated "KanaDojo" product at kanadojo.com exists; nothing to do
  about it from here, noted for the owner's awareness.
