import * as T from 'three';

const stoneColor = '#e6d2ad', shadowStone = '#bda77f', oak = '#634329', brass = '#b69456';
const cube = new T.BoxGeometry(1, 1, 1);
const shaft = new T.CylinderGeometry(.5, .5, 1, 12);
const base = new T.CylinderGeometry(.5, .58, 1, 12);
const panel = new T.PlaneGeometry(1, 1);
const crownRib = new T.TorusGeometry(1, .031, 8, 42, Math.PI);
const slenderRib = new T.TorusGeometry(1, .014, 8, 42, Math.PI);
const floorRanges = [[-64.5,-15.5],[-15.5,-13.55],[-4.13,43]];
const bayCenters = [-62,-53,-44,-35,-26,-17,-8,1,10,19,28,37];
export const galleryPiers=bayCenters.filter(z=>z<-15||z>15);
export const galleryLimits = {back: -64, front: 42};

function asset(name,repeatX=1,repeatY=1) {
  const texture=new T.TextureLoader().load('./hall/'+name+'.webp');
  texture.name='hall/'+name;
  texture.colorSpace=T.SRGBColorSpace;
  texture.wrapS=texture.wrapT=T.RepeatWrapping;
  texture.repeat.set(repeatX,repeatY);
  texture.anisotropy=4;
  return texture;
}
function barrel() {
  const positions=[],uv=[],indices=[];
  for(let depth=0;depth<=1;depth++) {
    for(let i=0;i<=36;i++) {
      const a=Math.PI*i/36;
      positions.push(8.7*Math.cos(a),4.55+6.87*Math.sin(a),-65.2+108.6*depth);
      uv.push(i/8,depth*24);
      if(depth&&i){const j=37+i;indices.push(i-1,i,j,j,j-1,i-1);}
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();
  return g;
}
function shelfMaterial(texture) {
  return new T.MeshBasicMaterial({map:texture,color:'#ddc8ae',side:T.DoubleSide});
}
export function makeGalleries() {
  const group=new T.Group();group.name='Long reading galleries';
  const stone=asset('stone'),shelves=asset('shelves'),vista=asset('vista');
  const stoneMat=new T.MeshLambertMaterial({map:stone,side:T.DoubleSide});
  const trim=new T.MeshLambertMaterial();
  const bookMat=shelfMaterial(shelves);
  const glass=new T.MeshBasicMaterial({color:'#ffe9b2',side:T.DoubleSide});
  const panes=new T.MeshBasicMaterial({map:asset('glass'),side:T.DoubleSide});
  const backMat=new T.MeshBasicMaterial({map:vista,side:T.DoubleSide});
  const sunlight=new T.MeshBasicMaterial({map:asset('daylight'),transparent:true,depthWrite:false,side:T.DoubleSide});
  const shade=new T.MeshBasicMaterial({map:asset('shadow'),transparent:true,depthWrite:false,side:T.DoubleSide});
  const wallShade=new T.MeshBasicMaterial({map:shade.map,transparent:true,opacity:.67,depthWrite:false,side:T.DoubleSide});
  const batches=new Map(),dummy=new T.Object3D();
  function put(geo,mat,x,y,z,w,h,d,color,rx=0,ry=0,rz=0) {
    const key=geo.uuid+mat.uuid;
    if(!batches.has(key))batches.set(key,{geo,mat,instances:[]});
    dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(rx,ry,rz);dummy.updateMatrix();
    batches.get(key).instances.push([dummy.matrix.clone(),new T.Color(color)]);
  }
  function plinth(x,z,at,side) {
    put(cube,stoneMat,x,.11+at,z,side*1.27,.22,side*1.29,stoneColor);
    put(base,stoneMat,x,.29+at,z,side*1.19,.20,side*1.19,stoneColor);
    put(shaft,stoneMat,x,.47+at,z,side,.18,side,shadowStone);
  }
  function column(x,z,at,top,side) {
    plinth(x,z,at,side);
    put(shaft,stoneMat,x,(at+top)/2,z,side*.74,top-at-.65,side*.74,'#f4e7cb');
    put(base,stoneMat,x,top-.26,z,side,.30,side,stoneColor,Math.PI);
    put(cube,stoneMat,x,top,z,side*1.23,.21,side*1.23,stoneColor);
  }
  function bookshelf(x,z,direction,upper) {
    const y=upper?4.98:.22, height=upper?3.68:4.22, width=7.96;
    put(panel,bookMat,x,y+height/2,z,width,height,1,direction>0?'#ead6ba':'#b5b8bd',0,direction*Math.PI/2);
    for(let row=0;row<=6;row++)put(cube,trim,x+.095*direction,y+height*row/6,z,.19,row===0||row===6?.14:.038,width+.08,oak);
    for(const edge of [-1,1])put(cube,trim,x+.07*direction,y+height/2,z+edge*width/2,.22,height+.15,.15,'#5a3823');
  }
  function window(x,z,side) {
    const dir=side<0?1:-1;
    put(panel,panes,x,8.21,z,4.9,4.46,1,side<0?'#fff8cf':'#94bdd1',0,dir*Math.PI/2);
    for(let j=-2;j<=2;j++)put(cube,stoneMat,x+.11*dir,8.21,z+j*.93,.18,4.5,j===0?.19:.08,stoneColor);
    for(let j=-1;j<=1;j++)put(cube,stoneMat,x+.13*dir,8.21+j*1.06,z,.21,.09,4.9,stoneColor);
  }
  for(const z of bayCenters){
    for(const side of [-1,1]) {
      const x=side*8.63,dir=-side;
      bookshelf(x,z+4.45,dir,false);
      if((z+62)%18===0)window(x,z+4.45,side);else bookshelf(x,z+4.45,dir,true);
      column(side*8.13,z,0,4.65,.94);
      column(side*8.13,z,4.77,8.82,.69);
      put(cube,stoneMat,side*7.96,4.52,z+4.45,1.45,.32,9.0,shadowStone);
      put(cube,stoneMat,side*7.25,4.67,z+4.45,.25,.13,9.02,stoneColor);
      put(cube,trim,side*7.28,5.52,z+4.45,.073,.073,9.04,brass);
      for(let k=0;k<8;k++)put(shaft,trim,side*7.28,5.07,z+.45+k*1.12,.047,.9,.047,brass);
      if(z<-15||z>15)column(side*5.58,z,0,4.65,.87);
      put(panel,wallShade,side*7.75,.048,z+4.42,7.1,16.4,1,'#fff',-Math.PI/2);
      if(side<0&&(z+62)%18===0){
        put(panel,sunlight,-1.9,.057,z+3.4,13.2,6.8,1,'#fff6cc',-Math.PI/2,0,.48);
      }
    }
    put(crownRib,stoneMat,0,4.65,z,8.18,6.42,7.4,stoneColor);
    for(const dz of [-.32,.32])put(slenderRib,trim,0,4.65,z+dz,8.2,6.44,6.9,shadowStone);
    put(cube,stoneMat,0,11.04,z,.54,.39,.91,stoneColor);
  }
  const vault=new T.Mesh(barrel(),new T.MeshLambertMaterial({map:stone,color:'#9ea7b2',side:T.DoubleSide}));group.add(vault);
  function floor(x,z,w,h) {
    const tex=stone.clone();tex.needsUpdate=true;tex.repeat.set(w/4.9,h/4.9);
    const walkSurface=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshLambertMaterial({map:tex,color:'#c7bdaf'}));
    walkSurface.rotation.x=-Math.PI/2;walkSurface.position.set(x,.032,z);group.add(walkSurface);
  }
  for(const [a,b] of floorRanges)floor(0,(a+b)/2,17.3,b-a);
  for(const side of [-1,1])floor(side*6.96,-8.84,4.65,9.42);
  const parchment=new T.MeshBasicMaterial({map:asset('scholar'),side:T.DoubleSide,alphaTest:.38});
  const rustRobe=new T.MeshBasicMaterial({map:asset('reader'),side:T.DoubleSide,alphaTest:.38});
  const metal=new T.MeshLambertMaterial({color:'#b79143',emissive:'#392505',emissiveIntensity:.25});
  const orbit=new T.TorusGeometry(1,.033,8,48);
  const globe=new T.SphereGeometry(.42,24,16);
  put(cube,stoneMat,-2.92,.23,2.06,1.40,.46,1.40,stoneColor);
  put(base,metal,-2.92,.56,2.06,.85,.25,.85,'#fff3c6');
  put(shaft,metal,-2.92,.91,2.06,.31,.57,.31,'#fff4c3');
  put(globe,metal,-2.92,1.61,2.06,.84,.84,.84,'#9ab3a0');
  for(const [rx,ry,rz] of [[0,0,.43],[.1,1.1,.23],[Math.PI/2,.08,.31],[.91,.3,-.5]]){
    put(orbit,metal,-2.92,1.61,2.06,.84,.84,.84,'#fff0ad',rx,ry,rz);
  }
  function contact(x,z,w,d) {
    put(panel,shade,x,.052,z,w,d,1,'#fff',-Math.PI/2);
  }
  function deskShadow(x,z){
    contact(x+.25,z+.15,5.5,3.55);
    for(const dx of [-1.45,1.45])for(const dz of [-.78,.78])contact(x+dx,z+dz,1.10,.86);
  }
  for(const z of [-.83,4.72,10.27])for(const x of [-4.55,4.55])deskShadow(x,z);
  contact(-2.92,2.06,3.5,2.95);
  for(const side of [-1,1])for(const z of bayCenters)contact(side*8.1,z,3.8,2.75);
  function writer(x,z,mat,dir=1) {
    const timber='#634831';
    put(cube,trim,x,.57,z-.19,.71,.12,.68,timber);
    for(const sx of [-.28,.28])for(const sz of [-.25,.25])put(cube,trim,x+sx,.29,z+sz-.19,.065,.58,.065,timber);
    put(cube,trim,x,1.02,z-.5,.68,.31,.07,'#805736');
    contact(x,z-.04,1.75,1.65);
    put(panel,mat,x,1.47,z,dir*.91,1.05,1,'#fff5df',0,Math.PI*.08);
  }
  for(const [x,z,mat,dir] of [[-5.1,3.91,rustRobe,1],[4.5,-1.63,parchment,-1],[-3.96,9.45,parchment,1]])writer(x,z,mat,dir);
  for(const [i,z] of [-55,-37,-19,22,36].entries())for(const side of [-1,1]){
    const x=side*4.55;
    deskShadow(x,z);
    for(const dx of [-1.35,1.35])for(const dz of [-.64,.64])put(cube,trim,x+dx,.49,z+dz,.15,.98,.15,oak);
    put(cube,trim,x,1.01,z,3.35,.19,1.75,'#8c5933');
    put(cube,trim,x+.23,1.13,z,.79,.056,.56,'#a17b50',0,.05);
    put(cube,trim,x+.23,1.17,z,.74,.030,.54,'#f5deb1',0,.05);
    put(shaft,metal,x-1.1,1.37,z,.15,.53,.15,brass);
    put(base,glass,x-1.1,1.73,z,.44,.29,.44,'#ffe4a0');
    if((i+side)%3!==0)writer(x+.15,z-.81,i%2?rustRobe:parchment,side);
  }
  for(const z of [-65.15,43.45]) {
    const dir=z<0?0:Math.PI;
    put(panel,backMat,0,4.66,z,17.6,10.1,1,'#ffffff',0,dir);
    for(const side of [-1,1])column(side*6.81,z,0,5.82,1.18);
    put(crownRib,stoneMat,0,5.82,z,6.81,4.99,7.4,stoneColor);
  }
  for(const {geo,mat,instances} of batches.values()){
    const mesh=new T.InstancedMesh(geo,mat,instances.length);
    for(let i=0;i<instances.length;i++){mesh.setMatrixAt(i,instances[i][0]);mesh.setColorAt(i,instances[i][1]);}
    mesh.computeBoundingSphere();if(mat===shade||mat===wallShade)mesh.renderOrder=1;else if(mat===sunlight)mesh.renderOrder=2;group.add(mesh);
  }
  return group;
}
