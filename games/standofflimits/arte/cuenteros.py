"""Modela a los cuenteros y los guarda para el juego.
  python cuenteros.py ../../../public/standofflimits/cuenteros/cuenteros.dat      (pip install bpy pillow; un minuto. Las caras las pinta caras.py en la misma carpeta)
Los puntos de apoyo (sombrero, hombros, pies, espalda) son los de src/libro/cuenteros.js: si se mueve uno, se mueven los dos."""
import sys, math
import numpy as np, bpy
from taller import *

TINTA, ORO, HUESO = '#1d0d28', '#ffc62e', '#fff0d6'
BR = [(.02, 0, 0, .118), (-.17, -.16, .04, .11), (-.16, -.17, .27, .088)]


def anillo(y, r, g, cae=0, sz=.86, n=14, z=0): return ('c', [(math.cos(a) * r, y - cae * max(0, math.sin(a)), math.sin(a) * r * sz + z, g * (1 + .18 * math.sin(a * 3))) for a in np.linspace(0, 2 * math.pi, n)])
def lados(f): return [q for s in (-1, 1) for q in f(s)]


def fantasma(t, formas): return t.masa_cruda(formas, .03, 2, 500)
def brazos(t, hombro, manga, puno, piel, izq=None, tela=PANO, tpiel=PIEL, tmano=0, garra=0, tpuno=CUERO):
    """Brazo derecho (gira en el hombro y lleva el arma) y el volumen de los dos para que la tela caiga encima."""
    t.manga(BR, manga, puno, tela, tpuno, parte='brazo'); t.mano(piel, -.16, -.16, .385, 1, .97, tela=tpiel, parte='brazo', tine=0); x, y = hombro; f = [fantasma(t, [('c', [(-x + a, y + b, c + .04, r * 1.12) for a, b, c, r in BR])])]
    if izq: f.append(fantasma(t, [('c', [(*q[:3], q[3] * 1.12) for q in izq])]))
    return f
def piernas(t, x, r, color, tela=PANO, y=.68, tine=1): return t.masa(lados(lambda s: [('c', [(s * x * .8, y, 0, r * 1.15), (s * x, .42, .025, r * .98), (s * x, .16, -.01, r * .8)]), ('b', s * x, .3, .02, r * 1.02, r * .3, r * 1.02)]), color, tela, caras=420, bulto=.006, tine=tine)
def flecos(t, o, colores, n=26, l=.12, g=.016, tela=0, tine=1):
    me = o.data; from collections import Counter; c = Counter(e for p in me.polygons for e in p.edge_keys); b = {v for e, k in c.items() if k == 1 for v in e}; V = [me.vertices[v].co for v in b]; y0 = min(v.z for v in V); y1 = max(v.z for v in V); D = {}
    for v in V:
        if v.z > y0 + (y1 - y0) * .45: continue
        k = int((math.atan2(-v.y, v.x) / (2 * math.pi) % 1) * n)
        if k not in D or v.z < D[k].z: D[k] = v
    for k, v in D.items(): x, y, z = v.x, v.z, -v.y; q = 1 + .03 * (k % 3); t.tubo([(x, y + .015, z, g * .8), (x * q, y - l * .5, z * q, g), (x * q * 1.01, y - l * (.85 + .15 * (k % 2)), z * q * 1.01, g * 1.35)], colores[k % len(colores)], tela, n=4, tine=tine)
def hebilla(t, x, y, z, k=1, c=ORO):
    for s in (-1, 1): t.caja(x + s * .1 * k, y, z, .045 * k, .2 * k, .045, c, METAL, tine=0); t.caja(x, y + s * .08 * k, z, .24 * k, .045 * k, .045, c, METAL, tine=0)
    t.caja(x + .02 * k, y, z + .012, .12 * k, .03 * k, .03, c, METAL, tine=0)
def bufanda(t, y, r, g, c, nudo=None, z=0, largo=.34):
    t.masa([anillo(y, r, g, .02, z=z), anillo(y + g * .7, r * .94, g * .75, .03, z=z)], c, PANO, caras=620, bulto=.02, voxel=.016)
    if nudo:
        x, yy, zz = nudo; t.bola(x, yy, zz, .06, c, PANO, sz=.8)
        for s, l in ((-1, largo), (1, largo * .8)): t.masa([('c', [(x, yy, zz, .045), (x + s * .05, yy - l * .5, zz + .035, .075), (x + s * .07, yy - l, zz + .02, .05)], .32)], c, PANO, caras=160, bulto=.012)


