(()=>{
const scene=new THREE.Scene(); scene.background=new THREE.Color(0xb7d7d1); scene.fog=new THREE.Fog(0xb7d7d1,42,105);
const camera=new THREE.PerspectiveCamera(55,innerWidth/innerHeight,.1,220);
const renderer=new THREE.WebGLRenderer({antialias:true}); renderer.setPixelRatio(Math.min(devicePixelRatio,1.7)); renderer.setSize(innerWidth,innerHeight); renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap; document.querySelector('#game').appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xfff1cf,0x52664c,1.05)); const sun=new THREE.DirectionalLight(0xffe4a8,1.20); sun.position.set(-18,30,16); sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); scene.add(sun);
const M=(c,r=.82)=>new THREE.MeshStandardMaterial({color:c,roughness:r});

const SAVE_KEY116="chanPhanKanBuild003";
let student116={firstName:"",lastName:"",number:"",room:"",gender:"boy"};
try{
  const save116=JSON.parse(localStorage.getItem(SAVE_KEY116)||"null");
  if(save116?.student)student116={...student116,...save116.student};
}catch(e){}

function mesh(g,m,x=0,y=0,z=0,parent=scene){const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;parent.add(o);return o}
function box(x,y,z,c,px=0,py=0,pz=0,parent=scene){return mesh(new THREE.BoxGeometry(x,y,z),M(c),px,py,pz,parent)}
function cyl(rt,rb,h,c,x,y,z,parent=scene,n=10){return mesh(new THREE.CylinderGeometry(rt,rb,h,n),M(c),x,y,z,parent)}
// terrain + historical paths
box(96,.35,76,0x6d925b,0,-.2,0); box(12,.08,50,0xb79c72,0,.02,12); box(70,.08,7,0xc4ad84,0,.025,25);
for(let i=-42;i<=42;i+=4){ box(3.5,.04,1.2,0xa18c6d,i,.06,25); }
// shrubs and trees
function tree(x,z,s=1){
  const g=new THREE.Group();scene.add(g);g.position.set(x,0,z);
  const leafDark=M(0x315a31),leafMid=M(0x46733b),leafLight=M(0x506e43);

  const trunk=box(.82*s,5.0*s,.82*s,0x67462d,0,2.5*s,0,g);
  trunk.castShadow=true;

  function branch(px,py,pz,w,h,d,rz=0,ry=0){
    const b=box(w*s,h*s,d*s,0x5a3b27,px*s,py*s,pz*s,g);
    b.rotation.z=rz;b.rotation.y=ry;b.castShadow=true;return b;
  }
  branch(-.62,4.55,0,.42,2.15,.42,.70,.15);
  branch(.72,4.45,.06,.42,2.10,.42,-.72,-.18);
  branch(0,5.00,-.35,.38,1.75,.38,.10,.75);
  branch(-.15,5.15,.42,.34,1.55,.34,-.05,-.72);

  function leafBlock(px,py,pz,w,h,d,mat){
    const m=mesh(new THREE.BoxGeometry(w*s,h*s,d*s),mat,px*s,py*s,pz*s,g);
    m.castShadow=true;m.receiveShadow=true;return m;
  }

  leafBlock(-1.55,5.30,.15,2.7,1.25,2.25,leafDark);
  leafBlock( 1.45,5.35,-.05,2.8,1.35,2.35,leafMid);
  leafBlock( 0.00,5.55,.75,2.8,1.20,2.00,leafLight);
  leafBlock( 0.00,5.55,-.95,2.5,1.25,1.90,leafDark);
  leafBlock(-.95,6.25,-.15,2.7,1.35,2.20,leafMid);
  leafBlock(1.05,6.35,.18,2.6,1.40,2.15,leafDark);
  leafBlock(0,6.40,.95,2.15,1.20,1.75,leafLight);
  leafBlock(-.55,7.15,0,2.25,1.25,1.95,leafDark);
  leafBlock(.75,7.20,.10,2.15,1.20,1.85,leafMid);
  leafBlock(.05,7.75,0,1.80,1.05,1.60,leafLight);
  leafBlock(-2.05,6.05,-.25,1.35,1.05,1.35,leafLight);
  leafBlock(2.05,6.05,.10,1.35,1.00,1.30,leafLight);
}
[[-34,-13,1.2],[-26,14,1],[-35,23,1.15],[34,-12,1.1],[27,15,.95],[37,24,1.15],[-18,-20,.85],[19,-21,.9]].forEach(v=>tree(...v));
function bush(x,z,scale=1){
  const g=new THREE.Group();scene.add(g);g.position.set(x,0,z);
  const dark=M(0x486f39),mid=M(0x5f8446),light=M(0x587348);

  function leaf(px,py,pz,w,h,d,mat){
    const m=mesh(new THREE.BoxGeometry(w*scale,h*scale,d*scale),mat,px*scale,py*scale,pz*scale,g);
    m.castShadow=true;m.receiveShadow=true;return m;
  }

  // compact trimmed shrub — low, asymmetrical, no huge cubes
  leaf(-.34,.33,0,.82,.52,.72,dark);
  leaf(.34,.36,.02,.86,.58,.74,mid);
  leaf(0,.66,-.02,.72,.36,.66,light);
}
// Build 133 Rollback — อาคารเรียนหลังแรก อิงภาพประวัติศาสตร์
const school=new THREE.Group(); scene.add(school);

const oldWood=0x6c4b34, oldWoodDark=0x463126, oldWoodMid=0x8b6748;
const plaster=0xe5dcc5, plasterShade=0xc8bda5;
const windowDark=0x314141, roofColor=0x5b5148, roofEdge=0x3f3832;
const stepColor=0x81715f;

