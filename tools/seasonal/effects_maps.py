#!/usr/bin/env python3
"""Offline packed reflection/bright-pass maps. R=reflectivity, G=tight bloom, B=wide bloom."""
import argparse, hashlib, json
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
KINDS={'star','glass','liquid','ribbon'}
CHANNELS={'R':'estimated specular response (alpha weighted)','G':'tight blurred highlight mask','B':'wide blurred highlight mask'}

def generate(color, size):
    # Resize premultiplied RGBA using Pillow, then decode sRGB before bright-pass.
    arr=np.asarray(color.convert('RGBA').resize(tuple(size),Image.Resampling.LANCZOS),dtype=np.float32)/255
    rgb=arr[...,:3]; alpha=arr[...,3]
    linear=np.where(rgb<=.04045,rgb/12.92,((rgb+.055)/1.055)**2.4)
    lum=linear@np.array([.2126,.7152,.0722],dtype=np.float32)
    peak=linear.max(axis=-1)
    clip=lambda x:np.clip(x,0,1)
    # Preserve bright saturated gold while rejecting ordinary red and dark surfaces.
    energy=.72*lum+.28*peak
    bright=clip((energy-.43)/.42)**1.5*alpha
    sig=max(size)/512
    tight=gaussian_filter(bright,max(.8,2.1*sig),mode='constant')
    wide=gaussian_filter(bright,max(1.6,6.5*sig),mode='constant')
    # Fall off to zero on texture edges, including where a glow meets the padding.
    y,x=np.indices(alpha.shape); edge=np.minimum(np.minimum(x,alpha.shape[1]-1-x),np.minimum(y,alpha.shape[0]-1-y))
    edge=clip(edge/max(1,4*sig))
    refl=clip(.12+.68*energy+.20*clip(np.abs(energy-gaussian_filter(energy,2*sig))*4))*alpha
    return Image.fromarray(np.rint(clip(np.stack([refl,tight*edge,wide*edge],-1))*255).astype(np.uint8),'RGB')

def update(root):
    path=root/'manifest.json'; m=json.loads(path.read_text()); m['effectsChannels']=CHANNELS
    for a in m['assets']:
        if a['kind'] not in KINDS: continue
        f=a['files']; p=root/a['id']/'effects.png'
        with Image.open(root/f['color']['url']) as im: generate(im,a['mapSize']).save(p,optimize=True)
        raw=p.read_bytes(); f['effects']={'url':f"{a['id']}/effects.png",'bytes':len(raw),'sha256':hashlib.sha256(raw).hexdigest()}
        print(a['id'],len(raw),'bytes')
    temp=path.with_suffix('.tmp');temp.write_text(json.dumps(m,indent=2)+'\n');temp.replace(path)
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--root',type=Path,default=Path(__file__).resolve().parents[2]/'assets/seasonal/christmas');update(p.parse_args().root)
