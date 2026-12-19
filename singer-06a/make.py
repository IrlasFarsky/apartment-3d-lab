from audit import *
root=Path('../singer-06')
def read(f):return (root/f).read_text('utf8')
data=json.loads(json.dumps(old))
changed={}
for i,row in enumerate(data['bars']):
 if row[3]!=.063:continue
 h,ids,_=scan(cylinder(row))
 if h>eps:
  k=next(iter(ids));a,b,_=base[k]['abc']
  shift=h+.003*math.sqrt(1+a*a+b*b)
  for t in row[1:3]:t[2]-=shift
  changed[k]=[i,h,shift,scan(cylinder(row))[0]]
assert len(changed)==5
Path('work/profile.json').write_text(json.dumps(changed,indent=2))
Path('attic.bin').write_bytes(gzip.compress(json.dumps(data,separators=(',',':')).encode(),mtime=0))
v=read('viewer.js').replace("fetch('attic.json')","fetch('../singer-06/attic.json')").replace("fetch('attic.bin')","fetch(oldView?'../singer-06/attic.bin':'attic.bin')")
v="const opt=new URLSearchParams(location.search),oldView=opt.has('original'),legacy=oldView&&!opt.has('depth');\n"+v
v=v.replace('polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1','polygonOffset:legacy,polygonOffsetFactor:1,polygonOffsetUnits:1')
v=v.replace(' render.render(scene,cam);',""" if(!legacy&&cam.isPerspectiveCamera){
  const d=cam.position.distanceTo(ctl.target);
  cam.near=d>19?Math.max(.05,d-18):Math.max(.018,Math.min(.25,d*.04));cam.updateProjectionMatrix()
 }
 render.render(scene,cam);""")
# don't clip at close-up or pan
v=v.replace('d>19?Math.max(.05,d-18)','d>19?Math.max(.05,Math.min(3,d-18))')
v=v.replace("+'   /   '+cams", "+'   /   '+cams").replace("'06'+'   /", "(oldView?'06':'06A')+'   /")
v=v.replace('const sheets=',"""const joins={
 swDetail:['ЮЗ · скат',[1,.57,.53],[18,9.58,13],7.8,13],
 westEdge:['Запад',[-.7,.74,.6],[12.35,10.8,17.74],7,9],
 eastEdge:['Восток',[.58,.76,-.28],[13.36,10.58,-.38],8,10],
 north1:['Север I',[-.45,.65,-1],[2.22,10.7,3.98],6,7],
 north2:['Север II',[-.7,.81,1],[.05,10.55,13.4],7.7,10],
 southEdge:['Юг',[.5,.72,-.9],[22.38,10.4,4.2],8,10],
 shallow:['Вдоль ската',[.68,.82,.31],[16.4,10.4,13],9,12],
 flare:['Выгиб',[.98,.16,.35],[22.42,8.85,8.2],3.7,6],
 dw:['Слуховые З',[-.1,.55,1],[5.6,10,16],6,9],
 de:['Слуховые В',[.3,.51,-1],[12.9,10,1],11,20],
 dn:['Слуховое С',[-1,.61,.09],[3,10.5,9.48],6.8,9],
 stacks:['Трубы',[.19,1,.6],[12,12,8.25],14,18]
};
const joint=$('joint');
for(let [id,[name,dir,point,h,w]] of Object.entries(joins)){
 close[id]=joins[id];cams[id]=name;dirs[id]=dir;
 joint.add(new Option(name,id));
}
joint.onchange=()=>{if(joint.value)preset(joint.value)};
const sheets=""").replace("...Object.keys(cams).slice(9).filter(id=>!atticCams[id])","...Object.keys(cams).slice(9).filter(id=>!atticCams[id]&&!joins[id])")
v=v.replace("key=k;let ortho","joint.value=joins[k]?k:'';key=k;let ortho").replace(" $('key').innerHTML=", """ if(joins[key])$('info').textContent='ARCH-004 · '+cams[key]+'. Проверьте край при вращении и в каркасном режиме.';
 $('key').innerHTML=""")
Path('viewer.js').write_text(v,'utf8')
h=read('index.html').replace('06','06A').replace('attic.json','../singer-06/attic.json').replace('SINGER-06A.md','ARCH-004.md').replace('<h2>Камера','<h2>ARCH-004 · Стыки</h2><select id="joint"><option value="">Выберите узел</option></select><h2>Камера')
Path('index.html').write_text(h,'utf8')
s=read('test.mjs')
s=s.split('await size(390')[0]+"""
const keys='sw swDetail westEdge southEdge north1 north2 eastEdge shallow flare dw de dn stacks se nw ne'.split(' ')
await size(1440,900);
for(let [prefix,query] of [['old','?original'],['new',''],['test','?original&depth']]){
 await c('Page.navigate',{url:base+query});await wait(550)
 for(let i=0;i<80;i++){if(await ev("document.documentElement?.dataset.ready"))break;await wait(250)}
 await ev("document.body.style.overflow='hidden';stage.classList.add('shot')");await wait(400)
 for(let [i,k] of keys.entries()){
 if(prefix==='test'&&i>1)break;
 await ev(k.length===2?k+'.click()':"joint.value='"+k+"';joint.onchange()")
 await shot(prefix+i)
 }
 console.log(prefix)
}
ws.close()}finally{child.kill()}
"""
Path('photos.mjs').write_text(s,'utf8')
Path('test.mjs').write_text(read('test.mjs').replace("let views=","for(let i=1;i<=12;i++)await ev('joint.selectedIndex='+i+';joint.onchange()');console.log('joint',await ev('[joint.options.length,view.getContext(\\'webgl2\\').getError()]'));let views="),'utf8')

