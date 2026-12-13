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
  function addPanel(panel) {
    const shift={Left:[-gap,0],Right:[gap,0],Front:[0,gap],Back:[0,-gap]}[panel.name];
    const transform=([across,up,out])=>project([across+shift[0],up,out+shift[1]]);
    const outer=panel.outer.map(transform),inner=panel.inner.map(transform);
    const selected=panel.id===document.querySelector("#panel").value;
    function face(points,color,label="") {
      faces.push({points,color,label,order:points.reduce((sum,p)=>sum+p[2],0)/4});
    }
    face(outer,selected?"#65ac9a":panel.name==="Front"?"#dfc9a6":"#bca483",panel.id);
    face(inner,selected?"#579282":"#b2a188");
    outer.forEach((point,index)=>{
      const next = (index+1)%4;
      face([point,outer[next],inner[next],inner[index]],"#f4dfbd");
    });
  }
  for (const panel of assemblyPanels(model)) addPanel(panel);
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
