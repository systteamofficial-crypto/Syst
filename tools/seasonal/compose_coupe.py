"""Register the existing splash to the photographed coupe, with a hand-traced bowl mask.
Coordinates are normalized to the original image; originals are never overwritten.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
import numpy as np
root=Path(__file__).resolve().parents[2]/'assets/seasonal/christmas'
glass=Image.open(root/'christmas-crystal-coupe/color.webp').convert('RGBA')
liquid=Image.open(root/'christmas-golden-liquid/color.webp').convert('RGBA')
w,h=glass.size; pad=round(h*.10); size=(w,h+pad)
# Coordinates derived from the actual 400px-high glass reference, not alpha bounds.
k=h/400; sx=.65*k*400/liquid.width; sy=sx
# Splash baseline starts at (35,148) in the 400px-wide source reference.
ox=round(76*k-35/400*liquid.width*sx); oy=round(pad+54*k-148/400*liquid.width*sy)
layer=Image.new('RGBA',size); layer.alpha_composite(liquid.resize((round(liquid.width*sx),round(liquid.height*sy)),Image.Resampling.LANCZOS),(ox,oy))
# Inner rim and bowl contour (pixel coordinates on 400px glass reference).
poly=[(87,32),(114,34),(150,43),(190,55),(230,68),(266,81),(293,92),(287,111),(278,132),(264,147),(242,155),(213,157),(182,151),(154,143),(127,133),(103,120),(86,103),(79,86),(80,62)]
mask=Image.new('L',size); d=ImageDraw.Draw(mask);d.polygon([(round(x*k),round(y*k+pad)) for x,y in poly],fill=255);mask=mask.filter(ImageFilter.GaussianBlur(k*.7))
a=np.asarray(layer).copy(); yy,xx=np.indices((size[1],size[0])); rim=pad+k*(25+.315*(xx/k-87)); above=np.clip((rim-yy)/(k*2)+.5,0,1)
coverage=np.maximum(above,np.asarray(mask)/255.); a[:,:,3]=(a[:,:,3]*coverage*.88).astype('uint8')
# Recover front crystal ribs only where the liquid is present, leaving the splash untouched.
g=np.zeros_like(a);g[pad:pad+h]=np.asarray(glass); rgb=g[:,:,:3].astype(float)/255; brightness=rgb.max(axis=2); neutral=rgb.min(axis=2); rib=np.clip((brightness-.57)*1.8,0,.7)*np.clip((neutral-.15)*1.7,0,1)*(g[:,:,3]/255)*(1-above)*(np.asarray(mask)/255)
a[:,:,:3]=(a[:,:,:3]*(1-rib[:,:,None])+g[:,:,:3]*rib[:,:,None]).astype('uint8')
layer=Image.fromarray(a); out=root/'christmas-golden-liquid';layer.save(out/'registered.webp',quality=92,method=2)
back=Image.new('RGBA',size);back.alpha_composite(glass,(0,pad));back.alpha_composite(layer);back.save(out/'coupe-composite.webp',quality=92,method=2)
print('Registered:',size,'padding',pad)
# Register packed maps in the same coordinate system as the color layer.
for name in ('surface','effects'):
 source=Image.open(out/(name+'.png')).convert('RGB'); dest=Image.new('RGB',size,(0,128,128) if name=='surface' else (0,0,0));dest.paste(source.resize((round(liquid.width*sx),round(liquid.height*sy)),Image.Resampling.BILINEAR),(ox,oy));dest.save(out/('registered-'+name+'.png'),compress_level=3)
