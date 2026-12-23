# 글꼴에서 이 사이트가 쓰는 글자만 남긴다.  python scripts/fonts.py <글꼴 원본 폴더>
# 원본: Hahmlet[wght].ttf, IBMPlexSansKR-Regular.ttf, IBMPlexSansKR-SemiBold.ttf (모두 Google Fonts, SIL OFL 1.1)
import glob, os, re, sys
from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
used = set()
for f in glob.glob(ROOT + '/public/**/*.html', recursive=True) + glob.glob(ROOT + '/src/*.js') + glob.glob(ROOT + '/content/*.mjs'):
    used |= set(open(f, encoding='utf-8').read())
# AI 답 인용은 주마다 바뀌므로 본문 글꼴에는 완성형 2,350자를 모두 넣는다
ksx = {bytes([a, b]).decode('euc-kr') for a in range(0xB0, 0xC9) for b in range(0xA1, 0xFF)}
marks = set(map(chr, range(32, 127))) | set('○·…‘’“”–—×→←↑↓㎡℃%~「」『』①②③④⑤⑥⑦⑧⑨⑩')

def cut(src, out, chars, axes=None):
    font = TTFont(os.path.join(sys.argv[1], src))
    o = subset.Options(); o.flavor = 'woff2'; o.layout_features = ['kern', 'liga', 'tnum', 'palt']; o.hinting = False; o.name_IDs = [1, 2, 13, 14]
    s = subset.Subsetter(o); s.populate(unicodes=[ord(c) for c in chars if ord(c) < 0x10000]); s.subset(font)
    font.flavor = 'woff2'; path = os.path.join(ROOT, 'src/fonts', out); font.save(path)
    print(out, len(chars), '자', os.path.getsize(path) // 1024, 'KB')

hangul = {c for c in used if '가' <= c <= '힣'}
cut('Hahmlet[wght].ttf', 'hahmlet.woff2', hangul | marks)
cut('IBMPlexSansKR-Regular.ttf', 'plex-400.woff2', ksx | hangul | marks)
cut('IBMPlexSansKR-SemiBold.ttf', 'plex-600.woff2', hangul | marks)