// หลังคาปั้นหยาทรงยาว มีสันกลางยาวเหมือนภาพเก่า
function hippedRoof117(w,d,y,z,parent){
  // Build 133 Rollback — indexed hipped-roof geometry
  // 4 eave corners + 2 ridge endpoints
  const hh=2.15;
  const ri=d*.34;

  const vertices=new Float32Array([
    -w/2, 0, -d/2,   // 0 front-left eave
     w/2, 0, -d/2,   // 1 front-right eave
     w/2, 0,  d/2,   // 2 back-right eave
    -w/2, 0,  d/2,   // 3 back-left eave
    -w/2+ri, hh, 0,  // 4 left ridge
     w/2-ri, hh, 0   // 5 right ridge
  ]);

  // Correct winding for four roof planes:
  // front trapezoid, back trapezoid, left hip, right hip
  const indices=[
    0,1,5,  0,5,4,
    3,4,5,  3,5,2,
    0,4,3,
    1,2,5
  ];

  const geom=new THREE.BufferGeometry();
  geom.setAttribute('position',new THREE.BufferAttribute(vertices,3));
  geom.setIndex(indices);
  geom.computeVertexNormals();

  const mat=new THREE.MeshStandardMaterial({
    color:roofColor,
    roughness:.94,
    side:THREE.DoubleSide,
    flatShading:false
  });

  const roof=new THREE.Mesh(geom,mat);
  roof.position.set(0,y,z);
  roof.castShadow=true;
  roof.receiveShadow=true;
  parent.add(roof);

  // Build 133 Rollback: subtle roof tile rows to avoid a flat single-color roof.
  const rowCount=9;
  for(let i=1;i<rowCount;i++){
    const t=i/rowCount;
    const zFront=z-d/2 + (d/2)*t;
    const zBack=z+d/2 - (d/2)*t;
    const yRow=y + hh*t*.88;
    const rowW=w - (2*ri*t);
    box(Math.max(2,rowW),.045,.07,0x75685c,0,yRow,zFront,parent);
    box(Math.max(2,rowW),.045,.07,0x75685c,0,yRow,zBack,parent);
  }

  // ridge + eave trim
  box(w-2*ri,.13,.15,roofEdge,0,y+hh+.03,z,parent);
  box(w+.44,.13,.15,roofEdge,0,y-.04,z-d/2-.07,parent);
  box(w+.44,.13,.15,roofEdge,0,y-.04,z+d/2+.07,parent);

  // side fascia, improves silhouette from oblique angles
  const sideLen=Math.hypot(ri,d/2);
  const sideAngle=Math.atan2(hh,sideLen);
  const leftMidX=-w/2+ri/2;
  const rightMidX=w/2-ri/2;
  box(sideLen,.12,.14,roofEdge,leftMidX,y+hh/2,z-d/4,parent).rotation.z=sideAngle;
  box(sideLen,.12,.14,roofEdge,rightMidX,y+hh/2,z-d/4,parent).rotation.z=-sideAngle;

  return roof;
}
// ฐานอาคารต่ำและยาว
box(31.4,.52,8.2,0xb4a991,0,.68,-12,school);
box(31.8,.22,8.7,stepColor,0,.31,-12,school);

// ตัวอาคารด้านหลังระเบียง
box(30.4,3.55,4.45,plaster,0,3.05,-13.45,school);

// ระเบียงด้านหน้าเต็มแนว
box(30.8,.26,2.80,oldWoodMid,0,1.42,-9.72,school);
box(31.0,.22,.22,oldWoodDark,0,5.42,-8.54,school);

// เสาระเบียงถี่สม่ำเสมอ
for(let x=-14.2;x<=14.21;x+=2.58){
  box(.23,3.90,.23,oldWood,x,3.39,-8.72,school);
  box(.36,.30,.36,oldWoodDark,x,1.49,-8.72,school);
}

// ช่องหน้าต่างยาว
const wx=[-12.1,-9.35,-6.60,-3.85,3.85,6.60,9.35,12.1];
for(const x of wx){
  box(1.52,2.00,.14,oldWood,x,3.30,-11.13,school);
  box(1.27,1.75,.18,windowDark,x,3.30,-10.99,school);
  box(.07,1.72,.20,plasterShade,x,3.30,-10.87,school);
  box(1.24,.07,.20,plasterShade,x,3.30,-10.87,school);
}

// ประตูคู่กลาง
box(3.08,3.03,.25,oldWoodDark,0,3.02,-11.08,school);
box(1.25,2.66,.14,0x57402f,-.70,3.01,-10.91,school);
box(1.25,2.66,.14,0x57402f,.70,3.01,-10.91,school);

// Build 133 Rollback — ราวระเบียงลายกากบาท X อิงภาพประวัติศาสตร์จริง
function railX121(a,b,z){
  const panelW=2.45;
  const railYLow=1.72;
  const railYHigh=2.42;
  const railH=railYHigh-railYLow;

  // top and bottom rails
  box(b-a,.12,.12,oldWoodDark,(a+b)/2,railYLow,z,school);
  box(b-a,.13,.13,oldWoodDark,(a+b)/2,railYHigh,z,school);

  for(let x=a;x<b-.05;x+=panelW){
    const right=Math.min(x+panelW,b);
    const w=right-x;
    const mid=(x+right)/2;

    // vertical posts separating each X panel
    box(.10,railH+.12,.10,oldWood, x, (railYLow+railYHigh)/2,z,school);
    if(right>=b-.05) box(.10,railH+.12,.10,oldWood,right,(railYLow+railYHigh)/2,z,school);

    // X diagonals
    const diagLen=Math.hypot(w,railH);
    const ang=Math.atan2(railH,w);

    const d1=box(diagLen,.09,.09,oldWood,mid,(railYLow+railYHigh)/2,z-.01,school);
    d1.rotation.z=ang;

    const d2=box(diagLen,.09,.09,oldWood,mid,(railYLow+railYHigh)/2,z+.01,school);
    d2.rotation.z=-ang;
  }
}
railX121(-14.1,-2.35,-8.47);
railX121(2.35,14.1,-8.47);

// หลังคาหลัก
hippedRoof117(33.0,10.25,5.34,-12,school);

// หน้าจั่วกลาง
const shp=new THREE.Shape();
shp.moveTo(-2.55,0); shp.lineTo(0,1.66); shp.lineTo(2.55,0); shp.lineTo(-2.55,0);
const gable117=new THREE.Mesh(new THREE.ShapeGeometry(shp),M(plaster));
gable117.position.set(0,5.37,-7.47); gable117.castShadow=true; school.add(gable117);

function gbeam117(x,y,w,r=0){
  const b=box(w,.14,.13,oldWoodDark,x,y,-7.31,school); b.rotation.z=r; return b;
}
const ga=Math.atan2(1.66,2.55);
gbeam117(-1.25,6.16,3.05,ga); gbeam117(1.25,6.16,3.05,-ga); gbeam117(0,5.40,5.15,0);

// มุขกลางยื่นหน้า
hippedRoof117(6.4,3.25,5.07,-8.52,school);
for(const x of [-2.12,2.12]){
  box(.32,3.62,.32,oldWood,x,3.30,-7.90,school);
  box(.45,.28,.45,oldWoodDark,x,1.50,-7.90,school);
}

// บันไดกลางและทางเดิน
for(let i=0;i<4;i++)box(5.55-i*.34,.20,1.00,stepColor,0,1.20-i*.23,-7.22+i*.66,school);
box(3.85,.07,21.0,0xb3a68f,0,.05,2.20);

