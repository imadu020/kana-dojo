# KanaDojo
Free adaptive hiragana & katakana trainer — https://kana-dojo-o4u.pages.dev (assumed, see CHAIN_OWED.md)
- Dataset: 208 kana — per script 46 basic + 25 dakuten/handakuten + 33 yoon, Hepburn romaji (build.py is the source; assets/js/kana-data.js is generated).
- Engine: Leitner-box SRS (assets/js/srs.js) — correct answers promote and lengthen intervals, wrong answers demote to box 0 and resurface in ~10 minutes, mastered kana leave the rotation.
- Modes: kana→romaji multiple choice, kana→romaji typed, romaji→kana, mixed review; hiragana / katakana / both tracks; 60-second sprint; mastery dashboard + streak in localStorage (no account).
- Build: `python3 build.py` · Tests: `node --test tests/kana.test.mjs`
- Honest limitation: KanaDojo teaches the two syllabaries — the first step of Japanese, not the whole language.
- Qalam Tracing Sheets (12 Dec 2026, niche-hunt #2): /tracing/ — free Arabic (Naskh, 28 letters) & Urdu (true Nastaliq, 39+آ/ھ) kids' tracing generator: custom name/words, one-letter sheets with joined forms, whole-alphabet sheets, dotted-outline/faded/solid styles, 3 sizes, A4/Letter, canvas-rendered PDF download (preview = PDF) + print. 8 SEO pages incl. Ramadan. Pages in tracing_pages.py, engine assets/js/tracing.js, fonts assets/fonts/ (Noto Nastaliq Urdu + Noto Naskh Arabic, OFL, self-hosted subsets). Hosted here as a portable section (own subtree/CSS/JS) — lift to a dedicated site if Ramadan traffic proves demand. Pinterest pack: launch/tracing-pins/ (prepared, not posted).
