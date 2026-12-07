# Launch chain owed — KanaDojo (built 7 Dec 2026, repo-complete, NOT live)

Assumed live URL: https://kana-dojo.pages.dev — all steps need the owner's
signed-in Chrome / fleet accounts, per the standard fleet chain. Nothing
here blocks the build; the site is complete and verified locally
(data + SRS tests 10/10).

1. **GitHub repo** `imadu020/kana-dojo` — create in the cloud browser
   (the fleet PAT cannot create repos), then push this repo (branch `main`).
2. **Cloudflare Pages** project `kana-dojo` (production branch `main`,
   framework None, build command EMPTY, output `/`) → confirms the live
   URL https://kana-dojo.pages.dev. If the name is taken and a suffixed
   URL is issued instead, update `BASE` in build.py, rebuild, re-push.
3. **IndexNow** — ping all sitemap URLs once live (key
   `877779630d204f2519820309eb945a42`, key file already at repo root).
4. **GSC** — create property, verify, submit sitemap.
5. **Bing** — add + verify, submit sitemap.
6. **GA4** — create a property in account "Imad's Websites" (417567704),
   then add the gtag block to `head()` in build.py (fleet pattern),
   rebuild, push.
7. **Adsterra** — register the site under its real live domain (adult OFF;
   NO popunder/social bar) and collect:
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
