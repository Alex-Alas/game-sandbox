# Los iconos de la historia: BACKTALK, la tinta, los pines y HARDLINE. Lo corre iconos.py después de mejoras.py, con sus mismas herramientas, y pisa lo que haga falta.
tacha = lambda r, g, m, z, k=.09, x=0, y=0: [P([(-r, -g), (r * .9, -g * .55), (r * 1.08, g * .2), (r, g), (-r * .92, g * .6), (-r * 1.1, -g * .1)], m, z, k, .02, x, y, a) for a in (43, -47)] # la equis a brocha
def estallido(R, r, m, z=0, g=.14, n=11, s=3): P([(q * (1 + .16 * math.sin(i * s * 1.7)) * math.cos(rad(90 + 180 * i / n)), q * (1 + .16 * math.sin(i * s * 1.7)) * math.sin(rad(90 + 180 * i / n))) for i in range(2 * n) for q in ((r if i % 2 else R),)], m, z, g, .02)
def obra(f, s=.86, m='violeta'): mira(lambda: (estallido(1.5, 1.04, 'rojo', -.3, .14), estallido(1.26, .9, 'negro', -.2, .1)), 40, 1, 0, 0, -.35); mueve(f, s * 1.12, 0, 0, .3) # obra maestra: estallido de historieta, sin aro
def pluma(x=0, y=0, s=1): # el escudo de HARDLINE: la pluma que trazó La Línea, con corona
    def arma():
        P([(0, -1.3), (.16, -.86), (.52, -.12), (.4, .42), (-.4, .42), (-.52, -.12), (-.16, -.86)], 'laton', 0, .26, .08); B(0, -.6, .14, .05, .95, .03, 'negro'); C(0, -.06, .14, .13, .05, 'negro', 'z'); B(0, .46, 0, .98, .16, .4, 'cobre')
        P([(-.52, .54), (.52, .54), (.7, 1.3), (.3, .92), (0, 1.45), (-.3, .92), (-.7, 1.3)], 'laton', 0, .24, .06); [S(a, b, 0, .1, 'rojo') for a, b in ((-.7, 1.33), (0, 1.48), (.7, 1.33))]; L([(.01, -.2), (.11, -.12), (.12, 0), (.01, .24)], 'negro', 0, -1.5, 0)
    mueve(lambda: mira(arma, 34), s, x, y)
def sol(cara=False, m='laton'): pluma(0, 0, .62)
def lata():
    C(0, -.36, 0, .5, 1.35, 'rojo', bev=.05); C(0, -.36, 0, .515, .62, 'papel', bev=.01); [T(0, y, 0, .5, .045, 'acero', 'y') for y in (-1.03, .3)]; L([(.5, .3), (.44, .46), (.26, .56), (.24, .62), (.01, .64)], 'acero'); C(0, .74, 0, .17, .22, 'negro'); C(0, .92, 0, .13, .14, 'papel')
    mira(lambda: tacha(.33, .085, 'negro', .54, .1, 0, -.36), 40); mueve(lambda: estallido(.52, .3, 'rojo', 0, .16, 9), 1, -.78, 1.0, .12); [S(a, b, .12, r, 'rojo') for a, b, r in ((-1.32, .72, .1), (-1.38, 1.18, .07), (-.98, .42, .06))]; W([(.3, -.05, .4), (.33, -.3, .4), (.32, -.52, .4)], .05, 'rojo')
def pin(): mira(lambda: (C(0, 0, 0, 1.0, .2, 'violeta', 'z', bev=.07), T(0, 0, .02, .98, .09, 'acero'), P(estrella(5, .78, .36), 'luz', .16, .12, .03), tacha(.62, .1, 'rojo', .28, .08), W([(-.7, -.7, -.2), (.2, .1, -.42), (1.15, .95, -.25)], .045, 'acero')), 22)
def radio():
    def arma():
        B(0, -.35, 0, 2.3, 1.2, .62, 'violeta', bev=.09); B(0, .12, .33, 2.02, .16, .04, 'negro'); [B(-.86 + i * .19, .12, .37, .1, .09, .05, m) for i, m in enumerate('rojo rojo luz luz verde'.split())]; B(.62, .12, .37, .5, .07, .05, 'papel')
        for k in (-1, 1): C(k * .68, -.48, .32, .4, .08, 'negro', 'z'); T(k * .68, -.48, .36, .4, .06, 'laton'); C(k * .68, -.48, .4, .25, .1, 'rojo', 'z', r2=.1); S(k * .68, -.48, .44, .09, 'luz')
        B(0, -.5, .34, .5, .42, .06, 'papel'); [C(k * .12, -.48, .39, .08, .04, 'negro', 'z') for k in (-1, 1)]; W([(-.95, .22), (-.95, .62), (-.5, .7), (.5, .7), (.95, .62), (.95, .22)], .075, 'acero'); W([(.75, .2, -.2), (1.3, 1.45, -.2)], .045, 'acero'); S(1.3, 1.47, -.2, .12, 'rojo')
        [W([(1.3 + r * math.cos(rad(a)), 1.47 + r * math.sin(rad(a)), -.2) for a in range(b, b + 91, 15)], .055, 'luz') for r in (.34, .6) for b in (-20, 135)]
    mira(arma, 34, .92, -.1, -.1)
