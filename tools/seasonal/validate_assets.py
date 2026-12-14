#!/usr/bin/env python3
"""Validate published manifest, channels, UV rectangles, hashes and masks."""
import argparse, json, hashlib
from pathlib import Path
import numpy as np
from PIL import Image
ROOT=Path(__file__).resolve().parent

def validate(root):
    m=json.loads((root/'manifest.json').read_text()); assert m['schemaVersion']==1
    assert len(m['assets'])==10 and len({x['id'] for x in m['assets']})==10
    total=0; count=0
    for a in m['assets']:
        f=a['files']; assert {'color','surface','dissolve'}<=f.keys()
        assert ('optics' in f)==(a['kind'] in ('glass','liquid'))
        assert ('dof-soft' in f)==('dof-strong' in f)==(a['id']=='christmas-hero-foreground')
        if 'effectsChannels' in m: assert ('effects' in f)==(a['kind'] in ('star','glass','liquid','ribbon'))
        csize=tuple(a['colorSize']);msize=tuple(a['mapSize']);pw,ph=a['canvasSize']
        for sz in (csize,msize): assert abs(sz[0]/pw-sz[1]/ph)<=1/min(pw,ph)
        l,t,r,b=a['uvContentBounds']; assert 0<=l<r<=1 and 0<=t<b<=1
        for k,v in f.items():
            p=root/v['url']; raw=p.read_bytes(); assert len(raw)==v['bytes'];assert hashlib.sha256(raw).hexdigest()==v['sha256'];total+=len(raw);count+=1
            with Image.open(p) as im:
                im.load()
                if k=='color':assert im.mode=='RGBA' and im.size==csize
                elif k=='dissolve':assert im.mode=='L' and im.size==msize
                elif k in ('surface','optics','effects'):assert im.mode=='RGB' and im.size==msize
                elif k.startswith('dof-'):assert im.mode=='RGBA' and max(im.size)<=768
        with Image.open(root/f['color']['url']) as im:
            aalpha=np.asarray(im.getchannel('A')); assert aalpha.max()>200 and aalpha.min()==0
            assert not np.any(aalpha[[0,-1],:]) and not np.any(aalpha[:,[0,-1]])
            mask=np.asarray(im.getchannel('A').resize(msize,Image.Resampling.LANCZOS))
        with Image.open(root/f['dissolve']['url']) as im:
            d=np.asarray(im); assert d.max()>0 and np.all(d[mask==0]==0)
        with Image.open(root/f['surface']['url']) as im:
            n=np.asarray(im,dtype=np.float32)[...,1:]/255*2-1; assert np.max(np.sum(n*n,axis=-1))<1.025
            if a['kind']=='halftone':assert np.ptp(np.asarray(im)[...,0])==0
        print('OK',a['id'])
    print(f'PASS: {len(m["assets"])} assets, {count} arquivos, {total:,} bytes')
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--root',type=Path,default=ROOT.parent.parent/'assets'/'seasonal'/'christmas');validate(p.parse_args().root)
