import sys,json,os,urllib.request,urllib.parse,time,concurrent.futures as cf,numpy as np
U='https://data.geopf.fr/'
def get(u,f):
    if os.path.exists(f) and os.path.getsize(f)>200: return open(f,'rb').read()
    for k in range(6):
        try:
            b=urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'geo-script'}),timeout=90).read()
            if b[:5]==b'<?xml' or b'ServiceException' in b[:300]: raise Exception(b[:200])
            open(f,'wb').write(b); return b
        except Exception as e: err=e; time.sleep(2+k*2)
    print('ECHEC',f,err); return None
def wms(l,b,w,h,fmt,f,serv='wms-r'): return get(U+serv+'?'+urllib.parse.urlencode(dict(SERVICE='WMS',VERSION='1.3.0',REQUEST='GetMap',LAYERS=l,STYLES='',CRS='EPSG:2154',BBOX=','.join(map(str,b)),WIDTH=w,HEIGHT=h,FORMAT=fmt)),f)
# axe public du vol (Lambert 93), du bord sud de la ville au campus
AXE=np.array([[646400,6878000],[646150,6876700],[645700,6875000],[645250,6873300],[644800,6871500],[644350,6869600],[643990,6868000],[643895,6867175]],float)
def axe(y): return float(np.interp(-y,-AXE[:,1],AXE[:,0]))
X0,X1,Y0,Y1=641700,648500,6866000,6878000
J=[]
for i in range(4):
    for j in range(6): b=(X0+i*1700,Y0+j*2000,X0+(i+1)*1700,Y0+(j+1)*2000); J.append((wms,'ORTHOIMAGERY.ORTHOPHOTOS',b,680,800,'image/jpeg',f'g_{i}_{j}.jpg')); 
for i in range(2):
    for j in range(3): b=(X0+i*3400,Y0+j*4000,X0+(i+1)*3400,Y0+(j+1)*4000); J.append((wms,'ELEVATION.ELEVATIONGRIDCOVERAGE.HIGHRES',b,170,200,'image/x-bil;bits=32',f'h_{i}_{j}.bil'))
for k in range(12):
    y1=6877920-k*920; c=round(axe(y1-460)); b=(c-460,y1-920,c+460,y1); J.append((wms,'ORTHOIMAGERY.ORTHOPHOTOS',b,1024,1024,'image/jpeg',f'f_{k}.jpg')); 
    J.append((wms,'ELEVATION.ELEVATIONGRIDCOVERAGE.HIGHRES',b,368,368,'image/x-bil;bits=32',f'mnt_{k}.bil')); J.append((wms,'ELEVATION.ELEVATIONGRIDCOVERAGE.HIGHRES.MNS',b,368,368,'image/x-bil;bits=32',f'mns_{k}.bil'))
    for p in range(4): J.append((get,U+'wfs?'+urllib.parse.urlencode(dict(SERVICE='WFS',VERSION='2.0.0',REQUEST='GetFeature',TYPENAMES='BDTOPO_V3:batiment',SRSNAME='EPSG:2154',BBOX=f'{c-420},{y1-920},{c+420},{y1},EPSG:2154',COUNT=1000,STARTINDEX=p*1000,OUTPUTFORMAT='application/json',PROPERTYNAME='hauteur,geometrie')),f'b_{k}_{p}.json'))
J.append((get,U+'wfs?'+urllib.parse.urlencode(dict(SERVICE='WFS',VERSION='2.0.0',REQUEST='GetFeature',TYPENAMES='BDTOPO_V3:batiment',SRSNAME='EPSG:2154',CQL_FILTER='hauteur>45 AND BBOX(geometrie,642000,6864300,646200,6867000)',COUNT=400,OUTPUTFORMAT='application/json')),'def.json'))
if __name__=='__main__':
    os.makedirs(sys.argv[1],exist_ok=True); os.chdir(sys.argv[1])
    with cf.ThreadPoolExecutor(10) as ex: list(ex.map(lambda j:j[0](*j[1:]),J))
    print(len(J),'fait')