// Build 133 Rollback — ป้ายโรงเรียนใช้ภาพป้ายจริงที่ผู้ใช้ส่ง
const realSignTex119=new THREE.TextureLoader().load('assets/school-sign-transparent.png');
realSignTex119.colorSpace=THREE.SRGBColorSpace;
realSignTex119.anisotropy=8;
const realSignMat119=new THREE.MeshBasicMaterial({
  map:realSignTex119,
  transparent:true,
  alphaTest:.08,
  depthWrite:true,
  toneMapped:false
});
const realSign119=mesh(
  new THREE.PlaneGeometry(5.65,1.78),
  realSignMat119,
  0,6.42,-6.86,school
);
// Build 133 Rollback — ธงชาติไทย 5 แถบ แดง-ขาว-น้ำเงิน-ขาว-แดง
const flagX120=-9.5,flagZ120=-4.1;
cyl(.07,.10,9.0,0xd7d6d1,flagX120,4.5,flagZ120);

const flagW120=3.10, unit120=.30;
const flagCenterX120=flagX120+flagW120/2+.08;
const flagCenterY120=7.40;

function stripe120(y,h,color){
  const m=box(flagW120,h,.065,color,flagCenterX120,y,flagZ120);
  m.castShadow=true;return m;
}

// total ratio 1:1:2:1:1
stripe120(flagCenterY120+unit120*2.5,unit120,0xd9272e);
stripe120(flagCenterY120+unit120*1.5,unit120,0xf7f4ed);
stripe120(flagCenterY120,unit120*2,0x243b87);
stripe120(flagCenterY120-unit120*1.5,unit120,0xf7f4ed);
stripe120(flagCenterY120-unit120*2.5,unit120,0xd9272e);
// Build 133 Rollback — สวนหน้าอาคารแบบโปร่ง เป็นแถว ไม่รก
const gardenPoints121=[
  // two rows bordering the central path
  [-4.4,-2.5,.85],[4.4,-2.5,.85],
  [-4.6,1.2,.80],[4.6,1.2,.80],
  [-4.7,5.0,.78],[4.7,5.0,.78],
  [-4.9,8.8,.76],[4.9,8.8,.76],

  // near building, but keep stairs visible
  [-8.0,-5.0,.78],[8.0,-5.0,.78],
  [-11.2,-5.2,.72],[11.2,-5.2,.72],

  // outer garden accents
  [-10.5,4.5,.68],[10.5,4.5,.68],
  [-13.2,9.5,.66],[13.2,9.5,.66]
];
gardenPoints121.forEach(v=>bush(v[0],v[1],v[2]));

// low hedge strips beside approach path
function hedge121(x,z,len,alongZ=false){
  const matA=M(0x4b733d),matB=M(0x536f43);
  const count=Math.max(2,Math.floor(len/1.15));
  for(let i=0;i<count;i++){
    const t=(i/(count-1)-.5)*len;
    const px=alongZ?x:x+t;
    const pz=alongZ?z+t:z;
    const m=mesh(new THREE.BoxGeometry(.95,.56,.78),i%2?matA:matB,px,.34,pz);
    m.castShadow=true;m.receiveShadow=true;
  }
}
hedge121(-2.95,4.5,15.5,true);
hedge121(2.95,4.5,15.5,true);

