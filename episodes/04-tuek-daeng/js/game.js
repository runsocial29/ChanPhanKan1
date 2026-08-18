(() => {
"use strict";

if(typeof BABYLON === "undefined"){
  document.body.innerHTML = '<div style="padding:30px;color:white;font-family:sans-serif">ไม่สามารถโหลด Babylon.js ได้ กรุณาตรวจสอบอินเทอร์เน็ตแล้วเปิดใหม่</div>';
  return;
}

const SAVE_KEY = "chanPhanKanBuild003";
const EPISODE_KEY = "chanPhanKanEpisode4V1";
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
  stoneDark:mat("stoneDark","#403934"), questBlue:mat("questBlue","#38a9ff",.35), markerYellow:mat("markerYellow","#ffd332",.2), buildingRed:mat("buildingRed","#8f3029"), roofTile:mat("roofTile","#a94b2f"), shutter:mat("shutter","#54261f"), concrete:mat("concrete","#a99f8d"), pot:mat("pot","#7a4227"), lamp:mat("lamp","#252c2c")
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

const ground = BABYLON.MeshBuilder.CreateGround("ground",{width:120,height:125},scene);
ground.material=M.grass; ground.receiveShadows=true;

function box(name,size,pos,material){
  const mesh=BABYLON.MeshBuilder.CreateBox(name,{width:size[0],height:size[1],depth:size[2]},scene);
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
  box("trunk",[1.1*s,6*s,1.1*s],[x,3*s,z],M.bark);
  const crowns=[];
  [[0,8,0,5.4],[1.7,7.3,.2,4],[-1.6,7.2,.4,4.2],[.2,9.2,-.4,3.7]].forEach((c,i)=>{
    const m=BABYLON.MeshBuilder.CreateSphere("crown"+x+"-"+z+"-"+i,{diameter:c[3]*s,segments:6},scene);
    m.position.set(x+c[0]*s,c[1]*s,z+c[2]*s);m.scaling.y=.78;m.material=i%2?M.leafDark:M.leaf;
    shadow.addShadowCaster(m);crowns.push(m);
  });
  return {crowns};
}
const animatedTrees=[];
[[-29,-29,1.35],[28,-31,1.3],[-31,5,1.1],[31,8,1.15],[-27,32,1.2],[27,33,1.15]].forEach(v=>animatedTrees.push(createTree(...v)));

// ลานคอนกรีตและถนนแคบรอบตึกตามภาพจริง
box("frontApron",[72,.16,20],[0,.08,25],M.concrete);
box("leftRoad",[13,.14,100],[-39,.07,0],M.road);
box("rightRoad",[13,.14,100],[39,.07,0],M.road);
box("rearApron",[72,.14,12],[0,.07,-38],M.concrete);

function createTuekDaeng(){
  // Build 052 — Rebuild ทั้งอาคารตึกแดงจากภาพจริง
  // แนวคิด: ตัวอาคารยาวตามแกน X / หน้าจั่วอยู่ปลายอาคาร / ระเบียงรอบ / หลังคาสองระดับ

  const redWall=new BABYLON.StandardMaterial("td052_redWall",scene);
  redWall.diffuseColor=new BABYLON.Color3(.48,.14,.11);
  redWall.roughness=1;

  const redTrim=new BABYLON.StandardMaterial("td052_redTrim",scene);
  redTrim.diffuseColor=new BABYLON.Color3(.36,.09,.07);

  const roofMat=new BABYLON.StandardMaterial("td052_roof",scene);
  roofMat.diffuseColor=new BABYLON.Color3(.62,.28,.17);
  roofMat.roughness=1;

  const woodDark=new BABYLON.StandardMaterial("td052_wood",scene);
  woodDark.diffuseColor=new BABYLON.Color3(.25,.10,.08);

  const floorMat=new BABYLON.StandardMaterial("td052_floor",scene);
  floorMat.diffuseColor=new BABYLON.Color3(.47,.32,.23);

  const concreteMat=new BABYLON.StandardMaterial("td052_concrete",scene);
  concreteMat.diffuseColor=new BABYLON.Color3(.55,.53,.49);

  // ฐานอาคาร
  box("td052_base",[60,.65,31],[0,.325,-7],concreteMat);
  box("td052_floor",[61,.28,32],[0,.82,-7],floorMat);

  // ตัวอาคารด้านใน
  box("td052_body",[50,8.4,21],[0,5.05,-7],redWall);

  // เสาระเบียงรอบอาคาร — หนาและถี่เหมือนภาพจริง
  const frontZ=9.9, backZ=-23.9;
  for(let x=-27;x<=27;x+=6){
    box("td052_colF"+x,[.78,8.2,.78],[x,5.0,frontZ],redWall);
    box("td052_colB"+x,[.78,8.2,.78],[x,5.0,backZ],redWall);
  }
  for(let z=-18;z<=4;z+=5.5){
    box("td052_colL"+z,[.78,8.2,.78],[-29.7,5.0,z],redWall);
    box("td052_colR"+z,[.78,8.2,.78],[29.7,5.0,z],redWall);
  }

  // ประตูบานเกล็ดด้านยาว
  [-20,-10,0,10,20].forEach((x,i)=>{
    box("td052_doorF"+i,[3.35,5.7,.25],[x,4.05,3.65],woodDark);
    box("td052_doorB"+i,[3.35,5.7,.25],[x,4.05,-17.65],woodDark);
    for(let y=2.15;y<=6.0;y+=.48){
      box("td052_louverF"+i+"_"+y,[2.7,.08,.08],[x,y,3.80],redTrim);
      box("td052_louverB"+i+"_"+y,[2.7,.08,.08],[x,y,-17.80],redTrim);
    }
  });

  // ประตูด้านหน้าจั่วทั้งสองด้าน
  [-4.2,4.2].forEach((z,i)=>{
    box("td052_doorL"+i,[.25,5.7,3.3],[-25.10,4.05,-7+z],woodDark);
    box("td052_doorR"+i,[.25,5.7,3.3],[25.10,4.05,-7+z],woodDark);
  });

  // ราวระเบียงรูปกากบาท
  function railFront(x,z){
    box("td052_railTop"+x+"_"+z,[4.8,.22,.24],[x,3.05,z],woodDark);
    box("td052_railBot"+x+"_"+z,[4.8,.22,.24],[x,1.25,z],woodDark);
    const a=box("td052_ra"+x+"_"+z,[.20,4.8,.20],[x,2.15,z],woodDark); a.rotation.z=1.22;
    const b=box("td052_rb"+x+"_"+z,[.20,4.8,.20],[x,2.15,z],woodDark); b.rotation.z=-1.22;
  }
  [-23,-17,-11,-5,5,11,17,23].forEach(x=>{
    railFront(x,10.15);
    railFront(x,-24.15);
  });

  // หลังคากันสาดรอบระเบียง — แยกเป็น 4 ผืน ไม่ไขว้กัน
  function slab(name,w,h,d,x,y,z,rx=0,rz=0){
    const m=BABYLON.MeshBuilder.CreateBox(name,{width:w,height:h,depth:d},scene);
    m.position.set(x,y,z);
    m.rotation.x=rx;
    m.rotation.z=rz;
    m.material=roofMat;
    m.isPickable=false;
    shadow.addShadowCaster(m);
    return m;
  }

  slab("td052_awningF",61.5,.34,10.8,0,9.80,7.75,-.095,0);
  slab("td052_awningB",61.5,.34,10.8,0,9.80,-21.75,.095,0);
  slab("td052_awningL",10.4,.34,23.4,-29.6,9.80,-7,0,.095);
  slab("td052_awningR",10.4,.34,23.4,29.6,9.80,-7,0,-.095);

  // Build 072 FINAL — หลังคาทึบทรงจั่ว V แบบเดียวกับอาคารส้มค่ายเนินวง
  // ใช้แผ่นหลังคาทึบ 2 ผืนจริง มีความหนา ไม่ใช้ผิว Mesh บาง ๆ จึงไม่เกิดอาการโล่ง/หายเมื่อมองอีกด้าน
  function createTuekDaengMainRoof072(){
    const yEave=10.20, yRidge=15.85;
    const zFront=3.45, zBack=-17.45, zRidge=-7.0;
    const halfRun=Math.abs(zFront-zRidge);
    const rise=yRidge-yEave;
    const slope=Math.atan2(rise,halfRun);
    const depth=Math.sqrt(halfRun*halfRun+rise*rise)+.85;
    const midY=(yEave+yRidge)/2;
    const frontMidZ=(zFront+zRidge)/2;
    const backMidZ=(zBack+zRidge)/2;

    // ผืนหน้า: จากสันสูงลงสู่ชายคาด้านหน้า (+Z)
    const rf=slab("td072_mainRoofFront",60.2,.46,depth,0,midY,frontMidZ,slope,0);
    // ผืนหลัง: จากสันสูงลงสู่ชายคาด้านหลัง (-Z)
    const rb=slab("td072_mainRoofBack",60.2,.46,depth,0,midY,backMidZ,-slope,0);
    rf.material=roofMat; rb.material=roofMat;

    // ครอบสันและเชิงชาย ทำให้รูป V อ่านชัดจากทุกมุม
    box("td072_ridge",[60.4,.52,.62],[0,yRidge+.05,zRidge],redTrim);
    box("td072_eaveFront",[60.4,.36,.55],[0,yEave-.03,zFront+.18],redTrim);
    box("td072_eaveBack",[60.4,.36,.55],[0,yEave-.03,zBack-.18],redTrim);
  }
  createTuekDaengMainRoof072();

  // หน้าจั่วปลายอาคาร (สามเหลี่ยม)
  function gable(name,x){
    const mesh=new BABYLON.Mesh(name,scene);
    const vd=new BABYLON.VertexData();
    vd.positions=[
      x,10.20,-17.45,
      x,10.20, 3.45,
      x,15.85,-7
    ];
    vd.indices=[0,1,2,0,2,1];
    vd.normals=[];
    BABYLON.VertexData.ComputeNormals(vd.positions,vd.indices,vd.normals);
    vd.applyToMesh(mesh);
    mesh.material=redWall;
    mesh.isPickable=false;
    return mesh;
  }
  gable("td052_gableL",-25.25);
  gable("td052_gableR",25.25);

  // เสากลางหน้าจั่ว
  box("td052_gableBeamL",[.42,5.45,.42],[-25.48,12.85,-7],redTrim);
  box("td052_gableBeamR",[.42,5.45,.42],[25.48,12.85,-7],redTrim);

  // ช่องลมคู่หน้าจั่ว — ใช้กรอบครึ่งวงกลม + ช่องกากบาท
  [-10.3,-3.7].forEach((z,j)=>{
    const arch=BABYLON.MeshBuilder.CreateTorus(
      "td052_archL"+j,
      {diameter:3.8,thickness:.18,tessellation:28,arc:.5},
      scene
    );
    arch.position.set(-25.55,12.85,z);
    arch.rotation.y=Math.PI/2;
    arch.rotation.z=Math.PI/2;
    arch.material=woodDark;

    [[0,0],[.65,0],[-.65,0],[0,.62],[0,-.62]].forEach((p,k)=>{
      box("td052_crossH"+j+"_"+k,[.16,.62,.10],[-25.60,12.78+p[1],z+p[0]],woodDark);
      box("td052_crossV"+j+"_"+k,[.16,.10,.62],[-25.60,12.78+p[1],z+p[0]],woodDark);
    });
  });

  // ป้ายตึกแดงด้านหน้าจั่ว
  [-3.8,3.8].forEach((z,i)=>{
    box("td052_signPost"+i,[.38,6.4,.38],[-34.0,3.2,-7+z],M.wood);
  });
  box("td052_signBoard",[.46,4.0,10.5],[-34.0,5.4,-7],woodDark);

  const signTex=new BABYLON.DynamicTexture("td052_signTex",{width:1600,height:800},scene,true);
  const ctx=signTex.getContext();
  ctx.fillStyle="#742b25"; ctx.fillRect(0,0,1600,800);
  ctx.strokeStyle="#c27b5c"; ctx.lineWidth=22; ctx.strokeRect(22,22,1556,756);
  ctx.textAlign="center"; ctx.textBaseline="middle";
  ctx.fillStyle="#ffffff"; ctx.strokeStyle="#32100e"; ctx.lineJoin="round";
  ctx.font='bold 220px Tahoma,Arial,sans-serif';
  ctx.lineWidth=9; ctx.strokeText("ตึกแดง",800,205); ctx.fillText("ตึกแดง",800,205);
  ctx.font='bold 130px Arial,Tahoma,sans-serif';
  ctx.lineWidth=8; ctx.strokeText("TUEK DAENG",800,455); ctx.fillText("TUEK DAENG",800,455);
  ctx.font='bold 92px Tahoma,Arial,sans-serif';
  ctx.lineWidth=7; ctx.strokeText("ร.ศ.112",800,650); ctx.fillText("ร.ศ.112",800,650);
  signTex.update();

  const signMat=new BABYLON.StandardMaterial("td052_signMat",scene);
  signMat.diffuseTexture=signTex;
  signMat.emissiveTexture=signTex;
  signMat.emissiveColor=new BABYLON.Color3(1,1,1);
  signMat.disableLighting=true;
  signMat.backFaceCulling=false;

  const signFace=BABYLON.MeshBuilder.CreatePlane(
    "td052_signFace",
    {width:9.85,height:3.5,sideOrientation:BABYLON.Mesh.DOUBLESIDE},
    scene
  );
  signFace.position.set(-34.24,5.4,-7);
  signFace.rotation.y=Math.PI/2;
  signFace.material=signMat;

  // กระถางต้นไม้เรียงตามระเบียง
  [-24,-18,-12,-6,6,12,18,24].forEach((x,i)=>{
    cylinder("td052_pot"+i,1.15,.95,[x,.55,11.8],M.pot);
    const crown=BABYLON.MeshBuilder.CreateSphere("td052_plant"+i,{diameter:2.1,segments:7},scene);
    crown.position.set(x,1.9,11.8);
    crown.scaling.y=1.45;
    crown.material=M.leafDark;
  });

  // โคมไฟและหลักขาวแดง
  [-28,-14,14,28].forEach((x,i)=>{
    cylinder("td052_lampPost"+i,.22,5.4,[x,2.7,18],M.lamp);
    cylinder("td052_lampShade"+i,1.0,.30,[x,5.45,18],M.lamp);
  });
  [-31,-21,-11,11,21,31].forEach((x,i)=>{
    cylinder("td052_bollard"+i,.5,2.4,[x,1.2,22],M.white);
    cylinder("td052_bollardBand"+i,.53,.32,[x,1.38,22],M.red);
  });
}
createTuekDaeng();

// Build 036: ด่านตึกแดงไม่มีปืนใหญ่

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

const player=createHuman("player",-44,-7,false,student.gender||"boy");
const teacher=createHuman("teacher",-35,-1,true);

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
teacher.root.rotation.y=-1.5707963268;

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
  // Build 049: ครูหันไปทางเดียวกับหน้าป้ายตึกแดง (-X)
  teacherTargetRotation=-1.5707963268;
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
 {id:"tuek-front",title:"ด้านหน้าตึกแดง",image:"assets/photos/tuek-front-sign.jpg",description:"ภาพจริงด้านหน้าช่วยสังเกตสีแดงของอาคาร หลังคากระเบื้อง ระเบียง เสา และป้ายชื่อสถานที่",position:new BABYLON.Vector3(-32,0,7)},
 {id:"tuek-angle",title:"มุมเฉียงตึกแดง",image:"assets/photos/tuek-front-angle.jpg",description:"ภาพมุมเฉียงแสดงความยาวของอาคาร ระเบียงรอบตัวตึก และแนวถนนด้านข้าง",position:new BABYLON.Vector3(-12,0,19)},
 {id:"tuek-side",title:"แนวระเบียงด้านข้าง",image:"assets/photos/tuek-long-side.jpg",description:"ภาพด้านข้างแสดงเสา ประตูบานเกล็ด ราวไม้ และกระถางต้นไม้เรียงตลอดแนวอาคาร",position:new BABYLON.Vector3(14,0,-29)},
 {id:"tuek-heritage",title:"ตึกแดงและสภาพแวดล้อม",image:"assets/photos/tuek-heritage.jpg",description:"ภาพจริงอีกช่วงเวลาหนึ่งใช้เปรียบเทียบการอนุรักษ์ตัวอาคารและภูมิทัศน์โดยรอบ",position:new BABYLON.Vector3(32,0,0)},
 {id:"tuek-interior",title:"ภายในตึกแดง",image:"assets/photos/tuek-interior-cannon.jpg",description:"ภาพจริงภายในตึกแดง แสดงพื้นที่ภายในอาคาร ประตูที่เปิดเชื่อมถึงกัน และวัตถุจัดแสดง ช่วยให้นักเรียนเห็นว่าภายในเป็นพื้นที่ห้องต่อเนื่อง ไม่ใช่เพียงอาคารสีแดงภายนอก",position:new BABYLON.Vector3(-31,0,-18)}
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
    pin.position.y=pin.metadata.baseY+Math.sin(t*2.2+i)*.18;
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
  JSON.parse(localStorage.getItem("chanPhanKanTuekDaengPhotoPointsV1")||"[]")
);

function markPhotoPointFound(id){
  if(foundPhotoPoints.has(id)) return;
  foundPhotoPoints.add(id);
  localStorage.setItem(
    "chanPhanKanTuekDaengPhotoPointsV1",
    JSON.stringify([...foundPhotoPoints])
  );
  ui.photoFoundCount.textContent=foundPhotoPoints.size;
ui.bookReadCount.textContent=bookReadState.completed?1:0;
updateExamHud();
  toast(`บันทึกภาพสถานที่จริงแล้ว ${foundPhotoPoints.size}/5 จุด`);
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



const BOOK_SAVE_KEY="chanPhanKanTuekDaengBookV1";
let bookContent={
  title:"สมุดความรู้ตึกแดง",
  pages:[
    {heading:"ตึกแดงอยู่ที่ไหน",body:"ตึกแดงตั้งอยู่ในพื้นที่อำเภอแหลมสิงห์ จังหวัดจันทบุรี เป็นโบราณสถานสำคัญที่เชื่อมโยงกับเหตุการณ์ระหว่างสยามกับฝรั่งเศสในช่วงปลายรัชกาลที่ 5"},
    {heading:"ความเกี่ยวข้องกับ ร.ศ.112",body:"หลังวิกฤตการณ์ ร.ศ.112 ฝรั่งเศสเข้ายึดครองจันทบุรีอยู่ช่วงหนึ่ง พื้นที่แหลมสิงห์จึงมีหลักฐานและสถานที่ที่สะท้อนความสัมพันธ์และความขัดแย้งระหว่างสยามกับฝรั่งเศส"},
    {heading:"จากป้อมพิฆาตข้าศึกสู่ตึกแดง",body:"ก่อนมีตึกแดง บริเวณนี้เคยเป็นที่ตั้งของป้อมพิฆาตข้าศึก ซึ่งใช้ป้องกันปากน้ำแหลมสิงห์ ต่อมาในช่วงที่ฝรั่งเศสยึดจันทบุรีหลังวิกฤตการณ์ ร.ศ.112 ป้อมถูกรื้อ และมีการนำอิฐจากป้อมมาใช้ก่อสร้างอาคารสำหรับกองรักษาการณ์และที่พักนายทหารที่รักษาปากน้ำแหลมสิงห์ อาคารดังกล่าวเป็นตึกชั้นเดียวทาสีแดง จึงเป็นที่รู้จักในชื่อ “ตึกแดง”"},
    {heading:"ลักษณะสถาปัตยกรรม",body:"ตึกแดงเป็นอาคารชั้นเดียวทรงยาว ใช้สีแดงเป็นเอกลักษณ์ มีระเบียงรอบอาคาร เสาเรียงเป็นจังหวะ ประตูบานเกล็ด และราวไม้รูปกากบาท"},
    {heading:"หลังคาและหน้าจั่ว",body:"หลังคามุงกระเบื้องและมีชายคาคลุมระเบียง หน้าจั่วมีช่องระบายอากาศตกแต่งเป็นลวดลาย ช่วยให้รูปทรงของอาคารจดจำได้ง่าย"},
    {heading:"หลักฐานจากภาพจริง",body:"ภาพถ่ายในช่วงเวลาต่าง ๆ แสดงให้เห็นทั้งส่วนที่ได้รับการบูรณะและร่องรอยความเก่าของอาคาร การเปรียบเทียบภาพช่วยให้นักเรียนแยกสิ่งที่เป็นโครงสร้างเดิมกับการดูแลรักษาในปัจจุบัน"},
    {heading:"คุณค่าทางประวัติศาสตร์",body:"ตึกแดงเป็นแหล่งเรียนรู้ที่ช่วยเชื่อมโยงประวัติศาสตร์ท้องถิ่นจันทบุรีกับเหตุการณ์ระดับชาติในสมัยรัชกาลที่ 5 และควรศึกษาควบคู่กับหลักฐานประเภทอื่นอย่างมีวิจารณญาณ"}
  ]
};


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
  root.position.set(-29,0,18);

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
  ui.bookModal.classList.remove("hidden");
  renderBookPage();
}

function completeKnowledgeBook(){
  if(bookReadState.completed) return;
  bookReadState.completed=true;
  score+=20;
  saveBookState();
  saveEpisode();
  updateMission();
  toast("อ่านสมุดความรู้ครบแล้ว +20 คะแนน");
  ui.bookReadStatus.textContent="อ่านครบแล้ว ✓";
  ui.bookReadStatus.classList.add("complete");
}



const EXAM_SAVE_KEY="chanPhanKanStage4ExamV1";
const stageExamQuestions=[
  {
    q:"ตึกแดงในจังหวัดจันทบุรีเชื่อมโยงกับเหตุการณ์สำคัญใดมากที่สุด?",
    choices:["สงครามเก้าทัพ","วิกฤตการณ์ ร.ศ.112 และช่วงฝรั่งเศสยึดครองจันทบุรี","กบฏบวรเดช","สงครามโลกครั้งที่ 2"],
    answer:1,
    explain:"ตึกแดงเป็นหลักฐานสำคัญที่เชื่อมโยงกับบริบทหลังวิกฤตการณ์ ร.ศ.112 และการเข้ามาของฝรั่งเศสในจันทบุรี"
  },
  {
    q:"ข้อใดเป็นลักษณะที่สังเกตได้เด่นชัดจากอาคารตึกแดง?",
    choices:["อาคารอิฐสูงคล้ายหอคอย","อาคารชั้นเดียวทรงยาว มีระเบียง เสา และประตูบานเกล็ด","เจดีย์ทรงระฆังบนยอดเขา","กำแพงศิลาแลงล้อมรอบ"],
    answer:1,
    explain:"ตัวอาคารมีรูปทรงยาวชั้นเดียว สีแดง มีระเบียง เสาเรียง และประตูบานเกล็ดเป็นองค์ประกอบเด่น"
  },
  {
    q:"การดูภาพตึกแดงจากหลายช่วงเวลามีประโยชน์ต่อการศึกษาประวัติศาสตร์อย่างไร?",
    choices:["ช่วยแยกการเปลี่ยนแปลงและการบูรณะของสถานที่","ทำให้ไม่ต้องใช้หลักฐานอื่น","ยืนยันเรื่องเล่าทุกเรื่องว่าเป็นจริง","ใช้แทนเอกสารประวัติศาสตร์ได้ทั้งหมด"],
    answer:0,
    explain:"การเปรียบเทียบภาพหลายช่วงเวลาช่วยสังเกตความเปลี่ยนแปลงของอาคารและสภาพแวดล้อม แต่ยังควรใช้ร่วมกับหลักฐานอื่น"
  }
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
    photos:foundPhotoPoints.size>=5
  };
}