def chepito(t):
    c, h, n = '#6a2fb8', '#4a1f8f', '#2a2333'; IZ = [(.34, .92, 0, .13), (.6, .8, .1, .125), (.74, .72, .26, .12)]; p = piernas(t, .23, .165, n); br = brazos(t, (.36, .92), c, h, n, IZ, tpiel=CUERO)
    tr = t.masa([('b', 0, .72, 0, .36, .28, .3), ('b', 0, .92, 0, .35, .13, .27)] + lados(lambda s: [('b', s * .3, .93, 0, .13, .11, .13)]), c, PANO, caras=520, bulto=.014); t.masa([('b', 0, .74, .1, .15, .3, .24)], n, PANO, caras=160)
    t.paño([(.37, .62), (.52, .42), (.86, .12)], c, [p], abre=.55, pliegues=8, vuelo=.09, rasga=.05, caras=900, sem=4, rigido=1.2, sz=.9)
    t.masa([anillo(.62, .355, .062)], '#1d1526', CUERO, caras=260, tine=0); hebilla(t, 0, .62, .37, 1.2); t.caja(.03, .6, .385, .07, .03, .03, ORO, METAL, tine=0)
    for s in (-1, 1): t.figura([(0, 0), (s * .17, .16), (s * .22, .34), (s * .05, .3)], .035, h, PANO, (s * .07, .68, .3), (-.2, s * .3, 0))
    for i in range(3): t.bola(.2 - i * .012, .72 + i * .085, .315 - i * .012, .026, ORO, METAL, sz=.6, d=1, tine=0)
    t.masa([anillo(1.0, .33, .085, .05), anillo(1.08, .35, .06, .1)], h, PANO, caras=520, bulto=.02)
    t.cabeza([('b', 0, 1.15, .01, .37, .33, .34), ('b', 0, 1.16, .24, .2, .13, .11)], 1.15, .36, caras=520)
    t.manga(IZ, c, h, parte='izq'); t.mano(n, .85, .755, .355, -1, 1.2, 'abierta', (0, 0, -.9), CUERO, parte='izq', tine=0)


def casimira(t):
    v, a, m, ru, pl = '#4fb0a2', '#ffb52e', '#24406a', '#f2be3c', '#efb389'; IZ = [(.29, 1.16, 0, .1), (.45, .98, .06, .095), (.45, .84, .2, .085)]; p = piernas(t, .145, .085, '#2f4a5a', y=.8); br = brazos(t, (.34, 1.14), '#d9512f', ORO, pl, IZ)
    b = t.masa(lados(lambda s: [('c', [(s * .14, .62, .01, .118), (s * .148, .4, .02, .1), (s * .15, .3, 0, .098)])]), '#8a2a2a', CUERO, caras=300, bulto=.006, tine=0)
    for s in (-1, 1): t.aro(s * .14, .635, .01, .118, .02, ORO, 0, (math.pi / 2, 0, 0), 14, tine=0)
    tr = t.masa([('c', [(0, .84, 0, .2), (0, .98, .0, .155), (0, 1.12, .015, .205), (0, 1.25, -.01, .15)], .84), ('b', 0, 1.13, .1, .175, .085, .09)] + lados(lambda s: [('b', s * .24, 1.19, 0, .09, .08, .09)]), m, PANO, caras=560, bulto=.006); t.tubo([(0, 1.2, 0, .08), (0, 1.4, .02, .075)], pl, PIEL, n=9, tine=0)
    t.paño([(.2, .9), (.42, .74), (.66, .5)], v, [p, b], pliegues=12, vuelo=.12, caras=900, sem=2, rigido=1.6); t.paño([(.19, .885), (.36, .7), (.6, .47)], HUESO, [p, b], pliegues=11, vuelo=.13, caras=420, sem=6, rigido=1.6, tine=0)
    t.masa([anillo(.9, .185, .05)], '#6a2a1f', CUERO, caras=220, tine=0); hebilla(t, 0, .9, .2, .7)
    for i in (-2.5, -1.6, 1.6, 2.5): x = i * .062; t.tubo([(x, .86, .2 - abs(i) * .014, .015), (x, .93, .2 - abs(i) * .014, .013)], ORO, METAL, n=6, tine=0)
    for i in range(4):
        for s in (-1, 1): t.tubo([(s * .05, .965 + i * .045, .172 + i * .012, .008), (-s * .05, 1.0 + i * .045, .176 + i * .012, .008)], HUESO, 0, n=4, tine=0)
    t.paño([(.12, 1.33), (.3, 1.25), (.6, 1.0)], a, [tr] + br, abre=1.0, pliegues=9, vuelo=.1, rasga=.05, caras=760, sem=3, rigido=.8); bufanda(t, 1.29, .12, .045, '#d8322f', z=.0)
    t.cabeza([('b', 0, 1.56, 0, .232, .25, .235), ('c', [(0, 1.47, .045, .165), (0, 1.38, .09, .105), (0, 1.335, .115, .055)])], 1.53, .25)
    t.masa([('c', [(0, 1.5, .225, .016), (0, 1.468, .262, .026), (0, 1.455, .24, .014)])], '#f3bd95', PIEL, .007, 2, 60, tine=0)
    t.masa([('b', 0, 1.6, -.07, .272, .23, .235), ('c', [(0, 1.5, -.18, .2), (.03, 1.2, -.27, .21), (-.03, .92, -.3, .15), (.05, .7, -.33, .03)])] + lados(lambda s: [('c', [(s * .2, 1.66, .02, .085), (s * .262, 1.46, .06, .085), (s * .265, 1.2, .17, .082), (s * .2, 1.0, .23, .07), (s * .25, .86, .24, .012)]), ('c', [(s * .16, 1.5, -.16, .15), (s * .24, 1.15, -.22, .13), (s * .18, .85, -.27, .09), (s * .28, .68, -.29, .01)])]), ru, PELO, .02, 2, 900, .016, tine=0)
    t.manga(IZ, '#d9512f', ORO, parte='izq'); t.mano(pl, .45, .8, .275, -1, .95, parte='izq', tine=0)