// Build 142 — ป้ายหน้าโรงเรียนเบญจมราชูทิศแทนเสาคู่เดิม
// อ้างอิงป้ายจริง: พื้นดำ ตัวอักษรทอง กรอบปูนสีอ่อน ฐานขั้นบันได
// ไม่มีเสาโล่งสองต้น และไม่มีกระถางต้นไม้หน้าป้าย
function frontSchoolSign142(x,z){
  const g=new THREE.Group(); scene.add(g); g.position.set(x,0,z);
  const stone=0xd2c8b3, stoneShade=0xa99f8b, blackStone=0x101311, gold=0xd7a72e;

  // ฐานกว้างแบบป้ายจริง
  box(14.6,.22,2.25,stoneShade,0,.11,0,g);
  box(13.9,.28,1.92,stone,0,.36,0,g);
  box(13.2,.28,1.58,stoneShade,0,.64,0,g);

  // แผงป้ายดำและกรอบซ้าย-ขวาที่เป็นส่วนเดียวกับป้าย
  box(11.7,3.55,.42,blackStone,0,2.72,0,g);
  box(.58,4.30,.70,stone,-6.15,2.53,0,g);
  box(.58,4.30,.70,stone, 6.15,2.53,0,g);
  box(12.65,.46,.70,stone,0,4.47,0,g);

  // ยอดกลางทรงไทยแบบเรียบ เพื่อให้ silhouette ใกล้ป้ายจริง
  box(4.65,.55,.70,stone,0,4.86,0,g);
  const crown=new THREE.Shape();
  crown.moveTo(-2.20,0); crown.lineTo(-1.55,.35); crown.lineTo(-.78,1.02);
  crown.lineTo(0,1.72); crown.lineTo(.78,1.02); crown.lineTo(1.55,.35); crown.lineTo(2.20,0); crown.lineTo(-2.20,0);
  const crownMesh=new THREE.Mesh(new THREE.ShapeGeometry(crown),M(stone));
  crownMesh.position.set(0,5.12,.02); crownMesh.castShadow=true; g.add(crownMesh);

  // ข้อความบนป้าย ใช้ CanvasTexture เพื่อให้คมชัดและคงพื้นดำจริง
  const c=document.createElement('canvas'); c.width=2048; c.height=700;
  const ctx=c.getContext('2d');
  ctx.clearRect(0,0,c.width,c.height);
  ctx.fillStyle='#101311'; ctx.fillRect(0,0,c.width,c.height);
  ctx.textAlign='center'; ctx.textBaseline='middle';
  ctx.fillStyle='#d7a72e';
  ctx.font='700 112px "Noto Sans Thai", Tahoma, sans-serif';
  ctx.fillText('โรงเรียนเบญจมราชูทิศ จังหวัดจันทบุรี',1024,280);
  ctx.font='700 64px Georgia, serif';
  ctx.fillText('BENCHAMARACHUTHIT SCHOOL CHANTHABURI',1024,455);
  // Build 146 — เอาสัญลักษณ์มงกุฎเดิมออก ใช้ตราพระเกี้ยวจริงของโรงเรียนแทน
  const tex=new THREE.CanvasTexture(c); tex.colorSpace=THREE.SRGBColorSpace; tex.anisotropy=8;
  const face=new THREE.Mesh(new THREE.PlaneGeometry(11.45,3.32),new THREE.MeshBasicMaterial({map:tex,toneMapped:false}));
  face.position.set(0,2.72,.225); g.add(face);

  // Build 146 — ตราพระเกี้ยวจริงของโรงเรียน วางกึ่งกลางยอดป้าย
  const crestTex142=new THREE.TextureLoader().load('./assets/school-crest-real.png');
  crestTex142.colorSpace=THREE.SRGBColorSpace;
  crestTex142.anisotropy=8;
  const crestMat142=new THREE.MeshBasicMaterial({
    map:crestTex142, transparent:true, alphaTest:.04,
    side:THREE.DoubleSide, toneMapped:false
  });
  const crestReal142=new THREE.Mesh(new THREE.PlaneGeometry(.92,1.55),crestMat142);
  crestReal142.position.set(0,5.47,.40);
  g.add(crestReal142);

  // ธงเหลืองและธงชาติไทยบนยอดกรอบป้าย
  function flagPole142(px,isThai){
    cyl(.035,.035,2.15,0xb7b2a5,px,5.55,.05,g,8);
    if(isThai){
      const fc=document.createElement('canvas'); fc.width=360; fc.height=240;
      const f=fc.getContext('2d');
      f.fillStyle='#d9272e';f.fillRect(0,0,360,40);f.fillRect(0,200,360,40);
      f.fillStyle='#ffffff';f.fillRect(0,40,360,40);f.fillRect(0,160,360,40);
      f.fillStyle='#243a73';f.fillRect(0,80,360,80);
      const ft=new THREE.CanvasTexture(fc);ft.colorSpace=THREE.SRGBColorSpace;
      const fm=new THREE.Mesh(new THREE.PlaneGeometry(1.15,.76),new THREE.MeshBasicMaterial({map:ft,side:THREE.DoubleSide,toneMapped:false}));
      fm.position.set(px+.58,6.20,.05);g.add(fm);
    }else{
      const fm=mesh(new THREE.PlaneGeometry(1.05,.68),M(0xe2c54c),px+.53,6.18,.05,g); fm.material.side=THREE.DoubleSide;
    }
  }
  flagPole142(-5.55,false); flagPole142(5.55,true);
  return g;
}
frontSchoolSign142(-11.0,19.5); // Build 146 — ย้ายป้ายไปทางซ้ายและเข้าใกล้อาคารเพื่อไม่ขวางทางเข้า
// Build 134 — ลานสักการะพระบรมรูปรัชกาลที่ 5 (เอกลักษณ์เบญจมราชูทิศ)
// วางในสนามด้านซ้ายของแนวทางเดินกลาง เพื่อไม่บังอาคารเรียน/ครู/หลักฐาน
function ramaVShrine134(x,z){
  const g=new THREE.Group(); scene.add(g); g.position.set(x,0,z);
  const granite=0xb9b8b0, graniteLight=0xd0cec4, graniteDark=0x777872;
  const bronze=0x4b4a45, bronzeDark=0x30312f;

  // ลานและขั้นบันไดหิน — ไม่มีดอกไม้ตามแบบที่ตกลง
  box(10.6,.16,7.8,0xa8a59b,0,.08,0,g);
  box(8.8,.28,5.9,graniteDark,0,.22,-.25,g);
  for(let i=0;i<4;i++) box(8.1-i*.55,.24,1.05,graniteLight,0,.36+i*.20,2.25-i*.52,g);

  // ฐานอนุสาวรีย์
  box(5.5,.42,2.75,granite,0,.62,-.65,g);
  box(4.7,.34,2.30,graniteLight,0,.99,-.68,g);
  box(3.55,1.55,1.72,granite,0,1.90,-.75,g);
  box(3.90,.20,1.95,graniteLight,0,2.72,-.75,g);

  // แผ่นตราด้านหน้าฐานแบบนูนต่ำ
  const crest=cyl(.34,.34,.10,bronzeDark,0,1.92,.14,g,16); crest.rotation.x=Math.PI/2;
  box(.14,.62,.12,bronzeDark,0,1.88,.20,g);
  box(.52,.10,.12,bronzeDark,0,1.60,.20,g);

  // ฉากหินทรงซุ้มไทยด้านหลังพระบรมรูป
  box(5.35,5.15,.52,granite,0,5.05,-1.38,g);
  box(6.65,2.45,.52,granite,0,3.65,-1.38,g);
  // ยอดซุ้มแหลม ใช้ ShapeGeometry เพื่อให้เงารูปทรงใกล้ภาพจริง
  const arch=new THREE.Shape();
  arch.moveTo(-2.68,0); arch.lineTo(-2.05,1.18); arch.lineTo(-1.10,1.88);
  arch.lineTo(0,3.08); arch.lineTo(1.10,1.88); arch.lineTo(2.05,1.18); arch.lineTo(2.68,0); arch.lineTo(-2.68,0);
  const archMesh=new THREE.Mesh(new THREE.ShapeGeometry(arch),M(granite));
  archMesh.position.set(0,6.45,-1.10); archMesh.castShadow=true; archMesh.receiveShadow=true; g.add(archMesh);
  // เส้นกรอบซุ้มชั้นใน
  box(3.85,.11,.12,graniteDark,0,7.03,-.80,g);
  const trimL=box(2.20,.11,.12,graniteDark,-1.02,7.83,-.80,g); trimL.rotation.z=.72;
  const trimR=box(2.20,.11,.12,graniteDark,1.02,7.83,-.80,g); trimR.rotation.z=-.72;

  // Build 135 — ใช้ภาพพระบรมรูปรัชกาลที่ 5 จริงที่ผู้ใช้จัดเตรียม
  // ตัดพื้นหลังสีขาวออกเป็น PNG โปร่งใส แล้ววางแทนโมเดล voxel เดิม
  const ramaVTex135=new THREE.TextureLoader().load('assets/rama-v-real-statue.png');
  ramaVTex135.colorSpace=THREE.SRGBColorSpace;
  ramaVTex135.anisotropy=8;
  const ramaVMat135=new THREE.MeshBasicMaterial({
    map:ramaVTex135,
    transparent:true,
    alphaTest:.06,
    depthWrite:true,
    toneMapped:false,
    side:THREE.DoubleSide
  });
  const ramaVReal135=new THREE.Mesh(
    new THREE.PlaneGeometry(2.12,4.72),
    ramaVMat135
  );
  ramaVReal135.position.set(0,5.00,-.18);
  ramaVReal135.castShadow=false;

  // Build 141 — ให้ภาพพระบรมรูปหันเข้าหากล้องเฉพาะแกน Y
  // คงแนวตั้งเดิมไว้ จึงไม่เอียงตามมุมก้ม/เงยของกล้อง
  const ramaVCamPos136=new THREE.Vector3();
  const ramaVWorldPos136=new THREE.Vector3();
  ramaVReal135.onBeforeRender=function(renderer,scene,camera){
    camera.getWorldPosition(ramaVCamPos136);
    this.getWorldPosition(ramaVWorldPos136);
    const dx=ramaVCamPos136.x-ramaVWorldPos136.x;
    const dz=ramaVCamPos136.z-ramaVWorldPos136.z;
    this.rotation.y=Math.atan2(dx,dz);
    this.rotation.x=0;
    this.rotation.z=0;
  };
  g.add(ramaVReal135);

  // โคม/ยอดประดับสองข้างของฐาน
  for(const sx of [-2.55,2.55]){
    cyl(.18,.24,.72,bronzeDark,sx,1.60,-.15,g,12);
    const fin=cyl(.08,.30,.55,bronzeDark,sx,2.20,-.15,g,10); fin.rotation.z=0;
  }
  return g;
}
// Build 146 — ย้ายฐานพระบรมรูปรัชกาลที่ 5 ไปฝั่งขวาของลานตามตำแหน่งที่ผู้ใช้เลือก
ramaVShrine134(23.0,6.2); // Build 146 — ขยับไปฝั่งขวาใกล้ต้นไม้