def bandera():
    def arma():
        W([(-.8, -1.35), (-.72, 1.35)], .075, 'madera'); S(-.72, 1.4, 0, .13, 'laton'); f = lambda t: .13 * math.sin(t * 5); arriba = [(-.72 + 1.9 * t, 1.2 + f(t)) for t in (0, .2, .4, .6, .8, 1)]; roto = [(1.02, .92), (1.24, .72), (.94, .5), (1.2, .28), (.98, .1)]; abajo = [(-.76 + 1.75 * t, .02 + f(t)) for t in (.92, .76, .62, .5, .34, .18, 0)]; abajo[2] = (.32, .22); abajo[4] = (-.2, -.16)
        P(arriba + roto + abajo, 'rojo', 0, .14, .03); tacha(.44, .1, 'papel', .12, .08, .16, .64); [S(a, b, .1, r, 'papel') for a, b, r in ((-.02, .14, .05), (.5, .2, .06))]
    mira(arma, 38)
def tele():
    B(0, -.12, 0, 1.75, 1.35, .7, 'cobre', bev=.12); B(-.2, -.1, .36, 1.2, 1.05, .06, 'negro', bev=.05); P([(-.72, -.55), (.32, -.55), (.36, .34), (-.76, .34)], 'azul', .42, .06, .05); mueve(lambda: P(estrella(5, .42, .19), 'luz', .5, .08, .02), 1, -.2, -.1); [C(.64, y, .38, .11, .1, 'laton', 'z') for y in (.24, -.06)]; [B(.64, -.32 - i * .1, .37, .24, .035, .04, 'negro') for i in range(3)]
    [(W([(k * .12, .52, -.05), (k * .62, 1.25, -.05)], .045, 'acero'), S(k * .62, 1.27, -.05, .1, 'rojo'), B(k * .55, -.92, 0, .14, .3, .3, 'madera', (0, 0, k * 14))) for k in (-1, 1)]
def enchufe():
    mueve(lambda: (B(0, .1, 0, .72, .62, .5, 'violeta', bev=.1), B(0, -.3, 0, .42, .26, .34, 'negro'), [B(k * .18, .68, 0, .12, .56, .16, 'acero', bev=.03) for k in (-1, 1)], mira(lambda: P([(.08, .3), (-.2, -.02), (.0, -.02), (-.08, -.28), (.2, .06), (0, .06)], 'luz', .27, .06, .01), 20)), 1.1, -.5, .45, 0, 32)
    W([(-.8, 0), (-1.0, -.5), (-.55, -.98), (.05, -.9), (.3, -.62)], .13, 'negro'); [W([(.3, -.62), (.5 + a, -.42 + b)], .035, 'cobre') for a, b in ((.02, .16), (.14, .02), (.1, -.14))]; mueve(lambda: estallido(.58, .24, 'luz', 0, .14, 8), 1, .78, -.3, .1); mueve(lambda: estallido(.3, .13, 'rojo', 0, .14, 8), 1, .78, -.3, .22)
def lapiz(): C(0, .15, 0, .27, 1.6, 'luz', bev=.02); [B(a, .15, .24, .035, 1.55, .05, 'cobre') for a in (-.1, .1)]; C(0, 1.04, 0, .29, .2, 'acero'); C(0, 1.27, 0, .27, .3, 'rojo', bev=.08); L([(.01, -1.35), (.09, -1.12), (.27, -.65)], 'madera'); L([(.01, -1.36), (.1, -1.1), (.01, -1.08)], 'negro')
def fanzine():
    def arma():
        B(.06, -.04, -.1, 1.66, 2.1, .1, 'violeta', (0, 0, -7)); B(0, 0, 0, 1.6, 2.1, .12, 'papel', bev=.02); B(0, .78, .08, 1.42, .36, .04, 'rojo', bev=.01); [B(-.52 + i * .26, .78, .12, .15, h, .04, 'papel', bev=.01) for i, h in enumerate((.2, .24, .18, .24, .2))]
        P([(-.7, .5), (.1, .5), (-.08, -.12), (-.7, -.12)], 'azul', .09, .05, .005); P([(.2, .5), (.7, .5), (.7, -.12), (.02, -.12)], 'luz', .09, .05, .005); P([(-.7, -.22), (.7, -.22), (.7, -.9), (-.7, -.9)], 'negro', .09, .05, .005); mueve(lambda: estallido(.4, .2, 'rojo', .15, .06, 9), 1, -.1, -.56); [C(-.72, y, .1, .035, .06, 'acero', 'z') for y in (.3, -.4)]
    mira(arma, 32)
