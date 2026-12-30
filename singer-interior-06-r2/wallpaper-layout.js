// Plan coordinates in inches, listed in the direction in which the paper runs.
// The loop closes across the untreated part of a doorway. Empty intervals in
// this list are reference lines only. They never create new faces.
const run = [
  [685,307], [703,307], [703,320], [706,328.5], [706,307],
  [850,307], [850,398], [730,398], [730,410], [706,410], [706,427],
  [656,427], [646,409], [632,409], [632,427], [420,427],
  [420,216], [632,216], [632,337], [646,337], [656,320],
  [656,307], [685,307]
];
const inch = .0254;
const tolerance = .000004;  // Mesh positions in the source are rounded to 1 μm.
export const PAPER_REPEAT = .392323;
export const PAPER_HEIGHT = .46;

const spans = [];
function makeSpan(a, b, offset, keys = ['0/inner/plaster']) {
  const origin = a.map(v=>v*inch);
  const vector = b.map((v,i)=>v*inch-origin[i]);
  const length = Math.hypot(...vector);
  const tangent = vector.map(v=>v/length);
  return {a, b, origin, tangent, length, offset, keys};
}
let distance = 0;
for (let i=1;i<run.length;i++) {
  const a=run[i-1], b=run[i];
  const keys=['0/inner/plaster'];
  // Only the inside-facing skin of the recessed entry. No jamb penetrates
  // the south exterior or the neighboring porch.
  if(i>=7 && i<=11)keys.push('0/wall/ashlar');
  const span=makeSpan(a,b,distance,keys);
  spans.push(span);
  distance += span.length;
}
function offsetAt(point) {
  const [x,z]=point.map(v=>v*inch);
  for (const {origin:[a,b], tangent:[u,v],length,offset} of spans) {
    const along=(x-a)*u+(z-b)*v;
    if (Math.abs((z-b)*u-(x-a)*v)<tolerance && along>=-tolerance && along<=length+tolerance) {
      return offset+along;
    }
  }
  throw new Error('Unattached hall jamb at '+point);
}
for(const [a,b,anchor] of [
  [[406,345],[420,345],1], [[420,399],[406,399],0],
  [[667,307],[667,300],0], [[703,300],[703,307],1],
  [[703,427],[703,443],0], [[667,443],[667,427],1]
]){
  const point=anchor===0?a:b;
  // The living-room reveal now meets the corrected pilaster at X=703.
  const offset=offsetAt(point);
  const s=makeSpan(a,b,offset);
  if(anchor===1)s.offset-=s.length;
  spans.push(s);
}

function split(polygon, signedDistance) {
  const keep=[], rest=[];
  if(!polygon.length)return [keep,rest];
  for(let i=0;i<polygon.length;i++){
    const a=polygon[i], b=polygon[(i+1)%polygon.length];
    const x=signedDistance(a), y=signedDistance(b);
    if(x>=-1e-9)keep.push(a);else rest.push(a);
    if((x>=-1e-9)!==(y>=-1e-9)){
      const t=x/(x-y);
      const crossing=a.map((p,j)=>p+(b[j]-p)*t);
      keep.push(crossing);rest.push(crossing);
    }
  }
  return [keep,rest];
}

// Partition the existing triangles at the actual wallpaper edge. The two
// halves reuse their intersection vertices and retain the original normals.
export function layoutWallpaper(key, geometry, THREE, extraSpans=[]) {
  const position=geometry.attributes.position;
  const normal=geometry.attributes.normal;
  const candidates=[...spans,...extraSpans].filter(s=>s.keys.includes(key));
  const coordinates=[], normals=[], paper=[];
  function emit(polygon, uv) {
    for(let i=1;i<polygon.length-1;i++){
      const triangle=[polygon[0],polygon[i],polygon[i+1]];
      for(const p of triangle) {
        coordinates.push(p[0],p[1],p[2]);
        normals.push(p[3],p[4],p[5]);
        paper.push(...uv(p));
      }
    }
  }
  for(let i=0;i<position.count;i+=3){
    const tri=[i,i+1,i+2].map(j=>[
      position.getX(j),position.getY(j),position.getZ(j),
      normal.getX(j),normal.getY(j),normal.getZ(j)
    ]);
    let remaining=[tri];
    if(Math.abs(tri[0][4])<.001){
      for(const {origin:[x,z],tangent:[u,v],length,offset,repeat=PAPER_REPEAT,mask=1} of candidates){
        if(!remaining.length)break;
        if(tri.some(p=>Math.abs((p[2]-z)*u-(p[0]-x)*v)>tolerance))continue;
        const along=p=>(p[0]-x)*u+(p[2]-z)*v;
        const next=[];
        for(const polygon of remaining){
          const [above,below]=split(polygon,along);
          const [panel,beyond]=split(above,p=>length-along(p));
          // A vertical edge has no area and should never become a wallpaper panel.
          if(panel.length>=3 && Math.max(...panel.map(along))-Math.min(...panel.map(along))>1e-8){
            emit(panel,p=>[(offset+along(p))/repeat,p[1]/PAPER_HEIGHT,mask]);
            next.push(below,beyond);
          }else next.push(polygon);
        }
        remaining=next.filter(p=>p.length>=3);
      }
    }
    for(const polygon of remaining)emit(polygon,()=>[0,0,0]);
  }
  const renderGeometry=new THREE.BufferGeometry();
  renderGeometry.setAttribute('position',new THREE.Float32BufferAttribute(coordinates,3));
  renderGeometry.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
  renderGeometry.setAttribute('hallPaper',new THREE.Float32BufferAttribute(paper,3));
  return renderGeometry;
}
