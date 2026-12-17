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
  return results;
}
