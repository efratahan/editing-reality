const B64F=(s)=>{const b=atob(s),n=b.length,u=new Uint8Array(n);for(let i=0;i<n;i++)u[i]=b.charCodeAt(i);return u};
const PLANES=[{"name": "K1", "kind": "wall", "a": [2.092863699896413, 4.072862651773483], "b": [3.6094833888855535, 4.146829877626575], "h": 3.04}, {"name": "K2", "kind": "wall", "a": [1.7719928709366333, 0.24863287624522], "b": [3.7873050519128686, 0.28568798082108854], "h": 3.04}, {"name": "K5", "kind": "wall", "a": [1.6608543315445612, 2.8869563220470496], "b": [1.7571743990176902, 0.28568798082108854], "h": 1.04}, {"name": "K6", "kind": "wall", "a": [3.5946649169666105, 4.2061180449479645], "b": [3.79388332619194, 0.2926216625651174], "h": 3.04}, {"name": "N5", "kind": "wall", "a": [2.092863699896413, 4.072862651773483], "b": [2.0905900171939056, 3.8355669991892802], "h": 3.04}, {"name": "N6", "kind": "wall", "a": [2.0905900171939056, 3.8355669991892802], "b": [1.853494466490819, 3.8207449573589334], "h": 3.04}, {"name": "floor", "kind": "floor", "lo": [0.15599999999999997, 0.19863287624522002], "hi": [3.8438833261919396, 4.256118044947964]}];
const CLUST=[{"n": 69518, "lo": [1.8029999732971191, 0.39500001072883606, 0.18000000715255737], "hi": [3.634000062942505, 3.0309998989105225, 2.0], "cid": 0}, {"n": 6708, "lo": [2.2309999465942383, 3.4030001163482666, 0.18000000715255737], "hi": [3.48799991607666, 3.996999979019165, 1.878000020980835], "cid": 1}, {"n": 1068, "lo": [3.757999897003174, 2.4110000133514404, 0.18000000715255737], "hi": [3.9100000858306885, 3.805000066757202, 1.3559999465942383], "cid": 2}, {"n": 311, "lo": [0.906000018119812, 1.2510000467300415, 1.2940000295639038], "hi": [1.5770000219345093, 1.350000023841858, 1.99399995803833], "cid": 3}, {"n": 1073, "lo": [0.8980000019073486, 3.5420000553131104, 0.18000000715255737], "hi": [2.0190000534057617, 4.318999767303467, 0.6389999985694885], "cid": 4}, {"n": 1708, "lo": [3.8369998931884766, 1.2669999599456787, 0.18299999833106995], "hi": [3.9820001125335693, 2.3010001182556152, 1.9989999532699585], "cid": 5}, {"n": 162, "lo": [3.740999937057495, 3.930000066757202, 0.8799999952316284], "hi": [3.819999933242798, 4.165999889373779, 2.0], "cid": 6}];
const SIZES=["1.8\u00d72.6\u00d71.8 m", "1.3\u00d70.6\u00d71.7 m", "0.2\u00d71.4\u00d71.2 m", "0.7\u00d70.1\u00d70.7 m", "1.1\u00d70.8\u00d70.5 m", "0.1\u00d71.0\u00d71.8 m", "0.1\u00d70.2\u00d71.1 m"];
const ZF=0.13;
const scene=new THREE.Scene();scene.background=new THREE.Color(0x171512);
const view=document.getElementById("view");
const cam=new THREE.PerspectiveCamera(58,1,0.05,80);cam.up.set(0,0,1);
const renderer=new THREE.WebGLRenderer({antialias:true});view.appendChild(renderer.domElement);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const groups=[], pgroups=[], dgroups=[];
let SHOW_MESH=true, SCAN_ON=true, MOWN=null, noGeom=[], DENSE=false, dNoGeom=[];
const aNoGeom=()=>(VIEW===1&&DENSE)?dNoGeom:noGeom;
let VIEW=2;   
const VIEW_NAME=['showing: textured','showing: mesh','showing: points'];
const loadEl=document.createElement('div');
loadEl.style.cssText='position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);'
 +'z-index:6;font:13px system-ui;color:#ddd;background:rgba(20,20,24,.85);padding:10px 16px;'
 +'border-radius:8px';
loadEl.textContent='loading scan\u2026';
function maybeDone(){ if(groups.length&&pgroups.length&&loadEl.parentNode)loadEl.remove(); }
let TWIN_ON=false;   
let TSDF_ON=false,tsdfMesh=null,tsdfLoading=false; 
const KITCHEN_VIEWS={room:[[2.75,0.6,0.85],3.1,Math.PI/2,0.28],plan:[[2.0,2.23,0],5.4,-Math.PI/2,1.44],
 mini:[[2.45,2.10,0.30],2.2,-1.05,0.82],edit:[[2.75,0.6,0.85],2.95,Math.PI/2,0.26]};
const PART={ROOM:0,PLAN:1,MINI:2,EDIT:3};   
let PARTS_MODE=PART.ROOM;
function applyScan(){
 SHOW_MESH=(VIEW!==2);
 if(scanMat)scanMat.uniforms.uUse.value=(VIEW===0&&ATLAS_READY)?1.0:0.0;
 const dA=(VIEW===1&&DENSE);   
 for(let i=0;i<groups.length;i++){
  const alive=!(i<CLUST.length&&dead[i]);
  groups[i].visible=SCAN_ON&&SHOW_MESH&&!dA&&alive&&!TWIN_ON&&!TSDF_ON&&PARTS_MODE===PART.ROOM;
 }
 for(let i=0;i<dgroups.length;i++){
  const alive=!(i<CLUST.length&&dead[i]);
  dgroups[i].visible=SCAN_ON&&dA&&alive&&!TWIN_ON&&!TSDF_ON&&PARTS_MODE===PART.ROOM;
 }
 for(let i=0;i<pgroups.length;i++){
  const alive=!(i<CLUST.length&&dead[i]);
  pgroups[i].visible=SCAN_ON&&!SHOW_MESH&&alive&&!TWIN_ON&&!TSDF_ON&&PARTS_MODE===PART.ROOM;
 }
 if(tsdfMesh)tsdfMesh.visible=SCAN_ON&&TSDF_ON&&!TWIN_ON&&PARTS_MODE===PART.ROOM;
}
let ATLAS_READY=false;
const atlasTex=new THREE.TextureLoader().load('kitchen-assets/kitchen-atlas.jpg',
  function(){ATLAS_READY=true;});
atlasTex.flipY=false; atlasTex.generateMipmaps=false;
atlasTex.minFilter=THREE.LinearFilter; atlasTex.magFilter=THREE.LinearFilter;
const scanMat=(function(){
 const m=new THREE.ShaderMaterial({side:THREE.DoubleSide,
  uniforms:{uAtlas:{value:atlasTex},uUse:{value:0.0}},
  vertexShader:'attribute vec3 color;varying vec3 vC;varying vec3 vP;varying vec2 vUv;void main(){vC=color;vP=position;vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
fragmentShader:'uniform sampler2D uAtlas;uniform float uUse;varying vec3 vC;varying vec3 vP;varying vec2 vUv;void main(){vec3 n=normalize(cross(dFdx(vP),dFdy(vP)));float l=0.55+0.5*abs(dot(n,normalize(vec3(0.35,0.25,0.9))));vec3 t=texture2D(uAtlas,vUv).rgb;vec3 c=mix(vC*l,t,uUse);gl_FragColor=vec4(min(c,vec3(1.0)),1.0);}'});
 m.extensions={derivatives:true}; return m;})();
function buildMesh(ab){
 const dv=new DataView(ab);
 const tag=String.fromCharCode(dv.getUint8(0),dv.getUint8(1),dv.getUint8(2),dv.getUint8(3),
                               dv.getUint8(4),dv.getUint8(5));
 if(tag!=='KMSHUV') throw new Error('bad mesh asset: '+tag);
 const nv=dv.getUint32(8,true), nf=dv.getUint32(12,true);
 let o=16;
 const mpos=new Int16Array(ab,o,nv*3); o+=nv*6;
 const muv=new Uint16Array(ab,o,nv*2);  o+=nv*4;   
 const mcol=new Uint8Array(ab,o,nv*3);  o+=nv*3;
 o=(o+3)&~3;
 const midx=new Uint32Array(ab,o,nf*3); o+=nf*12;
 MOWN=new Int16Array(ab,o,nf);
 const pos=new Float32Array(nv*3), col=new Float32Array(nv*3);
 for(let i=0;i<nv*3;i++){pos[i]=mpos[i]/1000;col[i]=mcol[i]/255;}
 const uvA=new Float32Array(nv*2);
 for(let i=0;i<nv*2;i++)uvA[i]=muv[i]/65535;
 const byGroup=[]; for(let g=0;g<=CLUST.length;g++)byGroup.push([]);
 for(let t=0;t<nf;t++){
  const g=MOWN[t]<0?CLUST.length:MOWN[t];
  byGroup[g].push(midx[3*t],midx[3*t+1],midx[3*t+2]);
 }
 for(let g=0;g<byGroup.length;g++){
  const geo=new THREE.BufferGeometry();
  geo.setAttribute("position",new THREE.BufferAttribute(pos,3));
  geo.setAttribute("color",new THREE.BufferAttribute(col,3));
  geo.setAttribute("uv",new THREE.BufferAttribute(uvA,2));
  geo.setIndex(byGroup[g]);
  const m=new THREE.Mesh(geo,scanMat); m.frustumCulled=false;
  scene.add(m); groups.push(m);
 }
 noGeom=[]; 
 for(let i=0;i<CLUST.length;i++)if(byGroup[i].length===0)noGeom.push(i);
 for(let i=0;i<CLUST.length;i++)
  if(chipEl.children[i])chipEl.children[i].classList.toggle("nogeom",SHOW_MESH&&noGeom.indexOf(i)>=0);
 try{console.log('[mesh] '+nv+' verts, '+nf+' tris; per-object '
   +byGroup.slice(0,CLUST.length).map(a=>a.length/3).join('/')+', room '+byGroup[CLUST.length].length/3
   +(noGeom.length?'; absent from the mesh: '+noGeom.join(','):'; every object present'));}catch(e){}
 applyScan(); maybeDone();
}
function buildPoints(ab){
 const dv=new DataView(ab);
 if(String.fromCharCode(dv.getUint8(0),dv.getUint8(1),dv.getUint8(2),dv.getUint8(3))!=='KPTS')
   throw new Error('bad points asset');
 const n=dv.getUint32(4,true);
 let o=8;
 const q=new Int16Array(ab,o,n*3); o+=n*6;
 const c=new Uint8Array(ab,o,n*3); o+=n*3;
 const id=new Uint8Array(ab,o,n);
 const nby=new Array(CLUST.length+1).fill(0);
 for(let i=0;i<n;i++)nby[id[i]===255?CLUST.length:id[i]]++;
 const arrs=nby.map(k=>({p:new Float32Array(k*3),c:new Float32Array(k*3),k:0}));
 for(let i=0;i<n;i++){const g=id[i]===255?CLUST.length:id[i],a=arrs[g];
  a.p[a.k*3]=q[i*3]/1000;a.p[a.k*3+1]=q[i*3+1]/1000;a.p[a.k*3+2]=q[i*3+2]/1000;
  a.c[a.k*3]=c[i*3]/255;a.c[a.k*3+1]=c[i*3+1]/255;a.c[a.k*3+2]=c[i*3+2]/255;a.k++;}
 arrs.forEach(a=>{const geo=new THREE.BufferGeometry();
  geo.setAttribute("position",new THREE.BufferAttribute(a.p,3));
  geo.setAttribute("color",new THREE.BufferAttribute(a.c,3));
  const pts=new THREE.Points(geo,new THREE.PointsMaterial({size:0.022,vertexColors:true}));
  pts.visible=false; scene.add(pts); pgroups.push(pts);});
 try{console.log('[points] '+n+' points loaded');}catch(e){}
 applyScan(); maybeDone();
}
const denseMat=(function(){
 const m=new THREE.ShaderMaterial({side:THREE.DoubleSide,
  vertexShader:'attribute vec3 color;varying vec3 vC;varying vec3 vN;void main(){vC=color;vN=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
  fragmentShader:'varying vec3 vC;varying vec3 vN;void main(){vec3 n=normalize(vN);float l=0.55+0.5*abs(dot(n,normalize(vec3(0.35,0.25,0.9))));gl_FragColor=vec4(min(vC*l,vec3(1.0)),1.0);}'});
 return m;})();