// Build 133 Rollback — ตัวละครมาตรฐานจันท์ผ่านกาล
function person(x,z,opt={}){
  const g=new THREE.Group();
  const teacher=!!opt.teacher;
  const historical=!!opt.historical;
  const gender=opt.gender||"boy";

  const skin=opt.skin||0xd59b70;
  const skinLight=0xe4ad7e;
  const white=0xf2f1eb, shirtShadow=0xd7d7d1;
  const brown=0x68421f, brownDark=0x3e2817;
  const blue=0x1c4c82, black=0x080a0c, dark=0x15191b;
  const khaki=0xa98a56, khakiDark=0x70583a, gold=0xe4ae29;
  const oldShirt=0xe9dfc9, oldLower=0x4d4136;

  const shirt=teacher?khaki:(historical?oldShirt:white);
  const lower=teacher?khakiDark:(historical?oldLower:(gender==="girl"?blue:brown));
  const shoes=(gender==="girl"||teacher)?black:brownDark;

  function p(n,w,hh,d,px,py,pz,color){
    const m=box(w,hh,d,color,px,py,pz,g);
    m.name=n;
    return m;
  }

  // torso / uniform
  p("Torso",2.72,3.42,1.52,0,4.82,0,shirt);
  p("ShirtFront",2.20,2.80,.09,0,4.86,.80,teacher?khaki:shirtShadow);
  for(let i=0;i<3;i++)p("Button"+i,.13,.13,.08,0,5.70-i*.70,.87,dark);
  p("Pocket",.72,.58,.11,.70,5.24,.87,teacher?khakiDark:white);
  p("NameTag",.57,.16,.12,-.70,5.43,.88,teacher?gold:dark);

  // BJ badge for present-day player
  if(!teacher&&!historical){
    p("BJBadgeBase",.82,.44,.08,-.68,5.14,.93,white);
    const badge=document.createElement("canvas");
    badge.width=256;badge.height=128;
    const ctx=badge.getContext("2d");
    ctx.clearRect(0,0,256,128);
    ctx.font="bold 70px Tahoma";
    ctx.textAlign="center";ctx.textBaseline="middle";
    ctx.fillStyle="#18396f";
    ctx.fillText("บ.จ.",128,68);
    const tex=new THREE.CanvasTexture(badge);
    const plane=mesh(new THREE.PlaneGeometry(.76,.38),new THREE.MeshBasicMaterial({map:tex,transparent:true}),-.68,5.14,.985,g);
    plane.rotation.y=0;
  }

  // belt
  p("Belt",2.76,.34,1.57,0,3.24,0,teacher?khakiDark:brownDark);
  p("Buckle",.40,.32,.11,0,3.24,.85,gold);

  // head + layered hair
  p("Head",2.48,2.48,2.28,0,7.65,0,skinLight);
  p("HairTop",2.58,.68,2.38,0,8.72,-.02,dark);
  p("HairFront",2.58,.62,.38,0,8.30,1.10,dark);
  p("HairSideL",.38,1.38,2.28,-1.20,8.12,-.02,dark);
  p("HairSideR",.38,1.38,2.28,1.20,8.12,-.02,dark);
  p("HairBack",2.38,1.20,.36,0,8.13,-1.10,dark);

  if(!teacher&&gender==="girl"&&!historical){
    p("LongHairBack",2.42,3.35,.46,0,6.85,-1.10,dark);
    p("LongHairL",.48,2.75,2.18,-1.18,6.95,-.05,dark);
    p("LongHairR",.48,2.75,2.18,1.18,6.95,-.05,dark);
  }

  // face
  p("EyeWhiteL",.48,.45,.11,-.55,7.80,1.17,0xf8f8f8);
  p("EyeWhiteR",.48,.45,.11,.55,7.80,1.17,0xf8f8f8);
  p("EyeL",.20,.28,.12,-.55,7.78,1.23,black);
  p("EyeR",.20,.28,.12,.55,7.78,1.23,black);
  p("Mouth",.52,.13,.11,0,7.14,1.18,brownDark);

  // arms
  const armL=p("ArmL",.74,3.03,.80,-1.73,4.84,0,shirt);
  const armR=p("ArmR",.74,3.03,.80,1.73,4.84,0,shirt);
  p("HandL",.76,.74,.82,-1.73,3.32,0,skinLight);
  p("HandR",.76,.74,.82,1.73,3.32,0,skinLight);

  let legL,legR;
  if(teacher){
    p("TeacherWaist",2.72,.78,1.58,0,2.93,0,khakiDark);
    legL=p("LegL",1.00,2.85,1.04,-.68,1.55,0,khaki);
    legR=p("LegR",1.00,2.85,1.04,.68,1.55,0,khaki);
    p("ShoeL",1.12,.60,1.46,-.68,.28,.22,black);
    p("ShoeR",1.12,.60,1.46,.68,.28,.22,black);
    // epaulettes (ครูไม่ใส่แว่น)
    p("ShoulderL",.82,.20,.88,-1.04,6.43,0,gold);
    p("ShoulderR",.82,.20,.88,1.04,6.43,0,gold);
  }else if(historical){
    // นักเรียนอดีต ใช้ชุดเรียบและกางเกงเข้ม แยกจากผู้เล่นที่ย้อนเวลา
    p("OldWaist",2.66,.90,1.54,0,2.86,0,oldLower);
    legL=p("LegL",.92,2.20,.94,-.66,1.28,0,skinLight);
    legR=p("LegR",.92,2.20,.94,.66,1.28,0,skinLight);
    p("ShoeL",1.08,.55,1.40,-.66,.28,.20,brownDark);
    p("ShoeR",1.08,.55,1.40,.66,.28,.20,brownDark);
  }else if(gender==="girl"){
    p("SkirtWaist",2.68,.66,1.56,0,2.96,0,blue);
    p("SkirtFront",2.92,1.68,1.08,0,2.18,.18,blue);
    p("SkirtBack",2.82,1.64,.36,0,2.20,-.70,blue);
    legL=p("LegL",.88,1.62,.92,-.66,1.05,0,skinLight);
    legR=p("LegR",.88,1.62,.92,.66,1.05,0,skinLight);
    p("SockL",.94,.72,.98,-.66,.56,0,white);
    p("SockR",.94,.72,.98,.66,.56,0,white);
    p("ShoeL",1.12,.60,1.46,-.66,.28,.22,black);
    p("ShoeR",1.12,.60,1.46,.66,.28,.22,black);
  }else{
    p("ShortsWaist",2.72,1.10,1.58,0,2.83,0,brown);
    p("ShortsL",1.10,1.45,1.08,-.68,2.15,0,brown);
    p("ShortsR",1.10,1.45,1.08,.68,2.15,0,brown);
    legL=p("LegL",.90,1.55,.94,-.68,1.12,0,skinLight);
    legR=p("LegR",.90,1.55,.94,.68,1.12,0,skinLight);
    p("SockL",.96,.66,1.00,-.68,.60,0,white);
    p("SockR",.96,.66,1.00,.68,.60,0,white);
    p("ShoeL",1.12,.60,1.46,-.68,.28,.22,brownDark);
    p("ShoeR",1.12,.60,1.46,.68,.28,.22,brownDark);
  }

  // กระเป๋านักเรียนปัจจุบัน
  if(!teacher&&!historical){
    const bag=0x0a0b0e, edge=0x1b1e24;
    p("Backpack",1.62,1.92,.52,0,5.18,-.86,bag);
    p("BackpackTop",1.42,.36,.56,0,6.05,-.88,edge);
    p("BackpackPocket",1.18,.72,.22,0,4.90,-1.17,edge);
    p("BagStrapL",.16,1.68,.12,-.56,5.42,-.64,edge);
    p("BagStrapR",.16,1.68,.12,.56,5.42,-.64,edge);
    p("BagHandle",.58,.12,.14,0,6.28,-.84,edge);
  }

  g.position.set(x,0,z);
  g.userData={arms:[armL,armR],legs:[legL,legR],teacher,historical,gender};
  scene.add(g);
  return g;
}

