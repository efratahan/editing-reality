(async function(){
const $=id=>document.getElementById(id);
const coarse=matchMedia('(pointer:coarse)').matches;
if(coarse)$('hint').textContent='drag to turn · pinch to zoom · two fingers to slide';
const S=await (await fetch('scene.json')).json();
const b64=(await (await fetch('cloud.b64.txt')).text()).replace(/\s/g,'');const bin=atob(b64);const u8=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u8[i]=bin.charCodeAt(i);const buf=u8.buffer;
const ortho=await new Promise(r=>{const im=new Image();im.onload=()=>r(im);im.src='ortho.png'});
S.objects.forEach((o,i)=>{o.id=i;o.x0=o.x;o.y0=o.y;o.dead=false});
const NAME={'tree':'tree','car':'car','picnic table':'picnic table','park bench':'bench','small hut':'hut','trash can':'bin?','fire pit':'fire pit','bar counter':'bar counter','large rock':'rock','shade pergola':'shade'};
const cv=$('gl');
const R=new THREE.WebGLRenderer({canvas:cv,antialias:true,preserveDrawingBuffer:true});
R.setPixelRatio(Math.min(devicePixelRatio,2));
const scene=new THREE.Scene();scene.background=new THREE.Color(0x171512);
const cam=new THREE.PerspectiveCamera(50,1,0.1,800);
const V=makeOrbit(cam,cv,{minDist:1,maxDist:300,minPitch:0.016,maxPitch:1.5,toWorld:v=>new THREE.Vector3(v.x,v.z,-v.y),grab:e=>grab3d(e)});
const hemiM=new THREE.HemisphereLight(0xfff4e0,0x5a5040,0.7);scene.add(hemiM);
const sun=new THREE.DirectionalLight(0xffffff,0.75);sun.position.set(30,60,20);scene.add(sun);
const W3=(x,y,z)=>new THREE.Vector3(x,z,-y);           
const n=new Int32Array(buf,0,1)[0];
const h16=new Uint16Array(buf,4,n*3), rgb=new Uint8Array(buf,4+n*6,n*3);
const f16=v=>{const s=(v&0x8000)?-1:1,e=(v>>10)&31,m=v&1023;return e===0?s*m*Math.pow(2,-24):e===31?NaN:s*(1+m/1024)*Math.pow(2,e-15)};
const pos=new Float32Array(n*3),col=new Float32Array(n*3);
for(let i=0;i<n;i++){const x=f16(h16[3*i]),y=f16(h16[3*i+1]),z=f16(h16[3*i+2]);pos[3*i]=x;pos[3*i+1]=z;pos[3*i+2]=-y;
 col[3*i]=rgb[3*i]/255;col[3*i+1]=rgb[3*i+1]/255;col[3*i+2]=rgb[3*i+2]/255}
const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(pos,3));pg.setAttribute('color',new THREE.BufferAttribute(col,3));
const cloud=new THREE.Points(pg,new THREE.PointsMaterial({size:0.16,vertexColors:true,sizeAttenuation:true}));scene.add(cloud);
const path=new THREE.Line(new THREE.BufferGeometry().setFromPoints(S.path.map(p=>W3(p[0],p[1],p[2]))),new THREE.LineBasicMaterial({color:0xff6a4a}));scene.add(path);
const lo=S.ortho_lo,cell=S.cell,[OW,OH]=S.ortho_size;
const mask=document.createElement('canvas');mask.width=OW;mask.height=OH;const mc=mask.getContext('2d');mc.drawImage(ortho,0,0);
const md=mc.getImageData(0,0,OW,OH);for(let i=0;i<md.data.length;i+=4){const a=md.data[i+3]>0?255:0;md.data[i]=md.data[i+1]=md.data[i+2]=a;md.data[i+3]=255}
mc.putImageData(md,0,0);
let EXT=null;{let x0=1e9,x1=-1,y0=1e9,y1=-1;for(let j=0;j<OH;j++)for(let i=0;i<OW;i++)if(md.data[(j*OW+i)*4]>0){if(i<x0)x0=i;if(i>x1)x1=i;if(j<y0)y0=j;if(j>y1)y1=j}
 if(x1>=0)EXT=[lo[0]+x0*cell,lo[1]+(OH-1-y1)*cell,lo[0]+(x1+1)*cell,lo[1]+(OH-y0)*cell]}
let WALK=0;for(let i=1;i<S.path.length;i++)WALK+=Math.hypot(S.path[i][0]-S.path[i-1][0],S.path[i][1]-S.path[i-1][1]);
const mtex=new THREE.CanvasTexture(mask);
const T=S.terrain;
function terrainZ(x,y){const c=(x-lo[0])/T.cell,r=(T.ny-1)-(y-lo[1])/T.cell;const c0=Math.max(0,Math.min(T.nx-2,Math.floor(c))),r0=Math.max(0,Math.min(T.ny-2,Math.floor(r)));
 const fc=Math.min(Math.max(c-c0,0),1),fr=Math.min(Math.max(r-r0,0),1),h=(i,j)=>T.h[i*T.nx+j];
 return (h(r0,c0)*(1-fc)+h(r0,c0+1)*fc)*(1-fr)+(h(r0+1,c0)*(1-fc)+h(r0+1,c0+1)*fc)*fr}
function terrainGeo(){const w=OW*cell,h=OH*cell,g=new THREE.PlaneGeometry(w,h,Math.round(w/0.5),Math.round(h/0.5));const a=g.attributes.position;
 for(let i=0;i<a.count;i++){a.setZ(i,terrainZ(lo[0]+w/2+a.getX(i),lo[1]+h/2+a.getY(i)))}g.computeVertexNormals();return g}
const plate=new THREE.Mesh(terrainGeo(),new THREE.MeshStandardMaterial({color:0x9c9384,alphaMap:mtex,transparent:true,alphaTest:0.5,roughness:0.95}));
plate.rotation.x=-Math.PI/2;plate.position.copy(W3(lo[0]+OW*cell/2,lo[1]+OH*cell/2,0));scene.add(plate);
const otex=new THREE.Texture(ortho);otex.needsUpdate=true;
const photoPlate=new THREE.Mesh(plate.geometry,new THREE.MeshBasicMaterial({map:otex,transparent:true,alphaTest:0.5}));
photoPlate.rotation.x=-Math.PI/2;photoPlate.position.copy(plate.position);photoPlate.position.y=-0.02;scene.add(photoPlate);
const mini=new THREE.Group();scene.add(mini);
const MAT={wood:new THREE.MeshStandardMaterial({color:0xf3eee6,roughness:.8}),leaf:new THREE.MeshStandardMaterial({color:0xf6f2ea,roughness:.9}),
 car:new THREE.MeshStandardMaterial({color:0xfaf7f2,roughness:.5}),sel:new THREE.MeshStandardMaterial({color:0xffb347,roughness:.6})};
const meshOf={};
function build(o){
 const g=new THREE.Group();g.userData.id=o.id;
 if(o.kind==='tree'){
  const tr=new THREE.Mesh(new THREE.CylinderGeometry(0.16,0.24,o.crown_base,10),MAT.wood);tr.position.y=o.crown_base/2;g.add(tr);
  const ch=Math.max(o.top-o.crown_base,1.5);const cr=new THREE.Mesh(new THREE.SphereGeometry(1,20,14),MAT.leaf);
  cr.scale.set(o.r,ch/2,o.r);cr.position.y=o.crown_base+ch/2;g.add(cr);
 }else{
  const b=new THREE.Mesh(new THREE.BoxGeometry(Math.max(o.sx,.2),Math.max(o.sz,.15),Math.max(o.sy,.2)),o.kind==='car'?MAT.car:MAT.wood);b.position.y=Math.max(o.sz,.15)/2;g.add(b);
 }
 g.position.copy(W3(o.x,o.y,o.z0));return g;
}
const PZ=S.plaza;const plazaShape=new THREE.Shape(PZ.poly.map(([x,y])=>new THREE.Vector2(x,y)));
function plazaMesh(mat){const m=new THREE.Mesh(new THREE.ShapeGeometry(plazaShape),mat);m.rotation.x=-Math.PI/2;m.position.y=PZ.z+0.03;m.receiveShadow=true;return m}
mini.add(plazaMesh(new THREE.MeshStandardMaterial({color:0xcfc8bc,roughness:.9,polygonOffset:true,polygonOffsetFactor:-2})));
S.objects.forEach(o=>{const g=build(o);mini.add(g);meshOf[o.id]=g});
function syncMini(){S.objects.forEach(o=>{const cg=typeof cleanOf!=='undefined'&&cleanOf[o.id];if(cg){cg.visible=!o.dead;cg.position.copy(W3(o.x,o.y,o.z0))}
 const g=meshOf[o.id];g.visible=!o.dead;g.position.copy(W3(o.x,o.y,o.z0));
 g.traverse(m=>{if(m.isMesh)m.material=(o.id===SEL)?MAT.sel:(o.kind==='car'?MAT.car:(m.geometry.type==='SphereGeometry'?MAT.leaf:MAT.wood))})})}
let MESH=null,meshLoading=null;
function loadMesh(){if(meshLoading)return meshLoading;meshLoading=fetch('mesh.b64.txt').then(r=>r.text()).then(t=>{
 const bin=atob(t.replace(/\s/g,''));const u8=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u8[i]=bin.charCodeAt(i);
 const dv=new DataView(u8.buffer);const nv=dv.getInt32(0,true),nt=dv.getInt32(4,true);let o=8;
 const h=new Uint16Array(u8.buffer.slice(o,o+nv*6));o+=nv*6;const c=u8.slice(o,o+nv*3);o+=nv*3;const idx=new Uint32Array(u8.buffer.slice(o,o+nt*12));
 const P=new Float32Array(nv*3),C=new Float32Array(nv*3);
 for(let i=0;i<nv;i++){const x=f16(h[3*i]),y=f16(h[3*i+1]),z=f16(h[3*i+2]);P[3*i]=x;P[3*i+1]=z;P[3*i+2]=-y;C[3*i]=c[3*i]/255;C[3*i+1]=c[3*i+1]/255;C[3*i+2]=c[3*i+2]/255}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('color',new THREE.BufferAttribute(C,3));g.setIndex(new THREE.BufferAttribute(idx,1));
 MESH=new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}));MESH.visible=false;scene.add(MESH);return MESH});return meshLoading}
