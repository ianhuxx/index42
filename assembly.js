
'use strict';
// Keep one active column for backward compatibility with saved single-stack builds.
const pitch=c=>c.slim?110:220;
const columnId=i=>String.fromCharCode(65+i);
const splitRow=(r,c)=>r.id[0]==='S'&&!c.slim;
const levels=c=>c.lid?[...c.rows,c.lid]:c.rows;
const door=(r,i=0)=>r.id.includes('_')?'open':r.styles?.[i]||'dial';
const faceType=t=>({dial:l('Dial','旋钮锁'),slot:l('Finger slot','指孔'),scoop:l('Scoop','弧口'),open:l('Open','敞口')})[t];
const tagText=(r,i)=>r.labels?.[i]||'';
const tagSafe=v=>[...String(v??'').replace(/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/g,' ')].slice(0,22).join('').trim();
const focusIndex=s=>s.focus||0;
function columns(s){
 const {focus,neighbors,...main}=s;
 const out=[...(neighbors||[])];out.splice(focusIndex(s),0,main);return out;
}
function arrange(cols,i){
 if(cols.length===1)return cols[0];
 return {...cols[i],focus:i,neighbors:cols.filter((v,j)=>j!==i)};
}
function switchColumn(i,row,j=0){
 const cols=columns(state);
 if(!cols[i])return;
 state=arrange(cols,i);select(row??state.rows.length-1,j);
}
function changeColumns(op){
 const cols=columns(state),i=focusIndex(state);
 if(op==='drop'&&cols.length===1||op!=='drop'&&cols.length===3)return;
 backup();
 if(op==='drop'){cols.splice(i,1);state=arrange(cols,Math.min(i,cols.length-1))}
 else{
   const next=op==='copy'?structuredClone(cols[i]):{slim:op==='single',rows:[{...slot(op==='single'?'S44':'W44'),styles:['scoop','dial']}],shade:cols[i].shade,lid:null};
   cols.splice(i+1,0,next);state=arrange(cols,i+1);
 }
 closeModal();select(state.rows.length-1);
}
function newColumn(){
 modal(l('Add a column on the right','在右边加一列'),`<p class="muted">${l('Each column can have its own width, layers and top. The print kit includes the connections.','每列都能独立选择宽度、层高和顶盘，下载时会自动配齐连接件。')}</p>`+
 [['single','S44',l('Narrow · 110 mm','窄柜 · 110 mm')],['wide','W44',l('Wide · 220 mm','宽柜 · 220 mm')],['copy',state.rows[0].id,l('Duplicate this column','复制当前列')]].map(([key,id,text])=>btn('columns:'+key,picture(id,true)+`<b>${text}</b>`+ico('plus'),'pick')).join(''));
}
// X positions are measured from the left nominal edge. Z omits the common foot height.
// Coalesce only *matching* rear half-sockets. A wide layer has no middle seam sockets.
function jointPlan(s){
 const cols=columns(s),rear=new Map(),tops=new Map(),ground=[],tags=[],modules=[];
 let start=0,tall=0,hasDial=false;
 function pair(map,x,z,side){
  const id=x+'/'+z;
  if(!map.has(id))map.set(id,{x,z,sides:[]});
  map.get(id).sides.push(side);
 }
 cols.forEach((c,i)=>{
   const w=pitch(c),allRows=levels(c),last=allRows.length-1;
   let z=0;
   if(i)ground.push(start);
   if(splitRow(c.rows[0],c))ground.push(start+110);
   allRows.forEach((r,j)=>{
     const split=splitRow(r,c),count=split?2:1;
     if(j){
       pair(rear,start,z,'L');pair(rear,start+w,z,'R');
       if(split&&splitRow(allRows[j-1],c)){
         pair(rear,start+110,z,'R');pair(rear,start+110,z,'L');
       }
     }
     for(let k=0;k<count;k++){
       const kind=door(r,k),code=columnId(i)+(j+1)+(split?(k?'R':'L'):'');
       const item={code,id:r.id,kind,label:tagText(r,k),inside:resolve(r.contents[k]),x:start+k*w/count,w:w/count,z,h:height(r.id)};
       modules.push(item);tags.push({...tagSpec(r,k),code,label:item.label,id:r.id});
       if(kind==='dial')hasDial=true;
     }
     z+=height(r.id);
     if(j===last&&!c.lid){
       pair(tops,start,z,'L');pair(tops,start+w,z,'R');
       if(split){pair(tops,start+110,z,'R');pair(tops,start+110,z,'L')}
     }
   });
   tall=Math.max(tall,z+(c.lid?0:2.55));start+=w;
 });
 const joins=[...rear.values()],ties=[...tops.values()].filter(v=>v.sides.length===2);
 for(const tie of ties)tall=Math.max(tall,tie.z+3.2);
 const twins=joins.filter(v=>v.sides.length===2),keys=joins.filter(v=>v.sides.length===1);
 const feet=ground.length>0;
 const D=hasDial?210.5:196;
 const back=joins.length?2.8:0;
 return {ground,feet,joins,twins,keys,ties,tags,modules,span:start,width:+(start-.6).toFixed(1),depth:+(D+back).toFixed(1),height:+(tall+(feet?2.4:0)).toFixed(2)};
}
function jointParts(plan,existing={}){
 const out=[],add=(n,q)=>{for(let i=0;i<q;i++)out.push(n)};
 let tied=plan.ties.length;
 if(plan.feet){
   const n=plan.ground.length;
   if(n<=2){
     const matched=tied>=n;
     add('Link'+(n+1)+(matched?'Top':''),1);if(matched)tied-=n;
   }else{add('EndPads',1);add('BridgePair',n)}
 }
 add('TopTies',tied);
 add('TwinJoin',plan.twins.length-(existing.TwinKey||0));
 add('RearJoin',plan.keys.length-(existing.Key||0));
 return out;
}
function printPlates(id,style){
 if(!style||style==='dial'||style==='open')return modulePlates(id);
 const parts=[id+'_OpenA'];
 if(id==='W64'||id==='W88')parts.push(id+'_OpenB');
 parts.push(id+(style==='slot'?'_Slot':'_Scoop'));
 return parts;
}
function assemblyBill(s){
 const plan=jointPlan(s),list=[],extras={};
 for(const {id,kind,inside} of plan.modules){
   const plates=printPlates(id,kind);
   list.push(...plates);
   for(const plate of plates)for(const [n,q] of Object.entries(db[plate].parts))extras[n]=(extras[n]||0)+q;
   if(inside?.cups)list.push(...cupBill(inside));else if(inside)list.push(inside);
 }
 list.push(...jointParts(plan,extras));
 return IXFiles.summarize(list);
}
function tagSpec(r,j){
 const w=r.id[0]==='W',k=door(r,j);
 if(k==='slot'||k==='scoop'||r.id.endsWith('Caddy'))return {w:w?46:24,h:10,shape:'rect',recess:.6};
 if(r.id.endsWith('Tray'))return {w:w?46:24,h:6,shape:'rect',recess:0};
 return {w:k==='dial'?(w?44:23):(w?46:35),h:6,shape:'round',recess:k==='dial'?.6:.65};
}
function labelArt(s){
 const {tags}=jointPlan(s);
 const sheets={};
 for(let start=0;start<tags.length;start+=45){
   const items=tags.slice(start,start+45);
   let out=`<svg xmlns="http://www.w3.org/2000/svg" width="210mm" height="297mm" viewBox="0 0 210 297">
   <rect width="210" height="297" fill="#fff"/><g font-family="Arial,'PingFang SC','Microsoft YaHei',sans-serif" fill="#20221f">
   <text x="16" y="18" font-size="5" font-weight="bold">INDEX 42     /     ${start/45+1}</text>
   <text x="16" y="26" font-size="3.2">100% · Actual size · Adhesive paper   /   原尺寸打印，使用不干胶纸</text>
   <path d="M144 16v4m0-2h50m0-2v4" fill="none" stroke="#333" stroke-width=".16"/><text x="169" y="24" text-anchor="middle" font-size="2.8">50 mm</text>`;
   items.forEach(({w,h,shape,code,label,id},i)=>{
     const x=16+61*(i%3),y=36+16*Math.floor(i/3);
     const units=[...label].reduce((n,c)=>n+(c.codePointAt(0)>255?1.05:/[WM@%]/.test(c)?.98:.74),0);
     const fs=Math.min(h*.54,(w-4)/Math.max(1,units));
     out+=`<g transform="translate(${x} ${y})"><text y="-1.3" font-size="2.5" fill="#59605a">${code}   ${id}    ${w} × ${h} mm</text>
     <rect width="${w}" height="${h}" rx="${shape==='round'?3:1}" stroke="#777" fill="white" stroke-width=".13"/>
     <text x="${w/2}" y="${h/2+fs*.33}" font-size="${fs}" font-weight="600" text-anchor="middle">${safe(label)}</text></g>`;
   });
   sheets['Labels-'+(start/45+1)+'.svg']=out+'</g></svg>';
 }
 return sheets;
}
function downloadTags(){
 const files=labelArt(state),names=Object.keys(files);
 if(names.length===1)IXFiles.save('INDEX42-labels.svg',files[names[0]],'image/svg+xml;charset=utf-8');
 else IXFiles.save('INDEX42-labels.zip',IXZip(files),'application/zip');
}
function notesFor(s){
 const p=jointPlan(s);
 const joint=v=>`X${v.x} Z${v.z}`;
 const list=p.modules.map(u=>`${u.code}  ${u.id}  ${u.kind}  ${u.label?'['+u.label+']  ':''}${cupNotes(u.inside)}`).join('\n');
 return `${list}

A–C left to right / 从左到右，层号从下到上，L/R 同层左右
Finished size / 组合外形  ${p.width} × ${p.depth} × ${p.height} mm
${p.feet?`Bridge × ${p.ground.length*2}    X ${p.ground.join(', ')}    Y 38 + 145
EndPad × 4    X 5.3 + ${p.span-5.3}    Y 38 + 145
Fit the pads and bridges under the cases, pegs up. Seat the pair of bridges at each seam. Use pads at the four outside corners.
每道底缝放两块连板，凸点朝上，对准前后底孔。最外四角放脚垫，整排升高 2.4 mm。
`:''}Key × ${p.keys.length}    ${p.keys.map(v=>`X${+(v.x+(v.sides[0]==='L'?5.3:-5.3)).toFixed(1)} Z${v.z}`).join(' / ')}
TwinKey × ${p.twins.length}    ${p.twins.map(joint).join(' / ')}
TopTie × ${p.ties.length*2}    ${p.ties.map(joint).join(' / ')}
Measurements in mm from nominal left edge and bottom of cases before adding feet. Insert rear keys only at matched horizontal joints. Use one TwinKey instead of two single keys at each indicated crossing. Place two TopTies over matching exposed posts. Remove ties and keys before separating cases. Some plates include spare parts.
坐标从柜体名义左边缘与柜底起算，单位 mm，不含垫脚。层缝从背面插入单键，四角相接的位置用一枚双键替代两枚单键。齐平裸顶的前后定位柱各套一片顶扣。拆开前先取下顶扣和插键。随盘含备用件。
The assembly is for a level desk. Lift modules separately. Support open drawers, especially latch-free fronts.
仅用于水平桌面，分开搬运。无锁抽屉可完全抽出，拉开时托住底部。
Slide the chosen front onto the two dovetails. Only the dial version needs Cam, Dial and Fin.
将面板沿两侧燕尾滑入。只有旋钮锁款需要安装锁舌、旋钮和拨片。
Print SVG labels on adhesive stock at actual size. Verify the 50 mm line. Blank outlines are for handwriting.
标签用不干胶纸按 100% 打印，先量 50 mm 标线。空白标签可手写。`;
}


