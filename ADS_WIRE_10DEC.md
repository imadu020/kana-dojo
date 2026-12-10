# Adsterra wiring — 10 Dec 2026 (CHAIN_OWED step 7, DONE)

Adsterra website **6268112** (kana-dojo-o4u.pages.dev, Approved). Keys wired
into `assets/js/ads.js` `ADS_CONFIG` (full keys in
`~/workspace/adsterra-inventory/ADSTERRA_KEYS_9DEC.md`, site 53):

- `page-top` → Banner 728×90, placement 32775203, bauval.org
- `in-content` → Banner 300×250, placement 32775183, bauval.org
- `page-bottom` → Native Banner only, placement 32775165, bauval.org
  (this site's settled structure: page-bottom carries Native alone)
- Smartlink, placement 32775172 → `ADS_CONFIG.smartlink` + labelled footer
  "Sponsored" link (build.py `foot()`). No genuine download exists on this
  site yet, so `noteGenuineDownload()` stays inert in practice.

NO Popunder, NO Social Bar (fleet rule). Site rebuilt with `python3 build.py`;
the only page change is the footer Sponsored link.

Tests: engine-fixes 13/13 · kana 10/10.
