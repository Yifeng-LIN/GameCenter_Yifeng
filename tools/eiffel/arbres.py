# PNG de arbres.cjs -> game/eiffel/arbres.webp : la couleur déborde sous la transparence pour éviter les bords sombres.
import sys
import numpy as np
from PIL import Image, ImageFilter
im = Image.open(sys.argv[1]).convert('RGBA'); a = np.asarray(im).astype(float)
al = a[..., 3:] / 255; pre = Image.fromarray(np.clip(a[..., :3] * al, 0, 255).astype('uint8')); out = a[..., :3].copy(); done = al[..., 0] > .5
for r in (2, 5, 14, 40):
    b = np.asarray(pre.filter(ImageFilter.GaussianBlur(r))).astype(float); w = np.asarray(Image.fromarray((al[..., 0] * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(r))).astype(float) / 255
    m = (~done) & (w > .02); out[m] = b[m] / w[m][:, None]; done |= m
out[~done] = [70, 90, 40]
Image.fromarray(np.dstack([np.clip(out, 0, 255), a[..., 3]]).astype('uint8')).save(sys.argv[2], quality=78, exact=True, method=6)
