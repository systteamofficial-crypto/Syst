#!/usr/bin/env python3
"""Offline deterministic texture preparation. Depth is relative, near=1."""
import argparse, hashlib, json, tempfile
from pathlib import Path
import numpy as np
from PIL import Image, ImageOps
from scipy.ndimage import distance_transform_edt, gaussian_filter, label
from effects_maps import generate as generate_effects, KINDS as EFFECT_KINDS, CHANNELS as EFFECT_CHANNELS
ROOT=Path(__file__).resolve().parent
SITE=ROOT.parent.parent
LZ=Image.Resampling.LANCZOS

def clip(x): return np.clip(x,0,1)
def byte(x): return np.rint(clip(x)*255).astype(np.uint8)
def sha(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def size_at(w,h,limit):
    s=min(1,limit/max(w,h)); return max(1,round(w*s)),max(1,round(h*s))
def bounds(a,t=32):
    y,x=np.where(a>=t)
    if not len(x): raise ValueError('Alpha sem conteúdo')
    return [int(x.min()),int(y.min()),int(x.max()+1),int(y.max()+1)]
def nearfill(a,m):
    if not m.any(): raise ValueError('Máscara vazia')
    ids=distance_transform_edt(~m,return_distances=False,return_indices=True)
    return a[tuple(ids)]
def gauss(x,y,cx,cy,sx,sy): return np.exp(-.5*(((x-cx)/sx)**2+((y-cy)/sy)**2))
def star_depth(x,y,base):
    center=np.array([.54,.51]); outer=np.array([[.49,.005],[.64,.33],[.99,.38],[.76,.62],[.82,.98],[.51,.80],[.17,.99],[.24,.64],[.005,.38],[.36,.33]])
    inner=np.array([[.50,.12],[.60,.37],[.91,.40],[.70,.61],[.77,.92],[.51,.73],[.25,.93],[.31,.61],[.10,.40],[.43,.37]])
    result=.12+.23*base
    def tri(p,q,r,za,zb,zc):
        nonlocal result
        den=(q[1]-r[1])*(p[0]-r[0])+(r[0]-q[0])*(p[1]-r[1])
        if abs(den)<1e-8:return
        u=((q[1]-r[1])*(x-r[0])+(r[0]-q[0])*(y-r[1]))/den
        v=((r[1]-p[1])*(x-r[0])+(p[0]-r[0])*(y-r[1]))/den
        t=1-u-v; result=np.where((u>=-1e-5)&(v>=-1e-5)&(t>=-1e-5),u*za+v*zb+t*zc,result)
    for i in range(10):
        j=(i+1)%10
        tri(center,inner[i],inner[j],.92,.42,.42)
        tri(inner[i],outer[i],outer[j],.42,.13,.13)
        tri(inner[i],outer[j],inner[j],.42,.13,.42)
    return result

def geometry(kind,a,rgb,external=None):
    h,w=a.shape; mask=a>=.13; labs,n=label(mask)
    if n:
        counts=np.bincount(labs.ravel());counts[0]=0; core=(counts>=max(4,mask.size*.000025))[labs]
        if core.any():mask=core
    l,t,r,b=bounds(byte(a)); yy,xx=np.mgrid[:h,:w].astype(np.float32)
    x=(xx-l)/max(1,r-l-1); y=(yy-t)/max(1,b-t-1)
    d=distance_transform_edt(mask); base=clip(d/max(1,float(np.percentile(d[mask],97))))
    sigma=max(1,min(h,w)*.009); lum=rgb@np.array([.2126,.7152,.0722]); broad=gaussian_filter(nearfill(lum,mask),sigma)
    if kind=='santa': z=.15+.34*base+.15*gauss(x,y,.51,.40,.29,.30)+.24*gauss(x,y,.31,.40,.10,.10)+.15*gauss(x,y,.45,.34,.20,.065)+.17*gauss(x,y,.36,.70,.22,.22)
    elif kind=='star':z=star_depth(x,y,base)
    elif kind=='glass':
        axis=.73-.53*y; radius=np.where(y<.43,.42,np.where(y>.84,.27,.055)); z=.18+.40*clip(1-((x-axis)/radius)**2)**.5+.18*base
    elif kind=='liquid':z=.12+.42*base+.19*gauss(x,y,.49,.72,.37,.20)+.14*clip((y-.2)/.6)
    elif kind=='botanical':z=.16+.52*base+.14*broad
    elif kind=='ribbon':z=.28+.32*base+.16*np.sin(x*3*np.pi-.4)+.06*np.cos(y*2*np.pi)
    elif kind=='halftone':z=np.full_like(a,.25)
    else:raise ValueError('Tipo inválido: '+kind)
    method='procedural-'+kind
    if external is not None and kind!='halftone':z=external;method='external-aligned-depth'
    z=gaussian_filter(nearfill(clip(z).astype(np.float32),mask),.65 if kind=='star' else max(.9,sigma*.42))
    if kind=='halftone':z=np.full_like(a,.25)
    dy,dx=np.gradient(z); strength={'star':.12,'santa':.085,'glass':.075,'liquid':.08,'botanical':.05,'ribbon':.075,'halftone':0}[kind]
    nx=-dx*max(w-1,1)*strength; ny=dy*max(h-1,1)*strength; inv=1/np.sqrt(1+nx*nx+ny*ny)
    surface=np.stack([byte(z),byte(nx*inv*.5+.5),byte(ny*inv*.5+.5)],-1)
    cell=max(4,round(max(h,w)/64)); gx=xx/cell+.5*(yy//cell%2); gy=yy/cell
    dots=clip(np.hypot(gx%1-.5,gy%1-.5)/.7071); dissolve=byte(clip(.08+.69*base+.21*dots)*clip(a/.25))
    optics=None
    if kind in ('glass','liquid'):
        bright=clip((lum-.20)/.72); detail=clip(np.abs(lum-broad)*2.8); thick=clip(.22+.65*base)
        trans=clip((.84 if kind=='glass' else .58)-.36*bright-.17*thick); spec=clip(.68*bright+.32*detail)
        optics=np.stack([byte(trans),byte(spec),byte(thick)],-1)
    return surface,dissolve,optics,method

def save_webp(im,path):
    im.save(path,format='WEBP',lossless=True,quality=100,method=4,exact=True)
    with Image.open(path) as test:
        # Fully transparent RGB is not visually meaningful; all visible pixels must match.
        a=np.asarray(im); b=np.asarray(test.convert('RGBA'))
        if not np.array_equal(a[...,3],b[...,3]) or not np.array_equal(a[a[...,3]>0],b[a[...,3]>0]):raise ValueError('WebP lossless mismatch: '+str(path))

def prepare(spec,source,out,map_limit,depth_dir):
    aid=spec['id']; kind=spec['kind']; src=source/spec['file']; target=out/aid;target.mkdir()
    with Image.open(src) as im:
        im=ImageOps.exif_transpose(im)
        if 'A' not in im.getbands():raise ValueError(aid+': sem alpha')
        im=im.convert('RGBA');sw,sh=im.size; a=np.asarray(im)[...,3]; bb=bounds(a)
        if not np.any(a==0):raise ValueError(aid+': sem transparência')
        pad=max(8,round(max(sw,sh)*.045)); padded=Image.new('RGBA',(sw+2*pad,sh+2*pad));padded.paste(im,(pad,pad));pw,ph=padded.size
        cs=size_at(pw,ph,spec['maxColor']); ms=size_at(pw,ph,map_limit)
        color=padded.resize(cs,LZ) if cs!=padded.size else padded; save_webp(color,target/'color.webp')
        data=np.asarray(color.resize(ms,LZ),dtype=np.float32)/255; external=None
        if depth_dir and (depth_dir/(aid+'.png')).exists():
            with Image.open(depth_dir/(aid+'.png')) as dm:
                if dm.size!=(sw,sh) or dm.mode not in ('L','I;16','I;16B','I;16L','I','F'):raise ValueError(aid+': depth externo deve ser grayscale e alinhado ao original')
                v=np.asarray(dm,dtype=np.float32)/(1 if dm.mode=='F' else 255 if dm.mode=='L' else 65535)
                if not np.isfinite(v).all() or v.min()<0 or v.max()>1:raise ValueError('Depth externo inválido')
            v=np.pad(v,((pad,pad),(pad,pad)),mode='edge');external=np.asarray(Image.fromarray(v).resize(ms,Image.Resampling.BILINEAR))
        surface,dissolve,optics,method=geometry(kind,data[...,3],data[...,:3],external)
        Image.fromarray(surface).save(target/'surface.png',optimize=True);Image.fromarray(dissolve).save(target/'dissolve.png',optimize=True)
        if optics is not None:Image.fromarray(optics).save(target/'optics.png',optimize=True)
        if aid=='christmas-hero-foreground':
            arr=np.asarray(color.resize(size_at(*cs,768),LZ),dtype=np.float32)/255;aa=arr[...,3];pre=arr[...,:3]*aa[...,None]
            for name,sig in [('dof-soft',2.5),('dof-strong',6.)]:
                ba=gaussian_filter(aa,sig);bc=gaussian_filter(pre,(sig,sig,0));rgb=bc/np.maximum(ba[...,None],1e-6)
                save_webp(Image.fromarray(byte(np.dstack([rgb,ba]))),target/(name+'.webp'))
        if kind in EFFECT_KINDS:generate_effects(color,ms).save(target/'effects.png',optimize=True)
        files={p.stem:{'url':f'{aid}/{p.name}','bytes':p.stat().st_size,'sha256':sha(p)} for p in sorted(target.iterdir())}
        return {'id':aid,'kind':kind,'sourceSize':[sw,sh],'sourceSha256':sha(src),'sourceContentBounds':bb,'padding':pad,'canvasSize':[pw,ph],'colorSize':list(cs),'mapSize':list(ms),'uvContentBounds':[(bb[0]+pad)/pw,(bb[1]+pad)/ph,(bb[2]+pad)/pw,(bb[3]+pad)/ph],'sourceUvRect':[pad/pw,pad/ph,(pad+sw)/pw,(pad+sh)/ph],'depthMethod':method,'alphaStats':{'zeroFraction':round(float((a==0).mean()),5),'nearOpaqueFraction':round(float((a>=245).mean()),5),'semiTransparentFraction':round(float(((a>0)&(a<245)).mean()),5)},'files':files}

def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--source',type=Path,required=True);p.add_argument('--out',type=Path,default=SITE/'assets'/'seasonal'/'christmas');p.add_argument('--config',type=Path,default=ROOT/'assets.json');p.add_argument('--map-size',type=int,default=512);p.add_argument('--depth-dir',type=Path);args=p.parse_args()
    if not 128<=args.map_size<=2048:p.error('--map-size must be 128–2048')
    specs=json.loads(args.config.read_text())['assets'];ids=[s['id'] for s in specs]
    if len(ids)!=len(set(ids)) or any(not x or Path(x).name!=x or x in ('.','..') for x in ids):p.error('IDs inválidos')
    dest=args.out.resolve();source=args.source.resolve()
    if dest==source or dest in source.parents or source in dest.parents:p.error('Diretórios de entrada e saída devem ser independentes')
    dest.parent.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory(prefix='syst-assets-',dir=dest.parent) as tmp:
        staging=Path(tmp)/'output';staging.mkdir();entries=[]
        for spec in specs:
            item=prepare(spec,source,staging,args.map_size,args.depth_dir);entries.append(item);print(f"{item['id']}: {item['colorSize']} / {item['mapSize']} ({item['depthMethod']})",flush=True)
        manifest={'schemaVersion':1,'colorSpace':'sRGB','dataColorSpace':'linear','uvOrigin':'top-left','depthConvention':'0=far, 1=near (relative per asset)','surfaceChannels':{'R':'depth','G':'normalX encoded [-1,1]','B':'normalY encoded [-1,1], up positive'},'normalZ':'sqrt(max(0,1-x*x-y*y))','dissolve':'grayscale threshold; dark disappears first; combine with color alpha','opticsChannels':{'R':'estimated transmission','G':'estimated baked highlight','B':'estimated thickness'},'effectsChannels':EFFECT_CHANNELS,'assets':entries}
        (staging/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n');backup=Path(tmp)/'backup'
        if dest.exists():dest.rename(backup)
        try:staging.rename(dest)
        except BaseException:
            if backup.exists():backup.rename(dest)
            raise
    print(f'Concluído: {len(entries)} assets')
if __name__=='__main__':main()
