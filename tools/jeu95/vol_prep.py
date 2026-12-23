import sys
from vol_dl import *
from PIL import Image
from shapely.geometry import shape,Polygon,box
from shapely import STRtree,points
from scipy import ndimage as nd
OUT=os.path.abspath(sys.argv[2])+'/'; os.makedirs(OUT,exist_ok=True); os.chdir(sys.argv[1])
gx=lambda e:(e-646340)*1.6; gz=lambda n:(6878960-n)*1.6; gy=lambda a:a*1.6-64
# image large
im=Image.new('RGB',(2720,4800))
for i in range(4):
    for j in range(6): im.paste(Image.open(f'g_{i}_{j}.jpg'),(i*680,(5-j)*800))
im.resize((1360,2400),Image.LANCZOS).save(OUT+'large.webp',quality=52,method=6)
H=np.zeros((600,340),np.float32)
for i in range(2):
    for j in range(3): H[(2-j)*200:(3-j)*200,i*170:(i+1)*170]=np.fromfile(f'h_{i}_{j}.bil','<f4').reshape(200,170)
H=np.where(H<-50,25,H); L=nd.zoom(H,.5,order=1)
print('alt',H.min(),H.max(),L.shape)
R=dict(large=[gx(X0),gz(Y1),gx(X1),gz(Y0)],h=dict(n=L.shape[1],m=L.shape[0],a=np.round(gy(L)*10).astype(int).ravel().tolist()),t=[],arb=[])
seen=set(); B=[]; G=[]; rng=np.random.default_rng(3)
for k in range(12):
    y1=6877920-k*920; c=round(axe(y1-460)); x0,y0,x1=c-460,y1-920,c+460
    f=Image.open(f'f_{k}.jpg').convert('RGB'); f.save(OUT+f'f{k}.webp',quality=50,method=6)
    T=np.fromfile(f'mnt_{k}.bil','<f4').reshape(368,368); T=np.where(T<-50,25,T); S=np.fromfile(f'mns_{k}.bil','<f4').reshape(368,368); S=np.where(S<-50,T,S)
    n=47; q=nd.zoom(nd.gaussian_filter(T,3),(n/368,n/368),order=1)
    R['t'].append(dict(b=[round(v,1) for v in (gx(x0),gz(y1),gx(x1),gz(y0))],n=n,h=np.round(gy(q)*10).astype(int).ravel().tolist()))
    loc=[]
    for p in range(4):
        try: d=json.load(open(f'b_{k}_{p}.json'))
        except Exception: continue
        for a in d['features']:
            h=a['properties'].get('hauteur') or 4; g=shape(a['geometry']); g=max(g.geoms,key=lambda u:u.area) if g.geom_type=='MultiPolygon' else g
            ce=g.centroid; loc.append(g)
            if a['id'] in seen or abs(ce.x-axe(ce.y))>400 or g.area<28 or h<2.6: continue
            seen.add(a['id']); P=Polygon(g.exterior).simplify(.9); 
            if P.is_empty or P.geom_type!='Polygon': continue
            co=np.array(P.exterior.coords)[:-1,:2]; 
            if len(co)<3: continue
            i,j=int((y1-ce.y)/2.5),int((ce.x-x0)/2.5); z=float(T[min(367,max(0,i)),min(367,max(0,j))]); v=np.round(np.c_[gx(co[:,0]),gz(co[:,1])]*10).astype(int); v=np.vstack([v[:1],np.diff(v,axis=0)])
            B.append([round(gy(z)*10),round(h*16),*v.ravel().tolist()])
    M=S-T; st=STRtree(loc); rgb=nd.zoom(np.asarray(f.resize((368,368))).astype(np.float32),(1,1,1)); vert=rgb[...,1]-np.maximum(rgb[...,0],rgb[...,2])*.94
    mx=(M==nd.maximum_filter(M,5))&(M>4.5)&(M<32)&(vert>2); ii,jj=np.nonzero(mx); xs=x0+(jj+.5)*2.5; ys=y1-(ii+.5)*2.5
    bad=np.zeros(len(xs),bool); bad[np.unique(st.query(points(xs,ys),predicate='within')[0])]=True
    for i,j,x,y,b in zip(ii,jj,xs,ys,bad):
        if b or abs(x-axe(y))>330: continue
        G.append([round(gx(x)*10),round(gz(y)*10),round(gy(T[i,j])*10),round(M[i,j]*16)])
D=json.load(open('def.json'))['features']; nb=len(B)
for a in D:
    h=a['properties']['hauteur']; g=shape(a['geometry']); g=max(g.geoms,key=lambda u:u.area) if g.geom_type=='MultiPolygon' else g; P=Polygon(g.exterior).simplify(1.5); co=np.array(P.exterior.coords)[:-1,:2]
    if a['id'] in seen or len(co)<3 or g.area<200: continue
    i,j=int((Y1-g.centroid.y)/20),int((g.centroid.x-X0)/20); z=float(H[min(599,max(0,i)),min(339,max(0,j))]); v=np.round(np.c_[gx(co[:,0]),gz(co[:,1])]*10).astype(int); v=np.vstack([v[:1],np.diff(v,axis=0)]); B.append([round(gy(z)*10),round(h*16),*v.ravel().tolist()])
if len(G)>9000: G=[G[i] for i in sorted(rng.choice(len(G),9000,False))]
R['bat']=B; R['tours']=len(B)-nb; R['arb']=[v for g in G for v in g]; AX=[[round(gx(e),1),round(gz(n),1)] for e,n in AXE]; R['axe']=AX
open(OUT+'vol.json','w').write(json.dumps(R,separators=(',',':')))
print(nb,len(B),len(G),sum(len(b)//2-1 for b in B),AX)