let BIGVIEW='mesh';
function bigShow(){if(MODE!=='big'&&MODE!=='grid'){if(MESH)MESH.visible=false;return}
 const wantMesh=BIGVIEW==='mesh';cloud.visible=(MODE==='big')&&!wantMesh;if(MESH)MESH.visible=(MODE==='big')&&wantMesh;
 if(wantMesh&&!MESH&&MODE==='big'){cloud.visible=true;loadMesh().then(()=>{bigShow()})}}
const pc=$('plan'),px=pc.getContext('2d');
let PV={cx:(lo[0]+OW*cell/2),cy:(lo[1]+OH*cell/2),s:8},SEL=-1,drag=null;
const toScr=(x,y)=>[pc.width/2+(x-PV.cx)*PV.s,pc.height/2-(y-PV.cy)*PV.s];
const toW=(u,v)=>[PV.cx+(u-pc.width/2)/PV.s,PV.cy-(v-pc.height/2)/PV.s];
function fitPlan(){const r=pc.getBoundingClientRect();pc.width=r.width*devicePixelRatio;pc.height=r.height*devicePixelRatio;
 PV.s=Math.min(pc.width/(OW*cell),pc.height/(OH*cell))*0.92}
function drawPlan(){
 px.fillStyle='#1b1916';px.fillRect(0,0,pc.width,pc.height);
 const [u0,v0]=toScr(lo[0],lo[1]+OH*cell);px.imageSmoothingEnabled=true;px.drawImage(ortho,u0,v0,OW*cell*PV.s,OH*cell*PV.s);
 if(SHOWPATH){px.lineWidth=1.5*devicePixelRatio;px.strokeStyle='rgba(255,106,74,.85)';px.beginPath();
 S.path.forEach((p,i)=>{const [u,v]=toScr(p[0],p[1]);i?px.lineTo(u,v):px.moveTo(u,v)});px.stroke();}
 const dpr=devicePixelRatio;
 {px.beginPath();S.plaza.poly.forEach(([x,y],i)=>{const [u,v]=toScr(x,y);i?px.lineTo(u,v):px.moveTo(u,v)});px.closePath();
  px.fillStyle='rgba(200,190,170,.28)';px.fill();px.setLineDash([6*dpr,4*dpr]);px.strokeStyle='rgba(235,225,205,.9)';px.lineWidth=1.4*dpr;px.stroke();px.setLineDash([])}
 px.font=(11*dpr)+'px system-ui';px.textBaseline='alphabetic';
 const taken=[];const free=(x,y,w,h)=>{for(const t of taken)if(x<t[0]+t[2]&&x+w>t[0]&&y<t[1]+t[3]&&y+h>t[1])return false;taken.push([x,y,w,h]);return true};
 const label=(lines,u,v,on,centre)=>{const w=Math.max(...lines.map(l=>px.measureText(l).width))+6*dpr,h=lines.length*13*dpr+4*dpr;
  const x=centre?u-w/2:u,y=centre?v-h/2:v-h;if(!on&&!free(x,y,w,h))return;
  px.fillStyle='rgba(23,21,18,.72)';px.fillRect(x,y,w,h);px.fillStyle=on?'#ffb347':'#efe6d6';
  lines.forEach((l,i)=>px.fillText(l,x+3*dpr,y+(i+1)*13*dpr-1*dpr))};
 const big=PV.s>5*dpr;
 const order=[...S.objects].sort((a,b)=>(a.id===SEL)-(b.id===SEL)||(a.kind==='tree')-(b.kind==='tree'));
 order.forEach(o=>{if(o.dead)return;const on=o.id===SEL;
  px.strokeStyle=on?'#ffb347':(o.kind==='tree'?'rgba(170,220,130,.9)':'rgba(255,240,215,.95)');px.lineWidth=(on?2.5:1.4)*dpr;
  if(o.kind==='tree'){const [u,v]=toScr(o.x,o.y);px.beginPath();px.arc(u,v,o.r*PV.s,0,7);px.stroke();px.fillStyle='rgba(143,191,106,.10)';px.fill()}
  else{const [u,v]=toScr(o.x-o.sx/2,o.y+o.sy/2);px.strokeRect(u,v,o.sx*PV.s,o.sy*PV.s)}});
 if(big){const xs=S.plaza.poly.map(p=>p[0]),ys=S.plaza.poly.map(p=>p[1]);const [u,v]=toScr(Math.min(...xs),Math.min(...ys));
  label(['paved plaza',S.plaza.area.toFixed(0)+' m\u00b2 \u00b7 '+(Math.max(...xs)-Math.min(...xs)).toFixed(1)+' \u00d7 '+(Math.max(...ys)-Math.min(...ys)).toFixed(1)+' m'],u,v+30*dpr,false,false)}
 if(big)order.forEach(o=>{if(o.dead)return;const on=o.id===SEL;
  if(o.kind==='tree'){const [u,v]=toScr(o.x,o.y);label(['tree','\u00d8'+(2*o.r).toFixed(1)+' m \u00b7 '+o.top.toFixed(1)+' m tall'],u,v,on,true)}
  else{const [u,v]=toScr(o.x-o.sx/2,o.y+o.sy/2);label([NAME[o.kind]||o.kind,o.sx.toFixed(1)+' \u00d7 '+o.sy.toFixed(1)+' m, '+o.sz.toFixed(1)+' m high'],u,v-2*dpr,on,false)}});
 if(EXT){const [ua,va]=toScr(EXT[0],EXT[3]),[ub,vb]=toScr(EXT[2],EXT[1]);px.strokeStyle='#ffb347';px.fillStyle='#ffb347';px.lineWidth=1.2*dpr;
  const t=6*dpr,yy=va-14*dpr,xx=ua-14*dpr;
  px.beginPath();px.moveTo(ua,yy);px.lineTo(ub,yy);px.moveTo(ua,yy-t);px.lineTo(ua,yy+t);px.moveTo(ub,yy-t);px.lineTo(ub,yy+t);
  px.moveTo(xx,va);px.lineTo(xx,vb);px.moveTo(xx-t,va);px.lineTo(xx+t,va);px.moveTo(xx-t,vb);px.lineTo(xx+t,vb);px.stroke();
  px.font='600 '+(12*dpr)+'px system-ui';const tw=(EXT[2]-EXT[0]).toFixed(0)+' m';px.fillText(tw,(ua+ub)/2-px.measureText(tw).width/2,yy-5*dpr);
  px.save();px.translate(xx-5*dpr,(va+vb)/2);px.rotate(-Math.PI/2);const th=(EXT[3]-EXT[1]).toFixed(0)+' m';px.fillText(th,-px.measureText(th).width/2,0);px.restore();
  px.font=(11*dpr)+'px system-ui'}
 const L=10*PV.s,u=18*devicePixelRatio,v=pc.height-18*devicePixelRatio;px.strokeStyle='#efe6d6';px.lineWidth=2*devicePixelRatio;
 px.beginPath();px.moveTo(u,v);px.lineTo(u+L,v);px.moveTo(u,v-5*devicePixelRatio);px.lineTo(u,v);px.moveTo(u+L,v-5*devicePixelRatio);px.lineTo(u+L,v);px.stroke();
 px.fillStyle='#efe6d6';px.fillText('10 m',u+L+6*devicePixelRatio,v+3*devicePixelRatio);
}
function hit(u,v){const [x,y]=toW(u,v);let best=-1,bd=1e9;
 S.objects.forEach(o=>{if(o.dead)return;let d;
  if(o.kind==='tree')d=Math.hypot(x-o.x,y-o.y)-o.r;else d=Math.max(Math.abs(x-o.x)-o.sx/2,Math.abs(y-o.y)-o.sy/2);
  const w=o.kind==='tree'?d+0.6:d;if(w<0.4&&w<bd){bd=w;best=o.id}});return best}