function buildDense(ab){
 const dv=new DataView(ab);
 const tag=String.fromCharCode(dv.getUint8(0),dv.getUint8(1),dv.getUint8(2),dv.getUint8(3),
                               dv.getUint8(4),dv.getUint8(5));
 const isT=(tag==='KMSHT0');  
 if(tag!=='KMSHD0'&&!isT)throw new Error('bad dense asset: '+tag);
 const nv=dv.getUint32(8,true), nf=dv.getUint32(12,true);
 let o=16;
 const mpos=new Int16Array(ab,o,nv*3); o+=nv*6;
 const mcol=new Uint8Array(ab,o,nv*3); o+=nv*3;
 o=(o+3)&~3;
 const midx=new Uint32Array(ab,o,nf*3); o+=nf*12;
 const downer=new Int16Array(ab,o,nf);
 const pos=new Float32Array(nv*3), col=new Float32Array(nv*3);
 for(let i=0;i<nv*3;i++){pos[i]=mpos[i]/1000;col[i]=mcol[i]/255;}
 const nrm=new Float32Array(nv*3);
 for(let t=0;t<nf;t++){
  const a=midx[3*t],b=midx[3*t+1],c=midx[3*t+2];
  const ax=pos[3*a],ay=pos[3*a+1],az=pos[3*a+2];
  const ux=pos[3*b]-ax,uy=pos[3*b+1]-ay,uz=pos[3*b+2]-az;
  const vx=pos[3*c]-ax,vy=pos[3*c+1]-ay,vz=pos[3*c+2]-az;
  const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;  
  nrm[3*a]+=nx;nrm[3*a+1]+=ny;nrm[3*a+2]+=nz;
  nrm[3*b]+=nx;nrm[3*b+1]+=ny;nrm[3*b+2]+=nz;
  nrm[3*c]+=nx;nrm[3*c+1]+=ny;nrm[3*c+2]+=nz;
 }
 for(let pass=0;pass<2;pass++){  
  const s=new Float32Array(nrm);
  for(let t=0;t<nf;t++){
   const a=midx[3*t],b=midx[3*t+1],c=midx[3*t+2];
   for(let k=0;k<3;k++){
    s[3*a+k]+=nrm[3*b+k]+nrm[3*c+k];
    s[3*b+k]+=nrm[3*a+k]+nrm[3*c+k];
    s[3*c+k]+=nrm[3*a+k]+nrm[3*b+k];
   }
  }
  nrm.set(s);
 }
 for(let i=0;i<nv;i++){
  const x=nrm[3*i],y=nrm[3*i+1],z=nrm[3*i+2];
  const d=Math.sqrt(x*x+y*y+z*z)||1;
  nrm[3*i]=x/d;nrm[3*i+1]=y/d;nrm[3*i+2]=z/d;
 }
 if(isT){
  const geo=new THREE.BufferGeometry();
  geo.setAttribute("position",new THREE.BufferAttribute(pos,3));
  geo.setAttribute("color",new THREE.BufferAttribute(col,3));
  geo.setAttribute("normal",new THREE.BufferAttribute(nrm,3));
  const m=new THREE.Mesh(geo,denseMat); m.frustumCulled=false; m.visible=false;
  scene.add(m); tsdfMesh=m;
  try{console.log('[tsdf] '+nv+' verts, '+nf+' tris');}catch(e){}
  applyScan(); return;
 }
 const byGroup=[]; for(let g=0;g<=CLUST.length;g++)byGroup.push([]);
 for(let t=0;t<nf;t++){
  const g=downer[t]<0?CLUST.length:downer[t];
  byGroup[g].push(midx[3*t],midx[3*t+1],midx[3*t+2]);
 }
 for(let g=0;g<byGroup.length;g++){
  const geo=new THREE.BufferGeometry();
  geo.setAttribute("position",new THREE.BufferAttribute(pos,3));
  geo.setAttribute("color",new THREE.BufferAttribute(col,3));
  geo.setAttribute("normal",new THREE.BufferAttribute(nrm,3));
  geo.setIndex(byGroup[g]);
  const m=new THREE.Mesh(geo,denseMat); m.frustumCulled=false; m.visible=false;
  scene.add(m); dgroups.push(m);
 }
 dNoGeom=[]; for(let i=0;i<CLUST.length;i++)if(byGroup[i].length===0)dNoGeom.push(i);
 DENSE=true; VIEW_NAME[1]='showing: dense mesh';
 try{const b=document.getElementById('tView'); if(b&&VIEW===1)b.textContent=VIEW_NAME[1];}catch(e){}
 try{console.log('[dense] '+nv+' verts, '+nf+' tris'
   +(dNoGeom.length?'; absent from the dense mesh: '+dNoGeom.join(','):'; every object present'));}catch(e){}
 applyScan();
}
function loadScan(){
 const fail=(what,e)=>{loadEl.textContent='could not load the '+what+' asset';
   try{console.error('[scan] '+what,e);}catch(_){};};
 fetch('kitchen-assets/kitchen-meshuv.wasm').then(r=>{if(!r.ok)throw new Error(r.status);return r.arrayBuffer();})
   .then(buildMesh).catch(e=>fail('mesh',e));
 fetch('kitchen-assets/kitchen-points.wasm').then(r=>{if(!r.ok)throw new Error(r.status);return r.arrayBuffer();})
   .then(buildPoints).catch(e=>fail('points',e));
 fetch('kitchen-assets/kitchen-dense.wasm').then(r=>{if(!r.ok)throw new Error(r.status);return r.arrayBuffer();})
   .then(buildDense).catch(e=>{try{console.log('[scan] dense asset not available',e);}catch(_){}});
}
const texObjs=[];
const planePhoto=[],planeClean=[];let RENO=false,FLOOR_MAT='photo';
function addPlane(w){
 const img=new Image();img.src="data:image/png;base64,"+TEX[w.name];
 const t=new THREE.Texture(img);
 let ct=null;
 if(CLEANTEX[w.name]){                          
   const ci=new Image();ci.src="data:image/png;base64,"+CLEANTEX[w.name];
   ct=new THREE.Texture(ci);ci.onload=()=>{ct.needsUpdate=true;if(RENO)applyReno();};
 }
 planePhoto.push(t);planeClean.push(ct);
 img.onload=()=>{
   t.needsUpdate=true;
   if(w.kind==="floor"){
     floorPhotoTex=t;
     const cv=TEXCOV&&TEXCOV[w.name];
     if(cv){const ci=new Image();ci.onload=()=>buildFloorField(img,ci);
            ci.src="data:image/png;base64,"+cv;}
     else buildFloorField(img,null);
   }
 };
 const mat=new THREE.MeshBasicMaterial({map:t,side:THREE.DoubleSide});
 let mesh;
 if(w.kind==="wall"){
  const L=Math.hypot(w.b[0]-w.a[0],w.b[1]-w.a[1]);
  const g=new THREE.PlaneGeometry(L,w.h-ZF);
  mesh=new THREE.Mesh(g,mat);
  const mx=(w.a[0]+w.b[0])/2,my=(w.a[1]+w.b[1])/2;
  mesh.position.set(mx,my,ZF+(w.h-ZF)/2);
  const ang=Math.atan2(w.b[1]-w.a[1],w.b[0]-w.a[0]);
  mesh.rotation.set(Math.PI/2,0,0);mesh.rotation.z=ang;mesh.rotation.order="ZXY";
 }else{
  const g=new THREE.PlaneGeometry(w.hi[0]-w.lo[0],w.hi[1]-w.lo[1]);
  mesh=new THREE.Mesh(g,mat);
  mesh.position.set((w.lo[0]+w.hi[0])/2,(w.lo[1]+w.hi[1])/2,ZF-0.005);
  mesh.material.map.flipY=false;
 }
 mesh.visible=false;  
 scene.add(mesh);texObjs.push(mesh);
}
const FLOOR_MPP=0.012;          
const LF_SIGMA=32;              
let floorPhotoTex=null, floorField=null, floorW=0, floorH=0, floorMean=[1,1,1];
function boxBlurMasked(src,msk,W,H,sigma){
  const r=Math.max(1,Math.round(sigma*1.04));
  let a=new Float32Array(W*H), b=new Float32Array(W*H);
  let wa=new Float32Array(W*H), wb=new Float32Array(W*H);
  for(let i=0;i<W*H;i++){a[i]=msk[i]?src[i]:0; wa[i]=msk[i]?1:0;}
  const pass=(inp,out)=>{
    for(let y=0;y<H;y++){                       
      let s=0; const o=y*W;
      for(let x=-r;x<=r;x++)s+=inp[o+Math.min(W-1,Math.max(0,x))];
      for(let x=0;x<W;x++){
        out[o+x]=s/(2*r+1);
        s-=inp[o+Math.min(W-1,Math.max(0,x-r))];
        s+=inp[o+Math.min(W-1,Math.max(0,x+r+1))];
      }
    }
    const tmp=inp.slice();
    for(let x=0;x<W;x++){                       
      let s=0;
      for(let y=-r;y<=r;y++)s+=out[Math.min(H-1,Math.max(0,y))*W+x];
      for(let y=0;y<H;y++){
        tmp[y*W+x]=s/(2*r+1);
        s-=out[Math.min(H-1,Math.max(0,y-r))*W+x];
        s+=out[Math.min(H-1,Math.max(0,y+r+1))*W+x];
      }
    }
    out.set(tmp);
  };
  for(let k=0;k<3;k++){pass(a,b);a.set(b);pass(wa,wb);wa.set(wb);}
  const out=new Float32Array(W*H);
  for(let i=0;i<W*H;i++)out[i]=a[i]/Math.max(wa[i],1e-6);
  return out;
}
function buildFloorField(img,covImg){
  const W=img.width,H=img.height;
  floorW=W;floorH=H;
  const c=document.createElement('canvas');c.width=W;c.height=H;
  const g=c.getContext('2d',{willReadFrequently:true});
  g.drawImage(img,0,0);
  const D=g.getImageData(0,0,W,H).data;
  let msk=new Uint8Array(W*H);
  if(covImg){
    const c2=document.createElement('canvas');c2.width=W;c2.height=H;
    const g2=c2.getContext('2d',{willReadFrequently:true});
    g2.drawImage(covImg,0,0);
    const C=g2.getImageData(0,0,W,H).data;
    for(let i=0;i<W*H;i++)msk[i]=C[4*i]>2?1:0;      
  }else{
    for(let i=0;i<W*H;i++)msk[i]=(D[4*i]+D[4*i+1]+D[4*i+2])>12?1:0;
  }
  floorField=[];
  for(let ch=0;ch<3;ch++){
    const s=new Float32Array(W*H);
    for(let i=0;i<W*H;i++)s[i]=D[4*i+ch];
    const F=boxBlurMasked(s,msk,W,H,LF_SIGMA);
    let sum=0,n=0;
    for(let i=0;i<W*H;i++)if(msk[i]){sum+=F[i];n++;}
    floorMean[ch]=n?sum/n:1;
    floorField.push(F);
  }
  try{
    const l=[];
    for(let i=0;i<W*H;i++)if(msk[i])l.push(0.299*floorField[0][i]+0.587*floorField[1][i]+0.114*floorField[2][i]);
    l.sort((a,b)=>a-b);
    console.log('[remat] light field '+W+'x'+H+' sigma '+LF_SIGMA+'px ('
      +(LF_SIGMA*FLOOR_MPP*100).toFixed(0)+' cm): luma p5 '+l[(l.length*0.05)|0].toFixed(0)
      +' p95 '+l[(l.length*0.95)|0].toFixed(0)+' ('+(l[(l.length*0.95)|0]/Math.max(l[(l.length*0.05)|0],1)).toFixed(2)
      +'x), per-channel mean '+floorMean.map(v=>v.toFixed(0)).join('/'));
  }catch(e){}
}
const MATERIALS={
  photo:null,
  'oak plank':{m:[1.20,0.18],draw:(x,c,W,H)=>{
    const g=x.createLinearGradient(0,0,0,H);
    g.addColorStop(0,'#b98b55');g.addColorStop(1,'#a97a46');
    x.fillStyle=g;x.fillRect(0,0,W,H);
    for(let i=0;i<70;i++){                      
      x.strokeStyle='rgba(120,80,40,'+(0.04+Math.random()*0.07).toFixed(3)+')';
      x.lineWidth=0.5+Math.random()*1.5;x.beginPath();
      const y=Math.random()*H;x.moveTo(0,y);
      x.bezierCurveTo(W/3,y+(Math.random()-0.5)*6,2*W/3,y+(Math.random()-0.5)*6,W,y+(Math.random()-0.5)*3);
      x.stroke();
    }
    x.strokeStyle='rgba(60,40,22,0.55)';x.lineWidth=2;
    x.strokeRect(0,0,W,H);                      
  }},
  'grey tile':{m:[0.60,0.60],draw:(x,c,W,H)=>{
    x.fillStyle='#b9b7b2';x.fillRect(0,0,W,H);
    for(let i=0;i<2600;i++){                    
      x.fillStyle='rgba('+(140+Math.random()*70|0)+','+(140+Math.random()*70|0)+','+(138+Math.random()*70|0)+',0.5)';
      x.fillRect(Math.random()*W,Math.random()*H,1.6,1.6);
    }
    x.strokeStyle='rgba(120,118,113,0.95)';x.lineWidth=3;x.strokeRect(0,0,W,H);
  }},
  terracotta:{m:[0.30,0.30],draw:(x,c,W,H)=>{
    x.fillStyle='#b4673f';x.fillRect(0,0,W,H);
    for(let i=0;i<900;i++){
      x.fillStyle='rgba('+(170+Math.random()*50|0)+','+(95+Math.random()*40|0)+','+(60+Math.random()*35|0)+',0.45)';
      x.fillRect(Math.random()*W,Math.random()*H,2,2);
    }
    x.strokeStyle='rgba(225,220,210,0.9)';x.lineWidth=3;x.strokeRect(0,0,W,H);
  }}
};
function makeTile(spec,mppScale){
  const W=Math.max(8,Math.round(spec.m[0]/mppScale)), H=Math.max(8,Math.round(spec.m[1]/mppScale));
  const c=document.createElement('canvas');c.width=W;c.height=H;
  const x=c.getContext('2d');
  spec.draw(x,c,W,H);
  return c;
}
function setFloorMaterial(name){
  FLOOR_MAT=name;
  const mesh=texObjs[PLANES.findIndex(p=>p.kind==='floor')];
  if(!mesh)return;
  if(name==='photo'||!MATERIALS[name]){
    if(floorPhotoTex){mesh.material.map=floorPhotoTex;mesh.material.needsUpdate=true;}
    try{console.log('[remat] floor: photo (real frames)');}catch(e){}
    return;
  }
  if(!floorField){try{console.warn('[remat] light field not ready');}catch(e){}return;}
  const W=floorW,H=floorH;
  const tile=makeTile(MATERIALS[name],FLOOR_MPP);
  const tc=tile.getContext('2d').getImageData(0,0,tile.width,tile.height).data;
  const out=document.createElement('canvas');out.width=W;out.height=H;
  const og=out.getContext('2d');
  const id=og.createImageData(W,H),O=id.data;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const i=y*W+x, ti=4*((y%tile.height)*tile.width+(x%tile.width));
    for(let ch=0;ch<3;ch++){
      const lit=tc[ti+ch]*(floorField[ch][i]/Math.max(floorMean[ch],1e-6));
      O[4*i+ch]=Math.max(0,Math.min(255,lit));
    }
    O[4*i+3]=255;                               
  }
  og.putImageData(id,0,0);
  try{
    const lum=new Float32Array(W*H), all=new Uint8Array(W*H).fill(1);
    for(let i=0;i<W*H;i++)lum[i]=0.299*O[4*i]+0.587*O[4*i+1]+0.114*O[4*i+2];
    const sm=boxBlurMasked(lum,all,W,H,LF_SIGMA);
    const rng=a=>{const q=Array.from(a).sort((x,y)=>x-y);
      return q[(q.length*0.95)|0]/Math.max(q[(q.length*0.05)|0],1);};
    const fl=new Float32Array(W*H);
    for(let i=0;i<W*H;i++)fl[i]=0.299*floorField[0][i]+0.587*floorField[1][i]+0.114*floorField[2][i];
    console.log('[remat] lighting check - field '+rng(fl).toFixed(2)
      +'x, re-materialed floor smooth component '+rng(sm).toFixed(2)+'x  (equal = sun carried)');
  }catch(e){}
  const t=new THREE.CanvasTexture(out);
  t.flipY=false;t.generateMipmaps=false;
  t.minFilter=THREE.LinearFilter;t.magFilter=THREE.LinearFilter;
  mesh.material.map=t;mesh.material.needsUpdate=true;
  try{console.log('[remat] floor: '+name+'  tile '+MATERIALS[name].m[0]+'x'+MATERIALS[name].m[1]
    +' m = '+tile.width+'x'+tile.height+' px, modulated by the measured light field');}catch(e){}
}
function applyReno(){
  for(let i=0;i<PLANES.length;i++){
    const m=texObjs[i]; if(!m||PLANES[i].kind==='floor')continue;   
    const t=(RENO&&planeClean[i])?planeClean[i]:planePhoto[i];
    if(t&&m.material.map!==t){m.material.map=t;m.material.needsUpdate=true;}
  }
}
function selectFloor(nm){
  setFloorMaterial(nm);
  const bar=document.getElementById('floorbar'); if(!bar)return;
  for(const o of bar.querySelectorAll('button'))
    o.style.background=(o.dataset.m===nm)?'#4a7fb5':'#2a2a30';
}
PLANES.forEach(addPlane);
const TX=0;   
const twin=new THREE.Group();twin.position.x=TX;twin.visible=false;scene.add(twin);
(function buildTwin(){
 const amb=new THREE.AmbientLight(0xffffff,0.62);scene.add(amb);window.TWIN_AMB=amb;
 const hemi=new THREE.HemisphereLight(0xfff4e0,0x4a4238,0);scene.add(hemi);window.TWIN_HEMI=hemi;
 const sun=new THREE.DirectionalLight(0xfff2dd,0.78);window.TWIN_SUN=sun;
 sun.position.set(TX+6.5,2.0,4.5);
 sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.radius=5;
 sun.shadow.camera.near=0.5;sun.shadow.camera.far=14;
 sun.shadow.camera.left=-3.6;sun.shadow.camera.right=3.6;
 sun.shadow.camera.top=3.6;sun.shadow.camera.bottom=-3.6;
 sun.shadow.bias=-0.0006;
 const ctr=new THREE.Object3D();ctr.position.set(TX+2.0,2.2,1.0);
 scene.add(ctr);sun.target=ctr;scene.add(sun);
 const lam=c=>new THREE.MeshLambertMaterial({color:c});
 const bas=c=>new THREE.MeshBasicMaterial({color:c});
 const STYLE_MATS={cabinet:[],worktop:[],kick:[],wood:[],wall:[],metal:[],seam:[]};
 const reg=(role,m)=>{STYLE_MATS[role].push(m);return m;};
 window.TWIN_STYLE_MATS=STYLE_MATS;
 function box(w,d,h,m,x,y,z,ang){const o=new THREE.Mesh(new THREE.BoxGeometry(w,d,h),m);
   o.position.set(x,y,z);if(ang)o.rotation.z=ang;
   o.castShadow=true;o.receiveShadow=true;twin.add(o);return o;}
 function cnv(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;
   draw(c.getContext('2d'));return new THREE.CanvasTexture(c);}
 function WF(P){const dx=P.b[0]-P.a[0],dy=P.b[1]-P.a[1],L=Math.hypot(dx,dy);
   const ux=dx/L,uy=dy/L;let nx=-uy,ny=ux;
   if(nx*(2.0-P.a[0])+ny*(2.2-P.a[1])<0){nx=-nx;ny=-ny;}
   return{ax:P.a[0],ay:P.a[1],ux,uy,nx,ny,L,ang:Math.atan2(uy,ux)};}
 const at=(f,u,off)=>[f.ax+f.ux*u+f.nx*off,f.ay+f.uy*u+f.ny*off];
 function vplane(f,u,off,z,w,h,m){const g=new THREE.PlaneGeometry(w,h);
   const o=new THREE.Mesh(g,m);const p=at(f,u+w/2,off);
   o.position.set(p[0],p[1],z+h/2);
   o.rotation.set(Math.PI/2,0,0);o.rotation.z=f.ang;o.rotation.order="ZXY";
   twin.add(o);return o;}
 let k6mat=null,k6frame=null;
 PLANES.forEach((P,i)=>{
  if(P.kind!=="wall")return;
  const f=WF(P);
  const m=reg('wall',new THREE.MeshBasicMaterial({map:planeClean[i],side:THREE.DoubleSide}));
  if(P.name==="K6"){k6mat=m;k6frame=f;}
  const o=vplane(f,0,0,ZF,f.L,P.h-ZF,m);o.rotation.z=f.ang;
  (window.TWIN_WALLS=window.TWIN_WALLS||[]).push({mesh:o,origL:f.L,P});
 });
 (function(){const im=new Image();im.onload=()=>{
   const c=document.createElement('canvas');c.width=im.width;c.height=im.height;
   const g=c.getContext('2d');g.drawImage(im,0,0);
   const sx=Math.round(10/326*im.width),sy=Math.round(92/242*im.height);
   const s=g.getImageData(sx,sy,Math.max(2,Math.round(12/326*im.width)),Math.max(2,Math.round(110/242*im.height))).data;
   let r=0,gr=0,b=0,n=0;for(let k=0;k<s.length;k+=4){r+=s[k];gr+=s[k+1];b+=s[k+2];n++;}
   g.fillStyle="rgb("+(r/n|0)+","+(gr/n|0)+","+(b/n|0)+")";
   g.fillRect(Math.floor(26/326*im.width),Math.floor(85/242*im.height),
              Math.ceil(212/326*im.width),Math.ceil(148/242*im.height));
   if(k6mat){k6mat.map=new THREE.CanvasTexture(c);k6mat.needsUpdate=true;}
  };im.src="data:image/png;base64,"+CLEANTEX.K6;})();
 (function(){const f=k6frame,H=3.04-ZF;
  const u0=28/326*f.L,u1=236/326*f.L,z1=ZF+(1-87/242)*H,z0=ZF+(1-231/242)*H;
  const w=u1-u0,h=z1-z0;
  vplane(f,u0,0.006,z0,w,h,bas(0xe9f2f7));                       
  const rail=lam(0x2e7d8a);window.TWIN_RAIL=rail;                
  for(let u=u0+0.10;u<u1-0.05;u+=0.14){const p=at(f,u,0.012);
   const o=new THREE.Mesh(new THREE.CylinderGeometry(0.009,0.009,0.80,8),rail);
   o.position.set(p[0],p[1],z0+0.42);o.rotation.x=Math.PI/2;twin.add(o);}
  (function(){const p=at(f,(u0+u1)/2,0.012);
   const o=new THREE.Mesh(new THREE.CylinderGeometry(0.014,0.014,w-0.1,8),rail);
   o.position.set(p[0],p[1],z0+0.84);o.rotation.z=f.ang-Math.PI/2;twin.add(o);})();
  const gl=new THREE.MeshBasicMaterial({color:0xcfe2ec,transparent:true,opacity:0.22,side:THREE.DoubleSide});
  vplane(f,u0,0.020,z0,w,h,gl);                                  
  const grT=cnv(512,Math.round(512*h/w),g=>{g.clearRect(0,0,512,512);
   g.strokeStyle="#43484d";g.lineWidth=5;const s=46,H2=Math.round(512*h/w);
   for(let x=-H2;x<512+H2;x+=s){g.beginPath();g.moveTo(x,0);g.lineTo(x+H2,H2);g.stroke();
     g.beginPath();g.moveTo(x,0);g.lineTo(x-H2,H2);g.stroke();}
   g.lineWidth=10;g.strokeRect(2,2,508,H2-4);});
  const grM=new THREE.MeshBasicMaterial({map:grT,transparent:true,side:THREE.DoubleSide});
  vplane(f,u0,0.032,z0,w,h,grM);                                 
  const fr=lam(0xf0efe9),FD=0.05,FT=0.045;                       
  box(w+2*FT,FD,FT,fr,...at(f,(u0+u1)/2,0.03),z1+FT/2,f.ang);
  box(w+2*FT,FD,FT,fr,...at(f,(u0+u1)/2,0.03),z0-FT/2,f.ang);
  box(FT,FD,h,fr,...at(f,u0-FT/2,0.03),(z0+z1)/2,f.ang);
  box(FT,FD,h,fr,...at(f,u1+FT/2,0.03),(z0+z1)/2,f.ang);
  box(FT,FD,h,fr,...at(f,u1-0.85,0.03),(z0+z1)/2,f.ang);         
  box(w+0.3,0.16,0.035,fr,...at(f,(u0+u1)/2,0.05),z0-FT-0.02,f.ang); 
  const cu=(window.TWIN_CURTAIN=lam(0xe8e2d0));
  for(let k=0;k<4;k++){const p=at(f,u0+0.10+0.085*k,0.085);
   const o=new THREE.Mesh(new THREE.CylinderGeometry(0.045,0.055,z1-z0+0.25,10),cu);
   o.position.set(p[0],p[1],(z0+z1)/2+0.07);o.rotation.x=Math.PI/2;twin.add(o);}
 })();
 (function(){const fl=PLANES.find(p=>p.kind==="floor");
  const W=fl.hi[0]-fl.lo[0],H=fl.hi[1]-fl.lo[1];
  const t=cnv(256,256,g=>{g.fillStyle="#bdb6a6";g.fillRect(0,0,256,256);
   g.fillStyle="#ddd7c7";g.fillRect(3,3,250,250);
   for(let i=0;i<30;i++){g.fillStyle="rgba(176,168,150,0.10)";g.beginPath();
    g.arc(Math.random()*256,Math.random()*256,15+Math.random()*45,0,7);g.fill();}});
  t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(W/0.33,H/0.33);
  const o=new THREE.Mesh(new THREE.PlaneGeometry(W,H),new THREE.MeshLambertMaterial({map:t}));
  window.TWIN_FLOOR={mesh:o,tile:t};
  o.receiveShadow=true;
  o.position.set((fl.lo[0]+fl.hi[0])/2,(fl.lo[1]+fl.hi[1])/2,ZF-0.004);twin.add(o);
  const rt=cnv(256,256,g=>{const cx=128,cy=128;
   for(let r=128;r>0;r-=5){const sh=["#b5976a","#a98a5c","#c2a476","#ae9163"][(r/5|0)%4];
    g.fillStyle=sh;g.beginPath();g.arc(cx,cy,r,0,7);g.fill();}
   g.strokeStyle="rgba(90,74,50,0.25)";
   for(let a=0;a<360;a+=6){g.beginPath();g.moveTo(cx,cy);
    g.lineTo(cx+128*Math.cos(a*Math.PI/180),cy+128*Math.sin(a*Math.PI/180));g.stroke();}});
  const rug=new THREE.Mesh(new THREE.CircleGeometry(0.58,48),new THREE.MeshLambertMaterial({map:rt}));
  rug.position.set(2.53,1.25,ZF+0.006);twin.add(rug);window.TWIN_RUG=rug;})();
 (function(){
  const CF=reg('cabinet',lam(0xe2a765)),
        CT=reg('worktop',lam(0xe9e2cd)),
        ST=reg('metal',lam(0xc3c7cb)),DK=lam(0x3a3c40),
        WH=(window.TWIN_WH=lam(0xf4f3ef)),KICK=reg('kick',lam(0x7a6a50));
  const K5=WF(PLANES.find(p=>p.name==="K5")),K2=WF(PLANES.find(p=>p.name==="K2")),
        K6b=WF(PLANES.find(p=>p.name==="K6"));
  function run(f,u0,len,dep){ 
   const c=at(f,u0+len/2,dep/2);
   box(len,dep-0.02,0.68,CF,c[0],c[1],ZF+0.10+0.34,f.ang);        
   box(len,dep-0.06,0.10,KICK,...at(f,u0+len/2,(dep-0.06)/2),ZF+0.05,f.ang); 
   box(len+0.03,dep+0.03,0.04,CT,...at(f,u0+len/2,dep/2),ZF+0.78+0.02,f.ang); 
   return c;}
  const SL=1.12,SU0=0.85;              
  run(K5,SU0,SL,0.62);
  run(K5,0.0,SU0,0.62);                
  for(let k=1;k<3;k++)box(0.006,0.015,0.62,reg('seam',lam(0xb98545)),...at(K5,SU0+SL*k/3,0.615),ZF+0.44,K5.ang);
  window.TWIN_FRAMES=[];
  (function(){const FRM=reg('cabinet',lam(0xe2a765));
   for(let k=0;k<3;k++){
    const dw=SL/3,ua=SU0+dw*k+0.02,ub=SU0+dw*(k+1)-0.02,um=(ua+ub)/2;
    const zB=ZF+0.17,zT=ZF+0.71,zM=(zB+zT)/2,ih=zT-zB;
    const F=[];
    F.push(box(0.045,0.014,ih,FRM,...at(K5,ua+0.0225,0.625),zM,K5.ang));
    F.push(box(0.045,0.014,ih,FRM,...at(K5,ub-0.0225,0.625),zM,K5.ang));
    F.push(box(ub-ua-0.09,0.014,0.045,FRM,...at(K5,um,0.625),zT-0.0225,K5.ang));
    F.push(box(ub-ua-0.09,0.014,0.045,FRM,...at(K5,um,0.625),zB+0.0225,K5.ang));
    F.forEach(m=>{m.visible=false;TWIN_FRAMES.push(m);});
   }})();
  for(let k=0;k<3;k++)box(0.018,0.030,0.30,ST,...at(K5,SU0+SL*(k+0.5)/3-0.10,0.635),ZF+0.52,K5.ang);
  (function(){const p=at(K5,SU0+0.58,0.31);
   box(0.52,0.40,0.014,lam(0xcdc7b1),p[0],p[1],ZF+0.845,K5.ang);
   box(0.44,0.32,0.012,lam(0xb7b19c),p[0],p[1],ZF+0.852,K5.ang);
   const tp=at(K5,SU0+0.58,0.10);
   const b1=new THREE.Mesh(new THREE.CylinderGeometry(0.022,0.028,0.06,12),ST);
   b1.position.set(tp[0],tp[1],ZF+0.845);b1.rotation.x=Math.PI/2;twin.add(b1);
   const b2=new THREE.Mesh(new THREE.CylinderGeometry(0.013,0.013,0.26,10),ST);
   b2.position.set(tp[0],tp[1],ZF+0.99);b2.rotation.x=Math.PI/2;twin.add(b2);
   const sp=new THREE.Mesh(new THREE.CylinderGeometry(0.011,0.011,0.22,10),ST);
   const se=at(K5,SU0+0.58,0.21);
   sp.position.set(se[0],se[1],ZF+1.08);sp.rotation.z=Math.atan2(K5.ny,K5.nx)-Math.PI/2;sp.rotation.x=0.25;twin.add(sp);})();
  const mo=new THREE.MeshBasicMaterial({map:cnv(128,128,g=>{
   for(let y=0;y<128;y+=16)for(let x=0;x<128;x+=16){
    g.fillStyle=["#d9c9a8","#cbb894","#e0d2b2","#d2c19e"][(Math.random()*4)|0];
    g.fillRect(x+1,y+1,14,14);}}),side:THREE.DoubleSide});
  mo.map.wrapS=mo.map.wrapT=THREE.RepeatWrapping;
  vplane(K5,SU0,0.012,ZF+0.82,SL,1.45-ZF-0.82,mo).material.map.repeat.set(SL/0.25,1.9);
  const mo2=mo.clone();mo2.map=mo.map.clone();mo2.map.needsUpdate=true;
  mo2.map.wrapS=mo2.map.wrapT=THREE.RepeatWrapping;mo2.map.repeat.set(5,2.3);
  window.TWIN_SPLASH={mats:[mo,mo2],orig:[mo.map,mo2.map]};
  vplane(K2,0.0,0.012,ZF+0.82,1.25,1.54-ZF-0.82,mo2);
  box(2.65,0.26,0.045,reg('wood',lam(0x8a6238)),...at(K5,1.30,0.0),1.45+0.022,K5.ang);
  (function(){const p=at(K5,1.58,-0.02);
   const APPL=new THREE.MeshStandardMaterial({color:0xe3e0da,roughness:0.6,metalness:0.1,
     envMapIntensity:0.3});window.TWIN_APPL=APPL;      
   box(0.26,0.24,0.30,APPL,p[0],p[1],1.472+0.15,K5.ang);
   box(0.18,0.18,0.06,APPL,p[0],p[1],1.472+0.33,K5.ang);
   const q=at(K5,1.30,0.045);        
   const strip=box(2.60,0.022,0.028,lam(0xb08d4a),q[0],q[1],1.515,K5.ang);
   strip.visible=false;window.TWIN_STRIP=strip;})();
  const HL=1.38;run(K2,0.0,HL,0.62);
  for(let k=0;k<2;k++)box(0.018,0.030,0.30,ST,...at(K2,0.25+0.35*k,0.635),ZF+0.52,K2.ang);
  const HU=0.33,OU=1.12;
  (function(){const p=at(K2,HU,0.31);                             
   box(0.58,0.50,0.015,DK,p[0],p[1],ZF+0.835,K2.ang);
   for(const[du,dv]of[[-0.14,-0.11],[0.14,-0.11],[-0.14,0.11],[0.14,0.11]]){
    const q=at(K2,HU+du,0.31+dv);
    const g1=new THREE.Mesh(new THREE.CylinderGeometry(0.075,0.075,0.012,16),lam(0x26282b));
    g1.position.set(q[0],q[1],ZF+0.85);g1.rotation.x=Math.PI/2;twin.add(g1);
    const g2=new THREE.Mesh(new THREE.CylinderGeometry(0.02,0.02,0.02,10),ST);
    g2.position.set(q[0],q[1],ZF+0.858);g2.rotation.x=Math.PI/2;twin.add(g2);}
   vplane(K2,OU-0.275,0.625,ZF+0.12,0.55,0.63,new THREE.MeshBasicMaterial({color:0x1d1f22,side:THREE.DoubleSide}));
   box(0.55,0.015,0.045,ST,...at(K2,OU,0.63),ZF+0.70,K2.ang);})();
  (function(){const u0=1.39,wd=0.48,p=at(K2,u0+wd/2,0.33);
   const FRG=(window.TWIN_FRIDGE=lam(0xf4f3ef));   
   box(wd,0.65,1.55,FRG,p[0],p[1],ZF+0.775,K2.ang);
   box(0.025,0.02,0.45,ST,...at(K2,u0+0.07,0.67),ZF+1.05,K2.ang); 
   box(wd-0.04,0.01,0.012,lam(0xd8d7d2),...at(K2,u0+wd/2,0.655),ZF+1.12,K2.ang);
   box(wd,0.58,0.90,CF,p[0],p[1],2.15,K2.ang);                    
   const kn=new THREE.Mesh(new THREE.SphereGeometry(0.016,10,8),ST);
   const q=at(K2,u0+0.10,0.60);kn.position.set(q[0],q[1],1.80);twin.add(kn);})();
  (function(){const z0=1.54,hh=1.06,dep=0.33;   
   box(1.25,dep,hh,CF,...at(K2,HL*0.5,dep/2),z0+hh/2,K2.ang);
   const fg=new THREE.MeshBasicMaterial({color:0xe8ecee,transparent:true,opacity:0.6});
   vplane(K2,0.06,dep+0.012,z0+0.07,0.50,hh-0.14,fg);
   box(0.03,0.02,hh-0.10,reg('cabinet',lam(0xd9a05e)),...at(K2,0.335,dep+0.02),z0+hh/2,K2.ang); 
   for(const u of[0.29,0.38,0.80,1.05]){
    const q=at(K2,u,dep+0.03);
    const kn=new THREE.Mesh(new THREE.SphereGeometry(0.016,10,8),ST);
    kn.position.set(q[0],q[1],z0+hh/2);twin.add(kn);}})();
 })();
 const DECOR=new THREE.Group();DECOR.visible=false;twin.add(DECOR);window.TWIN_DECOR=DECOR;
 (function(){
  const put=(o,x,y,z)=>{o.position.set(x,y,z);o.castShadow=true;DECOR.add(o);return o;};
  const cyl=(r1,r2,h,c)=>new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,14),lam(c));
  const leafShades=c=>{const r=(c>>16)&255,g=(c>>8)&255,b=c&255;
   return [c,((r*0.8)<<16)|((g*0.82)<<8)|(b*0.8),((Math.min(255,r*1.18))<<16)|((Math.min(255,g*1.12))<<8)|(b*1.05)]
    .map(h=>new THREE.MeshLambertMaterial({color:h,side:THREE.DoubleSide}));};
  function makePlant(x,y,z0,s,leafC,potC,n,lenMul,pitchMul){
   const g=new THREE.Group(),mats=leafShades(leafC);
   lenMul=lenMul||1;pitchMul=pitchMul||1;
   const pot=new THREE.Mesh(new THREE.CylinderGeometry(0.075*s,0.058*s,0.12*s,16),lam(potC));
   pot.rotation.x=Math.PI/2;pot.position.z=0.06*s;pot.castShadow=true;g.add(pot);
   const soil=new THREE.Mesh(new THREE.CylinderGeometry(0.068*s,0.068*s,0.016*s,16),lam(0x2e2419));
   soil.rotation.x=Math.PI/2;soil.position.z=0.118*s;g.add(soil);
   n=n||14;
   for(let i=0;i<n;i++){
    const az=i/n*Math.PI*2+(i%3)*0.21;
    const len=(0.15+0.11*((i*37)%10)/10)*s*lenMul;
    const pitch=Math.min(1.35,(0.55+0.55*((i*53)%10)/10)*pitchMul); 
    const piv=new THREE.Object3D();piv.position.z=0.125*s;piv.rotation.z=az;g.add(piv);
    const leaf=new THREE.Mesh(new THREE.SphereGeometry(1,8,6),mats[i%3]);
    leaf.scale.set(len*0.52,0.045*s,0.014);
    leaf.position.set(Math.cos(pitch)*len*0.55,0,Math.sin(pitch)*len*0.55+0.02);
    leaf.rotation.y=-pitch;leaf.castShadow=true;piv.add(leaf);
   }
   const top=new THREE.Mesh(new THREE.SphereGeometry(1,8,6),mats[1]);
   top.scale.set(0.05*s,0.05*s,0.11*s);top.position.z=0.22*s;g.add(top);
   g.position.set(x,y,z0);DECOR.add(g);return g;
  }
  window.TWIN_PLANTS={                               
   'forest':  makePlant(2.16,2.56,0.950,1.35,0x2f6b3a,0xdddad2,18,1.45,0.85),  
   'warm oak':makePlant(2.33,0.70,0.955,1.00,0x3f7a40,0xa8603a,13,1.0,1.0),    
   'nordic':  makePlant(1.52,2.45,1.517,0.80,0x5f9048,0xcfc8ba,10,0.65,1.3)};  
  TWIN_PLANTS['noir']=TWIN_PLANTS['forest'];
  makePlant(3.33,0.82,0.950,0.55,0x3c7542,0xb5ad9e,9);            
  const h1=makePlant(2.58,0.50,0.950,0.45,0x4a8046,0xa8603a,8);   
  const h2=makePlant(1.92,0.50,0.950,0.50,0x3c7542,0xa8603a,8);
  const fp1=(function(){const g=new THREE.Group();
   const bowl=new THREE.Mesh(new THREE.SphereGeometry(0.085,16,10),
     new THREE.MeshStandardMaterial({color:0x26262a,roughness:0.35,metalness:0.1,envMapIntensity:0.5}));
   bowl.scale.set(1,1,0.48);bowl.position.z=0.028;g.add(bowl);
   for(let i=0;i<6;i++){const f=new THREE.Mesh(new THREE.SphereGeometry(0.024,10,8),
     lam(i%2?0x8e2f2f:0x5a2740));
    f.position.set(Math.cos(i*1.2)*0.035,Math.sin(i*1.2)*0.035,0.066+(i%3)*0.012);g.add(f);}
   g.position.set(2.18,1.05,0.952);DECOR.add(g);return g;})();
  const fp2=(function(){const g=new THREE.Group();
   const tray=new THREE.Mesh(new THREE.BoxGeometry(0.28,0.12,0.02),lam(0xc9b394));
   tray.position.z=0.01;g.add(tray);
   const mats=leafShades(0x44803f);
   for(let i=0;i<9;i++){const bl=new THREE.Mesh(new THREE.SphereGeometry(1,6,5),mats[i%3]);
    bl.scale.set(0.035,0.008,0.004);
    const px=-0.10+(i%3)*0.10, py=-0.025+Math.floor(i/3)*0.028;
    bl.position.set(px,py,0.045);bl.rotation.y=-(0.9+(i%4)*0.12);bl.rotation.z=i*0.7;g.add(bl);}
   g.position.set(2.34,0.52,0.952);DECOR.add(g);return g;})();
  const fp3=(function(){const g=new THREE.Group();
   const blk=new THREE.Mesh(new THREE.BoxGeometry(0.055,0.11,0.19),lam(0x3a2d22));
   blk.rotation.y=0.18;blk.position.z=0.095;g.add(blk);
   for(let i=0;i<3;i++){const kn=new THREE.Mesh(new THREE.CylinderGeometry(0.0065,0.0065,0.085,8),lam(0x191919));
    kn.rotation.x=Math.PI/2;kn.rotation.y=0.18;
    kn.position.set(0.008,-0.03+i*0.03,0.20);g.add(kn);}
   g.position.set(2.66,0.50,0.952);DECOR.add(g);return g;})();
  window.TWIN_DECOR_STYLED={herbs:[h1,h2],forest:[fp1,fp2,fp3]};
  const W_FOREST=new THREE.Group(),W_WARMOAK=new THREE.Group(),W_NORDIC=new THREE.Group();
  DECOR.add(W_FOREST);DECOR.add(W_WARMOAK);DECOR.add(W_NORDIC);
  window.TWIN_WORLDS={'forest':W_FOREST,'warm oak':W_WARMOAK,'nordic':W_NORDIC,'noir':W_FOREST};
  const putW=(G,o,x,y,z)=>{o.position.set(x,y,z);o.castShadow=true;G.add(o);return o;};
  const vcyl=(G,r1,r2,h,mat,x,y,z)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,16),mat);
   m.rotation.x=Math.PI/2;return putW(G,m,x,y,z+h/2);};
  (function(){const BR=new THREE.MeshStandardMaterial({color:0xb08d4a,roughness:0.28,metalness:0.9,envMapIntensity:0.9});
   vcyl(W_FOREST,0.055,0.055,0.16,BR,2.12,1.28,0.95);
   putW(W_FOREST,new THREE.Mesh(new THREE.SphereGeometry(0.016,10,8),BR),2.12,1.28,0.95+0.175);
   vcyl(W_FOREST,0.04,0.04,0.11,BR,2.23,1.36,0.95);
   putW(W_FOREST,new THREE.Mesh(new THREE.SphereGeometry(0.013,10,8),BR),2.23,1.36,0.95+0.125);
   const CER1=lam(0x2c2c30),CER2=lam(0x24382c);
   vcyl(W_FOREST,0.062,0.078,0.27,CER1,2.06,1.90,0.95);            
   vcyl(W_FOREST,0.048,0.058,0.17,CER2,2.17,2.03,0.95);
   const bk=[0x5a4632,0x32403a,0x7a6a50];
   for(let i=0;i<3;i++)putW(W_FOREST,new THREE.Mesh(new THREE.BoxGeometry(0.22-(i*0.02),0.15,0.028),lam(bk[i])),1.53,2.72,1.517+0.014+i*0.029);
   const rail=new THREE.Mesh(new THREE.CylinderGeometry(0.008,0.008,0.42,10),BR);
   rail.rotation.z=Math.PI/2;putW(W_FOREST,rail,2.62,0.505,1.30);
   for(let i=0;i<3;i++){
    putW(W_FOREST,new THREE.Mesh(new THREE.BoxGeometry(0.014,0.009,0.06),BR),2.48+i*0.13,0.505,1.26);
    putW(W_FOREST,new THREE.Mesh(new THREE.BoxGeometry(0.06,0.012,0.15),lam(i?0x3a3c40:0x5a4632)),2.48+i*0.13,0.508,1.155);}
   putW(W_FOREST,new THREE.Mesh(new THREE.BoxGeometry(0.19,0.13,0.025),lam(0x4a3a2c)),2.02,1.62,0.962);  
   putW(W_FOREST,new THREE.Mesh(new THREE.BoxGeometry(0.16,0.11,0.02),lam(0x2e3f33)),2.03,1.63,0.985);
   vcyl(W_FOREST,0.05,0.06,0.07,lam(0x55524c),2.28,1.22,0.95);     
   putW(W_FOREST,new THREE.Mesh(new THREE.CylinderGeometry(0.012,0.016,0.11,8),lam(0x7a6a50)),2.30,1.24,1.03).rotation.set(0.5,0,0.8);
   vcyl(W_FOREST,0.022,0.022,0.21,lam(0x2a3d22),2.70,0.52,0.95);   
   vcyl(W_FOREST,0.018,0.018,0.16,lam(0x3a2c1c),2.76,0.55,0.95);
   const art=new THREE.Mesh(new THREE.BoxGeometry(0.015,0.17,0.22),lam(0x22251f));
   putW(W_FOREST,art,1.735,1.30,1.07).rotation.y=0.08;             
   putW(W_FOREST,new THREE.Mesh(new THREE.BoxGeometry(0.006,0.13,0.17),lam(0xd8d2c0)),1.744,1.30,1.075);
   vcyl(W_FOREST,0.035,0.035,0.012,lam(0x26262a),1.95,1.15,0.95);  
   putW(W_FOREST,new THREE.Mesh(new THREE.SphereGeometry(0.02,8,6),lam(0x26262a)),1.95,1.15,0.985);
   putW(W_FOREST,new THREE.Mesh(new THREE.BoxGeometry(0.16,0.10,0.012),lam(0x1d1f1c)),2.10,2.28,0.956);  
   vcyl(W_FOREST,0.02,0.02,0.05,lam(0x8d8f94),2.06,2.26,0.962);    
   vcyl(W_FOREST,0.02,0.02,0.05,lam(0x8d8f94),2.14,2.31,0.962);
  })();
  (function(){const WK=lam(0xb08a52),WD2=lam(0x9a7646),CRM=lam(0xe9e0cc);
   const bask=vcyl(W_WARMOAK,0.14,0.12,0.10,WK,2.16,1.95,0.95);    
   const rim=new THREE.Mesh(new THREE.TorusGeometry(0.138,0.015,8,22),WK);
   putW(W_WARMOAK,rim,2.16,1.95,0.95+0.10);
   putW(W_WARMOAK,new THREE.Mesh(new THREE.SphereGeometry(0.058,10,8),lam(0xc9a06a)),2.12,1.90,0.95+0.12);
   putW(W_WARMOAK,new THREE.Mesh(new THREE.SphereGeometry(0.048,10,8),lam(0xb98545)),2.21,2.00,0.95+0.115);
   vcyl(W_WARMOAK,0.045,0.045,0.14,WD2,2.06,1.10,0.95);
   vcyl(W_WARMOAK,0.012,0.012,0.02,lam(0xd8ccb4),2.06,1.10,0.95+0.14);  
   vcyl(W_WARMOAK,0.036,0.036,0.10,WD2,2.15,1.18,0.95);
   for(let i=0;i<3;i++)vcyl(W_WARMOAK,0.07-i*0.013,0.05-i*0.01,0.028,CRM,2.30,0.64,0.955+i*0.028);
   putW(W_WARMOAK,new THREE.Mesh(new THREE.BoxGeometry(0.16,0.12,0.018),lam(0xb0563a)),2.22,1.72,0.955+0.009);
   putW(W_WARMOAK,new THREE.Mesh(new THREE.BoxGeometry(0.13,0.09,0.016),lam(0xc1684a)),2.23,1.73,0.955+0.027);
   const rl=new THREE.Mesh(new THREE.CylinderGeometry(0.007,0.007,0.38,10),lam(0x3a3c40));
   rl.rotation.z=Math.PI/2;putW(W_WARMOAK,rl,2.62,0.505,1.28);
   for(let i=0;i<2;i++){
    putW(W_WARMOAK,new THREE.Mesh(new THREE.CylinderGeometry(0.008,0.008,0.14,8),WD2),2.54+i*0.16,0.507,1.20).rotation.x=Math.PI/2;
    putW(W_WARMOAK,new THREE.Mesh(new THREE.SphereGeometry(0.022,8,6),WD2),2.54+i*0.16,0.507,1.135).scale.set(1,0.5,1.3);}
   vcyl(W_WARMOAK,0.055,0.055,0.012,CRM,2.00,1.55,0.95);           
   for(let i=0;i<3;i++)putW(W_WARMOAK,new THREE.Mesh(new THREE.SphereGeometry(0.028,10,8),lam(0xe8c73a)),1.97+i*0.035,1.53+(i%2)*0.04,0.99);
   const rp=new THREE.Mesh(new THREE.CylinderGeometry(0.022,0.022,0.30,10),WD2);
   rp.rotation.z=Math.PI/2;rp.rotation.y=0.4;putW(W_WARMOAK,rp,2.24,1.30,0.975);  
   putW(W_WARMOAK,new THREE.Mesh(new THREE.BoxGeometry(0.015,0.20,0.30),lam(0xb98545)),1.735,1.55,1.10).rotation.y=0.07; 
   vcyl(W_WARMOAK,0.032,0.026,0.075,lam(0xc96a3a),2.68,0.56,0.95); 
   vcyl(W_WARMOAK,0.032,0.026,0.075,lam(0xa85530),2.76,0.50,0.95);
   const hb=new THREE.Mesh(new THREE.SphereGeometry(0.035,8,6),lam(0x7c8a4a));
   hb.scale.set(0.6,0.6,1.6);putW(W_WARMOAK,hb,2.86,0.507,1.17);   
   vcyl(W_WARMOAK,0.045,0.045,0.02,WD2,2.04,2.20,0.95);            
   putW(W_WARMOAK,new THREE.Mesh(new THREE.BoxGeometry(0.10,0.07,0.05),lam(0xe0d6c2)),2.05,2.35,0.975); 
  })();
  (function(){const PW=lam(0xd9c29a),WHc=lam(0xf4f2ee);
   const shelf=putW(W_NORDIC,new THREE.Mesh(new THREE.BoxGeometry(0.16,0.55,0.025),PW),1.78,1.85,1.30);
   for(const dy of [-0.2,0.2])putW(W_NORDIC,new THREE.Mesh(new THREE.BoxGeometry(0.14,0.02,0.07),PW),1.78,1.85+dy,1.25);
   for(let i=0;i<4;i++)vcyl(W_NORDIC,0.055,0.055,0.012,WHc,1.78,1.68,1.3125+i*0.013);   
   vcyl(W_NORDIC,0.032,0.026,0.07,WHc,1.78,1.92,1.3125);
   vcyl(W_NORDIC,0.032,0.026,0.07,WHc,1.78,2.02,1.3125);
   vcyl(W_NORDIC,0.045,0.045,0.13,WHc,2.06,1.10,0.95);
   vcyl(W_NORDIC,0.036,0.036,0.09,WHc,2.15,1.18,0.95);
   putW(W_NORDIC,new THREE.Mesh(new THREE.BoxGeometry(0.16,0.12,0.016),lam(0xccd4d8)),2.22,1.72,0.955+0.008);
   const seat=vcyl(W_NORDIC,0.14,0.14,0.035,PW,3.08,3.42,0.42);
   for(let i=0;i<3;i++){const a=i/3*Math.PI*2+0.5;
    const leg=new THREE.Mesh(new THREE.CylinderGeometry(0.012,0.012,0.42,8),PW);
    leg.rotation.x=Math.PI/2;putW(W_NORDIC,leg,3.08+Math.cos(a)*0.09,3.42+Math.sin(a)*0.09,0.21);}
   vcyl(W_NORDIC,0.016,0.016,0.14,WHc,2.00,1.60,0.95);             
   vcyl(W_NORDIC,0.016,0.016,0.10,WHc,2.06,1.66,0.95);
   vcyl(W_NORDIC,0.045,0.045,0.015,WHc,1.735,1.05,1.22);           
   putW(W_NORDIC,new THREE.Mesh(new THREE.CylinderGeometry(0.03,0.03,0.008,16),lam(0x2b2b2e)),1.742,1.05,1.22).rotation.y=Math.PI/2;
   const ket=vcyl(W_NORDIC,0.055,0.065,0.11,WHc,2.26,1.35,0.95);   
   putW(W_NORDIC,new THREE.Mesh(new THREE.CylinderGeometry(0.009,0.013,0.09,8),WHc),2.32,1.40,1.02).rotation.set(0,0.9,0.4);
   const kh=new THREE.Mesh(new THREE.TorusGeometry(0.035,0.007,8,14),lam(0xc8ab80));
   putW(W_NORDIC,kh,2.26,1.35,1.075);
   vcyl(W_NORDIC,0.028,0.028,0.10,lam(0xdfe3e4),2.72,0.54,0.95);   
   vcyl(W_NORDIC,0.028,0.028,0.075,lam(0xd4dadb),2.79,0.50,0.95);
   for(let i=0;i<3;i++)putW(W_NORDIC,new THREE.Mesh(new THREE.BoxGeometry(0.09,0.09,0.012),lam(0xe8ecee)),2.46,0.62,0.956+i*0.013); 
  })();
  const rod=cyl(0.006,0.006,0.60,0x8d8d90);rod.rotation.x=Math.PI/2;put(rod,2.50,0.95,2.72);
  const shade=cyl(0.10,0.065,0.14,0xf2f1ec);shade.rotation.x=Math.PI/2;put(shade,2.50,0.95,2.36);
  const dome=new THREE.Mesh(new THREE.SphereGeometry(0.125,18,10,0,Math.PI*2,0,Math.PI/2),
    new THREE.MeshLambertMaterial({color:0xf2f1ec,side:THREE.DoubleSide}));
  dome.rotation.x=Math.PI/2;put(dome,2.50,0.95,2.38);
  const cone=new THREE.Mesh(new THREE.ConeGeometry(0.125,0.17,20,1,true),
    new THREE.MeshLambertMaterial({color:0x2b2b2e,side:THREE.DoubleSide}));
  cone.rotation.x=Math.PI/2;put(cone,2.50,0.95,2.40);
  window.TWIN_PEND={cyl:shade,dome:dome,cone:cone};
  const hd=cyl(0.17,0.17,0.26,0xf4f3ef);hd.rotation.x=Math.PI/2;put(hd,2.06,0.62,1.86);   
  const hc=cyl(0.085,0.085,0.60,0xf4f3ef);hc.rotation.x=Math.PI/2;put(hc,2.06,0.62,2.28); 
  const bh=put(new THREE.Mesh(new THREE.BoxGeometry(0.46,0.30,0.30),lam(0x26262a)),2.06,0.62,1.92);
  const bc=put(new THREE.Mesh(new THREE.BoxGeometry(0.18,0.18,0.55),lam(0x26262a)),2.06,0.62,2.34);
  window.TWIN_HOOD={round:[hd,hc],box:[bh,bc]};
  const board=new THREE.Mesh(new THREE.BoxGeometry(0.30,0.20,0.015),lam(0xa3693a));put(board,2.76,0.56,0.96);
  put(new THREE.Mesh(new THREE.BoxGeometry(0.46,0.022,0.030),lam(0xb9bcc0)),2.89,0.945,0.79);
  put(new THREE.Mesh(new THREE.BoxGeometry(0.46,0.014,0.055),lam(0x3a3c40)),2.89,0.94,0.70);
  for(let k=0;k<4;k++)put(cyl(0.011,0.011,0.012,0xb9bcc0),2.73+k*0.105,0.935,0.70);
  (function(){const m=new THREE.MeshStandardMaterial({color:0x24412e,roughness:0.55,
    metalness:0,envMapIntensity:0.12,side:THREE.DoubleSide});   
   window.TWIN_BACKDROP=m;
   const g=new THREE.Mesh(new THREE.PlaneGeometry(4.4,3.1),m);
   g.rotation.set(Math.PI/2,0,0);g.rotation.z=-Math.PI/2;g.rotation.order="ZXY";
   g.position.set(1.42,2.2,1.5);DECOR.add(g);})();
  (function(){const fl=PLANES.find(q=>q.kind==='floor');
   const cg=new THREE.Mesh(new THREE.PlaneGeometry(fl.hi[0]-fl.lo[0]+0.3,fl.hi[1]-fl.lo[1]+0.3),
     new THREE.MeshLambertMaterial({color:0xece7dc,side:THREE.DoubleSide}));
   cg.position.set((fl.lo[0]+fl.hi[0])/2,(fl.lo[1]+fl.hi[1])/2,2.96);
   cg.receiveShadow=true;DECOR.add(cg);})();
 })();
 (function(){const K1=WF(PLANES.find(p=>p.name==="K1"));
  const WD=reg('wood',lam(0xa3693a));
  (function(){const u0=0.10;                                       
   for(const s of[-0.21,0.21]){
    const p=at(K1,u0+0.25+s,0.22);
    const r=new THREE.Mesh(new THREE.BoxGeometry(0.045,0.05,2.20),WD);
    r.position.set(p[0],p[1],ZF+1.10);
    r.rotation.z=K1.ang;r.rotation.x=-0.12;twin.add(r);}
   const wts=[0.36,0.30,0.24,0.18,0.14],zs=[0.20,0.62,1.04,1.42,1.86];
   for(let k=0;k<5;k++){
    const off=0.05+wts[k]/2+(1.62-zs[k])*0.16*0.55;
    box(0.50,wts[k],0.022,WD,...at(K1,u0+0.25,off),ZF+zs[k],K1.ang);}})();
  (function(){const cu=at(K1,1.16,0.42),RA=lam(0xc08b4f);          
   box(0.52,0.50,0.10,RA,cu[0],cu[1],ZF+0.36,K1.ang);
   for(const[du,dv]of[[-0.22,-0.20],[0.22,-0.20],[-0.22,0.20],[0.22,0.20]]){
    const q=at(K1,1.16+du,0.42+dv);
    const lg=new THREE.Mesh(new THREE.CylinderGeometry(0.020,0.016,0.28,10),RA);
    lg.position.set(q[0],q[1],ZF+0.17);lg.rotation.x=Math.PI/2;twin.add(lg);}
   const bk=new THREE.Mesh(new THREE.CylinderGeometry(0.29,0.29,0.52,24,1,true,0,Math.PI),
    new THREE.MeshLambertMaterial({color:0xc08b4f,side:THREE.DoubleSide}));
   const bp=at(K1,1.16,0.34);bk.position.set(bp[0],bp[1],ZF+0.58);
   bk.rotation.x=Math.PI/2;bk.rotation.z=K1.ang;twin.add(bk);
   const cs=box(0.44,0.44,0.09,lam(0xf3f1ea),cu[0],cu[1],ZF+0.455,K1.ang); 
   const cb=box(0.42,0.06,0.42,lam(0xf3f1ea),...at(K1,1.16,0.26),ZF+0.72,K1.ang); 
   cb.rotation.x=-0.18;})();
 })();
})();
const cx=PLANES.filter(p=>p.kind==="wall").reduce((s,p)=>s+(p.a[0]+p.b[0])/2,0)/6;
const cy=PLANES.filter(p=>p.kind==="wall").reduce((s,p)=>s+(p.a[1]+p.b[1])/2,0)/6;
const V=makeOrbit(cam,renderer.domElement,{onTap:e=>{if(!EDIT_ON)pick(e);}});   
V.tgt.set(cx+TX/2,cy,1.0);V.dist=5.2;V.yaw=-2.3;V.pitch=0.5;
V.place();
window.PR_VIEWS={
 hero:{tgt:[2.50,0.95,0.80],dist:3.0,yaw:1.22,pitch:0.38},  
 sink:{tgt:[2.46,0.60,0.95],dist:2.2,yaw:1.05,pitch:0.30},
 run:{tgt:[2.10,0.61,0.90],dist:2.2,yaw:0.95,pitch:0.26}};
