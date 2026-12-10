# Launch chain — KanaDojo (built 7 Dec 2026)

**LIVE 8 Dec 2026** at https://kana-dojo-o4u.pages.dev (suffixed URL —
the plain name was taken; `BASE` in build.py fixed to the suffixed
domain in commit ab019c5, rebuilt, tests 10/10) — repo pushed, Pages
deployed, live-verified, IndexNow accepted.

## Done
1. ✅ **GitHub repo** `imadu020/kana-dojo` — created in the launch
   sitting; branch `main` pushed (ab019c5), ls-remote verified.
2. ✅ **Cloudflare Pages** project `kana-dojo` (production branch `main`,
   framework None, build command EMPTY, output `/`) — assigned live URL
   https://kana-dojo-o4u.pages.dev. Homepage, /hiragana-chart/ and
   sitemap.xml verified serving real content with canonicals on the
   suffixed domain.
3. ✅ **IndexNow** — submitted homepage + all sitemap URLs 8 Dec 2026
   (key `877779630d204f2519820309eb945a42`, key file at repo root);
   API returned HTTP 202 Accepted.

## Still owed (owner's signed-in Chrome / fleet accounts)
4. **GSC** — create property, verify, submit sitemap.
5. **Bing** — add + verify, submit sitemap.
6. **GA4** — create a property in account "Imad's Websites" (417567704),
   then add the gtag block to `head()` in build.py (fleet pattern),
   rebuild, push.
7. **Adsterra** — ✅ DONE 10 Dec 2026 (website 6268112; keys wired per
   ADS_WIRE_10DEC.md). Original step text kept below for the record:
   register the site under https://kana-dojo-o4u.pages.dev
   (adult OFF; NO popunder/social bar) and collect:
   - 728×90 banner invoke key → `page-top` slot
   - 300×250 banner invoke key → `in-content` slot
   - Native banner invoke key + container id → `page-bottom` slot
   - Smartlink (direct link) URL → paste into the ONE constant
     `ADS_CONFIG.smartlink` in `assets/js/ads.js`, and add the labelled
     footer "Sponsored" link in build.py `foot()` with the same URL.
   Paste invoke snippets into the matching commented placeholders in
   `assets/js/ads.js` `ADS_CONFIG.slots`, rebuild, push. NEVER invent keys.
   `window.noteGenuineDownload()` (assets/js/ads.js) is present and inert
   while `smartlink` is empty — no genuine download exists on this site
   yet; it activates only if one is added and wired to call it.
8. **WebMint hub card** — add KanaDojo to webmintpk.pages.dev (colour
   #00BFA5) and bump the hub service worker version.
9. **Sibling directories** — sibling sites add KanaDojo to their fleet
   directories/footers on their next rebuild (this site's footer already
   links the WebMint hub plus Verb Conjugator, Times Tables World and
   Test Arena).
10. **Directory entries** — submit to Product Hunt (prep pack in the
    fleet PH launch folder), BetaList / Uneed / SaaSHub-type directories
    and Japanese-learning resource lists, per the fleet growth programme.
