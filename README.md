# brillengeist.github.io

The website of brillengeist. Plain HTML and CSS, and one script (`look.js`) for the view one can turn.

- Text and facts live in `experiences.json`. Edit it, then run `python3 build.py`.
- The three worlds in the headset on the start page live in `worlds.json`: their moments, where one looks on arrival, and what is marked.
- `clip/` holds the short films, `img/look/` the views. Both are drawn by the apps themselves.
- `build.py` writes `index.html`, one page per experience, `404.html` and `sitemap.xml`. Do not edit those by hand.
- A view is six directions in one picture, in two sizes (`tools/panorama.gd` and `tools/panorama.py` in the apps).
- Pictures come from `store/itch/make_assets.py` in the brillengeist folder.
- Font: Red Hat Display, SIL Open Font License (`fonts/OFL-RedHatDisplay.txt`).
