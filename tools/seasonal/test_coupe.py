from pathlib import Path
from PIL import Image
import numpy as np
root=Path(__file__).resolve().parents[2]/'assets/seasonal/christmas'
p=root/'christmas-golden-liquid'
a=np.array(Image.open(p/'registered.webp').convert('RGBA')); c=np.array(Image.open(p/'coupe-composite.webp').convert('RGBA')); h,w=a.shape[:2]
assert (w,h)==(1237,1690) and c.shape==a.shape
assert a[:,:,3].max()>150
# No volume below the bowl: the stem and foot must remain untouched.
assert a[154+int(1536*.43):,:,3].max()==0
# Nonzero splash above the top of the glass, and transparency inside the volume.
assert np.count_nonzero(a[:154,:,3]>15)>100
assert np.count_nonzero((a[:,:,3]>20)&(a[:,:,3]<240))>1000
for name in ('surface','effects'):
 assert Image.open(p/('registered-'+name+'.png')).size==(w,h)
print('PASS: registered texture dimensions, transparent splash, no volume below bowl, aligned packed maps')
