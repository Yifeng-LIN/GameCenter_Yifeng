"""Télécharge les données publiques du Jeu du 95 (IGN Géoplateforme, OpenStreetMap) dans un dossier de travail.
python tools/jeu95/fetch.py /tmp/w     puis     python -I tools/jeu95/prep.py /tmp/w game/jeu95/data"""
import concurrent.futures as cf, os, sys, urllib.request
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True); X0, Y0, X1, Y1 = 644600, 6877900, 648100, 6880000; J = []
WMS = 'https://data.geopf.fr/wms-r/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&STYLES=&CRS=EPSG:2154'
WFS = 'https://data.geopf.fr/wfs/ows?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature&OUTPUTFORMAT=application/json&SRSNAME=EPSG:2154&COUNT=5000&SORTBY=cleabs&BBOX=644550,6877850,648150,6880050,EPSG:2154'
for x in range(X0, X1, 500):
    for y in range(Y0, Y1, 700):
        b = f'BBOX={x},{y},{x + 500},{y + 700}&WIDTH=1000&HEIGHT=1400'
        J.append((f'{WMS}&LAYERS=HR.ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image/jpeg&{b}', f'or_{x}_{y}.jpg'))
        for k in ('MNS', 'MNT'): J.append((f'{WMS}&LAYERS=IGNF_LIDAR-HD_{k}_ELEVATION.ELEVATIONGRIDCOVERAGE.LAMB93&FORMAT=image/geotiff&{b}', f'{k.lower()}_{x}_{y}.tif'))
for t, n in [('troncon_de_route', 1), ('zone_de_vegetation', 1), ('terrain_de_sport', 1), ('surface_hydrographique', 1), ('troncon_de_voie_ferree', 1), ('batiment', 3)]:
    J += [(f'{WFS}&TYPENAMES=BDTOPO_V3:{t}&STARTINDEX={i * 5000}', f'bd_{t}_{i * 5000}.json') for i in range(n)]
for x in ('2.2430', '2.2550', '2.2670', '2.2790'):
    for y in ('48.9970', '49.0040', '49.0110'): J.append((f'https://api.openstreetmap.org/api/0.6/map?bbox={x},{y},{float(x) + .0121:.4f},{float(y) + .0071:.4f}', f'osm_{x}_{y}.xml'))
def prend(j):
    u, f = j[0], os.path.join(OUT, j[1])
    if os.path.exists(f) and os.path.getsize(f) > 200: return 'ok'
    for _ in range(3):
        try:
            d = urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0 (generic client)'}), timeout=60).read()
            if len(d) > 200: open(f, 'wb').write(d); return 'ok'
        except OSError as e: err = str(e)
    return f'{j[1]} : {err}'
with cf.ThreadPoolExecutor(5) as ex: R = list(ex.map(prend, J))
print(R.count('ok'), '/', len(J), [r for r in R if r != 'ok'])
