'use strict';
// node tests/custom.cjs [output_folder]  — optional STL/3MF samples for custom.py
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
require('../custom.js');
if(fs.existsSync(path.join(__dirname,'../zip.js'))) require('../zip.js');
const {geometry,stl,threeMF}=globalThis.IXCustom;
const dest=process.argv[2];
if(dest)fs.mkdirSync(dest,{recursive:true});
function grid(width,depth,height,columns,rows) {
  const rects=[];
  for(let j=0;j<rows;j++)for(let i=0;i<columns;i++)
    rects.push([i*width/columns,j*depth/rows,width/columns,depth/rows]);
  return {width,depth,height,rects};
}
const fixtures = {
  S44:grid(83.4,167.4,30,3,5), W88:grid(193,167.4,74,7,9),
  W_Tray:grid(197,177,10,5,7), S_Chest:grid(87,177,56,2,6),
  W_Chest:grid(197,177,56,1,1), S_Tray:grid(87,177,10,1,5),
  W64:{width:193,depth:167.4,height:50,rects:[
    [0,0,65,98],[65,0,128,31],[65,31,40,67],[105,31,88,136.4],[0,98,105,69.4]]},
  S64:{width:83.4,depth:167.4,height:50,rects:[
    [0,0,31,34],[31,0,52.4,83],[0,34,31,133.4],[31,83,52.4,84.4]]},
  W44:{width:193,depth:167.4,height:30,rects:[
    [0,0,150,34],[150,0,43,130],[0,34,41,133.4],[41,130,152,37.4],[41,34,109,96]]}
};
let cases=0;
function check(spec) {
  const a=geometry(spec), bytes=stl(spec), edges=new Map(), vertices=new Map();
  const data=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  assert.equal(data.getUint32(80,true),a.length/9);
  assert.equal(bytes.length,84+50*a.length/9);
  let volume=0;
  for(let i=0,offset=84;i<a.length;i+=9,offset+=50) {
    const pt=[];
    for(let j=0;j<9;j++) assert.equal(data.getFloat32(offset+12+4*j,true),a[i+j]);
    for(let j=0;j<9;j+=3){
      const key=a.subarray(i+j,i+j+3).join(',');
      if(!vertices.has(key))vertices.set(key,vertices.size);
      pt.push(vertices.get(key));
    }
    for(let j=0;j<3;j++) {
      const u=pt[j],v=pt[(j+1)%3],key=u+','+v;
      assert(!edges.has(key),'Duplicate oriented edge');
      edges.set(key,true);
    }
    const [x,y,z,b,c,d,e,f,g]=a.subarray(i,i+9);
    const n=[(c-y)*(g-z)-(d-z)*(f-y),(d-z)*(e-x)-(b-x)*(g-z),(b-x)*(f-y)-(c-y)*(e-x)];
    const area2=Math.hypot(...n);
    assert(area2>1e-8);
    for(let j=0;j<3;j++)assert(Math.abs(data.getFloat32(offset+4*j,true)-n[j]/area2)<1e-6);
    volume+=(n[0]*x+n[1]*y+n[2]*z)/6;
  }
  for(const e of edges.keys())assert(edges.has(e.split(',').reverse().join(',')),'Missing paired edge');
  assert.equal(vertices.size-edges.size/2+a.length/9,2);
  const {width,depth,height,rects}=spec;
  // Cross-check signed volume against the footprint minus each chamfered pocket.
  let expected=(width*depth-50)*height;
  for(const [x,y,w,d] of rects){
    const side=Number(!x)+Number(Math.abs(x+w-width)<1e-5);
    const end=Number(!y)+Number(Math.abs(y+d-depth)<1e-5);
    const corners=side*end;
    const hole=(w-1.6-side*.8)*(d-1.6-end*.8)-(corners*4.1**2+(4-corners)*1.4**2)/2;
    expected-=hole*(height-1.6);
  }
  assert(Math.abs(volume-expected)<expected*.0001);
  cases++;
}
for(const [name,spec] of Object.entries(fixtures)) {
  check(spec);
  if(dest) {
    const base=path.join(dest,name);
    fs.writeFileSync(base+'.stl',stl(spec));
    fs.writeFileSync(base+'.json',JSON.stringify(spec));
    fs.writeFileSync(base+'.3mf',threeMF(spec));
  }
}
for(let i=1;i<=8;i++)for(let j=1;j<=11;j++)check(grid(83.4,167.4,30,i,j));
// Randomly split along either axis to generate irregular, reproducible partitions.
let state=3307;
const rand=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/2**32);
for(let k=0;k<48;k++){
  const spec=grid(193,167.4,74,1,1), r=spec.rects;
  for(let i=0;i<30;i++){
    const at=Math.floor(rand()*r.length),[x,y,w,d]=r[at];
    if(w>=21&&rand()<.5) {
      const p=10+Math.round(rand()*(w-20)*1000)/1000;
      r.splice(at,1,[x,y,p,d],[x+p,y,w-p,d]);
    } else if(d>=21){
      const p=10+Math.round(rand()*(d-20)*1000)/1000;
      r.splice(at,1,[x,y,w,p],[x,y+p,w,d-p]);
    }
  }
  check(spec);
}
for (const change of [{height:0},{depth:NaN},{width:257},{rects:[]},{rects:[[0,0,6,167.4],[6,0,77.4,167.4]]},
 {rects:[[0,0,41,167.4],[39,0,44.4,167.4]]},{rects:[[0,0,43,42]]},
 {rects:[[0,0,83.4,167.4],[10,10,12,12]]}])
  assert.throws(()=>geometry({...fixtures.S44,...change}),RangeError);
console.log(cases+' mesh checks passed, 8 invalid specifications rejected.');
