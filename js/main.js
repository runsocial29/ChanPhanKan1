(() => {
"use strict";

const SAVE_KEY = "chanPhanKanBuild003";
const SETTINGS_KEY = "chanPhanKanBuild003Settings";

const stages = [
  {id:1,name:"ค่ายเนินวง",era:"รัชกาลที่ 3",path:"episodes/01-noen-wong/index.html"},
  {id:2,name:"ป้อมไพรีพินาศ",era:"รัชกาลที่ 3",path:"episodes/02-phairi-phinat/index.html"},
  {id:3,name:"คุกขี้ไก่",era:"รัชกาลที่ 5",path:"episodes/03-khuk-khi-kai/index.html"},
  {id:4,name:"ตึกแดง",era:"รัชกาลที่ 5",path:"episodes/04-tuek-daeng/index.html"},
  {id:5,name:"ค่ายตากสิน",era:"รัชกาลที่ 5",path:"episodes/05-taksin-camp/index.html"},
  {id:6,name:"โรงเรียนเบญจมราชูทิศ จังหวัดจันทบุรี",era:"รัชกาลที่ 6",path:"episodes/06-benjamarachutit/index.html"},
  {id:7,name:"วังสวนบ้านแก้ว",era:"รัชกาลที่ 7",path:"episodes/07-suan-ban-kaew/index.html"}
];

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];

const defaultState = {
  student:{firstName:"",lastName:"",number:"",room:"",gender:"boy"},
  progress:{currentStage:1,unlocked:1,completed:[],scores:{},examAttempts:{},totalScore:0},
  updatedAt:null
};

let state = load();

// Build 078: Stage 6 is intentionally postponed.
// Allow teachers/students to jump directly to the Stage 7 prototype for testing.
state.progress = state.progress || {};
state.progress.unlocked = Math.max(state.progress.unlocked || 1, 7);

// Build 056 migration:
// Build 055 had Stage 5 files but Stage 4 completion still wrote unlocked=4.
// If the Stage 4 exam save already says passed, automatically unlock Stage 5.
try{
  const stage4Exam=JSON.parse(localStorage.getItem("chanPhanKanStage4ExamV1")||"null");
  if(stage4Exam?.passed){
    state.progress=state.progress||{};
    state.progress.unlocked=Math.max(state.progress.unlocked||1,5);
    state.progress.completed=Array.isArray(state.progress.completed)?state.progress.completed:[];
    if(!state.progress.completed.includes(4)) state.progress.completed.push(4);
    if((state.progress.currentStage||1)<5) state.progress.currentStage=5;
    state.updatedAt=new Date().toISOString();
    localStorage.setItem(SAVE_KEY,JSON.stringify(state));
  }
}catch(error){
  console.warn("Stage 5 migration skipped",error);
}

function cloneDefault(){ return JSON.parse(JSON.stringify(defaultState)); }

function load(){
  try{
    const value = JSON.parse(localStorage.getItem(SAVE_KEY) || "null");
    if(!value) return cloneDefault();
    return {
      student:{...defaultState.student,...value.student},
      progress:{...defaultState.progress,...value.progress},
      updatedAt:value.updatedAt || null
    };
  }catch(error){
    console.warn(error);
    return cloneDefault();
  }
}

function save(){
  state.updatedAt = new Date().toISOString();
  localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  refresh();
}

function toast(text){
  const el = $("#toast");
  el.textContent = text;
  el.classList.remove("hidden");
  clearTimeout(toast.t);
  toast.t = setTimeout(() => el.classList.add("hidden"), 2200);
}

function openModal(id){
  document.getElementById(id)?.classList.remove("hidden");
  if(id === "stageModal") renderStageGrid();
  if(id === "resultsModal") renderResults();
}

function closeModal(modal){ modal?.classList.add("hidden"); }

function formData(){
  return {
    firstName:$("#firstName").value.trim(),
    lastName:$("#lastName").value.trim(),
    number:$("#studentNumber").value.trim(),
    room:$("#studentRoom").value,
    gender:document.querySelector(".character-option.selected")?.dataset.gender || "boy"
  };
}

function validate(show=true){
  const data = formData();
  if(!data.firstName || !data.lastName || !data.number || !data.room){
    if(show) toast("กรุณากรอกชื่อ นามสกุล เลขที่ และห้องเรียนให้ครบ");
    return null;
  }
  if(!/^\d{1,3}$/.test(data.number)){
    if(show) toast("เลขที่ต้องเป็นตัวเลข 1–3 หลัก");
    return null;
  }
  return data;
}

function saveStudent(){
  const data = validate();
  if(!data) return false;
  state.student = data;
  save();
  toast("บันทึกข้อมูลนักเรียนแล้ว");
  return true;
}

function launch(stageId, reset=false){
  const student = validate();
  if(!student) return;

  const stage = stages.find(s => s.id === stageId);
  if(!stage) return;
  if(stageId > state.progress.unlocked){
    toast("ด่านนี้ยังไม่ปลดล็อก");
    return;
  }
  if(!stage.path){
    toast(`ด่าน ${stageId} “${stage.name}” จะเปิดใน Build ถัดไป`);
    return;
  }

  state.student = student;
  if(reset){
    state.progress = {...defaultState.progress};
  }
  state.progress.currentStage = stageId;
  save();
  location.href = stage.path;
}

function renderStageList(){
  const list = $("#stageList");
  list.innerHTML = "";
  stages.forEach(stage => {
    const unlocked = stage.id <= state.progress.unlocked;
    const complete = state.progress.completed.includes(stage.id);
    const button = document.createElement("button");
    button.className = `stage-item ${unlocked ? "playable" : ""}`;
    button.disabled = !unlocked;
    button.innerHTML = `
      <span class="stage-num">${stage.id}</span>
      <span><span class="stage-name">${stage.name}</span><span class="stage-era">${stage.era}</span></span>
      <span class="stage-lock">${complete ? `${state.progress.scores?.[stage.id]||0}% ✓` : unlocked ? "›" : "🔒"}</span>
    `;
    button.onclick = () => launch(stage.id,false);
    list.appendChild(button);
  });
}

function renderStageGrid(){
  const grid = $("#stageGrid");
  grid.innerHTML = "";
  stages.forEach(stage => {
    const unlocked = stage.id <= state.progress.unlocked;
    const complete = state.progress.completed.includes(stage.id);
    const button = document.createElement("button");
    button.className = `stage-card ${unlocked ? "playable" : ""}`;
    button.disabled = !unlocked;
    button.innerHTML = `
      <div>ด่าน ${stage.id}</div>
      <h3>${stage.name}</h3>
      <small>${stage.era}</small>
      <small>${complete ? `✓ ผ่านแล้ว ${state.progress.scores?.[stage.id]||0}%` : unlocked ? "เล่นได้" : "🔒 ต้องสอบผ่านด่านก่อนหน้า"}</small>
    `;
    button.onclick = () => launch(stage.id,false);
    grid.appendChild(button);
  });
}

function renderResults(){
  const s = state.student;
  $("#resultContent").innerHTML = `
    <div class="result-box"><b>นักเรียน:</b> ${s.firstName || "-"} ${s.lastName || ""}</div>
    <div class="result-box"><b>เลขที่:</b> ${s.number || "-"} &nbsp; <b>ห้อง:</b> ${s.room || "-"}</div>
    <div class="result-box"><b>คะแนนรวม:</b> ${state.progress.totalScore || 0}</div>
    <div class="result-box"><b>ผ่านแล้ว:</b> ${state.progress.completed.length}/7 ด่าน</div>
    <div class="result-box"><b>ด่านล่าสุด:</b> ${state.progress.currentStage}</div>
    <div class="result-box"><b>คะแนนข้อสอบ:</b> ${Object.entries(state.progress.scores||{}).map(([id,s])=>`ด่าน ${id}: ${s}%`).join(" · ")||"ยังไม่มีผลสอบ"}</div>
  `;
}

function refresh(){
  $("#firstName").value = state.student.firstName || "";
  $("#lastName").value = state.student.lastName || "";
  $("#studentNumber").value = state.student.number || "";
  $("#studentRoom").value = state.student.room || "";

  if(state.student.firstName){
    $("#welcomeText").textContent = `ยินดีต้อนรับ ${state.student.firstName} ${state.student.lastName}`;
    $("#studentMessage").textContent = `✓ เลขที่ ${state.student.number} ${state.student.room}`;
    $("#continueInfo").textContent = `ด่านล่าสุด ${state.progress.currentStage}`;
  }else{
    $("#welcomeText").textContent = "ยินดีต้อนรับนักสำรวจรุ่นเยาว์!";
    $("#studentMessage").textContent = "ข้อมูลจะถูกบันทึกในเครื่องนี้";
    $("#continueInfo").textContent = "เล่นต่อจากความคืบหน้าเดิม";
  }

  renderStageList();
  if(typeof refreshCharacterSelection==="function") refreshCharacterSelection();
}

$("#saveStudentBtn").onclick = saveStudent;
$("#startBtn").onclick = () => launch(1,true);
$("#continueBtn").onclick = () => {
  if(!state.updatedAt){
    toast("ยังไม่มีข้อมูลเดิม กรุณากดเริ่มเกม");
    return;
  }
  launch(state.progress.currentStage || 1,false);
};

$$("[data-open]").forEach(btn => btn.onclick = () => openModal(btn.dataset.open));
$$(".close-modal").forEach(btn => btn.onclick = () => closeModal(btn.closest(".modal")));
$$(".modal").forEach(modal => modal.onclick = e => { if(e.target === modal) closeModal(modal); });
document.addEventListener("keydown", e => { if(e.key === "Escape") $$(".modal:not(.hidden)").forEach(closeModal); });

async function fullscreen(){
  try{
    if(document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  }catch{
    toast("ไม่สามารถเปิดเต็มหน้าจอได้");
  }
}
$("#fullscreenBtn").onclick = fullscreen;
$("#settingsFullscreen").onclick = fullscreen;

const settings = JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}");
$("#soundToggle").checked = settings.sound !== false;
$("#motionToggle").checked = !!settings.reduceMotion;
document.body.classList.toggle("reduce-motion", !!settings.reduceMotion);

function saveSettings(){
  const value = {sound:$("#soundToggle").checked,reduceMotion:$("#motionToggle").checked};
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(value));
  document.body.classList.toggle("reduce-motion", value.reduceMotion);
}
$("#soundToggle").onchange = saveSettings;
$("#motionToggle").onchange = saveSettings;

$("#soundBtn").onclick = () => {
  $("#soundToggle").checked = !$("#soundToggle").checked;
  saveSettings();
  $("#soundBtn").textContent = $("#soundToggle").checked ? "🔊" : "🔇";
  toast($("#soundToggle").checked ? "เปิดเสียงแล้ว" : "ปิดเสียงแล้ว");
};

$("#musicBtn").onclick = () => toast("เพลงหน้าเมนูจะเพิ่มใน Build ถัดไป");


document.querySelectorAll(".character-option").forEach(button=>{
  button.addEventListener("click",()=>{
    document.querySelectorAll(".character-option").forEach(item=>item.classList.remove("selected"));
    button.classList.add("selected");
  });
});

function refreshCharacterSelection(){
  const gender=state.student.gender || "boy";
  document.querySelectorAll(".character-option").forEach(item=>{
    item.classList.toggle("selected",item.dataset.gender===gender);
  });
}

refreshCharacterSelection();
refresh();
})();