let MODE='grid',SHOWPATH=true;const tog=$('tog'),panel=$('panel'),sel=$('sel');
function buttons(list){tog.innerHTML='';list.forEach(([lab,on,fn])=>{const b=document.createElement('button');b.textContent=lab;if(on)b.classList.add('on');
 b.onclick=()=>{fn(b)};tog.appendChild(b)})}
function show(o){panel.innerHTML=o;panel.style.display=o?'block':'none';const h=panel.querySelector('h3');if(h){h.style.cursor='pointer';h.title='fold / unfold';
 h.onclick=()=>{[...panel.children].forEach(c=>{if(c!==h)c.style.display=c.style.display==='none'?'':'none'})}}}
function selCard(){if(MODE!=='edit'||SEL<0){sel.style.display='none';return}
 const o=S.objects[SEL];const sz=o.kind==='tree'?`crown ${(2*o.r).toFixed(1)} m across · ${o.top.toFixed(1)} m tall`:`${o.sx.toFixed(1)} × ${o.sy.toFixed(1)} × ${o.sz.toFixed(1)} m`;
 sel.innerHTML=`<b>${NAME[o.kind]||o.kind}</b><div style="color:#a39a8c">${sz}</div><div class=row><button class=btn id=sDel>delete</button><button class=btn id=sRes>put back</button></div>`;
 sel.style.display='block';$('sDel').onclick=()=>{o.dead=true;SEL=-1;refresh()};$('sRes').onclick=()=>{o.x=o.x0;o.y=o.y0;refresh()}}
