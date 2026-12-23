import sys,urllib.request,urllib.parse,json,concurrent.futures as cf,os
from PIL import Image
import io
S=(sys.argv[1].rstrip('/') if len(sys.argv)>1 else '.')+'/'
Z={'france':(-620000,5050000,1120000,6660000),'region':(70000,6080000,430000,6390000),'paris':(212000,6220000,292000,6298000)}
def t(l,b,w,h):
    u='https://data.geopf.fr/wms-r?'+urllib.parse.urlencode(dict(SERVICE='WMS',VERSION='1.3.0',REQUEST='GetMap',LAYERS=l,STYLES='',CRS='EPSG:3857',BBOX=','.join(map(str,b)),WIDTH=w,HEIGHT=h,FORMAT='image/jpeg'))
    for k in range(5):
        try: return Image.open(io.BytesIO(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'geo-script'}),timeout=60).read())).convert('RGB')
        except Exception as e: err=e
    raise err
def one(n):
    x0,y0,x1,y1=Z[n]; W=2048; H=round(W*(y1-y0)/(x1-x0)); r={}
    for k,l in (('sat','ORTHOIMAGERY.ORTHOPHOTOS'),('plan','GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2')): r[k]=t(l,(x0,y0,x1,y1),W,H); r[k].save(f'{S}{n}_{k}.png')
    return n,W,H
if __name__=='__main__':
    with cf.ThreadPoolExecutor(3) as e: print(list(e.map(one,Z)))