const player=person(0,18,{gender:student116.gender||"boy"});
player.scale.set(.42,.42,.42);

// NPC ครูและนักเรียนในอดีต — แตกต่างจากผู้เล่นปัจจุบัน
// Build 133 Rollback — เหลือ NPC ครูเพียงคนเดียว
// ครูอยู่สนามด้านขวา ห่างจากตัวอาคาร และเดินวนสั้น ๆ
const teacherNPC=person(10.5,8.8,{teacher:true});
teacherNPC.scale.set(.38,.38,.38);
teacherNPC.rotation.y=-.45;
teacherNPC.userData.patrolOrigin={x:10.5,z:8.8};
teacherNPC.userData.patrolPhase=0;

const npcs=[teacherNPC];

let teacherQuestAccepted125=false;
// evidence content grounded in supplied book pages
const evidence=[
 {p:[-9,0,-2],title:'จุดเริ่มต้นของโรงเรียน',year:'6 กันยายน พ.ศ. 2454',photo:'assets/photos/old-school.jpg',text:'โรงเรียนเบญจมราชูทิศ จังหวัดจันทบุรี เปิดสอนครั้งแรกเมื่อวันที่ 6 กันยายน พ.ศ. 2454 โดยอาศัยศาลาการเปรียญและกุฏิของวัดกลางร้างเป็นสถานที่เรียน ก่อนจะมีการสร้างอาคารเรียนหลังแรกในเวลาต่อมา',q:'โรงเรียนเปิดสอนครั้งแรกเมื่อใด?',a:['6 กันยายน 2454','22 ตุลาคม 2454','6 กันยายน 2460'],ok:0},
 {p:[9,0,-2],title:'พระพุทธเบญจมราชูทิศสถิตขจรสิริลักษณ์',year:'มรดกสำคัญของโรงเรียน',photo:'assets/photos/buddha.jpg',text:'พระพุทธรูปประจำโรงเรียนเป็นสิ่งสำคัญที่เชื่อมโยงความศรัทธา ความทรงจำ และอัตลักษณ์ของเบญจมราชูทิศไว้กับประวัติศาสตร์ของสถาบัน',q:'หลักฐานชิ้นนี้สะท้อนสิ่งใดเด่นที่สุด?',a:['อัตลักษณ์และความทรงจำของโรงเรียน','การแข่งขันกีฬา','การค้าขาย'],ok:0},
 {p:[-14,0,12],title:'กองลูกเสือมณฑลจันทบุรี',year:'กิจการลูกเสือสมัยรัชกาลที่ 6',photo:'assets/photos/scout.jpg',text:'กิจการลูกเสือของโรงเรียนมีทั้งการฝึกระเบียบวินัย การเดินทางไกล การช่วยเหลือสังคม และกิจกรรมที่สร้างความรับผิดชอบแก่เยาวชน',q:'กิจกรรมใดปรากฏเด่นในประวัติลูกเสือของโรงเรียน?',a:['การเดินทางไกล','การแข่งรถยนต์','การเดินเรือสินค้า'],ok:0},
 {p:[14,0,12],title:'โต๊ะเกียรติยศ',year:'เครื่องสังเค็ดและมรดกประวัติศาสตร์',photo:'assets/photos/honor-desk.jpg',text:'โต๊ะเกียรติยศเป็นวัตถุที่โรงเรียนอนุรักษ์ไว้และเป็นหลักฐานเชื่อมโยงพระมหากรุณาธิคุณกับประวัติศาสตร์ของโรงเรียน จึงมีคุณค่าในฐานะมรดกและความทรงจำของสถาบัน',q:'วัตถุชิ้นนี้มีคุณค่าหลักในด้านใด?',a:['หลักฐานและความทรงจำทางประวัติศาสตร์','อุปกรณ์กีฬา','เครื่องมือเกษตร'],ok:0}
];
let found=new Set(),markers=[];
function evidenceMarker(e,i){const g=new THREE.Group();const base=cyl(.55,.7,.18,0x6f563d,0,.1,0,g); const frame=box(1.35,1.05,.12,0x4e3729,0,1.05,0,g); const glow=mesh(new THREE.TorusGeometry(.9,.08,8,24),new THREE.MeshStandardMaterial({color:0xe6bd55,emissive:0xd69b20,emissiveIntensity:1.4}),0,1.05,.05,g); glow.rotation.y=Math.PI/2; g.position.set(...e.p);g.userData={i,glow};scene.add(g);markers.push(g)} evidence.forEach(evidenceMarker);
let keys={},yaw=0,pitch=.28,drag=null;

