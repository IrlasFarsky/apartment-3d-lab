from pathlib import Path
src=Path('../singer-06b')
def read(f):return (src/f).read_text('utf8')
def save(f,s):Path(f).write_text(s,'utf8')
h=read('index.html').replace('06B','06C').replace('ARCH-004 / 006 · Стыки','Стыки и опоры').replace('</style>',"""#compass{position:absolute;right:9px;top:10px;width:44px;height:44px;border:1px solid #244c4855;border-radius:50%;background:#fbfaf1e8;pointer-events:none;color:#173c3d;display:grid;place-items:center;z-index:1}
#needle{font:700 11px system-ui;height:40px;text-align:center;line-height:12px}
#needle:after{content:'';display:block;margin:auto;width:10px;height:24px;clip-path:polygon(50% 0,100% 42%,50% 100%,0 42%);background:linear-gradient(#ac4624 42%,#234b49 42%)}
#stamp{max-width:calc(100% - 70px)}
</style>""").replace('<div id="stamp">','<div id="compass" aria-label="Север по HABS"><div id="needle">С</div></div><div id="stamp">').replace('Одним пальцем','Север условный, по названиям фасадов HABS. Геодезический азимут не установлен. Одним пальцем')
save('index.html',h)
v=read('viewer.js').replace(' const before=false;',""" const prior=opt.has('prior');
 if(!prior&&!oldView&&!opt.has('a')){
  const cuts=await fetch('delta.json').then(r=>r.json());
  for(const [key,ranges] of Object.entries(cuts))
   data.indices[key]=data.indices[key].filter((_,i)=>!ranges.some(([a,b])=>i>=a&&i<b));
 }
 const before=false;""").replace(":'attic.bin'",":prior?'../singer-06b/attic.bin':'attic.bin'").replace(":'06B'",":prior?'06B':'06C'").replace('const tones={','const tones={support:colors.trim,scroll:colors.arch,soffit:colors.trim,').replace(' }else familyGroup(id).add(obj)',""" }else if(id==='soffit'){
   obj.userData={low:true,color:'#ece2cb'};sur.add(obj)
 }else if(['support','scroll'].includes(id)){
   obj.userData.part='porch';levels[0].add(obj)
 }else familyGroup(id).add(obj)""").replace('render.render(scene,cam);',"""render.render(scene,cam);
 const basis=cam.matrixWorld.elements;
 $('needle').style.transform='rotate('+Math.atan2(-basis[0],-basis[2])+'rad)';""").replace('const joins={',"""const joins={
 porchF:['Крыльцо · запад',[.015,.035,1],[4.318,2.77,18.1],4.6,4.6],
 porchS:['Крыльцо · опоры',[.72,-.16,1],[4.318,3.06,17.92],3.7,5.25],
 porchU:['Крыльцо · снизу',[-.88,-.45,1],[4.27,3.06,18],3.4,4.4],
 porchN:['Галерея · угол',[-1,-.28,-.85],[.29,3.79,.29],2,2.65],
 porchR:['Веранда · угол',[1,-.27,.63],[20.87,3.79,17.45],2,2.65],
 bigW:['Запад · вершина',[.28,.14,1],[14.2875,12.79,18.2],1.6,2.65],
 bigE:['Восток · вершина',[-.21,.08,-1],[13.36,12.79,-.85],1.6,2.65],
 bigN:['Север · вершина',[-1,.1,.25],[2.244,12.79,5.486],1.6,2.65],
 bigNW:['Северо-запад · вершина',[-1,.12,-.12],[-.042,12.79,13.2588],1.6,2.65],
 bigS:['Юг · вершина',[1,.16,.13],[22.8,12.79,4.2],1.6,2.65],
 smallN:['Ендова · север',[-1,.07,0],[3.61,10.43,9.293],3.85,4],
 smallW:['Запад · слуховое',[.25,.04,1],[3.17,10.56,16.28],2.65,3],
 smallE:['Восток · слуховое',[-.25,.12,-1],[5.75,10.56,2.35],3.7,4],
 smallS:['Юг · слуховое',[1,.15,.13],[18.28,10.3,9.439],3.4,3.6],
 potK:['К1 · оголовки',[-.12,.1,-1],[13.66,13.94,5.21],1.4,2],
""").replace("(/^(dn|ds)/.test(key)?","(/^porch/.test(key)?'ARCH-008 · ':/^big/.test(key)?'ARCH-009 · ':key==='potK'?'ARCH-010 · ':/^(dn|ds|small)/.test(key)?")
save('viewer.js',v)
save('test.mjs',read('test.mjs').replace('i<=17','i<=32').replace("let before=await frame()","let before=await frame(),angle=await ev('needle.style.transform')").replace("console.log('touch rotation',before!==await frame());","if(before===await frame()||angle===await ev('needle.style.transform'))throw Error('touch/compass');console.log('touch + compass ok')"))
s=read('photos.mjs')
save('photos.mjs',s[:s.index('const keys=')]+"""const keys='porchF porchS porchU porchN porchR bigW bigE bigN bigNW bigS smallN dnJoint smallW smallE smallS potK sw'.split(' ')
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
""")
