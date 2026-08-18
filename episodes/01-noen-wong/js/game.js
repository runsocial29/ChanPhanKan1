(() => {
"use strict";

if(typeof BABYLON === "undefined"){
  document.body.innerHTML = '<div style="padding:30px;color:white;font-family:sans-serif">ไม่สามารถโหลด Babylon.js ได้ กรุณาตรวจสอบอินเทอร์เน็ตแล้วเปิดใหม่</div>';
  return;
}

const SAVE_KEY = "chanPhanKanBuild003";
const EPISODE_KEY = "chanPhanKanEpisode1V1";
const canvas = document.getElementById("gameCanvas");
const isTouchDevice=matchMedia("(pointer:coarse)").matches || navigator.maxTouchPoints>0;
const memoryGB=navigator.deviceMemory||4;
const coreCount=navigator.hardwareConcurrency||4;
const isLowPowerDevice=isTouchDevice || coreCount<=4 || memoryGB<=3;
const engine = new BABYLON.Engine(canvas,true,{
  preserveDrawingBuffer:false,
  stencil:false,
  antialias:!isLowPowerDevice,
  adaptToDeviceRatio:true
});
if(isLowPowerDevice){
  engine.setHardwareScalingLevel(Math.min(1.8,Math.max(1.25,window.devicePixelRatio||1)));
}
const scene = new BABYLON.Scene(engine);
scene.clearColor = new BABYLON.Color4(.48,.78,.94,1);
scene.collisionsEnabled = false;
scene.fogMode = BABYLON.Scene.FOGMODE_EXP2;
scene.fogDensity = .006;
scene.fogColor = new BABYLON.Color3(.55,.78,.88);

const ui = Object.fromEntries(
  ["loading","intro","hud","enterGame","missionText","missionBar","playerName","playerRoom","score","menuButton",
   "interactionPrompt","dialogModal","dialogText","dialogPrimary","dialogClose","infoModal","closeInfo","openQuiz",
   "quizModal","closeQuiz","completeModal","finalScore","backToMain","exploreMore",
   "photoModal","closePhoto","photoTitle","photoImage","photoDescription",
   "toast","mobileControls","mobileAction","mobileRun","mobileJump",
   "joystickZone","joystickKnob","lookZone",
   "miniMap","photoFoundCount","bookReadCount",
   "bookModal","closeBook","bookProgress","bookHeading","bookBody",
   "bookTip","bookReadStatus","bookPrev","bookNext",
   "examProgress","examQuestion","examAnswers","examFeedback","examNext",
   "examHudStatus"]
   .map(id => [id,document.getElementById(id)])
);

let student = {firstName:"",lastName:"",number:"",room:"",gender:"boy"};
try{
  const save = JSON.parse(localStorage.getItem(SAVE_KEY)||"null");
  if(save?.student) student = {...student,...save.student};
}catch{}
ui.playerName.textContent = [student.firstName,student.lastName].filter(Boolean).join(" ") || "นักสำรวจ";
ui.playerRoom.textContent = student.room || "ม.3";

function mat(name,color,rough=.9){
  const m = new BABYLON.PBRMaterial(name,scene);
  m.albedoColor = BABYLON.Color3.FromHexString(color);
  m.roughness = rough;
  return m;
}
const M = {
  grass:mat("grass","#4c8c43"), road:mat("road","#8d806d"), brick:mat("brick","#554137"),
  dark:mat("dark","#15191b"), black:mat("black","#080a0c"), wood:mat("wood","#704a28"),
  skin:mat("skin","#d59b70"), skinLight:mat("skinLight","#e4ad7e"),
  white:mat("white","#f2f1eb"), shirtShadow:mat("shirtShadow","#d7d7d1"),
  brown:mat("brown","#68421f"), brownDark:mat("brownDark","#3e2817"),
  blue:mat("blue","#1c4c82"), gold:mat("gold","#e4ae29",.45),
  khaki:mat("khaki","#a98a56"), khakiDark:mat("khakiDark","#70583a"),
  red:mat("red","#b94038"), eyeWhite:mat("eyeWhite","#f8f8f8"),
  badge:mat("badge","#d4b43d",.35), leaf:mat("leaf","#326f38"),
  leafLight:mat("leafLight","#4d8d3e"), leafDark:mat("leafDark","#24582b"),
  bark:mat("bark","#5b3a22"), stoneLight:mat("stoneLight","#75695e"),
  stoneDark:mat("stoneDark","#403934"), questBlue:mat("questBlue","#38a9ff",.35), markerYellow:mat("markerYellow","#ffd332",.2),
  fortStone:mat("fortStone","#615c55"), fortStoneDark:mat("fortStoneDark","#403c37"),
  fortStoneLight:mat("fortStoneLight","#8a8479"), moss:mat("moss","#536b36"),
  earth:mat("earth","#6b5137"), roofOld:mat("roofOld","#3f3428")
};

const light = new BABYLON.HemisphericLight("hemi",new BABYLON.Vector3(.2,1,.2),scene);
light.intensity = 1.05;
const sun = new BABYLON.DirectionalLight("sun",new BABYLON.Vector3(-.4,-1,.35),scene);
sun.position = new BABYLON.Vector3(35,55,-25);
sun.intensity = 1.35;

const shadow = new BABYLON.ShadowGenerator(isLowPowerDevice?512:1024,sun);
shadow.useBlurExponentialShadowMap = !isLowPowerDevice;
shadow.usePoissonSampling = isLowPowerDevice;
shadow.blurKernel = isLowPowerDevice?8:20;

const ground = BABYLON.MeshBuilder.CreateGround("ground",{width:110,height:120},scene);
ground.material=M.grass; ground.receiveShadows=true;

const road = BABYLON.MeshBuilder.CreateBox("road",{width:12,height:.18,depth:105},scene);
road.position.set(0,.09,0);road.material=M.road;road.receiveShadows=true;

// ป้ายชื่อสถานที่แบบหินศิลาแลง ใช้ระบบกลางร่วมกันทั้ง 7 ด่าน
const stageLandmarkSign=createLateriteLandmarkSign({
  scene,
  materials:M,
  shadow,
  title:"ค่ายเนินวง",
  subtitle:"โบราณสถานสมัยรัชกาลที่ 3",
  position:{x:-17,y:0,z:25},
  rotationY:Math.PI,
  scale:.72
});


function box(name,size,pos,material){
  const mesh = BABYLON.MeshBuilder.CreateBox(name,{width:size[0],height:size[1],depth:size[2]},scene);
  mesh.position.set(...pos);mesh.material=material;mesh.receiveShadows=true;shadow.addShadowCaster(mesh);
  return mesh;
}
function cylinder(name,diameter,height,pos,material,rotation=null){
  const mesh=BABYLON.MeshBuilder.CreateCylinder(name,{diameter,height,tessellation:12},scene);
  mesh.position.set(...pos);mesh.material=material;
  if(rotation) mesh.rotation.set(...rotation);
  shadow.addShadowCaster(mesh);return mesh;
}

function createTree(x,z,s=1){
  box("trunk",[1.15*s,5.7*s,1.15*s],[x,2.85*s,z],M.bark);

  const branch1=box("branch",[.55*s,2.7*s,.55*s],[x-1.05*s,4.9*s,z],M.bark);
  branch1.rotation.z=.78;
  const branch2=box("branch",[.50*s,2.4*s,.50*s],[x+1.0*s,5.1*s,z+.2*s],M.bark);
  branch2.rotation.z=-.82;
  const branch3=box("branch",[.46*s,2.0*s,.46*s],[x,5.2*s,z-.9*s],M.bark);
  branch3.rotation.x=.75;

  const crowns=[
    [x,7.2*s,z,5.4*s,M.leaf],
    [x-1.5*s,6.8*s,z+.4*s,3.7*s,M.leafDark],
    [x+1.6*s,6.9*s,z-.2*s,3.8*s,M.leafLight],
    [x,8.5*s,z-.3*s,3.5*s,M.leafLight],
    [x-.2*s,6.4*s,z-1.5*s,3.2*s,M.leafDark]
  ];

  crowns.forEach((c,i)=>{
    const crown=BABYLON.MeshBuilder.CreateSphere("crown"+i,{diameter:c[3],segments:5},scene);
    crown.position.set(c[0],c[1],c[2]);
    crown.material=c[4];
    crown.scaling.y=.82;
    shadow.addShadowCaster(crown);
  });

  const root1=box("root",[1.7*s,.34*s,.45*s],[x-.55*s,.18*s,z],M.bark);
  root1.rotation.y=.35;
  const root2=box("root",[1.55*s,.30*s,.42*s],[x+.48*s,.16*s,z+.25*s],M.bark);
  root2.rotation.y=-.55;

  return {branch1,branch2,branch3,crowns:scene.meshes.filter(m=>m.name.startsWith("crown"))};
}
const animatedTrees=[];
[-24,-16,17,25].forEach((x,i)=>animatedTrees.push(createTree(x,8-i*9,1+(i%2)*.15)));
// BUILD 178: ตัดต้นไม้ 2 ต้นที่ซ้อนแนวกำแพงหลังปรับซุ้มใหม่
// เดิมมี 4 ต้นที่ z -25,-32,-39,-46; คงเฉพาะต้นที่ไม่ชนกำแพง
// BUILD 178: เอาต้นไม้แนวกำแพงปืนใหญ่ด้านหน้าทั้งหมดออก ป้องกันซ้อน/ทะลุกำแพงหลังปรับโมเดล

function createWall(){
  // BUILD 178 — NEON WONG GATE PROFESSIONAL REBUILD
  // อ้างอิงภาพจริง: ซุ้มประตูตรง, หอเฝ้าการณ์ทรงแปดเหลี่ยม, หลังคาทรงซ้อน,
  // กำแพงอิฐ/หินเก่า และเนินดินสองข้าง โดยไม่มีธงและไม่มีบันไดด้านหน้า

  // กำแพงหลักด้านซ้าย/ขวา
  box("fortWallL",[43,5.0,3.4],[-28,2.65,-30],M.fortStoneDark);
  box("fortWallR",[43,5.0,3.4],[28,2.65,-30],M.fortStoneDark);

  // ฐานซุ้มประตู เน้นสัดส่วนเตี้ย-หนาเหมือนสถานที่จริง
  box("gatePierL",[8.6,11.2,7.8],[-10.2,5.6,-30],M.fortStone);
  box("gatePierR",[8.6,11.2,7.8],[10.2,5.6,-30],M.fortStone);
  box("gateLintel",[12.0,3.0,7.8],[0,9.70,-30],M.fortStoneDark);

  // ขอบช่องประตูด้านใน เพิ่มมิติของอุโมงค์
  box("gateInnerL",[1.1,8.4,8.6],[-6.0,4.2,-30],M.fortStoneLight);
  box("gateInnerR",[1.1,8.4,8.6],[6.0,4.2,-30],M.fortStoneLight);
  box("gateInnerTop",[13.0,.85,8.6],[0,8.55,-30],M.fortStoneLight);

  // คิ้วหินเหนือประตู
  box("gateBand",[15.0,.72,8.4],[0,11.15,-30],M.fortStoneLight);
  box("gateBandDark",[13.8,.55,8.15],[0,11.72,-30],M.fortStoneDark);

  // เนินดิน/หญ้าด้านข้าง ให้ซุ้มดูฝังอยู่ในเนินเหมือนภาพจริง
  const bermL=box("bermL",[24,3.6,11],[-19.5,1.65,-28.8],M.earth);
  bermL.rotation.z=-.10;
  const bermR=box("bermR",[24,3.6,11],[19.5,1.65,-28.8],M.earth);
  bermR.rotation.z=.10;
  box("bermGrassL",[24.4,.42,11.4],[-19.5,3.35,-28.8],M.grass);
  box("bermGrassR",[24.4,.42,11.4],[19.5,3.35,-28.8],M.grass);

  // เชิงเทินแบบช่องจริง: ก้อนกำแพงสลับช่องเปิดสำหรับแนวปืนใหญ่
  const merlonXs=[-48,-42,-36,-30,-24,-18,18,24,30,36,42,48];
  merlonXs.forEach(x=>{
    box("fortMerlon",[3.15,2.55,3.5],[x,6.30,-30],M.fortStoneDark);
    box("fortMerlonCap",[3.35,.24,3.70],[x,7.68,-30],M.fortStoneLight);
  });

  // ฐานหอแปดเหลี่ยม
  const lowerOct=cylinder("gateOctBase",10.4,3.7,[0,13.35,-30],M.fortStoneDark);
  lowerOct.scaling.y=.82;

  // ผนังหอเฝ้าการณ์ทรงแปดเหลี่ยม
  const watchBody=cylinder("watchBody",9.0,4.3,[0,15.2,-30],M.fortStone);
  watchBody.scaling.y=.62;

  // ช่องเปิดและเสาหอ 8 ด้าน
  for(let a=0;a<8;a++){
    const ang=a*Math.PI/4;
    box("watchPost",[.70,4.2,.70],[Math.cos(ang)*3.52,17.0,-30+Math.sin(ang)*3.52],M.fortStoneLight);
  }

  // ขอบบนของหอ
  const topRing=cylinder("watchTopRing",9.8,.60,[0,19.0,-30],M.fortStoneDark);
  topRing.scaling.y=.58;

  // หลังคาทรงแปดเหลี่ยมซ้อน 4 ชั้น ใกล้ภาพจริงมากกว่าหลังคาทรงกระบอกเดิม
  const roof1=cylinder("oldRoof1",11.0,.72,[0,19.65,-30],M.roofOld); roof1.scaling.y=.55;
  const roof2=cylinder("oldRoof2",8.8,.70,[0,20.20,-30],M.roofOld); roof2.scaling.y=.55;
  const roof3=cylinder("oldRoof3",6.6,.68,[0,20.72,-30],M.roofOld); roof3.scaling.y=.55;
  const roof4=cylinder("oldRoof4",4.4,.66,[0,21.18,-30],M.roofOld); roof4.scaling.y=.55;
  cylinder("roofFinial",.75,1.15,[0,21.72,-30],M.roofOld);

  // คราบมอส/ความเก่าบนตัวซุ้มแบบ low-poly
  const mossPatches=[
    [-12.5,7.2,-25.95,2.8,.35],[11.8,6.2,-25.95,3.1,.34],
    [-4.2,10.9,-25.95,2.4,.30],[4.7,11.2,-25.95,2.0,.30],
    [-18.5,4.4,-28.1,3.2,.28],[18.0,4.1,-28.1,3.0,.28]
  ];
  mossPatches.forEach((p,i)=>{
    const m=box("mossPatch"+i,[p[3],p[4],.12],[p[0],p[1],p[2]],M.moss);
    m.rotation.z=(i%2?.07:-.05);
  });

  // ไม่มีป้ายชื่อใหญ่บนซุ้ม ไม่มีเสาธง และไม่มีธง
  // ไม่มีบันไดด้านหน้าตามภาพที่ผู้ใช้เลือก

  // ค้ำยันข้างซุ้มแบบเตี้ยและกลืนกับเนิน
  [-1,1].forEach(side=>{
    box("gateButtress",[2.3,6.5,4.2],[side*14.7,3.25,-30],M.fortStoneLight);
    box("gateButtressCap",[2.8,.38,4.6],[side*14.7,6.65,-30],M.fortStoneDark);
  });
}
createWall();

function createWallCannon(x,z=-28.0){
  // ปืนใหญ่ประจำแนวป้อม: ตั้งบนเนินหลังแนวกำแพงและลำกล้องยื่นผ่าน "ช่องระหว่าง" เชิงเทิน
  const root=new BABYLON.TransformNode("wallCannon",scene);
  root.position.set(x,5.25,z);

  const carriage=box("wallCannonCarriage",[3.25,.65,2.55],[0,0,0],M.wood);
  carriage.parent=root;
  const supportL=box("wallCannonSupport",[.42,1.35,1.85],[-1.05,.65,0],M.wood);supportL.parent=root;
  const supportR=box("wallCannonSupport",[.42,1.35,1.85],[1.05,.65,0],M.wood);supportR.parent=root;

  // ลำกล้องหันออกด้านหน้าค่าย (+Z) และอยู่กึ่งกลางช่อง
  const barrel=cylinder("wallCannonBarrel",1.15,6.2,[0,1.15,1.8],M.dark,[Math.PI/2,0,0]);
  barrel.parent=root;
  const muzzle=cylinder("wallCannonMuzzle",1.36,.50,[0,1.15,4.95],M.dark,[Math.PI/2,0,0]);
  muzzle.parent=root;

  cylinder("wallCannonWheelL",1.55,.55,[-1.35,.18,0],M.wood,[0,0,Math.PI/2]).parent=root;
  cylinder("wallCannonWheelR",1.55,.55,[1.35,.18,0],M.wood,[0,0,Math.PI/2]).parent=root;
  return root;
}
// ปืนใหญ่ต้องอยู่ในช่องว่างระหว่างก้อนเชิงเทิน ไม่วางด้านหน้ากำแพง
[-45,-39,-33,-27,-21,21,27,33,39,45].forEach(x=>createWallCannon(x));

function makePart(name,size,pos,material,parent){
  const part=box(name,size,pos,material);
  part.parent=parent;
  return part;
}

function createHuman(name,x,z,isTeacher=false,gender="boy"){
  const root=new BABYLON.TransformNode(name,scene);
  root.position.set(x,0,z);

  const shirtMat=isTeacher?M.khaki:M.white;
  const pantsMat=isTeacher?M.khakiDark:M.brown;
  const shoeMat=isTeacher?M.black:(gender==="girl"?M.black:M.brownDark);

  // เสื้อและลำตัวทรง Minecraft
  makePart(name+"Torso",[2.72,3.42,1.52],[0,4.82,0],shirtMat,root);
  makePart(name+"ShirtFront",[2.20,2.80,.09],[0,4.86,.80],isTeacher?M.khaki:M.shirtShadow,root);

  // กระดุมเสื้อ
  for(let i=0;i<3;i++){
    makePart(name+"Button"+i,[.13,.13,.08],[0,5.70-i*.70,.87],M.dark,root);
  }

  // กระเป๋าและป้ายชื่อ
  makePart(name+"Pocket",[.72,.58,.11],[.70,5.24,.87],isTeacher?M.khakiDark:M.white,root);
  makePart(name+"NameTag",[.57,.16,.12],[-.70,5.43,.88],isTeacher?M.gold:M.dark,root);

  if(!isTeacher){
    // ป้ายอักษรย่อโรงเรียน บ.จ. บนหน้าอกซ้าย
    const badgeBase=makePart(
      name+"BJBadgeBase",
      [.82,.44,.08],
      [-.68,5.14,.93],
      M.white,
      root
    );

    const badgePlane=BABYLON.MeshBuilder.CreatePlane(
      name+"BJBadge",
      {width:.76,height:.38,sideOrientation:BABYLON.Mesh.DOUBLESIDE},
      scene
    );
    badgePlane.parent=root;
    badgePlane.position.set(-.68,5.14,.985);
    badgePlane.rotation.y=Math.PI;
    badgePlane.renderingGroupId=2;

    const badgeTexture=new BABYLON.DynamicTexture(
      name+"BJTexture",
      {width:512,height:256},
      scene,
      true
    );
    badgeTexture.hasAlpha=true;

    const badgeCtx=badgeTexture.getContext();
    badgeCtx.clearRect(0,0,512,256);
    badgeCtx.fillStyle="rgba(255,255,255,0)";
    badgeCtx.fillRect(0,0,512,256);
    badgeCtx.font='bold 142px "Tahoma","Arial",sans-serif';
    badgeCtx.textAlign="center";
    badgeCtx.textBaseline="middle";
    badgeCtx.fillStyle="#18396f";
    badgeCtx.strokeStyle="#ffffff";
    badgeCtx.lineWidth=7;
    badgeCtx.strokeText("บ.จ.",256,138);
    badgeCtx.fillText("บ.จ.",256,138);
    badgeTexture.update();

    const badgeMaterial=new BABYLON.StandardMaterial(name+"BJMaterial",scene);
    badgeMaterial.diffuseTexture=badgeTexture;
    badgeMaterial.opacityTexture=badgeTexture;
    badgeMaterial.emissiveColor=new BABYLON.Color3(.12,.22,.48);
    badgeMaterial.disableLighting=true;
    badgeMaterial.backFaceCulling=false;
    badgeMaterial.zOffset=-4;
    badgePlane.material=badgeMaterial;
  }

  // เข็มขัดและหัวเข็มขัด
  makePart(name+"Belt",[2.76,.34,1.57],[0,3.24,0],isTeacher?M.khakiDark:M.brownDark,root);
  makePart(name+"Buckle",[.40,.32,.11],[0,3.24,.85],M.gold,root);

  // ศีรษะ
  makePart(name+"Head",[2.48,2.48,2.28],[0,7.65,0],M.skinLight,root);

  // ทรงผมแบบพิกเซลหลายชั้น
  makePart(name+"HairTop",[2.58,.68,2.38],[0,8.72,-.02],M.dark,root);
  makePart(name+"HairFront",[2.58,.62,.38],[0,8.30,1.10],M.dark,root);
  makePart(name+"HairSideL",[.38,1.38,2.28],[-1.20,8.12,-.02],M.dark,root);
  makePart(name+"HairSideR",[.38,1.38,2.28],[1.20,8.12,-.02],M.dark,root);
  makePart(name+"HairBack",[2.38,1.20,.36],[0,8.13,-1.10],M.dark,root);

  if(!isTeacher && gender==="girl"){
    // ผมยาวนักเรียนหญิง ไม่มีโบว์
    makePart(name+"LongHairBack",[2.42,3.35,.46],[0,6.85,-1.10],M.dark,root);
    makePart(name+"LongHairL",[.48,2.75,2.18],[-1.18,6.95,-.05],M.dark,root);
    makePart(name+"LongHairR",[.48,2.75,2.18],[1.18,6.95,-.05],M.dark,root);
  }

  // ดวงตาและปากแบบพิกเซล
  makePart(name+"EyeWhiteL",[.48,.45,.11],[-.55,7.80,1.17],M.eyeWhite,root);
  makePart(name+"EyeWhiteR",[.48,.45,.11],[.55,7.80,1.17],M.eyeWhite,root);
  makePart(name+"EyeL",[.20,.28,.12],[-.55,7.78,1.23],M.black,root);
  makePart(name+"EyeR",[.20,.28,.12],[.55,7.78,1.23],M.black,root);
  makePart(name+"Mouth",[.52,.13,.11],[0,7.14,1.18],M.brownDark,root);

  // แขนและมือ
  const armL=makePart(name+"ArmL",[.74,3.03,.80],[-1.73,4.84,0],shirtMat,root);
  const armR=makePart(name+"ArmR",[.74,3.03,.80],[1.73,4.84,0],shirtMat,root);
  makePart(name+"HandL",[.76,.74,.82],[-1.73,3.32,0],M.skinLight,root);
  makePart(name+"HandR",[.76,.74,.82],[1.73,3.32,0],M.skinLight,root);

  // ขาและเครื่องแต่งกายส่วนล่าง
  let legL,legR;

  if(!isTeacher){
    if(gender==="girl"){
      // กระโปรงนักเรียนหญิงสีน้ำเงิน
      makePart(name+"SkirtWaist",[2.68,.66,1.56],[0,2.96,0],M.blue,root);
      const skirtFront=makePart(name+"SkirtFront",[2.92,1.68,1.08],[0,2.18,.18],M.blue,root);
      skirtFront.scaling.x=1.08;
      makePart(name+"SkirtBack",[2.82,1.64,.36],[0,2.20,-.70],M.blue,root);

      // ขา ถุงเท้าขาว รองเท้าดำ
      legL=makePart(name+"LegL",[.88,1.62,.92],[-.66,1.05,0],M.skinLight,root);
      legR=makePart(name+"LegR",[.88,1.62,.92],[.66,1.05,0],M.skinLight,root);
      makePart(name+"SockL",[.94,.72,.98],[-.66,.56,0],M.white,root);
      makePart(name+"SockR",[.94,.72,.98],[.66,.56,0],M.white,root);
    }else{
      // กางเกงขาสั้นนักเรียนชายสีน้ำตาล
      makePart(name+"ShortsWaist",[2.72,1.10,1.58],[0,2.83,0],M.brown,root);
      makePart(name+"ShortsL",[1.10,1.45,1.08],[-.68,2.15,0],M.brown,root);
      makePart(name+"ShortsR",[1.10,1.45,1.08],[.68,2.15,0],M.brown,root);

      legL=makePart(name+"LegL",[.90,1.55,.94],[-.68,1.12,0],M.skinLight,root);
      legR=makePart(name+"LegR",[.90,1.55,.94],[.68,1.12,0],M.skinLight,root);
      makePart(name+"SockL",[.96,.66,1.00],[-.68,.60,0],M.white,root);
      makePart(name+"SockR",[.96,.66,1.00],[.68,.60,0],M.white,root);
    }
  }else{
    // กางเกงขายาวครูสีกากีเข้ม
    makePart(name+"TeacherWaist",[2.72,.78,1.58],[0,2.93,0],M.khakiDark,root);
    legL=makePart(name+"LegL",[1.00,2.85,1.04],[-.68,1.55,0],M.khaki,root);
    legR=makePart(name+"LegR",[1.00,2.85,1.04],[.68,1.55,0],M.khaki,root);
    makePart(name+"TrouserCreaseL",[.10,2.30,.06],[-.68,1.60,.55],M.khakiDark,root);
    makePart(name+"TrouserCreaseR",[.10,2.30,.06],[.68,1.60,.55],M.khakiDark,root);
  }

  makePart(name+"ShoeL",[1.12,.60,1.46],[-.68,.28,.22],shoeMat,root);
  makePart(name+"ShoeR",[1.12,.60,1.46],[.68,.28,.22],shoeMat,root);

  if(isTeacher){
    // แว่นตา
    makePart(name+"GlassL",[.74,.58,.11],[-.57,7.81,1.26],M.black,root);
    makePart(name+"GlassR",[.74,.58,.11],[.57,7.81,1.26],M.black,root);
    makePart(name+"GlassBridge",[.38,.11,.11],[0,7.81,1.26],M.black,root);
    makePart(name+"LensL",[.54,.38,.12],[-.57,7.81,1.32],M.eyeWhite,root);
    makePart(name+"LensR",[.54,.38,.12],[.57,7.81,1.32],M.eyeWhite,root);
    makePart(name+"PupilL",[.15,.20,.13],[-.57,7.80,1.38],M.black,root);
    makePart(name+"PupilR",[.15,.20,.13],[.57,7.80,1.38],M.black,root);

    // ปกเสื้อครู
    makePart(name+"CollarL",[.72,.42,.10],[-.38,6.12,.88],M.khakiDark,root);
    makePart(name+"CollarR",[.72,.42,.10],[.38,6.12,.88],M.khakiDark,root);

    // อินทรธนู เครื่องหมาย ป้ายชื่อ และแพรแถบ
    makePart(name+"ShoulderL",[.82,.20,.88],[-1.04,6.43,0],M.gold,root);
    makePart(name+"ShoulderR",[.82,.20,.88],[1.04,6.43,0],M.gold,root);
    makePart(name+"TeacherNamePlate",[.72,.18,.14],[-.70,5.48,.92],M.black,root);
    makePart(name+"Badge",[.38,.46,.14],[.68,5.78,.91],M.badge,root);
    makePart(name+"RibbonRed",[.18,.20,.14],[-.32,5.74,.91],M.red,root);
    makePart(name+"RibbonGold",[.18,.20,.14],[-.10,5.74,.91],M.gold,root);

    // ปากยิ้มของครู
    makePart(name+"TeacherSmile",[.56,.14,.13],[0,7.13,1.27],M.brownDark,root);

    // เครื่องหมายภารกิจแบบเปลี่ยนสถานะได้
    const questStem=makePart(name+"QuestStem",[.42,1.20,.42],[0,10.42,0],M.gold,root);
    const questDot=makePart(name+"QuestDot",[.50,.50,.50],[0,9.57,0],M.gold,root);
    root.metadata=root.metadata||{};
    root.metadata.questStem=questStem;
    root.metadata.questDot=questDot;
  }

  // Build 095: กระเป๋านักเรียนทรงใหญ่ขึ้นแบบตัวอย่าง
  if(typeof isTeacher!=="undefined" && !isTeacher){
    const bagMat095=new BABYLON.StandardMaterial(name+"BagMat095",scene);
    bagMat095.diffuseColor=new BABYLON.Color3(.018,.020,.026);
    const bagEdge095=new BABYLON.StandardMaterial(name+"BagEdge095",scene);
    bagEdge095.diffuseColor=new BABYLON.Color3(.045,.050,.060);

    makePart(name+"Backpack095",[1.62,1.92,.52],[0,5.18,-.86],bagMat095,root);
    makePart(name+"BackpackTop095",[1.42,.36,.56],[0,6.05,-.88],bagEdge095,root);
    makePart(name+"BackpackPocket095",[1.18,.72,.22],[0,4.90,-1.17],bagEdge095,root);
    makePart(name+"BackpackPocketTop095",[1.08,.16,.24],[0,5.20,-1.19],bagMat095,root);
    makePart(name+"BagStrapL095",[.16,1.68,.12],[-.56,5.42,-.64],bagEdge095,root);
    makePart(name+"BagStrapR095",[.16,1.68,.12],[.56,5.42,-.64],bagEdge095,root);
    makePart(name+"BagBottom095",[1.34,.18,.50],[0,4.30,-.88],bagEdge095,root);
    makePart(name+"BagHandle095",[.58,.12,.14],[0,6.28,-.84],bagEdge095,root);
  }

  return {root,arms:[armL,armR],legs:[legL,legR]};
}

const player=createHuman("player",0,30,false,student.gender||"boy");
const teacher=createHuman("teacher",6.5,8,true);

// Build 095 TeacherPatrol093: ครูเดินขยับเล็กน้อยรอบตำแหน่งเดิม
const teacherPatrolHome093={x:teacher.root.position.x,z:teacher.root.position.z};
scene.onBeforeRenderObservable.add(()=>{
  // หยุดเดินเมื่อผู้เล่นเข้าใกล้/ครูกำลังหัน หากตัวแปรเหล่านี้มีอยู่
  try{
    if((typeof teacherTurning!=="undefined"&&teacherTurning)||
       (typeof nearTeacher!=="undefined"&&nearTeacher)) return;
  }catch(e){}
  const tt=performance.now()/1000;
  const tx=teacherPatrolHome093.x+Math.sin(tt*.32)*1.10;
  const dd=tx-teacher.root.position.x;
  teacher.root.position.x+=dd*.03;
  if(Math.abs(dd)>.04){
    teacher.root.rotation.y=dd>0?Math.PI/2:-Math.PI/2;
    if(teacher.legs&&teacher.arms){
      const ww=Math.sin(tt*4)*.16;
      teacher.legs[0].rotation.x=ww;
      teacher.legs[1].rotation.x=-ww;
      teacher.arms[0].rotation.x=-ww*.4;
      teacher.arms[1].rotation.x=ww*.4;
    }
  }
});
// เริ่มต้นให้ครูหันหน้าเข้าหาค่าย และหันหลังให้ผู้เล่น
teacher.root.rotation.y=0;

let teacherTurning=false;
let teacherTargetRotation=teacher.root.rotation.y;

function normalizeAngle(angle){
  return Math.atan2(Math.sin(angle),Math.cos(angle));
}

function turnTeacherTowardPlayer(){
  const dx=player.root.position.x-teacher.root.position.x;
  const dz=player.root.position.z-teacher.root.position.z;
  teacherTargetRotation=Math.atan2(dx,dz);
  teacherTurning=true;
}

function turnTeacherBackToFort(){
  teacherTargetRotation=0;
  teacherTurning=true;
}

function setTeacherQuestMarker(type){
  const stem=teacher.root.metadata?.questStem;
  const dot=teacher.root.metadata?.questDot;
  if(!stem||!dot) return;

  if(type==="question"){
    stem.material=M.questBlue;
    dot.material=M.questBlue;
    stem.scaling.set(1.15,.28,1.15);
    stem.position.y=10.15;
    dot.scaling.set(.72,.72,.72);
    dot.position.y=9.62;
    stem.rotation.z=Math.PI/2;
  }else{
    stem.material=M.gold;
    dot.material=M.gold;
    stem.scaling.set(1,1,1);
    dot.scaling.set(1,1,1);
    stem.position.y=10.42;
    dot.position.y=9.57;
    stem.rotation.z=0;
  }
}

function createTeacherMapPin(){
  const pinRoot=new BABYLON.TransformNode("teacherMapPin",scene);
  pinRoot.parent=teacher.root;
  pinRoot.position.set(0,12.3,0);

  const ring=BABYLON.MeshBuilder.CreateTorus(
    "teacherPinRing",
    {diameter:1.55,thickness:.23,tessellation:24},
    scene
  );
  ring.parent=pinRoot;
  ring.material=M.markerYellow;
  ring.rotation.x=Math.PI/2;

  const center=BABYLON.MeshBuilder.CreateSphere(
    "teacherPinCenter",
    {diameter:.58,segments:10},
    scene
  );
  center.parent=pinRoot;
  center.material=M.markerYellow;

  const tail=BABYLON.MeshBuilder.CreateCylinder(
    "teacherPinTail",
    {diameterTop:.62,diameterBottom:.08,height:1.35,tessellation:12},
    scene
  );
  tail.parent=pinRoot;
  tail.position.y=-.86;
  tail.material=M.markerYellow;

  const glow=BABYLON.MeshBuilder.CreatePlane(
    "teacherPinGlow",
    {width:2.8,height:2.8,sideOrientation:BABYLON.Mesh.DOUBLESIDE},
    scene
  );
  glow.parent=pinRoot;
  glow.billboardMode=BABYLON.Mesh.BILLBOARDMODE_ALL;

  const glowTexture=new BABYLON.DynamicTexture(
    "teacherPinGlowTexture",
    {width:256,height:256},
    scene,
    true
  );
  glowTexture.hasAlpha=true;
  const ctx=glowTexture.getContext();
  const gradient=ctx.createRadialGradient(128,128,8,128,128,124);
  gradient.addColorStop(0,"rgba(255,231,96,.95)");
  gradient.addColorStop(.35,"rgba(255,202,42,.45)");
  gradient.addColorStop(1,"rgba(255,202,42,0)");
  ctx.fillStyle=gradient;
  ctx.fillRect(0,0,256,256);
  glowTexture.update();

  const glowMat=new BABYLON.StandardMaterial("teacherPinGlowMat",scene);
  glowMat.diffuseTexture=glowTexture;
  glowMat.opacityTexture=glowTexture;
  glowMat.emissiveColor=new BABYLON.Color3(1,.78,.12);
  glowMat.disableLighting=true;
  glowMat.backFaceCulling=false;
  glow.material=glowMat;

  pinRoot.metadata={ring,center,tail,glow,glowMat,state:"exclamation"};
  teacher.root.metadata=teacher.root.metadata||{};
  teacher.root.metadata.mapPin=pinRoot;
  return pinRoot;
}

const teacherMapPin=createTeacherMapPin();

function setTeacherMapPinState(type){
  const pin=teacher.root.metadata?.mapPin;
  if(!pin) return;
  pin.metadata.state=type;

  const material=type==="question" ? M.questBlue : M.markerYellow;
  pin.metadata.ring.material=material;
  pin.metadata.center.material=material;
  pin.metadata.tail.material=material;

  pin.metadata.glowMat.emissiveColor=
    type==="question"
      ? new BABYLON.Color3(.1,.55,1)
      : new BABYLON.Color3(1,.78,.12);
}

function updateTeacherMapPin(){
  const pin=teacher.root.metadata?.mapPin;
  if(!pin) return;

  const t=performance.now()/1000;
  const nearFactor=nearTeacher ? .35 : 1;

  pin.position.y=12.3+Math.sin(t*2.7)*.35;
  pin.rotation.y+=0.012;

  const pulse=1+Math.sin(t*4.3)*.16*nearFactor;
  pin.scaling.set(pulse,pulse,pulse);

  const blink=.48+(.52*(.5+.5*Math.sin(t*5.6)));
  pin.metadata.glow.visibility=nearTeacher ? .38 : blink;

  const pinColor=pin.metadata.state==="question"
    ? new BABYLON.Color3(.12,.62,1)
    : new BABYLON.Color3(1,.83,.18);

  pin.metadata.glowMat.emissiveColor=pinColor.scale(.75+.25*blink);
}




const photoPoints=[
  {
    id:"gate",
    title:"ประตูและหอเฝ้าระวังค่ายเนินวง",
    image:"assets/photos/noenwong-gate.jpg",
    description:"ภาพจริงของซุ้มประตูและหอเฝ้าระวัง ซึ่งเป็นจุดเด่นสำคัญของค่ายเนินวง",
    position:new BABYLON.Vector3(0,0,-22)
  },
  {
    id:"cannon",
    title:"แนวปืนใหญ่บริเวณกำแพงค่าย",
    image:"assets/photos/noenwong-cannons.jpg",
    description:"ภาพจริงของปืนใหญ่ที่จัดวางตามแนวกำแพง เพื่อประกอบการเรียนรู้เรื่องระบบป้องกันค่าย",
    position:new BABYLON.Vector3(-15,0,-10)
  },
  {
    id:"tower",
    title:"หอเฝ้าระวังและโครงสร้างประตู",
    image:"assets/photos/noenwong-tower.jpg",
    description:"ภาพมุมใกล้ของหอเฝ้าระวัง ช่วยให้นักเรียนเปรียบเทียบรายละเอียดกับฉากจำลองในเกม",
    position:new BABYLON.Vector3(13,0,-23)
  },
  {
    id:"real-cannon",
    title:"ปืนใหญ่จริงภายในค่ายเนินวง",
    image:"assets/photos/noenwong-real-cannon.jpg",
    description:"ภาพปืนใหญ่จริงที่จัดวางตามแนวกำแพงค่ายเนินวง แสดงให้เห็นลักษณะกระบอกปืนและตำแหน่งการตั้งปืนเพื่อการป้องกันพื้นที่",
    position:new BABYLON.Vector3(15,0,-10)
  }
];

function createPhotoPin(point,index){
  const root=new BABYLON.TransformNode("photoPin-"+point.id,scene);
  root.position=point.position.clone();

  const pole=cylinder("photoPole-"+index,.22,3.4,[0,1.7,0],M.gold);
  pole.parent=root;

  const ring=BABYLON.MeshBuilder.CreateTorus(
    "photoRing-"+index,
    {diameter:1.25,thickness:.20,tessellation:24},
    scene
  );
  ring.parent=root;
  ring.position.y=3.65;
  ring.rotation.x=Math.PI/2;
  ring.material=M.gold;

  const iconPlane=BABYLON.MeshBuilder.CreatePlane(
    "photoIcon-"+index,
    {width:1.45,height:1.45,sideOrientation:BABYLON.Mesh.DOUBLESIDE},
    scene
  );
  iconPlane.parent=root;
  iconPlane.position.y=3.65;
  iconPlane.billboardMode=BABYLON.Mesh.BILLBOARDMODE_ALL;

  const tex=new BABYLON.DynamicTexture("photoIconTex-"+index,{width:256,height:256},scene,true);
  tex.hasAlpha=true;
  const ctx=tex.getContext();
  ctx.clearRect(0,0,256,256);
  ctx.fillStyle="rgba(5,22,40,.88)";
  ctx.beginPath();
  ctx.arc(128,128,112,0,Math.PI*2);
  ctx.fill();
  ctx.strokeStyle="#55b9ff";
  ctx.lineWidth=14;
  ctx.stroke();
  // Build 031: วาดไอคอน "กล้อง" โดยตรง ไม่พึ่ง emoji/font
  ctx.fillStyle="#ffffff";
  // body
  ctx.fillRect(62,92,132,84);
  // top hump
  ctx.fillRect(91,73,50,24);
  // lens outer
  ctx.fillStyle="#0b1620";
  ctx.beginPath();
  ctx.arc(128,134,33,0,Math.PI*2);
  ctx.fill();
  // lens inner
  ctx.fillStyle="#ffffff";
  ctx.beginPath();
  ctx.arc(128,134,19,0,Math.PI*2);
  ctx.fill();
  // small flash
  ctx.fillStyle="#0b1620";
  ctx.fillRect(165,105,16,12);
  tex.update();

  const imat=new BABYLON.StandardMaterial("photoIconMat-"+index,scene);
  imat.diffuseTexture=tex;
  imat.opacityTexture=tex;
  imat.emissiveColor=new BABYLON.Color3(.25,.65,1);
  imat.disableLighting=true;
  imat.backFaceCulling=false;
  iconPlane.material=imat;

  root.metadata={...point,ring,iconPlane,baseY:point.position.y};
  return root;
}

const photoPins=photoPoints.map(createPhotoPin);
let activePhotoPin=null;
let nearPhotoPin=false;

function updatePhotoPins(){
  const t=performance.now()/1000;
  activePhotoPin=null;
  let nearest=Infinity;

  photoPins.forEach((pin,i)=>{
    pin.position.y=Math.sin(t*2.2+i)*.18;
    pin.rotation.y+=.008;
    const pulse=1+Math.sin(t*4+i)*.08;
    pin.metadata.ring.scaling.set(pulse,pulse,pulse);
    pin.metadata.iconPlane.visibility=.75+.25*(.5+.5*Math.sin(t*4.6+i));

    const d=BABYLON.Vector3.Distance(player.root.position,pin.position);
    if(d<4.8 && d<nearest){
      nearest=d;
      activePhotoPin=pin;
    }
  });

  nearPhotoPin=!!activePhotoPin;
}

function openPhotoPoint(pin){
  if(!pin) return;
  markPhotoPointFound(pin.metadata.id);
  ui.photoTitle.textContent=pin.metadata.title;
  ui.photoImage.src=pin.metadata.image;
  ui.photoDescription.textContent=pin.metadata.description;
  ui.photoModal.classList.remove("hidden");
}



const foundPhotoPoints=new Set(
  JSON.parse(localStorage.getItem("chanPhanKanPhotoPointsV1")||"[]")
);

function markPhotoPointFound(id){
  if(foundPhotoPoints.has(id)) return;
  foundPhotoPoints.add(id);
  localStorage.setItem(
    "chanPhanKanPhotoPointsV1",
    JSON.stringify([...foundPhotoPoints])
  );
  ui.photoFoundCount.textContent=foundPhotoPoints.size;
ui.bookReadCount.textContent=bookReadState.completed?1:0;
updateExamHud();
  toast(`บันทึกภาพสถานที่จริงแล้ว ${foundPhotoPoints.size}/4 จุด`);
}

function worldToMap(x,z,size){
  const worldMin=-50;
  const worldMax=50;
  return {
    x:((x-worldMin)/(worldMax-worldMin))*size,
    y:((z-worldMin)/(worldMax-worldMin))*size
  };
}

function drawMiniMap(){
  const canvas=ui.miniMap;
  if(!canvas) return;
  const ctx=canvas.getContext("2d");
  const size=canvas.width;

  ctx.clearRect(0,0,size,size);

  // พื้นและเส้นทาง
  ctx.fillStyle="#173f2f";
  ctx.fillRect(0,0,size,size);

  ctx.fillStyle="#827668";
  const roadX=worldToMap(-6,0,size).x;
  const roadW=worldToMap(6,0,size).x-roadX;
  ctx.fillRect(roadX,0,roadW,size);

  // กำแพงค่าย
  const wallY=worldToMap(0,-30,size).y;
  ctx.strokeStyle="#9b8b7d";
  ctx.lineWidth=7;
  ctx.beginPath();
  ctx.moveTo(0,wallY);
  ctx.lineTo(size*.42,wallY);
  ctx.moveTo(size*.58,wallY);
  ctx.lineTo(size,wallY);
  ctx.stroke();

  // ประตู
  ctx.fillStyle="#e9b839";
  ctx.fillRect(size*.46,wallY-5,size*.08,10);

  // จุดภาพจริง
  photoPins.forEach(pin=>{
    const p=worldToMap(pin.position.x,pin.position.z,size);
    ctx.fillStyle=foundPhotoPoints.has(pin.metadata.id)?"#7fe2ff":"#369de6";
    ctx.beginPath();
    ctx.arc(p.x,p.y,6,0,Math.PI*2);
    ctx.fill();
  });

  // จุดหนังสือความรู้
  const kb=worldToMap(knowledgeBookPin.position.x,knowledgeBookPin.position.z,size);
  ctx.fillStyle=bookReadState.completed?"#67df91":"#f2c14b";
  ctx.fillRect(kb.x-5,kb.y-5,10,10);

  // จุดแบบทดสอบ
  const ex=worldToMap(stageExamPin.position.x,stageExamPin.position.z,size);
  ctx.fillStyle=examState.passed?"#58dc8e":"#f3a93c";
  ctx.beginPath();ctx.moveTo(ex.x,ex.y-7);ctx.lineTo(ex.x+7,ex.y+6);ctx.lineTo(ex.x-7,ex.y+6);ctx.closePath();ctx.fill();

  // ครู
  const t=worldToMap(teacher.root.position.x,teacher.root.position.z,size);
  ctx.fillStyle="#56da8d";
  ctx.beginPath();
  ctx.arc(t.x,t.y,7,0,Math.PI*2);
  ctx.fill();

  // ผู้เล่นและทิศทาง
  const p=worldToMap(player.root.position.x,player.root.position.z,size);
  ctx.save();
  ctx.translate(p.x,p.y);
  ctx.rotate(-player.root.rotation.y);
  ctx.fillStyle="#ffd332";
  ctx.beginPath();
  ctx.moveTo(0,-10);
  ctx.lineTo(7,8);
  ctx.lineTo(0,5);
  ctx.lineTo(-7,8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // วงกลมครอบ minimap
  ctx.globalCompositeOperation="destination-in";
  ctx.beginPath();
  ctx.arc(size/2,size/2,size/2-3,0,Math.PI*2);
  ctx.fill();
  ctx.globalCompositeOperation="source-over";
}

function updateEnvironmentAnimation(){
  if(isLowPowerDevice) return;
  const t=performance.now()/1000;

  animatedTrees.forEach((tree,i)=>{
    if(!tree) return;
    const sway=Math.sin(t*.8+i*.7)*.025;
    if(tree.branch1) tree.branch1.rotation.z=.78+sway;
    if(tree.branch2) tree.branch2.rotation.z=-.82-sway;
    if(tree.branch3) tree.branch3.rotation.x=.75+sway*.7;
  });

  const flag=scene.getMeshByName("flag");
  if(flag){
    flag.scaling.x=1+Math.sin(t*3.2)*.035;
    flag.rotation.z=-.04+Math.sin(t*2.5)*.018;
  }
}

let teacherIdleTimer=0;
function updateNpcIdle(dt){
  teacherIdleTimer+=dt;
  if(teacherTurning||nearTeacher) return;

  const breathe=1+Math.sin(teacherIdleTimer*1.7)*.008;
  teacher.root.scaling.y=breathe;

  const head=scene.getMeshByName("teacherHead");
  if(head){
    head.rotation.y=Math.sin(teacherIdleTimer*.65)*.12;
  }

  teacher.arms[0].rotation.x=Math.sin(teacherIdleTimer*.9)*.035;
  teacher.arms[1].rotation.x=-Math.sin(teacherIdleTimer*.9)*.035;
}



const BOOK_SAVE_KEY="chanPhanKanNoenWongBookV1";
let bookContent={
  title:"สมุดความรู้ค่ายเนินวง",
  pages:[
    {heading:"ค่ายเนินวงคืออะไร",body:"ค่ายเนินวง หรือเมืองเนินวง ตั้งอยู่ที่ตำบลบางกะจะ อำเภอเมืองจันทบุรี เป็นเมืองโบราณที่มีกำแพงเมืองและคูเมืองล้อมรอบ"},
    {heading:"สร้างขึ้นเมื่อใด",body:"ค่ายเนินวงสร้างขึ้นเมื่อ พ.ศ. 2377 ในสมัยพระบาทสมเด็จพระนั่งเกล้าเจ้าอยู่หัว รัชกาลที่ 3 เพื่อเป็นปราการป้องกันพื้นที่ชายฝั่งทะเลตะวันออก"},
    {heading:"เหตุใดจึงเลือกพื้นที่นี้",body:"พื้นที่เนินวงเป็นเนินดินสูงกว่าบริเวณโดยรอบ จึงเหมาะต่อการสังเกตการณ์ การตั้งทัพ และการป้องกันข้าศึก"},
    {heading:"กำแพง คูเมือง และประตู",body:"คูเมืองขุดลงไปในชั้นศิลาแลงธรรมชาติ แล้วนำดินที่ขุดขึ้นมาถมเป็นกำแพงเมือง เมืองมีช่องประตู 8 ช่อง โดยบริเวณประตูก่ออิฐเป็นกำแพงกันดินเพื่อรองรับอาคารด้านบน"},
    {heading:"หอรบและเชิงเทิน",body:"อาคารเหนือประตูสันนิษฐานว่าใช้เป็นหอรบหรือหอสังเกตการณ์ ด้านข้างมีแนวใบบังและเชิงเทินต่อเนื่องตามแนวกำแพงเมือง"},
    {heading:"เมืองจันทบุรีแห่งใหม่ในสมัยรัชกาลที่ 3",body:"พ.ศ. 2377 พระบาทสมเด็จพระนั่งเกล้าเจ้าอยู่หัว รัชกาลที่ 3 โปรดเกล้าฯ ให้สร้างเมืองและป้อมค่ายแห่งใหม่ที่บริเวณเนินวง เพื่อเตรียมการป้องกันศึกญวน และใช้บริเวณนี้เป็นที่ตั้งเมืองจันทบุรีแห่งใหม่ในช่วงเวลานั้น"},
    {heading:"ผู้ได้รับมอบหมายให้สร้างค่าย",body:"ผู้ที่ได้รับมอบหมายให้เป็นแม่กองดำเนินการสร้างเมืองและป้อมค่ายเนินวง คือ เจ้าพระยาพระคลัง (ดิศ บุนนาค) บุคคลสำคัญในสมัยรัชกาลที่ 3"},
    {heading:"เหตุผลที่เลือกพื้นที่เนินวง",body:"พื้นที่เนินวงเป็นที่สูง เหมาะต่อการวางระบบป้องกันเมืองและการเตรียมรับศึก ตัวเมืองป้อมมีกำแพง เชิงเทิน และแนวปืนใหญ่เป็นองค์ประกอบสำคัญ"},
    {heading:"คุณค่าของโบราณสถาน",body:"ค่ายเนินวงสะท้อนการวางผังเมืองและระบบป้องกันเมืองในสมัยรัตนโกสินทร์ตอนต้น และเป็นหลักฐานสำคัญของประวัติศาสตร์จันทบุรีในสมัยรัชกาลที่ 3"}
  ]
};

fetch("data/knowledge-noenwong.json")
  .then(r=>r.ok?r.json():Promise.reject())
  .then(data=>bookContent=data)
  .catch(()=>console.info("ใช้ข้อมูลหนังสือสำรองในเกม"));

let currentBookPage=0;
let bookReadState={visited:[],completed:false};
try{
  const saved=JSON.parse(localStorage.getItem(BOOK_SAVE_KEY)||"null");
  if(saved) bookReadState={...bookReadState,...saved};
}catch{}

function saveBookState(){
  localStorage.setItem(BOOK_SAVE_KEY,JSON.stringify(bookReadState));
  ui.bookReadCount.textContent=bookReadState.completed?1:0;
}

function createKnowledgeBookPin(){
  const root=new BABYLON.TransformNode("knowledgeBookPin",scene);
  root.position.set(17,0,3);

  const pedestal=cylinder("bookPedestal",2.2,.55,[0,.28,0],M.stoneLight);
  pedestal.parent=root;

  const left=box("bookLeft",[1.7,.22,2.2],[-.84,2.5,0],M.gold);
  left.parent=root;left.rotation.z=.15;left.rotation.x=-.1;
  const right=box("bookRight",[1.7,.22,2.2],[.84,2.5,0],M.gold);
  right.parent=root;right.rotation.z=-.15;right.rotation.x=-.1;

  const pageL=box("bookPageL",[1.5,.10,1.95],[-.78,2.64,.02],M.white);
  pageL.parent=root;pageL.rotation.z=.15;
  const pageR=box("bookPageR",[1.5,.10,1.95],[.78,2.64,.02],M.white);
  pageR.parent=root;pageR.rotation.z=-.15;

  const glow=BABYLON.MeshBuilder.CreateTorus("bookGlow",{diameter:4.2,thickness:.18,tessellation:28},scene);
  glow.parent=root;glow.position.y=2.5;glow.rotation.x=Math.PI/2;glow.material=M.markerYellow;

  root.metadata={left,right,pageL,pageR,glow};
  return root;
}

const knowledgeBookPin=createKnowledgeBookPin();
let nearKnowledgeBook=false;

function updateKnowledgeBookPin(){
  const t=performance.now()/1000;
  knowledgeBookPin.position.y=.25+Math.sin(t*2.1)*.18;
  knowledgeBookPin.rotation.y+=.006;
  const pulse=1+Math.sin(t*4)*.07;
  knowledgeBookPin.metadata.glow.scaling.set(pulse,pulse,pulse);
  knowledgeBookPin.metadata.glow.visibility=.55+.45*(.5+.5*Math.sin(t*4.5));
  nearKnowledgeBook=BABYLON.Vector3.Distance(player.root.position,knowledgeBookPin.position)<5;
}

function renderBookPage(){
  const page=bookContent.pages[currentBookPage];
  ui.bookHeading.textContent=page.heading;
  ui.bookBody.textContent=page.body;
  ui.bookProgress.textContent=`หน้า ${currentBookPage+1} / ${bookContent.pages.length}`;
  ui.bookPrev.disabled=currentBookPage===0;
  ui.bookNext.textContent=currentBookPage===bookContent.pages.length-1?"อ่านจบ":"หน้าถัดไป →";

  if(!bookReadState.visited.includes(currentBookPage)){
    bookReadState.visited.push(currentBookPage);
    saveBookState();
  }

  ui.bookReadStatus.textContent=bookReadState.completed
    ?"อ่านครบแล้ว ✓"
    :`อ่านแล้ว ${bookReadState.visited.length}/${bookContent.pages.length} หน้า`;
  ui.bookReadStatus.classList.toggle("complete",bookReadState.completed);
}

function openKnowledgeBook(){
  currentBookPage=0;
  document.body.classList.add("book-open177");
  ui.bookModal.classList.remove("hidden");
  renderBookPage();
}

function closeKnowledgeBook177(){
  ui.bookModal.classList.add("hidden");
  document.body.classList.remove("book-open177");
}

function completeKnowledgeBook(){
  if(bookReadState.completed){
    return;
  }
  bookReadState.completed=true;
  score+=20;
  saveBookState();
  saveEpisode();
  updateMission();
  toast("อ่านสมุดความรู้ครบแล้ว +20 คะแนน");
  ui.bookReadStatus.textContent="อ่านครบแล้ว ✓";
  ui.bookReadStatus.classList.add("complete");
}



const EXAM_SAVE_KEY="chanPhanKanStage1ExamV1";
const stageExamQuestions=[
  {q:"ค่ายเนินวงสร้างขึ้นในสมัยรัชกาลใด?",choices:["รัชกาลที่ 1","รัชกาลที่ 2","รัชกาลที่ 3","รัชกาลที่ 5"],answer:2,explain:"ค่ายเนินวงสร้างขึ้นใน พ.ศ. 2377 สมัยรัชกาลที่ 3"},
  {q:"เหตุผลสำคัญที่เลือกพื้นที่เนินสูงคือข้อใด?",choices:["สะดวกต่อการสังเกตการณ์และป้องกัน","เพื่อทำการเกษตร","เพื่อสร้างท่าเรือ","เพื่อหลีกเลี่ยงชุมชน"],answer:0,explain:"พื้นที่สูงเหมาะต่อการสังเกตการณ์และตั้งรับ"},
  {q:"องค์ประกอบใดสะท้อนระบบป้องกันเมืองของค่ายเนินวงได้ชัดที่สุด?",choices:["ตลาดและโรงเรียน","กำแพง คูเมือง และเชิงเทิน","สวนผลไม้และคลองส่งน้ำ","ศาลาและสนามกีฬา"],answer:1,explain:"กำแพง คูเมือง ประตู หอรบ และเชิงเทินเป็นระบบป้องกันเมือง"}
];

let examState={passed:false,bestScore:0,attempts:0,lastScore:0};
try{
  const saved=JSON.parse(localStorage.getItem(EXAM_SAVE_KEY)||"null");
  if(saved) examState={...examState,...saved};
}catch{}

let examQuestionIndex=0;
let examCorrect=0;
let examSelected=null;
let examConfirmed=false;
let nearExamPin=false;

function saveExamState(){
  localStorage.setItem(EXAM_SAVE_KEY,JSON.stringify(examState));
  updateExamHud();
}

function updateExamHud(){
  if(!ui.examHudStatus) return;
  const card=ui.examHudStatus.closest(".exam-status-card");
  ui.examHudStatus.textContent=examState.passed
    ? `ผ่านแล้ว ${examState.bestScore}%`
    : "ยังไม่ผ่าน";
  card?.classList.toggle("passed",examState.passed);
}

function examPrerequisites(){
  return {
    book:!!bookReadState.completed,
    photos:foundPhotoPoints.size>=4
  };
}

function createExamPin(){
  const root=new BABYLON.TransformNode("stageExamPin",scene);
  root.position.set(-17,0,3);

  const base=cylinder("examPedestal",2.4,.6,[0,.3,0],M.stoneDark);
  base.parent=root;

  // ม้วนกระดาษข้อสอบ
  const paper=box("examScroll",[2.8,2.1,.22],[0,2.6,0],M.white);
  paper.parent=root;
  const rollTop=cylinder("examRollTop",.42,3.25,[0,3.66,0],M.gold,[0,0,Math.PI/2]);
  rollTop.parent=root;
  const rollBottom=cylinder("examRollBottom",.42,3.25,[0,1.55,0],M.gold,[0,0,Math.PI/2]);
  rollBottom.parent=root;

  const icon=BABYLON.MeshBuilder.CreatePlane("examIcon",{width:1.75,height:1.45,sideOrientation:BABYLON.Mesh.DOUBLESIDE},scene);
  icon.parent=root;icon.position.set(0,2.62,.15);icon.billboardMode=BABYLON.Mesh.BILLBOARDMODE_ALL;
  const tex=new BABYLON.DynamicTexture("examIconTex",{width:512,height:384},scene,true);
  tex.hasAlpha=true;
  const ctx=tex.getContext();
  ctx.clearRect(0,0,512,384);
  ctx.font="bold 220px Arial";ctx.textAlign="center";ctx.textBaseline="middle";
  ctx.fillStyle="#2d5691";ctx.fillText("✓",256,205);tex.update();
  const imat=new BABYLON.StandardMaterial("examIconMat",scene);
  imat.diffuseTexture=tex;imat.opacityTexture=tex;imat.emissiveColor=new BABYLON.Color3(.15,.35,.7);
  imat.disableLighting=true;imat.backFaceCulling=false;icon.material=imat;

  const glow=BABYLON.MeshBuilder.CreateTorus("examGlow",{diameter:4.6,thickness:.20,tessellation:28},scene);
  glow.parent=root;glow.position.y=2.55;glow.rotation.x=Math.PI/2;glow.material=M.markerYellow;

  root.metadata={paper,rollTop,rollBottom,icon,glow};
  return root;
}
const stageExamPin=createExamPin();

function updateExamPin(){
  const t=performance.now()/1000;
  stageExamPin.position.y=.25+Math.sin(t*2.3)*.2;
  stageExamPin.rotation.y+=.007;
  const ready=examPrerequisites();
  const enabled=ready.book&&ready.photos;
  stageExamPin.metadata.glow.material=examState.passed?M.questBlue:(enabled?M.markerYellow:M.stoneLight);
  stageExamPin.metadata.glow.visibility=enabled||examState.passed ? .55+.45*(.5+.5*Math.sin(t*4.5)) : .25;
  nearExamPin=BABYLON.Vector3.Distance(player.root.position,stageExamPin.position)<5;
}

function renderExamQuestion(){
  const item=stageExamQuestions[examQuestionIndex];
  examSelected=null;examConfirmed=false;
  ui.examProgress.textContent=`ข้อ ${examQuestionIndex+1} / ${stageExamQuestions.length}`;
  ui.examQuestion.textContent=item.q;
  ui.examAnswers.innerHTML="";
  ui.examFeedback.classList.add("hidden");
  ui.examFeedback.textContent="";
  ui.examNext.disabled=true;
  ui.examNext.textContent="ยืนยันคำตอบ";

  item.choices.forEach((choice,index)=>{
    const btn=document.createElement("button");
    btn.className="exam-answer";
    btn.textContent=`${String.fromCharCode(65+index)}. ${choice}`;
    btn.onclick=()=>{
      if(examConfirmed)return;
      examSelected=index;
      [...ui.examAnswers.children].forEach(x=>x.classList.remove("selected"));
      btn.classList.add("selected");
      ui.examNext.disabled=false;
    };
    ui.examAnswers.appendChild(btn);
  });
}

function openStageExam(){
  const req=examPrerequisites();
  if(!req.book||!req.photos){
    const missing=[];
    if(!req.book)missing.push("อ่านสมุดความรู้ให้ครบ");
    if(!req.photos)missing.push("ดูภาพสถานที่จริงครบ 4 จุด");
    toast(`ยังสอบไม่ได้: ${missing.join(" และ ")}`);
    return;
  }
  document.body.classList.add("exam-open178");
  examQuestionIndex=0;examCorrect=0;
  ui.quizModal.classList.remove("hidden");
  renderExamQuestion();
}

function finishStageExam(){
  const percent=Math.round((examCorrect/stageExamQuestions.length)*100);
  examState.attempts++;
  examState.lastScore=percent;
  examState.bestScore=Math.max(examState.bestScore,percent);
  const passed=percent>=70;
  if(passed) examState.passed=true;
  saveExamState();

  if(passed){
    const bonus=100;
    score+=bonus;
    quest=4;
    saveEpisode();

    try{
      const main=JSON.parse(localStorage.getItem(SAVE_KEY)||"null")||{};
      main.progress=main.progress||{};
      main.progress.completed=Array.isArray(main.progress.completed)?main.progress.completed:[];
      if(!main.progress.completed.includes(1)) main.progress.completed.push(1);
      main.progress.unlocked=Math.max(main.progress.unlocked||1,2);
      main.progress.currentStage=2;
      main.progress.scores=main.progress.scores||{};
      main.progress.scores["1"]=percent;
      main.progress.examAttempts=main.progress.examAttempts||{};
      main.progress.examAttempts["1"]=examState.attempts;
      main.progress.totalScore=Math.max(main.progress.totalScore||0,score);
      main.updatedAt=new Date().toISOString();
      localStorage.setItem(SAVE_KEY,JSON.stringify(main));
    }catch(error){console.warn(error)}

    updateMission();
    ui.quizModal.classList.add("hidden");
    document.body.classList.remove("exam-open178");
    ui.finalScore.textContent=`${score} · แบบทดสอบ ${percent}%`;
    ui.completeModal.querySelector("p").textContent="คุณอ่านเนื้อหา ดูภาพสถานที่จริง และสอบผ่านแล้ว ปลดล็อกด่านที่ 2 ป้อมไพรีพินาศ";
    ui.completeModal.classList.remove("hidden");
    toast("สอบผ่าน! ปลดล็อกด่านที่ 2 +100 คะแนน");
  }else{
    ui.examFeedback.textContent=`ได้ ${percent}% ยังไม่ผ่านเกณฑ์ 70% กรุณาทบทวนเนื้อหาแล้วสอบใหม่`;
    ui.examFeedback.classList.remove("hidden");
    ui.examNext.textContent="เริ่มสอบใหม่";
    ui.examNext.disabled=false;
    examConfirmed=true;
    ui.examNext.onclick=()=>{
      examQuestionIndex=0;examCorrect=0;
      ui.examNext.onclick=handleExamNext;
      renderExamQuestion();
    };
  }
}

function handleExamNext(){
  const item=stageExamQuestions[examQuestionIndex];
  if(!examConfirmed){
    if(examSelected===null)return;
    examConfirmed=true;
    const buttons=[...ui.examAnswers.children];
    buttons.forEach((btn,i)=>{
      if(i===item.answer)btn.classList.add("correct");
      else if(i===examSelected)btn.classList.add("wrong");
      btn.disabled=true;
    });
    if(examSelected===item.answer)examCorrect++;
    ui.examFeedback.textContent=(examSelected===item.answer?"ถูกต้อง — ":"ยังไม่ถูก — ")+item.explain;
    ui.examFeedback.classList.remove("hidden");
    ui.examNext.textContent=examQuestionIndex===stageExamQuestions.length-1?"ดูผลสอบ":"ข้อถัดไป";
    return;
  }

  if(examQuestionIndex<stageExamQuestions.length-1){
    examQuestionIndex++;
    renderExamQuestion();
  }else{
    finishStageExam();
  }
}

const camera=new BABYLON.ArcRotateCamera("camera",Math.PI/2,1.1,18,new BABYLON.Vector3(0,4.7,30),scene);
window.camera = camera; // Build 178 concurrent touch camera
camera.attachControl(canvas,true);
camera.lowerRadiusLimit=9;camera.upperRadiusLimit=24;
camera.lowerBetaLimit=.65;camera.upperBetaLimit=1.4;
camera.wheelPrecision=45;camera.panningSensibility=0;camera.inertia=.72;
camera.inputs.attached.pointers.buttons=[0,1,2];

const keys={};
let playing=false;
let mobileMoveX=0;
let mobileMoveY=0;
let mobileRunActive=false;
let verticalVelocity=0;
let isGrounded=true;
window.addEventListener("keydown",e=>{
  const k=e.key.toLowerCase();
  if(["w","a","s","d","arrowup","arrowdown","arrowleft","arrowright","shift"].includes(k)) e.preventDefault();
  keys[k]=true;
  if((k==="e"||e.code==="KeyE")&&!e.repeat) interact();
},{passive:false});
window.addEventListener("keyup",e=>keys[e.key.toLowerCase()]=false);
window.addEventListener("blur",()=>Object.keys(keys).forEach(k=>keys[k]=false));
canvas.addEventListener("pointerdown",()=>canvas.focus());

let quest=0,score=0,nearTeacher=false,nearCannon=false;
try{
  const p=JSON.parse(localStorage.getItem(EPISODE_KEY)||"null");
  if(p){quest=p.quest||0;score=p.score||0;}
}catch{}

function saveEpisode(){
  localStorage.setItem(EPISODE_KEY,JSON.stringify({quest,score}));
  try{
    const main=JSON.parse(localStorage.getItem(SAVE_KEY)||"null");
    if(main){
      main.progress=main.progress||{};
      main.progress.currentStage=1;
      main.progress.totalScore=Math.max(main.progress.totalScore||0,score);
      main.updatedAt=new Date().toISOString();
      localStorage.setItem(SAVE_KEY,JSON.stringify(main));
    }
  }catch{}
}
function toast(text){
  ui.toast.textContent=text;ui.toast.classList.remove("hidden");
  clearTimeout(toast.t);toast.t=setTimeout(()=>ui.toast.classList.add("hidden"),2000);
}
function updateMission(){
  const missions=[
    "เดินไปพูดคุยกับครูประจำด่าน",
    "สำรวจประตูค่าย หนังสือ และภาพจริง",
    "อ่านสมุดความรู้และดูภาพจริงให้ครบ",
    "ไปยังหมุดม้วนกระดาษเพื่อทำแบบทดสอบ",
    "สอบผ่านแล้ว — ปลดล็อกด่านถัดไป"
  ];
  ui.missionText.textContent=missions[quest]||missions[4];
  ui.missionBar.style.width=`${Math.min(quest,4)*25}%`;
  ui.score.textContent=score;
}
function setDialog(text,buttonText,action){
  ui.dialogText.textContent=text;
  ui.dialogPrimary.textContent=buttonText;
  ui.dialogPrimary.onclick=action;
  ui.dialogModal.classList.remove("hidden");
}
function interact(){
  if(!playing)return;
  if(nearTeacher){
    turnTeacherTowardPlayer();
    if(quest===0){
      setDialog("ยินดีต้อนรับสู่ค่ายเนินวง ภารกิจของเธอคือเดินผ่านประตู สำรวจปืนใหญ่และศึกษาหลักฐาน แล้วทำแบบทดสอบประจำด่าน","รับภารกิจ",()=>{
        quest=1;score+=50;saveEpisode();updateMission();setTeacherQuestMarker("question");setTeacherMapPinState("question");ui.dialogModal.classList.add("hidden");toast("รับภารกิจแล้ว +50 คะแนน");setTimeout(turnTeacherBackToFort,450);
      });
    }else{
      setDialog("เดินผ่านประตูค่าย แล้วไปสำรวจปืนใหญ่และจุดเรียนรู้ต่าง ๆ ในค่าย","รับทราบ",()=>{
        ui.dialogModal.classList.add("hidden");
        setTimeout(turnTeacherBackToFort,350);
      });
    }
  }else if(nearExamPin){
    openStageExam();
  }else if(nearKnowledgeBook){
    openKnowledgeBook();
  }else if(nearPhotoPin){
    openPhotoPoint(activePhotoPin);
  }
}
ui.dialogClose.onclick=()=>{
  ui.dialogModal.classList.add("hidden");
  setTimeout(turnTeacherBackToFort,350);
};
ui.closeInfo.onclick=()=>ui.infoModal.classList.add("hidden");
ui.openQuiz.onclick=()=>{ ui.infoModal.classList.add("hidden"); };
ui.closeQuiz.onclick=()=>{
  ui.quizModal.classList.add("hidden");
  document.body.classList.remove("exam-open178");
};
ui.examNext.onclick=handleExamNext;
ui.closePhoto.onclick=()=>ui.photoModal.classList.add("hidden");
ui.closeBook.onclick=closeKnowledgeBook177;
ui.bookPrev.onclick=()=>{
  if(currentBookPage>0){
    currentBookPage--;
    renderBookPage();
  }
};
ui.bookNext.onclick=()=>{
  if(currentBookPage<bookContent.pages.length-1){
    currentBookPage++;
    renderBookPage();
  }else{
    completeKnowledgeBook();
    closeKnowledgeBook177();
  }
};

ui.backToMain.onclick=()=>location.href="../../index.html";
ui.exploreMore.onclick=()=>ui.completeModal.classList.add("hidden");
ui.menuButton.onclick=()=>location.href="../../index.html";
ui.mobileAction.onclick=interact;




function setupMobileControls(){
  if(!isTouchDevice) return;
  ui.mobileControls.classList.remove("hidden");

  let joyPointer=null;
  const maxRadius=42;

  const updateJoystick=(clientX,clientY)=>{
    const rect=ui.joystickZone.getBoundingClientRect();
    const centerX=rect.left+rect.width/2;
    const centerY=rect.top+rect.height/2-12;
    let dx=clientX-centerX;
    let dy=clientY-centerY;
    const length=Math.hypot(dx,dy);
    if(length>maxRadius){
      dx=dx/length*maxRadius;
      dy=dy/length*maxRadius;
    }
    mobileMoveX=dx/maxRadius;
    mobileMoveY=-dy/maxRadius;
    ui.joystickKnob.style.transform=`translate(${dx}px,${dy}px)`;
    ui.joystickKnob.classList.add("active");
  };

  const resetJoystick=()=>{
    joyPointer=null;
    mobileMoveX=0;
    mobileMoveY=0;
    ui.joystickKnob.style.transform="translate(0,0)";
    ui.joystickKnob.classList.remove("active");
  };

  ui.joystickZone.addEventListener("pointerdown",e=>{
    joyPointer=e.pointerId;
    ui.joystickZone.setPointerCapture(e.pointerId);
    updateJoystick(e.clientX,e.clientY);
    e.preventDefault();
  });
  ui.joystickZone.addEventListener("pointermove",e=>{
    if(e.pointerId===joyPointer) updateJoystick(e.clientX,e.clientY);
  });
  ui.joystickZone.addEventListener("pointerup",resetJoystick);
  ui.joystickZone.addEventListener("pointercancel",resetJoystick);

  let lookPointer=null;
  let lastLookX=0,lastLookY=0;
  ui.lookZone.addEventListener("pointerdown",e=>{
    if(lookPointer!==null) return;
    lookPointer=e.pointerId;
    lastLookX=e.clientX;lastLookY=e.clientY;
    try{ui.lookZone.setPointerCapture(e.pointerId);}catch(_){}
    e.preventDefault();
  });
  ui.lookZone.addEventListener("pointermove",e=>{
    if(e.pointerId!==lookPointer) return;
    const dx=e.clientX-lastLookX;
    const dy=e.clientY-lastLookY;
    camera.alpha-=dx*.006;
    camera.beta=Math.max(camera.lowerBetaLimit,Math.min(camera.upperBetaLimit,camera.beta+dy*.0045));
    lastLookX=e.clientX;lastLookY=e.clientY;
    e.preventDefault();
  });
  const stopLook=()=>lookPointer=null;
  ui.lookZone.addEventListener("pointerup",stopLook);
  ui.lookZone.addEventListener("pointercancel",stopLook);

  const runOn=e=>{mobileRunActive=true;e.preventDefault()};
  const runOff=e=>{mobileRunActive=false;e.preventDefault()};
  ui.mobileRun.addEventListener("pointerdown",runOn);
  ui.mobileRun.addEventListener("pointerup",runOff);
  ui.mobileRun.addEventListener("pointercancel",runOff);

  ui.mobileJump.addEventListener("pointerdown",e=>{
    if(isGrounded){
      verticalVelocity=7.2;
      isGrounded=false;
    }
    e.preventDefault();
  });
}

function clampWorld(pos){
  pos.x=Math.max(-48,Math.min(48,pos.x));
  pos.z=Math.max(-48,Math.min(52,pos.z));
  if(pos.z>-34 && pos.z<-26 && Math.abs(pos.x)>5 && Math.abs(pos.x)<50){
    pos.z = player.root.position.z>-30 ? -25.8 : -34.2;
  }
}

function update(){
  if(!playing)return;
  const dt=Math.min(engine.getDeltaTime()/1000,.04);

  updateNpcIdle(dt);
  updateEnvironmentAnimation();
  drawMiniMap();

  if(teacherTurning){
    const diff=normalizeAngle(teacherTargetRotation-teacher.root.rotation.y);
    teacher.root.rotation.y+=diff*Math.min(1,dt*5.2);
    if(Math.abs(diff)<.02){
      teacher.root.rotation.y=teacherTargetRotation;
      teacherTurning=false;
    }
  }
  const running=keys.shift||mobileRunActive;
  const speed=(running?9.2:5.7)*dt;

  const forward=camera.target.subtract(camera.position);forward.y=0;forward.normalize();
  // Build 008: แกนขวาของกล้องที่ถูกต้อง
  const right=BABYLON.Vector3.Cross(BABYLON.Axis.Y,forward).normalize();
  let move=BABYLON.Vector3.Zero();
  if(keys.w||keys.arrowup)move.addInPlace(forward);
  if(keys.s||keys.arrowdown)move.subtractInPlace(forward);
  if(keys.a||keys.arrowleft)move.subtractInPlace(right);
  if(keys.d||keys.arrowright)move.addInPlace(right);

  if(Math.abs(mobileMoveY)>.05) move.addInPlace(forward.scale(mobileMoveY));
  if(Math.abs(mobileMoveX)>.05) move.addInPlace(right.scale(mobileMoveX));

  if(move.lengthSquared()>0){
    move.normalize();
    player.root.position.addInPlace(move.scale(speed));
    clampWorld(player.root.position);
    const angle=Math.atan2(move.x,move.z);
    let diff=angle-player.root.rotation.y;diff=Math.atan2(Math.sin(diff),Math.cos(diff));
    player.root.rotation.y+=diff*.22;
    const swing=Math.sin(performance.now()*(running?.018:.012))*(running?.75:.48);
    player.arms[0].rotation.x=swing;player.arms[1].rotation.x=-swing;
    player.legs[0].rotation.x=-swing;player.legs[1].rotation.x=swing;
  }else{
    [...player.arms,...player.legs].forEach(m=>m.rotation.x*=.78);
  }

  if(!isGrounded||verticalVelocity!==0){
    verticalVelocity-=18*dt;
    player.root.position.y+=verticalVelocity*dt;
    if(player.root.position.y<=0){
      player.root.position.y=0;
      verticalVelocity=0;
      isGrounded=true;
    }
  }

  const target=new BABYLON.Vector3(player.root.position.x,4.8+player.root.position.y,player.root.position.z);
  camera.target=BABYLON.Vector3.Lerp(camera.target,target,.12);

  nearTeacher=BABYLON.Vector3.Distance(player.root.position,teacher.root.position)<6.5;
  nearCannon=false; // Build 032: ปืนใหญ่เป็นจุดสำรวจเท่านั้น ไม่มีคำถามย่อย
  updateTeacherMapPin();
  updatePhotoPins();
  updateKnowledgeBookPin();
  updateExamPin();

  if(quest===1 && player.root.position.z<-34){
    quest=2;score+=75;saveEpisode();updateMission();toast("สำรวจประตูค่ายสำเร็จ +75 คะแนน");
  }

  if(nearTeacher){
    ui.interactionPrompt.innerHTML='กด <b>E</b> เพื่อพูดคุยกับครู';
    ui.interactionPrompt.classList.remove("hidden");
  }else if(nearExamPin){
    const req=examPrerequisites();
    ui.interactionPrompt.innerHTML=req.book&&req.photos
      ? 'กด <b>E</b> เพื่อทำแบบทดสอบปลดล็อกด่าน'
      : 'แบบทดสอบยังล็อก — อ่านหนังสือและดูภาพจริงให้ครบ';
    ui.interactionPrompt.classList.remove("hidden");
  }else if(nearKnowledgeBook){
    ui.interactionPrompt.innerHTML='กด <b>E</b> เพื่ออ่านสมุดความรู้';
    ui.interactionPrompt.classList.remove("hidden");
  }else if(nearPhotoPin){
    ui.interactionPrompt.innerHTML='กด <b>E</b> ที่หมุดรูปกล้องเพื่อดูภาพสถานที่จริง';
    ui.interactionPrompt.classList.remove("hidden");
  }else ui.interactionPrompt.classList.add("hidden");
}

ui.enterGame.onclick=()=>{
  ui.intro.classList.add("hidden");ui.hud.classList.remove("hidden");playing=true;canvas.focus();
  setupMobileControls();
};
setTimeout(()=>{ui.loading.classList.add("hidden");ui.intro.classList.remove("hidden")},1550);
updateMission();
ui.photoFoundCount.textContent=foundPhotoPoints.size;
setTeacherQuestMarker(quest===0?"exclamation":"question");
setTeacherMapPinState(quest===0?"exclamation":"question");

// BUILD 096 — STAGE 1 WALKING RAMBUTAN
const TG096={
  weapon:false,
  kills:0,
  shadows:[],
  claimReady:false,
  attacking:false,
  staffRoot:null,
  rightArmBaseRot:null
};

// ---------- UI ----------
const tgStyle096=document.createElement("style");
tgStyle096.textContent=`
#tg096HUD{
 position:fixed;left:12px;bottom:76px;z-index:85;
 background:rgba(7,19,31,.90);color:#fff;padding:11px 14px;
 border:2px solid #d8b755;border-radius:13px;
 font:700 13px Tahoma,sans-serif;box-shadow:0 5px 18px #0008;
 max-width:290px
}
#tg096HUD b{color:#ffe17a}
#tg096Claim{
 display:none;margin-top:9px;padding:10px 14px;border:0;border-radius:10px;
 background:linear-gradient(#f3cf57,#b98720);color:#18120a;font-weight:900;
 cursor:pointer;width:100%
}
#tg096Q{
 display:none;position:fixed;inset:0;z-index:160;background:#000b;
 align-items:center;justify-content:center
}
#tg096Q .card{
 width:min(92vw,520px);background:#f6efd9;color:#2b2117;
 border:4px solid #75542e;border-radius:16px;padding:20px
}
#tg096Q button{
 display:block;width:100%;margin:8px 0;padding:12px;border:0;
 border-radius:10px;background:#4d3522;color:#fff;font-weight:800
}`;
document.head.appendChild(tgStyle096);

const tgHud096=document.createElement("div");
tgHud096.id="tg096HUD";
tgHud096.innerHTML=`
🍒 <b>ภารกิจปราบเงาะเดินได้</b><br>
<span id="tg096Status">อ่านสมุดความรู้ให้ครบเพื่อปลดล็อกคทา</span>
<button id="tg096Claim">✨ รับคทาพิทักษ์กาลเวลา</button>`;
document.body.appendChild(tgHud096);

const tgQ096=document.createElement("div");
tgQ096.id="tg096Q";
tgQ096.innerHTML=`
<div class="card">
 <h3>📜 คำถามพิทักษ์หลักฐาน</h3>
 <div id="tg096QT"></div>
 <div id="tg096Answers"></div>
</div>`;
document.body.appendChild(tgQ096);

const tgAttack096=document.createElement("button");
tgAttack096.id="tgAttack096";
tgAttack096.innerHTML="⚔️<br><span>โจมตี</span>";
Object.assign(tgAttack096.style,{
  display:"none",position:"fixed",right:"26px",bottom:"92px",zIndex:"120",
  width:"92px",height:"92px",borderRadius:"50%",border:"3px solid #f3c95d",
  background:"radial-gradient(circle at 40% 35%,#6d2ca5,#24113c 68%)",
  color:"#fff",fontWeight:"900",fontSize:"17px",boxShadow:"0 0 18px #c779ff",
  cursor:"pointer",touchAction:"manipulation"
});
document.body.appendChild(tgAttack096);


function tgStatus096(t){
  const e=document.getElementById("tg096Status");
  if(e)e.textContent=t;
}


// ===== BUILD 178: THREE-WEAPON CHOICE =====
function showClaimStaff096(){
  if(TG096.weapon)return;
  TG096.claimReady=true;
  tgStatus096("อ่านข้อมูลครบแล้ว! เลือกอุปกรณ์ 1 ชนิดเพื่อเริ่มภารกิจ");
  const b=document.getElementById("tg096Claim");
  if(b){b.style.display="block";b.textContent="⚔️ เลือกอุปกรณ์";}
}

function openWeaponChoice159(){
  if(!TG096.claimReady||TG096.weapon)return;
  let old=document.getElementById("weaponChoice159"); if(old)old.remove();
  const ov=document.createElement("div");ov.id="weaponChoice159";
  ov.style.cssText="position:fixed;inset:0;z-index:99999;background:rgba(5,10,18,.86);display:flex;align-items:center;justify-content:center;padding:18px;font-family:system-ui,sans-serif";
  ov.innerHTML=`<div style="max-width:760px;width:100%;background:linear-gradient(180deg,#14233a,#0b1322);border:2px solid #d9ad52;border-radius:22px;padding:22px;color:white;box-shadow:0 18px 60px #000">
    <div style="font-size:27px;font-weight:900;text-align:center;color:#ffd978">เลือกอุปกรณ์ประจำตัว</div>
    <div style="text-align:center;opacity:.86;margin:6px 0 18px">เลือกได้ 1 ชนิด • พลังโจมตีเท่ากัน แตกต่างกันที่รูปลักษณ์และเอฟเฟกต์</div>
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px">
      <button data-w="staff" style="padding:18px 8px;border-radius:16px;border:2px solid #62c8ff;background:#173450;color:white;font-size:18px;font-weight:800;cursor:pointer">🔮<br>คทาแห่งกาลเวลา<br><small style="font-weight:500">พลังแสงสีฟ้า</small></button>
      <button data-w="sword" style="padding:18px 8px;border-radius:16px;border:2px solid #ffd36a;background:#463719;color:white;font-size:18px;font-weight:800;cursor:pointer">⚔️<br>ดาบนักรบจันท์<br><small style="font-weight:500">คมดาบพลังทอง</small></button>
      <button data-w="bow" style="padding:18px 8px;border-radius:16px;border:2px solid #77e39b;background:#173d28;color:white;font-size:18px;font-weight:800;cursor:pointer">🏹<br>ธนูจันท์พิทักษ์<br><small style="font-weight:500">ธนูพลังงาน</small></button>
    </div>
    <div style="font-size:13px;opacity:.72;text-align:center;margin-top:15px">อุปกรณ์ทั้งหมดเป็นอุปกรณ์แฟนตาซีภายในเกม “จันท์ผ่านกาล”</div>
  </div>`;
  document.body.appendChild(ov);
  ov.querySelectorAll("button[data-w]").forEach(btn=>btn.onclick=()=>{const w=btn.dataset.w;ov.remove();grantWeapon159(w);});
}

const claim159=document.getElementById("tg096Claim");
if(claim159)claim159.onclick=openWeaponChoice159;

function grantWeapon159(type){
  if(TG096.weapon)return;
  TG096.weapon=true;TG096.weaponType=type;
  const claim=document.getElementById("tg096Claim");if(claim)claim.style.display="none";
  const rightArm=player.arms[1];
  TG096.rightArmBaseRot={x:rightArm.rotation.x,y:rightArm.rotation.y,z:rightArm.rotation.z};
  const root=new BABYLON.TransformNode("ChosenWeapon159",scene);root.parent=rightArm;root.position.set(.34,-1.62,.48);root.rotation.set(Math.PI/2,0,-.18);
  function mat(n,c,e=null){const m=new BABYLON.StandardMaterial(n,scene);m.diffuseColor=new BABYLON.Color3(...c);if(e)m.emissiveColor=new BABYLON.Color3(...e);return m;}
  const wood=mat("WeaponWood159",[.35,.18,.055]),gold=mat("WeaponGold159",[.92,.58,.08],[.15,.07,.01]),silver=mat("WeaponSilver159",[.70,.76,.80],[.05,.06,.07]),blue=mat("WeaponBlue159",[.10,.58,1],[.08,.35,.75]),green=mat("WeaponGreen159",[.12,.55,.25],[.04,.18,.07]);
  function cyl(n,h,db,dt,y,ma){const m=BABYLON.MeshBuilder.CreateCylinder(n,{height:h,diameterBottom:db,diameterTop:dt,tessellation:12},scene);m.parent=root;m.position.y=y;m.material=ma;return m;}
  if(type==="staff"){
    cyl("StaffShaft159",3,.15,.15,-1.15,wood);cyl("StaffGrip159",.62,.23,.23,.12,gold);
    const ring=BABYLON.MeshBuilder.CreateTorus("StaffRing159",{diameter:.90,thickness:.10,tessellation:20},scene);ring.parent=root;ring.position.y=1;ring.rotation.x=Math.PI/2;ring.material=gold;
    const gem=BABYLON.MeshBuilder.CreateSphere("StaffGem159",{diameter:.52,segments:14},scene);gem.parent=root;gem.position.y=1;gem.material=blue;
    TG096.weaponName="คทาแห่งกาลเวลา";
  }else if(type==="sword"){
    root.rotation.set(Math.PI/2,0,-.10);
    cyl("SwordGrip159",.72,.20,.20,-.05,wood);
    const guard=BABYLON.MeshBuilder.CreateBox("SwordGuard159",{width:1.05,height:.14,depth:.18},scene);guard.parent=root;guard.position.y=.38;guard.material=gold;
    const blade=BABYLON.MeshBuilder.CreateBox("SwordBlade159",{width:.24,height:2.55,depth:.09},scene);blade.parent=root;blade.position.y=1.68;blade.material=silver;
    const tip=BABYLON.MeshBuilder.CreateCylinder("SwordTip159",{height:.42,diameterBottom:.34,diameterTop:.02,tessellation:4},scene);tip.parent=root;tip.position.y=3.15;tip.material=silver;
    TG096.weaponName="ดาบนักรบจันท์";
  }else{
    // BUILD 178 — ธนูทรงโค้งจริง ไม่ใช้ Torus วงกลม
    root.rotation.set(0,Math.PI/2,0);
    root.position.set(.42,-1.55,.58);

    const bowFrame=BABYLON.MeshBuilder.CreateTube("GuardianBow161",{
      path:[
        new BABYLON.Vector3(-.18, 1.48,0),
        new BABYLON.Vector3(-.52, 1.10,0),
        new BABYLON.Vector3(-.69, .60,0),
        new BABYLON.Vector3(-.72, 0,0),
        new BABYLON.Vector3(-.69,-.60,0),
        new BABYLON.Vector3(-.52,-1.10,0),
        new BABYLON.Vector3(-.18,-1.48,0)
      ],
      radius:.085,tessellation:10,cap:BABYLON.Mesh.CAP_ALL
    },scene);
    bowFrame.parent=root; bowFrame.material=wood;

    const bowTrim=BABYLON.MeshBuilder.CreateTube("GuardianBowTrim161",{
      path:[
        new BABYLON.Vector3(-.13,1.42,.03),
        new BABYLON.Vector3(-.46,1.07,.03),
        new BABYLON.Vector3(-.61,.58,.03),
        new BABYLON.Vector3(-.64,0,.03),
        new BABYLON.Vector3(-.61,-.58,.03),
        new BABYLON.Vector3(-.46,-1.07,.03),
        new BABYLON.Vector3(-.13,-1.42,.03)
      ],radius:.035,tessellation:8,cap:BABYLON.Mesh.CAP_ALL
    },scene);
    bowTrim.parent=root; bowTrim.material=gold;

    // สายธนูเป็นรูป V มาบรรจบที่จุดง้าง
    const bowString=BABYLON.MeshBuilder.CreateLines("GuardianBowString161",{
      points:[
        new BABYLON.Vector3(-.18,1.48,0),
        new BABYLON.Vector3(.27,0,0),
        new BABYLON.Vector3(-.18,-1.48,0)
      ]
    },scene);
    bowString.parent=root; bowString.color=new BABYLON.Color3(.25,1,.42);

    const grip=BABYLON.MeshBuilder.CreateCylinder("GuardianBowGrip161",{
      height:.55,diameter:.20,tessellation:10
    },scene);
    grip.parent=root;grip.position.set(-.72,0,0);grip.material=gold;

    // ลูกศรที่พาดบนคันธนู (ตกแต่ง) ก่อนปล่อยลูกจริง
    // BUILD 178 — ลูกศรบนคันธนูสร้างเป็นชิ้นเดียว มีหัวลูกศรโผล่พ้นคันแน่นอน
    const heldArrow164=new BABYLON.TransformNode("GuardianHeldArrow164",scene);
    heldArrow164.parent=root;
    // แนวลูกศรพุ่งจากซ้ายไปขวาใน local X และยื่นพ้นคันธนูด้านหน้า
    heldArrow164.position.set(-.52,0,0);

    const readyArrow=BABYLON.MeshBuilder.CreateCylinder("GuardianReadyArrow164",{
      height:2.55,diameter:.045,tessellation:8
    },scene);
    readyArrow.parent=heldArrow164;
    readyArrow.rotation.z=-Math.PI/2;
    readyArrow.position.x=-.10;
    readyArrow.material=green;

    const readyHead=BABYLON.MeshBuilder.CreateCylinder("GuardianReadyHead164",{
      height:.42,diameterBottom:.28,diameterTop:.012,tessellation:8
    },scene);
    readyHead.parent=heldArrow164;
    readyHead.rotation.z=Math.PI/2;
    // ปลายหัวลูกศรอยู่เลยปลายก้านและเลยคันธนูอย่างชัดเจน
    readyHead.position.x=-1.58;
    readyHead.material=green;

    // หางลูกศรเรียบเล็ก ไม่เป็นก้อน
    const fletchMat=green;
    const fletchTop=BABYLON.MeshBuilder.CreateBox("GuardianFletchTop164",{width:.26,height:.10,depth:.18},scene);
    fletchTop.parent=heldArrow164;fletchTop.position.x=1.22;fletchTop.material=fletchMat;
    const fletchSide=BABYLON.MeshBuilder.CreateBox("GuardianFletchSide164",{width:.26,height:.18,depth:.10},scene);
    fletchSide.parent=heldArrow164;fletchSide.position.x=1.22;fletchSide.material=fletchMat;

    TG096.heldArrow164=heldArrow164;
    TG096.readyArrow161=readyArrow;
    TG096.readyHead161=readyHead;
    TG096.weaponName="ธนูจันท์พิทักษ์";
  }
  TG096.staffRoot=root;
  if(typeof tgAttack096!=="undefined")tgAttack096.style.display="block";
  tgStatus096("ได้รับ "+TG096.weaponName+" แล้ว • เข้าใกล้ผลไม้เดินได้และกดปุ่มโจมตี");
  toast("🏆 ได้รับ “"+TG096.weaponName+"”");
  spawnShadows096();
}

function grantStaff096(){ grantWeapon159("staff"); }

// ---------- ATTACK ----------
function animateAttack096(){
  if(TG096.attacking||!TG096.weapon)return;
  TG096.attacking=true;
  const arm=player.arms[1],base=TG096.rightArmBaseRot||{x:0,y:0,z:0};
  const ax=new BABYLON.Animation("WeaponSwingX159","rotation.x",60,BABYLON.Animation.ANIMATIONTYPE_FLOAT,BABYLON.Animation.ANIMATIONLOOPMODE_CONSTANT);
  const az=new BABYLON.Animation("WeaponSwingZ159","rotation.z",60,BABYLON.Animation.ANIMATIONTYPE_FLOAT,BABYLON.Animation.ANIMATIONLOOPMODE_CONSTANT);
  if(TG096.weaponType==="bow"){
    ax.setKeys([{frame:0,value:base.x},{frame:5,value:base.x-.62},{frame:12,value:base.x-.62},{frame:18,value:base.x-.18},{frame:24,value:base.x}]);
    az.setKeys([{frame:0,value:base.z},{frame:5,value:base.z+.28},{frame:12,value:base.z+.28},{frame:24,value:base.z}]);
  }else{
    ax.setKeys([{frame:0,value:base.x},{frame:6,value:base.x-1.05},{frame:11,value:base.x-.72},{frame:17,value:base.x+1.05},{frame:24,value:base.x}]);
    az.setKeys([{frame:0,value:base.z},{frame:5,value:base.z-.16},{frame:12,value:base.z+.38},{frame:24,value:base.z}]);
  }
  arm.animations=[ax,az];scene.beginAnimation(arm,0,24,false,1.75,()=>{arm.rotation.x=base.x;arm.rotation.y=base.y;arm.rotation.z=base.z;TG096.attacking=false;});
}

// ---------- WALKING RAMBUTAN — CHANTHABURI FRUIT MONSTER ----------
const shadowDefs096=[
 {id:"gate",x:-26,z:13,patrol:1.25,q:"ค่ายเนินวงสร้างขึ้นในสมัยรัชกาลใด?",a:["รัชกาลที่ 1","รัชกาลที่ 3","รัชกาลที่ 5"],c:1,navRadius:4.0},
 {id:"wall",x:25,z:13,patrol:1.25,q:"ค่ายเนินวงสร้างขึ้นเมื่อ พ.ศ. ใด?",a:["พ.ศ. 2310","พ.ศ. 2377","พ.ศ. 2436"],c:1,navRadius:4.0},
 {id:"moat",x:-24,z:-15,patrol:1.25,q:"เมืองเนินวงมีช่องประตูกี่ช่อง?",a:["4 ช่อง","6 ช่อง","8 ช่อง"],c:2,navRadius:4.0}
];

const shadowCloth096=new BABYLON.StandardMaterial("ShadowCloth096",scene);
shadowCloth096.diffuseColor=new BABYLON.Color3(.045,.018,.075);
shadowCloth096.specularColor=new BABYLON.Color3(.14,.04,.20);

const shadowArmor096=new BABYLON.StandardMaterial("ShadowArmor096",scene);
shadowArmor096.diffuseColor=new BABYLON.Color3(.11,.035,.17);
shadowArmor096.specularColor=new BABYLON.Color3(.30,.08,.42);

const shadowPurple096=new BABYLON.StandardMaterial("ShadowPurple096",scene);
shadowPurple096.diffuseColor=new BABYLON.Color3(.25,.035,.38);
shadowPurple096.emissiveColor=new BABYLON.Color3(.13,.01,.22);

const shadowEye096=new BABYLON.StandardMaterial("ShadowEye096",scene);
shadowEye096.diffuseColor=new BABYLON.Color3(1,.08,.62);
shadowEye096.emissiveColor=new BABYLON.Color3(1,.03,.50);

function shBox096(name,size,pos,mat,parent){
  const m=BABYLON.MeshBuilder.CreateBox(name,{
    width:size[0],height:size[1],depth:size[2]
  },scene);
  m.position.set(...pos);m.material=mat;m.parent=parent;
  m.metadata={tgShadowRoot096:parent};
  shadow.addShadowCaster(m);return m;
}

function shSphere096(name,diam,pos,mat,parent,scale=null){
  const m=BABYLON.MeshBuilder.CreateSphere(name,{diameter:diam,segments:14},scene);
  m.position.set(...pos);m.material=mat;m.parent=parent;
  if(scale)m.scaling.set(...scale);
  m.metadata={tgShadowRoot096:parent};
  shadow.addShadowCaster(m);return m;
}

function createShadow096(d,index){
const r=new BABYLON.TransformNode("rambutan_poster158_"+d.id,scene);r.position.set(d.x,0,d.z);r.metadata={tg096:true,def:d,hp:3,homeX:d.x,homeZ:d.z,phase:index*2.1,defeated:false,dying:false};
function MAT(n,c){let m=new BABYLON.StandardMaterial(n+"_"+d.id,scene);m.diffuseColor=new BABYLON.Color3(...c);m.specularColor=new BABYLON.Color3(.035,.035,.035);return m;}const skin=MAT("skin158",[.72,.035,.025]),accent=MAT("accent158",[.38,.70,.08]),black=MAT("black158",[.015,.012,.008]),white=MAT("eye158",[.98,.95,.84]);
function R(m){m.parent=r;m.metadata={tgShadowRoot096:r};shadow.addShadowCaster(m);return m;}function B(n,w,h,de,x,y,z,ma){let m=BABYLON.MeshBuilder.CreateBox(n+"_"+d.id,{width:w,height:h,depth:de},scene);m.position.set(x,y,z);m.material=ma;return R(m);}function S(n,di,x,y,z,ma,sx=1,sy=1,sz=1){let m=BABYLON.MeshBuilder.CreateSphere(n+"_"+d.id,{diameter:di,segments:16},scene);m.position.set(x,y,z);m.scaling.set(sx,sy,sz);m.material=ma;return R(m);}function C(n,h,db,dt,x,y,z,ma,rx=0,ry=0,rz=0){let m=BABYLON.MeshBuilder.CreateCylinder(n+"_"+d.id,{height:h,diameterBottom:db,diameterTop:dt,tessellation:10},scene);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.material=ma;return R(m);}
S("fruit",2.85,0,2.32,0,skin,.90,1.08,.86);
let k=0;[[1.15,.98,12],[1.55,1.22,14],[1.98,1.35,15],[2.42,1.38,16],[2.85,1.25,15],[3.22,.98,12],[3.48,.65,8]].forEach((q,row)=>{for(let i=0;i<q[2];i++){let a=i*6.283/q[2]+row*.18;let h=C("softHair"+k++,.78,.075,.018,Math.cos(a)*q[1],q[0],Math.sin(a)*q[1],accent,Math.sin(a)*1.02,0,-Math.cos(a)*1.02);}});C("stem",.48,.18,.10,0,3.95,0,accent);let lf=S("leaf",.82,.34,4.10,0,accent,1.65,.16,.48);lf.rotation.z=-.48;
S("eyeL",.25,-.31,2.53,1.48,white,1,.95,.30);S("eyeR",.25,.31,2.53,1.48,white,1,.95,.30);S("pupilL",.105,-.31,2.52,1.57,black);S("pupilR",.105,.31,2.52,1.57,black);B("smile",.34,.07,.055,0,2.27,1.52,black);
const armL=B("armL",.18,.62,.20,-1.42,1.98,0,skin),armR=B("armR",.18,.62,.20,1.42,1.98,0,skin),legL=B("legL",.24,.48,.27,-.35,.46,0,black),legR=B("legR",.24,.48,.27,.35,.46,0,black);B("footL",.40,.18,.46,-.35,.14,.14,black);B("footR",.40,.18,.46,.35,.14,.14,black);r.scaling.set(.92,.92,.92);r.metadata.legs=[legL,legR];r.metadata.arms=[armL,armR];TG096.shadows.push(r);
}
function spawnShadows096(){
  if(TG096.shadows.length)return;
  shadowDefs096.forEach(createShadow096);
}

// Build 112 — Durian Demon AI: patrol normally, chase student when nearby
scene.onBeforeRenderObservable.add(()=>{
  const t=performance.now()/1000;
  const pp=player.root.getAbsolutePosition();

  TG096.shadows.forEach((r,i)=>{
    if(!r||r.isDisposed()||r.metadata.defeated||r.metadata.dying)return;

    const d=r.metadata.def;
    const rp=r.getAbsolutePosition();
    const dx=pp.x-rp.x, dz=pp.z-rp.z;
    const dist=Math.hypot(dx,dz);

    // Detect student within 11 units. Stop just close enough to collide/attack.
    if(dist<11 && dist>1.45){
      const speed=scene.getEngine().getDeltaTime()/1000*1.65;
      const nx156=r.position.x+(dx/dist)*speed;
      const nz156=r.position.z+(dz/dist)*speed;
      const safeRadius156=d.navRadius||4.0;

      // Build 178: ผลไม้แต่ละตัวมีลานกลางแจ้งของตัวเอง
      // ไม่อนุญาตให้วิ่งออกจากลานไปทะลุอาคาร/กำแพง/สิ่งก่อสร้าง
      if(Math.hypot(nx156-r.metadata.homeX,nz156-r.metadata.homeZ)<=safeRadius156){
        r.position.x=nx156;
        r.position.z=nz156;
      }else{
        const hx=r.metadata.homeX-r.position.x;
        const hz=r.metadata.homeZ-r.position.z;
        const hl=Math.hypot(hx,hz)||1;
        r.position.x+=(hx/hl)*speed*.70;
        r.position.z+=(hz/hl)*speed*.70;
      }
      r.rotation.y=Math.atan2(dx,dz);
      r.metadata.chasing107=true;
    }else if(dist>=11){
      // Original patrol when player is far away.
      r.position.x=r.metadata.homeX+Math.sin(t*.72+r.metadata.phase)*d.patrol;
      r.position.z=r.metadata.homeZ+Math.cos(t*.58+r.metadata.phase)*d.patrol*.55;
      r.rotation.y=Math.atan2(
        Math.cos(t*.72+r.metadata.phase),
        -Math.sin(t*.58+r.metadata.phase)*.55
      );
      r.metadata.chasing107=false;
    }

    const walk=Math.sin(t*5.0+r.metadata.phase)*.30;
    r.metadata.legs[0].rotation.x=walk;
    r.metadata.legs[1].rotation.x=-walk;
    r.metadata.arms[0].rotation.x=-walk*.52;
    r.metadata.arms[1].rotation.x=walk*.52;
    r.position.y=.04+Math.abs(Math.sin(t*4.2+r.metadata.phase))*.045;

    r.getChildMeshes().forEach(m=>{
      if(m.material && m.material.name && m.material.name.includes("RambutanEye")){
        m.material.emissiveColor=dist<11
          ?new BABYLON.Color3(1,.05,.01)
          :new BABYLON.Color3(.72,.035,.005);
      }
    });
  });
});

// ---------- DEATH: preserve the successful Build087 behavior ----------
function deathShadow096(r,done){
  if(!r||r.metadata.dying)return;
  r.metadata.dying=true;

  r.metadata.legs?.forEach(x=>x.rotation.x=0);

  const fall=new BABYLON.Animation(
    "ShadowFall096","rotation.z",60,
    BABYLON.Animation.ANIMATIONTYPE_FLOAT,
    BABYLON.Animation.ANIMATIONLOOPMODE_CONSTANT
  );
  fall.setKeys([
    {frame:0,value:r.rotation.z},
    {frame:10,value:.35},
    {frame:24,value:1.42}
  ]);

  const drop=new BABYLON.Animation(
    "ShadowDrop096","position.y",60,
    BABYLON.Animation.ANIMATIONTYPE_FLOAT,
    BABYLON.Animation.ANIMATIONLOOPMODE_CONSTANT
  );
  drop.setKeys([
    {frame:0,value:r.position.y},
    {frame:24,value:.22}
  ]);

  r.animations=[fall,drop];

  scene.beginAnimation(r,0,24,false,1.0,()=>{
    const meshes=r.getChildMeshes();
    let blink=0;
    const timer=setInterval(()=>{
      blink++;
      const visible=(blink%2===0);
      meshes.forEach(m=>m.visibility=visible?1:.18);

      if(blink>=10){
        clearInterval(timer);

        let alpha=1;
        const fade=setInterval(()=>{
          alpha-=.08;
          meshes.forEach(m=>m.visibility=Math.max(0,alpha));

          if(alpha<=0){
            clearInterval(fade);
            meshes.forEach(m=>m.dispose());
            r.metadata.defeated=true;
            r.dispose();
            if(done)done();
          }
        },55);
      }
    },120);
  });
}

function askShadow096(r){
  const d=r.metadata.def;
  document.getElementById("tg096QT").innerHTML="<b>"+d.q+"</b>";
  const wrap=document.getElementById("tg096Answers");
  wrap.innerHTML="";

  d.a.forEach((txt,i)=>{
    const b=document.createElement("button");
    b.textContent=txt;
    b.onclick=()=>{
      tgQ096.style.display="none";

      if(i===d.c){
        tgStatus096("ตอบถูก! เงาะเดินได้กำลังหมดพลัง...");
        deathShadow096(r,()=>{
          TG096.kills++;
          tgStatus096("ปราบเงาะเดินได้แล้ว "+TG096.kills+"/3 จุด");
          toast("✨ ปราบเงาะเดินได้สำเร็จ! ปลดล็อกหลักฐานภาพจริง");

          if(TG096.kills===3){
            tgStatus096("ภารกิจสำเร็จ! หลักฐานทั้ง 3 จุดได้รับการฟื้นฟู • ไปทำแบบทดสอบ");
            toast("🏆 ภารกิจพิทักษ์กาลเวลาสำเร็จ");
          }
        });
      }else{
        r.metadata.hp=2;
        toast("❌ ยังไม่ถูก เงาะเดินได้ฟื้นพลังบางส่วน");
        tgStatus096("ตอบไม่ถูก • กลับไปทบทวนความรู้แล้วลองอีกครั้ง");
      }
    };
    wrap.appendChild(b);
  });

  tgQ096.style.display="flex";
}


function nearestShadow096(maxDist=999){
  const pp=player.root.getAbsolutePosition();
  let best=null,bestD=maxDist;
  TG096.shadows.forEach(r=>{
    if(!r||r.isDisposed()||r.metadata.defeated||r.metadata.dying)return;
    const d=BABYLON.Vector3.Distance(pp,r.getAbsolutePosition());
    if(d<bestD){best=r;bestD=d;}
  });
  return {root:best,dist:bestD};
}

// ปุ่มโจมตีเป็น melee เท่านั้น:
// กดได้ทุกเมื่อเพื่อให้ตัวละครยก/เหวี่ยงคทา แต่จะโดนศัตรูเมื่อเดินเข้าใกล้
// BUILD 178 — กระสุนพลังงานของธนู
function fireBowProjectile161(target){
  if(!target||target.isDisposed())return;

  const start=player.root.getAbsolutePosition().clone();
  start.y+=2.25;

  const end=target.getAbsolutePosition().clone();
  end.y+=2.15;

  const arrowRoot=new BABYLON.TransformNode("BowProjectile160",scene);
  arrowRoot.position.copyFrom(start);

  const shaftMat=new BABYLON.StandardMaterial("BowProjectileMat160",scene);
  shaftMat.diffuseColor=new BABYLON.Color3(.18,1,.35);
  shaftMat.emissiveColor=new BABYLON.Color3(.10,.70,.22);

  const shaft=BABYLON.MeshBuilder.CreateCylinder("BowProjectileShaft161",{
    height:1.20,diameter:.07,tessellation:8
  },scene);
  shaft.parent=arrowRoot;shaft.material=shaftMat;
  // กระบอก Babylon วางตามแกน Y จึงหมุนให้ลูกศรทอดตามแกน Z
  shaft.rotation.x=Math.PI/2;

  const head=BABYLON.MeshBuilder.CreateCylinder("BowProjectileHead161",{
    height:.30,diameterBottom:.22,diameterTop:.015,tessellation:6
  },scene);
  head.parent=arrowRoot;
  head.position.z=.72;
  head.rotation.x=-Math.PI/2;
  head.material=shaftMat;

  const tailMat=new BABYLON.StandardMaterial("BowProjectileTail161",scene);
  tailMat.diffuseColor=new BABYLON.Color3(.55,1,.65);
  tailMat.emissiveColor=new BABYLON.Color3(.15,.55,.22);

  const fletch1=BABYLON.MeshBuilder.CreateBox("BowFletchA161",{width:.22,height:.05,depth:.30},scene);
  fletch1.parent=arrowRoot;fletch1.position.z=-.62;fletch1.material=tailMat;
  const fletch2=BABYLON.MeshBuilder.CreateBox("BowFletchB161",{width:.05,height:.22,depth:.30},scene);
  fletch2.parent=arrowRoot;fletch2.position.z=-.62;fletch2.material=tailMat;

  // เส้นแสงตามหลังลูกศร
  const trail=BABYLON.MeshBuilder.CreateLines("BowTrail161",{
    points:[new BABYLON.Vector3(0,0,-1.35),new BABYLON.Vector3(0,0,-.35)]
  },scene);
  trail.parent=arrowRoot;trail.color=new BABYLON.Color3(.18,1,.35);

  // ให้หัวลูกศรหันไปหาเป้าหมายจริง
  const initialDir=end.subtract(start);
  if(initialDir.lengthSquared()>.0001){
    arrowRoot.setDirection(initialDir.normalize(),0,0,1);
  }

  const frames=18;
  let frame=0;
  const timer=setInterval(()=>{
    frame++;
    if(!target||target.isDisposed()||target.metadata?.dying){
      clearInterval(timer);arrowRoot.dispose();return;
    }
    const liveEnd=target.getAbsolutePosition().clone();liveEnd.y+=2.15;
    const p=BABYLON.Vector3.Lerp(start,liveEnd,Math.min(1,frame/frames));
    arrowRoot.position.copyFrom(p);
    const liveDir=liveEnd.subtract(p);
    if(liveDir.lengthSquared()>.0001){
      arrowRoot.setDirection(liveDir.normalize(),0,0,1);
    }

    if(frame>=frames){
      clearInterval(timer);
      arrowRoot.dispose();

      if(!target||target.isDisposed()||target.metadata.dying)return;
      target.metadata.hp--;
      tgStatus096("🏹 ยิงโดน! พลังผลไม้เดินได้ "+Math.max(0,target.metadata.hp)+"/3");

      const old=target.scaling.clone();
      target.scaling.set(old.x*1.07,old.y*.94,old.z*1.07);
      setTimeout(()=>{if(target&&!target.isDisposed()&&!target.metadata.dying)target.scaling.copyFrom(old);},120);

      if(target.metadata.hp<=0)askShadow096(target);
    }
  },22);
}

// โจมตีตามชนิดอาวุธ:
// ดาบ/คทา = ระยะใกล้เดิม, ธนู = ระยะไกลพร้อมกระสุนวิ่ง
function meleeAttack096(){
  if(!TG096.weapon||TG096.attacking||tgQ096.style.display==="flex")return;

  animateAttack096();

  if(TG096.weaponType==="bow"){
    const hit=nearestShadow096(15.0);
    if(!hit.root || hit.dist>15.0){
      tgStatus096("🏹 เป้าหมายอยู่นอกระยะธนู • เข้าใกล้อีกเล็กน้อยแล้วลองยิงใหม่");
      return;
    }

    // ซ่อนลูกศรที่พาดบนคันชั่วคราวให้เหมือนปล่อยออกไป
    if(TG096.heldArrow164)TG096.heldArrow164.setEnabled(false);
    fireBowProjectile161(hit.root);
    setTimeout(()=>{
      if(TG096.heldArrow164)TG096.heldArrow164.setEnabled(true);
    },480);
    return;
  }

  const range160=TG096.weaponType==="staff"?5.8:4.8;
  const hit=nearestShadow096(range160);
  if(!hit.root || hit.dist>range160){
    tgStatus096(TG096.weaponType==="staff"
      ?"🔮 คทาอยู่นอกระยะ • เดินเข้าใกล้ผลไม้ก่อน"
      :"⚔️ ดาบอยู่นอกระยะ • ต้องเข้าใกล้ผลไม้ก่อน");
    return;
  }

  const r=hit.root;
  setTimeout(()=>{
    if(!r||r.isDisposed()||r.metadata.dying)return;
    r.metadata.hp--;
    tgStatus096("โจมตีโดน! พลังผลไม้เดินได้ "+Math.max(0,r.metadata.hp)+"/3");
    const old=r.scaling.clone();
    r.scaling.set(old.x*1.05,old.y*.96,old.z*1.05);
    setTimeout(()=>{if(r&&!r.isDisposed()&&!r.metadata.dying)r.scaling.copyFrom(old);},110);
    if(r.metadata.hp<=0)askShadow096(r);
  },155);
}

tgAttack096.onpointerdown=(e)=>{
  e.preventDefault();
  e.stopPropagation();
  meleeAttack096();
};

// การโจมตีใช้ปุ่มโจมตีเท่านั้น เพื่อให้เหมาะกับมือถือ
// ผู้เล่นยังหมุนกล้อง/เดินได้ตามระบบเดิม

// Build 149 — ปลดล็อกคทาเมื่ออ่านสมุดความรู้ค่ายเนินวงครบ
const rambutanUnlock147=setInterval(()=>{
  try{
    if(bookReadState && bookReadState.completed){
      showClaimStaff096();
      clearInterval(rambutanUnlock147);
    }
  }catch(e){}
},700);

/* =========================================================
   BUILD 110 — PLAYER HP / DAMAGE INSIDE GAME SCOPE
   ========================================================= */
const PLAYER_HP_MAX110=100;
let playerHP110=PLAYER_HP_MAX110;
let playerLastHit110=-99999;
let playerDead110=false;
let playerDeathTime110=0;
let playerLastDanger110=performance.now();
let playerLastRegen110=performance.now();
const PLAYER_REGEN_DELAY111=6500;   // 6.5 sec safe before healing
const PLAYER_REGEN_TICK111=2500;    // heal every 2.5 sec
const PLAYER_REGEN_AMOUNT111=5;     // +5 HP each tick


const hpWrap110=document.createElement("div");
hpWrap110.id="playerHp110";
hpWrap110.innerHTML='<div class="hp110-title">❤️ พลังชีวิต <b id="hpText110">100 / 100</b></div><div class="hp110-track"><div id="hpFill110"></div></div>';
document.body.appendChild(hpWrap110);
const hpFill110=document.getElementById("hpFill110");
const hpText110=document.getElementById("hpText110");

const gameOver110=document.createElement("div");
gameOver110.id="gameOver110";
gameOver110.innerHTML='<div class="gameOverCard110"><div class="skull110">💀</div><h2>ภารกิจล้มเหลว</h2><p>พลังชีวิตหมด<br>ลองวางแผนการต่อสู้อีกครั้ง</p><button id="restartStage110">🔄 เริ่มด่านใหม่</button></div>';
document.body.appendChild(gameOver110);
document.getElementById("restartStage110").onclick=()=>location.reload();

function updateHP110(){
  hpText110.textContent=playerHP110+" / "+PLAYER_HP_MAX110;
  hpFill110.style.width=playerHP110+"%";
  hpFill110.classList.toggle("danger110",playerHP110<=40);
}

function blinkStudent110(){
  const meshes=player.root.getChildMeshes(false);
  const originals=meshes.map(m=>({m,vis:m.visibility}));
  let count=0;

  const timer=setInterval(()=>{
    const dim=(count%2===0);
    originals.forEach(o=>{
      if(o.m&&!o.m.isDisposed())o.m.visibility=dim?.12:o.vis;
    });
    count++;

    if(count>=8){
      clearInterval(timer);
      originals.forEach(o=>{
        if(o.m&&!o.m.isDisposed())o.m.visibility=o.vis;
      });
    }
  },95);
}

function damageFeedback110(){
  blinkStudent110();

  const flash=document.createElement("div");
  flash.className="damageFlash110";
  document.body.appendChild(flash);
  setTimeout(()=>flash.remove(),280);

  const num=document.createElement("div");
  num.className="damageNumber110";
  num.textContent="-20 HP";
  document.body.appendChild(num);
  setTimeout(()=>num.remove(),850);
}


function healPlayer111(amount,label){
  if(playerDead110 || playerHP110>=PLAYER_HP_MAX110)return;
  const before=playerHP110;
  playerHP110=Math.min(PLAYER_HP_MAX110,playerHP110+amount);
  const gained=playerHP110-before;
  if(gained<=0)return;
  updateHP110();

  const msg=document.createElement("div");
  msg.className="healNumber111";
  msg.textContent="+"+gained+" HP"+(label?" • "+label:"");
  document.body.appendChild(msg);
  setTimeout(()=>msg.remove(),950);
}

function killPlayer110(now){
  playerDead110=true;
  playerDeathTime110=now;

  try{
    player.root.rotationQuaternion=null;
    player.root.rotation.z=-Math.PI/2;
  }catch(e){}

  try{
    Object.keys(keys).forEach(k=>keys[k]=false);
    mobileMoveX=0;
    mobileMoveY=0;
  }catch(e){}
}

function hitPlayer110(enemy,now){
  if(playerDead110)return;
  if(now-playerLastHit110<2500)return;

  playerLastHit110=now;
  playerLastDanger110=now;
  playerLastRegen110=now;
  playerHP110=Math.max(0,playerHP110-20);

  updateHP110();
  damageFeedback110();

  // Knockback
  const pp=player.root.getAbsolutePosition();
  const ep=enemy.getAbsolutePosition();
  const dx=pp.x-ep.x;
  const dz=pp.z-ep.z;
  const len=Math.hypot(dx,dz)||1;

  player.root.position.x+=(dx/len)*.65;
  player.root.position.z+=(dz/len)*.65;

  if(playerHP110<=0){
    killPlayer110(now);
  }
}

// Build 112 — damage pauses during questions/dialogs; slow regeneration when safe.
scene.onBeforeRenderObservable.add(()=>{
  const now=performance.now();

  if(playerDead110){
    const elapsed=now-playerDeathTime110;
    if(elapsed>300){
      const visible=(Math.floor((elapsed-300)/150)%2)===0;
      player.root.getChildMeshes(false).forEach(m=>{
        if(!m.isDisposed())m.visibility=visible?1:.08;
      });
    }
    if(elapsed>1700){
      player.root.setEnabled(false);
      gameOver110.classList.add("show110");
    }
    return;
  }

  // Pause ALL combat damage while the historical question is open.
  const questionOpen111=(tgQ096 && tgQ096.style.display==="flex");
  if(questionOpen111){
    playerLastDanger110=now;
    playerLastRegen110=now;
    return;
  }

  if(!TG096.weapon || !TG096.shadows.length)return;

  const pp=player.root.getAbsolutePosition();
  let nearest111=999;

  TG096.shadows.forEach(enemy=>{
    if(!enemy || enemy.isDisposed() || !enemy.metadata)return;
    if(enemy.metadata.defeated || enemy.metadata.dying)return;

    const ep=enemy.getAbsolutePosition();
    const dx=pp.x-ep.x;
    const dz=pp.z-ep.z;
    const dist=Math.hypot(dx,dz);
    nearest111=Math.min(nearest111,dist);

    if(dist<=3.8){
      playerLastDanger110=now;
      hitPlayer110(enemy,now);
    }
  });

  // Safe-zone regeneration:
  // must be at least 7 units from every active monster and safe for 6.5 sec.
  if(nearest111<7){
    playerLastDanger110=now;
    playerLastRegen110=now;
  }else if(playerHP110<PLAYER_HP_MAX110 &&
           now-playerLastDanger110>=PLAYER_REGEN_DELAY111 &&
           now-playerLastRegen110>=PLAYER_REGEN_TICK111){
    playerLastRegen110=now;
    healPlayer111(PLAYER_REGEN_AMOUNT111,"ฟื้นฟู");
  }
});

// Build 112 — จุดฟื้นฟูแบบ Pickup: เดินผ่านแล้วเก็บทันที + สุ่มเกิดใหม่
const healStation112=new BABYLON.TransformNode("HealStation112",scene);

const HEAL_PICKUP_AMOUNT112=30;
const HEAL_RESPAWN_MS112=30000;
const HEAL_RADIUS112=2.15;

const healSpawnPoints112=[
  {x:6,   z:-4},
  {x:-13, z:8},
  {x:15,  z:10},
  {x:-7,  z:-15},
  {x:17,  z:-13},
  {x:-19, z:-4}
];

let healReady112=true;
let lastHealSpawnIndex112=-1;
let healRespawnTimer112=null;

const healBaseMat112=new BABYLON.StandardMaterial("HealBaseMat112",scene);
healBaseMat112.diffuseColor=new BABYLON.Color3(.08,.44,.24);
healBaseMat112.emissiveColor=new BABYLON.Color3(.02,.12,.05);

const healGlowMat112=new BABYLON.StandardMaterial("HealGlowMat112",scene);
healGlowMat112.diffuseColor=new BABYLON.Color3(.34,1,.55);
healGlowMat112.emissiveColor=new BABYLON.Color3(.10,.72,.24);

const healWhiteMat112=new BABYLON.StandardMaterial("HealWhiteMat112",scene);
healWhiteMat112.diffuseColor=new BABYLON.Color3(.92,1,.95);
healWhiteMat112.emissiveColor=new BABYLON.Color3(.10,.24,.13);

const healBase112=BABYLON.MeshBuilder.CreateCylinder("HealBase112",{diameter:1.55,height:.24,tessellation:12},scene);
healBase112.parent=healStation112;
healBase112.position.y=.12;
healBase112.material=healBaseMat112;

const healBox112=BABYLON.MeshBuilder.CreateBox("HealBox112",{width:.92,height:.92,depth:.92},scene);
healBox112.parent=healStation112;
healBox112.position.y=1.15;
healBox112.material=healGlowMat112;

const healPlusH112=BABYLON.MeshBuilder.CreateBox("HealPlusH112",{width:.62,height:.18,depth:.08},scene);
healPlusH112.parent=healStation112;
healPlusH112.position.set(0,1.15,-.50);
healPlusH112.material=healWhiteMat112;

const healPlusV112=BABYLON.MeshBuilder.CreateBox("HealPlusV112",{width:.18,height:.62,depth:.08},scene);
healPlusV112.parent=healStation112;
healPlusV112.position.set(0,1.15,-.50);
healPlusV112.material=healWhiteMat112;

const healRing112=BABYLON.MeshBuilder.CreateTorus("HealRing112",{diameter:1.45,thickness:.07,tessellation:24},scene);
healRing112.parent=healStation112;
healRing112.position.y=.36;
healRing112.rotation.x=Math.PI/2;
healRing112.material=healGlowMat112;

function chooseHealSpawn112(){
  let idx=0;
  if(healSpawnPoints112.length>1){
    do{
      idx=Math.floor(Math.random()*healSpawnPoints112.length);
    }while(idx===lastHealSpawnIndex112);
  }
  lastHealSpawnIndex112=idx;
  const p=healSpawnPoints112[idx];
  healStation112.position.set(p.x,0,p.z);
}

function spawnHealPickup112(){
  chooseHealSpawn112();
  healReady112=true;
  healStation112.setEnabled(true);
}

function collectHealPickup112(){
  if(!healReady112 || playerHP110>=PLAYER_HP_MAX110)return;

  healReady112=false;
  healStation112.setEnabled(false);

  healPlayer111(HEAL_PICKUP_AMOUNT112,"เก็บพลังชีวิต");
  tgStatus096("💚 เก็บพลังชีวิต +30 HP • จะเกิดใหม่ในอีก 30 วินาที");

  if(healRespawnTimer112)clearTimeout(healRespawnTimer112);
  healRespawnTimer112=setTimeout(()=>{
    spawnHealPickup112();
    tgStatus096("💚 จุดฟื้นฟูพลังชีวิตเกิดใหม่แล้ว");
  },HEAL_RESPAWN_MS112);
}

spawnHealPickup112();

scene.onBeforeRenderObservable.add(()=>{
  if(playerDead110 || !healReady112)return;

  const tt=performance.now()/1000;
  healBox112.rotation.y+=.025;
  healBox112.position.y=1.15+Math.sin(tt*2.6)*.11;
  healRing112.rotation.z+=.012;

  const pp=player.root.getAbsolutePosition();
  const hp=healStation112.getAbsolutePosition();
  const dx=pp.x-hp.x;
  const dz=pp.z-hp.z;

  if(dx*dx+dz*dz<=HEAL_RADIUS112*HEAL_RADIUS112){
    collectHealPickup112();
  }
});


// BUILD 178 — PHONE FULLSCREEN + LANDSCAPE LAUNCHER
const mobileLaunchGate175=document.getElementById("mobileLaunchGate");
const mobileLaunchButton175=document.getElementById("mobileLaunchButton");
function isPhoneDevice175(){
  const ua=navigator.userAgent||"";
  const uaPhone=/iPhone|iPod|Android.*Mobile|Windows Phone|IEMobile|Opera Mini/i.test(ua);
  const sw=Math.min(screen.width||innerWidth||9999,screen.height||innerHeight||9999);
  const coarse=(window.matchMedia&&window.matchMedia("(pointer:coarse)").matches)||navigator.maxTouchPoints>0;
  return uaPhone||(coarse&&sw<=600);
}
function refreshPhoneViewport175(){document.documentElement.style.setProperty("--app-height",window.innerHeight+"px");try{engine.resize()}catch(_){}}
async function requestPhoneFullscreen175(){
  const target=document.documentElement;
  try{if(!document.fullscreenElement&&!document.webkitFullscreenElement){if(target.requestFullscreen)await target.requestFullscreen({navigationUI:"hide"});else if(target.webkitRequestFullscreen)await target.webkitRequestFullscreen();}}catch(_){}
  try{if(screen.orientation&&screen.orientation.lock)await screen.orientation.lock("landscape");}catch(_){}
}
let mobileLaunchStarted175=false;
async function startPhoneLandscape175(){
  if(mobileLaunchStarted175)return;mobileLaunchStarted175=true;document.body.classList.add("mobile-launching");
  if(mobileLaunchButton175){mobileLaunchButton175.disabled=true;mobileLaunchButton175.textContent="กำลังเข้าโหมดเกม...";}
  await requestPhoneFullscreen175();
  setTimeout(()=>{mobileLaunchGate175?.classList.add("hidden");document.body.classList.remove("mobile-launching");document.body.classList.add("mobile-landscape-ready");refreshPhoneViewport175();try{engine.resize()}catch(_){}},250);
  setTimeout(refreshPhoneViewport175,650);setTimeout(refreshPhoneViewport175,1200);
}
if(mobileLaunchButton175){mobileLaunchButton175.addEventListener("click",startPhoneLandscape175);mobileLaunchButton175.addEventListener("touchend",e=>{e.preventDefault();startPhoneLandscape175();},{passive:false});}
function updatePhoneLauncherVisibility175(){if(!mobileLaunchGate175)return;if(isPhoneDevice175()&&!document.body.classList.contains("mobile-landscape-ready"))mobileLaunchGate175.classList.remove("hidden");else mobileLaunchGate175.classList.add("hidden");}
updatePhoneLauncherVisibility175();setTimeout(updatePhoneLauncherVisibility175,80);setTimeout(updatePhoneLauncherVisibility175,400);
window.addEventListener("resize",refreshPhoneViewport175,{passive:true});
window.addEventListener("orientationchange",()=>{setTimeout(refreshPhoneViewport175,150);setTimeout(refreshPhoneViewport175,500);},{passive:true});
document.addEventListener("fullscreenchange",()=>setTimeout(refreshPhoneViewport175,100));
document.addEventListener("webkitfullscreenchange",()=>setTimeout(refreshPhoneViewport175,100));


updateHP110();




engine.runRenderLoop(()=>{update();scene.render()});
window.addEventListener("resize",()=>engine.resize());
document.addEventListener("touchmove",e=>{
  if(playing)e.preventDefault();
},{passive:false});
})();

// BUILD 178 — independent touch/pointer camera drag.
// Allows camera rotation while movement controls are being held simultaneously.






// =========================================================
// BUILD 178 — RELIABLE MULTITOUCH CAMERA
// Left thumb can walk while another finger rotates camera
// anywhere on free game space, including the RIGHT side.
// =========================================================
(function setupReliableCamera174(){
  if(!isTouchDevice) return;

  const gameCanvas174 = document.getElementById("gameCanvas");
  if(!gameCanvas174) return;

  let cameraPointer174 = null;
  let lastX174 = 0;
  let lastY174 = 0;

  function isBlockedUI174(target){
    if(!target || !target.closest) return false;
    return !!target.closest(
      ".joystick-zone,.mobile-actions," +
      "#menuButton,#tg096HUD,#tg096Q,#weaponChoice159," +
      ".mission-card,.player-card,.score-card," +
      ".evidence-card,.knowledge-card,.exam-status-card," +
      ".modal,button,input,textarea,select,a"
    );
  }

  // Capture phase is intentional: it still sees the second finger
  // while the first finger is captured by the joystick.
  window.addEventListener("pointerdown", function(e){
    if(e.pointerType!=="touch" && e.pointerType!=="pen") return;
    if(cameraPointer174!==null) return;
    if(isBlockedUI174(e.target)) return;

    cameraPointer174 = e.pointerId;
    lastX174 = e.clientX;
    lastY174 = e.clientY;
  }, true);

  window.addEventListener("pointermove", function(e){
    if(e.pointerId!==cameraPointer174) return;

    const dx = e.clientX-lastX174;
    const dy = e.clientY-lastY174;
    lastX174 = e.clientX;
    lastY174 = e.clientY;

    camera.alpha -= dx * 0.0070;
    camera.beta = Math.max(
      camera.lowerBetaLimit,
      Math.min(camera.upperBetaLimit, camera.beta + dy * 0.0050)
    );

    if(e.cancelable) e.preventDefault();
  }, {capture:true, passive:false});

  function endCamera174(e){
    if(e.pointerId===cameraPointer174){
      cameraPointer174=null;
    }
  }
  window.addEventListener("pointerup",endCamera174,true);
  window.addEventListener("pointercancel",endCamera174,true);

  // iPad Safari: prevent browser pan/zoom stealing the second finger
  gameCanvas174.addEventListener("touchmove",function(e){
    if(e.touches.length>=1 && e.cancelable) e.preventDefault();
  },{passive:false});

// =========================================================
// BUILD 181 — Modal visibility controller
// Makes E / fruit mission / attack disappear while reading or taking exam.
// =========================================================
(function syncStudyModalUI181(){
  const book=document.getElementById("bookModal");
  const quiz=document.getElementById("quizModal");

  function sync181(){
    const bookOpen=!!book && !book.classList.contains("hidden");
    const examOpen=!!quiz && !quiz.classList.contains("hidden");
    document.body.classList.toggle("book-modal-open181",bookOpen);
    document.body.classList.toggle("exam-modal-open181",examOpen);
  }

  [book,quiz].forEach(el=>{
    if(!el)return;
    new MutationObserver(sync181).observe(el,{attributes:true,attributeFilter:["class"]});
  });

  sync181();
})();

})();