def remedios(t):
    n, az, v = '#3f3a62', '#2f4f9a', '#5f9a4c'; IZ = [(.3, 1.1, 0, .115), (.62, 1.2, .0, .11), (.9, 1.4, .08, .1)]; p = piernas(t, .18, .125, '#6b5a4a', MEZCLILLA); br = brazos(t, (.34, 1.08), az, ORO, v, IZ, tpiel=ESCAMA)
    tr = t.masa([('c', [(0, .66, 0, .29), (0, .88, .01, .3), (0, 1.1, .02, .22)], .84)] + lados(lambda s: [('b', s * .28, 1.1, 0, .12, .1, .12)]), az, ACOLCHADO, caras=560, bulto=.008); t.paño([(.29, .7), (.36, .56), (.45, .34)], az, [p], abre=.3, pliegues=7, vuelo=.05, caras=480, rigido=5, tela=ACOLCHADO, sem=2)
    t.masa([anillo(.73, .285, .05)], '#6a3a24', CUERO, caras=220, tine=0); hebilla(t, .02, .73, .29, .72); t.masa([('b', -.2, .68, .27, .09, .1, .06)], '#8a5a34', CUERO, caras=90, tine=0); t.masa([('b', .2, .69, .25, .075, .085, .06)], '#7a4a2a', CUERO, caras=90, tine=0)
    col = t.masa([('c', [(0, .5, -.16, .19), (-.06, .3, -.5, .15), (-.38, .15, -.76, .11), (-.74, .19, -.74, .065), (-.92, .42, -.6, .01)])], v, ESCAMA, caras=420, bulto=.006, tine=0)
    for x, y, z, g in ((-.02, .56, -.42, .06), (-.12, .43, -.62, .055), (-.3, .3, -.74, .05), (-.5, .26, -.79, .042), (-.68, .28, -.76, .034)): t.tubo([(x, y - .05, z, g * .6), (x - .01, y + g, z - .03, .003)], '#d6dfa0', 0, n=5, tine=0)
    t.paño([(.2, 1.27), (.36, 1.16), (.58, .7), (.74, .05)], n, [tr, col, p] + br, abre=1.9, pliegues=9, vuelo=.1, rasga=.16, caras=1000, sem=5, cuadros=55, rigido=.8, sz=.95)
    t.masa([anillo(1.27, .27, .085, .05), anillo(1.2, .33, .06, .05)], n, PANO, caras=420, bulto=.018); t.bola(0, 1.2, .335, .055, ORO, METAL, sz=.5, tine=0)
    ca = t.masa([('b', 0, 1.55, -.05, .35, .37, .33), ('c', [(0, 1.72, -.15, .2), (0, 1.76, -.34, .1), (0, 1.66, -.46, .02)])], n, PANO, caras=5000, bulto=.012); t.vacia(ca, [('b', 0, 1.54, .16, .275, .3, .4)], 620)
    t.cabeza([('b', 0, 1.58, .06, .205, .19, .22), ('c', [(0, 1.55, .15, .175), (0, 1.505, .38, .145), (0, 1.475, .58, .11), (0, 1.47, .655, .07)], .82), ('c', [(0, 1.44, .1, .15), (0, 1.405, .36, .115), (0, 1.4, .58, .075)], .8), ('c', [(0, 1.3, -.02, .16), (0, 1.45, .02, .17)])], 1.55, .42, 'lado', caras=900)
    for s in (-1, 1): t.masa([('c', [(s * .075, 1.655, .37, .018), (s * .14, 1.72, .24, .042), (s * .19, 1.765, .08, .03), (s * .2, 1.8, -.04, .008)])], '#3f7a38', ESCAMA, .011, 2, 90, tine=0); t.masa([('b', s * .055, 1.545, .645, .035, .03, .035)], v, ESCAMA, .008, 2, 40, tine=0)