function refresh(){syncMini();{const g=SEL>=0&&cleanOf[SEL];selBox.visible=!!(g&&MODE==='edit'&&g.visible);if(selBox.visible)selBox.setFromObject(g)}if(pc.style.display!=='none')drawPlan();selCard()}
function camTo(x,y,z,dist,yaw,pitch){V.set([x,y,z],dist,yaw-Math.PI/2,pitch)}
const C0=[(lo[0]+OW*cell/2),(lo[1]+OH*cell/2)];
R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
const SKY=new THREE.Color(...S.colors.sky.map(v=>v/255)),DARK=new THREE.Color(0x171512);
const rgbC=a=>new THREE.Color(a[0]/255,a[1]/255,a[2]/255);
const gcol=S.colors.ground,GROUNDC=rgbC(gcol.dirt||[137,120,98]);
const hemiC=new THREE.HemisphereLight(SKY,GROUNDC,0.0);scene.add(hemiC);
const sunC=new THREE.DirectionalLight(0xfff1dc,0.0);sunC.castShadow=true;sunC.shadow.mapSize.set(2048,2048);
const sc=sunC.shadow.camera;sc.left=-60;sc.right=60;sc.top=60;sc.bottom=-60;sc.near=1;sc.far=200;sunC.shadow.bias=-0.0006;
sunC.position.copy(W3(C0[0]-55,C0[1]+10,45));sunC.target.position.copy(W3(C0[0],C0[1],0));scene.add(sunC);scene.add(sunC.target);
const clean=new THREE.Group();scene.add(clean);
const gtex=new THREE.Texture(await new Promise(r=>{const im=new Image();im.onload=()=>r(im);im.src='ground_clean.png'}));gtex.needsUpdate=true;
const cground=new THREE.Mesh(plate.geometry,new THREE.MeshStandardMaterial({map:gtex,transparent:true,alphaTest:0.5,roughness:1}));
cground.rotation.x=-Math.PI/2;cground.position.copy(plate.position);cground.receiveShadow=true;clean.add(cground);
const STD=(c,ro=0.85,me=0)=>new THREE.MeshStandardMaterial({color:c,roughness:ro,metalness:me});
function rnd(seed){let s=seed*9301+49297;return()=>((s=(s*9301+49297)%233280)/233280)}
const cleanOf={};
function mesh(geo,mat,x,y,z){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;return m}
function buildClean(o){
 const g=new THREE.Group();g.userData.id=o.id;const col=rgbC(o.color||[150,140,125]);
 const long=(o.sx||0)>=(o.sy||0),L=Math.max(o.sx||0,o.sy||0),D=Math.min(o.sx||0,o.sy||0),rot=long?0:Math.PI/2;
 const body=new THREE.Group();body.rotation.y=rot;g.add(body);
 if(o.kind==='tree'){
  const tc=rgbC(o.trunk_color||[96,84,70]),cb=o.crown_base,ch=Math.max(o.top-cb,1.5),r=rnd(o.id+1);
  g.add(mesh(new THREE.CylinderGeometry(0.14,0.28,cb+ch*0.3,9),STD(tc,0.95),0,(cb+ch*0.3)/2,0));
  const lm=STD(col,0.95);for(let k=0;k<6;k++){const a=k/6*Math.PI*2+r(),rr=o.r*(k?0.45:0)*(0.7+0.5*r());
   const s=new THREE.Mesh(new THREE.IcosahedronGeometry(1,1),lm);s.scale.set(o.r*(0.55+0.2*r()),ch*(0.32+0.12*r()),o.r*(0.55+0.2*r()));
   s.position.set(Math.cos(a)*rr,cb+ch*(0.45+0.15*r()),Math.sin(a)*rr);s.castShadow=true;g.add(s)}
 }else if(o.kind==='park bench'){const w=STD(col,0.8),h=0.45;
  body.add(mesh(new THREE.BoxGeometry(L,0.05,0.42),w,0,h,0));body.add(mesh(new THREE.BoxGeometry(L,0.4,0.05),w,0,h+0.3,-0.2));
  [-1,1].forEach(s=>body.add(mesh(new THREE.BoxGeometry(0.06,h,0.42),w,s*(L/2-0.15),h/2,0)));
 }else if(o.kind==='picnic table'){const w=STD(col,0.8);
  body.add(mesh(new THREE.BoxGeometry(L,0.05,Math.max(D*0.55,0.7)),w,0,0.74,0));
  [-1,1].forEach(s=>{body.add(mesh(new THREE.BoxGeometry(L,0.04,0.3),w,0,0.45,s*0.62));body.add(mesh(new THREE.BoxGeometry(0.07,0.72,0.07),w,s*(L/2-0.2),0.36,0));body.add(mesh(new THREE.BoxGeometry(0.07,0.72,0.07),w,-s*(L/2-0.2),0.36,0))});
 }else if(o.kind==='fire pit'){body.add(mesh(new THREE.CylinderGeometry(0.55,0.5,0.45,20,1,true),STD(0x2b2b2b,0.6,0.4),0,0.22,0));
 }else if(o.kind==='small hut'){const hgt=Math.max(o.sz,2.2);
  body.add(mesh(new THREE.BoxGeometry(L,hgt,Math.max(D,1.2)),STD(col,0.9),0,hgt/2,0));
  body.add(mesh(new THREE.BoxGeometry(L+0.3,0.12,Math.max(D,1.2)+0.3),STD(0x8a8680,0.8),0,hgt+0.06,0));
 }else if(o.kind==='car'){
  const cl=4.30,cw=1.785,cH=1.58,cm=STD(col,0.35,0.3);
  body.add(mesh(new THREE.BoxGeometry(cl,cH*0.5,cw),cm,0,0.25+cH*0.25,0));
  body.add(mesh(new THREE.BoxGeometry(cl*0.55,cH*0.38,cw*0.9),STD(0x2c3138,0.2,0.5),-0.15,0.25+cH*0.5+cH*0.19,0));
  [[-1,-1],[-1,1],[1,-1],[1,1]].forEach(([a,b])=>{const t=mesh(new THREE.CylinderGeometry(0.33,0.33,0.22,16),STD(0x1d1d1d,0.9),a*cl*0.32,0.33,b*cw*0.45);t.rotation.x=Math.PI/2;body.add(t)});
  body.rotation.y=rot+Math.PI/2;
 }else if(o.kind==='large rock'){const s=Math.max(L,0.3);const m=mesh(new THREE.DodecahedronGeometry(s/2,0),STD(col,1),0,o.sz*0.45,0);m.scale.y=Math.max(o.sz,0.15)/s*1.6;body.add(m);
 }else if(o.kind==='bar counter'){const w=STD(col,0.75);body.add(mesh(new THREE.BoxGeometry(L,o.sz-0.05,D),w,0,(o.sz-0.05)/2,0));body.add(mesh(new THREE.BoxGeometry(L+0.1,0.05,D+0.25),STD(col.clone().multiplyScalar(0.8),0.6),0,o.sz-0.025,-0.1));
 }else{body.add(mesh(new THREE.CylinderGeometry(Math.min(D,0.6)/2,Math.min(D,0.6)/2,Math.min(o.sz,1),14),STD(col,0.8),0,Math.min(o.sz,1)/2,0))}
 g.position.copy(W3(o.x,o.y,o.z0));return g}
