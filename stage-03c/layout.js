import {portals} from './hollow.js';

export const levels = [-2.2, 0.6, 4.3, 7.6];
export const player = { radius: 0.30, height: 1.8, eye: 1.65 };
export const spawn = { x: 7.5, y: 0, z: -13 };
export const tower = Array.from({ length: 8 }, (_, i) => {
  const angle = (i + 0.5) * Math.PI / 4;
  return [12 + 2 * Math.cos(angle), 2 + 2 * Math.sin(angle)];
});

export const rooms = [
  ["Угольная", 0, 0, 2.25, 10.25, 12], ["Продуктовая кладовая", 1, 12.62, 14, 10.10, 12],
  ["Бельевая кладовая", 2, 8.86, 10, 10, 12], ["Чердачная кладовая", 3, 8.80, 10.66, 0, 2.25],
  ["Котельная", 0, 0, 5, 6, 12], ["Кладовая", 0, 0, 5, 0, 6],
  ["Тайная комната", 0, 10, 14, 6, 12], ["Подвал", 0, 0, 14, 0, 12],
  ["Парадная гостиная", 1, -2.7, 5, 0, 6], ["Столовая", 1, 0, 5, 6, 12],
  ["Кабинет башни", 1, 10, 14, 0, 4], ["Кухня", 1, 10, 14, 6, 12],
  ["Главная спальня", 2, -2.7, 5, 0, 6], ["Спальня", 2, 0, 5, 6, 12],
  ["Комната башни", 2, 10, 14, 0, 4], ["Ванная", 2, 10, 14, 4, 6],
  ["Задняя спальня", 2, 10, 14, 6, 12],
  ...[1, 2].flatMap(level => [
    ["Восточный коридор", level, 10, 14, 4, 6],
    ["Лестничный холл", level, 5, 10, 6, 12], ["Холл", level, 5, 10, 0, 6]
  ]),
  ["Чердак", 3, 0, 14, 0, 12]
];

export const stairwell = { x0: 6.15, x1: 8.75, z0: 7.45, z1: 11.45 };
export const cellarwell = { x0: 5.85, x1: 7.05, z0: 1.20, z1: 6.10 };
export const door = (at, width = 0.95, height = 2.15, motion) => ({ at, width, bottom: 0, top: height, motion });
const window = (at, width = 1.1) => ({ at, width, bottom: 0.85, top: 2.65 });

