#!/usr/bin/env python3
"""Writes index.html, one page per experience, 404.html and sitemap.xml
from worlds.json (the live view on the home page) and experiences.json.   python3 build.py"""
import html
import json
import re

X = json.load(open('experiences.json'))
WORLDS = json.load(open('worlds.json'))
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


LINKS = '<a href="https://brillengeist.itch.io">itch.io</a><a href="https://github.com/brillengeist">GitHub</a>'


def bar(root=''):
    pages = ''.join(f'<a href="{root}{x["slug"]}.html">{e(x["name"])}</a>' for x in X)
    return f'''<header class="wrap bar"><a href="{root or './'}"><img src="{root}img/logo-small.svg" alt="" width="58" height="50"><img src="{root}img/wordmark.svg" alt="brillengeist" width="190" height="31"></a>
<nav>{pages}</nav></header>
'''


def foot(root=''):
    return f'''<footer class="wrap foot"><p>brillengeist: VR places and experiments.</p><nav>{LINKS}</nav></footer>
</body>
</html>
'''


def picture(name, size, alt, sizes, lazy=True):
    w, h = size
    return (f'<img src="img/{name}.webp" srcset="img/{name}-s.webp {min(w, 800)}w, img/{name}.webp {w}w" sizes="{sizes}" '
            if w > 800 else f'<img src="img/{name}.webp" ') + f'alt="{e(alt)}" width="{w}" height="{h}"{" loading=lazy" if lazy else ""}>'


def visor(cid, w, h, r, nw, nt, nh):
    """The faceplate of the logo's headset as a clip path, in shares of the box: radius, notch width below and above, notch height."""
    p = lambda x, y: f'{x / w:.4f} {y / h:.4f}'
    m = w / 2
    return (f'<clipPath id="{cid}" clipPathUnits="objectBoundingBox"><path d="M{p(r, 0)}L{p(w - r, 0)}Q{p(w, 0)} {p(w, r)}L{p(w, h - r)}Q{p(w, h)} {p(w - r, h)}'
            f'L{p(m + nw / 2, h)}L{p(m + nt / 2, h - nh)}L{p(m - nt / 2, h - nh)}L{p(m - nw / 2, h)}L{p(r, h)}Q{p(0, h)} {p(0, h - r)}L{p(0, r)}Q{p(0, 0)} {p(r, 0)}Z"/></clipPath>')


def ghost():
    """The twitching logo, inline: its eyes follow the visitor, and look.js makes it twitch (once, never in a loop)."""
    svg = open('img/logo-twitching.svg').read()
    svg = re.sub(r'<style>.*?</style>', '', svg, flags=re.S)
    svg = re.sub(r'(\d+\.\d\d)\d+', r'\1', svg).replace('<circle', '<circle class="eye"')
    return svg.replace('<svg ', '<svg class="ghost" role="img" aria-label="The brillengeist ghost, wearing a VR headset" ', 1)


def get(x):
    return f'<p class="get"><a class="button" href="{x["itch"]}">{e(x.get("button", "Download or open in the browser"))}</a> <a href="{x["github"]}">Downloads on GitHub</a></p>'


# The home page: one headset with three worlds in it. Without look.js it shows the first one as a picture.
first = WORLDS[0]
tabs = ''.join(f'<label><input type="radio" name="world" value="{w["id"]}" autocomplete="off"{" checked" if w is first else ""}><span data-name="{e(w["name"])}">{e(w["name"])}</span></label>' for w in WORLDS)
moments = ''
for w in WORLDS:
    n = len(w['moments'])
    stops = ''.join(f'<label><input type="radio" name="{w["id"]}" value="{i}" autocomplete="off"{" checked" if i == w["start"] else ""}><i></i><span>{e(m["name"])}</span></label>' for i, m in enumerate(w['moments']))
    moments += f'<fieldset class="times" data-world="{w["id"]}" style="--n:{n};--at:{w["start"]};--sun:{w["moments"][w["start"]]["sun"]}"{"" if w is first else " hidden"}><legend>{e(w["ask"])}</legend><b></b>{stops}</fieldset>\n'
said = ''
for w in WORLDS:
    off = '' if w is first else ' hidden'
    said += f'''<div class="left" data-world="{w['id']}"{off}><h2><a href="{w['page']}">{e(w['title'])}</a></h2><p>{e(w['text'])}</p></div>
<div class="right" data-world="{w['id']}"{off}><h3>{e(w['state'])}</h3><p>{e(w['state_text'])}</p><p class="get"><a class="button" href="{w['itch']}">{e(w['button'])}</a></p></div>
'''
keep = ('id', 'name', 'title', 'start', 'moments', 'spots')
data = json.dumps([{k: w[k] for k in keep} for w in WORLDS], ensure_ascii=False).replace('<', chr(92) + 'u003c')


def clip(name, alt):
    return f'''<div class="clip"><video src="clip/{name}.mp4" poster="clip/{name}.jpg" width="1280" height="720" muted loop playsinline preload="none" aria-label="{e(alt)}"></video><button type="button" hidden>Play</button></div>'''


