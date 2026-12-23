/* Scene controller: calendar owns theme selection. No URL override or persistent preview. */
(()=>{'use strict';
const root=document.documentElement,base=new URL('assets/seasonal/christmas/',document.baseURI);
let token=0,loadPromise,observer,decorations=[],active='default',renderMode='default',lastError=null,fallback=null,atmosphere=null,effects={reflections:1,bloom:1};let forceFallback=false;
function loadRenderer(){if(window.SystChristmasRenderer)return Promise.resolve();if(!loadPromise)loadPromise=new Promise((resolve,reject)=>{const el=document.createElement('script');el.src=new URL('js/seasonal/renderer.js?v=2.3.0',document.baseURI).href;el.onload=()=>{if(window.SystChristmasRenderer)resolve();else{el.remove();loadPromise=null;reject(Error('Renderer did not register'));}};el.onerror=()=>{el.remove();loadPromise=null;reject(Error('Renderer load failed'));};document.head.append(el);});return loadPromise;}
function clearDecorations(){observer?.disconnect();observer=null;decorations.forEach(e=>e.remove());decorations=[];}
function decorate(){clearDecorations();const targets=[['.header .logo','christmas-botanical-sprig','header-sprig'],['.section-header','christmas-botanical-sprig','sprig'],['#servicos .section-header','christmas-corner-garland','corner'],['#orcamento .quote-grid > div','christmas-botanical-sprig','quote-sprig'],['.footer .brand-poster','christmas-horizontal-garland','horizontal'],['.footer .brand-poster','christmas-satin-ribbon','footer-ribbon'],['.service-card','christmas-botanical-sprig','card-sprig'],['.about-card,.reviews-form-card,.contact-card','christmas-corner-garland','card-corner'],['.projects .section-header,.process .section-header','christmas-satin-ribbon','section-ribbon']];
const groups=new Map();for(const [sel,asset,style] of targets)for(const target of (document.querySelectorAll?.(sel)||[])){if(!groups.has(target))groups.set(target,[]);groups.get(target).push([asset,style]);}
const create=(target,items)=>{target.classList.add('seasonal-decor-host');for(const [asset,style] of items){const img=document.createElement('img');img.className='seasonal-decoration seasonal-'+style;img.alt='';img.setAttribute('aria-hidden','true');img.decoding='async';img.loading=window.SystBoot?.pending?'eager':'lazy';target.append(img);decorations.push(img);img.src=new URL(asset+'/color.webp',base).href;}};
if(window.SystBoot?.pending||!('IntersectionObserver'in window)){for(const [target,items] of groups)create(target,items);return;}
observer=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting&&active!=='default'){create(e.target,groups.get(e.target));observer?.unobserve(e.target);}}, {rootMargin:'250px'});for(const target of groups.keys())observer.observe(target);}
const fallbackLayers=[['santa-halftone','dots','color-feathered.webp'],['santa-pop-art','santa'],['christmas-star','star'],['christmas-golden-liquid','coupe','coupe-composite.webp'],['christmas-satin-ribbon','ribbon'],['christmas-hero-foreground','pine','dof-soft.webp']];
function showFallback(){if(!fallback){const stage=document.querySelector('.hero .stage');if(stage){fallback=document.createElement('div');fallback.className='seasonal-fallback';fallback.setAttribute('aria-hidden','true');for(const [id,cls,file='color.webp'] of fallbackLayers){const img=document.createElement('img');img.className='seasonal-fb-'+cls;img.alt='';img.decoding='async';img.fetchPriority=['star','coupe'].includes(cls)?'high':'low';img.src=new URL(id+'/'+file,base).href;fallback.append(img);}stage.append(fallback);}}renderMode='fallback';root.dataset.seasonalRender='fallback';window.SystHeroScene?.setSeasonalFallback?.(true);}
function reset(){delete root.dataset.seasonal;delete root.dataset.seasonalRender;active='default';renderMode='default';lastError=null;fallback?.remove();fallback=null;clearDecorations();window.SystHeroScene?.clearSeasonal();window.SystHeroScene?.setSeasonalFallback?.(false);}

function cancelPending(){token++;reset();}
async function setTheme(theme){
 if(!['default','christmas','new-year'].includes(theme))throw new RangeError('Unknown theme');
 if(theme===active&&(renderMode==='webgl'||theme==='default'||forceFallback))return true;
 const generation=++token;
 if(theme==='default'){reset();return true;}
 // Keep the current scene visible while the replacement prepares.
 const commit=(mode)=>{
  if(generation!==token)return false;
  const changed=active!==theme;
  active=theme;root.dataset.seasonal=theme;
  if(changed)decorate();
  if(mode==='fallback')showFallback();
  else{
   fallback?.remove();fallback=null;renderMode='webgl';
   root.dataset.seasonalRender='webgl';
   window.SystHeroScene?.setSeasonalFallback?.(false);
  }
  return true;
 };
 if(forceFallback){commit('fallback');return true;}
 try{
  if(location.protocol==='file:')throw Error('Abra por HTTP para ativar WebGL e relógio externo.');
  await loadRenderer();if(generation!==token)return false;
  if(!window.SystHeroScene)throw Error('WebGL unavailable');
  const ok=await window.SystHeroScene.setSeasonal(window.SystChristmasRenderer,theme,atmosphere);
  if(generation!==token)return false;
  if(!ok)throw Error('Scene cancelled');
  window.SystHeroScene.setSeasonalTheme(theme);
  window.SystHeroScene.setSeasonalEffects(effects);
  if(atmosphere)window.SystHeroScene.setSeasonalAtmosphere(atmosphere);
  lastError=null;return commit('webgl');
 }catch(err){
  if(generation!==token)return false;
  lastError=String(err?.message||err);
  console.warn('[Syst seasonal] Fallback natalino ativo:',err);
  window.SystHeroScene?.clearSeasonal();
  commit('fallback');return false;
 }
}
window.SystSeasonalPreview={setTheme,cancelPending,setEffects(value){if(!value)return;if(typeof value.fallback==='boolean'&&forceFallback!==value.fallback){forceFallback=value.fallback;if(active!=='default'){if(forceFallback){token++;window.SystHeroScene?.clearSeasonal();showFallback();}else setTheme(active);}}for(const k of ['dof','parallax','droplets','particles','motion'])if(Number.isFinite(value[k]))effects[k]=Math.max(0,Math.min(1,value[k]));for(const k of ['reflections','bloom'])if(Number.isFinite(value[k]))effects[k]=Math.max(0,Math.min(1,value[k]));window.SystHeroScene?.setSeasonalEffects(effects);},setLighting(value){window.SystHeroScene?.setSeasonalLighting(value);},setAtmosphere(value){atmosphere=value;window.SystHeroScene?.setSeasonalAtmosphere(value);},get theme(){return active;},get renderMode(){return renderMode;},get error(){return lastError;}};
window.addEventListener('syst:seasonal-error',e=>{token++;if(active!=='default'){lastError=String(e.detail?.message||'WebGL indisponível');showFallback();}});
})();
