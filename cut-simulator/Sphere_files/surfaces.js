// Keep original numeric IDs (including Custom at 7) stable in shared URLs.
const surfaceNames = ["Tetrahedron","Cube","Octahedron","Rhombic dodecahedron",
  "Dodecahedron","Icosahedron","Rhombic triacontahedron","Custom"];
const families = [
  ["Platonic",[0,1,2,4,5]], ["Archimedean",[]], ["Catalan",[]], ["Custom",[7]]
];
const facePlanes = new Map();
const unit = p => p.map(x=>x/Math.hypot(...p));
const scaled = (p,k) => p.map(x=>x*k);
const key3 = p => p.map(x=>Math.round(x*1e8)).join(",");

// Wythoff construction. A, B, C point towards a face, edge and vertex.
// Active mirrors have equal seed distances, giving equal edge lengths.
function uniformVertices(order,mask) {
  const g=(Math.sqrt(5)-1)/2;
  const poles=[order===3?[-1,1,1]:order===4?[0,1,0]:[0,1,g],
    order===3?[0,1,0]:order===4?[1,1,0]:[1,1+g,g],[1,1,1]];
  const mirrors=poles.map((p,i)=>unit(cross(poles[(i+1)%3],poles[(i+2)%3])));
  const snub=mask==="snub";
  let distances=[1,2,4].map(bit=>mask&bit?1:0);
  if(snub) {
    // Equalize the three distances between reflected copies of the seed.
    let x=2;
    for(let i=0;i<30;i++) x=Math.sqrt(1+2*Math.cos(Math.PI/order)*Math.sqrt(1+x));
    distances=[x,1,Math.sqrt(1+x)];
  }
  const seed=unit([0,1,2].map(k=>poles.reduce((s,p,i)=>
    s+p[k]*distances[i]/dotProd(p,mirrors[i]),0)));
  const vertices=[seed], seen=new Set([key3(seed)]);
  const reflect=(p,m)=>minus(p,scaled(m,2*dotProd(p,m)));
  for(const p of vertices) for(const m of mirrors) {
    let q=reflect(p,m);
    if(snub) q=reflect(q,mirrors[0]); // rotations only
    const k=key3(q);
    if(!seen.has(k)) { seen.add(k); vertices.push(q); }
  }
  return vertices;
}

// A supporting plane through two incident edges defines a face.
// Store n / distance so the plane equation is always p dot x = 1.
function uniformPlanes(vertices) {
  const edge=Math.min(...vertices.slice(1).map(v=>Math.hypot(...minus(v,vertices[0]))));
  const planes=new Map();
  for(const v of vertices) {
    const edges=vertices.map(w=>minus(w,v)).filter(e=>Math.abs(Math.hypot(...e)-edge)<1e-7);
    edges.forEach((a,i)=>{
      for(const b of edges.slice(i+1)) {
        const n=cross(a,b), h=dotProd(n,v);
        if(Math.abs(h)<1e-8) continue;
        const p=scaled(n,1/h);
        if(vertices.every(w=>dotProd(p,w)<1+1e-7)) planes.set(key3(p),p);
      }
    });
  }
  return [...planes.values()];
}

function installSolids(axes) {
  function add(name,planes,group) {
    let id=surfaceNames.indexOf(name);
    if(id<0) {
      id=surfaceNames.push(name)-1;
      axes[id]=planes.map(unit);
      facePlanes.set(id,planes);
    }
    families[group][1].push(id);
  }
  function pair(order,mask,name,dual) {
    const points=uniformVertices(order,mask);
    add(name,uniformPlanes(points),1);
    add(dual,points,2);
  }
  pair(3,6,"Truncated tetrahedron","Triakis tetrahedron");
  pair(4,2,"Cuboctahedron","Rhombic dodecahedron");
  pair(4,6,"Truncated cube","Triakis octahedron");
  pair(4,3,"Truncated octahedron","Tetrakis hexahedron");
  pair(4,5,"Rhombicuboctahedron","Deltoidal icositetrahedron");
  pair(4,7,"Truncated cuboctahedron","Disdyakis dodecahedron");
  pair(4,"snub","Snub cube","Pentagonal icositetrahedron");
  pair(5,2,"Icosidodecahedron","Rhombic triacontahedron");
  pair(5,6,"Truncated dodecahedron","Triakis icosahedron");
  pair(5,3,"Truncated icosahedron","Pentakis dodecahedron");
  pair(5,5,"Rhombicosidodecahedron","Deltoidal hexecontahedron");
  pair(5,7,"Truncated icosidodecahedron","Disdyakis triacontahedron");
  pair(5,"snub","Snub dodecahedron","Pentagonal hexecontahedron");
  axes.forEach((normals,id)=>{
    if(isCustomSymIndex(id)) {
      buttonImages.push(createStarIcon(false),createStarIcon(true));
      return;
    }
    const solid=buildSolid(facePlanes.get(id) || normals.map(unit));
    solids.set(id,solid);
    for(const active of [false,true]) buttonImages.push(createImageUrl(solidIcon(solid,active)));
  });
}

