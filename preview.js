/* INDEX 42. Millimetre-scale assembly preview. The camera and light use
   orthographic depth buffers so the same drawing works offline, without WebGL.
   This is a parametric illustration. Manufacturing geometry is separate. */
(() => {
  'use strict';
  const PI = Math.PI, rad = PI / 180, instances = new WeakMap();
  const add = (a,b) => [a[0]+b[0],a[1]+b[1],a[2]+b[2]];
  const sub = (a,b) => [a[0]-b[0],a[1]-b[1],a[2]-b[2]];
  const scale = (a,k) => [a[0]*k,a[1]*k,a[2]*k];
  const mix = (a,b,t) => add(scale(a,1-t),scale(b,t));
  const dot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const unit = v => scale(v,1/(Math.sqrt(dot(v,v))||1));
  const cut = (a,min,max) => Math.max(min, Math.min(max,a));
  const parse = (hex, fallback) => /^#[0-9a-f]{6}$/i.test(hex) ? hex.slice(1).match(/../g).map(s=>parseInt(s,16)) : fallback;
  const graphite = [54,56,58], dark = [35,37,39], cream = [234,231,221], orange = [255,83,28];
  const xyz = (x,y,z) => [x,y,z], xzy = (x,z,y) => [x,y,z], yzx = (y,z,x) => [x,y,z];

  // Compound rounded sections form walls, bevels, lips and the recessed tray.
  function ring(x,y,w,h,r,z,axes,n=7) {
    const points = [];
    r = Math.max(0,Math.min(r,w*.4999,h*.4999));
    if (!r) n=0;
    for (let i=0;i<4;i++){
      const u = x + (i===0||i===3 ? 1:-1)*(w/2-r), v = y+(i<2?1:-1)*(h/2-r);
      for(let j=0;j<=n;j++){
        const a=(i+(n? j/n:0))*PI/2;
        points.push(axes(u+r*Math.cos(a),v+r*Math.sin(a),z));
      }
    }
    return points;
  }

  function scene(state) {
    const triangles=[],labels=[],fast=!!state.fast;
    let group=1, z=0;
    function tri(a,b,c,col) {
      const normal=unit(cross(sub(b,a),sub(c,a)));
      triangles.push({a,b,c,col,normal,group});
    }
    function bridge(A,B,col,skip=-1){
      for (let i=0;i<A.length;i++) {
        if(i===skip)continue;
        const j=(i+1)%A.length;
        tri(A[i],A[j],B[i],col);
        tri(A[j],B[j],B[i],col);
      }
    }
    function cap(P,col) {
      for (let i=1;i<P.length-1;i++) tri(P[0],P[i],P[i+1],col);
    }
    function solid(x,y,w,h,lo,hi,r,col,bevel=.4,axes=xyz,n=7) {
      if(fast){n=Math.min(n,2);bevel=0;}
      const d=Math.sign(hi-lo);
      const b = Math.min(bevel, Math.abs(hi-lo)*.42, Math.min(w,h)*.25, r*.85);
      const at = (z,m=0) => ring(x,y,w-2*m,h-2*m,r-m,z,axes,n);
      const bottom=at(lo,b), top=at(hi,b);
      const sideA=b? at(lo+b*d):bottom, sideB=b? at(hi-b*d):top;
      cap(bottom,col);
      if(b) bridge(bottom,sideA,col);
      bridge(sideA,sideB,col);
      if(b) bridge(sideB,top,col);
      cap(top,col);
    }
    function tub(x,y,w,h,lo,hi,r,col,wall=2,base=2,inner=col,lip=col,opening=0,bowl=false) {
      const n=fast?1:r>3?8:2, b=fast?0:Math.min(.6,wall*.3);
      const at=(depth,m,rad) => ring(x,y,w-2*m,h-2*m,rad,depth,xyz,n);
      const bottom=at(lo,b,r-b);
      const low=at(lo+b,0,r), high=at(hi-b,0,r), top=at(hi,b,r-b);
      // The tray and chest use unequal front and rear lip depths.
      const ir=bowl?6.4:Math.max(r-wall,1);
      const inside=(height,round=0)=>bowl
        ?ring(x,y-.6,w-2*wall+round*2,181.4+round*2,ir+round,height,xyz,n)
        :at(height,wall-round,ir+round);
      const a=inside(hi,b),u=inside(hi-b),v=inside(lo+base);
      const skip=opening?3*(n+1)-1:-1;
      cap(bottom,col);
      if(b)bridge(bottom,low,col,skip);
      bridge(low,high,col,skip);
      if(b)bridge(high,top,lip,skip);
      bridge(top,a,lip,skip);
      if(b)bridge(a,u,lip,skip);
      bridge(u,v,scale(inner,.91),skip);
      cap(v,inner);
      if(opening)cutPanel(x,y-h/2,w-2*r+.03,lo,hi,col,opening,14,false,bowl?6.7:wall,0);
    }
    // Rectangles in the editor are measured from the back left.
    function inserts(rects,pitch,mid,depth,base,height,tone,drawer) {
      if(!Array.isArray(rects)||!rects.length) return;
      // Individual 42 mm cups retain empty space and independent heights.
      if(rects[0].length===6){
        for(const [x,y,w,h,z,span] of rects){
          tub(mid-span/2+x+w/2,depth+84-y-h/2,w-.6,h-.6,base,base+z,1.3,tone,1.2,1.6);
        }
        return;
      }
      const inset = Math.min(...rects.map(r=>+r[0])), pad = Math.min(...rects.map(r=>+r[1]));
      const width = inset+Math.max(...rects.map(r=>+r[0]+(+r[2])));
      const length = pad+Math.max(...rects.map(r=>+r[1]+(+r[3])));
      if (!(width>0 && length>0)) return;
      const maxWidth = pitch - (drawer?26.4:21), maxDepth=drawer?169.2:179.4;
      const sx = Math.min(maxWidth/width,1), sy=Math.min(maxDepth/length,1);
      const x0 = mid-width*sx*.5, y0=depth+length*sy*.5;
      for (const r of rects) {
        const [x,y,w,h] = r.map(Number);
        if(!(w*sx>2 && h*sy>2)) continue;
        const pw=w*sx+inset-.04, ph=h*sy+pad-.04;
        tub(x0+(x+w/2)*sx,y0-(y+h/2)*sy,pw,ph,base,base+height,1.22,tone,.84,1.5);
      }
    }
    // Fill a panel with a real opening, including its visible return surfaces.
    // Each interval carries a lower and an upper profile in local X,Z.
    function cutPanel(x,y,span,z0,z1,tone,cutWidth,cutHeight,slot=false,thickness=4,r=5.75){
      const middle=(z0+z1)/2, half=cutWidth/2, n=fast?3:10;
      const end=span/2;
      const pt=(u,z,b)=>[x+u,y+b,z];
      const quad=(a,b,c,d,col)=>{tri(a,b,c,col);tri(a,c,d,col);};
      function band(points) {
        const front=0,back=thickness;
        let prev;
        for(const [u,lo,hi] of points){
          const a=pt(u,lo,front), b=pt(u,hi,front),c=pt(u,hi,back),d=pt(u,lo,back);
          if(prev){
            const [A,B,C,D]=prev;
            quad(A,a,b,B,tone);quad(C,c,d,D,tone);
            quad(B,b,c,C,tone);quad(D,d,a,A,scale(tone,.91));
          }
          prev=[a,b,c,d];
        }
      }
      const endcap=[];
      for(let i=0;i<=n;i++){
        const a=i*PI/(2*n),u=-end+r-r*Math.cos(a),dz=r-r*Math.sin(a);
        endcap.push([u,z0+dz,z1-dz]);
      }
      endcap.push([-half,z0,z1]);
      const mirror=points=>points.slice().reverse().map(([u,a,b])=>[-u,a,b]);
      band(endcap);band(mirror(endcap));
      for(const sign of [-1,1]){
        const q=sign*end;
        quad(pt(q,z0+r,0),pt(q,z1-r,0),pt(q,z1-r,thickness),pt(q,z0+r,thickness),tone);
      }
      const left=[];
      if(slot){
        const r=cutHeight/2;
        for(let i=0;i<=n;i++){
          const a=i*PI/(2*n);
          left.push([-half+r-r*Math.cos(a),z0,middle-r*Math.sin(a)]);
        }
        const bottom=left.concat(mirror(left));
        band(bottom);
        band(bottom.map(([u,lo,hi])=>[u,2*middle-hi,z1]));
      }else{
        const lip=3.4, r=Math.min(half-lip-2,(cutHeight-lip)*.85);
        for(let i=0;i<=n;i++){
          const a=i*PI/(2*n);
          left.push([-half+lip*Math.sin(a),z0,z1-lip+lip*Math.cos(a)]);
        }
        for(let i=0;i<=n;i++){
          const a=i*PI/(2*n);
          left.push([-half+lip+r-r*Math.cos(a),z0,z1-cutHeight+r-r*Math.sin(a)]);
        }
        band(left.concat(mirror(left)));
      }
    }
    function paper(x,y,z,width,height,text,tone,rounded=true){
      if(fast)return;
      const radius=rounded?height/2:1.5;
      solid(x,z,width,height,y,y-.18,radius,scale(tone,.64),0,xzy,5);
      solid(x,z,width-.85,height-.8,y-.19,y-.4,radius-.4,[248,247,241],0,xzy,5);
      const str=Array.from(String(text||'').trim()).slice(0,32).join('');
      if(str)labels.push({group,x,y:y-.42,z,width:width-3,height:height-1.4,text:str});
    }
    function drawerFace(x,y,p,h,z,tone,open,selected,style,label) {
      const narrow=p===110, gripFace=style==='slot'||style==='scoop';
      const center=z+(!gripFace&&narrow?Math.min(29,h*.5):h*.5);
      const slot=x-(narrow?36.4:78);
      if(gripFace){
        const horizontal=style==='slot';
        const sw=horizontal?(narrow?36:60):(narrow?38:56);
        // The drawer wall sits 16.6 mm behind the removable face.
        solid(x,center+1.3,p-23,h-5.8,y+16.8,y+16.55,.5,scale(tone,.52),0,xzy,2);
        cutPanel(x,y,p-2,z+.8,z+h-.8,tone,sw,horizontal?(narrow?18:20):19.2,horizontal);
      }else solid(x,z+h/2,p-2,h-1.6,y+4,y,5.75,tone,.65,xzy,10);
      paper(slot,y,center,gripFace?(narrow?26:48):(narrow?25:46),gripFace?12:7.6,label||((narrow?'S':'W')+h),tone,!gripFace);
      if(gripFace)return;
      if(!fast){
        solid(x,center,36.5,36.5,y,y-.15,18.25,scale(tone,.62),0,xzy,16);
        solid(x,center,34.6,34.6,y-.16,y-.24,17.3,tone,0,xzy,16);
        solid(x+22,center,3.75,1.44,y,y-.18,.72,scale(tone,.58),0,xzy);
        solid(x,center-19.5,1.8,1.8,y,y-.18,.9,scale(tone,.58),0,xzy);
      }
      solid(x,center,33.3,33.3,y-.35,y-4.2,16.65,dark,.78,xzy,20);
      const grip=selected?parse(state.accent,orange):cream;
      solid(x,center,open?31:4,open?4:31,y-4.3,y-12.8,1.1,grip,.53,xzy);
      solid(x,center,10.6,10.6,y-4,y-14.5,1.1,[47,48,49],.65,xzy);
    }
    const picks=[null];
    const feet=!!state.feet, floorZ=feet?2.4:0;
    const seams=[],positions=[],tops=[],mate=[];
    function one(row,i,mid,p,h,right,roof=false) {
      const exposed=roof||state.explode||(!col.tray&&i===col.rows.length-1);
      const selected=col.selected===i&&(p===220||col.slim||!!row.side===right);
      group=picks.push([i,Number(right),bank])-1;
      const c=parse(row.color,parse(col.color,parse(state.color,cream)));
      const isBox=row.id.includes('Chest'),caddy=row.id.includes('Caddy');
      const rects=right?row.rectsR:row.rects;
      const label=right?row.labelR:row.label;
      const style=String((right?row.styleR:row.style)||'dial').toLowerCase();
      const shell=isBox||caddy?c:graphite;
      if(isBox||roof||caddy){
        tub(mid,98,p-.6,196,z,z+h,6.4,c,9.2,3.8,c,c,caddy?(p===220?90:54):0,true);
        if(caddy)paper(mid,0,z+10.8,p===110?26:48,12,label||'',c,false);
        else if(isBox||label)paper(mid,0,z+h*.5,p===110?37:48,7.6,label||'',c);
        if(exposed)inserts(rects,p,mid,97.4,z+3.8,Math.min((right?row.insertHeightR:row.insertHeight)||h-5,h-4.6),mix(c,cream,.3),false);
      }else{
        solid(mid,100.7,p-.6,190.6,z,z+3.6,5.8,shell,.5);
        solid(mid,192,p-1.2,8,z+1,z+h,3.9,shell,.5);
        for(const side of [-1,1])solid(mid+side*(p/2-4.9),100.7,9.2,190.6,z,z+h,4.55,shell,.67);
        const open=!!row.open&&(p===220||col.slim||!!row.side===right);
        const y=open?-Math.min(170,Number(row.travel)||116):0;
        if(open||exposed){
          const bin=mix(c,cream,.13);
          tub(mid,y+104.2,p-20.4,175.2,z+4.2,z+h-1.6,5.2,bin);
          const ih=(right?row.insertHeightR:row.insertHeight)||(h===44?30:h===64?50:74);
          inserts(rects,p,mid,y+104.2,z+6.2,Math.min(h-8,ih),mix(bin,cream,.28),true);
          for(const sign of [-1,1])solid(mid+sign*(p===110?37.2:81),y+10,14.6,13.5,z+4.6,z+h-2,1.15,c);
          if(style==='dial')solid(mid,y+10,19,10,z+7,z+h/2+8,4,graphite);
        }
        drawerFace(mid,y,p,h,z,c,open,selected,style,label);
      }
      for(const sign of [-1,1]){
        const edge=mid+sign*p/2,side=edge-sign*.3,post=edge-sign*5.3;
        if(!roof&&!caddy){
          if(!fast){
            solid(95,z+h*.5,131,h-16,side,side+sign*.28,5,scale(shell,.75),0,yzx);
            solid(95.4,z+h*.5-.3,129,h-18,side+sign*.29,side+sign*.45,4.5,scale(shell,.948),0,yzx);
          }
          if(exposed)for(const y of [38,145])solid(post,y,4.4,14,z+h,z+h+2.55,1.45,shell,.55);
          if(i===col.rows.length-1&&!col.tray)tops.push({edge,sign,z:z+h,group});
        }
        if(!i&&feet)positions.push({edge,sign,group});
        if(i&&!state.explode&&mate.includes(edge))seams.push({edge,sign,z,group});
      }
    }
    const columns=Array.isArray(state.columns)&&state.columns.length?state.columns:
      Array.from({length:cut(Number(state.banks)||1,1,3)},()=>state);
    const width=columns.reduce((s,c)=>s+(c.slim?110:220),0);
    let start=-width*.5,bank=0,col;
    for(col of columns){
      const w=col.slim?110:220,mid=start+w/2;
      z=floorZ;mate.length=0;
      for(let i=0;i<col.rows.length;i++){
        const row=col.rows[i],h=row.id.includes('Chest')?64:row.id.includes('Caddy')?34:parseInt(row.id.slice(1),10);
        if(!Number.isFinite(h))continue;
        const split=!col.slim&&row.id[0]==='S';
        if(split){one(row,i,mid-55,110,h,false);one(row,i,mid+55,110,h,true);}
        else one(row,i,mid,w,h,false);
        mate.length=0;mate.push(start,start+w);
        if(split)mate.push(mid);
        z+=h+(state.explode?37:0);
      }
      if(col.tray){
        const id=col.trayId||col.tray.id||'Tray';
        one({id,rects:col.trayRects,label:col.trayLabel,insertHeight:col.trayInsertHeight},col.rows.length,mid,w,id.includes('Caddy')?34:16,false,true);
      }
      start+=w;bank++;
    }
    // A split S row creates a centre seam only where there are matching sockets.
    const twin=(list,a)=>list.some(b=>b.edge===a.edge&&a.sign!==b.sign&&a.z===b.z);
    const fitting=[67,69,70];
    for(const s of seams){
      group=s.group;
      solid(s.edge-s.sign*5.3,s.z,9,15.6,196,198.8,2.2,dark,.45,xzy);
      if(s.sign===1&&twin(seams,s))solid(s.edge,s.z,13,8,196.33,198.8,1.6,dark,.4,xzy);
    }
    for(const s of positions){
      const pair=twin(positions,s);
      if(pair&&s.sign<0)continue;
      group=s.group;
      for(const y of [38,145])solid(s.edge-(pair?0:s.sign*5.3),y,pair?20:9.2,23.6,0,2.4,2.2,fitting,.32);
    }
    if(state.topTies)for(const s of tops){
      if(s.sign<0||!twin(tops,s))continue;
      group=s.group;
      for(const y of [38,145]){
        solid(s.edge,y,18.4,20.4,s.z,s.z+3.2,2.3,fitting,.3);
        for(const k of [-1,1]){
          solid(s.edge+k*5.3,y,5.2,14.8,s.z+3.19,s.z+3.23,1.65,dark,0);
          solid(s.edge+k*5.3,y,4.1,13.6,s.z+3.24,s.z+3.28,1.35,graphite,0);
        }
      }
    }
    return {triangles,labels,picks,width,hasFeet:feet};
  }

  // Parallel projection, used once for the eye and again for the area light.
  function basis(az,el) {
    const r=[Math.cos(az),Math.sin(az),0], v=[Math.sin(az)*Math.cos(el),-Math.cos(az)*Math.cos(el),Math.sin(el)];
    return [r,cross(r,v),v];
  }
  function projector(faces,axes,w,h,margin) {
    let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
    for(const t of faces) for(const v of [t.a,t.b,t.c]){
      const x=dot(axes[0],v), y=dot(axes[1],v);
      x0=Math.min(x,x0); y0=Math.min(y,y0);x1=Math.max(x,x1); y1=Math.max(y,y1);
    }
    const k = Math.min(w/(x1-x0), h/(y1-y0)) * margin, dx = (w - (x1+x0)*k)/2,dy = (h-(y1+y0)*k)/2;
    const project = v => [dot(axes[0],v)*k+dx,dot(axes[1],v)*k+dy,dot(axes[2],v)*k];
    return {w,h,k,dx,dy,axes,project};
  }

  function raster(faces,camera,pick){
    const {w,h,project}=camera, depth=new Float32Array(w*h).fill(-1e6);
    for(let j=0;j<faces.length;j++){
      const f=faces[j];
      let a=project(f.a), b=project(f.b), c=project(f.c), temp;
      if(a[1]>b[1]){temp=a;a=b;b=temp;}
      if(b[1]>c[1]){temp=b;b=c;c=temp;}
      if(a[1]>b[1]){temp=a;a=b;b=temp;}
      const u=c[1]-a[1];
      if(u<1e-6) continue;
      const ex=(c[0]-a[0])/u,ez=(c[2]-a[2])/u;
      // Horizontal spans visit only covered pixels. Fan triangles can be
      // very long and narrow on the large flat top and bottom surfaces.
      for(let side=0;side<2;side++){
        const p=side?b:a, q=side?c:b, height=q[1]-p[1];
        if(height<1e-6) continue;
        const fx=(q[0]-p[0])/height,fz=(q[2]-p[2])/height;
        const y0=Math.max(0,Math.ceil(p[1])), y1=Math.min(h-1,Math.floor(q[1]));
        for(let y=y0;y<=y1;y++){
          const l=a[0]+(y-a[1])*ex, r=p[0]+(y-p[1])*fx;
          const x0=Math.max(0,Math.ceil(Math.min(l,r))), x1=Math.min(w-1,Math.floor(Math.max(l,r)));
          if(x1<x0)continue;
          const zl=a[2]+(y-a[1])*ez,zr=p[2]+(y-p[1])*fz;
          const dz=(r===l)?0:(zr-zl)/(r-l);
          let z=zl+(x0-l)*dz;
          for(let i=y*w+x0,end=y*w+x1;i<=end;i++,z+=dz){
            if(depth[i]<z){depth[i]=z;if(pick)pick[i]=j+1;}
          }
        }
      }
    }
    return depth;
  }

  function paint(canvas,state,model) {
    const {triangles:faces,labels,picks,width}=model, context=canvas.getContext('2d');
    const w=canvas.width,h=canvas.height;
    const hit=new Int32Array(w*h);
    if(!faces.length) {context.clearRect(0,0,w,h); return {faces,hit,picks};}
    const az=(26+(Number(state.angle)||0))*rad;
    const elevation=cut(Number(state.elevation)||26,7,89.9)*rad;
    const eye=projector(faces,basis(az,elevation),w,h,state.zoom||.90);
    const light=projector(faces,basis(az-53*rad,51*rad),Math.min(w,810),Math.min(h,810),.99);
    const depth=raster(faces,eye,hit),shadow=state.fast?null:raster(faces,light);
    const img=context.createImageData(w,h), data=img.data;
    const half=unit(add(light.axes[2],eye.axes[2]));
    for(const f of faces) {
      const n=dot(f.normal,eye.axes[2])<0 ? scale(f.normal,-1):f.normal;
      f.nx=dot(n,eye.axes[0]); f.ny=dot(n,eye.axes[1]); f.nz=dot(n,eye.axes[2]);
      f.diffuse=Math.max(0,dot(n,light.axes[2]));
      f.glint=35*Math.pow(Math.max(0,dot(n,half)),25);
      f.base=.61 + .115*n[2] + .105*f.nz;
      f.edge=10*Math.pow(1-f.nz,3);
    }
    const mat=light.axes.map(axis=>eye.axes.map(direction=>dot(axis,direction)*light.k/eye.k));
    const a=mat[0],b=mat[1],c=mat[2];
    const samples=[],samplesShadow=[];
    const radius=Math.max(2,eye.k*16);
    for(let i=0;i<(state.fast?0:9);i++){
      const r=radius*(.056+i*.115),t=i*2.39996;
      const u=Math.round(r*Math.cos(t)), v=Math.round(r*Math.sin(t));
      samples.push({u,v,q:v*w+u,rr:u*u+v*v});
      const m=light.k*(.35+.27*i);
      samplesShadow.push({u:m*Math.cos(t),v:m*Math.sin(t)});
    }
    const fw=(width-.6)/2, sin=Math.sin(az),cos=Math.cos(az), sinEl=Math.sin(elevation);
    const floor=state.rows?.[0]?.id.includes('Chest')?0:5;
    const maxAO=eye.k*37+1;
    let seed=94;
    for(let y=0,i=0;y<h;y++){
      const dy=y-eye.dy;
      for(let x=0;x<w;x++,i++){
        const p=i*4,j=hit[i]-1,dx=x-eye.dx;
        if(j<0) {
          // Two overlapping ground shadows keep contact on the table as the stack rotates.
          const xx=(dx*cos+dy*sin/sinEl)/eye.k;
          const yy=(dx*sin-dy*cos/sinEl)/eye.k-floor;
          const qx=Math.max(0,Math.abs(xx)-fw+6), qy=Math.max(0,Math.abs(yy-95)-89);
          const xx2=Math.max(0,Math.abs(xx-7)-fw+16),yy2=Math.max(0,Math.abs(yy-107)-77);
          const near=Math.max(0,Math.sqrt(qx*qx+qy*qy)-5);
          if(yy<-42||near>74)continue;
          data[p]=26;data[p+1]=24;data[p+2]=21;
          data[p+3]=73*Math.exp(-near*near/58)+47*Math.exp(-(xx2*xx2+yy2*yy2)/1190);
          continue;
        }
        const f=faces[j],dz=depth[i];
        let shade=0;
        const lx=light.dx + a[0]*dx+a[1]*dy+a[2]*dz;
        const ly=light.dy + b[0]*dx+b[1]*dy+b[2]*dz;
        const lz=c[0]*dx+c[1]*dy+c[2]*dz;
        // Compare neighbour positions with the actual triangle tangent.
        // A distant overlapping layer should not tint the whole lower face.
        let occlusion=0;
        for(let s=0;s<samples.length;s++){
          const sample=samples[s], z=depth[i+sample.q]-dz;
          if(!(z>-maxAO&&z<maxAO))continue;
          const d=sample.u*f.nx+sample.v*f.ny+z*f.nz;
          if(d>.14) occlusion+=Math.min(1,d/Math.sqrt(sample.rr+z*z))*(1-Math.abs(z)/maxAO);
        }
        if(f.diffuse>0){
          for(let s=0;s<samplesShadow.length;s++){
            const q=samplesShadow[s], sx=(lx+q.u+.5)|0, sy=(ly+q.v+.5)|0;
            const distance=shadow[sy*light.w+sx]-lz;
            if(distance>1.4+(.68+.245*s)/Math.max(.09,f.diffuse)*light.k) shade++;
          }
        }
        const visible=state.fast?.9:1-shade/samplesShadow.length;
        const contrast=Math.max(.56,1-.092*occlusion);
        const value=(f.base+.347*f.diffuse*visible)*contrast;
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        const highlight=f.edge+f.glint*visible+(seed/4294967296-.5)*4.3;
        data[p]=Math.min(255,f.col[0]*value+highlight);data[p+1]=Math.min(255,f.col[1]*value+highlight);
        data[p+2]=Math.min(255,f.col[2]*value+highlight+.5);data[p+3]=255;
      }
    }
    context.putImageData(img,0,0);
    // Draw labels in their own XZ plane. Reject edge-on, back-facing and
    // occluded labels so type never floats over an open drawer.
    if(context.fillText && eye.axes[2][1]<-.15){
      for(const tag of labels){
        const {x,y,z,text,width,height,group}=tag;
        if(height*eye.k*(-eye.axes[1][2])<4.5)continue;
        const [px,py]=eye.project([x,y,z]);
        let visible=true;
        for(let i=-2;i<=2&&visible;i++)for(const v of [-.2,.2]){
          const [u,b,t]=eye.project([x+i*width*.21,y,z+v*height]);
          const k=Math.round(b)*w+Math.round(u);
          if(u<0||u>=w||b<0||b>=h||faces[hit[k]-1]?.group!==group||depth[k]-t>2.5){
            visible=false;break;
          }
        }
        if(!visible)continue;
        context.save();
        const q=eye.k/12;
        context.setTransform(q*eye.axes[0][0],q*eye.axes[1][0],0,-q*eye.axes[1][2],px,py);
        context.textAlign='center';context.textBaseline='middle';
        context.fillStyle='#252821';
        context.font='650 '+(height*10.8)+'px Figtree, system-ui, sans-serif';
        context.fillText(text,0,1,width*12);
        context.restore();
      }
    }
    return {faces,hit,picks};
  }

  // Gesture state belongs to the canvas, independent of application history.
  // Only commit an angle once. No inertia or animated reset, including when
  // reduced motion is requested. Other page elements retain normal scrolling.
  globalThis.IXPreview=function(container,state,onSelect,onOrbit){
    let inst=instances.get(container);
    if(!inst||inst.canvas.parentNode!==container){
      if(inst)inst.dispose();
      const canvas=document.createElement('canvas');
      canvas.style.cssText='display:block;width:100%;height:100%;max-width:100%;user-select:none;touch-action:none;cursor:grab';
      canvas.setAttribute('role','img');
      container.replaceChildren(canvas);
      inst={canvas,state,onSelect,onOrbit};
      instances.set(container,inst);
      let down=null,frame=0,blockClick=false,clickGroup=0;
      const stopFrame=()=>{
        if(frame)globalThis.cancelAnimationFrame?.(frame);
        frame=0;
      };
      inst.dispose=()=>{stopFrame();inst.observer?.disconnect();};
      const draw=(force=false)=>{
        const rect=container.getBoundingClientRect();
        const w=rect.width||container.clientWidth||560,h=rect.height||container.clientHeight||470;
        const s=down?.drag?{...inst.state,angle:down.angle,elevation:down.elevation,fast:true}:inst.state;
        const fast=!!s.fast;
        const factor=fast?Math.min(1,Math.sqrt(122000/(w*h))):Math.min(2,Math.sqrt(575000/(w*h)));
        const nw=Math.max(1,Math.round(w*factor)),nh=Math.max(1,Math.round(h*factor));
        if(!force&&inst.groups&&canvas.width===nw&&canvas.height===nh)return;
        if(canvas.width!==nw)canvas.width=nw;
        if(canvas.height!==nh)canvas.height=nh;
        // A lower-detail mesh is built once per gesture. Geometry is shared
        // by successive views, while picking uses each new depth buffer.
        const key=fast?'draft':'model';
        const model=inst[key]||=scene(s);
        const {faces,hit,picks}=paint(canvas,s,model);
        for(let j=0;j<hit.length;j++)if(hit[j])hit[j]=faces[hit[j]-1].group;
        inst.groups=hit;inst.picks=picks;
      };
      inst.draw=draw;
      const pick=e=>{
        const r=canvas.getBoundingClientRect();
        const x=Math.floor(canvas.width*(e.clientX-r.left)/r.width);
        const y=Math.floor(canvas.height*(e.clientY-r.top)/r.height);
        if(x<0||x>=canvas.width||y<0||y>=canvas.height)return 0;
        return inst.groups?.[x+y*canvas.width]||0;
      };
      const update=e=>{
        const dx=e.clientX-down.x,dy=e.clientY-down.y;
        if(!down.drag&&dx*dx+dy*dy<25)return;
        if(!down.drag)canvas.style.cursor='grabbing';
        down.drag=true;blockClick=true;
        down.angle=(down.yaw-dx*down.scale)%360;
        down.elevation=cut(down.pitch+dy*down.scale*.72,7,89.9);
      };
      canvas.addEventListener('pointerdown',e=>{
        if(down||e.isPrimary===false||(e.button!=null&&e.button!==0))return;
        const r=canvas.getBoundingClientRect();
        clickGroup=pick(e);blockClick=false;
        down={id:e.pointerId,x:e.clientX,y:e.clientY,yaw:Number(inst.state.angle)||0,
          pitch:cut(Number(inst.state.elevation)||26,7,89.9),scale:cut(230/Math.max(1,r.width),.28,.72)};
        try{canvas.setPointerCapture?.(e.pointerId);}catch{/* A synthetic pointer may not be active. */}
      });
      canvas.addEventListener('pointermove',e=>{
        if(!down){
          canvas.style.cursor=pick(e)&&inst.onSelect?'pointer':'grab';
          return;
        }
        if(e.pointerId!==down.id)return;
        update(e);
        if(!down.drag||frame)return;
        if(!globalThis.requestAnimationFrame){draw(true);return;}
        frame=requestAnimationFrame(()=>{frame=0;if(down?.drag)draw(true);});
      });
      function release(e,cancel){
        if(!down||e.pointerId!==down.id)return;
        if(!cancel)update(e);
        const gesture=down;
        down=null;
        stopFrame();
        if(canvas.hasPointerCapture?.(e.pointerId))canvas.releasePointerCapture(e.pointerId);
        canvas.style.cursor='grab';
        if(cancel)blockClick=true;
        if(!gesture.drag)return;
        if(cancel){draw(true);return;}
        const angle=Math.round(gesture.angle*100)/100,elevation=Math.round(gesture.elevation*100)/100;
        inst.state={...inst.state,angle,elevation};
        inst.previous=JSON.stringify(inst.state);
        draw(true);
        inst.onOrbit?.(angle,elevation);
      }
      canvas.addEventListener('pointerup',e=>release(e,false));
      canvas.addEventListener('pointercancel',e=>release(e,true));
      canvas.addEventListener('lostpointercapture',e=>release(e,true));
      canvas.addEventListener('click',e=>{
        if(blockClick){blockClick=false;clickGroup=0;return;}
        const hit=inst.picks?.[clickGroup||pick(e)];clickGroup=0;
        if(hit)inst.onSelect?.(...hit);
      });
      if(globalThis.ResizeObserver){
        inst.observer=new ResizeObserver(()=>{
          if(container.isConnected===false||canvas.parentNode!==container){
            inst.dispose();instances.delete(container);
          }else draw();
        });
        inst.observer.observe(container);
      }
    }
    inst.state=state;inst.onSelect=onSelect;inst.onOrbit=onOrbit;
    const columns=state.columns?.length?state.columns:[state];
    const names=columns.map(col=>{
      const items=col.rows.map(row=>[row.id.replace('_',' '),row.label,row.labelR].filter(Boolean).join(' '));
      if(col.tray)items.push(col.trayId?.replace('_',' ')||(col.slim?'S Tray':'W Tray'));
      return items.join(' / ');
    });
    inst.canvas.setAttribute('aria-label','INDEX 42 · '+names.join(' + '));
    const next=JSON.stringify(state);
    const geometry=JSON.stringify({...state,angle:0,elevation:0,zoom:0,fast:false});
    if(geometry!==inst.geometry){
      inst.draft=inst.model=null;
      inst.geometry=geometry;
    }
    inst.draw(next!==inst.previous);
    inst.previous=next;
    return inst.canvas;
  };
})();
