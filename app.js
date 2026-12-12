const byId = id => document.getElementById(id);
const specs = [
  ["height","Vertical height",30],["thickness","Panel thickness","3/4"],
  ["width","Bottom width",36],["depth","Bottom depth",20],
  ["side","Side taper (deg)",7],["front","Front taper (deg)",10],
  ["topWidth","Top width",0],["topDepth","Top depth",0]
];
for (const [id,title,value] of specs) {
  const label=document.createElement("label"), input=document.createElement("input");
  input.id=id; input.value=value; label.append(title,input); byId("fields").append(label);
}
let unit=1;
function format(value) {
  if (unit!==1 || !byId("fraction").checked) return Number(value.toFixed(3)).toString();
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
    byId("bevel").textContent="Blade bevel  "+model.bevel.toFixed(3)+" deg";
    const rows=byId("rows"); rows.replaceChildren();
    for(const [label,bottom,top,rise,angle,offset] of [
      ["Front (1)",model.width,model.topWidth,model.frontRise,model.frontCut,model.sideRun],
      ["Side (2 mirrored)",model.depth,model.topDepth,model.sideRise,model.sideCut,model.frontRun]
    ]) {
      const row=rows.insertRow();
      for(const cell of [label,format(bottom),format(top),format(rise),angle.toFixed(3)+" deg",format(offset)])
        row.insertCell().textContent=cell;
    }
    byId("note").textContent="Lengths in "+(unit===1?"inches":"millimeters")+". Sled offset is measured over the full face rise. For a shorter baseline, multiply the offset by baseline / face rise.";
  } catch(error) {
    model=null; byId("error").textContent=error.message; byId("results").hidden=true;
  }
  draw();
}
byId("unit").onchange=()=>{
  const next=Number(byId("unit").value);
  for(const [id] of specs.filter(([key])=>!["side","front"].includes(key))) {
    const value=lengthValue(byId(id).value);
    if(Number.isFinite(value)) byId(id).value=Number((value*next/unit).toPrecision(14));
  }
  unit=next; update();
};
byId("fields").oninput=event=>{if(event.target.id!=="unit") update()};
byId("fraction").onchange=update;
update();