clean.add(plazaMesh(new THREE.MeshStandardMaterial({color:rgbC(PZ.color),roughness:.85,polygonOffset:true,polygonOffsetFactor:-2})));
S.objects.forEach(o=>{const g=buildClean(o);g.userData.id=o.id;clean.add(g);cleanOf[o.id]=g});
const selBox=new THREE.BoxHelper(undefined,0xffb347);selBox.visible=false;scene.add(selBox);
const wed=new THREE.Group();scene.add(wed);const WS=S.style;
const white=STD(0xfbf8f2,0.7),dark=STD(0x2b2d33,0.6,0.2),cloth=STD(0xfffdf8,0.95),accent=STD(0x2f6f9f,0.6),green=STD(0x6f8c55,0.9),steel=STD(0x9aa0a6,0.4,0.6);
const chair=(x,z,rot)=>{const h=new THREE.Group();h.position.set(x,0,z);h.rotation.y=rot;
 h.add(mesh(new THREE.BoxGeometry(0.46,0.05,0.44),dark,0,0.46,0));h.add(mesh(new THREE.BoxGeometry(0.46,0.45,0.04),dark,0,0.7,0.2));
 [[-1,-1],[-1,1],[1,-1],[1,1]].forEach(([a,b])=>h.add(mesh(new THREE.CylinderGeometry(0.015,0.015,0.46,6),steel,a*0.2,0.23,b*0.19)));return h};
{const c=WS.ceremony,g=new THREE.Group();g.position.copy(W3(c.x,c.y,terrainZ(c.x,c.y)));wed.add(g);
 const sx=4.0;g.add(mesh(new THREE.BoxGeometry(3,0.6,6),dark,sx,0.3,0));
 g.add(mesh(new THREE.BoxGeometry(0.15,2.8,5.2),accent,sx+1.35,0.6+1.4,0));                       
 g.add(mesh(new THREE.BoxGeometry(0.05,1.7,3.0),new THREE.MeshBasicMaterial({color:0xe9eef3}),sx+1.25,0.6+1.5,0)); 
 g.add(mesh(new THREE.BoxGeometry(0.5,1.1,0.4),STD(0x6b4f35,0.7),sx-0.8,0.6+0.55,1.6));              
 [-1,1].forEach(s=>{g.add(mesh(new THREE.BoxGeometry(0.5,1.6,0.5),dark,sx+0.6,0.8,s*3.6));g.add(mesh(new THREE.CylinderGeometry(0.03,0.03,3.6,8),steel,sx+0.6,1.8,s*3.6))}); 
 for(let row=0;row<7;row++)for(let k=0;k<6;k++)[-1,1].forEach(s=>g.add(chair(sx-2.6-row*1.0,s*(0.9+k*0.55),-Math.PI/2)));}
{const c=WS.reception,g=new THREE.Group();g.position.copy(W3(c.x,c.y,S.plaza.z));wed.add(g);
 [0].forEach(z=>{g.add(mesh(new THREE.BoxGeometry(3.6,0.05,0.8),cloth,0,0.9,z));g.add(mesh(new THREE.BoxGeometry(3.6,0.85,0.8),STD(0xf2efe8,1),0,0.45,z));
  for(let k=0;k<5;k++)g.add(mesh(new THREE.BoxGeometry(0.5,0.08,0.35),steel,-1.6+k*0.8,0.97,z))});
 [[-1.6,1.7],[1.6,1.7],[-1.6,-1.7],[1.6,-1.7]].forEach(([x,z])=>{g.add(mesh(new THREE.CylinderGeometry(0.32,0.32,0.03,20),cloth,x,1.08,z));
  g.add(mesh(new THREE.CylinderGeometry(0.04,0.04,1.06,8),steel,x,0.53,z));g.add(mesh(new THREE.CylinderGeometry(0.22,0.22,0.02,16),steel,x,0.01,z))});}
{const car=S.objects.find(o=>o.kind==='car');if(car){const g=new THREE.Group();g.position.copy(W3(car.x-4,car.y+3,car.z0));wed.add(g);
 [[-1,-1],[-1,1],[1,-1],[1,1]].forEach(([a,b])=>g.add(mesh(new THREE.CylinderGeometry(0.03,0.03,2.3,8),steel,a*1.45,1.15,b*1.45)));
 const roof=mesh(new THREE.ConeGeometry(2.1,0.7,4),white,0,2.65,0);roof.rotation.y=Math.PI/4;g.add(roof);
 g.add(mesh(new THREE.BoxGeometry(1.8,0.75,0.6),accent,0,0.375,0.6))}}