function solidIcon({faces,outer},active) {
  const z=unit([.42,.32,1]), x=unit(cross([0,1,0],z)), y=cross(z,x);
  const project=p=>[x,y].map(v=>(32+30*dotProd(p,v)/outer).toFixed(2)).join(",");
  let svg='<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" fill="black"/>';
  for(const {n,poly} of faces) {
    const light=dotProd(n,z);
    if(light<=0) continue;
    const l=Math.round(26+59*light);
    svg+='<polygon points="'+poly.map(project).join(" ")+'" stroke="#151515" stroke-width=".9" fill="hsl('+(active?'45,100%,':'0,0%,')+l+'%)"/>';
  }
  return "data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg+"</svg>");
}
let solidView = false;
const solids = new Map();
const cross = (a,b) => { const v=[]; vecProd(v,a,b); return v; };
const minus = (a,b) => a.map((x,i)=>x-b[i]);

function tangentBasis(n) {
  const u = cross(n, Math.abs(n[2]) < .9 ? [0,0,1] : [1,0,0]);
  normalize(u);
  return [u,cross(n,u)];
}

// Clip a convex polygon to n·x >= 0. Also used for marker footprints.
function clipPlane(poly,n) {
  const out=[];
  let a=poly[poly.length-1], da=dotProd(a,n);
  for (const b of poly) {
    const db=dotProd(b,n);
    if ((da>=0)!==(db>=0)) out.push(a.map((x,i)=>x+(b[i]-x)*da/(da-db)));
    if (db>=0) out.push(b);
    a=b; da=db;
  }
  return out;
}

function buildSolid(normals) {
  // On face n·x=1, all other face constraints m·x<=1 become (n-m)·x>=0.
  let outer=0;
  const faces=normals.map(n=>{
    const normal=unit(n), center=scaled(n,1/dotProd(n,n));
    const [u,v]=tangentBasis(normal);
    let poly=[[5,5],[-5,5],[-5,-5],[5,-5]].map(([s,t])=>center.map((x,i)=>x+s*u[i]+t*v[i]));
    for (const m of normals) if (m!==n) poly=clipPlane(poly,minus(n,m));
    poly=poly.filter((p,i)=>Math.hypot(...minus(p,poly[(i+1)%poly.length]))>1e-6);
    for (const p of poly) outer=Math.max(outer,Math.hypot(...p));
    return {n:normal,plane:n,poly};
  });
  return {faces,outer};
}

function currentSolid() {
  const key=sym[0];
  if (!solids.has(key)) solids.set(key,buildSolid(vec[key]));
  return solids.get(key);
}

function screenPoint(p,scale) {
  return [sphereOffsetX+dotProd(p,eye[0])*scale,sphereOffsetY+dotProd(p,eye[1])*scale];
}

function polygonPath(poly,scale) {
  context.beginPath();
  for (const p of poly) context.lineTo(...screenPoint(p,scale));
  context.closePath();
}

function paintSolid() {
  const {faces,outer}=currentSolid();
  const scale=radius/outer;
  context.save();
  context.lineJoin="round";
  context.lineWidth=Math.max(1,DPR*.8);
  context.strokeStyle="#515151";
  for (const face of faces) {
    face.light=dotProd(face.n,eye[2]);
    if (face.light<=0) continue;
    const g=Math.round(100+149*face.light);
    context.fillStyle=noball?"#fafafa":getColour(g,g,g);
    polygonPath(face.poly,scale);
    context.fill();
    context.stroke();
  }
  context.restore();
}