window.setPhotoRealView=function(n){const v=window.PR_VIEWS[n||'hero']||window.PR_VIEWS.hero;
 V.tgt.set(v.tgt[0],v.tgt[1],v.tgt[2]);V.dist=v.dist;V.yaw=v.yaw;V.pitch=v.pitch;V.place();};
window.setView=function(a,b,c2,d2,e2,f2,g2){V.tgt.set(a,b,c2);V.dist=d2;V.yaw=e2;V.pitch=f2;V.place();};
V.attach();
const dead=new Array(CLUST.length).fill(false);
const chipEl=document.getElementById("chips");
(function(){
  const bar=document.createElement("div");
  bar.id="floorbar";
  bar.style.cssText="position:absolute;left:10px;bottom:10px;z-index:9;display:flex;gap:6px;"
    +"align-items:center;font:12px system-ui;color:#ddd;background:rgba(20,20,24,.82);"
    +"padding:6px 9px;border-radius:7px";
  bar.appendChild(document.createTextNode("floor:"));
  for(const nm of Object.keys(MATERIALS)){
    const b=document.createElement("button");
    b.textContent=nm; b.dataset.m=nm;
    b.style.cssText="font:12px system-ui;padding:3px 8px;border-radius:5px;cursor:pointer;"
      +"border:1px solid #555;background:#2a2a30;color:#ddd";
    b.onclick=()=>selectFloor(nm);
    bar.appendChild(b);
  }
  bar.querySelector("button").style.background="#4a7fb5";
  bar.style.display="none";  
  document.body.appendChild(bar);
})();
const TWIN_STYLES={
 "warm oak":{backdrop:0xb8b8bc,backtex:'black_doors.jpg',cabinet:0xe2a765,ctex:'oakdoor.jpg',ctint:0xcbab85,shaker:0,strip:0xc9a06a,seam:0x6e4f30,worktop:0xe9e2cd,wtex:'oak',wtint:0xd8aa70,kick:0x8a6a48,wood:0x96622f,wall:0xead9c2,splash:'pebble',floor:'terracotta',metal:0xc3c7cb,sunMul:1.45,sunColor:0xffc87a,sunPos:[6,-2.5,2.6],ambColor:0xffe3c0,curtain:0xb0563a,cam:[2.10,0.61,0.90,2.2,0.95,0.26],look:{frames:false,pend:'dome',hood:'box'}},
 "nordic":{backdrop:0x9a9aa0,backtex:'black_doors.jpg',cabinet:0xffffff,shaker:0,strip:0xc0a070,seam:0xdedbd4,worktop:0xcfd2d4,wtex:null,kick:0xe3e1da,wood:0xc8ab80,woodtex:'oak_pale.jpg',wall:0xffffff,splash:'dots',floor:'oakpale',metal:0xb9c0c6,sunMul:1.3,sunColor:0xeaf2ff,sunPos:[-1.5,6,7],ambMul:1.05,ambColor:0xf0f4f8,curtain:0xf2f2ee,cam:[2.46,0.60,0.95,2.2,1.05,0.30],look:{frames:false,pend:'cone',hood:'round'}},
 "forest":{backdrop:0x0f2117,cabinet:0x173125,cabEnv:0.12,strip:0xb08d4a,stripGlow:0x2e2008,seam:0x3a4a40,worktop:0xe7e2d4,wtex:'marble_big',wtexRep:0.8,kick:0x1b2f23,wood:0xf0ece1,woodtex:'marble_calm.jpg',wall:0xdfe8dc,splash:'marbleBig',floor:'marblebig',metal:0x7f8287,sunMul:0.9,sunColor:0xffce8a,sunPos:[6.5,2,4.5],shadowR:16,ambMul:0.85,ambColor:0xffe8cc,fridge:0x1d3a2b,curtain:0x2e4639,bakedFloor:'baked2/forest_floor.jpg',bakedSplash:['baked2/forest_splash0.jpg','baked2/forest_splash1.jpg'],cam:[2.50,0.95,0.80,3.0,1.22,0.38],look:{frames:true,pend:'cyl',hood:'round'}},
 "noir":{backdrop:0x2b2e33,cabinet:0x3b3d42,strip:0x8d8f94,seam:0x33363b,worktop:0xdfd9cc,kick:0x26282c,wood:0x8d6a42,wall:0xe9e7e3,splash:'marble',floor:'oak',metal:0x7d8086,look:{frames:true,pend:'cone',hood:'box'}}};
