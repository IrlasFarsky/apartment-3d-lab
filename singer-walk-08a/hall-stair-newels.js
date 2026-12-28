// Approved plan positions. The height is retained from the two existing
// ground-floor posts. The lower post is scribed to the actual steps.
export const NEWELS=[
  {id:'left',x0:12.2428,x1:12.5476,z0:7.9248,z1:8.2296},
  {id:'right',x0:14.0716,x1:14.3764,z0:7.9248,z1:8.2296}
];
const TOP=.8636;
const EPS=1e-8;
const signedArea=p=>p.reduce((sum,a,i)=>{const b=p[(i+1)%p.length];return sum+a[0]*b[1]-a[1]*b[0]},0)/2;
const cross=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
function split(polygon,a,b){
  const left=[],right=[];
  for(let i=0;i<polygon.length;i++){
    const p=polygon[i],q=polygon[(i+1)%polygon.length];
    const u=cross(a,b,p),v=cross(a,b,q);
    if(u>=-EPS)left.push(p);
    if(u<=EPS)right.push(p);
    if((u>EPS&&v<-EPS)||(u<-EPS&&v>EPS)){
      const t=u/(u-v),c=[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t];
      left.push(c);right.push(c);
    }
  }
  return [left,right].filter(p=>p.length>=3&&Math.abs(signedArea(p))>1e-10);
}
function inside(p,triangle){
  const side=triangle.map((a,i)=>cross(a,triangle[(i+1)%3],p));
  return side.every(v=>v>=-EPS)||side.every(v=>v<=EPS);
}
const rounded=q=>q.map(v=>Math.round(v*1e7)/1e7);
function footprint(p){return [[p.x0,p.z0],[p.x1,p.z0],[p.x1,p.z1],[p.x0,p.z1]]}

export function repairStairNewels(data){
  const key='0/inner/trim', indices=data.indices[key];
  if(indices.length!==72)throw new Error('Unrecognized original newels');
  const source=data.vertices;
  const stepIndex=data.indices['0/stair/tread'];
  const horizontal=[];
  for(let i=0;i<stepIndex.length;i+=3){
    const p=stepIndex.slice(i,i+3).map(j=>source[j]);
    const h=p[0][2];
    if(h>TOP+EPS||h<EPS||!p.every(q=>Math.abs(q[2]-h)<EPS))continue;
    const triangle=p.map(([x,z])=>[x,z]);
    if(Math.abs(signedArea(triangle))<EPS)continue;
    horizontal.push({h,triangle});
  }
  const result=[];
  const ids=new Map();
  function vertex(p,h){
    const q=rounded([p[0],p[1],h]),k=q.join(',');
    if(!ids.has(k)){
      ids.set(k,source.length);
      source.push(q);
    }
    return ids.get(k);
  }
  function face(polygon,height,reverse=false){
    const p=polygon.map(q=>vertex(q,height));
    if(reverse)p.reverse();
    for(let i=1;i<p.length-1;i++){
      if(Math.abs(cross(polygon[0],polygon[i],polygon[i+1]))<1e-11)continue;
      result.push(p[0],p[i],p[i+1]);
    }
  }
  function side(a,b,low,high){
    if(high-low<EPS)return;
    const u=vertex(a,low),v=vertex(b,low),w=vertex(b,high),t=vertex(a,high);
    if(u===v)return;
    result.push(u,v,w,u,w,t);
  }

  for(const post of NEWELS){
    const rect=footprint(post);
    const surfaces=horizontal.filter(({triangle:t})=>
      Math.max(...t.map(p=>p[0]))>post.x0+EPS&&Math.min(...t.map(p=>p[0]))<post.x1-EPS&&
      Math.max(...t.map(p=>p[1]))>post.z0+EPS&&Math.min(...t.map(p=>p[1]))<post.z1-EPS);
    let cells=[rect];
    // Split the plan by the actual tread edges, not by a nominal staircase.
    for(const {triangle} of surfaces)for(let i=0;i<3;i++){
      cells=cells.flatMap(p=>split(p,triangle[i],triangle[(i+1)%3]));
    }
    const nodes=[];
    function snap(p){
      const q=nodes.find(q=>Math.hypot(p[0]-q[0],p[1]-q[1])<=.000005);
      if(q)return q;
      const v=rounded(p);nodes.push(v);return v;
    }
    const parts=cells.map(poly=>{
      poly=poly.map(snap).filter((p,i,list)=>i===0||p!==list[i-1]);
      if(poly[0].join(',')===poly.at(-1).join(','))poly.pop();
      const mid=poly.reduce((p,q)=>[p[0]+q[0]/poly.length,p[1]+q[1]/poly.length],[0,0]);
      const bottom=Math.max(0,...surfaces.filter(s=>inside(mid,s.triangle)).map(s=>s.h));
      return {poly,bottom};
    }).filter(p=>p.poly.length>=3&&Math.abs(signedArea(p.poly))>1e-10);
    // Merge micrometre-scale numerical slivers from the rounded source mesh
    // and share every intermediate vertex along a common cut line.
    for(const part of parts){
      part.poly=part.poly.flatMap((a,i,p)=>{
        const b=p[(i+1)%p.length], dx=b[0]-a[0], dz=b[1]-a[1], length=Math.hypot(dx,dz);
        const middle=nodes.map(q=>({q,t:((q[0]-a[0])*dx+(q[1]-a[1])*dz)/(length*length)}))
          .filter(({q,t})=>q!==a&&q!==b&&t>.000005/length&&t<1-.000005/length&&
            Math.abs(cross(a,b,q))<.000005*length)
          .sort((u,v)=>u.t-v.t).map(({q})=>q);
        return [a,...middle];
      });
    }
    const area=parts.reduce((s,p)=>s+Math.abs(signedArea(p.poly)),0);
    if(Math.abs(area-(post.x1-post.x0)*(post.z1-post.z0))>1e-7)
      throw new Error('Invalid newel footprint partition');
    face(rect,TOP);
    const edges=new Map();
    for(const {poly,bottom} of parts){
      face(poly,bottom,true);
      for(let i=0;i<poly.length;i++){
        const a=poly[i],b=poly[(i+1)%poly.length];
        const key=[a.join(','),b.join(',')].sort().join('/');
        if(!edges.has(key))edges.set(key,[]);
        edges.get(key).push({a,b,bottom});
      }
    }
    for(const edge of edges.values()){
      if(edge.length===1){
        const {a,b,bottom}=edge[0];
        // An edge inside the footprint must have its matching cell.
        const external=(Math.abs(a[0]-b[0])<EPS&&(Math.abs(a[0]-post.x0)<EPS||Math.abs(a[0]-post.x1)<EPS))||
          (Math.abs(a[1]-b[1])<EPS&&(Math.abs(a[1]-post.z0)<EPS||Math.abs(a[1]-post.z1)<EPS));
        if(!external)throw new Error('Unjoined cut at stair newel '+JSON.stringify(edge[0]));
        side(a,b,bottom,TOP);
      }else if(edge.length===2){
        const [low,high]=edge.sort((a,b)=>a.bottom-b.bottom);
        side(low.a,low.b,low.bottom,high.bottom);
      }else throw new Error('Overlapping newel cells');
    }
  }
  data.indices[key]=result;
}