def dolores(t):
    n, m, pl, bl = '#2c1a48', '#8a2a58', '#d9b0a4', '#f0eaff'; IZ = [(.3, 1.04, .03, .1), (.42, .86, .16, .098), (.31, .77, .37, .085)]; p = piernas(t, .14, .1, '#1d1230'); br = brazos(t, (.34, 1.06), m, '#ff4f9a', pl, IZ)
    tr = t.masa([('c', [(0, .78, 0, .2), (0, .95, 0, .165), (0, 1.12, .01, .2), (0, 1.24, 0, .13)], .84)] + lados(lambda s: [('b', s * .25, 1.12, 0, .1, .09, .1)]), n, PANO, caras=360); f = t.paño([(.19, .9), (.36, .62), (.68, .1)], n, [p], pliegues=11, vuelo=.11, rasga=.04, caras=900, sem=4, rigido=1.0); t.paño([(.2, .86), (.3, .7), (.52, .36)], '#4a2a72', [p, f], pliegues=9, vuelo=.12, rasga=.06, caras=600, sem=9, rigido=1.0)
    ch = t.paño([(.12, 1.34), (.34, 1.2), (.6, .92), (.74, .7)], [m, m, m, m, m, m, '#c04a7c', m, m], [tr] + br, n=48, filas=19, pliegues=9, vuelo=.08, rasga=.03, sem=7, cuadros=52, rigido=.5, sz=.92); flecos(t, ch, ['#ff4f9a', '#ff9ac4'], 28, .14, .015, tine=0)
    t.masa([anillo(1.3, .115, .042)], n, PANO, caras=200); t.bola(0, 1.27, .155, .045, '#59dcff', VIDRIO, sz=.6, tine=0); t.aro(0, 1.27, .155, .055, .014, ORO, METAL, n=12, tine=0)
    t.tubo([(0, 1.2, 0, .075), (0, 1.4, .02, .07)], pl, PIEL, n=9, tine=0); t.cabeza([('b', 0, 1.53, .0, .222, .25, .228), ('c', [(0, 1.44, .045, .15), (0, 1.34, .09, .085), (0, 1.295, .115, .045)])] + lados(lambda s: [('b', s * .13, 1.46, .12, .07, .05, .06)]), 1.5, .25)
    t.masa([('c', [(0, 1.52, .215, .016), (0, 1.46, .258, .024), (0, 1.443, .235, .014)])], '#e3bdb0', PIEL, .007, 2, 60, tine=0)
    t.masa([('b', 0, 1.58, -.08, .262, .23, .225), ('c', [(0, 1.5, -.18, .19), (0, 1.2, -.27, .18), (.03, .85, -.34, .12), (0, .62, -.36, .02)])] + lados(lambda s: [('c', [(s * .1, 1.76, .06, .06), (s * .2, 1.66, .09, .075), (s * .262, 1.5, .07, .07), (s * .27, 1.36, .12, .062)])]), bl, PELO, .018, 2, 760, .014, tine=0)
    for s in (-1, 1):
        for i in range(5): y = 1.33 - i * .115; z = .15 + i * .052; t.masa([('b', s * (.272 - i * .006), y, z, .068 - i * .004, .075, .06 - i * .003, (.4, 0, s * .3 * (1 if i % 2 else -1)))], bl, PELO, .012, 2, 70, tine=0)
        t.masa([('b', s * .245, .79, .41, .04, .035, .04)], '#ff4f9a', PANO, .01, 1, 50, tine=0); t.tubo([(s * .245, .78, .41, .04), (s * .25, .66, .43, .035), (s * .24, .56, .43, .004)], bl, PELO, n=6, tine=0)
    t.manga(IZ, m, '#ff4f9a', parte='izq'); t.mano(pl, .245, .775, .45, -1, .9, parte='izq', tine=0)


