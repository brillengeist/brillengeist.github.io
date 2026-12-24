#!/usr/bin/env python3
"""Writes index.html, one page per experience, 404.html and sitemap.xml from experiences.json.   python3 build.py"""
import html
import json

X = json.load(open('experiences.json'))
WORKS = json.load(open('works.json'))
SITE = 'https://brillengeist.github.io'
e = html.escape


def head(title, desc, img, path, root='', extra=''):
    return f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
<link rel="canonical" href="{SITE}/{path}">
<meta property="og:title" content="{e(title)}">
<meta property="og:description" content="{e(desc)}">
<meta property="og:type" content="website">
<meta property="og:image" content="{SITE}/img/{img}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:url" content="{SITE}/{path}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#08080a">
<link rel="icon" href="{root}img/logo-small.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="{root}img/icon-180.png">
<link rel="preload" href="{root}fonts/RedHatDisplay.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="{root}style.css">
{extra}</head>
<body>
'''


def bar(root=''):
    return f'''<header class="wrap bar"><a href="{root or './'}"><img src="{root}img/logo-small.svg" alt="" width="58" height="50"><img src="{root}img/wordmark.svg" alt="brillengeist" width="190" height="31"></a></header>
'''


def foot():
    return '''<footer class="wrap foot"><p>brillengeist: VR places and experiments. <a href="https://github.com/brillengeist">GitHub</a></p></footer>
</body>
</html>
'''


def picture(name, size, alt, sizes, cls='', lazy=True):
    w, h = size
    return (f'<img{cls} src="img/{name}.webp" srcset="img/{name}-s.webp {min(w, 800)}w, img/{name}.webp {w}w" sizes="{sizes}" '
            if w > 800 else f'<img{cls} src="img/{name}.webp" ') + f'alt="{e(alt)}" width="{w}" height="{h}"{" loading=lazy" if lazy else ""}>'


def visor(cid, w, h, r, nw, nt, nh):
    """The faceplate of the logo's headset as a clip path, in shares of the box: radius, notch width below and above, notch height."""
    p = lambda x, y: f'{x / w:.4f} {y / h:.4f}'
    m = w / 2
    return (f'<clipPath id="{cid}" clipPathUnits="objectBoundingBox"><path d="M{p(r, 0)}L{p(w - r, 0)}Q{p(w, 0)} {p(w, r)}L{p(w, h - r)}Q{p(w, h)} {p(w - r, h)}'
            f'L{p(m + nw / 2, h)}L{p(m + nt / 2, h - nh)}L{p(m - nt / 2, h - nh)}L{p(m - nw / 2, h)}L{p(r, h)}Q{p(0, h)} {p(0, h - r)}L{p(0, r)}Q{p(0, 0)} {p(r, 0)}Z"/></clipPath>')


def look(x, still):
    """The picture in the headset; look.js turns it into a view one can turn, at five times of day."""
    l = x['look']
    how = 'Use the arrow keys or drag to look around.'
    times = ''.join(f'<label><input type="radio" name="time" value="{t["id"]}"{" checked" if i == l["start"] else ""}><i></i><span>{e(t["name"])}</span></label>' for i, t in enumerate(l['times']))
    return f'''<div class="look" style="--at:{l['start']}">
<fieldset class="times"><legend>Time of day</legend><b></b>{times}</fieldset>
<div class="visor" data-how="{how}">{still}</div>
<div class="spots"></div>
<p class="hint" aria-hidden="true">Drag to look around</p>
</div>
<script type="application/json" id="look-data">{json.dumps(l, ensure_ascii=False).replace("<", chr(92) + "u003c")}</script>
<script src="look.js" defer></script>'''


def get(x):
    """Where to get it: itch.io once that page is public, GitHub before."""
    if not x['itch']:
        return f'<p class="get"><a class="button" href="{x["github"]}">Download from GitHub</a></p>'
    return f'<p class="get"><a class="button" href="{x["itch"]}">Download or open in the browser</a> <a href="{x["github"]}">Downloads on GitHub</a></p>'


# the home page shows the first experience in full; the works in WORKS follow below it and link straight to itch.io
x = X[0]


def work(w):
    parts = ''.join(f'''<div>{picture(q['img'], (1280, 720), q['alt'], '(max-width: 760px) 94vw, 600px')}<h3>{e(q['name'])}</h3><p>{e(q['text'])}</p></div>
