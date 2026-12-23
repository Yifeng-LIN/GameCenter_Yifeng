import sys,numpy as np
from PIL import Image,ImageFilter
from scipy import ndimage as nd
S=(sys.argv[1].rstrip('/') if len(sys.argv)>1 else '.')+'/'
for n in ('france','region','paris'):
    p=np.asarray(Image.open(S+n+'_plan.png')).astype(int); r,g,b=p[...,0],p[...,1],p[...,2]; mx,mn=p.max(2),p.min(2)
    route=(r>215)&(r-b>75)&(g>110)&(g<225); eau=(b-r>28)&(b>170)
    if n=='france':
        s=np.asarray(Image.open(S+n+'_sat.png'))/255.; s=s**.62; q=s.mean(2,keepdims=True); s=np.clip(q+(s-q)*1.15,0,1); a=nd.gaussian_filter(route.astype(float),.6)[...,None]*.42; o=s*(1-a)+np.array([1,.86,.5])*a
    else:
        # noms effacés : chaque pixel sombre ou gris reprend la couleur voisine
        sale=(mx<205)|((mx-mn<14)&(mx<238))|((b-r>10)&(b-g>8)&(mx<235)&~eau); sale=nd.binary_dilation(sale,iterations=2)&~route
        i=nd.distance_transform_edt(sale,return_distances=False,return_indices=True); q=p[i[0],i[1]].astype(float); v=(q[...,1]-q[...,0]>1)&(q[...,1]-q[...,2]>8); e2=(q[...,2]-q[...,0]>28); v=nd.binary_opening(v,iterations=1)
        q=np.stack([nd.median_filter(q[...,k],5) for k in range(3)],-1); q=np.where(v[...,None],np.array([176,214,150.]),q); q=np.where(e2[...,None],np.array([112,184,232.]),q)
        a=np.clip(nd.gaussian_filter(route.astype(float),.7)*1.25,0,1)[...,None]; o=(q*(1-a)+np.array([250,176,64.])*a)/255
    im=Image.fromarray((np.clip(o,0,1)*255).astype('uint8')); im.save(S+n+'.webp',quality=80,method=6); im.save(S+n+'.png')
