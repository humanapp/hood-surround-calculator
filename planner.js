const plannerLengths=["allowance","kerf","spacing"];
const plannerFields=[...plannerLengths,"digits","tiltLimit"];
let completedCuts=0;

function renderPlanner() {
  byId("planner").hidden=!model;
  if(!model) return;
  const panels=assemblyPanels(model);
  const select=byId("panel"), previous=select.value;
  select.replaceChildren(...panels.map(panel=>new Option(panel.id,panel.id)));
  select.value=panels.some(panel=>panel.id===previous)?previous:"Taper Front";
  const panel=panels.find(panel=>panel.id===select.value);
  const [allowance,kerf,spacing]=plannerLengths.map(id=>lengthValue(byId(id).value));
  const limit=lengthValue(byId("tiltLimit").value);
  const valid=[allowance,kerf,spacing,limit].every(Number.isFinite) && allowance>=0 && kerf>0 && spacing>0 && limit>=0 && limit<90;
  byId("planBody").hidden=!valid;
  byId("planError").textContent=valid?"":"Enter a nonnegative allowance, positive kerf and spacing, and a tilt limit below 90 degrees.";
  if(!valid) return;
  const plan=layoutPanel(panel,model.thickness,allowance,kerf,spacing,.25*unit);
  const {outside,inside,cuts,rough,minimum}=plan;
  const angle=value=>Math.abs(value).toFixed(Number(byId("digits").value))+" deg";
  const units=unit===1?"in":"mm";
  const pair=sizes=>sizes.map(format).join(" x ")+" "+units;
  byId("planError").textContent=[plan.warning,...cuts.flatMap((cut,index)=>Math.abs(cut.bevel)>limit+1e-9?
    ["Cut "+(index+1)+" exceeds the blade tilt limit."]:[])].join(" ");
  const distance=(first,second)=>Math.hypot(...subtract(first,second));
  byId("sizes").textContent="Minimum solid envelope "+pair(minimum)+". Rough blank "+pair(rough)+
    ". Rounded to the nearest 1/4 inch with full kerf clearance. Finished outside bottom / top: "+
    format(distance(outside[0],outside[1]))+" / "+format(distance(outside[2],outside[3]))+" "+units+
    ". Perpendicular face rise: "+format(Math.abs(dot(subtract(outside[3],outside[0]),cuts[3].inward)))+" "+units+".";
  byId("step").textContent=completedCuts===0?"Uncut blank":"After cut "+completedCuts+" of 4";
  byId("prev").disabled=!completedCuts;
  byId("next").disabled=completedCuts===4;
  const side=panel.name==="Left" || panel.name==="Right";
  byId("orientation").textContent="Outside face up for layout, inside face underneath. Origin is the rough blank's lower-left corner; X right, Y up. "+
    (side?"Mark this piece "+panel.name.toUpperCase()+" as viewed from in front of the assembly. Its front seam is on the "+(panel.name==="Left"?"right":"left")+" in this outside-face drawing. ":"")+
    "Register cut 1 with the opposite square blank edge against the fence. Keep the teeth on the waste side of each marked line. Match the inside outline when setting tilt; orient the stock for your saw's tilt direction.";
  byId("sequence").replaceChildren(...cuts.map((cut,index)=>{
    const item=document.createElement("li");
    item.textContent=cut.label+" edge ("+"ABCD"[cut.edge]+"-"+"ABCD"[cut.next]+"). "+cut.setup+
      ", blade "+angle(cut.bevel)+" from vertical. "+(Math.abs(cut.setback)<1e-10?"Square through thickness.":
      "Inside cut line "+format(Math.abs(cut.setback))+" "+units+(cut.setback>0?" toward retained material; outside long point.":" toward waste; inside long point."))+
      " Blade centerline "+format(cut.kerf/2)+" "+units+" into waste at outside face.";
    if(index===completedCuts) item.style.fontWeight="bold";
    const marks=document.createElement("div");
    marks.textContent="Mark the original blank: "+cut.marks.map(mark=>
      format(mark.distance)+" "+units+" from "+mark.cornerName+" along the "+mark.edge+" edge").join("; ")+".";
    item.append(marks);
    return item;
  }));
  byId("sled").textContent=cuts[1].sled?"Cut 2 carrier: align the second seam with blade travel. Register the first seam's outside long point at both stops. From bottom toward top the reference edge approaches the blade by "+
    format(plan.offset)+" "+units+" over "+format(spacing)+" "+units+" measured parallel to travel (rotation "+angle(plan.rotation)+"). Set absolute cut position at the marked second seam.":"";
  byId("coords").replaceChildren();
  outside.forEach((point,index)=>{
    const row=byId("coords").insertRow();
    for(const value of ["ABCD"[index],...point.map(format),...inside[index].map(format)]) row.insertCell().textContent=value;
  });
  drawBlank(plan);
}

