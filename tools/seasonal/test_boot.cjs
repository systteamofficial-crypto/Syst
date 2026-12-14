/* Deterministic startup state tests. DOM and time are mocked; no browser/GPU. */
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../../js/seasonal/loading.js'),'utf8');
const flush=()=>new Promise(r=>setImmediate(r));
const deferred=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});return {promise,resolve,reject};};
function setup(){
 const timers=new Map(),listeners=new Map(),emitted=[];let id=0,warmed=0;
 const root={dataset:{systBoot:'loading'}};
 function element(){const events={};return {inert:false,attrs:{},hidden:true,removed:false,addEventListener(k,v){events[k]=v;},removeEventListener(k){delete events[k];},trigger(k){events[k]?.();},setAttribute(k,v){this.attrs[k]=v;},removeAttribute(k){delete this.attrs[k];},contains(){return false;},remove(){this.removed=true;}};}
 const main=element(),header=element(),footer=element(),skip=element(),overlay=element(),msg=element(),button=element();
 const image=element(),decoded=deferred(),font=deferred();Object.assign(image,{loading:'lazy',complete:false,naturalWidth:100,closest:()=>null,currentSrc:'asset.webp',decode:()=>decoded.promise});
 const nodes={'syst-boot':overlay,'syst-boot-message':msg,'syst-boot-skip':button,principal:main};
 const document={documentElement:root,readyState:'interactive',activeElement:main,images:[image],fonts:{ready:font.promise},getElementById:k=>nodes[k],querySelectorAll:()=>[header,main,footer,skip],addEventListener:(k,v)=>listeners.set(k,v)};
 const window={__systBootDeadline:0,matchMedia:()=>({matches:true}),dispatchEvent:e=>emitted.push(e),SystHeroScene:{warmUp(){warmed++;}}};
 const setTimeout=(cb,delay)=>{timers.set(++id,{cb,delay});return id;};
 const runTimer=delay=>{for(const [key,t] of [...timers])if(t.delay===delay){timers.delete(key);t.cb();}};
 vm.runInNewContext(source,{window,document,Promise,WeakMap,Map,setTimeout,clearTimeout:i=>timers.delete(i),requestAnimationFrame:cb=>cb(),CustomEvent:class{constructor(type,opts){this.type=type;this.detail=opts.detail;}},console});
 return {window,root,main,header,footer,overlay,image,decoded,font,button,emitted,runTimer,fireDOMContentLoaded:()=>listeners.get('DOMContentLoaded')(),get warmed(){return warmed;}};
}
(async()=>{
 // Registration is allowed throughout deferred scripts and DOMContentLoaded.
 const x=setup(),clock=deferred(),reviews=deferred();x.window.SystBoot.track('seasonal',clock.promise);
 x.runTimer(0);assert.equal(x.main.inert,false,'must wait for DOMContentLoaded');
 x.fireDOMContentLoaded();x.window.SystBoot.track('reviews',reviews.promise);x.runTimer(0);await flush();
 assert(x.main.inert);assert.equal(x.root.dataset.systBoot,'loading');
 clock.resolve();await flush();assert.equal(x.root.dataset.systBoot,'loading','reviews still pending');
 reviews.resolve();await flush();assert.equal(x.image.loading,'eager');
 x.image.complete=true;x.image.trigger('load');x.font.resolve();await flush();assert.equal(x.root.dataset.systBoot,'loading','image decode still pending');
 x.decoded.resolve();await flush();assert.equal(x.root.dataset.systBootResult,'ready');assert.equal(x.warmed,1);assert.equal(x.main.inert,false);assert(x.overlay.removed);assert.equal(x.emitted.length,1);
 // Failed resources are terminal, not an endless spinner.
 const y=setup(),bad=deferred();y.window.SystBoot.track('api',bad.promise);y.fireDOMContentLoaded();y.runTimer(0);bad.reject(Error('API unavailable'));await flush();y.image.naturalWidth=0;y.image.complete=true;y.image.trigger('error');y.font.resolve();await flush();assert.equal(y.root.dataset.systBootResult,'partial');assert.equal(y.main.inert,false);
 // Slow startup can be skipped; late completion must not re-lock or reveal twice.
 const z=setup(),slow=deferred();z.window.SystBoot.track('slow',slow.promise);z.fireDOMContentLoaded();z.runTimer(0);z.runTimer(8000);assert.equal(z.button.hidden,false);z.button.trigger('click');assert.equal(z.root.dataset.systBootResult,'skipped');assert(!z.main.inert);slow.resolve();await flush();assert.equal(z.emitted.length,1);
 const t=setup();t.window.SystBoot.track('never',new Promise(()=>{}));t.fireDOMContentLoaded();t.runTimer(0);t.window.SystBoot.finish('timeout');assert.equal(t.root.dataset.systBootResult,'timeout');assert(!t.main.inert);assert(t.overlay.removed);
 console.log('PASS: defer order, registration, atomic dependency gate, eager images, decode/fonts, warm-up, error recovery, skip, timeout and idempotency.');
})().catch(e=>{console.error(e);process.exitCode=1;});
