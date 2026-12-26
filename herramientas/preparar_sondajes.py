"""Prepara los sondajes que muestra la portada.

Une collares, desviación y leyes, descarta los sondajes sin leyes y compone
las leyes a un largo fijo, ponderadas por longitud.

Datos: https://github.com/Monokhan/Compositacion-de-sondajes-mineros-en-python
Uso:   python herramientas/preparar_sondajes.py <carpeta con HEADER, SURVEY y ASSAY>
"""
import csv
import json
import math
import sys
from collections import defaultdict
from pathlib import Path
from statistics import median

LARGO = 15.0        # largo del compósito, en metros
COBERTURA = 0.5     # fracción mínima del compósito con leyes

origen = Path(sys.argv[1])
salida = Path(__file__).resolve().parent.parent / "assets/js/sondajes-datos.js"


def leer(nombre):
    with open(origen / nombre, encoding="utf-8-sig") as f:
        return list(csv.DictReader(f))


leyes = defaultdict(list)
for f in leer("ASSAY.TXT"):
    leyes[f["HOLE-ID"]].append((float(f["FROM"]), float(f["TO"]), float(f["CU"])))
desvio = {}
for f in leer("SURVEY.txt"):
    desvio.setdefault(f["HOLE-ID"], (float(f["AZIMUTH"]), float(f["DIP"])))
collares = {f["HOLE-ID"]: f for f in leer("HEADER.txt") if leyes[f["HOLE-ID"]]}

xs = [float(c["LOCATIONX"]) for c in collares.values()]
ys = [float(c["LOCATIONY"]) for c in collares.values()]
zs = [float(c["LOCATIONZ"]) for c in collares.values()]
cx, cy, cz = median(xs), median(ys), max(zs)   # la mediana ignora el sondaje aislado

sondajes, n = [], 0
for hid, c in collares.items():
    az, dip = (math.radians(v) for v in desvio[hid])
    # Vector unitario del sondaje (recto: el rumbo no cambia dentro de cada pozo).
    d = (math.cos(dip) * math.sin(az), math.cos(dip) * math.cos(az), math.sin(dip))
    fin = max(t for _, t, _ in leyes[hid])
    comp = []
    for i in range(math.ceil(fin / LARGO)):
        a, b = i * LARGO, (i + 1) * LARGO
        largo = suma = 0.0
        for f, t, cu in leyes[hid]:
            m = min(b, t) - max(a, f)
            if m > 0:
                largo += m
                suma += m * cu
        comp.append(round(suma / largo * 1000) if largo >= COBERTURA * LARGO else -1)
    n += sum(v >= 0 for v in comp)
    sondajes.append([
        round(float(c["LOCATIONX"]) - cx, 1), round(float(c["LOCATIONY"]) - cy, 1),
        round(float(c["LOCATIONZ"]) - cz, 1), *(round(v, 4) for v in d), comp])

datos = {"largo": LARGO, "sondajes": sondajes}
salida.write_text("window.SONDAJES=" + json.dumps(datos, separators=(",", ":")) + ";\n", encoding="utf-8")
print(f"{len(sondajes)} sondajes, {sum(map(len, leyes.values()))} leyes, {n} compósitos de {LARGO:g} m")
