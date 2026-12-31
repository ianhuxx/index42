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
    const triangles=[];
    let group=1, z=0;
    function tri(a,b,c,col) {
      const normal=unit(cross(sub(b,a),sub(c,a)));
      triangles.push({a,b,c,col,normal,group});
    }
    function bridge(A,B,col){
      for (let i=0;i<A.length;i++) {
        const j=(i+1)%A.length;
        tri(A[i],A[j],B[i],col);
        tri(A[j],B[j],B[i],col);
      }
    }
    function cap(P,col) {
      for (let i=1;i<P.length-1;i++) tri(P[0],P[i],P[i+1],col);
    }
    function solid(x,y,w,h,lo,hi,r,col,bevel=.4,axes=xyz,n=7) {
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
    function tub(x,y,w,h,lo,hi,r,col,wall=2,base=2,inner=col,lip=col) {
      const n=r>3?8:2, b=Math.min(.6,wall*.3);
      const at=(depth,m,rad) => ring(x,y,w-2*m,h-2*m,rad,depth,xyz,n);
      const bottom=at(lo,b,r-b);
      const low=at(lo+b,0,r), high=at(hi-b,0,r), top=at(hi,b,r-b);
      const ir=Math.max(r-wall,1), a=at(hi,wall-b,ir+b), u=at(hi-b,wall,ir), v=at(lo+base,wall,ir);
      cap(bottom,col); bridge(bottom,low,col); bridge(low,high,col);
      bridge(high,top,lip); bridge(top,a,lip); bridge(a,u,lip);
      bridge(u,v,scale(inner,.91)); cap(v,inner);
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
    function drawerFace(x,y,p,h,z,tone,open,selected) {
      const center = z + (p===110 ? Math.min(29,h*.5) : h*.5);
      const slot=x-(p===110?36.4:78), length=p===110?25:46;
      solid(x,z+h/2,p-2,h-1.6,y+4,y,5.75,tone,.65,xzy,10);
      solid(slot,center,length,7.6,y,y-.18,3.8,scale(tone,.64),0,xzy);
      solid(slot,center-.2,length-.85,6.8,y-.19,y-.4,3.4,[248,247,241],0,xzy);
      // Paper identifier on the physical label recess.
      const glyphs={S:0x79cf,W:0x5b7d,4:0x5bc9,6:0x79ef,8:0x7bef};
      const text=String(p===110?'S':'W')+h;
      for(let i=0;i<text.length;i++) {
        const mask=glyphs[text[i]];
        for(let j=0;j<15;j++) if(mask & (1<<(14-j))) {
          const tx=slot + (i-1)*4.3 + (j%3-1)*.84, tz=center+(2-Math.floor(j/3))*.83;
          const A=[tx-.44,y-.5,tz-.44], B=[tx+.44,y-.5,tz-.44], C=[tx+.44,y-.5,tz+.44], D=[tx-.44,y-.5,tz+.44];
          tri(A,B,C,dark);tri(A,C,D,dark);
        }
      }
      solid(x,center,36.5,36.5,y,y-.15,18.25,scale(tone,.62),0,xzy,16);
      solid(x,center,34.6,34.6,y-.16,y-.24,17.3,tone,0,xzy,16);
      solid(x,center,33.3,33.3,y-.35,y-4.2,16.65,dark,.78,xzy,20);
      solid(x+22,center,3.75,1.44,y,y-.18,.72,scale(tone,.58),0,xzy);
      solid(x,center-19.5,1.8,1.8,y,y-.18,.9,scale(tone,.58),0,xzy);
      const grip = selected? parse(state.accent,orange) : cream;
      solid(x,center,open?31:4,open?4:31,y-4.3,y-12.8,1.1,grip,.53,xzy);
      solid(x,center,10.6,10.6,y-4,y-14.5,1.1,[47,48,49],.65,xzy);
    }
    function one(row,i,mid,p,h,right,roof=false) {
      const exposed=roof||state.explode||(!state.tray&&i===state.rows.length-1);
      const selected = state.selected===i && (p===220 || state.slim || !!row.side===right);
      group=(i+1)*2+Number(right);
      const c=parse(row.color,parse(state.color,cream)), isBox=row.id.includes('Chest');
      const rects=right ? row.rectsR : row.rects;
      const shell = isBox?c:graphite;
      if (isBox||roof) {
        tub(mid,98,p-.6,196,z,z+h,6.4,c,8,3.8);
        if (isBox) {
          solid(mid,z+h*.5,p===110?37:48,7.6,0,-.25,3.8,scale(c,.75),.1,xzy);
          solid(mid,z+h*.5,p===110?36:47,6.8,-.26,-.35,3.4,cream,0,xzy);
        }
        if(exposed) inserts(rects,p,mid,97.4,z+3.8,Math.min((right?row.insertHeightR:row.insertHeight)||h-5,h-4.6),mix(c,cream,.3),false);
      } else {
        // The frame is open at the front. Side walls stay fixed as the bin moves.
        solid(mid,100.7,p-.6,190.6,z,z+3.6,5.8,shell,.5);
        solid(mid,192,p-1.2,8,z+1,z+h,3.9,shell,.5);
        for (const side of [-1,1]){
          solid(mid+side*(p/2-4.9),100.7,9.2,190.6,z,z+h,4.55,shell,.67);
        }
        const open = !!row.open && (p===220||state.slim||!!row.side===right);
        const y = open ? -Math.min(170,Number(row.travel)||116) : 0;
        if(open||exposed) {
          const bin = mix(c,cream,.13);
          tub(mid,y+104.2,p-20.4,175.2,z+4.2,z+h-1.6,5.2,bin);
          const ih = (right?row.insertHeightR:row.insertHeight) || (h===44?30:h===64?50:74);
          inserts(rects,p,mid,y+104.2,z+6.2,Math.min(h-8,ih),mix(bin,cream,.28),true);
          for(const sign of [-1,1]){
            solid(mid+sign*(p===110?37.2:81),y+10,14.6,13.5,z+4.6,z+h-2,1.15,c);
          }
          solid(mid,y+10,19,10,z+7,z+h/2+8,4,graphite);
        }
        drawerFace(mid,y,p,h,z,c,open,selected);
      }
      for (const sign of [-1,1]) {
        const side = mid+sign*(p/2-.3);
        if(!roof) {
          solid(95,z+h*.5,131,h-16,side,side+sign*.28,5,scale(shell,.75),0,yzx);
          solid(95.4,z+h*.5-.3,129,h-18,side+sign*.29,side+sign*.45,4.5,scale(shell,.948),0,yzx);
          if (state.explode || (i===state.rows.length-1 && !state.tray)) {
            for (const y of [38,145]) solid(mid+sign*(p/2-5.3),y,4.4,14,z+h,z+h+2.55,1.45,shell,.55);
          }
        }
        if(i && !state.explode && Math.abs(side) > 10) solid(mid+sign*(p/2-5.3),z,9,15.6,196,198.8,2.2,dark,.45,xzy);
      }
    }
    const width = state.slim ? 110:220;
    for(let i=0;i<state.rows.length;i++){
      const row=state.rows[i],h=row.id.includes('Chest')?64:parseInt(row.id.slice(1),10);
      if (!Number.isFinite(h)) continue;
      if (!state.slim && row.id[0]==='S'){
        one(row,i,-55,110,h,false);
        one(row,i,55,110,h,true);
      } else one(row,i,0,width,h,false);
      z+=h+(state.explode?37:0);
    }
    if (state.tray) one({id:'Tray',rects:state.trayRects},state.rows.length,0,width,16,false,true);
    return triangles;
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

  function paint(canvas,state) {
    const faces=scene(state), context=canvas.getContext('2d');
    const w=canvas.width,h=canvas.height;
    const hit=new Int32Array(w*h);
    if(!faces.length) {context.clearRect(0,0,w,h); return {faces,hit};}
    const az=(26+(Number(state.angle)||0))*rad;
    const elevation=cut(Number(state.elevation)||26,9,89.9)*rad;
    const eye=projector(faces,basis(az,elevation),w,h,state.zoom||.90);
    const light=projector(faces,basis(az-53*rad,51*rad),Math.min(w,810),Math.min(h,810),.99);
    const depth=raster(faces,eye,hit), shadow=raster(faces,light);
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
    for(let i=0;i<9;i++){
      const r=radius*(.056+i*.115),t=i*2.39996;
      const u=Math.round(r*Math.cos(t)), v=Math.round(r*Math.sin(t));
      samples.push({u,v,q:v*w+u,rr:u*u+v*v});
      const m=light.k*(.35+.27*i);
      samplesShadow.push({u:m*Math.cos(t),v:m*Math.sin(t)});
    }
    const fw=state.slim?54.7:109.7, sin=Math.sin(az),cos=Math.cos(az), sinEl=Math.sin(elevation);
    const floor=!state.rows.length||state.rows[0].id.includes('Chest')?0:5;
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
        const visible=1-shade/samplesShadow.length;
        const contrast=Math.max(.56,1-.092*occlusion);
        const value=(f.base+.347*f.diffuse*visible)*contrast;
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        const highlight=f.edge+f.glint*visible+(seed/4294967296-.5)*4.3;
        data[p]=Math.min(255,f.col[0]*value+highlight);data[p+1]=Math.min(255,f.col[1]*value+highlight);
        data[p+2]=Math.min(255,f.col[2]*value+highlight+.5);data[p+3]=255;
      }
    }
    context.putImageData(img,0,0);
    return {faces,hit};
  }

  // The surrounding controls provide the keyboard equivalent to pointer selection.
  // Keep all lookup state in a WeakMap so rerenders do not accumulate handlers.
  // Set fast:true while dragging an angle slider, then redraw normally at rest.
  globalThis.IXPreview = function(container,state,onSelect) {
    let inst=instances.get(container);
    if (!inst || inst.canvas.parentNode!==container) {
      if(inst?.observer)inst.observer.disconnect();
      const canvas=document.createElement('canvas');
      canvas.style.cssText='display:block;width:100%;height:100%;max-width:100%;user-select:none';
      canvas.setAttribute('role','img');
      container.replaceChildren(canvas);
      inst={canvas, state, onSelect};
      instances.set(container,inst);
      const draw=(force=false)=>{
        const rect=container.getBoundingClientRect();
        const w=rect.width||container.clientWidth||560,h=rect.height||container.clientHeight||470;
        const factor=inst.state.fast ? Math.min(1,Math.sqrt(135000/(w*h))) : Math.min(2,Math.sqrt(575000/(w*h)));
        const nw=Math.max(1,Math.round(w*factor)),nh=Math.max(1,Math.round(h*factor));
        if(!force && inst.groups && canvas.width===nw && canvas.height===nh) return;
        canvas.width=nw;canvas.height=nh;
        const {faces,hit}=paint(canvas,inst.state);
        for(let j=0;j<hit.length;j++) if(hit[j]) hit[j]=faces[hit[j]-1].group;
        inst.groups=hit;
      };
      inst.draw=draw;
      const pick=event=>{
        const r=canvas.getBoundingClientRect();
        const x=Math.floor(canvas.width*(event.clientX-r.left)/r.width);
        const y=Math.floor(canvas.height*(event.clientY-r.top)/r.height);
        return inst.groups?.[x+y*canvas.width]||0;
      };
      canvas.addEventListener('pointermove',event=>{
        canvas.style.cursor=inst.onSelect&&pick(event)?'pointer':'inherit';
      });
      canvas.addEventListener('click',event=>{
        const group=pick(event);
        if(group && inst.onSelect) inst.onSelect((group>>1)-1,group%2);
      });
      if(globalThis.ResizeObserver) {
        inst.observer=new ResizeObserver(()=>draw());
        inst.observer.observe(container);
      }
    }
    inst.state=state;inst.onSelect=onSelect;
    const names=state.rows.map(row=>row.id.replace('_',' '));
    if(state.tray) names.push(state.slim?'S Tray':'W Tray');
    inst.canvas.setAttribute('aria-label','INDEX 42 · '+names.join(' / '));
    const next=JSON.stringify(state);
    inst.draw(next!==inst.previous);
    inst.previous=next;
    return inst.canvas;
  };
})();