def huesos(t):
    h = '#ead9b6'; IZ = [(.29, 1.1, .02, .098), (.5, .94, .08, .092), (.5, .8, .26, .082)]; p = piernas(t, .15, .08, '#2b2340'); br = brazos(t, (.34, 1.12), '#23b8c4', '#1a7f8a', HUESO, IZ, tpiel=CUERO); tr = t.masa([('c', [(0, .74, 0, .2), (0, 1.0, 0, .21), (0, 1.17, 0, .14)], .8)] + lados(lambda s: [('b', s * .27, 1.15, 0, .1, .085, .1)]), '#2b2340', PANO, caras=300)
    l = ['#d8322f', '#fff0d6', '#23a6a6', '#ff4f9a', '#ffc62e', '#6b2f8f', '#ff8a4a', '#d8322f', '#fff0d6', '#23a6a6', '#ffc62e', '#ff4f9a']; s = t.paño([(.12, 1.32), (.34, 1.2), (.64, .84), (.8, .36)], l, [tr, p] + br, n=50, filas=25, pliegues=9, vuelo=.07, sem=3, cuadros=54, rigido=.45, sz=.95); flecos(t, s, [HUESO, '#ff4f9a'], 30, .11, .014)
    for i in range(3): t.masa([('b', 0, 1.3 + i * .055, -.02, .075, .032, .075)], h, CUERO, .014, 1, 70, tine=0)
    bufanda(t, 1.27, .16, .062, '#d8322f', (.13, 1.23, .19), largo=.3)
    ca = t.masa_cruda([('b', 0, 1.665, -.025, .238, .225, .255), ('c', [(0, 1.54, .08, .15), (0, 1.47, .1, .13)])] + lados(lambda s: [('c', [(s * .07, 1.565, .205, .038), (s * .175, 1.575, .155, .046), (s * .232, 1.62, .02, .03)]), ('c', [(s * .025, 1.685, .225, .026), (s * .12, 1.735, .2, .042), (s * .222, 1.715, .09, .03)]), ('c', [(s * .212, 1.6, -.03, .03), (s * .198, 1.47, .02, .044), (s * .125, 1.395, .13, .05), (0, 1.375, .18, .056)])]), .012, 3, 9000)
    t._pon(ca, '#ffffff', CARA, 0, filo=80, parte='cabeza', uv=('cil', 1.62, .25, 0)); t.vacia(ca, lados(lambda s: [('b', s * .128, 1.662, .245, .078, .062, .075, (0, 0, s * .35)), ('b', s * .185, 1.5, .11, .035, .06, .07)]) + [('b', 0, 1.585, .27, .032, .05, .05)], 1300)
    t.manga(IZ, '#23b8c4', '#1a7f8a', parte='izq'); t.mano(HUESO, .495, .775, .335, -1, .95, tela=CUERO, parte='izq', tine=0)


