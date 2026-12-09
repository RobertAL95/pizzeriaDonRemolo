const {chromium}=require('@playwright/test');
const {spawn}=require('node:child_process');
const {mkdirSync,writeFileSync,readdirSync,statSync}=require('node:fs');
const {join}=require('node:path');
const os=require('node:os');
const assert=require('node:assert/strict');
const origin='http://localhost:3200';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function ready(){for(let i=0;i<100;i++){try{if((await fetch(origin,{signal:AbortSignal.timeout(1000)})).ok)return;}catch{}await sleep(300);}throw Error('Production server not ready');}
function files(dir){return readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(join(dir,e.name)):[join(dir,e.name)]);}
async function main(){
 mkdirSync('benchmark-results',{recursive:true});
 const server=spawn(process.execPath,['node_modules/next/dist/bin/next','start','--port','3200'],{stdio:'inherit'});
 let browser;
 try{
 await ready();browser=await chromium.launch({args:['--enable-precise-memory-info']});
 const samples=[];
 for(let i=0;i<5;i++){
  const context=await browser.newContext({viewport:{width:1365,height:768}});
  const page=await context.newPage();
  await page.addInitScript(()=>{window.__perf={lcp:0,cls:0,long:0};for(const type of ['largest-contentful-paint','layout-shift','longtask']){try{new PerformanceObserver(list=>{for(const e of list.getEntries()){if(type==='largest-contentful-paint')window.__perf.lcp=e.startTime;if(type==='layout-shift'&&!e.hadRecentInput)window.__perf.cls+=e.value;if(type==='longtask')window.__perf.long+=Math.max(0,e.duration-50);}}).observe({type,buffered:true});}catch{}}});
  await page.goto(origin+'/menu/pizzas');
  const button=page.getByRole('button',{name:'Añadir al carrito'}).first();
  await button.waitFor({timeout:30000});await sleep(1500);
  const load=await page.evaluate(()=>{const n=performance.getEntriesByType('navigation')[0];return {lcpMs:window.__perf.lcp,clsObserved:window.__perf.cls,longTaskBlockingMs:window.__perf.long,domContentLoadedMs:n.domContentLoadedEventEnd,loadMs:n.loadEventEnd,jsHeapBytes:performance.memory?.usedJSHeapSize??null,resourceTransferBytes:performance.getEntriesByType('resource').reduce((a,r)=>a+r.transferSize,0)};});
  const started=performance.now();await button.click();await page.getByText('Agregado al carrito').first().waitFor();const addMs=performance.now()-started;
  const nav=performance.now();await page.goto(origin+'/carrito');await page.getByRole('main').waitFor();const navigationMs=performance.now()-nav;
  samples.push({...load,addMs,navigationMs});await context.close();
 }
 const js=files('.next/static').filter(f=>f.endsWith('.js'));
 const report={timestamp:new Date().toISOString(),environment:{node:process.version,platform:os.platform(),cpu:os.cpus()[0]?.model,logicalCpus:os.cpus().length,ramBytes:os.totalmem()},mode:'production local backend; fresh browser context per sample; unthrottled; no Lighthouse score',samples,allEmittedJsBytes:js.reduce((a,f)=>a+statSync(f).size,0),jsFiles:js.length};
 writeFileSync('benchmark-results/frontend.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
 }finally{if(browser)await browser.close();server.kill();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
