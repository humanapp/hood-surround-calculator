# Chimney breast calculator

Open index.html directly in a browser. The three-panel shell has a vertical back wall, mirrored sides, level ends and equal stock thickness measured normal to each face. The default thickness is 3/4 in.

Drag the model to orbit, scroll to zoom, or focus the canvas and use arrow keys and +/-.

## Fabrication planner

Choose a panel to highlight it in the assembly. The upper and lower collars each have a front, two sides and a square-ended rear mounting rail captured between the sides. All sections meet in horizontal planes. On the tapered body the horizontal end cuts tilt by the respective face taper; the collars have square horizontal ends. The mating faces share an outside edge. The thicker horizontal projection of the tapered stock can leave a small ledge on the inside.

The drawing looks at the outside face with the initial rip running along blank Y. Each numbered line shows its finished outside length. Dotted vertices are the inside corners projected onto the outside face. Recommended stock includes both outlines, trim allowance and kerf margins. Keep the full blade kerf on the waste side. Step through the four operations to see the remaining outside-face outline.

On the front carrier, measure stop spacing parallel to sled travel. Reference the straight first seam at the same face height at both stops. Align the second marked seam with the retained-side tooth line and clamp the work on the carrier before cutting. The layout is a geometric setup; check the tilt direction and registration with scrap on your saw.

## Geometry

For vertical height H, side taper S and front taper F, each side moves inward by A = H tan(S) and the front moves inward by B = H tan(F). Front face rise is hypot(H,B). Side face rise is hypot(H,A). Each face's cut off square is atan(offset / face rise), with offsets A and B respectively. The rear side edge stays square on the panel face.

The front and side outward unit normals have dot product sin(S) sin(F). The blade tilt from vertical is half the angle between these normals. Thickness sets the inner outline: at each level the sides shift horizontally by thickness / cos(S) and the front by thickness / cos(F).

## Test and publish

Run `node --test *.test.cjs` from this directory. GitHub Pages serves the repository root on main. All asset paths are relative. No build or dependencies are required.