function drawBlank(plan) {
  const svg=byId("diagram");
  svg.replaceChildren();
  svg.setAttribute("viewBox","0 0 600 360");
  const [width,height]=plan.rough;
  const scale=Math.min(470/width,265/height);
  const position=point=>[300+(point[0]-width/2)*scale,175-(point[1]-height/2)*scale];
  function element(tag,attributes,label) {
    const node=document.createElementNS("http://www.w3.org/2000/svg",tag);
    for(const [key,value] of Object.entries(attributes)) node.setAttribute(key,value);
    if(label) node.textContent=label;
    svg.append(node);
  }
  function polygon(points,fill,stroke,dash="none") {
    element("polygon",{points:points.map(point=>position(point).join(",")).join(" "),fill,stroke,"stroke-dasharray":dash});
  }
  let stock=[[0,0],[width,0],[width,height],[0,height]];
  polygon(stock,"none","#868d88","5 4");
  for(const cut of plan.cuts.slice(0,completedCuts))
    stock=clipCut(stock,plan.outside[cut.edge],cut.inward);
  polygon(stock,"#dbbf96","#78694f");
  polygon(plan.outside,"#a4cdac","none");
  polygon(plan.inside,"none","#54645b","2 3");
  plan.cuts.forEach((cut,index)=>{
    const [x1,y1]=position(plan.outside[cut.edge]),[x2,y2]=position(plan.outside[cut.next]);
    element("line",{x1,y1,x2,y2,stroke:Math.abs(cut.bevel)>1e-8?"#b85313":"#205fa0","stroke-width":index===completedCuts?5:2});
    if(!index) element("line",{x1,y1,x2,y2,stroke:"#71328e","stroke-dasharray":"5 5","stroke-width":2});
    const length=Math.hypot(...subtract(plan.outside[cut.next],plan.outside[cut.edge]));
    element("text",{x:(x1+x2)/2,y:(y1+y2)/2-5,"text-anchor":"middle",
      "font-size":13,"paint-order":"stroke",stroke:"#fffef9","stroke-width":3},"#"+(index+1)+" / "+format(length));
  });
  plan.outside.forEach((point,index)=>{
    const [across,down]=position(point);
    element("text",{x:across+(index===0||index===3?-14:4),y:down+(index<2?15:-5)},"ABCD"[index]);
  });
  if(completedCuts<plan.cuts.length) {
    const marks=plan.cuts[completedCuts].marks;
    const [start,end]=marks.map(mark=>position(mark.point));
    element("line",{x1:start[0],y1:start[1],x2:end[0],y2:end[1],stroke:"#573681","stroke-dasharray":"3 4"});
    for(const mark of marks) {
      const [across,down]=position(mark.point);
      const [cornerX,cornerY]=position(mark.corner);
      const shiftX=mark.edge==="left"?-15:mark.edge==="right"?15:0;
      const shiftY=mark.edge==="top"?-16:mark.edge==="bottom"?16:0;
      const path="M "+across+" "+down+" l "+shiftX+" "+shiftY+" L "+(cornerX+shiftX)+" "+(cornerY+shiftY)+" L "+cornerX+" "+cornerY;
      element("path",{d:path,fill:"none",stroke:"#573681"});
      element("circle",{cx:across,cy:down,r:3.5,fill:"#573681"});
      element("text",{x:(across+cornerX)/2+shiftX,y:(down+cornerY)/2+shiftY+(shiftY>0?14:-3),
        "font-size":13,"text-anchor":shiftX<0?"end":shiftX>0?"start":"middle",fill:"#442864"},format(mark.distance));
    }
  }
  element("text",{x:300,y:340,"text-anchor":"middle"},"Blank X "+format(width)+"  /  Y "+format(height)+(unit===1?" in":" mm"));
}