const bulbM=new THREE.MeshBasicMaterial({color:0xffd98a});
const tr=WS.light_trees.map(i=>S.objects[i]).filter(Boolean);
for(let k=0;k<tr.length;k++){const a=tr[k],b=tr[(k+1)%tr.length];if(Math.hypot(a.x-b.x,a.y-b.y)>18)continue;
 const ha=a.z0+Math.min(a.crown_base+0.5,3.6),hb=b.z0+Math.min(b.crown_base+0.5,3.6),pts=[];
 for(let t=0;t<=1.0001;t+=1/30){const x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t,z=ha+(hb-ha)*t-1.2*4*t*(1-t);pts.push(W3(x,y,z));
  if(Math.round(t*30)%2===0){const s=new THREE.Mesh(new THREE.SphereGeometry(0.06,8,6),bulbM);s.position.copy(W3(x,y,z-0.05));wed.add(s)}}
 wed.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0x3a3328})))}
WS.lanterns.forEach(([x,y],k)=>{const s=k%2?1:-1;const g=new THREE.Group();g.position.copy(W3(x,y,terrainZ(x,y)));g.position.x+=s*1.1;wed.add(g);
 g.add(mesh(new THREE.BoxGeometry(0.22,0.34,0.22),STD(0x2a2622,0.6,0.4),0,0.17,0));const l=new THREE.Mesh(new THREE.BoxGeometry(0.16,0.2,0.16),bulbM);l.position.y=0.19;g.add(l)});
function layout(){const r=$('view').getBoundingClientRect();
 if(MODE==='edit'&&r.width>700){cv.style.width='50%';pc.style.left='50%';pc.style.width='50%'}else{cv.style.width='100%';pc.style.left='0';pc.style.width='100%'}
 const cr=cv.getBoundingClientRect();R.setSize(cr.width,cr.height,false);cam.aspect=cr.width/Math.max(cr.height,1);cam.updateProjectionMatrix();
 if(pc.style.display!=='none'){fitPlan();drawPlan()}}