p = head('brillengeist: VR places and experiments', "A small label for VR places and experiments. Ride a boat through Hokusai's Great Wave, or spend a day at the Pergamon Altar.", 'share.jpg', '')
p += f'''<main class="home">
<header class="wrap name"><h1><img src="img/wordmark.svg" alt="brillengeist" width="1000" height="162"></h1>
<p>A small label for VR places and experiments. Pick one and look inside.</p></header>
<section class="wrap face" aria-label="Look inside">
<svg width="0" height="0" aria-hidden="true">{visor('visor-wide', 1240, 520, 84, 400, 216, 98)}{visor('visor-tall', 360, 330, 40, 200, 124, 48)}</svg>
<div class="look">
<fieldset class="worlds"><legend>Choose a world</legend>{tabs}</fieldset>
<div class="line">{moments}</div>
<div class="stage"><div class="visor" data-how="Use the arrow keys or drag to look around.">{picture(first['still'], first['size'], first['alt'], '(max-width: 1320px) 94vw, 1240px', lazy=False)}</div>
<div class="spots"></div>
<button type="button" class="turn back" aria-label="Look left"></button><button type="button" class="turn on" aria-label="Look right"></button>
<p class="hint" aria-hidden="true"><span>Drag, or use the arrow keys</span><span>Swipe left or right to look around</span></p>
<p class="say" role="status"></p></div>
</div>
<script type="application/json" id="look-data">{data}</script>
<script src="look.js" defer onerror="document.querySelector('.look').classList.add('plain')"></script>
{ghost()}
{said}</section>
<section class="ride" id="great-wave">
{clip('adrift', 'From the boat: the great wave rises on the left, curls over and comes down.')}
<div class="wrap"><h2>Adrift in the Great Wave</h2><div><p>Hokusai's wave from the seat behind the rowers. The clip is half a minute of it. In the headset it goes on for seven and a half.</p><p><a href="great-wave.html#drift-open">See the ride, scene by scene</a></p></div></div></section>
<section class="wrap pair">
<div>{clip('great-wave', 'The workshop breaks up into blue drops, then the print is printed again, colour by colour.')}
<h2>The Great Wave</h2><p>A printer's workshop falls apart into drops, and the print is printed again around you. Red seals tell its stories when you look at them.</p><p><a href="great-wave.html">See the visit, scene by scene</a></p></div>
<div>{clip('pergamon-altar', 'The light changes over the stairs of the altar, from first light to night.')}
<h2>Pergamon Altar</h2><p>{e(X[0]['clip']['text'])}</p><p><a href="pergamon-altar.html">{X[0]['clip']['more']}</a></p></div>
</section>
<section class="wrap how"><h2>Put it on</h2>
<ol><li><h3>Download</h3><p>Take the file for your headset from <a href="https://brillengeist.itch.io">itch.io</a>. Everything is free.</p></li>
<li><h3>Install</h3><p>Switch on developer mode on the headset, then install the .apk with a tool such as SideQuest. The Pergamon Altar also comes for Windows.</p></li>
<li><h3>Sit down</h3><p>You stay seated in all of them, so a chair is all the room you need.</p></li></ol>
<p>No headset? <a href="https://brillengeist.itch.io/pergamon-altar">The Pergamon Altar opens in the browser</a>, with the mouse or a finger.</p></section>
<section class="wrap about"><h2>The ghost in the glasses</h2>
<p>Brille is German for glasses, and a VR headset is a VR-Brille. Geist means ghost.</p></section>
</main>
'''
open('index.html', 'w').write(p + foot())

for x in X:
    day = x['day']
    strip = ''.join(f'''<li><a href="#{d['id']}" style="--pos:{d['pos']}"><img src="img/{d['id']}{'-s' if d['size'][0] > 800 else ''}.webp" alt="" width="{d['size'][0]}" height="{d['size'][1]}"><span>{e(d['hour'])}</span></a></li>
''' for d in day)
    deep = 'h3' if any('part' in d for d in day) else 'h2'
    hours = ''.join((f'''<div class="part"><h2>{e(d['part'][0])}</h2><p>{e(d['part'][1])}</p></div>
''' if 'part' in d else '') + f'''<section class="hour" id="{d['id']}"><div><{deep}>{e(d['hour'])}</{deep}><p>{e(d['text'])}</p></div>
{picture(d['id'], d['size'], d['alt'], '(max-width: 760px) 94vw, 820px')}</section>
''' for d in day)
    facts = ''.join(f'<div><dt>{e(a)}</dt><dd>{e(b)}</dd></div>\n' for a, b in x['facts'])
    p = head(f"{x['name']}: brillengeist", x['line'], f"share-{x['slug']}.jpg", f"{x['slug']}.html") + bar()
    p += f'''<main class="place">
<div class="wrap intro"><h1>{e(x['name'])}</h1><div><p class="lead">{e(x['lead'])}</p><p><strong>{e(x['state'])}.</strong> {e(x['state_text'])}</p>{get(x)}</div></div>
<nav aria-label="{e(x.get('strip', 'The day, hour by hour'))}"><ol class="strip">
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
open('404.html', 'w').write(p + foot('/'))

urls = [''] + [f"{x['slug']}.html" for x in X]
open('sitemap.xml', 'w').write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ''.join(f'<url><loc>{SITE}/{u}</loc></url>\n' for u in urls) + '</urlset>\n')
print(len(X), 'pages,', len(WORLDS), 'worlds')
