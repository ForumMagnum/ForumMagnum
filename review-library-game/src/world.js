import * as T from 'three';
import { galleryLimits, galleryPiers, makeGalleries } from './galleries.js';
import { exhibits } from './exhibits.js';

const H = 12, REAR = -9.4, R = 3.25, TAU = Math.PI*2;
const box = new T.BoxGeometry(1,1,1);
const cylinder = new T.CylinderGeometry(.5,.5,1,12);
const sphere = new T.SphereGeometry(.5,12,8);
const cloth = ['#234e52','#9c4f39','#303d55','#98703b','#7b3c41','#627467','#a18c69','#415c71','#774a37','#404c45'];
const worldUp = new T.Vector3(0,1,0);
const atlas = new T.TextureLoader();
const leadedGlass=atlas.load('./hall/glass.webp');
leadedGlass.colorSpace=T.SRGBColorSpace;
const rearWindow=new T.MeshBasicMaterial({map:leadedGlass,color:'#ddd6a8'});
const windowShape=new T.PlaneGeometry(3.52,4.8);
const textureCache = new Map();
const yearY = year => (year-2025)*H;
export const basementYear = 2005;
export const years = Array.from({length:2027-basementYear+1},(_,i)=>basementYear+i);
const clamp=T.MathUtils.clamp;
const dummy=new T.Object3D();
function random(i) {let n=Math.sin(i*12.9898+78.233)*43758.5453;return n-Math.floor(n);}
function yearName(year) { return year===basementYear?'The foundations':year===2027?'The scaffold':year===2026?'The mezzanine':year===2025?'The lantern hall':'The '+year+' stacks'; }
export {yearName};
function canvasTexture(w,h,draw) {
  const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex;
}
function inscription(text, fg='#d6b773', bg, size=95, w=768, h=136) {
  const k=JSON.stringify([text,fg,bg,size,w,h]);
  if(textureCache.has(k)) return textureCache.get(k);
  const tex=canvasTexture(w,h,(c,w,h)=>{
    if(bg){c.fillStyle=bg;c.fillRect(0,0,w,h);}
    c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle';c.font='italic '+size+'px Georgia, serif';c.fillText(text,w/2,h*.51,w*.95);
  });textureCache.set(k,tex);return tex;
}
function sign(group,texture,x,y,z,w,h,ry=0) {
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,side:T.DoubleSide}));
  mesh.position.set(x,y,z);mesh.rotation.y=ry;group.add(mesh);return mesh;
}
const stoneCanvas=()=>canvasTexture(192,192,(c,w,h)=>{
  c.fillStyle='#f7f4ee';c.fillRect(0,0,w,h);
  for(let i=0;i<5000;i++){c.fillStyle='rgba(77,64,53,'+(.04+.08*random(i+7))+')';c.fillRect(random(i+21)*w,random(i+54)*h,Math.max(.8,random(i+35)*3),1.3);}
});
function batch(group, material) {
  const sets = new Map();
  function add(geometry,x,y,z,w,h,d,color,rx=0,ry=0,rz=0) {
    dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(rx,ry,rz);dummy.updateMatrix();
    if(!sets.has(geometry)) sets.set(geometry,[]);
    sets.get(geometry).push([dummy.matrix.clone(),color]);
  }
  function beam(a,b,r,color) {
    const delta=new T.Vector3().subVectors(b,a);dummy.quaternion.setFromUnitVectors(worldUp,delta.clone().normalize());
    dummy.position.copy(a).add(b).multiplyScalar(.5);dummy.scale.set(r,delta.length(),r);dummy.updateMatrix();
    if(!sets.has(cylinder))sets.set(cylinder,[]);
    sets.get(cylinder).push([dummy.matrix.clone(),color]);
  }
  function finish() {
    for(const [geo,items] of sets) {
      const m=new T.InstancedMesh(geo,material,items.length);
      items.forEach(([matrix,color],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,new T.Color(color));});m.computeBoundingSphere();group.add(m);
    }
  }
  return {add,beam,finish};
}
const v=(x,y,z)=>new T.Vector3(x,y,z);
function lamp(b,light,x,y,z,scale=1) {
  const metal='#62492f';
  b.add(cylinder,x,y+.04*scale,z,.46*scale,.09*scale,.46*scale,metal);
  light.add(cylinder,x,y+.38*scale,z,.34*scale,.6*scale,.34*scale,'#ffd887');
  b.add(cylinder,x,y+.73*scale,z,.49*scale,.095*scale,.49*scale,metal);
  b.add(sphere,x,y+.82*scale,z,.3*scale,.17*scale,.3*scale,metal);
  for(const dx of [-.15,.15])for(const dz of [-.1,.1])b.add(cylinder,x+dx*scale,y+.37*scale,z+dz*scale,.033*scale,.68*scale,.033*scale,metal);
}
function rail(b,x1,z1,x2,z2,y) {
  const a=v(x1,y+1.03,z1), end=v(x2,y+1.03,z2);
  b.beam(a,end,.102,'#70593a');
  b.beam(v(x1,y+.34,z1),v(x2,y+.34,z2),.054,'#736954');
  const n=Math.ceil(Math.hypot(x2-x1,z2-z1)/1.07);
  for(let i=0;i<=n;i++) {
    const t=i/n,x=x1+(x2-x1)*t,z=z1+(z2-z1)*t;
    b.add(cylinder,x,y+.5,z,.075,.98,.075,'#4d605b');
    if(i===0||i===n){b.add(cylinder,x,y+.55,z,.17,1.15,.17,'#626757');b.add(sphere,x,y+1.15,z,.22,.2,.22,'#bea176');}
  }
}
function arch(b,x,y,z,r,thickness,color) {
  const h=2.9;
  for(const s of [-1,1]){b.add(box,x+s*r,y+h/2,z,.46,h,.62,color);b.add(box,x+s*r,y+h,z,.68,.18,.76,'#aa987a');}
  for(let i=0;i<17;i++) {
    const a=Math.PI*(i+.5)/17;
    b.add(box,x+r*Math.cos(a),y+h+r*Math.sin(a),z,thickness,2*r*Math.sin(Math.PI/34)+.028,.62,i%3===0?'#dbcaad':color,0,0,a);
  }
}
function character(b,l,x,y,z,c,angle) {
  const skin='#b38d71',hat='#4c4840';
  b.add(cylinder,x-.12,y+.34,z,.18,.69,.18,'#423e37',.06);
  b.add(cylinder,x+.13,y+.32,z+.08,.18,.65,.2,'#3b403c',-.06);
  b.add(cylinder,x,y+.92,z,.55,.72,.36,c,0,angle);
  b.add(sphere,x,y+1.49,z,.33,.41,.32,skin);
  b.add(sphere,x,y+1.63,z-.025,.39,.22,.36,hat);
  b.beam(v(x+.20,y+1.17,z),v(x+.43,y+.91,z+.20),.15,c);
  b.beam(v(x-.2,y+1.16,z),v(x-.36,y+.94,z+.10),.15,c);
  lamp(b,l,x+.44,y+.42,z+.23,.58);
}
function floorStructure(year,stone,glow,section=false) {
  const y=yearY(year);
  const g=new T.Group();g.position.y=y;
  const b=batch(g,stone),l=batch(g,glow);
  const top=year===2027, quiet=year===2026, here=year===2025;
  const col=top?'#ad9871':quiet?'#cec6b6':'#b9a184', trim=here?'#c9a35b':quiet?'#b8b3a5':'#ab9473';
  const wood=quiet?'#aaa592':'#5a4b3c', dark=quiet?'#92998a':'#314f50';
  const floor=here?'#b69b76':quiet?'#cec9ba':'#b4a189';
  const shortened=section&&year>2025;
  if(shortened){
    b.add(box,-7.25,-.24,top?-5.1:-1.5,5.5,.48,top?11.6:18.9,floor);
    if(!top)b.add(box,-.8,-.24,-2.2,6.7,.48,3.1,floor);
  } else b.add(box,0,-.27,5.5,20,.54,19.4,floor);
  for(const s of [-1,1])if(!shortened||s<0)b.add(box,s*7.35,-.27,-10.0,5.3,.54,11.6,floor);
  b.add(box,0,-.27,-14.7,11,.54,2.3,floor);
  if(!shortened)b.add(box,0,-.32,15.23,20,.34,.18,trim);
  if(!shortened)b.add(box,0,-.41,15.39,20,.075,.12,'#766746');
  for(let x=-8.9;x<10;x+=2) {
    for(let z=-2.8;z<15;z+=2){
      if(shortened&&(x>-4.5||z>(top?.7:7.5)))continue;
      b.add(box,x,.012,z,1.972,.018,1.974,here?['#caba98','#c5b28e','#d0bd98'][Math.floor(random(x*100+z)*3)]:quiet?'#dbd5c8':['#bdac93','#c4b69c'][Math.floor(random(x*100+z)*2)]);
    }
  }
  for(const s of [-1,1]) {
    if(section&&s===1)continue;
    rail(b,s*4.77,-13.28,s*4.77,-4.21,0);
    rail(b,s*4.77,-4.2,s*1.03,-4.2,0);
    rail(b,s*9.8,-15.3,s*9.8,shortened?(top?.75:7.8):14.8,0);
    for(let j=0;j<7;j++) {
      const z=-13.2+j*4.35;
      if(shortened&&z>(top?1:8))continue;
      b.add(box,s*9.52,top?2.12:2.6,z,top?.17:.43,top?4.24:5.2,top?.19:.43,col);
      if(top){if(j%2===0)b.beam(v(s*9.5,.2,z),v(s*9.5,3.5,z+4.3),.11,wood);continue;}
      b.add(box,s*9.52,.17,z,.75,.34,.75,'#9d917a');
      b.add(box,s*9.52,4.7,z,.77,.26,.74,col);
      b.add(box,s*9.52,5.28,z,.62,1,.57,col);
    }
    if(top){b.add(box,s*9.52,3.3,shortened?-7.3:0,.2,.19,shortened?16:30,wood);continue;}
    for(let j=0;j<7;j++) {
      const z=-13.2+j*4.3;
      if(shortened&&z>7.8)continue;
      b.add(box,s*9.82,2,z,.45,4.05,3.72,dark);
      for(const edge of [-1,1])b.add(box,s*9.42,2,z+edge*1.84,.75,4.12,.13,wood);
      for(let row=0;row<6;row++)b.add(box,s*9.45,.52+row*.59,z,.74,.12,3.77,wood);
    }
    for(let j=0;j<4;j++) {
      const z=-10+j*6.8;
      if(shortened&&z>7.8)continue;
      b.add(box,s*9.31,3.95,z,.33,.18,.65,trim);
      lamp(b,l,s*9.08,4.0,z,.65);
    }
  }
  if(top) {
    for(let x=-9;x<10;x+=3)b.add(box,x,2,-15,.16,4,.17,wood);
    b.add(box,0,3.4,-15,19,.16,.16,wood);
    for(let k=0;k<7;k++)b.add(box,shortened?-7.3:6.3,.12+k*.11,shortened?-6.0:9.3,3.6,.10,.34,'#aa9066',0,k*.028);
  } else {
    for(const z of [-4.0,4.7])for(const sx of [-1,1]){
      if(section&&sx===1||shortened&&z>2.0)continue;
      arch(b,sx*7.35,0,z,1.46,.27,quiet?'#c4c4b4':'#b6ad92');
    }
    for(const x of [-6.5,0,6.5]){
      arch(b,x,0,-15.22,1.9,.44,col);
      if(x===0&&!section)continue;
      const glassPanel=new T.Mesh(windowShape,rearWindow);
      glassPanel.position.set(x,2.5,-15.48);g.add(glassPanel);
      for(let j=-1;j<=1;j++)b.add(box,x+j*.78,2.5,-15.46,.045,4.45,.065,'#a99b7b');
      for(let j=0;j<5;j++)b.add(box,x,.9+j*.76,-15.45,3.4,.041,.068,'#a99b7b');
    }
    b.add(box,0,5.5,-15.43,20,.96,.6,col);
    for(const s of [-1,1]) {
      b.add(box,s*5.4,.56,-5.4,.9,1.14,.9,col);
      b.add(box,s*5.4,1.13,-5.4,1.04,.12,1.04,trim);lamp(b,l,s*5.4,1.20,-5.4,1.18);
    }
    const yearLabel=year===basementYear?'Foundations':String(year);
    b.add(box,2.0,.11,-4.0,1.10,.22,.68,col);
    b.add(box,2.0,.82,-4.0,.54,1.42,.40,col);
    b.add(box,2.0,1.65,-4.0,1.68,.72,.30,'#9e844f');
    sign(g,inscription(yearLabel,'#fff0c1','#384b46',90,420,144),2.0,1.65,-3.838,1.58,.65);
    if(here&&section){character(b,l,3.9,0,3.8,'#466462',-.5);character(b,l,-4.15,0,-4.0,'#875234',.5);}
  }
  for(let i=0;i<52 && year<2027;i++){
    const a=TAU*i/52, h=H*i/52, x=Math.sin(a)*R,z=REAR+Math.cos(a)*R;
    b.add(box,x,h-.09,z,.432,.18,1.82,'#b69e7f',0,a);
    const outerR=R+.88, next=TAU*(i+1)/52;
    if(i%2===0&&i>2&&i<50){
      b.add(cylinder,Math.sin(a)*outerR,h+.46,REAR+Math.cos(a)*outerR,.072,.92,.072,'#706d56');
      const end=TAU*(i+2)/52;
      b.beam(v(Math.sin(a)*outerR,h+.93,REAR+Math.cos(a)*outerR),v(Math.sin(end)*outerR,h+H*2/52+.93,REAR+Math.cos(end)*outerR),.085,'#8a7449');
    }
    if(i%13===0)b.beam(v(0,h-.32,REAR),v(Math.sin(a)*R,h-.25,REAR+Math.cos(a)*R),.17,'#746a54');
  }
  b.add(cylinder,0,H/2,REAR,.63,H,.63,top?wood:'#7d735d');
  for(const at of [.18,1.04,4.22,8.2,11.78]){
    b.add(cylinder,0,at,REAR,.9,.17,.9,'#9e875b');
    b.add(cylinder,0,at+.12,REAR,.74,.065,.74,'#d4ae71');
  }
  b.add(box,0,-.09,-5.03,2.05,.18,2.15,floor);
  sign(g,inscription(year===basementYear?'Foundations':String(year),here?'#f9d893':quiet?'#e9e6d7':'#f3e1bd',quiet?'#777d72':'#4b554f',94,400,134),shortened?-7.0:-6.75,-.20,shortened?(top?.76:8.01):15.4,2.2,.75);
  b.finish();l.finish();return g;
}
function makeCover(book,i) {
  return canvasTexture(234,320,(c,w,h)=>{
    c.fillStyle=cloth[i%cloth.length];c.fillRect(0,0,w,h);
    for(let j=0;j<310;j++){c.fillStyle=j%2?'#ffffff0a':'#0000000d';c.fillRect(random(j+72)*w,random(j+373)*h,2,5);}
    c.strokeStyle='#d8bd81';c.lineWidth=1.4;c.strokeRect(13,12,w-26,h-24);c.strokeRect(17,16,w-34,h-32);
    c.fillStyle='#e9d3a1';c.textAlign='center';c.font='13px Georgia';c.fillText('L E S S W R O N G',w/2,46);
    c.beginPath();c.moveTo(70,61);c.lineTo(164,61);c.stroke();c.fillStyle='#ffebc4';c.font='italic 22px Georgia';
    const lines=[];let line='';
    for(const word of book.title.split(/\s+/)){if(line&&c.measureText(line+' '+word).width>w-51){lines.push(line);line='';}line+=(line?' ':'')+word;}
    lines.push(line);const vis=lines.slice(0,7);
    vis.forEach((t,j)=>c.fillText(t,w/2,152-(vis.length-1)*11+j*23,w-40));
    c.font='13px Georgia'; c.fillText(book.author||'',w/2,h-37,w-38);
  });
}
function addGallery(group,year,featured,stone,glow,targets,hiddenBook) {
  const b=batch(group,stone), l=batch(group,glow);
  const isCurrent=year===2025;
  const floor=exhibits.find(f=>f.year===year);
  const picks=featured.filter(f=>f.id!==hiddenBook);
  const categories=['rationality','modeling','optimization','practical','ai strategy','ai safety'];
  const slots=Array.from({length:6},()=>[]);
  picks.forEach((book,i)=>{const idx=categories.indexOf(book.category);slots[idx===-1?i%6:idx].push(book);});
  for(let t=0;t<6;t++) {
    const x=t%2?4.55:-4.55, z=-.83+Math.floor(t/2)*5.55;
    const deck=slots[t];
    const w=3.65, d=2.15;
    for(const dx of [-1.48,1.48])for(const dz of [-.79,.79])b.add(box,x+dx,.49,z+dz,.18,.98,.18,'#554a37');
    b.add(box,x,.78,z,3.25,.18,1.78,'#6a523c');
    b.add(box,x,.98,z,w,.19,d,'#806143');b.add(box,x,1.087,z,w-.08,.025,d-.06,'#ac8a5c');
    lamp(b,l,x+(t%2?1.46:-1.46),1.1,z-.78,.58);
    if(deck.length){
      const maxCol=Math.max(1,Math.ceil(deck.length/2)), step=Math.min(.61,3.18/maxCol);
      deck.forEach((book,i)=>{
        const row=Math.floor(i/maxCol), col=i%maxCol, bx=x+(col-(Math.min(maxCol,deck.length-row*maxCol)-1)/2)*step;
        const bz=z-.37+row*.83, bw=Math.min(.49,step*.91);
        const cover=new T.Mesh(new T.BoxGeometry(bw,.075,.71),new T.MeshLambertMaterial({color:cloth[(t+i)%cloth.length]}));
        cover.position.set(bx,1.19,bz);cover.rotation.x=.23;group.add(cover);
        const paper=new T.Mesh(box,new T.MeshLambertMaterial({color:'#decc9e'}));paper.scale.set(bw*.96,.038,.686);cover.add(paper);
        const face=new T.Mesh(new T.PlaneGeometry(bw,.71),new T.MeshBasicMaterial({map:makeCover(book,t+i)}));
        face.rotation.x=-Math.PI/2;face.position.y=.040;cover.add(face);
        cover.userData.book=book;targets.push(cover);
      });
    }
    const label=isCurrent||year<2018?'Table '+['I','II','III','IV','V','VI'][t]:categories[t];
    sign(group,inscription(label,'#f3dfab','#5e5b49',52,440,86),x,.89,z+d/2+.025,1.16,.21);
  }
  const plate='./plates/'+(floor?year+'-':'')+'overhead.webp';
  const tex=atlas.load(plate);tex.colorSpace=T.SRGBColorSpace;
  const stage=sign(group,tex,-6.5,2.47,-15.08,4.15,floor?2.08:3.0);
  if(floor) {
    for(let i=0;i<floor.exhibits.length;i++) {
      const exhibit=floor.exhibits[i],tx=(exhibit.overhead[0]/100-.5)*4.15,py=(.5-exhibit.overhead[1]/100)*2.08;
      const hit=new T.Mesh(new T.PlaneGeometry(.55,.53),new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}));
      hit.position.set(tx-6.5,2.47+py,-15.05);hit.userData.book=featured.find(p=>p.id===exhibit.postId)||{id:exhibit.postId,title:exhibit.title};group.add(hit);targets.push(hit);
    }
  }
  b.finish();l.finish();
}
function shelves(group,posts,material,hiddenBook) {
  const items=posts.filter(p=>p.id!==hiddenBook);
  if(!items.length)return null;
  const mesh=new T.InstancedMesh(box,material,items.length),per=Math.ceil(items.length/70),span=3.49;
  items.forEach((book,i)=>{
    const bay=Math.floor(i/per), side=bay>=35?1:-1, col=i%per, row=bay%5, j=Math.floor(bay%35/5);
    const z=-13.2+j*4.3+(col-(per-1)/2)*(span/per);
    const h=.34+.17*random(i+19);
    dummy.position.set(side*8.41,.58+row*.59+h/2,z);
    dummy.scale.set(.26,h,span/per*.88);dummy.rotation.set(0,0,0);dummy.updateMatrix();
    mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,new T.Color(cloth[Math.floor(random(i+107)*cloth.length)]));
  });
  mesh.computeBoundingSphere();mesh.userData.books=items;group.add(mesh);return mesh;
}
function disposeDynamic(group,shared) {
  group.traverse(obj=>{
    if(!obj.isMesh)return;
    if(!shared.has(obj.geometry))obj.geometry.dispose();
    const mat=obj.material;
    if(!shared.has(mat)) {
      if(mat.map&&!Array.from(textureCache.values()).includes(mat.map))mat.map.dispose();
      mat.dispose();
    }
    if(obj.isInstancedMesh)obj.dispose();
  });
}
export function createWorld(canvas,{onFloor,onBook,onTarget,onWalk,onView}){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:false});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));renderer.outputColorSpace=T.SRGBColorSpace;
  const scene=new T.Scene();scene.background=new T.Color('#ebe6d9');scene.fog=new T.FogExp2('#a0b3ad',.015);
  const camera=new T.PerspectiveCamera(58,1,.08,170);
  camera.rotation.order='YXZ';
  scene.add(new T.HemisphereLight('#fff4d4','#818998',1.4));
  const sun=new T.DirectionalLight('#ffe9c6',1.22);sun.position.set(-21,42,25);scene.add(sun);
  const amber=new T.PointLight('#ffd494',60,24,1.7);amber.position.set(1,3,1);scene.add(amber);
  const stone=new T.MeshLambertMaterial({map:stoneCanvas()});
  const glow=new T.MeshBasicMaterial({color:'#ffffff'});
  const galleries=makeGalleries();scene.add(galleries);
  const cutaways=new T.Group();cutaways.visible=false;scene.add(cutaways);
  const structures=new Map();
  const shared=new Set([box,cylinder,sphere,stone,glow]);
  let dynamic=new T.Group(),targets=[],current=2025,data={featured:[],posts:[]},held,art=false,catalogOpen=false,walk=false;
  let yaw=.04,pitch=-.045,stairHeight=null,lastAngle=null;
  const player=v(-.85,0,13.52),keys=new Set(),ray=new T.Raycaster(),cursor=new T.Vector2(0,0);
  let pointer=null,dragged=false,lastTarget,frame=0,reachable=true;
  let foot=0,verticalSpeed=0,eye=1.65,grounded=true,wasLocked=false;
  const clock=new T.Clock(),cameraArt=new T.OrthographicCamera(-28,28,25,-25,.1,300);
  let artVariant='overview';
  function rebuild(){scene.remove(dynamic);disposeDynamic(dynamic,shared);dynamic=new T.Group();dynamic.position.y=yearY(current);targets=[];
    if(current<=2025){addGallery(dynamic,current,data.featured,stone,glow,targets,held);const stacks=shelves(dynamic,data.posts,stone,held);if(stacks)targets.push(stacks);}
    scene.add(dynamic);
  }
  function visibility() {
    if (!art) {
      for (const yr of years.filter(year=>Math.abs(year-current)<=2)) {
        if (!structures.has(yr)) {
          const structure=floorStructure(yr,stone,glow);
          structures.set(yr,structure);scene.add(structure);
        }
      }
    }
    for(const [yr,g] of structures)g.visible=!art&&Math.abs(yr-current)<=2;
    if(art&&!cutaways.children.length)for(const yr of years.filter(y=>y>=2022)){
      cutaways.add(floorStructure(yr,stone,glow,true));
    }
    cutaways.visible=art;galleries.visible=!art;galleries.position.y=yearY(current);amber.position.y=yearY(current)+3;
    scene.background.set(art?'#f7f5ee':'#ebe6d9');
    dynamic.visible=!art||current>=2022;
  }
  function setYear(yr,reset=true) {
    if(!years.includes(yr))return;
    current=yr;
    if(reset){player.set(-.85,yearY(yr),13.52);yaw=.04;pitch=-.045;stairHeight=null;lastAngle=null;foot=0;verticalSpeed=0;grounded=true;eye=1.65;}
    if(reset||data.year!==yr){data={year:yr,featured:[],posts:[]};rebuild();}
    visibility();onFloor(yr);
  }
  function arrive(x,depth) {
    const aisleX=clamp((x-.5)*16.8,-7.8,7.8);
    let aisleZ=-3+clamp(depth,0,1)*16.4;
    for(const tableZ of [-.83,4.72,10.27]) {
      if (Math.abs(Math.abs(aisleX)-4.55)<2.10 && Math.abs(aisleZ-tableZ)<1.6) {
        aisleZ=tableZ+(aisleZ<tableZ?-1.65:1.65);
      }
    }
    player.set(aisleX,yearY(current),aisleZ);
    yaw=Math.atan2(aisleX,aisleZ+9);pitch=-.045;begin();
  }
  function setData(catalog){if(catalog.year!==current)return;data=catalog;rebuild();}
  function setHeld(id){held=id;rebuild();}
  function setView(mode='walk'){
    releaseLook();art=mode!=='walk';artVariant=mode;keys.clear();visibility();resize();onView(mode);setTarget(null);
  }
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
    const aspect=w/h,span=artVariant==='plate'?Math.max(33,35/aspect):Math.max(46,44/aspect);
    cameraArt.left=-span*aspect/2;cameraArt.right=span*aspect/2;cameraArt.top=span/2;cameraArt.bottom=-span/2;
    const aim=artVariant==='plate'?v(0,3.55,-2.0):v(0,-3.8,-2.0);
    cameraArt.position.copy(aim).add(v(artVariant==='elevation'?0:39,artVariant==='elevation'?3:25,56));
    cameraArt.lookAt(aim);cameraArt.updateProjectionMatrix();
  }
  function setTarget(book,ok=true){
    if(lastTarget?.id===book?.id&&reachable===ok)return;lastTarget=book;reachable=ok;onTarget(book,ok);
  }
  function pick(pt=cursor){
    if(art||catalogOpen)return null;
    ray.setFromCamera(pt,camera);const hit=ray.intersectObjects(targets,false)[0];if(!hit)return null;
    const book=hit.object.userData.books?.[hit.instanceId]||hit.object.userData.book;
    return book?{book,hit}:null;
  }
  function point(x,y){const r=canvas.getBoundingClientRect();cursor.set((x-r.left)/r.width*2-1,1-(y-r.top)/r.height*2);}
  function readAt(pt){const p=pick(pt);if(p&&p.hit.distance<12){onBook(p.book);return true;}return false;}
  function begin(){if(!walk){walk=true;onWalk();}}
  function turn(dx,dy) {
    yaw-=dx*.0028;
    pitch=clamp(pitch-dy*.0028,-1.34,1.34);
  }
  function releaseLook() {
    if(document.pointerLockElement===canvas)document.exitPointerLock();
    pointer=null;keys.clear();
  }
  function lockLook() {
    if(document.pointerLockElement===canvas||typeof canvas.requestPointerLock!=='function')return;
    try {
      const requested=canvas.requestPointerLock();
      requested?.catch(()=>{});
    } catch {}
  }
  document.addEventListener('pointerlockchange',()=>{
    const locked=document.pointerLockElement===canvas;
    document.body.classList.toggle('mouselook',locked);
    if(wasLocked&&!locked){keys.clear();pointer=null;}
    wasLocked=locked;
  });
  document.addEventListener('mousemove',e=>{
    if(document.pointerLockElement===canvas&&!catalogOpen&&!art)turn(e.movementX,e.movementY);
  });
  canvas.addEventListener('pointerdown',e=>{
    if(catalogOpen||art||e.button!==0)return;
    begin();canvas.focus();
    if(document.pointerLockElement===canvas){readAt(new T.Vector2());return;}
    pointer={x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY};
    point(e.clientX,e.clientY);dragged=false;
    if(e.pointerType==='mouse'&&readAt(cursor)){pointer=null;return;}
    canvas.setPointerCapture(e.pointerId);
    if(e.pointerType==='mouse')lockLook();
  });
  canvas.addEventListener('pointermove',e=>{
    if(document.pointerLockElement===canvas){cursor.set(0,0);return;}
    point(e.clientX,e.clientY);if(!pointer)return;
    const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;
    if(Math.hypot(pointer.startX-e.clientX,pointer.startY-e.clientY)>3)dragged=true;
    if(dragged)turn(dx,dy);
    pointer.x=e.clientX;pointer.y=e.clientY;
  });
  canvas.addEventListener('pointerup',e=>{if(pointer&&!dragged&&e.pointerType!=='mouse')readAt(cursor);pointer=null;});
  canvas.addEventListener('pointercancel',()=>{pointer=null;});
  canvas.addEventListener('pointerleave',()=>{if(!pointer)cursor.set(0,0);});
  function tableHeight(x,z) {
    if(Math.abs(Math.abs(x)-4.55)>1.98)return 0;
    const centers=current>2025?[-55,-37,-19,22,36]:[-55,-37,-19,-.83,4.72,10.27,22,36];
    return centers.some(center=>Math.abs(z-center)<1.23)?1.13:0;
  }
  function move(dx,dz) {
    const nx=clamp(player.x+dx,-8.02,8.02),nz=clamp(player.z+dz,galleryLimits.back,galleryLimits.front);
    if(tableHeight(nx,nz)>foot+.08)return;
    if(Math.hypot(nx+2.92,nz-2.06)<1.0&&foot<.78)return;
    if(nz<-15 && nz>-16 && Math.abs(nx)>2.48)return;
    if(nz<-16 && Math.abs(nx)>7.28)return;
    if(nz>15.15 && Math.abs(nx)>7.28)return;
    if(nz<-16||nz>15) {
      for(const z of galleryPiers) {
        if(Math.abs(nz-z)<.64 && Math.abs(Math.abs(nx)-5.58)<.7)return;
      }
    }
    const r=Math.hypot(nx,nz-REAR), angle=Math.atan2(nx,nz-REAR);
    const shaft=Math.abs(nx)<4.67&&nz<-4.14&&nz>-13.55;
    const bridge=Math.abs(nx)<.99&&nz>-6.15;
    if(shaft&&!bridge&&(r<R-.84||r>R+.86))return;
    if(shaft&&r<R+.86&&r>R-.84) {
      if(lastAngle===null&&Math.abs(angle)>.36)return;
      const prev=lastAngle??0, delta=Math.atan2(Math.sin(angle-prev),Math.cos(angle-prev));
      const proposed=(stairHeight??yearY(current))+delta/TAU*H;
      if(proposed<yearY(basementYear)-.08||proposed>yearY(2027)+.08)return;
      stairHeight=proposed;lastAngle=angle;player.y=stairHeight;
      const nearest=clamp(2025+Math.round(player.y/H),basementYear,2027);
      if(nearest!==current)setYear(nearest,false);
    } else {
      if(stairHeight!==null&&Math.abs(stairHeight-yearY(current))>.33)return;
      stairHeight=null;lastAngle=null;player.y=yearY(current);
    }
    player.x=nx;player.z=nz;
  }
  const movement=new Set(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','shift','control',' ']);
  window.addEventListener('keydown',e=>{
    if(catalogOpen||art||e.target.closest?.('input, textarea, select, button, a, [contenteditable=true]'))return;
    const k=e.key.toLowerCase();if(movement.has(k)){e.preventDefault();keys.add(k);begin();cursor.set(0,0);
      if(k===' '&&!e.repeat&&grounded){verticalSpeed=6.15;grounded=false;}}
    if(k==='e'&&walk){e.preventDefault();readAt(new T.Vector2());}
  });
  window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
  window.addEventListener('blur',()=>keys.clear());
  function draw(){
    requestAnimationFrame(draw);const dt=Math.min(clock.getDelta(),.06);
    if(document.hidden)return;
    if(!art&&!catalogOpen) {
      const forward=Number(keys.has('w')||keys.has('arrowup'))-Number(keys.has('s')||keys.has('arrowdown'));
      const side=Number(keys.has('d')||keys.has('arrowright'))-Number(keys.has('a')||keys.has('arrowleft'));
      const crouching=keys.has('control');
      const stride=crouching?1.7:keys.has('shift')?6.4:3.8;
      const speed=dt*stride/(forward&&side?Math.SQRT2:1);
      const dx=(-Math.sin(yaw)*forward+Math.cos(yaw)*side)*speed, dz=(-Math.cos(yaw)*forward-Math.sin(yaw)*side)*speed;
      if(dx||dz){move(dx,0);move(0,dz);}
      const ground=tableHeight(player.x,player.z);
      verticalSpeed-=14.2*dt;foot+=verticalSpeed*dt;
      if(foot<=ground){foot=ground;verticalSpeed=0;grounded=true;} else grounded=false;
      eye=T.MathUtils.damp(eye,crouching ? .91 : 1.65,16,dt);
      camera.position.set(player.x,player.y+foot+eye,player.z);camera.rotation.set(pitch,yaw,0,'YXZ');camera.updateMatrixWorld();
      if(frame++%5===0){const p=pick();setTarget(p?.book,p?.hit.distance<12);}
    }
    renderer.render(scene,art?cameraArt:camera);
  }
  new ResizeObserver(resize).observe(canvas);resize();visibility();rebuild();draw();
  return {setYear,setData,setHeld,setView,begin,arrive,lockLook,pause(active){catalogOpen=active;keys.clear();if(active){releaseLook();setTarget(null);}},
    jog(key,active){if(active){begin();keys.add(key);}else keys.delete(key);},
    focus:()=>canvas.focus(), getYear:()=>current};
}
