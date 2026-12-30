import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import os from 'node:os';import {spawn} from 'node:child_process';
const root=process.cwd(), remote=process.argv[2];const wait=ms=>new Promise(r=>setTimeout(r,ms));
const host=http.createServer(async(req,res)=>{try{let n=new URL(req.url,'http://localhost').pathname;if(n.endsWith('/'))n+='index.html';const f=path.join(root,n);
 let bytes=await fs.readFile(f).catch(()=>fs.readFile(path.join(root,'SINGER-TRANSFER-01',n)));
 res.setHeader('Content-Type',{'.html':'text/html; charset=utf-8','.js':'application/javascript','.json':'application/json','.bin':'application/octet-stream','.webp':'image/webp','.png':'image/png'}[path.extname(f)]||'application/octet-stream');res.end(bytes)}catch{res.writeHead(404);res.end()}});
if(!remote)await new Promise(r=>host.listen(0,'127.0.0.1',r));
const url=remote||'http://127.0.0.1:'+host.address().port+'/singer-ui-01/';
const profile=await fs.mkdtemp(path.join(os.tmpdir(),'singer-ui01-'));
const chrome=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--enable-unsafe-swiftshader','--remote-debugging-port=0','--user-data-dir='+profile,'--window-size=390,844','about:blank'],{stdio:'ignore',windowsHide:true});
let ws;
try{let port;for(let i=0;i<80&&!port;i++){await wait(250);try{port=(await fs.readFile(path.join(profile,'DevToolsActivePort'),'utf8')).split(/\r?\n/)[0]}catch{}}
const [page]=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();ws=new WebSocket(page.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);
let id=0;const c=(method,params={})=>new Promise((resolve,reject)=>{const n=++id;const f=e=>{const p=JSON.parse(e.data);if(p.id!==n)return;ws.removeEventListener('message',f);p.error?reject(p.error):resolve(p.result)};ws.addEventListener('message',f);ws.send(JSON.stringify({id:n,method,params}))});
const ev=async expression=>{const r=await c('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.result.description);return r.result.value};
const errors=[];ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.method==='Runtime.exceptionThrown'||(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error'))errors.push(JSON.stringify(m.params).slice(0,800))});
await c('Runtime.enable');await c('Page.enable');await c('Network.enable');await c('Emulation.setDeviceMetricsOverride',{width:390,height:844,mobile:true,deviceScaleFactor:1});await c('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
await c('Page.navigate',{url:url+'?hall'});
for(let i=0;i<120;i++){if(await ev('document.documentElement?.dataset.ready && window.__walk?.active'))break;await wait(250)}
if(!await ev('!!window.__walk?.active'))throw Error('not ready '+errors.join('|'));
async function tap(id){
 const p=await ev(`(()=>{const e=document.getElementById(${JSON.stringify(id)});const r=e.getBoundingClientRect();const x=r.x+r.width/2,y=r.y+r.height/2;return {x,y,hit:document.elementFromPoint(x,y)?.id}})()`);
 if(p.hit!==id)throw Error('touch target '+id+' '+JSON.stringify(p));
 await c('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:p.x,y:p.y,id:1}]});
 await c('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await wait(150);
}
await ev('stage.classList.add("big")');await wait(300);
for(const [width,height] of [[390,844],[844,390]]){
 await c('Emulation.setDeviceMetricsOverride',{width,height,mobile:true,deviceScaleFactor:1});await wait(350);
 if(!await ev('roomMenu.hidden && roomMenuToggle.getAttribute("aria-expanded")==="false"'))throw Error('initial menu');
 const before=await ev('__walk.camera.position.toArray()');
 await tap('roomMenuToggle');
 if(!await ev('!roomMenu.hidden && roomMenu.querySelectorAll(".roomGrid button").length===23'))throw Error('menu count');
 const dimensions=await ev('(()=>{const r=roomMenu.getBoundingClientRect(),s=stage.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom,stage:s.toJSON(),scroll:roomMenu.querySelector(".roomMenuList").scrollHeight>roomMenu.querySelector(".roomMenuList").clientHeight}})()');
 if(dimensions.x<0||dimensions.y<0||dimensions.right>width+.1||dimensions.bottom>height+.1)throw Error('overflow '+JSON.stringify(dimensions));
 if(!remote){const shot=await c('Page.captureScreenshot',{format:'png'});await fs.writeFile(path.join(os.tmpdir(),'ui01-'+width+'-menu.png'),Buffer.from(shot.data,'base64'))}
  const listRect=await ev('document.querySelector(".roomMenuList").getBoundingClientRect().toJSON()');
 const px=listRect.x+listRect.width*.48,py=listRect.y+listRect.height*.83;
 await c('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:px,y:py,id:5}]});
 for(let j=1;j<=6;j++){await c('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:px,y:py-listRect.height*.57*j/6,id:5}]});await wait(30)}
 await c('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await wait(300);
 const scrolled=await ev('document.querySelector(".roomMenuList").scrollTop');if(scrolled<10)throw Error('touch scroll '+scrolled);
 console.log('SCROLL PASS '+scrolled);await ev('document.querySelector(".roomMenuList").scrollTop=0');
await tap('roomMenuClose');if(!await ev('roomMenu.hidden && JSON.stringify(__walk.camera.position.toArray())==='+JSON.stringify(JSON.stringify(before))))throw Error('close moved');
 await tap('roomMenuToggle');await tap('spawnBasement');
 if(!await ev('roomMenu.hidden && __walk.spawnId==="basement" && Math.abs(__walk.feetY+2.95)<.001'))throw Error('basement');
 await tap('roomMenuToggle');await ev('spawnBreakfast.scrollIntoView({block:"nearest"})');await tap('spawnBreakfast');
 if(!await ev('roomMenu.hidden && __walk.spawnId==="breakfast"'))throw Error('breakfast');
 await tap('spawnCellarEntry');const spawn=await ev('({id:__walk.spawnId,at:__walk.camera.position.toArray(),feet:__walk.feetY,yaw:__walk.yaw,pen:__walk.collider.checkOverlap(__walk.camera.position.x,__walk.camera.position.z,__walk.feetY),range:__walk.nearDoor()===__walk.cellarDoor})');
 if(spawn.id!=='cellarEntry'||spawn.pen||!spawn.range||Math.abs(Math.abs(spawn.yaw)-Math.PI)>.001||spawn.feet!==0)throw Error('entry '+JSON.stringify(spawn));
 if(!remote){const shot=await c('Page.captureScreenshot',{format:'png'});await fs.writeFile(path.join(os.tmpdir(),'ui01-'+width+'-closed.png'),Buffer.from(shot.data,'base64'))}
 console.log('UI PASS '+width+'x'+height+' '+JSON.stringify(dimensions)+' '+JSON.stringify(spawn));
 await ev('stage.classList.remove("big")');await wait(250);
 await tap('roomMenuToggle');await tap('roomMenuClose');if(!await ev('roomMenu.hidden'))throw Error('embedded close');
 await ev('stage.classList.add("big")');await wait(250);console.log('EMBEDDED PASS '+width+'x'+height);
}
await tap('doorAction');
const route=await ev(`(()=>{
const w=__walk,d=w.cellarDoor;
for(let i=0;i<40;i++)w.step(.05);
const open=d.angle;let pen=0,crouch=false;
function follow(x,z){w.input.keys.add('KeyW');for(let i=0;i<220;i++){const dx=x-w.camera.position.x,dz=z-w.camera.position.z,D=Math.hypot(dx,dz);if(D<.012){w.input.clearKeys();return true}w.yaw=Math.atan2(-dx,-dz);w.step(Math.min(.05,D/1.5));pen=Math.max(pen,w.collider.checkOverlap(w.camera.position.x,w.camera.position.z,w.feetY));crouch||=w.crouched}w.input.clearKeys();return false}
function path(qs){for(const q of qs)if(!follow(...q))return {q,at:w.camera.position.toArray(),feet:w.feetY};return null}
const down=path([[7.3406,15.24]]),bottom=w.feetY,up=path([[7.3406,9.55]]),top=w.feetY;
w.setSpawn('breakfast');
const fromBreakfast=path([[8.9,15.2],[6.35,15.2],[6.35,11.63],[3.2,11.63],[3.2,10.96],[3.2,9.55],[7.3406,9.55]]);
const doorReach=w.nearDoor()===d;
return {open,down,bottom,up,top,fromBreakfast,doorReach,pen,crouch,recoveries:w.recoveries};
})()`);
console.log('ROUTE '+JSON.stringify(route));if(Math.abs(route.open-Math.PI/2)>.001||route.down||route.up||route.fromBreakfast||!route.doorReach||Math.abs(route.bottom+2.95)>.001||Math.abs(route.top)>.001||route.pen>.0001||route.crouch||route.recoveries)throw Error('route');
console.log('ERRORS '+JSON.stringify(errors));if(errors.length)throw Error('WebGL');
if(remote&&process.argv[3]){
 const latest=url.replace('singer-ui-01/','latest/'),candidate=process.argv[3];
 async function ready(version){for(let i=0;i<120;i++){if(await ev('document.documentElement?.dataset.publishedVersion==='+JSON.stringify(version)+' && window.__walk?.active'))return;await wait(250)}throw Error('Latest not ready '+version)}
 await c('Page.navigate',{url:latest+'?hall'});await ready('BASEMENT-01-R4');console.log('PROMOTE READY');
 let ok=false;for(let i=0;i<180;i++){try{if((await (await fetch(latest+'release.json?fresh='+Date.now(),{cache:'no-store'})).json()).commit===candidate){ok=true;break}}catch{}await wait(2000)}
 if(!ok)throw Error('Promotion timeout');await c('Page.reload',{ignoreCache:false});await ready('UI-01');
 const info=await ev('({url:location.href,commit:document.documentElement.dataset.publishedCommit,version:document.documentElement.dataset.publishedVersion,menu:roomMenu.hidden,error:view.getContext("webgl2").getError()})');
 if(info.url!==latest+'?hall'||info.commit!==candidate||!info.menu||info.error)throw Error('Latest '+JSON.stringify(info));console.log('LATEST PASS '+JSON.stringify(info));
}
}finally{ws?.close();chrome.kill();if(!remote)host.close();await wait(500);await fs.rm(profile,{recursive:true,force:true}).catch(()=>{})}






