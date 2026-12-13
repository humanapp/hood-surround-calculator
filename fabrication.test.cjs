const {test}=require("node:test");
const assert=require("node:assert/strict");
const {solve}=require("./geometry.js");
const {assemblyPanels,layoutPanel,clipCut}=require("./fabrication.js");
const near=(first,second)=>assert.ok(Math.abs(first-second)<1e-8,first+" vs "+second);
const same=(first,second)=>first.forEach((value,index)=>near(value,second[index]));
const area=polygon=>polygon.reduce((sum,[across,up],index)=>{
  const next=polygon[(index+1)%polygon.length];
  return sum+(across*next[1]-up*next[0])/2;
},0);
for(const [side,front] of [[0,0],[7,10],[20,0],[0,20],[9,17]]) {
  test("Solid seams and bevel-first blanks at "+side+" / "+front,()=>{
    const model=solve({height:30,width:48,depth:24,thickness:.75,side,front,mantelHeight:5,corniceHeight:3});
    const panels=assemblyPanels(model);
    assert.equal(panels.length,11);
    for(const section of model.sections) {
      const find=name=>panels.find(panel=>panel.section===section.name && panel.name===name);
      for(const layer of ["outer","inner"]) {
        const nose=find("Front")[layer],left=find("Left")[layer],right=find("Right")[layer];
        same(nose[0],left[1]); same(nose[3],left[2]);
        same(nose[1],right[0]); same(nose[2],right[3]);
      }
      if(section.name!=="Taper") {
        const back=find("Back");
        for(const point of [...back.outer,...back.inner]) {
          near(Math.abs(point[0]),Math.abs(find("Right").inner[1][0]));
          assert.ok(point[2]<find("Front").inner[0][2]);
        }
      }
    }
    for(const name of ["Front","Left","Right"]) {
      const [lower,taper,upper]=panels.filter(panel=>panel.name===name);
      same(lower.outer[3],taper.outer[0]);same(lower.outer[2],taper.outer[1]);
      same(taper.outer[3],upper.outer[0]);same(taper.outer[2],upper.outer[1]);
      for(const layer of ["outer","inner"]) {
        near(lower[layer][3][1],taper[layer][0][1]);
        near(taper[layer][3][1],upper[layer][0][1]);
      }
    }
    for(const panel of panels) {
      const plan=layoutPanel(panel,.75,.25,.125,12);
      const [width,height]=plan.rough;
      for(const [axis,size] of plan.rough.entries()) {
        near(size*4,Math.round(size*4));
        const target=plan.minimum[axis]+2*(.25+Math.max(...plan.cuts.map(cut=>cut.kerf)));
        near(size,Math.round(target*4)/4);
      }
      for(const cut of plan.cuts) {
        const start=plan.outside[cut.edge];
        for(const mark of cut.marks) {
          near((mark.point[0]-start[0])*cut.inward[0]+(mark.point[1]-start[1])*cut.inward[1],0);
          assert.ok(mark.point.some((value,axis)=>value===0 || value===plan.rough[axis]));
          near(mark.distance,Math.min(...[[0,0],[width,0],[width,height],[0,height]].map(corner=>
            Math.hypot(mark.point[0]-corner[0],mark.point[1]-corner[1]))));
        }
      }
      let stock=[[0,0],[width,0],[width,height],[0,height]];
      for(const point of [...plan.outside,...plan.inside])
        assert.ok(point[0]>=0 && point[0]<=width && point[1]>=0 && point[1]<=height);
      for(const cut of plan.cuts) stock=clipCut(stock,plan.outside[cut.edge],cut.inward);
      near(area(stock),area(plan.outside));
      if(panel.section==="Taper") {
        near(plan.cuts[0].bevel,model.bevel);
        near(plan.cuts[2].bevel,-(panel.name==="Front"?front:side));
        near(plan.cuts[3].bevel,panel.name==="Front"?front:side);
        if(panel.name==="Front") {
          near(plan.rotation,2*model.frontCut);
          near(plan.offset,12*Math.tan(2*model.frontCut*Math.PI/180));
        } else assert.ok(plan.cuts.every(cut=>!cut.sled));
      }
    }
  });
}