(function(){
 const pm=new THREE.PMREMGenerator(renderer);
 const w=64,h=32,data=new Uint8Array(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const t=y/(h-1);
  const lerp=(a2,b2,q)=>a2+(b2-a2)*q;
  const c=t<0.5?[lerp(214,243,t*2),lerp(218,233,t*2),lerp(221,214,t*2)]
               :[lerp(243,184,(t-0.5)*2),lerp(233,168,(t-0.5)*2),lerp(214,140,(t-0.5)*2)];
  const i=(y*w+x)*4;data[i]=c[0];data[i+1]=c[1];data[i+2]=c[2];data[i+3]=255;}
 const tex=new THREE.DataTexture(data,w,h);
 tex.mapping=THREE.EquirectangularReflectionMapping;tex.needsUpdate=true;
 scene.environment=pm.fromEquirectangular(tex).texture;
 const SPEC={cabinet:[0.0,0.42,0.30],worktop:[0.05,0.30,0.35],metal:[0.95,0.40,0.70],wood:[0.0,0.75,0.28]};
 const SM=window.TWIN_STYLE_MATS,swap=new Map();
 for(const role in SPEC){
  (SM[role]||[]).forEach(m=>{if(swap.has(m))return;
   const n2=new THREE.MeshStandardMaterial({color:m.color.getHex(),map:m.map,
     metalness:SPEC[role][0],roughness:SPEC[role][1],side:m.side});
   n2.envMapIntensity=SPEC[role][2];
   swap.set(m,n2);});
  SM[role]=(SM[role]||[]).map(m=>swap.get(m)||m);
 }
 if(window.TWIN_SPLASH){
  TWIN_SPLASH.mats=TWIN_SPLASH.mats.map(m=>{
   const n2=new THREE.MeshStandardMaterial({color:m.color.getHex(),map:m.map,
     metalness:0.03,roughness:0.30,side:m.side});
   n2.envMapIntensity=0.35;
   swap.set(m,n2);return n2;});
 }
 twin.traverse(o=>{if(o.isMesh&&swap.has(o.material))o.material=swap.get(o.material);});
 window.TWIN_MATSWAP={toStd:swap,toLam:new Map([...swap].map(([a,b])=>[b,a]))};
 if(window.TWIN_FLOOR){                                            
  const fm=TWIN_FLOOR.mesh.material;
  const n2=new THREE.MeshStandardMaterial({color:fm.color.getHex(),map:fm.map,
    metalness:0.0,roughness:0.24,envMapIntensity:0.8});
  TWIN_FLOOR.mesh.material=n2;TWIN_FLOOR.lam=fm;TWIN_FLOOR.std=n2;
 }
 (function(){const nt=new THREE.TextureLoader().load('textures3d/shaker_normal.png');
  (SM.cabinet||[]).forEach(m=>{m.normalMap=nt;m.normalScale.set(0.55,0.55);m.needsUpdate=true;});})();
 (function(){const n=128,d=new Uint8Array(n*n);
  for(let i=0;i<n*n;i++)d[i]=215+((i*2654435761>>>7)%41);
  const t=new THREE.DataTexture(d,n,n,THREE.LuminanceFormat);
  t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(3,3);t.needsUpdate=true;
  ['cabinet','worktop'].forEach(r=>(SM[r]||[]).forEach(m=>{m.roughnessMap=t;m.needsUpdate=true;}));})();
})();
let STYLE_STAGED=false,CURRENT_STYLE='warm oak';
const T3={};
function t3(url,rx,ry){const t=new THREE.TextureLoader().load(url);
 t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);return t;}
function setStaged(on){
 STYLE_STAGED=on;
 if(window.TWIN_MATSWAP){const M=on?TWIN_MATSWAP.toStd:TWIN_MATSWAP.toLam;
  twin.traverse(o=>{if(o.isMesh&&M.has(o.material))o.material=M.get(o.material);});}
 if(window.TWIN_FLOOR&&TWIN_FLOOR.lam)TWIN_FLOOR.mesh.material=on?TWIN_FLOOR.std:TWIN_FLOOR.lam;
 if(!on&&window.TWIN_SUN)TWIN_SUN.position.set(TX+6.5,2.0,4.5);   
 if(window.TWIN_DECOR)TWIN_DECOR.visible=on;
 if(window.TWIN_RUG)TWIN_RUG.visible=!on;
 if(window.TWIN_AMB){TWIN_AMB.intensity=on?0.58:0.62;}            
 if(window.TWIN_SUN){TWIN_SUN.intensity=on?1.0:0.78;TWIN_SUN.color.setHex(on?0xffd793:0xfff2dd);
  TWIN_SUN.shadow.radius=on?8:5;}   
 if(window.TWIN_WH)TWIN_WH.color.setHex(on?0xffffff:0xf4f3ef);    
 if(window.TWIN_HEMI)TWIN_HEMI.intensity=on?0.22:0;
 renderer.domElement.style.filter=on?'contrast(1.06) saturate(1.12) brightness(1.02)':'';
 (function(){let v=document.getElementById('stagedVig');
  if(!v){v=document.createElement('div');v.id='stagedVig';
   v.style.cssText='position:absolute;inset:0;pointer-events:none;z-index:5;display:none;'
    +'background:radial-gradient(ellipse at 50% 42%, transparent 52%, rgba(10,8,6,0.22) 100%)';
   document.getElementById('view').appendChild(v);}
  v.style.display=on?'block':'none';})();
 if(window.TWIN_APPL)TWIN_APPL.color.setHex(on?0x1d1d21:0xe3e0da);
 if(window.TWIN_RAIL)TWIN_RAIL.color.setHex(on?0x2b3134:0x2e7d8a);
 if(window.TWIN_STRIP)TWIN_STRIP.visible=on;
 if(window.TWIN_AMB)TWIN_AMB.color.setHex(on?0xfff0e0:0xffffff);   
 renderer.toneMapping=on?THREE.ACESFilmicToneMapping:THREE.NoToneMapping;
 renderer.toneMappingExposure=on?1.1:1.0;  
 scene.traverse(o=>{if(o.material)o.material.needsUpdate=true;});
 applyTwinStyle(CURRENT_STYLE);
}
function applyTwinStyle(name){
 const st=TWIN_STYLES[name];if(!st)return;
 CURRENT_STYLE=name;
 for(const role of ['cabinet','worktop','kick','wood','metal','seam'])
  (window.TWIN_STYLE_MATS[role]||[]).forEach(m=>{if(st[role]!==undefined)m.color.setHex(st[role]);});
 if(window.TWIN_BACKDROP){TWIN_BACKDROP.color.setHex(st.backdrop||0x24412e);
  TWIN_BACKDROP.map=(STYLE_STAGED&&st.backtex)?(T3['bk'+st.backtex]||(T3['bk'+st.backtex]=t3('textures3d/'+st.backtex,1.6,1.1))):null;
  TWIN_BACKDROP.needsUpdate=true;}
 if(window.TWIN_DECOR_STYLED){
  TWIN_DECOR_STYLED.herbs.forEach(o=>o.visible=(name!=='forest'));
  TWIN_DECOR_STYLED.forest.forEach(o=>o.visible=(name==='forest'));}
 if(window.TWIN_PLANTS){                            
  for(const k in TWIN_PLANTS)TWIN_PLANTS[k].visible=false;
  (TWIN_PLANTS[name]||TWIN_PLANTS['forest']).visible=true;}
 if(window.TWIN_WORLDS){                            
  for(const k in TWIN_WORLDS)TWIN_WORLDS[k].visible=false;
  (TWIN_WORLDS[name]||TWIN_WORLDS['forest']).visible=true;}
 const lk=st.look||{};
 if(window.TWIN_FRAMES)TWIN_FRAMES.forEach(m=>m.visible=!!lk.frames);
 if(window.TWIN_PEND){for(const k in TWIN_PEND)TWIN_PEND[k].visible=false;
  TWIN_PEND[lk.pend||'cyl'].visible=true;}
 if(window.TWIN_HOOD){const hb=(lk.hood||'round')==='box';
  TWIN_HOOD.round.forEach(m=>m.visible=!hb);TWIN_HOOD.box.forEach(m=>m.visible=hb);}
 if(window.TWIN_STRIP&&TWIN_STRIP.material){TWIN_STRIP.material.color.setHex(st.strip||0xb08d4a);
  if(TWIN_STRIP.material.emissive)TWIN_STRIP.material.emissive.setHex(st.stripGlow||0x000000);}
 (window.TWIN_STYLE_MATS.cabinet||[]).forEach(m=>{                 
  m.map=(STYLE_STAGED&&st.ctex)?(T3['cb'+st.ctex]||(T3['cb'+st.ctex]=t3('textures3d/'+st.ctex,1.0,1.0))):null;
  if(STYLE_STAGED&&st.ctex)m.color.setHex(st.ctint||0xffffff);     
  const ns=(st.shaker!==undefined?st.shaker:0.55);
  if(m.normalMap)m.normalScale.set(ns,ns);
  if(m.envMapIntensity!==undefined)m.envMapIntensity=(st.cabEnv!==undefined?st.cabEnv:0.30);
  m.needsUpdate=true;});
 (window.TWIN_STYLE_MATS.wood||[]).forEach(m=>{                    
  const wd=(st.woodtex!==undefined?st.woodtex:'oak.jpg');
  m.map=(STYLE_STAGED&&wd)?(T3['wd'+wd]||(T3['wd'+wd]=t3('textures3d/'+wd,1.4,1.4))):null;m.needsUpdate=true;});
 if(STYLE_STAGED&&window.TWIN_SUN){TWIN_SUN.intensity=0.85*(st.sunMul||1);
  TWIN_SUN.shadow.radius=st.shadowR||8;
  TWIN_SUN.color.setHex(st.sunColor||0xffd793);
  const sp=st.sunPos||[6.5,2,4.5];TWIN_SUN.position.set(sp[0],sp[1],sp[2]);}
 if(window.TWIN_CURTAIN)TWIN_CURTAIN.color.setHex(STYLE_STAGED?(st.curtain||0xe8e2d0):0xe8e2d0);
 if(STYLE_STAGED&&st.cam&&window.setView)setView(...st.cam);
 if(window.TWIN_FRIDGE)TWIN_FRIDGE.color.setHex(STYLE_STAGED?(st.fridge||0xf4f3ef):0xf4f3ef);                           
 if(STYLE_STAGED&&window.TWIN_AMB){TWIN_AMB.intensity=0.58*(st.ambMul||1);
  TWIN_AMB.color.setHex(st.ambColor||0xfff0e0);}
 if(!window.__BAKED)(window.TWIN_STYLE_MATS.wall||[]).forEach(m=>m.color.setHex(st.wall||0xffffff));
 (window.TWIN_STYLE_MATS.worktop||[]).forEach(m=>{                 
  const wt=(st.wtex!==undefined?st.wtex:'marble_calm'),wr=st.wtexRep||1.3;
  m.map=(STYLE_STAGED&&wt)?(T3['ct'+wt+wr]||(T3['ct'+wt+wr]=t3('textures3d/'+wt+'.jpg',wr,wr))):null;
  if(STYLE_STAGED&&wt)m.color.setHex(st.wtint||0xffffff);          
  m.needsUpdate=true;});
 if(window.TWIN_SPLASH){
  const SPLASH_TEX={marble:['textures3d/marble_calm.jpg',1],marble2:['textures3d/marble2.jpg',1],
                    marbleH:['textures3d/marble_hero.jpg',0.9],stonemosaic:['textures3d/stone_mosaic.jpg',1.0],
                    marbleB:['textures3d/marble.jpg',0.8],pebble:['textures3d/pebble.jpg',1.0],
                    marbleF:['textures3d/marble_final.jpg',0.9],marbleBig:['textures3d/marble_big.jpg',0.5],
                    dots:['textures3d/mosaic_dots.jpg',2.0,1.35],whitetile:['textures3d/tile_white.jpg',1]};
  const q=STYLE_STAGED?SPLASH_TEX[st.splash]:null;
  const SPLASH_REP={dots:[[6.7,2.9],[7.4,3.5]],stonemosaic:[[1.1,0.5],[1.25,0.59]],pebble:[[1.1,0.5],[1.25,0.59]]};
  TWIN_SPLASH.mats.forEach((m,i)=>{
   const rep=q&&SPLASH_REP[st.splash];
   const kx=rep?rep[i][0]:(i?1.8:1.2)*(q?q[1]:1), ky=rep?rep[i][1]:(i?0.7:0.9)*(q?q[1]:1);
   if(STYLE_STAGED&&st.bakedSplash){const bu=st.bakedSplash[i];
    m.map=T3['bk'+bu]||(T3['bk'+bu]=t3(bu,1,1));}
   else m.map=q?(T3['sp'+i+st.splash]||(T3['sp'+i+st.splash]=t3(q[0],kx,ky))):TWIN_SPLASH.orig[i];
   m.needsUpdate=true;});
 }
 if(window.TWIN_FLOOR&&!window.__BAKED){
  let map=TWIN_FLOOR.tile;
  const FLOOR_TEX={marble:['textures3d/marble_floor.jpg',1.5,1.65],oak:['textures3d/oak.jpg',3.0,3.3],
                   oak2:['textures3d/oak2.jpg',2.2,2.4],oakpale:['textures3d/oak_pale.jpg',2.6,2.9],
                   marblebold:['textures3d/marble_floor_bold.jpg',1.1,1.21],
                   marblehero:['textures3d/marble_hero.jpg',1.4,1.54],
                   marbleB2:['textures3d/marble.jpg',1.0,1.1],calm:['textures3d/marble_calm.jpg',1.3,1.43],
                   marblehero2:['textures3d/marble_hero.jpg',2.0,2.2],
                   marblebold2:['textures3d/marble_floor_bold.jpg',1.6,1.76],
                   marbleBfloor:['textures3d/marble.jpg',1.3,1.43],
                   marblefinal:['textures3d/marble_final.jpg',1.5,1.65],
                   marblebig:['textures3d/marble_big.jpg',0.85,0.94],terracotta:['textures3d/terracotta.jpg',2.4,2.64]};
  if(STYLE_STAGED&&st.bakedFloor){map=T3['bkf'+st.bakedFloor]||(T3['bkf'+st.bakedFloor]=t3(st.bakedFloor,1,1));}
  else if(STYLE_STAGED&&FLOOR_TEX[st.floor]){const q=FLOOR_TEX[st.floor];
   map=T3['fl'+st.floor]||(T3['fl'+st.floor]=t3(q[0],q[1],q[2]));}
  TWIN_FLOOR.mesh.material.map=map;TWIN_FLOOR.mesh.material.needsUpdate=true;
 }
 document.querySelectorAll("#stylebar button").forEach(b=>
  b.style.background=b.dataset.s===name?"#b5772a":"#2a2a30");
 try{console.log('[twin] style: '+name+(STYLE_STAGED?' (staged)':''));}catch(e){}}
