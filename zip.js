/* Deterministic ZIP (store) writer for build kits and 3MF packages. */
(function(scope){
'use strict';
const te=new TextEncoder(), table=new Uint32Array(256);
for(let i=0;i<256;i++){
  let c=i;
  for(let j=0;j<8;j++) c=(c>>>1)^((c&1)?0xedb88320:0);
  table[i]=c;
}
function crc32(b){
  let c=-1;
  for(const v of b)c=table[(v^c)&255]^(c>>>8);
  return (c^-1)>>>0;
}
function IXZip(entries){
  const data=Object.entries(entries).map(([n,b])=>{
    if(!n||n.includes('..')||n[0]==='/')throw Error('Invalid file path');
    const name=te.encode(n),body=typeof b==='string'?te.encode(b):new Uint8Array(b);
    return {name,body,crc:crc32(body)};
  });
  const len=data.reduce((t,o)=>t+76+2*o.name.length+o.body.length,22);
  if(len>0x7fffffff||data.length>65534)throw Error('Kit too large');
  const u=new Uint8Array(len),v=new DataView(u.buffer);
  let i=0;
  function w(n){v.setUint16(i,n,true);i+=2}
  function d(n){v.setUint32(i,n,true);i+=4}
  function bytes(b){u.set(b,i); i+=b.length}
  function header(o){
    w(20);w(0x800);w(0);w(0);w(33);d(o.crc);d(o.body.length);d(o.body.length);w(o.name.length);w(0);
  }
  for(const o of data){
    o.offset=i;d(0x04034b50);header(o);bytes(o.name);bytes(o.body);
  }
  const pos=i;
  for(const o of data){
    d(0x02014b50);w(20);header(o);w(0);w(0);w(0);d(0);d(o.offset);bytes(o.name);
  }
  const size=i-pos;d(0x06054b50);w(0);w(0);w(data.length);w(data.length);d(size);d(pos);w(0);
  return u;
}
scope.IXZip=IXZip;
scope.IXCRC=crc32;
})(globalThis);
