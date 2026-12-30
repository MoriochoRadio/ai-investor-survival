"""글꼴 조각을 추린다: 이 게임의 글에 나오는 글자가 든 조각만 fonts/ 에 복사한다.
쓰는 법: python3 tools/fonts.py <풀어 둔 @fontsource/ibm-plex-sans-kr 폴더> <풀어 둔 @kfonts/neodgm 폴더>"""
import glob, os, re, shutil, sys
plex, neo = sys.argv[1:3]; root = os.path.join(os.path.dirname(__file__), '..'); out = os.path.join(root, 'fonts'); shutil.rmtree(out, ignore_errors=True); os.makedirs(out)
chars = set(map(ord, ''.join(open(f, encoding='utf8').read() for f in ['index.html', *glob.glob('src/*.js'), 'data/cast.json', 'data/us.json', 'data/us2.json', 'data/coin.json', 'data/report.json'])))
css = "@font-face{font-family:'NeoDunggeunmo';src:url(neodgm.woff2) format('woff2');font-display:swap}\n"; shutil.copy(os.path.join(neo, 'neodgm.woff2'), out); n = 0
def hit(r):
    for p in r.split(','):
        a, _, b = p.strip()[2:].partition('-'); a, b = (int(a.replace('?', '0'), 16), int((b or a).replace('?', 'F'), 16))
        if any(a <= c <= b for c in chars): return True
for w in (400, 500, 700):
    for block in re.findall(r'@font-face\s*{[^}]*}', open(os.path.join(plex, f'{w}.css'), encoding='utf8').read()):
        rng = re.search(r'unicode-range:\s*([^;}]+)', block); f = re.search(r'files/([^)"\']+\.woff2)', block).group(1)
        if rng and not hit(rng.group(1)): continue
        shutil.copy(os.path.join(plex, 'files', f), out); n += 1
        css += f"@font-face{{font-family:'IBM Plex Sans KR';font-weight:{w};font-display:swap;src:url({f}) format('woff2');unicode-range:{rng.group(1).strip() if rng else 'U+0-10FFFF'}}}\n"
open(os.path.join(out, 'fonts.css'), 'w').write(css)
for d, name in ((plex, 'IBMPlexSansKR'), (neo, 'NeoDunggeunmo')):
    for f in ('LICENSE', 'LICENSE.txt', 'OFL.txt'):
        if os.path.exists(os.path.join(d, f)): shutil.copy(os.path.join(d, f), os.path.join(out, f'{name}-LICENSE.txt'))
print(n, 'files', sum(os.path.getsize(os.path.join(out, f)) for f in os.listdir(out)) // 1024, 'KB')
