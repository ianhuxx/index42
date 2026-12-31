
'use strict';
// A position is [cup ID, column, row, optional divider ID]. Origin is the rear left.
const cupInfo=new Map();
for(const a of IXData.nested){
  if(!cupInfo.has(a.cup)){
    const pencil=a.cup==='Cup_Pencil';
    const [w,h,z]=pencil?[1,4,30]:a.cup.slice(4).split(/[x_]/).map(Number);
    cupInfo.set(a.cup,{w,h,z,pencil,models:[]});
  }
  cupInfo.get(a.cup).models.push(a);
}
function packCups(id,input){
  if(!/^[WS](44|64|88)$/.test(id)||!Array.isArray(input)||!input.length||input.length>17)throw Error('Unsupported cup layout');
  const cols=id[0]==='S'?2:4,cups=[],taken=new Set(),rects=[];
  const pencil=input.some(x=>x[0]==='Cup_Pencil');
  const width=cols*42+(pencil?26:0);
  let height=0;
  for(const [name,x,y,part] of input){
    const c=cupInfo.get(name);
    if(!c||!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||c.z>maxH(id)||y+c.h>4||
       (c.pencil?cols!==4||x!==4:x+c.w>cols))throw Error('Cup does not fit here');
    for(let i=x;i<x+c.w;i++)for(let j=y;j<y+c.h;j++){
      const k=i+10*j;if(taken.has(k))throw Error('Cups overlap');taken.add(k);
    }
    const divider=c.models.find(n=>n.id===part);
    if(part&&!divider)throw Error('Divider does not fit cup');
    cups.push([name,x,y,divider?.id||'']);
    const w=c.pencil?26:c.w*42,h=c.h*42;
    const parts=divider?divider.rects.map(([u,v,a,b])=>[u*w/divider.width,v*h/divider.depth,a*w/divider.width,b*h/divider.depth]):[[0,0,w,h]];
    for(const [u,v,a,b] of parts)rects.push([x*42+u,y*42+v,a,b,c.z,width]);
    height=Math.max(height,c.z);
  }
  return {id:'Cups-'+IXCRC(new TextEncoder().encode(JSON.stringify(cups))).toString(16),cups,width,depth:168,height,count:rects.length,rects,target:id[0]};
}
function cupBill(a){
  const single=a.cups.flatMap(([name,x,y,part])=>part?[name,cupInfo.get(name).models.find(n=>n.id===part)]:[name]);
  // Compare the exact parts multiset, independent of cell positions.
  const key=cups=>cups.flatMap(([n,x,y,p])=>p?[n,p]:[n]).sort().join('|');
  if(key(a.cups)===key(starterCups('W44')))return [{seven:single}];
  return single;
}
function cupNotes(a){
  if(!a?.cups)return a?.id||'—';
  return a.cups.map(([name,i,j,p])=>`${String.fromCharCode(65+i)}${j+1} ${name}${p?' + '+p:''}`).join(', ');
}
function starterCups(id){
  const small=[['Cup_1x4_30',0,0,'1x4-30-liner'],['Cup_1x2_30',1,0,'1x2-30-cross'],['Cup_1x1_30',1,2,''],['Cup_1x1_30',1,3,'']];
  if(id[0]==='W')small.push(['Cup_2x2_30',2,0,'2x2-30-liner'],['Cup_2x2_30',2,2,''],['Cup_Pencil',4,0,'Pencil-30-liner']);
  return small;
}
let rack;
function openRack(){
  const {id}=current(),items=active()?.cups;
  rack={id,cols:id[0]==='W'?4:2,items:items?structuredClone(items):[],selected:items?0:-1,choice:'Cup_1x1_30',past:[]};
  paper='cups';
  modal(l('Mix removable cups','拼独立小盒')+' · '+id,'<div id="cupEditor"></div>',
    btn('picker',ico('back',16)+l('Catalog','分格库'),'text')+btn('rackSave',l('Use layout','应用布局'),'btn primary'),true);
  drawRack();
}
function cupLabel(n){
 const c=cupInfo.get(n);
 return c.pencil?l('Pencil','笔盒'):`${c.w}×${c.h} · ${c.z} mm`;
}
function drawRack(){
 const {id,cols,items,selected,choice,past}=rack;
 const slot=items[selected],tile=cupInfo.get(choice);
 const w=cols*42+(cols===4?26:0);
 const pos=(x,y,width,height)=>`style="--x:${100*x*42/w}%;--y:${25*y}%;--w:${width*100/w}%;--h:${height*25}%"`;
 let grid='';
 for(let x=0;x<cols+(cols===4?1:0);x++)for(let y=0;y<(x===cols?1:4);y++){
   const pen=x===cols;
   if(items.some(([n,i,j])=>{const c=cupInfo.get(n);return x>=i&&x<i+c.w&&y>=j&&y<j+c.h}))continue;
   const label=String.fromCharCode(65+x)+(y+1);
   grid+=btn(`rackPlace:${x}:${y}`,pen?l('Pencil +','＋ 笔盒'):label,'emptySlot'+(pen?' pencil':''),pos(x,y,pen?26:42,pen?4:1)+` aria-label="${l('Place at','放在')} ${label}"`);
 }
 grid+=items.map(([name,i,j,p],k)=>{
    const c=cupInfo.get(name),d=c.models.find(q=>q.id===p);
    return btn('rackPick:'+k,`<span>${d?mapSVG(d):''}<strong>${d?d.count+l(' cells',' 格'):cupLabel(name).split(' · ')[0]}</strong></span>`,'filledSlot',pos(i,j,c.pencil?26:c.w*42,c.h)+` aria-label="${String.fromCharCode(65+i)}${j+1} ${cupLabel(name)}" aria-pressed="${k===selected}"`);
 }).join('');
 const menu=[...cupInfo].filter(([n,c])=>!c.pencil&&c.z<=maxH(id)&&c.w<=cols).map(([n,c])=>seg('rackChoice',n,cupLabel(n),slot?'':choice)).join('');
 const count=items.length?packCups(id,items).count:0;
 const actions=slot?`<div class="spread"><b>${String.fromCharCode(65+slot[1])}${slot[2]+1} · ${cupLabel(slot[0])}</b>${btn('rackRemove',l('Remove','移除'),'text')}</div>
 <div class="row rackChoices">${seg('rackInsert','none',l('Open','不分格'),slot[3]||'none')}${cupInfo.get(slot[0]).models.map(d=>seg('rackInsert',d.id,(d.id.endsWith('cross')?l('Cross','插片'):l('Liner','内衬'))+' · '+d.count,slot[3])).join('')}</div>`:
 `<p class="small muted">${l('Pick a cup, then tap its back-left square. Tap a placed cup to divide or remove it.','选好尺寸，点空位放置小盒的左后角。点已放置的小盒可分格或移除。')}${cols===4?l(' The right strip fits a pencil cup.','最右侧窄条可放笔盒。'):''}</p>`;
 $('cupEditor').innerHTML=`<div class="layoutgrid"><div><div class="designpad"><div class="map rackMap" style="width:min(100%,${w*1.85}px);aspect-ratio:${w}/168">${grid}</div></div>
 <p class="small muted" style="margin-top:8px">${items.length} ${l('cups','个小盒')} · ${count} ${l('cells','格')} · ${l('Front at bottom','前侧在下')}</p></div>
 <div class="editor"><div class="spread"><h3>${l('Cup sizes','小盒尺寸')}</h3>${ib('rackUndo','undo',l('Undo','撤销'),past.length?'':'disabled')}</div>
 <div class="row rackChoices">${menu}</div>${actions}
 <div class="row">${btn('rackFill',l('Try a mix','示例组合'),'btn')}${btn('rackClear',l('Clear grid','清空'),'text')}</div>
 <small>${l('42 mm pitch. Each cup has its own STL and A1 project. Identical parts share one file. Check quantities in the print list.','节距 42 mm。每种盒子都有独立 STL 和 A1 工程。相同零件合并为一份文件，请按清单数量打印。')}</small></div></div>`;
}
function editRack(act,v,j){
 const r=rack,items=r.items;
 const save=()=>{r.past.push(structuredClone(items));if(r.past.length>50)r.past.shift()};
 if(act==='rackChoice'){r.choice=v;r.selected=-1}
 if(act==='rackPick')r.selected=+v;
 if(act==='rackPlace'){
   const row=[+v===r.cols?'Cup_Pencil':r.choice,+v,j,''];
   try{packCups(r.id,[...items,row])}catch{return toast(l('That space is too small. Pick a smaller cup or another square.','这个位置放不下。换小一些的盒子或另选空位。'))}
   save();r.selected=items.push(row)-1;
 }
 if(act==='rackRemove'){save();items.splice(r.selected,1);r.selected=-1}
 if(act==='rackInsert'){save();items[r.selected][3]=v==='none'?'':v}
 if(act==='rackFill'){save();r.items=starterCups(r.id);r.selected=0}
 if(act==='rackClear'){save();r.items=[];r.selected=-1}
 if(act==='rackUndo'&&r.past.length){r.items=r.past.pop();r.selected=-1}
 if(act==='rackSave'){applyLayout(items.length?packCups(r.id,items):null);return}
 drawRack();
}
