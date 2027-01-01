import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import os from 'node:os';import {spawn} from 'node:child_process';
const root=process.cwd(), remote=process.argv[2];const wait=ms=>new Promise(r=>setTimeout(r,ms));
const host=http.createServer(async(req,res)=>{try{let n=new URL(req.url,'http://localhost').pathname;if(n.endsWith('/'))n+='index.html';const f=path.join(root,n);res.setHeader('Content-Type',{'.html':'text/html; charset=utf-8','.js':'application/javascript','.json':'application/json','.md':'text/plain; charset=utf-8'}[path.extname(f)]||'application/octet-stream');res.end(await fs.readFile(f))}catch{res.writeHead(404);res.end()}});
if(!remote)await new Promise(r=>host.listen(0,'127.0.0.1',r));
const url=remote||'http://127.0.0.1:'+host.address().port+'/singer-secret-00b/';
const profile=await fs.mkdtemp(path.join(os.tmpdir(),'secret-00b-'));
const chrome=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--enable-unsafe-swiftshader','--remote-debugging-port=0','--user-data-dir='+profile,'--window-size=1280,900','about:blank'],{stdio:'ignore',windowsHide:true});
let ws;
try{let port;for(let i=0;i<60&&!port;i++){await wait(250);try{port=(await fs.readFile(path.join(profile,'DevToolsActivePort'),'utf8')).split(/\r?\n/)[0]}catch{}}
const [page]=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();ws=new WebSocket(page.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);
let id=0;const c=(method,params={})=>new Promise((resolve,reject)=>{const n=++id;const f=e=>{const p=JSON.parse(e.data);if(p.id!==n)return;ws.removeEventListener('message',f);p.error?reject(p.error):resolve(p.result)};ws.addEventListener('message',f);ws.send(JSON.stringify({id:n,method,params}))});
const ev=async expression=>{const r=await c('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.result.description);return r.result.value};
const errors=[];ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.method==='Runtime.exceptionThrown'||(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error'))errors.push(JSON.stringify(m.params).slice(0,600))});
await c('Runtime.enable');await c('Page.enable');await c('Emulation.setDeviceMetricsOverride',{width:1280,height:900,mobile:false,deviceScaleFactor:1});
await c('Page.navigate',{url});for(let i=0;i<100;i++){if(await ev('document.documentElement?.dataset.ready==="true"'))break;await wait(350)}
if(!await ev('!!window.__concept'))throw Error('not ready '+errors.join('|'));
const snap=async name=>{await wait(300);const s=await c('Page.captureScreenshot',{format:'png'});await fs.writeFile(path.join(os.tmpdir(),'secret00b-'+name+'.png'),Buffer.from(s.data,'base64'))};
for(const view of ['plan1','plan0','plan2','plan3','sectionX','sectionZ','cut']){
 const r=await ev('document.querySelector(\'[data-view="'+view+'"]\').click();[__concept.state.view,document.querySelector("#drawing").querySelectorAll("path,rect,line,polygon,text").length]');
 if(r[0]!==view||view!=='cut'&&r[1]<2)throw Error('view '+JSON.stringify(r));if(!remote&&['plan1','plan0','sectionZ'].includes(view))await snap(view)
}
for(const [id,p] of [['shelf','library'],['vault','vault'],['north','cabinet'],['south','store']]){
 await ev('document.querySelector(\'[data-preset="'+p+'"]\').click()');
 if(!remote)await snap(p+'-closed');
 await ev('document.getElementById("'+id+'").click()');
 if(!await ev('__concept.state.open.'+id+' && __concept.renderer.info.render.triangles>100'))throw Error('door '+id);
 if(!remote)await snap(p+'-open');
}
for(const p of ['landing','below','cabinetInterior','storeInterior','overview']){await ev('document.querySelector(\'[data-preset="'+p+'"]\').click()');if(!remote)await snap(p)}
const r=await ev('({rows:__concept.rows.length,triangles:__concept.rows.reduce((s,r)=>s+r.pts.length/9,0),checks:__concept.meta.proposal.checks.length,error:__concept.renderer.getContext().getError()})');console.log('DATA '+JSON.stringify(r));if(r.rows!==177||r.error)throw Error('data');
await ev('concept.click()');if(!await ev('!__concept.state.concept'))throw Error('base toggle');await ev('concept.click()');
await c('Emulation.setDeviceMetricsOverride',{width:390,height:844,mobile:true,deviceScaleFactor:1});await c('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});await wait(300);
const b=await ev('document.querySelector(\'[data-preset="library"]\').getBoundingClientRect().toJSON()');await c('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2}]});await c('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await wait(300);
if(!await ev('__concept.state.preset==="library" && document.documentElement.scrollWidth<=innerWidth'))throw Error('mobile');
if(!remote)await snap('phone');
console.log('MOBILE PASS; ERRORS '+JSON.stringify(errors));if(errors.length)throw Error(errors.join('|'));
}finally{ws?.close();chrome.kill();if(!remote)host.close();await wait(500);await fs.rm(profile,{recursive:true,force:true}).catch(()=>{})}

