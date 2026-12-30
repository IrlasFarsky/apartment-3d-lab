import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import os from 'node:os';import {spawn} from 'node:child_process';
const root=process.cwd(), remote=process.argv[2];const wait=ms=>new Promise(r=>setTimeout(r,ms));
const host=http.createServer(async(req,res)=>{try{let n=new URL(req.url,'http://localhost').pathname;if(n.endsWith('/'))n+='index.html';const f=path.join(root,n);
 let bytes=await fs.readFile(f).catch(()=>fs.readFile(path.join(root,'SINGER-TRANSFER-01',n)));
 if(['/singer-basement-01-r4/viewer.js','/singer-basement-01-r2/viewer.js'].includes(n))bytes=bytes.toString().replace('window.__walk=walk;', 'window.__walk=walk;window.__r4geometry={data,levels,basement};');
 res.setHeader('Content-Type',{'.html':'text/html; charset=utf-8','.js':'application/javascript','.json':'application/json','.bin':'application/octet-stream','.webp':'image/webp','.png':'image/png'}[path.extname(f)]||'application/octet-stream');res.end(bytes)}catch{res.writeHead(404);res.end()}});
if(!remote)await new Promise(r=>host.listen(0,'127.0.0.1',r));
const url=remote||'http://127.0.0.1:'+host.address().port+'/singer-basement-01-r4/';
const profile=await fs.mkdtemp(path.join(os.tmpdir(),'singer-r4-'));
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
const init=await ev('({ready:document.documentElement.dataset.ready,spawn:__walk.spawnId,door:__walk.cellarDoor.axis,plane:__walk.cellarDoor.plane,clear:__walk.cellarDoor.clear})');console.log('INIT',JSON.stringify(init));
const test=()=>{
 const w=window.__walk,d=w.cellarDoor,X=d.axis;
 let maxPen=0,maxDelta=0,maxDrift=0,minHead=10,headAt=null,crouch=false,stair=false;
 const settle=()=>{for(let i=0;i<40;i++)w.step(.05)};
 function follow(x,z){w.input.keys.add('KeyW');for(let i=0;i<220;i++){
  const dx=x-w.camera.position.x,dz=z-w.camera.position.z,D=Math.hypot(dx,dz);if(D<.011){w.input.clearKeys();return true}
  w.yaw=Math.atan2(-dx,-dz);const y=w.feetY;w.step(Math.min(.05,D/1.5));
  maxPen=Math.max(maxPen,w.collider.checkOverlap(w.camera.position.x,w.camera.position.z,w.feetY));maxDelta=Math.max(maxDelta,Math.abs(w.feetY-y));
  if(stair){maxDrift=Math.max(maxDrift,Math.abs(w.camera.position.x-X));crouch||=w.crouched;let l=1.85,h=4;for(let j=0;j<12;j++){let v=(l+h)/2;if(w.collider.checkOverlap(w.camera.position.x,w.camera.position.z,w.feetY,.3,true,v)>0)h=v;else l=v;}if(l<minHead){minHead=l;headAt=[w.camera.position.x,w.camera.position.z,w.feetY]};}
 }w.input.clearKeys();return false}
 const failAt=(qs)=>{for(const q of qs)if(!follow(...q))return {q,at:w.camera.position.toArray(),feet:w.feetY};return null};
 window.__r4follow=follow;
 const approach=failAt([[15.1,9.26],[10.5,9.26],[7.6,9.1],[X,9.55]]);
 const closed=w.collider.moveHorizontal(X,9.55,0,1.8,0);
 const inter=w.interact();settle();const open=d.angle;
 const route=[];for(let z=9.55;z<=15.24;z+=.055)route.push(z);route.push(15.24);
 stair=true;const down=failAt(route.map(z=>[X,z])),bottom=w.feetY;
 const up=down?null:failAt(route.slice().reverse().map(z=>[X,z])),top=w.feetY;stair=false;
 const close=w.interact();settle();const closedAngle=d.angle;
 const kitchen=failAt([[3.2,9.55],[3.2,10.96],[3.15,11.7],[3.2,10.96],[3.2,9.55],[X,9.55]]);
 const oldFloor=w.grounding?.findSupportY?.(5.1,9.85,.1,-.4)??null;
 // Actual closed-door approach from below, through the coal room.
 w.setSpawn('basement');
 const toCoal=failAt([[7.65,9.45],[7.25,9.45],[7.25,11.16],[8.55,11.16],[8.55,15.2],[X,15.2]]);
 let fromBelow=null,reopened=false,returnAngle=0;
 if(!toCoal){
  stair=true;
  for(let z=15.2;z>=9.55;z-=.045){
   if(!reopened&&d.isPlayerInRange(w.camera.position.x,w.camera.position.z,w.feetY)){reopened=w.interact();settle();returnAngle=d.angle}
   if(!follow(X,z)){fromBelow={z,at:w.camera.position.toArray(),feet:w.feetY};break}
  }
 }
 const returnTop=w.feetY;stair=false;
 return {approach,closed,inter,open,down,bottom,up,top,close,closedAngle,kitchen,oldFloor,toCoal,reopened,returnAngle,fromBelow,returnTop,maxPen,maxDelta,maxDrift,minHead,headAt,crouch,recoveries:w.recoveries,at:w.camera.position.toArray()};
};
const r=await ev('('+test.toString()+')()');console.log('R4 '+JSON.stringify(r));
const shot=async n=>{await wait(350);const s=await c('Page.captureScreenshot',{format:'png'});await fs.writeFile(path.join(os.tmpdir(),'basement-r4-'+n+'.png'),Buffer.from(s.data,'base64'))};
if(!remote){
 await ev('stage.classList.add("big");walkBar.style.display="none";__walk.yaw=Math.PI;__walk.pitch=-.1;__walk._applyRotation()');await shot('open');
 if(await ev('__walk.cellarDoor.isOpen')){await ev('__walk.interact()');await wait(1100)}await shot('closed');
}
console.log('ERRORS '+JSON.stringify(errors));
if(errors.length||r.approach||!r.closed.collided||!r.inter||Math.abs(r.open-Math.PI/2)>.001||r.down||r.up||r.kitchen||r.toCoal||r.fromBelow||!r.reopened||Math.abs(r.returnAngle-Math.PI/2)>.001||r.closedAngle>.001||Math.abs(r.bottom+2.95)>.001||Math.abs(r.top)>.001||Math.abs(r.returnTop)>.001||r.maxPen>.0001||r.minHead<2.119||r.crouch||r.recoveries||r.maxDrift>.015)throw Error('route or geometry failed');
const routes=await ev(`(()=>{
 const w=__walk,follow=__r4follow,fail=qs=>{for(const q of qs)if(!follow(...q))return {q,at:w.camera.position.toArray()};return null};
 w.setSpawn('kitchen');
 const breakfast=fail([[3.2,11.63],[6.35,11.63],[6.35,15.2],[8.9,15.2],[8.9,12.35]]);
 const breakfastSpawn=w.collider.checkOverlap(8.9,12.35,0);
 const pantry=fail([[9.35,14.73],[10.55,14.73],[11.0,14.73]]);
 const back=fail([[10.55,14.73],[9.35,14.73],[8.9,15.2],[6.35,15.2],[6.35,11.63],[3.2,11.63]]);
 const side=w.collider.moveHorizontal(8.5,13.2,-1.2,0,0);
 const restored=[];
 for(let x=4.05;x<6.9;x+=.22)for(let z=9.4;z<10.36;z+=.17)restored.push(w.grounding.findSupportY(x,z,.1,-.4));
 w.setSpawn('hall');
 const guest=fail([[15.1,9.26],[10.5,9.26],[7.6,9.0],[3.75,9.0],[3.75,7.50],[3.75,9.0]]);
 // Main door at the existing tested safe location, then interact through UI.
 w.setSpawn('hall');w.camera.position.set(20.3,1.7,9.55);w.feetY=0;w.visualEyeY=1.7;w.lastSafePos={x:20.3,feetY:0,z:9.55};
 const a=w.interact();for(let i=0;i<40;i++)w.step(.05);const b=w.door.angle;const cc=w.interact();for(let i=0;i<40;i++)w.step(.05);
 return {breakfast,breakfastSpawn,pantry,back,side,restored:restored.every(y=>Math.abs(y)<1e-6),guest,main:{a,b,c:cc,closed:w.door.angle}};
})()`);
console.log('ROOMS '+JSON.stringify(routes));
if(routes.breakfast||routes.pantry||routes.back||routes.guest||routes.breakfastSpawn>.0001||!routes.side.collided||routes.side.x<8.2485||!routes.restored||!routes.main.a||Math.abs(routes.main.b+Math.PI/2)>.001||!routes.main.c||Math.abs(routes.main.closed)>.001)throw Error('adjacent rooms');
await ev('spawnHall.click();stage.classList.add("big");walkBar.style.display=""');
await wait(250);
async function tap(id){
 const p=await ev(`(()=>{const r=document.getElementById(${JSON.stringify(id)}).getBoundingClientRect();const x=r.x+r.width/2,y=r.y+r.height/2;return {x,y,hit:document.elementFromPoint(x,y)?.id}})()`);
 if(p.hit!==id)throw Error('touch target '+JSON.stringify(p));
 await c('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:p.x,y:p.y,id:1}]});
 await c('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await wait(180);
}
await ev(`(()=>{const w=__walk;w.setSpawn('hall');for(const q of [[15.1,9.26],[10.5,9.26],[7.6,9.1],[7.3406,9.55]])if(!__r4follow(...q))throw Error('mobile door approach')})()`);
await wait(300);const initialDoor=await ev('__walk.cellarDoor.isOpen');await tap('doorAction');
await ev('(()=>{for(let i=0;i<40;i++)__walk.step(.05)})()');
if(!await ev('__walk.cellarDoor.isOpen!=='+initialDoor+'&&Math.abs(__walk.cellarDoor.angle-('+initialDoor+'?0:Math.PI/2))<.001'))throw Error('mobile door click');
console.log('DOOR TOUCH PASS');
await tap('spawnBasement');if(!await ev('__walk.spawnId==="basement"&&Math.abs(__walk.feetY+2.95)<.001'))throw Error('basement touch');
await tap('spawnBreakfast');if(!await ev('__walk.spawnId==="breakfast"&&__walk.collider.checkOverlap(__walk.camera.position.x,__walk.camera.position.z,__walk.feetY)<.0001'))throw Error('breakfast touch');
const gesture=await ev(`(()=>{const q=document.getElementById('lookPad').getBoundingClientRect(),s=document.getElementById('stickMove').getBoundingClientRect();return {x:q.x+q.width*.68,y:q.y+q.height*.35,sx:s.x+s.width/2,sy:s.y+s.height/2,yaw:__walk.yaw,at:__walk.camera.position.toArray()}})()`);
await c('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:gesture.x,y:gesture.y,id:1},{x:gesture.sx,y:gesture.sy,id:2}]});
await c('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:gesture.x+35,y:gesture.y+12,id:1},{x:gesture.sx,y:gesture.sy-22,id:2}]});
await wait(400);const result=await ev('({yaw:__walk.yaw,at:__walk.camera.position.toArray(),forward:__walk.touch.moveY})');
await c('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
if(Math.abs(result.yaw-gesture.yaw)<.03||Math.hypot(result.at[0]-gesture.at[0],result.at[2]-gesture.at[2])<.025||result.forward<.1)throw Error('touch look/move '+JSON.stringify(result));
console.log('MOBILE PASS '+JSON.stringify(result));
if(!remote){
await c('Emulation.setTouchEmulationEnabled',{enabled:false});await c('Emulation.setDeviceMetricsOverride',{width:1200,height:800,mobile:false,deviceScaleFactor:1});
await wait(250);
await ev(`(()=>{const w=__walk;w.setSpawn('hall');for(const q of [[15.1,9.26],[10.5,9.26],[7.6,9.1],[7.3406,9.05]])if(!__r4follow(...q))throw Error('visual approach');w.yaw=Math.PI;w.pitch=-.12;w._applyRotation();if(w.cellarDoor.isOpen){w.interact();for(let i=0;i<40;i++)w.step(.05)} })()`);
if(!remote)await shot('desktop-closed');
await ev(`(()=>{const w=__walk;if(!__r4follow(7.3406,9.55))throw Error('approach');if(!w.cellarDoor.isOpen){w.interact();for(let i=0;i<40;i++)w.step(.05)}w.yaw=Math.PI;w.pitch=-.23;w._applyRotation()})()`);
if(!remote)await shot('desktop-open');
await ev(`(()=>{const w=__walk;__r4follow(7.3406,11.35);w.yaw=0;w.pitch=0;w._applyRotation()})()`);
if(!remote)await shot('inside');
await ev('spawnBreakfast.click();__walk.yaw=0;__walk.pitch=-.06;__walk._applyRotation()');
if(!remote)await shot('breakfast-day');
await ev('lightMode.value="evening";lightMode.dispatchEvent(new Event("change"))');await wait(500);
if(!remote)await shot('breakfast-evening');
}
const state=await ev('({error:view.getContext("webgl2").getError(),width:document.documentElement.scrollWidth})');
console.log('WEBGL '+JSON.stringify(state));if(state.error||errors.length)throw Error('WebGL '+JSON.stringify(errors));
if(remote&&process.argv[3]){
 const latest=url.replace('singer-basement-01-r4/','latest/'),candidate=process.argv[3];
 async function ready(version){for(let i=0;i<120;i++){if(await ev('document.documentElement?.dataset.publishedVersion==='+JSON.stringify(version)+' && window.__walk?.spawnId==="hall"'))return;await wait(250)}throw Error('Latest not ready '+version)}
 await c('Page.navigate',{url:latest+'?hall'});
 await ready('BASEMENT-01-R2');console.log('PROMOTE READY');
 let ok=false;for(let i=0;i<180;i++){try{if((await (await fetch(latest+'release.json?fresh='+Date.now(),{cache:'no-store'})).json()).commit===candidate){ok=true;break}}catch{}await wait(2000)}
 if(!ok)throw Error('Promotion timeout');
 await c('Page.reload',{ignoreCache:false});
 await ready('BASEMENT-01-R4');
 const info=await ev('({url:location.href,commit:document.documentElement.dataset.publishedCommit,version:document.documentElement.dataset.publishedVersion,axis:__walk.cellarDoor.axis,clear:__walk.cellarDoor.clear,error:view.getContext("webgl2").getError()})');
 if(info.url!==latest+'?hall'||info.commit!==candidate||info.axis!==7.3406||info.clear!==.86||info.error||errors.length)throw Error('Latest identity '+JSON.stringify(info)+' '+JSON.stringify(errors));
 console.log('LATEST PASS '+JSON.stringify(info));
}
}finally{ws?.close();chrome.kill();if(!remote)host.close();await wait(500);await fs.rm(profile,{recursive:true,force:true}).catch(()=>{})}



