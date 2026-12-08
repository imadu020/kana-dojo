# KanaDojo
Free adaptive hiragana & katakana trainer — https://kana-dojo-o4u.pages.dev (assumed, see CHAIN_OWED.md)
- Dataset: 208 kana — per script 46 basic + 25 dakuten/handakuten + 33 yoon, Hepburn romaji (build.py is the source; assets/js/kana-data.js is generated).
- Engine: Leitner-box SRS (assets/js/srs.js) — correct answers promote and lengthen intervals, wrong answers demote to box 0 and resurface in ~10 minutes, mastered kana leave the rotation.
- Modes: kana→romaji multiple choice, kana→romaji typed, romaji→kana, mixed review; hiragana / katakana / both tracks; 60-second sprint; mastery dashboard + streak in localStorage (no account).
- Build: `python3 build.py` · Tests: `node --test tests/kana.test.mjs`
- Honest limitation: KanaDojo teaches the two syllabaries — the first step of Japanese, not the whole language.