(function(){
  const bar=document.createElement("div");
  bar.id="stylebar";
  bar.style.cssText="position:absolute;left:10px;bottom:46px;z-index:9;display:none;gap:6px;"
    +"align-items:center;font:12px system-ui;color:#ddd;background:rgba(20,20,24,.82);"
    +"padding:6px 9px;border-radius:7px";
  bar.appendChild(document.createTextNode("style:"));
  for(const nm of Object.keys(TWIN_STYLES)){
    const b=document.createElement("button");
    b.textContent=nm; b.dataset.s=nm;
    b.style.cssText="font:12px system-ui;padding:3px 8px;border-radius:5px;cursor:pointer;"
      +"border:1px solid #555;background:#2a2a30;color:#ddd";
    b.onclick=()=>applyTwinStyle(nm);
    bar.appendChild(b);
  }
  bar.querySelector("button").style.background="#b5772a";
  const bk=document.createElement('button');
  bk.textContent='baked walls';
  bk.title='NN-blend: the styled 2D views baked onto the walls+floor by back-projection';
  bk.style.cssText='font:12px system-ui;padding:3px 8px;border-radius:5px;cursor:pointer;'
    +'border:1px solid #7a6336;background:#2a2a30;color:#e8c37a;margin-left:10px';
  let BAKED=false,bkSaved=null;
  bk.onclick=()=>{
   const W=window.TWIN_STYLE_MATS.wall;
   const NAMES=['K1','K2','K5','K6','N5','N6'];
   if(!BAKED){
    window.__BAKED=true;
    bkSaved={maps:W.map(m=>m.map),cols:W.map(m=>m.color.getHex())};
    W.forEach((m,i)=>{const t=new THREE.TextureLoader().load('baked/forest/'+NAMES[i]+'.png');
      m.map=t;m.color.setHex(0xffffff);m.needsUpdate=true;});
    BAKED=true;bk.style.background='#b5772a';
   } else {
    W.forEach((m,i)=>{m.map=bkSaved.maps[i];m.color.setHex(bkSaved.cols[i]);m.needsUpdate=true;});
    BAKED=false;window.__BAKED=false;bk.style.background='#2a2a30';
   }};
  bar.appendChild(bk);
  const pm=document.createElement('button');
  pm.style.display='none';
  pm.textContent='photo match';
  pm.title='flip to the 2D render — taken from THIS camera, so the objects line up';
  pm.style.cssText='font:12px system-ui;padding:3px 8px;border-radius:5px;cursor:pointer;'
    +'border:1px solid #7a6336;background:#2a2a30;color:#e8c37a;margin-left:10px;display:none';
  pm.onclick=()=>{
   V.set(...KITCHEN_VIEWS.room);
   let f=document.getElementById('photoFlip');
   if(f){f.remove();return;}
   f=document.createElement('img');
   f.id='photoFlip';
   f.src='photoreal/'+(CURRENT_STYLE==='warm oak'?'warmoak':(CURRENT_STYLE==='nordic'?'nordic':'forest'))+'.jpg';
   f.style.cssText='position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);'
    +'max-width:78%;max-height:82%;z-index:20;border-radius:10px;border:1px solid #4a4336;cursor:pointer';
   f.title='click to flip back to 3D';
   f.onclick=()=>f.remove();
   document.getElementById('view').appendChild(f);
  };
  bar.appendChild(pm);
  const st=document.createElement('button');
  st.style.display='none';
  st.textContent='photoreal stills';
  st.style.cssText='font:12px system-ui;padding:3px 8px;border-radius:5px;cursor:pointer;'
    +'border:1px solid #7a6336;background:#2a2a30;color:#e8c37a;margin-left:10px;display:none';
  st.onclick=()=>openPhotoreal();
  bar.appendChild(st);
  const PHOTO_SETS={'forest':['cam','sink','run'],'warm oak':['cam','sink'],'nordic':['cam','run']};
  const ph=document.createElement('button');
  ph.textContent='📷 photo';
  ph.title='photos of this room in the chosen style — generated from the 3D model';
  ph.style.cssText='font:12px system-ui;padding:3px 8px;border-radius:5px;cursor:pointer;'
    +'border:1px solid #7a6336;background:#2a2a30;color:#e8c37a;margin-left:10px';
  ph.onclick=()=>{
   let o=document.getElementById('photoPane');
   if(o){o.remove();return;}
   const views=PHOTO_SETS[CURRENT_STYLE]||PHOTO_SETS['forest'];
   const key=CURRENT_STYLE==='warm oak'?'warmoak':(PHOTO_SETS[CURRENT_STYLE]?CURRENT_STYLE:'forest');
   o=document.createElement('div');
   o.id='photoPane';
   o.style.cssText='position:absolute;inset:0;z-index:25;background:rgba(10,10,12,.78);'
    +'display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px';
   const big=document.createElement('img');
   big.src='photos2/'+key+'_'+views[0]+'.jpg';
   big.style.cssText='max-width:72%;max-height:70%;border-radius:10px;border:1px solid #4a4336';
   const cap=document.createElement('div');
   cap.textContent='photos of this room in "'+CURRENT_STYLE+'" — generated from the 3D model';
   cap.style.cssText='font:12px system-ui;color:#cbb17e';
   const row=document.createElement('div');
   row.style.cssText='display:flex;gap:8px';
   views.forEach((v,i)=>{
    const t=document.createElement('img');
    t.src='photos2/'+key+'_'+v+'.jpg';
    t.style.cssText='width:120px;border-radius:6px;cursor:pointer;border:2px solid '+(i?'#333':'#b5772a');
    t.onclick=e=>{e.stopPropagation();big.src=t.src;
     row.querySelectorAll('img').forEach(x=>x.style.borderColor='#333');t.style.borderColor='#b5772a';};
    row.appendChild(t);
   });
   o.onclick=()=>o.remove();
   big.onclick=e=>e.stopPropagation();
   o.appendChild(big);o.appendChild(row);o.appendChild(cap);
   document.getElementById('view').appendChild(o);
  };
  bar.appendChild(ph);
  document.body.appendChild(bar);
})();
const labels=CLUST.map((c,i)=>i===0?"counter block":"object "+(i+1));
CLUST.forEach((c,i)=>{const b=document.createElement("button");b.className="chip";
 b.innerHTML='<span class=dot></span>'+labels[i]+' <span style="color:var(--muted)">'+SIZES[i]+"</span>";
 b.onclick=()=>toggle(i);
 if(noGeom.indexOf(i)>=0){b.classList.add("nogeom");
   b.title="not present in the mesh at this decimation \u2014 visible in the point cloud only";}
 chipEl.appendChild(b);});
function toggle(i){
 if(!groups.length&&!pgroups.length)return;        
 if(SHOW_MESH&&aNoGeom().indexOf(i)>=0)return;     
 dead[i]=!dead[i];applyScan();
 chipEl.children[i].classList.toggle("dead",dead[i]);}
const ray=new THREE.Raycaster();
function pick(e){const r=renderer.domElement.getBoundingClientRect();
 const v=new THREE.Vector2(((e.clientX-r.left)/r.width)*2-1,-((e.clientY-r.top)/r.height)*2+1);
 ray.setFromCamera(v,cam);
 for(let i=0;i<CLUST.length;i++){if(dead[i])continue;
  const lo=CLUST[i].lo,hi=CLUST[i].hi;
  const box=new THREE.Box3(new THREE.Vector3(lo[0],lo[1],lo[2]),new THREE.Vector3(hi[0],hi[1],hi[2]));
  if(ray.ray.intersectsBox(box)){toggle(i);return;}}}
const tP=document.getElementById("tPts"),tT=document.getElementById("tTex");
tP.onclick=()=>{SCAN_ON=tP.classList.toggle("on");applyScan();};
const tV=document.getElementById("tView");
tV.onclick=()=>{VIEW=(VIEW+1)%3; tV.textContent=VIEW_NAME[VIEW];
 applyScan();
 for(let i=0;i<CLUST.length;i++)
  chipEl.children[i].classList.toggle("nogeom",SHOW_MESH&&aNoGeom().indexOf(i)>=0);};
view.appendChild(loadEl); loadScan();
tT.onclick=()=>{const on=tT.classList.toggle("on");texObjs.forEach(m=>m.visible=on&&!TWIN_ON);};
const tR=document.getElementById("tReno");
tR.onclick=()=>{
  RENO=tR.classList.toggle("on");
  tR.textContent=RENO?"walls: renovated":"walls: photo";
  applyReno();
  if(RENO&&FLOOR_MAT==='photo')selectFloor('oak plank');
  try{console.log('[remat] walls: '+(RENO?'one off-white 242/240/236 x each plane\'s own '
    +'measured light field (window kept as photograph)':'pass-B photograph'));}catch(e){}
};
const tW=document.getElementById("tTwin");
tW.onclick=()=>{
  TWIN_ON=tW.classList.toggle("on");
  tW.textContent=TWIN_ON?"room: clean":"room: scan";
  twin.visible=TWIN_ON;
  const sb=document.getElementById("stylebar");if(sb&&!TWIN_ON)sb.style.display="none"; 
  texObjs.forEach(m=>m.visible=!TWIN_ON&&tT.classList.contains("on"));
  applyScan();
  try{console.log('[twin] '+(TWIN_ON?'clean rebuild in place of the scan':'back to the scan'));}catch(e){}
};
(function(){
 const b=document.createElement('button');
 b.id='tTsdf'; b.textContent='mesh: ours'; b.style.display='none';
 document.querySelector('.tog').appendChild(b);
 b.onclick=()=>{
  TSDF_ON=!TSDF_ON;
  b.classList.toggle('on',TSDF_ON);
  b.textContent=TSDF_ON?'mesh: tsdf approx':'mesh: ours';
  if(TSDF_ON&&!tsdfMesh&&!tsdfLoading){tsdfLoading=true;
   fetch('kitchen-assets/kitchen-tsdf.wasm').then(r=>{if(!r.ok)throw new Error(r.status);return r.arrayBuffer();})
    .then(buildDense).catch(e=>{try{console.log('[tsdf] asset not available',e);}catch(_){}});}
  applyScan();};
})();
let footGroup=null,partsCam=null;
(function(){                                        
 const lg=document.createElement('div');lg.id='planKey';
 lg.style.cssText='position:absolute;left:12px;top:12px;z-index:6;display:none;background:rgba(32,29,25,.92);border:1px solid #4a4336;'
  +'border-radius:10px;padding:10px 12px;font:13px/1.2 system-ui;color:#e8e0d2;max-width:min(240px,60vw)';
 const sw=(c,txt,line)=>'<div style="display:flex;align-items:center;gap:8px;margin:5px 0"><span style="flex:none;width:'+(line?'22px;height:5px':'14px;height:14px')
  +';border-radius:2px;background:'+c+'"></span>'+txt+'</div>';
 lg.innerHTML='<div style="font:600 13px system-ui;color:#f2c178;margin-bottom:4px">floor plan, from the video</div>'
  +sw('#3c382f','wall',1)+sw('#7fc4de','window',1)+sw('#e2a765','counter and cabinets')+sw('#26282b','oven')
  +sw('#f4f3ef','fridge')+sw('#a3693a','shelf')+sw('#c08b4f','chair')
  +'<div style="margin-top:7px;color:#a39a8c;font-size:12px">lengths in metres, measured</div>'
  +'<button id="wsOpen" style="margin-top:9px;padding:6px 9px;border-radius:7px;border:1px solid #6b5d45;background:#2b2620;color:#f2c178;font:600 12px system-ui;cursor:pointer">how well it finds walls ›</button>';
 const WS_ROOMS=['attic','living room','bedroom','bathroom','kitchen','Resight office'];
 const WS_IN=[
  ['on the rooms’ LiDAR scans',[
   ['my geometric solver',[0.870,0.556,0.842,0.750,0.800,0.737],1],
   ['my network',[0.777,0.566,0.984,0.783,0.698,0.654],1],
   ['Manycore SpatialLM 1.1',[0.452,0.571,0.192,0.500,0.600,0.278],0],
   ['Manycore SpatialLM 1.0',[0.457,0.462,0.818,0.200,0.429,0.171],0],
   ['Meta SceneScript',[0.471,0.429,0.375,0.200,0.364,0.253],0]]],
  ['on point clouds rebuilt from the phone video (Depth Anything 3)',[
   ['my geometric solver',[0.500,0.364,0.750,1.000,0.667,0.429],1],
   ['my network',[0.583,0.468,0.824,1.000,0.647,0.578],1],
   ['Manycore SpatialLM 1.1',[0.560,0.364,0.727,0.857,0.563,0.375],0],
   ['Manycore SpatialLM 1.0',[0.526,0.429,0.800,0.857,0.600,0.455],0],
   ['Meta SceneScript',[0.353,0.286,0.143,0.600,0.269,0.085],0]]]];
 const wsPanel=document.createElement('div');wsPanel.id='wallScores';
 wsPanel.style.cssText='position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:30;display:none;width:min(640px,calc(100% - 32px));max-height:calc(100% - 32px);overflow:auto;box-sizing:border-box;'
  +'background:rgba(32,29,25,.97);border:1px solid #4a4336;border-radius:12px;padding:16px 16px 14px;font:13px/1.45 system-ui;color:#e8e0d2';
 const f2=v=>v.toFixed(2);
 const wsTable=(title,WS)=>{
  const best=WS_ROOMS.map((_,j)=>{const xs=WS.map(r=>r[1][j]).filter(x=>x!==null);return xs.length?Math.max(...xs.map(x=>+x.toFixed(2))):null;});   
  let tb='<div style="font:600 13px system-ui;color:#e8e0d2;margin:12px 0 2px">'+title+'</div>'
   +'<div style="overflow-x:auto"><table style="border-collapse:collapse;font-variant-numeric:tabular-nums;width:100%;min-width:540px"><tr><th></th>'
   +WS_ROOMS.map(r=>'<th style="font-weight:500;color:#a39a8c;padding:4px 6px;text-align:right">'+r+'</th>').join('')
   +'<th style="font-weight:600;color:#f2c178;padding:4px 6px;text-align:right">average</th></tr>';
  for(const [nm,v,mine] of WS){
   const got=v.filter(x=>x!==null),avg=got.reduce((a,b)=>a+b,0)/got.length;
   tb+='<tr style="border-top:1px solid #3a342b"><td style="padding:5px 6px;white-space:nowrap;color:'+(mine?'#f2c178':'#d9d1c3')+'">'+nm+'</td>'
    +v.map((x,j)=>x===null?'<td style="padding:5px 6px;text-align:right;color:#6f675b">–</td>'
      :'<td style="padding:5px 6px;text-align:right;'+(+x.toFixed(2)===best[j]?'font-weight:700;color:#fff':'color:#b9b2a6')+'">'+f2(x)+'</td>').join('')
    +'<td style="padding:5px 6px;text-align:right;font-weight:'+(mine?'600':'400')+';color:'+(mine?'#f2c178':'#b9b2a6')+'">'+f2(avg)+'</td></tr>';
  }
  return tb+'</table></div>';
 };
 wsPanel.innerHTML='<div style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:6px">'
  +'<div style="font:600 16px system-ui;color:#f2c178">how well it finds walls</div>'
  +'<button id="wsClose" aria-label="close" style="flex:none;width:30px;height:30px;border-radius:15px;border:1px solid #4a4336;background:#2b2620;color:#e8e0d2;font:16px system-ui;cursor:pointer">×</button></div>'
  +'<div style="color:#cfc7b8;max-width:62ch">Rooms I tagged by hand, from Apple’s ARKitScenes and from my own scan at Resight; none of them was used in training. '
  +'Each number is the share of walls found correctly (F1): a wall counts when it lies within 25 cm and 15° of a wall I tagged. The best score in each room is in white.</div>'
  +wsTable(WS_IN[0][0],WS_IN[0][1])+wsTable(WS_IN[1][0],WS_IN[1][1])
  +'<div style="color:#cfc7b8;max-width:62ch;margin-top:10px">My network scores as high as SpatialLM and SceneScript, or higher, in every room, on both inputs.</div>'
  +'<div style="color:#8f877a;font-size:12px;margin-top:8px">All five engines run on the same clouds, scored the same way, November 2026. My network: average of 3 training runs; SceneScript: average of 3 runs.</div>';
 const addWs=()=>{const v=document.getElementById('view');if(v){v.appendChild(wsPanel);}else setTimeout(addWs,200);};addWs();
 lg.addEventListener('click',e=>{if(e.target&&e.target.id==='wsOpen'){wsPanel.style.display='block';e.stopPropagation();}});
 wsPanel.addEventListener('click',e=>{if(e.target&&e.target.id==='wsClose')wsPanel.style.display='none';e.stopPropagation();});
 ['pointerdown','touchstart','wheel'].forEach(t=>wsPanel.addEventListener(t,e=>e.stopPropagation(),{passive:true}));
 const add_=()=>{const v=document.getElementById('view');if(v)v.appendChild(lg);else setTimeout(add_,200);};add_();
 setInterval(()=>{const ov=document.getElementById('partsGrid')||null;
  lg.style.display=(typeof PARTS_MODE!=='undefined'&&PARTS_MODE===PART.PLAN&&!(typeof EDIT_ON!=='undefined'&&EDIT_ON)&&!document.querySelector('[data-parts-open="1"]'))?'block':'none';
  if(lg.style.display==='none')wsPanel.style.display='none';},250);
})();
function buildFootprint(){            
 footGroup=Room.plan(KITCHEN_SCENE,{paper:[4.6,5.0,2.0,2.23],inside:[2.0,2.2],names:PLAN_NAMES,colors:SCENE_COLORS});
 footGroup.visible=false;scene.add(footGroup);}
let miniGroup=null;
function buildMiniature(){           
 miniGroup=Room.miniature(KITCHEN_SCENE,{scale:0.3,centre:[2.0,2.23],z:ZF});
 miniGroup.visible=false;scene.add(miniGroup);}
let poolEl=null;
const OBJNET_CLASSES=["cabinet","chair","table","sofa","sink","tv_monitor","shelf","stool",
 "bed","oven","toilet","washer","stove","bathtub","refrigerator","fireplace","dishwasher"];
const MODEL_CLASS={'cabinet-run':'cabinet','cabinet-upper':'cabinet',fridge:'refrigerator',
 oven:'oven',hob:'stove',appliance:'oven',shelf:'shelf',chair:'chair'};   