// Build 133 Rollback — robust keyboard movement
// ใช้ทั้ง e.code และ e.key และฟังใน capture phase เพื่อไม่ให้ UI/Browser กลืน WASD
function setMoveKey115(e,on){
  const code=e.code||'';
  const key=(e.key||'').toLowerCase();

  if(code==='KeyW'||key==='w')keys.w=on;
  if(code==='KeyA'||key==='a')keys.a=on;
  if(code==='KeyS'||key==='s')keys.s=on;
  if(code==='KeyD'||key==='d')keys.d=on;

  if((code==='KeyE'||key==='e')&&on){
    interact();
  }

  if(['KeyW','KeyA','KeyS','KeyD','KeyE','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(code)){
    e.preventDefault();
  }
}

window.addEventListener('keydown',e=>setMoveKey115(e,1),true);
window.addEventListener('keyup',e=>setMoveKey115(e,0),true);
document.addEventListener('keydown',e=>setMoveKey115(e,1),true);
document.addEventListener('keyup',e=>setMoveKey115(e,0),true);

window.addEventListener('blur',()=>{keys={};joy.x=0;joy.y=0});

renderer.domElement.setAttribute('tabindex','0');
renderer.domElement.addEventListener('pointerdown',e=>{
  try{renderer.domElement.focus({preventScroll:true})}catch(_){renderer.domElement.focus()}
if(e.pointerType==='touch'&&e.clientX<innerWidth*.34)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY};renderer.domElement.setPointerCapture?.(e.pointerId)});
renderer.domElement.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;yaw-=(e.clientX-drag.x)*.006;pitch=Math.max(.06,Math.min(.72,pitch+(e.clientY-drag.y)*.004));drag.x=e.clientX;drag.y=e.clientY});renderer.domElement.addEventListener('pointerup',e=>{if(drag?.id===e.pointerId)drag=null});
function interact(){
  const td=Math.hypot(
    player.position.x-teacherNPC.position.x,
    player.position.z-teacherNPC.position.z
  );

  if(td<4.6){
    teacherQuestAccepted125=true;
    missionText.textContent='ตามหาหลักฐาน 4 ชิ้น เพื่อฟื้นเส้นเวลา พ.ศ. 2454';
    showToast('👨‍🏫 ครูนิรันต์ คายเซ่า: ช่วยครูตามหาหลักฐานประวัติศาสตร์ทั้ง 4 ชิ้น แล้วนำความทรงจำของเบญจมราชูทิศกลับคืนมา');
    return;
  }

  let best=-1,d=3.7;
  evidence.forEach((x,i)=>{
    const dd=Math.hypot(player.position.x-x.p[0],player.position.z-x.p[2]);
    if(dd<d&&!found.has(i)){best=i;d=dd}
  });

  if(best>=0)openEvidence(best);
  else showToast('เข้าใกล้ครูเพื่อรับภารกิจ หรือเข้าใกล้หลักฐานที่มีวงแสงสีทอง แล้วกด E');
}
function openEvidence(i){const e=evidence[i],m=document.querySelector('#modal');year.textContent=e.year;title.textContent=e.title;photo.src=e.photo;text.textContent=e.text;quiz.innerHTML='<b>'+e.q+'</b>'+e.a.map((a,n)=>`<button class="answer" data-n="${n}">${a}</button>`).join('');quiz.querySelectorAll('button').forEach(b=>b.onclick=()=>{if(+b.dataset.n===e.ok){found.add(i);markers[i].visible=false;count.textContent=`${found.size} / 4`;score.textContent=found.size*25;m.classList.add('hidden');missionText.textContent=found.size===4?'หลักฐานครบแล้ว! เส้นเวลาของเบญจมราชูทิศได้รับการฟื้นคืน':'ค้นหาหลักฐานชิ้นถัดไป • ฟังเสียงจากอดีตให้ครบ';showToast('✓ บันทึกหลักฐานแล้ว +25 คะแนน');if(found.size===4)setTimeout(completeTimeLine,700)}else{b.classList.add('wrong');b.textContent='✕ ลองอีกครั้ง — '+b.textContent}}, {once:true});m.classList.remove('hidden')}
function showToast(t){const el=document.querySelector('#toast');el.textContent=t;el.classList.add('show');clearTimeout(showToast.t);showToast.t=setTimeout(()=>el.classList.remove('show'),1800)}
function completeTimeLine(){const f=document.querySelector('#finale');f.classList.remove('hidden');setTimeout(()=>f.classList.add('restored'),120);}
document.querySelector('#close').onclick=()=>modal.classList.add('hidden');document.querySelector('#start').onclick=()=>{intro.classList.add('hidden');setTimeout(()=>{try{renderer.domElement.focus({preventScroll:true})}catch(_){renderer.domElement.focus()}},80);document.querySelector('#timeflash').classList.add('go');setTimeout(()=>document.querySelector('#timeflash').classList.remove('go'),1600)};document.querySelector('#finalClose').onclick=()=>finale.classList.add('hidden');document.querySelector('#eBtn').addEventListener('pointerdown',e=>{e.stopPropagation();interact()});
let joy={x:0,y:0,id:null};const j=document.querySelector('#joy'),knob=j.querySelector('i');function joyMove(e){let r=j.getBoundingClientRect(),x=e.clientX-(r.left+r.width/2),y=e.clientY-(r.top+r.height/2),d=Math.hypot(x,y),max=38;if(d>max){x*=max/d;y*=max/d}joy.x=x/max;joy.y=y/max;knob.style.transform=`translate(${x}px,${y}px)`}j.onpointerdown=e=>{e.stopPropagation();joy.id=e.pointerId;j.setPointerCapture(e.pointerId);joyMove(e)};j.onpointermove=e=>{if(joy.id===e.pointerId)joyMove(e)};j.onpointerup=e=>{joy={x:0,y:0,id:null};knob.style.transform=''};

