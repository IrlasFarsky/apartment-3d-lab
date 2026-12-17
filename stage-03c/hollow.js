export const hollowLevels=[-5.3,-2.2,0.6,4.3,7.6];
export const banks=[
  {id:'west',x0:1.04,x1:3.64,up:1.69,down:2.99},
  {id:'east',x0:7.00,x1:9.60,up:7.65,down:8.95}
];
export const gallery={x0:0,x1:11.2,z0:11.875,z1:19.2,start:13.81,end:17.81};
export const portals=[
  {level:0,x:1.13,width:0.98,id:'secret-coal-shelf'},
  {level:0,x:9.45,width:1.02,id:'secret-cellar-panel'},
  {level:1,x:3.78,width:1.03,id:'secret-dining-shelf'},
  {level:1,x:9.52,width:1.0,id:'secret-service-panel'},
  {level:2,x:3.78,width:1.05,id:'secret-bedroom-panel'},
  {level:2,x:9.52,width:1.0,id:'secret-linen-panel'},
  {level:3,x:3.78,width:1.12,id:'secret-attic-panel'},
  {level:3,x:9.34,width:1.02,id:'secret-attic-shelf'}
];

export function hollowFlights() {
  const flights=[];
  for(const bank of banks) for(let i=0;i<hollowLevels.length-1;i++) {
    const low=hollowLevels[i], high=hollowLevels[i+1], mid=(low+high)/2;
    const count=Math.ceil((high-low)/0.37);
    const bend=gallery.start+count*0.28;
    flights.push({x:bank.up,width:1.20,from:gallery.start,to:bend,low,high:mid,count,bank:bank.id,level:i});
    flights.push({x:bank.down,width:1.20,from:bend,to:gallery.start,low:mid,high,count,bank:bank.id,level:i});
    flights.push({x:(bank.x0+bank.x1)/2,width:2.50,from:bend,to:gallery.end,
      low:mid,high:mid,count:1,bank:bank.id,level:i});
  }
  return flights;
}

export function buildHollow({ walls, box, slab, sheet, rail, flights }) {
  const {x0,x1,z0,z1,start,end}=gallery;
  for(let i=0;i<hollowLevels.length;i++) {
    const y=hollowLevels[i], next=hollowLevels[i+1]??10.12;
    const mat=i<2?'stone':'wood';
    if(i===0) slab(mat,x0,x1,z0,z1,y);
    else {
      slab(mat,x0,x1,z0,start,y);
      slab(mat,x0,x1,end,z1,y);
      slab(mat,x0,banks[0].x0,start,end,y);
      slab(mat,banks[0].x1,banks[1].x0,start,end,y);
      slab(mat,banks[1].x1,x1,start,end,y);
      for(const bank of banks) {
        rail(bank.x0,start,bank.x0,end,y);
        rail(bank.x1,start,bank.x1,end,y);
        rail(bank.x0,end,bank.x1,end,y);
        if(i===hollowLevels.length-1) rail(bank.x0,start,bank.x0+1.25,start,y);
      }
    }
    function wall(a,b,openings=[],appearance=mat,outside=false) {
      walls.push({a,b,y,height:next-y,thickness:outside?0.25:0.15,
        openings,appearance,outside});
    }
    wall([0.125,z0],[0.125,19.075],[],mat,true);
    wall([11.075,z0],[11.075,19.075],[],mat,true);
    wall([0.125,19.075],[11.075,19.075],[],mat,true);
    if(i===0) wall([0.125,z0],[11.075,z0],[],'stone',true);

    // Every transverse room has an entrance at each end.
    wall([3.81,14.4],[3.81,17.42]);
    wall([6.83,14.4],[6.83,17.42]);
    for(const z of [14.4,17.42]) wall([3.81,z],[6.83,z],[
      {at:1.51,width:1.12,bottom:0,top:2.15}
    ]);
    if(i===0||i===4) {
      box('trim',4.38,y+0.57,15.75,0.54,1.14,1.54,0,true);
      box('wood',6.26,y+0.29,16.60,0.68,0.58,0.65,0,true);
    }
    if(i<2) {
      // Brick vault runs the length of the east gallery. The springline
      // remains above the walking capsule.
      const cx=10.34, radius=0.63;
      const vertices=[];
      for(let j=0;j<=10;j++) {
        const a=Math.PI*j/10;
        vertices.push([cx+radius*Math.cos(a),y+1.83+radius*Math.sin(a),z0+0.23]);
        vertices.push([cx+radius*Math.cos(a),y+1.83+radius*Math.sin(a),z1-0.18]);
      }
      const indices=[];
      for(let j=0;j<20;j+=2) indices.push(j,j+1,j+3,j,j+3,j+2);
      sheet('brick',vertices,indices);
    }
  }
  slab('roof',0,11.2,11.875,19.2,10.18,0.18);
  const eaves=[[-0.22,10.16,11.96],[11.43,10.16,11.96],[11.43,10.16,19.39],[-0.22,10.16,19.39]];
  const ridge=[[5.58,11.72,13.65],[5.58,11.72,17.90]];
  sheet('roof',[...eaves,...ridge],[0,1,4,0,4,5,0,5,3,1,2,5,1,5,4,2,3,5]);
  flights.push(...hollowFlights());
}

export function navigation() {
  const human=[];
  const node=(i,label)=>i+'-'+label;
  const edge=(graph,a,b,kind)=>graph.push({a,b,kind});
  for(let i=0;i<hollowLevels.length;i++) {
    const id=label=>node(i,label);
    for(const [a,b] of [['west','front'],['east','front'],['front','room'],
      ['room','rear'],['rear','outer'],['outer','front']]) edge(human,id(a),id(b),'passage');
    if(i<hollowLevels.length-1) for(const {id:bank} of banks) {
      edge(human,id(bank),node(i+1,bank),'stair');
    }
    // The top and bottom have two approaches to each stair mouth.
    for(const {id:bank} of banks) edge(human,id(bank),id('outer'), 'landing');
  }
  const supernatural=human.map(e=>({...e}));
  for(let i=0;i<hollowLevels.length-1;i++) {
    edge(supernatural,node(i,'room'),node(i+1,'room'),'shaft');
    edge(supernatural,node(i,'rear'),node(i+1,'outer'),'through-wall');
  }
  edge(supernatural,node(0,'outer'),node(4,'rear'),'sealed');
  return { human, supernatural };
}
