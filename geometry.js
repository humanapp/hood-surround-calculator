/** Read a decimal, fraction, or mixed number in the current length unit. */
function lengthValue(text) {
  const match = String(text).trim().match(/^(?:(\d+)[ -])?(\d+)\/(\d+)$/);
  if (match) return Number(match[1] || 0) + Number(match[2]) / Number(match[3]);
  return /^\d*\.?\d+$/.test(String(text).trim()) ? Number(text) : NaN;
}

/** Solve outside-face dimensions in one consistent length unit. Tapers are degrees from vertical. */
function solve({height, width, depth, thickness, side, front, topWidth, topDepth, mode, mantelHeight=0, corniceHeight=0}) {
  const rad = Math.PI / 180;
  if (![mantelHeight,corniceHeight].every(value => Number.isFinite(value) && value >= 0))
    throw Error("Enter a height of zero or more for each rectangular section.");
  if (![height,width,depth,thickness].every(value => Number.isFinite(value) && value > 0))
    throw Error("Enter positive dimensions and panel thickness.");
  if (mode === "top") {
    if (!(topWidth > 0 && topWidth <= width && topDepth > 0 && topDepth <= depth))
      throw Error("Top dimensions must be positive and fit within the base.");
    side = Math.atan2(width - topWidth, 2 * height) / rad;
    front = Math.atan2(depth - topDepth, height) / rad;
  }
  if (![side,front].every(value => Number.isFinite(value) && value >= 0 && value < 90))
    throw Error("Enter taper angles from 0 up to 90 degrees (exclusive).");
  const sideRun = height * Math.tan(side * rad);
  const frontRun = height * Math.tan(front * rad);
  topWidth = width - 2 * sideRun;
  topDepth = depth - frontRun;
  const sideInset = thickness / Math.cos(side * rad);
  const frontInset = thickness / Math.cos(front * rad);
  if (!(topWidth > 2 * sideInset && topDepth > frontInset))
    throw Error("The top opening closes. Reduce the taper or thickness, or enlarge the base.");
  const frontRise = Math.hypot(height, frontRun);
  const sideRise = Math.hypot(height, sideRun);
  function band(name, bottom, height, width, depth) {
    return {name,bottom,height,width,depth,topWidth:width,topDepth:depth,sideInset:thickness,frontInset:thickness};
  }
  const sections = [
    band("Mantel",0,mantelHeight,width,depth),
    {name:"Taper",bottom:mantelHeight,height,width,depth,topWidth,topDepth,sideInset,frontInset},
    band("Cornice",mantelHeight+height,corniceHeight,topWidth,topDepth)
  ].filter(section => section.height > 0);
  if (sections.some(section=>section.name!=="Taper" && section.depth<=2*thickness))
    throw Error("Collar depth must leave room between its front and back rails.");
  return {thickness,sections,totalHeight:mantelHeight+height+corniceHeight,height,width,depth,side,front,topWidth,topDepth,sideInset,frontInset,sideRun,frontRun,frontRise,sideRise,
    frontCut: Math.atan2(sideRun, frontRise) / rad, sideCut: Math.atan2(frontRun, sideRise) / rad,
    bevel: 45 - Math.asin(Math.sin(side * rad) * Math.sin(front * rad)) / (2 * rad)};
}
if (typeof module !== "undefined") module.exports = {solve,lengthValue};