const inputDebug122=document.createElement('div');
inputDebug122.id='inputDebug122';
inputDebug122.textContent='🎮 WASD พร้อมใช้งาน';
document.body.appendChild(inputDebug122);
let inputDebugTimer115=null;
function showInput122(txt){
  inputDebug122.textContent=txt;
  inputDebug122.classList.add('active');
  clearTimeout(inputDebugTimer115);
  inputDebugTimer115=setTimeout(()=>inputDebug122.classList.remove('active'),700);
}
window.addEventListener('keydown',e=>{
  if(['KeyW','KeyA','KeyS','KeyD'].includes(e.code))showInput122('🎮 รับคำสั่ง '+e.code.replace('Key',''));
},true);

const clock=new THREE.Clock();function loop(){
// Build 133 Rollback — Historical Color Tone Fix
// ลดความแสบตาและสีเหลือง โดยไม่แตะระบบเดิน กล้อง หรือ collision
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.02;
if ("outputColorSpace" in renderer) renderer.outputColorSpace = THREE.SRGBColorSpace;

// ฟ้าอมเทาอ่อนและหมอกระยะไกล ช่วยให้ฉากกลมกลืนกับด่านเก่า
scene.background = new THREE.Color(0xbfd6dd);
scene.fog = new THREE.Fog(0xbfd6dd, 58, 125);



requestAnimationFrame(loop);let dt=Math.min(clock.getDelta(),.04),
mx=(keys.d?1:0)-(keys.a?1:0)+joy.x,
mz=(keys.s?1:0)-(keys.w?1:0)+joy.y;

if(Math.abs(mx)+Math.abs(mz)>.08){let len=Math.hypot(mx,mz);mx/=len;mz/=len;let sy=Math.sin(yaw),cy=Math.cos(yaw),vx=mx*cy+mz*sy,vz=-mx*sy+mz*cy;{
  // Build 141 — Free Walk Mode: ปิด collision ด่าน 6 ทั้งหมด
  player.position.x += vx*5.4*dt;
  player.position.z += vz*5.4*dt;
}player.position.x=Math.max(-42,Math.min(42,player.position.x));player.position.z=Math.max(-25,Math.min(31,player.position.z));player.rotation.y=Math.atan2(vx,vz);
const walk116=Math.sin(performance.now()/85)*.42;
if(player.userData.legs){player.userData.legs[0].rotation.x=walk116;player.userData.legs[1].rotation.x=-walk116}
if(player.userData.arms){player.userData.arms[0].rotation.x=-walk116*.55;player.userData.arms[1].rotation.x=walk116*.55}
}else{
if(player.userData.legs){player.userData.legs[0].rotation.x*=.72;player.userData.legs[1].rotation.x*=.72}
if(player.userData.arms){player.userData.arms[0].rotation.x*=.72;player.userData.arms[1].rotation.x*=.72}
}
markers.forEach((m,i)=>{if(!found.has(i)){m.userData.glow.rotation.z+=dt*1.4;m.position.y=.08+Math.sin(performance.now()/420+i)*.08}});// Build 133 Rollback — ครูเดินวนเบา ๆ รอบจุดประจำ
{
  const n=teacherNPC;
  const now125=performance.now()/1000;
  const o=n.userData.patrolOrigin;

  // elliptical patrol, only a few units from original position
  const targetX=o.x+Math.sin(now125*.42)*2.1;
  const targetZ=o.z+Math.sin(now125*.84)*.95;

  const dx=targetX-n.position.x;
  const dz=targetZ-n.position.z;
  const len=Math.hypot(dx,dz);

  if(len>.02){
    const speed=.38*dt;
    n.position.x+=(dx/len)*Math.min(speed,len);
    n.position.z+=(dz/len)*Math.min(speed,len);
    n.rotation.y=Math.atan2(dx,dz);

    const w=Math.sin(performance.now()/180)*.16;
    if(n.userData.legs){
      n.userData.legs[0].rotation.x=w;
      n.userData.legs[1].rotation.x=-w;
    }
    if(n.userData.arms){
      n.userData.arms[0].rotation.x=-w*.45;
      n.userData.arms[1].rotation.x=w*.45;
    }
  }
}
let dist=9.2,cp=new THREE.Vector3(player.position.x+Math.sin(yaw)*dist*Math.cos(pitch),player.position.y+3.2+Math.sin(pitch)*dist,player.position.z+Math.cos(yaw)*dist*Math.cos(pitch));camera.position.lerp(cp,.13);camera.lookAt(player.position.x,1.55,player.position.z);
renderer.render(scene,camera)}loop();
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)})
// =========================================================
// BUILD 181 — Stage 6 phone fullscreen + modal touch behavior
// =========================================================
(function stage6MobileStandard181(){
  const gate=document.getElementById("mobileLaunchGate");
  const btn=document.getElementById("mobileLaunchButton");
  const modal6=document.getElementById("modal");

  function isPhone181(){
    const ua=navigator.userAgent||"";
    const uaPhone=/iPhone|iPod|Android.*Mobile|Windows Phone|IEMobile|Opera Mini/i.test(ua);
    const sw=Math.min(screen.width||innerWidth||9999,screen.height||innerHeight||9999);
    const coarse=(matchMedia&&matchMedia("(pointer:coarse)").matches)||navigator.maxTouchPoints>0;
    return uaPhone||(coarse&&sw<=600);
  }

  function syncModal181(){
    document.body.classList.toggle("stage6-modal-open181",
      !!modal6 && !modal6.classList.contains("hidden"));
  }

  if(modal6){
    new MutationObserver(syncModal181).observe(modal6,{attributes:true,attributeFilter:["class"]});
    syncModal181();
  }

  async function launch181(){
    if(!btn)return;
    btn.disabled=true;
    btn.textContent="กำลังเข้าโหมดเกม...";
    try{
      const el=document.documentElement;
      if(!document.fullscreenElement&&!document.webkitFullscreenElement){
        if(el.requestFullscreen)await el.requestFullscreen({navigationUI:"hide"});
        else if(el.webkitRequestFullscreen)await el.webkitRequestFullscreen();
      }
    }catch(_){}
    try{
      if(screen.orientation&&screen.orientation.lock)await screen.orientation.lock("landscape");
    }catch(_){}
    gate?.classList.add("hidden");
    setTimeout(()=>{
      renderer.setSize(innerWidth,innerHeight);
      camera.aspect=innerWidth/innerHeight;
      camera.updateProjectionMatrix();
    },150);
  }

  if(gate){
    if(isPhone181())gate.classList.remove("hidden");
    else gate.classList.add("hidden");
  }
  btn?.addEventListener("click",launch181);
  btn?.addEventListener("touchend",e=>{e.preventDefault();launch181();},{passive:false});

  window.addEventListener("orientationchange",()=>setTimeout(()=>{
    renderer.setSize(innerWidth,innerHeight);
    camera.aspect=innerWidth/innerHeight;
    camera.updateProjectionMatrix();
  },180),{passive:true});
})();

})();