function faceGlyph(type,id){
 const v=type==='dial'?'<circle cx="32" cy="15" r="7" fill="#434741"/><path d="M32 10v10" stroke="white" stroke-width="2"/>':
 type==='scoop'?'<path d="M22 2h20c-3 0-1 9-10 9S25 2 22 2Z" fill="#4b5048"/>':
 '<rect x="22" y="11" width="20" height="8" rx="4" fill="#494d45"/>';
 return `<svg aria-hidden="true" viewBox="0 0 64 30" width="60" height="28"><rect x="1" y="2" width="62" height="26" rx="4" fill="#fbfaf7" stroke="#464b42" stroke-width="1.3"/>${v}<rect x="6" y="12" width="12" height="5" rx="1" stroke="#898d83" fill="#f7f6ee"/></svg>`;
}
function formDetails(r){
 const f=door(r,side),tag=tagSpec(r,side);
 return `<section class="faceForm">
 <div class="spread"><h2>${f==='open'?l('Label','标签'):l('Drawer front','抽屉面板')}</h2>
 ${twin(r)?`<div class="segments">${seg('side',0,l('Left','左侧'),side)}${seg('side',1,l('Right','右侧'),side)}</div>`:btn('labels',l('Label sheet','标签排版'),'text')}</div>
 ${f==='open'?'':`<div class="frontOpts">${['dial','scoop','slot'].map(k=>seg('front',k,faceGlyph(k,r.id)+faceType(k),f)).join('')}</div>`}
 <div class="tagLine"><input id="caption" type="text" autocomplete="off" maxlength="22" aria-label="${l('Label text','标签文字')}" value="${safe(tagText(r,side))}" placeholder="${l('Label this compartment','填写标签文字')}"><span>${tag.w} × ${tag.h} mm</span></div>
 <div class="spread"><small>${tag.recess?l('Recess · adhesive paper','内凹贴标位 · 不干胶纸'):l('Stick to the flat front','贴在正面平直处')}</small>${twin(r)?btn('labels',l('Label sheet','标签排版'),'text'):''}</div></section>`;
}
function labelDialog(){
 const {tags}=jointPlan(state);
 modal(l('Label sheet','标签排版'),`<p>${l('Edit a label here or leave it blank for handwriting. Print the SVG at 100% on A4 adhesive stock. Check the 50 mm rule before cutting.','可以在这里编辑，也可以留白手写。用 A4 不干胶纸按原尺寸打印 SVG，裁切前量一下 50 mm 标线。')}</p>
 <div class="tagList">${tags.map((item,i)=>`<label><b>${item.code}</b><span>${item.id}<small>${item.w} × ${item.h} mm</small></span><input id="tag-${i}" maxlength="22" type="text" value="${safe(item.label)}" placeholder="${l('Blank','留白')}"></label>`).join('')}</div>`,
 btn('setTags',l('Apply','应用'),'btn')+btn('saveTags',ico('download',16)+l('Save & download SVG','保存并下载 SVG'),'btn primary'));
}
function changeLabel(r,j,v){
 const labels=r.labels||['',''];labels[j]=tagSafe(v);
 if(labels.some(Boolean))r.labels=labels;else delete r.labels;
}
function applyTags(getFile){
 backup();let i=0;
 for(const c of columns(state))for(const r of levels(c))for(let j=0;j<(splitRow(r,c)?2:1);j++)changeLabel(r,j,$('tag-'+i++).value);
 closeModal();refresh();if(getFile)downloadTags();
}
function bankBar(s){
 const cols=columns(s),k=focusIndex(s);
 const tops={none:l('No topper','无顶盘'),Tray:l('Tray · 16','浅盘 · 16'),Caddy:l('Caddy · 34','敞口盒 · 34')};
 return `<section class="columnMenu"><div class="spread">
 <div class="colTabs">${cols.map((v,i)=>seg('column',i,l('Column ','第 ')+columnId(i)+l('',' 列'),k)).join('')}</div>
 ${cols.length<3?btn('newCol',ico('plus',15)+l('Add column','并排加一列'),'text'):''}${cols.length>1?ib('columns:drop','close',l('Remove this column','移除当前列')):''}</div>
 <div class="specs"><label>${l('Width','柜宽')}${selector('widthMode',l('Column width','本列宽度'),{slim:'110 mm',wide:'220 mm'},s.slim?'slim':'wide')}</label>
 <label>${l('Top','顶部')}${selector('topper',l('Choose top','选择顶部'),tops,s.lid?s.lid.id.split('_')[1]:'none')}</label></div></section>`;
}
function pickTop(value){
 backup();
 const lid=state.lid;
 if(value==='none')state.lid=null;
 else{
   const id=(state.slim?'S_':'W_')+value;
   state.lid=lid?{...lid,id}:slot(id);
 }
 select(state.lid?state.rows.length:state.rows.length-1);
}
function connectionMap(s){
 const p=jointPlan(s),w=p.span;
 const cuts=p.modules.filter(v=>v.z===0);
 const W=w+24,H=221;
 // Top-down view of the foot locations. Scale Y separately in the narrow layout.
 const pad=(x,y,double)=>`<g transform="translate(${x} ${y})"><rect x="${double?-10:-4.6}" y="-11.8" width="${double?20:9.2}" height="23.6" rx="2.1" fill="${double?'#bd431d':'#46534a'}"/>${(double?[-5.3,5.3]:[0]).map(a=>`<rect x="${a-2.2}" y="-7" width="4.4" height="14" rx="1.4" fill="#fff9e8"/>`).join('')}</g>`;
 const points=p.feet?[5.3,...p.ground,w-5.3]:[];
 return `<svg viewBox="-12 -8 ${W} ${H}" role="img" aria-label="${l('Foot placement, front at bottom','底部连接板位置，正面朝下')}" class="jointDrawing">
 ${cuts.map(t=>`<rect x="${t.x+.8}" y="1" width="${t.w-1.6}" height="194" rx="6" fill="#f9f8f4" stroke="#6a6e64" stroke-width="1.1"/><text x="${t.x+t.w/2}" y="105" fill="#3c4039" text-anchor="middle" font-size="13" font-weight="650">${t.code}</text><path d="M${t.x+13} 188h${t.w-26}" stroke="#abafa5" stroke-width="2"/>`).join('')}
 ${points.map((x,i)=>[38,145].map(y=>pad(x,196-y,i>0&&i<points.length-1)).join('')).join('')}
 <path d="M${w/2-5} 201h10l-5 6z" fill="#353c34"/></svg>`;
}
function rearMap(s){
 const p=jointPlan(s),w=p.span,H=p.height;
 const sym=(x,z,pair)=>`<rect x="${x-(pair?9:4.4)}" y="${H-z-7.7}" width="${pair?18:8.8}" height="15.4" rx="2" fill="${pair?'#b74118':'#46534a'}" stroke="white" stroke-width=".65"/>`;
 return `<svg viewBox="-10 -9 ${w+20} ${H+18}" class="jointDrawing rearDrawing" aria-label="${l('Back view','背面视图')}" role="img">
 ${p.modules.map(t=>`<rect x="${w-t.x-t.w+.6}" y="${H-t.z-t.h+.4}" width="${t.w-1.2}" height="${t.h-.8}" rx="3" fill="#fbfaf6" stroke="#828579" stroke-width=".8"/><text x="${w-t.x-t.w/2}" y="${H-t.z-t.h/2+3.3}" text-anchor="middle" fill="#3b4137" font-size="10">${t.code}</text>`).join('')}
 ${p.keys.map(t=>sym(w-(t.x+(t.sides[0]==='L'?5.3:-5.3)),t.z,false)).join('')}
 ${p.twins.map(t=>sym(w-t.x,t.z,true)).join('')}
 ${p.ties.map(t=>`<rect x="${w-t.x-9.2}" y="${H-t.z-3.2}" width="18.4" height="3.2" fill="#b74118"/>`).join('')}</svg>`;
}
function jointCopy(s){
 const p=jointPlan(s);
 return `<div class="jointDetails">
 ${p.feet?`<section><div class="jointFig">${connectionMap(s)}</div><h3>${l('Base · front at bottom','底座 · 正面朝下方')}</h3>
 <p>${l('Orange bridges','橙色连板')} × ${2*p.ground.length}　${l('End pads','深色脚垫')} × 4</p>
 <p class="small muted">${l('Place the bridges pegs up. At each seam, straddle the front and rear pairs of sockets. Put level pads at the outer corners. Lower the cases onto them.','凸点朝上，每条底缝前后各放一块，分别跨接左右底孔。最外侧四角放等高脚垫，再垂直落下盒体。')}</p></section>`:''}
 <section><div class="jointFig">${rearMap(s)}</div><h3>${l('Rear · viewed from behind','后侧 · 从背面看')}</h3>
 <p>${l('Key','单键')} × ${p.keys.length}　${l('TwinKey','双键')} × ${p.twins.length}　${l('Top ties','顶扣')} × ${p.ties.length*2}</p>
 <p class="small muted">${l('Seat upper modules on the posts. Insert single keys at dark marks, double keys at orange crossings. Paired exposed posts at equal heights take two top ties per seam. Remove them before adding a layer.','上层对准定位柱落下。背面深色处插单键，橙色交叉处插双键。等高裸顶跨缝前后各放一片顶扣。加层前先取下顶扣。')}</p></section></div>`;
}
function joints(){
 const p=jointPlan(state),standalone=jointParts(p);
 modal(l('Connect the cases','柜体怎么连接'),jointCopy(state)+
 `<p class="notice">${l('For stationary use on a level desk. The bridges locate the cases laterally and allow vertical lift-off. Move modules separately.','连接板限制水平错位，可向上拆卸。仅适合水平桌面，请分开搬动。')}</p>
 <p class="muted small">${l('The full kit accounts for keys already on module plates. Hardware-only downloads include every key shown.','全套下载会扣除随柜附带的插键。单独下载连接件则包含图示所需的全部插键。')}</p>`,
 btn('block:JoinFit',l('Test fit · 4.6 g','接口试片 · 4.6 g'),'btn')+(standalone.length?btn('onlyJoins',ico('download',16)+l('Connectors only','仅下载连接件'),'btn primary'):btn('newCol',ico('plus',16)+l('Add column','并排加一列'),'btn primary')),true);
}
function onlyJoins(){
 docData=IXFiles.summarize(jointParts(jointPlan(state)));paper='joins';
 modal(l('Connectors only','仅下载连接件'),`<p>${docData.plates} ${l('plates','盘')} · ${weight(docData.grams)} · ${time(docData.seconds)}</p>`+listFiles(docData),downloadButtons());
}
function threeAcross(){
 const one=(kind,label)=>({slim:true,rows:[{...slot('S44'),styles:[kind,'dial'],labels:[label,'']}],shade:0,lid:null});
 return arrange([one('scoop','PICKS'),one('slot','SD'),one('dial','USB')],0);
}
function duo(){
 const c=threeAcross();
 const cols=columns(c).slice(0,2);
 cols[0].rows.push({...slot('S44','S30-photo'),styles:['slot','dial'],labels:['PHOTO','']});
 cols[1].rows.push({...slot('S44'),styles:['scoop','dial'],labels:['AUDIO','']});
 return arrange(cols,0);
}