def eusebio(t):
    n, n2, r, v = '#2c3a66', '#4a5c9a', '#e0302f', '#6fa838'; IZ = [(.33, .98, 0, .115), (.54, .82, .02, .11), (.6, .67, .08, .095)]; p = piernas(t, .19, .125, '#4a4560'); br = brazos(t, (.37, 1.0), n, r, v, IZ)
    tr = t.masa([('c', [(0, .58, 0, .37), (0, .76, .015, .38), (0, .96, 0, .27)], .86)] + lados(lambda s: [('b', s * .3, .99, 0, .125, .105, .125)]), n, PANO, caras=520, bulto=.012); t.vacia(tr, [('c', [(0, .4, .42, .1), (0, .75, .42, .14), (0, 1.0, .36, .2)])], 620); t.masa([('c', [(0, .55, .06, .3), (0, .8, .06, .29), (0, .98, .02, .2)], .84)], HUESO, PANO, caras=200, tine=0)
    t.paño([(.375, .62), (.43, .5), (.52, .26)], n, [p], abre=.75, pliegues=6, vuelo=.05, caras=420, sem=3, rigido=4, sz=.88)
    for s in (-1, 1): t.figura([(0, 0), (s * .1, .16), (s * .2, .3), (s * .14, .36), (s * .02, .34)], .035, n2, PANO, (s * .1, .6, .32), (-.12, s * .4, 0)); t.caja(s * .25, .55, .295, .14, .045, .03, n2, PANO, (0, s * .6, 0))
    for i in range(3): t.bola(.015, .56 + i * .095, .335 - abs(i - 1) * .005, .024, ORO, METAL, sz=.6, d=1, tine=0)
    t.tubo([(.1, .66, .33, .01), (.18, .58, .335, .01), (.27, .64, .29, .01)], ORO, METAL, n=5, tine=0); bufanda(t, 1.02, .24, .082, r, (.13, .98, .27), largo=.32)
    t.cabeza([('b', 0, 1.42, -.01, .325, .265, .28), ('c', [(0, 1.33, .05, .24), (0, 1.235, .1, .15), (0, 1.185, .13, .08)])] + lados(lambda s: [('b', s * .19, 1.36, .13, .12, .085, .1), ('c', [(s * .05, 1.53, .24, .03), (s * .19, 1.56, .2, .045), (s * .29, 1.53, .1, .02)])]), 1.4, .3, caras=950)
    t.masa([('c', [(0, 1.515, .26, .04), (0, 1.475, .38, .055), (.005, 1.42, .49, .056), (.01, 1.365, .55, .034), (.01, 1.335, .56, .012)]), ('b', -.04, 1.405, .43, .034, .03, .04), ('b', .045, 1.405, .43, .034, .03, .04)], '#5f9430', PIEL, .012, 3, 240, tine=0); t.bola(.045, 1.47, .43, .014, '#8fbf45', 0, d=1, tine=0)
    for s in (-1, 1): t.masa([('c', [(s * .27, 1.41, -.02, .08), (s * .52, 1.44, -.05, .125), (s * .82, 1.47, -.11, .08), (s * 1.08, 1.53, -.18, .008)], .34)], v, PIEL, .013, 3, 260, tine=0); t.masa([('c', [(s * .34, 1.415, .02, .035), (s * .54, 1.44, -.005, .07), (s * .8, 1.468, -.075, .035), (s * .94, 1.5, -.125, .006)], .22)], '#c4a24e', PIEL, .01, 2, 110, tine=0)
    t.aro(.78, 1.375, -.09, .05, .012, ORO, METAL, n=12, tine=0); t.figura([(-.56, 1.36), (-.5, 1.33), (-.47, 1.38)], .06, v, PIEL, (0, 0, -.09), tine=0)
    t.manga(IZ, n, r, parte='izq'); t.mano(v, .63, .565, .1, -1, 1.02, parte='izq', tine=0); x = .665; t.caja(x, .27, .1, .16, .34, .5, '#8a4a2c', CUERO, bisel=.025, parte='izq', tine=0); t.caja(x, .3, .1, .175, .03, .515, '#5e2a20', CUERO, parte='izq', tine=0)
    for z in (-.05, .25): t.caja(x, .27, z, .172, .35, .045, '#5e2a20', CUERO, parte='izq', tine=0); t.caja(x + .09, .32, z, .02, .07, .06, ORO, METAL, parte='izq', tine=0)
    t.tubo([(x, .44, -.02, .02), (x, .53, .02, .024), (x, .53, .18, .024), (x, .44, .22, .02)], '#5e2a20', CUERO, n=7, parte='izq', tine=0)


