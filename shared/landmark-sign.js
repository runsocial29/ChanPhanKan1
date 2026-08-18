(() => {
"use strict";

function createTextMaterial(scene,name,title,subtitle){
  const texture=new BABYLON.DynamicTexture(
    name+"Texture",
    {width:1536,height:512},
    scene,
    true
  );
  texture.hasAlpha=true;
  const ctx=texture.getContext();
  ctx.clearRect(0,0,1536,512);

  // Dark carved-stone panel
  const gradient=ctx.createLinearGradient(0,0,0,512);
  gradient.addColorStop(0,"#39291e");
  gradient.addColorStop(.5,"#241811");
  gradient.addColorStop(1,"#15100c");
  ctx.fillStyle=gradient;
  ctx.roundRect(18,18,1500,476,42);
  ctx.fill();

  ctx.strokeStyle="#9c6b37";
  ctx.lineWidth=16;
  ctx.stroke();

  ctx.strokeStyle="rgba(255,218,118,.65)";
  ctx.lineWidth=4;
  ctx.strokeRect(48,48,1440,416);

  const titleSize=title.length>17 ? 118 : title.length>12 ? 138 : 158;
  ctx.font=`bold ${titleSize}px "Tahoma","Arial",sans-serif`;
  ctx.textAlign="center";
  ctx.textBaseline="middle";
  ctx.lineJoin="round";
  ctx.strokeStyle="#3a2105";
  ctx.lineWidth=20;
  ctx.strokeText(title,768,225);
  ctx.fillStyle="#f3c75c";
  ctx.fillText(title,768,225);

  ctx.font='bold 60px "Tahoma","Arial",sans-serif';
  ctx.strokeStyle="#231305";
  ctx.lineWidth=10;
  ctx.strokeText(subtitle,768,380);
  ctx.fillStyle="#fff0b0";
  ctx.fillText(subtitle,768,380);
  texture.update();

  const material=new BABYLON.StandardMaterial(name+"Material",scene);
  material.diffuseTexture=texture;
  material.emissiveTexture=texture;
  material.opacityTexture=texture;
  material.emissiveColor=new BABYLON.Color3(.48,.32,.10);
  material.disableLighting=true;
  material.backFaceCulling=false;
  return material;
}

window.createLateriteLandmarkSign=function(options){
  const {
    scene,
    materials,
    shadow,
    title,
    subtitle,
    position={x:0,y:0,z:0},
    rotationY=0,
    scale=1
  }=options;

  const root=new BABYLON.TransformNode("landmarkSign-"+title,scene);
  root.position.set(position.x,position.y,position.z);
  // Build 023: กลับด้านป้ายทุกด่าน 180 องศา
  // เพื่อให้ด้านข้อความหันเข้าหาผู้เล่นจากจุดเริ่มต้น
  root.rotation.y=rotationY+Math.PI;
  root.scaling.setAll(scale);

  const laterite=materials.stoneDark||materials.brick;
  const lateriteLight=materials.stoneLight||materials.brick;
  const gold=materials.gold;
  const dark=materials.dark;

  function part(name,size,pos,material){
    const mesh=BABYLON.MeshBuilder.CreateBox(name,{
      width:size[0],height:size[1],depth:size[2]
    },scene);
    mesh.parent=root;
    mesh.position.set(pos[0],pos[1],pos[2]);
    mesh.material=material;
    mesh.receiveShadows=true;
    if(shadow) shadow.addShadowCaster(mesh);
    return mesh;
  }

  // Wide stepped base
  part("signBaseLow",[18.5,.65,4.5],[0,.33,0],laterite);
  part("signBaseMid",[16.5,.70,3.8],[0,.98,0],lateriteLight);
  part("signBaseTop",[14.8,.45,3.2],[0,1.52,0],laterite);

  // Two large laterite columns
  [-1,1].forEach(side=>{
    const x=side*7.2;
    part("signColumn",[2.5,8.4,2.7],[x,5.8,0],laterite);
    part("signColumnFoot",[3.2,1.2,3.3],[x,2.1,0],lateriteLight);
    part("signColumnCap",[3.1,.72,3.2],[x,10.05,0],lateriteLight);
    part("signPyramidCap",[2.0,1.2,2.0],[x,11.0,0],laterite);
  });

  // Main slab and decorative frame
  part("signSlab",[12.8,6.4,1.0],[0,6.6,0],laterite);
  part("signFrameTop",[13.8,.45,1.35],[0,9.7,.02],gold);
  part("signFrameBottom",[13.8,.45,1.35],[0,3.5,.02],gold);
  part("signFrameL",[.42,6.5,1.35],[-6.55,6.6,.02],gold);
  part("signFrameR",[.42,6.5,1.35],[6.55,6.6,.02],gold);

  // Text panel
  const panel=BABYLON.MeshBuilder.CreatePlane("landmarkText-"+title,{
    width:11.9,height:4.9,sideOrientation:BABYLON.Mesh.DOUBLESIDE
  },scene);
  panel.parent=root;
  panel.position.set(0,6.65,.57);
  panel.rotation.y=Math.PI;
  panel.material=createTextMaterial(scene,"signText-"+title,title,subtitle);
  panel.renderingGroupId=2;

  // Golden school-inspired crest shape
  const crest=BABYLON.MeshBuilder.CreateCylinder("signCrest",{
    diameter:1.55,height:.30,tessellation:16
  },scene);
  crest.parent=root;
  crest.position.set(0,10.75,.48);
  crest.rotation.x=Math.PI/2;
  crest.material=gold;
  if(shadow) shadow.addShadowCaster(crest);

  // Low-cost lamps, visible at night but inexpensive on mobile
  [-1,1].forEach(side=>{
    const lampPole=part("signLampPole",[.28,3.0,.28],[side*5.9,3.2,1.7],dark);
    lampPole.rotation.z=side*.12;
    const lamp=BABYLON.MeshBuilder.CreateSphere("signLamp",{
      diameter:.68,segments:6
    },scene);
    lamp.parent=root;
    lamp.position.set(side*6.05,4.72,1.75);
    lamp.material=gold;
  });

  root.metadata={title,subtitle,type:"laterite-landmark-sign"};
  return root;
};
})();