export function buildLayout() {
  const walls = [];
  function wall(level, a, b, openings = [], outside = false, height, appearance) {
    const y = levels[level];
    walls.push({ a, b, openings, y, height: height ?? levels[level + 1] - y,
      thickness: outside ? 0.25 : 0.15, outside, appearance });
  }
  for (const i of [0, 1, 2, 3]) {
    const basement = i === 0;
    const attic = i === 3;
    const windows = !basement && !attic;
    const height = attic ? 0.6 : undefined;
    if (windows) {
      wall(i, [-2.575, 0.125], [-2.575, 6], [window(1.48,1.30), window(4.10,1.30)], true);
      wall(i, [-2.575, 0.125], [0.125, 0.125], [window(1.35,1.22)], true);
      wall(i, [-2.575, 6], [0.125, 6], [window(1.35)], true);
      wall(i, [0.125, 6], [0.125, 11.875], [window(1.97),window(4.22)], true);
    } else wall(i, [0.125, 0.125], [0.125, 11.875], [], true, height);
    const hidden=portals.filter(portal=>portal.level===i);
    if(attic) {
      let x=0.125;
      for(const entry of hidden) {
        const start=entry.x-entry.width/2-0.10;
        const end=entry.x+entry.width/2+0.10;
        wall(i,[x,11.875],[start,11.875],[],true,height);
        wall(i,[start,11.875],[end,11.875],[door((end-start)/2,entry.width,2.15,entry.id)],true,2.31);
        x=end;
      }
      wall(i,[x,11.875],[13.875,11.875],[],true,height);
    } else {
      const openings=hidden.map(p=>door(p.x-0.125,p.width,2.15,p.id));
      if(windows) {
        openings.push({at:5.22,width:0.14,bottom:1.55,top:1.69});
        openings.push(i===1?door(11.875,0.95,2.15,'kitchen-exit'):window(11.875));
      }
      wall(i,[0.125,11.875],[13.875,11.875],openings,true,height);
    }
    wall(i, [13.875, basement ? 0.125 : 4], [13.875, 11.875],
      windows ? [window(3.55), window(6.0)] : [], true, height);
    wall(i, [0.125, 0.125], [basement ? 13.875 : 10.125, 0.125],
      windows ? [window(1.375), window(3.575), i === 1 ? door(7.375, 1.4, 2.5,'front') : window(7.375)] : [], true, height);

    if (attic) {
      wall(i, [8.8, 0.3], [8.8, 2.25], [], false, 2.18);
      wall(i, [10.66, 0.3], [10.66, 2.25], [], false, 2.18);
      wall(i, [8.8, 2.25], [10.66, 2.25], [door(0.77,1.0,2.15,'attic-store')], false, 2.24);
      wall(i, [10, 0.125], [10, 4], [], true, 3.2);
      wall(i, [10, 4], [13.875, 4], [], true, 0.6);
      continue;
    }
    if (basement) {
      wall(i, [5, 0.125], [5, 11.875], [door(2.8,0.95,2.15,"cellar-store"), door(8.7)]);
      wall(i, [0.125, 6], [5, 6]);
      wall(i, [0.125, 10.25], [2.25, 10.25], [door(1.07,0.98,2.15,"coal")]);
      wall(i, [2.25, 10.25], [2.25, 11.875]);
      wall(i, [10, 6], [10, 11.875], [door(3.6)]);
      wall(i, [10, 6], [13.875, 6]);
      continue;
    }

    // The rectangular wing meets the octagon through the west face.
    wall(i, [10.125, 0.125], tower[5], [], true);
    wall(i, tower[0], [13.875, 4], [], true);
    wall(i, [10.125, 0.125], tower[4]);
    wall(i, tower[3], [10, 4]);
    for (const face of [3, 5, 6, 7]) {
      const a = tower[face], b = tower[(face + 1) % 8];
      const half = Math.hypot(a[0] - b[0], a[1] - b[1]) / 2;
      if (face === 3) wall(i, a, b, [door(half, 1.05, 2.15, 'tower-room-'+i)]);
      else wall(i, a, b, [window(half, 0.75)], true);
    }

    wall(i, [10, 4], [13.875, 4]);
    wall(i, [5, 0.125], [5, 11.875], [door(2.875), door(8.875)]);
    wall(i, [0.125, 6], [5, 6]);
    wall(i, [5, 6], [10, 6], i === 1 ? [door(1.45), door(3.5)] : [door(3.5)]);
    wall(i, [10, 4], [10, 11.875], [door(1), door(5)]);
    wall(i, [10, 6], [13.875, 6]);
    if (i===1) {
      wall(i,[12.62,10.10],[12.62,11.875]);
      wall(i,[13.875,10.10],[12.62,10.10],[door(0.625,0.99,2.15,"pantry")]);
    } else {
      wall(i,[8.86,10],[8.86,11.875]);
      wall(i,[8.86,10],[10,10],[door(0.57,0.96,2.15,"linen")]);
      wall(i,[7.49,7.40],[6.10,7.40],[door(0.69,1.22,2.53,"attic")],false,2.65);
      wall(i,[7.49,7.40],[7.49,9.98],[],false,2.32);
    }
  }
  const flights = [];
  for (const [level, count] of [[1, 10], [2, 9]]) {
    const mid = (levels[level] + levels[level + 1]) / 2;
    const bend = stairwell.z0 + count * 0.28;
    flights.push(
      { x: 6.8, width: 1.2, from: stairwell.z0, to: bend, low: levels[level], high: mid, count },
      { x: 8.1, width: 1.2, from: bend, to: stairwell.z0, low: mid, high: levels[level + 1], count },
      { x: 7.45, width: 2.5, from: bend, to: stairwell.z1, low: mid, high: mid, count: 1 }
    );
  }
  flights.push(
    { x: 6.45, width: 1.2, from: 1.45, to: 5.93, low: levels[0], high: levels[1], count: 16 },
    { x: 6.45, width: 1.2, from: 1.20, to: 1.45, low: levels[0], high: levels[0], count: 1 },
    { x: 6.45, width: 1.2, from: 5.93, to: 6.10, low: levels[1], high: levels[1], count: 1 },
    { x: 7.5, width: 2.6, from: -3.60, to: -2.40, low: 0, high: 0.6, count: 4 }
  );
  return { walls, flights };
}
