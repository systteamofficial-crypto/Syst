#!/usr/bin/env python3
"""Optional native GLSL ES 1.00 compile/link smoke test (Linux + Mesa EGL + Node).
Not an actual browser/WebGL or performance test. The shipped Three.js chunk is included.
"""
import os,ctypes as C,re,subprocess,json
from pathlib import Path
os.environ.setdefault('EGL_PLATFORM','surfaceless')
E=C.CDLL('libEGL.so.1'); I=C.c_int; U=C.c_uint; P=C.c_void_p; S=C.c_char_p
for n,ret,args in [('eglGetDisplay',P,[P]),('eglInitialize',U,[P,C.POINTER(I),C.POINTER(I)]),('eglBindAPI',U,[U]),('eglChooseConfig',U,[P,C.POINTER(I),C.POINTER(P),I,C.POINTER(I)]),('eglCreatePbufferSurface',P,[P,P,C.POINTER(I)]),('eglCreateContext',P,[P,P,P,C.POINTER(I)]),('eglMakeCurrent',U,[P,P,P,P]),('eglGetProcAddress',P,[S])]:
 f=getattr(E,n);f.restype=ret;f.argtypes=args
D=E.eglGetDisplay(None);a=I();b=I();assert E.eglInitialize(D,C.byref(a),C.byref(b)), 'EGL initialize';assert E.eglBindAPI(0x30A0)
config=P();count=I();attrs=(I*7)(0x3033,1,0x3040,4,0x3024,8,0x3038);assert E.eglChooseConfig(D,attrs,C.byref(config),1,C.byref(count)) and count.value
surface=E.eglCreatePbufferSurface(D,config,(I*5)(0x3057,1,0x3056,1,0x3038));ctx=E.eglCreateContext(D,config,None,(I*3)(0x3098,2,0x3038));assert ctx and surface and E.eglMakeCurrent(D,surface,surface,ctx)
def fn(n,ret,*args):
 addr=E.eglGetProcAddress(n.encode());assert addr,n;return C.CFUNCTYPE(ret,*args)(addr)
create=fn('glCreateShader',U,U);source=fn('glShaderSource',None,U,I,C.POINTER(S),C.POINTER(I));compile_=fn('glCompileShader',None,U);get=fn('glGetShaderiv',None,U,U,C.POINTER(I));log=fn('glGetShaderInfoLog',None,U,I,C.POINTER(I),P);createprogram=fn('glCreateProgram',U);attach=fn('glAttachShader',None,U,U);link=fn('glLinkProgram',None,U);getp=fn('glGetProgramiv',None,U,U,C.POINTER(I));logp=fn('glGetProgramInfoLog',None,U,I,C.POINTER(I),P)
def shader(kind,text):
 s=create(kind); v=S(text.encode());source(s,1,C.byref(v),None);compile_(s);status=I();get(s,0x8B81,C.byref(status));buf=C.create_string_buffer(4096);log(s,4096,None,buf);assert status.value,buf.value.decode();return s
def test(name,vert,frag):
 v=shader(0x8B31,'precision highp float;\nattribute vec3 position; attribute vec2 uv; uniform mat4 projectionMatrix,modelViewMatrix;\n'+vert);f=shader(0x8B30,'precision highp float;\n'+frag);p=createprogram();attach(p,v);attach(p,f);link(p);status=I();getp(p,0x8B82,C.byref(status));buf=C.create_string_buffer(4096);logp(p,4096,None,buf);assert status.value,buf.value.decode();print('PASS',name,'native GLES2 compile + link')
root=Path(__file__).resolve().parents[2];s=(root/'js/seasonal/renderer.js').read_text();v=re.search(r'const VERT = `(.*?)`;',s,re.S)[1];f=re.search(r'const FRAG = `(.*?)`;',s,re.S)[1];chunks=json.loads(subprocess.check_output(['node','-e',"const T=require(process.argv[1]); console.log(JSON.stringify([T.ShaderChunk.colorspace_pars_fragment,T.ShaderChunk.colorspace_fragment]));",str(root/'js/vendor/three.min.js')],text=True));f=chunks[0]+'\nvec4 linearToOutputTexel(vec4 value){return sRGBTransferOETF(value);}\n'+f.replace('#include <colorspace_fragment>',chunks[1]);test('layer shaders',v,f)
v=re.search(r"vertexShader:'(.*?)'",s,re.S)[1];f=re.search(r"fragmentShader:'(.*?)'",s,re.S)[1];test('particle shaders',v,f)

v=re.search(r'vertexShader:`(varying vec3 vN;.*?)`',s,re.S)[1];f=re.search(r'fragmentShader:`(varying vec3 vN;.*?)`',s,re.S)[1];f=f.replace(' #include','\n#include').replace('fragment> }','fragment>\n}');f=chunks[0]+'\nvec4 linearToOutputTexel(vec4 value){return sRGBTransferOETF(value); }\n'+f.replace('#include <colorspace_fragment>',chunks[1]);test('instanced dielectric droplet shaders','attribute mat4 instanceMatrix; attribute vec3 normal;\n'+v,f)