function setMode(m){MODE=m;if(m!=='grid')Shell.closeGrid();show('');SEL=-1;
 const narrowEdit=m==='edit'&&$('view').getBoundingClientRect().width<=700;
 pc.style.display=(m==='plan'||m==='edit')?'block':'none';cv.style.display=(m==='plan'||narrowEdit)?'none':'block';
 const CL=(m==='clean'||m==='style'||m==='edit');clean.visible=CL;wed.visible=(m==='style');hemiC.intensity=CL?1.0:0;sunC.intensity=CL?1.05:0;hemiM.intensity=CL?0:0.7;sun.intensity=CL?0:0.75;
 scene.background=CL?SKY:DARK;cloud.visible=(m==='big');path.visible=(m==='big');mini.visible=(m==='mini');plate.visible=(m==='mini');photoPlate.visible=false;
 $('hint').style.display=(m==='plan'||m==='edit')?'none':'';
 if(m==='plan'){buttons([['the walk',true,b=>{b.classList.toggle('on');SHOWPATH=!SHOWPATH;drawPlan()}]]);
  show(`<h3>Site plan</h3><p>The ground as seen from above, with what the video found on it: trees as crowns, the paved plaza with its bar counter, benches, picnic tables, the huts and the car. The red line is the walk.</p><p>The ground the video covered spans ${EXT?((EXT[2]-EXT[0]).toFixed(0)+' \u00d7 '+(EXT[3]-EXT[1]).toFixed(0)+' m'):''}; the walk is ${WALK.toFixed(0)} m. Sizes are in metres; scroll to zoom in for each object\u2019s label.</p><p class=lim>Object boxes are axis-aligned: their sizes are measured, their turn on the ground is not. A box measures only what the camera saw: the car was seen from behind, so its box is shorter than the car. Tap this title to fold or open the panel.</p>`);if(innerWidth>700){const h=panel.querySelector('h3');if(h)h.click()}}
 if(m==='mini'){buttons([['ground photo',false,b=>{b.classList.toggle('on');photoPlate.visible=b.classList.contains('on');plate.visible=!photoPlate.visible}]]);camTo(C0[0]-8,C0[1],0,58,-0.6,0.62);
  show(`<h3>Miniature</h3><p>The place as clean, measured shapes: the ground the video covered, every tree as trunk and crown at its measured height and spread, and each object as a box of its measured size.</p>`)}
 if(m==='big'){BIGVIEW='mesh';buttons([['mesh',true,b=>{BIGVIEW='mesh';[...tog.children].forEach(x=>x.classList.toggle('on',x.textContent==='mesh'));bigShow()}],['points',false,b=>{BIGVIEW='points';[...tog.children].forEach(x=>x.classList.toggle('on',x.textContent==='points'));bigShow()}],['the walk',true,b=>{b.classList.toggle('on');path.visible=b.classList.contains('on')}]]);camTo(C0[0]-10,C0[1]-2,1,46,-0.9,0.42);
  show(`<h3>Big model</h3><p>Every frame’s depth, fused into one coloured surface. Around the plaza, a few still photos taken there are fused in too: sharper, and from angles the walk did not take. Switch to points to see the raw depth. Nothing is added: what you see is only what the cameras saw.</p>`)}
 if(m==='edit'){buttons([['put everything back',false,()=>{S.objects.forEach(o=>{o.x=o.x0;o.y=o.y0;o.dead=false});SEL=-1;refresh()}]]);camTo(C0[0]-8,C0[1],0,58,-0.6,0.62);
  show(`<h3>Edit site</h3><p>Editing happens on the clean site. Drag an object on the plan and it moves on the clean site too; click one, on the plan or in 3D, to select it, then press Delete.</p>`)}
 if(m==='clean'){buttons([]);camTo(C0[0]-6,C0[1]+2,1,52,-0.7,0.45);
  show(`<h3>Clean site</h3><p>The miniature finished as a place. Every colour is measured in the video: the ground follows its measured height and is sorted into grass, dirt and paving, each painted with its own measured colour; the paved plaza sits at its measured level, below the field; every tree crown, trunk and object carries the colour the camera saw on it, and the sky light is the sky in the frames.</p><p class=lim>The sun’s direction is set, not measured. The car is drawn at its maker’s size, on its measured spot.</p>`)}
 if(m==='style'){buttons([['event',true,b=>{b.classList.toggle('on');wed.visible=b.classList.contains('on')}],['stage',false,()=>camTo(WS.ceremony.x+1,WS.ceremony.y,1,17,-Math.PI/2+0.45,0.3)],['catering',false,()=>camTo(WS.reception.x,WS.reception.y,1,13,0.6,0.42)],['whole site',false,()=>camTo(C0[0]-6,C0[1]+2,1,52,-0.7,0.45)]]);
  camTo(WS.ceremony.x+1,WS.ceremony.y,1,17,-Math.PI/2+0.45,0.3);show(EVENT_TXT)}
 layout();refresh();bigShow()}
const EVENT_TXT=`<h3>Style: a company event here</h3>
<p>Built on the clean site. Every place below was chosen from the measured ground, not by hand.</p>
<ul>
<li><b>Talks:</b> a stage with a screen on the most open ground, with no crown above it. The stage stands on the east side and the audience faces east, so the afternoon sun is behind the audience and off the screen.</li>
<li><b>Catering:</b> on the paved plaza, around its own wooden bar counter: a buffet table and standing cocktail tables on the plaza’s most open spot, under string lights hung between the nearest trees.</li>
<li><b>Arrival:</b> a registration tent by the parking, where the white car stands.</li>
<li><b>Wayfinding:</b> lights along the walk from the stage to the catering.</li>
</ul>
<p class=lim>A first pass in clean shapes. The next step is the kitchen’s method: restyle views of this place and hold them in 3D.</p>`;
pc.addEventListener('pointerdown',e=>{const r=pc.getBoundingClientRect();const u=(e.clientX-r.left)*devicePixelRatio,v=(e.clientY-r.top)*devicePixelRatio;
 if(MODE==='edit'){const id=hit(u,v);SEL=id;if(id>=0){const o=S.objects[id];const [x,y]=toW(u,v);drag={id,dx:o.x-x,dy:o.y-y};pc.setPointerCapture(e.pointerId)}refresh();return}
 drag={pan:true,u,v,cx:PV.cx,cy:PV.cy};pc.setPointerCapture(e.pointerId)});
pc.addEventListener('pointermove',e=>{if(!drag)return;const r=pc.getBoundingClientRect();const u=(e.clientX-r.left)*devicePixelRatio,v=(e.clientY-r.top)*devicePixelRatio;
 if(drag.pan){PV.cx=drag.cx-(u-drag.u)/PV.s;PV.cy=drag.cy+(v-drag.v)/PV.s;drawPlan();return}
 const o=S.objects[drag.id];const [x,y]=toW(u,v);o.x=x+drag.dx;o.y=y+drag.dy;
 refresh()});
pc.addEventListener('pointerup',()=>{drag=null});
pc.addEventListener('wheel',e=>{e.preventDefault();const r=pc.getBoundingClientRect();const u=(e.clientX-r.left)*devicePixelRatio,v=(e.clientY-r.top)*devicePixelRatio;
 const [x,y]=toW(u,v);PV.s*=Math.exp(-e.deltaY*0.0015);PV.s=Math.max(2,Math.min(80,PV.s));const [x2,y2]=toW(u,v);PV.cx+=x-x2;PV.cy+=y-y2;drawPlan()},{passive:false});
