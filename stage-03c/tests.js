import {banks,gallery,hollowFlights,hollowLevels,navigation,portals} from './hollow.js';
import { hearths, flues } from './rooms.js';
import { roofHeight } from './world.js';
import { createWalker } from './walk.js';
import { buildLayout, levels, spawn } from './layout.js';

export function runTests(world) {
  const results=[];
  function check(name, passed) {
    results.push((passed ? 'OK ' : 'FAIL ') + name);
  }
  const route=(start,points) => {
    const walker=createWalker(world.solids,start);
    const stops=[];
    for(const [x,z] of points) {
      for(let i=0;i<2400;i++) {
        const dx=x-walker.body.x,dz=z-walker.body.z;
        if(Math.hypot(dx,dz)<0.018) break;
        walker.move(Math.max(-0.027,Math.min(0.027,dx)),
          Math.max(-0.027,Math.min(0.027,dz)),1/120);
      }
      for(let i=0;i<36;i++) walker.move(0,0,1/120);
      stops.push({...walker.body,targetX:x,targetZ:z});
    }
    const last=stops.at(-1);
    return {last, stops, pass:stops.every(p=>Math.hypot(p.x-p.targetX,p.z-p.targetZ)<0.08)};
  };
  function path(name,start,points,height) {
    const result=route(start,points);
    const bad=result.stops.find(p=>Math.hypot(p.x-p.targetX,p.z-p.targetZ)>=0.08) ?? result.last;
    const pass=result.pass&&Math.abs(result.last.y-height)<0.04;
    check(name+(pass?'':' · '+[bad.x,bad.y,bad.z].map(n=>n.toFixed(2)).join(', ')+
      ' → '+[bad.targetX,bad.targetZ].join(', ')),pass);
    return result.last;
  }
  const at=(x,level,z)=>({x,y:levels[level],z});
  const atticDoor=world.doors.find(door=>door.id==='attic');
  const shut=route(at(6.8,2,6.83),[[6.8,8.0]]);
  check('Закрытая чердачная дверь блокирует проход',!shut.pass&&shut.last.z<7.11);
  atticDoor.toggle();
  atticDoor.update(0.25);
  check('Плавный поворот чердачной двери',!atticDoor.open&&Math.abs(atticDoor.collider.sin)>0.3);
  atticDoor.update(0.25,{x:7.35,y:4.53,z:8.03});
  check('Дверь останавливается перед игроком',!atticDoor.open);
  atticDoor.update(0.5);
  check('Открытая дверь убирает коллайдер с прохода',atticDoor.open);
  const frontShut=route({x:7.5,y:0.6,z:-1.6},[[7.5,0.86]]);
  check('Закрытая входная дверь задерживает игрока',!frontShut.pass&&frontShut.last.z<0);
  for(const door of world.doors.filter(d=>d!==atticDoor)) {door.toggle();door.update(0.6);}
  const hall=path('Крыльцо и вход',spawn,[[7.5,2.4]],0.6);
  path('Гостиная',hall,[[7.5,0.65],[5.45,0.65],[5.45,3],[3.5,3]],0.6);
  path('Кабинет башни',hall,[[9.1,2],[11.3,2]],0.6);
  const stair=path('Вход в лестничный холл',hall,[[8.5,2.8],[8.5,6.85],[6.8,6.85]],0.6);
  path('Столовая',stair,[[5.65,7.05],[5.65,9],[3.75,9]],0.6);
  path('Кухня и задний выход',stair,[[9.36,6.85],[9.36,9],[11.4,9],[12,10.4],[12,14.2]],0);
  const upper=path('Главная лестница вверх',stair,[[6.8,10.71],[8.1,10.71],[8.1,6.83]],4.3);
  const upperHall=path('Коридор второго этажа',upper,[[8.5,6.8],[8.5,3]],4.3);
  path('Главная спальня',upperHall,[[3.6,3]],4.3);
  path('Верхняя комната башни',upperHall,[[8.5,2],[11.3,2]],4.3);
  path('Ванная',upperHall,[[8.5,5],[11.7,5]],4.3);
  path('Задние спальни',upper,[[5.65,6.83],[5.65,9],[3.75,9],[5.65,9],[5.65,6.83],
    [9.39,6.83],[9.39,9],[11.4,9]],4.3);
  const attic=path('Лестница на чердак',upper,[[6.8,6.83],[6.8,10.42],[8.1,10.42],[8.1,5.1]],7.6);
  path('Спуск с чердака и второго этажа',attic,[[8.1,10.42],[6.8,10.42],[6.8,6.83],
    [8.1,6.83],[8.1,10.71],[6.8,10.71],[6.8,6.85]],0.6);
  const cellar=path('Спуск в подвал',stair,[[6.45,6.85],[6.45,1.29],[7.65,1.29]],-2.2);
  path('Кладовая и котельная',cellar,[[7.65,5.25],[5.45,5.25],[5.45,2.925],[3.5,2.925],[5.45,2.925],[5.45,8.825],[3.5,8.825]],-2.2);
  path('Тайная комната',cellar,[[7.65,9.6],[11.3,9.6]],-2.2);
  path('Выход из подвала',cellar,[[6.45,1.29],[6.45,6.85],[7,6.85]],0.6);
  const blocked=route(at(3,1,1.1),[[3,-1]]);
  check('Закрытая стена фасада',!blocked.pass&&blocked.last.z>0.38);
  const blockedPartition=route(at(7,1,4.0),[[3,4]]);
  check('Коллизия перегородки',!blockedPartition.pass&&blockedPartition.last.x>5.32);
  const shortRoof=route(at(6.7,3,5.1),[[0.8,5.1]]);
  check('Ограничение высоты под скатом',!shortRoof.pass&&shortRoof.last.x>1.3);
  const underSlab=route(at(7,0,5),[[7,7]]);
  check('Под перекрытием высота сохраняется',underSlab.pass&&Math.abs(underSlab.last.y-levels[0])<0.03);
  const { walls,flights }=buildLayout();
  check('Ширина дверей и высота проёмов',walls.flatMap(w=>w.openings).filter(o=>!o.bottom)
    .every(o=>o.width>=0.95&&o.top>=2.15));
  check('Подъём ступени не более 0,185 м',flights.every(f=>(f.high-f.low)/f.count<=0.18501));
  check('Отдельные проёмы лестниц и стен', flights.filter(f=>f.x>6&&f.from>6).every(f=>f.width>=1.2));
  path('Продуктовая кладовая',at(11.9,1,9.68),[[13.22,9.68],[13.22,10.87]],0.6);
  path('Бельевая кладовая',at(9.43,2,9.21),[[9.43,10.82]],4.3);
  path('Чердачная кладовая',at(9.54,3,3.8),[[9.54,1.42]],7.6);
  path('Угольная кладовая',at(3.2,0,9.68),[[1.19,9.68],[1.19,10.70]],-2.2);
  path('Подход к готическому окну',at(7,3,3),[[7,0.51]],7.6);
  const stairWindowOverlap=walls.some(w=>w.outside&&w.openings.some(o=>{
    if(!o.bottom) return false;
    const dx=w.b[0]-w.a[0], dz=w.b[1]-w.a[1], length=Math.hypot(dx,dz);
    const x=w.a[0]+dx/length*o.at,z=w.a[1]+dz/length*o.at;
    return flights.some(f=>Math.abs(f.x-x)<(f.width+o.width)/2&&
      z>Math.min(f.from,f.to)-0.125&&z<Math.max(f.from,f.to)+0.125&&
      w.y+o.bottom<f.high&&w.y+o.top>f.low);
  }));
  check('Пролёты и площадки вне наружных оконных проёмов',!stairWindowOverlap);
  path('Свободное пространство перед парадным камином',at(3.9,1,5.02),[[2.55,5.02],[1.65,5.06]],0.6);
  path('Проход мимо котла',at(4.3,0,9.12),[[4.45,11.39]],-2.2);
  check('Семь топок и три шахты выведены выше кровли',
    hearths.length===7&&hearths.every(h=>flues.some(f=>f.id===h.shaft))&&
    flues.every(f=>f.id==='tower'?f.top>13.45:f.top>roofHeight(f.x,f.z)));
  for(const entry of portals) {
    const y=levels[entry.level], closed=world.doors.find(d=>d.id===entry.id);
    closed.toggle();closed.update(0.60);
    check('Скрытая дверь удерживает барьер '+entry.id,
      !route({x:entry.x,y,z:11.34},[[entry.x,12.58]]).pass);
    closed.toggle();closed.update(0.60);
    path('Выход из особняка '+entry.id,{x:entry.x,y,z:11.34},[[entry.x,12.58],[entry.x,11.34]],y);
  }
  const transitions=hollowFlights();
  for(const bank of banks) for(let i=0;i<4;i++) {
    const flight=transitions.find(f=>f.bank===bank.id&&f.level===i&&f.x===bank.up);
    const bend=flight.to+0.38;
    const rise=path('Скрытый подъём '+bank.id+' '+i,{x:bank.up,y:hollowLevels[i],z:13.12},
      [[bank.up,bend],[bank.down,bend],[bank.down,13.04]],hollowLevels[i+1]);
    path('Обратный скрытый спуск '+bank.id+' '+i,rise,
      [[bank.down,bend],[bank.up,bend],[bank.up,13.12]],hollowLevels[i]);
  }
  for(const y of hollowLevels) {
    path('Кольцо скрытого этажа '+y,{x:5.32,y,z:13.1},
      [[5.32,18.48],[10.34,18.48],[10.34,13.12],[5.32,13.12]],y);
  }
  const {human,supernatural}=navigation();
  function degree(edges) {
    const graph=new Map();
    for(const {a,b} of edges) {
      if(!graph.has(a)) graph.set(a,new Set());
      if(!graph.has(b)) graph.set(b,new Set());
      graph.get(a).add(b);graph.get(b).add(a);
    }
    const queue=[graph.keys().next().value],seen=new Set(queue);
    for(const node of queue) for(const neighbour of graph.get(node)) if(!seen.has(neighbour)) {
      seen.add(neighbour);queue.push(neighbour);
    }
    return { connected:seen.size===graph.size, leaves:[...graph.values()].filter(x=>x.size<2).length };
  }
  check('Human Navigation связан и не имеет тупиков',degree(human).connected&&degree(human).leaves===0);
  check('Supernatural Navigation расширяет Human Navigation',degree(supernatural).connected&&
    degree(supernatural).leaves===0&&supernatural.length>human.length&&
    human.every(e=>supernatural.some(other=>other.a===e.a&&other.b===e.b&&other.kind===e.kind))&&
    !human.some(e=>['shaft','through-wall','sealed'].includes(e.kind)));
  for(const door of world.doors){door.toggle();door.update(0.6);}
  return results;
}
