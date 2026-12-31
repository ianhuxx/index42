/* Standalone storage & bill of materials. 3MF projects remain intact inside ZIP. */
(() => {
  const {base,files}=IXData,cache=new Map();
  async function get(name) {
    const meta=files[name]; if(!meta) throw Error('Missing file: '+name);
    const [part,at,n,crc]=meta;
    if(!cache.has(part))cache.set(part,(async()=>{
      if(globalThis.IXOffline)return Uint8Array.from(atob(IXOffline[part]),ch=>ch.charCodeAt(0));
      const res=await fetch(new URL(part==='retrofit'?'inserts/retrofit/INDEX42-Cup-Dividers.zip':'packs/'+part,document.baseURI));
      if(!res.ok)throw Error(part+' ('+res.status+')');
      return new Uint8Array(await res.arrayBuffer());
    })());
    try {
      const compressed=(await cache.get(part)).slice(at,at+n);
      const decoded=new Blob([compressed]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
      const bytes=new Uint8Array(await new Response(decoded).arrayBuffer());
      if(IXCRC(bytes)!==crc)throw Error('Integrity check: '+name);
      return bytes;
    } catch(e){ cache.delete(part);throw e }
  }
  function save(name,data,type='application/octet-stream') {
    const url=URL.createObjectURL(new Blob([data],{type})),a=document.createElement('a');
    a.href=url;a.download=name;document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
  }
  function summarize(list){
    const files=new Map();let grams=0,seconds=0,plates=0,unpriced=0;
    function add(dest,source,q=1){
      const k=files.get(dest);
      if(k)k.qty+=q;else files.set(dest,{name:dest,source,qty:q});
    }
    for(const row of list){
      if(typeof row==='string'){
        const b=base[row]; if(!b)throw Error(row);
        grams+=b.grams;seconds+=b.seconds;plates++;
        add('3MF/'+row+'.3mf','base/A1/'+row+'.3mf');
        for(const [n,q] of Object.entries(b.parts))add('STL/'+n+'.stl','base/STL/'+n+'.stl',q);
      }else if(row.seven){
        for(const o of summarize(row.seven).files)if(o.name.startsWith('STL/'))add(o.name,o.source,o.qty);
        for(const [code,stats] of Object.entries(IXData.seven)){
          grams+=stats.grams;seconds+=stats.seconds;plates++;
          add('3MF/'+code+'.3mf','inserts/3mf/'+code+'.3mf');
        }
      }else if(row.custom){
        unpriced++;plates++;
        for(const ext of ['3mf','stl'])add(ext.toUpperCase()+'/'+row.id+'.'+ext,()=>ext==='3mf'?IXCustom.threeMF(row):IXCustom.stl(row));
      }else{
        plates+=row.plates.length;
        if(row.grams==null||row.seconds==null)unpriced++;
        else{ grams+=row.grams;seconds+=row.seconds }
        for(const path of row.plates)add('3MF/'+path.split('/').pop(),'inserts/'+path);
        row.stl.forEach((path,j)=>add('STL/'+path.split('/').pop(),'inserts/'+path,row.qty[j]));
      }
    }
    return {files:[...files.values()],grams,seconds,plates,unpriced};
  }
  const load=o=>typeof o.source==='function'?o.source():get(o.source);
  async function bundle(sum,format,description,layout,supplements={}){
    const out={},selected=sum.files.filter(o=>!format||o.name.startsWith(format+'/'));
    if(!selected.length)throw Error('No files selected');
    for(const o of selected)out[o.name]=await load(o);
    out['PRINT-LIST.csv']='\uFEFFFile,Quantity\r\n'+selected.map(o=>o.name+','+o.qty).join('\r\n')+'\r\n';
    out['START.txt']=description;
    if(layout)out['INDEX42-layout.json']=layout;
    return IXZip({...out,...supplements});
  }
  globalThis.IXFiles={get,load,bundle,save,summarize};
})();