const ray=new THREE.Raycaster();let down=null,drag3=null;
function rayAt(e){const r=cv.getBoundingClientRect();ray.setFromCamera({x:(e.clientX-r.left)/r.width*2-1,y:-(e.clientY-r.top)/r.height*2+1},cam);return ray}
function cleanHit(e){const h=rayAt(e).intersectObjects(clean.children,true).filter(h=>{let g=h.object;while(g&&g.userData.id===undefined)g=g.parent;return g&&g.visible})[0];
 if(!h)return -1;let g=h.object;while(g&&g.userData.id===undefined)g=g.parent;return g?g.userData.id:-1}
function groundAt(e,z){const p=new THREE.Vector3();return rayAt(e).ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),-z),p)?[p.x,-p.z]:null}   
function grab3d(e){if(MODE!=='edit'||SEL<0||cleanHit(e)!==SEL)return false;const o=S.objects[SEL],g=groundAt(e,o.z0);if(!g)return false;
 drag3={id:SEL,dx:o.x-g[0],dy:o.y-g[1]};return true}
addEventListener('pointermove',e=>{if(!drag3)return;const o=S.objects[drag3.id],g=groundAt(e,o.z0);if(!g)return;o.x=g[0]+drag3.dx;o.y=g[1]+drag3.dy;refresh()});
addEventListener('pointerup',()=>{drag3=null});
cv.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY]});
cv.addEventListener('pointerup',e=>{if(!down||MODE!=='edit')return;if(Math.hypot(e.clientX-down[0],e.clientY-down[1])>5)return;
 const r=cv.getBoundingClientRect();ray.setFromCamera({x:(e.clientX-r.left)/r.width*2-1,y:-(e.clientY-r.top)/r.height*2+1},cam);
 const h=ray.intersectObjects(clean.children,true).filter(h=>{let g=h.object;while(g&&g.userData.id===undefined)g=g.parent;return g&&g.visible})[0];let id=-1;if(h){let g=h.object;while(g&&g.userData.id===undefined)g=g.parent;if(g)id=g.userData.id}
 SEL=id;refresh()});
addEventListener('keydown',e=>{if(MODE==='edit'&&SEL>=0&&(e.key==='Delete'||e.key==='Backspace')){S.objects[SEL].dead=true;SEL=-1;refresh()}
 if(MODE==='edit'&&e.key==='Escape'){SEL=-1;refresh()}});
const HOW=[
 ['From video to a measured place','Depth Anything 3 (pretrained) gives every frame its camera and depth. A walk this long is too much for one pass on a laptop, so it runs in overlapping pieces, joined on the frames they share, using the cameras’ turn as well as their position. Gravity comes from the ground. The scale comes from a car of known make in the video: its official roof height, measured in the reconstruction. The benches agree with it.'],
 ['Site plan','The ground seen from above, coloured from the frames. The objects come from an open-vocabulary detector (OWLv2, pretrained) run on the frames: each box is lifted to 3D with its frame’s depth and kept only when several frames agree. Trees are found from the reconstruction itself, as crowns standing above the ground. The paved plaza is found as the flat surface the camera walked on, grown outward by height and flatness.'],
 ['Miniature','The site as clean, measured shapes, the geometry an editor can move.'],
 ['Big model','Every frame’s depth fused into one coloured surface (a TSDF mesh), with the photos of the plaza fused in where they overlap the walk. Nothing is added.'],
 ['Clean site','The miniature finished as a place, each surface in the colour measured for it in the video.'],
 ['Style','A company event laid out on the clean site, on ground chosen from the measurements: the most open spot without a crown above it for the stage, the paved plaza, around its bar counter, for the catering.'],
 ['Edit','Editing happens on the clean site. The plan, the miniature and the clean site read one scene description: drag an object on the plan and it moves on the clean site; delete it and it is gone from all of them.'],
 ['What it does not do yet','The walk does not close on itself, so the car, seen again on the way back, lands in a second place; only its first sighting is kept. Neighbouring trees can merge into one crown. Object boxes carry their size but not their turn.']];
const tiles=[['plan','site plan','the ground from above, with what stands on it'],['mini','miniature','clean measured shapes: the geometry to edit'],
 ['big','big model','the video’s depth fused into one coloured surface'],['clean','clean site','the miniature finished, in the colours measured in the video'],['style','style: a company event','an event laid out on the clean site'],['edit','edit site','move or delete objects on the clean site']];
function renderThumb(m){setMode(m);layout();R.render(scene,cam);
 if(m==='plan'){const t=document.createElement('canvas');const q=Math.min(pc.width,pc.height);t.width=t.height=q;
  t.getContext('2d').drawImage(pc,(pc.width-q)/2-q*0.15,(pc.height-q)/2,q,q,0,0,q,q);return t.toDataURL('image/jpeg',0.8)}return cv.toDataURL('image/jpeg',0.8)}
let PARK_PARTS=null;
function openGrid(){
 if(!PARK_PARTS){const th={};['plan','mini','big','clean','style'].forEach(m=>{th[m]=renderThumb(m)});th.edit=th.clean;
  PARK_PARTS={title:'the park, in parts',chain:'one phone video → site plan → miniature → big model → clean site → style → edit site — click a part',
   how:HOW,tiles:tiles.map(([m,nm,ln])=>({img:th[m],label:nm,line:ln,act:()=>setMode(m)})),skip:()=>setMode('clean')};}
 setMode('grid');Shell.openGrid(PARK_PARTS)}
$('back').onclick=openGrid;
addEventListener('resize',layout);
V.attach();
(function loop(){requestAnimationFrame(loop);if(cv.style.display!=='none')R.render(scene,cam)})();
$('loading').remove();
openGrid();
const hm=location.hash.slice(1);const [hm0,hv]=hm.split('@');if(['plan','mini','big','clean','edit','style'].includes(hm0)){setMode(hm0);if(hv==='plaza')camTo(S.style.reception.x+2,S.style.reception.y+3,S.plaza.z,15,-0.9,0.5)}
})().catch(e=>{console.error('PARK',e);const l=document.getElementById('loading');if(l)l.textContent='could not load the park: '+e.message});