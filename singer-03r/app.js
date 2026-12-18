const $=id=>document.getElementById(id)
const {elements:E,sheets:S,marks}=await fetch('survey.json').then(r=>r.json())
const hash=location.hash.slice(1).split('-')
let n=+hash[0]||4,mode=['A','B','C','D'].includes(hash[1])?hash[1]:'C',zoom=1,selected=null
if(n>6||n<1)n=4
if(hash[2]==='R')$('variant').value='new'
const old=()=>$('variant').value==='old'
const rows=i=>E.filter(e=>e.sheet===i&&marks.includes(e.id))
const frame=$('frame')
for(const s of S.slice(1)){
 $('sheet').add(new Option(s.sheet+' · '+s.title,s.sheet))
 $('metrics').insertAdjacentHTML('beforeend','<tr><td>'+s.sheet+' · '+s.title+'</td><td>'+s.baseline[0]+' / 1600　≈ '+(s.baseline[1]*.0254).toFixed(4)+' м</td><td>'+s.origin.map(x=>Math.round(x*s.k)).join(', ')+'</td><td>'+s.ppmNative.toFixed(2)+'</td><td><a href="'+s.sheet+'.png">'+s.width+' × '+s.height+'</a></td></tr>')
}
for(let e of E.filter(e=>e.name==='Щипец')){
 let [a,t,b]=e.profile,ppm=S[e.sheet].ppm
 let ang=p=>(Math.atan2(p[1]-t[1],Math.abs(p[0]-t[0]))*180/Math.PI).toFixed(1)+'°'
 $('gableTable').insertAdjacentHTML('beforeend','<tr><td>'+e.id+' · '+S[e.sheet].title+'</td><td>'+((b[0]-a[0])/ppm).toFixed(2)+' м</td><td>'+((a[1]-t[1])/ppm).toFixed(2)+' м</td><td>'+ang(a)+' / '+ang(b)+'</td></tr>')
}
function layers(i,ty,oldModel,full){
 let a=full?i+'.png':'p'+i+'.webp',b=oldModel?(full?'legacy'+i+'.webp':'v'+i+'.webp'):'b'+i+'.svg'
 let f=[]
 if(ty!=='B')f.push([a,1])
 if(ty!=='A')f.push([b,ty==='B'?1:+$('opacity').value/100])
 if(i>2&&ty!=='A'&&$('guide').checked)f.push(['g'+i+'.svg',1])
 if(ty==='D')f.push(['d'+i+'.svg',1])
 return f
}
function draw(parent,i,ty,prior,region,z=1,focus=null){
 let s=S[i], [x,y,u,v]=region,w=u-x,h=v-y,holder=parent.firstElementChild
 holder.style.cssText='width:'+z*100+'%;aspect-ratio:'+w+'/'+h
 let full=(parent===frame&&z*parent.clientWidth>1800*w/1600)||(parent!==frame&&w<480)
 holder.replaceChildren()
 for(let [src,opacity] of layers(i,ty,prior,full)){
 let img=new Image()
 img.style.cssText='width:'+160000/w+'%;height:'+100*s.height/s.k/h+'%;left:'+(-x*100/w)+'%;top:'+(-y*100/h)+'%;opacity:'+opacity
 img.alt=src;img.src=src;holder.append(img)
 }
 if(focus){let [a,b,c,d]=focus;holder.insertAdjacentHTML('beforeend','<span id="cursor" style="left:'+(a-x)*100/w+'%;top:'+(b-y)*100/h+'%;width:'+(c-a)*100/w+'%;height:'+(d-b)*100/h+'%"></span>')}
}
function refresh(){
 let s=S[n];$('guidebox').style.display=n<3||mode==='A'?'none':'flex';$('sheet').value=n;$('sheetTitle').textContent='Лист '+n+' · '+s.title
 document.querySelectorAll('[data-m]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.m===mode)))
 $('opacity').disabled=!['C','D'].includes(mode)
 draw(frame,n,mode,old(),[0,0,1600,s.height/s.k],zoom,selected)
 $('info').textContent=(old()?'SINGER-03 · исходная модель для аудита. ':'03R · частичная модель. Пробелы оставлены открытыми. ')+(n<3?'Север слева. ':'')+'При увеличении загружается полный растр.'
 $('links').innerHTML='<a href="'+n+'.png">A · PNG</a><a href="'+(old()?'legacy'+n+'.webp':'b'+n+'.svg')+'">B · полный размер</a><button id="export">Скачать '+mode+' · '+s.width+' × '+s.height+'</button><a href="#'+n+'-'+mode+'-'+(old()?'S':'R')+'" target="_blank">Ссылка на вид ↗</a>'
 $('export').onclick=download
 $('cal').textContent='Опорная точка в пикселях · '+s.origin.map(x=>Math.round(x*s.k)).join(', ')+'　 /　'+s.ppmNative.toFixed(2)+' пикс./м'
 $('map').innerHTML=mode!=='D'?'':rows(n).map((e,j)=>'<button data-id="'+e.id+'"><b>'+(j+1)+'　'+e.name+'</b><br>'+e.note+'</button>').join('')
}
function change(i,m){n=i;mode=m;selected=null;zoom=1;refresh();frame.scrollTo(0,0)}
function scale(z){
 let v=frame.firstElementChild,x=(frame.scrollLeft+frame.clientWidth/2)/v.offsetWidth,y=(frame.scrollTop+frame.clientHeight/2)/v.offsetHeight
 zoom=Math.max(1,Math.min(35,z));refresh();frame.scrollTo(x*v.offsetWidth-frame.clientWidth/2,y*v.offsetHeight-frame.clientHeight/2)
}
function focus(i,b,ty){
 n=i;selected=b;mode=ty;let [x,y,u,v]=b
 zoom=Math.max(1,Math.min(18,1190/Math.max(52,u-x,(v-y)*frame.clientWidth/(innerHeight*.63))))
 refresh();let a=frame.firstElementChild;frame.scrollTo((x+u)/3200*a.offsetWidth-frame.clientWidth/2,(y+v)/3200*a.offsetWidth-frame.clientHeight/2)
 $('study').scrollIntoView()
}
$('sheet').onchange=e=>change(+e.target.value,mode)
$('variant').onchange=refresh;$('guide').onchange=refresh
$('modes').onclick=e=>{if(e.target.dataset.m){mode=e.target.dataset.m;selected=null;refresh()}}
$('expand').onclick=e=>{e.target.textContent=document.body.classList.toggle('zoomed')?'Закрыть':'Развернуть'}
$('less').onclick=()=>scale(zoom/1.6);$('more').onclick=()=>scale(zoom*1.6);$('fit').onclick=()=>change(n,mode)
$('native').onclick=()=>scale(S[n].width/frame.clientWidth)
$('opacity').oninput=()=>{frame.querySelectorAll('img')[1].style.opacity=+$('opacity').value/100}
frame.ondblclick=()=>scale(zoom*2)
async function download(){
 const i=n,t=mode,s=S[i],q=layers(i,t,old(),true)
 let svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+s.width+'" height="'+s.height+'" viewBox="0 0 '+s.width+' '+s.height+'"><rect width="100%" height="100%" fill="white"/>'
 for(let [src,a] of q){
 let blob=await fetch(src).then(r=>r.blob())
 let data=await new Promise(ok=>{let f=new FileReader();f.onload=()=>ok(f.result);f.readAsDataURL(blob)})
 svg+='<image width="100%" height="100%" opacity="'+a+'" href="'+data+'"/>'
 }
 let link=document.createElement('a');link.download='PA433-'+i+'-'+t+'-'+(old()?'03':'03R')+'.svg'
 link.href=URL.createObjectURL(new Blob([svg+'</svg>'],{type:'image/svg+xml'}));link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
const regions=[
 [4,'Кровля · юг',[323,335,1193,646],'Сравните западный из двух слуховых выступов и профиль слева от главного щипца.'],
 [3,'Фронтон · запад',[715,340,1140,635],'На листе два разных круглых мотива. Вверху видны четыре лепестка.'],
 [5,'Фронтоны · север',[486,295,1159,608],'Между двумя щипцами видно центральное окно. Фасад не определяет протяжённость ендовы.'],
 [6,'Окно · восток',[627,483,809,726],'Фигурное навершие относится к окну второго этажа.'],
 [3,'Окно над DN',[672,766,768,983],'Подоконник над спуском отсутствовал в SINGER-03.'],
 [4,'Дымоходы · юг',[516,340,996,459],'Сравните положение левой трубы и число видимых завершений правой.'],
 [5,'Дымоходы · север',[615,292,1046,395],'Серединный прямоугольник не имеет прорисованных горловин.'],
 [2,'Поворот лестницы',[391,532,648,661],'Надписи 6 R и 16 R читаются отдельно.'],
 [1,'Цепочка I',[296,985,1201,1075],'Промежуточные размеры листа 1.'],
 [2,'Цепочка II',[295,970,1207,1058],'Те же крайние звенья на листе 2.'],
 [4,'Отметка конька',[1285,378,1372,627],'Внутренние 1′ и 15′6″. Внешние 16′6″.']
]
regions.forEach((v,i)=>$('regions').add(new Option(v[1],i)))
function detail(){let [i,,q,msg]=regions[+$('regions').value];draw($('pa'),i,'A',true,q);draw($('pc'),i,'C',true,q);$('legend').textContent=msg}
$('regions').onchange=detail;$('focus').onclick=()=>{let [i,,q]=regions[+$('regions').value];$('variant').value='old';focus(i,q,'D')}
function list(){
 let a=E.filter(e=>(!$('status').value||e.status===$('status').value)&&[e.name,e.id,e.note,e.method].join(' ').toLowerCase().includes($('query').value.toLowerCase()))
 $('count').textContent=a.length+' / '+E.length
 $('list').innerHTML=a.map(e=>'<tr><td><button data-id="'+e.id+'">'+e.id+'</button></td><td>'+e.name+'</td><td class="'+(e.status==='MISMATCH'?'bad':'')+'">'+e.status+'</td><td>'+e.method+' · '+e.native.join(', ')+'<br>'+e.note+(e.compare?'<br>03 · '+e.compare.old+' · план '+e.compare.planOffset+' м · фасад '+e.face+' · Δu '+e.compare.faceResidual+' м':'')+'</td></tr>').join('')
}
$('status').onchange=list;$('query').oninput=list
document.addEventListener('click',ev=>{let id=ev.target.closest('[data-id]')?.dataset.id;if(!id)return;let e=E.find(v=>v.id===id);focus(e.sheet,e.box,ev.target.closest('#map')?'D':'A')})
refresh();list();detail()
document.documentElement.dataset.ready='true'
import('./volume.js').then(v=>v.run(S)).catch(e=>{$('load').textContent='3D недоступно. Проверьте WebGL и доступ к CDN.';console.error(e)})