function solidMarker(axis,diam,rgb) {
  const {faces,outer}=currentSolid();
  const [u,v]=tangentBasis(axis);
  const s=Math.min(.95,diam/(2*radius)), c=Math.sqrt(1-s*s);
  context.fillStyle="rgb("+rgb.join(",")+")";
  // Tangent planes bound the same angular cap on every visible face.
  let patches=faces.filter(f=>f.light>0).map(f=>f.poly);
  for(let i=0;i<64 && patches.length;i++) {
    const t=i*Math.PI/32;
    const plane=axis.map((x,k)=>s*x-c*(Math.cos(t)*u[k]+Math.sin(t)*v[k]));
    patches=patches.map(p=>clipPlane(p,plane)).filter(p=>p.length>=3);
  }
  for(const p of patches) {
    polygonPath(p,radius/outer);
    context.fill();
  }
}

function solidCut(axis,d,row,path) {
  const {faces,outer}=currentSolid();
  const [u,v]=tangentBasis(axis);
  const s=Math.sqrt(1-d*d), scale=radius/outer;
  const colors=row<0?null:getRowStrokePalette(row);
  // Each unit generator q satisfies axis·q=d. Its first hit is
  // q / max(n·q). Split segments at face boundaries before projection.
  function hit(q) {
    let face, depth=-Infinity;
    for (const f of faces) {
      const h=dotProd(q,f.plane);
      if(h>depth) { face=f; depth=h; }
    }
    return face;
  }
  let drawing=null;
  function flush() {
    if(drawing) context.stroke();
    drawing=null;
  }
  function segment(a,b,f,g,level) {
    if(f!==g && level<14) {
      const mid=a.map((x,i)=>(x+b[i])/2), h=hit(mid);
      segment(a,mid,f,h,level+1);
      segment(mid,b,h,g,level+1);
      return;
    }
    if(f.light<=0) { flush(); return; }
    if(drawing!==f) {
      flush();
      drawing=f;
      context.strokeStyle=colors?colors[Math.min(19,Math.floor(f.light*19))]:"#555";
      context.beginPath();
      const start=screenPoint(a,scale/dotProd(a,f.plane));
      path.moveTo(...start);
      context.moveTo(...start);
    }
    const end=screenPoint(b,scale/dotProd(b,f.plane));
    path.lineTo(...end);
    context.lineTo(...end);
  }
  context.lineWidth=getScaledCutLineWidth();
  context.lineCap=context.lineJoin="round";
  let prev,face;
  const count=Math.max(96,Math.ceil(2.5*radius*s));
  for(let i=0;i<=count;i++) {
    const t=2*Math.PI*i/count;
    const q=axis.map((x,k)=>d*x+s*(u[k]*Math.cos(t)+v[k]*Math.sin(t)));
    const next=hit(q);
    if(i) segment(prev,q,face,next,0);
    prev=q; face=next;
  }
  flush();
}

let axisButtons=[], surfaceSwitch, axisPopup;
function dismissAxes(restore=false) {
  if(!axisPopup) return;
  const owner=axisPopup.ownerButton;
  axisPopup.remove();
  axisPopup=null;
  owner.setAttribute("aria-expanded","false");
  if(restore) owner.focus({preventScroll:true});
}
document.addEventListener("pointerdown",e=>{
  if(axisPopup && !axisPopup.contains(e.target) && !axisPopup.ownerButton.contains(e.target)) dismissAxes();
},true);
document.addEventListener("focusin",e=>{
  if(axisPopup && !axisPopup.contains(e.target) && e.target!==axisPopup.ownerButton) dismissAxes();
});
window.addEventListener("resize",()=>dismissAxes());
window.addEventListener("scroll",e=>{ if(e.target!==axisPopup) dismissAxes(); },true);