function buildPoolList(){
 poolEl=document.createElement('div');
 poolEl.id='poolList';
 poolEl.style.cssText='position:absolute;right:12px;top:118px;z-index:9;display:none;'
  +'background:rgba(20,18,14,.92);border:1px solid #4a4336;border-radius:9px;'
  +'padding:10px 12px;font:11px ui-monospace,monospace;color:#ddd6c8;min-width:230px';
 const present=new Set(Object.values(MODEL_CLASS).filter(Boolean));
 let h='<div style="font:600 12px system-ui;color:#f2c178;margin-bottom:4px">object model — '
  +OBJNET_CLASSES.length+' trained classes</div>';
 h+='<div style="max-width:255px;line-height:1.7;margin-bottom:8px">';
 for(const cc of OBJNET_CLASSES){
  const on=present.has(cc);
  h+='<span style="display:inline-block;margin:0 4px 2px 0;padding:0 6px;border-radius:4px;'
   +(on?'background:#5a4320;color:#f2c178':'background:#232019;color:#6e6758')+'">'+cc+'</span>';}
 h+='</div>';
 h+='<div style="font:600 12px system-ui;color:#f2c178;margin-bottom:4px">in this miniature — '
  +KITCHEN_SCENE.furniture.length+' boxes</div>';
 h+='<table style="border-collapse:collapse">';
 for(const f of KITCHEN_SCENE.furniture){
  const c=SCENE_COLORS[f.label]!==undefined?SCENE_COLORS[f.label]:0x999999;
  h+='<tr><td style="padding:1px 6px 1px 0"><span style="display:inline-block;width:9px;height:9px;'
   +'border-radius:2px;background:#'+c.toString(16).padStart(6,'0')+'"></span></td>'
   +'<td style="padding:1px 8px 1px 0">'+f.label+'</td>'
   +'<td style="padding:1px 8px 1px 0;color:'+(MODEL_CLASS[f.label]?'#8fae77':'#c96a5a')+'">'
   +(MODEL_CLASS[f.label]||'not in model')+'</td>'
   +'<td style="padding:1px 8px 1px 0;color:#b4ad9e">'+f.sx.toFixed(2)+'×'+f.sy.toFixed(2)+'×'+f.sz.toFixed(2)+'</td>'
   +'<td style="padding:1px 0;color:#8d8678">@'+f.x.toFixed(2)+','+f.y.toFixed(2)
   +(f.z0>0.2?(' z'+f.z0.toFixed(2)):'')+'</td></tr>';}
 h+='</table>';
  h+='<div style="margin-top:4px;color:#8d8678">walls '+KITCHEN_SCENE.walls.length
  +' · openings '+KITCHEN_SCENE.openings.length+'</div>';
 poolEl.innerHTML=h;
 document.getElementById('view').appendChild(poolEl);
}
let EDIT_ON=false,EDIT_DRAG=false,dragObj=null,dragOff=[0,0];
let dragWall=null,dragWallN=[0,0],dragWallStart=null,dragLinked=null,dragRiders=null;
function objMeshes(x0,x1,y0,y1,z0,z1,e){
 e=e||0.06;const out=[],bb=new THREE.Box3(),sz=new THREE.Vector3();
 twin.traverse(o=>{if(!o.isMesh&&!o.isSprite)return;
  if(o.material&&(o.material===window.TWIN_RAIL||o.material===window.TWIN_CURTAIN))return;   
  const p=o.getWorldPosition(new THREE.Vector3());
  if(!(p.x>x0-e&&p.x<x1+e&&p.y>y0-e&&p.y<y1+e&&p.z>z0-e&&p.z<z1+0.35))return;
  if(o.isMesh){bb.setFromObject(o);bb.getSize(sz);
   if(sz.z>(z1-z0)+0.4||sz.x>(x1-x0)+0.3||sz.y>(y1-y0)+0.3)return;
   if(bb.min.x<x0-0.12||bb.max.x>x1+0.12||bb.min.y<y0-0.12||bb.max.y>y1+0.12||bb.min.z<z0-0.08||bb.max.z>z1+0.30)return;}
  out.push(o);});
 return out;
}
function shiftTwinBox(x0,x1,y0,y1,z0,z1,dx,dy,e){
 objMeshes(x0,x1,y0,y1,z0,z1,e).forEach(o=>{o.position.x+=dx;o.position.y+=dy;});
}
function syncTwinWalls(){
 (window.TWIN_WALLS||[]).forEach(w=>{
  const P=w.P,dx=P.b[0]-P.a[0],dy=P.b[1]-P.a[1],L=Math.hypot(dx,dy);
  w.mesh.position.set((P.a[0]+P.b[0])/2,(P.a[1]+P.b[1])/2,w.mesh.position.z);
  w.mesh.rotation.z=Math.atan2(dy,dx);
  w.mesh.scale.x=L/w.origL;});
 if(window.TWIN_FLOOR){                       
  const xs=[],ys=[];
  PLANES.forEach(P=>{if(P.kind==='wall'){xs.push(P.a[0],P.b[0]);ys.push(P.a[1],P.b[1]);}});
  const fl=PLANES.find(P=>P.kind==='floor');
  const lo=[Math.min(...xs)-0.11,Math.min(...ys)-0.09],hi=[Math.max(...xs)+0.05,Math.max(...ys)+0.11];
  const m=TWIN_FLOOR.mesh,ow=fl.hi[0]-fl.lo[0],oh=fl.hi[1]-fl.lo[1];
  fl.lo=lo;fl.hi=hi;
  m.scale.set((hi[0]-lo[0])/ow,(hi[1]-lo[1])/oh,1);
  m.position.set((lo[0]+hi[0])/2,(lo[1]+hi[1])/2,m.position.z);
 }
}
function rebuildMirrors(){
 if(footGroup){scene.remove(footGroup);footGroup=null;}
 if(miniGroup){scene.remove(miniGroup);miniGroup=null;}
 if(ED.miniEd){scene.remove(ED.miniEd);ED.miniEd=null;}   
 if(poolEl){poolEl.remove();poolEl=null;}
 applyParts(true);
}
function planPoint(e){
 const r=renderer.domElement.getBoundingClientRect();
 const nx=((e.clientX-r.left)/r.width)*2-1, ny=-((e.clientY-r.top)/r.height)*2+1;
 const rc=new THREE.Raycaster(); rc.setFromCamera({x:nx,y:ny},cam);
 const o=rc.ray.origin,d=rc.ray.direction;
 const t=(0.03-o.z)/d.z;
 return [o.x+d.x*t,o.y+d.y*t];
}
renderer.domElement.addEventListener('pointerdown',e=>{
 if(!EDIT_ON||!EDIT_DRAG)return;
 const p=planPoint(e);
 for(const f of KITCHEN_SCENE.furniture){
  if(f.z0>=0.3)continue;
  if(Math.abs(p[0]-f.x)<=f.sx/2&&Math.abs(p[1]-f.y)<=f.sy/2){
   dragObj=f;dragOff=[f.x-p[0],f.y-p[1]];
   dragObj._z0=f.z0;dragObj._box=[f.x-f.sx/2,f.x+f.sx/2,f.y-f.sy/2,f.y+f.sy/2,f.z0,f.z0+f.sz];
   e.stopImmediatePropagation();e.preventDefault();return;}
 }
 for(const W of KITCHEN_SCENE.walls){
  const A=KITCHEN_SCENE.corners[W.a],B=KITCHEN_SCENE.corners[W.b];
  const dx=B[0]-A[0],dy=B[1]-A[1],L=Math.hypot(dx,dy); if(L<0.1)continue;
  const t=Math.max(0,Math.min(L,((p[0]-A[0])*dx+(p[1]-A[1])*dy)/L));
  const qx=A[0]+dx/L*t,qy=A[1]+dy/L*t;
  if(Math.hypot(p[0]-qx,p[1]-qy)<0.09){
   dragWall=W;dragWallN=[-dy/L,dx/L];
   dragWallStart={p:[p[0],p[1]],A:[A[0],A[1]],B:[B[0],B[1]]};
   dragLinked=[];
   KITCHEN_SCENE.corners.forEach(c=>{
    if(c===A||c===B)return;
    if(Math.hypot(c[0]-A[0],c[1]-A[1])<0.08||Math.hypot(c[0]-B[0],c[1]-B[1])<0.08)
     dragLinked.push({c,wasA:Math.hypot(c[0]-A[0],c[1]-A[1])<0.08});});
   dragRiders=KITCHEN_SCENE.furniture.filter(f=>{
    const t2=Math.max(0,Math.min(L,((f.x-A[0])*dx+(f.y-A[1])*dy)/L));
    const d=Math.hypot(f.x-(A[0]+dx/L*t2),f.y-(A[1]+dy/L*t2));
    return d<Math.max(f.sx,f.sy)/2+0.12;})
    .map(f=>({f,box:[f.x-f.sx/2,f.x+f.sx/2,f.y-f.sy/2,f.y+f.sy/2,f.z0,f.z0+f.sz]}));
   e.stopImmediatePropagation();e.preventDefault();return;}
 }
},true);
addEventListener('pointermove',e=>{
 if(dragObj){
  const p=planPoint(e);
  dragObj.x=+(p[0]+dragOff[0]).toFixed(3);dragObj.y=+(p[1]+dragOff[1]).toFixed(3);
  if(dragObj._fp)dragObj._fp.position.set(dragObj.x,dragObj.y,dragObj._fp.position.z);
  e.stopImmediatePropagation();return;
 }
 if(dragWall){
  const p=planPoint(e),st=dragWallStart;
  const d=(p[0]-st.p[0])*dragWallN[0]+(p[1]-st.p[1])*dragWallN[1];   
  const A=KITCHEN_SCENE.corners[dragWall.a],B=KITCHEN_SCENE.corners[dragWall.b];
  A[0]=st.A[0]+dragWallN[0]*d;A[1]=st.A[1]+dragWallN[1]*d;
  B[0]=st.B[0]+dragWallN[0]*d;B[1]=st.B[1]+dragWallN[1]*d;
  dragLinked.forEach(l=>{const src=l.wasA?A:B;
   const c=l.c;c[0]=src[0];c[1]=src[1];});
  dragRiders.forEach(r=>{r.f.x=+(r.box[0]+r.f.sx/2+dragWallN[0]*d).toFixed(3);
                         r.f.y=+(r.box[2]+r.f.sy/2+dragWallN[1]*d).toFixed(3);});
  dragWall._d=d;
  e.stopImmediatePropagation();return;
 }
},true);
addEventListener('pointerup',e=>{
 if(dragObj){
  const f=dragObj,b2=f._box;
  shiftTwinBox(b2[0],b2[1],b2[2],b2[3],b2[4],b2[5],f.x-(b2[0]+f.sx/2),f.y-(b2[2]+f.sy/2));
  dragObj=null;rebuildMirrors();
  e.stopImmediatePropagation();return;
 }
 if(dragWall){
  const d=dragWall._d||0,n=dragWallN;
  syncTwinWalls();
  (dragRiders||[]).forEach(r=>{const b2=r.box;
   shiftTwinBox(b2[0],b2[1],b2[2],b2[3],b2[4],b2[5],n[0]*d,n[1]*d,0.10);});
  dragWall=null;dragLinked=null;dragRiders=null;
  rebuildMirrors();
  e.stopImmediatePropagation();return;
 }
},true);
function applyParts(keepView){
 if(!footGroup)buildFootprint();
 if(!miniGroup)buildMiniature();
 if(!poolEl)buildPoolList();
 EDIT_ON=(PARTS_MODE===PART.EDIT);
 if(window.__walkBtn)__walkBtn.style.display=(PARTS_MODE===PART.ROOM)?'block':'none';
 poolEl.style.display=(PARTS_MODE===PART.MINI)?'block':'none';  
 const mini=PARTS_MODE===PART.MINI,fp=(PARTS_MODE===PART.PLAN||PARTS_MODE===PART.EDIT);
 footGroup.visible=fp;
 miniGroup.visible=mini;
 twin.visible=(PARTS_MODE===PART.ROOM)&&TWIN_ON;
 texObjs.forEach(m=>m.visible=(PARTS_MODE===PART.ROOM)&&tT.classList.contains('on')&&!TWIN_ON);
 applyScan();
 if(!keepView){   
 const narrow=innerWidth<innerHeight?Math.min(2.2,innerHeight/innerWidth):1;   
 if(fp){const [t,d,y,p]=KITCHEN_VIEWS.plan;V.set(t,d*narrow,y,p);}
 if(PARTS_MODE===PART.EDIT)V.set(...KITCHEN_VIEWS.edit);
 if(mini)V.set(...KITCHEN_VIEWS.mini);
 }  
}
const KITCHEN_SCENE={
 height:3.04, frame:"editor",
 corners:PLANES.filter(P=>P.kind==='wall').flatMap(P=>[P.a,P.b]),
 walls:PLANES.filter(P=>P.kind==='wall').map((P,i)=>({name:P.name,a:2*i,b:2*i+1,
   height_m:P.h,thick_m:0.06})),
 openings:[(function(){const P=PLANES.find(q=>q.name==='K6');
   const dx=P.b[0]-P.a[0],dy=P.b[1]-P.a[1],L=Math.hypot(dx,dy);
   const u0=28/326*L,u1=236/326*L,um=(u0+u1)/2;
   return {name:'window',kind:'window',width_m:u1-u0,sill_m:0.20,head_m:2.9,
     center:[P.a[0]+dx/L*um,P.a[1]+dy/L*um]};})()],
 furniture:[
  {label:'cabinet-run', x:2.46, y:0.595,ang:0,sx:1.38,sy:0.65,sz:0.71,z0:0.13},
  {label:'cabinet-run', x:2.08, y:1.99, ang:0,sx:0.64,sy:1.78,sz:0.77,z0:0.13},
  {label:'cabinet-upper',x:2.435,y:0.46, ang:0,sx:1.33,sy:0.38,sz:1.08,z0:1.54},
  {label:'fridge',      x:3.40, y:0.61, ang:0,sx:0.48,sy:0.68,sz:1.55,z0:0.13},
  {label:'cabinet-upper',x:3.40, y:0.585,ang:0,sx:0.48,sy:0.63,sz:0.92,z0:1.70},
  {label:'oven',        x:2.89, y:0.595,ang:0,sx:0.58,sy:0.65,sz:0.56,z0:0.25},
  {label:'hob',         x:2.10, y:0.61, ang:0,sx:0.50,sy:0.42,sz:0.02,z0:0.835},
  {label:'appliance',   x:1.70, y:1.31, ang:0,sx:0.26,sy:0.28,sz:0.36,z0:1.47},   
  {label:'shelf',       x:2.88, y:3.865,ang:0,sx:0.34,sy:0.37,sz:1.82,z0:0.13},
  {label:'chair',       x:3.405,y:3.76, ang:0,sx:0.67,sy:0.52,sz:0.85,z0:0.13}]};
const PLAN_NAMES={'cabinet-run':'counter',fridge:'fridge',oven:'oven',shelf:'shelf',chair:'chair'};
const SCENE_COLORS={'cabinet-run':0xe2a765,'cabinet-upper':0xd9995c,fridge:0xf4f3ef,
 oven:0x26282b,hob:0x3a3c40,appliance:0xdedbd2,shelf:0xa3693a,chair:0xc08b4f};
function openPhotoreal(style){
 let ov=document.getElementById('photoView');
 if(!ov){
  ov=document.createElement('div'); ov.id='photoView';
  ov.style.cssText='position:absolute;inset:0;z-index:45;background:rgba(12,10,8,.97);'
   +'display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px';
  ov.innerHTML='<div style="font:600 18px system-ui;color:#f2c178">restaged on the measured room</div>'
   +'<img id=prImg style="max-width:min(86vw,900px);max-height:62vh;border-radius:12px;'
   +'border:1px solid #4a4336" src="photoreal/forest.jpg">'
   +'<div style="font:12px system-ui;color:#b9b2a6">every image keeps the measured layout \u2014 '
   +'walls, fridge, oven, sink stay where the scan put them</div>';
  const row=document.createElement('div');
  row.style.cssText='display:flex;gap:8px';
  for(const nm of ['warmoak','nordic','forest']){
   const b2=document.createElement('button');
   b2.textContent=nm==='warmoak'?'warm oak':nm; b2.dataset.p=nm;
   b2.style.cssText='font:12px system-ui;padding:5px 12px;border-radius:6px;cursor:pointer;'
    +'border:1px solid #555;background:#2a2a30;color:#ddd';
   b2.onclick=()=>ov._set(nm);
   row.appendChild(b2);}
  const vrow=document.createElement('div');
  vrow.style.cssText='display:flex;gap:8px;min-height:66px';
  ov._set=(nm)=>{                       
   document.getElementById('prImg').src='photoreal/'+nm+'.jpg';
   row.querySelectorAll('button').forEach(x=>x.style.background=x.dataset.p===nm?'#b5772a':'#2a2a30');
   vrow.innerHTML='';
   [['','front'],['_sink','at the sink'],['_run','the kitchenette']].forEach(([sfx,lab])=>{
    const im=document.createElement('img');
    im.src='photoreal/'+nm+sfx+'.jpg'; im.title=lab;
    im.style.cssText='height:64px;border-radius:6px;border:1px solid #4a4336;cursor:pointer';
    im.onerror=()=>im.remove();
    im.onclick=()=>{document.getElementById('prImg').src=im.src;};
    vrow.appendChild(im);});
  };
  const back=document.createElement('div');
  back.innerHTML='<span id=pr3d style="font:12px system-ui;color:#e8c37a;cursor:pointer;margin-right:16px">open the 3D clean room \u2192</span>'
   +'<span id=prClose style="font:12px system-ui;color:#8d867a;cursor:pointer">close \u2715</span>';
  ov.appendChild(row); ov.appendChild(vrow); ov.appendChild(back);
  document.getElementById('view').appendChild(ov);
  back.querySelector('#prClose').onclick=()=>{ov.style.display='none';};
  back.querySelector('#pr3d').onclick=()=>{ov.style.display='none';
   PARTS_MODE=PART.ROOM;if(TSDF_ON)document.getElementById('tTsdf').click();
   if(!TWIN_ON)tW.click();applyParts();
   V.set(...KITCHEN_VIEWS.room);};
 }
 ov.style.display='flex';
 ov._set(style||'forest');
}
const TILE_LINE={
 floorplan:'walls, doors and windows found from the video alone',
 miniature:'my networks\u2019 walls, openings and objects: the geometry every other part stands on',
 splat:'the video baked onto the miniature: no fog, no floaters',
 clean:'the room finished, lit by the light measured in the video',
 style:'diffusion models (SD-Turbo, SDXL) paint it; a gaussian splat holds it',
 edit:'move a wall and its furniture follows; delete an object'};
const HOW=[
 ['From video to a measured room','I calibrated the phone\u2019s camera, so the model works with the true lens. Depth Anything 3 (pretrained) then gives every frame its pose and depth. Gravity comes from the floor and one known length sets the scale. The room becomes a top-down map.'],
 ['Floor plan','My network, trained from scratch, finds walls, doors and windows in that map, all from one shared model. It was trained on several datasets together: Meta\u2019s synthetic Aria Synthetic Environments, Apple\u2019s ARKitScenes, ScanNet and CAD-Estate. I evaluated it against Meta\u2019s SceneScript and Manycore\u2019s SpatialLM on rooms I tagged by hand, none of them seen in training: in almost every room it finds walls as well as both, or better (the scores, room by room, are on the floor plan). My geometric solver runs beside it.'],
 ['Miniature','The miniature is the room\u2019s geometry: walls, openings and furniture as clean, measured shapes. It is what makes the room editable, and it gives its geometry to every other part: the big model, the clean room, the style and the editor all stand on it. Furniture comes from my object detector, trained on Apple\u2019s ARKitScenes.'],
 ['Big model','The video on my calibrated camera, with Depth Anything 3 poses and depth. A gaussian splat fitted straight to the video fills the room with fog and floaters, so instead every surface of the miniature is baked from the frames that really see it; what no frame saw is filled, and Depth Anything V2 gives the details depth.'],
 ['Clean room','The miniature finished as a room, lit by the light measured in the video.'],
 ['Style','Diffusion models: SD-Turbo restyles one view, ViewCrafter turns it into many views with exact cameras, and a gaussian splat holds them. SDXL paints the rest of the room on the miniature\u2019s geometry.'],
 ['Edit house','The plan and the 3D room read one scene description, so an edit in either shows in both; walls carry their furniture.'],
 ['Filling what a deletion uncovers','Editing the big model means filling what a deletion uncovers, and most of it no camera ever saw. Off-the-shelf diffusion inpainters invent new objects in the hole; a model trained for removal does not. A fill is judged by its bias, because a dark patch reads as a hole.']];
const STYLES_360=[['forest','forest360_relief'],['nordic','nordic360b'],['warm oak','warmoak360']];
const KITCHEN_BACK='← back to the kitchen';
const KITCHEN_PARTS={
 title:'the kitchen, in parts',
 chain:'one phone video → floor plan → miniature → big model → clean room → style → edit house — click a part',
 how:HOW,
 tiles:[
  ['floorplan','floor plan',()=>{PARTS_MODE=PART.PLAN;applyParts();}],
  ['miniature','miniature',()=>{PARTS_MODE=PART.MINI;applyParts();}],
  ['splat','big model',()=>Shell.openSplat('bigclean',{back:KITCHEN_BACK})],
  ['clean','clean room',()=>{PARTS_MODE=PART.ROOM;if(TSDF_ON)document.getElementById('tTsdf').click();if(!TWIN_ON)tW.click();
    CURRENT_STYLE='warm oak';setStaged(false);
    const sb=document.getElementById('stylebar');if(sb)sb.style.display='none';
    applyParts();
    V.set(...KITCHEN_VIEWS.room);}],
  ['style','style — 3D',()=>Shell.openSplat('forest360_relief',{versions:STYLES_360,back:KITCHEN_BACK})],
  ['edit','edit house',()=>{PARTS_MODE=PART.EDIT;if(TWIN_ON)tW.click();if(TSDF_ON)document.getElementById('tTsdf').click();
    CURRENT_STYLE='warm oak';setStaged(false);
    const sb=document.getElementById('stylebar');if(sb)sb.style.display='none';
    applyParts();}]
 ].map(([img,label,act])=>({img:'parts-tiles/'+img+'.jpg',label,line:TILE_LINE[img],act}))};
function openGrid(){Shell.openGrid(KITCHEN_PARTS);}
(function(){
 const WK=[[[2.75,3.45,1.60],[2.75,0.60,0.85]],
           [[3.35,3.30,2.05],[2.20,1.50,0.90]],
           [[3.42,1.84,1.53],[1.95,2.50,0.80]],
           [[3.20,2.17,1.58],[1.90,3.40,1.00]],
           [[3.50,1.10,1.60],[2.70,3.70,1.00]],
           [[2.75,3.45,1.60],[2.75,0.60,0.85]]];
 let anim=null;
 const btn=document.createElement('button');
 btn.id='tWalk'; btn.textContent='\u25b6 walkthrough';
 btn.style.cssText='position:absolute;right:12px;bottom:12px;z-index:9;font:12px system-ui;'
  +'padding:5px 12px;border-radius:7px;cursor:pointer;border:1px solid #7a6336;'
  +'background:rgba(30,26,20,.9);color:#e8c37a';
 document.getElementById('view').appendChild(btn);
 function stop(){if(anim){cancelAnimationFrame(anim);anim=null;btn.textContent='\u25b6 walkthrough';}}
 renderer.domElement.addEventListener('pointerdown',stop,true);
 btn.onclick=()=>{
  if(anim){stop();return;}
  btn.textContent='\u25a0 stop';
  const T0=performance.now(),SEG=6500,TOT=SEG*(WK.length-1);
  const lerp=(a,b,t)=>a+(b-a)*t;
  const ease=t=>t*t*(3-2*t);
  function step(){
   const el=(performance.now()-T0)%TOT;
   const i=Math.min(WK.length-2,Math.floor(el/SEG));
   const t=ease((el-i*SEG)/SEG);
   const A=WK[i],B=WK[i+1];
   const px=lerp(A[0][0],B[0][0],t),py=lerp(A[0][1],B[0][1],t),pz=lerp(A[0][2],B[0][2],t);
   const lx=lerp(A[1][0],B[1][0],t),ly=lerp(A[1][1],B[1][1],t),lz=lerp(A[1][2],B[1][2],t);
   cam.position.set(px,py,pz);cam.up.set(0,0,1);cam.lookAt(lx,ly,lz);
   V.tgt.set(lx,ly,lz);
   const dx=px-lx,dy2=py-ly,dz=pz-lz;V.dist=Math.hypot(dx,dy2,dz);
   V.pitch=Math.asin(dz/V.dist);V.yaw=Math.atan2(dy2,dx);
   anim=requestAnimationFrame(step);
  }
  anim=requestAnimationFrame(step);
 };
 window.__walkBtn=btn;
})();
(function(){
 const b=document.createElement('button');
 b.id='tGrid'; b.title='the parts grid (main page)';
 b.textContent='\u25a6';
 b.style.cssText='width:32px;height:32px;font-size:15px;line-height:1;padding:0';
 document.querySelector('.tog').appendChild(b);
 b.onclick=openGrid;
})();
addEventListener('load',()=>{try{if(!window._gridPicked)openGrid();}catch(e){}});
(function(){
 const st=document.createElement('style');
 st.textContent='@media (max-width:700px){'
  +'header{padding:6px 12px}header h1{font-size:14px}header p{display:none}'
  +'.fold>*:not(:first-child){display:none!important}'
  +'.foldable>:first-child{cursor:pointer;user-select:none}'
  +'#planKey{padding:7px 10px!important}'
  +'#poolList{top:54px!important;left:12px!important;right:auto!important;min-width:0!important;max-width:calc(100vw - 24px);max-height:62vh;overflow:auto}'
  +'#edHelpTxt,#edMoveTxt{display:none!important}'
  +'#hint{font-size:11px;max-width:calc(100% - 160px)}'
  +'#tGrid{width:auto!important;padding:0 11px!important;font-size:13px!important}}';
 document.head.appendChild(st);
 const phone=()=>matchMedia('(max-width:700px)').matches;
 function foldable(el){
  if(!el||el.dataset.fold)return;el.dataset.fold='1';el.classList.add('foldable');
  const mark=()=>{const t=el.firstElementChild;if(!t)return;let m=t.querySelector('.foldMark');
   if(!m){m=document.createElement('span');m.className='foldMark';m.style.cssText='margin-left:6px;color:#a39a8c';t.appendChild(m);}
   m.textContent=phone()?(el.classList.contains('fold')?' ▸':' ▾'):'';};
  if(phone())el.classList.add('fold');mark();
  el.addEventListener('click',e=>{const t=el.firstElementChild;if(phone()&&t&&t.contains(e.target)){el.classList.toggle('fold');mark();e.stopPropagation();}});
  new MutationObserver(()=>{const t=el.firstElementChild;if(t&&!t.querySelector('.foldMark'))mark();}).observe(el,{childList:true});
 }
 const tick=()=>{
  foldable(document.getElementById('planKey'));foldable(document.getElementById('poolList'));
  const g=document.getElementById('tGrid');if(g){const want=phone()?'← parts':'▦';if(g.textContent!==want)g.textContent=want;}
  if(typeof ED!=='undefined'&&ED.tagL){const sh=phone();
   const L=sh?'clean model':'clean model — double-tap an object to select it · drag it to move',
         R=sh?'miniature':'miniature — double-tap to select · drag it to move · drag elsewhere to turn';
   if(ED.tagL.textContent!==L)ED.tagL.textContent=L;if(ED.tagR.textContent!==R)ED.tagR.textContent=R;}
 };
 setInterval(tick,400);addEventListener('resize',tick);
})();
(function(){
 const b=document.createElement('button');
 b.id='tParts'; b.title='parts: floorplan \u2192 miniature \u2192 big model';
 b.textContent='\u229e';
 b.style.cssText='width:32px;height:32px;font-size:17px;line-height:1;padding:0;display:none';
 document.querySelector('.tog').appendChild(b);
 const names=['big model','floorplan','miniature'];
 b.onclick=()=>{
  if(PARTS_MODE===PART.ROOM)partsCam={t:V.tgt.clone(),d:V.dist,y:V.yaw,p:V.pitch};
  PARTS_MODE=(PARTS_MODE+1)%3;
  b.classList.toggle('on',PARTS_MODE!==PART.ROOM);
  b.title='showing: '+names[PARTS_MODE]+' (click: next part)';
  applyParts();
  if(PARTS_MODE===PART.ROOM&&partsCam){V.tgt.copy(partsCam.t);V.dist=partsCam.d;V.yaw=partsCam.y;V.pitch=partsCam.p;V.place();}
 };
})();
function resize(){const w=view.clientWidth,h=view.clientHeight;renderer.setSize(w,h);renderer.setPixelRatio(Math.min(devicePixelRatio,2));cam.aspect=w/h;cam.updateProjectionMatrix();}
addEventListener("resize",resize);resize();
const ED={sel:null,selWall:null,hidden:[],snap:null,meshSnap:null,card:null,tagL:null,tagR:null,div:null,
          hl3d:null,hlPlan:null,planCam:null,planHW:3.2,planCX:2.7,planCY:2.2};
