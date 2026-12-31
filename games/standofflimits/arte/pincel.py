"""Pinceles para ilustrar pieles: manchas de gouache con el borde seco y trazos de tinta de grosor variable. Coordenadas: x hacia la derecha de quien mira, y hacia arriba.
El alfa de la hoja guarda la luz propia (ojos encendidos), no la transparencia."""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter


def ruido(w, h, c, sem):
    r = np.random.default_rng(sem); g = r.random((h // c + 3, w // c + 3)).astype('f4')
    return np.asarray(Image.fromarray(g).resize(((w // c + 3) * c, (h // c + 3) * c), Image.BICUBIC))[c // 2:h + c // 2, c // 2:w + c // 2]


def curva(p, cerrada=False, n=14):
    """Catmull-Rom por los puntos (cualquier cantidad de columnas). Un punto repetido hace esquina."""
    p = np.array(p, 'f8'); m = len(p); out = []
    for i in range(m if cerrada else m - 1):
        q = [p[(i + k) % m] if cerrada else p[min(max(i + k, 0), m - 1)] for k in (-1, 0, 1, 2)]
        if np.allclose(q[1], q[2]): continue
        if np.allclose(q[0], q[1]): q[0] = q[1] - (q[2] - q[1]) * .3
        if np.allclose(q[2], q[3]): q[3] = q[2] + (q[2] - q[1]) * .3
        for t in np.linspace(0, 1, n, endpoint=False): out.append(.5 * (2 * q[1] + (q[2] - q[0]) * t + (2 * q[0] - 5 * q[1] + 4 * q[2] - q[3]) * t * t + (3 * q[1] - q[0] - 3 * q[2] + q[3]) * t ** 3))
    if not cerrada: out.append(p[-1])
    return np.array(out)


def rgb(c): return np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)], 'f4')


class Hoja:
    def __init__(self, w, h, k, cx=0, cy=0, base='#ffffff', sem=1):
        self.w, self.h, self.k, self.cx, self.cy, self.sem = w, h, k, cx, cy, sem; self.c = np.ones((h, w, 3), 'f4') * rgb(base); self.luz = np.zeros((h, w), 'f4')
        a, b = ruido(w, h, 26, sem), ruido(w, h, 9, sem + 1); self.dx, self.dy = (a - .5) + (b - .5) * .55, (ruido(w, h, 26, sem + 2) - .5) + (ruido(w, h, 9, sem + 3) - .5) * .55
        # cerdas: ruido estirado en diagonal, como brocha seca
        r = np.random.default_rng(sem + 9); n = Image.fromarray((r.random((h * 2, w * 2)) * 255).astype('u1')).filter(ImageFilter.GaussianBlur(1.1)); n = n.resize((w * 2, h * 2 // 14)).resize((w * 2, h * 2), Image.BICUBIC).transpose(Image.ROTATE_90).resize((w * 2, h * 2)).rotate(38, Image.BICUBIC).crop((w // 2, h // 2, w // 2 + w, h // 2 + h)); q = np.asarray(n, 'f4'); self.cerda = np.clip((q - q.mean()) / (q.std() * 4) + .5, 0, 1)

    def px(self, p): p = np.array(p, 'f8'); return np.stack([(p[:, 0] - self.cx) * self.k + self.w / 2, self.h / 2 - (p[:, 1] - self.cy) * self.k], 1)

    def _mascara(self, poligonos, tiembla):
        im = Image.new('L', (self.w * 2, self.h * 2)); d = ImageDraw.Draw(im)
        for q in poligonos: d.polygon([(float(x) * 2, float(y) * 2) for x, y in q], fill=255)
        m = np.asarray(im.resize((self.w, self.h), Image.BOX), 'f4') / 255
        if tiembla: # el pulso: se corre el borde con ruido
            yy, xx = np.mgrid[0:self.h, 0:self.w]; m = m[np.clip((yy + self.dy * tiembla * self.k).astype(int), 0, self.h - 1), np.clip((xx + self.dx * tiembla * self.k).astype(int), 0, self.w - 1)]
        return m

    def _pon(self, m, color, a, seco, modo, luz):
        if seco:  # donde la brocha se quedó sin pintura: cerca del borde
            b = np.asarray(Image.fromarray((m * 255).astype('u1')).filter(ImageFilter.GaussianBlur(self.k * .05)), 'f4') / 255; m = m * np.clip((b * (1 + seco) - seco * (1 - self.cerda) * 1.25 + .12) * 3.2, 0, 1)
        m = m * a; c = rgb(color); d = c if modo == 'normal' else self.c * c / 255 if modo == 'por' else 255 - (255 - self.c) * (255 - c) / 255; self.c = self.c * (1 - m[..., None]) + d * m[..., None]; self.luz = self.luz * (1 - m) + (m if luz else 0)

    def mancha(self, p, color, a=1, tiembla=.02, seco=0, modo='normal', luz=False, recta=False): q = np.array(p, 'f8') if recta else curva(p, True); self._pon(self._mascara([self.px(q)], tiembla), color, a, seco, modo, luz); return self

    def trazo(self, p, color, a=1, tiembla=.012, seco=0, modo='normal', luz=False):
        """p: [x, y, grosor]"""
        q = curva(p); xy = self.px(q[:, :2]); r = np.maximum(q[:, 2], 0) * self.k / 2; t = np.gradient(xy, axis=0); t /= np.linalg.norm(t, axis=1)[:, None] + 1e-9; n = np.stack([-t[:, 1], t[:, 0]], 1); L, R = xy + n * r[:, None], xy - n * r[:, None]
        polis = [np.array([L[i], L[i + 1], R[i + 1], R[i]]) for i in range(len(q) - 1)] + [np.array([[x + s * np.cos(u), y + s * np.sin(u)] for u in np.linspace(0, 6.283, 9)]) for (x, y), s in zip(xy[1:-1], r[1:-1]) if s > .6]
        self._pon(self._mascara(polis, tiembla), color, a, seco, modo, luz); return self

    def peina(self, zona, dir, color, n, largo, ancho, a=.8, sem=0, curva_=0):
        """Muchos trazos cortos dentro de una zona (función x, y → bool): pelo, pluma, achurado."""
        r = np.random.default_rng(self.sem * 77 + sem); pol = []; k = 0
        X, Y = self.w / 2 / self.k, self.h / 2 / self.k
        while k < n * 6 and len(pol) < n:
            k += 1; x, y = r.uniform(-X, X) + self.cx, r.uniform(-Y, Y) + self.cy
            if not zona(x, y): continue
            an = (dir(x, y) if callable(dir) else dir) + r.normal(0, .12); l = largo * r.uniform(.55, 1.3); w = ancho * r.uniform(.5, 1.3); c, s = np.cos(an), np.sin(an); b = curva_ * l * r.uniform(-1, 1)
            pol.append(self.px([[x - s * w / 2, y + c * w / 2], [x + c * l * .5 - s * (w * .5 + b), y + s * l * .5 + c * (w * .5 + b)], [x + c * l, y + s * l], [x + c * l * .5 + s * (w * .5 - b), y + s * l * .5 - c * (w * .5 - b)], [x + s * w / 2, y - c * w / 2]]))
        self._pon(self._mascara(pol, .006), color, a, 0, 'normal', False); return self

    def gouache(self, f=.1):
        """Última mano: brochazos anchos, cerdas y grano, para que nada quede liso."""
        g = ruido(self.w, self.h, 60, self.sem + 20) - .5; self.c = self.c * (1 + (g * .9 + (self.cerda - .5) * .8) * f * 2 + (np.random.default_rng(3).random((self.h, self.w)) - .5) * f * .5)[..., None]; return self

    def imagen(self, w=None):  # (color, luz)
        t = (w or self.w, round(self.h * (w or self.w) / self.w)); c = Image.fromarray(np.clip(self.c, 0, 255).astype('u1')).resize(t, Image.LANCZOS); l = Image.fromarray(np.clip(self.luz * 255, 0, 255).astype('u1')).resize(t, Image.LANCZOS); return c, l  # por separado: juntos, el alfa se come el color
