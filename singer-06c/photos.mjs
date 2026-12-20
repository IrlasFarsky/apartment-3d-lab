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

const keys='porchF porchS porchU porchN porchR bigW bigE bigN bigNW bigS smallN dnJoint smallW smallE smallS potK sw'.split(' ')
await size(1180,760);
for(let [prefix,query] of [['old','?prior'],['new','']]){
 if(process.argv[3]&&process.argv[3]!==prefix)continue
 await c('Page.navigate',{url:base+query});await wait(600)
 for(let i=0;i<80;i++){if(await ev("document.documentElement?.dataset.ready"))break;await wait(250)}
 await ev("document.body.style.overflow='hidden';stage.classList.add('shot')");await wait(400)
 for(let [i,k] of keys.entries()){
 if(process.argv[4]&&!process.argv[4].split(',').includes(String(i)))continue
 await ev(k==='sw'?'post.click();sw.click()':"joint.value='"+k+"';joint.onchange()")
 await shot(prefix+i)
 }
 console.log(prefix)
}
ws.close()}finally{child.kill()}