function chooseAxes(row,button) {
  if(axisPopup) return dismissAxes();
  button.setAttribute("aria-expanded","true");
  const menu=axisPopup=document.createElement("div");
  menu.ownerButton=button;
  menu.className="axisMenu";
  menu.setAttribute("role","group");
  menu.setAttribute("aria-label","Axis system for cut "+(row+1));
  const items=[], rows=[];
  const caption=document.createElement("div");
  caption.className="axisCaption";
  caption.textContent=surfaceNames[sym[row]];
  const columns=5;
  for(const [family,ids] of families) {
    const heading=document.createElement("div");
    heading.className="axisHeading";
    heading.textContent=family;
    menu.append(heading);
    ids.forEach((i,k)=>{
      const name=surfaceNames[i];
      const item=document.createElement("button");
      item.type="button";
      item.title=name;
      item.setAttribute("aria-label",name);
      item.setAttribute("aria-pressed",i===sym[row]);
      item.append(buttonImages[getIconIndex(i,true)].cloneNode());
      item.onfocus=item.onpointerenter=()=>caption.textContent=name;
      item.onclick=()=>{
        dismissAxes(true);
        sym[row]=i;
        if(isCustomSymIndex(sym[0])) solidView=false;
        updateCustomCutsPanel();
        controlChange=true;
        paintAll();
        updateUrl();
      };
      if(k%columns===0) rows.push([]);
      rows.at(-1).push(item);
      items.push(item);
      menu.append(item);
    });
  }
  menu.append(caption);
  menu.onkeydown=e=>{
    if(e.key==="Escape") return dismissAxes(true);
    const current=document.activeElement;
    const r=rows.findIndex(list=>list.includes(current));
    if(r<0) return;
    let next;
    if(e.key==="ArrowLeft" || e.key==="ArrowRight") {
      next=items[(items.indexOf(current)+(e.key==="ArrowRight"?1:-1)+items.length)%items.length];
    } else if(e.key==="ArrowUp" || e.key==="ArrowDown") {
      const target=rows[(r+(e.key==="ArrowDown"?1:-1)+rows.length)%rows.length];
      next=target[Math.min(rows[r].indexOf(current),target.length-1)];
    } else return;
    e.preventDefault();
    next.focus({preventScroll:true});
  };
  menu.addEventListener("focusin",e=>{
    const t=e.target.offsetTop;
    if(t<menu.scrollTop) menu.scrollTop=t;
    else if(t+e.target.offsetHeight>menu.scrollTop+menu.clientHeight-caption.offsetHeight)
      menu.scrollTop=t+e.target.offsetHeight-menu.clientHeight+caption.offsetHeight;
  });
  document.body.append(menu);
  const b=button.getBoundingClientRect();
  menu.style.left=Math.max(4,Math.min(innerWidth-4,b.right)-menu.offsetWidth)+"px";
  const top=b.bottom+menu.offsetHeight+8<innerHeight?b.bottom+4:b.top-menu.offsetHeight-4;
  menu.style.top=Math.max(4,top)+"px";
  menu.querySelector('[aria-pressed="true"]').focus({preventScroll:true});
}

function buildSurfaceControls() {
  dismissAxes();
  viewerOverlay.querySelectorAll(".axisButton,.surfaceSwitch").forEach(el=>el.remove());
  surfaceSwitch=document.createElement("div");
  surfaceSwitch.className="surfaceSwitch";
  for(const label of ["Sphere","Polyhedron"]) {
    const button=document.createElement("button");
    button.type="button";
    button.textContent=label;
    button.onclick=()=>{
      solidView=label==="Polyhedron";
      controlChange=true;
      paintAll();
      updateUrl();
    };
    surfaceSwitch.append(button);
  }
  viewerOverlay.append(surfaceSwitch);
  axisButtons=sym.map((_,r)=>{
    const button=document.createElement("button");
    button.className="axisButton";
    button.type="button";
    button.setAttribute("aria-expanded","false");
    button.append(document.createElement("img"));
    button.onclick=()=>chooseAxes(r,button);
    viewerOverlay.append(button);
    return button;
  });
}

function syncSurfaceControls(sx,sy) {
  if(!surfaceSwitch) return;
  surfaceSwitch.hidden=isCustomSymIndex(sym[0]);
  surfaceSwitch.lastChild.title="Use the first row’s solid ("+surfaceNames[sym[0]]+")";
  surfaceSwitch.firstChild.setAttribute("aria-pressed",!solidView);
  surfaceSwitch.lastChild.setAttribute("aria-pressed",solidView);
  axisButtons.forEach((b,r)=>{
    const size=Math.max(24,ICON_SIZE/sx);
    b.style.width=size+"px";
    b.style.height=size+"px";
    b.style.right=Math.max(4,RIGHT_PAD/sx)+"px";
    b.style.top=(sphereSize+r*colheight+ROW_BAR_Y+barheight/2)/sy-size/2+"px";
    b.title="Cut "+(r+1)+" axis system · "+surfaceNames[sym[r]];
    b.setAttribute("aria-label",b.title);
    const src=buttonImages[getIconIndex(sym[r],isRowActive(r))].src;
    if(b.firstChild.src!==src) b.firstChild.src=src;
  });
}