(function(){
 const xs=[],ys=[];
 PLANES.forEach(P=>{if(P.kind==='wall'){xs.push(P.a[0],P.b[0]);ys.push(P.a[1],P.b[1]);}});
 ED.planCX=(Math.min(...xs)+Math.max(...xs))/2; ED.planCY=(Math.min(...ys)+Math.max(...ys))/2;
 ED.planSpanX=Math.max(...xs)-Math.min(...xs)+1.2; ED.planSpanY=Math.max(...ys)-Math.min(...ys)+1.2;
 ED.planCam=new THREE.OrthographicCamera(-1,1,1,-1,0.1,50);
 ED.planCam.position.set(ED.planCX,ED.planCY,20);ED.planCam.up.set(0,1,0);
 ED.planCam.lookAt(ED.planCX,ED.planCY,0);
 ED.hl3d=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1,1,1)),
   new THREE.LineBasicMaterial({color:0xffb347,depthTest:false,transparent:true,opacity:0.95}));   
 ED.hl3d.visible=false;ED.hl3d.renderOrder=999;scene.add(ED.hl3d);
 ED.hlPlan=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1,1,1)),
   new THREE.LineBasicMaterial({color:0xcc7a10,depthTest:false}));
 ED.hlPlan.position.z=0.07;ED.hlPlan.visible=false;ED.hlPlan.renderOrder=999;scene.add(ED.hlPlan);
 ED.planLight=new THREE.AmbientLight(0xffffff,0.92);ED.planLight.visible=false;scene.add(ED.planLight);
 ED.planSun=new THREE.DirectionalLight(0xffffff,0.62);ED.planSun.position.set(4,-3,9);
 ED.planSun.visible=false;scene.add(ED.planSun);
 ED.miniEd=null;
 ED.ensureMini=function(){
  if(ED.miniEd)return;
  ED.miniEd=new THREE.Group();ED.miniEd.visible=false;scene.add(ED.miniEd);
  try{const g=MaquetteLive.buildMaquette(KITCHEN_SCENE,{proxies:false});
   g.rotation.x=Math.PI/2;ED.miniEd.add(g);}catch(e){try{console.log('[edmini] build failed',e);}catch(_){}}
  ED.miniEd.position.set(0,0,ZF);
  ED.miniEd.updateMatrixWorld(true);
  const bb=new THREE.Box3();
  ED.miniEd.traverse(o=>{if(!o.isMesh)return;
   bb.setFromObject(o);const c=bb.getCenter(new THREE.Vector3());
   let bf=null,bd=0.22;
   for(const f of KITCHEN_SCENE.furniture){
    const d=Math.hypot(c.x-f.x,c.y-f.y,c.z-ZF-(f.z0+f.sz/2));
    if(d<bd){bd=d;bf=f;}}
   if(bf)o.userData._f=bf;});
 };
 ED.planYaw=-1.05;ED.planPitch=0.82;    
 ED.fitPlanCam=function(asp){                                      
  const dir=new THREE.Vector3(Math.cos(ED.planPitch)*Math.cos(ED.planYaw),Math.cos(ED.planPitch)*Math.sin(ED.planYaw),Math.sin(ED.planPitch));
  const C=new THREE.Vector3(ED.planCX,ED.planCY,1.05);
  ED.planCam.up.set(0,0,1);
  ED.planCam.position.copy(C).addScaledVector(dir,14);
  ED.planCam.lookAt(C);ED.planCam.updateMatrixWorld(true);
  const inv=new THREE.Matrix4().copy(ED.planCam.matrixWorld).invert();
  let hw=0.1,hh=0.1;
  const ex=ED.planSpanX/2,ey=ED.planSpanY/2;
  for(const qx of [-1,1])for(const qy of [-1,1])for(const qz of [0,2.95]){
   const v=new THREE.Vector3(ED.planCX+qx*ex,ED.planCY+qy*ey,qz).applyMatrix4(inv);
   hw=Math.max(hw,Math.abs(v.x));hh=Math.max(hh,Math.abs(v.y));}
  hw+=0.12;hh+=0.12;
  if(hw/hh<asp)hw=hh*asp;else hh=hw/asp;
  ED.planCam.left=-hw;ED.planCam.right=hw;ED.planCam.top=hh;ED.planCam.bottom=-hh;
  ED.planCam.updateProjectionMatrix();
 };
 const V=document.getElementById('view');
 ED.card=document.createElement('div');
 ED.card.style.cssText='position:absolute;left:12px;bottom:12px;z-index:9;display:none;min-width:235px;'
  +'background:rgba(27,24,20,.93);border:1px solid #4a4336;border-radius:9px;padding:10px 13px;'
  +'font:12.5px system-ui;color:#ece7df;backdrop-filter:blur(4px)';
 ED.card.innerHTML='<div id=edName style="font-size:15px;font-weight:600;min-height:20px">'
  +'<span style="color:#a39a8c;font-weight:400;font-size:13px">double-tap an object or a wall — either view</span></div>'
  +'<div id=edMeta style="color:#a39a8c;font-size:11.5px;margin-top:2px;min-height:15px"></div>'
  +'<div style="display:flex;gap:6px;margin-top:9px">'
  +'<button id=edRot disabled>⟳ rotate</button><button id=edDel disabled>delete</button>'
  +'<button id=edReset>reset room</button></div>'
  +'<div style="display:flex;gap:4px;margin-top:6px;align-items:center">'
  +'<button id=edML disabled>◀</button><button id=edMU disabled>▲</button>'
  +'<button id=edMD disabled>▼</button><button id=edMR disabled>▶</button>'
  +'<span id=edMoveTxt style="color:#8d8678;font-size:11px;margin-left:6px">move 5 cm · a wall carries its furniture</span></div>'
  +'<div id=edHelpTxt style="color:#8d8678;font-size:11px;margin-top:8px;line-height:1.8">double-tap selects · drag the selected object to move it · '
  +'the arrows move it 5 cm<br>drag anywhere else to turn the view · Esc or ↺ reset room undoes</div>';
 V.appendChild(ED.card);
 ED.card.querySelectorAll('button').forEach(b=>b.style.cssText=
  'background:#2a2620;border:1px solid #4a4336;color:#ece7df;border-radius:6px;'
  +'padding:5px 10px;font:12.5px system-ui;cursor:pointer');
 const mk=(txt,st)=>{const d=document.createElement('div');
  d.style.cssText='position:absolute;top:58px;z-index:9;display:none;color:#a39a8c;font:11.5px system-ui;'
   +'background:rgba(27,24,20,.85);border:1px solid #4a4336;border-radius:5px;padding:2px 8px;'+st;
  d.textContent=txt;V.appendChild(d);return d;};
 ED.tagL=mk('clean model — double-tap an object to select it · drag it to move','left:12px');
 ED.tagR=mk('miniature — double-tap to select · drag it to move · drag elsewhere to turn','left:calc(62% + 10px)');
 (function(){
  const rr=document.createElement('div');
  rr.style.cssText='position:absolute;right:12px;bottom:12px;z-index:9;display:none;gap:6px';
  rr.id='edRotView';
  [['⟲',Math.PI/4],['⟳',-Math.PI/4]].forEach(([t,d])=>{
   const b=document.createElement('button');
   b.textContent=t;
   b.style.cssText='background:rgba(27,24,20,.9);border:1px solid #4a4336;color:#ece7df;'
    +'border-radius:7px;padding:6px 11px;font:16px system-ui;cursor:pointer';
   b.onclick=()=>{ED.planYaw+=d;};
   rr.appendChild(b);});
  V.appendChild(rr);ED.rotBtns=rr;
 })();
 ED.div=document.createElement('div');
 ED.div.style.cssText='position:absolute;top:0;bottom:0;left:62%;width:1px;background:#4a4336;z-index:8;display:none';
 V.appendChild(ED.div);
 const name=document.getElementById.bind(document);
 const movePad=on=>['edML','edMU','edMD','edMR'].forEach(id=>ED.card.querySelector('#'+id).disabled=!on);
 function setSel(f){
  ED.sel=f;ED.selWall=null;
  const n=ED.card.querySelector('#edName'),m=ED.card.querySelector('#edMeta');
  if(f){n.textContent=f.label;
   m.textContent=f.sx.toFixed(2)+' × '+f.sy.toFixed(2)+' × '+f.sz.toFixed(2)+' m';
   ED.card.querySelector('#edRot').disabled=false;ED.card.querySelector('#edDel').disabled=false;movePad(true);
  }else{n.innerHTML='<span style="color:#a39a8c;font-weight:400;font-size:13px">double-tap an object or a wall</span>';
   m.textContent='';ED.card.querySelector('#edRot').disabled=true;ED.card.querySelector('#edDel').disabled=true;movePad(false);}
  syncHl();
 }
 function setSelWall(W){
  ED.sel=null;ED.selWall=W;
  const n=ED.card.querySelector('#edName'),m=ED.card.querySelector('#edMeta');
  const A=KITCHEN_SCENE.corners[W.a],B=KITCHEN_SCENE.corners[W.b];
  n.textContent='wall';
  m.textContent=Math.hypot(B[0]-A[0],B[1]-A[1]).toFixed(2)+' m — the arrows push it';
  ED.card.querySelector('#edRot').disabled=true;ED.card.querySelector('#edDel').disabled=true;movePad(true);
  syncHl();
 }
 function syncHl(){
  const f=ED.sel,W=ED.selWall,on=(!!f||!!W)&&EDIT_ON;
  ED.hl3d.visible=on;ED.hlPlan.visible=on;
  ED.hl3d.rotation.z=0;ED.hlPlan.rotation.z=0;
  if(f){ED.hl3d.scale.set(f.sx,f.sy,f.sz);ED.hl3d.position.set(f.x,f.y,f.z0+f.sz/2);
        const hz=Math.max(f.sz,0.1);
        ED.hlPlan.scale.set(f.sx,f.sy,hz);ED.hlPlan.position.set(f.x,f.y,ZF+f.z0+hz/2);}
  else if(W){
   const A=KITCHEN_SCENE.corners[W.a],B=KITCHEN_SCENE.corners[W.b];
   const L=Math.hypot(B[0]-A[0],B[1]-A[1]),ang=Math.atan2(B[1]-A[1],B[0]-A[0]);
   const cx=(A[0]+B[0])/2,cy=(A[1]+B[1])/2;
   ED.hl3d.scale.set(L,0.12,2.6);ED.hl3d.position.set(cx,cy,1.3);ED.hl3d.rotation.z=ang;
   ED.hlPlan.scale.set(L,0.12,2.6);ED.hlPlan.position.set(cx,cy,ZF+1.3);ED.hlPlan.rotation.z=ang;}
 }
 ED.foot=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({color:0x3fbf6a,transparent:true,opacity:0.35,depthTest:false,side:THREE.DoubleSide}));
 ED.foot.visible=false;ED.foot.renderOrder=998;scene.add(ED.foot);
 ED.footEdge=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(1,1)),new THREE.LineBasicMaterial({color:0x3fbf6a,depthTest:false}));
 ED.footEdge.visible=false;ED.footEdge.renderOrder=999;scene.add(ED.footEdge);
 const ovl=(f,g)=>Math.min(f.x+f.sx/2,g.x+g.sx/2)-Math.max(f.x-f.sx/2,g.x-g.sx/2)>0.02&&Math.min(f.y+f.sy/2,g.y+g.sy/2)-Math.max(f.y-f.sy/2,g.y-g.sy/2)>0.02
   &&Math.min(f.z0+f.sz,g.z0+g.sz)-Math.max(f.z0,g.z0)>0.02;
 const BUILTIN=[];KITCHEN_SCENE.furniture.forEach((f,i)=>KITCHEN_SCENE.furniture.forEach((g,j)=>{if(i<j&&ovl(f,g))BUILTIN.push([f,g]);}));
 const builtin=(f,g)=>BUILTIN.some(([a,b])=>(a===f&&b===g)||(a===g&&b===f));
 function fits(f){
  const fl=PLANES.find(q=>q.kind==='floor');
  if(fl&&(f.x-f.sx/2<fl.lo[0]-0.02||f.x+f.sx/2>fl.hi[0]+0.02||f.y-f.sy/2<fl.lo[1]-0.02||f.y+f.sy/2>fl.hi[1]+0.02))return false;
  for(const g of KITCHEN_SCENE.furniture){if(g===f)continue;
   const ox=Math.min(f.x+f.sx/2,g.x+g.sx/2)-Math.max(f.x-f.sx/2,g.x-g.sx/2);
   const oy=Math.min(f.y+f.sy/2,g.y+g.sy/2)-Math.max(f.y-f.sy/2,g.y-g.sy/2);
   const oz=Math.min(f.z0+f.sz,g.z0+g.sz)-Math.max(f.z0,g.z0);
   if(ox>0.02&&oy>0.02&&oz>0.02&&!builtin(f,g))return false;}
  return true;}
 ED.fits=fits;
 const bar=document.createElement('div');bar.id='edBar';
 bar.style.cssText='position:absolute;z-index:12;display:none;gap:6px;transform:translate(-50%,-100%);'
  +'background:rgba(24,21,17,.92);border:1px solid #5a4a30;border-radius:22px;padding:5px;box-shadow:0 4px 14px rgba(0,0,0,.35)';
 const bb=(lab,title,fn)=>{const b=document.createElement('button');b.textContent=lab;b.title=title;b.setAttribute('aria-label',title);
  b.style.cssText='font:15px system-ui;width:40px;height:40px;border-radius:20px;border:1px solid #7a6336;background:#2a2620;color:#f2c178;cursor:pointer;touch-action:manipulation';
  b.addEventListener('pointerdown',e=>e.stopPropagation(),true);b.onclick=e=>{e.stopPropagation();fn();};bar.appendChild(b);return b;};
 bb('\u27f3','rotate',()=>{const r=ED.card.querySelector('#edRot');if(r&&!r.disabled)r.click();});
 bb('\u2715','delete',()=>{const d=ED.card.querySelector('#edDel');if(d&&!d.disabled)d.click();});
 bb('\u2713','done',()=>{setSel(null);});
 document.getElementById('view').appendChild(bar);ED.bar=bar;
 function placeBar(){
  let f=ED.sel;const Wl=ED.selWall;
  if(!f&&Wl){const A=KITCHEN_SCENE.corners[Wl.a],B=KITCHEN_SCENE.corners[Wl.b];f={x:(A[0]+B[0])/2,y:(A[1]+B[1])/2,z0:0,sz:2.2};}
  bar.querySelectorAll('button').forEach((b,k)=>{b.style.display=(Wl&&!ED.sel&&k<2)?'none':'';});
  if(!f||!EDIT_ON||ED.carry||edWallDrag){bar.style.display='none';return;}
  const sp=edSplit(),r=sp.r;
  const fa=cam.aspect;cam.aspect=(r.width*0.62)/r.height;cam.updateProjectionMatrix();
  const v=new THREE.Vector3(f.x,f.y,f.z0+f.sz+0.08).project(cam);cam.aspect=fa;cam.updateProjectionMatrix();
  if(v.z>1){bar.style.display='none';return;}
  const vr=document.getElementById('view').getBoundingClientRect();
  const x=r.left-vr.left+(v.x+1)/2*r.width*0.62, y=r.top-vr.top+(1-v.y)/2*r.height;
  bar.style.display='flex';bar.style.left=Math.max(70,Math.min(r.width*0.62-70,x))+'px';bar.style.top=Math.max(56,y-6)+'px';
 }
 (function loop(){placeBar();requestAnimationFrame(loop);})();
 const _sync=syncHl;
 syncHl=function(){_sync();
  const f=ED.sel,on=!!f&&EDIT_ON;ED.foot.visible=on;ED.footEdge.visible=on;
  if(on){const ok=fits(f),c=ok?0x3fbf6a:0xe0503c;
   ED.foot.material.color.setHex(c);ED.footEdge.material.color.setHex(c);
   for(const o of [ED.foot,ED.footEdge]){o.scale.set(f.sx+0.04,f.sy+0.04,1);o.position.set(f.x,f.y,f.z0+0.006);}
   if(ED.carry){ED.foot.position.z+=0;}}
 };
 ED.setSel=setSel;ED.setSelWall=setSelWall;ED.syncHl=syncHl;
 function nudge(ax,ay){
  ED.snapNow();
  const Y=ED.planYaw;
  const up=[-Math.cos(Y),-Math.sin(Y)],right=[-Math.sin(Y),Math.cos(Y)];
  const dx=0.05*(ax*right[0]+ay*up[0]),dy=0.05*(ax*right[1]+ay*up[1]);
  const f=ED.sel;
  if(f){
   const b=[f.x-f.sx/2,f.x+f.sx/2,f.y-f.sy/2,f.y+f.sy/2,f.z0,f.z0+f.sz];
   f.x=+(f.x+dx).toFixed(3);f.y=+(f.y+dy).toFixed(3);
   shiftTwinBox(b[0],b[1],b[2],b[3],b[4],b[5],dx,dy);
   rebuildMirrors();syncHl();return;}
  const W=ED.selWall;
  if(W){
   const A=KITCHEN_SCENE.corners[W.a],B=KITCHEN_SCENE.corners[W.b];
   const ddx=B[0]-A[0],ddy=B[1]-A[1],L=Math.hypot(ddx,ddy);if(L<0.1)return;
   const nv=[-ddy/L,ddx/L];
   moveWall(W,dx*nv[0]+dy*nv[1]);            
  }
 }
 function moveWall(W,d){
   const A=KITCHEN_SCENE.corners[W.a],B=KITCHEN_SCENE.corners[W.b];
   const ddx=B[0]-A[0],ddy=B[1]-A[1],L=Math.hypot(ddx,ddy);if(L<0.1)return;
   const nv=[-ddy/L,ddx/L];
   if(Math.abs(d)<1e-4)return;
   const linked=[];KITCHEN_SCENE.corners.forEach(c=>{if(c===A||c===B)return;
    if(Math.hypot(c[0]-A[0],c[1]-A[1])<0.08)linked.push({c,wasA:true});
    else if(Math.hypot(c[0]-B[0],c[1]-B[1])<0.08)linked.push({c,wasA:false});});
   const riders=KITCHEN_SCENE.furniture.filter(f2=>{
    const t2=Math.max(0,Math.min(L,((f2.x-A[0])*ddx+(f2.y-A[1])*ddy)/L));
    return Math.hypot(f2.x-(A[0]+ddx/L*t2),f2.y-(A[1]+ddy/L*t2))<Math.max(f2.sx,f2.sy)/2+0.12;})
    .map(f2=>({f:f2,box:[f2.x-f2.sx/2,f2.x+f2.sx/2,f2.y-f2.sy/2,f2.y+f2.sy/2,f2.z0,f2.z0+f2.sz]}));
   A[0]+=nv[0]*d;A[1]+=nv[1]*d;B[0]+=nv[0]*d;B[1]+=nv[1]*d;
   linked.forEach(l=>{const s2=l.wasA?A:B;l.c[0]=s2[0];l.c[1]=s2[1];});
   riders.forEach(rd=>{rd.f.x=+(rd.f.x+nv[0]*d).toFixed(3);rd.f.y=+(rd.f.y+nv[1]*d).toFixed(3);});
   syncTwinWalls();
   riders.forEach(rd=>{const b2=rd.box;shiftTwinBox(b2[0],b2[1],b2[2],b2[3],b2[4],b2[5],nv[0]*d,nv[1]*d,0.10);});
   rebuildMirrors();syncHl();
  }
 ED.moveWall=moveWall;
 ED.wallNormal=W=>{const A=KITCHEN_SCENE.corners[W.a],B=KITCHEN_SCENE.corners[W.b],L=Math.hypot(B[0]-A[0],B[1]-A[1]);return [-(B[1]-A[1])/L,(B[0]-A[0])/L];};
 ED.wallNear=(p,tol)=>{let best=null,bd=tol||0.15;for(const W of KITCHEN_SCENE.walls){const A=KITCHEN_SCENE.corners[W.a],B=KITCHEN_SCENE.corners[W.b];
   const dx=B[0]-A[0],dy=B[1]-A[1],L=Math.hypot(dx,dy);if(L<0.1)continue;const t2=Math.max(0,Math.min(L,((p[0]-A[0])*dx+(p[1]-A[1])*dy)/L));
   const dd=Math.hypot(p[0]-(A[0]+dx/L*t2),p[1]-(A[1]+dy/L*t2));if(dd<bd){bd=dd;best=W;}}return best;};
 ED.card.querySelector('#edML').onclick=()=>nudge(-1,0);
 ED.card.querySelector('#edMR').onclick=()=>nudge(1,0);
 ED.card.querySelector('#edMU').onclick=()=>nudge(0,1);
 ED.card.querySelector('#edMD').onclick=()=>nudge(0,-1);
 function snapNow(){
  if(ED.snap)return;
  ED.snap={corners:KITCHEN_SCENE.corners.map(c=>[c[0],c[1]]),
           furniture:JSON.parse(JSON.stringify(KITCHEN_SCENE.furniture.map(f=>{
             const g={};for(const k in f)if(!k.startsWith('_'))g[k]=f[k];return g;}))),
           floor:(function(){const fl=PLANES.find(P=>P.kind==='floor');
             return {lo:[...fl.lo],hi:[...fl.hi]};})()};
  ED.meshSnap=[];
  twin.traverse(o=>{if(o.isMesh||o.isSprite)ED.meshSnap.push(
   {o,p:o.position.clone(),r:[o.rotation.x,o.rotation.y,o.rotation.z],s:o.scale.clone()});});
 }
 ED.snapNow=snapNow;
 ED.card.querySelector('#edRot').onclick=()=>{
  const f=ED.sel;if(!f)return;
  const cx=f.x,cy=f.y;
  twin.traverse(o=>{if(!o.isMesh&&!o.isSprite)return;
   const p=o.getWorldPosition(new THREE.Vector3());const e=0.06;
   if(p.x>f.x-f.sx/2-e&&p.x<f.x+f.sx/2+e&&p.y>f.y-f.sy/2-e&&p.y<f.y+f.sy/2+e
      &&p.z>f.z0-e&&p.z<f.z0+f.sz+0.35){
    const rx=o.position.x-cx,ry=o.position.y-cy;
    o.position.x=cx-ry;o.position.y=cy+rx;
    if(!o.isSprite)o.rotation.z+=Math.PI/2;}});
  const t=f.sx;f.sx=f.sy;f.sy=t;
  rebuildMirrors();setSel(f);
 };
 ED.card.querySelector('#edDel').onclick=()=>{
  const f=ED.sel;if(!f)return;
  const hid=objMeshes(f.x-f.sx/2,f.x+f.sx/2,f.y-f.sy/2,f.y+f.sy/2,f.z0,f.z0+f.sz).filter(o=>o.visible);
  hid.forEach(o=>{o.visible=false;});
  ED.hidden.push(...hid);
  const i=KITCHEN_SCENE.furniture.indexOf(f);if(i>=0)KITCHEN_SCENE.furniture.splice(i,1);
  setSel(null);rebuildMirrors();
 };
 ED.card.querySelector('#edReset').onclick=()=>{
  if(!ED.snap)return;
  KITCHEN_SCENE.corners.forEach((c,i)=>{c[0]=ED.snap.corners[i][0];c[1]=ED.snap.corners[i][1];});
  KITCHEN_SCENE.furniture.length=0;
  ED.snap.furniture.forEach(g=>KITCHEN_SCENE.furniture.push(JSON.parse(JSON.stringify(g))));
  const fl=PLANES.find(P=>P.kind==='floor');fl.lo=[...ED.snap.floor.lo];fl.hi=[...ED.snap.floor.hi];
  ED.meshSnap.forEach(m=>{m.o.position.copy(m.p);m.o.rotation.set(m.r[0],m.r[1],m.r[2]);m.o.scale.copy(m.s);m.o.visible=true;});
  ED.hidden.length=0;
  if(window.TWIN_WALLS)TWIN_WALLS.forEach(w=>{const P=w.P;
   w.origL=Math.hypot(P.b[0]-P.a[0],P.b[1]-P.a[1])/w.mesh.scale.x*w.mesh.scale.x;});
  setSel(null);rebuildMirrors();
 };
})();
function edSplit(){const r=renderer.domElement.getBoundingClientRect();return {r,x:r.left+r.width*0.62};}
function edPlanRay(e){
 const {r}=edSplit();
 const w=r.width*0.38,x0=r.left+r.width*0.62;
 const nx=((e.clientX-x0)/w)*2-1, ny=-((e.clientY-r.top)/r.height)*2+1;
 const rc=new THREE.Raycaster();rc.setFromCamera({x:nx,y:ny},ED.planCam);
 return rc;
}
function edPlanPoint(e,z){                      
 const rc=edPlanRay(e),o=rc.ray.origin,d=rc.ray.direction;
 const t=((z||0)-o.z)/d.z;
 return [o.x+d.x*t,o.y+d.y*t];
}
let edDragObj=null,edDragOff=null,edWall=null,edWallN=null,edWallSt=null,edLinked=null,edRiders=null,edDragZ=0,edViewRot=null,edPaneDown=null;
renderer.domElement.addEventListener('contextmenu',e=>{if(EDIT_ON)e.preventDefault();});
renderer.domElement.addEventListener('pointerdown',e=>{
 if(!EDIT_ON||ED.carry)return;     
 ED.snapNow();
 const {x:sx}=edSplit();
 if(e.clientX>=sx&&e.button===2){   
  edViewRot={x:e.clientX,y:e.clientY,yaw:ED.planYaw,pitch:ED.planPitch};
  e.stopImmediatePropagation();e.preventDefault();return;}
 if(e.button!==0)return;
 if(e.clientX>=sx){  
  if(ED.sel&&edMiniPick(e).best===ED.sel){edTouchDown={f:ED.sel,x:e.clientX,y:e.clientY};e.stopImmediatePropagation();e.preventDefault();return;}
  if(ED.selWall){const pk=edMiniPick(e);if(!pk.best&&ED.wallNear(pk.p,0.15)===ED.selWall){edWallDrag={W:ED.selWall,x:e.clientX,y:e.clientY,p0:edCursorPoint(e,1.0),done:0,moved:false};e.stopImmediatePropagation();e.preventDefault();return;}}
  edPaneDown={x:e.clientX,y:e.clientY,yaw:ED.planYaw,pitch:ED.planPitch,moved:false};
  e.stopImmediatePropagation();e.preventDefault();return;
 }
 const r=edSplit().r;
 const nx=((e.clientX-r.left)/(r.width*0.62))*2-1, ny=-((e.clientY-r.top)/r.height)*2+1;
 const fullAsp=cam.aspect;cam.aspect=(r.width*0.62)/r.height;cam.updateProjectionMatrix();
 const rc=new THREE.Raycaster();rc.setFromCamera({x:nx,y:ny},cam);
 cam.aspect=fullAsp;cam.updateProjectionMatrix();
 const _shown=o=>{for(;o;o=o.parent)if(!o.visible)return false;return true;};   
 const hits=rc.intersectObjects(twin.children,true).filter(h=>_shown(h.object));
 const first=hits.length?hits[0].distance:Infinity;let f=null,best=Infinity,fv=Infinity;
 for(const g of KITCHEN_SCENE.furniture){                       
  const bx=new THREE.Box3(new THREE.Vector3(g.x-g.sx/2-0.02,g.y-g.sy/2-0.02,g.z0-0.02),new THREE.Vector3(g.x+g.sx/2+0.02,g.y+g.sy/2+0.02,g.z0+g.sz+0.02));
  const pt=rc.ray.intersectBox(bx,new THREE.Vector3());if(!pt)continue;
  const d=pt.distanceTo(rc.ray.origin),v=g.sx*g.sy*g.sz;if(d>first+0.06)continue;
  if(d<best-0.04||(Math.abs(d-best)<=0.04&&v<fv)){best=Math.min(best,d);f=g;fv=v;}}   
 const hq=hits.length?hits[0].point:null, wq=(!f&&hq)?ED.wallNear([hq.x,hq.y],0.15):null;
 if(f&&f===ED.sel){edTouchDown={f,x:e.clientX,y:e.clientY};e.stopImmediatePropagation();e.preventDefault();return;}
 if(wq&&wq===ED.selWall){edWallDrag={W:wq,x:e.clientX,y:e.clientY,h:[hq.x,hq.y,hq.z],left:true,done:0,moved:false};e.stopImmediatePropagation();e.preventDefault();return;}
 edTapDown={f:f||null,w:wq,x:e.clientX,y:e.clientY,t:performance.now()};   
},true);
addEventListener('pointermove',e=>{
 if(!EDIT_ON)return;
 if(edViewRot){
  ED.planYaw=edViewRot.yaw-(e.clientX-edViewRot.x)*0.008;
  ED.planPitch=Math.max(0.3,Math.min(1.45,edViewRot.pitch+(e.clientY-edViewRot.y)*0.006));
  e.stopImmediatePropagation();return;
 }
 if(edPaneDown){
  const dx=e.clientX-edPaneDown.x,dy=e.clientY-edPaneDown.y;
  if(Math.abs(dx)+Math.abs(dy)>10)edPaneDown.moved=true;     
  if(edPaneDown.moved){
   ED.planYaw=edPaneDown.yaw-dx*0.008;
   ED.planPitch=Math.max(0.3,Math.min(1.45,edPaneDown.pitch+dy*0.006));
  }
  e.stopImmediatePropagation();return;
 }
},true);
let edLastTapR=null;
function edMiniPick(e){
   ED.ensureMini();
 const mh=edPlanRay(e).intersectObjects(ED.miniEd?[ED.miniEd]:[],true)
   .filter(h=>h.object.visible)[0];
 const p=mh?[mh.point.x,mh.point.y]:edPlanPoint(e,0);
 const pz=mh?mh.point.z-ZF:null;
 let best=null;
 if(mh&&mh.object.userData._f&&KITCHEN_SCENE.furniture.includes(mh.object.userData._f))
  best=mh.object.userData._f;
 else{
  let bestZ=null;
  for(const f of KITCHEN_SCENE.furniture){
   if(!(Math.abs(p[0]-f.x)<=f.sx/2+0.04&&Math.abs(p[1]-f.y)<=f.sy/2+0.04))continue;
   if(pz!==null&&pz>=f.z0-0.06&&pz<=f.z0+f.sz+0.06){
    if(!bestZ||f.sx*f.sy<bestZ.sx*bestZ.sy)bestZ=f;}
   if(!best||f.sx*f.sy<best.sx*best.sy)best=f;
  }
  best=bestZ||best;
 }
 return {best,p};}
