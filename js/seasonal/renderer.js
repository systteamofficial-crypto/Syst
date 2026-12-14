/* Syst 2.5D Renderer — offline texture maps, shared Three.js r160-compatible context. */
(() => {
'use strict';
const T = window.THREE;
const BASE = new URL('assets/seasonal/christmas/', document.baseURI);
const clamp = (x,a=0,b=1) => Math.min(b,Math.max(a,x));
const smooth = (a,b,x) => { const t=clamp((x-a)/(b-a)); return t*t*(3-2*t); };
const VERT = `varying vec2 vUv;
uniform float uTime,uWave; uniform vec2 uPointer;
void main(){vUv=uv; vec3 p=position;
 p.y+=uWave*sin(uv.x*12.0+uTime*1.15)*sin(uv.x*3.14159);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);}`;
const FRAG = `varying vec2 vUv;
uniform sampler2D uColor,uSurface,uDissolve,uOptics,uBlur,uEffects;
uniform vec4 uBounds;
uniform vec2 uPointer; uniform vec3 uStudioLight; uniform float uTime,uParallax,uFade,uOpacity,uLight,uOptical,uDof,uWave,uRelight,uExposure,uSpark,uNewYear,uLiquid,uReflect,uBloom;
void main(){
 vec2 uv=vUv; vec3 s=texture2D(uSurface,uv).rgb;
 vec2 edge=clamp(min(uv,1.0-uv)*12.0,0.0,1.0);
 uv+=uPointer*(s.r-0.45)*uParallax*edge.x*edge.y;
 vec4 c=texture2D(uColor,uv);
 // One packed texture sample, only on reflective assets.
 vec3 fx=vec3(0.0);
 if(uReflect>0.001 || uBloom>0.001)fx=texture2D(uEffects,uv).rgb;
 float halo=uBloom*clamp(fx.g*.48+fx.b*.72,0.0,1.0);
 if(c.a<0.003 && uDof<=0.001 && halo<0.003)discard;
 if(uDof>0.001){vec4 b=texture2D(uBlur,uv); vec3 pm=mix(c.rgb*c.a,b.rgb*b.a,uDof); c.a=mix(c.a,b.a,uDof); c.rgb=pm/max(c.a,0.0001);}
 if(uFade>0.001){float m=texture2D(uDissolve,uv).r; c.a*=1.0-smoothstep(m-0.065,m+0.065,uFade*1.13);}
 if(c.a<0.003 && halo<0.003)discard;
 float spec=0.0;
 if(c.a>=0.003){
 if(uRelight>0.001 || uOptical>0.5){
 s=texture2D(uSurface,uv).rgb;
 vec2 nxy=s.gb*2.0-1.0; vec3 n=normalize(vec3(nxy,sqrt(max(0.0001,1.0-dot(nxy,nxy)))));
 vec3 l=normalize(vec3(-0.45+uPointer.x*0.6,0.65+uPointer.y*0.4,0.85));
 float diffuse=dot(n,l); spec=pow(max(dot(n,normalize(l+vec3(0.,0.,1.))),0.),14.0);
 c.rgb*=1.0+uRelight*(diffuse-0.55)*0.20;
 c.rgb+=uRelight*spec*0.028*vec3(1.,0.72,0.34);
 // Moving studio strip highlights: normal-driven, gated by the estimated material mask.
 if(uReflect>0.001){
 vec3 h=normalize(uStudioLight+vec3(0.,0.,1.));
 float nh=max(dot(n,h),0.0);
 float strip=pow(nh,24.0), broad=pow(nh,6.0);
 float sweep=0.55+0.45*sin(uv.x*7.0+uv.y*3.0+uTime*.40+uPointer.x);
 c.rgb+=uReflect*fx.r*(strip*.16+broad*.035)*sweep*mix(vec3(.72,.91,1.),vec3(1.,.76,.39),uLight);
 }
 }
 c.rgb*=mix(vec3(0.88,0.98,1.06),vec3(1.10,1.025,0.86),uLight)*uExposure;
 c.rgb+=uRelight*spec*uSpark*0.022*vec3(1.,0.75,0.40);
 c.rgb=mix(c.rgb,vec3(dot(c.rgb,vec3(.2126,.7152,.0722)))*vec3(1.08,1.03,.92),uNewYear*.20);
 if(uOptical>0.5){vec3 o=texture2D(uOptics,uv).rgb; c.a*=1.0-o.r*(1.0-o.g)*0.25; c.rgb+=o.g*spec*vec3(.045,.029,.01);}
 // The lower liquid sits over the baked glass, but retains its cannelure highlights.
 if(uLiquid>0.5){float topDown=(1.0-uv.y-uBounds.y)/max(0.001,uBounds.w-uBounds.y); float fill=smoothstep(0.16,0.92,topDown); c.rgb*=mix(vec3(1.01,0.985,0.95),vec3(1.14,1.01,0.84),fill*0.48); c.rgb+=vec3(1.0,0.82,0.36)*(0.03+spec*0.016)*(1.0-smoothstep(0.34,0.90,topDown)); c.rgb+=vec3(1.0,0.86,0.46)*uReflect*fx.r*0.04; c.a*=mix(0.98,0.82,smoothstep(0.38,0.72,topDown));}
 } // Only light the covered portion; halo remains independent of the object alpha.
 // Selective local bloom in linear light, composed behind the surface in the same draw.
 vec3 glowColor=mix(vec3(.95,.78,.53),vec3(1.,.62,.22),uLight);
 c.rgb+=glowColor*(uBloom*fx.g*.075);
 float surfaceAlpha=clamp(c.a,0.0,1.0);
 float glowAlpha=clamp(halo,0.0,.32)*(1.0-surfaceAlpha);
 float outAlpha=surfaceAlpha+glowAlpha;
 c.rgb=(c.rgb*surfaceAlpha+glowColor*glowAlpha)/max(outAlpha,.0001);
 c.a=outAlpha*uOpacity; if(c.a<0.003)discard; gl_FragColor=c;
 #include <colorspace_fragment>
}`;
const specs = [
 // x,y and visible width relative to sculpture width; independent depth/order.
 {id:'santa-halftone',x:.53,y:.26,w:1.10,z:-4,order:1,opacity:.68,parallax:.004},
 {id:'santa-pop-art',x:.65,y:.30,w:.52,z:-3,order:2,opacity:.72,parallax:.017,relight:.24},
 {id:'christmas-star',x:.40,y:.60,w:.58,z:0,order:20,parallax:.020,relight:.75,reflect:.88,bloom:.72},
 {id:'christmas-crystal-coupe',x:.76,y:.55,w:.51,z:.7,order:32,parallax:0,relight:.30,optical:1,reflect:.68,bloom:.72},
 {id:'christmas-golden-liquid',x:.79,y:.345,w:.49,z:.71,order:34,parallax:0,relight:.34,liquid:1,reflect:.74,bloom:.88},
 {id:'christmas-satin-ribbon',x:.54,y:.91,w:1.17,z:2,order:50,parallax:.012,relight:.35,wave:.025,reflect:.34,bloom:.22},
 {id:'christmas-hero-foreground',x:.04,y:.90,w:.48,z:4,order:60,parallax:0,dof:.18,opacity:.96}
];
class ChristmasRenderer {
 constructor(renderer,host){this.renderer=renderer;this.host=host;this.scene=new T.Scene();this.camera=new T.OrthographicCamera(-1,1,1,-1,.1,200);this.camera.position.z=30;this.textures=new Set();this.geometries=new Set();this.materials=new Set();this.layers=[];this.ptr=new T.Vector2();this.studioLight=new T.Vector3(-.45,.65,.85).normalize();this.effects={reflections:1,bloom:1};this.disposed=false;this.light=.72;this.exposure=1;this.spark=.65;this.target={warmth:.72,exposure:1,spark:.65};this.theme="christmas";this.lastAtmosphereTime=null;this.elapsed=0;this.coupePivot=new T.Group();this.scene.add(this.coupePivot);this.loader=new T.TextureLoader();this.queue=[];this.loading=0;this.limit=4;}
 own(set,v){set.add(v);return v;}
 async texture(file,color=false){const tex=await new Promise((resolve,reject)=>{this.queue.push({file,resolve,reject});this.drain();});if(this.disposed){tex.dispose();throw Error('disposed');}this.own(this.textures,tex);tex.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;tex.wrapS=tex.wrapT=T.ClampToEdgeWrapping;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.anisotropy=color?Math.min(4,this.renderer.capabilities.getMaxAnisotropy()):1;return tex;}
 drain(){while(!this.disposed&&this.loading<this.limit&&this.queue.length){const job=this.queue.shift();this.loading++;this.loader.loadAsync(new URL(job.file.url,BASE).href).then(job.resolve,job.reject).finally(()=>{this.loading--;this.drain();});}}
 async init(){const response=await fetch(new URL('manifest.json',BASE),{credentials:'same-origin'});if(!response.ok)throw Error('Manifest HTTP '+response.status);const manifest=await response.json();if(manifest.schemaVersion!==1)throw Error('Unsupported asset manifest');this.assets=new Map(manifest.assets.map(a=>[a.id,a]));
 await Promise.all(specs.map(async s=>{const a=this.assets.get(s.id);if(!a)throw Error('Missing '+s.id);const f=s.liquid?{...a.files,color:{url:s.id+"/registered.webp"},surface:{url:s.id+"/registered-surface.png"},effects:{url:s.id+"/registered-effects.png"}}:a.files;const [color,surface,dissolve,optics,blur,effects]=await Promise.all([this.texture(f.color,true),this.texture(f.surface),s.id.startsWith('santa')?this.texture(f.dissolve):null,s.optical&&f.optics?this.texture(f.optics):null,s.dof?this.texture(f['dof-soft'],true):null,f.effects?this.texture(f.effects).catch(()=>null):null]);if(this.disposed)return;
 const u={uEffects:{value:effects||surface},uStudioLight:{value:this.studioLight},uReflect:{value:0},uBloom:{value:0},uBounds:{value:new T.Vector4(...a.uvContentBounds)},uLiquid:{value:s.liquid||0},uColor:{value:color},uSurface:{value:surface},uDissolve:{value:dissolve||surface},uOptics:{value:optics||surface},uBlur:{value:blur||color},uPointer:{value:this.ptr},uTime:{value:0},uParallax:{value:s.parallax||0},uFade:{value:0},uOpacity:{value:s.opacity??1},uLight:{value:this.light},uExposure:{value:this.exposure},uSpark:{value:this.spark},uNewYear:{value:0},uOptical:{value:s.optical||0},uDof:{value:s.dof||0},uWave:{value:s.wave||0},uRelight:{value:s.relight||0}};
 const g=this.own(this.geometries,new T.PlaneGeometry(1,1,s.wave?40:1,s.wave?8:1));const mat=this.own(this.materials,new T.ShaderMaterial({uniforms:u,vertexShader:VERT,fragmentShader:FRAG,transparent:true,depthTest:false,depthWrite:false,toneMapped:false}));const mesh=new T.Mesh(g,mat);mesh.renderOrder=s.order;mesh.frustumCulled=false;(s.optical||s.liquid?this.coupePivot:this.scene).add(mesh);this.layers.push({s,a,mesh,u,enabled:true,hasEffects:!!effects});}));
 if(this.disposed)throw Error('disposed');this.makeProcedural();return this;}
 makeProcedural(){const hemi=new T.HemisphereLight(0xffecd1,0x164b39,2.2);this.scene.add(hemi);const key=new T.DirectionalLight(0xffdc9e,3);key.position.set(-3,5,8);this.scene.add(key);const rim=new T.DirectionalLight(0xaad9c2,1.7);rim.position.set(5,-1,4);this.scene.add(rim);this.lights={hemi,key,rim};
 // Shared procedural studio reflection texture, no external HDRI.
 const c=document.createElement('canvas');c.width=256;c.height=128;const ctx=c.getContext('2d');const grad=ctx.createLinearGradient(0,0,0,128);grad.addColorStop(0,'#fff1c9');grad.addColorStop(.35,'#384c3e');grad.addColorStop(.62,'#10231b');grad.addColorStop(1,'#543021');ctx.fillStyle=grad;ctx.fillRect(0,0,256,128);ctx.fillStyle='#fff8e5';ctx.fillRect(23,18,23,65);ctx.fillStyle='#e8b66c';ctx.fillRect(150,24,12,42);ctx.fillStyle='#d3efe2';ctx.fillRect(216,15,8,54);const env=this.own(this.textures,new T.CanvasTexture(c));env.mapping=T.EquirectangularReflectionMapping;env.colorSpace=T.SRGBColorSpace;
 const sphere=this.own(this.geometries,new T.SphereGeometry(1,24,16));this.orbs=[];
 const mats=[0xa00000,0x104e3b,0xd6aa60].map(color=>this.own(this.materials,new T.MeshStandardMaterial({color,metalness:.79,roughness:.17,envMap:env,envMapIntensity:1.1,depthTest:false,depthWrite:false,transparent:true})));
 this.orbMats=mats;const placements=[[.20,.72,.10,0,18],[.43,.85,.105,1,23]];
 for(const [x,y,r,m,order] of placements){const mesh=new T.Mesh(sphere,mats[m]);mesh.renderOrder=order;this.scene.add(mesh);this.orbs.push({mesh,x,y,r,phase:x*20});}
 // Separate dielectric droplets from the two deliberately metallic ornaments.
 const dg=this.own(this.geometries,new T.SphereGeometry(1,12,8));
 const dm=this.own(this.materials,new T.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,toneMapped:false,uniforms:{uLight:{value:.7},uExposure:{value:1}},vertexShader:`varying vec3 vN; void main(){vN=normalize(mat3(instanceMatrix)*normal);gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,fragmentShader:`varying vec3 vN; uniform float uLight,uExposure; void main(){vec3 n=normalize(vN);float facing=abs(n.z);float fres=.02+.98*pow(1.-facing,4.);float hi=pow(max(dot(n,normalize(vec3(-.42,.55,1.))),0.),35.);float rim=pow(max(dot(n,normalize(vec3(.7,-.35,.6))),0.),15.);vec3 c=mix(vec3(.74,.43,.10),vec3(1.,.90,.65),fres*.6+hi*.35);c=c*uExposure+vec3(1.,.96,.87)*(hi*.75+rim*.23);float a=clamp(.17+fres*.38+hi*.65+rim*.22,0.,.88);gl_FragColor=vec4(c,a); #include <colorspace_fragment> }`.replace(' #include','\n#include').replace('fragment> }','fragment>\n}') }));
 this.droplets=new T.InstancedMesh(dg,dm,9);this.droplets.renderOrder=40;this.droplets.frustumCulled=false;this.droplets.instanceMatrix.setUsage(T.DynamicDrawUsage);this.scene.add(this.droplets);this.dropDummy=new T.Object3D();
 this.rings=[];const ringMat=this.own(this.materials,new T.MeshPhongMaterial({color:0xe6c996,emissive:0x2b1d0a,specular:0xffffff,shininess:100,envMap:env,reflectivity:.55,transparent:true,opacity:.48,depthTest:false,depthWrite:false}));
 this.ringMat=ringMat;
 // Split the same ellipse into two arcs so the front crosses over the sculpture.
 for(let i=0;i<2;i++){const g=this.own(this.geometries,new T.TorusGeometry(1,.013,8,72,Math.PI));const m=new T.Mesh(g,ringMat);m.renderOrder=i?42:12;this.scene.add(m);this.rings.push(m);}
 // Batched points: background bokeh and small gold highlights, deterministic distribution.
 const p=new Float32Array(65*3), sizes=new Float32Array(65), phases=new Float32Array(65);let seed=317;const rand=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);for(let i=0;i<65;i++){p[i*3]=rand();p[i*3+1]=rand();p[i*3+2]=0;sizes[i]=2+rand()*8;phases[i]=rand()*6.28;}
 const pg=this.own(this.geometries,new T.BufferGeometry());pg.setAttribute('position',new T.BufferAttribute(p,3));pg.setAttribute('aSize',new T.BufferAttribute(sizes,1));pg.setAttribute('aPhase',new T.BufferAttribute(phases,1));const pm=this.own(this.materials,new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,toneMapped:false,uniforms:{uTime:{value:0},uSize:{value:1},uSpark:{value:.65},uBloom:{value:0}},vertexShader:'attribute float aSize,aPhase; uniform float uTime,uSize; varying float vGlow; void main(){vec3 p=position;p.y+=sin(uTime*.22+aPhase)*.018;p.x+=cos(uTime*.18+aPhase)*.012;vGlow=.5+.5*sin(uTime*.7+aPhase);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);gl_PointSize=aSize*uSize;}',fragmentShader:'varying float vGlow; uniform float uSpark,uBloom; void main(){float d=length(gl_PointCoord-.5)*2.;float a=(1.-smoothstep(.05,1.,d))*(.10+vGlow*.40)*uSpark;float core=(1.-smoothstep(.0,.28,d));float halo=(1.-smoothstep(.12,1.,d));a=clamp(a+uBloom*(core*.14+halo*.08)*vGlow,0.,.85);gl_FragColor=vec4(mix(vec3(1.,.76,.43),vec3(1.,.93,.78),core*uBloom),a);}' }));this.points=new T.Points(pg,pm);this.points.renderOrder=45;this.points.frustumCulled=false;this.scene.add(this.points);}
 resize(w,h){if(!w||!h)return;this.w=w;this.h=h;const aspect=w/h;this.camera.left=-aspect/2;this.camera.right=aspect/2;this.camera.top=.5;this.camera.bottom=-.5;this.camera.updateProjectionMatrix();const narrow=w<=820;
 this.sw=narrow?Math.min(aspect*.90,.80):Math.min(aspect*.51,.99);this.cx=narrow?-aspect*.015:aspect*.175;this.cy=narrow?-.24:.015;this.sh=narrow?Math.min(.48,this.sw*.91):Math.min(.83,this.sw*.90);this.narrow=narrow;
 for(const l of this.layers){const {s,a,mesh}=l;const b=a.uvContentBounds;const aw=b[2]-b[0],ah=b[3]-b[1];
 const mobileScale=narrow&&s.id==='santa-halftone'?1.34:narrow&&s.id==='santa-pop-art'?1.03:1;
 const mobileOffsetX=narrow&&s.id==='santa-halftone'?this.sw*.072:0;
 const mobileOffsetY=narrow&&s.id==='santa-halftone'?this.sh*.012:0;
 const vw=this.sw*(s.id==='christmas-satin-ribbon'?(narrow?1.02:1.10):s.w)*mobileScale;const fullW=vw/aw;const fullH=fullW*a.colorSize[1]/a.colorSize[0];mesh.scale.set(fullW,fullH,1);l.bx=this.cx+(s.x-.5)*this.sw-( (b[0]+b[2])/2-.5)*fullW+mobileOffsetX;l.by=this.cy+(.5-s.y)*this.sh+((b[1]+b[3])/2-.5)*fullH+mobileOffsetY;
 if(s.id==='christmas-hero-foreground'){l.bx=-aspect/2+fullW*(narrow?.43:.46);l.by=-.5+fullH*(narrow?.47:.55);}
 if(s.id==='christmas-satin-ribbon'){l.by=this.cy-this.sh*.43;}
 }
 for(const o of this.orbs)o.mesh.scale.setScalar(this.sw*o.r);this.points.scale.set(this.sw,this.sh,1);this.points.position.set(this.cx-this.sw*.5,this.cy-this.sh*.5,0);this.points.material.uniforms.uSize.value=Math.min(2,Math.max(.8,h/650))*(this.renderer.getPixelRatio?.()||1);
 // Map the liquid's visible silhouette into the bowl of the actual coupe texture.
 const glass=this.layers.find(l=>l.s.optical), liquid=this.layers.find(l=>l.s.liquid);
 if(glass&&liquid){const g=glass.a.uvContentBounds,b=liquid.a.uvContentBounds;
 const gw=glass.mesh.scale.x*(g[2]-g[0]),gh=glass.mesh.scale.y*(g[3]-g[1]);
 const gcx=glass.bx+((g[0]+g[2])/2-.5)*glass.mesh.scale.x;
 const gcy=glass.by-( (g[1]+g[3])/2-.5)*glass.mesh.scale.y;
 const pad=154/1536;
 liquid.mesh.scale.set(glass.mesh.scale.x,glass.mesh.scale.y*(1+pad),1);liquid.bx=glass.bx;liquid.by=glass.by+glass.mesh.scale.y*pad*.5;
 liquid.u.uBounds.value.set(0,0,1,1);
 this.coupeBase={x:gcx,y:gcy};for(const l of [glass,liquid]){l.mesh.position.set(l.bx-gcx,l.by-gcy,l.s.z);l.mesh.rotation.z=0;}
 this.coupePivot.position.set(gcx,gcy,0);}
 }
 setEffects(settings){if(!settings)return;for(const k of ['reflections','bloom','dof','parallax','droplets','particles','motion'])if(Number.isFinite(settings[k]))this.effects[k]=clamp(settings[k],0,1);}
 setLighting(v){this.light=clamp(Number.isFinite(v)?v:.72);this.target.warmth=this.light;}
 setAtmosphere(a){if(!a)return;this.target={warmth:clamp(Number.isFinite(a.warmth)?a.warmth:.72),exposure:clamp(Number.isFinite(a.exposure)?a.exposure:1,.6,1.2),spark:clamp(Number.isFinite(a.spark)?a.spark:.65,0,1.15)};this.phase=a.phase||'season';this.updateOrnamentPalette();}
 updateOrnamentPalette(){if(!this.orbMats)return;const ny=this.theme==='new-year',gold=this.phase==='reveillon';this.orbMats[0].color.setHex(ny?0xe2d8bf:gold?0xd6aa60:0xa00000);this.orbMats[1].color.setHex(ny?0xc4c9ca:0x104e3b);}
 setTheme(theme){this.theme=theme;const ny=theme==='new-year';for(const l of this.layers){l.enabled=!ny||!['santa-halftone','santa-pop-art','christmas-hero-foreground','christmas-satin-ribbon'].includes(l.s.id);l.mesh.visible=l.enabled;l.u.uNewYear.value=ny?1:0;}this.updateOrnamentPalette();}
 updateAtmosphere(t,reduced){const first=this.lastAtmosphereTime===null;const dt=first?0:Math.max(0,Math.min(.1,t-this.lastAtmosphereTime));this.lastAtmosphereTime=t;const k=reduced||first?1:1-Math.exp(-dt*2.8);this.light+=(this.target.warmth-this.light)*k;this.exposure+=(this.target.exposure-this.exposure)*k;this.spark+=(this.target.spark-this.spark)*k;if(this.lights){const {hemi,key,rim}=this.lights;hemi.intensity=2.2*this.exposure;key.intensity=3*this.exposure;rim.intensity=1.15+this.spark*.85;key.color.setRGB(1,.81+(.1*(1-this.light)),.58+(.27*(1-this.light)));}this.points.material.uniforms.uSpark.value=this.spark;}

 render(t,x,y,scroll,reduced){if(this.disposed||!this.w)return;this.updateAtmosphere(t,reduced);const motionScale=this.effects.motion??1;const tt=reduced?0:t*motionScale;this.ptr.set(reduced?0:x*motionScale,reduced?0:-y*motionScale);const fade=smooth(.08,.73,scroll);
 // Slow moving studio light, synchronized with pointer and reduced-motion preference.
 const sweep=reduced?0:Math.sin(tt*.36)*.30;
 const refl=this.effects.reflections;
 this.studioLight.set(-.45+refl*(sweep+this.ptr.x*.48),.65+refl*this.ptr.y*.24,.85).normalize();
 this.lights.key.position.set(-3+refl*(sweep*7+this.ptr.x*1.8),5+refl*this.ptr.y*1.3,8);
 this.lights.rim.position.set(5-refl*sweep*4,-1,4);
 for(const m of this.orbMats)m.envMapIntensity=1.1+refl*(.12*this.spark+.12*sweep);
 this.ringMat.reflectivity=.55+refl*.10*this.spark;
 const bloomStrength=this.effects.bloom*(.28+.52*this.spark);if(this.coupeBase){this.coupePivot.position.set(this.coupeBase.x+this.ptr.x*.06,this.coupeBase.y+(reduced?0:Math.sin(tt*.82+3)*.007)+this.ptr.y*.035,0);this.coupePivot.rotation.z=reduced?0:Math.sin(tt*.47+3)*.012;}
 for(const l of this.layers){const {s,mesh,u}=l;const santa=s.id.startsWith('santa');mesh.visible=l.enabled&&(!santa||fade<1);if(santa)u.uFade.value=fade;if(!mesh.visible)continue;const phase=s.order*.12;const near=(s.z+5)/9;const motion=reduced?0:Math.sin(tt*.82+phase)*.008;if(!s.optical&&!s.liquid){if(s.id==='christmas-hero-foreground'){mesh.position.set(l.bx,l.by,s.z);mesh.rotation.z=0;}else{mesh.position.set(l.bx+this.ptr.x*.095*near,l.by+motion+this.ptr.y*.06*near,s.z);mesh.rotation.z=reduced?0:Math.sin(tt*.47+phase)*(s.id==='christmas-star'?.035:.012);}}
 u.uReflect.value=l.hasEffects?(s.reflect||0)*refl:0;u.uBloom.value=l.hasEffects?(s.bloom||0)*bloomStrength:0;u.uTime.value=tt;u.uLight.value=this.light;u.uExposure.value=this.exposure;u.uSpark.value=this.spark;u.uFade.value=s.id.startsWith('santa')?fade:0;u.uOpacity.value=(s.opacity??1)*(s.id==='santa-halftone'?1-fade*.65:1);u.uDof.value=(s.dof||0)*(this.effects.dof??1);u.uParallax.value=(s.parallax||0)*(this.effects.parallax??1);}
 for(const o of this.orbs){o.mesh.position.set(this.cx+(o.x-.5)*this.sw+(reduced?0:Math.sin(tt*.56+o.phase)*.012)+this.ptr.x*.06,this.cy+(.5-o.y)*this.sh+(reduced?0:Math.cos(tt*.65+o.phase)*.014),0);o.mesh.rotation.y=tt*.35+o.phase;}
 if(this.coupeBase){const d=this.dropDummy;for(let i=0;i<9;i++){const phase=i*2.39996;const drift=reduced?0:Math.sin(tt*(.6+i*.035)+phase);const dx=(i%3-1)*.10+Math.sin(phase)*.055;const dy=.26+Math.floor(i/3)*.08+Math.cos(phase)*.025;const radius=this.sw*(.008+(i%4)*.003);d.position.set(this.coupePivot.position.x+this.sw*(dx+drift*.012),this.coupePivot.position.y+this.sh*(dy+drift*.019),0);d.scale.set(radius*(.72+.12*Math.sin(phase)),radius*(1.15+.22*Math.cos(phase)),radius*.8);d.rotation.set(.1,0,phase*.35+drift*.16);d.updateMatrix();this.droplets.setMatrixAt(i,d.matrix);}this.droplets.instanceMatrix.needsUpdate=true;this.droplets.count=Math.round(9*(this.effects.droplets??1));this.droplets.material.uniforms.uExposure.value=this.exposure;this.droplets.material.uniforms.uLight.value=this.light;}
 for(let i=0;i<2;i++){const r=this.rings[i];r.position.set(this.cx+.01,this.cy-this.sh*.13,0);r.scale.set(this.sw*.49,this.sh*.19,this.sw*.49);r.rotation.set(.06,.05,-.18+Math.sin(tt*.34)*.025+i*Math.PI);}
 this.points.geometry.setDrawRange(0,Math.round(65*(this.effects.particles??1)));this.points.material.uniforms.uBloom.value=bloomStrength;this.points.material.uniforms.uTime.value=tt;this.renderer.render(this.scene,this.camera);}
 dispose(){if(this.disposed)return;this.disposed=true;for(const job of this.queue.splice(0))job.reject(Error("disposed"));for(const x of this.materials)x.dispose();for(const x of this.geometries)x.dispose();for(const x of this.textures)x.dispose();this.scene.clear();}
}
window.SystChristmasRenderer=ChristmasRenderer;
})();
