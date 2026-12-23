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
let finished=false;
const isPending=()=>!finished&&root.dataset.systBoot==='loading';
function finish(reason='ready'){
 if(!isPending())return;
 finished=true;clearTimeout(window.__systBootDeadline);clearTimeout(window.__systBootSkipTimer);
 for(const el of locked){el.inert=false;el.removeAttribute('data-syst-boot-inert');}
 const overlay=document.getElementById('syst-boot');
 const focused=overlay?.contains(document.activeElement);
 root.dataset.systBootResult=reason;root.dataset.systBoot='revealing';
 overlay?.setAttribute('aria-hidden','true');if(overlay)overlay.inert=true;
 if(focused){const target=document.getElementById('principal');target?.setAttribute('tabindex','-1');target?.focus({preventScroll:true});}
 const remove=()=>{if(root.dataset.systBoot==='revealing')delete root.dataset.systBoot;overlay?.remove();};
 if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)remove();else{overlay?.addEventListener('transitionend',remove,{once:true});setTimeout(remove,400);}
 window.dispatchEvent(new CustomEvent('syst:boot-ready',{detail:{reason}}));
}
window.SystBoot={finish,get pending(){return isPending();}};
function waitForImage(img){
 return new Promise(resolve=>{
  let settled=false;
  const complete=()=>{if(settled)return;settled=true;img.removeEventListener('load',complete);img.removeEventListener('error',complete);if(img.naturalWidth&&typeof img.decode==='function')Promise.resolve().then(()=>img.decode()).catch(()=>{}).then(resolve);else resolve();};
  img.addEventListener('load',complete);img.addEventListener('error',complete);
  if(img.complete)complete();
 });
}
async function prepare(){
 if(!isPending())return;
 try{
  // Let the skeleton paint even on a warm cache. Only initial header/hero
  // assets count; remote, seasonal, below-fold and API work is independent.
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  if(!isPending())return;
  const images=[...document.querySelectorAll('body > header img,.hero img')].filter(img=>{
   if(img.loading==='lazy'||img.classList.contains('seasonal-decoration'))return false;
   const src=img.currentSrc||img.getAttribute('src')||img.getAttribute('srcset');
   if(!src)return false;
   try{return new URL(src,document.baseURI).origin===location.origin;}catch{return false;}
  });
  await Promise.race([
   Promise.all([document.fonts?.ready||Promise.resolve(),...images.map(waitForImage)]),
   new Promise(resolve=>setTimeout(resolve,1200))
  ]);
  if(!isPending())return;
  try{window.SystHeroScene?.warmUp?.();}catch(error){console.warn('[Syst boot] Hero warm-up:',error);}
  await new Promise(resolve=>setTimeout(()=>requestAnimationFrame(resolve),180));
  if(isPending())finish('ready');
 }catch(error){console.warn('[Syst boot] Startup degraded:',error);finish('partial');}
}
function start(){
 if(!isPending())return;
 for(const el of document.querySelectorAll('body > header,body > main,body > footer,body > .skip')){if(!el.inert){el.inert=true;el.setAttribute('data-syst-boot-inert','');locked.push(el);}}
 // Let the deferred visual modules initialize; never await their network requests.
 setTimeout(prepare,0);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