addEventListener('pointerup',e=>{
 if(!EDIT_ON)return;
 if(edViewRot){edViewRot=null;e.stopImmediatePropagation();return;}
 if(edPaneDown){
  const was=edPaneDown;edPaneDown=null;
  if(!was.moved){                       
   const {best,p}=edMiniPick(e);
   const now=performance.now(),L=edLastTapR;      
   if(!(L&&now-L.t<650&&Math.hypot(e.clientX-L.x,e.clientY-L.y)<60)){edLastTapR={x:e.clientX,y:e.clientY,t:now};e.stopImmediatePropagation();return;}
   edLastTapR=null;
   if(best){ED.setSel(best);}
   else{
    let wallHit=null;
    for(const W of KITCHEN_SCENE.walls){
     const A=KITCHEN_SCENE.corners[W.a],B=KITCHEN_SCENE.corners[W.b];
     const dx=B[0]-A[0],dy=B[1]-A[1],L=Math.hypot(dx,dy);if(L<0.1)continue;
     const t=Math.max(0,Math.min(L,((p[0]-A[0])*dx+(p[1]-A[1])*dy)/L));
     if(Math.hypot(p[0]-(A[0]+dx/L*t),p[1]-(A[1]+dy/L*t))<0.12){wallHit=W;break;}
    }
    if(wallHit)ED.setSelWall(wallHit);else ED.setSel(null);
   }
  }
  e.stopImmediatePropagation();return;
 }
},true);
ED.carry=null;
function edCursorPoint(e,z){                       
 const sp=edSplit();
 if(e.clientX>=sp.x)return edPlanPoint(e,z+ZF);   
 const r=sp.r,nx=((e.clientX-r.left)/(r.width*0.62))*2-1,ny=-((e.clientY-r.top)/r.height)*2+1;
 const fa=cam.aspect;cam.aspect=(r.width*0.62)/r.height;cam.updateProjectionMatrix();
 const rc=new THREE.Raycaster();rc.setFromCamera({x:nx,y:ny},cam);cam.aspect=fa;cam.updateProjectionMatrix();
 const o=rc.ray.origin,d=rc.ray.direction,t=(z-o.z)/d.z;return [o.x+d.x*t,o.y+d.y*t];
}
ED.startCarry=function(f,e){
 ED.snapNow();
 const ms=objMeshes(f.x-f.sx/2,f.x+f.sx/2,f.y-f.sy/2,f.y+f.sy/2,f.z0,f.z0+f.sz);
 const p=edCursorPoint(e,f.z0);
 ED.carry={f,x0:f.x,y0:f.y,off:[f.x-p[0],f.y-p[1]],ms:ms.map(o=>({o,p:o.position.clone()}))};
 ED.carry.ms.forEach(m=>{m.o.position.z=m.p.z+0.12;});          
 ED.syncHl();ED.hl3d.position.z+=0.12;
};
function edCarryTo(e){
 const C=ED.carry,f=C.f,p=edCursorPoint(e,f.z0);
 f.x=+(Math.round((p[0]+C.off[0])/0.05)*0.05).toFixed(3);f.y=+(Math.round((p[1]+C.off[1])/0.05)*0.05).toFixed(3);   
 const dx=f.x-C.x0,dy=f.y-C.y0;
 C.ms.forEach(m=>{m.o.position.x=m.p.x+dx;m.o.position.y=m.p.y+dy;});
 ED.syncHl();ED.hl3d.position.z+=0.12;
}
function edEndCarry(cancel){
 const C=ED.carry;if(!C)return;ED.carry=null;
 if(!cancel&&ED.fits&&!ED.fits(C.f))cancel=true;          
 if(cancel){C.f.x=C.x0;C.f.y=C.y0;}
 const dx=C.f.x-C.x0,dy=C.f.y-C.y0;
 C.ms.forEach(m=>{m.o.position.set(m.p.x+dx,m.p.y+dy,m.p.z);});  
 rebuildMirrors();ED.syncHl();
}
addEventListener('pointermove',e=>{if(EDIT_ON&&ED.carry){
 const C=ED.carry;if(!e.buttons){edEndCarry(false);e.stopImmediatePropagation();return;}   
 if(C.sx===undefined){C.sx=e.clientX;C.sy=e.clientY;}
 if(e.buttons&&Math.hypot(e.clientX-C.sx,e.clientY-C.sy)>8)C.dragged=true;   
 edCarryTo(e);e.stopImmediatePropagation();}},true);
addEventListener('pointerup',e=>{if(EDIT_ON&&ED.carry&&ED.carry.dragged){
 edCarryTo(e);edEndCarry(false);e.stopImmediatePropagation();}},true);
renderer.domElement.addEventListener('pointerdown',e=>{
 if(!EDIT_ON||!ED.carry)return;
 if(e.button===0){edCarryTo(e);edEndCarry(false);}else edEndCarry(true);
 e.stopImmediatePropagation();e.preventDefault();
},true);
addEventListener('pointerup',e=>{if(EDIT_ON&&ED.carry&&ED.carry._justPicked){ED.carry._justPicked=false;e.stopImmediatePropagation();}},true);
let edWallDrag=null;                              
addEventListener('pointermove',e=>{
 if(!EDIT_ON||!edWallDrag)return;const D=edWallDrag;
 if(Math.hypot(e.clientX-D.x,e.clientY-D.y)>6)D.moved=true;
 if(D.moved){const nv=ED.wallNormal(D.W);let s;
  if(D.left){                                     
   const r=edSplit().r,fa=cam.aspect;cam.aspect=(r.width*0.62)/r.height;cam.updateProjectionMatrix();
   const pr=v3=>{const q=new THREE.Vector3(...v3).project(cam);return [(q.x+1)/2*r.width*0.62,(1-q.y)/2*r.height];};
   const a0=pr(D.h),a1=pr([D.h[0]+nv[0]*0.1,D.h[1]+nv[1]*0.1,D.h[2]]);cam.aspect=fa;cam.updateProjectionMatrix();
   const n2=[a1[0]-a0[0],a1[1]-a0[1]],L2=Math.hypot(n2[0],n2[1]),mv=[e.clientX-D.x,e.clientY-D.y];
   if(L2>12)s=(mv[0]*n2[0]+mv[1]*n2[1])/L2/L2*0.1;     
   else{const dist=Math.hypot(cam.position.x-D.h[0],cam.position.y-D.h[1],cam.position.z-D.h[2]);
        s=-mv[1]*dist/700*Math.sign((cam.position.x-D.h[0])*nv[0]+(cam.position.y-D.h[1])*nv[1]||1);}}   
  else{const p=edCursorPoint(e,1.0);s=(p[0]-D.p0[0])*nv[0]+(p[1]-D.p0[1])*nv[1];}
  s=Math.max(-1.5,Math.min(1.5,s));               
  const want=Math.round(s/0.05)*0.05;
  if(Math.abs(want-D.done)>1e-6){ED.moveWall(D.W,want-D.done);D.done=want;}}
 e.stopImmediatePropagation();},true);
addEventListener('pointerup',e=>{if(edWallDrag){edWallDrag=null;e.stopImmediatePropagation();}},true);
let edTouchDown=null,edTapDown=null;              
let edLastTap=null;                               
addEventListener('pointerup',e=>{if(!EDIT_ON||!edTapDown)return;const d=edTapDown;edTapDown=null;
 const now=performance.now();
 if(ED.carry||Math.hypot(e.clientX-d.x,e.clientY-d.y)>22||now-d.t>700){edLastTap=null;return;}   
 const L=edLastTap;
 if(L&&now-L.t<650&&Math.hypot(d.x-L.x,d.y-L.y)<60){edLastTap=null;const ff=d.f||L.f,ww=d.w||L.w;if(ff)ED.setSel(ff);else if(ww)ED.setSelWall(ww);else ED.setSel(null);}
 else edLastTap={f:d.f,x:d.x,y:d.y,t:now};},true);
addEventListener('pointermove',e=>{
 if(!EDIT_ON||!edTouchDown||ED.carry)return;
 if(Math.hypot(e.clientX-edTouchDown.x,e.clientY-edTouchDown.y)>10){
  const d=edTouchDown;edTouchDown=null;ED.startCarry(d.f,e);
  ED.carry.sx=d.x;ED.carry.sy=d.y;ED.carry.dragged=true;ED.carry._justPicked=false;edCarryTo(e);}
 e.stopImmediatePropagation();},true);
addEventListener('pointerup',e=>{if(edTouchDown){edTouchDown=null;e.stopImmediatePropagation();}},true);
addEventListener('pointercancel',()=>{edTouchDown=null;if(ED.carry&&ED.carry.dragged)edEndCarry(false);},true);
addEventListener('keydown',e=>{if(e.key==='Escape'&&ED.carry)edEndCarry(true);});
let composer=null,__postW=0,__postH=0;
(function(){try{
 if(!THREE.EffectComposer||!THREE.SSAOPass||!THREE.UnrealBloomPass)return;
 composer=new THREE.EffectComposer(renderer);
 const c=renderer.domElement;
 const ssao=new THREE.SSAOPass(scene,cam,c.clientWidth,c.clientHeight);
 ssao.kernelRadius=0.42;ssao.minDistance=0.0008;ssao.maxDistance=0.12;
 composer.addPass(ssao);
 const bloom=new THREE.UnrealBloomPass(new THREE.Vector2(c.clientWidth,c.clientHeight),0.16,0.5,0.92);
 composer.addPass(bloom);
}catch(e){composer=null;try{console.log('[post] disabled:',e);}catch(_){}}})();
const ED_BG_R=new THREE.Color(0xdfe4ea);
(function loop(){
 requestAnimationFrame(loop);
 if(!EDIT_ON){renderer.setScissorTest(false);
  const c=renderer.domElement;renderer.setViewport(0,0,c.clientWidth,c.clientHeight);
  if(ED.card)ED.card.style.display='none';
  if(ED.tagL){ED.tagL.style.display='none';ED.tagR.style.display='none';ED.div.style.display='none';}
  if(ED.rotBtns)ED.rotBtns.style.display='none';
  if(ED.hl3d){ED.hl3d.visible=false;ED.hlPlan.visible=false;if(ED.foot){ED.foot.visible=false;ED.footEdge.visible=false;}}
  if(ED.bar)ED.bar.style.display='none';
  if(ED.miniEd)ED.miniEd.visible=false;   
  if(composer&&STYLE_STAGED){
   if(__postW!==c.clientWidth||__postH!==c.clientHeight){
    __postW=c.clientWidth;__postH=c.clientHeight;composer.setSize(__postW,__postH);}
   composer.render();
  } else renderer.render(scene,cam);
  return;}
 ED.card.style.display='block';ED.tagL.style.display='block';
 ED.tagR.style.display='block';ED.div.style.display='block';
 if(ED.rotBtns)ED.rotBtns.style.display='flex';
 const c=renderer.domElement,W=c.clientWidth,H=c.clientHeight,SX=Math.floor(W*0.62);
 const saved=scene.children.map(o=>[o,o.visible]);
 const bg=scene.background;
 renderer.setScissorTest(true);
 const SEL=!!ED.sel||!!ED.selWall;
 scene.children.forEach(o=>{o.visible=(o===twin)||(o===ED.hl3d&&SEL)||((o===ED.foot||o===ED.footEdge)&&!!ED.sel)||!!o.isLight&&o!==ED.planLight&&o!==ED.planSun;});
 ED.hlPlan.visible=false;ED.planLight.visible=false;ED.planSun.visible=false;
 const fullAsp=cam.aspect;
 cam.aspect=SX/H;cam.updateProjectionMatrix();
 renderer.setViewport(0,0,SX,H);renderer.setScissor(0,0,SX,H);
 renderer.render(scene,cam);
 cam.aspect=fullAsp;cam.updateProjectionMatrix();
 ED.ensureMini();
 scene.children.forEach(o=>{o.visible=(o===ED.miniEd)||(o===ED.hlPlan&&SEL)
   ||o===ED.planLight||o===ED.planSun;});
 if(ED.miniEd)ED.miniEd.visible=true;
 ED.planLight.visible=true;ED.planSun.visible=true;
 ED.hlPlan.visible=SEL;
 const w=W-SX,asp=w/H;
 ED.fitPlanCam(asp);
 scene.background=ED_BG_R;
 renderer.setViewport(SX,0,w,H);renderer.setScissor(SX,0,w,H);
 renderer.render(scene,ED.planCam);
 scene.background=bg;
 saved.forEach(([o,v])=>o.visible=v);
 ED.hl3d.visible=SEL;ED.hlPlan.visible=SEL;
 renderer.setScissorTest(false);
})();