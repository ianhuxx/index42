/* INDEX 42 • parametric drop-in tray. Dimensions in mm. Input origin is the
   rear left, rects are [x, y, width, depth] and meet along wall centerlines. */
(() => {
  'use strict';
  const WALL = 1600, FLOOR = 1600, END = 5000, OUTER_INSET = 4100, CORNER = 1400;
  const um = mm => Math.round(mm * 1000);
  const finite = v => typeof v === 'number' && Number.isFinite(v);
  const requireFit = (ok, msg) => { if (!ok) throw new RangeError(msg); };
  const levels = values => [...new Set(values)].sort((a,b) => a-b);

  // Solve the planar layout in integer micrometres before subtracting material.
  // This keeps lines from a fractional grid like 193 / 7 exactly coincident.
  function layout({width, depth, height, rects}) {
    requireFit([width, depth, height].every(finite), 'Dimensions must be finite mm values.');
    const W = um(width), D = um(depth), H = um(height);
    requireFit(W >= 20000 && D >= 20000 && W <= 240000 && D <= 240000 &&
        H >= 5000 && H <= 80000, 'Tray footprint must be 20–240 mm and height 5–80 mm.');
    requireFit(Array.isArray(rects) && rects.length > 0 && rects.length <= 576, 'Choose 1–576 pockets.');
    const tiles = rects.map(r => {
      requireFit(Array.isArray(r) && r.length === 4 && r.every(finite), 'Use [x, y, width, depth] per pocket.');
      const [x,y,w,d] = r, l = um(x), b = D-um(y+d), t = D-um(y), a = um(x+w);
      requireFit(l >= 0 && b >= 0 && t <= D && a <= W, 'Pocket exceeds tray.');
      requireFit(a-l >= 10000 && t-b >= 10000, 'Each pocket must span at least 10 mm in both directions.');
      return {l,r:a,b,t};
    });
    const rows = levels([0,D,...tiles.flatMap(p => [p.b,p.t])]);
    for (const y of rows.slice(0,-1)) {
      let end = 0;
      for (const p of tiles.filter(p => p.b <= y && y < p.t).sort((a,b) => a.l-b.l)) {
        requireFit(p.l === end, 'Pockets must tile the tray without gaps or overlaps.');
        end = p.r;
      }
      requireFit(end === W, 'Pockets must cover the tray.');
    }
    const hull = {l:0,r:W,b:0,t:D,bl:END,br:END,tl:END,tr:END};
    const pockets = tiles.map(({l,r,b,t}) => ({
      l:l+(l === 0 ? WALL : WALL/2), r:r-(r === W ? WALL : WALL/2),
      b:b+(b === 0 ? WALL : WALL/2), t:t-(t === D ? WALL : WALL/2),
      bl:l === 0 && b === 0 ? OUTER_INSET : CORNER,
      br:r === W && b === 0 ? OUTER_INSET : CORNER,
      tl:l === 0 && t === D ? OUTER_INSET : CORNER,
      tr:r === W && t === D ? OUTER_INSET : CORNER
    }));
    return {W,D,H,hull,pockets};
  }

  // Cut horizontal strips at each bevel and pocket end. Both sides of a
  // strip boundary use the same sorted vertices, including T junctions.
  function build(spec) {
    const {W,D,H,hull,pockets} = layout(spec);
    const all = [hull,...pockets];
    const ys = levels(all.flatMap(p => [p.b,p.t,p.b+p.bl,p.b+p.br,p.t-p.tl,p.t-p.tr]));
    const span = (p,y) => [
      p.l + Math.max(0, p.b+p.bl-y, y-p.t+p.tl),
      p.r - Math.max(0, p.b+p.br-y, y-p.t+p.tr)
    ];
    const cuts = ys.map(y => levels(all.filter(p => p.b<=y && y<=p.t).flatMap(p => span(p,y))));
    const vertices = [], indices = [], lookup = new Map();
    function point(x,y,z) {
      const id = (x * 250001 + y) * 80001 + z;
      if (!lookup.has(id)) {
        lookup.set(id, vertices.length/3);
        vertices.push((x-W/2)/1000,(y-D/2)/1000,z/1000);
      }
      return lookup.get(id);
    }
    function quad(a,b,c,d) { indices.push(a,b,c, a,c,d); }
    function wall(x,y,X,Y,low) {
      quad(point(x,y,low),point(X,Y,low),point(X,Y,H),point(x,y,H));
    }
    for (const p of all) {
      const [l,r] = span(p,p.b), [L,R] = span(p,p.t);
      if (p === hull) {
        wall(l,p.b,r,p.b,0);
        wall(R,p.t,L,p.t,0);
      } else {
        wall(r,p.b,l,p.b,FLOOR);
        wall(L,p.t,R,p.t,FLOOR);
      }
    }
    for (let j=0; j<ys.length-1; j++) {
      const y=ys[j], Y=ys[j+1];
      const [l,r]=span(hull,y), [L,R]=span(hull,Y);
      quad(point(l,y,0),point(L,Y,0),point(R,Y,0),point(r,y,0));
      wall(L,Y,l,y,0);
      wall(r,y,R,Y,0);
      // Triangulate the wall top with all vertices lying on either
      // edge of this trapezoid. No duplicate caps or overlapping shells.
      function rim(x0,x1,X0,X1) {
        const bot = cuts[j].filter(x => x >= x0 && x <= x1).map(x => point(x,y,H));
        const top = cuts[j+1].filter(x => x >= X0 && x <= X1).map(x => point(x,Y,H));
        for(let i=1; i<bot.length; i++) indices.push(bot[i-1],bot[i],top[0]);
        for(let i=1; i<top.length; i++) indices.push(bot[bot.length-1],top[i],top[i-1]);
      }
      let a=l, A=L;
      const row=pockets.filter(p => p.b<=y && p.t>=Y).sort((a,b) => a.l-b.l);
      for (const p of row) {
        const [xl,xr]=span(p,y), [XL,XR]=span(p,Y);
        rim(a,xl,A,XL);
        wall(xl,y,XL,Y,FLOOR);
        wall(XR,Y,xr,y,FLOOR);
        quad(point(xl,y,FLOOR),point(xr,y,FLOOR),point(XR,Y,FLOOR),point(XL,Y,FLOOR));
        a=xr; A=XR;
      }
      rim(a,r,A,R);
    }
    return {vertices,indices};
  }

  function geometry(spec) {
    const {vertices,indices}=build(spec);
    const out=new Float32Array(indices.length*3);
    let i=0;
    for(const v of indices) for(let k=0;k<3;k++) out[i++]=vertices[v*3+k];
    return out;
  }

  function stl(spec) {
    const triangles=geometry(spec), count=triangles.length/9;
    const bytes=new Uint8Array(84+50*count), data=new DataView(bytes.buffer);
    bytes.set(new TextEncoder().encode('INDEX 42  /  Custom insert  /  millimetres'));
    data.setUint32(80,count,true);
    for(let i=0,p=84; i<triangles.length; i+=9,p+=50) {
      const t=triangles.subarray(i,i+9);
      const ax=t[3]-t[0], ay=t[4]-t[1], az=t[5]-t[2];
      const bx=t[6]-t[0], by=t[7]-t[1], bz=t[8]-t[2];
      const n=[ay*bz-az*by,az*bx-ax*bz,ax*by-ay*bx], norm=Math.hypot(...n);
      for(let j=0;j<3;j++) data.setFloat32(p+j*4,n[j]/norm,true);
      for(let j=0;j<9;j++) data.setFloat32(p+12+j*4,t[j],true);
    }
    return bytes;
  }

  // Standard 3MF core mesh at the center of a 256 × 256 mm bed. No G-code.
  function threeMF(spec) {
    const {vertices:v,indices:f}=build(spec);
    const xml='<?xml version="1.0" encoding="UTF-8"?>';
    const model=[xml,'<model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02">',
      '<resources><object id="1" type="model" name="INDEX 42 Custom"><mesh><vertices>'];
    for(let i=0;i<v.length;i+=3) model.push('<vertex x="'+v[i]+'" y="'+v[i+1]+'" z="'+v[i+2]+'"/>');
    model.push('</vertices><triangles>');
    for(let i=0;i<f.length;i+=3) model.push('<triangle v1="'+f[i]+'" v2="'+f[i+1]+'" v3="'+f[i+2]+'"/>');
    model.push('</triangles></mesh></object></resources><build><item objectid="1" transform="1 0 0 0 1 0 0 0 1 128 128 0"/></build></model>');
    return globalThis.IXZip({
      '[Content_Types].xml': xml+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>',
      '_rels/.rels': xml+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>',
      '3D/3dmodel.model':model.join('')
    });
  }
  globalThis.IXCustom=Object.freeze({geometry,stl,threeMF});
})();
