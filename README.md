# brillengeist.github.io

The website of brillengeist. Plain HTML and CSS, and one script (`look.js`) for the view one can turn.

- Text and facts live in `experiences.json`. Edit it, then run `python3 build.py`.
- Further works on the start page live in `works.json`.
- `build.py` writes `index.html`, one page per experience, `404.html` and `sitemap.xml`. Do not edit those by hand.
- `img/look/` holds the views, drawn by the app itself: six directions for each time of day, in two sizes.
- Pictures come from `store/itch/make_assets.py` in the brillengeist folder.
- When the itch.io page is public, put its address into `"itch"`; the link then appears on the page.
- Font: Red Hat Display, SIL Open Font License (`fonts/OFL-RedHatDisplay.txt`).