function createExamPin(){
  const root=new BABYLON.TransformNode("stageExamPin",scene);
  root.position.set(-29,0,-27);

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
    if(!req.photos)missing.push("ดูภาพสถานที่จริงครบ 5 จุด");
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
      if(!main.progress.completed.includes(4)) main.progress.completed.push(4);
      main.progress.unlocked=Math.max(main.progress.unlocked||1,5);
      main.progress.currentStage=5;
      main.progress.scores=main.progress.scores||{};
      main.progress.scores["4"]=percent;
      main.progress.examAttempts=main.progress.examAttempts||{};
      main.progress.examAttempts["4"]=examState.attempts;
      main.progress.totalScore=Math.max(main.progress.totalScore||0,score);
      main.updatedAt=new Date().toISOString();
      localStorage.setItem(SAVE_KEY,JSON.stringify(main));
    }catch(error){console.warn(error)}

    updateMission();
    ui.quizModal.classList.add("hidden");
    document.body.classList.remove("exam-open178");
    ui.finalScore.textContent=`${score} · แบบทดสอบ ${percent}%`;
    ui.completeModal.querySelector("p").textContent="คุณอ่านเนื้อหา ดูภาพสถานที่จริง และสอบผ่านแล้ว ปลดล็อกด่านที่ 5 ค่ายตากสิน";
    ui.completeModal.classList.remove("hidden");
    toast("สอบผ่าน! ปลดล็อกด่านที่ 5 ค่ายตากสิน +100 คะแนน");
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
    "สำรวจตึกแดง หนังสือ และภาพจริง",
    "อ่านสมุดความรู้และดูภาพจริง 4 จุดให้ครบ",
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
      setDialog("ยินดีต้อนรับสู่ตึกแดง ภารกิจของเธอคือสำรวจสถาปัตยกรรมของอาคาร อ่านสมุดความรู้ ดูภาพสถานที่จริงให้ครบ แล้วทำแบบทดสอบประจำด่าน","รับภารกิจ",()=>{
        quest=1;score+=50;saveEpisode();updateMission();setTeacherQuestMarker("question");setTeacherMapPinState("question");ui.dialogModal.classList.add("hidden");toast("รับภารกิจแล้ว +50 คะแนน");setTimeout(turnTeacherBackToFort,450);
      });
    }else{
      setDialog("เดินสำรวจรอบตึกแดง สังเกตหลังคา หน้าจั่ว เสา ระเบียง และประตูบานเกล็ด แล้วเก็บหลักฐานจากจุดเรียนรู้ให้ครบ","รับทราบ",()=>{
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
ui.closeBook.onclick=()=>ui.bookModal.classList.add("hidden");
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
    ui.bookModal.classList.add("hidden");
    document.body.classList.remove("book-modal-open181");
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
    lookPointer=e.pointerId;
    lastLookX=e.clientX;lastLookY=e.clientY;
    ui.lookZone.setPointerCapture(e.pointerId);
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
  // Build 071: เปิดพื้นที่รอบด่านตึกแดงทั้งหมด
  // จำกัดเฉพาะขอบโลก ไม่สร้างกำแพงล่องหนบริเวณด้านหลังตึก
  pos.x=Math.max(-54,Math.min(54,pos.x));
  pos.z=Math.max(-54,Math.min(58,pos.z));
}

// Build 053: ห้ามเดินทะลุตัวอาคารตึกแดง
// เปิดพื้นที่ระเบียงและทางเดินรอบนอกให้เดินสำรวจได้ แต่ไม่ให้เข้าไปในผนังอาคาร
const tuekCollision={
  // Build 071: collision เฉพาะตัวอาคารด้านใน
  // ระเบียงรอบอาคารยังเดินได้
  minX:-25.15,
  maxX:25.15,
  minZ:-17.75,
  maxZ:3.75
};

function resolveTuekCollision(previousPosition){
  const p=player.root.position;
  if(p.x>tuekCollision.minX && p.x<tuekCollision.maxX &&
     p.z>tuekCollision.minZ && p.z<tuekCollision.maxZ){
    p.x=previousPosition.x;
    p.z=previousPosition.z;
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
    const previousPlayerPosition=player.root.position.clone();
    move.normalize();
    player.root.position.addInPlace(move.scale(speed));
    clampWorld(player.root.position);
    resolveTuekCollision(previousPlayerPosition);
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

// BUILD 096 — STAGE 1 WALKING LONGAN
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
🍒 <b>ภารกิจปราบลำไยเดินได้</b><br>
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


// ===== BUILD 165: THREE-WEAPON CHOICE =====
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
    // BUILD 165 — ธนูทรงโค้งจริง ไม่ใช้ Torus วงกลม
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
    // BUILD 165 — ลูกศรบนคันธนูสร้างเป็นชิ้นเดียว มีหัวลูกศรโผล่พ้นคันแน่นอน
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

// ---------- WALKING LONGAN — CHANTHABURI FRUIT MONSTER ----------
const shadowDefs096=[
 {id:"fruit1",x:-27,z:14,patrol:1.25,q:"ตึกแดงเกี่ยวข้องกับเหตุการณ์ใด?",a:["วิกฤตการณ์ ร.ศ.112", "การเปลี่ยนแปลงการปกครอง 2475", "สงครามโลกครั้งที่ 1"],c:0,navRadius:4.0},
 {id:"fruit2",x:27,z:14,patrol:1.25,q:"ตึกแดงถูกใช้โดยทหารชาติใดในช่วงยึดครองจันทบุรี?",a:["ฝรั่งเศส", "ญี่ปุ่น", "อังกฤษ"],c:0,navRadius:4.0},
 {id:"fruit3",x:-25,z:-18,patrol:1.25,q:"ตึกแดงตั้งอยู่บริเวณใด?",a:["แหลมสิงห์", "เขาคิชฌกูฏ", "มะขาม"],c:0,navRadius:4.0}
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
const r=new BABYLON.TransformNode("longan_poster158_"+d.id,scene);r.position.set(d.x,0,d.z);r.metadata={tg096:true,def:d,hp:3,homeX:d.x,homeZ:d.z,phase:index*2.1,defeated:false,dying:false};
function MAT(n,c){let m=new BABYLON.StandardMaterial(n+"_"+d.id,scene);m.diffuseColor=new BABYLON.Color3(...c);m.specularColor=new BABYLON.Color3(.035,.035,.035);return m;}const skin=MAT("skin158",[.58,.39,.18]),accent=MAT("accent158",[.28,.47,.10]),black=MAT("black158",[.015,.012,.008]),white=MAT("eye158",[.98,.95,.84]);
function R(m){m.parent=r;m.metadata={tgShadowRoot096:r};shadow.addShadowCaster(m);return m;}function B(n,w,h,de,x,y,z,ma){let m=BABYLON.MeshBuilder.CreateBox(n+"_"+d.id,{width:w,height:h,depth:de},scene);m.position.set(x,y,z);m.material=ma;return R(m);}function S(n,di,x,y,z,ma,sx=1,sy=1,sz=1){let m=BABYLON.MeshBuilder.CreateSphere(n+"_"+d.id,{diameter:di,segments:16},scene);m.position.set(x,y,z);m.scaling.set(sx,sy,sz);m.material=ma;return R(m);}function C(n,h,db,dt,x,y,z,ma,rx=0,ry=0,rz=0){let m=BABYLON.MeshBuilder.CreateCylinder(n+"_"+d.id,{height:h,diameterBottom:db,diameterTop:dt,tessellation:10},scene);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.material=ma;return R(m);}
S("fruit",2.82,0,2.24,0,skin,1,1,.96);let spot=MAT("freckle",[.27,.17,.08]),k=0;[[1.18,.98,10],[1.58,1.22,12],[2.02,1.36,13],[2.46,1.36,13],[2.88,1.20,12],[3.22,.90,9]].forEach((q,row)=>{for(let i=0;i<q[2];i++){let a=i*6.283/q[2]+row*.19;S("dot"+k++,.075,Math.cos(a)*q[1],q[0],Math.sin(a)*q[1],spot,1,.5,.5);}});C("stem",.62,.18,.10,0,3.84,0,accent);let l1=S("leaf1",.85,-.34,4.02,0,accent,1.65,.16,.48);l1.rotation.z=.52;let l2=S("leaf2",.85,.34,4.02,0,accent,1.65,.16,.48);l2.rotation.z=-.52;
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

      // Build 165: ผลไม้แต่ละตัวมีลานกลางแจ้งของตัวเอง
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
        tgStatus096("ตอบถูก! ลำไยเดินได้กำลังหมดพลัง...");
        deathShadow096(r,()=>{
          TG096.kills++;
          tgStatus096("ปราบลำไยเดินได้แล้ว "+TG096.kills+"/3 จุด");
          toast("✨ ปราบลำไยเดินได้สำเร็จ! ปลดล็อกหลักฐานภาพจริง");

          if(TG096.kills===3){
            tgStatus096("ภารกิจสำเร็จ! หลักฐานทั้ง 3 จุดได้รับการฟื้นฟู • ไปทำแบบทดสอบ");
            toast("🏆 ภารกิจพิทักษ์กาลเวลาสำเร็จ");
          }
        });
      }else{
        r.metadata.hp=2;
        toast("❌ ยังไม่ถูก ลำไยเดินได้ฟื้นพลังบางส่วน");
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
// BUILD 165 — กระสุนพลังงานของธนู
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

updateHP110();





engine.runRenderLoop(()=>{update();scene.render()});
window.addEventListener("resize",()=>engine.resize());
document.addEventListener("touchmove",e=>{
  if(playing)e.preventDefault();
},{passive:false});

// BUILD 179 — PHONE FULLSCREEN LAUNCHER, copied from approved Stage 1 behavior
(function setupPhoneLauncher179(){
  const gate=document.getElementById("mobileLaunchGate");
  const btn=document.getElementById("mobileLaunchButton");
  if(!gate||!btn)return;

  function isPhone179(){
    const ua=navigator.userAgent||"";
    const uaPhone=/iPhone|iPod|Android.*Mobile|Windows Phone|IEMobile|Opera Mini/i.test(ua);
    const sw=Math.min(screen.width||innerWidth||9999,screen.height||innerHeight||9999);
    const coarse=(window.matchMedia&&window.matchMedia("(pointer:coarse)").matches)||navigator.maxTouchPoints>0;
    return uaPhone||(coarse&&sw<=600);
  }

  function resize179(){
    try{engine.resize();}catch(_){}
  }

  async function launch179(){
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
    gate.classList.add("hidden");
    document.body.classList.add("mobile-landscape-ready");
    setTimeout(resize179,100);
    setTimeout(resize179,500);
  }

  if(isPhone179())gate.classList.remove("hidden");
  else gate.classList.add("hidden");

  btn.addEventListener("click",launch179);
  btn.addEventListener("touchend",e=>{e.preventDefault();launch179();},{passive:false});
  window.addEventListener("resize",resize179,{passive:true});
  window.addEventListener("orientationchange",()=>setTimeout(resize179,180),{passive:true});
})();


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