def malaquias(t):
    n, h, pl, j = '#2f2747', '#dfe5f2', '#1f1730', '#4a5a78'; IZ = [(.32, 1.18, 0, .12), (.5, .96, .02, .11), (.52, .76, .1, .092)]; p = piernas(t, .15, .108, j, MEZCLILLA, .76)
    brazos(t, (.36, 1.18), n, h, '#171026', IZ, CUERO, CUERO); tr = t.masa([('c', [(0, .84, 0, .27), (0, 1.02, 0, .33), (0, 1.2, -.01, .23)], .78)] + lados(lambda s: [('b', s * .3, 1.2, -.01, .135, .1, .13), ('b', s * .15, 1.1, .13, .15, .1, .1)]), n, CUERO, caras=640, bulto=.014); t.vacia(tr, [('c', [(0, .72, .36, .1), (0, .95, .37, .15), (0, 1.2, .3, .2)])], 760)
    t.masa([('c', [(0, .8, .03, .22), (0, 1.0, .03, .26), (0, 1.18, .0, .18)], .78)], '#c8262c', PANO, caras=180); t.masa([anillo(.76, .235, .048, sz=.8)], '#120a1c', CUERO, caras=220, tine=0); hebilla(t, 0, .76, .22, .55, h)
    for i in range(9): a = .25 + i * .33; t.tubo([(math.cos(a) * .27, .77, math.sin(a) * .22, .02), (math.cos(a) * .32, .775, math.sin(a) * .262, .003)], h, METAL, n=5, tine=0)
    for s in (-1, 1):
        t.figura([(0, 0), (s * .12, .1), (s * .2, .26), (s * .1, .34), (s * .0, .3)], .03, '#453a66', CUERO, (s * .1, .93, .24), (-.12, s * .45, 0)); t.figura([(0, 0), (s * .2, -.02), (s * .3, .2), (s * .1, .22)], .035, '#453a66', CUERO, (s * .1, 1.23, .07), (.1, s * .8, 0))
        for i in range(4): x = s * (.2 + i * .07); y = 1.3 - i * .035; t.tubo([(x, y - .02, .02 - (i % 2) * .05, .028), (x + s * .015 * i, y + .1, .02 - (i % 2) * .05, .003)], h, METAL, n=6, tine=0)
    t.tubo([(.13, .8, .275, .008), (.16, 1.0, .27, .008)], h, METAL, n=4, tine=0); t.masa([('b', -.2, 1.0, .235, .06, .06, .02, (0, -.5, 0))], ORO, 0, .01, 1, 50, tine=0); t.caja(.225, .92, .2, .11, .085, .015, '#ff4f9a', 0, (0, .7, .1), tine=0); t.caja(.23, .925, .21, .07, .018, .01, TINTA, 0, (0, .7, .1), bisel=0, tine=0)
    for i in range(10): t.aro(.2 + math.sin(i * .33) * .11, .7 - math.sin(i * .35) * .19, .21 - i * .018, .026, .008, h, METAL, (0, 1.2 if i % 2 else .2, 0), 8, tine=0)
    t.figura([(-.24, -.12), (.24, -.14), (.26, .16), (-.22, .2)], .012, HUESO, PANO, (0, 1.02, -.285), (0, math.pi, 0), tine=0); t.masa([('b', 0, 1.06, -.302, .085, .08, .02), ('b', 0, .97, -.302, .05, .04, .02)], TINTA, 0, .01, 1, 90, tine=0)
    for s in (-1, 1): t.bola(s * .032, 1.065, -.322, .02, HUESO, 0, sz=.3, d=1, tine=0); t.caja(s * .15, 1.03, -.302, .04, .2, .012, '#c8262c', 0, (0, 0, s * .4), bisel=0, tine=0)
    t.cabeza([('b', 0, 1.64, .02, .205, .205, .225), ('c', [(0, 1.24, -.02, .165), (0, 1.45, -.01, .175)]), ('c', [(0, 1.645, .18, .13), (0, 1.645, .37, .095), (0, 1.58, .56, .05), (0, 1.45, .665, .008)], .8), ('c', [(0, 1.55, .16, .1), (0, 1.52, .34, .062), (0, 1.49, .48, .01)], .8)], 1.62, .42, 'lado', caras=900)
    F = []
    for i in range(5): F.append(('c', [((i - 2) * .05, 1.77, -.06, .05), ((i - 2) * .1, 1.79 - i % 2 * .05, -.28, .05), ((i - 2) * .15, 1.76 - i % 2 * .1, -.5, .004)], .4))
    for i in range(18):
        a = i * 2.4; y = 1.24 + i / 18 * .42; x, z = math.cos(a), math.sin(a)
        if z > .25 and y > 1.36: continue
        F.append(('c', [(x * .15, y, z * .15, .05), (x * .25, y - .06, z * .25, .045), (x * .3, y - .19, z * .3, .003)], .4))
    for i, f in enumerate(F): t.tubo(f[1], '#3b2c5e' if i % 3 == 0 else pl, PELO, n=5, ap=.4, tine=0)
    for s in (-1, 1): t.masa([('c', [(s * .06, 1.68, .27, .015), (s * .14, 1.755, .17, .038), (s * .24, 1.8, .0, .035), (s * .38, 1.83, -.2, .004)])], pl, PELO, .011, 2, 110, tine=0)
    for q, s, d in (('brazo', -1, (-.1, -.06, .04)), ('izq', 1, (.44, 1.0, .02))):
        for i in range(4): x, y, z = d; t.tubo([(x + s * .06, y - i * .05, z + i * .05 - .03, .045), (x + s * .12, y - .14 - i * .05, z - .05 + i * .05, .05), (x + s * .11, y - .31 - i * .03, z - .12 + i * .05, .003)], '#3b2c5e' if i % 2 else pl, PELO, n=5, ap=.35, parte=q, tine=0)
    t.manga(IZ, n, h, CUERO, METAL, parte='izq'); t.mano('#171026', .53, .63, .14, -1, 1.05, 'abierta', (3.1, 0, 0), CUERO, 1, parte='izq', tine=0)


