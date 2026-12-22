"""Genera la letra tallada de Ascenso: latín legible con reglas de runa (sin curvas, travesaños inclinados, puntas de cincel).
uv run --no-project --with fonttools --with brotli --with shapely python tools/ascenso-runa.py games/ascenso/src/ui/runa.woff2"""
import math
import sys

from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from shapely.geometry import LineString, Polygon
from shapely.ops import unary_union

W, LADO, ALTO = 84, 46, 700
O = [(215, 700), (430, 480), (430, 220), (215, 0), (0, 220), (0, 480), (215, 700)]
C = [(375, 580), (215, 700), (0, 480), (0, 220), (215, 0), (375, 120)]
P = [(0, 700), (330, 570), (330, 440), (0, 310)]
G = {
    'A': [[(0, 0), (230, 700), (460, 0)], [(85, 190), (375, 240)]], 'B': [[(0, 0), (0, 700)], [(0, 700), (300, 545), (50, 385), (345, 190), (0, 0)]],
    'C': [C], 'D': [[(0, 0), (0, 700)], [(0, 700), (385, 440), (385, 260), (0, 0)]], 'E': [[(0, 0), (0, 700)], [(0, 680), (330, 630)], [(0, 385), (270, 335)], [(0, 20), (330, 70)]],
    'F': [[(0, 0), (0, 700)], [(0, 680), (330, 620)], [(0, 395), (270, 335)]], 'G': [C + [(375, 330), (215, 330)]], 'H': [[(0, 0), (0, 700)], [(385, 0), (385, 700)], [(0, 390), (385, 310)]],
    'I': [[(0, 0), (0, 700)]], 'J': [[(250, 700), (250, 170), (110, 0), (0, 110)]], 'K': [[(0, 0), (0, 700)], [(340, 700), (30, 345), (360, 0)]], 'L': [[(0, 0), (0, 700)], [(0, 20), (315, 70)]],
    'M': [[(0, 0), (0, 700), (245, 300), (490, 700), (490, 0)]], 'N': [[(0, 0), (0, 700), (385, 0), (385, 700)]], 'O': [O], 'P': [[(0, 0), (0, 700)], P], 'Q': [O, [(255, 200), (445, -50)]],
    'R': [[(0, 0), (0, 700)], P, [(75, 340), (365, 0)]], 'S': [[(360, 590), (195, 700), (10, 545), (360, 185), (180, 0), (0, 110)]], 'T': [[(200, 0), (200, 700)], [(0, 640), (200, 690), (400, 640)]],
    'U': [[(0, 700), (0, 190), (195, 0), (390, 190), (390, 700)]], 'V': [[(0, 700), (215, 0), (430, 700)]], 'W': [[(0, 700), (150, 0), (310, 450), (470, 0), (620, 700)]], 'X': [[(0, 700), (400, 0)], [(400, 700), (0, 0)]],
    'Y': [[(0, 700), (205, 340), (410, 700)], [(205, 340), (205, 0)]], 'Z': [[(0, 640), (375, 690), (0, 10), (375, 60)]],
}
N = {
    '0': [[(180, 700), (360, 500), (360, 200), (180, 0), (0, 200), (0, 500), (180, 700)]], '1': [[(60, 545), (205, 700), (205, 0)]], '2': [[(0, 550), (180, 700), (350, 535), (0, 15), (360, 60)]],
    '3': [[(10, 680), (340, 680), (145, 410), (350, 215), (175, 0), (0, 110)]], '4': [[(265, 0), (265, 700), (0, 215), (375, 215)]], '5': [[(335, 680), (45, 680), (25, 400), (195, 430), (355, 225), (175, 0), (0, 100)]],
    '6': [[(300, 700), (0, 260), (0, 180), (175, 0), (355, 180), (355, 260), (185, 420), (20, 290)]], '7': [[(0, 650), (355, 690), (115, 0)]],
    '8': [[(180, 700), (330, 550), (180, 385), (30, 550), (180, 700)], [(180, 385), (360, 190), (180, 0), (0, 190), (180, 385)]],
}
N['9'] = [[(355 - x, 700 - y) for x, y in N['6'][0]]]
S = {'-': [[(0, 320), (230, 350)]], '+': [[(0, 330), (310, 330)], [(155, 175), (155, 485)]], '×': [[(20, 180), (290, 450)], [(290, 180), (20, 450)]], '/': [[(0, -40), (270, 740)]], '!': [[(0, 220), (0, 700)]], '¡': [[(0, 0), (0, 480)]],
     '?': [[(0, 560), (165, 700), (320, 545), (150, 370), (150, 215)]], '¿': [[(320, 140), (155, 0), (0, 155), (170, 330), (170, 485)]], '%': [[(0, 0), (400, 700)]], "'": [[(0, 520), (0, 700)]], '(': [[(150, 740), (0, 500), (0, 200), (150, -40)]], ')': [[(0, 740), (150, 500), (150, 200), (0, -40)]], '<': [[(260, 580), (0, 350), (260, 120)]], '>': [[(0, 580), (260, 350), (0, 120)]]}
