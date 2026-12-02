import * as T from 'three';

const steps=52, fullTurn=2*Math.PI, inner=2.33, outer=4.17;
const first=-Math.PI/steps, last=fullTurn+first;
const thetaPerStep=fullTurn/steps;
export const stairRise=12;

function sweep(sections) {
  const positions=[],uv=[],colors=[],indices=[];
  for(const {profile,start,end,segments,height} of sections) {
    for(let face=0;face<profile.length;face++) {
      const [r0,h0,tint]=profile[face];
      const [r1,h1]=profile[(face+1)%profile.length];
      const color=new T.Color(tint);
      let vertex=positions.length/3;
      for(let i=0;i<=segments;i++) {
        const angle=start+(end-start)*i/segments;
        const elevation=height(angle);
        for(const [r,h] of [[r0,h0],[r1,h1]]) {
          positions.push(r*Math.sin(angle),elevation+h,r*Math.cos(angle));
          uv.push(angle*r/2.3,(h+r)/2.3);
          colors.push(color.r,color.g,color.b);
        }
        if(i<segments)indices.push(vertex,vertex+2,vertex+3,vertex,vertex+3,vertex+1);
        vertex+=2;
      }
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);geometry.computeVertexNormals();
  return geometry;
}

const flightHeight=angle=>angle/fullTurn*stairRise;
const flight={start:first,end:last,segments:104,height:flightHeight};
const limestone=sweep([{...flight,profile:[
  [inner+.04,-.64,'#b2a083'],[outer-.10,-.64,'#a79a80'],
  [outer-.10,-.54,'#d9c6a5'],[outer-.03,-.51,'#bba98b'],
  [outer-.03,-.35,'#e0cdae'],[outer+.015,-.31,'#c6b38d'],
  [outer+.015,-.20,'#d1b98e'],[outer-.045,-.16,'#dac4a5'],
  [inner,-.16,'#a79374'],[inner,-.50,'#c8b596'],
]}]);

function tube(radius,elevation,halfWidth,halfHeight,tint,gate) {
  const profile=[];
  for(let j=0;j<10;j++){
    const angle=fullTurn*j/10;
    profile.push([radius+halfWidth*Math.cos(angle),elevation+halfHeight*Math.sin(angle),tint]);
  }
  return {...flight,start:gate?thetaPerStep*2.5:first,end:gate?fullTurn-thetaPerStep*2.5:last,profile};
}
const ironwork=sweep([
  tube(inner+.06,1.04,.078,.064,'#9c7548',false),
  tube(inner+.06,.23,.032,.030,'#5b6054',false),
  tube(outer-.06,1.05,.090,.075,'#c39a5e',true),
  tube(outer-.06,.23,.038,.032,'#64695a',true),
]);

const wash=new T.TextureLoader().load('./hall/stone.webp');
wash.colorSpace=T.SRGBColorSpace;wash.wrapS=wash.wrapT=T.RepeatWrapping;
const stone=new T.MeshLambertMaterial({map:wash,vertexColors:true});
const metal=new T.MeshLambertMaterial({vertexColors:true});
const ashlar=new T.CylinderGeometry(.5,.5,1,12);
const pedestal=new T.CylinderGeometry(.45,.58,1,12);
const turning=new T.LatheGeometry([[.043,0],[.080,.05],[.061,.12],[.045,.23],[.063,.41],[.042,.52],[.035,.68],[.065,.75],[.053,.80]].map(([r,y])=>new T.Vector2(r,y)),8);
const finial=new T.SphereGeometry(.5,10,8);

function treadGeometry() {
  const shape=new T.Shape();
  const half=thetaPerStep/2;
  shape.moveTo(inner*Math.sin(-half),-inner*Math.cos(-half));
  shape.lineTo(outer*Math.sin(-half),-outer*Math.cos(-half));
  shape.absarc(0,0,outer,-Math.PI/2-half,-Math.PI/2+half,false);
  shape.lineTo(inner*Math.sin(half),-inner*Math.cos(half));
  shape.absarc(0,0,inner,-Math.PI/2+half,-Math.PI/2-half,true);
  shape.closePath();
  const wedge=new T.ExtrudeGeometry(shape,{depth:.32,bevelEnabled:false,curveSegments:3});
  wedge.rotateX(-Math.PI/2);wedge.translate(0,-.32,0);
  return wedge;
}
const tread=treadGeometry();

const corbelOutline=new T.Shape();
corbelOutline.moveTo(.51,-1.47);
corbelOutline.lineTo(.87,-1.47);
corbelOutline.bezierCurveTo(.98,-.92,1.36,-.79,1.65,-.74);
corbelOutline.bezierCurveTo(1.87,-.71,2.02,-.64,2.12,-.57);
corbelOutline.lineTo(2.54,-.57);corbelOutline.lineTo(2.54,-.44);
corbelOutline.lineTo(.51,-.44);corbelOutline.closePath();
const corbel=new T.ExtrudeGeometry(corbelOutline,{depth:.43,bevelEnabled:false,curveSegments:6});
corbel.rotateY(-Math.PI/2);corbel.translate(.215,0,0);

export function addSpiralStair(group,b,rear,hasFlight) {
  b.add(ashlar,0,stairRise/2,rear,1.27,stairRise,1.27,'#a49376');
  for(const at of [.11,.38,3.96,7.96,11.78]){
    b.add(pedestal,0,at,rear,at<.4?1.85:1.53,.24,at<.4?1.85:1.53,'#caba99');
    b.add(ashlar,0,at+.13,rear,1.48,.055,1.48,'#977d55');
  }
  if(!hasFlight)return;
  for(let quarter=0;quarter<4;quarter++){
    const height=quarter*stairRise/4;
    b.add(corbel,0,height,rear,1,1,1,'#b9a483',0,quarter*Math.PI/2);
  }
  for(const [geometry,material] of [[limestone,stone],[ironwork,metal]]){
    const mesh=new T.Mesh(geometry,material);
    mesh.position.z=rear;group.add(mesh);
  }
  for(let i=0;i<steps;i++){
    const angle=i*thetaPerStep, level=i/steps*stairRise;
    b.add(tread,0,level,rear,1,1,1,i%5===0?'#d6bc94':'#c8ad87',0,angle);
    if(i%2!==0)continue;
    for(const rad of [inner+.06,outer-.06]){
      if(rad>3&&(i<3||i>steps-3))continue;
      const x=rad*Math.sin(angle),z=rear+rad*Math.cos(angle);
      b.add(ashlar,x,level+.11,z,.17,.22,.17,'#9d8769');
      b.add(turning,x,level+.20,z,1,1,1,'#65695b');
    }
  }
  for(const i of [2.5,steps-2.5]){
    const angle=i*thetaPerStep,level=i/steps*stairRise,rad=outer-.06;
    const x=rad*Math.sin(angle),z=rear+rad*Math.cos(angle);
    b.add(pedestal,x,level+.14,z,.37,.29,.37,'#ccba99');
    b.add(ashlar,x,level+.57,z,.23,.84,.23,'#9f8e70');
    b.add(ashlar,x,level+.98,z,.29,.11,.29,'#b59a71');
    b.add(finial,x,level+1.12,z,.22,.24,.22,'#c39b59');
  }
}