function accessories(tab){
 const hardware={
  JoinFit:l('Test two bottom sockets','底孔试装'),
  Link2:l('Two cases · base','双盒底座'),Link3:l('Three cases · base','三盒底座'),
  Link2Top:l('Two cases · base and top','双盒底座与顶扣'),Link3Top:l('Three cases · base and top','三盒底座与顶扣'),
  BridgePair:l('Two bridges','底部连板一对'),EndPads:l('Four corner pads','外角脚垫四枚'),
  RearJoin:l('Single rear key','后侧单键'),TwinJoin:l('Double rear key','后侧双键'),TopTies:l('Two top ties','顶扣一对')};
 const sets=tab==='joins'?Object.entries(hardware):layerIDs.filter(id=>!id.includes('_')).flatMap(id=>['Scoop','Slot'].map(kind=>[id+'_'+(id==='W44'?'Only':'')+kind,id+' · '+faceType(kind.toLowerCase())]));
 $('blocks').innerHTML=(tab==='joins'?`<p style="margin:15px 0">${l('One plate per kit. Use the base with top ties only on level, uncovered cases.','每款各一盘。有顶扣的套件只适合等高且顶部定位柱裸露的盒子。')}</p>${btn('joints',l('Show my connections','查看我的连接方式'),'text')}`:`<p style="margin:16px 0">${l('Replacement fronts for existing drawers. Use the original dovetails. Remove the old dial assembly with its face.','现有抽屉可以直接换面板。拆下原面板和锁具，沿原有燕尾槽装入新面板。')}</p>`)
 +sets.map(([id,name])=>btn('block:'+id,(tab==='fronts'?faceGlyph(id.endsWith('Slot')?'slot':'scoop'):ico('link',22))+`<span>${name}<small>${id} · ${weight(db[id].grams)} · ${time(db[id].seconds)}</small></span>`+ico('next'),'pick')).join('');
}


function assemblySheet(s){
 const p=jointPlan(s);
 return `<!DOCTYPE html><html lang="${zh?'zh-CN':'en'}"><meta charset="utf-8"><title>INDEX 42 · Assembly / 装配</title>
 <meta name="viewport" content="width=device-width,initial-scale=1"><style>
 body{font:15px/1.5 system-ui,sans-serif;max-width:880px;margin:4% auto;padding:0 5%;color:#232722}
 .jointDetails{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(280px,100%),1fr));gap:22px}.jointFig{height:190px;background:#f2f3ef}
 svg{height:100%;width:100%}h1{font-size:25px}h3{margin:10px 0}p{margin:6px 0}pre{white-space:pre-wrap;font:13px/1.6 system-ui;overflow-wrap:anywhere}
 </style><h1>INDEX 42　 /　 ${p.width} × ${p.depth} × ${p.height} mm</h1>
 ${jointCopy(s)}<hr><pre>${safe(notesFor(s))}</pre></html>`;
}
function kitExtras(s,includeLabels=true){
 return {'Assembly.html':assemblySheet(s),...(includeLabels?labelArt(s):{})};
}
