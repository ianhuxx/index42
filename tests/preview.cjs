/* Verify the standalone renderer and pointer control without opening a browser.
   Use node tests/preview.cjs. To write PNG samples pass a folder as the first
   argument and install pngjs. Text calls are checked separately from pixels. */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const output=process.argv[2];
if(output)fs.mkdirSync(output,{recursive:true});
const shots=[],capture=new Set(),callbacks=new Map(),angles=[],selections=[],events={},labels=[];
let image, seq=0;
const context={
  createImageData(w,h){return {width:w,height:h,data:new Uint8ClampedArray(w*h*4)}},
  putImageData(img){image=img;labels.length=0;},clearRect(){image=null;labels.length=0;},
  save(){},restore(){},setTransform(...t){assert(t.every(Number.isFinite))},
  fillText(text,x,y,width){assert(width>0);labels.push(text);}
};
const canvas={width:0,height:0,style:{},
  setAttribute(k,v){this[k]=v;},
  addEventListener(k,fn){assert(!events[k],k+' was bound twice');events[k]=fn;},
  getContext(){return context;},getBoundingClientRect(){return {width:600,height:454,top:0,left:0};},
  setPointerCapture(id){capture.add(id);},hasPointerCapture(id){return capture.has(id);},releasePointerCapture(id){capture.delete(id);}
};
const host={replaceChildren(c){c.parentNode=this},getBoundingClientRect(){return canvas.getBoundingClientRect()}};
global.document={createElement(t){assert.equal(t,'canvas');return canvas;}};
global.matchMedia=()=>({matches:true});
global.requestAnimationFrame=fn=>{callbacks.set(++seq,fn);return seq;};
global.cancelAnimationFrame=n=>callbacks.delete(n);
function tick(){for(const [key,fn] of callbacks){callbacks.delete(key);fn(0);}}
require('../preview.js');
const baseline={angle:-26,elevation:9,selected:-1};
const a={rows:[{id:'W88',style:'scoop',label:'Cables'},{id:'S44',style:'slot',label:'AUX',styleR:'scoop',labelR:'USB'},{id:'W44',style:'dial',label:'Patch'}],tray:true,trayLabel:'Keys',trayId:'W_Caddy',color:'#e4dfd2',selected:1};
const b={slim:true,rows:[{id:'S64',style:'slot',label:'FX'},{id:'S_Chest',label:'Bits'}],color:'#adb6a7',selected:-1};
const c={rows:[{id:'S44',styleR:'slot'},{id:'S44',style:'slot',styleR:'scoop'}],color:'#caac91',selected:-1};
const stack={columns:[a,b,c],banks:3,currentBank:0,feet:true,topTies:true,angle:0,elevation:24};
const render=(state,name)=>{
  IXPreview(host,state,(...args)=>selections.push(args),(...args)=>angles.push(args));
  if(!image)return;
  const hash=crypto.createHash('sha256').update(image.data).digest('hex');
  if(name){
    shots.push([name,hash,labels.join(',')]);
    if(output)fs.writeFileSync(path.join(output,name+'.png'),require('pngjs').PNG.sync.write(image));
  }
  return hash;
};
const send=(kind,x,y,pointerId=7)=>events[kind]({pointerId,clientX:x,clientY:y,isPrimary:true,button:0});
const tap=(x,y)=>{send('pointerdown',x,y);send('pointerup',x,y);send('click',x,y);};
const h1=render({...baseline,...a},'variants');
assert(labels.includes('Cables'));assert(labels.includes('AUX'));assert(labels.includes('USB'));
assert(labels.includes('Patch'));assert(labels.includes('Keys'));
assert.notEqual(h1,render({...baseline,...a,rows:a.rows.map(r=>({...r,style:'dial',styleR:'dial'}))}));
assert.match(canvas.style.cssText,/touch-action:none/);
const front={...stack,angle:-26,elevation:8};
render(front,'banks');
assert(labels.includes('Bits'));
tap(110,242);tap(310,275);tap(461,302);
assert.deepEqual(selections.map(v=>v[2]),[0,1,2]);
assert.equal(selections[1][1],0);
tap(62,218);tap(195,218);
assert.deepEqual(selections.slice(-2),[[1,0,0],[1,1,0]]);
const three=render(stack,'three');
const x0=canvas.width,y0=canvas.height,n=selections.length;
send('pointerdown',180,224);assert(capture.has(7));
send('pointermove',184,226);assert.equal(callbacks.size,0);
send('pointerup',184,226);send('click',184,226);
assert(!capture.has(7));assert.equal(selections.length,n+1);assert.equal(angles.length,0);
send('pointerdown',270,200);send('pointermove',272,180,42);assert(!callbacks.size);
send('pointermove',294,211);send('pointermove',320,240);assert.equal(callbacks.size,1);
tick();assert(canvas.width<x0&&canvas.height<y0);
send('pointermove',380,275);send('pointerup',380,275);send('click',380,275);
assert.deepEqual([canvas.width,canvas.height],[x0,y0]);assert.equal(angles.length,1);
assert(angles[0][0]<0&&angles[0][1]>24);assert.equal(selections.length,n+1);assert(!callbacks.size&&!capture.size);
assert.equal(render(stack),three);
send('pointerdown',280,224);send('pointermove',340,40);tick();send('pointercancel',340,40);
assert.equal(render(stack),three);assert.equal(angles.length,1);
send('pointerdown',200,200);send('pointermove',200,206);send('pointerup',200,900);
assert.equal(angles[1][1],89.9);assert.equal(callbacks.size,0);
const exploded=render({...stack,explode:true,angle:15,elevation:29},'exploded');
assert.notEqual(exploded,three);
const rear=render({...stack,angle:145,elevation:25},'rear');
assert.notEqual(rear,three);assert.equal(labels.length,0);
const bare={columns:[c,c],feet:true,topTies:true,elevation:50};
assert.notEqual(render(bare,'bridges'),render({...bare,topTies:false}));
assert.notEqual(render({...bare,elevation:8}),render({...bare,feet:false,elevation:8}));
const capped={columns:[a,a],feet:true,elevation:45};
assert.equal(render(capped),render({...capped,topTies:true}));
const unequal={columns:[{...a,tray:false},b],feet:true,elevation:45};
assert.equal(render(unequal),render({...unequal,topTies:true}));
assert.notEqual(render({...a,banks:2}),render({...a,banks:1}));
render({rows:[]});assert.equal(image,null);
console.log('Pass. Independent stacks, paired fronts, caddy, labels, bridges, drag, cancellation and selection.');
if(output) console.table(shots.map(([name,hash,text])=>({name,hash:hash.slice(0,10),text})));
