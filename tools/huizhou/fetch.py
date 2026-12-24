"""Télécharge les données libres du quartier : OpenStreetMap (ODbL) et relief lointain (Terrain Tiles, domaine public).
python tools/huizhou/fetch.py /tmp/hz"""
import sys, os, time, urllib.request, urllib.parse
S = sys.argv[1]; os.makedirs(S, exist_ok=True); H = {'User-Agent': 'geo-script/1.0'}
Q = '[out:json][timeout:170];(nwr(23.030,114.414,23.076,114.456););out geom;'
f = os.path.join(S, 'zone.json')
if not os.path.exists(f):
    for k in range(6):
        try:
            b = urllib.request.urlopen(urllib.request.Request('https://overpass-api.de/api/interpreter', urllib.parse.urlencode({'data': Q}).encode(), H), timeout=200).read()
            open(f, 'wb').write(b); break
        except Exception as e: print(e); time.sleep(15 * (k + 1))
for x in range(1674, 1677):
    for y in range(887, 890):
        g = os.path.join(S, f't_{x}_{y}.png')
        if not os.path.exists(g): open(g, 'wb').write(urllib.request.urlopen(urllib.request.Request(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/11/{x}/{y}.png', headers=H), timeout=60).read())
