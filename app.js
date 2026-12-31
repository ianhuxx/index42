
'use strict';
const $=id=>document.getElementById(id),all=IXData.cat,db=IXData.base,byID=new Map(all.map(k=>[k.id,k]));
let zh=/^zh/i.test(navigator.language);
try{if(localStorage.ixLang)zh=localStorage.ixLang==='zh'}catch{}
const l=(a,b)=>zh?b:a;
const safe=s=>String(s).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const paths={
 plus:'M5 12h14M12 5v14',minus:'M5 12h14',close:'M5 5l14 14M19 5 5 19',down:'M5 9l7 7 7-7',up:'M5 15l7-7 7 7',
 prev:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',check:'M4 12l5 5L20 6',
 undo:'M4 10h10a6 6 0 0 1 0 12h-3M4 10l6-6M4 10l6 6',
 left:'M3 4v6h6M3.6 10a9 9 0 1 1 1.8 8',right:'M21 4v6h-6M20.4 10a9 9 0 1 0-1.8 8',
 file:'M5 3h10l4 4v14H5zM14 3v5h5M9 12h6M9 16h4',
 link:'M9 15l6-6M10 6l2.5-2.5a5.66 5.66 0 0 1 8 8L18 14M14 18l-2.5 2.5a5.66 5.66 0 0 1-8-8L6 10',
 cube:'M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10',
 download:'M12 3v12M7 10l5 5 5-5M4 15v5h16v-5',
 expand:'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
 back:'M20 12H4l6-6M4 12l6 6',
 edit:'M15 5l4 4M4 20l5-1L21 7l-4-4L5 15z',
 grid:'M3 3h18v18H3zM3 12h18M12 3v18',
 git:'M8 21v-4c-4 1-4-2-6-3M16 21v-4q0-2-1-2.5c6-.6 7-6.6 4-9q.6-2-.1-3.5q-1.8 0-4 1.5q-3-.8-6 0Q6.8 2 5 2q-.7 1.5-.1 3.5c-3.3 3.2-1.7 8.5 4.1 9Q8 15 8 17'
};
const ico=(name,n=18)=>`<svg viewBox="0 0 24 24" width="${n}" height="${n}" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`;
const btn=(act,text,cls='',extra='')=>`<button class="${cls}" data-act="${act}" ${extra}>${text}</button>`;
const ib=(act,ic,title,extra='')=>btn(act,ico(ic),'ico',`title="${safe(title)}" aria-label="${safe(title)}" ${extra}`);
const op=(id,name,v)=>`<option value="${safe(id)}" ${v===id?'selected':''}>${safe(name)}</option>`;
const selector=(id,label,values,val,cl='')=>`<select id="${id}" aria-label="${safe(label)}" class="${cl}">${Object.entries(values).sort(([a],[b])=>Number(b==='all')-Number(a==='all')).map(([k,n])=>op(k,n,String(val??'all'))).join('')}</select>`;
const seg=(act,id,text,cur)=>btn(`${act}:${id}`,text,'',`aria-pressed="${id===cur}"`);
const tones=['#ebe8de','#484a49','#95a493','#cd6445'];
const layerIDs=['W44','W64','W88','S44','S64','W_Chest','S_Chest'];
const slot=(id,a=null,b=null)=>({id,contents:[a,b]});
function preset(n){
  if(n==='three')return threeAcross();
  if(n==='two')return duo();
  const slim=n==='slim',lid=slot(slim?'S_Tray':'W_Tray');
  if(slim)return {slim,rows:[slot('S64','S50-flex-rows'),slot('S44','S30-photo')],lid,shade:1};
  if(n==='cupset')return {slim,rows:[slot('W44',packCups('W44',starterCups('W44')))],lid:null,shade:0};
  if(n==='starter')return {slim,rows:[slot('W44','W30-flex-cols')],lid,shade:0};
  if(n==='workshop')return {slim,rows:[slot('W64','W50-cross-2x2'),slot('W44','W30-grid-4x4'),slot('W_Chest','WC56-flex-rows')],lid:null,shade:2};
  return {slim,rows:[slot('W88'),{...slot('S44','S30-lanes-2x1','S30-grid-2x3'),styles:['slot','scoop']},{...slot('W44','W30-patch'),styles:['scoop','dial']}],lid,shade:0};
}
const maxH=id=>/Tray|Caddy/.test(id)?10:id.endsWith('Chest')?56:({44:30,64:50,88:74})[id.slice(1)];
const height=id=>id.endsWith('Caddy')?34:id.endsWith('Tray')?16:id.endsWith('Chest')?64:Number(id.slice(1));
const target=id=>id.includes('_')?id.replace('Caddy','Tray'):id[0];
const fits=(item,id)=>item&&item.target===target(id)&&item.height<=maxH(id);
const title=id=>({'W_Caddy':l('Open caddy','敞口盒'),'S_Caddy':l('Open caddy','敞口盒'),'W44':l('Wide shallow','宽浅抽屉'),'W64':l('Wide medium','宽中抽屉'),'W88':l('Wide deep','宽深抽屉'),'S44':l('Narrow shallow','窄浅抽屉'),'S64':l('Narrow deep','窄深抽屉'),'W_Chest':l('Wide top box','宽顶开盒'),'S_Chest':l('Narrow top box','窄顶开盒'),'W_Tray':l('Top tray','顶部浅盘'),'S_Tray':l('Top tray','顶部浅盘')})[id];
const full=id=>id[0]==='S'&&!state.slim&&!id.endsWith('Tray')?'2 × '+title(id):title(id);
const dims=id=>({width:id[0]==='W'?(id.includes('_')?197:193):(id.includes('_')?87:83.4),depth:id.includes('_')?177:167.4});
const resolve=k=>typeof k==='string'?byID.get(k):k;
const customId=s=>'Custom-'+s.target+'-'+IXCRC(new TextEncoder().encode(JSON.stringify([s.width,s.depth,s.height,s.rects]))).toString(16);
const nm=s=>s?.cups?s.cups.length+l(' removable cups',' 只独立小盒'):s?.custom?l('Custom insert','自定分格'):!s?l('Open space','不装内盒'):zh?s.name:s.en;
const weight=n=>n>=1000?(n/1000).toFixed(2)+' kg':Math.round(n)+' g';
const time=n=>`${Math.floor(Math.round(n/60)/60)} h ${String(Math.round(n/60)%60).padStart(2,'0')} m`;
function modulePlates(id){return db[id]?[id]:['_A','_B','_C'].map(q=>id+q).filter(k=>db[k])}
function bill(s){return assemblyBill(s)}
function restore(raw){
  const s=JSON.parse(raw),base=restoreColumn(s);
  if(s.neighbors===undefined)return base;
  if(!Array.isArray(s.neighbors)||s.neighbors.length>2||!Number.isInteger(s.focus)||s.focus<0||s.focus>s.neighbors.length)throw Error('Columns');
  const others=s.neighbors.map(restoreColumn);others.splice(s.focus,0,base);
  return arrange(others,s.focus);
}
function restoreColumn(s){
  if(!Array.isArray(s.rows)||s.rows.length>12||s.rows.length<1||typeof s.slim!=='boolean')throw Error();
  const check=(r,top=false)=>{
    if(!(top?['Tray','Caddy'].some(t=>r.id===(s.slim?'S_':'W_')+t):layerIDs.includes(r.id)&&(!s.slim||r.id.startsWith('S'))))throw Error();
    const t=slot(r.id);
    if(r.styles&&!r.id.includes('_'))t.styles=[0,1].map(i=>['dial','slot','scoop'].includes(r.styles[i])?r.styles[i]:'dial');
    if(r.labels)t.labels=[0,1].map(i=>tagSafe(r.labels[i]));
    for(let i=0;i<(s.slim||r.id.startsWith('W')?1:2);i++){
      const k=r.contents[i];if(!k)continue;
      if(typeof k==='string'){if(fits(byID.get(k),r.id))t.contents[i]=k;else throw Error()}
      else if(k.cups)t.contents[i]=packCups(r.id,k.cups);
      else{
        if(!k.custom||!Array.isArray(k.rects)||k.rects.length>64||![10,30,50,56,74].includes(k.height)||k.height>maxH(r.id))throw Error();
        const d={...dims(r.id),custom:true,target:target(r.id),height:k.height,rects:k.rects.map(q=>q.slice(0,4))};
        IXCustom.geometry(d);d.id=customId(d);d.count=d.rects.length;t.contents[i]=d;
      }
    }
    return t;
  };
  return {rows:s.rows.map(r=>check(r)),slim:s.slim,lid:s.lid?check(s.lid,true):null,shade:[0,1,2,3].includes(s.shade)?s.shade:0};
}
let state=preset('studio'),page='build',historyList=[],picked=2,side=0,view='open',angle=0,elevation=25,zoom=false,filter={},paper='',draft,docData,noticeID,opening,downloadBusy=false;
function fromUrl(){
  try{if(['#two','#three'].includes(location.hash))state=preset(location.hash.slice(1));else if(location.hash==='#seven')state=preset('cupset');else if(location.hash.startsWith('#build='))state=restore(new TextDecoder().decode(Uint8Array.from(atob(location.hash.slice(7)),v=>v.charCodeAt(0))));else if(localStorage.ixState)state=restore(localStorage.ixState)}catch{state=preset('studio')}
  picked=state.rows.length-1;
}
function saveState(s,space){return JSON.stringify(s,(key,value)=>value?.cups?{cups:value.cups}:value,space)}
function memo(){
  try{localStorage.ixState=saveState(state);localStorage.ixLang=zh?'zh':'en'}catch{}
}
function backup(){historyList.push([saveState(state),picked,side]);if(historyList.length>36)historyList.shift()}
function current(){return state.rows[picked]||state.lid}
function twin(r){return r.id.startsWith('S')&&!state.slim}
function active(){return resolve(current().contents[side])}
function select(i,j=0){picked=i;side=twin(current())?j:0;if(view==='top')elevation=25;view='open';refresh()}
function toast(t){
  clearTimeout(noticeID);const e=$('toast');($('sheet').open?$('sheet'):document.body).append(e);e.textContent=t;
  noticeID=setTimeout(()=>e.textContent='',4800);
}
function header(){
 document.documentElement.lang=zh?'zh-CN':'en';
 $('bar').innerHTML=btn('page:build',`<svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true"><rect width="28" height="28" rx="7" fill="#242622"/><path d="M6 14h16" stroke="#ff6431" stroke-width="4" stroke-linecap="round"/><rect x="12" y="10" width="4" height="8" fill="#fbf7ed"/></svg>INDEX 42`,'brand')+`<nav>${[['build',l('Builder','搭配器')],['library',l('Parts library','零件库')],['guide',l('Print guide','打印指南')]].map(([p,n])=>btn('page:'+p,n,'',`aria-current="${page===p}"`)).join('')}</nav><div class="topbuttons"><a aria-label="GitHub" href="https://github.com/ianhuxx/index42" target="_blank" rel="noopener">${ico('git',19)}<span>GitHub</span></a>${btn('lang',l('中文','English'))}${btn('share',ico('link',16)+l('Share','分享'),'btn')}</div>`;
}
function picture(id,sl=false,entry=null){
 const twinIcon=id.startsWith('S')&&!sl&&!id.endsWith('Tray'),h=Math.min(29,height(id)*.37+2),y=(34-h)/2;
 const face=(x,w)=>{
   const f=entry?door(entry,x>20?1:0):'dial',m=x+w/2;
   const cut=f==='scoop'?`<path d="M${m-5} ${y}q5 9 10 0" fill="#555951"/>`:f==='slot'?`<rect x="${m-6}" y="14.5" width="12" height="5" rx="2.5" fill="#555951"/>`:`<circle cx="${m}" cy="17" r="4.3" fill="#3b3d37"/><path d="M${m} 14v6" stroke="#f6eee0" stroke-width="1.5"/>`;
   return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2.3" fill="#f9f8f2" stroke="#45473f" stroke-width="1.35"/>${id.includes('_')?'':cut}`;
 };
 return `<svg width="55" height="32" viewBox="0 0 60 34" aria-hidden="true">${twinIcon?face(1,28)+face(31,28):id[0]==='S'?face(14,32):face(1,58)}</svg>`;
}
function mapSVG(s,id){
 const {width:w,depth:d}=s||dims(id),rects=s?s.rects:[[0,0,w,d]];
 const flex=s?.family==='flex',bg=flex?'#ad431e':'#50534c';
 return `<svg viewBox="-2 -2 ${w+4} ${d+4}" aria-hidden="true"><rect width="${w}" height="${d}" rx="6" fill="${bg}"/>${rects.map(([x,y,a,b])=>`<rect x="${x+1.45}" y="${y+1.45}" width="${Math.max(1,a-2.9)}" height="${Math.max(1,b-2.9)}" rx="2.8" fill="#fcfcfa"/>`).join('')}</svg>`;
}
function preview(){
 if(!$('view'))return;
 const k=focusIndex(state),p=jointPlan(state);
 const cols=columns(state).map((c,b)=>({
   rows:c.rows.map((r,i)=>{
     const a=resolve(r.contents[0]),v=resolve(r.contents[1]);
     return {id:r.id,style:door(r),styleR:door(r,1),label:tagText(r,0),labelR:tagText(r,1),
       open:b===k&&i===picked&&view==='open',side:b===k&&i===picked?side:0,rects:a?.rects,rectsR:v?.rects,insertHeight:a?.height,insertHeightR:v?.height,travel:100};
   }),tray:!!c.lid,trayId:c.lid?.id,trayInsertHeight:resolve(c.lid?.contents[0])?.height,trayLabel:c.lid?tagText(c.lid,0):'',trayRects:resolve(c.lid?.contents[0])?.rects,
   slim:c.slim,selected:b===k?picked:-1,color:tones[c.shade]
 }));
 IXPreview($('view'),{...cols[k],columns:cols,banks:cols.length,currentBank:k,feet:p.feet,topTies:!!p.ties.length,angle,zoom:zoom?1.12:.91,elevation,explode:view==='explode'},
 (i,j,bank=k)=>{
  if(bank!==k)return switchColumn(bank,i,j);
  if(picked===i&&side===j){view=view==='open'?'closed':'open';refresh()}else select(i,j);
 },(a,e)=>{angle=a;elevation=e;if(view==='top'&&Math.abs(e-72)>1){view='closed';refresh()}});
}
function showBuild(){
 $('app').innerHTML='<div class="builder"><section class="stage"><div class="stageTop spread" id="viewhead"></div><div id="view" class="view"></div><div class="orbitNote" id="orbitNote"></div><div class="stageBottom spread" id="viewfoot"></div></section><aside class="side"><div id="ctrl" class="controls"></div><div class="totals" id="totals"></div></aside></div>';refresh();
}
function refresh(){
 if(page!=='build')return;
 const s=state,r=current(),a=active(),d=bill(s),plan=jointPlan(s);
 const items=[...s.rows,...(s.lid?[s.lid]:[])];
 const prev=document.activeElement?.getAttribute('data-act');
 $('viewhead').innerHTML=`<div><b>${l('Assembly preview','组合预览')}</b><small>${plan.width} × ${plan.depth} × ${plan.height} mm</small></div><div class="viewtools">${ib('resetView','undo',l('Reset view','视角复位'))}${ib('angle:-30','left',l('Rotate left','向左旋转'))}${ib('angle:30','right',l('Rotate right','向右旋转'))}${ib('zoom','expand',l('Change zoom','切换缩放'),`aria-pressed="${zoom}"`)}</div>`;
 $('orbitNote').innerHTML='<span>'+l('Drag to rotate · Click a drawer to select','拖动旋转 · 点击抽屉选中')+'</span>'+btn('joints',ico('link',16)+l('How it connects','柜体怎么连接'),'text');
 $('viewfoot').innerHTML=`<div class="segments">${[['open',l('Open','拉开')],['closed',l('Closed','关闭')],['explode',l('Exploded','分层')],['top',l('Top','俯视')]].map(([v,t])=>seg('view',v,t,view)).join('')}</div><div class="finish"><small>${l('Fronts','面板')}</small>${tones.map((c,i)=>btn('shade:'+i,'','swatch',`aria-label="${(zh?['暖白','炭黑','鼠尾草绿','陶红']:['Ivory','Black','Sage','Clay'])[i]}" style="--color:${c}" aria-pressed="${i===s.shade}"`)).join('')}</div>`;
 const contents=item=>item.contents.slice(0,twin(item)?2:1).map((k,j)=>tagText(item,j)||nm(resolve(k))).join(' / ');
 $('ctrl').innerHTML=`<div class="spread"><h1>${l('Your stack','我的收纳柜')}</h1><div class="row">${ib('undo','undo',l('Undo','撤销'),historyList.length?'':'disabled')}${btn('presets',l('Presets','预设方案')+ico('down',15),'btn small')}</div></div>
 ${bankBar(s)}
 <section><div class="spread"><div class="row"><h2>${l('Layers','层次')}</h2><small>${s.rows.length}</small></div>${btn('add',ico('plus',16)+l('Add layer','增加一层'),'text',s.rows.length>=12?'disabled':'')}</div>
 <ol class="stacklist">${items.map((x,i)=>`<li class="${picked===i?'selected':''}">${btn('select:'+i,picture(x.id,s.slim,x)+`<span><b>${full(x.id)}</b><small>${x.id.replace('_',' ')} · ${safe(contents(x))}</small></span>`,'choose',`aria-pressed="${picked===i}"`)}
 <div class="layerbuttons">${i===s.rows.length?'':`${ib('move:'+i+':1','up',l('Move up','上移'),i===s.rows.length-1?'disabled':'')}${ib('move:'+i+':-1','down',l('Move down','下移'),i===0?'disabled':'')}`}${ib('remove:'+i,'close',l('Remove','移除'),s.rows.length===1&&i===0?'disabled':'')}</div></li>`).reverse().join('')}</ol>
 <div class="spread" style="margin-top:7px">${picked<s.rows.length?btn('replace',l('Change module','更换模块')+ico('next',15),'text'):''}</div>${s.rows.some((x,i)=>x.id.endsWith('Chest')&&i<items.length-1)?`<p class="notice">${l('Lift off the layers above the box to reach inside.','需要移开深盒上方的层才能取物。')}</p>`:''}</section>
 ${formDetails(r)}
 <section><div class="spread"><h2>${l('Divider layout','内部分格')}${twin(r)?(side?l(' · Right',' · 右侧'):l(' · Left',' · 左侧')):''}</h2>${btn('custom',ico('edit',15)+l('Design your own','自己设计'),'text')}</div>
 <div class="inside">${btn('picker',mapSVG(a,r.id),'diagram',`aria-label="${l('Browse dividers','浏览分格')}"`)}<div><b>${nm(a)}</b><small>${a?`${a.count} ${l('compartments','格')} · ${a.height} mm`:l('No insert selected','未选择内盒')}</small></div>${btn('picker',l('Choose','选分格')+ico('next',15),'btn')}</div>${!r.id.includes('_')?btn('cups',ico('grid',16)+l(a?.cups?'Edit removable cups':'Mix removable cups',a?.cups?'编辑独立小盒':'拼独立小盒'),'text cupLink'):''}</section>`;
 $('totals').innerHTML=`<div class="metrics">${[[l('Plates','打印盘数'),d.plates],[l('Filament','预计用料'),weight(d.grams)],[l('Print time','切片估时'),time(d.seconds)]].map(([n,v])=>`<div class="metric"><small>${n}</small><b>${v}</b></div>`).join('')}</div>${d.unpriced?`<p class="notice">${l('Time and weight exclude unsliced custom parts.','时间与用料不含未切片的自定义件。')}</p>`:''}
 ${btn('kit',l('Get print files','下载打印文件')+ico('download',20),'primary btn ts-button')}`;
 if(prev)document.querySelector('[data-act="'+prev+'"]')?.focus({preventScroll:true});
 preview();memo();
}