def nadie(t):
    c, d = '#d98a6a', '#c8644a'; p = piernas(t, .17, .11, '#3b5f9a', y=.9); L = lambda s: [(s * .34, 1.4, 0, .13), (s * .72, 1.18, .2, .125), (s * 1.02, 1.2, .48, .11)]; br = [fantasma(t, [('c', [(*q[:3], q[3] * 1.12) for q in L(s)])]) for s in (-1, 1)]; tr = t.masa([('c', [(0, .8, 0, .24), (0, 1.2, 0, .26), (0, 1.44, 0, .17)], .8)] + lados(lambda s: [('b', s * .3, 1.42, 0, .12, .1, .12)]), '#3a2250', PANO, caras=300)
    t.paño([(.2, 1.0), (.36, .7), (.5, .3)], '#3a2250', [p], pliegues=8, vuelo=.08, caras=500, sem=2, rigido=1); t.paño([(.2, 1.5), (.4, 1.3), (.66, .7), (.82, .06)], '#5a1f5c', [tr, p] + br, abre=1.7, pliegues=9, vuelo=.1, rasga=.18, caras=1000, sem=5, rigido=.8, sz=.9)
    ch = t.paño([(.13, 1.66), (.4, 1.62), (.72, 1.55), (.88, 1.5)], [c, c, c, d, c, '#a84a3a', c, d], [tr] + br, n=48, filas=17, pliegues=9, vuelo=.07, rasga=.05, sem=8, rigido=.5); flecos(t, ch, ['#8a2540', d], 24, .1, .015)
    bufanda(t, 1.56, .19, .075, '#d8322f', (.1, 1.52, .22), largo=.34); t.cabeza([('b', 0, 1.8, 0, .25, .26, .24)], 1.8, .25, caras=300)
    for s in (-1, 1): t.manga(L(s), c, '#8a2540', parte='izq')
    t.mano('#140a22', 1.1, 1.25, .58, -1, 1, 'abierta', (0, 0, -.35), CUERO, parte='izq', tine=0); t.mano('#140a22', -1.1, 1.27, .57, 1, 1, 'puno', (-1.2, 0, 0), CUERO, parte='izq', tine=0)
    for s in (-1, 1): t.caja(-1.13 + s * .155, 1.475, .66, .31, .05, .42, HUESO, 0, (.35, 0, s * .22), parte='izq', tine=0); [t.caja(-1.13 + s * .155, 1.506 + .03 * (2 - i), .54 + i * .075, .2, .006, .018, '#8a8398', 0, (.35, 0, s * .22), bisel=0, parte='izq', tine=0) for i in range(5)]
    t.caja(-1.13, 1.43, .67, .68, .04, .46, '#8a2540', CUERO, (.35, 0, 0), parte='izq', tine=0)


TODOS = dict(chepito=chepito, casimira=casimira, remedios=remedios, dolores=dolores, huesos=huesos, eusebio=eusebio, malaquias=malaquias, nadie=nadie)
def uno(id): t = Taller(id); TODOS[id](t); return id, t.exporta()
if __name__ == '__main__':  # en fila: la tela de Blender ya usa todos los núcleos
    import time; r = {}
    for id in sys.argv[2:] or TODOS: s = time.time(); r[id] = uno(id)[1]; print(id, round(time.time() - s, 1), 's', flush=True)
    escribe(sys.argv[1], r)