''' for q in w['parts'])
    return f'''<section class="wrap work" id="{w['slug']}"><div class="head"><h2>{e(w['name'])}</h2><p>{e(w['text'])}</p></div>
<div class="parts">
{parts}</div>
<div class="head"><p>{e(w['state'])}</p><p class="get"><a class="button" href="{w['itch']}">Download on itch.io</a> <a href="{w['github']}">Downloads on GitHub</a></p></div></section>
'''


size = next(d['size'] for d in x['day'] if d['id'] == x['cover'])
p = head('brillengeist: VR places and experiments', 'A small label for VR places and experiments. Pergamon Altar is a narrated tour, The Great Wave puts you inside the print by Hokusai.', 'share.jpg', '')
p += f'''<main class="home">
<header class="wrap name"><h1><img src="img/wordmark.svg" alt="brillengeist" width="1000" height="162"></h1>
<p>A small label for VR places and experiments.</p></header>
<section class="wrap face" aria-label="{e(x['name'])}">
<svg width="0" height="0" aria-hidden="true">{visor('visor-wide', 1240, 480, 84, 400, 216, 98)}{visor('visor-tall', 360, 330, 40, 200, 124, 48)}</svg>
{look(x, picture(x['cover'], size, x['cover_alt'], '(max-width: 1320px) 94vw, 1240px', lazy=False))}
<img class="ghost" src="img/logo-twitching.svg" alt="The brillengeist ghost, wearing a VR headset" width="384" height="300">
<div class="left"><h2><a href="{x['slug']}.html">{e(x['name'])}</a></h2><p>{e(x['card'])}</p></div>
<div class="right"><h3>{e(x['state'])}</h3><p>{e(x['state_text'])} The narration is in English and German.</p>{get(x)}<p><a href="{x['slug']}.html">See the tour, hour by hour</a></p></div>
</section>
{''.join(work(w) for w in WORKS)}<section class="wrap about"><h2>The ghost in the glasses</h2>
<div><p>Brille is German for glasses, and a VR headset is a VR-Brille. Geist means ghost.</p></div></section>
</main>
'''
open('index.html', 'w').write(p + foot())

for x in X:
    day = x['day']
    strip = ''.join(f'''<li><a href="#{d['id']}" style="--pos:{d['pos']}"><img src="img/{d['id']}{'-s' if d['size'][0] > 800 else ''}.webp" alt="" width="{d['size'][0]}" height="{d['size'][1]}"><span>{e(d['hour'])}</span></a></li>
''' for d in day)
    hours = ''.join(f'''<section class="hour" id="{d['id']}"><div><h2>{e(d['hour'])}</h2><p>{e(d['text'])}</p></div>
{picture(d['id'], d['size'], d['alt'], '(max-width: 760px) 94vw, 820px')}</section>
''' for d in day)
    facts = ''.join(f'<div><dt>{e(a)}</dt><dd>{e(b)}</dd></div>\n' for a, b in x['facts'])
    p = head(f"{x['name']}: brillengeist", x['line'], f"share-{x['slug']}.jpg", f"{x['slug']}.html") + bar()
    p += f'''<main class="place">
<div class="wrap intro"><h1>{e(x['name'])}</h1><div><p class="lead">{e(x['lead'])}</p><p><strong>{e(x['state'])}.</strong> {e(x['state_text'])}</p>{get(x)}</div></div>
<nav aria-label="The day, hour by hour"><ol class="strip">
{strip}</ol></nav>
<div class="wrap">
{hours}</div>
<div class="wrap facts"><dl>
{facts}</dl>
<p class="credits">{e(x['credits'])}</p></div>
</main>
'''
    open(f"{x['slug']}.html", 'w').write(p + foot())

p = head('Not found: brillengeist', 'This page does not exist.', 'share.jpg', '404.html', '/', '<meta name="robots" content="noindex">\n') + bar('/')
p += '<main class="wrap lost"><h1>Nothing to see here</h1><p>This page does not exist, or it has moved. <a href="/">Go to the start page</a></p></main>\n'
open('404.html', 'w').write(p + foot())

urls = [''] + [f"{x['slug']}.html" for x in X]
open('sitemap.xml', 'w').write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ''.join(f'<url><loc>{SITE}/{u}</loc></url>\n' for u in urls) + '</urlset>\n')
print(len(X) + len(WORKS), 'experience(s)')
