const canvas = document.querySelector("#view");
const pen = canvas.getContext("2d");
let yaw = .55, pitch = .34, zoom = 1, model;
function draw() {
  const width = canvas.clientWidth, height = canvas.clientHeight;
  const ratio = window.devicePixelRatio || 1;
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  pen.scale(ratio, ratio);
  if (!model) return;
  const {width:base,depth,totalHeight:rise} = model;
  const gap = document.querySelector("#explode").checked ? base * .19 : 0;
  const scale = Math.min(width,height) * .8 * zoom / Math.hypot(base + 2*gap,rise,depth);
  function project([across,up,out]) {
    up -= rise / 2;
    out -= depth / 2;
    const forward = across*Math.sin(yaw) + out*Math.cos(yaw);
    return [width/2 + scale*(across*Math.cos(yaw)-out*Math.sin(yaw)),
      height/2 - scale*(up*Math.cos(pitch)-forward*Math.sin(pitch)),
      forward*Math.cos(pitch)+up*Math.sin(pitch)];
  }
  const faces = [];
  function addPanel(section, part) {
    const {topWidth,topDepth,sideInset,frontInset} = section;
    function corners(inner) {
      const points = [];
      for (const level of [0,1]) {
        const half = (level ? topWidth : section.width)/2 - inner*sideInset;
        const nose = (level ? topDepth : section.depth) - inner*frontInset;
        const edge = part ? [[part*half,0],[part*half,nose]] : [[-half,nose],[half,nose]];
        if (level) edge.reverse();
        for (const [across,out] of edge)
          points.push(project([across+part*gap,section.bottom+level*section.height,out+(part ? 0 : gap)]));
      }
      return points;
    }
    const outer = corners(0), inner = corners(1);
    function face(points,color,label="") {
      faces.push({points,color,label,order:points.reduce((sum,p)=>sum+p[2],0)/4});
    }
    const tapered = section.name === "Taper";
    const label = tapered ? (part ? (part<0?"Left":"Right") : "Front") : section.name;
    face(outer,part ? "#bca483" : "#dfc9a6",tapered || (!part && section.height*scale>16) ? label : "");
    face(inner,"#b2a188");
    outer.forEach((point,index)=>{
      const next = (index+1)%4;
      face([point,outer[next],inner[next],inner[index]],"#f4dfbd");
    });
  }
  for (const section of model.sections)
    for (const part of [-1,0,1]) addPanel(section,part);
  for (const {points,color,label} of faces.sort((first,second)=>first.order-second.order)) {
    pen.beginPath();
    points.forEach(([across,down],index)=>index ? pen.lineTo(across,down) : pen.moveTo(across,down));
    pen.closePath(); pen.fillStyle=color; pen.fill(); pen.strokeStyle="#655c4d"; pen.stroke();
    if (label) {
      pen.font="13px system-ui"; pen.textAlign="center"; pen.fillStyle="#483f32";
      pen.fillText(label,points.reduce((sum,p)=>sum+p[0],0)/4,points.reduce((sum,p)=>sum+p[1],0)/4);
    }
  }
}
function move(horizontal,vertical,factor=1) {
  yaw+=horizontal; pitch=Math.max(-1.5,Math.min(1.5,pitch+vertical));
  zoom=Math.max(.35,Math.min(4,zoom*factor)); draw();
}
let drag;
canvas.onpointerdown=event=>{canvas.setPointerCapture(event.pointerId);drag=[event.clientX,event.clientY]};
canvas.onpointermove=event=>{
  if (!drag) return;
  move((drag[0]-event.clientX)*.01,(event.clientY-drag[1])*.01);
  drag=[event.clientX,event.clientY];
};
canvas.onlostpointercapture=()=>{drag=null};
canvas.onwheel=event=>{event.preventDefault();move(0,0,Math.exp(-event.deltaY*.001))};
canvas.onkeydown=event=>{
  const action={ArrowLeft:[-.1,0],ArrowRight:[.1,0],ArrowUp:[0,.1],ArrowDown:[0,-.1],"+":[0,0,1.1],"-":[0,0,1/1.1]}[event.key];
  if(action){event.preventDefault();move(...action)}
};
document.querySelector("#reset").onclick=()=>{yaw=.55;pitch=.34;zoom=1;draw()};
document.querySelector("#explode").onchange=draw;
new ResizeObserver(draw).observe(canvas);
