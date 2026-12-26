"""Mide la luz y el color de unas imágenes: python3 fabrica/herramientas/mide.py mia.png referencia1.jpg …
Objetivo de la fábrica: media 14-25, p50 10-20, p95 35-60, y dos familias de color vecinas con ≥ 60 % del color."""
import sys, colorsys
from PIL import Image
for f in sys.argv[1:]:
    b = Image.open(f).convert('RGB').resize((160, 120)).tobytes(); px = [b[i:i + 3] for i in range(0, len(b), 3)]
    L = sorted((.3 * r + .59 * g + .11 * z) / 2.55 for r, g, z in px); H = [0] * 12
    for r, g, z in px: h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, z / 255); H[int(h * 12) % 12] += s * v
    k = max(range(12), key=lambda i: H[i] + H[(i + 1) % 12]); print(f"{f[-40:]:40} media {sum(L) / len(L):3.0f}  p50 {L[len(L) // 2]:3.0f}  p95 {L[int(len(L) * .95)]:3.0f}  tonos {k * 30}-{k * 30 + 60}°: {100 * (H[k] + H[(k + 1) % 12]) / (sum(H) or 1):.0f} %")
