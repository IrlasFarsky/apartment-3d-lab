import { buildLayout, levels, rooms, stairwell, cellarwell } from './layout.js';
import { hearths, flues } from './rooms.js';
import { buildHollow, gallery, hollowLevels, navigation } from './hollow.js';
const svgNS='http://www.w3.org/2000/svg';
function item(parent,type,attrs,text) {
  const node=document.createElementNS(svgNS,type);
  for(const [k,v] of Object.entries(attrs)) node.setAttribute(k,v);
  if(text) node.textContent=text;
  parent.append(node);
  return node;
}
function card(section,title,viewBox) {
  const block=document.createElement('article');
  const label=document.createElement('h2');
  label.textContent=title;
  block.append(label);
  document.querySelector(section).append(block);
  return item(block,'svg',{viewBox,role:'img','aria-label':title});
}
function line(svg,x1,y1,x2,y2,stroke,width=0.052) {
  item(svg,'line',{x1,y1,x2,y2,stroke,'stroke-width':width});
}
function rect(svg,x,y,width,height,fill,attrs={}) {
  item(svg,'rect',{x,y,width,height,fill,...attrs});
}
function text(svg,x,y,label,extra={}) {
  item(svg,'text',{x,y,'text-anchor':'middle',...extra},label);
}
function wall(svg,w) {
  const [x,z]=w.a,[x1,z1]=w.b,len=Math.hypot(x1-x,z1-z);
  const mark=(a,b,color,width=w.thickness)=>line(svg,x+(x1-x)*a/len,z+(z1-z)*a/len,
    x+(x1-x)*b/len,z+(z1-z)*b/len,color,width);
  mark(0,len,'#3f3a32');
  for(const o of w.openings) mark(o.at-o.width/2,o.at+o.width/2,
    o.motion?.startsWith('secret')?'#774b78':o.bottom?'#619096':'#bd8547',0.15);
}
function render() {
  const {walls,flights}=buildLayout();
  let extra=[];
  extra=[hollowLevels[0]];
  const noop=()=>{};
  buildHollow({walls,flights,box:noop,slab:noop,sheet:noop,rail:noop});
  const list=[...levels,...extra].sort((a,b)=>a-b);
  for(const y of list) {
    const index=levels.indexOf(y);
    const svg=card('#floors','Отметка '+(y>0?'+':'')+y+' м', '-3.5 -1 19 21.3');
    if(index>=0) rect(svg,0,0,14,12,'#e1d4bc');
    if(index===1||index===2) rect(svg,-2.7,0,2.7,6,'#e1d4bc');
    rect(svg,0,gallery.z0,gallery.x1,gallery.z1-gallery.z0,'#d1bfd2');
    const hole=index===1?cellarwell:index>1?stairwell:null;
    if(hole) rect(svg,hole.x0,hole.z0,hole.x1-hole.x0,hole.z1-hole.z0,'#c4b695');
    for(const f of flights.filter(f=>f.low>=y-0.01&&f.low<y+2.01)) {
      const z=Math.min(f.from,f.to);
      rect(svg,f.x-f.width/2,z,f.width,Math.abs(f.to-f.from),'#c49d66');
      for(let j=1;j<f.count;j++) line(svg,f.x-f.width/2,f.from+(f.to-f.from)*j/f.count,
        f.x+f.width/2,f.from+(f.to-f.from)*j/f.count,'#725837',0.027);
    }
    for(const w of walls.filter(w=>Math.abs(w.y-y)<0.001)) wall(svg,w);
    const used=new Set();
    for(const [name,level,x0,x1,z0,z1] of rooms) {
      if(level!==index||used.has(name)||name==='Подвал') continue;
      used.add(name);
      text(svg,(x0+x1)/2,(z0+z1)/2,name);
    }
    for(const s of flues) rect(svg,s.x-0.19,s.z-0.19,0.38,0.38,'#8b4e43');
    for(const f of hearths.filter(f=>f.y===y)) rect(svg,f.x-0.29,f.z-0.18,0.58,0.29,'#602f2f');
    line(svg,-2.72,18.64,-0.72,18.64,'#3f3a32',0.08);
    text(svg,-1.72,19.01,'2 м');
  }
  const {human,supernatural}=navigation();
  const labels=['west','front','room','rear','outer','east'];
  const names=['Зап. лестница','Поперечная галерея','Камера','Тыл','Восточный обход','Вост. лестница'];
  function point(name) {
    const [i,label]=name.split('-');
    return [1.50+labels.indexOf(label)*2.12,2+Number(i)*2.42];
  }
  for(const [name,edges] of [['Human Navigation',human],['Supernatural Navigation',supernatural]]) {
    const svg=card('#graphs',name,'-0.3 0 14.2 13.3');
    for(const edge of edges) {
      const a=point(edge.a),b=point(edge.b);
      line(svg,...a,...b,edge.kind==='stair'?'#95673a':
        ['shaft','through-wall','sealed'].includes(edge.kind)?'#a14381':'#777068',0.045);
    }
    for(let i=0;i<5;i++) {
      text(svg,0.38,2.12+i*2.42,String(hollowLevels[i]));
      for(const [n,label] of labels.entries()) {
        const [x,y]=point(i+'-'+label);
        item(svg,'circle',{cx:x,cy:y,r:0.11,fill:'#303030'});
        text(svg,x,y+0.41,names[n]);
      }
    }
  }
}
if(new URLSearchParams(location.search).has('test')) render();
else document.querySelector('#legend').textContent='Планы доступны в режиме ?test.';
