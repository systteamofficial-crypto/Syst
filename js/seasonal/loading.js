/* Visual startup only: API calls and seasonal clock run independently. */
(()=>{
'use strict';
const root=document.documentElement;
const states=new WeakMap();
const observer='IntersectionObserver'in window?new IntersectionObserver(es=>{for(const e of es)e.target.classList.toggle('syst-loading-visible',e.isIntersecting);},{rootMargin:'60px'}):null;
function begin(el,kind='card'){
 if(!el)return()=>{};states.get(el)?.end();let done=false;
 el.setAttribute('aria-busy','true');
 const timer=setTimeout(()=>{if(done)return;el.dataset.systLoading=kind;observer?.observe(el);if(!observer)el.classList.add('syst-loading-visible');},150);
 const end=()=>{if(done)return;done=true;clearTimeout(timer);observer?.unobserve(el);delete el.dataset.systLoading;el.classList.remove('syst-loading-visible');el.removeAttribute('aria-busy');if(states.get(el)?.end===end)states.delete(el);};
 states.set(el,{end});return end;
}
window.SystLoading={begin};
if(root.dataset.systBoot!=='loading')return;
const locked=[];
let finished=false,failed=false;
const isPending=()=>!finished&&root.dataset.systBoot==='loading';
function finish(reason='ready'){
 if(!isPending()||!window.SystBootStylesReady?.())return;
 finished=true;clearTimeout(window.__systBootDeadline);
 for(const el of locked){el.inert=false;el.removeAttribute('data-syst-boot-inert');}
 const overlay=document.getElementById('syst-boot');
 const focused=overlay?.contains(document.activeElement);
 root.dataset.systBootResult=reason;root.dataset.systBoot='revealing';
 overlay?.setAttribute('aria-hidden','true');if(overlay)overlay.inert=true;
 if(focused){const target=document.getElementById('principal');target?.setAttribute('tabindex','-1');target?.focus({preventScroll:true});}
 const remove=()=>{if(root.dataset.systBoot==='revealing')delete root.dataset.systBoot;overlay?.remove();};
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)remove();
 else{overlay?.addEventListener('transitionend',remove,{once:true});setTimeout(remove,400);}
 window.dispatchEvent(new CustomEvent('syst:boot-ready',{detail:{reason}}));
}
window.SystBoot={finish,get pending(){return isPending();},get failed(){return failed;}};
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
async function waitUntil(check,limit){
 const end=performance.now()+limit;
 while(isPending()&&!check()&&performance.now()<end)await delay(50);
 return Boolean(check());
}
function imageReady(img){
 return new Promise(resolve=>{
  const done=()=>{img.removeEventListener('load',done);img.removeEventListener('error',done);
   if(img.naturalWidth&&img.decode)img.decode().catch(()=>{}).then(resolve);else resolve();};
  img.addEventListener('load',done);img.addEventListener('error',done);
  if(img.complete)done();
 });
}
function visibleImages(){
 return [...document.querySelectorAll('body > header img,.hero img')]
  .filter(img=>!img.classList.contains('seasonal-decoration')&&Boolean(img.getAttribute('src')||img.getAttribute('srcset')));
}
async function stableHero(){
 const hero=document.querySelector('.hero'),scene=document.getElementById('hero-scene');
 let previous='',stable=0;
 for(let n=0;n<24&&isPending();n++){
  await frame();
  const h=hero?.getBoundingClientRect(),s=scene?.getBoundingClientRect();
  const key=[h?.width,h?.height,s?.width,s?.height].map(v=>Math.round((v||0)*10)).join(',');
  stable=key===previous?stable+1:0;previous=key;
  if(stable>=3)return true;
 }
 return false;
}
async function prepare(){
 try{
  if(!await waitUntil(()=>window.SystBootStylesReady?.(),12000)){
   failed=true;clearTimeout(window.__systBootDeadline);window.SystBootFail?.();return;
  }
  const sceneReady=await waitUntil(()=>Boolean(window.SystHeroScene)||document.querySelector('#hero-scene[data-fallback="true"]')||!document.querySelector('#hero-scene'),4000);
  if(!isPending())return;
  let degraded=!sceneReady;
  if(!sceneReady)root.dataset.systScene='fallback';
  // Give the initial seasonal scene a short opportunity to finish preparing.
  // Slow clock requests never hold the page indefinitely.
  if(await waitUntil(()=>Boolean(window.SystSeasonalInitial),1000)){
   await Promise.race([window.SystSeasonalInitial,delay(2500)]);
  }
  if(!isPending())return;
  const images=visibleImages();
  const assets=Promise.all(images.map(imageReady));
  await Promise.race([Promise.all([assets,document.fonts?.ready||Promise.resolve()]),delay(4000)]);
  if(!isPending())return;
  // Keep the chosen typography stable if the optional font arrives later.
  const manropeLoaded=document.fonts&&[...document.fonts].some(font=>
   font.family.replace(/['"]/g,'').toLowerCase()==='manrope'&&font.status==='loaded');
  if(!manropeLoaded)root.dataset.systHeroFont='system';
  for(const img of images){
   if(!img.complete){
    degraded=true;img.style.visibility='hidden';
    const show=()=>{img.style.removeProperty('visibility');img.removeEventListener('load',show);img.removeEventListener('error',show);};
    img.addEventListener('load',show);img.addEventListener('error',show);
    if(img.complete)show();
   }
  }
  if(!await stableHero())degraded=true;
  if(!isPending())return;
  // Resize and draw using the final hero dimensions, after fonts and theme.
  if(window.SystHeroScene){
   try{if(!window.SystHeroScene.warmUp()){degraded=true;root.dataset.systScene='fallback';}}
   catch(error){degraded=true;root.dataset.systScene='fallback';console.warn('[Syst boot] Hero:',error);}
  }
  await frame();await frame();
  finish(degraded?'partial':'ready');
 }catch(error){
  console.warn('[Syst boot]',error);
  if(window.SystBootStylesReady?.())finish('partial');
  else{failed=true;window.SystBootFail?.();}
 }
}
for(const el of document.querySelectorAll('body > header,body > main,body > footer,body > .skip')){
 if(!el.inert){el.inert=true;el.setAttribute('data-syst-boot-inert','');locked.push(el);}
}
void prepare();
})();