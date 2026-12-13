const degrees = 180 / Math.PI;
const subtract = (first,second) => first.map((value,index)=>value-second[index]);
const dot = (first,second) => first.reduce((sum,value,index)=>sum+value*second[index],0);
const normalize = vector => vector.map(value=>value/Math.hypot(...vector));

/** Build matching outside and inside quadrilaterals, ordered bottom-left first as viewed from outside. */
function assemblyPanels(model) {
  const panels=[];
  for (const section of model.sections) {
    const thickness=model.thickness;
    for (const name of ["Front","Left","Right",...(section.name==="Taper"?[]:["Back"])]) {
      function corners(inner) {
        const points=[];
        for (const level of [0,1]) {
          const half=(level?section.topWidth:section.width)/2;
          const inset=inner*section.sideInset;
          const nose=(level?section.topDepth:section.depth)-inner*section.frontInset;
          let edge;
          if(name==="Front") edge=[[-half+inset,nose],[half-inset,nose]];
          if(name==="Left") edge=[[-half+inset,0],[-half+inset,nose]];
          if(name==="Right") edge=[[half-inset,nose],[half-inset,0]];
          if(name==="Back") edge=[[half-thickness,inner*thickness],[-half+thickness,inner*thickness]];
          if(level) edge.reverse();
          for(const [across,out] of edge) points.push([across,section.bottom+section.height*level,out]);
        }
        return points;
      }
      panels.push({id:section.name+" "+name,name,section:section.name,outer:corners(0),inner:corners(1)});
    }
  }
  return panels;
}

/** Lay out one solid in the plane of its outside face, with its first rip parallel to blank Y. */
function layoutPanel(panel,thickness,allowance,kerf,spacing,quarterInch=.25) {
  const {outer,inner,name,section}=panel;
  const reference=name==="Left"?1:3;
  const lower=reference===1?1:0, upper=reference===1?2:3;
  const along=normalize(subtract(outer[upper],outer[lower]));
  const bottom=subtract(outer[1],outer[0]);
  const across=normalize(bottom.map((value,index)=>value-dot(bottom,along)*along[index]));
  function project(point) {
    const delta=subtract(point,outer[lower]);
    return [dot(delta,across),dot(delta,along)];
  }
  const outside=outer.map(project),inside=inner.map(project);
  const bounds=[0,1].map(axis=>{
    const coords=[...outside,...inside].map(point=>point[axis]);
    return [Math.min(...coords),Math.max(...coords)];
  });
  const minimum=bounds.map(([low,high])=>high-low);
  const labels=["Bottom","Right","Top","Left"];
  const cuts=[reference,(reference+2)%4,2,0].map((edge,index)=>{
    const next=(edge+1)%4;
    const direction=normalize(subtract(outside[next],outside[edge]));
    const inward=[-direction[1],direction[0]];
    const setback=dot(subtract(inside[edge],outside[edge]),inward);
    const tilt=Math.atan2(setback,thickness);
    const skew=Math.atan2(Math.abs(direction[0]),Math.abs(direction[1]));
    const sled=index===1 && name==="Front" && skew>1e-10;
    const setup=index>=2 || (index===1 && skew>1e-10 && !sled)?"Crosscut carrier":sled?"Tapering sled":"Rip fence";
    return {edge,next,inward,setback,bevel:tilt*degrees,skew:skew*degrees,sled,setup,
      label:labels[edge],kerf:kerf/Math.cos(tilt)};
  });
  const clearance=Math.max(...cuts.map(cut=>cut.kerf));
  const rough=minimum.map(size=>{
    const required=size+2*clearance;
    const nearest=Math.round((required+2*allowance)/quarterInch);
    return quarterInch*Math.max(nearest,Math.ceil(required/quarterInch-1e-12));
  });
  for(const point of [...outside,...inside])
    for(const axis of [0,1]) point[axis]+=(rough[axis]-minimum[axis])/2-bounds[axis][0];
  for(const cut of cuts)
    cut.marks=blankMarks(outside[cut.edge],outside[cut.next],rough);
  const referenceLength=Math.hypot(...subtract(outside[upper],outside[lower]));
  const rotation=cuts[1].skew/degrees;
  const span=referenceLength*Math.cos(rotation);
  const warning=cuts[1].sled && (dot(subtract(outside[2],outside[1]),along)<=1e-10 || spacing>span)
    ?"Stop spacing or rotation exceeds the usable datum projection. Shorten the spacing or redesign the carrier.":"";
  return {panel,outside,inside,minimum,rough,cuts,referenceLength,warning,
    rotation:cuts[1].skew,offset:spacing*Math.tan(rotation)};
}

/** Extend an outside-face line to both blank edges and measure along each edge from its nearest corner. */
function blankMarks(start,end,rough) {
  const direction=subtract(end,start);
  return [-1,1].map(sign=>{
    const travel=direction.map(value=>sign*value);
    const times=travel.map((value,axis)=>value===0?Infinity:((value>0?rough[axis]:0)-start[axis])/value);
    const axis=times[0]<times[1]?0:1;
    const other=1-axis;
    const point=start.map((value,index)=>Math.max(0,Math.min(rough[index],value+times[axis]*travel[index])));
    point[axis]=travel[axis]>0?rough[axis]:0;
    const corner=point.slice();
    corner[other]=point[other]<=rough[other]/2?0:rough[other];
    const edge=axis===0?(point[0]?"right":"left"):(point[1]?"top":"bottom");
    const cornerName=(corner[1]?"top":"bottom")+"-"+(corner[0]?"right":"left");
    return {point,corner,edge,cornerName,distance:Math.abs(point[other]-corner[other])};
  });
}

/** Clip the current outside-face outline to the retained side of a cut. */
function clipCut(points,origin,inward) {
  const kept=[];
  points.forEach((point,index)=>{
    const next=points[(index+1)%points.length];
    const start=dot(subtract(point,origin),inward),end=dot(subtract(next,origin),inward);
    if(start>=0) kept.push(point);
    if((start<0)!==(end<0)) kept.push(point.map((value,axis)=>value+(next[axis]-value)*start/(start-end)));
  });
  return kept;
}
if(typeof module!=="undefined") module.exports={assemblyPanels,layoutPanel,clipCut};