def despertador():
    def arma(): C(0, -.15, 0, .85, .42, 'rojo', 'z', bev=.08); C(0, -.15, .2, .68, .08, 'papel', 'z'); [B(.55 * math.sin(pi * i / 6), -.15 + .55 * math.cos(pi * i / 6), .26, .06, .13, .03, 'negro', (0, 0, -30 * i)) for i in range(12)]; B(.0, .06, .28, .08, .42, .04, 'negro'); B(.14, -.15, .28, .3, .07, .04, 'negro'); [(S(k * .52, .78, 0, .33, 'laton', (1, .75, 1), (0, 0, -k * 34)), B(k * .5, -1.0, 0, .14, .34, .2, 'acero', (0, 0, k * 26))) for k in (-1, 1)]; B(0, .92, 0, .1, .4, .1, 'acero'); S(0, 1.16, 0, .14, 'negro'); W([(-.5, .25, .27), (-.18, .05, .27), (-.3, -.2, .27), (.12, -.42, .27), (.0, -.68, .27)], .03, 'negro'); [W([(k * (1.0 + r), .75 + .3 * r, 0), (k * (1.16 + r * 1.1), 1.1 + r * .3, 0)], .05, 'luz') for k in (-1, 1) for r in (0, .24)]
    mira(arma, 34)
def corte_linea(): mira(lambda: (P([(-1.35, -.3), (-.05, -.3), (.2, .3), (-1.35, .3)], 'violeta', 0, .4, .04, 0, .22, 7), P([(-.02, -.3), (1.35, -.3), (1.35, .3), (.24, .3)], 'violeta', 0, .4, .04, .08, -.22, 7), [B(x, y, .2, .16, .5, .06, 'luz', (0, 0, -30), .01) for x, y in ((-1.0, .1), (-.55, .16), (.62, -.14), (1.05, -.08))], P([(-.75, -1.35), (.35, -.1), (1.0, 1.35), (.05, .2)], 'acero', .3, .1, .03), mueve(lambda: estallido(.4, .17, 'luz', 0, .1, 8), 1, .08, 0, .42)), 30)
def lacre(): mira(lambda: ([S(.86 * math.cos(rad(a)), .86 * math.sin(rad(a)), 0, .27 + .05 * math.sin(a), 'rojo', (1, 1, .5)) for a in range(0, 360, 30)], C(0, 0, 0, .92, .26, 'rojo', 'z', bev=.08), T(0, 0, .14, .64, .05, 'rojo'), tacha(.42, .1, 'papel', .2, .08)), 32)
def zarpazo(): # EDGEWISE: el sable y el brochazo que deja
    A = [rad(a) for a in range(-62, 173, 9)]; n = len(A) - 1; g = lambda i: .46 * math.sin(math.pi * (i / n) ** .7) * (1 + .1 * math.sin(i * 2.3))
    mira(lambda: (P([(1.22 * math.cos(a), 1.22 * math.sin(a)) for a in A] + [((1.22 - g(i)) * math.cos(a), (1.22 - g(i)) * math.sin(a)) for i, a in reversed(list(enumerate(A)))][1:-1], 'rojo', -.3, .14, .02), [S(1.34 * math.cos(rad(a)), 1.34 * math.sin(rad(a)), -.3, r, 'rojo') for a, r in ((-28, .09), (-8, .06), (150, .08))], mueve(lambda: sable(0), 1.42, -.62, -.66, .2, -44)), 24)
I.update({'k-cazador': (zarpazo, 0), 'sello': (lacre, 0), 'tinta': (lata, 8), 'pin': (pin, 0), 'senal': (radio, 0), 'bandera': (bandera, 0), 'lapiz': (lapiz, -38), 'sol': (pluma, 0), 'eclipse': (enchufe, 0), 'mediodia': (lambda: obra(tele, .8), 0), 'diario': (fanzine, 0), 'alba': (despertador, 0), 'tajo': (corte_linea, 0)})
