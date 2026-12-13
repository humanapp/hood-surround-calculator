const byId = id => document.getElementById(id);
const specs = [
  ["height","Tapered section height",30],["thickness","Panel thickness","3/4"],
  ["corniceHeight","Top cornice height",3],["mantelHeight","Bottom mantel height",6],
  ["width","Bottom width",36],["depth","Bottom depth",20],
  ["side","Side taper (deg)",7],["front","Front taper (deg)",10],
  ["topWidth","Top width",0],["topDepth","Top depth",0]
];
for (const [id,title,value] of specs) {
  const label=document.createElement("label"), input=document.createElement("input");
  input.id=id; input.value=value; label.append(title,input); byId("fields").append(label);
}
let unit=1;
const settingsKey="hood-surround-calculator.settings.v1";
function saveSettings() {
  if (!model) return;
  const fields=Object.fromEntries(specs.map(([id])=>[id,byId(id).value]));
  try {
    localStorage.setItem(settingsKey,JSON.stringify({
      fields,unit,mode:byId("mode").value,fraction:byId("fraction").checked,
      planner:Object.fromEntries(plannerFields.map(id=>[id,byId(id).value])),
      explode:byId("explode").checked,yaw,pitch,zoom
    }));
  } catch {
    // Storage can be unavailable in restricted browser sessions.
  }
}
function restoreSettings() {
  try {
    const saved=JSON.parse(localStorage.getItem(settingsKey));
    if (!saved || ![1,25.4].includes(saved.unit) || !["angle","top"].includes(saved.mode)) return;
    if (!specs.every(([id])=>typeof saved.fields?.[id]==="string")) return;
    solve({...Object.fromEntries(specs.map(([id])=>[id,lengthValue(saved.fields[id])])),mode:saved.mode});
    unit=saved.unit;
    byId("unit").value=String(unit);
    byId("mode").value=saved.mode;
    for (const [id] of specs) byId(id).value=saved.fields[id];
    for(const id of plannerLengths) byId(id).value=String(lengthValue(byId(id).value)*unit);
    for(const id of plannerFields)
      if(typeof saved.planner?.[id]==="string" && Number.isFinite(lengthValue(saved.planner[id])))
        byId(id).value=saved.planner[id];
    byId("fraction").checked=saved.fraction===true;
    byId("explode").checked=saved.explode===true;
    if (Number.isFinite(saved.yaw) && Math.abs(saved.pitch)<=1.5 && saved.zoom>=.35 && saved.zoom<=4) {
      yaw=saved.yaw; pitch=Number(saved.pitch); zoom=Number(saved.zoom);
    }
  } catch {
    // Start with defaults if a saved setup cannot be read.
  }
}
function format(value) {
  if (unit!==1 || !byId("fraction").checked) return Number(value.toFixed(Number(byId("digits").value))).toString();
  const ticks=Math.round(value*32), whole=Math.floor(ticks/32);
  let numerator=ticks%32, denominator=32;
  if (!numerator) return String(whole);
  while (numerator%2===0) {numerator/=2;denominator/=2}
  return (whole ? whole+" " : "")+numerator+"/"+denominator;
}
function update() {
  const mode=byId("mode").value;
  for(const id of ["side","front"]) byId(id).parentElement.hidden=mode==="top";
  for(const id of ["topWidth","topDepth"]) byId(id).parentElement.hidden=mode==="angle";
  byId("fraction").disabled=unit!==1;
  try {
    const values=Object.fromEntries(specs.map(([id])=>[id,lengthValue(byId(id).value)]));
    model=solve({...values,mode});
    for(const id of mode==="top" ? ["side","front"] : ["topWidth","topDepth"])
      byId(id).value=Number(model[id].toPrecision(14));
    byId("error").textContent="";
    byId("results").hidden=false;
    byId("bevel").textContent="Taper corner bevel  "+model.bevel.toFixed(3)+" deg";
    byId("overall").textContent="Overall height: "+format(model.totalHeight)+(unit===1?" in":" mm");
    const rows=byId("rows"); rows.replaceChildren();
    for(const section of model.sections) {
      const tapered=section.name==="Taper";
      addRow(section.name+" front (1)",section.width,section.topWidth,tapered ? model.frontRise : section.height,
        tapered ? model.frontCut : 0,tapered ? model.sideRun : 0);
      addRow(section.name+" side (2 mirrored)",section.depth,section.topDepth,tapered ? model.sideRise : section.height,
        tapered ? model.sideCut : 0,tapered ? model.frontRun : 0);
      if(!tapered) addRow(section.name+" back (1)",section.width-2*model.thickness,section.width-2*model.thickness,section.height,0,0);
    }
    function addRow(label,bottom,top,rise,angle,offset) {
      const row=rows.insertRow();
      for(const cell of [label,format(bottom),format(top),format(rise),angle.toFixed(3)+" deg",format(offset)])
        row.insertCell().textContent=cell;
    }
    byId("note").textContent="Lengths in "+(unit===1?"inches":"millimeters")+". Sled offset is measured over the full face rise. For a shorter baseline, multiply the offset by baseline / face rise.";
  } catch(error) {
    model=null; byId("error").textContent=error.message; byId("results").hidden=true;
  }
  renderPlanner();
  draw();
  saveSettings();
}
byId("unit").onchange=()=>{
  const next=Number(byId("unit").value);
  for(const id of [...specs.map(([key])=>key).filter(key=>!["side","front"].includes(key)),...plannerLengths]) {
    const value=lengthValue(byId(id).value);
    if(Number.isFinite(value)) byId(id).value=Number((value*next/unit).toPrecision(14));
  }
  unit=next; update();
};
byId("fields").oninput=event=>{if(event.target.id!=="unit") update()};
byId("fraction").onchange=update;
for(const id of plannerFields) byId(id).oninput=update;
byId("panel").onchange=()=>{completedCuts=0;renderPlanner();draw()};
byId("prev").onclick=()=>{completedCuts--;renderPlanner()};
byId("next").onclick=()=>{completedCuts++;renderPlanner()};
byId("explode").addEventListener("change",saveSettings);
byId("reset").addEventListener("click",saveSettings);
for (const eventName of ["lostpointercapture","wheel","keydown"])
  canvas.addEventListener(eventName,saveSettings);
restoreSettings();
update();
