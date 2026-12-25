import subprocess,numpy as np,sys
from concurrent.futures import ThreadPoolExecutor
def get(layer,b,w,h,fn,fmt='image/x-bil;bits=32'):
    import urllib.parse
    q=dict(SERVICE='WMS',VERSION='1.3.0',REQUEST='GetMap',LAYERS=layer,STYLES='',CRS='EPSG:4326',BBOX=f'{b[1]},{b[0]},{b[3]},{b[2]}',WIDTH=w,HEIGHT=h,FORMAT=fmt)
    subprocess.run(['curl','-s','--retry','6','--retry-all-errors','--retry-delay','1','-m','100','-o',fn,'https://data.geopf.fr/wms-r?'+urllib.parse.urlencode(q)])
W0,S0,E0,N0=6.6335,46.0085,6.7065,46.0595
jobs=[]
# relief fin 5640x5671 m, 2 m
for i in range(2):
  for j in range(2):
    b=(W0+(E0-W0)*i/2,N0-(N0-S0)*(j+1)/2,W0+(E0-W0)*(i+1)/2,N0-(N0-S0)*j/2)
    jobs.append(('ELEVATION.ELEVATIONGRIDCOVERAGE.HIGHRES',b,1410,1418,f'/tmp/osm/mnt{i}{j}.bil'))
    jobs.append(('IGNF_LIDAR-HD_MNH_ELEVATION.ELEVATIONGRIDCOVERAGE.WGS84G',b,1410,1418,f'/tmp/osm/mnh{i}{j}.bil'))
    jobs.append(('HR.ORTHOIMAGERY.ORTHOPHOTOS',b,2048,2048,f'/tmp/osm/ortho{i}{j}.jpg','image/jpeg'))
# lointain : du Léman au mont Blanc
jobs.append(('ELEVATION.ELEVATIONGRIDCOVERAGE',(6.25,45.72,7.10,46.32),1300,1330,'/tmp/osm/loin.bil'))
with ThreadPoolExecutor(5) as ex: list(ex.map(lambda a:get(*a),jobs))
import os
for j in jobs: print(j[4],os.path.getsize(j[4]))