PUNTOS = {'.': [(0, 40)], ',': [(0, 20)], ':': [(0, 130), (0, 490)], '·': [(0, 350)], '!': [(0, 40)], '¡': [(0, 660)], '?': [(150, 40)], '¿': [(170, 660)], '%': [(50, 590), (350, 110)]}
TILDES = {'Á': 'A', 'É': 'E', 'Í': 'I', 'Ó': 'O', 'Ú': 'U', 'Ü': 'U', 'Ñ': 'N'}


def cincel(ps, w):
    """Trazo con inglete en los codos y un ensanche en cada punta libre, como deja la gubia al salir."""
    formas = [LineString(ps).buffer(w / 2, cap_style='flat', join_style='mitre', mitre_limit=1.7)]
    if ps[0] != ps[-1]:
        for a, b in ((ps[0], ps[1]), (ps[-1], ps[-2])):
            d = math.dist(a, b); ux, uy = (b[0] - a[0]) / d, (b[1] - a[1]) / d; l = min(170, d * .45); f = w * .72; s = w * .16
            formas.append(Polygon([(a[0] - uy * f - ux * s, a[1] + ux * f - uy * s), (a[0] + uy * f + ux * s, a[1] - ux * f + uy * s), (a[0] + ux * l + uy * w / 2, a[1] + uy * l - ux * w / 2), (a[0] + ux * l - uy * w / 2, a[1] + uy * l + ux * w / 2)]).buffer(0))
    else:
        formas.append(LineString([ps[-2], ps[0], ps[1]]).buffer(w / 2, cap_style='flat', join_style='mitre', mitre_limit=1.7))
    return unary_union(formas)


def rombo(x, y, r=68): return Polygon([(x, y + r), (x + r, y), (x, y - r), (x - r, y)])


def forma(c):
    ps = G.get(TILDES.get(c, c)) or N.get(c) or S.get(c, []); f = [cincel(p, W) for p in ps] + [rombo(x, y) for x, y in PUNTOS.get(c, [])]
    if c in TILDES:
        m = max(x for p in ps for x, _ in p) / 2
        if c == 'Ñ': f.append(cincel([(m - 150, 805), (m - 50, 870), (m + 50, 805), (m + 150, 870)], 58))
        elif c == 'Ü': f += [rombo(m - 95, 840, 56), rombo(m + 95, 840, 56)]
        else: f.append(cincel([(m - 45, 785), (m + 75, 905)], 66))
    return unary_union(f)


def glifo(f, k, dx):
    pen = TTGlyphPen(None)
    for pol in getattr(f, 'geoms', [f]):
        for aro, horario in [(pol.exterior, True)] + [(i, False) for i in pol.interiors]:
            pts = [(round((x + dx) * k), round(y * k)) for x, y in aro.coords[:-1]]
            if aro.is_ccw == horario: pts.reverse()
            pen.moveTo(pts[0]); [pen.lineTo(p) for p in pts[1:]]; pen.closePath()
    return pen.glyph()


glifos, avance, mapa = {'.notdef': TTGlyphPen(None).glyph(), 'space': TTGlyphPen(None).glyph()}, {'.notdef': (300, 0), 'space': (230, 0)}, {32: 'space', 160: 'space'}
for c in [*G, *TILDES, *N, *S, '.', ',', ':', '·']:
    f = forma(c); x0, _, x1, _ = f.bounds; n = f'u{ord(c):04X}'
    if c in N: dx, w = (500 - (x1 - x0)) / 2 - x0, 500
    else: dx, w = LADO - x0, x1 - x0 + 2 * LADO
    glifos[n] = glifo(f, 1, dx); avance[n] = (round(w), round(x0 + dx)); mapa[ord(c)] = n
    if c in G or c in TILDES:  # la minúscula es versalita
        glifos[n + '.sc'] = glifo(f, .8, dx); avance[n + '.sc'] = (round(w * .8), round((x0 + dx) * .8)); mapa[ord(c.lower())] = n + '.sc'
mapa[0x2212] = mapa[ord('-')]
fb = FontBuilder(1000, isTTF=True); fb.setupGlyphOrder(list(glifos)); fb.setupCharacterMap(mapa); fb.setupGlyf(glifos); fb.setupHorizontalMetrics(avance)
fb.setupHorizontalHeader(ascent=930, descent=-130); fb.setupNameTable({'familyName': 'Runa Ascenso', 'styleName': 'Regular'}); fb.setupOS2(sTypoAscender=930, sTypoDescender=-130, sTypoLineGap=0, usWinAscent=930, usWinDescent=130, sCapHeight=700, sxHeight=560); fb.setupPost()
fb.font.flavor = 'woff2'; fb.save(sys.argv[1]); print(len(glifos), 'glifos')
