/* Exercise public UI actions through a local DOM stub and read every ZIP member.
   Run with Node 22+ from the top level. An optional argument tests a self-contained release. */
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');process.chdir(root);
const els={},events={};
function mock(id){
 return {id,style:{},dataset:{},addEventListener(ev,fn){this[ev]=fn},classList:{add(){},remove(){}},
   querySelector(){return mock('q')},insertAdjacentHTML(){},append(e){e.parentElement=this},focus(){},close(){this.open=false},
   setAttribute(){},removeAttribute(){},showModal(){this.open=true},checkValidity(){return true}};
}
const doc=globalThis.document={documentElement:mock('html'),body:mock('body'),getElementById(id){return els[id]??=mock(id)},querySelector(){return mock('q')},addEventListener(ev,fn){events[ev]=fn}};
globalThis.location=new URL('https://example.invalid/index42/');doc.baseURI=location.href;
globalThis.window={scrollTo(){},addEventListener(){}};globalThis.localStorage={};
globalThis.fetch=async url=>new Response(fs.readFileSync(decodeURIComponent(url.pathname.replace(/^\/index42\//,''))));
const run=code=>vm.runInThisContext(code);
if(process.argv[2]){
 const html=fs.readFileSync(process.argv[2],'utf8');
 assert(!html.includes('<script src='));
 for(const m of html.matchAll(/<script>([\s\S]+?)<\/script>/g)){
   if(m[1].includes('function refresh()'))globalThis.IXPreview=(el,state)=>{el.last=state};
   run(m[1]);
 }
 globalThis.IXOffline=window.IXOffline;
 globalThis.IXMedia=window.IXMedia;
 assert(Object.keys(IXOffline).length>=20);
}else{
 for(const n of ['catalog','zip','files','custom','preview','cups','assembly','app']){
    if(n==='app')globalThis.IXPreview=(el,state)=>{el.last=state};
    run(fs.readFileSync(n+'.js','utf8'));
 }
}
function click(act){events.click({target:{closest:()=>({dataset:{act}})}})}
const read=v=>run('('+v+')');
(async()=>{
 if(process.env.STARTER_KIT){
   click('preset:cupset');
   const starter=read('bill(state)');
   const info=read("terms+'\\nBottom to top / 从下到上\\n'+buildNote()");
   const files=await IXFiles.bundle(starter,null,info,read('saveState(state,2)'));
   fs.writeFileSync(process.env.STARTER_KIT,files);
   console.log('Seven cups',starter.grams,starter.seconds,starter.plates);
   click('preset:studio');
 }
 // Verify real project choices and every resulting connector count.
 for(const name of ['two','three']){
   const s=read('preset("'+name+'")'),p=read('jointPlan(preset("'+name+'"))'),b=read('bill(preset("'+name+'"))');
   assert.deepEqual(read('restore(saveState(preset("'+name+'")))'),s);
   console.log(name,p.width,p.depth,p.height,p.ground,p.ties.length,p.keys.length,p.twins.length,b.grams,b.seconds,b.plates);
   if(name==='two'){assert.equal(p.keys.length,2);assert.equal(p.twins.length,1);assert.equal(p.ties.length,1)}
   else {assert.deepEqual(p.ground,[110,220]);assert.equal(p.ties.length,2);assert.equal(p.twins.length,0)}
   if(process.env.IX_SAMPLE_DIR){
     const kit=await IXFiles.bundle(b,null,read('terms+notesFor(preset("'+name+'"))'),read('saveState(preset("'+name+'"),2)'),read('kitExtras(preset("'+name+'"))'));
     fs.writeFileSync(path.join(process.env.IX_SAMPLE_DIR,'INDEX42_'+name+'.zip'),kit);
   }
 }
 click('preset:three');click('joints');assert(els.sheet.innerHTML.includes('Base'));click('onlyJoins');assert(els.sheet.innerHTML.includes('Link3Top'));click('close');
 click('column:1');click('front:scoop');assert.equal(read('door(current())'),'scoop');
 click('columns:drop');assert.equal(read('columns(state).length'),2);click('columns:copy');assert.equal(read('columns(state).length'),3);
 click('column:0');run("pickTop('Caddy')");assert.equal(read('current().id'),'S_Caddy');assert.equal(read('jointPlan(state).ties.length'),1);
 click('select:0');click('front:slot');click('labels');
 run("changeLabel(current(),0,'相机 <SD> & 键盘')");assert(read("labelArt(state)['Labels-1.svg']").includes('相机 &lt;SD&gt; &amp; 键盘'));
 assert(!read("assemblySheet(state)").includes('<SD>'));
 const enc=read("btoa(Array.from(new TextEncoder().encode(saveState(state)),v=>String.fromCharCode(v)).join(''))");
 location.hash='#build='+enc;run('navigate()');assert.equal(read('state.rows[0].labels[0]'),'相机 <SD> & 键盘');location.hash='';
 click('page:library');click('section:fronts');assert(els.blocks.innerHTML.includes('W44_OnlyScoop'));
 click('section:joins');assert(els.blocks.innerHTML.includes('Link3Top'));click('page:build');
 const randomChecks=run(`(()=>{
   let seed=5419;
   const next=n=>((seed=(seed*16807)%2147483647)%n);
   for(let rep=0;rep<1200;rep++){
     const cols=Array.from({length:next(3)+1},()=>{
       const slim=!!next(2);
       const ids=layerIDs.filter(id=>!slim||id[0]==='S');
       const rows=Array.from({length:next(5)+1},()=>({...slot(ids[next(ids.length)]),styles:[['dial','slot','scoop'][next(3)],['dial','slot','scoop'][next(3)]]}));
       const lid=next(2)?null:slot((slim?'S_':'W_')+(next(2)?'Tray':'Caddy'));
       return {slim,shade:0,rows,lid};
     });
     const s=arrange(cols,next(cols.length)),plan=jointPlan(s),b=bill(s);
     const qty=name=>b.files.find(v=>v.name==='STL/'+name+'.stl')?.qty||0;
     const neighbors=cols.reduce((n,c)=>n+1+Number(splitRow(c.rows[0],c)),-1);
     const expected=cols.reduce((n,c)=>n+2*(levels(c).length-1)+levels(c).slice(1).reduce((sum,r,i)=>sum+2*Number(splitRow(r,c)&&splitRow(c.rows[i],c)),0),0);
     if(qty('Bridge')!==neighbors*2||qty('EndPad')!==(neighbors?4:0)||qty('TopTie')!==plan.ties.length*2||qty('TwinKey')<plan.twins.length||qty('Key')<plan.keys.length||expected!==2*plan.twins.length+plan.keys.length)throw Error('connector count');
     if(qty('Dial')!==plan.modules.filter(m=>m.kind==='dial').length)throw Error('dial count');
     if(plan.modules.some(m=>['slot','scoop'].includes(m.kind)&&!qty(m.id+(m.kind==='scoop'?'_Scoop':'_Slot'))))throw Error('missing open front');
     if(b.plates!==b.files.filter(f=>f.name.startsWith('3MF/')).reduce((t,v)=>t+v.qty,0))throw Error('plate count');
     const roundtrip=restore(saveState(s));
     if(JSON.stringify(jointPlan(roundtrip))!==JSON.stringify(plan))throw Error('restore');
   }
   return true;
 })()`);
 assert(randomChecks);console.log('1200 combinations verified.');
 click('preset:studio');

 const initial=read('bill(state)');console.log('Studio',initial.grams,initial.seconds,initial.plates);
 assert(initial.grams>1600&&initial.plates>10);assert(els.ctrl.innerHTML.includes('W44'));
 for(const k of ['studio','workshop','starter','slim','cupset']){
   const s=read('preset("'+k+'")');
   assert.deepEqual(read('restore(JSON.stringify(preset("'+k+'")))'),s);
 }
 click('cups');click('rackFill');click('rackSave');
 assert.equal(read('active().cups.length'),7);
 assert.deepEqual(read('restore(saveState(state))'),read('state'));
 const summary=read('bill(state)');
 const seven=read('bill(preset("cupset"))');
 assert.equal(seven.plates,4);assert.equal(seven.seconds,77796);assert.equal(seven.grams.toFixed(2),'608.92');
 const pair=read("IXFiles.summarize(cupBill(packCups('S44',[['Cup_1x1_30',0,0],['Cup_1x1_30',1,0]])))");
 assert.equal(pair.plates,2);assert.equal(pair.files.length,2);assert(pair.files.every(f=>f.qty===2));
 for(const ext of ['STL'])for(const n of ['Cup_1x1_30','Cup_2x2_30']){
   assert.equal(summary.files.find(f=>f.name===ext+'/'+n+'.'+ext.toLowerCase()).qty,2);
 }
 assert.throws(()=>read("packCups('S44',[['Cup_2x2_30',0,0],['Cup_1x1_30',0,1]])"));
 assert.throws(()=>read("packCups('W44',[['Cup_2x2_50',0,0]])"));
 assert.throws(()=>read("packCups('S64',[['Cup_2x2_50',0,0,'1x1-30-cross']])"));
 assert.throws(()=>read("packCups('W_Tray',[['Cup_2x2_30',0,0]])"));
 click('cups');click('rackClear');click('rackChoice:Cup_2x2_30');click('rackPlace:0:1');
 click('rackInsert:2x2-30-cross');click('rackSave');
 assert.equal(read('active().count'),4);click('undo');click('undo');
 assert.equal(read('active().id'),'W30-patch');
 click('select:1');click('side:1');click('picker');assert(els.cards.innerHTML.includes('S30-grid-2x2'));assert(!els.cards.innerHTML.includes('S50-grid'));
 click('apply:S30-flex-cols');assert.equal(read('active().id'),'S30-flex-cols');
 click('custom');click('cell:0');click('cell:1');click('merge');assert.equal(read('draft.rects.length'),5);
 click('buildNew');assert(read('active().custom'));const sample=read('active()');
 assert.equal(read('restore(JSON.stringify(state)).rows[1].contents[1].id'),sample.id);
 click('mode:slim');assert(read('state.slim'));click('undo');assert(!read('state.slim'));
 click('add');click('layer:W64:0');click('move:3:-1');assert.equal(read('current().id'),'W64');
 click('remove:2');click('select:0');click('picker');click('apply:W74-grid-2x2');
 click('select:2');click('cups');click('rackFill');click('rackSave');
 click('kit');assert(els.sheet.innerHTML.includes(sample.id));
 const zip=await IXFiles.bundle(read('docData'),null,read('terms+buildNote()'),read('saveState(state,2)'));
 if(process.env.SAMPLE_KIT)fs.writeFileSync(process.env.SAMPLE_KIT,zip);
 click('close');click('page:library');
 assert.match(read('fields(false)'),/<select id="depth"[^>]*><option value="all" selected>/);
 click('clear');assert.match(read('fields(false)'),/<option value="all" selected>All heights/);
 assert.equal(read('byID.size'),253);assert.equal(IXData.nested.length,17);
 assert.equal(IXData.cat.length,253);assert.equal(new Set(IXData.cat.map(i=>i.id)).size,253);
 assert(IXData.cat.every(x=>x.grams>0&&x.seconds>0&&x.stl.length===x.qty.length));
 click('inspect:W30-flex-rows');click('close');
 click('section:cups');assert(els.blocks.innerHTML.includes('Pencil'));click('nested:2');click('close');
 click('section:base');click('block:W64');click('close');click('section:test');click('block:00_Fit');click('close');
 click('page:guide');click('page:build');click('lang');assert(els.view.last.rows.length===3);
 for(const kind of ['explode','open','top','closed'])click('view:'+kind);
 location.hash='#seven';run('navigate()');assert.equal(read('bill(state).plates'),4);
 location.hash='#fit';run('navigate()');assert(els.sheet.innerHTML.includes('00_Fit.3mf'));click('close');
 let bytes=0;const used=new Set();
 const dests=new Map();
 for(const s of [...Object.keys(IXData.base),...IXData.cat,...IXData.nested]){
   const chosen=IXFiles.summarize([s]);assert(chosen.plates>=1);
   for(const item of chosen.files){assert(item.qty>=1);used.add(item.source);if(dests.has(item.name))assert.equal(dests.get(item.name),item.source);dests.set(item.name,item.source)}
 }
 for(const f of seven.files)used.add(f.source);
 assert.equal(used.size,Object.keys(IXData.files).length);
 for(const [file,meta] of Object.entries(IXData.files)){
   const raw=await IXFiles.get(file);bytes+=raw.length;
   assert(raw.length>84);
   if(file.endsWith('.stl'))assert.equal(raw.length,84+new DataView(raw.buffer).getUint32(80,true)*50);
   else assert.equal(raw[0],80);
   if(fs.existsSync(file))assert.equal(Buffer.compare(raw,fs.readFileSync(file)),0);
 }
 console.log('PASS',used.size,'model files checked,',bytes,'bytes. Sample kit',zip.length,'bytes.');
})().catch(e=>{console.error(e);process.exitCode=1});