function reclaimToast(){if($('toast')&&$('toast').parentElement!==document.body){$('toast').textContent='';document.body.append($('toast'))}}
function closeModal(){reclaimToast();if($('sheet').open)$('sheet').close();paper=''}
function modal(title,body,foot='',wide=false){
 reclaimToast();const el=$('sheet');el.className=wide?'':'narrow';
 el.innerHTML=`<div class="sheetHeader spread"><h2 id="sheetTitle">${title}</h2>${ib('close','close',l('Close','关闭'))}</div><div class="sheetBody">${body}</div>${foot?`<div class="sheetFoot spread">${foot}</div>`:''}`;
 if(!el.open)el.showModal();el.scrollTop=0;
}
function chooseLayer(replace){
 const list=layerIDs.filter(k=>!state.slim||k.startsWith('S'));
 modal(replace?l('Change module','更换模块'):l('Add a layer','增加一层'),`<p class="muted small">${replace?l('Inserts that fit the new module stay in place.','尺寸兼容的分格会自动保留。'):l('New layers go below the top tray.','新层会添加到顶盘下方。')}</p>`+list.map(id=>{
  const stats=IXFiles.summarize(modulePlates(id));
  return btn(`layer:${id}:${replace?1:0}`,picture(id,state.slim)+`<span><b>${full(id)}</b><small>${id.replace('_',' ')} · ${height(id)} mm · ${weight(stats.grams*(twin({id})?2:1))}</small></span>`+ico('plus'),'pick')
 }).join(''));
}
function examples(){
 const sets=[['three',l('Three across · mixed fronts','三盒并排 · 混合面板')],['two',l('Two columns, two levels','双列双层')],['studio',l('Studio desk','工作室四抽柜')],['cupset',l('Seven removable cups','七只独立小盒')],['starter',l('Single drawer','单抽入门款')],['workshop',l('Workshop','工作台分件柜')],['slim',l('Narrow tower','窄款双抽柜')]];
 modal(l('Start with a preset','选择预设方案'),sets.map(([key,name])=>{
   const s=preset(key),stat=bill(s);
   return btn('preset:'+key,picture(s.rows[0].id,s.slim)+`<span><b>${name}</b><small>${columns(s).map(c=>c.rows.map(q=>q.id).join(' / ')).join(' + ')} · ${weight(stat.grams)}</small></span>`+ico('next'),'pick')
 }).join(''));
}
function familyNames(){
 return {all:l('All layouts','全部布局'),flex:l('Adjustable','活动隔板'),lattice:l('Interlocking','交叉插片'),studio:l('Studio','工作室'),mixed:l('Asymmetric','不等分'),grid:l('Grid','等分网格'),lanes:l('Channels','长条分区')};
}
function names(){
 return {all:l('All modules','全部模块'),W:l('Wide drawer','宽抽屉'),S:l('Narrow drawer','窄抽屉'),W_Chest:l('Wide box','宽顶开盒'),S_Chest:l('Narrow box','窄顶开盒'),W_Tray:l('Wide tray','宽顶盘'),S_Tray:l('Narrow tray','窄顶盘')};
}
function allFits(id){return all.filter(a=>fits(a,id))}
function fields(isPicker){
 const dest=current().id;
 const sizes={all:l('All heights','全部高度')};
 for(const s of isPicker?allFits(dest):all)sizes[s.height]=s.height+' mm';
 return `<div class="tools"><input id="search" type="search" placeholder="${l('Find parts or layouts','搜索名称、编号或用途')}" aria-label="${l('Search','搜索')}" value="${safe(filter.q||'')}">${!isPicker?selector('target',l('Module','模块'),names(),filter.target):''}${selector('family',l('Layout','布局'),familyNames(),filter.family)}${selector('depth',l('Height','高度'),sizes,filter.depth)}</div><div id="matches" class="spread" style="margin-bottom:15px"></div><div class="libraryview" id="cards"></div>`;
}
function displayCards(){
 const picker=paper==='picker',id=current().id,find=(filter.q||'').toLowerCase().trim();
 const filtered=(picker?allFits(id):all).filter(s=>
  (!filter.target||filter.target==='all'||s.target===filter.target)&&(!filter.family||filter.family==='all'||s.family===filter.family)
  &&(!filter.depth||filter.depth==='all'||s.height==+filter.depth)&&(!find||[s.en,s.name,s.id,s.notes,s.notesEn,familyNames()[s.family],names()[s.target],s.count+' '+l('cells','格')].join(' ').toLowerCase().includes(find)));
 $('matches').innerHTML=`<small>${filtered.length} ${l('matching layouts','款可选分格')}</small>`+btn('clear',l('Clear filters','清除筛选'),'small muted');
 const cur=active()?.id,rank={flex:0,mixed:1,lattice:2,grid:3,studio:4,lanes:5};
 const order=s=>s.id===cur&&picker?-1000:(rank[s.family]||0)*.2+(s.height===maxH(id)?-3:0)+all.indexOf(s)*.001;
 const out=filtered.sort((a,b)=>order(a)-order(b));
 const families=new Set(),first=[],more=[];
 for(const s of out){if(!families.has(s.family)){first.push(s);families.add(s.family)}else more.push(s)}
 $('cards').innerHTML=[...first,...more].map(s=>btn(`${picker?'apply':'inspect'}:${s.id}`,`<div class="diagram">${mapSVG(s)}</div><b>${safe(nm(s))}</b><small>${picker?s.count+' '+l('cells','格'):names()[s.target]} · ${s.height} mm</small>`,'part'+(cur===s.id?' active':''),`aria-label="${safe(nm(s))} ${s.target} ${s.height} mm"`)).join('');
 if(!out.length)$('cards').innerHTML=`<p class="muted">${l('No matching layouts. Try a different height or clear your filters.','没有匹配的分格。请选择其他高度或清除筛选。')}</p>`;
}
function pickLayout(){
 paper='picker';filter={};
 const r=current();
 modal(l('Choose a divider','选择分格')+` · ${r.id.replace('_',' ')}${twin(r)?' '+(side?l('right','右'):l('left','左')):''}`,`<p class="muted">${l('Only inserts that fit this module are shown.','这里只显示尺寸兼容的分格。')}</p>`+fields(true),
  btn('apply:none',l('Leave empty','保持空白'),'btn')+(!r.id.includes('_')?btn('cups',l('Mix cups','拼独立小盒'),'btn'):'')+btn('custom',ico('edit')+l('Design your own','自己设计'),'btn primary'),true);
 displayCards();
}
function applyLayout(value){
 backup();current().contents[side]=value;view='open';closeModal();refresh();
 const a=active();if(a&&a.family==='lattice')toast(l('Floorless dividers have small edge gaps.','无底插片边缘有缝，不适合细小零件。'));
}
function library(){
 const tab=filter.tab||'inserts';
 $('app').innerHTML=`<section class="page"><h1>${l('Parts library','零件库')}</h1><p class="muted">${l('Choose individual STL parts or prepared 3MF plates.','单独下载 STL 模型或排好版的 3MF 打印项目。')}</p>
 <div class="segments" style="margin:20px 0 4px">${seg('section','inserts',l('Dividers','分格')+' · '+all.length,tab)}${seg('section','cups',l('Inside cups','盒中盒')+' · 17',tab)}${seg('section','base',l('Modules','模块'),tab)}${seg('section','fronts',l('Fronts','面板'),tab)}${seg('section','joins',l('Connections','连接件'),tab)}${seg('section','test',l('Test parts','试装件'),tab)}</div>
 ${tab==='inserts'?fields(false):'<div class="blocks" id="blocks"></div>'}</section>`;
 if(tab==='inserts')displayCards();
 else if(tab==='joins'||tab==='fronts')accessories(tab);
 else if(tab==='cups'){
   $('blocks').innerHTML='<p style="margin:20px 0">'+l('Choose a liner or a set of interlocking dividers to fit a removable cup you already own. Cup sizes use the 42 mm pitch.','给已有的独立内盒再加一层分格。型号中的格数采用 42 mm 节距。')+'</p><div class="libraryview">'+IXData.nested.map((q,i)=>btn('nested:'+i,`<div class="diagram">${mapSVG(q)}</div><b>${q.cup.replaceAll('_',' ')}</b><small>${q.id.endsWith('cross')?l('Interlocking','交叉插片'):l('Drop-in liner','带底内衬')} · ${q.count} ${l('cells','格')}</small>`,'part')).join('')+'</div>';
 }
 else{
  const info={'00_Fit':l('Interface test','接口试片'),'01_Mini':l('Mini drawer · separate size','迷你抽屉 · 独立规格'),'Keys':l('Spare keys','层间插键'),'Cup_Split':l('Three shallow cups','三只浅内盒'),'Cup_Mix':l('Seven cup set','七件混合内盒'),'Cup_Deep':l('Three deep cups','三只深内盒'),'Cup_Wide':l('Two wide cups','两只宽内盒')};
  const items=tab==='base'?[...layerIDs,'S_Tray','W_Tray','S_Caddy','W_Caddy',...Object.keys(info).slice(2)]:['JoinFit','00_Fit','01_Mini'];info.JoinFit=l('Bridge test','横向连接试片');
  $('blocks').innerHTML=items.map(id=>{
   const b=IXFiles.summarize(modulePlates(id));
   return btn(`block:${id}`,`<span>${info[id]?ico('cube',28):picture(id,true)}</span><span>${title(id)||info[id]}<small>${id} · ${weight(b.grams)} · ${time(b.seconds)}</small></span>${ico('next')}`,'pick');
  }).join('')+(tab==='base'?`<p style="margin-top:20px"><a class="text" download="INDEX42-Cup-Dividers.zip" href="${(globalThis.IXOffline?'data:application/zip;base64,'+IXOffline.retrofit:null)||'inserts/retrofit/INDEX42-Cup-Dividers.zip'}">${ico('download')}${l('Retrofit dividers for earlier cups','旧款小内盒专用插片')}</a></p>`:'');
 }
}
function placements(a){
 const out=[];
 [...state.rows,...(state.lid?[state.lid]:[])].forEach((r,i)=>{
   if(fits(a,r.id))for(let j=0;j<(twin(r)?2:1);j++)out.push([i+':'+j,(i+1)+' · '+r.id+(twin(r)?(j?l(' right',' 右'):l(' left',' 左')):'')]);
 });
 return out;
}
function details(id){
 const a=byID.get(id),options=placements(a);docData=IXFiles.summarize([a]);paper='details';
 const info=`<div class="layoutgrid"><div class="designpad"><div class="diagram" style="width:85%">${mapSVG(a)}</div></div>
 <div class="editor"><h3>${names()[a.target]} · ${a.count} ${l('compartments','格')}</h3>
 <span>${a.width} × ${a.depth} × ${a.height} mm<br>${weight(a.grams)} · ${time(a.seconds)}</span><p>${safe(zh?a.notes:a.notesEn)}</p>
 ${options.length?`<div>${selector('where',l('Add to','应用到'),Object.fromEntries(options),options[0][0])} ${btn('put:'+id,l('Use in stack','放进收纳柜'),'btn')}</div>`:`<small>${l('No matching module in your stack. The insert can still be downloaded.','当前收纳柜没有兼容模块，仍可单独下载。')}</small>`}</div></div>`;
 modal(nm(a)+' · '+a.height+' mm',info+listFiles(docData),downloadButtons(),true);
}
function listFiles(d){
 return `<div class="filesList">${d.files.map((o,i)=>`<div class="spread">${btn('one:'+i,ico('download',15)+safe(o.name.split('/').pop()))}<span>× ${o.qty}</span></div>`).join('')}</div>`;
}
function downloadButtons(){
 return btn('download:STL',l('STL only','仅 STL'),'btn small')+btn('download:3MF',l('3MF only','仅 3MF'),'btn small')+btn('download:both',ico('download')+l('Full ZIP','完整 ZIP'),'primary btn');
}
function showKit(id){
 const d=id?IXFiles.summarize(modulePlates(id)):bill(state);
 docData=d;paper=id?'single':'kit';
 modal(id||l('Your print kit','打印套件'),`<h3>${d.plates} ${l('plates','盘')} · ${weight(d.grams)} · ${time(d.seconds)}</h3>
 <p class="small muted" style="margin-top:10px">${l('Print the 3MF plates or use the STL parts. Quantities include spares. Each unique file appears once in the ZIP.','3MF 与 STL 任选一种打印。数量含备用件，ZIP 内相同文件仅保留一份，按清单重复打印。')}</p>
 <p class="small muted">${l('Slice before printing. Presets use Bambu A1, 0.4 mm, PETG. Desktop use only.','打印前重新切片。预设适用 A1、0.4 mm 和 PETG。仅用于桌面收纳。')}</p>
 ${d.unpriced?`<p class="notice">${l('Custom 3MF contains geometry only. Custom print times and weights are excluded.','自定义 3MF 仅含模型，需自行选择打印参数。以上估时和用料不含自定义件。')}</p>`:''}
 ${!id?`<details><summary>${l('Bottom to top','从下到上')}</summary><pre>${safe(buildNote())}</pre></details>`:''}
 ${listFiles(d)}<small>${l('For personal printing only. No commercial use or resale.','仅限个人打印。禁止商用和转售。')}</small>`,downloadButtons());
}
function buildNote(){return notesFor(state)}
const terms=`INDEX 42     •     Personal use only
Free downloads, customization and personal printing are allowed. Commercial use and resale are not authorized. The Figtree typeface is separately licensed under the SIL OFL.
INDEX 42 允许免费下载、自定义和个人打印。未授权商业使用或转售。

Print the specified quantities in PRINT-LIST.csv. Use either STL parts or 3MF plates, not both. A1 presets use Generic PETG, 0.4 mm nozzle and 0.20 mm layers. Set the appropriate printer and profile yourself for Custom 3MF geometry. Re-slice every project before printing. Keep the print orientation. Try 00_Fit first. Desk use only. Support drawers by hand when open. Do not lift a loaded stack.
Cup positions start at A1 in the rear left. Letters run left to right, numbers run back to front. Scoops face the front. Fit NS dividers slots up, then EW slots down.
独立小盒按左后方 A1 起排，字母从左到右，数字从后到前，缺口向前。先放开口朝上的 NS，再放开口朝下的 EW。
按 CSV 清单中的数量打印。STL 与 3MF 二选一。请核对实际机型和材料后切片。先试 00_Fit，取物时托住抽屉，不要提拉整塔。
`;
async function download(i,format){
 if(downloadBusy)return;
 const d=docData, el=$('sheet');downloadBusy=true;document.body.classList.add('busy');
 const a=el.querySelector('.sheetFoot');if(a)a.setAttribute('aria-busy','true');
 try{
   const fmt=format==='both'?null:format;
   if(i!=null){const o=d.files[i];IXFiles.save(o.name.split('/').pop(),await IXFiles.load(o))}
   else{
     const guidance=all.filter(q=>q.stl.some(k=>d.files.some(o=>o.source==='inserts/'+k))).map(x=>x.id+'\n'+x.notesEn+'\n'+x.notes).join('\n\n');
     const containsStack=paper==='kit',withNotes=containsStack||paper==='joins';
     const desc=terms+'\n'+(withNotes?'Bottom to top / 从下到上\n'+buildNote()+'\n\n':'')+guidance;
     const kit=await IXFiles.bundle(d,fmt,desc,containsStack?saveState(state,2):null,withNotes?kitExtras(state,containsStack):{});
     IXFiles.save('INDEX42-'+(fmt||'Kit')+'.zip',kit,'application/zip');
   }
   toast(l('Files prepared. Check your downloads.','文件已生成，请查看浏览器下载。'));
 }catch(e){console.error(e);toast(l('Could not load files. Check your connection or use the standalone HTML in a modern browser.','读取失败。请检查连接，或使用新版浏览器打开离线 HTML。'))}
 finally{downloadBusy=false;document.body.classList.remove('busy');a?.removeAttribute('aria-busy')}
}


