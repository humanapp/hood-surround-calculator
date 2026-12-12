const {test}=require("node:test");
const assert=require("node:assert/strict");
const {solve,lengthValue}=require("./geometry.js");
const defaults={height:30,width:36,depth:20,thickness:.75,side:7,front:10};
const near=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-10,actual+" versus "+expected);
for(const [side,front] of [[0,0],[7,10],[0,10],[7,0],[15,24]]) {
  test("Shared seam and plane normals at "+side+", "+front,()=>{
    const result=solve({...defaults,side,front});
    const {sideRun,frontRun,height,frontRise,sideRise}=result;
    const seam=Math.hypot(sideRun,frontRun,height);
    const degrees=180/Math.PI;
    near(result.frontCut,Math.asin(sideRun/seam)*degrees);
    near(result.sideCut,Math.asin(frontRun/seam)*degrees);
    near(result.bevel,Math.acos(sideRun*frontRun/(sideRise*frontRise))*degrees/2);
    const restored=solve({...defaults,mode:"top",topWidth:result.topWidth,topDepth:result.topDepth});
    near(restored.side,side); near(restored.front,front);
  });
}
test("Reject closed openings and invalid input",()=>{
  for(const change of [{height:0},{side:90},{side:60},{front:60},{thickness:15},{side:NaN},{mode:"top",topWidth:40,topDepth:8}])
    assert.throws(()=>solve({...defaults,...change}));
});
test("Fraction entry",()=>{
  near(lengthValue("7 3/8"),7.375);near(lengthValue("3/4"),.75);
  assert.ok(Number.isNaN(lengthValue("")));
});
test("Rectangular sections share taper footprints and stack independently",()=>{
  for(const mantelHeight of [0,6]) for(const corniceHeight of [0,3]) {
    const result=solve({...defaults,mantelHeight,corniceHeight});
    assert.equal(result.totalHeight,30+mantelHeight+corniceHeight);
    assert.equal(result.sections.length,1+Number(mantelHeight>0)+Number(corniceHeight>0));
    const taper=result.sections.find(section=>section.name==="Taper");
    assert.equal(taper.bottom,mantelHeight);
    if(mantelHeight) assert.deepEqual([result.sections[0].topWidth,result.sections[0].topDepth],[taper.width,taper.depth]);
    if(corniceHeight) {
      const top=result.sections.at(-1);
      assert.deepEqual([top.width,top.depth,top.bottom],[taper.topWidth,taper.topDepth,taper.bottom+taper.height]);
    }
  }
  assert.throws(()=>solve({...defaults,mantelHeight:-1}));
  assert.throws(()=>solve({...defaults,corniceHeight:NaN}));
});
