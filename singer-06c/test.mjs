import {spawn} from 'node:child_process';
import fs from 'node:fs/promises';
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const dir='work';
await fs.mkdir(dir,{recursive:true});
const child=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--enable-unsafe-swiftshader','--remote-debugging-port=0','--user-data-dir='+process.cwd()+'/'+dir+'/profile-'+process.pid,'--window-size=1440,940','about:blank'],{stdio:'ignore',windowsHide:true});
try {
let port;
for(let i=0;i<80&&!port;i++){await wait(250);try{port=(await fs.readFile(dir+'/profile-'+process.pid+'/DevToolsActivePort','utf8')).split(/\r?\n/)[0]}catch{}}
const [page]=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
const ws=new WebSocket(page.webSocketDebuggerUrl);
await new Promise(r=>ws.onopen=r);
let id=0;
function c(method,params={}){return new Promise((resolve,reject)=>{const n=++id;const listener=e=>{const p=JSON.parse(e.data);if(p.id!==n)return;ws.removeEventListener('message',listener);p.error?reject(p.error):resolve(p.result)};ws.addEventListener('message',listener);ws.send(JSON.stringify({id:n,method,params}));});}
async function ev(expression){const r=await c('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(r.result.description);return r.result.value;}
const base=process.argv[2]; const shoot=process.argv[3]==='shoot';
await c('Runtime.enable');await c('Page.enable');ws.addEventListener('message',e=>{let m=JSON.parse(e.data);if(m.method=='Runtime.exceptionThrown'||m.method=='Runtime.consoleAPICalled'&&m.params.type==='error')console.log(JSON.stringify(m.params).slice(0,480))});
async function size(width,height,mobile=false){await c('Emulation.setDeviceMetricsOverride',{width,height,mobile,deviceScaleFactor:1})}
async function shot(name){await wait(320);let p=await c('Page.captureScreenshot');await fs.writeFile(dir+'/'+name+'.png',Buffer.from(p.data,'base64'))}
await size(390,844,true);await c('Page.navigate',{url:base});
for(let i=0;i<80;i++){if(await ev("document.documentElement?.dataset.ready"))break;await wait(250)}
await shot('mobile')
if(!await ev('document.documentElement.dataset.ready'))throw Error(await ev('document.body.innerText.slice(0,160)'))
console.log(await ev('[innerWidth,document.documentElement.scrollWidth]'))
await c('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:3})
const frame=()=>ev("view.toDataURL().slice(-8000)");let before=await frame(),angle=await ev('needle.style.transform')
for(let [type,x] of [['touchStart',110],['touchMove',148],['touchMove',230],['touchEnd',0]])await c('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y:280}]:[]})
if(before===await frame()||angle===await ev('needle.style.transform'))throw Error('touch/compass');console.log('touch + compass ok')
const click=id=>ev("document.getElementById('"+id+"').click()")
for(let k of ['plus','minus','top','color','holes','wire','ids','lines','full','full'])await click(k);
await ev("window.setmode=i=>{mode.selectedIndex=i;mode.onchange()};setmode(2);setmode(3);setmode(4)")
await ev('sheet.decode()');console.log('historical',await ev('[sheet.naturalWidth,view.getContext("webgl2").getError()]'))

for(let k of ['north','south','east','west']){await click(k);await ev('sheet.decode()')}
await ev("setmode(0)");
for(let k of ['post','entry','gallery','wb','sb','sn','nn','ww','ee','k']){
 const last=await frame();await click(k);if(last===await frame())throw Error('No change: '+k)
}
console.log('mobile detail presets, four sheets',await ev('[innerWidth,document.documentElement.scrollWidth,view.getContext("webgl2").getError()]'))

for(let i=1;i<=32;i++)await ev('joint.selectedIndex='+i+';joint.onchange()');console.log('joint',await ev('[joint.options.length,view.getContext(\'webgl2\').getError()]'));let views='sw se nw ne north south east west loft plan heat long cross stair inside hall fromStair shaft k pots window westG floorOnly gableOnly'.split(' ')
await ev("setmode(0);post.click();sw.click()")
if(shoot){await size(1600,1000);await ev("document.body.style.overflow='hidden';stage.classList.add('shot')");await wait(300)}
for(const [i,k] of views.entries()){
 const im=await frame();await click(k);
 if(i>0&&im===await frame())console.log('same footer',k)
 if(process.argv[3]==='shaft'&&k==='shaft'){await size(1600,1000);await ev("document.body.style.overflow='hidden';stage.classList.add('shot')");await wait(450);await shot('18')}if(shoot)await shot(String(i+1).padStart(2,'0'))
 console.log(k,await ev('[mode.selectedIndex,view.getContext("webgl2").getError()]'))
}
for(let i=0;i<16;i++){
 await ev('setmode('+i+')')
 if(await ev('mode.selectedIndex')!==i)throw Error('mode '+i)
}
if(shoot){await ev('setmode(4)'); for(let [i,k] of ['north','south','east','west'].entries()){await click(k);await ev('sheet.decode()');await shot(String(i+25))}}
console.log('modes ok',await ev('[view.getContext("webgl2").getError(),document.documentElement.scrollWidth]'))
ws.close()}finally{child.kill()}