function customStart(){
 const a=active(),id=current().id;
 draft={...dims(id),height:a?.height||maxH(id),selected:[],rows:3,cols:id.startsWith('S')?2:3,rects:a?.custom?structuredClone(a.rects):[],past:[]};
 if(!draft.rects.length)grid();
 paper='edit';
 modal(l('Custom divider','自定义分格')+' · '+id.replace('_',' '),'<div id="draft"></div>',btn('picker',ico('back')+l('Catalog','分格库'),'small')+btn('buildNew',l('Use layout','应用布局'),'btn primary'),true);
 redraw();
}
function grid(){
 const d=draft;d.rects=[];
 for(let i=0;i<d.cols;i++)for(let j=0;j<d.rows;j++)d.rects.push([i*d.width/d.cols,j*d.depth/d.rows,d.width/d.cols,d.depth/d.rows]);
 d.selected=[];
}
function bounds(){
 const s=draft.selected.map(x=>draft.rects[x]);if(!s.length)return null;
 const X=Math.min(...s.map(x=>x[0])),Y=Math.min(...s.map(x=>x[1]));
 const W=Math.max(...s.map(x=>x[0]+x[2]))-X,D=Math.max(...s.map(x=>x[1]+x[3]))-Y;
 return {rect:[X,Y,W,D],valid:Math.abs(W*D-s.reduce((t,x)=>t+x[2]*x[3],0))<.001};
}
function redraw(){
 const d=draft,n=d.selected.length,area=bounds(),id=current().id,a=area?.rect,levels=maxH(id);
 const choose=Object.fromEntries((id.includes('_')?[levels]:[30,50,74].filter(x=>x<=levels)).map(x=>[x,x+' mm']));
 const split=(axis,text)=>btn('split:'+axis,text,'btn',n===1&&d.rects.length<64&&a[axis]>=20?'':'disabled');
 $('draft').innerHTML=`<div class="layoutgrid"><div><div class="designpad"><div class="map" style="width:min(100%,${Math.round(354*d.width/d.depth)}px);aspect-ratio:${d.width}/${d.depth}">${d.rects.map(([x,y,w,h],i)=>btn('cell:'+i,w/d.width>.11&&h/d.depth>.08?String(i+1):'','','aria-label="'+l('Pocket ','格位 ')+(i+1)+'" aria-pressed="'+d.selected.includes(i)+'" style="--x:'+100*x/d.width+'%;--y:'+100*y/d.depth+'%;--w:'+100*w/d.width+'%;--h:'+100*h/d.depth+'%"')).join('')}</div></div>
 <p class="small muted" style="margin-top:8px">${d.width} × ${d.depth} × ${d.height} mm · ${d.rects.length} ${l('compartments','格')} · ${l('Front at bottom','前侧在下')}</p></div>
 <div class="editor"><div class="row"><label>${l('Columns','列数')}<input id="cols" type="number" min="1" max="8" step="1" value="${d.cols}"></label><label>${l('Rows','排数')}<input id="rows" type="number" min="1" max="8" step="1" value="${d.rows}"></label><label>${l('Height','高度')}${selector('customH',l('Height','高度'),choose,d.height)}</label></div>
 <div class="row">${btn('resetGrid',ico('grid',16)+l('Reset grid','重建网格'),'btn')}${btn('backGrid',ico('undo',16)+l('Undo','撤销'),'btn',d.past.length?'':'disabled')}</div>
 <p class="small">${l('Select one pocket to divide it. Select adjacent pockets forming a rectangle to merge them.','选中一格可以继续切分。选中多格组成一个矩形，就能合并。')}</p>
 <div class="row">${btn('merge',l('Merge','合并'),'btn',n>1&&area.valid?'':'disabled')}${btn('deselect',l('Deselect','取消选择'),'text',n?'':'disabled')}</div>
 ${n===1?`<div><label>${l('Distance from left or rear edge (mm)','切分线距左边或后边（mm）')}<input type="number" id="division" min="10" step=".1" placeholder="${l('Empty = equal halves','留空为对半分')}"></label></div>`:''}
 <div class="row">${split(2,l('Split vertically','竖切'))}${split(3,l('Split horizontally','横切'))}</div>
 <p class="small muted">${n===1?l('Pitch','分格节距')+' '+a[2].toFixed(1)+' × '+a[3].toFixed(1)+' mm. ':''}${l('10 mm minimum pitch. Base and walls are 1.6 mm thick. Custom exports need slicing.','节距至少 10 mm。底和壁厚均为 1.6 mm。自定义文件需自行切片。')}</p></div></div>`;
}
function edit(action,v){
 const d=draft;
 const keep=()=>d.past.push(structuredClone(d.rects));
 if(action==='cell'){
  if(d.selected.includes(+v))d.selected=d.selected.filter(i=>i!==+v);else d.selected.push(+v);
 }else if(action==='resetGrid'){
  if(!['cols','rows'].every(k=>$(k).value&&$(k).checkValidity()))return toast(l('Use whole numbers from 1 to 8.','请输入 1 至 8 的整数。'));
  d.cols=+$('cols').value;d.rows=+$('rows').value;keep();grid();
 }else if(action==='merge'){
  const a=bounds();if(!a?.valid)return;keep();
  d.rects=d.rects.filter((r,i)=>!d.selected.includes(i));d.rects.push(a.rect);d.selected=[];
 }else if(action==='split'){
  const axis=+v,r=d.rects[d.selected[0]],z=$('division').value,at=z===''?r[axis]/2:Number(z);
  if(at<10||r[axis]-at<9.99999)return toast(l('Leave at least 10 mm on each side.','两侧各需保留至少 10 mm。'));
  keep();const b=[...r];r[axis]=at;b[axis]-=at;b[axis-2]+=at;d.rects.push(b);d.selected=[];
 }else if(action==='backGrid'){d.rects=d.past.pop();d.selected=[]}
 else if(action==='deselect')d.selected=[];
 else if(action==='buildNew'){
  const r={custom:true,target:target(current().id),width:d.width,depth:d.depth,height:d.height,rects:d.rects,count:d.rects.length};
  try{IXCustom.geometry(r)}catch(e){return toast(e.message)}
  r.id=customId(r);applyLayout(r);return;
 }
 redraw();if(action==='cell')$('draft').querySelector('[data-act="cell:'+v+'"]')?.focus({preventScroll:true});
}
function guide(){
 const items=[
  ['fparts',l('Start with the fit plate','先打接口试片'),l('Test the 11 interface samples before printing full drawers. Use a 0.4 mm nozzle, PETG, 0.20 mm layers, 3 walls and 15% gyroid. The A1 projects were sliced without supports on a textured PEI plate. Keep the supplied orientation and 100% scale.','先用 11 个试件检查配合。预设为 A1、0.4 mm 喷嘴、PETG、0.20 mm 层高、3 圈墙、15% 螺旋体、纹理 PEI 板、无支撑。保持原始朝向和 100% 缩放。'),btn('block:00_Fit',ico('download')+'00_Fit · 31 g','text')],
  ['flock',l('Assemble the dial','装好旋钮'),l('With the cam pointing down, feed its shaft through the back of the front panel. Add the round dial. Insert the thin end of Fin from the top with its shoulder facing out. Keep FinPlus as a tighter spare. Slide the front down both dovetails. Hold the blade horizontal while inserting the drawer, then turn the shoulder up to lock.','锁舌朝下，从前板背面穿入方轴，正面套圆盘。Fin 细端从上往下插到底，凸肩朝外，FinPlus 为加厚备用件。两侧燕尾槽对准后向下装前板。拨片横放推入抽屉，到底后转回凸肩朝上。')],
  ['fstack',l('Match the layers','对齐层间接口'),l('Two narrow drawers of equal height form one full row. Align rear edges, lower onto locating posts and press a Key into each outer rear seam. At a four-way crossing, one TwinKey replaces two single keys. Use the tray as a removable lid. Lift it before accessing a box below.','两只同高窄抽可拼一整层。后沿对齐，定位柱入孔，左右后角各插入一只 Key。四角相接处用一枚 TwinKey 代替两枚单键。顶盘可取下，盖住顶开盒时先移开再取物。')],
  ['fdetail',l('Divide the inside','装入隔板'),l('Choose each drawer separately. Adjustable sets have seven track positions and three dividers. For a floorless lattice, place the front-to-back panels slots up and cross panels slots down. Avoid loose tiny pieces in a lattice. Custom inserts are a single solid with a floor. Use either your STL files or your 3MF plates. Quantities in the CSV include spares.','左右窄抽可分别配内盒。活动款含三片隔板和七档槽位。无底插片先装纵片，槽口向上，再装横片，槽口向下。细小零件请用带底的固定或自定义内盒。STL 与 3MF 任选一种打印，CSV 数量含备用件。')]
 ];
 $('app').innerHTML=`<section class="page guide"><h1>${l('Print and assemble','打印与装配')}</h1><p class="muted">${l('The drawings show assembly order. Preview colors are suggestions. Each plate uses one filament.','示意图说明装配顺序。网页配色仅供参考，每盘使用单色耗材。')}</p><h2 style="margin-top:24px">${l('Connecting your build','当前组合的连接方式')}</h2>${jointCopy(state)}<p class="notice">${l('The base is a lift-off alignment joint. Never move the set as one unit. Use a level desk.','底部为可上提拆卸的定位连接，适合水平桌面，请勿整排搬动。')}</p><p>${btn('block:JoinFit',l('Get the joint test plate','下载横向接口试片'),'text')}</p>
 <article><h2>${l('Latch-free fronts & labels','无锁面板与标签')}</h2><p>${l('Slide the face over both dovetails. The slot and scoop designs leave out the dial, fin and cam. Hold the drawer underneath as you pull. Label sheets print at actual size on adhesive stock. The flat tray has no recess.','面板沿两条燕尾滑入。指孔和弧口款省去旋钮、拨片和锁舌。往外拉时请用手托底。标签用不干胶纸按 100% 打印，浅盘正面为平贴位。')}</p></article>
 ${items.map(([pic,t,body,tail])=>`<article><img alt="${t}" src="${globalThis.IXMedia?.['docs/'+pic+'.png']||'docs/'+pic+'.png'}"><div><h2>${t}</h2><p>${body}</p>${tail||''}</div></article>`).join('')}
 <article><h2>${l('Prototype limits','样机验证范围')}</h2><p>${l('Digital fit and slicing checks only. Physical friction and strength are untested. Use on a desk for lightweight items. Open one drawer at a time and support it by hand. Drawers pull all the way out. Do not carry a loaded stack. Independent dimensions, with no claim of compatibility with other brands.','已检查模型配合与切片，尚未实物验证摩擦、承重和耐久。桌面轻物使用，一次只开一抽，用手托底，抽屉无防脱端挡。请勿提拉整塔。独立尺寸，未验证与其他品牌通用。')}</p></article>
 <article><h2>${l('Removable cups','独立小盒')}</h2><p>${l('Select a drawer, then Mix removable cups. Start at the back left. Columns run left to right, rows from back to front. The pencil cup fits the extra strip on the right. Put finger scoops toward the front. Use a liner for tiny parts or interlocking strips for larger pieces.','选中抽屉后点「拼独立小盒」。从左后角起，字母代表列，数字代表排。宽抽的右侧窄条可放笔盒。取物缺口朝前。细小零件选带底内衬，较大的物品可以选交叉插片。')}</p></article>
 <article><h2>${l('Personal use','个人使用')}</h2><p>${l('Free to download, customize and print for personal use. Commercial use and resale are not authorized.','允许免费下载、自定义和个人打印，未授权商业使用或转售。')}</p></article></section>`;
}
function go(p){
 page=p;header();closeModal();
 if(p==='build')showBuild();
 else if(p==='library'){filter={};library()}else guide();
 window.scrollTo({top:0});
}
async function share(){
 const url=new URL(location.href);url.hash='build='+btoa(Array.from(new TextEncoder().encode(saveState(state)),v=>String.fromCharCode(v)).join(''));
 if(location.protocol==='file:'||globalThis.IXOffline||url.href.length>24000){
  IXFiles.save('INDEX42-layout.json',saveState(state,2),'application/json');toast(l('Layout saved. Import it under Presets.','已保存配置，可在预设方案中导入。'));return
 }
 try{await navigator.clipboard.writeText(url.href);toast(l('Link copied with your current stack.','已复制当前组合的链接。'))}
 catch{modal(l('Share this stack','分享当前组合'),`<input aria-label="URL" readonly id="url" style="width:100%" value="${safe(url.href)}">`);$('url').select()}
}
function assign(s){backup();state=s;side=0;picked=s.rows.length-1;angle=0;elevation=25;view='open';closeModal();refresh()}
function updateMode(isSlim){
 if(isSlim===state.slim)return;
 const swap=r=>{
  const retained={};
  if(r.styles)retained.styles=[r.styles[0],'dial'];
  if(r.labels)retained.labels=[r.labels[0],''];
  if(isSlim&&r.id.startsWith('S'))return {...slot(r.id,r.contents[0]),...retained};
  const id=(isSlim?'S':'W')+(r.id.slice(1)==='88'&&isSlim?'64':r.id.slice(1));
  return {...slot(id,...r.contents.map(k=>fits(resolve(k),id)?k:null)),...retained};
 };
 const ns={...state,slim:isSlim,rows:state.rows.map(swap),lid:state.lid?swap(state.lid):null};
 assign(ns);toast(l('Width updated. Incompatible inserts were removed. Undo restores them.','已调整宽度并移除不兼容内盒，可撤销还原。'));
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button[data-act]');if(!b||b.disabled)return;
 const [act,v,y,z]=b.dataset.act.split(':'),i=+v,j=+y;
 const s=state,rows=s.rows;
 switch(act){
 case 'page':go(v);break;
 case 'lang':zh=!zh;memo();go(page);break;
 case 'share':share();break;
 case 'close':closeModal();break;
 case 'columns':changeColumns(v);break;
 case 'newCol':newColumn();break;
 case 'column':switchColumn(i);break;
 case 'front':{
  const r=current();if(door(r,side)===v)break;
  backup();r.styles??=['dial','dial'];r.styles[side]=v;refresh();break;
 }
 case 'resetView':angle=0;elevation=25;zoom=false;view='open';refresh();break;
 case 'labels':labelDialog();break;
 case 'saveTags':applyTags(true);break;
 case 'setTags':applyTags(false);break;
 case 'joints':joints();break;
 case 'onlyJoins':onlyJoins();break;
 case 'mode':updateMode(v==='slim');break;
 case 'undo':{if(!historyList.length)break;const [prev,k,which]=historyList.pop();state=restore(prev);picked=k;side=which;refresh();break}
 case 'presets':examples();$('sheet').querySelector('.sheetBody').insertAdjacentHTML('beforeend',`<label class="small" style="display:block;margin-top:18px">${l('Import a saved layout','导入保存的配置')} <input type="file" accept=".json" id="import"></label>`);break;
 case 'preset':assign(preset(v));break;
 case 'add':chooseLayer(false);break;
 case 'replace':chooseLayer(true);break;
 case 'layer':{
  backup();const nxt=slot(v);
  if(j){const old=rows[picked];
   if(old.labels)nxt.labels=[old.labels[0],twin(nxt)?old.labels[1]:''];
   if(old.styles&&!v.includes('_'))nxt.styles=[old.styles[0],twin(nxt)?old.styles[1]:'dial'];
   nxt.contents=old.contents.map((k,n)=>((n===0||twin(nxt))&&fits(resolve(k),v))?k:null);rows[picked]=nxt}
  else{rows.push(nxt);picked=rows.length-1}
  closeModal();select(picked);break;
 }
 case 'remove':backup();if(i===rows.length)s.lid=null;else rows.splice(i,1);select(Math.max(0,Math.min(rows.length-1,picked-(picked>i?1:0))));break;
 case 'move':backup();[rows[i+j],rows[i]]=[rows[i],rows[i+j]];select(i+j,i===picked?side:0);break;
 case 'select':select(i);break;
 case 'side':select(picked,i);break;
 case 'shade':backup();s.shade=i;refresh();break;
 case 'angle':angle=(angle+i)%360;preview();break;
 case 'zoom':zoom=!zoom;refresh();break;
 case 'view':view=v;elevation=v==='top'?72:25;refresh();break;
 case 'picker':pickLayout();break;
 case 'section':filter={tab:v};library();break;
 case 'clear':filter={};if(paper==='picker')pickLayout();else library();break;
 case 'cups':openRack();break;
 case 'custom':customStart();break;
 case 'apply':applyLayout(v==='none'?null:v);break;
 case 'inspect':details(v);break;
 case 'nested':{
  const a=IXData.nested[i],cross=a.id.endsWith('cross');
  docData=IXFiles.summarize([a]);paper='details';
  modal(a.cup.replaceAll('_',' '),`<div class="inside"><div class="diagram">${mapSVG(a)}</div><div><b>${cross?l('Interlocking dividers','交叉插片'):l('Drop-in liner','带底内衬')} · ${a.count} ${l('cells','格')}</b><small>${a.width} × ${a.depth} × ${a.height} mm · ${weight(a.grams)} · ${time(a.seconds)}</small></div></div>
  <p style="margin:12px 0">${cross?l('Stand NS pieces with slots up, then drop EW pieces into them. Small pieces can slip under the edges.','NS 纵片开口朝上，EW 横片开口朝下。边缘有缝，避免存放过小零件。'):l('Set this liner inside the matching cup with the open side up.','内衬开口朝上，放进对应的小盒中。')}</p>
  ${btn('block:'+a.cup,ico('download')+l('Get the matching cup · STL / 3MF','下载配套内盒 · STL / 3MF'),'text')}${listFiles(docData)}`,downloadButtons());break;
 }
 case 'cup':IXFiles.get('base/STL/'+v+'.stl').then(d=>IXFiles.save(v+'.stl',d)).catch(()=>toast(l('Download failed. Check your connection.','下载失败，请检查本地文件或网络连接。')));break;
 case 'put':{
  const [x,q]=$('where').value.split(':').map(Number);backup();picked=x;side=q;current().contents[q]=v;view='open';go('build');break;
 }
 case 'kit':showKit();break;
 case 'block':showKit(v);break;
 case 'one':download(i);break;
 case 'download':download(null,v);break;
 default:if(paper==='edit')edit(act,v);else if(paper==='cups')editRack(act,v,j);
 }
});
document.addEventListener('input',e=>{
 const id=e.target.id;
 if(id==='search'){filter.q=e.target.value;displayCards()}
 if(['cols','rows'].includes(id)&&e.target.checkValidity()&&e.target.value)draft[id]=+e.target.value;
});
document.addEventListener('change',async e=>{
 const id=e.target.id;
 if(id==='topper'){pickTop(e.target.value);return}
 if(id==='widthMode'){updateMode(e.target.value==='slim');return}
 if(id==='caption'){
   const r=current();if(tagSafe(e.target.value)!==tagText(r,side)){backup();changeLabel(r,side,e.target.value);memo();preview();const undo=document.querySelector('[data-act="undo"]');if(undo)undo.disabled=false}
   return;
 }
 if(id==='lid'){backup();state.lid=e.target.checked?slot(state.slim?'S_Tray':'W_Tray'):null;select(Math.min(picked,state.rows.length-(state.lid?0:1)),side)}
 if(['target','family','depth'].includes(id)){filter[id]=e.target.value;displayCards()}
 if(id==='customH')draft.height=+e.target.value,redraw();
 if(id==='import'&&e.target.files.length){
  try{const f=e.target.files[0];if(f.size>800000)throw Error();assign(restore(await f.text()))}
  catch{toast(l('Choose a valid INDEX 42 configuration.','请选择有效的 INDEX 42 组合文件。'))}
 }
});
$('sheet').addEventListener('cancel',()=>paper='');
$('sheet').addEventListener('click',e=>{
 if(e.target!==$('sheet'))return;
 const r=e.target.getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeModal();
});
function navigate(){
 fromUrl();side=0;historyList=[];go('build');
 if(location.hash==='#fit')showKit('00_Fit');
 if(location.hash==='#joins')joints();
 if(location.hash==='#joinfit')showKit('JoinFit');
}
window.addEventListener('hashchange',navigate);
navigate();
